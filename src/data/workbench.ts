/* ── The workbench — what Forge is building alongside customer sites ──
 * Deep-read source material (2026-12-29 re-check): the ten project
 * archives from PR #53 were extracted and read properly this time —
 * READMEs in full, entry points, routes, test suites, and docs — plus
 * the adjacent public repos (Fleets, looper2, monorepo "Killer Suite",
 * AlleyCat, Misfit Store). Twin Labs' diamond-forge suite was actually
 * executed during the re-check: 491 tests, OK (13 skipped).
 *
 * Honesty rules for this data (see AGENTS.md):
 *  - Status says what the code supports:
 *      "live"     — verified running somewhere you can open it today
 *      "built"    — complete codebase in the shop (entry point + tests
 *                   or verify scripts present); runs on its own setup,
 *                   no public demo claimed
 *      "workshop" — real code, but incomplete, uncompiled, or scaffold
 *    Older passes labeled several finished codebases "in the workshop";
 *    that undersold them and is corrected here.
 *  - `playLink`, when present, was verified (internal route, deployed
 *    site fetched, or public repo). `visitLink` is a related live
 *    destination shown only in the close-up.
 *  - No tier prices live here. They live in pricing.json
 *    (Member $49 / Builder $110 / Partner $175 / Founder $245, owner-set
 *    2026-12-29). Enrollment is by email confirmation — no card is ever
 *    taken on the page.
 *
 * FORGE LOAD CAVEAT: the PR #53 archive for Forge Load contained a
 * single 13-byte file ("# Forge Load\n") — almost certainly downloaded
 * from the wrong branch. The owner confirms Forge Load is a complete
 * system; the live Forge-Load GitHub repo is private and this session's
 * token cannot read it (403), and no Forge Load code exists in any
 * accessible repo or other archive. Until the correct-branch archive is
 * re-uploaded, its card says only what's owner-confirmed and does not
 * invent a feature list. */

export type TierId = "member" | "builder" | "partner" | "founder";
export type WorkbenchStatus = "live" | "built" | "workshop" | "concept";

export interface WorkbenchProduct {
  id: string;
  name: string;
  tagline: string;
  blurb: string;
  points: string[];
  /** Lowest tier that includes this tool. Tiers stack upward. */
  minTier: TierId;
  status: WorkbenchStatus;
  statusLabel: string;
  image: string;
  imageCaption: string;
  gallery?: { src: string; caption: string }[];
  /** Verified place to try it. Omit = no public link exists yet. */
  playLink?: { label: string; href: string; external?: boolean };
  /** Related live destination, shown in the close-up only. */
  visitLink?: { label: string; href: string; external?: boolean };
  note?: string;
}

export const TIER_ORDER: TierId[] = ["member", "builder", "partner", "founder"];

export const TIER_NAMES: Record<TierId, string> = {
  member: "Member",
  builder: "Builder",
  partner: "Partner",
  founder: "Founder Mode",
};

export function tierIncludes(minTier: TierId, tier: TierId): boolean {
  return TIER_ORDER.indexOf(tier) >= TIER_ORDER.indexOf(minTier);
}

export function tierLabel(minTier: TierId): string {
  const names = TIER_ORDER.slice(TIER_ORDER.indexOf(minTier)).map((t) => TIER_NAMES[t]);
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}

export const WORKBENCH: WorkbenchProduct[] = [
  {
    id: "builder",
    name: "Forge Mode Builder",
    tagline: "The shop you just bought your site in",
    blurb:
      "Pick a template and page count, put your real business words in, edit the supported text and styling, then export files that stay yours.",
    points: [
      "Template previews that render as real, finished sites",
      "Your name, address, and words — not filler you have to hunt down",
      "Exportable files plus a build manifest when you check out",
    ],
    minTier: "member",
    status: "live",
    statusLabel: "Live — try it here",
    image: "/images/brand-studio.jpg",
    imageCaption: "The Builder, on this site — the same one your site came from.",
    playLink: { label: "Open the Builder", href: "/builder" },
    note: "Every tier starts here: tiers are about staying with us after the build, not about buying the site twice.",
  },
  {
    id: "sentinel",
    name: "Sentinel",
    tagline: "A watchful eye on your finished site",
    blurb:
      "Sentinel scans a registered site on your schedule, alerts you when it degrades, and proposes repairs that ship only after you approve them. The free manual audit needs no account.",
    points: [
      "Scheduled scans — hourly, daily, or weekly — with check-level history",
      "Email and signed-webhook alerts on degradation and recovery",
      "Repair proposals you review side-by-side before anything deploys",
    ],
    minTier: "partner",
    status: "live",
    statusLabel: "Live — try the free audit",
    image: "/images/brand-ember.jpg",
    imageCaption: "Sentinel's ember, watching over a finished build.",
    gallery: [
      { src: "/images/brand-ember.jpg", caption: "The Sentinel mark used across the shop." },
    ],
    playLink: { label: "Open the Sentinel console", href: "/sentinel" },
    note: "Partner tier keeps Sentinel on your site month to month. Sentinel is also sold on its own — see Pricing, from $29/month with a 14-day trial.",
  },
  {
    id: "media-engine",
    name: "Media Engine",
    tagline: "The media machine: generate, judge, keep — plus a business brain",
    blurb:
      "Two complete systems in one codebase. The media pipeline makes fresh batches every day, filters them with a deterministic pre-check, and puts every piece in front of a human — approved work joins a permanent gallery, rejected work is recorded, nothing is ever quietly deleted. The Adaptive Business Engine reads what a business already sells and drafts new offerings with unit economics, ops lift, and ready-to-post copy.",
    points: [
      "Three media lanes — fresh text cards, gallery recombination, merch concepts — with a review queue (approve / reject / remix, one recorded decision per piece)",
      "Adaptive Business Engine: expansion ideas with cost, margin, ops-lift score, and a research checklist, backed by a Business Passport that remembers what's been tried",
      "Taste memory, operator console, daily digest, and heartbeat — with an offline mode that runs the whole engine against a local database shim for a look with no cloud credentials",
      "Schema verified by a 34-check script against real Postgres semantics; no-env mode says plainly what's unconfigured instead of crashing",
    ],
    minTier: "member",
    status: "built",
    statusLabel: "Built — complete code in the shop",
    image: "/images/catalog/photography-the-studio.jpg",
    imageCaption: "Studio photography from the site library while the engine's own gallery builds.",
    visitLink: {
      label: "Visit The Armory — the Misfit storefront it feeds",
      href: "https://misfit-store.vercel.app",
      external: true,
    },
    note: "The engine runs on its owner's own Supabase/Vercel setup (its deploy guide walks through it, crons included) — the storefront above is live; the engine console itself is shop-side. Business ideas it drafts are math from your own numbers, labeled with the research questions a human still has to answer.",
  },
  {
    id: "forge-load",
    name: "Forge Load",
    tagline: "A complete system in the Forge shop",
    blurb:
      "Forge Load is a finished system built in the shop — included from the Builder tier up, alongside everything below it on the ladder. Its full feature tour is being prepared for this card from the system's own files.",
    points: [
      "Included with the Builder tier, Partner, and Founder Mode",
      "A complete system — built, not a sketch (owner-confirmed)",
      "Full walkthrough lands on this card as soon as the complete archive is filed with the other project files",
    ],
    minTier: "builder",
    status: "built",
    statusLabel: "Complete system — in the shop",
    image: "/images/hero-forge.jpg",
    imageCaption: "Forge fire from the shop's own photography.",
    note: "Straight with you: the archive uploaded for Forge Load (`Forge-Load-master.zip` in PR #53) contained only a 13-byte title README — the wrong branch appears to have been downloaded. The live Forge-Load repo is private and this page can't read it. Re-upload the zip from the complete branch (same way the other nine archives were uploaded) and this card gets its real screens and feature list in the next pass. Until then it claims only what the owner confirms: it's built, it's complete, and Builder tier includes it.",
  },
  {
    id: "memory-passport",
    name: "Memory Passport",
    tagline: "Own your AI memory — one format, any platform",
    blurb:
      "A portable memory format (.mpx) any AI can fly with, in four layers: a cockpit-and-vault web app, a standalone single-file passport that works offline, MCP access over stdio and HTTP, and a capped wake-up block you paste into any AI. Write a claim with its evidence pointer and it counts as settled; without one, it stays visibly unsettled — and a nightly librarian tidies the vault with every change in the ledger.",
    points: [
      "Claims carry their source — a rumor is labeled a rumor, in the boot block itself",
      "The Mind Palace vault: self sheet, scopes, entities, goals, days, and an append-only ledger with undo",
      "Works with any pilot — swap Claude, GPT, or Gemini without losing your memory; keys stay in your browser, never server-side",
      "The offline passport is one HTML file: download it, open it anywhere, load and save .mpx v2",
    ],
    minTier: "partner",
    status: "live",
    statusLabel: "Site is up — go look around",
    image: "/images/workbench/memory-passport.jpg",
    imageCaption: "Memory Passport's own cover art, from its project files.",
    playLink: {
      label: "Open Memory Passport",
      href: "https://memory-passport-delta.vercel.app",
      external: true,
    },
    note: "This is a real deployed site. If its database is asleep when you visit, the page says so plainly instead of faking data — wake it and look around.",
  },
  {
    id: "forge-flight",
    name: "Forge Flight",
    tagline: "A browser whose tabs are seats at the table — desktop and phone",
    blurb:
      "An Electron browser where open AI tabs take seats at one table: type once in the dock and every seat hears it, replies stream back side by side, and the table resumes itself after a restart. A phone build (Forge Flight Pocket) carries the same table in your pocket, and a local-model “captain” seat can join from your own machine via Ollama or LM Studio — no API keys to the browser itself.",
    points: [
      "Soundness-first seat detection: if it can't tell which box is the chat box, it refuses with a named reason instead of guessing — verified against adversarial fixture chatrooms in real Chromium",
      "Hash-chained Memory Passport built in: replies land as candidate memories with seat, prompt, and timestamp attached; trust-gated admission, append-only store",
      "The Carrier federation: equations-only sharing between tables, with a curator queue as the only write path",
      "A four-stage verify (syntax → 102 unit checks → Chromium UI fixtures → full app quit-and-relaunch e2e) ships with the code",
    ],
    minTier: "partner",
    status: "built",
    statusLabel: "Built — desktop + phone apps in the code",
    image: "/images/apps/app-trio-devices.jpg",
    imageCaption: "The same conversation across phone, tablet, and desktop — Forge photography.",
    gallery: [
      { src: "/images/apps/app-forge-phone.jpg", caption: "A Forge-built page in a phone frame." },
      { src: "/images/apps/app-blueprint-forge.jpg", caption: "Blueprint work from the Forge studio." },
    ],
    note: "Honest limit from its own docs: nobody has run it against a real provider yet — that needs the owner's logins, and a probe tool ships for exactly that check. Desktop mid-round reload recovery is also named as phone-first still to carry across.",
  },
  {
    id: "april",
    name: "April",
    tagline: "A holographic AI presence — three Android apps in the code",
    blurb:
      "April isn't an assistant you call — she's a presence: a portrait that floats over your phone's apps and lock screen, watches through the front camera, mirrors expression, learns what comforts you, and escalates to emergency contacts when the code detects a crisis. The archive holds three real Android apps — the Kotlin/OpenGL April itself, a vortex home-screen launcher, and a standalone chat app that builds on-device in Termux.",
    points: [
      "April core (Kotlin + OpenGL ES): overlay presence, ML Kit face-mesh vision, emotional-memory engine in SQLite, always-on keyword spotting, and a phase A/B/C crisis reflex arc wired to real SMS",
      "NarcanWatch community overdose-response protocol and a unified crisis dispatch hub in the code",
      "A full honest audit ships with it (docs/INVENTORY.md): what’s complete, what had real bugs since fixed, and what’s still placeholder — crisis GPS/video capture and the in-app voice layer are named gaps",
    ],
    minTier: "founder",
    status: "workshop",
    statusLabel: "In development — Android build pending",
    image: "/images/workbench/april-concept.jpg",
    imageCaption: "Concept art from April's own brand kit — the target look, not a shipping screenshot.",
    gallery: [
      { src: "/images/workbench/april-portrait.jpg", caption: "April's portrait art, sized for the phone app." },
      { src: "/images/workbench/april-concept.jpg", caption: "The concept render from the brand folder — source of the app icons." },
    ],
    note: "The archived workspace had no Android SDK, so by its own audit nothing here has been compiled yet — the code is substantially built and bug-fixed statically, and the realistic talking-avatar clips are generated server-side by a shipped tool. Founder Mode is the tier that watches April come together, labeled honestly at every step. (Its patent assessment — five draft claims — is also in the archive.)",
  },
  {
    id: "advocate",
    name: "Advocate — DREAD",
    tagline: "“I am the law”: a legal research war room",
    blurb:
      "A runnable legal-advocate platform (Node server + web console) built around statutes, binding precedent, and the other side's playbook — including deep Louisiana law. It simulates opposing counsel's moves, computes filing deadlines from your court date, and forges formatted motions from your facts.",
    points: [
      "Three built-in levels — Codex (statute lookup), Tactician (precedent + opponent playbooks), Enforcer (courtroom scripts, cross-examination builder, live objection cites)",
      "Red Queen war room: 8 adversarial attack trees with 33 armed counters and the killing citation for each, plus a fee-shift banner that flags whether winning makes the other side pay",
      "The Docket: persistent case files with automatic deadline computation, live countdowns, and threat levels — across 12 combat theaters from traffic stops to expungement",
      "Motion Forge drafts captioned pleadings (suppress, eviction answer, wage demand…) with download and print",
    ],
    minTier: "founder",
    status: "built",
    statusLabel: "Built — runs with npm start",
    image: "/images/catalog/law-community-desk.jpg",
    imageCaption: "Community-desk photography from the site library.",
    note: "A research and preparation tool, not a lawyer and not legal advice. Anything it drafts needs a qualified human's eye before it goes near a courtroom. Its own business plan (9-engine revenue model included) ships in the archive — read it as the owner's playbook, not a promise.",
  },
  {
    id: "mythos",
    name: "Claude Mythos",
    tagline: "Four AI techniques, running for real — 111 tests in the archive",
    blurb:
      "A neuro-symbolic platform where every panel runs an actual algorithm and shows its work: adaptive chat whose temperature and token budget tune themselves to measured latency, a constraint solver, genetic programming evolving expressions against a live fitness chart, and a hybrid that validates the model's answers against formal rules and revises them when they break.",
    points: [
      "Constraint games solved with backtracking + forward checking + MRV heuristic, in TypeScript",
      "Genetic programming with crossover, mutation, and elitism — plus an async jobs API (start an evolution, poll for the best expression)",
      "Neuro-symbolic loop: Claude inference checked against the rules, with an automatic revision pass on violations",
      "Ships a verify gate (typecheck + lint + 111 tests + structural checks) and a /api/health that reports each dependency separately — unconfigured surfaces say what’s missing instead of faking it",
    ],
    minTier: "founder",
    status: "built",
    statusLabel: "Built — needs your own keys & database",
    image: "/images/workbench/mythos-hero.webp",
    imageCaption: "Hero art from the Mythos project files — neural nets on one side, puzzle logic on the other.",
    gallery: [
      { src: "/images/workbench/mythos-neuro.webp", caption: "Neuro-symbolic reasoning artwork." },
      { src: "/images/workbench/mythos-genetic.webp", caption: "Genetic programming artwork." },
      { src: "/images/workbench/mythos-chat.webp", caption: "Chat artwork." },
      { src: "/images/workbench/mythos-og.jpg", caption: "The project's social card." },
    ],
    note: "It runs on your own setup: DATABASE_URL + ANTHROPIC_API_KEY light the chat panels up, the solver/evolution panels run without them. Its older siblings (Claude1, Claude3, claude4-autonomic in the shop's other repos) are this platform's previous generations — Mythos is the current one.",
  },
  {
    id: "soundz",
    name: "Forge Soundz",
    tagline: "A browser recording studio — mixer, decks, vault, and a full backend",
    blurb:
      "Record in the browser at 48 kHz with crash-proof take journaling, mix on a Sound Station console with touchscreen vinyl turntables, and archive projects as portable .forge.zip files. Underneath: accounts, projects, uploads, realtime session rooms with join-code cryptography, billing webhooks, a security audit log, and Postgres row-level security verified by its own test suite.",
    points: [
      "48 kHz AudioWorklet capture, one-tap pitch correction and stems, overdub and cutting-edge DSP passes — all covered by named test files in the suite",
      "Session rooms (phone-mic joins included) with signaling, access policy mirroring, and CAS transactions so simultaneous edits can't silently stomp",
      "Lossless WAV vault plus the .forge.zip project codec — your projects are files you carry, not hostage data",
      "`npm run verify` = typecheck + full Vitest suite (including embedded-Postgres RLS checks) + production build",
    ],
    minTier: "founder",
    status: "built",
    statusLabel: "Built — local studio server in the code",
    image: "/images/workbench/soundz-console.jpg",
    imageCaption: "Studio photography from the Soundz project files.",
    gallery: [
      { src: "/images/workbench/soundz-pads.jpg", caption: "Beatmaker pads, from the studio image set." },
      { src: "/images/workbench/soundz-vocalist.jpg", caption: "Vocal booth session, from the same set." },
    ],
    note: "Runs as a local studio server today (embedded Postgres for the verify suite; Supabase migrations 0001–0007 ship for a hosted setup). The “Founding Ten” election logic for early supporters is also in the code — ask us about it.",
  },
  {
    id: "floatzero",
    name: "FloatZero",
    tagline: "Zero-capital, buyer-first deals — with an autopilot that never spends on its own",
    blurb:
      "Find the buyer first, verify the zero-out-of-pocket math, collect buyer funds — only then does inventory move. The workbench (deal calculator, cash-flow solver, four-step pre-funded workflow, buyer ledger) runs entirely in the browser with no keys. On top sits an autopilot cycle: Gemini scans and audits deals, a Shopify draft pre-order is created for a human to publish, buyer money stays held until delivery is confirmed, and the supplier order needs full funding plus a named human approval.",
    points: [
      "Hard rules enforced in code and covered by tests: never auto-publish, never auto-place a supplier order, refunds always possible before delivery confirmation",
      "Shopify integration with HMAC-verified webhooks and per-deal approval links — no admin token, no action",
      "Deployment files ship for Docker, Fly.io, Render, and Cloud Run, plus a phone (Termux) runbook",
    ],
    minTier: "founder",
    status: "built",
    statusLabel: "Built — core runs in the browser, no key needed",
    image: "/images/catalog/finance-ledger-and-tax.jpg",
    imageCaption: "Ledger-and-tax photography from the site library.",
    playLink: {
      label: "Read the code on GitHub",
      href: "https://github.com/dwaynebroussard67-art/forge-zero",
      external: true,
    },
    note: "The core workbench needs nothing plugged in. The autopilot's AI scans and Shopify actions need the owner's own Gemini key and store config — and by design a human still publishes and approves. This is deal tooling, not a promise of profit.",
  },
  {
    id: "twin-labs",
    name: "Twin Labs",
    tagline: "Adversarial testing with the evidence attached — suite verified by running it",
    blurb:
      "A working bench of three tools: diamond-forge, an experimental Python forge that mutates and breeds code against a repo's own tests with a hash-chained evidence ledger; forgewall; and an AI-harness that runs coding agents inside a pinned, isolated sandbox. Frozen holdout benchmarks and a counterexample corpus keep yesterday's claims checkable tomorrow.",
    points: [
      "CLI surface in the code: single-target runs, Rainbow (8-color security evaluation), mutations, doctor, verify-evidence, audit-tests, whole-repo gating, and read-only codebase intake",
      "Frozen holdout-v3 benchmark protocol + the diamond-zero counterexample corpus (76 files) so results can be re-run and re-checked",
      "Settled evidence only: every run writes what was proven — and the docs name, in plain language, what the tool is not",
    ],
    minTier: "founder",
    status: "built",
    statusLabel: "Built — 491-test suite runs green",
    image: "/images/apps/app-blueprint-forge.jpg",
    imageCaption: "Blueprint work from the Forge studio — Twin Labs is a tooling bench, not a storefront.",
    note: "We ran the diamond-forge suite while writing this card: 491 tests, OK (13 skipped). Its own docs are blunt about limits: authorized code only, not a zero-configuration scanner, not a security certificate, and its proposed paid pilot is a playbook awaiting owner approval, not an offer with a price.",
  },
  {
    id: "fleets",
    name: "Fleets",
    tagline: "Your work. Your reputation. — a gig driver's portable record",
    blurb:
      "A Phase-1 web app for independent gig drivers: log shifts across platforms, earn specific acknowledgment for the work, and carry a portable reputation (the 0–1000 Fleet Score, with its weights and missing-input explanations shown) that no single platform owns. Private journal notes are excluded from every export by design.",
    points: [
      "Shift logging with corrections, search, printable reputation preview, and portable JSON export",
      "QR site-scan flow for workers, with server-enforced account deletion and password recovery",
      "Runs as a no-config local demo with a labeled sample workspace — changes persist in that browser only",
    ],
    minTier: "founder",
    status: "workshop",
    statusLabel: "Phase 1 — demo build in the repo",
    image: "/images/catalog/mobile-fleet-route.jpg",
    imageCaption: "Fleet photography from the site library.",
    note: "Phase 1 by design: the repo's full spec keeps marketplace, financing, and benefits for later phases. Founder Mode watches it grow past Phase 1.",
  },
  {
    id: "looper",
    name: "Looper — Autonomous Business Loop",
    tagline: "A loop that breeds business ideas, scores them, and keeps only survivors",
    blurb:
      "An engine room, not a dashboard: candidates are genomes (segment × pain × mechanism × channel × price) evolved against a locked niche — population 24, at most 6 survivors, fresh immigrants every generation so it can't collapse into one idea. Hard gates kill violators before selection, a scheduled tick runs the rounds, and a GitHub engine is wired to the loop.",
    points: [
      "Genetic engine with scored candidates, lineage (parent keys), and survival reasons recorded per candidate",
      "Niches are hand-set priors (demand, build ease, margin, reach, risk) — deterministic and inspectable, labeled as beliefs, not market data",
      "Tick endpoint + scheduled workflow drive the rounds; engine tests ship with the code",
    ],
    minTier: "founder",
    status: "workshop",
    statusLabel: "In development — engine code in the shop",
    image: "/images/brand-craft.jpg",
    imageCaption: "Craft-bench photography from the Forge studio.",
    note: "This one's source lives in the looper2 repo as a single archive — we read the engine code itself for this card. Treat its scores as structured opinions to argue with, which is how its own docs frame the priors.",
  },
  {
    id: "killer-suite",
    name: "Killer Suite",
    tagline: "Ten disruptor product prototypes in one venture-studio workspace",
    blurb:
      "The monorepo bench: ten product builds — live commerce, meeting intelligence, co-ownership, living docs, and six more — each with a Prisma schema, OpenAPI stub, Fastify server scaffold, moat-focused domain logic, demo preview, and Dockerfile, over shared contracts/auth/observability packages.",
    points: [
      "Typecheck green across 14 workspaces and a 70/70 smoke suite, per the workspace status doc",
      "Each app carries its architecture doc, demo flow, and environment template",
      "Honest scaffolding: several stores are in-memory in the starters — prototypes to develop, not launched products",
    ],
    minTier: "founder",
    status: "workshop",
    statusLabel: "Prototypes — scaffolds in the monorepo",
    image: "/images/brand-editor.jpg",
    imageCaption: "Editor-bench photography from the Forge studio.",
    note: "This is the sketchbook drawer, labeled as one: runnable scaffolds with the domain logic worth keeping, before any of them gets a launch. Founder Mode is the tier for watching sketches become products.",
  },
  {
    id: "alleycat",
    name: "AlleyCat",
    tagline: "A game world growing in the open — key art, plates, and a render pipeline",
    blurb:
      "Part of the shop's bench is pure world-building: AlleyCat pairs a full game design document with hand-finished key art and print plates, and a small Python pipeline (render, typeset, verify) that turns the pieces into finished pages. The cover art on this card is the project's own — a rain-slick alley at the overpass, watched over by the cat.",
    points: [
      "Game design document (PDF) as the bible the art serves",
      "Original key art and print plates, rendered and typeset by the project's own scripts",
      "A verify pass in the pipeline — the pages get checked like code",
    ],
    minTier: "founder",
    status: "workshop",
    statusLabel: "In development — game project",
    image: "/images/workbench/alleycat-cover.jpg",
    imageCaption: "AlleyCat's own cover key art, from its repo — shown smaller here; the full-size piece lives in the project files.",
    note: "Founder Mode includes the creative bench too. No release date promised — world first, ship date when the world says so.",
  },
];

export const LIVE_NOW = WORKBENCH.filter((p) => p.playLink);
