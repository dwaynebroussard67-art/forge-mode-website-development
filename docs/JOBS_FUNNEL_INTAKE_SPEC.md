# Forge Mode — Jobs → Intake Funnel (forge-mode-jobs → forge-mode-website-development)

> “That key opens a door that only will be opened by that key. By that application — and from there, they will receive a download of the sales training program.”

This doc is the source of truth for how the two repos talk. Both sites are static-friendly, but the stamp (application code) is the only key that opens `/intake` on the main website.

---

## 1. Pricing — when is the price right? (double-check)

All numbers live in **one file**: `src/config/pricing.json` — the site and the API server read the same file. Change there, change everywhere.

| Item | Value | Where it renders |
|------|-------|------------------|
| **Custom build minimum** | **$500 — no cap** | `src/config/site.ts` → `CUSTOM_MIN` → Pricing page, Builder, Admin → Deals & pay, API enforcement (`server/index.mjs` rejects custom < 500) |
| **Rep commission** | **25%** of the sale (so $125 minimum on a $500 custom) | `COMMISSION_RATE` → Admin Deals & pay, deal math |
| **Monthly-plan bonus** | **+$50 flat** when the customer signs tier 3 or tier 4 | `MONTHLY_PLAN_BONUS` → same place — the $49 plan, tier 2, and same-day timing do not qualify |
| **Starter 1–2 pages** | **$149 flat** (flat, not per-page) | `PAGE_PRICING[0..1]` → Pricing table |
| **Scale** | 3p $249 · 4p $329 · 5p $399 · 6p $469 · 7p $539 · 8p $609 · 9p $679 · 10p $749 | `PAGE_PRICING` → Builder + Pricing |
| **Membership** | **$49/mo** — unlimited Forge Mode + Sentinel Watch ($29 value) included | `MEMBERSHIP` → Pricing |
| **Sentinel** | Watch $29 / Auto-Heal $79 / Agency $199 + free scan | `src/pages/Pricing.tsx`, `server/index.mjs` sentinel |
| **Trainee site** | $250+ value (training language only, not a sale price) | `TRAINEE_SITE_VALUE` → Playbook §5a |

Verification (run any time):

```bash
curl -s http://localhost:8787/api/pricing | jq
curl -s http://localhost:8787/api/health | jq .pricing
# both must show: 500, 0.25, 50, 250
```

Playbook §4 examples match: $149 → $37.25, $399 → $99.75, $500 custom → $125, $750 custom + tier 3/4 plan → $237.50, $1,200 custom + tier 3/4 plan → $350. If a doc example drifts, `pricing.json` wins.

> The pay rule is explicit: the $50 is a tier 3 or tier 4 monthly-plan bonus, never a same-day-close bonus. The server and UI both enforce `monthlyPlanBonusMinTier: 3`.

---

## 2. Intake — the gated system we built

### Repo roles

* **`forge-mode-jobs`** — the application. Static site (GitHub Pages). Funnel: Form → Thanks → Partnering walkthrough → Button → **this site’s `/intake?code=FM-APP-XXXXXX`**.
* **`forge-mode-website-development`** — the company site + API. Gated `/intake` (aliases: `/sales` `/training` `/join` `/onboard`). Verifies the stamp, then unlocks the Sales Training download.

### The stamp / key

* Format: `FM-APP-XXXXXX` (6 hex chars, e.g. `FM-APP-A3K9Q2`). Generated server-side with `crypto.randomBytes`. Uppercase, no lookalike confusion.
* One stamp per application, minted at `POST` time. Stored in `server/data/applications.json` with `{ id, code, name, email, phone, salesExperience, selfEvaluation[], availability, why, createdAt, status, source, trainingAccessedAt, trainingAccessCount }`.
* Queue order = `createdAt` ascending — earliest app is first in line. The stamp is the queue position.
* Dedup: same email within 10 minutes returns the same code instead of minting a second one.

### API (main site) — `server/index.mjs`

All CORS `*`, no auth for create/verify (the stamp *is* the key). List is owner-only.

* `POST /api/applications` — body `{ name, email, phone?, salesExperience?, selfEvaluation?, availability?, why? }` or the FormSubmit-shaped `{ "Full Name", "Email", ... }`. Returns `{ ok, code, application: { code, name, email, createdAt, status } }`.
* `GET /api/applications/verify?code=FM-APP-...` (also `?key=` `?stamp=` and aliases `/api/intake/verify`) — `{ ok, valid: true|false, code, application? }`. Public.
* `POST /api/applications/verify` — JSON body `{ code }` — same.
* `GET /api/applications` — **owner token required** → full list (for Staff Portal → Intake).
* `POST /api/training/access` — `{ code }` → marks `trainingAccessedAt` / `trainingAccessCount`.
* `GET /api/training/manifest?code=FM-APP-...` — verifies and returns `{ training: { title, version, modules, downloads: [ { id, label, href, kind } ] } }`.

> Demo seed: `FM-APP-DEMO01` is pre-seeded so the intake can be tested without the jobs site.

### Gated intake — `src/pages/SalesIntake.tsx`

* Route: `/intake` (aliases `/sales` `/training` `/join` `/onboard`). Reads `?code=` `?key=` `?stamp=` on mount, auto-verifies.
* States: `idle` → form (paste stamp), `verifying` → spinner, `invalid` → help + demo key button, `valid` → private training hub.
* Valid shows:
  * Welcome with `name` + `code` + `createdAt`.
  * Buffer: pressing Verify also does `recordTrainingAccess` and `fetchTrainingManifest`.
  * 3 download cards (all stamplocked, access-counted):
    * **Sales Training Guide** — 6 modules, 7 pages — `public/training/Forge-Mode-Sales-Training-Guide.pdf`
    * **Call Scripts & Objection Cheatsheet** — `public/training/Sales-Scripts-Cheatsheet.pdf`
    * **Daily Checklist & Pipeline Sheet** — `public/training/Daily-Checklist.pdf`
  * Bundle ZIP button — builds a ZIP client-side with `jszip` containing a stamped `README.txt` + all three PDFs. All fetches are required to succeed: if any PDF can't be loaded the button shows a visible error with one-tap direct links to each PDF, so a failed download is never silent.
* Every download path goes through `src/lib/exporter.ts` → `saveBlob`, which survives sandboxed `<iframe>` contexts (it hands blob/navigation to the top frame and delays `revokeObjectURL`), and never silently swallows a failure.
* The training hub also always renders "Open in a new tab" links for the three PDFs, so every device — including iOS/in-app browsers that ignore the `download` attribute — can still open and save the materials.
* `server/index.mjs` serves `/training/*.pdf` with `Content-Disposition: attachment` when the site runs behind the Node server, so direct PDF hits download instead of opening inline (which some in-app browsers refuse to save).
  * Modules preview + Next 48 hours + pricing truth footer.
* Offline fallback: when the API is unreachable (network error or non-OK response, e.g. a static-only deploy), verifies against `localStorage["fm_applications"]`, `FM-APP-DEMO01`, and — last resort — any well-formed `FM-APP-[A-Z0-9]{4,10}` stamp (flagged `offline` in the UI). This matches the jobs site, which mints local stamps when the API is down, so a correctly shaped key never bricks the funnel. A reachable API is always authoritative: if it answers `valid:false`, that stands.
* External API host (strict mode): the site can point at an API on another host — `?api=https://host` (remembered per browser), `localStorage["forge_api"]`, or build-time `VITE_FORGE_API`; default is same-origin. See `docs/API_HOSTING.md` for hosting the API on an always-on box (`scripts/install-service.sh` = one command).
* Persists last valid code in `localStorage["fm_intake_code"]` so re-visit re-unlocks.

### Training bundle — `public/training/*.pdf`

Built by `scripts/gen-training-pdfs.py` (fpdf2, core Helvetica, latin-1 safe). Also served statically via Vite/dev and `dist/` in prod. The zip path rebuilds on every verified download so the API sees the count.

### Staff Portal — `src/pages/Admin.tsx` → Intake tab

Owner-only tab. Shows stamped applications, `trainingAccessedAt`, and a direct `/intake?code=...` link per row. Stats: total / approved / trained. Pulls `GET /api/applications` with `Bearer` token; falls back to `localStorage` when offline.

---

## 3. Walkthrough funnel — what to ship on forge-mode-jobs

The updated files live in **`/tmp/forge-mode-jobs` in this workspace** ready to push, and a copy is stashed in `docs/jobs-patch/` (see below). Replace the repo’s three HTML files verbatim.

### Files to replace

* `index.html` — intercepts the FormSubmit form, `POST`s the same payload to `FORGE_API/api/applications`, injects `code` into the email payload and into `_next`, and redirects to `thanks.html?code=FM-APP-...`. If the API is down, it locally mints `FM-APP-XXXXXX` and continues — the funnel never blocks.
* `thanks.html` — reads `?code=`, renders a **stamp box** (copy button, “keep this private”), and two walkthrough buttons:
  * “See who you’re partnering with →” → `partnering.html?code=FM-APP-...`
  * “Skip walkthrough → Enter intake” → `{FORGE_ORIGIN}/intake?code=FM-APP-...`
* `partnering.html` — same `?code=` propagation and a final CTA: “Enter Sales Intake → Training Download” → `{FORGE_ORIGIN}/intake?code=FM-APP-...`. Also updates the post-walkthrough copy to name the stamp.

### FORGE_API to set

```js
const FORGE_API = (
  // override via ?api=https://... or localStorage forge_api
  new URLSearchParams(location.search).get("api") ||
  localStorage.getItem("forge_api") ||
  (location.hostname === "localhost" || location.hostname === "127.0.0.1"
    ? "http://localhost:8787"
    : "https://forge-mode-website-development-iv5rl97bb.vercel.app") // ← change if you use a custom domain
);
const FORGE_INTAKE = `${FORGE_API.replace(/\/$/, "")}/intake`;
```

If you put the main site on a custom domain (e.g. `https://forgemode.com`), change only that one string in all three files. Nothing else.

### What the funnel guarantees

1. **Every application is stamped.** The key is returned to the browser *and* emailed (the hidden `Application Stamp` field).
2. **Every stamp lines the partner up.** `createdAt` is stored; the owner’s Intake tab is sorted by application time.
3. **That key opens only that door.** `/intake` verifies against the server; a bad code shows “No stamp found” with a demo key to try. Good code downloads are counted per-code.
4. **From there, they receive the Sales Training Program.** Three PDFs + a bundle ZIP, all gated behind the verified stamp. The PDFs themselves live at `/training/*.pdf` but the hub that lists them is gated — and each click hits `POST /training/access` so you know who actually retrieved training.

---

## 4. Operator checklist

Live origins (set by the Vercel GitHub integration — update here and in the three jobs-patch files if they change):

* Main site: `https://forge-mode-website-development-iv5rl97bb.vercel.app`
* Jobs site: `https://forge-mode-jobs-dfvz.vercel.app`

**Heads-up — the Vercel deploy is static.** `vercel.json` builds the Vite SPA to `dist/`; `server/index.mjs` does **not** run on Vercel. Consequences, by design handled gracefully:

* Jobs site `POST /api/applications` fails → it mints the stamp locally and continues (funnel never blocks). The FormSubmit email still arrives with `Application Stamp` + `Intake Link`, so the queue is visible in the inbox.
* `/intake` can't reach the verify endpoint → accepts the demo key, cached keys, and any well-formed `FM-APP-XXXXXX` (marked *offline* in the UI). A reachable API is always authoritative — its `valid:false` is never softened.
* For **strict** key checking and the Staff Portal → Intake tab, put the API on a public host (`node server/index.mjs` on any always-on box, or `npm start` on a machine with a public URL) and point `FORGE_API` in the three jobs files at it. One string, nothing else.

Checklist:

* [ ] Push the three files from `docs/jobs-patch/` to `forge-mode-jobs` (replace `index.html`, `thanks.html`, `partnering.html` verbatim) — the live jobs site still has the old pages with the placeholder `_next` URL.
* [ ] Apply for a test: jobs form → thanks page shows a stamp → "Enter Sales Intake" lands on `/intake?code=FM-APP-...` → training hub unlocks → all three PDFs + ZIP download.
* [ ] Test demo path: `https://forge-mode-website-development-iv5rl97bb.vercel.app/intake?code=FM-APP-DEMO01` → training hub → "Download full bundle" → ZIP with 3 PDFs + README.
* [ ] If the API is deployed: `curl https://<api-origin>/api/applications/verify?code=FM-APP-DEMO01` → `{ valid: true }`, then Staff Portal → log in `owner / start-tonight` → Intake tab → tester appears at top, trained count increments after downloads.
* [ ] Update `FORGE_API` string in the three jobs files if the main site gets a custom domain.
* [ ] (Optional) Remove or keep the seed demo `FM-APP-DEMO01` in `server/data/applications.json` — it’s harmless for testing, strip before large public launch if you want zero demo codes in prod.

---

## 5. Future (not tonight)

* Email the stamp directly from the API (SendGrid/SES) in addition to FormSubmit, with a signed deep-link.
* Replace the mint dedup with a DB uniqueness constraint when `applications.json` outgrows a file.
* Add Stripe price IDs for Sentinel tiers and gate them the same way.

— Ship the scanner (and now the intake). Leave filings to an attorney.
