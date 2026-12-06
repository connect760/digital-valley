# Digital Valley Academy · Promoter Operating System (MVP)

Mobile-first web app for the **Rwanda Female Digital Promoter Programme**: 50 promoters in 10 teams, guided by the
**Digital Valley AI Chief Sales Officer (AI-CSO)**. Served under the base path `/promoters`
(target: `https://www.digitalvalley.space/promoters`). **Not deployed yet.**

> All seeded data is demonstration data (names end in "(Demo)", rows have `is_demo = true`, a banner shows on every page).

## What works today

| Area | Status |
|---|---|
| Auth | Email or promoter-code login, scrypt password hashes, 12h httpOnly session cookie, login throttling, server-side role checks on every page and action |
| Roles | promoter, supervisor, manager, verifier (enrolment officer), safeguarding_lead, admin |
| Age governance | Age computed from date of birth. 16–17 = **Junior Digital Trainee**: no sales quota, learning mission, masked contact details, cannot add leads, AI refuses sales outreach and redirects to training. 18–20 = **Digital Academy Promoter** |
| Teams | 10 teams of 5 (DB trigger enforces max 5), supervisor per team, team page shows collective progress only (no individual ranking) |
| Promoter dashboard | Monthly mission ring (0/3…3/3), next best step, tasks, follow-ups, training |
| AI-CSO | Private chat per promoter, intent detection (EN + some Kinyarwanda), reads real performance/leads, **creates real tasks and saved action plans**, drafts WhatsApp/Facebook/Instagram/presentation content, coaching records, safety escalation (112 / Isange 3029 / report form). Never invents leads, never claims to contact anyone, never marks sales verified |
| CRM | All lead fields from the spec, 10 stages, consent required + consent records, **duplicate detection** (normalised phone / email, across all promoters), activity log, visibility limited to own + team-shared leads. Promoters cannot set "Documents verified" or "Enrolled" |
| Training | 12 modules with lessons and quizzes, progress tracking, retry, completion closes training tasks |
| Campaigns | 9 channel templates generated only from verified Academy facts (`lib/academy-facts.mjs`), every campaign goes to approval, any budget needs a **programme manager** (not a supervisor) |
| Enrolments | Signed webhook `POST /promoters/api/integrations/registrations` (HMAC-SHA256, `X-DV-Signature`), duplicate checks, links promoter + lead, enrolment officer verifies or rejects, only then the promoter counter and the institutional 150 target update. Demo simulator for testing |
| Management | Command centre (all KPIs in spec §4/§13), teams, enrolments, analytics (funnel, channels, sources, training, monthly trend, audit log), AI-CSO reports (daily summary, weekly report + "run weekly assessment", monthly report, coaching interventions) |
| Safeguarding | Private report form for promoters, restricted case view for safeguarding lead/admin only (managers get a count), every view audit-logged |
| Audit | Logins, failed logins, lead changes, duplicates blocked, approvals, verifications, safeguarding actions |
| Retention | `purge_expired_records()` deletes expired sessions, AI conversations after 365 days, read notifications after 90 days, audit logs after 3 years |
| Languages | English + Kinyarwanda UI toggle (draft Kinyarwanda, **needs native review**) |

## AI engine and cost

The AI-CSO runs on a **built-in coaching engine (free)**: deterministic intent detection + database tools, so every
fact and action is real. If `ANTHROPIC_API_KEY` is set, Claude rewrites the reply in a more personal voice while
the same rules engine still performs every action (Claude cannot invent actions). **The Claude API is paid**, so it
is off until management approves the cost.

## Stack (and where it differs from the spec)

Next.js 16 (App Router, server actions) + TypeScript + Tailwind 4 + PostgreSQL (`pg`).
The spec suggests FastAPI + Redis + Docker + Nginx + WebSockets + OIDC SSO. For a zero-cost MVP this uses one
Next.js service talking straight to Postgres. Still to do for production: OIDC SSO with the central Digital Valley
login, Redis-backed rate limiting, background jobs (scheduled weekly assessment and retention purge), real-time updates.

## Run locally

```bash
cp .env.example .env.local          # set DATABASE_URL and ACADEMY_WEBHOOK_SECRET
npm install
npm run db:migrate
npm run db:seed                      # demo data; add -- --force to wipe and reseed
npm run build && npm start           # http://localhost:3000/promoters
npm test                             # 10 end-to-end tests (needs the app running + Playwright)
```

Demo password for every demo account: `DemoPass2026!` (promoter `DVP-001`, junior `DVP-005`, `manager@demo.digitalvalley.space`,
`supervisor1@…`, `verifier@…`, `safeguarding@…`). Change or remove before any real use.

## Webhook contract (Academy registration platform)

```
POST /promoters/api/integrations/registrations
X-DV-Signature: sha256=<hex HMAC-SHA256(raw body, ACADEMY_WEBHOOK_SECRET)>
{ "registration_ref": "REG-123", "promoter_code": "DVP-001", "student_name": "…", "student_grade": "Grade 4",
  "guardian_phone": "078…", "status": "submitted" | "verified" | "rejected" }
```
Re-sending the same `registration_ref` with `status: "verified"` confirms it.

## Free deployment path (needs your go-ahead)

Database: Supabase free tier Postgres (run `db:migrate` against its connection string).
App: any free Next.js host. Note that Vercel's free Hobby plan is for non-commercial use only, so check the terms
for a programme like this. Pointing `www.digitalvalley.space/promoters` at it is a DNS/proxy change on the main site.

## Before real promoters use it

- Legal/safeguarding review of junior-trainee rules against Rwandan labour and child-protection law
- Native Kinyarwanda review of UI and AI templates
- Management to confirm the verified Academy facts list (fees, timetable, accreditation wording)
- Replace demo accounts with real ones; connect the Academy registration platform


## Going live (free tiers)

The app is served at `https://www.digitalvalley.space/promoters` (the singular `/promoter` redirects there).
The main site (repo `connect760/digital-valley`) proxies `/promoters/*` to this app's own Vercel project, `dv-promoter`.

1. Vercel → Add New → Project → import `digital-bricks-studio`. Project name `dv-promoter`, Root Directory `promoters-app`.
2. Environment variables:
   - `DATABASE_URL`: Supabase → project digital-valley → Connect → **Session pooler** connection string (port 5432), with the database password filled in.
   - `DB_SCHEMA=promoters` (the app's tables live in their own schema, apart from the main site's tables).
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD` (10+ characters), optional `ADMIN_NAME`: the first administrator account.
   - `ACADEMY_WEBHOOK_SECRET`: any long random string, shared with the Academy platform for the enrolment webhook.
   - `ANTHROPIC_API_KEY` (optional): turns on Claude wording for the AI coach. Without it the built-in coach still works.
   - `JUNIOR_SALES_ENABLED=true`.
3. Deploy. The build (`vercel-build`) creates the tables, the 12 training modules, 10 empty teams and the administrator. No demo data.
4. Merge the main-site PR that adds the `/promoters` rewrite.
5. Sign in as the administrator → People: add supervisors, the enrolment officer and the safeguarding lead.
   Recruitment: accept applications and press **Create her account**. Each new account gets a one-time password and must set her own at first sign-in.

### Live database connection (digital-valley project)
The live site needs no database settings in Vercel. At build and at run time the app sends its Vercel OIDC identity
token to the Supabase function `promoters-db-config`, which answers only production deployments of this project with
the login for the private `promoters` schema (role `promoters_app`, password kept in Supabase Vault).
On first use the app creates its tables, the 12 training modules, 10 teams and a one-time administrator login.
