# Planet America · citizen SIO (slice 1: community network)

Page: `/planets/america/sio/` · Schema: `supabase/planet_america_sio.sql`
Source: *Planet America SIO Technical White Paper* v1.0 (12 Dec 2026), phases 1 and 2.

## What a citizen gets
| White paper idea | What is built |
|---|---|
| One persistent SIO per member (4.1) | `pa_sios`: one row per account, handle `sio:…`, pause or remove at any time |
| Private knowledge vault (4.2, 10.4) | `pa_sios.vault`: goals and notes, owner-only, never searchable |
| Agent capability card (6.2) | `pa_cards`: what I offer, need, care about, languages, what I am open to. Private until the member publishes it |
| No unrestricted mesh (6.5) | Nobody can read the card table. Discovery is only through `pa_discover` / `pa_matches`: query required, at most 20 results, 120 searches per 10 minutes, blocks respected |
| Task lifecycle (6.4) | Introductions move through `INTRODUCTION_REQUESTED → ACCEPTED / DECLINED / CANCELLED / EXPIRED` (14 days) |
| Purpose-bound, minimal disclosure (6.3) | The sender ticks exactly which card fields are shared and sees the exact text first. The server copies only those fields. Idempotency key makes retries safe |
| Authority levels A/B/C (10.2) | A: search, match, suggest (automatic). B: change my own card or vault (one tap). C: anything that reaches another person (explicit approval) |
| Audit, 100% recorded (9.4, 11) | `pa_audit` is append-only; every card change, introduction, answer, block and quota denial writes a row in the same transaction |
| Quotas and abuse controls (9.5, 10.3) | `pa_rate`: per-member limits on searches, matches and introductions (20 a day) |
| Deterministic logic for permissions (9.6) | The SIO's command parser is plain code (`sio-core.js`). Text never triggers an action: it becomes a typed plan the member sees first |

Not in this slice (by design, "community first"): listings, quotes, payments, the 100-acre lease economics, LLM calls, earnings figures. These come after the community network works.

## "As fast as a chip": the speed targets
The white paper's service objectives are p95 < 1 s for a local lookup and < 3 s for regional discovery. This slice aims much tighter:

| Operation | Target | Measured (this PR) |
|---|---|---|
| Understand a command as you type | < 2 ms | 0.008 ms per parse in Node; under 1 ms p95 in the browser |
| First screen on a repeat visit | < 1 s from request | about 45 ms on a local server (draws from the device snapshot before any network call) |
| Local search and card save | < 16 ms (one frame) | 1.4 ms and 0.3 ms p95 |
| Network discovery, database time | < 50 ms at 100,000 members | 3 to 7 ms (Postgres 16, 100,000 synthetic cards) |
| Reciprocal matches, database time | < 50 ms at 100,000 members | 17 ms |
| Introduction reaches the other inbox | < 1 s | Supabase Realtime push (to be measured live) |

How: no framework (about 22 KB gzipped for the page), Supabase client loaded after first paint, results cached and revalidated, optimistic edits, GIN indexes, and the database ranks at most 400 to 600 candidates per query, so the cost stays flat as membership grows. The Network tab shows live p50/p95 for every operation on the visitor's own device.

## Modes
- **Live network**: the visitor is signed in to Digital Valley and the `pa_*` tables exist.
- **Browser-only preview**: signed out, or the tables are not applied yet. The SIO and card live in this browser, and the people shown are 32 fictional DEMO citizens (`demo-network.js`); introductions to them go nowhere and say so.

## Switching on the live network
Apply `supabase/planet_america_sio.sql` to the Digital Valley Supabase project (free tier; additive, creates `pa_*` objects only; undo statements are at the bottom of the file). Tested locally against Postgres 16 with a stub `auth` schema: row level security, quotas, idempotency, blocks and the audit trail.
