import 'server-only';
import { q, audit } from './db';
import * as G from './godi';
import { runAgent } from './agents';

// Fictional DEMO dataset: every name ends in "(DEMO)", every email is @example.com, every row has is_demo = true.
// It runs through the real workflow functions, so it also exercises the same rules as live data.
const FIRST = ['Aisha', 'Omar', 'Priya', 'Daniel', 'Fatima', 'Rahul', 'Layla', 'James', 'Noura', 'Arjun', 'Sara', 'Khalid', 'Elena', 'Yusuf', 'Mei', 'Hassan', 'Grace', 'Tariq', 'Ana', 'Ravi', 'Mariam', 'Lucas', 'Zainab', 'Vikram', 'Hana', 'Samir', 'Chloe', 'Imran', 'Nadia', 'Kofi'];
const LAST = ['Rahman', 'Haddad', 'Nair', 'Okafor', 'Saleh', 'Menon', 'Farouk', 'Clarke', 'Mansour', 'Pillai', 'Aziz', 'Stone', 'Ibrahim', 'Costa', 'Lin'];
const ROLES = ['Operations Manager', 'Senior Business Analyst', 'IT Consultant', 'Software Developer', 'Data Analyst', 'Head of Strategy', 'Aviation Operations Manager',
  'Entrepreneur', 'Recent Computer Science Graduate', 'Cloud Engineer', 'Management Consultant', 'Director of Digital Transformation', 'HR Business Partner', 'Product Manager', 'Finance Manager'];
const GOALS = ['lead AI adoption strategy in my department', 'move into AI architecture roles', 'advise clients on AI transformation', 'understand how to design intelligent systems',
  'get a structured AI certification for my career', 'apply AI to aviation operations', 'build an AI consulting practice', 'learn AI strategy for my startup'];
const CITIES = ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Al Ain'];
const pick = <T,>(a: T[], i: number) => a[i % a.length];

export async function loadDemo(actor: string) {
  const plan: { src: string; type: string; stage: number }[] = [];
  // stage: 0 discovered, 1 reviewed, 2 enquiry, 3 qualified, 4 application, 5 payment pending, 6 enrolled, 7 lost
  const mix = [[0, 12], [1, 8], [2, 14], [3, 6], [4, 3], [5, 2], [6, 4], [7, 5]];
  const sources = ['gip-landing', 'gip-advisor', 'gip-webinars', 'uae-ai-events', 'referrals', 'uae-universities', 'ordinary', 'meetup-uae-ai'];
  let i = 0;
  for (const [stage, n] of mix) for (let k = 0; k < n; k++, i++) {
    const src = stage === 0 || stage === 1 ? pick(['uae-ai-events', 'meetup-uae-ai', 'gip-webinars', 'uae-universities'], i) : pick(sources, i);
    plan.push({ src, type: src.includes('event') || src.includes('meetup') ? 'event_registration' : src === 'gip-webinars' ? 'webinar_registration' : src === 'referrals' ? 'referral' : 'form_submission', stage });
  }
  let made = 0;
  for (const [idx, p] of plan.entries()) {
    const name = `${pick(FIRST, idx * 7 + 3)} ${pick(LAST, idx * 5 + 1)} (DEMO)`;
    const role = pick(ROLES, idx * 3), goal = pick(GOALS, idx);
    const enquired = p.stage >= 2;
    const r = await G.createProspect({
      source_code: p.src, full_name: name, email: `demo.${idx + 1}.${Date.now().toString(36)}@example.com`, country: 'United Arab Emirates', city: pick(CITIES, idx),
      professional_role: role, ai_experience: pick(['beginner', 'intermediate', 'none', 'advanced', 'beginner'], idx), learning_objective: goal, reason_for_interest: enquired ? `I want an AI certification to ${goal}.` : undefined,
      evidence: { type: p.type, excerpt: p.type === 'event_registration' ? `Registered for "AI Strategy for Leaders" meetup in ${pick(CITIES, idx)} and ticked "share my details with GIP". Role: ${role}.` : p.type === 'webinar_registration' ? `Registered for GIP webinar "Architecting AI Systems". Role: ${role}. Goal: ${goal}.` : `Role: ${role}. Learning objective: ${goal}. I want to know about the AI architecture certification course and fees.`, source_url: 'DEMO — fictional source record' },
      consent_enquiry: p.stage >= 1 || p.type !== 'form_submission', consent_marketing: idx % 3 === 0, consent_method: 'DEMO fictional consent',
      enquiry: enquired ? { channel: p.src === 'gip-landing' || p.src === 'gip-advisor' ? 'landing_page' : 'manual', message: goal } : undefined,
      is_demo: true,
    }, actor);
    const id = r.id;
    if (p.stage >= 1) await G.review(id, 'approve', 'DEMO review', actor);
    if (p.stage >= 3 && p.stage !== 7) await G.moveStage(id, 'qualified', 'DEMO: suitable background and goal', actor);
    if (p.stage >= 4 && p.stage !== 7) await G.recordApplication(id, actor, 'DEMO application');
    if (p.stage >= 5 && p.stage !== 7) await G.requestPayment(id, actor);
    if (p.stage === 6) {
      const pay = (await q(`SELECT id FROM payments WHERE prospect_id=$1`, [id]))[0];
      await G.confirmPayment(pay.id, `DEMO-TXN-${idx + 1}`, actor, { provider: 'demo' });
      await G.enrol(id, actor, { basis: 'confirmed_payment', cohort: 'DEMO cohort' });
    }
    if (p.stage === 7) await G.moveStage(id, idx % 2 ? 'not_interested' : 'not_suitable', 'DEMO: chose another programme', actor);
    // Spread history over the last eight weeks so trends are visible.
    const daysAgo = Math.max(1, 56 - Math.round((idx / plan.length) * 50) - (p.stage * 2));
    await q(`UPDATE prospects SET first_discovered_at = now() - make_interval(days => $2), created_at = now() - make_interval(days => $2), follow_up_at = CASE WHEN $3 BETWEEN 2 AND 5 THEN now() + make_interval(days => ($2 % 9) - 4) END WHERE id=$1`, [id, daysAgo, p.stage]);
    await q(`UPDATE enquiries SET received_at = now() - make_interval(days => greatest(1, $2 - 2)) WHERE prospect_id=$1`, [id, daysAgo]);
    await q(`UPDATE applications SET submitted_at = now() - make_interval(days => greatest(1, $2 - 6)) WHERE prospect_id=$1`, [id, daysAgo]);
    await q(`UPDATE enrolments SET enrolled_at = now() - make_interval(days => greatest(0, $2 - 10)) WHERE prospect_id=$1`, [id, daysAgo]);
    made++;
  }
  await q(`INSERT INTO source_costs(source_id, campaign_id, amount_usd, incurred_on, description, recorded_by)
    SELECT s.id, s.campaign_id, 250, current_date - 20, 'DEMO: fictional meetup sponsorship', $1 FROM sources s WHERE s.code='uae-ai-events'`, [actor]);
  await runAgent('admissions_assistant', { actor, trigger: 'manual' });
  await audit(actor, 'demo.loaded', 'demo', null as any, { prospects: made });
  return made;
}
export async function clearDemo(actor: string) {
  const r = await q(`DELETE FROM prospects WHERE is_demo RETURNING id`);
  await q(`DELETE FROM source_costs WHERE description LIKE 'DEMO:%'`);
  await audit(actor, 'demo.cleared', 'demo', null as any, { prospects: r.length });
  return r.length;
}
