import { api, body } from '@/lib/api';
import { recordConsent, GodiError } from '@/lib/godi';
export const dynamic = 'force-dynamic';
export const POST = api<{ id: string }>('prospects.write', async (req, u, { id }) => {
  const b = await body(req);
  if (!['enquiry_processing', 'marketing'].includes(b.purpose)) throw new GodiError('purpose must be enquiry_processing or marketing');
  if (typeof b.granted !== 'boolean') throw new GodiError('granted must be true or false');
  await recordConsent(id, b.purpose, b.granted, b.wording, b.method, u.id); return { ok: true };
});
