import 'server-only';
import crypto from 'node:crypto';
// Temporary passwords: 12 characters, no look-alike letters, easy to read out over the phone.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function tempPassword(len = 12) {
  const b = crypto.randomBytes(len); let s = '';
  for (let i = 0; i < len; i++) s += ALPHABET[b[i] % ALPHABET.length];
  return s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8);
}
export const STAFF_ROLES = ['supervisor', 'manager', 'verifier', 'safeguarding_lead'] as const;
export const STAFF_LABEL: Record<string, string> = { supervisor: 'Team supervisor', manager: 'Programme manager', verifier: 'Enrolment officer', safeguarding_lead: 'Safeguarding lead', admin: 'Administrator' };
