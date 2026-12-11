# Authorization matrix — Forge Mode API (`server/index.mjs`)

Source-verified 2026-11-23 (branch `arena/65837ce6-forge-mode-website-development`).
Every route below was classified by reading its handler, not by assuming.
Guards reference the tiers in `server/db.mjs`: `trainee` (1) < `rep` (2) <
`owner`/`staff` (3). "rep+" means tier ≥ 2.

Status: **source-verified**. Regression coverage for representative boundaries
lives in `npm run test:api-security` (auth, roles, ownership scoping, owner-only
payout/refund handling) and `npm run test:sentinel-monitor`; both run in CI.
This matrix is a snapshot — re-verify after any auth change, and treat any
route not in this document as unaudited until reviewed.

## Access classes

| Class | Meaning |
|---|---|
| **Public** | No credential. Rate-limited; all writes are non-destructive or append-only. |
| **Stamp** | The application stamp (`FM-APP-…`, 128-bit) is the bearer secret. Minted server-side by POST /api/applications; cannot be enumerated (constant response when absent). |
| **Sentinel site key** | Per-monitor bearer (`x-sentinel-key`), minted at `/api/sentinel/register`, never echoed by read routes, rotatable only by owner action. |
| **Sentinel agency key** | Same class of key, additionally gated to Agency plan with API access (`/api/sentinel/v1/*`). |
| **Staff (any tier)** | Valid staff bearer token (`Authorization: Bearer`, 12 h expiry, `tokenVersion` revocation). |
| **Rep+** | Staff token with tier ≥ 2 (`rep`, `owner`, or legacy `staff`). Owner sees everything; reps are scoped to their own records. |
| **Owner-only** | Staff token with tier ≥ 3 (`owner`/`staff`); non-owners receive 403 `owner-only`. |
| **Stripe signature** | No app auth; Stripe's `Stripe-Signature` webhook verification is the boundary. |

## Public routes

| Method | Path | Guard | Notes |
|---|---|---|---|
| GET | `/api/health` | public | Bottleneck status booleans + pricing; no secrets, no config values. |
| GET | `/api/pricing` | public | Static pricing table. |
| GET | `/api/hiring/options` | public, rate-limited (60/15 min/IP) | Verified 2026-11-23 by reading the handler: languages + markets + application statuses only; no personal data. |
| POST | `/api/applications` | public, rate-limited (12/h/IP) | Server-mints the 128-bit stamp; fresh code per submission (never re-issued by email); rate-limited against queue flooding; owner is notified **after** the applicant has their stamp. |
| GET/POST | `/api/applications/verify` | stamp (public verify), rate-limited | Confirms a stamp; response omits applicant email; verification does not change status. |
| GET/POST | `/api/intake/verify` | same handler as above | Alias used by the intake gate. |
| POST | `/api/training/access` | stamp, rate-limited | Counts an access; increments counter; grants nothing else. |
| GET | `/api/training/manifest` | stamp, rate-limited | Training outline for a valid stamp. |
| POST | `/api/generate` | public, rate-limited (20/min) | Offline engine by default; model output never executes; returns `engine: "offline"` when unconfigured. |
| POST | `/api/checkout` | public, rate-limited | Creates a **pending** order; unverified lead orders are refused; amounts are server-recomputed. |
| POST | `/api/stripe-webhook` | **Stripe signature** + pending-order/amount/mode/currency/environment match + idempotency | Not app auth; see `npm run test:api-stripe-webhook`. |
| GET | `/api/codes/validate` | public, rate-limited | Discount codes only (`kind === "discount"`). |
| GET | `/api/orders/lookup` | public + **order id (FM-32hex) AND buyer contact**, rate-limited | Returns trimmed, non-PII-heavy order state; unguessable by id alone. |
| POST | `/api/leads/submit` | public, rate-limited (8/h) | Assistant consent flow; consent version recorded. |
| POST | `/api/assistant/chat` | public, rate-limited (30/10min) | Sales assistant; disclosure enforced; consent required for any contact. |
| POST | `/api/assistant/lead` | public, rate-limited (5/h) | Lead capture only with `consent: true`; records `CONSENT_VERSION`. |
| POST | `/api/sentinel/scan` | public, rate-limited (20/min), **SSRF-guarded** | Stateless audit of provided HTML or a public URL; not persisted. |
| POST | `/api/sentinel/heal` | public, rate-limited (20/min) | Stateless repair proposal; recomputes from bounded input; never auto-deploys. |
| POST | `/api/sentinel/register` | public, rate-limited (5/h/IP) | Site-owner self-service; mints manage key once; nothing is scanned until verified. |
| GET | `/api/sentinel/status` | public | Enabled/scheduler/billing booleans. |
| GET | `/api/sentinel/stats` | public | Aggregate counters only (totals/averages); no site details, no PII. |
| POST | `/api/login` | public, rate-limited | Staff login; 12 h token; `tokenVersion` revocation. |

## Staff (any tier) routes

| Method | Path | Guard | Notes |
|---|---|---|---|
| GET | `/api/me` | staff | Own profile only. |
| POST | `/api/change-password` | staff, rate-limited; self-service only for non-owners; forced-reset path (`mustChangePassword`) cannot set/verify a current password | `tokenVersion` bumped → all sessions revoked. Owners may reset **other** accounts (no rename bundled). |
| GET | `/api/training/state` | staff | Own training state. |
| POST | `/api/training/progress` | staff | Own progress only. |
| DELETE | `/api/training/progress/:moduleId` | staff | Own progress only. |
| GET | `/api/training/gift` | staff | Own gift status. |
| POST | `/api/training/gift` | staff | Requires `trainingCompletedAt`; idempotent (already-built refused). |
| POST | `/api/training/schedule-call` | staff | Requires completed training; writes a call request for the owner. |

## Rep+ routes (tier ≥ 2)

Owner sees everything; reps see/act on their **own** records (`repId`/`rep`
matched against the token user). Cross-rep object access → 403.

| Method | Path | Guard | Notes |
|---|---|---|---|
| GET/POST | `/api/targets` | rep+ | Owner: all; reps: own target list. Demo/manual targets cannot produce contact packets or sales. |
| POST | `/api/targets/:id/packet` | rep+ + ownership | Packet generation; demo targets refused. |
| POST | `/api/targets/:id/outcome` | rep+ + ownership | Outcome recording. |
| POST | `/api/targets/:id/copilot` | rep+ + ownership | Draft-only copilot; never sends anything. |
| GET | `/api/research/status` | rep+ | Research bridge status; not-configured answers are named, never empty. |
| GET | `/api/research/feed` | rep+ | Feed from the configured portal, fetched server-side only. |
| GET | `/api/research/intel/:id` | rep+ | Intel envelope. |
| POST | `/api/research/requests` | rep+ | Files a research request (GitHub issue when configured). |
| GET/POST | `/api/sales` | rep+ + scoping | Reps read/enter their own sales; amounts are catalog-derived server-side. |
| GET/POST | `/api/additions` | rep+ + scoping | Additions attach to a sale; rep cannot mark paid. |
| DELETE | `/api/additions/:id` | rep+ + ownership | Removes an addition from the ledger. |
| GET | `/api/commissions` | rep+ + scoping | Per-rep ledger; owner sees all. |
| GET | `/api/team/commission-partners` | rep+ | Active partner roster for team sales. |
| GET | `/api/assistant/leads` | rep+ + scoping | Owner: all consented leads; reps: their own (consent required for any action). |
| GET/POST | `/api/deals` | rep+ + scoping | Rep creates pending deals (template prices catalog-validated); `paid` status is owner-only; owner may read/write all. |
| DELETE | `/api/deals/:id` | rep+ + ownership | Paid deals are owner-only. |

## Owner-only routes (tier ≥ 3)

| Method | Path | Notes |
|---|---|---|
| GET | `/api/notifications/status` | Mail arming + last delivery state; password never included. |
| POST | `/api/notifications/test` | Sends a test mail; rate-limited 5/h. |
| GET/POST | `/api/applications/status` | Hiring pipeline state transitions (pending → contacted/approved/etc.); the only path that moves a person through hiring. |
| GET | `/api/applications` | Full application queue (contains PII — treat as restricted). |
| POST/DELETE | `/api/training/modules` (and `/:id`) | Content admin. |
| POST | `/api/training/gift/rebuild` | Rebuild a gift spec site. |
| GET | `/api/training/board` | Owner board of trainees. |
| POST | `/api/team/*` | Roster, roles, W-9 recording (boolean only — TINs never stored), call decisions, commission partners. |
| GET | `/api/staff` | Staff roster. |
| POST | `/api/sales/:id/paid` | Marks payouts paid — owner confirms money by hand. |
| POST | `/api/sales/:id/reverse` | Reverses a sale (idempotent; reference cannot be reused). |
| POST | `/api/orders/mark-paid` | Owner confirms a manual/Stripe payment arrived; no app automation does this. |
| POST | `/api/orders/refund` | Refund + linked-sale reversal; locks the order. |
| GET | `/api/leads`, `/api/orders`, `/api/codes` (GET/POST), `/api/sentinel/history-full` | Authenticated collections (`orders.json`, `leads.json`, `codes.json`, `sentinel.json`) — read all / write; `/api/codes` write is owner-only. |
| POST | `/api/pipeline/run` | Single owner-triggered run of the same job the scheduler timer runs (manual, not automatic outreach). |
| GET | `/api/pipeline/status` | Queue summary for the owner. |
| GET | `/api/sentinel/history` | Full scan history. |
| POST | `/api/sentinel/autoscan` | Triggers the same job the scheduler runs. |
| GET/POST/DELETE | `/api/sentinel/admin/*` | Overview, manual tick, tier changes. |

## Sentinel site-key routes (`x-sentinel-key`)

Not staff auth. One manage key per monitored site; staff tokens are **not**
accepted here and the key is never echoed.

| Method | Path | Notes |
|---|---|---|
| POST | `/api/sentinel/verify` | Ownership/verification flow. |
| GET/POST/DELETE | `/api/sentinel/site` | Site profile, rotate settings, remove monitoring. |
| POST | `/api/sentinel/site/scan` | Manual scan of the verified URL (SSRF-guarded). |
| GET | `/api/sentinel/site/scans`, `/api/sentinel/site/alerts`, `/api/sentinel/site/repairs`, `/api/sentinel/site/report` | History/alerts/repair proposals/report for that site only. |
| POST | `/api/sentinel/site/repair` | Approve/propose a repair (human approval required to deploy). |
| POST | `/api/sentinel/site/deploy` | Deploy to the customer's configured hook; never automatic. |
| POST | `/api/sentinel/site/repairs/:id` (GET list at `/api/sentinel/site/repairs/`) | Repair lifecycle. |
| POST | `/api/sentinel/checkout` | Plan checkout for monitoring (only with Stripe configured; otherwise 503/owner provisioning). |
| GET | `/api/sentinel/v1/sites/:id` | Agency-plan read-only API; `x-sentinel-key` must match the site and plan must include API access; 402 otherwise. |

## Notes and caveats

- **Forced password change** (`mustChangePassword`): every `/api/*` route except
  a small setup allowlist returns **428 `password-change-required`** until the
  caller sets a new password. Setup allowlist: health, pricing, login, me,
  change-password, applications create/verify, hiring/options, intake/verify,
  training/access, training/manifest, generate, checkout, stripe-webhook,
  codes/validate, orders/lookup, leads/submit.
- **Rate limits** are per-process (JSON-file-friendly) and key on the
  proxy-appended client address when `FM_TRUST_PROXY=true` behind a proxy that
  overwrites `X-Forwarded-For`; otherwise the socket peer. Enabling trust
  proxy without a real overwriting proxy reopens rate-limit bypass.
- **Bearer tokens** never carry roles; the role is read from `staff.json` on
  every request, so password resets (`tokenVersion` bump) and role changes
  take effect immediately.
- **No route grants money movement automatically.** Marking paid, refunds,
  payout flagging, and entitlement changes are all owner-action plus
  server-side invariants (`test:api-payment`, api-security suite).
- **Spec pages** (`/specs/…`) are public but `noindex`, retired revisions
  return 410 Gone; they are previews, never customer-facing production.
- This matrix does not cover `src/` client behavior; client hiding of buttons
  is UX, not authorization.
