// The only programme facts GODI (and every AI agent) may state. Source: GIP's GODI 2.0 brief.
// Anything not here must be answered with "admissions will confirm", never invented.
export const PROGRAMME = {
  name: 'AI Architect & Strategic Advisor Certification',
  institution: 'Global Institute of People (GIP)',
  priceUsd: 400,
  studyDays: 30,
  studyMode: '30 days of self-study',
  internship: 'A one-month internship component (120 hours), subject to the programme’s published eligibility and placement terms',
  audience: [
    'Business executives', 'Managers', 'Consultants', 'Business analysts', 'Software developers', 'Data analysts',
    'Technology professionals', 'University graduates', 'Entrepreneurs', 'Professionals seeking AI career development',
    'People interested in AI architecture and strategic advisory',
  ],
  objectives: [
    'Understand how intelligent systems are designed, evaluated and deployed',
    'Develop the strategic capability to advise organisations on AI adoption',
    'Connect AI architecture decisions to business outcomes',
  ],
  // Things GODI must never claim (checked by the advisor and the drafting agent).
  neverClaim: ['accreditation', 'accredited', 'guaranteed job', 'employment guarantee', 'guaranteed placement', 'licensed', 'licence', 'license', 'degree'],
};
export const CONSENT_WORDING = {
  version: 'uae-2026-12-v1',
  enquiry: 'I agree that Global Institute of People may use the details I provide to respond to this enquiry and process my application.',
  marketing: 'I would also like to receive occasional news about GIP programmes and events. I can unsubscribe at any time.',
};
export const DEFAULT_SETTINGS = {
  contact: { email: 'connect@globalinstituteofpeople.org', phone: '', whatsapp: '', address: 'United Arab Emirates' },
  curriculum: [],                // published only after GIP admissions enters the approved outline in Settings
  auto_enrol_on_verified_payment: true,
  payment_link_template: '',     // e.g. a payment page URL from the provider; {ref} is replaced with the application ref
};
