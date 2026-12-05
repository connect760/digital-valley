// Admissions lifecycle (Business Chain Loop adapted for GIP).
export const STAGES = ['discovered', 'evidence_reviewed', 'interested', 'contact_permitted', 'contacted', 'enquiry_received',
  'qualified', 'application_submitted', 'payment_pending', 'enrolled', 'not_interested', 'not_suitable'];
export const OPEN_STAGES = STAGES.slice(0, 9);
export const CLOSED_STAGES = ['enrolled', 'not_interested', 'not_suitable'];
/** @type {Record<string, string>} */
export const STAGE_LABEL = {
  discovered: 'Discovered', evidence_reviewed: 'Evidence reviewed', interested: 'Interested', contact_permitted: 'Contact permitted',
  contacted: 'Contacted', enquiry_received: 'Enquiry received', qualified: 'Qualified', application_submitted: 'Application submitted',
  payment_pending: 'Payment pending', enrolled: 'Enrolled', not_interested: 'Not interested', not_suitable: 'Not suitable',
};
// Funnel groupings used by the dashboard (the brief's distinctions).
export const FUNNEL = [
  { key: 'discovered', label: 'Audience discovered', stages: STAGES },
  { key: 'evidence', label: 'Evidence-backed', stages: STAGES.slice(1) },
  { key: 'enquiry', label: 'Voluntary enquiries', stages: ['enquiry_received', 'qualified', 'application_submitted', 'payment_pending', 'enrolled'] },
  { key: 'qualified', label: 'Qualified', stages: ['qualified', 'application_submitted', 'payment_pending', 'enrolled'] },
  { key: 'application', label: 'Applications', stages: ['application_submitted', 'payment_pending', 'enrolled'] },
  { key: 'enrolled', label: 'Paid enrolments', stages: ['enrolled'] },
];
const order = (s) => STAGES.indexOf(s);

/**
 * Checks a requested stage move against the facts on record. Returns null if allowed, else the reason it is blocked.
 * facts: { evidenceCount, approvedEvidence, enquiryConsent, marketingConsent, doNotContact, enquiries, contacted,
 *          applications, confirmedPayment, enrolment }
 */
export function transitionBlocker(from, to, f) {
  if (!STAGES.includes(to)) return 'Unknown stage';
  if (from === to) return 'Already at this stage';
  if (from === 'enrolled') return 'Enrolled students cannot be moved; record a withdrawal or refund instead';
  if (to === 'not_interested' || to === 'not_suitable') return null; // can close at any time (reason required by caller)
  if (order(to) >= order('evidence_reviewed') && !f.evidenceCount) return 'Needs at least one evidence record';
  if (order(to) >= order('interested') && !f.approvedEvidence && !f.enquiries) return 'Needs reviewed evidence of interest or a voluntary enquiry';
  if (order(to) >= order('contact_permitted') && !(f.enquiryConsent || f.marketingConsent)) return 'No recorded permission to contact';
  if (f.doNotContact && order(to) >= order('contacted') && order(to) < order('enquiry_received')) return 'Person asked not to be contacted';
  if (to === 'contacted' && !f.contacted) return 'Log an approved outreach message first';
  if (order(to) >= order('enquiry_received') && !f.enquiries) return 'Needs a recorded voluntary enquiry';
  if (order(to) >= order('application_submitted') && !f.applications) return 'Record the application first';
  if (to === 'payment_pending' && !f.applications) return 'Needs an application';
  if (to === 'enrolled' && !f.enrolment) return 'Enrol through Admissions: needs confirmed payment or admissions authorisation';
  return null;
}
