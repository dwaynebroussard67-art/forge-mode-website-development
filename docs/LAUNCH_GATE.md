# Launch gate — Forge Mode Development

Updated 2026-11-23 on `arena/65837ce6-forge-mode-website-development`.

This page maps the red-team launch gate to verifiable evidence. Statuses are
labelled honestly and never blur environments:

- **locally tested** — run by the suite in this checkout (commands shown)
- **source-verified** — read in source, not exercised end-to-end anywhere
- **production-verified** — confirmed on the deployed site/API (nothing here is)
- **owner action required** — cannot be done from the repository

> Nothing in this file should be read as approval to launch. Production
> release, DNS cutover, and Stripe activation remain separate owner approval
> gates (see `docs/LAUNCH_DOSSIER_STATUS.md`).

## Gate items

| # | Gate item | Status | Evidence |
|---|---|---|---|
| 1 | Secret-history scan | **locally tested** (this checkout, 2026-11-23) | `git fetch --unshallow`; full-history scan of 124 reachable commits for Stripe/GitHub/AWS/Slack/Google private-key patterns → **0 findings**. See `docs/SECRET_HYGIENE_REPORT.md` addendum. A one-time scan is not ops process. |
| 1b | Credential rotation | **owner action required** | Reset passwords for historically committed staff accounts; revoke the chat-exposed GitHub token (2026-10-15); invalidate sessions; rotate any legacy signing secrets. Scans cannot revoke anything. |
| 1c | Scanner in CI | **locally tested**, enforced in workflow | `npm run secret:scan` (`scripts/secret-scan.mjs`) runs in `.github/workflows/maintenance-foundation.yml` on every PR. |
| 2 | Protected-route authorization matrix | **source-verified** | `docs/AUTHORIZATION_MATRIX.md` (every `/api/*` route with its guard, verified by reading the handlers 2026-11-23) plus regression coverage in `npm run test:api-security`. |
| 3 | Persistent database migration | **partial — hosted schema applied; app not cut over** | `server/db.mjs` now writes atomically (temp + fsync + rename + dir fsync), quarantines unreadable tables to `*.corrupt-*` instead of silently falling back, keeps a last-good `*.bak`, and is covered by `npm run test:json-store` (in CI). **Hosted status 2026-11-23:** Reanchor's empty schema is parked in `archive_reanchor` and Forge Mode WP1+WP2 are applied and verified (20 RLS tables, 16 curriculum rows) — see `docs/SUPABASE_SPLIT.md`. **The live API is still file-backed**; WP3 (service-layer port), hosted advisors and cutover remain (see `supabase/README.md`). |
| 3b | Backup/restore rehearsal | **owner action required** | Procedure documented in `docs/RECOVERY_DRILL.md`; rehearsal on the real host is an ops task, not a repo task. |
| 4 | Stripe replay + idempotency | **locally tested** | `npm run test:api-stripe-webhook` (signature, pending-order match, amount/mode/currency/environment, idempotency) — now enforced in CI. Reconciliation runbook: `docs/PAYMENT_RECONCILIATION.md`. |
| 4b | Recurring/membership checkout | **NOT READY — keep disabled** | `FM_MEMBERSHIP_ENABLED=false` stays. Renewals, cancellations, failed payments, proration, and replay handling are unimplemented and unproven. Unverified lead orders stay unorderable (enforced and tested). |
| 5 | SSRF / URL-safety boundary | **locally tested**, enforced in CI | Boundary extracted to `server/urlSafety.mjs`; `npm run test:url-safety` (DNS-pinned lookups, private/reserved/metadata ranges refused before connect, redirect re-validation, size cap) plus end-to-end blocks in `npm run test:api-security` and `npm run test:sentinel-monitor`. |
| 6 | XSS / prompt injection | **partial — XSS locally tested; prompt-injection suite is a gap** | `npm run security:render` (XSS defenses, escaping, neutral prospect content) — now in CI. Model output is treated as untrusted in the assistant paths (`server/salesBots.mjs`); model access is server-side only (`FM_MODEL_URL` never reaches the browser). **No automated prompt-injection regression suite exists yet** — recommended probes are listed in `docs/ARCHITECTURE.md` §test-gaps. |
| 7 | CI enforcement of foundation audits | **done (this branch)** | Workflow now runs: `secret:scan`, `test:json-store`, `test:url-safety`, `test:api-security`, `test:api-payment`, `test:api-stripe-webhook`, `test:api-host`, `test:api-proxy`, `security:render`, `audit:stack`, `audit:industries`, `audit:variety`, `test:research-bridge`, `test:pipeline-automation`, `test:sales-bots`, `npm audit --omit=dev --audit-level=high`, in addition to the previous database/Sentinel/foundation/pilot/hiring steps. |
| 8 | Data retention / deletion | **doc done; legal review required** | `docs/DATA_RETENTION.md` covers applicant, hiring, lead, customer and rep data: storage, retention guidance, deletion and export procedures, access control and audit notes. Needs counsel sign-off before international-scale hiring acceptance. |
| 9 | Human approval / kill switch for outbound activity | **partial — documented; no fully automated outbound exists** | `docs/KILL_SWITCH.md` lists the exact environment flags and service stop for AI spend, Sentinel, pipeline auto-build, notifications, Stripe and research bridge. Deploy hooks and repairs require explicit human approval and a customer-configured hook (`server/sentinelMonitor.mjs`). Assistant leads require explicit consent server-side (`server/salesBots.mjs`). Marketing outreach remains manual and draft-only. |
| 10 | Independent deployment + recovery drill | **doc done; drill is owner action required** | `docs/RECOVERY_DRILL.md`. Production still serves a static Vercel build with **no `/api/*`** unless a separate Node API host is running (`docs/API_HOSTING.md`). Verify `https://FE/api/health` and the `VITE_FORGE_API` value together before announcing anything works. |

## Copy/truth fixes applied on this branch (2026-11-23)

| Finding | Fix |
|---|---|
| "Call or text us" (no phone exists; owner decision is email-only) | `src/pages/About.tsx` now states email-only contact |
| "available 24/7" unsupported | `src/components/Footer.tsx` → "email-only contact" |
| QuickStart "AI helper" implied an AI call that never happens (0 network calls measured) | renamed to honest "quick-fill" copy + comment corrected; phone label no longer promises a text |
| `/pay` told a Stripe story while Stripe link is unset | steps/header are now conditional on `STRIPE_PAY_LINK`; manual methods explain name + order number + screenshot email and that no online order is created automatically |
| "Integrity ledger" overstated non-cryptographic checksums | public copy renamed to "integrity manifest" (Pricing, Builder, Sentinel, audit label) |
| "Under 2 minutes" soft claim | softened to "in minutes" |

## Explicitly NOT done (and not implied)

- Production API host, DNS, Stripe activation — owner actions (~$5/mo VPS runbook: `docs/API_VPS_SETUP.md`).
- `git` history rewrite (rewriting history does not revoke credentials; owner decision required).
- Password resets for historical staff accounts — owner action; nothing here invalidates them.
- Multi-instance/autoscaling operation of the JSON store — requires the Supabase port first.
- 90-day review cycle — **process**, started in `docs/REVIEW_CYCLE.md`; needs an owner to schedule it.
- Deployment of this branch — files saved here are not live until released and verified.
