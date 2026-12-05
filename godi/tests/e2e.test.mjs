// End-to-end acceptance test: the full GIP journey from a real-looking voluntary enquiry to a paid, enrolled student.
// Needs the app running (BASE, default http://localhost:3001/godi) against a database with an admin (ADMIN_EMAIL/ADMIN_PASSWORD)
// and PAYMENT_WEBHOOK_SECRET set on the server (same value here). All test people are fictional and marked (DEMO).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE || 'http://localhost:3001/godi';
const ADMIN = process.env.ADMIN_EMAIL || 'admin@gip.test', PW = process.env.ADMIN_PASSWORD || 'AdminPass2026!';
const SECRET = process.env.PAYMENT_WEBHOOK_SECRET || 'testsecret';
const SHOTS = process.env.SHOTS;
const tag = Date.now().toString(36);
let browser, ctx, page, token, enquiryToken, enquiryRef, prospectId;
const shot = async (p, n, full = true) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: full }); };
// Server actions redirect back with a status message; wait for a *new* message after each submit.
let lastMsg = new WeakMap();
const msg = async (p) => {
  const prev = lastMsg.get(p) ?? null;
  await p.waitForFunction((b) => { const e = document.querySelector('[role=status],[role=alert]'); return e && e.textContent.trim() !== b && !location.search.includes('_rsc'); }, prev, { timeout: 20000 });
  const t = (await p.locator('[role=status],[role=alert]').first().textContent()).trim();
  lastMsg.set(p, t); return t;
};
async function api(method, path, body, tk = token) {
  const r = await fetch(`${BASE}/api/v1${path}`, { method, headers: { authorization: `Bearer ${tk}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const ct = r.headers.get('content-type') || '';
  return { status: r.status, body: ct.includes('json') ? await r.json() : await r.text() };
}

before(async () => {
  browser = await chromium.launch();
  ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  // Test machines may have no internet: don't let the web-font request hold up page loads.
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  page = await ctx.newPage();
});
after(async () => { await browser?.close(); });

test('01 login rejects a wrong password', async () => {
  await page.goto(`${BASE}/login`);
  await page.fill('#email', ADMIN); await page.fill('#password', 'wrong-password'); await page.click('button[type=submit]');
  await page.getByRole('alert').waitFor();
});
test('02 administrator logs in', async () => {
  await page.fill('#email', ADMIN); await page.fill('#password', PW);
  await Promise.all([page.waitForURL(/dashboard|account/), page.click('button[type=submit]')]);
  assert.match(page.url(), /dashboard/);
  await page.getByText('Discovery-to-enrolment pipeline').waitFor();
});
test('03 admin creates API tokens (full, and enquiries-only for the website/voice agent)', async () => {
  await page.goto(`${BASE}/settings`);
  await page.fill('input[name=name][placeholder*="Token"]', `E2E full ${tag}`); await page.selectOption('select[name=scope]', 'full'); await page.getByRole('button', { name: 'Create token' }).click();
  token = (await msg(page)).match(/godi_[A-Za-z0-9_-]+/)[0];
  await page.fill('input[name=name][placeholder*="Token"]', `E2E enquiries ${tag}`); await page.selectOption('select[name=scope]', 'enquiries'); await page.getByRole('button', { name: 'Create token' }).click();
  enquiryToken = (await msg(page)).match(/godi_[A-Za-z0-9_-]+/)[0];
  assert.ok(token && enquiryToken);
});
test('04 RBAC: an enquiries-only token cannot read the register', async () => {
  const r = await api('GET', '/prospects', null, enquiryToken); assert.equal(r.status, 403);
  const n = await fetch(`${BASE}/api/v1/prospects`); assert.equal(n.status, 401);
});
test('05 create a UAE AI-course campaign', async () => {
  await page.goto(`${BASE}/campaigns`);
  await page.fill('input[name=code]', `GODI-TEST-${tag.toUpperCase()}`.slice(0, 40)); await page.fill('input[name=name]', 'E2E test campaign'); await page.fill('input[name=country]', 'United Arab Emirates');
  await page.getByRole('button', { name: 'Create campaign' }).click();
  assert.match(await msg(page), /created/);
});
test('06 add a prospect manually with evidence; duplicate email merges', async () => {
  await page.goto(`${BASE}/prospects/new`);
  await page.fill('#full_name', `Manual Person ${tag} (DEMO)`); await page.fill('#email', `manual.${tag}@example.com`); await page.fill('#professional_role', 'Business Analyst');
  await page.fill('#evidence', 'Asked at the GIP stand about the AI architecture certification and fees.'); await page.selectOption('#is_enquiry', 'yes');
  await page.selectOption('#consent_enquiry', 'yes'); await page.fill('#consent_wording', 'Agreed verbally that GIP may contact me about my enquiry'); await page.check('input[name=is_demo]');
  await Promise.all([page.waitForURL(/prospects\/[0-9a-f-]{36}/), page.getByRole('button', { name: 'Save prospect' }).click()]);
  assert.match(await msg(page), /Created G-/);
  await page.goto(`${BASE}/prospects/new`);
  await page.fill('#full_name', `Manual Person ${tag} (DEMO)`); await page.fill('#email', `MANUAL.${tag}@example.com`); await page.fill('#evidence', 'Second note.'); await page.check('input[name=is_demo]');
  await Promise.all([page.waitForURL(/prospects\//), page.getByRole('button', { name: 'Save prospect' }).click()]);
  assert.match(await msg(page), /Matched existing record/);
});
test('07 import an authorised CSV: check first, flags rows without consent, then imports', async () => {
  const csv = `full_name,email,professional_role,evidence,consent_enquiry,consent_wording\n`
    + `Import One ${tag} (DEMO),imp1.${tag}@example.com,Data Analyst,Registered for AI webinar,yes,Share my details with GIP\n`
    + `Import Two ${tag} (DEMO),imp2.${tag}@example.com,Developer,Registered,no,\n`
    + `Import Bad (DEMO),bad-email,Developer,x,yes,x\n`;
  const file = `/tmp/godi-e2e-${tag}.csv`; fs.writeFileSync(file, csv);
  await page.goto(`${BASE}/imports`);
  await page.setInputFiles('input[type=file]', file); await page.selectOption('select[name=source_id]', { label: 'GIP AI learning webinars' });
  await page.getByRole('button', { name: '1 · Check file' }).click();
  assert.match(await msg(page), /1 ready, 1 flagged .* 1 rejected\. Nothing imported/);
  await page.setInputFiles('input[type=file]', file); await page.selectOption('select[name=source_id]', { label: 'GIP AI learning webinars' });
  await page.getByRole('button', { name: '2 · Import valid rows' }).click();
  assert.match(await msg(page), /Imported 1 of 3/);
  await shot(page, '07-import');
});
test('08 a visitor asks the AI advisor, then submits a real voluntary enquiry on the landing page', async () => {
  const v = await browser.newContext({ ...devices['iPhone 13'] }); await v.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort()); const p = await v.newPage();
  await p.goto(`${BASE}/ai-architect`);
  await p.getByText('Architect the Intelligence Behind Tomorrow.').waitFor();
  await shot(p, '08a-landing-phone', false);
  await p.locator('#advisor-input').fill('Is it accredited?'); await p.getByRole('button', { name: 'Send' }).click();
  await p.getByText(/won’t guess/).waitFor();
  await p.locator('#full_name').fill(`Layla Enquirer ${tag} (DEMO)`); await p.locator('#email').fill(`layla.${tag}@example.com`);
  await p.locator('#professional_role').fill('Aviation Operations Manager'); await p.locator('#ai_experience').selectOption('beginner');
  await p.locator('#learning_objective').fill('Lead AI adoption strategy in airport operations and move into AI advisory work');
  await p.locator('#reason_for_interest').fill('I want an AI certification that covers architecture and strategy.');
  await p.check('input[name=consent_enquiry]');
  await Promise.all([p.waitForURL(/thanks/), p.getByRole('button', { name: 'Submit application enquiry' }).click()]);
  enquiryRef = new URL(p.url()).searchParams.get('ref'); assert.match(enquiryRef, /^G-\d+/);
  await shot(p, '08b-thanks', false); await v.close();
});
test('09 the enquiry is stored with its source, evidence and consent record; signals extracted', async () => {
  const r = await api('GET', `/prospects?q=${enquiryRef}&mode=all`); assert.equal(r.status, 200);
  prospectId = r.body.data.find((x) => x.ref === enquiryRef).id;
  const d = (await api('GET', `/prospects/${prospectId}`)).body.data;
  assert.equal(d.stage, 'enquiry_received');
  assert.equal(d.consents.find((c) => c.purpose === 'enquiry_processing').granted, true);
  assert.equal(d.consents.find((c) => c.purpose === 'marketing').granted, false, 'marketing never inferred');
  const ev = (await api('GET', `/prospects/${prospectId}/evidence`)).body;
  assert.equal(ev.evidence[0].source, 'GIP AI programme landing page');
  assert.ok(ev.signals.some((s) => s.signal_type === 'ai_certification_enquiry' && s.origin === 'observed'));
});
test('10 GODI suitability score: components, weights and formula are consistent', async () => {
  const s = (await api('GET', `/prospects/${prospectId}`)).body.data.score;
  assert.equal(s.components.length, 5);
  const sum = s.components.reduce((a, c) => a + Number(c.value) * Number(c.weight), 0);
  assert.ok(Math.abs(sum - s.pss) < 0.01, `PSS ${s.pss} equals Σ value×weight ${sum}`);
  for (const c of s.components) if (Number(c.value) > 0) assert.ok(c.evidence_ids.length > 0, `${c.component} cites evidence`);
  assert.ok(s.pss >= 60, `aviation manager with explicit enquiry should be at least promising, got ${s.pss}`);
});
test('11 reviewer approves the evidence and adjusts a component with an audited reason', async () => {
  await page.goto(`${BASE}/prospects/${prospectId}`);
  await page.getByRole('button', { name: 'Approve' }).first().click(); assert.match(await msg(page), /Review recorded/);
  const r = await api('POST', `/prospects/${prospectId}/score`, { component: 'F', value: 90, reason: 'Objective explicitly matches strategic advisory track' });
  assert.equal(r.status, 200);
  const comps = (await api('GET', `/prospects/${prospectId}`)).body.data.score.components;
  assert.equal(Number(comps.find((c) => c.component === 'F').value), 90);
  const bad = await api('POST', `/prospects/${prospectId}/score`, { component: 'F', value: 90, reason: 'x' }); assert.equal(bad.status, 400);
});
test('12 outreach: agent drafts need approval; sending without approval is impossible', async () => {
  await api('POST', '/agents/discovery/run', { agent: 'admissions_assistant' });
  await page.goto(`${BASE}/prospects/${prospectId}`);
  await page.getByText('drafted by admissions assistant').first().waitFor();
  const before = await page.getByRole('button', { name: 'I have sent it — mark sent' }).count(); assert.equal(before, 0, 'no send button before approval');
  await page.locator('form:has(input[name=outreach_id]) button', { hasText: 'Approve' }).first().click();
  assert.match(await msg(page), /Approved/);
  await page.getByRole('button', { name: 'I have sent it — mark sent' }).first().click();
  assert.match(await msg(page), /Marked as sent/);
});
test('13 pipeline rules: cannot enrol without payment; qualify → application → payment → enrol', async () => {
  const blocked = await api('POST', `/prospects/${prospectId}/stage`, { stage: 'enrolled' }); assert.equal(blocked.status, 409);
  assert.equal((await api('POST', `/prospects/${prospectId}/stage`, { stage: 'qualified', reason: 'Fits strategic advisory track' })).status, 200);
  const app = await api('POST', '/applications', { prospect_id: prospectId, notes: 'E2E application' }); assert.equal(app.status, 201);
  await page.goto(`${BASE}/prospects/${prospectId}`);
  await page.getByRole('button', { name: /Request tuition payment/ }).click(); assert.match(await msg(page), /Payment requested/);
  await page.fill('input[name=reference]', `E2E-TXN-${tag}`); await page.getByRole('button', { name: 'Confirm payment' }).click(); assert.match(await msg(page), /Payment confirmed/);
  await page.getByRole('button', { name: 'Enrol student' }).click(); assert.match(await msg(page), /Enrolled\. Student ID GIP-AIA-/);
  await shot(page, '13-enrolled-profile');
});
test('14 signed payment webhook auto-enrols; bad signatures and wrong amounts are refused', async () => {
  const r = await api('POST', '/enquiries', { full_name: `Webhook Student ${tag} (DEMO)`, email: `wh.${tag}@example.com`, professional_role: 'Software Developer', learning_objective: 'Move into AI architecture', consent_enquiry: true, is_demo: true }, enquiryToken);
  assert.equal(r.status, 201);
  const noConsent = await api('POST', '/enquiries', { full_name: 'No Consent (DEMO)', email: `nc.${tag}@example.com` }, enquiryToken); assert.equal(noConsent.status, 422);
  const pid = (await api('GET', `/prospects?q=${r.body.data.ref}&mode=all`)).body.data[0].id;
  const app = await api('POST', '/applications', { prospect_id: pid }); const ref = app.body.data.ref;
  const send = (b, secret = SECRET) => { const raw = JSON.stringify(b); return fetch(`${BASE}/api/v1/payments/webhook`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-godi-signature': 'sha256=' + crypto.createHmac('sha256', secret).update(raw).digest('hex') }, body: raw }); };
  assert.equal((await send({ event: 'payment.succeeded', application_ref: ref, amount: 400, currency: 'USD', reference: `pi_${tag}`, provider: 'stripe' }, 'wrong')).status, 401);
  assert.equal((await send({ event: 'payment.succeeded', application_ref: ref, amount: 40, currency: 'USD', reference: `pi_x${tag}`, provider: 'stripe' })).status, 409);
  const ok = await send({ event: 'payment.succeeded', application_ref: ref, amount: 400, currency: 'USD', reference: `pi_${tag}`, provider: 'stripe' });
  const j = await ok.json(); assert.equal(ok.status, 200); assert.equal(j.enrolled, true); assert.match(j.student_id, /^GIP-AIA-/);
  const again = await (await send({ event: 'payment.succeeded', application_ref: ref, amount: 400, currency: 'USD', reference: `pi_${tag}`, provider: 'stripe' })).json();
  assert.equal(again.duplicate, true, 'idempotent');
});
test('15 campaign conversion metrics reflect the enrolments and revenue', async () => {
  const d = (await api('GET', '/dashboard?mode=all')).body;
  assert.ok(d.funnel.enrolments >= 2 && d.funnel.revenue >= 800);
  assert.ok(d.funnel.applications >= d.funnel.enrolments && d.funnel.enquiries >= d.funnel.applications && d.funnel.discovered >= d.funnel.enquiries, 'funnel is monotonic');
  await page.goto(`${BASE}/dashboard?mode=all`); await page.getByText('Confirmed revenue').first().waitFor();
  await shot(page, '15-dashboard');
  await page.goto(`${BASE}/pipeline?mode=all`); await shot(page, '15-pipeline', false);
});
test('16 export the register and audit the full history of the lead', async () => {
  const r = await fetch(`${BASE}/api/v1/exports/prospects.csv?mode=all`, { headers: { authorization: `Bearer ${token}` } });
  const csv = await r.text(); assert.ok(csv.startsWith('ref,full_name,email') && csv.includes(enquiryRef));
  const h = (await api('GET', `/prospects/${prospectId}`)).body.data.history.map((x) => x.to_stage);
  for (const s of ['discovered', 'enquiry_received', 'qualified', 'application_submitted', 'payment_pending', 'enrolled']) assert.ok(h.includes(s), `history has ${s}`);
  await page.goto(`${BASE}/audit?action=payment`); await page.getByText('payment.confirmed').first().waitFor();
});
