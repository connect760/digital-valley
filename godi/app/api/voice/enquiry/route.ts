import { NextResponse } from 'next/server';
import { createProspect, GodiError } from '@/lib/godi';
import { EMAIL_RE } from '@/lib/csv.mjs';
export const dynamic = 'force-dynamic';
const hits = new Map<string, number[]>();
// Public tool endpoint for the GIP voice admissions agent (ElevenLabs). Same exposure as the public landing-page form:
// no secret, rate-limited, and nothing is saved unless the caller gave verbal consent, which the agent must ask for explicitly.
export async function POST(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  const now = Date.now(), list = (hits.get(ip) || []).filter((t) => now - t < 3600_000);
  if (list.length >= 30) return NextResponse.json({ ok: false, message: 'Too many submissions. Ask the caller to use the website form.' }, { status: 429 });
  hits.set(ip, [...list, now]);
  const b = await req.json().catch(() => ({}));
  if (b.consent_given !== true && b.consent_given !== 'true') return NextResponse.json({ ok: false, message: 'Not saved: the caller has not agreed to GIP processing their enquiry. Ask for consent first.' }, { status: 422 });
  const email = String(b.email || '').trim().toLowerCase();
  if (!b.full_name || !EMAIL_RE.test(email)) return NextResponse.json({ ok: false, message: 'Not saved: need the caller’s full name and a valid email address. Spell the email back to confirm it.' }, { status: 422 });
  try {
    const said = [b.professional_role && `Role: ${b.professional_role}.`, b.learning_objective && `Learning objective: ${b.learning_objective}.`, b.reason_for_interest && `Reason: ${b.reason_for_interest}.`].filter(Boolean).join(' ');
    const r = await createProspect({
      source_code: 'gip-advisor', full_name: String(b.full_name).slice(0, 120), email, phone: b.phone, country: b.country || 'United Arab Emirates',
      professional_role: b.professional_role, ai_experience: ['none', 'beginner', 'intermediate', 'advanced'].includes(b.ai_experience) ? b.ai_experience : 'unknown',
      learning_objective: b.learning_objective, reason_for_interest: b.reason_for_interest, preferred_contact: ['email', 'phone', 'whatsapp'].includes(b.preferred_contact) ? b.preferred_contact : 'email',
      evidence: { type: 'inbound_message', excerpt: `Voice conversation with the GIP AI admissions agent. ${said || 'Asked about the AI Architect & Strategic Advisor Certification.'}`, source_url: 'GIP voice admissions agent (ElevenLabs)' },
      consent_enquiry: true, consent_marketing: b.marketing_consent === true || b.marketing_consent === 'true',
      consent_wording: { enquiry: 'Verbal: caller agreed GIP may use their details to respond to the enquiry and process an application (asked by the AI voice agent).', version: 'voice-2026-12-v1' },
      consent_method: 'verbal consent to AI voice agent', enquiry: { channel: 'api', message: b.reason_for_interest || b.learning_objective, payload: { channel: 'voice', conversation_id: b.conversation_id } },
    }, null, 'public:voice_agent');
    return NextResponse.json({ ok: true, reference: r.ref, message: `Saved. Reference ${r.ref}. GIP admissions will reply by ${b.preferred_contact || 'email'}.` });
  } catch (e: any) {
    return NextResponse.json({ ok: false, message: e instanceof GodiError ? e.message : 'Could not save right now. Ask the caller to use the website form.' }, { status: 400 });
  }
}
