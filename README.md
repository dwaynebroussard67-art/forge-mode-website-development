# FORGE MODE DEVELOPMENT

> *"If the price is right, we'll start tonight."*

Custom websites for local businesses, with scope, price, and expected delivery timing confirmed per project. This repo contains the public site, the template engine, the Forge Mode editor,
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

Vercel: this is a Vite SPA. `vercel.json` pins the Vite preset (`npx vite build` → `dist/`) so Vercel does **not** treat `npm start` (the local API+Vite helper) as the production server. Client-side routing (`/sentinel`, `/builder`, …) rewrites to `index.html`. The intended frontend domain is `https://forgemodedevelopment.com`; verify its DNS and Vercel assignment before treating it as a live deployment. The API must be hosted separately (see [`docs/API_HOSTING.md`](docs/API_HOSTING.md)).

### Nothing works / every button is dead?

In that order:

1. `npm install` — if `node_modules/` is missing, `index.html` loads as an empty
   shell and no button does anything. This is the #1 cause.
2. Look at the browser console. A red `Failed to fetch dynamically imported
   module` or `404 /assets/...` means the build isn't being served from the root
   (open `http://localhost:5173`, not the file, not a subfolder).
3. Clicks inside the **Build Studio preview** navigate the previewed site; they
   only select elements when **Forge Mode** is ON. Toggle it in the preview's top bar.
4. `npm start` boots the API too, so staff login, discount codes, checkout and orders use the server. Without the API, checkout fails clearly rather than pretending an order was received.

Configure Stripe + your local AI model in [`server/.env`](server/.env.example).
The offline content engine still works without a model; one-time live checkout and staff data require the API plus webhook setup. Recurring membership checkout stays disabled by default until billing, fulfillment, renewal, and cancellation flows are ready. The Vercel frontend is static and does not host `server/index.mjs`.

## What's inside

| Piece | Where |
| ----- | ----- |
| Public site (home, Headliners, templates, pricing, about, contact, **hiring/application form**) | `src/pages/*` |
| **Build Studio** — brief → AI populate → live preview → Forge Mode → extract → Stripe checkout | `src/pages/Builder.tsx` |
| **Notes ingest** — organize operator-supplied material into the brief (auto-picks the template); it does not independently research or verify facts | `src/lib/intel.ts`, `src/components/IntelIngest.tsx` |
| **Forge Sentinel** — scheduled site monitoring, alerts, approved repairs, printable reports; plus the free nine-check manual audit | `server/sentinelMonitor.mjs`, `src/components/SentinelConsole.tsx`, `src/lib/sentinel.ts` |
| Template themes — 132 original templates across 50 categories (base 44, five catalog waves, plus four South Louisiana headliners in `templatesExpansion4.ts`) | `src/data/templates.ts`, `src/data/templatesExpansion*.ts` |
| **Headliners** — four featured, ready-to-personalize starting points; Big Dog (10), Big (7), Stout (4), and Stocky (3) page presets link directly to the Builder | `src/data/headliners.ts`, `src/components/HeadlinerGrid.tsx`, `src/pages/Headliners.tsx` |
| **The library shelf** — department → book (category) → page (template); uncurated categories still get a cover | `src/data/templateGroups.ts` |
| **The book reader** — flip through a category with arrows, keys or a swipe; every page opens as the real, clickable site | `src/components/TemplateBook.tsx` |
| **Careers** — live sales-rep application form in 12 languages across 21 markets (123 countries), server-issued applicant stamp, transparent commission terms, the owner-directed five-year ownership incentive, and owner-only hiring decisions | `src/pages/Careers.tsx`, `/careers?lang=pt-BR`, `POST /api/applications`, `docs/GLOBAL_HIRING_ROLLOUT.md` |
| Hiring languages & markets (single source of truth for site **and** API) | `src/config/hiring.json`, `src/data/hiringLocales.ts`, `GET /api/hiring/options` |
| Translation guard — every locale complete, pay numbers unchanged by translating, no country claimed twice | `scripts/audit-hiring.mjs` (`npm run audit:hiring`) |
| **Application email** — the owner is emailed the moment anybody applies anywhere, with market, city, language and the applicant's stamp; hand-rolled SMTP, no vendor and no bill | `server/notify.mjs`, `npm run notify:test`, `npm run test:api-notify`, `docs/GLOBAL_HIRING_ROLLOUT.md` |
| **Sales bots** — public website assistant (AI-labelled, consent-gated leads) and the rep copilot (drafts only, nothing sent); see `docs/SALES_BOTS.md` | `server/salesBots.mjs`, `src/components/SalesAssistant.tsx`, `src/pages/Queue.tsx` (Draft help) |
| **The five questions** — the landing intake that picks template, size and headline with zero AI | `src/lib/intake.ts`, `src/components/IntakeQuiz.tsx`, `docs/FIVE_QUESTIONS.md` |
| Sample business names used by every preview | `src/data/sampleBusinesses.ts` |
| **The library roadmap & how to add a template** | `docs/TEMPLATE_LIBRARY.md` |
| **Keep the Lights On** — public campaign page (Halloween candy fund); not launched, no fundraiser connected | `src/pages/KeepTheLightsOn.tsx`, `src/data/keepTheLightsOn.ts`, `docs/KEEP_THE_LIGHTS_ON.md` |
| **Layout system** — every theme declares a hero, nav, card arrangement, section rhythm and section order; the renderer branches on it, so two templates in one industry are different websites, not one website in two colours | `src/lib/types.ts` (`ThemeLayout`), `src/lib/renderSite.ts` |
| Site renderer (1–10 pages, single-file or multi-file export) | `src/lib/renderSite.ts` |
| Variety guard — renders every template and fails if two in the same industry share a DOM shape | `scripts/auditVariety.mjs` (`npm run audit:variety`) |
| Industry detection guard — both engines must classify the same business the same way | `scripts/audit-industries.mjs` (`npm run audit:industries`) |
| The Stack template-contract audit — block coverage, `data-fm-id` coverage, missing contract fields | `scripts/stack-audit.mjs` (`npm run audit:stack`), `docs/STACK_AUDIT.md` |
| Side-by-side preview of every rendered template | `scripts/previewVariety.mjs` (`npm run preview:variety`) |
| One way to build a preview, so the book, the quiz and the Builder can't disagree | `src/lib/preview.ts` |
| Headless click-through of the real bundle in jsdom | `scripts/smoke.mjs` (`npm run smoke`) |
| 60 static one-page prototypes (4 layout variants, no build step) | `prototypes/` |
| Offline population engine (fallback when no local model) | `src/lib/contentEngine.ts` |
| Forge Mode DOM editor (click-to-edit anything in the preview, edits bake into export) | `Builder.tsx` + bridge in `renderSite.ts` |
| Staff portal — pipeline, deals & pay, orders, codes | `src/pages/Admin.tsx` |
| **Sales portal** — four-tier keys, 60-day training, rep queue, additions, commissions (see `docs/SALES_PIPELINE.md`) | `src/pages/Training.tsx`, `Queue.tsx`, `AddTarget.tsx`, `BuildRequest.tsx`, `Commissions.tsx` |
| **Sales Console** — the one pipeline: Jobs sales key (`/careers` → `/intake`) opens `/console` (or a rep sign-in does); research pool briefs, batch research by area + radius + count against the fixed P1/P2/P3 criteria, and **Publish** handing verified packets to Arena AI / the Build Studio to start building. Bundled pool snapshot (48 packets) serves with no second deploy; a live portal via `FM_RESEARCH_PORTAL_BASE` overrides it. Full map: `docs/SALES_CONSOLE_PIPELINE.md`; proof: `npm run test:sales-console` | `src/pages/SalesConsole.tsx`, `src/lib/research.ts`, `src/lib/researchPrompts.ts`, `server/research.mjs`, `research-data/` |
| Scheduled prospect pipeline — drafts from operator-supplied notes; no independent web research or contact verification | `server/pipeline.mjs`, `server/specSite.mjs` |
| Training modules (60-day program, seeded from the playbook, D-editable) | `server/seed/trainingModules.mjs` |
| Pay structure + custom minimum + addition catalog (single source of truth) | `src/config/pricing.json` |
| Staff playbook (morning research / build / call & close) | `docs/ASSISTANT_PLAYBOOK.md`, rendered at `/playbook` |
| API server — local model proxy, Stripe, staff auth, data | `server/index.mjs` |
| One-command boot (site + API) | `scripts/dev.mjs` (`npm start`) |

## The business model, in code

- **Templates, 1–10 pages.** Every theme supports the configured 1–10 page range; pricing
  scales with size (`src/config/pricing.json`). The featured Headliners preselect four named
  packages: Stocky (3), Stout (4), Big (7), and Big Dog (10) pages.
- **Population.** Name + address + the owner's own words + vibe go in; a full
  site comes out — via your local model when configured, offline engine otherwise.
- **Forge Mode.** One-time builds include supported local text/style editing and an export
  of the agreed files. Hosting and domains are separate. The $49/month membership is a
  reference price, not currently available by default; recurring checkout and fulfillment
  remain paused until verified.
- **The coding system.** Staff logins, lead codes (`FM-XXXX`) that follow a lead
  from entry to close, and discount codes minted by the owner.
- **Custom builds + rep pay.** Off-template work starts at a **$500 minimum**; the owner
  approves scope, price, and timing. A one-rep sale or addition pays **25%** of the recorded
  amount (a $500 sale yields $125). Team sales pay **45% total, split evenly**
  (22.5% per rep); reps choose a second active rep when logging a shared close, and the API
  computes both ledger shares. The owner controls paid status for the sale. The former $50
  tier-3/4 monthly-plan bonus is inactive for new sales; client-supplied tiers are ignored.
  Historical records may retain legacy values.
- **Forge Sentinel (monitoring + free audit).** Register a site, publish a
  verification token, and the API scans it on a schedule with email and signed
  webhook alerts, per-site history, and printable reports. Auto-Heal plans add
  repair proposals that ship only after approval, through the customer's own
  deploy hook. Plans are $29 / $79 / $199 per month with a 14-day Watch trial;
  Stripe checkout activates them when configured, otherwise the owner does. The
  nine-check manual audit on pasted HTML or a public URL is always free. Build
  manifests use non-cryptographic hashes and are not signatures. See
  `docs/SENTINEL_STANDALONE_README.md` and `docs/AUTOMATION.md`.
- **The qualification checklist.** Reps record assertions about private ownership,
  five-plus years in business, and limited web presence. The pipeline does not verify
  those claims; document sources and confirm them before outreach.

## What counts as a different template

A palette and a font pair are not a template. If two entries in the gallery
render the same DOM, a prospect clicking through them is looking at the same
website twice — and will say so.

Every theme therefore declares a `layout` on five axes:

| Axis | Options |
| ---- | ------- |
| `hero` | `fullbleed` · `split` · `centered` · `band` · `type` |
| `nav` | `bar` · `pill` · `topline` · `rule` |
| `cards` | `grid` · `ledger` · `stack` · `row` · `mosaic` |
| `rhythm` | `banded` · `plain` · `ruled` |
| `order` | the order the one-page scroll tells the story in |

`npm run audit:variety` renders all of them and fails the build if any two
templates in the same industry produce the same DOM shape. `npm run
preview:variety` renders them all to `dist/variety/` with an index that puts
each industry's templates side by side, so a clone shows up as two identical
columns.

A new template is not finished until it differs from its siblings on
**layout, copy and photography** — not just name and colour.

The catalog is browsed as **departments → books → pages** (see
`docs/TEMPLATE_LIBRARY.md`): a category is a book you can open and flip
through, and every page in it renders the actual site — clickable,
1–10 pages deep, never a screenshot.

## Staff accounts and password recovery

No shared demo login is created or displayed. After starting the API, provision
or recover the owner account in a private terminal with `npm run account:owner`;
on a fresh install the suggested username is `ironscribe`. Enter a new private
password at the masked prompts. Owners can change their username/password in
Admin → Setup and issue one-time, forced-change resets for staff accounts.
Email-based password reset is not configured; owner recovery requires access to
the API host. See `server/README.md` for details.

The **sales portal** (what an approved applicant's key opens):

- `/training` — the 60-day program. Completing the gate permits a request for an owner review call; it does not promote a trainee. A neutral, public concept preview may be requested separately, with no assigned dollar value or Builder-editor access.
- `/queue` — the rep's daily call queue. The pipeline builds each queued target shortly after it is queued (nightly as a backstop), turning operator-supplied notes into an unofficial concept preview and draft pitch notes; failed builds retry and then park for the owner; it does not independently research or verify businesses. Contact details stay hidden until the rep requests the packet. Demo targets are non-contactable. Outcomes and quiet roll-offs are workflow states, not evidence of customer contact or a sale.
- `/build-request` — additions on sold sites ($75 page / $150 feature; custom owner quote up to $1M). The owner records confirmed payment before build and handles rep payout separately; no automatic payout.
- `/commissions` — the rep's ledger; the owner flips lines to paid here.

Full build note, defaults and env knobs: `docs/SALES_PIPELINE.md`.

## Imagery

Studio imagery generated in-house; people & workplace photography from Pexels
contributors (free license), credited in the footer.
