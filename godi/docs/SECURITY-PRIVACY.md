# Security & privacy checklist — GODI 2.0

Designed for UAE personal-data processing (Federal Decree-Law 45/2021, PDPL). Review the final deployment and marketing practices with qualified counsel before scaling.

| Control | Status | Where |
|---|---|---|
| Data minimisation: form collects only name, email, country, role, background, AI experience, objective, reason, contact preference | ✅ | `app/ai-architect/page.tsx` |
| Separate consents (enquiry processing vs marketing), wording text + version, timestamp, method, source, hashed IP | ✅ | `consent_records` |
| Marketing permission never inferred; outbound send blocked by DB trigger without current consent and human approval | ✅ | `godi_check_outreach()` |
| Do-not-contact honoured (trigger + scoring R = 0) | ✅ | `contact_preferences` |
| No sensitive attributes (nationality, ethnicity, religion, finances) collected or scored | ✅ | `lib/pss.mjs` |
| Enrolment only with confirmed payment or named authorisation (DB triggers) | ✅ | `godi_check_enrolment()`, `godi_check_stage()` |
| Evidence traceability: every prospect has a source; non-zero score components must cite evidence (CHECK constraint) | ✅ | `score_components` |
| AI identifies itself; answers only approved facts; claim guard blocks accreditation/job/placement claims | ✅ | `lib/advisor.mjs` |
| Access control: roles + permissions, scoped API tokens, analyst sees masked contacts | ✅ | `roles`, `api_tokens.scopes` |
| Passwords: scrypt, 12+ chars, forced change of one-time password, login throttling, httpOnly secure cookies, 12 h sessions | ✅ | `lib/auth.ts` |
| Database isolation: own schema + role, RLS on all tables, no anon/authenticated grants | ✅ | `002_lockdown.sql` |
| Encryption in transit (TLS to Vercel and Supabase), HSTS, frame/sniff/referrer headers | ✅ | `next.config.mjs` |
| Secrets only in environment variables / Supabase Vault — none in code or DB tables | ✅ | `.env.example` |
| Signed webhooks (HMAC-SHA256, timing-safe compare), idempotent on provider reference, amount check | ✅ | `payments/webhook` |
| Audit trail of logins, changes, reviews, adjustments, exports, payments, enrolments, settings | ✅ | `audit_logs` |
| Retention: sessions, agent logs 180 d, unconverted enquiries 24 months, audit 3 years, anonymous advisor chats 90 d | ✅ | `godi_purge_expired()` (daily cron) |
| Deletion/correction workflow (erase keeps anonymised financial record for students) | ✅ | Profile → Privacy |
| Export control: exports need `exports.run`, are audited, CSV formula-injection escaped | ✅ | `lib/csv.mjs` |
| Rate limiting on public form and advisor (per IP, per instance) | ⚠️ in-memory; move to a shared store at scale | `app/actions.ts` |
| Incident logging: `data_retention_events.event = 'incident'` available; process owner to be named by GIP | ⚠️ organisational | — |
| No scraping, no login/CAPTCHA bypass, community members never bulk-imported | ✅ by design | sources & import rules |
