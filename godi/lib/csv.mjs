// CSV parsing, validation and export helpers (RFC 4180, no dependencies).
export function parseCSV(text) {
  const rows = []; let row = [], field = '', q = false;
  const s = String(text).replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) {
      if (ch === '"') { if (s[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; row.push(field); rows.push(row); row = []; field = ''; }
    else field += ch;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const clean = rows.filter((r) => r.some((c) => c.trim() !== ''));
  if (!clean.length) return { headers: [], records: [] };
  const headers = clean[0].map((h) => h.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
  return { headers, records: clean.slice(1).map((r) => Object.fromEntries(headers.map((h, i) => [h, (r[i] ?? '').trim()]))) };
}
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const YES = /^(y|yes|true|1|granted|opt[- ]?in|agreed?)$/i;
export const REQUIRED_COLUMNS = ['full_name', 'email', 'consent_enquiry'];
export const TEMPLATE_COLUMNS = ['full_name', 'email', 'phone', 'country', 'city', 'professional_role', 'ai_experience', 'learning_objective',
  'reason_for_interest', 'evidence', 'source_url', 'observed_at', 'consent_enquiry', 'consent_marketing', 'consent_wording', 'consent_captured_at'];

/**
 * Validates rows of an authorised event/partner/referral list.
 * existing: { emails:Set, phones:Set } already in the database. Returns per-row outcome: import | flag | duplicate | reject.
 * Rows without a documented enquiry-processing consent are FLAGGED and never imported automatically.
 */
export function validateImport(parsed, existing = { emails: new Set(), phones: new Set() }) {
  const missing = REQUIRED_COLUMNS.filter((c) => !parsed.headers.includes(c));
  if (missing.length) return { ok: false, error: `Missing required column(s): ${missing.join(', ')}`, rows: [] };
  const seenE = new Set(), seenP = new Set();
  const rows = parsed.records.map((r, i) => {
    const line = i + 2; const problems = [];
    if (!r.full_name) problems.push('full_name missing');
    const email = (r.email || '').toLowerCase();
    if (!email) problems.push('email missing'); else if (!EMAIL_RE.test(email)) problems.push('invalid email');
    if (problems.length) return { line, outcome: 'reject', problems, record: r };
    const phone = (r.phone || '').replace(/[^0-9]/g, '');
    if (existing.emails.has(email) || (phone && existing.phones.has(phone))) return { line, outcome: 'duplicate', problems: ['already in GODI'], record: r };
    if (seenE.has(email) || (phone && seenP.has(phone))) return { line, outcome: 'duplicate', problems: ['repeated in this file'], record: r };
    seenE.add(email); if (phone) seenP.add(phone);
    if (!YES.test(r.consent_enquiry || '')) return { line, outcome: 'flag', problems: ['no documented consent: not imported'], record: r };
    if (!r.consent_wording) return { line, outcome: 'flag', problems: ['consent wording not supplied: not imported'], record: r };
    const exp = (r.ai_experience || '').toLowerCase();
    if (exp && !['none', 'beginner', 'intermediate', 'advanced'].includes(exp)) problems.push(`ai_experience "${r.ai_experience}" ignored`);
    return { line, outcome: 'import', problems, record: { ...r, email, marketing: YES.test(r.consent_marketing || '') } };
  });
  return { ok: true, rows, summary: count(rows) };
}
function count(rows) {
  const c = { total: rows.length, import: 0, flag: 0, duplicate: 0, reject: 0 };
  for (const r of rows) c[r.outcome]++;
  return c;
}
const esc = (v) => { const s = v == null ? '' : v instanceof Date ? v.toISOString() : String(v); return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""')}"` : s; };
export function toCSV(headers, rows) {
  return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\r\n') + '\r\n';
}
