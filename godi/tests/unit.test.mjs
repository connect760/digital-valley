// Unit tests for GODI's pure logic: PSS maths, scoring rules, stage transitions, CSV validation, signal extraction.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computePSS, finalise, band, WEIGHTS } from '../lib/pss.mjs';
import { transitionBlocker, STAGES } from '../lib/pipeline.mjs';
import { parseCSV, validateImport, toCSV } from '../lib/csv.mjs';
import { classifyRole, extractSignals } from '../lib/intel.mjs';

const now = new Date('2026-12-05T12:00:00Z');
const days = (n) => new Date(now - n * 864e5).toISOString();
const future = new Date(+now + 100 * 864e5).toISOString();

test('PSS weights sum to exactly 1 and match the brief', () => {
  assert.deepEqual(WEIGHTS, { B: 0.25, I: 0.25, E: 0.2, F: 0.15, R: 0.15 });
  assert.equal(Math.round(Object.values(WEIGHTS).reduce((a, b) => a + b, 0) * 1e9) / 1e9, 1);
});

test('PSS formula: worked example 0.25B + 0.25I + 0.20E + 0.15F + 0.15R', () => {
  const c = { B: { value: 80 }, I: { value: 90 }, E: { value: 45 }, F: { value: 100 }, R: { value: 70 } };
  // 20 + 22.5 + 9 + 15 + 10.5 = 77
  const r = finalise(c);
  assert.equal(r.pss, 77); assert.equal(r.band, 'promising');
  assert.equal(finalise({ B: { value: 100 }, I: { value: 100 }, E: { value: 100 }, F: { value: 100 }, R: { value: 100 } }).pss, 100);
  assert.equal(finalise({ B: { value: 0 }, I: { value: 0 }, E: { value: 0 }, F: { value: 0 }, R: { value: 0 } }).pss, 0);
});

test('bands: 80–100 high, 60–79 promising, 40–59 needs review, 0–39 low (boundaries)', () => {
  assert.equal(band(100), 'high'); assert.equal(band(80), 'high');
  assert.equal(band(79.99), 'promising'); assert.equal(band(60), 'promising');
  assert.equal(band(59.99), 'needs_review'); assert.equal(band(40), 'needs_review');
  assert.equal(band(39.99), 'low'); assert.equal(band(0), 'low');
});

test('a person with only a public profile scores 0 (no reward for visibility)', () => {
  const p = { role_category: 'executive', professional_role: 'CEO', ai_experience: 'unknown' };
  const ev = [{ id: 'e1', evidence_type: 'public_post', observed_at: days(3) }];
  const r = computePSS(p, ev, [], [], [], now);
  assert.equal(r.pss, 0);
  for (const k of 'BIEFR') assert.equal(r.components[k].value, 0, k);
});

test('every non-zero component cites evidence', () => {
  const p = { role_category: 'manager', professional_role: 'Operations manager', ai_experience: 'beginner', learning_objective: 'Lead AI adoption strategy', preferred_channel: 'email' };
  const ev = [{ id: 'e1', evidence_type: 'form_submission', observed_at: days(1) }];
  const sig = [{ id: 's1', evidence_id: 'e1', signal_type: 'ai_course_enquiry', origin: 'observed', review_status: 'pending', observed_at: days(1), expires_at: future }];
  const cons = [{ purpose: 'enquiry_processing', granted: true, withdrawn_at: null, captured_at: days(1) }];
  const r = computePSS(p, ev, sig, cons, [], now);
  for (const [k, c] of Object.entries(r.components)) if (c.value > 0) assert.ok(c.evidence.length > 0, `${k} has evidence`);
  // B=85, I=90, E=45, F=45+30+25=100, R=45+10=55 → 21.25+22.5+9+15+8.25 = 76
  assert.deepEqual(Object.fromEntries(Object.entries(r.components).map(([k, c]) => [k, c.value])), { B: 85, I: 90, E: 45, F: 100, R: 55 });
  assert.equal(r.pss, 76);
});

test('marketing permission is never inferred; do-not-contact zeroes R', () => {
  const p = { role_category: 'consultant', ai_experience: 'intermediate', preferred_channel: 'email' };
  const ev = [{ id: 'e1', evidence_type: 'form_submission', observed_at: days(1) }];
  const none = computePSS(p, ev, [], [], [], now);
  assert.equal(none.components.R.value, 0);
  const cons = [{ purpose: 'enquiry_processing', granted: true, captured_at: days(1) }, { purpose: 'marketing', granted: true, captured_at: days(1) }];
  assert.equal(computePSS(p, ev, [], cons, [], now).components.R.value, 70);
  assert.equal(computePSS({ ...p, do_not_contact: true }, ev, [], cons, [], now).components.R.value, 0);
  const withdrawn = [{ purpose: 'enquiry_processing', granted: true, captured_at: days(5), withdrawn_at: days(1) }];
  assert.equal(computePSS(p, ev, [], withdrawn, [], now).components.R.value, 0);
});

test('unapproved model interpretations do not score; approved ones count at 60%; expired signals ignored', () => {
  const p = { role_category: 'unknown' };
  const ev = [{ id: 'e1', evidence_type: 'public_post', observed_at: days(1) }];
  const base = { id: 's1', evidence_id: 'e1', signal_type: 'ai_strategy_interest', origin: 'model_interpretation', observed_at: days(1), expires_at: future };
  assert.equal(computePSS(p, ev, [{ ...base, review_status: 'pending' }], [], [], now).components.I.value, 0);
  assert.equal(computePSS(p, ev, [{ ...base, review_status: 'approved' }], [], [], now).components.I.value, 45); // 75 × 0.6
  assert.equal(computePSS(p, ev, [{ ...base, review_status: 'approved', expires_at: days(1) }], [], [], now).components.I.value, 0);
  assert.equal(computePSS(p, ev, [{ ...base, origin: 'observed', review_status: 'rejected' }], [], [], now).components.I.value, 0);
});

test('engagement counts distinct evidence in 180 days, capped at 100', () => {
  const p = { role_category: 'unknown' };
  const sig = (i, type, ago) => ({ id: 's' + i, evidence_id: 'e' + i, signal_type: type, origin: 'observed', review_status: 'pending', observed_at: days(ago), expires_at: future });
  const ev = [1, 2, 3, 4].map((i) => ({ id: 'e' + i, evidence_type: 'webinar_registration', observed_at: days(1) }));
  assert.equal(computePSS(p, ev, [sig(1, 'ai_webinar_registration', 10), sig(2, 'ai_workshop_registration', 20)], [], [], now).components.E.value, 65);
  assert.equal(computePSS(p, ev, [sig(1, 'ai_webinar_registration', 10), sig(2, 'ai_webinar_registration', 200)], [], [], now).components.E.value, 45);
  const all = [sig(1, 'ai_webinar_registration', 1), sig(2, 'ai_workshop_registration', 2), sig(3, 'ai_course_enquiry', 3), sig(4, 'gip_application', 4)];
  assert.equal(computePSS(p, ev, all, [], [], now).components.E.value, 100); // 80 + 20 capped
  // two signals from the same evidence count once
  assert.equal(computePSS(p, ev, [sig(1, 'ai_course_enquiry', 1), { ...sig(1, 'ai_certification_enquiry', 1), id: 'x' }], [], [], now).components.E.value, 45);
});

test('all components stay within 0–100 for maximal input', () => {
  const p = { role_category: 'executive', ai_experience: 'beginner', learning_objective: 'AI architecture strategy career', reason_for_interest: 'advisory', preferred_channel: 'email' };
  const ev = [1, 2, 3, 4].map((i) => ({ id: 'e' + i, evidence_type: 'application', observed_at: days(1) }));
  const sig = ['gip_application', 'ai_course_enquiry', 'ai_webinar_registration', 'ai_workshop_registration'].map((t, i) => ({ id: 's' + i, evidence_id: 'e' + (i + 1), signal_type: t, origin: 'observed', review_status: 'approved', observed_at: days(1), expires_at: future }));
  const cons = [{ purpose: 'enquiry_processing', granted: true, captured_at: days(1) }, { purpose: 'marketing', granted: true, captured_at: days(1) }];
  const r = computePSS(p, ev, sig, cons, [{ id: 'm', created_at: days(1), evidence_id: 'e1' }], now);
  for (const c of Object.values(r.components)) assert.ok(c.value >= 0 && c.value <= 100);
  assert.equal(r.components.R.value, 100);
  assert.ok(r.pss <= 100 && r.band === 'high');
});

test('pipeline: cannot skip evidence, consent, enquiry, application or payment', () => {
  const none = {};
  assert.match(transitionBlocker('discovered', 'evidence_reviewed', none), /evidence/);
  assert.match(transitionBlocker('evidence_reviewed', 'contact_permitted', { evidenceCount: 1, approvedEvidence: 1 }), /permission/);
  assert.match(transitionBlocker('contact_permitted', 'contacted', { evidenceCount: 1, approvedEvidence: 1, enquiryConsent: true }), /outreach/);
  assert.match(transitionBlocker('enquiry_received', 'application_submitted', { evidenceCount: 1, enquiries: 1, enquiryConsent: true }), /application/);
  assert.match(transitionBlocker('payment_pending', 'enrolled', { evidenceCount: 1, enquiries: 1, enquiryConsent: true, applications: 1 }), /confirmed payment/);
  assert.equal(transitionBlocker('enquiry_received', 'qualified', { evidenceCount: 1, enquiries: 1, enquiryConsent: true }), null);
  assert.equal(transitionBlocker('discovered', 'not_suitable', none), null);
  assert.match(transitionBlocker('enrolled', 'qualified', none), /cannot be moved/);
  assert.equal(STAGES.length, 12);
});

test('CSV: quoted fields, consent enforcement, duplicates, invalid emails', () => {
  const csv = 'Full Name,Email,Phone,Consent Enquiry,Consent Wording,Learning Objective\r\n'
    + '"Doe, Jane (DEMO)",jane@example.com,+971 50 000 0001,yes,Share with GIP,"Learn ""AI"" strategy"\n'
    + 'No Consent (DEMO),nc@example.com,,no,,\n'
    + 'Dup (DEMO),JANE@example.com,,yes,x,\n'
    + 'Bad (DEMO),not-an-email,,yes,x,\n'
    + 'Existing (DEMO),old@example.com,,yes,x,\n';
  const parsed = parseCSV(csv);
  assert.equal(parsed.records[0].full_name, 'Doe, Jane (DEMO)');
  assert.equal(parsed.records[0].learning_objective, 'Learn "AI" strategy');
  const v = validateImport(parsed, { emails: new Set(['old@example.com']), phones: new Set() });
  assert.deepEqual(v.rows.map((r) => r.outcome), ['import', 'flag', 'duplicate', 'reject', 'duplicate']);
  assert.deepEqual(v.summary, { total: 5, import: 1, flag: 1, duplicate: 2, reject: 1 });
  assert.equal(validateImport(parseCSV('name,email\nA,a@b.co'), undefined).ok, false);
});

test('CSV export escapes commas, quotes and spreadsheet formulas', () => {
  const out = toCSV(['a', 'b'], [{ a: 'x,y', b: '=HYPERLINK("bad")' }]);
  assert.equal(out, 'a,b\r\n"x,y","\'=HYPERLINK(""bad"")"\r\n');
});

test('role classification and signal extraction quote the person’s own words', () => {
  assert.equal(classifyRole('Senior Business Analyst').category, 'business_analyst');
  assert.equal(classifyRole('Aviation operations manager').category, 'manager');
  assert.equal(classifyRole('').category, 'unknown');
  const s = extractSignals({ evidence_type: 'form_submission', excerpt: 'I manage airport operations. I want an AI certification to move into AI strategy and advisory work.' });
  const types = s.map((x) => x.signal_type);
  assert.ok(types.includes('ai_certification_enquiry'));
  assert.ok(types.includes('ai_strategy_interest'));
  for (const x of s) assert.ok('I manage airport operations. I want an AI certification to move into AI strategy and advisory work.'.includes(x.excerpt));
  const pub = extractSignals({ evidence_type: 'public_post', excerpt: 'Great talk on AI strategy today in Dubai.' });
  assert.ok(pub.every((x) => x.origin === 'model_interpretation'));
});

import { advise, detectIntent, violatesClaims } from '../lib/advisor.mjs';
test('advisor: intents, honest answers, and the claim guard', () => {
  assert.equal(detectIntent('Is it accredited?'), 'accreditation');
  assert.equal(detectIntent('Is this suitable for an aviation manager?'), 'audience');
  assert.equal(detectIntent('How much is the tuition?'), 'price');
  assert.equal(detectIntent('How does the internship work?'), 'internship');
  assert.equal(detectIntent('Will I get a job?'), 'job');
  const acc = advise('Is it accredited?');
  assert.equal(acc.answered, false); assert.match(acc.reply, /won’t guess/);
  assert.match(advise('How much is the tuition?').reply, /USD 400/);
  assert.match(advise('Is this suitable for an aviation manager?').reply, /aviation/);
  assert.match(advise('Will I get a job?').reply, /does not guarantee/);
  assert.equal(violatesClaims('The programme is fully accredited.'), true);
  assert.equal(violatesClaims('We guarantee placement for everyone. guaranteed placement'), true);
  assert.equal(violatesClaims('The programme does not guarantee a job and is not accredited by any ministry.'), false);
  assert.equal(violatesClaims('Tuition is USD 400 for 30 days of self-study.'), false);
});
