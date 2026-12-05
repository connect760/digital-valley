import { api, body } from '@/lib/api';
import { createProspect, GodiError } from '@/lib/godi';
import { q } from '@/lib/db';
import { can } from '@/lib/auth';
export const dynamic = 'force-dynamic';
// For the GIP website, partner forms and the voice agent. Needs a token with enquiries.create (or prospects.write).
// The person's own consent to processing is mandatory; marketing consent is separate and optional.
export const POST = api(null, async (req, u) => {
  if (!can(u, 'enquiries.create') && !can(u, 'prospects.write')) return Response.json({ error: 'forbidden' }, { status: 403 });
  const b = await body(req);
  if (b.consent_enquiry !== true) throw new GodiError('consent_enquiry must be true: the person must agree to their enquiry being processed', 422);
  if (!b.full_name || !b.email) throw new GodiError('full_name and email are required', 422);
  const channel = b.channel === 'voice' ? 'voice' : 'api';
  const source_code = ['gip-website', 'gip-advisor', 'gip-landing', 'referrals'].includes(b.source_code) ? b.source_code : channel === 'voice' ? 'gip-advisor' : 'gip-website';
  const excerpt = [b.professional_role && `Role: ${b.professional_role}.`, b.learning_objective && `Learning objective: ${b.learning_objective}.`, b.reason_for_interest && `Reason for interest: ${b.reason_for_interest}.`, b.transcript_excerpt && `Said: “${String(b.transcript_excerpt).slice(0, 600)}”`].filter(Boolean).join(' ') || 'Submitted an enquiry about the AI Architect & Strategic Advisor Certification.';
  const r = await createProspect({
    source_code, full_name: b.full_name, email: b.email, phone: b.phone, country: b.country, city: b.city, professional_role: b.professional_role, ai_experience: b.ai_experience,
    background: b.background, learning_objective: b.learning_objective, reason_for_interest: b.reason_for_interest, preferred_contact: b.preferred_contact,
    evidence: { type: channel === 'voice' ? 'inbound_message' : 'form_submission', excerpt, source_url: b.source_url || (channel === 'voice' ? 'GIP voice admissions agent' : 'GIP website') },
    consent_enquiry: true, consent_marketing: b.consent_marketing === true, consent_wording: b.consent_wording ? { enquiry: b.consent_wording, version: b.consent_version || 'api' } : undefined,
    consent_method: channel === 'voice' ? 'verbal consent to AI voice agent' : 'website form', enquiry: { channel: 'api', message: b.reason_for_interest || b.learning_objective, payload: { channel, conversation_id: b.conversation_id } },
    referral_code: b.referral_code, is_demo: b.is_demo === true,
  }, u.via === 'token' ? null : u.id, `api:${channel}`);
  await q(`UPDATE source_connectors sc SET last_success_at=now(), status = CASE WHEN status='not_configured' THEN 'operational' ELSE status END FROM sources s WHERE s.id=sc.source_id AND s.code=$1`, [source_code]);
  return Response.json({ data: { ref: r.ref, merged: r.merged }, message: 'Enquiry received. GIP admissions will reply.' }, { status: 201 });
});
