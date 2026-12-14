// End-to-end tests of critical workflows. Requires the app running at BASE (default http://localhost:3000/promoters)
// against a freshly seeded database: npm run db:seed -- --force
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
// Uses the Playwright installed in the environment (or add it as a devDependency).
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE || 'http://localhost:3000/promoters';
const PW = 'DemoPass2026!';
const SHOTS = process.env.SHOTS; // directory for screenshots (optional)
let browser, applicantPhone, applicantRef, applicantEmail;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function as(id, opts = {}) {
  const ctx = await browser.newContext(opts.mobile ? { ...devices['iPhone 13'] } : { viewport: { width: 1280, height: 900 }, deviceScaleFactor: opts.scale ?? 1 });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`);
  const ident = /^DVP-\d+$/.test(id) ? `p${id.slice(4)}@demo.digitalvalley.space` : id; // demo promoter DVP-005 = p005@demo…
  await page.fill('#identifier', ident); await page.fill('#password', PW);
  await Promise.all([page.waitForURL(/dashboard|manager/), page.click('button[type=submit]')]);
  return { ctx, page };
}
// Phone screenshots show the visible screen (fixed nav bars render correctly); desktop ones capture the full page.
const shot = async (page, name, full = (page.viewportSize()?.width ?? 0) > 800) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: full }); };

test('1. login rejects a wrong password', async () => {
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  await page.goto(`${BASE}/login`); await page.fill('#identifier', 'p001@demo.digitalvalley.space'); await page.fill('#password', 'wrong'); await page.click('button[type=submit]');
  await page.getByRole('alert').waitFor(); await ctx.close();
});

test('2. adult promoter: dashboard, AI-CSO action plan creates real tasks', async () => {
  const { ctx, page } = await as('DVP-001', { mobile: true });
  await page.getByText('My monthly mission').waitFor();
  await shot(page, '01-promoter-dashboard');
  await page.goto(`${BASE}/assistant`);
  await page.fill('#msg', 'I need three students this month. Help me achieve my target.');
  await page.getByRole('button', { name: 'Send' }).click();
  await page.getByText('Your plan:').last().waitFor({ timeout: 15000 });
  await page.getByText('Done in the app:').last().waitFor();
  await page.getByText('Your plan:').last().scrollIntoViewIfNeeded(); await page.mouse.wheel(0, -120); await page.waitForTimeout(300);
  await shot(page, '02-ai-cso-action-plan');
  await page.goto(`${BASE}/tasks`);
  const n = await page.getByText('🤖 AI-CSO').count();
  assert.ok(n >= 2, 'AI-CSO tasks should exist');
  await page.goto(`${BASE}/progress`); await page.getByText('My current action plan').waitFor();
  assert.ok(!(await page.getByText('Ask your AI-CSO: "Help me achieve my target"').count()), 'action plan saved');
  await ctx.close();
});

test('3. CRM: add a lead, duplicate is blocked, promoter cannot set Enrolled', async () => {
  const { ctx, page } = await as('DVP-002', { mobile: true });
  await page.goto(`${BASE}/leads`);
  const phone = '0788' + String(Date.now()).slice(-6);
  const add = async () => { await page.getByText('➕ Add a parent lead').click(); await page.fill('#pn', 'Test Parent (Demo)'); await page.fill('#ph', phone); await page.check('input[name=consent]'); await page.getByRole('button', { name: 'Save lead' }).click(); };
  await add(); await page.getByText(/Saved L-/).waitFor();
  await shot(page, '03-leads-crm');
  await page.reload(); await add(); await page.getByText(/already have this family/).waitFor();
  const opts = await page.locator('select[name=status]').first().locator('option').allTextContents();
  assert.ok(!opts.includes('Enrolled') && !opts.includes('Documents verified'));
  await ctx.close();
  const other = await as('DVP-003', { mobile: true });
  await other.page.goto(`${BASE}/leads`); await other.page.getByText('➕ Add a parent lead').click();
  await other.page.fill('#pn', 'Someone'); await other.page.fill('#ph', phone); await other.page.check('input[name=consent]'); await other.page.getByRole('button', { name: 'Save lead' }).click();
  await other.page.getByText(/already registered with another promoter/).waitFor(); await other.ctx.close();
});

test('4. promoters cannot open management routes', async () => {
  const { ctx, page } = await as('DVP-001');
  await page.goto(`${BASE}/manager`); assert.match(page.url(), /dashboard/);
  await page.goto(`${BASE}/manager/safeguarding`); assert.match(page.url(), /dashboard/);
  await ctx.close();
});

test('5. under-18: sells with consent; without consent stays learning-only (masked CRM, no AI outreach)', async () => {
  const j = await as('DVP-005', { mobile: true });
  await j.page.getByText('My monthly mission').waitFor(); await j.page.getByText('My rewards this month').waitFor();
  await shot(j.page, '04a-junior-with-consent-rewards'); await j.ctx.close();
  const { ctx, page } = await as('DVP-010', { mobile: true });
  await page.getByText('My learning mission').waitFor();
  await shot(page, '04-junior-dashboard');
  await page.goto(`${BASE}/leads`); await page.getByText('limited CRM access').waitFor();
  assert.equal(await page.getByText('➕ Add a parent lead').count(), 0);
  await page.goto(`${BASE}/assistant`); await page.fill('#msg', 'Write a WhatsApp message'); await page.getByRole('button', { name: 'Send' }).click();
  await page.getByText(/Junior Digital Trainee/).last().waitFor();
  await ctx.close();
});

test('6. training quiz completes a module', async () => {
  const { ctx, page } = await as('DVP-005', { mobile: true });
  await page.goto(`${BASE}/learning`); await shot(page, '05-learning');
  await Promise.all([page.waitForURL(/learning\/[a-z-]+$/), page.locator('a', { hasText: 'Next' }).first().click()]);
  // answer using the known answer key
  const code = page.url().split('/').pop();
  const { MODULES_V2 } = await import('../lib/academy-facts.mjs');
  const mod = MODULES_V2.find((m) => m.code === code);
  const next = () => page.getByRole('button', { name: /^(Start|Next) →$/ }).click();
  await page.getByText('What you will learn').waitFor(); await shot(page, '05b-module-intro');
  await next();
  for (let i = 0; i < mod.content.sections.length; i++) await next();
  // scenario: pick the good answer, see feedback
  const good = mod.content.scenario.choices.find((c) => c.good);
  await page.getByRole('button', { name: good.text }).click(); await page.getByText(good.feedback).waitFor(); await shot(page, '05c-scenario');
  await next();                       // phrases
  await next();                       // practice
  await page.getByRole('link', { name: /Role-play with my AI-CSO/ }).waitFor();
  await next();
  for (let i = 0; i < mod.quiz.length; i++) {
    await page.getByRole('button', { name: mod.quiz[i].options[mod.quiz[i].answer], exact: true }).click();
    await page.getByText(mod.quiz[i].why).waitFor();
    if (i < mod.quiz.length - 1) await next(); else await page.getByRole('button', { name: 'Finish the quiz' }).click();
  }
  await page.getByText('Module complete!').waitFor(); await shot(page, '05d-module-complete');
  await page.goto(`${BASE}/learning`); await page.getByText('Your badges').waitFor(); await ctx.close();
});

test('7. campaign needs approval; manager approves it', async () => {
  const p = await as('DVP-006', { mobile: true });
  await p.page.goto(`${BASE}/campaigns`); await p.page.getByText('✨ New campaign with the AI-CSO').click();
  await p.page.fill('#ct', 'E2E Facebook test (Demo)'); await p.page.selectOption('#cc', 'facebook'); await p.page.fill('#ca', 'Parents in Gasabo');
  await p.page.getByRole('button', { name: /Generate draft/ }).click(); await p.page.getByText('sent to your supervisor').waitFor();
  await shot(p.page, '06-campaigns'); await p.ctx.close();
  const m = await as('manager@demo.digitalvalley.space', { scale: 1 });
  const item = m.page.locator('li', { hasText: 'E2E Facebook test (Demo)' });
  await item.getByRole('button', { name: 'Approve' }).click();
  await item.waitFor({ state: 'detached' }); await m.ctx.close();
});

test('8. enrolment integration: signature required; verification updates targets', async () => {
  const body = JSON.stringify({ registration_ref: `E2E-${Date.now()}`, promoter_code: 'DVP-001', student_name: 'E2E Student (Demo)', student_grade: 'Grade 4', guardian_phone: '0788000111' });
  let r = await fetch(`${BASE}/api/integrations/registrations`, { method: 'POST', body, headers: { 'content-type': 'application/json', 'x-dv-signature': 'sha256=bad' } });
  assert.equal(r.status, 401);
  const sig = 'sha256=' + crypto.createHmac('sha256', 'local-test-secret').update(body).digest('hex');
  r = await fetch(`${BASE}/api/integrations/registrations`, { method: 'POST', body, headers: { 'content-type': 'application/json', 'x-dv-signature': sig } });
  assert.equal(r.status, 200);
  const v = await as('verifier@demo.digitalvalley.space');
  await v.page.goto(`${BASE}/manager/enrolments`);
  const before = Number((await v.page.locator('text=Verified this month').locator('..').locator('b').textContent()));
  const row = v.page.locator('div.glass', { hasText: 'E2E Student (Demo)' }).first();
  await shot(v.page, '07-enrolment-verification');
  await row.getByRole('button', { name: 'Verify' }).click(); await row.waitFor({ state: 'detached' });
  const afterN = Number((await v.page.locator('text=Verified this month').locator('..').locator('b').textContent()));
  assert.equal(afterN, before + 1, 'institutional counter increments on verification');
  await v.ctx.close();
});

test('9. safeguarding report reaches only the safeguarding lead', async () => {
  const p = await as('DVP-015', { mobile: true });
  await p.page.goto(`${BASE}/profile`); await p.page.fill('#desc', 'E2E test concern (demo).'); await p.page.getByRole('button', { name: 'Send privately' }).click();
  await p.page.getByText('sent privately').waitFor(); await p.ctx.close();
  const m = await as('manager@demo.digitalvalley.space');
  await m.page.goto(`${BASE}/manager/safeguarding`); assert.doesNotMatch(m.page.url(), /safeguarding/); await m.ctx.close();
  const s = await as('safeguarding@demo.digitalvalley.space');
  await s.page.goto(`${BASE}/manager/safeguarding`); await s.page.getByText('E2E test concern (demo).').first().waitFor(); await s.ctx.close();
});

test('10. management screens render (screenshots)', async () => {
  const m = await as('manager@demo.digitalvalley.space', { scale: 1 });
  await shot(m.page, '08-manager-command-centre');
  for (const [path, name] of [['teams', '09-manager-teams'], ['analytics', '10-manager-analytics'], ['ai-cso', '11-manager-ai-cso']]) { await m.page.goto(`${BASE}/manager/${path}`); await m.page.waitForLoadState('networkidle'); await shot(m.page, name); }
  await m.page.goto(`${BASE}/manager/ai-cso`); await m.page.getByRole('button', { name: 'Run weekly assessment now' }).click(); await m.page.waitForLoadState('networkidle');
  await m.ctx.close();
});

test('11. public sign-up: validation, under-18 consent, reference number, duplicate check, visible to managers', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] }); const page = await ctx.newPage();
  await page.goto(`${BASE}/join`);
  const dob = new Date(Date.now() - 16.5 * 365.25 * 86400000).toISOString().slice(0, 10);
  const phone = '0788' + String(Date.now()).slice(-6); const email = `e2e${Date.now()}@example.com`;
  assert.equal(await page.locator('#j-cn').count(), 0, 'consent section hidden until the date of birth shows she is under 18');
  await page.fill('#j-name', 'E2E Applicant (Demo)'); await page.fill('#j-st', 'Lycée de Kigali (Demo)'); await page.fill('#j-dob', dob); await page.fill('#j-ph', '12345'); await page.fill('#j-em', email);
  await page.selectOption('#j-di', 'Gasabo'); await page.selectOption('#j-hd', { index: 2 });
  for (const n of ['accept_terms', 'accept_safeguarding', 'data_consent']) await page.check(`input[name=${n}]`);
  await page.getByText(/Because you are 16 or 17/).waitFor();
  await page.selectOption('#j-ct', 'community_leader'); await page.fill('#j-cn', 'Leader (Demo)'); await page.fill('#j-cp', '0788000999'); await page.check('input[name=consent_ok]');
  await page.fill('#j-pw', 'ApplicantPass26'); await page.fill('#j-pw2', 'ApplicantPass26');
  await page.getByRole('button', { name: 'Send my application' }).click();
  await page.getByText(/Rwandan mobile number/).waitFor();
  assert.equal(await page.inputValue('#j-name'), 'E2E Applicant (Demo)', 'typed values survive a server error');
  await page.fill('#j-ph', phone);
  await page.getByRole('button', { name: 'Send my application' }).click();
  await page.getByText('Application received').waitFor();
  const ref = (await page.locator('text=/^DVA-\\d+$/').first().textContent()).trim();
  assert.match(ref, /^DVA-\d+$/);
  await shot(page, '12-join-page');
  // She is signed in already and can open her own application page.
  await page.getByRole('link', { name: 'Open my application' }).click(); await page.waitForURL(/application/);
  await page.getByText(ref).first().waitFor(); await page.getByText('Received').first().waitFor();
  await shot(page, '12a-my-application');
  await page.getByRole('button', { name: 'Sign out' }).click(); await page.waitForURL(/login/);
  // Same phone again: no duplicate, she gets her existing reference.
  await page.goto(`${BASE}/join`);
  const adultDob = new Date(Date.now() - 19 * 365.25 * 86400000).toISOString().slice(0, 10);
  await page.fill('#j-name', 'E2E Applicant (Demo)'); await page.fill('#j-st', 'Lycée de Kigali (Demo)'); await page.fill('#j-dob', adultDob); await page.fill('#j-ph', phone); await page.fill('#j-em', `other${email}`); await page.selectOption('#j-di', 'Gasabo');
  for (const n of ['accept_terms', 'accept_safeguarding', 'data_consent']) await page.check(`input[name=${n}]`);
  await page.fill('#j-pw', 'SomethingElse26'); await page.fill('#j-pw2', 'SomethingElse26');
  await page.getByRole('button', { name: 'Send my application' }).click();
  await page.getByText(/already applied with this phone number/).waitFor();
  await page.getByText(ref).waitFor();
  // A phone number is not accepted at sign-in: email only.
  await page.goto(`${BASE}/login`); await page.fill('#identifier', email); await page.fill('#password', 'ApplicantPass26');
  await Promise.all([page.waitForURL(/application/), page.click('button[type=submit]')]);
  await page.goto(`${BASE}/dashboard`); await page.waitForURL(/application/); // applicants cannot open the promoter area
  await page.goto(`${BASE}/manager`); await page.waitForURL(/application/);
  await ctx.close();
  applicantPhone = phone; applicantRef = ref; applicantEmail = email;
  const m = await as('manager@demo.digitalvalley.space');
  await m.page.getByText('New sign-ups').first().waitFor();
  await m.page.getByText(ref).first().waitFor();
  await m.page.getByRole('link', { name: /Sign-ups \(\d+ new\)/ }).first().waitFor();
  await shot(m.page, '12b-command-centre-signups');
  await m.page.goto(`${BASE}/manager/recruitment?q=${ref}`); await m.page.getByText('E2E Applicant (Demo)').first().waitFor();
  await m.page.getByText('community leader Leader (Demo)').first().waitFor();
  await m.page.locator('form', { has: m.page.locator('input[name=note]') }).first().getByRole('button', { name: 'Shortlist' }).click();
  await m.page.goto(`${BASE}/manager/recruitment?status=shortlisted&q=${ref}`); await m.page.getByText(/Last reviewed by/).first().waitFor();
  await shot(m.page, '12c-recruitment');
  const csv = await m.page.request.get(`${BASE}/api/manager/applications.csv`); assert.equal(csv.status(), 200);
  const body = await csv.text(); assert.ok(body.startsWith('ref,created_at,status') && body.includes(ref));
  await m.ctx.close();
  const anon = await fetch(`${BASE}/api/manager/applications.csv`); assert.equal(anon.status, 403);
});

test('12. rewards: manager approves the month and marks a payout paid', async () => {
  const m = await as('manager@demo.digitalvalley.space');
  await m.page.goto(`${BASE}/manager/incentives`);
  await m.page.getByRole('button', { name: "Approve this month's list" }).click();
  const row = m.page.locator('tr', { has: m.page.getByRole('button', { name: 'Mark paid' }) }).first();
  await row.locator('input[name=ref]').fill('MOMO-E2E'); await row.getByRole('button', { name: 'Mark paid' }).click();
  await m.page.getByText('Paid · MOMO-E2E').waitFor();
  await shot(m.page, '13-manager-rewards'); await m.ctx.close();
});

test('13. landing page switches language', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] }); const page = await ctx.newPage();
  await page.goto(`${BASE}/`); await shot(page, '00-landing-en');
  await page.getByRole('button', { name: 'FR' }).click(); await page.getByText('Rejoindre le programme').first().waitFor();
  assert.equal(await page.getByRole('button', { name: 'RW' }).count(), 0, 'Kinyarwanda is not offered');
  await page.getByRole('button', { name: 'EN' }).click(); await page.getByText('Join the programme').first().waitFor();
  await ctx.close();
});

test('14. onboarding: manager creates an account from an accepted application; new promoter must set her own password', async () => {
  // Free one place (demo data fills all 50): mark one demo promoter as exited.
  const pg = createRequire(import.meta.url)('pg');
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL || 'postgres://dv:dv@localhost:5432/dvpromoters' }); await db.connect();
  await db.query(`UPDATE promoters SET status='exited' WHERE code='DVP-050'`);
  await db.query(`DELETE FROM team_members WHERE promoter_id=(SELECT id FROM promoters WHERE code='DVP-050')`);
  const dob = new Date(Date.now() - 19 * 365.25 * 86400000).toISOString().slice(0, 10);
  await db.query(`INSERT INTO promoter_applications(full_name, date_of_birth, phone, district, data_consent, accepted_terms, accepted_safeguarding, status) VALUES ('New Recruit (Demo)', $1, '0788123456', 'Huye', true, true, true, 'accepted')`, [dob]);
  await db.query(`UPDATE promoter_applications SET email='new.recruit@example.com' WHERE full_name='New Recruit (Demo)'`);
  await db.end();
  const m = await as('manager@demo.digitalvalley.space');
  await m.page.goto(`${BASE}/manager/recruitment?status=accepted`);
  const card = m.page.locator('div.glass, section, article, div').filter({ hasText: 'New Recruit (Demo)' }).filter({ has: m.page.getByRole('button', { name: 'Create promoter account' }) }).last();
  await card.getByRole('button', { name: 'Create promoter account' }).click();
  const msg = await m.page.getByRole('status').filter({ hasText: 'temporary password' }).textContent();
  const code = msg.match(/DVP-\d+/)[0]; const temp = msg.match(/temporary password ([A-Za-z0-9-]+)\./)[1];
  await shot(m.page, '15-manager-create-account');
  await m.page.goto(`${BASE}/manager/people`); await m.page.getByText('Add a staff member').waitFor(); await shot(m.page, '16-manager-people'); await m.ctx.close();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] }); const page = await ctx.newPage();
  await page.goto(`${BASE}/login`); await page.fill('#identifier', 'new.recruit@example.com'); await page.fill('#password', temp);
  await Promise.all([page.waitForURL(/account/), page.click('button[type=submit]')]);
  await page.goto(`${BASE}/dashboard`); await page.waitForURL(/account/); // cannot skip the password change
  await page.fill('#current', temp); await page.fill('#new', 'MyOwnPass2026'); await page.fill('#confirm', 'MyOwnPass2026');
  await Promise.all([page.waitForURL(/dashboard/), page.getByRole('button', { name: 'Save password' }).click()]);
  await page.getByText('My monthly mission').waitFor(); await ctx.close();
});

test('15. an accepted applicant keeps her own login and becomes a promoter', async () => {
  const pg = createRequire(import.meta.url)('pg');
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL || 'postgres://dv:dv@localhost:5432/dvpromoters' }); await db.connect();
  await db.query(`UPDATE promoters SET status='exited' WHERE code='DVP-049'`);
  await db.query(`DELETE FROM team_members WHERE promoter_id=(SELECT id FROM promoters WHERE code='DVP-049')`);
  await db.end();
  const m = await as('manager@demo.digitalvalley.space');
  await m.page.goto(`${BASE}/manager/recruitment?status=all&q=${applicantRef}`);
  await m.page.locator('form', { has: m.page.locator('input[name=note]') }).first().getByRole('button', { name: 'Accept' }).click();
  await m.page.goto(`${BASE}/manager/recruitment?status=accepted&q=${applicantRef}`);
  await m.page.getByRole('button', { name: 'Create promoter account' }).click();
  const msg = await m.page.getByRole('status').filter({ hasText: 'password they chose' }).textContent();
  assert.match(msg, /now promoter DVP-\d+/); await m.ctx.close();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] }); const page = await ctx.newPage();
  await page.goto(`${BASE}/login`); await page.fill('#identifier', applicantEmail); await page.fill('#password', 'ApplicantPass26');
  await Promise.all([page.waitForURL(/dashboard/), page.click('button[type=submit]')]);
  await page.getByText(/mission/i).first().waitFor(); await ctx.close();
});

test('16. an applicant from before sign-in existed gets a login from a manager', async () => {
  const pg = createRequire(import.meta.url)('pg');
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL || 'postgres://dv:dv@localhost:5432/dvpromoters' }); await db.connect();
  const dob = new Date(Date.now() - 18.5 * 365.25 * 86400000).toISOString().slice(0, 10);
  const r = await db.query(`INSERT INTO promoter_applications(full_name, date_of_birth, phone, phone_normalized, district, data_consent, accepted_terms, accepted_safeguarding) VALUES ('Early Applicant (Demo)', $1, '0788555111', '250788555111', 'Kicukiro', true, true, true) RETURNING ref`, [dob]);
  await db.end();
  const ref = r.rows[0].ref;
  const anon = await browser.newContext(); const p0 = await anon.newPage();
  await p0.goto(`${BASE}/login`); await p0.fill('#identifier', 'early@example.com'); await p0.fill('#password', 'whatever-123');
  await p0.click('button[type=submit]'); await p0.getByRole('alert').waitFor(); await anon.close();
  const m = await as('manager@demo.digitalvalley.space');
  await m.page.goto(`${BASE}/manager/recruitment?q=${ref}`);
  await m.page.getByText(/no email yet/).waitFor();
  await m.page.fill('input[name=email]', 'early@example.com'); await m.page.getByRole('button', { name: 'Add email' }).click();
  await m.page.getByText(/now signs in with early@example.com/).waitFor();
  await m.page.goto(`${BASE}/manager/recruitment?q=${ref}`);
  await m.page.getByRole('button', { name: 'Give a login' }).click();
  const msg = await m.page.getByRole('status').filter({ hasText: 'temporary password' }).textContent();
  const temp = msg.match(/temporary password ([A-Za-z0-9-]+),/)[1]; await m.ctx.close();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] }); const page = await ctx.newPage();
  await page.goto(`${BASE}/login`); await page.fill('#identifier', 'early@example.com'); await page.fill('#password', temp);
  await Promise.all([page.waitForURL(/account/), page.click('button[type=submit]')]);
  await page.fill('#current', temp); await page.fill('#new', 'EarlyOwnPass26'); await page.fill('#confirm', 'EarlyOwnPass26');
  await Promise.all([page.waitForURL(/application/), page.getByRole('button', { name: 'Save password' }).click()]);
  await page.getByText(ref).first().waitFor(); await ctx.close();
});

test('17. a girl from Kenya signs up with her country; managers can filter by country', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] }); const page = await ctx.newPage();
  await page.goto(`${BASE}/join`);
  await page.selectOption('#j-co', 'KE');
  await page.getByText('+254').first().waitFor(); await page.getByText(/target of 3 verified students/).first().waitFor();
  const dob = new Date(Date.now() - 18.5 * 365.25 * 86400000).toISOString().slice(0, 10);
  await page.fill('#j-name', 'Kenya Applicant (Demo)'); await page.fill('#j-em', `ke${Date.now()}@example.com`); await page.fill('#j-st', 'Nairobi Girls School (Demo)'); await page.fill('#j-dob', dob);
  await page.fill('#j-ph', '0712');
  await page.fill('#j-di', 'Nairobi'); await page.selectOption('#j-hd', { index: 2 });
  for (const n of ['accept_terms', 'accept_safeguarding', 'data_consent']) await page.check(`input[name=${n}]`);
  await page.fill('#j-pw', 'KenyaPass2026'); await page.fill('#j-pw2', 'KenyaPass2026');
  await page.getByRole('button', { name: 'Send my application' }).click();
  await page.getByText(/valid mobile number for Kenya/).waitFor();
  await page.fill('#j-ph', '0712' + String(Date.now()).slice(-6));
  await page.getByRole('button', { name: 'Send my application' }).click();
  await page.getByText('Application received').waitFor(); await shot(page, '17-kenya-signup');
  await ctx.close();
  const m = await as('manager@demo.digitalvalley.space');
  await m.page.goto(`${BASE}/manager/recruitment?c=KE&status=all`);
  await m.page.getByText('Kenya Applicant (Demo)').first().waitFor(); await shot(m.page, '17b-recruitment-kenya');
  await m.ctx.close();
});

test('18. landing page speaks to every African country', async () => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] }); const page = await ctx.newPage();
  await page.goto(`${BASE}/`);
  await page.getByText('Backed by GIP USA · 50% scholarship for every promoter').waitFor(); await page.getByText('Why you can trust this programme').waitFor(); assert.equal(await page.getByText(/female/i).count(), 0); await page.getByText('$68').first().waitFor(); await page.getByText(/every African country/i).first().waitFor(); await shot(page, '18-landing');
  await ctx.close();
});

test('19. a manager resets a promoter password; the promoter signs in and chooses a new one', async () => {
  const m = await as('manager@demo.digitalvalley.space');
  await m.page.goto(`${BASE}/manager/recruitment?status=all&q=${applicantRef}`);
  await m.page.getByRole('button', { name: 'Reset password' }).first().click();
  const msg = await m.page.getByRole('status').filter({ hasText: 'New temporary password' }).textContent();
  const temp = msg.match(/: ([A-Za-z0-9]{4}-[A-Za-z0-9]{4}-[A-Za-z0-9]+)\./)[1]; await m.ctx.close();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] }); const page = await ctx.newPage();
  await page.goto(`${BASE}/login`); await page.fill('#identifier', applicantEmail); await page.fill('#password', temp);
  await Promise.all([page.waitForURL(/account/), page.click('button[type=submit]')]);
  await page.fill('#current', temp); await page.fill('#new', 'ResetOwnPass26'); await page.fill('#confirm', 'ResetOwnPass26');
  await Promise.all([page.waitForURL(/dashboard/), page.getByRole('button', { name: 'Save password' }).click()]);
  await ctx.close();
});
