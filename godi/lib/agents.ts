import 'server-only';
import { q, one, audit } from './db';
import { rescore, draftOutreach, defaultCampaign } from './godi';
import { classifyRole, extractSignals, lifetimeDays } from './intel.mjs';
import { funnel, conversions, rate } from './metrics';
import { PROGRAMME } from './programme.mjs';
import { complete, llmProvider } from './ai/provider';
import { violatesClaims } from './advisor.mjs';

export const AGENT_INFO: Record<string, { name: string; engine: string; does: string; workforce: string }> = {
  market_research: { name: 'Market Research Agent', engine: 'DDE', workforce: 'AI Marketing Agent', does: 'Checks every approved source and connector, reports freshness and the exact action needed to open each channel. Never creates people.' },
  signal_extraction: { name: 'Signal Extraction Agent', engine: 'SIE', workforce: 'AI Marketing Agent', does: 'Reads evidence and records learning-intent signals, quoting the person’s own words; inferred signals wait for human review.' },
  prospect_classification: { name: 'Prospect Classification Agent', engine: 'SIE', workforce: 'AI Admissions Officer', does: 'Classifies self-reported professional roles into audience categories with the rule used.' },
  evidence_review: { name: 'Evidence Review Agent', engine: 'EVE', workforce: 'AI Admissions Officer', does: 'Checks traceability, freshness, duplicates and contact permission; queues problems for a person.' },
  lead_prioritisation: { name: 'Lead Prioritisation Agent', engine: 'PSE', workforce: 'AI Sales Agent', does: 'Recalculates every Prospect Suitability Score and explains each component.' },
  admissions_assistant: { name: 'Admissions Assistant', engine: 'BCL', workforce: 'AI Sales Agent', does: 'Drafts truthful, personal replies to people who enquired. Every draft waits for human approval.' },
  campaign_analytics: { name: 'Campaign Analytics Agent', engine: 'BCL', workforce: 'AI Operations Manager', does: 'Snapshots campaign metrics daily: discovery, enquiries, applications, enrolments, revenue and cost.' },
  feedback: { name: 'Feedback Agent', engine: 'Outcome learning', workforce: 'AI Operations Manager', does: 'Learns which sources and backgrounds produce real enrolments; recommends only with enough data.' },
};
type Ctx = { jobId: string; campaignId: string; log: (level: 'info' | 'warn' | 'error', msg: string, data?: any) => Promise<void> };

const runners: Record<string, (c: Ctx) => Promise<any>> = {
  async market_research({ campaignId, log }) {
    const rows = await q(`SELECT s.code, s.name, s.permission_status, s.category, sc.status, sc.last_success_at, sc.freshness_days, sc.user_action_required
      FROM sources s JOIN source_connectors sc ON sc.source_id=s.id WHERE s.campaign_id=$1 OR s.campaign_id IS NULL`, [campaignId]);
    const out = rows.map((r) => {
      const stale = r.last_success_at && (Date.now() - +new Date(r.last_success_at)) / 864e5 > r.freshness_days;
      return { source: r.name, status: r.status, permission: r.permission_status, stale: !!stale, next_action: r.user_action_required };
    });
    if (!process.env.SEARCH_API_KEY) await log('warn', 'Search intelligence connector not configured (SEARCH_API_KEY). Only first-party and partner channels are active.');
    for (const o of out.filter((o) => o.status !== 'operational')) await log('info', `${o.source}: ${o.status}`, { next_action: o.next_action });
    return { operational: out.filter((o) => o.status === 'operational').length, needs_action: out.filter((o) => o.status !== 'operational').length, sources: out,
      demand_queries: ['AI certification UAE', 'AI architecture course Dubai', 'AI strategy training Abu Dhabi', 'AI career change UAE', 'AI upskilling professionals UAE'],
      note: 'Queries are for finding communities and events to partner with — not for collecting individuals’ contact details.' };
  },
  async signal_extraction({ campaignId, log }) {
    const ev = await q(`SELECT e.* FROM evidence_records e JOIN prospects p ON p.id=e.prospect_id WHERE p.campaign_id=$1
      AND NOT EXISTS (SELECT 1 FROM prospect_signals s WHERE s.evidence_id=e.id) LIMIT 500`, [campaignId]);
    let n = 0;
    for (const e of ev) for (const s of extractSignals({ evidence_type: e.evidence_type, excerpt: e.excerpt })) {
      const r = await q(`INSERT INTO prospect_signals(prospect_id, campaign_id, evidence_id, signal_type, origin, source_id, source_url, observed_at, evidence_excerpt, confidence, expires_at, created_by_agent)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$8::timestamptz + make_interval(days => $11),'signal_extraction') ON CONFLICT DO NOTHING RETURNING id`,
        [e.prospect_id, campaignId, e.id, s.signal_type, s.origin, e.source_id, e.source_url, e.observed_at, s.excerpt, s.confidence, lifetimeDays(s.signal_type)]);
      n += r.length;
    }
    const expired = await q(`UPDATE prospect_signals SET review_status='outdated' WHERE campaign_id=$1 AND expires_at < now() AND review_status IN ('pending','approved') RETURNING prospect_id`, [campaignId]);
    for (const id of new Set(expired.map((r) => r.prospect_id))) await rescore(id, null);
    await log('info', `Scanned ${ev.length} evidence records, recorded ${n} signals, marked ${expired.length} expired`);
    return { evidence_scanned: ev.length, signals_created: n, signals_expired: expired.length };
  },
  async prospect_classification({ campaignId, log }) {
    const ps = await q(`SELECT id, professional_role, role_category FROM prospects WHERE campaign_id=$1 AND professional_role IS NOT NULL`, [campaignId]);
    let changed = 0;
    for (const p of ps) {
      const c = classifyRole(p.professional_role);
      if (c.category !== p.role_category) { await q(`UPDATE prospects SET role_category=$2 WHERE id=$1`, [p.id, c.category]); changed++; await rescore(p.id, null); }
    }
    await log('info', `Classified ${ps.length} self-reported roles, ${changed} changed`);
    return { classified: ps.length, changed };
  },
  async evidence_review({ campaignId, log }) {
    const issues = await q(`SELECT p.id, p.ref, p.full_name,
        NOT EXISTS (SELECT 1 FROM evidence_records e WHERE e.prospect_id=p.id) no_evidence,
        NOT EXISTS (SELECT 1 FROM consent_records c WHERE c.prospect_id=p.id AND c.granted AND c.withdrawn_at IS NULL) no_permission,
        EXISTS (SELECT 1 FROM prospects d WHERE d.id<>p.id AND d.duplicate_of IS NULL AND d.created_at < p.created_at AND ((d.email_norm<>'' AND d.email_norm=p.email_norm) OR (length(d.phone_norm)>=7 AND d.phone_norm=p.phone_norm))) possible_duplicate,
        (SELECT count(*) FROM prospect_signals s WHERE s.prospect_id=p.id AND s.review_status='pending' AND s.origin='model_interpretation')::int pending_interpretations,
        NOT EXISTS (SELECT 1 FROM evidence_records e WHERE e.prospect_id=p.id AND e.observed_at > now() - interval '180 days') stale
      FROM prospects p WHERE p.campaign_id=$1 AND p.duplicate_of IS NULL AND p.stage NOT IN ('enrolled','not_interested','not_suitable')`, [campaignId]);
    const flagged = issues.filter((i) => i.no_evidence || i.no_permission || i.possible_duplicate || i.pending_interpretations || i.stale);
    await log('info', `Checked ${issues.length} open prospects; ${flagged.length} need a person`);
    return { checked: issues.length, flagged: flagged.length, queue: flagged.slice(0, 100).map((i) => ({ ref: i.ref, id: i.id,
      problems: [i.no_evidence && 'no evidence', i.no_permission && 'no contact permission', i.possible_duplicate && 'possible duplicate', i.pending_interpretations && `${i.pending_interpretations} inferred signal(s) to review`, i.stale && 'evidence older than 180 days'].filter(Boolean) })) };
  },
  async lead_prioritisation({ campaignId, log }) {
    const ps = await q(`SELECT id FROM prospects WHERE campaign_id=$1 AND duplicate_of IS NULL`, [campaignId]);
    for (const p of ps) await rescore(p.id, null);
    const bands = await q(`SELECT s.band, count(*)::int n FROM prospect_scores s JOIN prospects p ON p.id=s.prospect_id WHERE s.is_current AND p.campaign_id=$1 GROUP BY s.band`, [campaignId]);
    await log('info', `Rescored ${ps.length} prospects`);
    return { rescored: ps.length, bands };
  },
  async admissions_assistant({ campaignId, log }) {
    // Only people who enquired (permission to reply) and have no pending/sent reply yet.
    const ps = await q(`SELECT p.id, p.full_name, p.professional_role, pp.learning_objective, cp.preferred_channel FROM prospects p
      LEFT JOIN prospect_profiles pp ON pp.prospect_id=p.id LEFT JOIN contact_preferences cp ON cp.prospect_id=p.id
      WHERE p.campaign_id=$1 AND p.stage IN ('enquiry_received','qualified') AND coalesce(cp.do_not_contact,false)=false
        AND EXISTS (SELECT 1 FROM consent_records c WHERE c.prospect_id=p.id AND c.purpose='enquiry_processing' AND c.granted AND c.withdrawn_at IS NULL)
        AND NOT EXISTS (SELECT 1 FROM outreach_events o WHERE o.prospect_id=p.id AND o.direction='outbound' AND o.status IN ('pending_approval','approved','sent'))
      LIMIT 50`, [campaignId]);
    let drafted = 0, polished = 0;
    for (const p of ps) {
      const first = p.full_name.split(' ')[0].replace(/[()]/g, '');
      let body = `Dear ${first},\n\nThank you for your enquiry about the ${PROGRAMME.name} at ${PROGRAMME.institution}.`
        + (p.learning_objective ? ` You mentioned that you would like to ${p.learning_objective.replace(/^(to |i want to |i would like to )/i, '').replace(/\.$/, '')}.` : '')
        + (p.professional_role ? ` As a ${p.professional_role}, you are within the audience the programme was designed for.` : '')
        + `\n\nThe programme is ${PROGRAMME.studyMode}, with tuition of USD ${PROGRAMME.priceUsd}. ${PROGRAMME.internship}.\n\nIf you would like to continue, reply to this message and we will send your application link. You can also ask us any question first.\n\nKind regards,\nGIP Admissions`;
      if (llmProvider()) {
        const better = await complete(`Rewrite this admissions email to sound warm and personal. Keep every fact exactly as given and add no new facts, promises, accreditation, discounts or guarantees. Keep it under 160 words. Return only the email.`, [{ role: 'user', content: body }], 400);
        if (better && !violatesClaims(better) && better.includes(String(PROGRAMME.priceUsd))) { body = better; polished++; }
      }
      await draftOutreach(p.id, { channel: p.preferred_channel === 'whatsapp' ? 'whatsapp' : 'email', purpose: 'enquiry_reply', subject: `Your enquiry: ${PROGRAMME.name}`, body, agent: 'admissions_assistant' }, null);
      drafted++;
    }
    await log('info', `Drafted ${drafted} replies for human approval${polished ? ` (${polished} reworded by ${llmProvider()})` : ''}`);
    return { drafted, awaiting_approval: drafted, engine: llmProvider() ? `template + ${llmProvider()} wording` : 'built-in template' };
  },
  async campaign_analytics({ campaignId, log }) {
    const out: any = {};
    for (const mode of ['live', 'all'] as const) {
      const f = await funnel(campaignId, mode);
      await q(`INSERT INTO campaign_metrics(campaign_id, metric_date, discovered, evidence_backed, enquiries, qualified, applications, enrolments, revenue, cost, includes_demo)
        VALUES ($1,current_date,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (campaign_id, metric_date, includes_demo) DO UPDATE SET
        discovered=$2, evidence_backed=$3, enquiries=$4, qualified=$5, applications=$6, enrolments=$7, revenue=$8, cost=$9, computed_at=now()`,
        [campaignId, f.discovered, f.evidence_backed, f.enquiries, f.qualified, f.applications, f.enrolments, f.revenue, f.cost, mode === 'all']);
      out[mode] = { ...f, ...conversions(f) };
    }
    await log('info', 'Campaign metrics snapshot saved');
    return out;
  },
  async feedback({ campaignId, log }) {
    const MIN = 20; // minimum enquiries in a group before GODI draws any conclusion
    const groups = await q(`SELECT 'source' dim, s.name label, count(*)::int enquiries, count(e.id)::int enrolments FROM prospects p JOIN sources s ON s.id=p.source_id LEFT JOIN enrolments e ON e.prospect_id=p.id
        WHERE p.campaign_id=$1 AND NOT p.is_demo AND EXISTS (SELECT 1 FROM enquiries q WHERE q.prospect_id=p.id) GROUP BY s.name
      UNION ALL SELECT 'background', p.role_category, count(*)::int, count(e.id)::int FROM prospects p LEFT JOIN enrolments e ON e.prospect_id=p.id
        WHERE p.campaign_id=$1 AND NOT p.is_demo AND EXISTS (SELECT 1 FROM enquiries q WHERE q.prospect_id=p.id) GROUP BY p.role_category`, [campaignId]);
    const total = groups.filter((g) => g.dim === 'source').reduce((a, g) => ({ e: a.e + g.enquiries, n: a.n + g.enrolments }), { e: 0, n: 0 });
    const base = rate(total.n, total.e);
    // Wilson 95% interval: a group is only called better/worse when its interval excludes the overall rate.
    const wilson = (k: number, n: number) => { const z = 1.96, p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - m) / d, (c + m) / d]; };
    const findings = groups.map((g) => {
      if (g.enquiries < MIN || base == null) return { ...g, verdict: 'insufficient data', needed: Math.max(0, MIN - g.enquiries) };
      const [lo, hi] = wilson(g.enrolments, g.enquiries);
      return { ...g, rate: g.enrolments / g.enquiries, ci: [lo, hi], verdict: lo > base ? 'converts better than average' : hi < base ? 'converts worse than average' : 'no significant difference' };
    });
    const recs = findings.filter((f: any) => f.verdict.startsWith('converts')).map((f: any) => `${f.verdict === 'converts better than average' ? 'Invest more in' : 'Review'} ${f.dim} "${f.label}" (${f.enrolments}/${f.enquiries} enrolled).`);
    await log('info', recs.length ? `${recs.length} evidence-based recommendation(s)` : 'Not enough real outcomes yet to recommend changes');
    return { overall_rate: base, real_enquiries: total.e, real_enrolments: total.n, min_group_size: MIN, findings, recommendations: recs.length ? recs : ['Not enough verified outcomes yet. GODI will recommend changes once groups reach 20 real enquiries.'] };
  },
};

export async function runAgent(agent: string, opts: { campaignId?: string; actor?: string | null; trigger?: 'manual' | 'schedule' | 'event' | 'api' } = {}) {
  if (!runners[agent]) throw new Error('Unknown agent');
  const campaignId = opts.campaignId || (await defaultCampaign())?.id;
  const ctl = await one(`SELECT paused FROM agent_controls WHERE agent=$1`, [agent]);
  const job = (await one(`INSERT INTO agent_jobs(agent, status, campaign_id, trigger, requested_by, started_at) VALUES ($1,$2,$3,$4,$5, now()) RETURNING id`,
    [agent, ctl?.paused ? 'needs_config' : 'running', campaignId, opts.trigger || 'manual', opts.actor ?? null]))!;
  const log = async (level: 'info' | 'warn' | 'error', message: string, data?: any) => { await q(`INSERT INTO agent_logs(job_id, level, message, data) VALUES ($1,$2,$3,$4)`, [job.id, level, message, data ? JSON.stringify(data) : null]); };
  if (ctl?.paused) { await log('warn', 'Agent is paused by an administrator'); await q(`UPDATE agent_jobs SET finished_at=now(), error='paused' WHERE id=$1`, [job.id]); return { id: job.id, status: 'paused' }; }
  try {
    const output = await runners[agent]({ jobId: job.id, campaignId, log });
    await q(`UPDATE agent_jobs SET status='succeeded', output=$2, finished_at=now() WHERE id=$1`, [job.id, JSON.stringify(output)]);
    await audit(opts.actor ?? null, `agent.${agent}`, 'agent_job', job.id, { trigger: opts.trigger || 'manual' }, undefined, opts.actor ? undefined : `agent:${agent}`);
    return { id: job.id, status: 'succeeded', output };
  } catch (e: any) {
    await log('error', e.message);
    await q(`UPDATE agent_jobs SET status='failed', error=$2, finished_at=now() WHERE id=$1`, [job.id, e.message]);
    return { id: job.id, status: 'failed', error: e.message };
  }
}
export const AGENT_ORDER = ['market_research', 'signal_extraction', 'prospect_classification', 'evidence_review', 'lead_prioritisation', 'admissions_assistant', 'campaign_analytics', 'feedback'];
export async function runAll(trigger: 'schedule' | 'manual' | 'api', actor: string | null = null) {
  const out: any[] = [];
  for (const a of AGENT_ORDER) out.push({ agent: a, ...(await runAgent(a, { trigger, actor })) });
  await q(`SELECT godi_purge_expired()`);
  return out;
}
