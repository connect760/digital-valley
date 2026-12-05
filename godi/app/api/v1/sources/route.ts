import { api, body, params } from '@/lib/api';
import { one, audit } from '@/lib/db';
import { viewContext } from '@/lib/view';
import { bySource } from '@/lib/metrics';
import { GodiError, defaultCampaign } from '@/lib/godi';
import crypto from 'node:crypto';
export const dynamic = 'force-dynamic';
export const GET = api('analytics.read', async (req) => { const { campaign, mode } = await viewContext(params(req)); return { data: await bySource(campaign.id, mode) }; });
export const POST = api('campaigns.write', async (req, u) => {
  const b = await body(req);
  const cats = ['first_party', 'community_event', 'search', 'external_api', 'referral', 'import'], methods = ['web_form', 'api', 'manual_import', 'search', 'partner_list', 'manual_entry'];
  const perms = ['owned', 'licensed', 'partner_permission', 'terms_permit', 'pending_review', 'not_permitted'];
  if (!b.name) throw new GodiError('name is required');
  if (!cats.includes(b.category)) throw new GodiError(`category must be one of ${cats.join(', ')}`);
  if (!methods.includes(b.access_method)) throw new GodiError(`access_method must be one of ${methods.join(', ')}`);
  const perm = perms.includes(b.permission_status) ? b.permission_status : 'pending_review';
  const camp = b.campaign_id || (await defaultCampaign()).id;
  const r = await one(`INSERT INTO sources(organization_id, campaign_id, code, name, category, url, access_method, permission_status, terms_notes) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [u.organization_id, camp, `${String(b.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}-${crypto.randomBytes(2).toString('hex')}`, b.name, b.category, b.url || null, b.access_method, perm, b.terms_notes || null]);
  await one(`INSERT INTO source_connectors(source_id, connector_type, status, rate_limit_per_hour, user_action_required) VALUES ($1,$2,'not_configured',$3,$4) RETURNING id`, [r!.id, b.connector_type || b.access_method, b.rate_limit_per_hour || null, b.user_action_required || 'Configure this connector or use CSV import.']);
  await audit(u.id, 'source.created', 'source', r!.id, { name: b.name, via: 'api' });
  return Response.json({ data: r }, { status: 201 });
});
