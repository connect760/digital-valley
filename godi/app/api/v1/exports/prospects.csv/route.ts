import { api, params } from '@/lib/api';
import { register } from '@/lib/register';
import { audit } from '@/lib/db';
import { toCSV } from '@/lib/csv.mjs';
export const dynamic = 'force-dynamic';
const COLS = ['ref', 'full_name', 'email', 'phone', 'country', 'city', 'professional_role', 'role_category', 'ai_experience', 'stage', 'pss', 'band', 'source', 'evidence_n', 'consent_enquiry', 'consent_marketing', 'owner', 'created_at', 'last_interaction_at', 'follow_up_at', 'is_demo'];
export const GET = api('exports.run', async (req, u) => {
  const p = params(req);
  const all: any[] = []; let page = 1;
  for (;;) { const r = await register({ ...p, mode: (p.mode as any) || 'live', page, per: 200 }); all.push(...r.rows); if (all.length >= r.total || !r.rows.length) break; page++; }
  await audit(u.id, 'export.prospects', 'export', null as any, { rows: all.length, filters: p });
  return new Response(toCSV(COLS, all), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="godi-prospects-${new Date().toISOString().slice(0, 10)}.csv"`, 'cache-control': 'no-store' } });
});
