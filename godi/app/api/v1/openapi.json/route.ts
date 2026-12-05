import { NextResponse } from 'next/server';
const ok = (d: string) => ({ description: d });
const json = (schema: any) => ({ content: { 'application/json': { schema } } });
const id = [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }];
const mode = { name: 'mode', in: 'query', schema: { type: 'string', enum: ['live', 'demo', 'all'], default: 'live' } };
const spec = {
  openapi: '3.1.0',
  info: { title: 'GODI 2.0 API', version: '2.0.0', description: 'Global Opportunity Discovery Intelligence — Global Institute of People. Authenticate with the session cookie or `Authorization: Bearer <token>` (Settings → API tokens). Errors: `{error, message}` with 400/401/403/404/409/422.' },
  servers: [{ url: '/godi/api/v1' }],
  components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer' } },
    schemas: {
      Evidence: { type: 'object', required: ['type', 'excerpt'], properties: { type: { type: 'string', enum: ['form_submission', 'event_registration', 'webinar_registration', 'public_post', 'referral', 'import_row', 'inbound_message', 'staff_note'] }, excerpt: { type: 'string' }, source_url: { type: 'string' }, observed_at: { type: 'string', format: 'date-time' } } },
      NewProspect: { type: 'object', required: ['full_name', 'evidence'], properties: { full_name: { type: 'string' }, email: { type: 'string' }, phone: { type: 'string' }, country: { type: 'string' }, city: { type: 'string' }, professional_role: { type: 'string' }, ai_experience: { type: 'string', enum: ['none', 'beginner', 'intermediate', 'advanced', 'unknown'] }, learning_objective: { type: 'string' }, reason_for_interest: { type: 'string' }, source_code: { type: 'string' }, campaign_id: { type: 'string' }, evidence: { $ref: '#/components/schemas/Evidence' }, consent_enquiry: { type: 'boolean' }, consent_marketing: { type: 'boolean' }, consent_wording: { type: 'object' } } },
      Enquiry: { type: 'object', required: ['full_name', 'email', 'consent_enquiry'], properties: { full_name: { type: 'string' }, email: { type: 'string' }, phone: { type: 'string' }, country: { type: 'string' }, professional_role: { type: 'string' }, ai_experience: { type: 'string' }, learning_objective: { type: 'string' }, reason_for_interest: { type: 'string' }, preferred_contact: { type: 'string', enum: ['email', 'phone', 'whatsapp'] }, consent_enquiry: { type: 'boolean', const: true }, consent_marketing: { type: 'boolean' }, consent_wording: { type: 'string' }, channel: { type: 'string', enum: ['api', 'voice'] }, transcript_excerpt: { type: 'string' }, referral_code: { type: 'string' } } },
    } },
  security: [{ bearer: [] }],
  paths: {
    '/dashboard': { get: { summary: 'Intelligence overview: funnel, conversions, stage board, performance tests', parameters: [mode], responses: { 200: ok('Dashboard') } } },
    '/campaigns': { get: { summary: 'List campaigns', responses: { 200: ok('Campaigns') } }, post: { summary: 'Create a campaign', requestBody: json({ type: 'object', required: ['code', 'name', 'country', 'audience', 'programme'] }), responses: { 201: ok('Created') } } },
    '/prospects': { get: { summary: 'Lead register (search, filters, pagination)', parameters: [mode, ...['q', 'stage', 'band', 'role', 'exp', 'source', 'consent', 'evidence', 'country', 'sort', 'page', 'per'].map((n) => ({ name: n, in: 'query', schema: { type: 'string' } }))], responses: { 200: ok('Page of prospects') } },
      post: { summary: 'Add a prospect with evidence (duplicates merge)', requestBody: json({ $ref: '#/components/schemas/NewProspect' }), responses: { 201: ok('Created'), 200: ok('Merged into existing') } } },
    '/prospects/{id}': { get: { summary: 'Prospect profile with score breakdown, consents, history', parameters: id, responses: { 200: ok('Profile'), 404: ok('Not found') } }, patch: { summary: 'Update details', parameters: id, responses: { 200: ok('Updated') } } },
    '/prospects/{id}/evidence': { get: { summary: 'Evidence, signals and reviews', parameters: id, responses: { 200: ok('Evidence') } }, post: { summary: 'Add evidence (signals extracted, rescored)', parameters: id, requestBody: json({ $ref: '#/components/schemas/Evidence' }), responses: { 201: ok('Added') } } },
    '/prospects/{id}/score': { post: { summary: 'Recalculate PSS, or adjust a component {component, value, reason}', parameters: id, responses: { 200: ok('Score') } } },
    '/prospects/{id}/review': { post: { summary: 'Human review {decision: approve|reject|request_evidence|duplicate|outdated|permission_unavailable, signal_id?, evidence_id?, note}', parameters: id, responses: { 200: ok('Recorded') } } },
    '/prospects/{id}/consent': { post: { summary: 'Record or withdraw consent {purpose, granted, wording, method}', parameters: id, responses: { 200: ok('Recorded') } } },
    '/prospects/{id}/stage': { post: { summary: 'Move pipeline stage {stage, reason} — rules enforced', parameters: id, responses: { 200: ok('Moved'), 409: ok('Blocked by a rule') } } },
    '/imports/csv': { post: { summary: 'Validate (commit=false) or import (commit=true) an authorised CSV', responses: { 200: ok('Report') } } },
    '/imports/template.csv': { get: { summary: 'CSV template', security: [], responses: { 200: ok('CSV') } } },
    '/sources': { get: { summary: 'Sources with connector health and performance', parameters: [mode], responses: { 200: ok('Sources') } }, post: { summary: 'Add a source', responses: { 201: ok('Created') } } },
    '/agents/jobs': { get: { summary: 'Agent jobs', responses: { 200: ok('Jobs') } } },
    '/agents/discovery/run': { post: { summary: 'Run the discovery chain, one agent {agent}, or all {agent:"all"}', responses: { 200: ok('Job results') } } },
    '/enquiries': { post: { summary: 'Submit a voluntary enquiry (website, partner form, voice agent). Token scope enquiries.create.', requestBody: json({ $ref: '#/components/schemas/Enquiry' }), responses: { 201: ok('Received'), 422: ok('Missing consent or fields') } } },
    '/applications': { post: { summary: 'Record an application {prospect_id, notes}', responses: { 201: ok('Created') } } },
    '/payments/webhook': { post: { summary: 'Signed payment notification (X-GODI-Signature: sha256=HMAC). Confirms payment; auto-enrols if enabled.', security: [], responses: { 200: ok('Processed'), 401: ok('Bad signature'), 409: ok('Amount mismatch held for review') } } },
    '/analytics/campaigns': { get: { summary: 'Per-campaign funnel, conversions, sources and backgrounds', parameters: [mode], responses: { 200: ok('Analytics') } } },
    '/exports/prospects.csv': { get: { summary: 'Export the lead register (audited)', parameters: [mode], responses: { 200: ok('CSV') } } },
    '/programme': { get: { summary: 'Approved programme facts (public)', security: [], responses: { 200: ok('Facts') } } },
  },
};
export const GET = () => NextResponse.json(spec);
