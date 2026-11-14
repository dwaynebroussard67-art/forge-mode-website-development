# Forge Sentinel — monitoring service

Sentinel is an operational site-monitoring service inside Forge Mode. A customer
registers a URL, publishes a token to prove control of it, and the API scans that
URL on a schedule, stores every result, alerts on degradation, and proposes safe
repairs that ship only after an explicit approval.

It is also still a manual audit: paste HTML (or a public URL) and get a nine-check
report without registering anything.

## What is implemented

### Monitoring service

- **Site registry** (`server/data/sentinel_sites.json`). Each monitor has an id
  (`SNT-…`), label, URL, contact address, scan interval, alert policy, tier and
  entitlement. Registration is rate-limited and capped per deployment.
- **Proof of control.** A monitor cannot be scanned until the registrant publishes
  either `<meta name="forge-sentinel-verify" content="…">` in the page `<head>`
  or the token as plain text at `/.well-known/forge-sentinel.txt`. Verification
  fetches the real page through the SSRF-guarded fetcher.
- **Scheduler.** `server/sentinelMonitor.mjs` runs an interval job
  (`FM_SENTINEL_TICK_SECONDS`, default 60s, at most `FM_SENTINEL_MAX_SCANS_PER_TICK`
  scans per tick, default 5). Due monitors are scanned against the registered URL;
  each scan is a real HTTP request, not a synthesized page.
- **Scan history.** Every scan records score, status, failures/warnings, duration,
  byte size, trigger (`verification`, `manual`, `scheduled`, `owner`), a SHA-256 of
  the fetched HTML, and check-level results. History is capped at 90 scans per site
  and 2,000 records overall.
- **Alerts.** On degradation (healthy → warning/critical/down), recovery, or every
  sixth consecutive failure, Sentinel writes an alert record and delivers it to:
  - the operator mailbox and the site's verified contact address over the existing
    zero-dependency SMTP module (only when SMTP is configured), and
  - the customer's HTTPS alert webhook, signed with HMAC-SHA256
    (`x-forge-signature: sha256=…`, `x-forge-timestamp`).
  Delivery outcomes are stored on the alert, so a dashboard row never claims an
  email was sent when SMTP is off.
- **Entitlements and plans.** `Sentinel Watch` ($29/mo), `Sentinel Auto-Heal`
  ($79/mo) and `Agency Sentinel` ($199/mo) come from `src/config/pricing.json`.
  A new contact email gets a 14-day Watch trial (`FM_SENTINEL_TRIAL_DAYS`) with no
  card. Watch covers scheduled scans, history and alerts. Auto-Heal adds repair
  proposals and approved deploys. Agency adds 20 sites, white-label reports and
  API access. The API enforces these capabilities; the page cannot grant them.
- **Repair proposals.** `POST /api/sentinel/site/repair` re-fetches the page, runs
  the audit, and applies the deterministic healer (mixed content, JS links, empty
  anchors, missing alt, missing viewport, duplicate H1). The proposal records the
  score before/after and the exact fixes. Nothing is written to the site.
- **Approved deploy.** The customer configures a deploy hook. An approved repair
  is POSTed to that hook as JSON with the patched HTML, HMAC signature, repair id
  and hashes. A repair without `approved: true`, an expired repair, or a missing
  hook is refused. Sentinel has no credentials to a customer's hosting account.
- **Printable reports.** Per-monitor HTML report (print → PDF in any browser) with
  scores, recent scans, alerts, and a scope disclaimer. Agency plans can put their
  own brand on it.
- **API access.** `GET /api/sentinel/v1/sites/:id/status` exists as an alias of the
  authenticated site read; the per-site manage key is the API credential.
- **Delete/retention.** `DELETE /api/sentinel/site` removes the monitor and its
  scans, alerts and repairs immediately. Deleted keys stop authenticating.
- **Owner operations.** Admin-only overview, plan grants, and a manual scheduler
  run (`POST /api/sentinel/admin/tick`, also reachable at the legacy
  `POST /api/sentinel/autoscan`).

### Manual audit (unchanged)

- Nine heuristic checks against HTML supplied by the user or fetched from a public
  URL. Results are a point-in-time code inspection, not a guarantee of
  accessibility, uptime, SEO rank, security, or business correctness.
- Optional build manifest: section metadata with chained FNV-1a/DJB2 checksums.
  It is unsigned and non-cryptographic; it cannot prove who created a page or
  prevent intentional changes.
- Local repair preview: deterministic HTML changes the user must review and deploy.
  The browser preview never writes to a live site.

## Security model

- **SSRF.** Scans and verification reuse `fetchPublicHtml`: bounded bytes, bounded
  redirects, content-type allowlist, DNS pinned to the resolved public address, and
  private/reserved/loopback/link-local ranges rejected. Deploy hooks and alert
  webhooks POST with the same pinned lookup and do not follow redirects.
  `FM_SENTINEL_ALLOW_ORIGINS` is an operator-only CSV of exact origins that may be
  private/plain-http (self-hosted sites, integration tests); request bodies cannot
  extend it.
- **Manage keys.** 24 random bytes, prefixed with the monitor id, returned once at
  registration and stored only as a SHA-256 hash. Sent as `x-sentinel-key`, never in
  a URL. Site reads never echo it back.
- **Verification tokens** are 18 random bytes and are not authentication by
  themselves; they prove control of the page being monitored.
- **Webhooks.** HTTPS required unless the origin is operator-allowlisted. Deployment
  requires `approved: true`; signatures cover `timestamp.body`. The key holder can
  read the signing secrets with `GET /api/sentinel/site`; admin listings and the
  public status endpoint never include them.
- **Mail.** Recipients are the operator mailbox plus the address stored on the
  monitor record. A scan result cannot redirect email.
- **Privacy.** Public status includes aggregate counts only — no URLs, labels, or
  addresses. Scan records store a hash of the fetched HTML, not the page itself.
  Repair previews store at most 700 KB of patched HTML and expire after 24 hours.

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `FM_SENTINEL_ENABLED` | `true` | Turn the engine and scheduler off. |
| `FM_SENTINEL_TICK_SECONDS` | `60` | Scheduler resolution (15–3600). |
| `FM_SENTINEL_MAX_SCANS_PER_TICK` | `5` | Scans per tick (1–20). |
| `FM_SENTINEL_TRIAL_DAYS` | `14` | Watch-trial length; `0` disables trials. |
| `FM_SENTINEL_ALLOW_ORIGINS` | empty | Operator-only exact origins exempt from private-address blocking. |
| `FM_SENTINEL_ALLOW_HTTP` | off | Allow plain-http registrations anywhere (not recommended). |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | — | Enable subscription checkout. Without them the API answers `billing-not-configured` and the page says so. |
| `FM_PUBLIC_ORIGIN` | — | Required for checkout success/cancel URLs in production. |
| `FM_SMTP_*`, `FM_NOTIFY_TO`, `FM_NOTIFY_FROM` | — | Enable email alerts and owner notifications. |

## Verification

```bash
npm run test:sentinel-monitor     # end-to-end: register → verify → scan → alert → repair → deploy → report → delete
npm run test:sentinel-billing     # mock Stripe: checkout shape → signed webhook activation → cancellation
npm run check:foundation          # typecheck, pricing audit, feature tests, production build
npm run test:api-security         # existing SSRF/auth regressions, including Sentinel scan/heal
```

The monitor test boots the real API against a throwaway `FM_DATA_DIR` and a local
target site, so it needs no Stripe key, SMTP account, public network, or browser.
It asserts that the deploy hook receives a signed patched page, that degraded scans
create delivered alerts, and that a deleted monitor stops authenticating.

## Limits and honest claims

- Scans inspect the HTML served at the registered URL. They do not run JavaScript,
  measure real-user performance, or check uptime between scans.
- A clean scan is not a guarantee of accessibility, ranking, security, or sales.
- Repairs are heuristic and deterministic. Sentinel never invents business copy,
  never writes to a hosting account, and never deploys without approval.
- Subscription billing requires Stripe configuration. Without it, the owner
  activates plans manually; the UI states that instead of showing a checkout that
  would fail.
- Email delivery requires SMTP configuration; the dashboard still records alerts
  and marks undelivered email honestly.

## Source locations

- Monitoring engine: `server/sentinelMonitor.mjs`
- HTTP routes and guarded fetchers: `server/index.mjs`
- Browser client: `src/lib/sentinelMonitor.ts`
- Console UI: `src/components/SentinelConsole.tsx`
- Manual audit rules: `src/lib/sentinel.ts`
- Manifest helpers: `src/lib/provenance.ts`
- Local patch logic: `src/lib/healer.ts`
- Mailer: `server/notify.mjs`
- Test: `scripts/test-sentinel-monitor.mjs`
