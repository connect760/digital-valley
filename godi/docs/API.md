# GODI API v1

Base `/godi/api/v1` · Auth: session cookie or `Authorization: Bearer <token>` (Settings → API tokens; choose *Enquiries only* for websites and voice agents) · Machine-readable spec: `GET /godi/api/v1/openapi.json`.

| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | /dashboard | analytics.read | Funnel, conversions, stage board, performance tests (`?mode=live|demo|all`) |
| GET/POST | /campaigns | analytics.read / campaigns.write | List / create campaigns |
| GET/POST | /prospects | prospects.read / prospects.write | Register with filters & pagination / add with evidence |
| GET/PATCH | /prospects/{id} | prospects.read / write | Profile incl. score breakdown / update |
| GET/POST | /prospects/{id}/evidence | read / write | Evidence, signals, reviews / add evidence |
| POST | /prospects/{id}/score | read (adjust: evidence.review) | Recalculate or `{component, value, reason}` |
| POST | /prospects/{id}/review | evidence.review | `{decision, signal_id?, evidence_id?, note}` |
| POST | /prospects/{id}/consent | prospects.write | `{purpose, granted, wording, method}` |
| POST | /prospects/{id}/stage | prospects.write | `{stage, reason}` — 409 with the rule if blocked |
| POST | /imports/csv | imports.run | Validate (`commit=false`) or import |
| GET | /imports/template.csv | public | CSV template |
| GET/POST | /sources | analytics.read / campaigns.write | Sources & connector health / add |
| GET | /agents/jobs | analytics.read | Agent jobs |
| POST | /agents/discovery/run | agents.run | Discovery chain, `{agent}` or `{agent:"all"}` |
| POST | /enquiries | enquiries.create | Voluntary enquiry; `consent_enquiry: true` required (422 otherwise) |
| POST | /applications | admissions.write | `{prospect_id, notes}` |
| POST | /payments/webhook | HMAC signature | Signed provider notification → confirm → auto-enrol |
| GET | /analytics/campaigns | analytics.read | Per-campaign funnel, sources, backgrounds |
| GET | /exports/prospects.csv | exports.run | Audited CSV export |
| GET | /programme | public | Approved programme facts |
