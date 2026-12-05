import { TEMPLATE_COLUMNS, toCSV } from '@/lib/csv.mjs';
export const GET = async () => new Response(toCSV(TEMPLATE_COLUMNS, [{ full_name: 'Example Person (DEMO)', email: 'example@example.com', phone: '+971 50 000 0000', country: 'United Arab Emirates', city: 'Dubai',
  professional_role: 'Operations Manager', ai_experience: 'beginner', learning_objective: 'Lead AI adoption in my team', reason_for_interest: 'Registered for AI Strategy meetup', evidence: 'Registered for "AI Strategy for Leaders" on 1 Dec and ticked "share my details with GIP"',
  source_url: 'https://example.com/event', observed_at: '2026-12-01', consent_enquiry: 'yes', consent_marketing: 'no', consent_wording: 'I agree to share my details with Global Institute of People about its AI programmes', consent_captured_at: '2026-12-01' }]),
  { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="godi-import-template.csv"' } });
