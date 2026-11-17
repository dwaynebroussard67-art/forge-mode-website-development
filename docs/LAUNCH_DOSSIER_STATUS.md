# Forge Mode launch dossier — evidence and gates

Checked October 24, 2026. **Not production-ready; this is a status audit, not completion certification.** No production schema, auth, billing, DNS, or hosting changes were made in this audit. Stripe credentials are out of scope. Other Misfit/Antisocial projects are out of scope for this repository and were not changed.

## Latest owner relay — accepted

PR #40 is merged. The active migration branch is `arena/560747ae-forge-mode-website-development`. Launch scope is **builds plus Sentinel subscriptions**, superseding the earlier builds-only default. Subscription implementation is authorized; charging customers and production activation are not. See `docs/SENTINEL_SUBSCRIPTION_REQUIREMENTS.md` for the recurring-billing and manual-service acceptance requirements. Staff credential reset and revocation of the owner-reported exposed GitHub token remain unverified owner tasks.

## Urgent contact / hiring repairs from PR #40

- Removed the former business phone from source and the three advertising/job documents; business email is the contact channel. Applicant phone input remains optional: it is their contact information, not the removed business number.
- Successful `/careers` submission now opens `/intake?code=...` using only the server-issued receipt. Retains a receipt fallback, saves the private code if browser storage permits, and does not manufacture an offline application.
- Intake displays the actual server-recorded hiring status. Viewing training is not approval, an offer, or an automatically created staff account. Only the owner can change hiring status.
- Invalid fields and unavailable/missing API routes produce visible feedback; failed submissions retain entered information. Submission no longer requires the newer `AbortSignal.timeout` browser API.
- Reproduced a CI-exposed mobile language-picker overflow (390px viewport, 521px content width under fallback font metrics). Constrained its flex/select sizing and added a larger-font regression; it fails before the fix and passes afterward. Hiring failures now retain screenshot/trace/page evidence and emit GitHub annotations.
- Fixed intake's outdated claim that an email address can recover a previously issued code; linked the application entry point to this site's `/careers` route.
- `npm run check:foundation`: passed (typecheck, pricing, feature/export/storage tests, production build).
- `npm run audit:hiring`: passed, 12 languages × 69 strings, 21 markets / 123 countries.
- `npm run test:hiring`: passed at 1440px and 390px against an isolated real Node API with synthetic data: validation, HTML 404/JSON 503 errors, Enter submission, persistence, intake receipt, owner-approved/onboarded/rejected status updates, unauthorized stage-change rejection, removed phone links, no tested-route horizontal overflow. Also tests a browser without `AbortSignal.timeout`.
- Existing colored-output customer pilot: 6 journeys passed, 0 failed. No paid checkout, live email delivery, or production applicant creation exercised.
- Synthetic screenshots/traces: ignored `.customer-pilot/hiring/`; CI runs the new hiring regression after the existing customer pilot.

## Live evidence / blockers

- Live `/careers` still displayed the former phone when checked. Repository edits are **not a production removal until released**.
- `https://forgemodedevelopment.com/api/health` returned a Vercel 404. The recommended `https://api.forgemodedevelopment.com/api/health` could not be fetched. This does not establish the live bundle's `VITE_FORGE_API` value; live configuration still needs inspection.
- Vercel connector project listing was denied by provider permissions/team scope. No deployment/configuration write attempted. Owner needs to review connection permissions if Vercel remains part of the rollout.
- Supabase metadata: project `forge-mode` (`igntycrdenhiyzjsxpwk`, us-east-2) already exists and reports `ACTIVE_HEALTHY`. Read-only checks returned zero database migrations, zero public base tables, and zero Edge Functions. Do not create a duplicate project.
- Supabase's other listed projects were inactive at this check; the dossier's earlier assumption that `misfit-backend` is active is outdated. No unrelated project was resumed or changed.
- Cloudflare account/project, commercial hosting eligibility, Gmail API authorization, backup key custody, current plan/quota limits and DNS ownership remain unverified. No new paid subscription authorized.

## Package inventory

| Package | Verified state | Outstanding acceptance work |
|---|---|---|
| WP0 | Contact edits and redacted history scan report prepared | Release contact changes; rotate/reset historical staff credentials and owner-reported exposed GitHub token; do not rewrite history without approval |
| WP1 | Schema foundation implemented in this branch: 20 RLS tables, typed cents/status/FK constraints, append-only audit, 16 training seeds, catalog-generated types; 127 local PostgreSQL assertions pass | Hosted migration application and Supabase security/performance advisor checks remain pending; see `supabase/README.md` |
| WP2 | Existing Node PBKDF2/token login remains | Supabase Auth migration, owner bootstrap, admin MFA, auth regressions, retire old token signing |
| WP3 | Existing long-running Node/file API remains | Edge router, database/Storage adapters, persistent rate limits, route inventory, CORS and adapted integration tests |
| WP4 | Existing Node checkout/webhook code and tests exist, not an Edge port | Transactional payment/idempotency implementation, Sentinel recurring billing lifecycle, audit writes, fixture validation on target runtime; Stripe handoff remains separate |
| WP5 | Existing Node interval scheduler remains | Leased job queue, authenticated cron dispatch, DST-safe scheduling, crash/concurrency/dead-letter tests |
| WP6 | Existing Node SMTP notifier remains | Gmail API authorization + implementation, durable delivery/counting and deployed delivery test |
| WP7 | Current spec-site disk storage remains | Private Storage + isolated Cloudflare preview endpoint and hostile HTML browser tests |
| WP8 | Vercel static configuration exists | Cloudflare preview, SPA/static exclusions, tested CSP/security headers, verified API URL, approved DNS cutover |
| WP9 | Existing Node research bridge remains | Target-runtime port + fixture tests; secrets configured only by secure server-side mechanisms |
| WP10 | PR maintenance build/typecheck/browser CI exists | Target-runtime security/payment tests, genuine DB health probe, monitoring, encrypted backup + restore rehearsal, operational runbook |
| WP11 | Earlier Feature Closet pilot exists | Do not expand commercial availability or claim launch completion; paid additions/rollout remain gated by WP0–WP10 and payment verification |

## Corrections required before implementation

1. **Route/base URL consistency:** existing clients append `/api/...`; for Edge Function named `api`, the configured base can be `https://<ref>.supabase.co/functions/v1`, producing `/functions/v1/api/...`. Alternatively, deliberately handle a function prefix plus a second `/api` prefix. Choose one canonical contract and test checkout, public intake and webhook URLs. Do not blindly configure a duplicate `/api/api` path. Current origin-only `safeApiOrigin` rejects all non-root paths, so this needs a reviewed client change and regression tests; runtime URL overrides must remain forbidden.
2. **JWT setting scope:** Supabase gateway `verify_jwt` is function-level, not per-router-route. A mixed public/private function must explicitly authenticate every protected route in code, including role and admin MFA checks. Role changes must not be client-writable.
3. **Stripe idempotency:** inserting an event ID before processing and then treating every duplicate as success can lose a payment on a crash. Persist event claim + order transition atomically (or use a recoverable processing state). Test crash/retry, concurrency, amount/session/order binding and refunds. Never mark a paid order unpaid on an older delivery.
4. **Money/stages:** keep integer cents authoritative and distinguish payment state from fulfillment state. Existing one-time prices/page-count invariants remain unchanged. No automatic billing-policy change.
5. **Free-tier operations:** recheck current vendor terms, limits and pause policy before rollout. A scheduled health request is not an uptime guarantee or a substitute for a pause/recovery runbook. Do not promise a keep-alive prevents pausing.
6. **RLS/advisors:** prove policies/permissions and run advisors; table existence alone is not acceptance. Audit records need append-only protections even through server paths, not just a UI convention.
7. **CSP / previews:** main UI currently uses dynamic inline styles/blob/export/iframe behavior; test a restrictive policy before enforcing it. Hostile generated HTML needs sandbox isolation and must not inherit main-origin authority. Do not expose a Storage service key in Pages output or previews.
8. **SMTP / Gmail:** connected Gmail access is not automatically an application's durable OAuth refresh token. Establish approved OAuth handling and secret storage; never ask for a token in chat. Email failure must not discard an application; use a durable outbox for retries.
9. **Backups:** encrypt before artifact upload, cover schema/roles/data and private Storage objects as appropriate, define retention and owner key custody, and prove restoration. A successful upload is not a restore test.
10. **Branching:** PR #40 is already merged; this Arena session is fixed to `arena/560747ae-forge-mode-website-development`. It cannot create a separate branch per work package. Use bounded commits/checklists here, or schedule separate sessions/PRs for the migration packages; never push directly to the default branch.

## Owner decisions — approved October 24, 2026

The owner approved the defaults: D1 Cloudflare Pages + Supabase; D2 builds plus Sentinel subscriptions (corrected by the latest owner relay); D3 email-only contact; D4 cloud-inaccessible site-copy model off at launch; D5 Supabase Auth + admin MFA; D6 use the already-existing `forge-mode` project (not a duplicate). This authorizes implementation of the migration packages. Production release, DNS cutover and Stripe activation remain separate approval gates. No live schema/auth/data change has yet been performed in this package.
