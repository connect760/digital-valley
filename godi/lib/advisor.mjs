// Built-in AI admissions advisor: answers only from approved programme facts, says it is an AI, and hands off when unsure.
import { PROGRAMME } from './programme.mjs';

const INTENTS = [
  ['accreditation', /\b(accredit\w*|recogni[sz]\w*|licen[cs]\w*|degree|official|ministry|khda|caa|valid\w*|certified by)/i],
  ['job', /\b(jobs?|employment|employ\w*|guarantee\w*|salary|hire|hiring|career outcome)\b/i],
  ['internship', /\b(internship|placement|work experience|intern)\b/i],
  ['price', /\b(price|cost\w*|fees?|tuition|how much|usd|aed|dirhams?|pay\w*|instal\w*|discount\w*|afford\w*)\b/i],
  ['duration', /\b(how long|duration|weeks?|days?|time commitment|hours|schedule|self[- ]study|pace|deadline)\b/i],
  ['audience', /\b(suitable|suit|right for me|who (is|should)|eligib\w*|requirements?|prerequisites?|background|beginner|experience|for me|aviation|manager|engineer|developer)\b/i],
  ['curriculum', /\b(curriculum|modules?|syllabus|topics|what will i learn|content|cover\w*)\b/i],
  ['apply', /\b(apply|enrol\w*|enroll\w*|register\w*|sign up|join|start|admission\w*)\b/i],
  ['human', /\b(human|person|someone|call me|speak to|talk to|contact|phone|email)\b/i],
  ['greeting', /^(hi|hello|hey|salam|salaam|good (morning|afternoon|evening)|marhaba)\b/i],
];
export function detectIntent(text) {
  for (const [k, re] of INTENTS) if (re.test(text)) return k;
  return 'unknown';
}
export const AI_INTRO = 'I’m GIP’s AI admissions advisor — an AI assistant, not a person. I can explain the AI Architect & Strategic Advisor Certification and help you apply. For anything I can’t answer reliably, I’ll pass your question to GIP admissions.';

/** Returns { reply, intent, answered } using only PROGRAMME facts and published settings. */
export function advise(text, ctx = {}) {
  const t = String(text || '').trim();
  const intent = detectIntent(t);
  const P = PROGRAMME;
  const roleHint = /aviation|airline|airport/i.test(t) ? ' Given an aviation background, the strategic and architecture focus can relate to operational intelligence, automation and AI adoption in your sector.'
    : /manager|director|executive|head|lead/i.test(t) ? ' For managers and executives, the strategic-advisory side is especially relevant to leading AI adoption.'
    : /developer|engineer|it |data|analyst/i.test(t) ? ' For technical professionals, the architecture side is relevant to moving from building components to designing intelligent systems.' : '';
  const curriculum = Array.isArray(ctx.curriculum) && ctx.curriculum.length ? ctx.curriculum : null;
  switch (intent) {
    case 'greeting': return { intent, answered: true, reply: `${AI_INTRO} What is your current role, and what would you like AI to help you do?` };
    case 'price': return { intent, answered: true, reply: `Tuition for the ${P.name} is USD ${P.priceUsd}. Payment is made through a secure payment link after your application. I can’t offer discounts or instalment plans — admissions can tell you if any apply.` };
    case 'duration': return { intent, answered: true, reply: `The programme is ${P.studyMode}, so you study at your own pace within 30 days. ${P.internship}.` };
    case 'internship': return { intent, answered: true, reply: `${P.internship}. I can’t promise a placement — eligibility and placement follow the published terms, which admissions will confirm with you.` };
    case 'accreditation': return { intent, answered: false, reply: `I don’t have confirmed information about accreditation or formal recognition, so I won’t guess. GIP admissions will answer this in writing — leave your email below and they’ll reply.` };
    case 'job': return { intent, answered: true, reply: `The programme does not guarantee a job, promotion or salary change. It is designed to build AI architecture and strategic-advisory capability that you can apply in your career.` };
    case 'audience': return { intent, answered: true, reply: `It is designed for ${P.audience.slice(0, 8).join(', ').toLowerCase()} and anyone seeking structured AI career development.${roleHint} May I ask whether you want AI for your current responsibilities, or to move into AI architecture or advisory work?` };
    case 'curriculum': return curriculum
      ? { intent, answered: true, reply: `The programme covers: ${curriculum.join('; ')}. Its objectives are to ${P.objectives.map((o) => o.charAt(0).toLowerCase() + o.slice(1)).join('; ')}.` }
      : { intent, answered: true, reply: `The programme’s objectives are to ${P.objectives.map((o) => o.charAt(0).toLowerCase() + o.slice(1)).join('; ')}. The detailed module outline is sent by admissions on request — leave your email below.` };
    case 'apply': return { intent, answered: true, reply: `You can apply right here: fill in the short form on this page (name, email, role and your learning goal) and tick the consent box. Admissions reviews it and sends the payment link for the USD ${P.priceUsd} tuition.` };
    case 'human': return { intent, answered: true, reply: `Of course. Leave your name and email in the form on this page and GIP admissions will contact you${ctx.contactEmail ? `, or email ${ctx.contactEmail}` : ''}.` };
    default: return { intent, answered: false, reply: `I’m not sure I can answer that reliably. I’ve noted your question for GIP admissions — leave your email in the form below and a person will reply. Meanwhile, I can tell you about the fee, duration, internship terms, who the programme suits, or how to apply.` };
  }
}
/** Rejects any model-written sentence that makes a claim GIP has not approved. */
export function violatesClaims(text) {
  const t = String(text).toLowerCase();
  const neg = /\b(not|no|don’t|don't|cannot|can’t|can't|won’t|won't|without|never)\b/;
  for (const w of PROGRAMME.neverClaim) {
    for (let i = t.indexOf(w); i >= 0; i = t.indexOf(w, i + 1)) if (!neg.test(t.slice(Math.max(0, i - 50), i))) return true;
  }
  return false;
}
export function advisorSystemPrompt(ctx = {}) {
  const P = PROGRAMME;
  return `You are GIP's AI admissions advisor on the Global Institute of People website. You are an AI; say so if asked and never pretend to be human.
Approved facts (the ONLY facts you may state):
- Programme: ${P.name}. Institution: ${P.institution}.
- Tuition: USD ${P.priceUsd}. Study: ${P.studyMode}. Internship: ${P.internship}.
- Audience: ${P.audience.join('; ')}.
- Objectives: ${P.objectives.join('; ')}.
${ctx.curriculum?.length ? `- Curriculum: ${ctx.curriculum.join('; ')}.` : '- Detailed curriculum: provided by admissions on request.'}
Rules: Never claim accreditation, recognition, licensing, degrees, job or placement guarantees, discounts or deadlines. If a question needs a fact not listed, say admissions will confirm and suggest leaving an email in the form on the page.
Be warm and concise (max 90 words). Ask one question at a time about the visitor's role, AI experience and goals, then relate the programme honestly to them. Encourage applying through the form when it fits; never pressure.`;
}
