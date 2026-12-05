import { q } from './db';
export const normPhone = (p: string) => { let d = p.replace(/\D/g, ''); if (d.startsWith('0') && d.length === 10) d = '250' + d.slice(1); return d; };
export async function findDuplicates(phone: string, email: string, excludeId?: string) {
  const p = phone ? normPhone(phone) : null; const e = email ? email.toLowerCase() : null;
  if (!p && !e) return [];
  return q(`SELECT id, ref, assigned_promoter_id FROM leads WHERE ((phone_normalized = $1::text AND $1::text IS NOT NULL) OR (email_normalized = $2::text AND $2::text IS NOT NULL)) AND ($3::uuid IS NULL OR id <> $3::uuid)`, [p, e, excludeId ?? null]);
}
