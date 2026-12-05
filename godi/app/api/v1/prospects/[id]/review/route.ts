import { api, body } from '@/lib/api';
import { review } from '@/lib/godi';
export const dynamic = 'force-dynamic';
export const POST = api<{ id: string }>('evidence.review', async (req, u, { id }) => { const b = await body(req); await review(id, b.decision, b.note, u.id, { signal_id: b.signal_id, evidence_id: b.evidence_id }); return { ok: true }; });
