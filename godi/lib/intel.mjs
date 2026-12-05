// Rule-based intelligence used by the agents (free, deterministic, auditable).
// Signal extraction quotes the person's own words; anything inferred is stored as a model interpretation for human review.

const ROLE_RULES = [
  ['executive', /\b(ceo|cfo|cto|coo|cio|chief|director|vp|vice president|head of|founder & ceo|managing director|gm|general manager)\b/i],
  ['consultant', /\b(consultant|advisor|adviser|consulting)\b/i],
  ['business_analyst', /\bbusiness analyst|\bba\b|business analysis/i],
  ['data_analyst', /\bdata (analyst|scientist|engineer)|analytics|\bbi\b/i],
  ['software_developer', /\b(developer|software engineer|programmer|full[- ]?stack|backend|frontend|devops)\b/i],
  ['technology_professional', /\b(it |it$|engineer|architect|technology|tech lead|systems|cloud|cyber|network|ict)\b/i],
  ['entrepreneur', /\b(entrepreneur|founder|co-founder|business owner|startup|self[- ]employed)\b/i],
  ['manager', /\b(manager|lead|supervisor|team leader|head)\b/i],
  ['graduate', /\b(graduate|student|fresh grad|intern|alumn)/i],
  ['industry_professional', /\b(aviation|pilot|airline|bank|finance|health|nurse|doctor|teacher|logistics|hr|marketing|sales|legal|accountant)\b/i],
];
export function classifyRole(text) {
  const t = String(text || '').trim();
  if (!t) return { category: 'unknown', rule: null };
  for (const [cat, re] of ROLE_RULES) if (re.test(t)) return { category: cat, rule: re.source };
  return { category: 'other', rule: null };
}

const SIGNAL_RULES = [
  ['ai_certification_enquiry', /\b(certif\w*|certificate|credential)\b/i],
  ['ai_course_enquiry', /\b(course|programme|program|enrol\w*|enroll\w*|join the|sign up|fees?|tuition|apply|admission)\b/i],
  ['ai_architecture_interest', /\b(ai|artificial intelligence|ml|machine learning)\b.{0,40}\barchitect\w*|\barchitect\w*.{0,40}\b(ai|intelligent|ml)\b/i],
  ['ai_strategy_interest', /\b(ai|artificial intelligence)\b.{0,40}\b(strateg\w*|advis\w*|adoption|transformation|governance)\b|\b(strateg\w*|advis\w*|adoption|transformation)\b.{0,40}\b(ai|artificial intelligence)\b/i],
  ['ai_career_transition', /\b(career|transition|switch|move into|pivot|new role|job in ai)\b/i],
  ['professional_development_enquiry', /\b(upskill\w*|reskill\w*|professional development|cpd|learn\w*|training)\b/i],
];
const AI_WORD = /\b(ai|a\.i\.|artificial intelligence|machine learning|ml|genai|generative|llm|intelligent systems?)\b/i;

/** Splits text into sentences and returns the sentence that matched, so the evidence quote is the person's exact words. */
function quote(text, re) {
  const parts = String(text).split(/(?<=[.!?])\s+|\n+/);
  const hit = parts.find((s) => re.test(s)) || String(text);
  return hit.trim().slice(0, 280);
}
/**
 * Extracts learning-intent signals from one evidence record.
 * Direct statements in an enquiry/application/registration are "observed"; topical guesses are "model_interpretation".
 */
export function extractSignals(ev) {
  const text = String(ev.excerpt || '');
  const out = [];
  const direct = ['form_submission', 'application', 'inbound_message', 'import_row'].includes(ev.evidence_type);
  if (ev.evidence_type === 'application') out.push({ signal_type: 'gip_application', origin: 'observed', confidence: 1, excerpt: quote(text, /./) });
  if (ev.evidence_type === 'webinar_registration') out.push({ signal_type: 'ai_webinar_registration', origin: 'observed', confidence: 0.9, excerpt: quote(text, /./) });
  if (ev.evidence_type === 'event_registration') out.push({ signal_type: /workshop|hackathon|bootcamp/i.test(text) ? 'ai_workshop_registration' : 'ai_event_participation', origin: 'observed', confidence: 0.85, excerpt: quote(text, /./) });
  if (ev.evidence_type === 'referral') out.push({ signal_type: /universit|college|campus/i.test(text) ? 'university_referral' : 'referral', origin: 'observed', confidence: 0.8, excerpt: quote(text, /./) });
  if (AI_WORD.test(text) || direct) {
    for (const [type, re] of SIGNAL_RULES) {
      if (!re.test(text)) continue;
      if ((type === 'ai_course_enquiry' || type === 'ai_certification_enquiry') && !(direct || AI_WORD.test(text))) continue;
      const explicit = direct && (type.endsWith('enquiry') || AI_WORD.test(quote(text, re)));
      out.push({ signal_type: type, origin: explicit ? 'observed' : 'model_interpretation', confidence: explicit ? 0.9 : 0.55, excerpt: quote(text, re) });
    }
  }
  const seen = new Set();
  return out.filter((s) => { const k = s.signal_type + s.origin; if (seen.has(k)) return false; seen.add(k); return true; });
}
export const SIGNAL_LIFETIME_DAYS = { gip_application: 365, ai_course_enquiry: 180, ai_certification_enquiry: 180, ai_webinar_registration: 120,
  ai_workshop_registration: 120, ai_event_participation: 90, university_referral: 180, referral: 180 };
export const lifetimeDays = (t) => SIGNAL_LIFETIME_DAYS[t] ?? 150;
