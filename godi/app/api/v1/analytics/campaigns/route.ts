import { api, params } from '@/lib/api';
import { q } from '@/lib/db';
import { funnel, conversions, bySource, byRole } from '@/lib/metrics';
export const dynamic = 'force-dynamic';
export const GET = api('analytics.read', async (req) => {
  const mode = (params(req).mode as any) || 'live';
  const camps = await q(`SELECT id, code, name, country, price_usd::float, target_enquiries, target_applications, target_enrolments, target_revenue::float FROM campaigns ORDER BY created_at`);
  return { data: mode, campaigns: await Promise.all(camps.map(async (c) => { const f = await funnel(c.id, mode); return { ...c, funnel: f, conversions: conversions(f), sources: await bySource(c.id, mode), backgrounds: await byRole(c.id, mode) }; })) };
});
