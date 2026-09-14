# Forge Sentinel — product plan

## One-liner

Watch an AI-built site after it ships. Score it, catch rot, patch the safe
stuff. $29 Watch / $79 Auto-Heal / $199 Agency. No patent talk on the tin.

## Problem

- AI website builders ship sites that rot: link rot, missing alt, SEO drift,
  http downgrade.
- Uptime monitors only check HTTP 200, not whether the page still means what
  it meant.
- Agencies charge hundreds a month for QA that is mostly mechanical.

## Product

1. **Integrity ledger** — at build time, each section gets a content hash
   chained to the previous one, plus a fingerprint of the brief. Embedded in
   the HTML so a scan can run offline. Useful audit trail, not a patent claim.
2. **Sentinel audit** — 9 checks: provenance, links, images, a11y, SEO,
   contact, perf, security, intent drift (is the business name / tagline /
   service count still on the page).
3. **Auto-heal** — deterministic regex patches for the safe set (`rel=noopener`,
   https upgrade, alt, extra H1, missing meta). Intent / contact drift stays
   human-approved.

## Pricing — autonomous

- **Free scan:** paste HTML or URL → full report + score. Lead capture.
- **Watch $29/mo:** daily scans, email alerts, 30-day history, ledger check.
- **Auto-Heal $79/mo:** Watch + auto-patch safe fixes, re-chain, deploy hook.
- **Agency $199/mo:** 20 sites, white-label certificate, API, priority queue.

**Unit economics:** safe heals cost CPU, not an LLM. Margin is Stripe fees plus
storage. CAC is the free scan.

## How it runs with nobody watching

1. Builder creates the site + ledger + score client-side. Works offline.
2. Server (`server/index.mjs`):
   - `POST /api/sentinel/scan` — html or url, audit, save history
   - `POST /api/sentinel/heal` — patched HTML + new ledger
   - `GET /api/sentinel/history` / `stats` / `autoscan`
   - Loop: every 60s demo / 1h prod, scan recent orders into `sentinel.json`
3. Stripe: existing checkout. Watch / Auto-Heal / Agency are subscription
   prices to add in `.env` when live keys exist.
4. Unsafe fixes (`autoFixable: false`) stay in the UI for the owner.

## IP — hold

Do **not** file. Do **not** mark Patent Pending. Prior art covers hash-chained
documents, HTML auto-repair, and commercial drift monitors. See
`docs/PATENT_DRAFT.md` (hold notes for counsel, not a draft to file). Moat is
the shop: 24-hour builds, Forge Mode editor, Sentinel watching after, a human
on the phone at 3 AM.

## Go-to-market

1. Free scan on `/sentinel`.
2. Cold: scan AI-built local sites, send the score, offer Watch.
3. Membership already includes Watch as a perk.

## Not tonight

- Stripe price IDs for the three Sentinel tiers
- Email / Slack on fail
- Multi-page crawl
- SQLite when `sentinel.json` outgrows a file

---

Ship the scanner. Leave filings to an attorney.
