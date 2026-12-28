# Sales Console Pipeline — Jobs → Key → Console → Research → Publish → Arena

One site, one door, one flow. The two uploads on PR #47
(`Forge-mode-research-main.zip`, `forge-mode-jobs-main.zip`) are **not**
merged as-is and do **not** need separate deployments. Their working parts
now live in this repo:

```
Jobs application ──mints──▶ sales key (FM-APP-…) ──turned in──▶ Sales Console
   /careers                    /intake verifies it                /console
                                                                      │
                                  ┌───────────────────────────────────┤
                                  ▼                                   ▼
                     Research batch (area + radius + count)   Publish a packet
                     fixed P1/P2/P3 criteria, verified        Arena AI prompt +
                     packets land in the pool                 Build Studio handoff
                                  │                                   │
                                  └──────────────▶ start building ◀─┘
                                                   (Arena session / Builder)
```

## The five steps, as built

### 1. Jobs — `/careers` (was: forge-mode-jobs zip)

The sales application form (12 languages, owner-only decisions — see
`docs/GLOBAL_HIRING_ROLLOUT.md`). Submitting mints a server-issued,
128-bit `FM-APP-…` sales key via `POST /api/applications` and lands the
applicant on `/intake?code=…`. The standalone jobs pages
(`thanks.html` / `partnering.html` / `fm-key.js`) are superseded: their
last button pointed at this site's `/intake` anyway. Point the old jobs
domain at `/careers` (or keep it redirecting to `/intake`) instead of
serving a fourth copy of the funnel.

Deliberate hardening vs. the zip: the jobs site minted stamps
**client-side** and the old intake accepted any correctly-shaped stamp.
This site verifies the key against the stored application on every use.
A shape-only stamp (`FM-APP-Z9X8W7`) that was never recorded through
`POST /api/applications` opens nothing here. If the static jobs form is
still in circulation, it must POST to this API to mint a real key — see
the flow comment above `POST /api/applications` in `server/index.mjs`.

**Applicant already has a key that “signs in” nowhere?** She very likely
applied through the old jobs page: her stamp was minted in her browser
and emailed to the owner, but never recorded here, so verification says
“no stamp found.” She does **not** need to apply again. The owner
registers her by hand — Admin → Intake → “Register her in the system —
no re-application needed”: name + email from her application email,
plus her existing stamp if she still has it. That exact key then works
at `/intake` and `/console` (`POST /api/applications/import`, owner-only;
leave the stamp blank and a fresh key is minted to send her). Repeating
the registration is safe — it returns the existing record instead of
creating a second queue position. Note the key door is `/intake` /
`/console`; the `/training` staff login is a username/password account
the owner cuts separately, and a sales key intentionally does not open
it.

### 2. Sales key — `/intake` (SalesIntake)

The key verifies once and unlocks the training bundle. The unlocked page
now also hands straight to the console: *"Your key also opens the Sales
Console."* The same stamp is the console key — nothing new to memorize.

### 3. Sales Console — `/console` (new: `src/pages/SalesConsole.tsx`)

Two ways through the door, both checked server-side on every call:

| Caller | How | Gets |
| --- | --- | --- |
| Rep+ account | staff session from `/training` | Pool, research, publish, **plus** personal queue/commissions data |
| Sales key | `FM-APP-…` turned in at `/console` (or carried from `/intake?code=…`) | Pool, batch research, publish, own request/publish history |

Rules that matter:

- A **rejected** applicant's key opens nothing.
- A trainee session alone still cannot read research (403) — but a
  trainee who turns in their sales key can, exactly as a rep can.
- Key holders never learn the research portal's address or token state
  (`/api/research/status` is redacted for them), and their history rows
  never echo the full key back to the browser.
- The research portal (live or bundled) is fetched **server-side only**.
  Envelopes contain phone numbers and unreleased pitches; they are never
  public static files.

Console tabs, in pipeline order:

- **Research pool** — every verified packet: search/filter, brief
  (verification badges, why-they-deserve-a-website, site plan, evidence),
  **Publish to Arena**, and **Builder** handoff per packet.
- **Research — new batch** — area + radius + how many (see step 4).
- **Mine** — queue/spec-site data for account holders, publish history,
  and research-request history for everyone.

### 4. Research — area + radius + count → verified packets

The rep tells the factory where to look:

- **Area** — city/state or ZIP
- **Radius** — miles from that area (5–100 in the UI)
- **How many** — target accepted packets (usual ask 10–15; server allows 1–25)

Submitted server-side (`POST /api/research/requests`) it files a
`research-queue` GitHub issue in `Forge-mode-research` titled e.g.
`Research request: 15 businesses within 25 mi of Abbeville, LA`, with the
batch spec and the unchanged definition of done. No GitHub token on the
server? The request is still recorded (`filed: false`, visible in Mine)
and the console says so plainly.

The criteria do **not** move for a batch. Every business must verify
against the three fixed parameters — privately owned, 5+ years in
business, no strong web presence — with dated sources (≥3 sources, ≥2
domains per accepted packet). Misses are logged as unverified/rejected;
the count is never padded. "However many at once" = however many
genuinely pass, delivered as packets.

**Who runs the batch?** Two honest paths, both offered in the UI:

1. The filed GitHub issue, worked by the research factory's next run.
2. The **Arena research prompt** the console generates from the same
   spec — paste it into an Arena AI session and the agent runs the
   research loop now (dedupe → verify → packet per accepted business →
   ledger rows for misses → feed/intel export).

Either way, finished packets reappear in the pool on refresh — no paste,
no copy-keeping. The pool's current source is shown in its header:
live portal when `FM_RESEARCH_PORTAL_BASE` is set, otherwise the bundled
snapshot below.

**Bundled snapshot:** `research-data/` (48 packets, generated 2026-12-28)
vendored from the research zip's portal (`feed.json` + `intel/*.json`),
served server-side through the same contract validation as a live feed.
It makes the console useful the moment the API is up, with no second
deploy. Set `FM_RESEARCH_BUNDLED=false` to disable it (restores the old
named `research-not-configured` reason). Refresh procedure:
`research-data/README.md`.

### 5. Publish — packet → Arena AI builds the website

**Publish** on a packet does three real things:

1. **Records the handoff** server-side (`POST /api/research/publish`,
   slug verified against the feed first — invented candidates are
   refused) so it shows in the rep's history with a date.
2. **Generates the Arena AI build prompt** from the verified packet:
   build a standalone site in `builds/<slug>/` in this repo, using only
   packet facts (`not found` fields stay out — never invented), pages
   from the packet's site plan, assistant-to-the-business doctrine.
   One click copies it; paste it into an Arena session in this repo and
   the build starts there. (There is no fake "open Arena with prompt"
   deep link — no such public scheme is assumed.)
3. **Offers the in-site alternative**: *Builder* opens the Build Studio
   with the packet loaded (`/builder?intel=…`), and the packet itself
   downloads as `.md`.

The research zip's own console server (its `server/` + `console/`) is
superseded by this page: it duplicated this site's auth, queue, pricing
and commissions with a second account system. Its pool/claim/league/chat
ideas remain documented in its `SALES_CONSOLE_PLAN.md` if the owner ever
wants claims or league scoring — they are **not** silently half-ported
here. What shipped is the pipeline above, end to end.

## Configuration (server env only — `server/.env.example`)

| Var | Effect |
| --- | --- |
| `FM_RESEARCH_PORTAL_BASE` | Live research portal base URL. Set ⇒ live feed/intel wins; unreachable ⇒ loud error, never stale bundled data. Unset ⇒ bundled `research-data/` serves. |
| `FM_RESEARCH_PORTAL_TOKEN` | Bearer token if the portal is gated. Server-side only, never `VITE_*`. |
| `FM_RESEARCH_BUNDLED=false` | Disables the bundled snapshot (named not-configured reason returns). |
| `FM_RESEARCH_CACHE_MS` | Feed/intel cache lifetime (default 300000). |
| `GITHUB_TOKEN` + `FM_RESEARCH_REPO` | Files `research-queue` issues for batch/single requests. Unset ⇒ requests recorded as not-filed. |
| `FM_GITHUB_API_BASE` | Test/override hook for the GitHub API base (used by the test suites). |

Deployment note (unchanged from the README): the Vercel frontend is
static; `/console` data needs `server/index.mjs` hosted and reachable at
the configured API origin. On a purely static deploy the console gate
will honestly report that the API could not verify the key.

## Prove it

```bash
npm run test:sales-console     # key door, bundled pool, batch → issue, publish, prompts
npm run test:research-bridge   # portal contract, caching, boundaries, bundled fallback
npm run typecheck && npm run build
```

`test:sales-console` walks the whole owner-described flow against the
real server: apply → key → console (forged/anonymous/rejected keys
refused) → batch filed with area/radius/count → packet published →
histories listed without ever echoing the key.
