import { q, one, monthStart, audit } from './db';
import { normPhone } from './leads';

export type RegistrationPayload = { registration_ref: string; promoter_code?: string; student_name: string; student_grade?: string; guardian_phone?: string; status?: 'submitted' | 'verified' | 'rejected' };

// Step 1-4 of spec §12: receive reference, link promoter, check duplicates, record status.
export async function ingestRegistration(p: RegistrationPayload, source: 'academy_api' | 'demo') {
  if (!p.registration_ref || !p.student_name) return { ok: false, error: 'registration_ref and student_name are required' } as const;
  const existing = await one(`SELECT id, status FROM student_applications WHERE registration_ref=$1`, [p.registration_ref]);
  if (existing) {
    if (p.status && p.status !== 'submitted' && existing.status === 'submitted') await applyVerification(existing.id, p.status, 'academy_api');
    return { ok: true, id: existing.id, duplicate_ref: true } as const;
  }
  const promoter = p.promoter_code ? await one(`SELECT id FROM promoters WHERE upper(code)=upper($1)`, [p.promoter_code]) : null;
  const phone = p.guardian_phone ? normPhone(p.guardian_phone) : null;
  const lead = promoter && phone ? await one(`SELECT id FROM leads WHERE assigned_promoter_id=$1 AND phone_normalized=$2`, [promoter.id, phone]) : null;
  const dup = phone ? await one(`SELECT id FROM student_applications WHERE guardian_phone_normalized=$1 AND lower(student_name)=lower($2) AND status IN ('submitted','verified')`, [phone, p.student_name]) : null;
  const app = await one(`INSERT INTO student_applications(registration_ref, lead_id, promoter_id, student_name, student_grade, guardian_phone_normalized, status, source, status_note)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
    [p.registration_ref, lead?.id ?? null, promoter?.id ?? null, p.student_name, p.student_grade ?? null, phone, dup ? 'duplicate' : 'submitted', source, dup ? 'Same student and guardian already registered' : null]);
  if (lead && !dup) await q(`UPDATE leads SET status='application_started', updated_at=now() WHERE id=$1 AND status NOT IN ('enrolled','documents_verified')`, [lead.id]);
  await audit(null, 'enrolment.received', 'student_application', app!.id, { source, ref: p.registration_ref, duplicate: !!dup });
  if (!dup && p.status && p.status !== 'submitted' && source === 'academy_api') await applyVerification(app!.id, p.status, 'academy_api');
  return { ok: true, id: app!.id, duplicate: !!dup } as const;
}

// Steps 5-7: confirm eligibility, update promoter counter and institutional target.
// This is the ONLY code path that creates enrolments.
export async function applyVerification(applicationId: string, status: 'verified' | 'rejected', by: string, note?: string) {
  const app = await one(`UPDATE student_applications SET status=$1, status_note=coalesce($2, status_note) WHERE id=$3 AND status='submitted' RETURNING id, promoter_id, lead_id, source`, [status, note || null, applicationId]);
  if (!app) return false;
  if (status === 'verified') {
    await q(`INSERT INTO enrolments(application_id, promoter_id, month, verified_by, is_demo) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (application_id) DO NOTHING`, [app.id, app.promoter_id, monthStart(), by, app.source === 'demo']);
    if (app.lead_id) await q(`UPDATE leads SET status='enrolled', updated_at=now() WHERE id=$1`, [app.lead_id]);
    if (app.promoter_id) {
      const pu = await one(`SELECT user_id FROM promoters WHERE id=$1`, [app.promoter_id]);
      await q(`INSERT INTO notifications(user_id, title, body) VALUES ($1,'Enrolment verified 🎉','A student registration linked to you was verified by the Academy.')`, [pu!.user_id]);
      await q(`INSERT INTO ai_coaching_records(promoter_id, kind, summary) VALUES ($1,'celebration','Verified enrolment recorded')`, [app.promoter_id]);
    }
  }
  return true;
}
