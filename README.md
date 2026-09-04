# FORGE MODE INCORPORATED

> *"If the price is right, we'll start tonight."*

Custom websites for real local businesses, built in 24 hours. This repo is the
whole operation: the public site, the template engine, the Forge Mode editor,
the staff portal, and the API server.

## Run it

```bash
npm install
node server/index.mjs &   # API on :8787 (optional but recommended)
npm run dev               # site on :5173, /api proxied to the server
```

Production: `npm run build`, then `node server/index.mjs` serves `dist/`.

Configure Stripe + your local AI model in [`server/.env`](server/.env.example).
Everything degrades gracefully without them (offline content engine, demo orders).

## What's inside

| Piece | Where |
| ----- | ----- |
| Public site (home, templates, pricing, about, contact) | `src/pages/*` |
| **Build Studio** — brief → AI populate → live preview → Forge Mode → extract → Stripe checkout | `src/pages/Builder.tsx` |
| Template themes (12 industries) | `src/data/templates.ts` |
| Site renderer (1–10 pages, single-file or multi-file export) | `src/lib/renderSite.ts` |
| Offline population engine (fallback when no local model) | `src/lib/contentEngine.ts` |
| Forge Mode DOM editor (click-to-edit anything in the preview, edits bake into export) | `Builder.tsx` + bridge in `renderSite.ts` |
| Staff portal — pipeline, orders, codes | `src/pages/Admin.tsx` |
| Staff playbook (morning research / build / call & close) | `docs/ASSISTANT_PLAYBOOK.md`, rendered at `/playbook` |
| API server — local model proxy, Stripe, staff auth, data | `server/index.mjs` |

## The business model, in code

- **Templates, 1–10 pages.** Every theme renders at any page count; pricing
  scales with size (`src/config/site.ts`).
- **Population.** Name + address + the owner's own words + vibe go in; a full
  site comes out — via your local model when configured, offline engine otherwise.
- **Forge Mode.** One-time buy includes a single edit pass; the $49/mo
  membership edits forever. Exports are the customer's files — no hostage hosting.
- **The coding system.** Staff logins, lead codes (`FM-XXXX`) that follow a lead
  from research to close, and discount codes minted by the owner.
- **The three boxes.** The playbook and portal enforce the target profile:
  privately owned, 5+ years established, little/no web presence.

## Staff logins (demo)

`owner / start-tonight` · `assistant / research-call-close` — change before launch
(see `server/README.md`).

## Imagery

Studio imagery generated in-house; people & workplace photography from Pexels
contributors (free license), credited in the footer.
