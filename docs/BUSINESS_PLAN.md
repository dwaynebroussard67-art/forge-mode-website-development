# Forge Sentinel — product status

## Current release

Sentinel is an operational monitoring service plus a free manual audit:

- **Monitoring.** Customers register a site, publish a verification token, and the
  API scans that URL on a schedule (hourly to weekly). Every scan stores score,
  status, duration, check results and a hash of the fetched HTML. Degradations and
  recoveries produce alerts delivered by email (when SMTP is configured) and by
  signed webhook, and are always recorded in the console.
- **Repairs.** Auto-Heal plans get deterministic repair proposals (mixed content,
  JS links, empty anchors, missing alt text, missing viewport, duplicate H1) that
  the customer reviews before approving. Approved pages are POSTed to the
  customer's own deploy hook, HMAC-signed. Sentinel has no hosting credentials and
  never writes to a live site itself.
- **Reports and API.** Printable (print → PDF) per-site reports; Agency plans can
  white-label them and poll `/api/sentinel/v1/sites/:id` with the per-site key.
- **Manual audit.** `src/lib/sentinel.ts` runs nine heuristic checks against HTML
  supplied by the user or fetched from a public URL. `src/lib/healer.ts` can
  produce a patched copy for review. Neither deploys anything.
- **Manifests.** Build manifests use synchronous FNV-1a/DJB2 checksums. They are
  unsigned and **not cryptographic proof, authentication, or tamper protection**.

Full behavior and security notes: [`SENTINEL_STANDALONE_README.md`](SENTINEL_STANDALONE_README.md).

Do not represent a scan as an uptime SLA or a guarantee of accessibility, ranking,
or security. Do not claim Sentinel repairs a site without customer approval.

## Plans

| Plan | Price | Included |
| --- | --- | --- |
| Sentinel Watch | $29/mo | 1 site, scheduled scans, email + webhook alerts, history, printable report |
| Sentinel Auto-Heal | $79/mo | Watch + repair proposals, approved deploys, priority queue |
| Agency Sentinel | $199/mo | Auto-Heal + 20 sites, white-label reports, API access |

A new contact email gets a 14-day Watch trial with no card. Prices live in
`src/config/pricing.json` and are enforced by the API. Subscription checkout needs
`STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET`; without them the owner activates a
plan manually and the console says billing is not connected. The Forge Membership
does not include Sentinel monitoring.

## Boundaries that remain

1. Scans inspect served HTML; they do not execute JavaScript or measure real-user
   performance.
2. Email alerts need SMTP. Without it, alerts are recorded and the delivery result
   says why mail was skipped.
3. Repair previews over 700 KB can be reviewed but not deployed.
4. Multi-tenant isolation is the API's data boundary (one monitor key per site),
   not a Supabase row-level-security deployment. Moving the JSON store to a shared
   database requires a migration and tenant-isolation tests first.
5. Manifests stay non-cryptographic unless the product needs signed proofs; never
   market the current hashes as a signature.

## Manual API behavior

- `POST /api/sentinel/scan` accepts HTML or a public URL, performs bounded validation/fetching, and stores a scan summary.
- `POST /api/sentinel/heal` recalculates the audit from submitted HTML and returns a patched copy; it does not trust a client-supplied check list or deploy the result.
- `GET /api/sentinel/history` returns a limited public projection; admins can see the full stored history.
- `GET /api/sentinel/stats` summarizes recorded manual scans.
- `POST /api/sentinel/autoscan` is owner-only and now runs the real scheduler immediately over due, verified monitors.

The static Vercel frontend and Node API are separate deployments. See [`API_HOSTING.md`](API_HOSTING.md) before configuring a public API hostname.
