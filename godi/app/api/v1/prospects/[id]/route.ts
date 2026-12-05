import { api, body } from '@/lib/api';
import { q, one } from '@/lib/db';
import { updateProspect, facts, GodiError } from '@/lib/godi';
export const dynamic = 'force-dynamic';
export const GET = api<{ id: string }>('prospects.read', async (_req, _u, { id }) => {
  const p = await one(`SELECT p.*, pp.background, pp.learning_objective, pp.reason_for_interest FROM prospects p LEFT JOIN prospect_profiles pp ON pp.prospect_id=p.id WHERE p.id=$1`, [id]);
  if (!p) throw new GodiError('Prospect not found', 404);
  const score = await one(`SELECT * FROM prospect_scores WHERE prospect_id=$1 AND is_current`, [id]);
  const components = score ? await q(`SELECT component, value, weight, engine_value, reasoning, evidence_ids, adjusted_reason FROM score_components WHERE score_id=$1 ORDER BY component`, [score.id]) : [];
  const [consents, history, applications, payments, enrolment] = await Promise.all([
    q(`SELECT purpose, granted, wording_version, wording_text, capture_method, captured_at, withdrawn_at FROM consent_records WHERE prospect_id=$1 ORDER BY captured_at DESC`, [id]),
    q(`SELECT from_stage, to_stage, reason, changed_at FROM admissions_status WHERE prospect_id=$1 ORDER BY changed_at`, [id]),
    q(`SELECT ref, status, submitted_at FROM applications WHERE prospect_id=$1`, [id]),
    q(`SELECT amount, currency, status, provider, external_reference, verified_by_provider, confirmed_at FROM payments WHERE prospect_id=$1`, [id]),
    one(`SELECT student_id, basis, revenue, enrolled_at FROM enrolments WHERE prospect_id=$1`, [id]),
  ]);
  return { data: { ...p, search: undefined, score: score && { pss: Number(score.pss), band: score.band, model_version: score.model_version, components }, consents, history, applications, payments, enrolment, facts: await facts(id) } };
});
export const PATCH = api<{ id: string }>('prospects.write', async (req, u, { id }) => { await updateProspect(id, await body(req), u.id); return { ok: true }; });
