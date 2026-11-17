# Forge Mode Development — Jobs → Intake Funnel

This document describes how the separate `forge-mode-jobs` site submits applications to the Forge Mode Development API and sends applicants to the main site's `/intake` page.

## Pricing and availability reference

Customer prices are read from `src/config/pricing.json`; the frontend and API use the same file. Confirm current public copy and an owner-approved quote before an offer.

| Item | Current reference |
|---|---:|
| 1–2 pages | $149 |
| 3 pages | $249 |
| 4 pages | $329 |
| 5 pages | $399 |
| 6 pages | $469 |
| 7 pages | $539 |
| 8 pages | $609 |
| 9 pages | $679 |
| 10 pages | $749 |
| Custom build | $500 minimum; portal maximum $1,000,000; owner-approved scope and quote required |
| One-rep sales and additions | 25% of the recorded sale amount |
| Shared sale | 45% combined commission, split evenly (22.5% of sale per rep), recorded through `/queue` with a second active rep account |
| Forge Membership | $49/month reference price; recurring checkout is disabled by default and must not be offered until production fulfillment, renewal, payment, and cancellation handling are verified |
| Forge Sentinel | Scheduled monitoring plans at $29/$79/$199 per month with a 14-day Watch trial; free manual audit always available |

The former $50 tier-3/4 monthly-plan bonus is inactive for new sales. New client-supplied tier labels do not create a bonus; historical records may retain legacy values.

## System boundary

- `forge-mode-jobs` is the static application form and walkthrough.
- The main frontend is a static Vite app intended for `https://forgemodedevelopment.com` (Vercel project alias: `forge-mode-website-development.vercel.app`). Verify DNS and Vercel domain assignment before treating the custom domain as live; no deployment or DNS changes are performed by this repository document.
- `server/index.mjs` is a separate Node API and must be hosted on an always-on server for live application creation, stamp verification, staff portal data, checkout, and customer order lookup. Vercel's static build does not run this server.
- Recommended API origin: `https://api.forgemodedevelopment.com`, once DNS and the API host are configured. Do not point API calls at the static frontend unless it is actually configured to proxy `/api/*` to the Node server.

## Application stamps

New API-issued stamps use `FM-APP-` followed by 32 uppercase hexadecimal characters (128 random bits). Short legacy stamps are accepted only when they match an already-stored application; the API no longer mints them. Each submission receives a new stamp. A matching email alone never recovers an earlier stamp.

Applications are stored server-side in `server/data/applications.json` with an ID, stamp, applicant details, creation time, status, and training-access counters. The public create/verify endpoints do not echo applicant email or the complete application form. The stamp is a bearer secret: keep it out of public posts and screenshots.

`FM-APP-DEMO01` is a development-only seed. Production startup removes the exact seeded record. Production clients do not accept a demo code, cached code, or merely well-formed code when the API is unreachable.

## API routes

Production CORS allows only `FM_PUBLIC_ORIGIN` and the HTTPS origins explicitly listed in `FM_CORS_ORIGINS`. Add the actual jobs-site origin before deploying the funnel; do not restore wildcard CORS. Stamps authorize intake verification, and application listing is owner-only.

- `POST /api/applications` — validates applicant name/email, mints a 128-bit stamp, stores the application, and returns `{ ok, code, application: { code, name, createdAt, status } }`.
- `GET /api/applications/verify?code=...` (also `key`/`stamp`, plus `/api/intake/verify`) and `POST /api/applications/verify` — return whether an exact stored stamp exists; a real `valid:false` response is not softened.
- `GET /api/applications` — owner token required; returns the private application queue.
- `POST /api/training/access` — records access for a verified stamp.
- `GET /api/training/manifest?code=...` — returns the training manifest for a verified stamp.

## Intake behavior

`src/pages/SalesIntake.tsx` reads `?code=`, `?key=`, or `?stamp=` and verifies against the API. States include idle, verifying, invalid, unavailable, and valid. An outage is shown as **unavailable**, not as an invalid stamp; production does not unlock from localStorage or code format alone. The development-only demo remains available for local testing.

The download bundle is assembled client-side from the three PDFs in `public/training/`. **Those PDF URLs are public static assets in this repository/deployment.** Stamp verification gates the intake interface and counts access; it does not provide file confidentiality. Keep confidential content out of these files. Real file-level gating would require private storage and a protected download endpoint.

## Jobs funnel configuration

In `docs/jobs-patch/index.html`, `thanks.html`, and `partnering.html`:

- Set `FORGE_API` to the live Node API origin (recommended: `https://api.forgemodedevelopment.com`).
- Set `FORGE_INTAKE` to `https://forgemodedevelopment.com/intake`.

The form first requires a successful API-issued stamp. If the API is unavailable or rejects the application, the page stops and asks the applicant to retry; it does not mint a fake local stamp or submit a link that cannot verify. The no-JavaScript state explains that a server-issued stamp requires JavaScript.

## Deployment checklist

- [ ] In Vercel, add `forgemodedevelopment.com` to the frontend project. At GoDaddy, use the A record Vercel currently specifies: `@` → `216.198.79.1`. Remove conflicting website-builder A/AAAA records, preserve email MX/TXT records, and add `www` only with the CNAME Vercel provides.
- [ ] Deploy the API on a persistent Node host and configure `api.forgemodedevelopment.com` DNS/reverse proxy to reach it over HTTPS.
- [ ] Set Vercel's `VITE_FORGE_API=https://api.forgemodedevelopment.com`, redeploy, and verify `/api/health` on the API origin.
- [ ] Set `FORGE_API` and `FORGE_INTAKE` in all three jobs pages to the correct origins.
- [ ] Submit a test application; verify its server-minted stamp, intake verification, application queue entry, and access counter.
- [ ] Confirm production rejects the development-only `FM-APP-DEMO01` seed.
- [ ] If enabling Stripe, set `FM_PUBLIC_ORIGIN=https://forgemodedevelopment.com` and a valid webhook secret in the API's private environment.

— Forge Mode Development
