'use server';
import { after } from 'next/server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { q, one, audit } from '@/lib/db';
import { cookies } from 'next/headers';
import { login, logout, currentUser, requireUser, requirePromoter, requireRole, can } from '@/lib/auth';
import { respond } from '@/lib/ai/engine';
import { ACADEMY } from '@/lib/academy-facts.mjs';
import { normPhone, findDuplicates } from '@/lib/leads';

const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? '').trim().slice(0, max);

export async function loginAction(_: unknown, f: FormData) {
  const id = str(f, 'identifier', 200);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(id)) return { error: 'Sign in with the email address you used when you joined.' };
  const r = await login(id, String(f.get('password') ?? ''));
  if (r === 'locked') return { error: 'Too many attempts. Please wait 15 minutes or ask your supervisor.' };
  if (!r) {
    return { error: 'That sign-in did not work. New here? Sign up first at Join: you choose your password when you sign up. Already signed up? Use the email you signed up with and your password. No email on your application? Contact the programme team.', signup: true };
  }
  redirect(r === 'change_password' ? '/account' : r === 'promoter' ? '/dashboard' : r === 'applicant' ? '/application' : '/manager');
}
export async function logoutAction() { await logout(); redirect('/login'); }
export async function setLocale(f: FormData) {
  const v = str(f, 'locale'); const l = v === 'fr' ? 'fr' : 'en';
  (await cookies()).set('dv_lang', l, { path: '/', maxAge: 365 * 86400, sameSite: 'lax' });
  const u = await currentUser();
  if (u) await q('UPDATE users SET locale=$1 WHERE id=$2', [l, u.id]);
  revalidatePath('/', 'layout');
}

// ---------- AI-CSO ----------
export async function askCso(_: unknown, f: FormData) {
  const u = await requirePromoter(); const msg = str(f, 'message', 2000);
  if (!msg) return { ok: false };
  await respond(u, msg); revalidatePath('/assistant'); revalidatePath('/dashboard'); revalidatePath('/tasks');
  return { ok: true, at: Date.now() };
}

// ---------- Tasks ----------
export async function toggleTask(f: FormData) {
  const u = await requirePromoter(); const id = str(f, 'id', 64);
  await q(`UPDATE promoter_tasks SET status = CASE WHEN status='open' THEN 'done' ELSE 'open' END, completed_at = CASE WHEN status='open' THEN now() ELSE NULL END WHERE id=$1 AND promoter_id=$2`, [id, u.promoter.id]);
  revalidatePath('/tasks'); revalidatePath('/dashboard');
}
export async function addOwnTask(f: FormData) {
  const u = await requirePromoter(); const title = str(f, 'title', 200); if (!title) return;
  await q(`INSERT INTO promoter_tasks(promoter_id, title, category, due_date, source) VALUES ($1,$2,'admin',$3,'self')`, [u.promoter.id, title, str(f, 'due') || null]);
  revalidatePath('/tasks');
}
export async function assignTask(f: FormData) {
  const u = await requireRole(['supervisor', 'manager', 'admin']);
  const pid = str(f, 'promoter_id', 64); const title = str(f, 'title', 200); if (!pid || !title) return;
  await q(`INSERT INTO promoter_tasks(promoter_id, title, category, due_date, source) VALUES ($1,$2,$3,$4,'supervisor')`, [pid, title, str(f, 'category') || 'sales', str(f, 'due') || null]);
  await audit(u.id, 'task.assign', 'promoter', pid, { title }); revalidatePath('/manager/teams');
}

// ---------- Leads (CRM) ----------
export async function createLead(_: unknown, f: FormData) {
  const u = await requirePromoter();
  if (!can(u, 'create_lead')) return { error: 'Junior Digital Trainees add leads through their supervisor.' };
  const parent = str(f, 'parent_name', 120); const phone = str(f, 'phone', 30); const email = str(f, 'email', 120);
  if (!parent || (!phone && !email)) return { error: 'Add the parent\'s name and a phone number or email.' };
  if (f.get('consent') !== 'on') return { error: 'You need the parent\'s permission to contact them before adding them.' };
  const dups = await findDuplicates(phone, email);
  if (dups.length) {
    await audit(u.id, 'lead.duplicate_blocked', 'lead', dups[0].id);
    return { error: dups.some((d: any) => d.assigned_promoter_id === u.promoter.id) ? `You already have this family as ${dups[0].ref}.` : 'This family is already registered with another promoter. Duplicate leads are not allowed; ask your supervisor if you think this is wrong.' };
  }
  const n = (await one(`SELECT count(*)::int + 1 n FROM leads`))!.n;
  const lead = await one(`INSERT INTO leads(ref, parent_name, phone, phone_normalized, email, email_normalized, preferred_channel, student_grade, location, source, assigned_promoter_id, follow_up_date, status, consent_given, notes, created_by)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'new_enquiry',true,$13,$14) RETURNING id, ref`,
    [`L-${String(n).padStart(5, '0')}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`, parent, phone || null, phone ? normPhone(phone) : null, email || null, email ? email.toLowerCase() : null,
     str(f, 'channel') || 'whatsapp', str(f, 'grade', 30) || null, str(f, 'location', 80) || null, str(f, 'source') || 'personal_network', u.promoter.id, str(f, 'follow_up') || null, str(f, 'notes', 1000) || null, u.id]);
  await q(`INSERT INTO lead_assignments(lead_id, promoter_id, assigned_by) VALUES ($1,$2,$3)`, [lead!.id, u.promoter.id, u.id]);
  await q(`INSERT INTO consent_records(lead_id, subject, granted, method, recorded_by) VALUES ($1,'parent_contact',true,$2,$3)`, [lead!.id, str(f, 'consent_method') || 'verbal', u.id]);
  await q(`INSERT INTO lead_activities(lead_id, actor_user_id, kind, detail) VALUES ($1,$2,'created','Lead added by promoter')`, [lead!.id, u.id]);
  await audit(u.id, 'lead.create', 'lead', lead!.id);
  revalidatePath('/leads'); return { ok: `Saved ${lead!.ref}. 🎉` };
}
const PROMOTER_SETTABLE = ['prospect', 'new_enquiry', 'contacted', 'interested', 'qualified', 'application_started', 'follow_up_required', 'not_interested'];
export async function updateLead(f: FormData) {
  const u = await requirePromoter(); const id = str(f, 'id', 64); const status = str(f, 'status');
  if (!can(u, 'create_lead')) return;
  // Promoters can never set documents_verified/enrolled. Only the verification system does.
  if (!PROMOTER_SETTABLE.includes(status)) return;
  const r = await one(`UPDATE leads SET status=$1, follow_up_date=$2, notes=coalesce(nullif($3,''), notes), updated_at=now() WHERE id=$4 AND assigned_promoter_id=$5 AND status NOT IN ('enrolled','documents_verified') RETURNING id`,
    [status, str(f, 'follow_up') || null, str(f, 'note', 1000), id, u.promoter.id]);
  if (r) { await q(`INSERT INTO lead_activities(lead_id, actor_user_id, kind, detail) VALUES ($1,$2,'status',$3)`, [id, u.id, `Stage → ${status}${str(f, 'note') ? `: ${str(f, 'note', 300)}` : ''}`]); await audit(u.id, 'lead.update', 'lead', id, { status }); }
  revalidatePath('/leads');
}

// ---------- Training ----------
export async function submitQuiz(_: unknown, f: FormData) {
  const u = await requirePromoter(); const code = str(f, 'code', 60);
  const m = await one(`SELECT id, quiz FROM training_modules WHERE code=$1`, [code]); if (!m) return { error: 'Module not found' };
  const quiz = m.quiz as { answer: number }[]; let score = 0;
  quiz.forEach((qq, i) => { if (Number(f.get(`q${i}`)) === qq.answer) score++; });
  const pass = score >= Math.ceil(quiz.length * 0.67);
  await q(`INSERT INTO training_progress(promoter_id, module_id, status, best_score, attempts, completed_at) VALUES ($1,$2,$3,$4,1,$5)
    ON CONFLICT (promoter_id, module_id) DO UPDATE SET attempts = training_progress.attempts + 1, best_score = greatest(training_progress.best_score, EXCLUDED.best_score),
    status = CASE WHEN training_progress.status='completed' THEN 'completed' ELSE EXCLUDED.status END, completed_at = coalesce(training_progress.completed_at, EXCLUDED.completed_at)`,
    [u.promoter.id, m.id, pass ? 'completed' : 'in_progress', score, pass ? new Date() : null]);
  if (pass) await q(`UPDATE promoter_tasks SET status='done', completed_at=now() WHERE promoter_id=$1 AND status='open' AND category='training'`, [u.promoter.id]);
  await q(`INSERT INTO ai_coaching_records(promoter_id, kind, summary, recommendation) VALUES ($1,'training',$2,$3)`, [u.promoter.id, `Quiz ${code}: ${score}/${quiz.length}`, pass ? 'Move to next module' : 'Review lesson and retry; ask the AI-CSO to explain']);
  revalidatePath('/learning'); revalidatePath('/dashboard');
  return { score, total: quiz.length, pass };
}

// ---------- Campaigns ----------
const CHANNEL_TEMPLATES: Record<string, (o: string, a: string, name: string, code: string) => string> = {
  facebook: (o, a) => `Looking for a flexible way for your child to learn? ${ACADEMY.name} offers ${ACADEMY.offer}, operated in Rwanda by ${ACADEMY.operator}. Message me to learn more, or visit ${ACADEMY.website}.`,
  instagram: () => `📚 Online school, Grade 1 → Grade 11. ${ACADEMY.name} brings ${ACADEMY.offer.toLowerCase()} to families in Rwanda. DM me to learn how it works. #DigitalValley`,
  whatsapp: (o, a, name) => `Muraho! I'm ${name}, a Digital Valley promoter. ${ACADEMY.name} offers ${ACADEMY.offer}. Would you like to know how classes work? ${ACADEMY.website}`,
  video: () => `30-second video script\n[0–5s] Hook: "What if your child could learn with an American curriculum, from home?"\n[5–20s] What: "${ACADEMY.name} offers ${ACADEMY.offer}, operated by ${ACADEMY.operator}."\n[20–30s] Call to action: "Ask me how to register, or visit ${ACADEMY.website}."`,
  poster: () => `Poster text\nHEADLINE: Online learning, Grade 1 to Grade 11\nBODY: ${ACADEMY.name} · ${ACADEMY.offer}\nFOOTER: ${ACADEMY.website} · Operated by ${ACADEMY.operator}\n(Use the approved Academy poster template and logo only.)`,
  brochure: () => `Parent brochure outline\n1. About ${ACADEMY.name} (founded by ${ACADEMY.founder}; operated by ${ACADEMY.operator})\n2. What we offer: ${ACADEMY.offer}\n3. How online learning works (insert approved details)\n4. How to register: ${ACADEMY.website}\n5. Questions? Contact your promoter`,
  email: (o, a, name) => `Subject: Online learning for your child, Grade 1 to Grade 11\n\nDear parent,\n\nMy name is ${name} and I work with Digital Valley. ${ACADEMY.name} offers ${ACADEMY.offer}. If you'd like to learn more, reply to this email or visit ${ACADEMY.website}.\n\nKind regards,\n${name}`,
  community: () => `Community information session plan\n- Venue: an approved public venue, arranged with your supervisor\n- Agenda: 10 min introduction to ${ACADEMY.name}; 10 min how registration works; 15 min questions\n- Bring: approved brochures, sign-up sheet with consent box`,
  referral: (o, a, name, code) => `Referral message for families who already registered:\n"Thank you for choosing ${ACADEMY.name}! If you know another family who might be interested, they can register at ${ACADEMY.website} with promoter code ${code}."\n(No cash incentives unless approved by management.)`,
};
export async function createCampaign(_: unknown, f: FormData) {
  const u = await requirePromoter();
  const title = str(f, 'title', 120); const channel = str(f, 'channel'); const objective = str(f, 'objective', 300); const audience = str(f, 'audience', 300);
  const budget = Math.max(0, Math.floor(Number(str(f, 'budget')) || 0));
  if (!title || !CHANNEL_TEMPLATES[channel] || !objective || !audience) return { error: 'Fill in the title, channel, objective and audience.' };
  const junior = u.promoter.category === 'junior';
  const camp = await one(`INSERT INTO campaigns(title, channel, objective, audience, budget_rwf, status, owner_promoter_id, team_id) VALUES ($1,$2,$3,$4,$5,'pending_approval',$6,$7) RETURNING id`,
    [title, channel, objective, audience, budget, u.promoter.id, u.promoter.team_id]);
  const body = CHANNEL_TEMPLATES[channel](objective, audience, u.full_name.split(' ')[0], u.promoter.code);
  await q(`INSERT INTO campaign_content(campaign_id, kind, body) VALUES ($1,$2,$3)`, [camp!.id, channel, body]);
  await q(`INSERT INTO approvals(kind, entity, entity_id, summary, requested_by) VALUES ($1,'campaign',$2,$3,$4)`,
    [budget > 0 ? 'budget' : 'campaign', camp!.id, `${junior ? '[Junior trainee, supervised] ' : ''}${title} (${channel}${budget ? `, ${budget.toLocaleString()} RWF budget` : ', no spend'})`, u.id]);
  await audit(u.id, 'campaign.create', 'campaign', camp!.id, { channel, budget });
  revalidatePath('/campaigns'); return { ok: 'Campaign drafted and sent to your supervisor for approval.' };
}

// ---------- Safeguarding ----------
export async function reportConcern(_: unknown, f: FormData) {
  const u = await requireUser(); const desc = str(f, 'description', 4000); const cat = str(f, 'category');
  if (!desc) return { error: 'Please describe what happened, in your own words.' };
  const r = await one(`INSERT INTO safeguarding_reports(reporter_user_id, about_promoter_id, category, urgency, description) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
    [u.id, u.promoter?.id ?? null, ['wellbeing', 'harassment', 'unsafe_contact', 'pressure', 'data_concern', 'other'].includes(cat) ? cat : 'other', str(f, 'urgency') === 'urgent' ? 'urgent' : 'normal', desc]);
  const leads = await q(`SELECT id FROM users WHERE role IN ('safeguarding_lead','admin') AND is_active`);
  for (const l of leads) await q(`INSERT INTO notifications(user_id, title, body) VALUES ($1,'New safeguarding report','A new report needs review.')`, [l.id]);
  await audit(u.id, 'safeguarding.report', 'safeguarding_report', r!.id);
  return { ok: 'Thank you. Your report was sent privately to the safeguarding team. A trained adult will follow up with you.' };
}
export async function updateSafeguarding(f: FormData) {
  const u = await requireRole(['safeguarding_lead', 'admin']); const id = str(f, 'id', 64);
  await q(`UPDATE safeguarding_reports SET status=$1, handler_note=$2, updated_at=now() WHERE id=$3`, [str(f, 'status') || 'in_review', str(f, 'note', 2000) || null, id]);
  await audit(u.id, 'safeguarding.update', 'safeguarding_report', id); revalidatePath('/manager/safeguarding');
}

// ---------- Approvals ----------
export async function decideApproval(f: FormData) {
  const u = await requireRole(['supervisor', 'manager', 'admin']); const id = str(f, 'id', 64); const decision = str(f, 'decision') === 'approve' ? 'approved' : 'rejected';
  const pending = await one(`SELECT kind FROM approvals WHERE id=$1 AND status='pending'`, [id]);
  if (!pending) return;
  // Spending money needs a programme manager, not a supervisor.
  if (pending.kind === 'budget' && u.role === 'supervisor' && decision === 'approved') return;
  const a = await one(`UPDATE approvals SET status=$1, decided_by=$2, decided_at=now(), note=$3 WHERE id=$4 AND status='pending' RETURNING entity, entity_id, kind`, [decision, u.id, str(f, 'note', 500) || null, id]);
  if (a?.entity === 'campaign') await q(`UPDATE campaigns SET status=$1 WHERE id=$2`, [decision, a.entity_id]);
  await audit(u.id, `approval.${decision}`, 'approval', id); revalidatePath('/manager');
}

// ---------- Enrolment verification (human verifier) ----------
export async function verifyApplication(f: FormData) {
  const u = await requireRole(['verifier', 'admin']); const id = str(f, 'id', 64); const decision = str(f, 'decision');
  const { applyVerification } = await import('@/lib/enrolment');
  await applyVerification(id, decision === 'verify' ? 'verified' : 'rejected', `officer:${u.email}`, str(f, 'note', 300));
  await audit(u.id, `enrolment.${decision}`, 'student_application', id); revalidatePath('/manager/enrolments');
}
export async function simulateRegistration(f: FormData) {
  const u = await requireRole(['manager', 'verifier', 'admin']);
  const { ingestRegistration } = await import('@/lib/enrolment');
  const code = str(f, 'promoter_code', 20);
  const r = await ingestRegistration({ registration_ref: `DEMO-SIM-${Date.now().toString(36).toUpperCase()}`, promoter_code: code, student_name: 'Simulated Student (Demo)', student_grade: str(f, 'grade') || 'Grade 2', guardian_phone: str(f, 'phone', 30) }, 'demo');
  await audit(u.id, 'enrolment.simulated', 'student_application', r.id ?? undefined, r); revalidatePath('/manager/enrolments');
}

// ---------- Recruitment (public) ----------
async function pageLocaleSafe() { try { const { pageLocale } = await import('@/lib/lang'); const l = await pageLocale(); return l === 'rw' || l === 'fr' ? l : 'en'; } catch { return 'en'; } }
export async function submitApplication(_: unknown, f: FormData) {
  const { joinText } = await import('@/lib/join-i18n');
  const { pageLocale } = await import('@/lib/lang');
  const { normPhone } = await import('@/lib/leads');
  const T = joinText[await pageLocale()];
  if (str(f, 'website')) return { ok: T.ok, ref: '' }; // honeypot: look successful, save nothing
  const name = str(f, 'full_name', 120), dob = str(f, 'dob', 10), phone = str(f, 'phone', 30), district = str(f, 'district', 60);
  const email = str(f, 'email', 120).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: T.errEmailReq };
  if (!name || !dob || !phone || !district) return { error: T.errFields };
  const { ageOn } = await import('@/lib/auth');
  const age = ageOn(dob); if (!(age >= 16 && age <= 25)) return { error: T.errAge };
  const { COUNTRY, intlPhone, validPhone } = await import('@/lib/countries.mjs');
  const country = COUNTRY[str(f, 'country', 2)] ? str(f, 'country', 2) : 'RW';
  const pn = intlPhone(phone, country);
  const phoneErr = country === 'RW' ? T.errPhone : T.errPhoneAny.replace('{country}', COUNTRY[country].name).replace('{dial}', COUNTRY[country].dial);
  if (!validPhone(pn, country)) return { error: phoneErr };
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return { error: T.errEmail };
  if (f.get('data_consent') !== 'on' || f.get('accept_terms') !== 'on' || f.get('accept_safeguarding') !== 'on') return { error: T.errData };
  const ctype = str(f, 'consent_type') === 'community_leader' ? 'community_leader' : 'guardian';
  const cName = str(f, 'consent_name', 120), cPhone = str(f, 'consent_phone', 30), cOk = f.get('consent_ok') === 'on';
  if (age < 18 && (!cName || !cPhone || !cOk)) return { error: T.errConsent };
  if (age < 18 && !validPhone(intlPhone(cPhone, country), country)) return { error: phoneErr };
  const password = String(f.get('password') ?? ''), password2 = String(f.get('password2') ?? '');
  if (password.length < 10) return { error: T.errPw };
  if (password !== password2) return { error: T.errPw2 };
  if (email && await one(`SELECT 1 FROM users WHERE lower(email)=$1`, [email])) return { error: T.errEmailUsed };
  // One open application per phone number: tell her it is already with the team instead of creating a duplicate.
  const existing = await one(`SELECT ref, status, user_id FROM promoter_applications WHERE phone_normalized=$1 AND status IN ('new','shortlisted','accepted') ORDER BY created_at DESC LIMIT 1`, [pn]);
  if (existing) return { ok: T.already, ref: existing.ref, status: existing.status, existing: true, canSignIn: !!existing.user_id };
  const r = await one(`INSERT INTO promoter_applications(full_name, date_of_birth, phone, phone_normalized, email, district, school_or_status, motivation, heard_from, guardian_name, guardian_phone, guardian_consent, consent_type, data_consent, legal_version, accepted_terms, accepted_safeguarding, accepted_at, country)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,true,$14,true,true,now(),$15) RETURNING id, ref`,
    [name, dob, phone, pn, email || null, district, str(f, 'status', 120) || null, str(f, 'why', 1000) || null, str(f, 'heard', 80) || null,
      age < 18 ? cName : null, age < 18 ? cPhone : null, age < 18 && cOk, age < 18 ? ctype : null, str(f, 'legal_version', 40) || null, country]);
  // Her own login, created now, so she can follow her application (it becomes her promoter account if accepted).
  const { hashPassword } = await import('@/lib/password.mjs');
  const loginEmail = email;
  let uid: string;
  try { uid = (await one(`INSERT INTO users(email, full_name, password_hash, role, locale) VALUES ($1,$2,$3,'applicant',$4) RETURNING id`, [loginEmail, name, hashPassword(password), await pageLocaleSafe()]))!.id; }
  catch { await q(`DELETE FROM promoter_applications WHERE id=$1`, [r!.id]); return { error: T.errEmailUsed }; }
  await q(`UPDATE promoter_applications SET user_id=$1 WHERE id=$2`, [uid, r!.id]);
  await audit(null, 'recruitment.application', 'promoter_application', r!.id, { ref: r!.ref, age, district, country });
  let emailed = false;
  if (email) {
    const { sendMail } = await import('@/lib/mail');
    const m = await sendMail(email, T.mailSubject.replace('{ref}', r!.ref), T.mailBody.replace('{name}', name.split(' ')[0]).replaceAll('{ref}', r!.ref).replace('{phone}', phone));
    emailed = m.sent; if (m.sent) await q(`UPDATE promoter_applications SET email_sent_at=now() WHERE id=$1`, [r!.id]);
  }
  const { login } = await import('@/lib/auth');
  await login(loginEmail, password); // signs the applicant in straight away
  // Tell the programme team: a notification for every active manager and administrator.
  await q(`INSERT INTO notifications(user_id, title, body) SELECT id, $1, $2 FROM users WHERE role IN ('manager','admin') AND is_active`,
    [`New sign-up ${r!.ref}`, `${name}, age ${age}, ${district}, ${COUNTRY[country].name}. Review it in Sign-ups.`]).catch(() => {});
  revalidatePath('/manager'); revalidatePath('/manager/recruitment');
  return { ok: T.ok, ref: r!.ref, status: 'new', signedIn: true, emailed };
}
export async function reviewApplication(f: FormData) {
  const u = await requireRole(['manager', 'admin', 'supervisor']); const id = str(f, 'id', 64); const status = str(f, 'status');
  if (!['shortlisted', 'accepted', 'declined', 'new'].includes(status)) return;
  const a = await one(`UPDATE promoter_applications SET status=$1, reviewer_note=coalesce(nullif($2,''), reviewer_note), reviewed_by=$4, reviewed_at=now() WHERE id=$3 RETURNING full_name, email, ref`, [status, str(f, 'note', 500), id, u.id]);
  revalidatePath('/manager/recruitment'); revalidatePath('/manager');
  const msg: Record<string, string> = {
    shortlisted: 'Good news: your application to the Digital Valley promoter programme has been shortlisted. The programme team will call you on the number you gave.',
    accepted: 'Congratulations: your application to the Digital Valley promoter programme has been accepted. The team will add you to a team and you will see your promoter dashboard the next time you sign in.',
    declined: 'Thank you for applying to the Digital Valley promoter programme. We are not able to offer you a place this time.',
  };
  // Audit log and email happen after the response, so the manager's screen updates straight away.
  after(async () => {
    await audit(u.id, `recruitment.${status}`, 'promoter_application', id);
    if (a?.email && msg[status]) { const { sendMail } = await import('@/lib/mail'); await sendMail(a.email, `Your application ${a.ref}`, `Hello ${a.full_name.split(' ')[0]},\n\n${msg[status]}\n\nFollow your application: https://www.digitalvalley.space/promoters/login\n\nDigital Valley Academy · GIP RWANDA LTD`); }
  });
}

// ---------- Onboarding: accounts ----------
const realEmail = (e: unknown) => typeof e === 'string' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) && !/@(applicants|promoters)\.digitalvalley\.space$/i.test(e);
// Everyone signs in with email. For applicants who signed up without one, a manager adds it (the password they chose still works).
export async function setApplicantEmail(_: unknown, f: FormData) {
  const u = await requireRole(['manager', 'admin']);
  const a = await one(`SELECT id, ref, user_id, full_name FROM promoter_applications WHERE id=$1`, [str(f, 'id', 64)]);
  if (!a) return { error: 'Application not found.' };
  const email = str(f, 'email', 120).toLowerCase();
  if (!realEmail(email)) return { error: 'Enter a valid email address.' };
  if (await one(`SELECT 1 FROM users WHERE lower(email)=$1 AND id IS DISTINCT FROM $2`, [email, a.user_id])) return { error: 'That email already belongs to another account.' };
  await q(`UPDATE promoter_applications SET email=$1 WHERE id=$2`, [email, a.id]);
  if (a.user_id) await q(`UPDATE users SET email=$1 WHERE id=$2`, [email, a.user_id]);
  await audit(u.id, 'recruitment.set_email', 'promoter_application', a.id, { ref: a.ref });
  // No revalidate: keep the confirmation visible; the card updates on the next visit.
  return { ok: `Saved. ${a.full_name} now signs in with ${email}${a.user_id ? ' and the password chosen at sign-up.' : '.'}` };
}
// For applicants who signed up before they could choose a password: a temporary applicant login, shown once.
export async function createApplicantLogin(_: unknown, f: FormData) {
  const u = await requireRole(['manager', 'admin']);
  const a = await one(`SELECT * FROM promoter_applications WHERE id=$1`, [str(f, 'id')]);
  if (!a) return { error: 'Application not found.' };
  if (a.user_id) return { error: 'This applicant already has a login.' };
  if (!realEmail(a.email)) return { error: 'Add an email for this applicant first: everyone signs in with email.' };
  const { hashPassword } = await import('@/lib/password.mjs');
  const { tempPassword } = await import('@/lib/accounts');
  const email = a.email.toLowerCase();
  if (await one(`SELECT 1 FROM users WHERE lower(email)=$1`, [email])) return { error: `The email ${email} is already used by another account.` };
  const pw = tempPassword();
  const uid = (await one(`INSERT INTO users(email, full_name, password_hash, role, must_change_password) VALUES ($1,$2,$3,'applicant',true) RETURNING id`, [email, a.full_name, hashPassword(pw)]))!.id;
  await q(`UPDATE promoter_applications SET user_id=$1 WHERE id=$2`, [uid, a.id]);
  await audit(u.id, 'recruitment.applicant_login', 'promoter_application', a.id, { ref: a.ref });
  // No revalidate here: a re-render would remove this card's form and, with it, the one-time password message.
  return { ok: `Login created for ${a.full_name}. They sign in with ${email} and the temporary password ${pw}, then choose their own. Tell them by phone; this password is not shown again.` };
}
// A manager resets someone's password: a one-time temporary password, which must be changed at the next sign-in.
export async function resetApplicantPassword(_: unknown, f: FormData) {
  const u = await requireRole(['manager', 'admin']);
  const a = await one(`SELECT a.id, a.ref, a.full_name, a.user_id, us.email, us.role FROM promoter_applications a JOIN users us ON us.id=a.user_id WHERE a.id=$1`, [str(f, 'id', 64)]);
  if (!a) return { error: 'This person has no login yet.' };
  if (!['applicant', 'promoter'].includes(a.role)) return { error: 'Staff passwords are reset by an administrator.' };
  const { hashPassword } = await import('@/lib/password.mjs');
  const { tempPassword } = await import('@/lib/accounts');
  const pw = tempPassword();
  await q(`UPDATE users SET password_hash=$1, must_change_password=true WHERE id=$2`, [hashPassword(pw), a.user_id]);
  await q(`DELETE FROM sessions WHERE user_id=$1`, [a.user_id]);
  await audit(u.id, 'account.password_reset', 'user', a.user_id, { ref: a.ref });
  return { ok: `New temporary password for ${a.full_name}: ${pw}. They sign in with ${a.email} and must choose their own password straight away. Tell them by phone; this is not shown again.` };
}
export async function createPromoterAccount(_: unknown, f: FormData) {
  const u = await requireRole(['manager', 'admin']);
  const { hashPassword } = await import('@/lib/password.mjs');
  const { tempPassword } = await import('@/lib/accounts');
  const { ageOn } = await import('@/lib/auth');
  const a = await one(`SELECT * FROM promoter_applications WHERE id=$1`, [str(f, 'id', 64)]);
  if (!a) return { error: 'Application not found.' };
  if (a.promoter_id) return { error: 'An account already exists for this application.' };
  const age = ageOn(a.date_of_birth);
  if (age < 16 || age > 25) return { error: 'Applicant is outside the 16–25 age range.' };
  const teamId = str(f, 'team_id', 64);
  const { PROMOTERS_PER_COUNTRY, countryName } = await import('@/lib/countries.mjs');
  const country = a.country || 'RW';
  const team = await one(`SELECT pt.id, pt.name, pt.country, count(tm.promoter_id)::int n FROM promoter_teams pt LEFT JOIN team_members tm ON tm.team_id=pt.id WHERE pt.id=$1 GROUP BY pt.id`, [teamId]);
  if (!team) return { error: 'Choose a team.' };
  if (team.country !== country) return { error: `${team.name} is a ${countryName(team.country)} team; the applicant applied from ${countryName(country)}.` };
  if (team.n >= 5) return { error: `${team.name} already has five members.` };
  const active = await one(`SELECT count(*)::int n FROM promoters WHERE status='active' AND country=$1`, [country]);
  if (active!.n >= PROMOTERS_PER_COUNTRY) return { error: `${countryName(country)} already has ${PROMOTERS_PER_COUNTRY} active promoters. The applicant stays on the waiting list.` };
  const next = await one(`SELECT coalesce(max(substring(code from 5)::int), 0) + 1 n FROM promoters WHERE code ~ '^DVP-[0-9]+$'`);
  const code = `DVP-${String(next!.n).padStart(3, '0')}`;
  const consent = age < 18 ? !!a.guardian_consent : false;
  // She already has her own login from sign-up: upgrade it, keeping the password she chose.
  const own = a.user_id ? await one(`SELECT id FROM users WHERE id=$1 AND role='applicant'`, [a.user_id]) : null;
  let uid: string, pw: string | null = null;
  const ownEmail = own ? (await one(`SELECT email FROM users WHERE id=$1`, [own.id]))!.email : a.email;
  if (!realEmail(ownEmail)) return { error: 'Add an email for this applicant first: everyone signs in with email.' };
  if (own) { uid = own.id; await q(`UPDATE users SET role='promoter' WHERE id=$1`, [uid]); }
  else {
    const email = String(a.email).toLowerCase();
    if (await one(`SELECT 1 FROM users WHERE lower(email)=$1`, [email])) return { error: `The email ${email} is already used by another account.` };
    pw = tempPassword();
    uid = (await one(`INSERT INTO users(email, full_name, password_hash, role, must_change_password) VALUES ($1,$2,$3,'promoter',true) RETURNING id`, [email, a.full_name, hashPassword(pw)]))!.id;
  }
  const pid = (await one(`INSERT INTO promoters(user_id, code, date_of_birth, country) VALUES ($1,$2,$3,$4) RETURNING id`, [uid, code, a.date_of_birth, country]))!.id;
  await q(`INSERT INTO promoter_profiles(promoter_id, district, phone, guardian_name, guardian_phone, guardian_consent, consent_type) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [pid, a.district, a.phone, a.guardian_name, a.guardian_phone, consent, consent ? (a.consent_type || 'guardian') : null]);
  if (consent) await q(`INSERT INTO consent_records(promoter_id, subject, granted, method, recorded_by) VALUES ($1,'guardian_participation',true,$2,$3)`, [pid, `sign-up form (${a.consent_type || 'guardian'})`, u.id]);
  await q(`INSERT INTO team_members(team_id, promoter_id) VALUES ($1,$2)`, [team.id, pid]);
  const { maySell, categoryFor } = await import('@/lib/auth');
  const target = maySell(categoryFor(age), consent) ? 3 : 0;
  await q(`INSERT INTO sales_targets(promoter_id, month, target) VALUES ($1, date_trunc('month', now())::date, $2) ON CONFLICT DO NOTHING`, [pid, target]);
  await q(`UPDATE promoter_applications SET status='accepted', promoter_id=$1 WHERE id=$2`, [pid, a.id]);
  await q(`INSERT INTO notifications(user_id, title, body) VALUES ($1,'Welcome to Digital Valley!','Start with your first training module, then ask your AI coach for your plan.')`, [uid]);
  await audit(u.id, 'account.promoter_created', 'promoter', pid, { code, team: team.name, country });
  // No revalidatePath here: the one-time password must stay on screen (the list refreshes on the next visit).
  if (a.email) { const { sendMail } = await import('@/lib/mail'); await sendMail(a.email, `Welcome to Digital Valley, ${code}`, `Hello ${a.full_name.split(' ')[0]},\n\nYou are now a Digital Valley promoter in ${team.name}. Your promoter code is ${code}.\n\nSign in at https://www.digitalvalley.space/promoters/login ${pw ? `with your email ${ownEmail} and the temporary password the programme team gives you` : `with your email ${ownEmail} and the password you chose when you applied`}.\n\nDigital Valley Academy`); }
  if (!pw) return { ok: `Done. ${a.full_name} is now promoter ${code} in ${team.name}. They sign in with ${ownEmail} and the password they chose when they applied, and will see the promoter dashboard.` };
  return { ok: `Account created. Promoter code ${code}; sign-in email ${ownEmail}; temporary password ${pw}. Give these to ${a.full_name} in person or by phone; a new password must be chosen at first sign-in. This password is not shown again.` };
}
export async function createStaffAccount(_: unknown, f: FormData) {
  const u = await requireRole(['manager', 'admin']);
  const { hashPassword } = await import('@/lib/password.mjs');
  const { tempPassword, STAFF_ROLES } = await import('@/lib/accounts');
  const role = str(f, 'role'); const name = str(f, 'full_name', 120); const email = str(f, 'email', 200).toLowerCase();
  if (!(STAFF_ROLES as readonly string[]).includes(role)) return { error: 'Choose a role.' };
  if (role === 'manager' && u.role !== 'admin') return { error: 'Only an administrator can create manager accounts.' };
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: 'Enter a name and a valid email.' };
  if (await one(`SELECT 1 FROM users WHERE lower(email)=$1`, [email])) return { error: 'That email already has an account.' };
  const pw = tempPassword();
  const uid = (await one(`INSERT INTO users(email, full_name, password_hash, role, must_change_password) VALUES ($1,$2,$3,$4,true) RETURNING id`, [email, name, hashPassword(pw), role]))!.id;
  if (role === 'supervisor') {
    const sid = (await one(`INSERT INTO supervisors(user_id, department_id, phone) VALUES ($1,(SELECT id FROM departments ORDER BY created_at LIMIT 1),$2) RETURNING id`, [uid, str(f, 'phone', 30) || null]))!.id;
    const team = str(f, 'team_id', 64); if (team) await q(`UPDATE promoter_teams SET supervisor_id=$1 WHERE id=$2`, [sid, team]);
  }
  await audit(u.id, 'account.staff_created', 'user', uid, { role });
  return { ok: `Account created for ${name} (${email}). Temporary password: ${pw}. Share it privately; it must be changed at first sign-in and is not shown again.` };
}
export async function setTeamSupervisor(f: FormData) {
  const u = await requireRole(['manager', 'admin']);
  await q(`UPDATE promoter_teams SET supervisor_id=nullif($1,'')::uuid WHERE id=$2`, [str(f, 'supervisor_id', 64), str(f, 'team_id', 64)]);
  await audit(u.id, 'team.supervisor_set', 'promoter_team', str(f, 'team_id', 64)); revalidatePath('/manager/people');
}
export async function setUserActive(f: FormData) {
  const u = await requireRole(['manager', 'admin']); const id = str(f, 'user_id', 64); const on = str(f, 'active') === 'true';
  if (id === u.id) return;
  const target = await one(`SELECT role FROM users WHERE id=$1`, [id]); if (!target || (target.role === 'admin' && u.role !== 'admin')) return;
  await q(`UPDATE users SET is_active=$1 WHERE id=$2`, [on, id]); if (!on) await q(`DELETE FROM sessions WHERE user_id=$1`, [id]);
  await audit(u.id, on ? 'account.reactivated' : 'account.deactivated', 'user', id); revalidatePath('/manager/people');
}
export async function changePassword(_: unknown, f: FormData) {
  const u = await currentUser(); if (!u) redirect('/login');
  const { hashPassword, verifyPassword } = await import('@/lib/password.mjs');
  const cur = String(f.get('current') ?? ''), pw = String(f.get('new') ?? ''), pw2 = String(f.get('confirm') ?? '');
  const row = await one(`SELECT password_hash FROM users WHERE id=$1`, [u.id]);
  if (!row || !verifyPassword(cur, row.password_hash)) return { error: 'Your current password is not right.' };
  if (pw.length < 10) return { error: 'Choose a new password of at least 10 characters.' };
  if (pw !== pw2) return { error: 'The two new passwords do not match.' };
  if (pw === cur) return { error: 'Choose a password different from the temporary one.' };
  await q(`UPDATE users SET password_hash=$1, must_change_password=false WHERE id=$2`, [hashPassword(pw), u.id]);
  await audit(u.id, 'auth.password_changed', 'user', u.id);
  redirect(u.promoter ? '/dashboard' : u.role === 'applicant' ? '/application' : '/manager');
}
