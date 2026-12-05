import { api, body } from '@/lib/api';
import { q, one, audit } from '@/lib/db';
import { GodiError } from '@/lib/godi';
export const dynamic = 'force-dynamic';
export const GET = api('analytics.read', async () => ({ data: await q(`SELECT * FROM campaigns ORDER BY created_at`) }));
export const POST = api('campaigns.write', async (req, u) => {
  const b = await body(req);
  for (const k of ['code', 'name', 'country', 'audience', 'programme']) if (!b[k]) throw new GodiError(`${k} is required`);
  if (!/^[A-Z0-9-]{4,40}$/.test(b.code)) throw new GodiError('code: 4–40 capital letters, numbers or dashes');
  const price = Number(b.price_usd ?? 400); if (!(price >= 0)) throw new GodiError('price_usd must be ≥ 0');
  const t = (k: string) => Math.max(0, Math.round(Number(b[k]) || 0));
  const r = await one(`INSERT INTO campaigns(organization_id, code, name, country, audience, programme, price_usd, target_discovered, target_enquiries, target_qualified, target_applications, target_enrolments, target_revenue, created_by)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`, [u.organization_id, b.code, b.name, b.country, b.audience, b.programme, price, t('target_discovered'), t('target_enquiries'), t('target_qualified'), t('target_applications'), t('target_enrolments'), t('target_enrolments') * price, u.id])
    .catch((e) => { throw new GodiError(/unique/.test(e.message) ? 'code already exists' : e.message, 409); });
  await audit(u.id, 'campaign.created', 'campaign', r!.id, { code: b.code, via: 'api' });
  return Response.json({ data: r }, { status: 201 });
});
