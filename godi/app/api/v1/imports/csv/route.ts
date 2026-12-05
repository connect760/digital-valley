import { api } from '@/lib/api';
import { importCSV, defaultCampaign, GodiError } from '@/lib/godi';
export const dynamic = 'force-dynamic';
// multipart/form-data: file, source_id, campaign_id?, commit=true|false   — or text/csv body with ?source_id=&commit=
export const POST = api('imports.run', async (req, u) => {
  const url = new URL(req.url);
  let text: string, name: string, source: string, campaign: string | null, commit: boolean;
  if ((req.headers.get('content-type') || '').includes('multipart/form-data')) {
    const f = await req.formData(); const file = f.get('file') as File | null;
    if (!file) throw new GodiError('file is required');
    text = await file.text(); name = file.name; source = String(f.get('source_id') || ''); campaign = (f.get('campaign_id') as string) || null; commit = f.get('commit') === 'true';
  } else { text = await req.text(); name = url.searchParams.get('filename') || 'api-upload.csv'; source = url.searchParams.get('source_id') || ''; campaign = url.searchParams.get('campaign_id'); commit = url.searchParams.get('commit') === 'true'; }
  if (!source) throw new GodiError('source_id is required');
  return importCSV(text, name, source, campaign || (await defaultCampaign()).id, u.id, commit);
});
