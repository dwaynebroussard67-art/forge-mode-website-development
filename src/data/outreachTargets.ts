/* ── Keep the Lights On — sponsor outreach worksheet ──────────────────
 *
 * Backs the staff-gated /outreach page.
 *
 * ── Why this file ships EMPTY ───────────────────────────────────────
 *
 * It would be easy to paste in a list of candy company press addresses
 * and call this page finished. We do not, for two reasons:
 *
 *   1. **Nothing here is researched for you.** This repo has no
 *      independent web research and no contact verification, by design.
 *      A stale or wrong address in a published-looking roster is worse
 *      than an empty one, because somebody will use it.
 *   2. **A contact list is not a public document.** Publishing which
 *      companies were *asked* — let alone which declined — turns an
 *      invitation into pressure. The roster lives behind the staff gate
 *      and starts blank, and a human fills it in.
 *
 * The roster is edited in the browser and persists to localStorage, with
 * JSON export/import so it can be handed off or reviewed. See
 * `docs/KEEP_THE_LIGHTS_ON.md`.
 */

/** The kinds of organisation worth approaching, cheapest yes first. */
export const OUTREACH_CATEGORIES = [
  {
    id: "wholesale",
    label: "Retail & wholesale",
    why: "A real bulk rate is the single highest-leverage ask — it multiplies every donated dollar without anyone cutting a cheque.",
    ask: "A wholesale price on sealed cases.",
  },
  {
    id: "manufacturer",
    label: "Manufacturers & brands",
    why: "Product, and the founding-partner seat that gives the campaign something to point at.",
    ask: "Sealed cases shipped to a staging point, or a founding sponsorship.",
  },
  {
    id: "freight",
    label: "Freight & logistics",
    why: "Keeps the shipping line from eating the candy budget.",
    ask: "Move pallets to the staging point.",
  },
  {
    id: "local",
    label: "Local & regional business",
    why: "The easiest yes, and the one that makes a single street feel like it belongs to somebody.",
    ask: "Sponsor one neighborhood in your own city.",
  },
  {
    id: "press",
    label: "Press & newsroom",
    why: "Coverage is how the next partner hears about this. Not a replacement for the letter — it runs after one is signed.",
    ask: "A newsroom contact, for once there is something to report.",
  },
] as const;

export type OutreachCategoryId = (typeof OUTREACH_CATEGORIES)[number]["id"];

/** Where a conversation actually stands. */
export const OUTREACH_STATUSES = [
  { id: "todo", label: "Not contacted" },
  { id: "sent", label: "Letter sent" },
  { id: "talking", label: "In conversation" },
  { id: "yes", label: "Said yes" },
  { id: "no", label: "Said no" },
  { id: "silent", label: "No response" },
] as const;

export type OutreachStatusId = (typeof OUTREACH_STATUSES)[number]["id"];

/** One row of the roster. Everything except `id` is typed by a human. */
export interface OutreachTarget {
  id: string;
  /** Company or organisation name. */
  company: string;
  category: OutreachCategoryId;
  status: OutreachStatusId;
  /** The human who would receive the letter, if we have one. */
  contactName: string;
  contactEmail: string;
  /** Where the letter was sent from — an address, a form, a portal. */
  channel: string;
  /** Free notes. Never published. */
  notes: string;
  /** ISO date of the last touch. */
  updatedAt: string;
}

export const ROSTER_STORAGE_KEY = "fm_outreach_roster";

/** Rules that must hold for every row, shown on the page next to the data. */
export const OUTREACH_RULES: readonly string[] = [
  "Nobody is named on the public page without written permission. A “yes” is the only thing that ever becomes public.",
  "A decline is never published, and never repeated outside this roster. The word “no” stays in here.",
  "We never publish that a company was asked. Asking is not news, and treating it as news is how an invitation becomes pressure.",
  "The letter is the letter. Approved wording goes out unchanged — edit the source in src/data/sponsorLetter.ts, not the email.",
  "No donated candy, ever. The ask is money, product at wholesale, or freight — never a pantry collection.",
  "Every promise made in an email is a promise the public page has to keep. If a rep offers something new, the page changes first.",
];
