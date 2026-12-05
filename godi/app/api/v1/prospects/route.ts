import { api, body, params } from '@/lib/api';
import { register } from '@/lib/register';
import { createProspect, GodiError } from '@/lib/godi';
import { can, mask } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export const GET = api(null, async (req, u) => {
  if (!can(u, 'prospects.read') && !can(u, 'prospects.read_masked')) return Response.json({ error: 'forbidden' }, { status: 403 });
  const p = params(req);
  const r = await register({ ...p, page: Number(p.page) || 1, per: Number(p.per) || 50, mode: (p.mode as any) || 'live' });
  return { data: can(u, 'prospects.read') ? r.rows : r.rows.map((x) => ({ ...x, email: mask(x.email), phone: null })), page: r.page, per_page: r.per, total: r.total };
});
export const POST = api('prospects.write', async (req, u) => {
  const b = await body(req);
  if (!b.evidence?.excerpt) throw new GodiError('evidence.excerpt is required: every prospect needs a source and evidence');
  const r = await createProspect({ ...b, enquiry: undefined, is_demo: !!b.is_demo }, u.id, u.via === 'token' ? 'api' : undefined);
  return Response.json({ data: r }, { status: r.merged ? 200 : 201 });
});
