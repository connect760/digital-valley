import { currentUser } from '@/lib/auth';
import { q, audit } from '@/lib/db';
export const dynamic = 'force-dynamic';
const COLS = ['ref', 'created_at', 'status', 'country', 'full_name', 'date_of_birth', 'phone', 'email', 'district', 'school_or_status', 'motivation', 'heard_from', 'consent_type', 'guardian_name', 'guardian_phone', 'guardian_consent', 'accepted_terms', 'accepted_safeguarding', 'data_consent', 'legal_version', 'reviewer_note', 'reviewer', 'reviewed_at', 'promoter_code'];
const cell = (v: unknown) => { let s = v == null ? '' : v instanceof Date ? v.toISOString() : String(v); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
// Managers and administrators: download every sign-up (logged in the audit trail).
export async function GET() {
  const u = await currentUser();
  if (!u || !['manager', 'admin'].includes(u.role)) return new Response('Forbidden', { status: 403 });
  const rows = await q(`SELECT a.*, r.full_name reviewer, p.code promoter_code FROM promoter_applications a LEFT JOIN users r ON r.id=a.reviewed_by LEFT JOIN promoters p ON p.id=a.promoter_id ORDER BY a.created_at DESC`);
  await audit(u.id, 'recruitment.export', 'promoter_application', undefined, { rows: rows.length });
  const csv = [COLS.join(','), ...rows.map((r: any) => COLS.map((c) => cell(r[c])).join(','))].join('\r\n') + '\r\n';
  return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="promoter-sign-ups-${new Date().toISOString().slice(0, 10)}.csv"`, 'cache-control': 'no-store' } });
}
