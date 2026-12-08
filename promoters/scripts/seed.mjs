// Seeds DEMONSTRATION data only. Every demo row has is_demo=true and demo names end in "(Demo)".
import { hashPassword } from '../lib/password.mjs';
import { MODULES_V2 as TRAINING_MODULES } from '../lib/academy-facts.mjs';
import { scriptClient } from '../lib/dbconfig.mjs';
const db = await scriptClient();
const DEMO_PW = process.env.DEMO_PASSWORD || 'DemoPass2026!';
const pwHash = hashPassword(DEMO_PW);
let seed = 42; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const q = (s, p) => db.query(s, p);

const existing = await q('SELECT count(*)::int n FROM users');
if (existing.rows[0].n > 0 && !process.argv.includes('--force')) { console.log('Database already has users; run with --force to wipe demo data'); process.exit(0); }
if (process.argv.includes('--force')) {
  await q(`TRUNCATE audit_logs, notifications, safeguarding_reports, consent_records, approvals, ai_execution_logs, ai_coaching_records, ai_action_plans, ai_messages, ai_conversations, training_progress, training_modules, enrolments, student_applications, sales_targets, promoter_tasks, campaign_content, campaigns, lead_activities, lead_assignments, leads, team_members, promoter_teams, promoter_profiles, promoters, supervisors, sessions, users, departments CASCADE`);
}

const dept = (await q(`INSERT INTO departments(name) VALUES ('Digital Valley Academy Growth Operations') RETURNING id`)).rows[0].id;
const user = async (email, name, role) => (await q(`INSERT INTO users(email, full_name, password_hash, role, is_demo) VALUES ($1,$2,$3,$4,true) RETURNING id`, [email, name, pwHash, role])).rows[0].id;
await user('manager@demo.digitalvalley.space', 'Programme Manager (Demo)', 'manager');
await user('verifier@demo.digitalvalley.space', 'Enrolment Officer (Demo)', 'verifier');
await user('safeguarding@demo.digitalvalley.space', 'Safeguarding Lead (Demo)', 'safeguarding_lead');

for (const m of TRAINING_MODULES.map((m, i) => ({ ...m, seq: i + 1 })))
  await q(`INSERT INTO training_modules(seq, code, title, title_rw, summary, lesson, quiz, content) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [m.seq, m.code, m.title, m.title_rw, m.summary, m.lesson, JSON.stringify(m.quiz), JSON.stringify(m.content)]);
const modules = (await q('SELECT id, seq FROM training_modules ORDER BY seq')).rows;

const first = ['Aline','Grace','Divine','Claudine','Esther','Ange','Sandrine','Josiane','Diane','Clarisse','Liliane','Vanessa','Gisele','Nadine','Brenda','Ariane','Keza','Teta','Ineza','Umutoni','Uwase','Mugisha','Ishimwe','Gaju','Shema','Iradukunda','Kamikazi','Mutesi','Ingabire','Uwimana','Benitha','Christine','Solange','Joella','Cynthia','Peace','Belyse','Olive','Yvette','Chantal','Delphine','Fiona','Hope','Joy','Linda','Mireille','Noella','Pacifique','Rosine','Sonia'];
const districts = ['Gasabo','Kicukiro','Nyarugenge','Musanze','Huye','Rubavu','Muhanga','Rwamagana','Nyagatare','Rusizi'];
const teamNames = ['Nebula','Horizon','Pulse','Orbit','Spark','Vertex','Aurora','Quantum','Comet','Lumen'];
const today = new Date(); const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
const ageCutoff = (years, extraDays) => addDays(new Date(Date.UTC(today.getUTCFullYear() - years, today.getUTCMonth(), today.getUTCDate())), -extraDays);

let p = 0;
const promoters = [];
for (let t = 0; t < 10; t++) {
  const supUser = await user(`supervisor${t + 1}@demo.digitalvalley.space`, `Supervisor ${teamNames[t]} (Demo)`, 'supervisor');
  const sup = (await q(`INSERT INTO supervisors(user_id, department_id) VALUES ($1,$2) RETURNING id`, [supUser, dept])).rows[0].id;
  const team = (await q(`INSERT INTO promoter_teams(code, name, supervisor_id) VALUES ($1,$2,$3) RETURNING id`, [`T${String(t + 1).padStart(2, '0')}`, `Team ${teamNames[t]}`, sup])).rows[0].id;
  for (let k = 0; k < 5; k++, p++) {
    const n = p + 1; const code = `DVP-${String(n).padStart(3, '0')}`;
    const junior = k === 4 && t < 10 && n % 5 === 0; // one junior per team = 10 juniors
    const dob = junior ? ageCutoff(16 + (n % 2), 40 + n) : ageCutoff(18 + (n % 3), 30 + n);
    const u = await user(`p${String(n).padStart(3, '0')}@demo.digitalvalley.space`, `${first[p]} (Demo)`, 'promoter');
    const consented = !junior || n % 10 !== 0; // demo: juniors DVP-010, 020… have no consent yet (learning-only)
    const pid = (await q(`INSERT INTO promoters(user_id, code, date_of_birth, joined_on) VALUES ($1,$2,$3,$4) RETURNING id`, [u, code, iso(dob), iso(addDays(monthStart, -120))])).rows[0].id;
    await q(`INSERT INTO promoter_profiles(promoter_id, district, phone, guardian_name, guardian_phone, guardian_consent, school_schedule, learning_level) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [pid, districts[t], `+25078800${String(n).padStart(4, '0')}`, junior ? 'Guardian (Demo)' : null, junior ? `+25072200${String(n).padStart(4, '0')}` : null, junior && n % 10 !== 0, junior ? 'Weekdays after 16:00, Saturdays 09:00–12:00' : null, pick(['starter', 'developing', 'confident'])]);
    await q(`INSERT INTO team_members(team_id, promoter_id) VALUES ($1,$2)`, [team, pid]);
    await q(`INSERT INTO sales_targets(promoter_id, month, target) VALUES ($1,$2,$3)`, [pid, iso(monthStart), junior && (process.env.JUNIOR_SALES_ENABLED === 'false' || !consented) ? 0 : 3]);
    if (junior && n % 10 !== 0) await q(`INSERT INTO consent_records(promoter_id, subject, granted, method) VALUES ($1,'guardian_participation',true,'signed form (demo)')`, [pid]);
    // training progress
    const done = junior ? 3 + Math.floor(rnd() * 6) : 4 + Math.floor(rnd() * 9);
    for (const m of modules.slice(0, done)) await q(`INSERT INTO training_progress(promoter_id, module_id, status, best_score, attempts, completed_at) VALUES ($1,$2,'completed',$3,1,now() - interval '10 days')`, [pid, m.id, 2 + Math.floor(rnd() * 2)]);
    promoters.push({ pid, u, n, code, junior, consented, team, district: districts[t] });
  }
}

// Demo leads, applications and verified enrolments for adult promoters only.
const parentFirst = ['Jean','Marie','Eric','Alice','Patrick','Beatrice','Emmanuel','Josephine','Innocent','Agnes','Felix','Immaculee','Theogene','Speciose','Olivier'];
const statuses = ['prospect','new_enquiry','contacted','interested','qualified','application_started','follow_up_required','not_interested'];
let leadN = 1, regN = 1;
for (const pr of promoters.filter(x => !x.junior || (process.env.JUNIOR_SALES_ENABLED !== 'false' && x.consented))) {
  const verified = Math.floor(rnd() * 4); // 0..3 this month
  const nLeads = 3 + Math.floor(rnd() * 6);
  for (let i = 0; i < nLeads + verified; i++) {
    const isEnrolled = i < verified;
    const status = isEnrolled ? 'enrolled' : pick(statuses);
    const phone = `+2507${String(80000000 + leadN * 37).slice(0, 8)}`;
    const lead = (await q(`INSERT INTO leads(ref, parent_name, phone, phone_normalized, preferred_channel, student_grade, location, source, assigned_promoter_id, enquiry_date, follow_up_date, status, consent_given, notes, is_demo, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,true,$13,true,$14) RETURNING id`,
      [`L-${String(leadN).padStart(5, '0')}`, `${pick(parentFirst)} ${String.fromCharCode(65 + (leadN % 26))}. (Demo parent)`, phone, phone.replace(/\D/g, ''), pick(['whatsapp', 'phone', 'whatsapp', 'sms']), pick(['Grade 1', 'Grade 2', 'Grade 1', 'Grade 3', 'Grade 5', 'Grade 7', 'Grade 9', 'Grade 10']), pr.district, pick(['personal_network', 'community_event', 'referral', 'facebook', 'school_visit']), pr.pid,
       iso(addDays(today, -Math.floor(rnd() * 25))), ['interested', 'qualified', 'follow_up_required', 'contacted', 'application_started'].includes(status) ? iso(addDays(today, Math.floor(rnd() * 6) - 2)) : null, status, 'Demonstration lead', pr.u])).rows[0].id;
    await q(`INSERT INTO lead_assignments(lead_id, promoter_id) VALUES ($1,$2)`, [lead, pr.pid]);
    await q(`INSERT INTO consent_records(lead_id, subject, granted, method, recorded_by) VALUES ($1,'parent_contact',true,'verbal (demo)',$2)`, [lead, pr.u]);
    leadN++;
    if (isEnrolled || status === 'application_started') {
      const ref = `DEMO-REG-${String(regN++).padStart(5, '0')}`;
      const app = (await q(`INSERT INTO student_applications(registration_ref, lead_id, promoter_id, student_name, student_grade, guardian_phone_normalized, status, source, submitted_at) VALUES ($1,$2,$3,$4,'Grade 3',$5,$6,'demo', now() - interval '5 days') RETURNING id`,
        [ref, lead, pr.pid, `Student ${regN} (Demo)`, phone.replace(/\D/g, ''), isEnrolled ? 'verified' : 'submitted'])).rows[0].id;
      if (isEnrolled) await q(`INSERT INTO enrolments(application_id, promoter_id, month, verified_by, is_demo) VALUES ($1,$2,$3,'demo-seed',true)`, [app, pr.pid, iso(monthStart)]);
    }
  }
  // performance history: previous 3 months
  for (let m = 1; m <= 3; m++) {
    const ms = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() - m, 1));
    await q(`INSERT INTO sales_targets(promoter_id, month, target) VALUES ($1,$2,3)`, [pr.pid, iso(ms)]);
    const cnt = Math.floor(rnd() * 4);
    for (let c = 0; c < cnt; c++) {
      const app = (await q(`INSERT INTO student_applications(registration_ref, promoter_id, student_name, status, source, submitted_at) VALUES ($1,$2,$3,'verified','demo',$4) RETURNING id`, [`DEMO-REG-${String(regN++).padStart(5, '0')}`, pr.pid, `Student ${regN} (Demo)`, iso(addDays(ms, 10))])).rows[0].id;
      await q(`INSERT INTO enrolments(application_id, promoter_id, month, verified_by, verified_at, is_demo) VALUES ($1,$2,$3,'demo-seed',$4,true)`, [app, pr.pid, iso(ms), iso(addDays(ms, 12))]);
    }
  }
}

// Starter tasks + one demo campaign per team
for (const pr of promoters) {
  const tasks = pr.junior && !pr.consented
    ? [['Complete your next training module', 'training'], ['Draft a supervised social post idea for your supervisor to review', 'content']]
    : [['Follow up with parents due today', 'follow_up'], ['Share one approved Academy post in a community group you belong to', 'content'], ['Complete your next training module', 'training']];
  for (const [title, cat] of tasks) await q(`INSERT INTO promoter_tasks(promoter_id, title, category, due_date, source) VALUES ($1,$2,$3,$4,'ai_cso')`, [pr.pid, title, cat, iso(addDays(today, Math.floor(rnd() * 3)))]);
}
const teams = (await q('SELECT id, name FROM promoter_teams ORDER BY code')).rows;
for (const t of teams) {
  const owner = promoters.find(x => x.team === t.id && !x.junior);
  await q(`INSERT INTO campaigns(title, channel, objective, audience, status, owner_promoter_id, team_id, leads_generated, verified_enrolments, is_demo) VALUES ($1,'whatsapp','Invite parents to learn about online Grade 1–11 classes','Parents of primary school children in ${owner.district}','approved',$2,$3,$4,$5,true)`,
    [`${t.name} community WhatsApp drive (Demo)`, owner.pid, t.id, 5 + Math.floor(rnd() * 10), Math.floor(rnd() * 4)]);
}
// Spread demo timestamps over the past so 'today' reports start near zero.
await q(`UPDATE leads SET created_at = enquiry_date::timestamptz + interval '10 hours', updated_at = enquiry_date::timestamptz + interval '10 hours' WHERE is_demo`);
await q(`UPDATE enrolments SET verified_at = least(now() - interval '1 day', month::timestamptz + (random() * 20 || ' days')::interval) WHERE is_demo AND month = date_trunc('month', now())::date`);
await q(`UPDATE training_progress SET completed_at = now() - (10 + random() * 60 || ' days')::interval`);
await q(`INSERT INTO audit_logs(action, entity, detail) VALUES ('seed.demo_data', 'system', $1)`, [JSON.stringify({ promoters: promoters.length, teams: 10 })]);
console.log(`Seeded demo data: ${promoters.length} promoters (${promoters.filter(p => p.junior).length} junior trainees), 10 teams. Demo password: ${DEMO_PW}`);
await db.end();
