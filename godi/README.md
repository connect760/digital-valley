# GODI 2.0 — Global Opportunity Discovery Intelligence

Evidence-first lead discovery, qualification and admissions system for **Global Institute of People (GIP)**.
First deployment: campaign **GODI-UAE-GIP-001**, the *AI Architect & Strategic Advisor Certification* (USD 400) for individual learners in the UAE.

Live (after deploy): `https://www.digitalvalley.space/godi` · Landing page: `/godi/ai-architect` · API: `/godi/api/v1` (OpenAPI at `/godi/api/v1/openapi.json`)

> GODI never fabricates people, enquiries or results. Demo records are fictional, end in "(DEMO)", use `@example.com`, and are excluded from live figures.

## What it does

| Area | What works |
|---|---|
| Acquisition | Landing page with apply form (separate enquiry/marketing consent, wording version, timestamp, source), AI admissions advisor (identifies as AI, approved facts only), referral codes, enquiry API for the GIP website and voice agent |
| Discovery (DDE) | 11 UAE sources with connector status, permission basis, rate limit, freshness, errors, the exact action needed, and actual cost |
| Signals (SIE) | Extracts 12 learning-intent signal types, quoting the person's words; inferred signals stored separately as *model interpretation* |
| Verification (EVE) | Approve / reject / need more / duplicate / outdated / permission unavailable; review queue; duplicate merge on email/phone |
| Scoring (PSS) | `PSS = 0.25B + 0.25I + 0.20E + 0.15F + 0.15R`, each component with reasoning and cited evidence; audited human adjustments; DB constraint: non-zero needs evidence |
| Admissions (BCL) | 12-stage lifecycle with rule-checked transitions, applications, payment requests, confirmations (manual with reference, or signed webhook), enrolment with student ID; **DB triggers stop "enrolled" without confirmed payment or authorisation** |
| Agents | 8 agents (market research, signal extraction, classification, evidence review, prioritisation, admissions drafts, analytics, feedback with Wilson intervals), daily cron, pause/resume, logs; human approval for every outbound message |
| Dashboard | Overview river (discovery → paid), live stage board, pipeline board, register with filters, profile with evidence timeline and score maths, admissions, sources, agents, analytics, campaigns, import/export, audit, settings |
| Governance | Roles (admin, admissions manager, reviewer, analyst), scoped API tokens, audit log, retention purge, erase workflow, privacy notice |

## Run locally

```bash
cp .env.example .env.local        # set DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD
npm install
npm run db:migrate                # creates tables, roles, UAE campaign, sources, first admin
npm run dev                       # http://localhost:3001/godi
```
Or with Docker: `docker compose up --build` → http://localhost:3001/godi (admin@example.com / change-me-now-2026).

Load fictional data: **Settings → Load demo dataset**, then switch the dashboard to **Demo data**.

## Tests

```bash
npm test                          # 14 unit tests: PSS maths, bands, evidence rules, consent, transitions, CSV, signals, advisor guard
npm run build && npm start        # with PAYMENT_WEBHOOK_SECRET=testsecret
npm run test:e2e                  # 16 end-to-end acceptance tests (Playwright) — the brief's criteria 1–16
```

## Stack and decisions

Next.js 16 (App Router, server actions, route handlers) + TypeScript + Tailwind 4 + PostgreSQL (`pg`), one service (modular monolith).
The brief suggested FastAPI + Redis + Celery; for a zero-cost MVP that runs on the existing Digital Valley Vercel project these are replaced by:
Postgres as the job queue (`agent_jobs`) + Vercel Cron (daily) — no Redis needed until volumes demand it. See `docs/WHITE-PAPER` (published separately) for the full rationale.

## Deployment (production)

* Hosting: the `digital-valley` Vercel project, service `godi` (see root `vercel.json`), path `/godi`, cron `/godi/api/cron` daily 02:00 UTC.
* Database: Supabase project `gpvobpwqqyvnpunbokvd`, private schema `godi`, owned by role `godi_app` (no access to other schemas; RLS on, no grants to `anon`/`authenticated`).
* Connection: the app proves it is the production `digital-valley` Vercel deployment with Vercel's signed OIDC token to the Supabase function `godi-db-config` (source in `supabase/functions/`), which returns the `godi_app` login from Vault. Alternatives: `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (rpc `godi_db_config`) or `GODI_DB_PASSWORD`.
* On first request the app applies migrations and live setup itself.

Recommended Vercel environment variables (Project → Settings → Environment Variables):
`CRON_SECRET` (random), `PAYMENT_WEBHOOK_SECRET` (shared with the payment provider adapter). Optional: `GODI_LLM=on` (paid wording via the existing `ANTHROPIC_API_KEY`), `SEARCH_API_KEY`.

## Live-data activation (the point where real leads begin)

1. Sign in with the one-time admin login and set your own password.
2. Settings → contact details; publish the approved curriculum outline (the page says "on request" until then).
3. Share `https://www.digitalvalley.space/godi/ai-architect` (add `?ref=CODE` for partners) — **this is the first genuine acquisition channel**.
4. Point the GIP website "Apply" button at the landing page, or post its form to `POST /godi/api/v1/enquiries` with an *enquiries-only* token.
5. Partner/event lists: import only with documented consent (CSV template on Import page).
6. Payments: create a provider payment page; connect its webhook through a small adapter that signs `X-GODI-Signature` (see `app/api/v1/payments/webhook`). Until then confirm payments manually with the transaction reference.
7. Record actual costs per source so cost-per-enrolment is real.

## Documents

`docs/SECURITY-PRIVACY.md` · `docs/PILOT-PLAN.md` · `docs/API.md`
