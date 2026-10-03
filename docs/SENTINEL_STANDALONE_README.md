# Forge Sentinel — manual beta overview

Forge Sentinel is currently an in-browser/API **manual site-audit and repair-preview tool** within Forge Mode. This document is a status note, not evidence that a standalone monitoring service is live.

## Implemented capabilities

- **Nine heuristic audit checks:** run against HTML supplied by the user. Results are a point-in-time code inspection, not a guarantee of accessibility, uptime, SEO rank, security, or business correctness.
- **Optional build manifest:** generated and embedded with section metadata and chained FNV-1a/DJB2 checksums. It is unsigned and non-cryptographic; it cannot prove who created a page or prevent intentional changes.
- **Local repair preview:** safe, deterministic HTML changes can be produced and downloaded. The user must review and deploy the copy; there is no live-site write access.
- **Manual API scan:** `POST /api/sentinel/scan` accepts bounded HTML or, when the Node API is deployed, a public URL. It stores a scan summary.
- **Manual repair API:** `POST /api/sentinel/heal` recomputes the report from the submitted HTML and returns a repaired copy.
- **History and stats:** manual scan summaries can be read from the API; public history is projected, while admins can see full records.

## Not implemented

There is no customer-site registry, recurring scheduler, true monitoring of customer pages, email/Slack alerts, paid Sentinel subscription checkout, automatic production healing, customer deployment hook, white-label certificate, or multi-site agency console. The old synthetic order-to-HTML scan loop has been removed. `/api/sentinel/autoscan` now returns a not-configured response to admins.

The proposed $29 / $79 / $199 plans are roadmap prices only, not available for purchase. Forge Membership does not include Sentinel monitoring. Do not market Sentinel as autonomous, continuous, or as protecting every site.

## Source locations

- Audit rules: `src/lib/sentinel.ts`
- Manifest helpers: `src/lib/provenance.ts`
- Local patch logic: `src/lib/healer.ts`
- User interface: `src/pages/Sentinel.tsx`
- Manual API routes: `server/index.mjs`
- Current operational notes: [`AUTOMATION.md`](AUTOMATION.md)

## Future work before launch

A production monitoring product needs customer consent and ownership checks, site registration, tenant-isolated storage, a real scheduler, notifications, rollback/approval, deletion and retention controls, and end-to-end billing tests. Those features must be implemented and tested before any paid monitoring claim is restored.
