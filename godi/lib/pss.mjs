// GODI Prospect Suitability Score (PSS) — an explainable prioritisation index, NOT a probability of purchase.
// PSS = 0.25B + 0.25I + 0.20E + 0.15F + 0.15R   (each component 0–100)
// Rules: every non-zero component cites evidence; no marketing permission is inferred; a visible public profile earns nothing;
// no sensitive attributes (nationality, religion, ethnicity, finances) are used anywhere.
export const MODEL_VERSION = 'pss-1.0';
export const WEIGHTS = { B: 0.25, I: 0.25, E: 0.2, F: 0.15, R: 0.15 };
export const COMPONENT_NAMES = {
  B: 'Professional background relevance', I: 'Explicit AI learning interest', E: 'Learning engagement evidence',
  F: 'Fit with the GIP programme', R: 'Responsiveness and permission',
};
const BACKGROUND = { executive: 85, manager: 85, consultant: 85, business_analyst: 80, data_analyst: 85, software_developer: 80,
  technology_professional: 75, entrepreneur: 75, industry_professional: 65, graduate: 65, other: 40, unknown: 0 };
const INTEREST = { gip_application: 100, ai_certification_enquiry: 90, ai_course_enquiry: 90, ai_architecture_interest: 75,
  ai_strategy_interest: 75, ai_career_transition: 75, professional_development_enquiry: 60, ai_workshop_registration: 55,
  ai_webinar_registration: 50, university_referral: 50, referral: 45, ai_event_participation: 40 };
const ENGAGEMENT_TYPES = new Set(['ai_workshop_registration', 'ai_webinar_registration', 'ai_event_participation', 'ai_course_enquiry',
  'ai_certification_enquiry', 'professional_development_enquiry', 'gip_application']);
// Evidence types that carry the person's own (self-reported) background and objectives.
const SELF_REPORTED = new Set(['form_submission', 'import_row', 'application', 'event_registration', 'webinar_registration', 'inbound_message']);
const FIT_WORDS = /architect|strateg|advis|career|transition|lead|adopt|transform|consult|upskill|certif|enterprise|deploy|design/i;

export const band = (pss) => (pss >= 80 ? 'high' : pss >= 60 ? 'promising' : pss >= 40 ? 'needs_review' : 'low');
/** @type {Record<string, string>} */
export const BAND_LABEL = { high: 'High suitability', promising: 'Promising', needs_review: 'Needs review', low: 'Low suitability' };
const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));

/**
 * @param {object} p prospect: role_category, ai_experience, learning_objective, reason_for_interest, preferred_channel, do_not_contact
 * @param {object[]} evidence  [{id, evidence_type, observed_at}]
 * @param {object[]} signals   [{id, evidence_id, signal_type, origin, review_status, observed_at, expires_at}]
 * @param {object[]} consents  [{purpose, granted, withdrawn_at, captured_at}]  (latest first or any order)
 * @param {object[]} inbound   [{id, created_at}] inbound replies/messages
 */
export function computePSS(p, evidence = [], signals = [], consents = [], inbound = [], now = new Date()) {
  const live = signals.filter((s) => s.review_status !== 'rejected' && s.review_status !== 'duplicate' && s.review_status !== 'outdated'
    && new Date(s.expires_at) > now && s.evidence_id);
  const selfEv = evidence.filter((e) => SELF_REPORTED.has(e.evidence_type));
  const c = {};

  // B — background, only when the person's role came from their own submission (not a scraped profile).
  if (selfEv.length && p.role_category && p.role_category !== 'unknown') {
    c.B = { value: BACKGROUND[p.role_category] ?? 40, evidence: selfEv.map((e) => e.id).slice(0, 3),
      reasoning: `Self-reported role "${p.professional_role || p.role_category}" (${p.role_category.replace('_', ' ')}) is ${BACKGROUND[p.role_category] >= 75 ? 'a core' : 'a secondary'} audience for the programme.` };
  } else c.B = { value: 0, evidence: [], reasoning: 'No self-reported professional background on record.' };

  // I — strongest explicit interest signal. Observed signals count fully once not rejected; model interpretations only when a person approved them, at 60%.
  let best = null;
  for (const s of live) {
    if (s.origin === 'model_interpretation' && s.review_status !== 'approved') continue;
    const v = (INTEREST[s.signal_type] ?? 0) * (s.origin === 'observed' ? 1 : 0.6);
    if (!best || v > best.v) best = { v, s };
  }
  c.I = best && best.v > 0
    ? { value: best.v, evidence: [best.s.evidence_id], reasoning: `Strongest interest signal: ${best.s.signal_type.replaceAll('_', ' ')} (${best.s.origin === 'observed' ? 'observed' : 'approved interpretation'}).` }
    : { value: 0, evidence: [], reasoning: 'No explicit AI-learning interest evidenced yet.' };

  // E — distinct engagement events in the last 180 days.
  const recent = live.filter((s) => ENGAGEMENT_TYPES.has(s.signal_type) && (now - new Date(s.observed_at)) / 864e5 <= 180
    && (s.origin === 'observed' || s.review_status === 'approved'));
  const distinct = new Map(); for (const s of recent) distinct.set(s.evidence_id, s);
  const n = distinct.size, hasApp = recent.some((s) => s.signal_type === 'gip_application');
  const e = n === 0 ? 0 : n === 1 ? 45 : n === 2 ? 65 : 80;
  c.E = n ? { value: clamp(e + (hasApp ? 20 : 0)), evidence: [...distinct.keys()], reasoning: `${n} learning-engagement event${n > 1 ? 's' : ''} in the last 180 days${hasApp ? ', including an application' : ''}.` }
    : { value: 0, evidence: [], reasoning: 'No recent learning engagement on record.' };

  // F — programme fit from the person's own stated objective and experience.
  if (selfEv.length) {
    let f = 0; const why = [];
    const text = `${p.learning_objective || ''} ${p.reason_for_interest || ''}`;
    if (text.trim() && FIT_WORDS.test(text)) { f += 45; why.push('stated objective matches architecture/strategy/career goals'); }
    else if (text.trim()) { f += 20; why.push('stated a learning objective'); }
    const exp = { beginner: 30, intermediate: 30, advanced: 15, none: 20 }[p.ai_experience];
    if (exp) { f += exp; why.push(`AI experience "${p.ai_experience}" suits a 30-day programme`); }
    if (['executive', 'manager', 'consultant', 'business_analyst', 'data_analyst', 'software_developer', 'technology_professional', 'entrepreneur', 'graduate'].includes(p.role_category)) { f += 25; why.push('role is in the published target audience'); }
    c.F = f ? { value: clamp(f), evidence: selfEv.map((x) => x.id).slice(0, 3), reasoning: why.join('; ') + '.' } : { value: 0, evidence: [], reasoning: 'No stated objective or experience to judge fit.' };
  } else c.F = { value: 0, evidence: [], reasoning: 'No self-reported information to judge programme fit.' };

  // R — responsiveness and permission. Permission is never inferred: only recorded consents count.
  const latest = (purpose) => consents.filter((x) => x.purpose === purpose).sort((a, b) => new Date(b.captured_at) - new Date(a.captured_at))[0];
  const enq = latest('enquiry_processing'), mkt = latest('marketing');
  if (p.do_not_contact) c.R = { value: 0, evidence: [], reasoning: 'Asked not to be contacted.' };
  else {
    let r = 0; const why = [], ev = [];
    if (enq?.granted && !enq.withdrawn_at) { r += 45; why.push('consented to enquiry processing'); if (enq.evidence_id) ev.push(enq.evidence_id); }
    if (mkt?.granted && !mkt.withdrawn_at) { r += 15; why.push('opted in to marketing'); if (mkt.evidence_id) ev.push(mkt.evidence_id); }
    const recentIn = inbound.filter((m) => (now - new Date(m.created_at)) / 864e5 <= 30);
    if (recentIn.length) { r += 30; why.push('responded in the last 30 days'); ev.push(...recentIn.map((m) => m.evidence_id).filter(Boolean)); }
    if (p.preferred_channel && p.preferred_channel !== 'none' && r) { r += 10; why.push('gave a preferred contact method'); }
    if (r && !ev.length) ev.push(...selfEv.map((x) => x.id).slice(0, 1));
    c.R = r && ev.length ? { value: clamp(r), evidence: [...new Set(ev)], reasoning: why.join('; ') + '.' } : { value: 0, evidence: [], reasoning: 'No recorded permission or response.' };
  }
  for (const k of Object.keys(c)) c[k].value = clamp(c[k].value);
  return finalise(c);
}
/** Recombine components (also used after a human adjusts one). */
export function finalise(c) {
  const pss = Math.round(Object.entries(WEIGHTS).reduce((s, [k, w]) => s + w * (c[k]?.value ?? 0), 0) * 100) / 100;
  return { pss, band: band(pss), components: c, version: MODEL_VERSION };
}
