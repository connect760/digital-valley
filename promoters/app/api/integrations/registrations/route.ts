import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { ingestRegistration } from '@/lib/enrolment';

// Webhook for the official Academy registration platform.
// Header: X-DV-Signature: sha256=<hex HMAC-SHA256 of the raw body using ACADEMY_WEBHOOK_SECRET>
export async function POST(req: Request) {
  const secret = process.env.ACADEMY_WEBHOOK_SECRET;
  if (!secret || secret === 'change-me') return NextResponse.json({ error: 'Integration not configured' }, { status: 503 });
  const raw = await req.text();
  const sig = req.headers.get('x-dv-signature') ?? '';
  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(raw).digest('hex');
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  let body: any; try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }
  const r = await ingestRegistration({
    registration_ref: String(body.registration_ref ?? '').slice(0, 80), promoter_code: body.promoter_code ? String(body.promoter_code).slice(0, 20) : undefined,
    student_name: String(body.student_name ?? '').slice(0, 120), student_grade: body.student_grade ? String(body.student_grade).slice(0, 30) : undefined,
    guardian_phone: body.guardian_phone ? String(body.guardian_phone).slice(0, 30) : undefined,
    status: ['submitted', 'verified', 'rejected'].includes(body.status) ? body.status : 'submitted',
  }, 'academy_api');
  return NextResponse.json(r, { status: r.ok ? 200 : 400 });
}
