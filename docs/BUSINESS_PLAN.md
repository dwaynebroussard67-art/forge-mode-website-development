# Forge Sentinel — roadmap and current status

## Current release (manual beta)

The site currently provides a **free manual audit and local repair preview**:

- `src/lib/sentinel.ts` runs nine heuristic checks against HTML supplied by the user.
- `src/lib/healer.ts` can produce a patched HTML copy for review. It does not deploy changes to a live site.
- Pasted HTML can be checked in the browser. A public-URL scan requires the separately hosted Node API.
- `POST /api/sentinel/scan` records a summary when the API is configured. The API does not have a customer-site registry or a scheduled scan job.
- Build manifests use synchronous FNV-1a/DJB2 checksums. They are unsigned and **not cryptographic proof, authentication, or tamper protection**; an editor can change content and recompute hashes.

Do not represent this beta as continuous monitoring, customer alerts, automatic repairs, or a paid service.

## Proposed product direction (not live or for sale)

The following are planning targets only, not current capabilities or a commitment to deliver:

- Watch: proposed $29/month; scheduled checks and alerts.
- Auto-Heal: proposed $79/month; reviewed, reversible fixes and deployment integrations.
- Agency: proposed $199/month; multiple sites, reports, and API access.

No Sentinel-specific subscription checkout, customer-site scheduling, alert delivery, deployment hook, or multi-tenant site management is currently connected. The Forge Membership does not include Sentinel monitoring.

## Implementation roadmap

1. Establish a customer-owned site registry with explicit consent, ownership, retention, and deletion controls.
2. Add URL verification, safe scheduled scanning, real-page snapshots, and per-customer isolation.
3. Implement opt-in notifications and auditable approval before any deployment.
4. Add billing only after each paid feature is implemented, tested, and reflected accurately in customer terms.
5. Replace the non-cryptographic manifest with signed or cryptographically secure proofs only if the product needs that assurance; never market the current hashes as a signature.

## Manual API behavior

- `POST /api/sentinel/scan` accepts HTML or a public URL, performs bounded validation/fetching, and stores a scan summary.
- `POST /api/sentinel/heal` recalculates the audit from submitted HTML and returns a patched copy; it does not trust a client-supplied check list or deploy the result.
- `GET /api/sentinel/history` returns a limited public projection; admins can see the full stored history.
- `GET /api/sentinel/stats` summarizes recorded manual scans.
- `POST /api/sentinel/autoscan` returns `501 scheduled-site-scans-not-configured` for admins. It is intentionally unavailable until scans are based on real customer-owned sites.

The static Vercel frontend and Node API are separate deployments. See [`API_HOSTING.md`](API_HOSTING.md) before configuring a public API hostname.
