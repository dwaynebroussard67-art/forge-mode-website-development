# Hosting Forge Mode Development

## Deployment shape

The main site is a **static Vite frontend** on Vercel. `vercel.json` builds `dist/`; it does not run `server/index.mjs` or provide the `/api/*` routes. The production API therefore needs an always-on Node host (for example, a small VPS) unless you deliberately add a serverless API deployment.

Recommended hostnames:

- Frontend: `https://forgemodedevelopment.com`
- API: `https://api.forgemodedevelopment.com` (point this at the Node host/reverse proxy; it is not created by the static Vercel deployment)

The domain's Vercel setup currently requests this GoDaddy apex record:

| Type | Name | Value |
|---|---|---|
| A | `@` | `216.198.79.1` |

Replace conflicting website-builder A/AAAA records for `@`. Keep MX/TXT records used for email. Add `www` to the Vercel project and create the CNAME Vercel specifies if you want the `www` hostname too. DNS changes may take time to propagate. Configure the API subdomain separately to point to the Node host.

## Start the API on an always-on Linux host

```bash
git clone https://github.com/dwaynebroussard67-art/forge-mode-website-development.git /opt/forge-mode
cd /opt/forge-mode && sudo bash scripts/install-service.sh
```

The installer creates a systemd service on port 8787. Put HTTPS in front of it with a reverse proxy, then configure the frontend and jobs funnel to use the API origin. For the recommended hostnames:

- **Main site**: set `VITE_FORGE_API=https://api.forgemodedevelopment.com` in Vercel's project environment variables, then redeploy. Runtime `?api=` and `localStorage` API-host overrides are ignored because the browser sends staff bearer tokens to the configured API.
- **Jobs funnel**: set `FORGE_API` to the same API origin in its three HTML files; `FORGE_INTAKE` should point to `https://forgemodedevelopment.com/intake`. Add the exact HTTPS origin where those HTML pages are deployed to `FM_CORS_ORIGINS` in `server/.env` (comma-separated if more than one). The API allows `FM_PUBLIC_ORIGIN` plus these explicitly listed origins in production; it does not use wildcard CORS.
- **Stripe return URLs**: set `FM_PUBLIC_ORIGIN=https://forgemodedevelopment.com` in `server/.env`.
- **Application email** (worldwide hiring): set `FM_SMTP_HOST`, `FM_SMTP_PORT`, `FM_SMTP_SECURE`, `FM_SMTP_USER`, `FM_SMTP_PASS`, `FM_NOTIFY_FROM`, `FM_NOTIFY_TO` in `server/.env` so the owner is emailed the moment somebody applies. Free — a Gmail app password works; no mail vendor is required. Verify with `npm run notify:test` and confirm `"notify": true` in `GET /api/health`. Many VPS providers block outbound 465/587, so test this on the host rather than locally. Details: `docs/GLOBAL_HIRING_ROLLOUT.md` §2.1. `FM_PUBLIC_ORIGIN` also feeds the "review the queue" links inside those emails.

### Stripe webhook

The production webhook must point to the **Node API host**, not the static Vercel frontend. Once `api.forgemodedevelopment.com` resolves to the deployed API and HTTPS is working, configure Stripe Dashboard → Developers → Webhooks with:

- Endpoint: `https://api.forgemodedevelopment.com/api/stripe-webhook`
- Events: `checkout.session.completed` and `checkout.session.async_payment_succeeded`
- Signing secret: store the endpoint's `whsec_...` value as `STRIPE_WEBHOOK_SECRET` on the API host only.
- Secret API key: store `STRIPE_SECRET_KEY` on the API host only. Never add either secret to a `VITE_*` variable or the static Vercel frontend.

The current handler marks an order paid only when the signed Checkout session matches its pending order, amount, plan mode, USD currency, and test/live mode. The success return URL is not payment confirmation. Test the end-to-end flow with Stripe test mode and confirm the order status through the authenticated staff view or customer portal.

**Recurring-plan limitation:** this webhook does not process subscription renewals, failed invoices, cancellations, or customer billing-portal actions, and the app has no automatic membership-entitlement fulfillment. Membership checkout is disabled by default (`FM_MEMBERSHIP_ENABLED=false`) and should stay disabled until these flows are implemented and exercised.

Before production, set `FM_SERVER_SECRET` to at least 32 random characters. Set `FM_TRUST_PROXY=true` **only** behind a trusted reverse proxy that overwrites forwarded-IP headers. The production API reflects only the HTTPS origins in `FM_PUBLIC_ORIGIN` and `FM_CORS_ORIGINS`; configure the actual jobs-site origin there or its browser requests will be blocked. Do not put `FM_SERVER_SECRET`, Stripe secrets, or staff credentials in Vercel's public/client variables.

The API stores application, order, portal, and **Sentinel monitoring** data in `server/data/*.json` (`sentinel_sites.json`, `sentinel_scans.json`, `sentinel_alerts.json`, `sentinel_repairs.json`, `sentinel_events.json`). Use a persistent disk and a single API instance. The JSON-file store is not a multi-instance database.

Sentinel's scan scheduler runs inside that single API process and starts automatically (`FM_SENTINEL_ENABLED`, default on). Running two instances against one data directory would double-scan and can lose updates; if you ever need more than one instance, move Sentinel to a real database and a single leader-elected worker first. After installing, check `https://api.forgemodedevelopment.com/api/health` and confirm `sentinelMonitoring` and `sentinelScheduler` are both true; `sentinelBilling` is true only when Stripe subscription checkout is configured.

## "Staff server is unavailable" — what it actually means

A staff sign-in that returns that message never got JSON from the API. Since
October 2026 there are three shapes, and the login screen now names which one:

| Screen text | Meaning | Owner action |
| --- | --- | --- |
| "This site isn't connected to the staff server yet — the address answered with a web page instead of the API" | The frontend is calling its own origin and the static host's SPA fallback answered `/api/*` with `index.html` (200 + `text/html`). The build has no `VITE_FORGE_API`. | Set `VITE_FORGE_API` in the host's build environment and redeploy. |
| "The staff server is online but returned an error (503)" | The API answered, but with a 5xx. | Check the API service (Render dashboard, `GET /api/health` on the API origin). |
| "Can't reach the staff server from this device" | The request never completed: API host down, TLS/proxy problem, or CORS blocked for this origin. | Confirm `https://<api-host>/api/health` returns JSON; add the site origin to `FM_CORS_ORIGINS`. |

Two client-side rules follow from this, and both are covered by
`npm run test:staff-login`:

- `/api/health` only counts as online when it returns `application/json` with
  `ok: true`. A 200 that is a web page is not an API.
- A 401 from the API means "wrong key", not "server down".

**A rep's account does not come from the application.** Applying only mints an
application code, which opens the training intake page. A staff login exists
only after the owner creates the account under Admin → Team (12+ character
temporary password, `mustChangePassword: true`), or via `npm run account:owner`
for the owner account itself.

## Static-only behavior and access boundary

**The website assistant answers typed questions without the API.** The chat posts to `/api/assistant/chat`, which only exists in `server/index.mjs`; the deployed static build has no `api/` or `functions/` directory, so the host answers that route with its own 404. Instead of falling back to "The assistant is unavailable right now", `src/lib/assistant.ts` (`localAnswerFor`) answers in the browser from the same price list the site charges from, `src/config/pricing.json` — a three-page question quotes the listed three-page price. The wording follows the server's rules engine (`answerWithRules` in `server/salesBots.mjs`): no delivery dates, no rankings, no promised capabilities. When an API origin is configured and reachable, the server (rules or model) answers first and the local engine is only the fallback.

What this does **not** fix: `/api/health`, `/api/applications`, `/api/orders/lookup` and `/api/sentinel/scan` are still unserved on the static host, and the chat's lead form (`/api/assistant/lead`) still needs a running API to store a lead — a browser-side answer cannot capture one. Without the API the form says so and points at the email address. Leads only exist once the API host is up with a persistent `FM_DATA_DIR`, and the owner reads them from the staff view.

The public site and its ordinary builder pages can render without the API. Application submission, stamp verification, order lookup/checkout, and staff features require the API. If the API is unavailable, intake verification fails closed in production and the jobs form does not mint a fake browser-side stamp. Local demo behavior is limited to development builds.

**The training PDFs are currently committed under `public/training/` and are publicly fetchable by URL.** The stamp gates the intake UI and access-count tracking, not the confidentiality of those files. Do not put confidential material in them; real file-level access control would require moving the assets out of the public frontend/repository and serving them from a private authenticated storage path.

## Local development

```bash
npm start   # Vite frontend on :5173 and API on :8787
```

The development server proxies `/api` to the local API. For a separate API origin, build with `VITE_FORGE_API=https://api.example.com npm run build`; only use a real, trusted API origin.
