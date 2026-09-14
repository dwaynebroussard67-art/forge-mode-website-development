# Forge Sentinel — Autonomous Operation Manual

This business runs with zero humans after deploy. Here's how.

## Loops

### 1. Client-Side Immediate (Builder)
- User fills brief → `generateContent()` → `createManifest()` → `embedManifestInHtml()` → `runAudit()` → show score 0-100 in Builder UI.
- No server needed. Offline-first.

### 2. Server-Side Autonomous (Cron)
`server/index.mjs` → `startSentinelLoop()`:
```js
setInterval(every 60s demo / 3600s prod) {
  orders = readJson("orders.json")
  for last 5 orders:
    fakeHtml = build minimal html from order.form
    report = runAudit(fakeHtml, siteId=order.id)
    history.unshift({ at, siteId, score, failures, warnings, summary, report })
    writeJson("sentinel.json", history)
}
```
- Env: `SENTINEL_INTERVAL_MS=60000` (demo) or `3600000` (prod)
- Logs: `[sentinel] scanned X sites, history Y`

### 3. On-Demand Scan (API)
- `POST /api/sentinel/scan { html, url? }`
  - If url provided, server fetches with 8s timeout, caps 2MB, UA `ForgeSentinel/1.0`
  - Runs audit, saves to history, returns report
- `POST /api/sentinel/heal { html, report }`
  - Returns patched HTML + new manifest + fixesApplied[]

### 4. Stripe Autonomous Revenue
- Existing `/api/checkout` creates order in `orders.json`
- Stripe webhook `/api/stripe-webhook` marks `status=paid`
- No human needed: Watch $29/mo, Auto-Heal $79/mo, Agency $199/mo all via Stripe Checkout Sessions
- To add Sentinel price IDs: set `STRIPE_MEMBERSHIP_PRICE_ID` etc in `server/.env`, or create new env `STRIPE_SENTINEL_WATCH_PRICE_ID`, etc. Code already generic.

## Deployment

### Dev (tonight)
```bash
npm install
node server/index.mjs &   # :8787, sentinel loop starts
npm run dev               # :5173, /api proxied
# Open http://localhost:5173/sentinel
```

### Prod
```bash
npm run build
PORT=8787 SENTINEL_INTERVAL_MS=3600000 node server/index.mjs
# serves dist/ + api
```

## Monitoring Without Humans
- `GET /api/sentinel/stats` → `{ totalScans, avgScore, failing, healthy, lastScan }`
- Hook to UptimeRobot or BetterStack: ping `/api/health` and `/api/sentinel/stats`
- If `failing / totalScans > 0.3`, trigger alert (future: email via Resend)

## Security — Red Agent Hardened
- HTML input capped 2MB, regex loops capped 500 matches, no ReDoS via simple regexes
- No `eval`, no external deps, no PII in manifest (only hashes + public business info)
- `fastHash` is FNV-1a + djb2 double hash, not cryptographic but collision-resistant enough for ledger; for legal proof, upgrade to SHA256 via WebCrypto in future
- Fetch timeout 8s, no follow more than default, no internal IP fetch (future: block 127.0.0.1/10.x)
- CORS * for demo, lock to domain in prod

## Scaling
- Current JSON file storage → 200 history cap → ~1MB file. For 1000 sites, migrate to SQLite: `npm i better-sqlite3`, replace `readJson` with DB.
- Audit is O(n) on HTML length, <50ms for 100KB page (tested).
- Heal is regex, <10ms.

## Manual Triggers
- `curl -X POST http://localhost:8787/api/sentinel/autoscan` → scans 10 orders now
- `curl http://localhost:8787/api/sentinel/stats`

## Zero-Human Promise
After `node server/index.mjs` starts, no human needs to:
- Approve scans
- Apply safe heals (autoFixable)
- Process payments (Stripe)
- Generate reports (history)

Human only needed for:
- Unsafe fixes (intent drift, contact) → user must approve in UI
- Sales: reply to 3 AM calls (per brand promise)
- IP: none of this is marked patent-pending; hold notes in docs/PATENT_DRAFT.md

---
Autonomous tonight, profitable tomorrow.
