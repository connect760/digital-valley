import { api, body } from '@/lib/api';
import { rescore, adjustScore } from '@/lib/godi';
export const dynamic = 'force-dynamic';
// Empty body: recalculate. {component, value, reason}: audited human adjustment.
export const POST = api<{ id: string }>('prospects.read', async (req, u, { id }) => {
  const b = await body(req);
  if (b.component) { if (!u.permissions.includes('*') && !u.permissions.includes('evidence.review')) return Response.json({ error: 'forbidden' }, { status: 403 }); return adjustScore(id, b.component, Number(b.value), b.reason, u.id); }
  return rescore(id, u.id);
});
