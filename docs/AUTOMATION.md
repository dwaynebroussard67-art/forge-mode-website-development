# Forge Sentinel — monitoring operations

Sentinel is an operational monitoring service. A customer registers a site,
publishes a verification token, and the API scans that URL on a schedule, records
every result, alerts on degradation, and proposes repairs that only ship after the
customer approves them. The manual nine-check audit remains free and account-free.

Full product and security notes: [`SENTINEL_STANDALONE_README.md`](SENTINEL_STANDALONE_README.md).

## What runs

### Monitoring engine

- `server/sentinelMonitor.mjs` owns registration, verification, scheduling,
  scanning, alerts, repair proposals, deploy delivery, reports, entitlements and
  retention. It is wired in `server/index.mjs` with the one audit implementation,
  one healer, one SSRF-guarded fetcher and the existing mailer.
- The scheduler starts with the API (`FM_SENTINEL_ENABLED`, default on). Each tick
  scans at most `FM_SENTINEL_MAX_SCANS_PER_TICK` due monitors (default 5) and runs
  every `FM_SENTINEL_TICK_SECONDS` (default 60). The owner can force a run with
  `POST /api/sentinel/admin/tick` or the legacy `POST /api/sentinel/autoscan`.
- New monitors are `pending` until the meta tag or well-known token is found.
  Verified monitors get a first scan immediately, then follow their interval.
- Trials lapse and subscriptions cancel into a `paused` state; scans stop and the
  console explains why. Scan history and reports remain readable.

### API routes

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/sentinel/status` | public | Aggregate counts, plans, scheduler state, no PII. |
| POST | `/api/sentinel/register` | rate-limited public | Create a monitor, returns the manage key once. |
| POST | `/api/sentinel/verify` | manage key | Check the token and run the first scan. |
| GET/POST/DELETE | `/api/sentinel/site` | manage key | Read, update, or delete a monitor. |
| POST | `/api/sentinel/site/scan` | manage key | Scan now. |
| GET | `/api/sentinel/site/scans` · `/alerts` · `/repairs` | manage key | History. |
| POST | `/api/sentinel/site/repair` | manage key + Auto-Heal | Build a repair proposal from the live page. |
| GET | `/api/sentinel/site/repairs/:id` | manage key | Review the patched HTML (sandboxed). |
| POST | `/api/sentinel/site/deploy` | manage key + Auto-Heal + `approved: true` | POST the approved page to the customer's deploy hook. |
| GET | `/api/sentinel/site/report` | manage key | Printable report. |
| POST | `/api/sentinel/checkout` | manage key | Stripe subscription checkout, or `billing-not-configured`. |
| GET | `/api/sentinel/v1/sites/:id` | manage key + Agency | Read-only API for agency integrations. |
| GET | `/api/sentinel/admin/overview` | owner | All monitors with alerts. |
| POST | `/api/sentinel/admin/tier` | owner | Grant or revoke a plan. |
| POST | `/api/sentinel/admin/tick` | owner | Run the scheduler now. |

Scan, verify, repair, deploy, checkout, registration and login routes all carry
rate limits (`enforceRateLimit` in `server/index.mjs`).

### Manual audit endpoints

- `POST /api/sentinel/scan` accepts bounded HTML or a public URL. URL fetches are
  bounded, reject private/reserved addresses, pin the resolved public address, and
  accept only HTML/XHTML/plain-text content types.
- `POST /api/sentinel/heal` re-runs the audit on bounded submitted HTML, ignores any
  client-supplied report, and returns a patched copy. It does not deploy.
- `GET /api/sentinel/history` and `/stats` summarize the legacy manual-scan log
  (`server/data/sentinel.json`). Admins see full records; others get a projection.

## Storage

`server/data/` (or `FM_DATA_DIR`): `sentinel_sites.json`, `sentinel_scans.json`,
`sentinel_alerts.json`, `sentinel_repairs.json`, `sentinel_events.json`, plus the
legacy `sentinel.json` for anonymous manual scans. These are single-writer JSON
tables, like the rest of the API store. Files are written `0600`; the data
directory is created `0700`. Move `FM_DATA_DIR` to a mounted volume in production
or redeploys will erase monitors.

Retention: 90 scans per site, 2,000 scans overall, 500 alerts, 40 repair previews
(24-hour expiry), 500 operator events. Deleting a monitor removes its scans,
alerts and repairs immediately.

## Operating it

```bash
npm start                                  # API + site; scheduler starts with the API
npm run test:sentinel-monitor              # end-to-end monitoring proof
curl -s localhost:8787/api/health | jq .   # sentinelMonitoring / sentinelScheduler / sentinelBilling
```

For alerts:
- **Email:** set `FM_SMTP_HOST`, `FM_SMTP_USER`, `FM_SMTP_PASS`, `FM_NOTIFY_FROM`,
  `FM_NOTIFY_TO`. The same mailbox receives hiring mail and Sentinel alerts.
- **Webhooks:** the customer supplies an https endpoint per monitor in the console.
  Payloads are signed with `x-forge-signature: sha256=<hmac>` over
  `<timestamp>.<body>`; the timestamp is in `x-forge-timestamp`.
- **Billing:** set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `FM_PUBLIC_ORIGIN`.
  Without them, the owner grants plans from the admin overview and the UI says so.

## Honest limits

- Scans fetch HTML; they do not execute JavaScript, measure real-user performance,
  or guarantee uptime between scans.
- A clean scan is not a guarantee of accessibility, ranking, security, or sales.
- Repairs are deterministic and reviewable. Sentinel has no hosting credentials and
  never deploys without `approved: true`.
- Build manifests are FNV-1a/DJB2 checksums: unsigned and non-cryptographic.
- Repair previews containing more than 700 KB of HTML can be reviewed but not
  deployed (the API says `repair-preview-too-large-to-deploy`).

## Separate system: sales-prospecting draft pipeline

- `server/pipeline.mjs` builds queued targets automatically: shortly after a rep queues them (`FM_PIPELINE_AUTO_DELAY_SECONDS`, default 30), in a nightly run (default 01:00; `FM_PIPELINE_TIME`), and on an owner-triggered run. Failed builds retry up to `FM_PIPELINE_MAX_ATTEMPTS` (default 3), then park as `build_failed`. The owner gets an email digest. Outreach, payouts, promotions, and hiring stay manual. This is an internal sales-operations feature, not Sentinel. See `docs/SALES_PIPELINE.md`.
- The pipeline turns operator-supplied target details into an unofficial concept site and draft call notes. An optional local model can draft text from those details, but the server does **not** search the web or verify ownership, tenure, contact details, services, prices, or current web presence.
- Qualification checkboxes are rep assertions. The operator must verify every fact and contact method, disclose that a concept is unofficial, and honor opt-outs before outreach.
- Development-only seed targets are illustrative demo data, not researched prospects. Demo rows cannot be pulled as contact packets or logged as sales. Production seeding is disabled.
- Public concept pages are marked unofficial, `noindex`, and omit synthetic testimonials. Their remaining sample copy still requires business review before reuse.

## Important limitations

- There is no customer-site registry, scheduled scan job, email/Slack alert delivery, automatic production patching, deployment integration, or Sentinel subscription checkout.
- Proposed $29 / $79 / $199 monthly tiers are not live or for sale. Forge Membership does not include Sentinel monitoring.
- Build manifests use synchronous FNV-1a/DJB2 checksums. They are unsigned and non-cryptographic. They can detect accidental changes only when recomputed consistently; they cannot authenticate a publisher or prevent deliberate edits.
- `sentinel.json` stores manual scan summaries, capped by the API. It is not a tenant-isolated production monitoring database.
- A successful static scan is not a guarantee of uptime, accessibility, SEO rank, or error-free behavior.

## Local development

```bash
npm install
npm start
```

The Vite development server proxies `/api` to the Node process. To test URL-fetch behavior, use a public test URL; private and reserved network destinations should be rejected. Production requires a separately hosted Node API configured with `VITE_FORGE_API`; see [`API_HOSTING.md`](API_HOSTING.md).

## Before offering monitoring commercially

1. Add explicit customer/site ownership and consent records.
2. Implement a real scheduler over registered site URLs, with per-tenant rate limits and deletion/retention policies.
3. Add verified notifications and a human-reviewed deployment workflow.
4. Add subscription billing only after each paid feature works end-to-end.
5. Test against real sites and revise customer-facing claims before launch.

Do not mark Sentinel “autonomous,” “continuous,” or “protecting every site” until those capabilities are implemented and verified.
