import { api, body } from '@/lib/api';
import { recordApplication, GodiError } from '@/lib/godi';
export const dynamic = 'force-dynamic';
export const POST = api('admissions.write', async (req, u) => { const b = await body(req); if (!b.prospect_id) throw new GodiError('prospect_id is required'); return Response.json({ data: await recordApplication(b.prospect_id, u.id, b.notes) }, { status: 201 }); });
