import { api, body } from '@/lib/api';
import { moveStage } from '@/lib/godi';
export const dynamic = 'force-dynamic';
export const POST = api<{ id: string }>('prospects.write', async (req, u, { id }) => { const b = await body(req); await moveStage(id, b.stage, b.reason, u.id); return { ok: true, stage: b.stage }; });
