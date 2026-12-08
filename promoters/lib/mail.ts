import 'server-only';
// Sends programme emails through whichever free provider is configured:
//   SMTP (e.g. Gmail / Google Workspace app password): SMTP_USER + SMTP_PASS (+ SMTP_HOST, SMTP_PORT, MAIL_FROM)
//   Resend: RESEND_API_KEY + MAIL_FROM (a sender on a verified domain)
// With neither set, nothing is sent and the caller is told so (never pretends an email went out).
export const mailConfigured = () => !!((process.env.SMTP_USER && process.env.SMTP_PASS) || process.env.RESEND_API_KEY);
export async function sendMail(to: string, subject: string, text: string): Promise<{ sent: boolean; reason?: string }> {
  if (!to) return { sent: false, reason: 'no address' };
  const from = process.env.MAIL_FROM || process.env.SMTP_USER || 'Digital Valley <no-reply@digitalvalley.space>';
  try {
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      const nodemailer = await import('nodemailer');
      const t = nodemailer.createTransport({ host: process.env.SMTP_HOST || 'smtp.gmail.com', port: Number(process.env.SMTP_PORT || 465), secure: Number(process.env.SMTP_PORT || 465) === 465, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
      await t.sendMail({ from, to, subject, text });
      return { sent: true };
    }
    if (process.env.RESEND_API_KEY) {
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify({ from, to, subject, text }), signal: AbortSignal.timeout(10000) });
      return r.ok ? { sent: true } : { sent: false, reason: `provider ${r.status}` };
    }
    return { sent: false, reason: 'email not configured' };
  } catch (e: any) { return { sent: false, reason: e.message }; }
}
