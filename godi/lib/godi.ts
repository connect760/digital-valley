import 'server-only';
import crypto from 'node:crypto';
import type { PoolClient } from 'pg';
import { q, one, tx, audit } from './db';
import { computePSS, finalise, WEIGHTS, MODEL_VERSION } from './pss.mjs';
import { transitionBlocker, STAGES } from './pipeline.mjs';
import { classifyRole, extractSignals, lifetimeDays } from './intel.mjs';
import { CONSENT_WORDING } from './programme.mjs';
import { parseCSV, validateImport, EMAIL_RE } from './csv.mjs';

export class GodiError extends Error { status: number; constructor(msg: string, status = 400) { super(msg); this.status = status; } }
type C = PoolClient;
const hash = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
export const CAMPAIGN_CODE = 'GODI-UAE-GIP-001';

export async function defaultCampaign() {
  return one(`SELECT * FROM campaigns WHERE code = $1`, [CAMPAIGN_CODE]);
}
export async function sourceByCode(code: string) { return one(`SELECT * FROM sources WHERE code = $1`, [code]); }

// ---------------------------------------------------------------- prospects
export type NewProspect = {
  campaign_id?: string; source_id?: string; source_code?: string;
  full_name: string; email?: string; phone?: string; country?: string; city?: string;
  professional_role?: string; ai_experience?: string; background?: string; learning_objective?: string; reason_for_interest?: string;
  preferred_contact?: string; organisation_name?: string; profile_url?: string;
  evidence?: { type: string; excerpt: string; source_url?: string; observed_at?: string };
  consent_enquiry?: boolean; consent_marketing?: boolean; consent_wording?: { enquiry?: string; marketing?: string; version?: string }; consent_method?: string;
  enquiry?: { channel: 'landing_page' | 'api' | 'import' | 'manual'; message?: string; payload?: any };
  referral_code?: string; is_demo?: boolean; ip?: string; owner_user_id?: string;
};

export async function findDuplicate(c: C | null, email?: string, phone?: string) {
  const e = (email || '').trim().toLowerCase(), p = (phone || '').replace(/[^0-9]/g, '');
  if (!e && p.length < 7) return null;
  const sql = `SELECT id, ref, full_name FROM prospects WHERE duplicate_of IS NULL AND ((email_norm <> '' AND email_norm = $1) OR (length($2) >= 7 AND phone_norm = $2)) LIMIT 1`;
  return c ? (await c.query(sql, [e, p])).rows[0] ?? null : one(sql, [e, p]);
}

/** Creates a prospect with its profile, evidence, consents, enquiry and signals, then scores it. Merges into an existing record on duplicate email/phone. */
export async function createProspect(input: NewProspect, actor: string | null, label?: string) {
  if (!input.full_name?.trim()) throw new GodiError('Full name is required');
  if (input.email && !EMAIL_RE.test(input.email.trim())) throw new GodiError('Email address is not valid');
  if (input.ai_experience && !['none', 'beginner', 'intermediate', 'advanced', 'unknown'].includes(input.ai_experience)) throw new GodiError('Unknown AI experience level');
  const camp = input.campaign_id ? await one('SELECT * FROM campaigns WHERE id=$1', [input.campaign_id]) : await defaultCampaign();
  if (!camp) throw new GodiError('Campaign not found', 404);
  const src = input.source_id ? await one('SELECT * FROM sources WHERE id=$1', [input.source_id]) : await sourceByCode(input.source_code || 'manual');
  if (!src) throw new GodiError('Source not found', 404);
  if (src.permission_status === 'not_permitted') throw new GodiError('This source is marked "not permitted": its records cannot be processed');

  const result = await tx(async (c) => {
    const dup = await findDuplicate(c, input.email, input.phone);
    const role = classifyRole(input.professional_role);
    let ref: any = null;
    if (input.referral_code) ref = (await c.query(`SELECT id FROM referrals WHERE code=$1 AND active`, [input.referral_code.toUpperCase().trim()])).rows[0] ?? null;
    let id: string, merged = false;
    if (dup) {
      id = dup.id; merged = true;
      await c.query(`UPDATE prospects SET last_interaction_at = now(), professional_role = coalesce(nullif($2,''), professional_role),
        role_category = CASE WHEN $3 <> 'unknown' THEN $3 ELSE role_category END,
        ai_experience = CASE WHEN coalesce($4,'unknown') <> 'unknown' THEN $4 ELSE ai_experience END, country = coalesce(nullif($5,''), country), city = coalesce(nullif($6,''), city),
        updated_at = now() WHERE id = $1`, [id, input.professional_role || '', role.category, input.ai_experience || 'unknown', input.country || '', input.city || '']);
    } else {
      const r = await c.query(`INSERT INTO prospects(organization_id, campaign_id, full_name, email, phone, country, city, professional_role, role_category, ai_experience,
        source_id, referral_id, is_demo, created_by, owner_user_id, last_interaction_at)
        VALUES ($1,$2,$3,nullif($4,''),nullif($5,''),nullif($6,''),nullif($7,''),nullif($8,''),$9,$10,$11,$12,$13,$14,$15, now()) RETURNING id, ref`,
        [camp.organization_id, camp.id, input.full_name.trim(), (input.email || '').trim().toLowerCase(), (input.phone || '').trim(), input.country || '', input.city || '',
          input.professional_role || '', role.category, input.ai_experience || 'unknown', src.id, ref?.id ?? null, !!input.is_demo, actor, input.owner_user_id ?? null]);
      id = r.rows[0].id;
      await c.query(`INSERT INTO admissions_status(prospect_id, from_stage, to_stage, reason, changed_by) VALUES ($1,null,'discovered',$2,$3)`, [id, `Captured from ${src.name}`, actor]);
    }
    await c.query(`INSERT INTO prospect_profiles(prospect_id, background, learning_objective, reason_for_interest, organisation_name, profile_url)
      VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (prospect_id) DO UPDATE SET background = coalesce(EXCLUDED.background, prospect_profiles.background),
      learning_objective = coalesce(EXCLUDED.learning_objective, prospect_profiles.learning_objective), reason_for_interest = coalesce(EXCLUDED.reason_for_interest, prospect_profiles.reason_for_interest),
      organisation_name = coalesce(EXCLUDED.organisation_name, prospect_profiles.organisation_name), profile_url = coalesce(EXCLUDED.profile_url, prospect_profiles.profile_url), updated_at = now()`,
      [id, input.background || null, input.learning_objective || null, input.reason_for_interest || null, input.organisation_name || null, input.profile_url || null]);
    if (input.preferred_contact) await c.query(`INSERT INTO contact_preferences(prospect_id, preferred_channel) VALUES ($1,$2)
      ON CONFLICT (prospect_id) DO UPDATE SET preferred_channel = $2, updated_at = now()`, [id, input.preferred_contact]);
    let evidenceId: string | null = null;
    if (input.evidence?.excerpt?.trim()) evidenceId = await addEvidenceTx(c, id, src.id, input.evidence, actor, !!input.is_demo);
    if (input.consent_enquiry !== undefined || input.consent_marketing !== undefined) {
      const w = input.consent_wording || {};
      if (input.consent_enquiry !== undefined) await c.query(`INSERT INTO consent_records(prospect_id, purpose, granted, wording_version, wording_text, source_id, capture_method, ip_hash, recorded_by)
        VALUES ($1,'enquiry_processing',$2,$3,$4,$5,$6,$7,$8)`, [id, !!input.consent_enquiry, w.version || CONSENT_WORDING.version, w.enquiry || CONSENT_WORDING.enquiry, src.id, input.consent_method || 'form_checkbox', input.ip ? hash(input.ip).slice(0, 16) : null, actor]);
      if (input.consent_marketing !== undefined) await c.query(`INSERT INTO consent_records(prospect_id, purpose, granted, wording_version, wording_text, source_id, capture_method, ip_hash, recorded_by)
        VALUES ($1,'marketing',$2,$3,$4,$5,$6,$7,$8)`, [id, !!input.consent_marketing, w.version || CONSENT_WORDING.version, w.marketing || CONSENT_WORDING.marketing, src.id, input.consent_method || 'form_checkbox', input.ip ? hash(input.ip).slice(0, 16) : null, actor]);
    }
    if (input.enquiry) {
      await c.query(`INSERT INTO enquiries(prospect_id, campaign_id, source_id, channel, message, payload, is_demo) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [id, camp.id, src.id, input.enquiry.channel, input.enquiry.message || null, JSON.stringify(input.enquiry.payload || {}), !!input.is_demo]);
      await autoAdvance(c, id, actor, 'Voluntary enquiry received');
    }
    const pr = (await c.query('SELECT ref FROM prospects WHERE id=$1', [id])).rows[0];
    await audit(actor, merged ? 'prospect.merged_duplicate' : 'prospect.created', 'prospect', id, { ref: pr.ref, source: src.code, evidence: !!evidenceId, enquiry: !!input.enquiry }, c, label);
    return { id, ref: pr.ref, merged };
  });
  await rescore(result.id, null);
  return result;
}

async function addEvidenceTx(c: C, prospectId: string, sourceId: string, e: NonNullable<NewProspect['evidence']>, actor: string | null, demo = false) {
  const observed = e.observed_at ? new Date(e.observed_at) : new Date();
  if (isNaN(+observed)) throw new GodiError('Evidence date is not valid');
  const r = await c.query(`INSERT INTO evidence_records(prospect_id, source_id, source_url, evidence_type, excerpt, observed_at, content_hash, is_demo, created_by)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`, [prospectId, sourceId, e.source_url || null, e.type, e.excerpt.trim().slice(0, 4000), observed, hash(e.excerpt.trim()), demo, actor]);
  const evId = r.rows[0].id;
  const camp = (await c.query('SELECT campaign_id FROM prospects WHERE id=$1', [prospectId])).rows[0];
  for (const s of extractSignals({ evidence_type: e.type, excerpt: e.excerpt })) {
    await c.query(`INSERT INTO prospect_signals(prospect_id, campaign_id, evidence_id, signal_type, origin, source_id, source_url, observed_at, evidence_excerpt, confidence, expires_at, created_by_agent)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$8::timestamptz + make_interval(days => $11),'signal_extraction') ON CONFLICT DO NOTHING`,
      [prospectId, camp.campaign_id, evId, s.signal_type, s.origin, sourceId, e.source_url || null, observed, s.excerpt, s.confidence, lifetimeDays(s.signal_type)]);
  }
  return evId;
}
export async function addEvidence(prospectId: string, e: { type: string; excerpt: string; source_url?: string; observed_at?: string; source_id?: string }, actor: string) {
  const p = await one('SELECT id, source_id, is_demo FROM prospects WHERE id=$1', [prospectId]);
  if (!p) throw new GodiError('Prospect not found', 404);
  if (!e.excerpt?.trim()) throw new GodiError('Evidence text is required');
  const id = await tx(async (c) => { const id = await addEvidenceTx(c, prospectId, e.source_id || p.source_id, e, actor, p.is_demo); await audit(actor, 'evidence.added', 'prospect', prospectId, { evidence_id: id, type: e.type }, c); return id; });
  await rescore(prospectId, null);
  return id;
}

/** Moves early stages forward automatically when the facts support it (never past "enquiry_received"). */
async function autoAdvance(c: C, id: string, actor: string | null, reason: string) {
  const p = (await c.query('SELECT stage FROM prospects WHERE id=$1', [id])).rows[0];
  const target = 'enquiry_received';
  if (STAGES.indexOf(p.stage) >= STAGES.indexOf(target) || ['not_interested', 'not_suitable'].includes(p.stage)) return;
  await c.query(`UPDATE prospects SET stage=$2 WHERE id=$1`, [id, target]);
  await c.query(`INSERT INTO admissions_status(prospect_id, from_stage, to_stage, reason, changed_by) VALUES ($1,$2,$3,$4,$5)`, [id, p.stage, target, reason, actor]);
}

// ---------------------------------------------------------------- facts, stages
export async function facts(id: string) {
  return one(`SELECT p.stage,
    (SELECT count(*)::int FROM evidence_records WHERE prospect_id=p.id) "evidenceCount",
    (SELECT count(*)::int FROM verification_reviews WHERE prospect_id=p.id AND decision='approve') "approvedEvidence",
    (SELECT granted AND withdrawn_at IS NULL FROM consent_records WHERE prospect_id=p.id AND purpose='enquiry_processing' ORDER BY captured_at DESC LIMIT 1) "enquiryConsent",
    (SELECT granted AND withdrawn_at IS NULL FROM consent_records WHERE prospect_id=p.id AND purpose='marketing' ORDER BY captured_at DESC LIMIT 1) "marketingConsent",
    coalesce((SELECT do_not_contact FROM contact_preferences WHERE prospect_id=p.id), false) "doNotContact",
    (SELECT count(*)::int FROM enquiries WHERE prospect_id=p.id) enquiries,
    (SELECT count(*)::int FROM outreach_events WHERE prospect_id=p.id AND direction='outbound' AND status='sent') contacted,
    (SELECT count(*)::int FROM applications WHERE prospect_id=p.id AND status <> 'withdrawn') applications,
    (SELECT count(*)::int FROM payments WHERE prospect_id=p.id AND status='confirmed') "confirmedPayment",
    (SELECT count(*)::int FROM enrolments WHERE prospect_id=p.id) enrolment
    FROM prospects p WHERE p.id=$1`, [id]);
}
export async function moveStage(id: string, to: string, reason: string, actor: string) {
  const f = await facts(id);
  if (!f) throw new GodiError('Prospect not found', 404);
  const block = transitionBlocker(f.stage, to, f);
  if (block) throw new GodiError(block, 409);
  if ((to === 'not_interested' || to === 'not_suitable') && !reason?.trim()) throw new GodiError('Give a reason for closing this lead');
  await tx(async (c) => {
    await c.query(`UPDATE prospects SET stage=$2, lost_reason = CASE WHEN $2 IN ('not_interested','not_suitable') THEN $3 ELSE lost_reason END WHERE id=$1`, [id, to, reason || null]);
    await c.query(`INSERT INTO admissions_status(prospect_id, from_stage, to_stage, reason, changed_by) VALUES ($1,$2,$3,$4,$5)`, [id, f.stage, to, reason || null, actor]);
    await audit(actor, 'prospect.stage', 'prospect', id, { from: f.stage, to, reason }, c);
  });
}
export async function updateProspect(id: string, patch: Record<string, any>, actor: string) {
  const allowed = ['full_name', 'phone', 'country', 'city', 'professional_role', 'ai_experience', 'owner_user_id', 'follow_up_at'];
  const keys = Object.keys(patch).filter((k) => allowed.includes(k));
  if (patch.email !== undefined) {
    if (patch.email && !EMAIL_RE.test(patch.email)) throw new GodiError('Email address is not valid');
    keys.push('email'); patch.email = (patch.email || '').toLowerCase() || null;
  }
  if (!keys.length) throw new GodiError('Nothing to update');
  if (patch.ai_experience && !['none', 'beginner', 'intermediate', 'advanced', 'unknown'].includes(patch.ai_experience)) throw new GodiError('Unknown AI experience level');
  const before = await one(`SELECT ${keys.join(',')} FROM prospects WHERE id=$1`, [id]);
  if (!before) throw new GodiError('Prospect not found', 404);
  const sets = keys.map((k, i) => `${k} = $${i + 2}`);
  if (keys.includes('professional_role')) { sets.push(`role_category = $${keys.length + 2}`); }
  const vals = keys.map((k) => (patch[k] === '' ? null : patch[k]));
  if (keys.includes('professional_role')) vals.push(classifyRole(patch.professional_role).category);
  await q(`UPDATE prospects SET ${sets.join(', ')}, updated_at = now() WHERE id = $1`, [id, ...vals]);
  await audit(actor, 'prospect.updated', 'prospect', id, { before, after: Object.fromEntries(keys.map((k) => [k, patch[k]])) });
  await rescore(id, null);
}

// ---------------------------------------------------------------- scoring
export async function rescore(id: string, actor: string | null) {
  const p = await one(`SELECT p.*, pp.learning_objective, pp.reason_for_interest, cp.preferred_channel, coalesce(cp.do_not_contact,false) do_not_contact
    FROM prospects p LEFT JOIN prospect_profiles pp ON pp.prospect_id=p.id LEFT JOIN contact_preferences cp ON cp.prospect_id=p.id WHERE p.id=$1`, [id]);
  if (!p) throw new GodiError('Prospect not found', 404);
  const [ev, sig, cons, inbound] = await Promise.all([
    q(`SELECT id, evidence_type, observed_at FROM evidence_records WHERE prospect_id=$1`, [id]),
    q(`SELECT id, evidence_id, signal_type, origin, review_status, observed_at, expires_at FROM prospect_signals WHERE prospect_id=$1`, [id]),
    q(`SELECT purpose, granted, withdrawn_at, captured_at FROM consent_records WHERE prospect_id=$1`, [id]),
    q(`SELECT o.id, o.created_at, (SELECT e.id FROM evidence_records e WHERE e.prospect_id=o.prospect_id AND e.evidence_type='inbound_message' ORDER BY abs(extract(epoch FROM e.observed_at - o.created_at)) LIMIT 1) evidence_id
       FROM outreach_events o WHERE o.prospect_id=$1 AND o.direction='inbound'`, [id]),
  ]);
  const r = computePSS(p, ev, sig, cons, inbound);
  // Keep human adjustments that are still current.
  const prev = await q(`SELECT sc.component, sc.value, sc.adjusted_by, sc.adjusted_reason FROM score_components sc JOIN prospect_scores s ON s.id=sc.score_id
    WHERE s.prospect_id=$1 AND s.is_current AND sc.adjusted_by IS NOT NULL`, [id]);
  const engine: Record<string, number> = Object.fromEntries(Object.entries(r.components).map(([k, c]: any) => [k, c.value]));
  for (const a of prev) Object.assign(r.components[a.component], { value: Number(a.value), adjusted_by: a.adjusted_by, adjusted_reason: a.adjusted_reason });
  const fin = finalise(r.components);
  return writeScore(id, fin, engine, prev.length ? 'human_adjustment' : 'engine', actor, prev.length ? 'Engine recalculated; human adjustments kept' : 'Engine calculation');
}
async function writeScore(id: string, fin: any, engine: Record<string, number>, by: string, actor: string | null, reason: string) {
  return tx(async (c) => {
    await c.query(`UPDATE prospect_scores SET is_current=false WHERE prospect_id=$1 AND is_current`, [id]);
    const s = (await c.query(`INSERT INTO prospect_scores(prospect_id, pss, band, model_version, computed_by, reason, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [id, fin.pss, fin.band, MODEL_VERSION, by, reason, actor])).rows[0];
    for (const [k, comp] of Object.entries<any>(fin.components))
      await c.query(`INSERT INTO score_components(score_id, component, value, weight, engine_value, reasoning, evidence_ids, adjusted_by, adjusted_reason) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [s.id, k, comp.value, (WEIGHTS as any)[k], engine[k] ?? comp.value, comp.reasoning, comp.evidence || [], comp.adjusted_by || null, comp.adjusted_reason || null]);
    return { score_id: s.id, ...fin };
  });
}
export async function adjustScore(id: string, component: string, value: number, reason: string, actor: string) {
  if (!['B', 'I', 'E', 'F', 'R'].includes(component)) throw new GodiError('Unknown score component');
  if (!(value >= 0 && value <= 100)) throw new GodiError('Score must be between 0 and 100');
  if (!reason?.trim() || reason.trim().length < 8) throw new GodiError('Explain the adjustment (at least 8 characters)');
  const cur = await q(`SELECT sc.* FROM score_components sc JOIN prospect_scores s ON s.id=sc.score_id WHERE s.prospect_id=$1 AND s.is_current`, [id]);
  if (!cur.length) await rescore(id, actor);
  const rows = cur.length ? cur : await q(`SELECT sc.* FROM score_components sc JOIN prospect_scores s ON s.id=sc.score_id WHERE s.prospect_id=$1 AND s.is_current`, [id]);
  const comps: any = {}, engine: Record<string, number> = {};
  for (const r of rows) { comps[r.component] = { value: Number(r.value), reasoning: r.reasoning, evidence: r.evidence_ids, adjusted_by: r.adjusted_by, adjusted_reason: r.adjusted_reason }; engine[r.component] = Number(r.engine_value); }
  const old = comps[component].value;
  Object.assign(comps[component], { value: Math.round(value), adjusted_by: actor, adjusted_reason: reason.trim() });
  const fin = finalise(comps);
  const r = await writeScore(id, fin, engine, 'human_adjustment', actor, `${component} ${old} → ${Math.round(value)}: ${reason.trim()}`);
  await audit(actor, 'score.adjusted', 'prospect', id, { component, from: old, to: Math.round(value), reason, pss: fin.pss });
  return r;
}

// ---------------------------------------------------------------- review, consent, outreach
export async function review(id: string, decision: string, note: string, actor: string, target: { signal_id?: string; evidence_id?: string } = {}) {
  const ok = ['approve', 'reject', 'request_evidence', 'duplicate', 'outdated', 'permission_unavailable'];
  if (!ok.includes(decision)) throw new GodiError('Unknown review decision');
  await tx(async (c) => {
    await c.query(`INSERT INTO verification_reviews(prospect_id, signal_id, evidence_id, decision, note, reviewer_user_id) VALUES ($1,$2,$3,$4,$5,$6)`,
      [id, target.signal_id || null, target.evidence_id || null, decision, note || null, actor]);
    const status = { approve: 'approved', reject: 'rejected', request_evidence: 'needs_evidence', duplicate: 'duplicate', outdated: 'outdated', permission_unavailable: null }[decision];
    if (status) {
      if (target.signal_id) await c.query(`UPDATE prospect_signals SET review_status=$2 WHERE id=$1 AND prospect_id=$3`, [target.signal_id, status, id]);
      else if (target.evidence_id) await c.query(`UPDATE prospect_signals SET review_status=$2 WHERE evidence_id=$1 AND prospect_id=$3`, [target.evidence_id, status, id]);
      else await c.query(`UPDATE prospect_signals SET review_status=$2 WHERE prospect_id=$1 AND review_status='pending'`, [id, status]);
    }
    if (decision === 'permission_unavailable') await c.query(`INSERT INTO contact_preferences(prospect_id, do_not_contact) VALUES ($1,true) ON CONFLICT (prospect_id) DO UPDATE SET do_not_contact=true, updated_at=now()`, [id]);
    if (decision === 'duplicate' && !target.signal_id && !target.evidence_id) {
      const p = (await c.query('SELECT email_norm, phone_norm FROM prospects WHERE id=$1', [id])).rows[0];
      const orig = (await c.query(`SELECT id FROM prospects WHERE id<>$1 AND duplicate_of IS NULL AND ((email_norm<>'' AND email_norm=$2) OR (length($3)>=7 AND phone_norm=$3)) ORDER BY created_at LIMIT 1`, [id, p.email_norm, p.phone_norm])).rows[0];
      await c.query(`UPDATE prospects SET duplicate_of=$2 WHERE id=$1`, [id, orig?.id ?? null]);
    }
    const p = (await c.query('SELECT stage FROM prospects WHERE id=$1', [id])).rows[0];
    if (decision === 'approve' && p.stage === 'discovered') {
      await c.query(`UPDATE prospects SET stage='evidence_reviewed' WHERE id=$1`, [id]);
      await c.query(`INSERT INTO admissions_status(prospect_id, from_stage, to_stage, reason, changed_by) VALUES ($1,'discovered','evidence_reviewed','Evidence approved',$2)`, [id, actor]);
    }
    await audit(actor, `review.${decision}`, 'prospect', id, { ...target, note }, c);
  });
  await rescore(id, null);
}
export async function recordConsent(id: string, purpose: 'enquiry_processing' | 'marketing', granted: boolean, wording: string, method: string, actor: string) {
  if (!wording?.trim()) throw new GodiError('Record the exact consent wording the person agreed to');
  if (!method?.trim()) throw new GodiError('Record how consent was captured');
  if (granted) await q(`INSERT INTO consent_records(prospect_id, purpose, granted, wording_version, wording_text, capture_method, recorded_by) VALUES ($1,$2,true,'staff-recorded',$3,$4,$5)`, [id, purpose, wording, method, actor]);
  else await q(`UPDATE consent_records SET withdrawn_at = now() WHERE prospect_id=$1 AND purpose=$2 AND withdrawn_at IS NULL`, [id, purpose]);
  if (!granted && purpose === 'enquiry_processing') await q(`INSERT INTO contact_preferences(prospect_id, do_not_contact) VALUES ($1,true) ON CONFLICT (prospect_id) DO UPDATE SET do_not_contact=true, updated_at=now()`, [id]);
  await audit(actor, granted ? 'consent.recorded' : 'consent.withdrawn', 'prospect', id, { purpose, method });
  await rescore(id, null);
}
export async function draftOutreach(id: string, d: { channel: string; purpose: string; subject?: string; body: string; agent?: string }, actor: string | null) {
  if (!d.body?.trim()) throw new GodiError('Message text is required');
  const r = await one(`INSERT INTO outreach_events(prospect_id, channel, direction, purpose, status, subject, body, drafted_by_agent, created_by)
    VALUES ($1,$2,'outbound',$3,'pending_approval',$4,$5,$6,$7) RETURNING id`, [id, d.channel, d.purpose, d.subject || null, d.body, d.agent || null, actor]);
  await audit(actor, 'outreach.drafted', 'prospect', id, { outreach_id: r!.id, agent: d.agent }, undefined, d.agent ? `agent:${d.agent}` : undefined);
  return r!.id as string;
}
export async function decideOutreach(outreachId: string, decision: 'approve' | 'reject' | 'sent', actor: string, body?: string) {
  const o = await one(`SELECT * FROM outreach_events WHERE id=$1`, [outreachId]);
  if (!o) throw new GodiError('Message not found', 404);
  if (decision === 'reject') await q(`UPDATE outreach_events SET status='rejected' WHERE id=$1`, [outreachId]);
  if (decision === 'approve') {
    if (o.status !== 'pending_approval') throw new GodiError('Only pending messages can be approved', 409);
    await q(`UPDATE outreach_events SET status='approved', approved_by=$2, approved_at=now(), body=coalesce($3, body) WHERE id=$1`, [outreachId, actor, body || null]);
  }
  if (decision === 'sent') {
    if (o.status !== 'approved') throw new GodiError('Approve the message before marking it sent', 409);
    try { await q(`UPDATE outreach_events SET status='sent', sent_at=now() WHERE id=$1`, [outreachId]); }
    catch (e: any) { throw new GodiError(e.message.replace(/^.*?: /, ''), 409); }
    await q(`UPDATE prospects SET first_contact_at = coalesce(first_contact_at, now()), last_interaction_at = now() WHERE id=$1`, [o.prospect_id]);
    const f = await facts(o.prospect_id);
    if (f && ['contact_permitted', 'interested', 'evidence_reviewed'].includes(f.stage) && !transitionBlocker(f.stage, 'contacted', f))
      await moveStage(o.prospect_id, 'contacted', 'Approved message sent', actor);
  }
  await audit(actor, `outreach.${decision}`, 'prospect', o.prospect_id, { outreach_id: outreachId });
}
export async function logInbound(id: string, channel: string, body: string, actor: string) {
  if (!body?.trim()) throw new GodiError('Message text is required');
  const p = await one('SELECT source_id FROM prospects WHERE id=$1', [id]);
  if (!p) throw new GodiError('Prospect not found', 404);
  await tx(async (c) => {
    await c.query(`INSERT INTO outreach_events(prospect_id, channel, direction, purpose, status, body, created_by) VALUES ($1,$2,'inbound','note','logged',$3,$4)`, [id, channel, body, actor]);
    await addEvidenceTx(c, id, p.source_id, { type: 'inbound_message', excerpt: body }, actor);
    await c.query(`UPDATE prospects SET last_interaction_at=now() WHERE id=$1`, [id]);
    await audit(actor, 'outreach.inbound_logged', 'prospect', id, { channel }, c);
  });
  await rescore(id, null);
}

// ---------------------------------------------------------------- admissions
export async function recordApplication(id: string, actor: string | null, notes?: string) {
  const f = await facts(id);
  if (!f) throw new GodiError('Prospect not found', 404);
  if (!f.enquiryConsent) throw new GodiError('An application needs the applicant’s consent to process their details', 409);
  if (f.applications) throw new GodiError('This prospect already has an open application', 409);
  if (['not_interested', 'not_suitable', 'enrolled'].includes(f.stage)) throw new GodiError(`Cannot apply from stage "${f.stage}"`, 409);
  const p = await one('SELECT campaign_id, source_id, full_name FROM prospects WHERE id=$1', [id]);
  const app = await tx(async (c) => {
    const a = (await c.query(`INSERT INTO applications(prospect_id, campaign_id, notes, created_by) VALUES ($1,$2,$3,$4) RETURNING id, ref`, [id, p.campaign_id, notes || null, actor])).rows[0];
    await addEvidenceTx(c, id, p.source_id, { type: 'application', excerpt: `Application ${a.ref} submitted for the AI Architect & Strategic Advisor Certification.${notes ? ' ' + notes : ''}` }, actor);
    if (!f.enquiries) await c.query(`INSERT INTO enquiries(prospect_id, campaign_id, source_id, channel, message) VALUES ($1,$2,$3,'manual','Application recorded')`, [id, p.campaign_id, p.source_id]);
    const cur = (await c.query('SELECT stage FROM prospects WHERE id=$1', [id])).rows[0].stage;
    await c.query(`UPDATE prospects SET stage='application_submitted', application_at=now(), last_interaction_at=now() WHERE id=$1`, [id]);
    await c.query(`INSERT INTO admissions_status(prospect_id, from_stage, to_stage, reason, changed_by) VALUES ($1,$2,'application_submitted',$3,$4)`, [id, cur, `Application ${a.ref}`, actor]);
    await audit(actor, 'application.submitted', 'prospect', id, { application: a.ref }, c);
    return a;
  });
  await rescore(id, null);
  return app;
}
export async function requestPayment(id: string, actor: string | null) {
  const app = await one(`SELECT a.*, c.price_usd FROM applications a JOIN campaigns c ON c.id=a.campaign_id WHERE a.prospect_id=$1 AND a.status <> 'withdrawn' ORDER BY submitted_at DESC LIMIT 1`, [id]);
  if (!app) throw new GodiError('Record an application first', 409);
  const existing = await one(`SELECT * FROM payments WHERE application_id=$1 AND status IN ('pending','confirmed')`, [app.id]);
  if (existing) return existing;
  const pay = await tx(async (c) => {
    const pay = (await c.query(`INSERT INTO payments(prospect_id, application_id, amount, currency, status, created_by) VALUES ($1,$2,$3,'USD','pending',$4) RETURNING *`, [id, app.id, app.price_usd, actor])).rows[0];
    const cur = (await c.query('SELECT stage FROM prospects WHERE id=$1', [id])).rows[0].stage;
    if (cur !== 'payment_pending') {
      await c.query(`UPDATE prospects SET stage='payment_pending' WHERE id=$1`, [id]);
      await c.query(`INSERT INTO admissions_status(prospect_id, from_stage, to_stage, reason, changed_by) VALUES ($1,$2,'payment_pending','Tuition payment requested',$3)`, [id, cur, actor]);
    }
    await audit(actor, 'payment.requested', 'prospect', id, { amount: app.price_usd, application: app.ref }, c);
    return pay;
  });
  return pay;
}
/** Confirms a payment. By a person: needs the provider's transaction reference. By a provider webhook: verified_by_provider. */
export async function confirmPayment(paymentId: string, reference: string, actor: string | null, opts: { provider?: string; verified?: boolean; method?: string } = {}) {
  if (!reference?.trim()) throw new GodiError('Enter the payment provider’s transaction reference');
  if (!actor && !opts.verified) throw new GodiError('Payment confirmation needs a person or a verified provider notification', 403);
  const pay = await one(`SELECT * FROM payments WHERE id=$1`, [paymentId]);
  if (!pay) throw new GodiError('Payment not found', 404);
  if (pay.status === 'confirmed') return pay;
  if (pay.status !== 'pending') throw new GodiError(`Payment is ${pay.status}`, 409);
  try {
    await q(`UPDATE payments SET status='confirmed', external_reference=$2, provider=$3, method=$4, verified_by_provider=$5, confirmed_by=$6, confirmed_at=now() WHERE id=$1`,
      [paymentId, reference.trim(), opts.provider || 'manual', opts.method || null, !!opts.verified, actor]);
  } catch (e: any) { if (/unique/i.test(e.message)) throw new GodiError('This transaction reference is already used by another payment', 409); throw e; }
  await audit(actor, 'payment.confirmed', 'prospect', pay.prospect_id, { payment: paymentId, reference, provider: opts.provider || 'manual', verified: !!opts.verified }, undefined, actor ? undefined : `provider:${opts.provider}`);
  return one(`SELECT * FROM payments WHERE id=$1`, [paymentId]);
}
export async function enrol(id: string, actor: string | null, opts: { basis?: 'confirmed_payment' | 'admissions_authorisation'; note?: string; cohort?: string; automatic?: boolean } = {}) {
  const basis = opts.basis || 'confirmed_payment';
  const f = await facts(id);
  if (!f) throw new GodiError('Prospect not found', 404);
  if (f.enrolment) throw new GodiError('Already enrolled', 409);
  const app = await one(`SELECT a.*, c.price_usd FROM applications a JOIN campaigns c ON c.id=a.campaign_id WHERE a.prospect_id=$1 AND a.status <> 'withdrawn' ORDER BY submitted_at DESC LIMIT 1`, [id]);
  if (!app) throw new GodiError('No application on record', 409);
  const pay = basis === 'confirmed_payment' ? await one(`SELECT * FROM payments WHERE prospect_id=$1 AND status='confirmed' ORDER BY confirmed_at DESC LIMIT 1`, [id]) : null;
  if (basis === 'confirmed_payment' && !pay) throw new GodiError('No confirmed payment: record the provider’s confirmation first', 409);
  if (basis === 'admissions_authorisation' && (!opts.note?.trim() || !actor)) throw new GodiError('An admissions authorisation needs a named person and a note', 409);
  if (!actor && !(opts.automatic && pay?.verified_by_provider)) throw new GodiError('Automatic enrolment needs a provider-verified payment', 403);
  return tx(async (c) => {
    const e = (await c.query(`INSERT INTO enrolments(prospect_id, application_id, payment_id, basis, authorisation_note, revenue, cohort, confirmed_by, confirmed_automatically)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id, student_id`, [id, app.id, pay?.id ?? null, basis, opts.note || null, pay ? pay.amount : 0, opts.cohort || null, actor, !actor])).rows[0];
    await c.query(`UPDATE applications SET status='accepted', decided_at=coalesce(decided_at, now()), decided_by=coalesce(decided_by,$2) WHERE id=$1`, [app.id, actor]);
    await c.query(`UPDATE prospects SET stage='enrolled', enrolled_at=now() WHERE id=$1`, [id]);
    await c.query(`INSERT INTO admissions_status(prospect_id, from_stage, to_stage, reason, changed_by) VALUES ($1,$2,'enrolled',$3,$4)`,
      [id, f.stage, `${basis === 'confirmed_payment' ? 'Confirmed payment' : 'Admissions authorisation'} · student ${e.student_id}${actor ? '' : ' · automatic'}`, actor]);
    await audit(actor, 'enrolment.confirmed', 'prospect', id, { student_id: e.student_id, basis, automatic: !actor }, c, actor ? undefined : 'workforce:registration');
    return e;
  });
}

// ---------------------------------------------------------------- import
export async function importCSV(text: string, filename: string, sourceId: string, campaignId: string, actor: string, commit: boolean) {
  const src = await one('SELECT * FROM sources WHERE id=$1', [sourceId]);
  if (!src) throw new GodiError('Choose the source this list came from');
  if (['not_permitted'].includes(src.permission_status)) throw new GodiError('This source is not permitted for processing');
  if (text.length > 2_000_000) throw new GodiError('File too large (max 2 MB)');
  const existing = await q(`SELECT email_norm, phone_norm FROM prospects WHERE duplicate_of IS NULL`);
  const v: any = validateImport(parseCSV(text), { emails: new Set(existing.map((r) => r.email_norm).filter(Boolean)), phones: new Set(existing.map((r) => r.phone_norm).filter((x: string) => x && x.length >= 7)) });
  if (!v.ok) throw new GodiError(v.error!);
  const report = v.rows.map((r: any) => ({ line: r.line, outcome: r.outcome, problems: r.problems, name: r.record.full_name }));
  if (!commit) return { preview: true, summary: v.summary, report };
  let imported = 0;
  for (const r of v.rows.filter((r: any) => r.outcome === 'import')) {
    const x = r.record;
    await createProspect({
      campaign_id: campaignId, source_id: sourceId, full_name: x.full_name, email: x.email, phone: x.phone, country: x.country, city: x.city,
      professional_role: x.professional_role, ai_experience: (x.ai_experience || '').toLowerCase() || undefined, learning_objective: x.learning_objective, reason_for_interest: x.reason_for_interest,
      evidence: { type: src.category === 'community_event' ? 'event_registration' : 'import_row', excerpt: x.evidence || [x.reason_for_interest, x.learning_objective].filter(Boolean).join(' — ') || `Listed in ${filename}`, source_url: x.source_url, observed_at: x.observed_at || undefined },
      consent_enquiry: true, consent_marketing: !!x.marketing, consent_wording: { enquiry: x.consent_wording, version: `import:${filename}` }, consent_method: `import:${filename}`,
      is_demo: /\(DEMO\)/i.test(x.full_name),
    }, actor);
    imported++;
  }
  const job = await one(`INSERT INTO import_jobs(campaign_id, source_id, filename, status, rows_total, rows_imported, rows_flagged, rows_duplicate, rows_rejected, report, created_by)
    VALUES ($1,$2,$3,'imported',$4,$5,$6,$7,$8,$9,$10) RETURNING id`, [campaignId, sourceId, filename, v.summary.total, imported, v.summary.flag, v.summary.duplicate, v.summary.reject, JSON.stringify(report), actor]);
  await q(`UPDATE source_connectors SET last_success_at = now(), updated_at = now() WHERE source_id = $1`, [sourceId]);
  await audit(actor, 'import.completed', 'import_job', job!.id, v.summary);
  return { preview: false, job_id: job!.id, summary: { ...v.summary, imported }, report };
}

// ---------------------------------------------------------------- privacy
export async function erasePerson(id: string, actor: string, reason: string) {
  const p = await one('SELECT ref, stage FROM prospects WHERE id=$1', [id]);
  if (!p) throw new GodiError('Prospect not found', 404);
  if (!reason?.trim()) throw new GodiError('Record the reason (e.g. the person’s deletion request)');
  await tx(async (c) => {
    await c.query(`INSERT INTO data_retention_events(prospect_ref, event, detail, actor_user_id) VALUES ($1,'deleted',$2,$3)`, [p.ref, JSON.stringify({ reason, stage: p.stage }), actor]);
    // Enrolled students: keep the financial record but strip personal details.
    if (p.stage === 'enrolled') {
      await c.query(`UPDATE prospects SET full_name='Erased person', email=NULL, phone=NULL, city=NULL, professional_role=NULL WHERE id=$1`, [id]);
      await c.query(`DELETE FROM prospect_profiles WHERE prospect_id=$1`, [id]);
      await c.query(`UPDATE evidence_records SET excerpt='[erased]', source_url=NULL WHERE prospect_id=$1`, [id]);
      await c.query(`UPDATE prospect_signals SET evidence_excerpt='[erased]' WHERE prospect_id=$1`, [id]);
      await c.query(`UPDATE outreach_events SET body='[erased]', subject=NULL WHERE prospect_id=$1`, [id]);
    } else await c.query(`DELETE FROM prospects WHERE id=$1`, [id]);
    await audit(actor, 'privacy.erased', 'prospect', id, { ref: p.ref, reason }, c);
  });
}
