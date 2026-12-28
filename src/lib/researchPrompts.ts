/* ── Arena prompts — the two paste-able handoffs out of the console ────
 *
 * Research and publishing both end at an Arena AI session, because that
 * is where agents with web access and this repo checked out actually run:
 *
 *   Research tab  → "find me N businesses in this area/radius" prompt.
 *                   Paste into Arena; the agent returns verified packets.
 *   Publish button → "build this business's website" prompt carrying the
 *                   full verified packet. Paste into Arena (or open the
 *                   same packet in the Build Studio) to start the build.
 *
 * There is deliberately no fake deep link pretending to open Arena with
 * a prompt pre-filled — no such public URL scheme is used here. The
 * console generates the text, the rep copies it, Arena does the work.
 *
 * This module is pure (no imports, no storage) so the exact prompt text
 * can be unit-checked outside the browser.
 */

export const RESEARCH_CRITERIA = [
  "privately owned",
  "5+ years in business",
  "no strong web presence",
] as const;

export interface ResearchBatchSpec {
  /** City/state or ZIP the radius is measured from. */
  area: string;
  radiusMiles: number;
  /** Target number of accepted packets (usual ask: 10–15). */
  count: number;
  trade?: string;
  notes?: string;
  /** Single-business requests keep working: the named business to research. */
  business?: string;
}

export const BATCH_DEFAULTS: ResearchBatchSpec = { area: "", radiusMiles: 25, count: 15 };
export const RADIUS_OPTIONS = [5, 10, 15, 25, 50, 100];

/** Minimal structural view of a forge-mode-intel/1 envelope — enough to
 *  address the publish prompt without importing the transport types. */
export interface PublishIntelLike {
  business?: {
    name?: string;
    category?: string;
    city?: string;
    state?: string;
    address?: string;
    founded_year?: string | number | null;
    founded_text?: string;
  };
  contact?: { phone?: string; email?: string };
  verification?: Record<string, string>;
  source?: { packet?: string; slug?: string };
  markdown?: string;
}

export function buildArenaResearchPrompt(spec: ResearchBatchSpec): string {
  const area = String(spec.area || "").trim();
  const radius = Math.max(1, Math.round(Number(spec.radiusMiles) || 25));
  const count = Math.min(25, Math.max(1, Math.round(Number(spec.count) || 15)));
  const trade = String(spec.trade || "").trim();
  const notes = String(spec.notes || "").trim();
  const isBatch = area.length > 0;

  const lines = [
    "Run Forge Mode research now. Find real local businesses that deserve a website — and prove it with sources.",
    "",
    isBatch
      ? `## The ask`
      : `## The ask — one business`,
    ...(isBatch
      ? [
          `- Area: ${area}`,
          `- Radius: within ${radius} miles of that area`,
          `- Target: up to ${count} accepted research packets (however many genuinely pass — never pad the number)`,
        ]
      : [`- Business: ${String(spec.business || "").trim() || "(see notes)"}`]),
    ...(trade ? [`- Trade / category focus: ${trade}`] : []),
    ...(notes ? [`- Rep notes: ${notes}`] : []),
    "",
    "## Fixed criteria — do not change, broaden, or relax these",
    "A business becomes a packet only if ALL THREE are verified with dated sources:",
    "1. Privately owned (sole proprietor, partnership, LLC, family-owned). Exclude government, public companies, and chain HQs.",
    "2. At least 5 years in business (founding year, \"since\" statement, anniversary article, or license aged 5+ years).",
    "3. No strong web presence: no live own-domain website with original content. Directory/Google/Facebook listings alone still pass.",
    "Anything that cannot be evidenced is `unverified`; anything the evidence contradicts is `rejected`. Both are normal, honest outcomes — log them and move on.",
    "",
    "## How to run it",
    "1. Dedupe first: check the existing ledger (`ledger.jsonl` in Forge-mode-research, and the candidates already in `research-data/feed.json` in forge-mode-website-development) by name + location. Skip anything already examined.",
    "2. Source candidates inside the radius from city/county directories and licensing registries, chamber member lists, local \"best of\" lists, anniversary stories, and map/directory listings as leads only.",
    "3. Verify each candidate against all three criteria with sources you actually opened: URL + access date today + exactly what it proves. An accepted packet needs ≥3 sources across ≥2 distinct domains.",
    "4. Write one packet per accepted business following PACKET_TEMPLATE.md (identity, parameter verification, web-presence audit, why they deserve a website, outreach, site plan, evidence log). Every factual cell cites its source number; fields with no source say `not found` — never guess a phone, email, owner, or founding date. Email is desired, not required: \"not found — use phone\" never disqualifies.",
    "5. Append one ledger row per candidate examined (accepted, unverified, rejected, or duplicate) — misses included.",
    "6. Export the delivery: a `forge-mode-feed/1` feed (schema, generated, count, candidates with slug/name/city/state/category/phone/founded_year/packet/intel) plus one `forge-mode-intel/1` envelope per accepted business (schema, generated, source, business, contact, verification, all seven sections, full packet markdown). In the Forge-mode-research repo also run its gate (`python3 tools/validate.py`) and portal builder; in forge-mode-website-development mirror the result into `research-data/feed.json` + `research-data/intel/<slug>.json`.",
    "",
    "## Report back",
    `How many packets were accepted (target was ${isBatch ? count : 1}), their names/locations, every miss with its one-line reason, and the gate output. Stop only when the gate passes or you can show exactly which evidence is missing.`,
  ];
  return lines.join("\n");
}

export function buildArenaPublishPrompt(intel: PublishIntelLike): string {
  const b = intel.business || {};
  const slug = String(intel.source?.slug || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const name = String(b.name || "this business").trim();
  const where = [b.city, b.state].filter(Boolean).join(", ");
  const verified = Object.entries(intel.verification || {})
    .filter(([, v]) => /^verified$/i.test(String(v)))
    .map(([k]) => k);
  const packet = String(intel.markdown || "").trim() || "(packet markdown was empty — ask the console for a fresh copy)";

  const lines = [
    `Build a Forge Mode website in Arena AI for ${name}${where ? ` (${where})` : ""}.`,
    "",
    "## Where this goes",
    "You are working in dwaynebroussard67-art/forge-mode-website-development. Build the site as a complete, standalone static website (plain HTML/CSS/JS, no build step) in `builds/<slug>/` — index page plus any pages the packet's site plan calls for, shared styles/scripts, and a short README noting the packet this was built from. You may borrow visual direction from the repo's template library and prototypes, but the deliverable is the standalone build a rep can preview and hand to the customer.",
    ...(slug ? [`- Slug: \`${slug}\` → build folder: \`builds/${slug}/\``] : []),
    ...(intel.source?.packet ? [`- Source packet: \`${intel.source.packet}\``] : []),
    ...(verified.length ? [`- Verified by research: ${verified.join(" · ")}`] : []),
    "",
    "## The rules that make this a Forge Mode build",
    "1. Use ONLY facts in the packet below. Name, category, address, phone, founding year, hours, services — if the packet says `not found`, leave it out or write \"call for details\". Never invent a phone number, email, owner name, testimonial, price, or founding date.",
    "2. Every site is an assistant to the business, not a brochure: click-to-call phone, tappable address/directions, clear hours, the real service list, and one obvious contact action. Absorb everything the packet evidences about how this owner actually works.",
    "3. Pages and sections follow the packet's Suggested Site Plan. Tone should fit the trade and town, in the owner's own words where the packet quotes them.",
    "4. Responsive, fast, no external trackers or stock-photo claims presented as the real business. Photos only if the packet evidences them; otherwise clean type, colour, and layout carry the design.",
    "5. Finish by reporting: files created, pages included, every fact that had to be omitted as `not found`, and the one-line preview command (e.g. serve `builds/<slug>/`).",
    "",
    "## Verified research packet",
    "",
    packet,
  ];
  return lines.join("\n");
}
