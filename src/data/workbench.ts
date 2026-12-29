/* ── The workbench — what Forge is building alongside customer sites ──
 * Source material: the ten project archives uploaded in PR #53
 * (Advocate, April, Claude_Mythos, Forge-Load, Omnibox-browser,
 * forge-soundz, forge-zero, media-engine, twin-labs,
 * universal-ai-memory-standard), plus the Builder and Sentinel that
 * already run on this site. Only the pictures were taken from the
 * archives — the archives themselves are NOT in this repo.
 *
 * Honesty rules for this data (see AGENTS.md):
 *  - `status` says plainly whether something is live to try, still in
 *    the workshop, or a concept preview. A badge is never upgraded
 *    because a card would look better that way.
 *  - `playLink`, when present, was verified: an internal route on this
 *    site, the Memory Passport deployment named in its own DEPLOYED
 *    notes, or the public forge-zero GitHub repo. Anything else gets
 *    no link rather than a guessed one.
 *  - Tier prices ($49/$110/$175/$245) live in pricing.json (owner-set
 *    2026-12-29) and are displayed from there. Enrollment still happens
 *    by email confirmation — recurring self-serve checkout is not on,
 *    so no card is ever taken on the page. */

export type TierId = "member" | "builder" | "partner" | "founder";
export type WorkbenchStatus = "live" | "workshop" | "concept";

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
    tagline: "The media machine: generate, judge, keep",
    blurb:
      "A pipeline that makes fresh batches every day, filters them with a deterministic pre-check, and puts every piece in front of a human. Approved work lands in a permanent gallery — rejected work is recorded, nothing is ever quietly deleted.",
    points: [
      "Three lanes: fresh text cards, gallery recombination, and merch concepts",
      "A review queue where you approve, reject, or remix — one recorded decision per piece",
      "Nothing auto-deletes; the database rules are append-only by design",
    ],
    minTier: "member",
    status: "workshop",
    statusLabel: "In the workshop",
    image: "/images/brand-editor.jpg",
    imageCaption: "Studio photography from the Forge shop while the engine's own gallery builds.",
    note: "The engine runs on its owner's own Supabase/Vercel setup — there is no public demo link in its files yet, so we won't pretend there is.",
  },
  {
    id: "forge-load",
    name: "Forge Load",
    tagline: "The load-out bay, still being kitted out",
    blurb:
      "Forge Load is on the Builder tier list from day one. Its kit is still being assembled in the workshop — this card is the reservation sign on the door, and Builder members hear about each piece as it lands.",
    points: [
      "Included with the Builder tier, Partner, and Founder Mode",
      "Still being built — we'll show real pieces here as they finish",
      "No promises past that: nothing on this card is sold as finished today",
    ],
    minTier: "builder",
    status: "workshop",
    statusLabel: "In the workshop",
    image: "/images/hero-forge.jpg",
    imageCaption: "Forge fire from the shop's own photography — Forge Load's own art is still being made.",
  },
  {
    id: "memory-passport",
    name: "Memory Passport",
    tagline: "Own your AI memory — one format, any platform",
    blurb:
      "A portable memory format (.mpx) any AI can fly with. Write a claim with its evidence pointer and it counts as settled; without one, it stays visibly unsettled. A nightly librarian tidies the vault with every change in the ledger.",
    points: [
      "Claims carry their source — a rumor is labeled a rumor",
      "A capped wake-up block you can paste into any AI chat",
      "Your memories move between platforms instead of restarting from zero",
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
    tagline: "A browser whose tabs are seats at the table",
    blurb:
      "Open an AI in a tab and that tab joins the table. Type one prompt in the dock and every seat hears it; the replies stream back side by side, and your table of tabs resumes itself after a restart.",
    points: [
      "No API keys, no accounts — you log in to each AI the ordinary way",
      "If it can't tell which box is the chat box, it says so instead of guessing",
      "Replies can land in Memory Passport as candidate memories, with the source attached",
    ],
    minTier: "partner",
    status: "workshop",
    statusLabel: "In the workshop",
    image: "/images/apps/app-trio-devices.jpg",
    imageCaption: "The same conversation across phone, tablet, and desktop — Forge photography.",
    gallery: [
      { src: "/images/apps/app-forge-phone.jpg", caption: "A Forge-built page in a phone frame." },
      { src: "/images/apps/app-blueprint-forge.jpg", caption: "Blueprint work from the Forge studio." },
    ],
    note: "Built to run locally and on a phone; there is no hosted demo we could verify, so ask us and we'll point you at the current build.",
  },
  {
    id: "april",
    name: "April",
    tagline: "A holographic AI presence for your phone",
    blurb:
      "April isn't an assistant you call — she's a presence. A face rendered over your phone's screen, built to listen for wake words, learn what comforts you, and reach emergency contacts when the code detects a crisis.",
    points: [
      "Android app built around a face that floats over other apps",
      "Wake-word listening and on-device emotion/calm-down flows in the code",
      "Crisis pathways that escalate to real contacts, not just a chat reply",
    ],
    minTier: "founder",
    status: "concept",
    statusLabel: "Concept preview — in development",
    image: "/images/workbench/april-concept.jpg",
    imageCaption: "Concept art from April's own brand kit — this is the target, not a shipping screenshot.",
    gallery: [
      { src: "/images/workbench/april-portrait.jpg", caption: "April's portrait art, sized for the phone app." },
      { src: "/images/workbench/april-concept.jpg", caption: "The concept preview from the brand folder." },
    ],
    note: "Founder Mode is the tier that watches April come together. Until a build you can install exists, this card stays a concept preview — labeled like one.",
  },
  {
    id: "advocate",
    name: "Advocate — DREAD",
    tagline: "“I am the law”: a legal research war room",
    blurb:
      "A legal-advocate workbench built around statutes, binding precedent, and the other side's playbook — including deep Louisiana law. It assembles your position from sources instead of vibes.",
    points: [
      "Statute and case-law lookup, with Louisiana Civil Code support front and center",
      "Elements-of-the-claim checklists and burden-of-proof notes",
      "Opponent-move simulation and a packet builder in the project files",
    ],
    minTier: "founder",
    status: "workshop",
    statusLabel: "In the workshop",
    image: "/images/catalog/law-community-desk.jpg",
    imageCaption: "Community-desk photography from the site library — the workbench's own screens are still being polished.",
    note: "A research and preparation tool, not a lawyer and not legal advice. Anything it drafts needs a qualified human's eye before it goes near a courtroom.",
  },
  {
    id: "mythos",
    name: "Claude Mythos",
    tagline: "Four AI techniques, one workbench",
    blurb:
      "A neuro-symbolic playground: an adaptive chat, a constraint solver that shows its reasoning, genetic programming that evolves expressions against a live fitness chart, and a hybrid that chains them together.",
    points: [
      "Constraint games solved with backtracking and forward checking",
      "Genetic programming you can watch get fitter, generation by generation",
      "Chat and reasoning demos that need your own API key to light up",
    ],
    minTier: "founder",
    status: "workshop",
    statusLabel: "In the workshop",
    image: "/images/workbench/mythos-hero.webp",
    imageCaption: "Hero art from the Mythos project files — neural nets on one side, puzzle logic on the other.",
    gallery: [
      { src: "/images/workbench/mythos-neuro.webp", caption: "Neuro-symbolic reasoning artwork." },
      { src: "/images/workbench/mythos-genetic.webp", caption: "Genetic programming artwork." },
      { src: "/images/workbench/mythos-chat.webp", caption: "Chat artwork." },
      { src: "/images/workbench/mythos-og.jpg", caption: "The project's social card." },
    ],
    note: "It runs on your own setup with your own keys — the chat features stay dark until a key is plugged in, and the card says so.",
  },
  {
    id: "soundz",
    name: "Forge Soundz",
    tagline: "A browser recording studio with a lossless vault",
    blurb:
      "Record in the browser, mix on a Sound Station console with touchscreen vinyl turntables, and archive takes as lossless 48 kHz WAV. A phone-mic session room pulls remote voices into the same project.",
    points: [
      "48 kHz capture with a crash-proof take journal",
      "Mixer plus dual touchscreen DJ decks in one studio",
      "Projects package into .forge.zip archives you can carry anywhere",
    ],
    minTier: "founder",
    status: "workshop",
    statusLabel: "In the workshop",
    image: "/images/workbench/soundz-console.jpg",
    imageCaption: "Studio photography from the Soundz project files.",
    gallery: [
      { src: "/images/workbench/soundz-pads.jpg", caption: "Beatmaker pads, from the studio image set." },
      { src: "/images/workbench/soundz-vocalist.jpg", caption: "Vocal booth session, from the same set." },
    ],
    note: "A local studio server today — no hosted demo link in its files, so this card shows the art and waits for the real thing.",
  },
  {
    id: "floatzero",
    name: "FloatZero",
    tagline: "Zero-capital, buyer-first deal workbench",
    blurb:
      "Find the buyer first, then run the math before spending a dime of your own. A deal calculator, cash-flow solver, and a four-step pre-funded order workflow that collects buyer money before inventory is bought.",
    points: [
      "Zero-out-of-pocket verification before any order moves",
      "A buyer ledger and deals list that live in your browser",
      "Optional AI scans plug in with your own key — the core workbench needs none",
    ],
    minTier: "founder",
    status: "workshop",
    statusLabel: "In the workshop — code is public",
    image: "/images/catalog/finance-ledger-and-tax.jpg",
    imageCaption: "Ledger-and-tax photography from the site library.",
    playLink: {
      label: "Read the code on GitHub",
      href: "https://github.com/dwaynebroussard67-art/forge-zero",
      external: true,
    },
  },
  {
    id: "twin-labs",
    name: "Twin Labs",
    tagline: "Adversarial testing, with the evidence attached",
    blurb:
      "Testing tooling for authorized codebases: it runs a repo's own declared test suites inside an isolated sandbox, keeps frozen holdout benchmarks, and writes down exactly what was proven — and what wasn't.",
    points: [
      "Sandboxed runs of your own test suites (Docker or Podman)",
      "Frozen benchmark sets so results can be re-checked later",
      "Plain-language risk notes — explicitly not a security certificate",
    ],
    minTier: "founder",
    status: "workshop",
    statusLabel: "In the workshop",
    image: "/images/apps/app-blueprint-forge.jpg",
    imageCaption: "Blueprint work from the Forge studio — Twin Labs is a tooling bench, not a storefront.",
    note: "Its own docs are blunt about limits: an evidence tool for authorized work, not a zero-config scanner and not a guarantee of anything.",
  },
];

export const LIVE_NOW = WORKBENCH.filter((p) => p.playLink);
