import 'server-only';
import { q, one } from './db';

export const rate = (a: number, b: number) => (b > 0 ? a / b : null);
export type Mode = 'live' | 'demo' | 'all';
const demoFilter = (mode: Mode, col = 'p.is_demo') => (mode === 'live' ? `AND NOT ${col}` : mode === 'demo' ? `AND ${col}` : '');

/** Funnel counts. Each stage counts people who ever reached it (from records, not the current stage), so closed leads are not lost from history. */
export async function funnel(campaignId: string, mode: Mode = 'live') {
  const f = demoFilter(mode);
  const r = await one(`WITH p AS (SELECT p.* FROM prospects p WHERE p.campaign_id = $1 AND p.duplicate_of IS NULL ${f})
    SELECT
      (SELECT count(*) FROM p)::int discovered,
      (SELECT count(*) FROM p WHERE EXISTS (SELECT 1 FROM evidence_records e WHERE e.prospect_id = p.id)
         AND (EXISTS (SELECT 1 FROM prospect_signals s WHERE s.prospect_id = p.id AND s.origin='observed' AND s.review_status NOT IN ('rejected','duplicate','outdated'))
              OR EXISTS (SELECT 1 FROM verification_reviews v WHERE v.prospect_id = p.id AND v.decision='approve')))::int evidence_backed,
      (SELECT count(*) FROM p WHERE EXISTS (SELECT 1 FROM enquiries e WHERE e.prospect_id = p.id))::int enquiries,
      (SELECT count(*) FROM p WHERE EXISTS (SELECT 1 FROM admissions_status a WHERE a.prospect_id = p.id AND a.to_stage IN ('qualified','application_submitted','payment_pending','enrolled')))::int qualified,
      (SELECT count(*) FROM p WHERE EXISTS (SELECT 1 FROM applications a WHERE a.prospect_id = p.id))::int applications,
      (SELECT count(*) FROM p WHERE EXISTS (SELECT 1 FROM payments x WHERE x.prospect_id = p.id AND x.status='pending'))::int payment_pending,
      (SELECT count(*) FROM p JOIN enrolments e ON e.prospect_id = p.id)::int enrolments,
      (SELECT coalesce(sum(e.revenue),0) FROM p JOIN enrolments e ON e.prospect_id = p.id)::float revenue,
      (SELECT count(*) FROM p WHERE stage IN ('not_interested','not_suitable'))::int lost,
      (SELECT coalesce(sum(amount_usd),0) FROM source_costs WHERE campaign_id = $1)::float cost`, [campaignId]);
  return r!;
}
export function conversions(f: any) {
  return {
    discovery_to_enquiry: rate(f.enquiries, f.discovered),
    enquiry_to_qualified: rate(f.qualified, f.enquiries),
    qualified_to_application: rate(f.applications, f.qualified),
    enquiry_to_application: rate(f.applications, f.enquiries),
    application_to_enrolment: rate(f.enrolments, f.applications),
    overall: rate(f.enrolments, f.discovered),
    cost_per_enquiry: f.cost > 0 && f.enquiries > 0 ? f.cost / f.enquiries : null,
    cost_per_enrolment: f.cost > 0 && f.enrolments > 0 ? f.cost / f.enrolments : null,
  };
}
/** Current pipeline: how many people sit in each stage right now, with value at stake. */
export async function stageBoard(campaignId: string, mode: Mode = 'live') {
  return q(`SELECT p.stage, count(*)::int n, round(avg(s.pss),1)::float avg_pss,
      count(*) FILTER (WHERE p.follow_up_at < now())::int overdue
    FROM prospects p LEFT JOIN prospect_scores s ON s.prospect_id = p.id AND s.is_current
    WHERE p.campaign_id = $1 AND p.duplicate_of IS NULL ${demoFilter(mode)} GROUP BY p.stage`, [campaignId]);
}
export async function bySource(campaignId: string, mode: Mode = 'live') {
  return q(`SELECT s.id, s.code, s.name, s.category, s.permission_status, s.is_ordinary_channel, s.is_demo,
      sc.status connector_status, sc.last_success_at, sc.last_error, sc.freshness_days, sc.user_action_required, sc.rate_limit_per_hour,
      count(p.id)::int discovered,
      count(p.id) FILTER (WHERE EXISTS (SELECT 1 FROM enquiries e WHERE e.prospect_id = p.id))::int enquiries,
      count(p.id) FILTER (WHERE EXISTS (SELECT 1 FROM applications a WHERE a.prospect_id = p.id))::int applications,
      count(en.id)::int enrolments, coalesce(sum(en.revenue),0)::float revenue,
      (SELECT coalesce(sum(amount_usd),0) FROM source_costs c WHERE c.source_id = s.id AND c.campaign_id = $1)::float cost,
      max(p.created_at) last_record_at
    FROM sources s LEFT JOIN source_connectors sc ON sc.source_id = s.id
    LEFT JOIN prospects p ON p.source_id = s.id AND p.campaign_id = $1 AND p.duplicate_of IS NULL ${demoFilter(mode)}
    LEFT JOIN enrolments en ON en.prospect_id = p.id
    WHERE s.campaign_id = $1 OR s.campaign_id IS NULL
    GROUP BY s.id, sc.id ORDER BY count(p.id) DESC, s.name`, [campaignId]);
}
export async function trend(campaignId: string, mode: Mode = 'live', days = 56) {
  return q(`WITH d AS (SELECT generate_series(date_trunc('week', now() - make_interval(days => $2)), date_trunc('week', now()), interval '1 week')::date wk)
    SELECT d.wk,
      (SELECT count(*) FROM prospects p WHERE p.campaign_id=$1 AND p.duplicate_of IS NULL ${demoFilter(mode)} AND date_trunc('week', p.first_discovered_at)::date = d.wk)::int discovered,
      (SELECT count(*) FROM enquiries e JOIN prospects p ON p.id=e.prospect_id WHERE e.campaign_id=$1 ${demoFilter(mode)} AND date_trunc('week', e.received_at)::date = d.wk)::int enquiries,
      (SELECT count(*) FROM applications a JOIN prospects p ON p.id=a.prospect_id WHERE a.campaign_id=$1 ${demoFilter(mode)} AND date_trunc('week', a.submitted_at)::date = d.wk)::int applications,
      (SELECT count(*) FROM enrolments e JOIN prospects p ON p.id=e.prospect_id WHERE p.campaign_id=$1 ${demoFilter(mode)} AND date_trunc('week', e.enrolled_at)::date = d.wk)::int enrolments
    FROM d ORDER BY d.wk`, [campaignId, days]);
}
export async function bandMix(campaignId: string, mode: Mode = 'live') {
  return q(`SELECT s.band, count(*)::int n FROM prospects p JOIN prospect_scores s ON s.prospect_id=p.id AND s.is_current
    WHERE p.campaign_id=$1 AND p.duplicate_of IS NULL AND p.stage NOT IN ('not_interested','not_suitable') ${demoFilter(mode)} GROUP BY s.band`, [campaignId]);
}
export async function byRole(campaignId: string, mode: Mode = 'live') {
  return q(`SELECT p.role_category, count(*)::int discovered,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM enquiries e WHERE e.prospect_id=p.id))::int enquiries,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM applications a WHERE a.prospect_id=p.id))::int applications,
      count(e.id)::int enrolments
    FROM prospects p LEFT JOIN enrolments e ON e.prospect_id=p.id
    WHERE p.campaign_id=$1 AND p.duplicate_of IS NULL ${demoFilter(mode)} GROUP BY p.role_category ORDER BY count(*) DESC`, [campaignId]);
}
/** The five performance tests from GIP's brief, measured only from recorded facts. */
export async function performanceTests(campaignId: string, mode: Mode = 'live') {
  const f = demoFilter(mode);
  const acc = await one(`SELECT count(*) FILTER (WHERE v.decision='approve')::int approved, count(*) FILTER (WHERE v.decision='reject')::int rejected
    FROM verification_reviews v JOIN prospects p ON p.id=v.prospect_id WHERE p.campaign_id=$1 ${f}`, [campaignId]);
  const ev = await one(`SELECT count(*)::int total, count(*) FILTER (WHERE EXISTS (SELECT 1 FROM evidence_records e WHERE e.prospect_id=p.id AND e.source_id IS NOT NULL))::int traced,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM outreach_events o WHERE o.prospect_id=p.id AND o.direction='outbound' AND o.status='sent'))::int contacted,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM outreach_events o WHERE o.prospect_id=p.id AND o.direction='outbound' AND o.status='sent')
        AND EXISTS (SELECT 1 FROM consent_records c WHERE c.prospect_id=p.id AND c.granted))::int contacted_with_basis,
      count(*) FILTER (WHERE p.duplicate_of IS NOT NULL)::int dups
    FROM prospects p WHERE p.campaign_id=$1 ${f}`, [campaignId]);
  const conv = await q(`SELECT s.is_ordinary_channel ordinary, count(p.id)::int enquiries, count(e.id)::int enrolments
    FROM prospects p JOIN sources s ON s.id=p.source_id LEFT JOIN enrolments e ON e.prospect_id=p.id
    WHERE p.campaign_id=$1 AND p.duplicate_of IS NULL ${f} AND EXISTS (SELECT 1 FROM enquiries q WHERE q.prospect_id=p.id) GROUP BY s.is_ordinary_channel`, [campaignId]);
  const eff = await one(`SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM e.enrolled_at - p.first_discovered_at)/86400)::float median_days
    FROM enrolments e JOIN prospects p ON p.id=e.prospect_id WHERE p.campaign_id=$1 ${f}`, [campaignId]);
  const learn = await one(`SELECT output, finished_at FROM agent_jobs WHERE agent='feedback' AND status='succeeded' AND (campaign_id=$1 OR campaign_id IS NULL) ORDER BY finished_at DESC LIMIT 1`, [campaignId]);
  const godi = conv.find((c) => !c.ordinary) || { enquiries: 0, enrolments: 0 };
  const ord = conv.find((c) => c.ordinary) || { enquiries: 0, enrolments: 0 };
  return { accuracy: acc, evidence: ev, conversion: { godi, ordinary: ord }, efficiency: eff, learning: learn };
}
export async function aiConversations(campaignId: string) {
  return one(`SELECT count(*)::int n, coalesce(sum(unanswered),0)::int unanswered, count(prospect_id)::int converted FROM advisor_conversations WHERE campaign_id=$1 OR campaign_id IS NULL`, [campaignId]);
}
