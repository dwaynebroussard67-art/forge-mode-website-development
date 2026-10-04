import { templates, getTemplate } from "../data/templates";
import { groupList } from "../data/templateGroups";
import { sampleFor } from "../data/sampleBusinesses";
import type { Brief, Theme } from "./types";

/* ── The five questions ───────────────────────────────────────────────
 * A site is mostly decided by five facts: what the business is, what
 * it's called, what it wants the visitor to do, what it should feel
 * like, and what the owner actually says. Everything else — palette,
 * hero style, section order, CTA language, service list, FAQ, hours
 * block — follows from those five answers through plain rules.
 *
 * NO AI IS INVOLVED. This module is deterministic: same answers in, same
 * website out, on any machine, offline, with no model, no key and no
 * per-build cost. The scoring below is the whole "intelligence" and it
 * is 100% auditable — which matters when the output is a customer's
 * storefront.
 *
 * A local model, when one is reachable, is used later and only to
 * rewrite wording (Builder → /api/generate). Structure, template choice
 * and price are already settled by the time it's invited in.        */

export interface IntakeAnswers {
  /** industry / template-group id, or "" when they're not sure yet */
  kind: string;
  /** what's on the sign */
  name: string;
  /** what the site should make people do */
  goal: GoalId;
  /** the feel they want */
  vibe: VibeId;
  /** their own words — becomes the tagline */
  words: string;
  /** how big the site should be (set on question five) */
  pages: number;
}

export const EMPTY_ANSWERS: IntakeAnswers = {
  kind: "",
  name: "",
  goal: "call",
  vibe: "bold",
  words: "",
  pages: 3,
};

/* ── question 3: what should the site make people do? ───────────────── */

export type GoalId = "call" | "book" | "order" | "quote" | "visit" | "reserve" | "adopt" | "donate";

export interface Goal {
  id: GoalId;
  label: string;
  hint: string;
  /** words we look for in a template's conversion focus + CTA */
  match: string[];
  /** language handed to the content engine as the visitor's job to be done */
  note: string;
}

export const GOALS: Goal[] = [
  { id: "call", label: "Call the shop", hint: "Phone-first trades, repair and service businesses", match: ["call", "phone", "estimate"], note: "Phone calls are the goal — put the number everywhere it can be tapped." },
  { id: "book", label: "Book an appointment", hint: "Salons, barbers, clinics, tattoo and grooming", match: ["book", "appointment", "consult", "schedule", "chair"], note: "Booking is the goal — services, chair times and a booking CTA up top." },
  { id: "order", label: "Order online", hint: "Food, bakeries, meat markets and retail", match: ["order", "pickup", "menu", "preorder", "shop", "shipping", "tray"], note: "Ordering is the goal — menu or list first, pickup window and hours close behind." },
  { id: "quote", label: "Get a quote", hint: "Contractors, lawn care, cleaning and hauling", match: ["quote", "estimate", "site walk", "consultation", "haul"], note: "Quote requests are the goal — proof of work, service area and a short form." },
  { id: "visit", label: "Walk in and visit", hint: "Bars, diners, boutiques and storefronts", match: ["visit", "walk-in", "hours", "reservations", "store"], note: "Foot traffic is the goal — hours, location and what's on today." },
  { id: "reserve", label: "Reserve or join a waitlist", hint: "Breeders, kennels, catteries, hatcheries", match: ["reserve", "waitlist", "deposit", "litter", "chicks", "stud", "hatch"], note: "Reservations are the goal — deposit terms, health records and the waitlist form." },
  { id: "adopt", label: "Adopt or foster", hint: "Shelters and rescues", match: ["adopt", "foster", "volunteer", "transport", "shelter"], note: "Adoption and fostering are the goal — animals first, process second, donate third." },
  { id: "donate", label: "Get donations or volunteers", hint: "Rescues, ministries and community programs", match: ["donate", "sponsor", "volunteer", "partner", "support"], note: "Support is the goal — where the money goes, and an easy way to give it." },
];

export function goalOf(id: GoalId): Goal {
  return GOALS.find((g) => g.id === id) ?? GOALS[0];
}

/* ── question 4: what should it feel like? ─────────────────────────── */

export type VibeId = "bold" | "warm" | "clean" | "classic" | "earth";

export interface VibeChoice {
  id: VibeId;
  label: string;
  hint: string;
  swatches: string[];
}

export const VIBES: VibeChoice[] = [
  { id: "bold", label: "Dark & bold", hint: "Night-shift energy — strong contrast, loud accents", swatches: ["#0b0b0d", "#1e1e23", "#e0a13a"] },
  { id: "warm", label: "Warm & friendly", hint: "Approachable, sun-faded, family-shop", swatches: ["#fdf7ef", "#ffffff", "#c2683a"] },
  { id: "clean", label: "Clean & modern", hint: "Clinical quiet — whites, cool accents, air", swatches: ["#f6f8fa", "#ffffff", "#2f7d8c"] },
  { id: "classic", label: "Classic & trusted", hint: "Serif, rules, ledger rows — old money", swatches: ["#f7f4ee", "#fffdf8", "#7a5c2e"] },
  { id: "earth", label: "Earthy & handmade", hint: "Workshop warmth, clay, canvas and grass", swatches: ["#f6f1e8", "#fffcf6", "#4a6b57"] },
];

export function vibeOf(id: VibeId): VibeChoice {
  return VIBES.find((v) => v.id === id) ?? VIBES[0];
}

/* ── rules ──────────────────────────────────────────────────────────── */

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** perceived lightness of a hex colour, 0 (black) … 1 (white) */
function lightness(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** hue in degrees */
function hueOf(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const d = max - min;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

const SERIFS = [
  "Libre Baskerville", "Cormorant Garamond", "Playfair Display", "Fraunces", "Italiana",
  "Yeseva One", "Bodoni Moda", "DM Serif Display", "Lora", "Libre Caslon Text", "Cinzel",
  "Bitter", "Zilla Slab", "Ultra", "Quicksand", "Manrope",
];

const isWarmHue = (h: number) => h < 65 || h > 330;
const isCoolHue = (h: number) => h > 150 && h < 300;

/** How well one template matches the customer's vibe answer (0–100). */
export function vibeScore(t: Theme, vibe: VibeId): number {
  const bg = lightness(t.palette.bg);
  const accentHue = hueOf(t.palette.accent);
  const serif = SERIFS.includes(t.fonts.display);
  const round = parseFloat(t.radius) || 0;
  const dark = 1 - bg;

  switch (vibe) {
    case "bold":
      return dark * 70 + (isWarmHue(accentHue) ? 15 : 5) + (serif ? 5 : 10);
    case "warm":
      return bg * 45 + (isWarmHue(accentHue) ? 35 : 0) + (round >= 12 ? 12 : 0) + (serif ? 4 : 2);
    case "clean":
      return bg * 40 + (isCoolHue(accentHue) ? 30 : 0) + (round >= 12 ? 18 : 4) + (serif ? 2 : 12);
    case "classic":
      return bg * 40 + (serif ? 32 : 0) + (round <= 6 ? 18 : 4) + (dark > 0.6 ? 0 : 8);
    case "earth":
      return bg * 35 + (isWarmHue(accentHue) ? 22 : 0) + (t.mood.toLowerCase().match(/hand|honest|heritage|farm|rustic|craft|garden|grass|family/) ? 24 : 4) + (round >= 8 ? 10 : 3);
    default:
      return 20;
  }
}

/** How well one template matches the chosen goal (0–100). */
export function goalScore(t: Theme, goal: GoalId): number {
  const g = goalOf(goal);
  const hay = `${(t.conversion ?? []).join(" ")} ${t.cta ?? ""} ${t.useCase ?? ""}`.toLowerCase();
  const hits = g.match.filter((w) => hay.includes(w)).length;
  return Math.min(100, hits * 28);
}

export interface IntakeResult {
  theme: Theme;
  pages: number;
  brief: Brief;
  /** same category, ranked next — the "flip through other looks" list */
  alternates: Theme[];
  /** the industry group the winner came from */
  groupId: string;
  /** plain-English explanation of why this template won */
  reason: string;
}

/** Deterministic tie-break so the same answers always pick the same page. */
function seedOf(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * Five answers in, a finished website out. No network, no model, no
 * randomness: the ranking is a pure function of the catalog and the
 * answers, so the same customer always lands on the same page.
 */
export function resolveIntake(a: IntakeAnswers): IntakeResult {
  const pool = a.kind ? templates.filter((t) => t.industry === a.kind) : templates;
  const seed = seedOf(`${a.name}|${a.goal}|${a.vibe}|${a.words}`);

  const ranked = pool
    .map((t, i) => {
      const industry = a.kind ? 120 : 0;
      const goal = goalScore(t, a.goal);
      const vibe = vibeScore(t, a.vibe);
      /* tiny deterministic jitter breaks ties without ever being random */
      const jitter = ((seed >> (i % 12)) % 7);
      return { t, score: industry + goal * 1.2 + vibe + jitter };
    })
    .sort((x, y) => y.score - x.score);

  const theme = ranked[0]?.t ?? templates[0];
  const pages = Math.min(10, Math.max(1, Math.round(a.pages)));

  const goal = goalOf(a.goal);
  const vibe = vibeOf(a.vibe);
  const brief: Brief = {
    businessName: a.name.trim(),
    address: "",
    phone: "",
    email: "",
    vibe: `${vibe.label.toLowerCase()} — ${goal.note}`,
    words: a.words.trim(),
    notes: "",
  };

  const groupId = theme.industry;
  const reason = [
    a.kind ? `it's built for ${theme.industry.toLowerCase()}` : `it suits ${theme.industry.toLowerCase()} businesses`,
    `it leads with “${theme.cta ?? theme.name}” which matches “${goal.label.toLowerCase()}”`,
    `and its palette reads ${vibe.label.toLowerCase()}`,
  ].join(", ");

  return {
    theme,
    pages,
    brief,
    alternates: ranked.slice(1, 5).map((r) => r.t),
    groupId,
    reason,
  };
}

/* ── persistence ──────────────────────────────────────────────────────
 * The answers are the customer's, not ours: they survive a reload, a
 * template swap and a trip through the Builder.                    */

export const INTAKE_KEY = "fm_intake";
export const INTAKE_SEEN_KEY = "fm_intake_seen";

export function saveIntake(a: IntakeAnswers): void {
  try {
    localStorage.setItem(INTAKE_KEY, JSON.stringify(a));
  } catch {
    /* private mode — the quiz still works, it just won't be remembered */
  }
}

export function loadIntake(): IntakeAnswers | null {
  try {
    const raw = localStorage.getItem(INTAKE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<IntakeAnswers>;
    return {
      kind: typeof parsed.kind === "string" ? parsed.kind : "",
      name: typeof parsed.name === "string" ? parsed.name : "",
      goal: (GOALS.some((g) => g.id === parsed.goal) ? parsed.goal : "call") as GoalId,
      vibe: (VIBES.some((v) => v.id === parsed.vibe) ? parsed.vibe : "bold") as VibeId,
      words: typeof parsed.words === "string" ? parsed.words : "",
      pages: Number.isFinite(parsed.pages) ? Math.min(10, Math.max(1, Number(parsed.pages))) : 3,
    };
  } catch {
    return null;
  }
}

export function clearIntake(): void {
  try {
    localStorage.removeItem(INTAKE_KEY);
  } catch {
    /* ignore */
  }
}

export function markIntakeSeen(): void {
  try {
    sessionStorage.setItem(INTAKE_SEEN_KEY, "1");
    localStorage.setItem(INTAKE_SEEN_KEY, new Date().toISOString().slice(0, 10));
  } catch {
    /* ignore */
  }
}

/** Should the landing quiz open itself? Yes once per session, and only
 *  for a visitor who hasn't answered it in the last 30 days. */
export function shouldAutoOpenIntake(): boolean {
  try {
    if (sessionStorage.getItem(INTAKE_SEEN_KEY)) return false;
    const seen = localStorage.getItem(INTAKE_SEEN_KEY);
    if (!seen) return true;
    const days = (Date.now() - new Date(seen).getTime()) / 86_400_000;
    return !Number.isFinite(days) ? true : days > 30;
  } catch {
    return false;
  }
}

/** The five questions, in the order they're asked. Kept here so the UI,
 *  the tests and the docs can't drift apart. */
export const QUESTIONS = [
  { n: 1, key: "kind", title: "What kind of business is this?", help: "Pick the shelf it belongs on — we'll flip to the right book." },
  { n: 2, key: "name", title: "What's the name on the sign?", help: "Exactly how it should appear. You can change it any time." },
  { n: 3, key: "goal", title: "What should the site make people do?", help: "One job. Everything above the fold serves it." },
  { n: 4, key: "vibe", title: "What should it feel like?", help: "Same words, completely different shop. Pick the feeling." },
  { n: 5, key: "words", title: "Say it in your own words.", help: "One line you'd put on the front door — it becomes your headline." },
] as const;

/** Convenience for the quiz result screen and the Builder handoff. */
export function previewNameFor(a: IntakeAnswers, theme: Theme): string {
  return a.name.trim() || sampleFor(theme);
}

/** Every group, for the question-one picker. */
export function intakeGroups() {
  return groupList();
}

export { getTemplate };
