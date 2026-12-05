import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { one, q, setting, audit } from '@/lib/db';
import { confirmPayment, enrol } from '@/lib/godi';
export const dynamic = 'force-dynamic';
// Signed payment notification from a provider (directly, or via a small adapter for Stripe/Telr/Network International).
// Header X-GODI-Signature: sha256=<hex HMAC-SHA256(raw body, PAYMENT_WEBHOOK_SECRET)>
// Body: { "event": "payment.succeeded", "application_ref": "APP-101", "amount": 400, "currency": "USD", "reference": "pi_123", "provider": "stripe" }
export async function POST(req: Request) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  const raw = await req.text();
  const sig = (req.headers.get('x-godi-signature') || '').replace(/^sha256=/, '');
  const expect = crypto.createHmac('sha256', secret).update(raw).digest('hex');
  if (sig.length !== expect.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return NextResponse.json({ error: 'bad_signature' }, { status: 401 });
  let b: any; try { b = JSON.parse(raw); } catch { return NextResponse.json({ error: 'bad_json' }, { status: 400 }); }
  if (b.event !== 'payment.succeeded') return NextResponse.json({ ok: true, ignored: b.event });
  if (!b.application_ref || !b.reference || !b.provider) return NextResponse.json({ error: 'application_ref, reference and provider are required' }, { status: 422 });
  const app = await one(`SELECT a.*, c.price_usd FROM applications a JOIN campaigns c ON c.id=a.campaign_id WHERE a.ref=$1`, [b.application_ref]);
  if (!app) return NextResponse.json({ error: 'unknown application' }, { status: 404 });
  if (String(b.currency || 'USD').toUpperCase() !== 'USD' || Math.abs(Number(b.amount) - Number(app.price_usd)) > 0.009) {
    await audit(null, 'payment.mismatch', 'prospect', app.prospect_id, b, undefined, `provider:${b.provider}`);
    return NextResponse.json({ error: 'amount or currency does not match the tuition; held for human review' }, { status: 409 });
  }
  const done = await one(`SELECT * FROM payments WHERE provider=$1 AND external_reference=$2`, [b.provider, b.reference]);
  if (done) return NextResponse.json({ ok: true, duplicate: true });
  let pay = await one(`SELECT * FROM payments WHERE application_id=$1 AND status='pending' ORDER BY created_at DESC LIMIT 1`, [app.id]);
  if (!pay) pay = await one(`INSERT INTO payments(prospect_id, application_id, amount, currency, status) VALUES ($1,$2,$3,'USD','pending') RETURNING *`, [app.prospect_id, app.id, app.price_usd]);
  await confirmPayment(pay!.id, b.reference, null, { provider: b.provider, verified: true, method: b.method });
  const auto = await setting('auto_enrol_on_verified_payment');
  let student: string | null = null;
  if (auto !== false) {
    const cons = await one(`SELECT granted AND withdrawn_at IS NULL ok FROM consent_records WHERE prospect_id=$1 AND purpose='enquiry_processing' ORDER BY captured_at DESC LIMIT 1`, [app.prospect_id]);
    if (cons?.ok) { const e = await enrol(app.prospect_id, null, { basis: 'confirmed_payment', automatic: true }); student = e.student_id; }
  }
  return NextResponse.json({ ok: true, enrolled: !!student, student_id: student });
}
