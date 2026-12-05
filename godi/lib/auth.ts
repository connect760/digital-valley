import 'server-only';
import crypto from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { one, q } from './db';
import { verifyPassword } from './password.mjs';

export type SessionUser = { id: string; email: string; full_name: string; role: string; organization_id: string; permissions: string[]; mustChangePassword: boolean; via: 'session' | 'token' };
const COOKIE = 'godi_session';
export const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
const attempts = new Map<string, { n: number; until: number }>();

export async function login(email: string, password: string): Promise<'ok' | 'locked' | 'change_password' | null> {
  const key = email.trim().toLowerCase();
  const a = attempts.get(key);
  if (a && a.until > Date.now() && a.n >= 5) return 'locked';
  const u = await one(`SELECT id, password_hash, is_active, must_change_password FROM users WHERE email = $1`, [key]);
  if (!u || !u.is_active || !verifyPassword(password, u.password_hash)) {
    attempts.set(key, { n: (a && a.until > Date.now() ? a.n : 0) + 1, until: Date.now() + 15 * 60_000 });
    await q(`INSERT INTO audit_logs(action, entity, detail) VALUES ('auth.login_failed','user',$1)`, [JSON.stringify({ email: key })]);
    return null;
  }
  attempts.delete(key);
  const token = crypto.randomBytes(32).toString('base64url');
  await q(`INSERT INTO sessions(token_hash, user_id, expires_at) VALUES ($1,$2, now() + interval '12 hours')`, [sha(token), u.id]);
  await q(`UPDATE users SET last_login_at = now() WHERE id = $1`, [u.id]);
  await q(`INSERT INTO audit_logs(actor_user_id, action, entity, entity_id) VALUES ($1,'auth.login','user',$2)`, [u.id, u.id]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 12 * 3600 });
  return u.must_change_password ? 'change_password' : 'ok';
}
export async function logout() {
  const c = await cookies(); const t = c.get(COOKIE)?.value;
  if (t) await q('DELETE FROM sessions WHERE token_hash = $1', [sha(t)]);
  c.delete(COOKIE);
}
const USER_SQL = `SELECT u.id, u.email, u.full_name, u.role, u.organization_id, u.must_change_password, r.permissions FROM users u JOIN roles r ON r.code = u.role`;
export async function currentUser(): Promise<SessionUser | null> {
  const t = (await cookies()).get(COOKIE)?.value;
  if (t) {
    const u = await one(`${USER_SQL} JOIN sessions s ON s.user_id = u.id WHERE s.token_hash = $1 AND s.expires_at > now() AND u.is_active`, [sha(t)]);
    if (u) return shape(u, 'session');
  }
  const h = (await headers()).get('authorization');
  if (h?.startsWith('Bearer ')) return tokenUser(h.slice(7));
  return null;
}
export async function tokenUser(token: string) {
  const u = await one(`${USER_SQL} JOIN api_tokens t ON t.user_id = u.id WHERE t.token_hash = $1 AND t.revoked_at IS NULL AND u.is_active`.replace('r.permissions FROM', 'coalesce(t.scopes, r.permissions) permissions FROM'), [sha(token)]);
  if (!u) return null;
  await q(`UPDATE api_tokens SET last_used_at = now() WHERE token_hash = $1`, [sha(token)]);
  return shape(u, 'token');
}
function shape(u: any, via: 'session' | 'token'): SessionUser {
  return { id: u.id, email: u.email, full_name: u.full_name, role: u.role, organization_id: u.organization_id, permissions: u.permissions, mustChangePassword: !!u.must_change_password, via };
}
export const can = (u: SessionUser | null, perm: string) => !!u && (u.permissions.includes('*') || u.permissions.includes(perm));
export async function requireUser(perm?: string) {
  const u = await currentUser();
  if (!u) redirect('/login');
  if (u.mustChangePassword) redirect('/account');
  if (perm && !can(u, perm)) redirect('/dashboard?denied=1');
  return u;
}
export function mask(email?: string | null) {
  if (!email) return '';
  const [a, d] = email.split('@'); return `${a.slice(0, 1)}•••@${d}`;
}
