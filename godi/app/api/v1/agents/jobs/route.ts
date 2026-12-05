import { api, params } from '@/lib/api';
import { q } from '@/lib/db';
export const dynamic = 'force-dynamic';
export const GET = api('analytics.read', async (req) => {
  const p = params(req); const per = Math.min(100, Number(p.per) || 25), page = Math.max(1, Number(p.page) || 1);
  return { data: await q(`SELECT id, agent, status, trigger, output, error, created_at, finished_at FROM agent_jobs ${p.agent ? 'WHERE agent=$1' : ''} ORDER BY created_at DESC LIMIT ${per} OFFSET ${(page - 1) * per}`, p.agent ? [p.agent] : []), page, per_page: per };
});
