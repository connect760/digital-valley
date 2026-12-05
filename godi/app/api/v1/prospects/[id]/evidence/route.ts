import { api, body } from '@/lib/api';
import { q } from '@/lib/db';
import { addEvidence } from '@/lib/godi';
export const dynamic = 'force-dynamic';
export const GET = api<{ id: string }>('prospects.read', async (_r, _u, { id }) => ({
  evidence: await q(`SELECT e.id, e.evidence_type, e.excerpt, e.source_url, e.observed_at, e.captured_at, s.name source FROM evidence_records e JOIN sources s ON s.id=e.source_id WHERE prospect_id=$1 ORDER BY observed_at DESC`, [id]),
  signals: await q(`SELECT id, evidence_id, signal_type, origin, confidence, evidence_excerpt, observed_at, expires_at, review_status FROM prospect_signals WHERE prospect_id=$1 ORDER BY observed_at DESC`, [id]),
  reviews: await q(`SELECT decision, note, signal_id, evidence_id, created_at FROM verification_reviews WHERE prospect_id=$1 ORDER BY created_at DESC`, [id]),
}));
export const POST = api<{ id: string }>('prospects.write', async (req, u, { id }) => { const b = await body(req); return Response.json({ id: await addEvidence(id, { type: b.type, excerpt: b.excerpt, source_url: b.source_url, observed_at: b.observed_at, source_id: b.source_id }, u.id) }, { status: 201 }); });
