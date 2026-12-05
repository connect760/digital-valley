'use server';
import crypto from 'node:crypto';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { login, logout, currentUser, can, sha, type SessionUser } from '@/lib/auth';
import { q, one, audit } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/password.mjs';
import * as G from '@/lib/godi';
import { runAgent, runAll } from '@/lib/agents';
import { loadDemo, clearDemo } from '@/lib/demo';

const s = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const withMsg = (back: string, k: 'msg' | 'error', v: string) => `${back}${back.includes('?') ? '&' : '?'}${k}=${encodeURIComponent(v)}`;
/** Runs an action for a signed-in user with a permission, then returns to `back` with a message. */
async function act(perm: string | null, back: string, fn: (u: SessionUser) => Promise<string | void>) {
  const u = await currentUser();
  if (!u) redirect('/login');
  if (perm && !can(u, perm)) redirect(withMsg(back, 'error', 'Your role does not allow this action.'));
  let dest: string;
  try { const m = await fn(u); dest = m?.startsWith('/') ? m : withMsg(back, 'msg', m || 'Saved.'); }
  catch (e: any) { if (e?.digest?.startsWith?.('NEXT_REDIRECT')) throw e; dest = withMsg(back, 'error', e instanceof G.GodiError ? e.message : `Something went wrong: ${e.message}`); }
  revalidatePath('/', 'layout');
  redirect(dest);
}

// ---------- auth
export async function loginAction(f: FormData) {
  const r = await login(s(f, 'email'), s(f, 'password'));
  if (r === 'locked') redirect('/login?error=locked');
  if (!r) redirect('/login?error=1');
  redirect(r === 'change_password' ? '/account?first=1' : '/dashboard');
}
export async function logoutAction() { await logout(); redirect('/login'); }
export async function changePasswordAction(f: FormData) {
  const u = await currentUser(); if (!u) redirect('/login');
  const cur = s(f, 'current'), next = s(f, 'next');
  const row = await one('SELECT password_hash FROM users WHERE id=$1', [u.id]);
  if (!verifyPassword(cur, row.password_hash)) redirect('/account?error=' + encodeURIComponent('Current password is wrong.'));
  if (next.length < 12 || !/[A-Za-z]/.test(next) || !/[0-9]/.test(next)) redirect('/account?error=' + encodeURIComponent('Use at least 12 characters with letters and numbers.'));
  await q(`UPDATE users SET password_hash=$2, must_change_password=false, updated_at=now() WHERE id=$1`, [u.id, hashPassword(next)]);
  await q(`DELETE FROM sessions WHERE user_id=$1`, [u.id]);
  await audit(u.id, 'auth.password_changed', 'user', u.id);
  await logout();
  redirect('/login?msg=' + encodeURIComponent('Password changed. Sign in with your new password.'));
}

// ---------- public enquiry (landing page)
const hits = new Map<string, number[]>();
export async function publicEnquiryAction(f: FormData) {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  const back = `/ai-architect${s(f, 'ref') ? `?ref=${encodeURIComponent(s(f, 'ref'))}` : ''}`;
  if (s(f, 'website')) redirect(back + '#apply'); // honeypot
  const now = Date.now(), list = (hits.get(ip) || []).filter((t) => now - t < 3600_000);
  if (list.length >= 5) redirect(withMsg(back, 'error', 'Too many submissions from this connection. Please try again later.') + '#apply');
  hits.set(ip, [...list, now]);
  if (f.get('consent_enquiry') !== 'on') redirect(withMsg(back, 'error', 'Please tick the consent box so we can process your enquiry.') + '#apply');
  let ref = '';
  try {
    const learning = s(f, 'learning_objective'), reason = s(f, 'reason_for_interest');
    const r = await G.createProspect({
      source_code: s(f, 'via') === 'advisor' ? 'gip-advisor' : 'gip-landing', full_name: s(f, 'full_name'), email: s(f, 'email'), country: s(f, 'country'),
      professional_role: s(f, 'professional_role'), background: s(f, 'background'), ai_experience: s(f, 'ai_experience') || 'unknown',
      learning_objective: learning, reason_for_interest: reason, preferred_contact: s(f, 'preferred_contact') || 'email',
      evidence: { type: 'form_submission', excerpt: [`Role: ${s(f, 'professional_role') || 'not given'}.`, learning && `Learning objective: ${learning}.`, reason && `Reason for interest: ${reason}.`, s(f, 'background') && `Background: ${s(f, 'background')}.`].filter(Boolean).join(' '), source_url: 'GIP AI programme landing page' },
      consent_enquiry: true, consent_marketing: f.get('consent_marketing') === 'on', consent_method: 'landing_page_checkbox', ip,
      enquiry: { channel: 'landing_page', message: reason || learning, payload: { country: s(f, 'country'), preferred_contact: s(f, 'preferred_contact') } },
      referral_code: s(f, 'ref') || undefined,
    }, null, 'public:landing_page');
    ref = r.ref;
    if (s(f, 'conversation')) await q(`UPDATE advisor_conversations SET prospect_id=$2, updated_at=now() WHERE id=$1`, [s(f, 'conversation'), r.id]).catch(() => {});
  } catch (e: any) {
    redirect(withMsg(back, 'error', e instanceof G.GodiError ? e.message : 'We could not save your enquiry. Please try again.') + '#apply');
  }
  redirect(`/ai-architect/thanks?ref=${encodeURIComponent(ref)}`);
}

// ---------- prospects
export async function createProspectAction(f: FormData) {
  await act('prospects.write', '/prospects/new', async (u) => {
    const ev = s(f, 'evidence');
    if (!ev) throw new G.GodiError('Add the evidence: what did this person do or say, and where?');
    const consentE = s(f, 'consent_enquiry') === 'yes', consentM = s(f, 'consent_marketing') === 'yes';
    if ((consentE || consentM) && !s(f, 'consent_wording')) throw new G.GodiError('Record the exact consent wording the person agreed to');
    const r = await G.createProspect({
      source_id: s(f, 'source_id'), campaign_id: s(f, 'campaign_id') || undefined, full_name: s(f, 'full_name'), email: s(f, 'email'), phone: s(f, 'phone'),
      country: s(f, 'country'), city: s(f, 'city'), professional_role: s(f, 'professional_role'), ai_experience: s(f, 'ai_experience') || 'unknown',
      learning_objective: s(f, 'learning_objective'), reason_for_interest: s(f, 'reason_for_interest'), preferred_contact: s(f, 'preferred_contact') || undefined,
      evidence: { type: s(f, 'evidence_type') || 'staff_note', excerpt: ev, source_url: s(f, 'source_url'), observed_at: s(f, 'observed_at') || undefined },
      ...(consentE || consentM ? { consent_enquiry: consentE, consent_marketing: consentM, consent_wording: { enquiry: s(f, 'consent_wording') || undefined, marketing: s(f, 'consent_wording') || undefined, version: 'staff-recorded' }, consent_method: s(f, 'consent_method') || 'recorded by staff' } : {}),
      enquiry: s(f, 'is_enquiry') === 'yes' ? { channel: 'manual', message: s(f, 'reason_for_interest') } : undefined,
      owner_user_id: u.id, is_demo: f.get('is_demo') === 'on',
    }, u.id);
    return `/prospects/${r.id}?msg=${encodeURIComponent(r.merged ? `Matched existing record ${r.ref}: evidence added to it.` : `Created ${r.ref}.`)}`;
  });
}
const P = (f: FormData) => `/prospects/${s(f, 'id')}`;
export async function updateProspectAction(f: FormData) {
  await act('prospects.write', P(f), async (u) => {
    const patch: any = {}; for (const k of ['full_name', 'email', 'phone', 'country', 'city', 'professional_role', 'ai_experience', 'owner_user_id', 'follow_up_at']) if (f.has(k)) patch[k] = s(f, k);
    await G.updateProspect(s(f, 'id'), patch, u.id); return 'Details updated.';
  });
}
export async function addEvidenceAction(f: FormData) {
  await act('prospects.write', P(f), async (u) => { await G.addEvidence(s(f, 'id'), { type: s(f, 'evidence_type'), excerpt: s(f, 'excerpt'), source_url: s(f, 'source_url'), observed_at: s(f, 'observed_at') || undefined }, u.id); return 'Evidence added and signals extracted.'; });
}
export async function reviewAction(f: FormData) {
  const back = s(f, 'back') || P(f);
  await act('evidence.review', back, async (u) => { await G.review(s(f, 'id'), s(f, 'decision'), s(f, 'note'), u.id, { signal_id: s(f, 'signal_id') || undefined, evidence_id: s(f, 'evidence_id') || undefined }); return 'Review recorded.'; });
}
export async function consentAction(f: FormData) {
  await act('prospects.write', P(f), async (u) => { await G.recordConsent(s(f, 'id'), s(f, 'purpose') as any, s(f, 'granted') === 'yes', s(f, 'wording'), s(f, 'method'), u.id); return 'Permission updated.'; });
}
export async function stageAction(f: FormData) {
  const back = s(f, 'back') || P(f);
  await act('prospects.write', back, async (u) => { await G.moveStage(s(f, 'id'), s(f, 'stage'), s(f, 'reason'), u.id); return 'Stage updated.'; });
}
export async function adjustScoreAction(f: FormData) {
  await act('evidence.review', P(f), async (u) => { const r = await G.adjustScore(s(f, 'id'), s(f, 'component'), Number(s(f, 'value')), s(f, 'reason'), u.id); return `Score adjusted: PSS ${r.pss}.`; });
}
export async function rescoreAction(f: FormData) {
  await act('prospects.read', P(f), async (u) => { const r = await G.rescore(s(f, 'id'), u.id); return `Recalculated: PSS ${r.pss}.`; });
}
export async function draftOutreachAction(f: FormData) {
  await act('prospects.write', P(f), async (u) => { await G.draftOutreach(s(f, 'id'), { channel: s(f, 'channel'), purpose: s(f, 'purpose'), subject: s(f, 'subject'), body: s(f, 'body') }, u.id); return 'Draft saved for approval.'; });
}
export async function decideOutreachAction(f: FormData) {
  const back = s(f, 'back') || '/agents';
  await act('outreach.approve', back, async (u) => { await G.decideOutreach(s(f, 'outreach_id'), s(f, 'decision') as any, u.id, s(f, 'body') || undefined); return s(f, 'decision') === 'sent' ? 'Marked as sent.' : s(f, 'decision') === 'approve' ? 'Approved. Send it from your mailbox, then mark it sent.' : 'Draft rejected.'; });
}
export async function inboundAction(f: FormData) {
  await act('prospects.write', P(f), async (u) => { await G.logInbound(s(f, 'id'), s(f, 'channel'), s(f, 'body'), u.id); return 'Reply logged as evidence.'; });
}
export async function eraseAction(f: FormData) {
  await act('*', P(f), async (u) => { await G.erasePerson(s(f, 'id'), u.id, s(f, 'reason')); return '/prospects?msg=' + encodeURIComponent('Personal data erased and logged.'); });
}

// ---------- admissions
export async function applicationAction(f: FormData) {
  const back = s(f, 'back') || P(f);
  await act('admissions.write', back, async (u) => { const a = await G.recordApplication(s(f, 'id'), u.id, s(f, 'notes')); return `Application ${a.ref} recorded.`; });
}
export async function requestPaymentAction(f: FormData) {
  const back = s(f, 'back') || P(f);
  await act('admissions.write', back, async (u) => { await G.requestPayment(s(f, 'id'), u.id); return 'Payment requested (USD 400 pending).'; });
}
export async function confirmPaymentAction(f: FormData) {
  const back = s(f, 'back') || P(f);
  await act('payments.confirm', back, async (u) => {
    await G.confirmPayment(s(f, 'payment_id'), s(f, 'reference'), u.id, { provider: s(f, 'provider') || 'manual', method: s(f, 'method') });
    return 'Payment confirmed. You can now enrol the student.';
  });
}
export async function enrolAction(f: FormData) {
  const back = s(f, 'back') || P(f);
  await act('payments.confirm', back, async (u) => { const e = await G.enrol(s(f, 'id'), u.id, { basis: (s(f, 'basis') || 'confirmed_payment') as any, note: s(f, 'note'), cohort: s(f, 'cohort') }); return `Enrolled. Student ID ${e.student_id}.`; });
}

// ---------- campaigns, sources, referrals
export async function createCampaignAction(f: FormData) {
  await act('campaigns.write', '/campaigns', async (u) => {
    const code = s(f, 'code').toUpperCase();
    if (!/^[A-Z0-9-]{4,40}$/.test(code)) throw new G.GodiError('Campaign ID: 4–40 capital letters, numbers or dashes');
    const n = (k: string) => Math.max(0, Math.round(Number(s(f, k)) || 0));
    const price = Number(s(f, 'price_usd')); if (!(price >= 0)) throw new G.GodiError('Enter a valid price');
    const r = await one(`INSERT INTO campaigns(organization_id, code, name, country, audience, programme, price_usd, target_discovered, target_enquiries, target_qualified, target_applications, target_enrolments, target_revenue, status, start_date, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'active',current_date,$14) RETURNING id`,
      [u.organization_id, code, s(f, 'name'), s(f, 'country'), s(f, 'audience'), s(f, 'programme'), price, n('target_discovered'), n('target_enquiries'), n('target_qualified'), n('target_applications'), n('target_enrolments'), n('target_enrolments') * price, u.id]).catch((e) => { throw new G.GodiError(/unique/.test(e.message) ? 'That campaign ID exists' : e.message); });
    for (const sid of f.getAll('source_ids')) await q(`INSERT INTO sources(organization_id, campaign_id, code, name, category, url, access_method, permission_status, is_ordinary_channel)
      SELECT organization_id, $2, code || '-' || $3, name, category, url, access_method, permission_status, is_ordinary_channel FROM sources WHERE id=$1 ON CONFLICT DO NOTHING`, [String(sid), r!.id, code.toLowerCase()]);
    await audit(u.id, 'campaign.created', 'campaign', r!.id, { code });
    return `Campaign ${code} created.`;
  });
}
export async function campaignStatusAction(f: FormData) {
  await act('campaigns.write', '/campaigns', async (u) => { await q(`UPDATE campaigns SET status=$2, updated_at=now() WHERE id=$1`, [s(f, 'id'), s(f, 'status')]); await audit(u.id, 'campaign.status', 'campaign', s(f, 'id'), { status: s(f, 'status') }); return 'Campaign updated.'; });
}
export async function createSourceAction(f: FormData) {
  await act('campaigns.write', '/sources', async (u) => {
    const camp = await G.defaultCampaign();
    const code = s(f, 'name').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) + '-' + crypto.randomBytes(2).toString('hex');
    const r = await one(`INSERT INTO sources(organization_id, campaign_id, code, name, category, url, access_method, permission_status, terms_notes) VALUES ($1,$2,$3,$4,$5,nullif($6,''),$7,$8,nullif($9,'')) RETURNING id`,
      [u.organization_id, s(f, 'campaign_id') || camp.id, code, s(f, 'name'), s(f, 'category'), s(f, 'url'), s(f, 'access_method'), s(f, 'permission_status'), s(f, 'terms_notes')]);
    await q(`INSERT INTO source_connectors(source_id, connector_type, status, user_action_required) VALUES ($1,$2,$3,$4)`,
      [r!.id, s(f, 'access_method'), s(f, 'access_method') === 'manual_import' || s(f, 'access_method') === 'partner_list' ? 'manual_only' : 'not_configured', 'Configure this connector or use CSV import.']);
    await audit(u.id, 'source.created', 'source', r!.id, { name: s(f, 'name') });
    return 'Source added.';
  });
}
export async function sourcePermissionAction(f: FormData) {
  await act('campaigns.write', '/sources', async (u) => { await q(`UPDATE sources SET permission_status=$2, terms_notes=coalesce(nullif($3,''), terms_notes), updated_at=now() WHERE id=$1`, [s(f, 'id'), s(f, 'permission_status'), s(f, 'terms_notes')]); await audit(u.id, 'source.permission', 'source', s(f, 'id'), { status: s(f, 'permission_status') }); return 'Permission status updated.'; });
}
export async function sourceCostAction(f: FormData) {
  await act('campaigns.write', '/sources', async (u) => {
    const amt = Number(s(f, 'amount')); if (!(amt > 0)) throw new G.GodiError('Enter an amount above 0');
    if (!s(f, 'description')) throw new G.GodiError('Describe the cost (e.g. "Dubai AI meetup sponsorship")');
    const camp = await G.defaultCampaign();
    await q(`INSERT INTO source_costs(source_id, campaign_id, amount_usd, incurred_on, description, recorded_by) VALUES ($1,$2,$3,coalesce(nullif($4,'')::date, current_date),$5,$6)`, [s(f, 'id'), camp.id, amt, s(f, 'date'), s(f, 'description'), u.id]);
    await audit(u.id, 'source.cost', 'source', s(f, 'id'), { amount: amt }); return 'Actual cost recorded.';
  });
}
export async function referralAction(f: FormData) {
  await act('campaigns.write', '/campaigns', async (u) => {
    const camp = await G.defaultCampaign();
    const code = (s(f, 'code') || 'GIP-' + crypto.randomBytes(3).toString('hex')).toUpperCase();
    if (!/^[A-Z0-9-]{4,24}$/.test(code)) throw new G.GodiError('Referral code: 4–24 capital letters, numbers or dashes');
    if (!s(f, 'label')) throw new G.GodiError('Give the referrer an internal label');
    await q(`INSERT INTO referrals(campaign_id, code, referrer_label, created_by) VALUES ($1,$2,$3,$4)`, [camp.id, code, s(f, 'label'), u.id]).catch(() => { throw new G.GodiError('That code is already used'); });
    await audit(u.id, 'referral.created', 'referral', code, { label: s(f, 'label') }); return `Referral code ${code} created.`;
  });
}

// ---------- agents
export async function runAgentAction(f: FormData) {
  await act('agents.run', '/agents', async (u) => {
    if (s(f, 'agent') === 'all') { const r = await runAll('manual', u.id); return `Ran ${r.length} agents: ${r.filter((x) => x.status === 'succeeded').length} succeeded.`; }
    const r = await runAgent(s(f, 'agent'), { actor: u.id, trigger: 'manual' }); return `Agent ${r.status}.`;
  });
}
export async function toggleAgentAction(f: FormData) {
  await act('*', '/agents', async (u) => { await q(`UPDATE agent_controls SET paused = NOT paused, updated_by=$2, updated_at=now() WHERE agent=$1`, [s(f, 'agent'), u.id]); await audit(u.id, 'agent.toggled', 'agent', s(f, 'agent')); return 'Agent status changed.'; });
}

// ---------- import
export async function importAction(f: FormData) {
  await act('imports.run', '/imports', async (u) => {
    const file = f.get('file') as File | null;
    if (!file || !file.size) throw new G.GodiError('Choose a CSV file');
    const camp = s(f, 'campaign_id') || (await G.defaultCampaign()).id;
    const r: any = await G.importCSV(await file.text(), file.name, s(f, 'source_id'), camp, u.id, f.get('commit') === 'yes');
    if (r.preview) {
      await q(`INSERT INTO import_jobs(campaign_id, source_id, filename, status, rows_total, rows_imported, rows_flagged, rows_duplicate, rows_rejected, report, created_by) VALUES ($1,$2,$3,'validated',$4,0,$5,$6,$7,$8,$9)`,
        [camp, s(f, 'source_id'), file.name, r.summary.total, r.summary.flag, r.summary.duplicate, r.summary.reject, JSON.stringify(r.report), u.id]);
      return `Checked ${file.name}: ${r.summary.import} ready, ${r.summary.flag} flagged (no consent), ${r.summary.duplicate} duplicates, ${r.summary.reject} rejected. Nothing imported yet.`;
    }
    return `Imported ${r.summary.imported} of ${r.summary.total} rows from ${file.name}. Flagged rows were not imported.`;
  });
}

// ---------- settings
export async function saveSettingAction(f: FormData) {
  await act('*', '/settings', async (u) => {
    const key = s(f, 'key');
    let value: any;
    if (key === 'contact') value = { email: s(f, 'email'), phone: s(f, 'phone'), whatsapp: s(f, 'whatsapp'), address: s(f, 'address') };
    else if (key === 'curriculum') value = s(f, 'curriculum').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 20);
    else if (key === 'auto_enrol_on_verified_payment') value = f.get('value') === 'on';
    else if (key === 'payment_link_template') value = s(f, 'value');
    else throw new G.GodiError('Unknown setting');
    await q(`INSERT INTO settings(key, value, updated_by) VALUES ($1,$2,$3) ON CONFLICT (key) DO UPDATE SET value=$2, updated_by=$3, updated_at=now()`, [key, JSON.stringify(value), u.id]);
    await audit(u.id, 'settings.updated', 'setting', key, { value }); return 'Setting saved.';
  });
}
export async function createUserAction(f: FormData) {
  await act('*', '/settings', async (u) => {
    const email = s(f, 'email').toLowerCase(), pw = crypto.randomBytes(9).toString('base64url');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new G.GodiError('Enter a valid email');
    await q(`INSERT INTO users(organization_id, email, full_name, password_hash, role, must_change_password) VALUES ($1,$2,$3,$4,$5,true)`, [u.organization_id, email, s(f, 'full_name'), hashPassword(pw), s(f, 'role')])
      .catch(() => { throw new G.GodiError('A user with that email exists'); });
    await audit(u.id, 'user.created', 'user', email, { role: s(f, 'role') });
    return `User created. Temporary password (shown once): ${pw}`;
  });
}
export async function toggleUserAction(f: FormData) {
  await act('*', '/settings', async (u) => { if (s(f, 'id') === u.id) throw new G.GodiError('You cannot deactivate yourself'); await q(`UPDATE users SET is_active = NOT is_active WHERE id=$1`, [s(f, 'id')]); await q(`DELETE FROM sessions WHERE user_id=$1`, [s(f, 'id')]); await audit(u.id, 'user.toggled', 'user', s(f, 'id')); return 'User updated.'; });
}
export async function createTokenAction(f: FormData) {
  await act('*', '/settings', async (u) => {
    const t = 'godi_' + crypto.randomBytes(24).toString('base64url');
    const scopes = s(f, 'scope') === 'enquiries' ? ['enquiries.create'] : null;
    await q(`INSERT INTO api_tokens(user_id, name, token_hash, scopes) VALUES ($1,$2,$3,$4)`, [u.id, s(f, 'name') || 'API token', sha(t), scopes]);
    await audit(u.id, 'api_token.created', 'api_token', s(f, 'name'));
    return `API token created. Copy it now — it is not shown again: ${t}`;
  });
}
export async function revokeTokenAction(f: FormData) {
  await act('*', '/settings', async (u) => { await q(`UPDATE api_tokens SET revoked_at=now() WHERE id=$1`, [s(f, 'id')]); await audit(u.id, 'api_token.revoked', 'api_token', s(f, 'id')); return 'Token revoked.'; });
}
export async function demoAction(f: FormData) {
  await act('*', '/settings', async (u) => {
    if (s(f, 'op') === 'load') { const n = await loadDemo(u.id); return `Loaded ${n} fictional DEMO prospects. View them with “Demo data” on the dashboard.`; }
    const n = await clearDemo(u.id); return `Removed ${n} DEMO prospects.`;
  });
}
