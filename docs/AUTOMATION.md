# Forge Sentinel — current behavior and operations

This document describes the code that exists today. Sentinel is a **manual audit beta**, not an autonomous monitoring service.

## What is implemented

### Browser audit

- The Sentinel page accepts pasted HTML and runs nine heuristic checks in the browser.
- With an API configured, the page can request a scan of a public URL. If the API is unavailable, pasted HTML can still be checked locally; the UI labels that result as local and unsaved.
- URL-only scans require the API. They do not silently fall back to an empty-page audit.
- The browser can create a local patched HTML copy and let the user inspect or download it. It does not modify a live site.

### Manual API endpoints

- `POST /api/sentinel/scan` accepts HTML or a URL. URL fetches are bounded, reject private/reserved addresses, pin the resolved public address for the request, and accept only HTML/XHTML/plain-text content types. Manual scans may add a summary to `server/data/sentinel.json`.
- `POST /api/sentinel/heal` re-runs the audit on bounded submitted HTML, ignores any client-supplied report/check list, and returns a patched copy. It does not deploy.
- `GET /api/sentinel/history` returns a limited summary to public callers; admins can see full stored scan records.
- `GET /api/sentinel/stats` summarizes recorded scans.
- `POST /api/sentinel/autoscan` is intentionally disabled and returns `501 scheduled-site-scans-not-configured` to an authenticated admin. The former implementation generated synthetic HTML from order forms and falsely represented that as customer-site monitoring.

The scan/heal endpoints have API rate limits. See the rate-limit summary in the red-team report and the `enforceRateLimit` calls in `server/index.mjs` for the source of truth.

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
