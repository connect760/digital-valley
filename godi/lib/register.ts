import 'server-only';
import { q } from './db';
import type { Mode } from './metrics';
// Lead-register query shared by the page, the API and the CSV export.
export type RegisterFilter = { q?: string; stage?: string; source?: string; role?: string; exp?: string; band?: string; consent?: string; country?: string; evidence?: string; sort?: string; page?: number; per?: number; mode?: Mode; campaign_id?: string };
export async function register(f: RegisterFilter) {
  const w: string[] = ['p.duplicate_of IS NULL'], v: any[] = [];
  const add = (sql: string, val: any) => { v.push(val); w.push(sql.replace('$?', `$${v.length}`)); };
  if (f.campaign_id) add('p.campaign_id = $?', f.campaign_id);
  if (f.mode === 'live') w.push('NOT p.is_demo'); else if (f.mode === 'demo') w.push('p.is_demo');
  if (f.q) { v.push(f.q); const i = v.length; w.push(`(p.search @@ plainto_tsquery('simple', $${i}) OR p.full_name ILIKE '%' || $${i} || '%' OR p.ref ILIKE $${i} OR p.email ILIKE '%' || $${i} || '%')`); }
  if (f.stage) add('p.stage = $?', f.stage);
  if (f.source) add('s2.code = $?', f.source);
  if (f.role) add('p.role_category = $?', f.role);
  if (f.exp) add('p.ai_experience = $?', f.exp);
  if (f.band) add('sc.band = $?', f.band);
  if (f.country) add('p.country ILIKE $?', f.country);
  if (f.consent === 'enquiry') w.push(`EXISTS (SELECT 1 FROM consent_records c WHERE c.prospect_id=p.id AND c.purpose='enquiry_processing' AND c.granted AND c.withdrawn_at IS NULL)`);
  if (f.consent === 'marketing') w.push(`EXISTS (SELECT 1 FROM consent_records c WHERE c.prospect_id=p.id AND c.purpose='marketing' AND c.granted AND c.withdrawn_at IS NULL)`);
  if (f.consent === 'none') w.push(`NOT EXISTS (SELECT 1 FROM consent_records c WHERE c.prospect_id=p.id AND c.granted AND c.withdrawn_at IS NULL)`);
  if (f.evidence === 'observed') w.push(`EXISTS (SELECT 1 FROM prospect_signals x WHERE x.prospect_id=p.id AND x.origin='observed' AND x.review_status NOT IN ('rejected','duplicate','outdated'))`);
  if (f.evidence === 'approved') w.push(`EXISTS (SELECT 1 FROM verification_reviews r WHERE r.prospect_id=p.id AND r.decision='approve')`);
  if (f.evidence === 'none') w.push(`NOT EXISTS (SELECT 1 FROM evidence_records e WHERE e.prospect_id=p.id)`);
  const order = f.sort === 'recent' ? 'p.created_at DESC' : f.sort === 'name' ? 'p.full_name' : f.sort === 'follow' ? 'p.follow_up_at NULLS LAST' : 'sc.pss DESC NULLS LAST, p.created_at DESC';
  const per = Math.min(200, Math.max(1, f.per || 50)), page = Math.max(1, f.page || 1);
  const base = `FROM prospects p JOIN sources s2 ON s2.id=p.source_id LEFT JOIN prospect_scores sc ON sc.prospect_id=p.id AND sc.is_current LEFT JOIN users u ON u.id=p.owner_user_id WHERE ${w.join(' AND ')}`;
  const [rows, total] = await Promise.all([
    q(`SELECT p.id, p.ref, p.full_name, p.email, p.phone, p.country, p.city, p.professional_role, p.role_category, p.ai_experience, p.stage, p.is_demo, p.created_at, p.follow_up_at, p.last_interaction_at,
        s2.name source, s2.code source_code, sc.pss::float, sc.band, u.full_name owner,
        (SELECT count(*) FROM evidence_records e WHERE e.prospect_id=p.id)::int evidence_n,
        (SELECT bool_or(granted AND withdrawn_at IS NULL) FROM consent_records c WHERE c.prospect_id=p.id AND c.purpose='enquiry_processing') consent_enquiry,
        (SELECT bool_or(granted AND withdrawn_at IS NULL) FROM consent_records c WHERE c.prospect_id=p.id AND c.purpose='marketing') consent_marketing
      ${base} ORDER BY ${order} LIMIT ${per} OFFSET ${(page - 1) * per}`, v),
    q(`SELECT count(*)::int n ${base}`, v),
  ]);
  return { rows, total: total[0].n, page, per };
}
