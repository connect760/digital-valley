import 'server-only';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { one, q } from './db';
import { verifyPassword } from './password.mjs';

export type Role = 'applicant' | 'promoter' | 'supervisor' | 'manager' | 'verifier' | 'safeguarding_lead' | 'admin';
export type AgeCategory = 'junior' | 'promoter';
export type SessionUser = {
  id: string; email: string; full_name: string; role: Role; locale: 'en' | 'rw' | 'fr';
  promoter?: { id: string; code: string; age: number; category: AgeCategory; team_id: string | null; team_name: string | null; guardianConsent: boolean; canSell: boolean };
  supervisorId?: string;
  mustChangePassword?: boolean;
};
const COOKIE = 'dv_session';
const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

export function ageOn(dob: string | Date, at = new Date()) {
  const d = new Date(dob); let a = at.getUTCFullYear() - d.getUTCFullYear();
  const m = at.getUTCMonth() - d.getUTCMonth();
  if (m < 0 || (m === 0 && at.getUTCDate() < d.getUTCDate())) a--;
  return a;
}
export const categoryFor = (age: number): AgeCategory => (age < 18 ? 'junior' : 'promoter');

// Simple in-memory login throttle (per process). Use Redis in multi-instance deployments.
const attempts = new Map<string, { n: number; until: number }>();
export async function login(identifier: string, password: string): Promise<'locked' | 'promoter' | 'applicant' | 'staff' | 'change_password' | null> {
  const key = identifier.trim().toLowerCase();
  // Applicants and promoters can also sign in with the phone number they applied with.
  // Matched on the last nine digits, so a local number (078…) and the international form (+250 78…) both work in every country.
  const phone = /^[+\d\s()-]{9,}$/.test(key) ? key.replace(/\D/g, '').slice(-9) : '';
  const a = attempts.get(key);
  if (a && a.until > Date.now() && a.n >= 5) return 'locked';
  const u = await one(`SELECT u.id, u.role, u.password_hash, u.is_active, u.must_change_password, p.id pid FROM users u LEFT JOIN promoters p ON p.user_id = u.id
    WHERE lower(u.email) = $1 OR lower(p.code) = $1 OR (length($2) = 9 AND u.id IN (SELECT user_id FROM promoter_applications WHERE right(phone_normalized, 9) = $2 AND user_id IS NOT NULL))
    ORDER BY (lower(u.email) = $1) DESC LIMIT 1`, [key, phone]);
  if (!u || !u.is_active || !verifyPassword(password, u.password_hash)) {
    const n = (a && a.until > Date.now() ? a.n : 0) + 1;
    attempts.set(key, { n, until: Date.now() + 15 * 60_000 });
    await q(`INSERT INTO audit_logs(action, entity, detail) VALUES ('auth.login_failed','user',$1)`, [JSON.stringify({ identifier: key })]);
    return null;
  }
  attempts.delete(key);
  const token = crypto.randomBytes(32).toString('base64url');
  await q(`INSERT INTO sessions(token_hash, user_id, expires_at) VALUES ($1,$2, now() + interval '12 hours')`, [sha(token), u.id]);
  await q(`UPDATE users SET last_login_at = now() WHERE id = $1`, [u.id]);
  await q(`INSERT INTO audit_logs(actor_user_id, action, entity, entity_id) VALUES ($1,'auth.login','user',$2)`, [u.id, u.id]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 12 * 3600 });
  if (u.must_change_password) return 'change_password';
  return u.pid ? 'promoter' : u.role === 'applicant' ? 'applicant' : 'staff';
}
export async function logout() {
  const c = await cookies(); const t = c.get(COOKIE)?.value;
  if (t) await q('DELETE FROM sessions WHERE token_hash = $1', [sha(t)]);
  c.delete(COOKIE);
}
export async function currentUser(): Promise<SessionUser | null> {
  const t = (await cookies()).get(COOKIE)?.value; if (!t) return null;
  const u = await one(`SELECT u.id, u.email, u.full_name, u.role, u.locale, u.must_change_password, p.id pid, p.code, p.date_of_birth, pp.guardian_consent, tm.team_id, pt.name team_name, s.id sup_id
    FROM sessions se JOIN users u ON u.id = se.user_id
    LEFT JOIN promoters p ON p.user_id = u.id LEFT JOIN promoter_profiles pp ON pp.promoter_id = p.id LEFT JOIN team_members tm ON tm.promoter_id = p.id LEFT JOIN promoter_teams pt ON pt.id = tm.team_id
    LEFT JOIN supervisors s ON s.user_id = u.id
    WHERE se.token_hash = $1 AND se.expires_at > now() AND u.is_active`, [sha(t)]);
  if (!u) return null;
  const su: SessionUser = { id: u.id, email: u.email, full_name: u.full_name, role: u.role, locale: u.locale === 'fr' ? 'fr' : 'en', mustChangePassword: !!u.must_change_password };
  if (u.pid) { const age = ageOn(u.date_of_birth); const category = categoryFor(age); su.promoter = { id: u.pid, code: u.code, age, category, team_id: u.team_id, team_name: u.team_name, guardianConsent: !!u.guardian_consent, canSell: maySell(category, !!u.guardian_consent) }; }
  if (u.sup_id) su.supervisorId = u.sup_id;
  return su;
}
export async function requireUser() { const u = await currentUser(); if (!u) redirect('/login'); if (u.mustChangePassword) redirect('/account'); return u; }
export async function requirePromoter() {
  const u = await requireUser(); if (!u.promoter) redirect(u.role === 'applicant' ? '/application' : '/manager'); return u as SessionUser & { promoter: NonNullable<SessionUser['promoter']> };
}
export const MANAGEMENT_ROLES: Role[] = ['supervisor', 'manager', 'verifier', 'safeguarding_lead', 'admin'];
export async function requireRole(roles: Role[]) {
  const u = await requireUser(); if (!roles.includes(u.role)) redirect(u.promoter ? '/dashboard' : u.role === 'applicant' ? '/application' : '/login'); return u;
}

// Age-based permission matrix (spec §10). Enforced server-side in every action.
export function can(u: SessionUser, perm: 'view_lead_contacts' | 'create_lead' | 'external_outreach' | 'manage_campaign' | 'sales_target' | 'register_assist') {
  if (!u.promoter) return MANAGEMENT_ROLES.includes(u.role);
  return u.promoter.canSell;
}
// Ages 18-20 sell. Ages 16-17 sell only when the programme allows it (JUNIOR_SALES_ENABLED, default on)
// AND consent from a parent/guardian or referring community leader is on file; otherwise they stay learning-only.
export function maySell(category: AgeCategory, guardianConsent: boolean) {
  if (category === 'promoter') return true;
  return process.env.JUNIOR_SALES_ENABLED !== 'false' && guardianConsent;
}
