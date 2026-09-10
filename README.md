# FORGE MODE INCORPORATED

> *"If the price is right, we'll start tonight."*

Custom websites for real local businesses, built in 24 hours. This repo is the
whole operation: the public site, the template engine, the Forge Mode editor,
**Forge Sentinel**, the staff portal, and the API server.

## Run it

```bash
npm install     # once — nothing runs without this
npm start       # site on :5173 + API on :8787 together
```

Or run them apart:

```bash
node server/index.mjs &   # API on :8787 (optional but recommended)
npm run dev               # site on :5173, /api proxied to the server
```

Production: `npm run build`, then `node server/index.mjs` serves `dist/`.

Vercel: this is a Vite SPA. `vercel.json` pins the Vite preset (`npx vite build` → `dist/`) so Vercel does **not** treat `npm start` (the local API+Vite helper) as the production server. Client-side routing (`/sentinel`, `/builder`, …) rewrites to `index.html`.

### Nothing works / every button is dead?

The page now tells you itself: if the app didn't boot you see a dark-on-cream
"Forge Mode — still booting" card with the two commands below. A blank page
means you're not looking at `http://localhost:5173` served from this folder.

In that order:

1. `npm start` — it installs dependencies for you if `node_modules/` is missing
   (it always is on a fresh clone, since it's gitignored), then boots the site
   on `:5173` and the API on `:8787`.
2. Look at the browser console. A red `Failed to fetch dynamically imported
   module` or `404 /assets/...` means the build isn't being served from the root
   (open `http://localhost:5173`, not the file, not a subfolder).
3. Clicks inside the **Build Studio preview** navigate the previewed site; they
   only select elements when **Forge Mode** is ON. Toggle it in the preview's top bar.
4. `npm start` boots the API too, so staff login, discount codes and orders stop
   falling back to demo mode.

### Prove it works

```bash
npm run smoke
```

Headless, no browser needed: builds the real bundle, boots it in a DOM, then
clicks through every route, forges a site from a brief, opens the generated site
and clicks *its* nav, and signs into the staff portal. Prints every check and
exits non-zero on the first failure (34 checks at the time of writing).

Configure Stripe + your local AI model in [`server/.env`](server/.env.example).
Everything degrades gracefully without them (offline content engine, demo orders).

## What's inside

| Piece | Where |
| ----- | ----- |
| Public site (home, templates, pricing, about, contact) | `src/pages/*` |
| **Build Studio** — brief → AI populate → live preview → Forge Mode → extract → Stripe checkout | `src/pages/Builder.tsx` |
| Template themes (16 industries) | `src/data/templates.ts` |
| Site renderer (1–10 pages, single-file or multi-file export) | `src/lib/renderSite.ts` |
| Offline population engine (fallback when no local model) | `src/lib/contentEngine.ts` |
| Forge Mode DOM editor (click-to-edit anything in the preview, edits bake into export) | `Builder.tsx` + bridge in `renderSite.ts` |
| Staff portal — pipeline, deals & pay, orders, codes | `src/pages/Admin.tsx` |
| **Sales portal** — four-tier keys, 60-day training, rep queue, additions, commissions (see `docs/SALES_PIPELINE.md`) | `src/pages/Training.tsx`, `Queue.tsx`, `AddTarget.tsx`, `BuildRequest.tsx`, `Commissions.tsx` |
| Overnight target pipeline — research → spec site → pitch notes, nightly | `server/pipeline.mjs`, `server/specSite.mjs` |
| Training modules (60-day program, seeded from the playbook, D-editable) | `server/seed/trainingModules.mjs` |
| Pay structure + custom minimum + addition catalog (single source of truth) | `src/config/pricing.json` |
| Staff playbook (morning research / build / call & close) | `docs/ASSISTANT_PLAYBOOK.md`, rendered at `/playbook` |
| API server — local model proxy, Stripe, staff auth, data | `server/index.mjs` |
| One-command boot (site + API, auto-installs deps) | `scripts/dev.mjs` (`npm start`) |
| Headless end-to-end check (routes, forge, preview, portal) | `scripts/smoke.mjs` (`npm run smoke`) |

## The business model, in code

- **Templates, 1–10 pages.** Every theme renders at any page count; pricing
  scales with size (`src/config/site.ts`).
- **Population.** Name + address + the owner's own words + vibe go in; a full
  site comes out — via your local model when configured, offline engine otherwise.
- **Forge Mode.** One-time buy includes a single edit pass; the $49/mo
  membership edits forever. Exports are the customer's files — no hostage hosting.
- **The coding system.** Staff logins, lead codes (`FM-XXXX`) that follow a lead
  from research to close, and discount codes minted by the owner.
- **Custom builds + rep pay.** Off-template work is **$500 minimum, no cap**.
  Reps earn **25% of every sale** (so $125 minimum on a custom job) plus a flat
  **$50 same-day bonus**. Closes are logged in Staff Portal → *Deals & pay*; the
  commission is computed there and re-checked by the server. Every number lives
  in `src/config/pricing.json` — change it once, it changes everywhere.
- **Forge Sentinel.** After the build, 9 checks + an integrity ledger in the
  HTML + safe auto-heals. Free scan, then Watch $29 / Auto-Heal $79 / Agency
  $199. Not marked patent-pending; hold notes in `docs/PATENT_DRAFT.md`.
- **The three boxes.** The playbook and portal enforce the target profile:
  privately owned, 5+ years established, little/no web presence.

## Staff logins (demo)

`owner / start-tonight` (admin) · `assistant / research-call-close` (admin-tier, legacy) ·
`trainee / first-week` · `rep / close-tonight` — change before launch
(see `server/README.md`).

The **sales portal** (what an approved applicant's key opens):

- `/training` — the 60-day program. Finishing it doesn't make a rep: it opens
  the call with D, where the only Approve happens. Either way the trainee
  keeps the $250+ gift site the engine builds for them.
- `/queue` — the rep's daily call queue. Overnight the pipeline researched
  and spec-built every business the rep queued; contact info stays hidden
  until the rep pulls the packet (the commitment moment). Every pulled
  target needs an outcome — sold (log the sale) or declined. Unworked
  targets roll off quietly the next morning (a private capacity signal for
  the owner, never a strike).
- `/build-request` — paid additions on sold sites ($75 page / $150 feature /
  custom quoted, 25% to the rep, payment before build, ship = payout).
- `/commissions` — the rep's ledger; the owner flips lines to paid here.

Full build note, defaults and env knobs: `docs/SALES_PIPELINE.md`.

## Imagery

Studio imagery generated in-house; people & workplace photography from Pexels
contributors (free license), credited in the footer.
