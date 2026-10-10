/* ── Forge Mode core types ─────────────────────────────────────────── */

export interface ThemePalette {
  /** page background */
  bg: string;
  /** card / surface background */
  surface: string;
  /** main text */
  text: string;
  /** muted text */
  muted: string;
  /** brand accent */
  accent: string;
  /** text color on accent */
  onAccent: string;
  /** dark band color (footer / hero) */
  dark: string;
  /** text on dark */
  onDark: string;
}

/* ── Layout ──────────────────────────────────────────────────────────
 * A palette and a font pair are not a template; they are a coat of paint.
 * These are the axes that actually change what the page looks like: how the
 * hero is built, how the nav sits, how lists of things are arranged, how
 * sections are separated, and what order the story is told in.
 * 5 heroes × 4 navs × 5 card styles × 3 rhythms × section order.          */

/** How the top of the page is built. */
export type HeroStyle =
  | "fullbleed" // photo behind everything, words on top
  | "split"     // words on one side, photo in a plate on the other
  | "centered"  // photo behind, words centred down the middle
  | "band"      // short dark band, photo hung on one side
  | "type";     // no photo at all — big type plus a ticker of services

/** How the navigation sits on the page. */
export type NavStyle =
  | "bar"      // sticky blurred bar
  | "pill"     // floating rounded pill
  | "topline"  // contact strip above a solid bar
  | "rule";    // brand centred, links on a hairline beneath

/** How a list of things (services, specials, team…) is arranged. */
export type CardStyle =
  | "grid"    // even 3-up tiles
  | "ledger"  // numbered rows, price out to the right
  | "stack"   // full-width cards with an accent edge
  | "row"     // horizontal cards, marker on the left
  | "mosaic"; // uneven spans, first item leads

/** How one section is separated from the next. */
export type Rhythm = "banded" | "plain" | "ruled";

export interface ThemeLayout {
  hero: HeroStyle;
  nav: NavStyle;
  cards: CardStyle;
  rhythm: Rhythm;
  /** Order the one-page scroll tells the story in. Subset of the section
   *  ids; anything omitted keeps its default place at the end. */
  order?: readonly string[];
}

export interface Theme {
  id: string;
  name: string;
  industry: string;
  image: string;
  /** The page's structure. Omitted means the house default. */
  layout?: ThemeLayout;
  realImage?: string;
  blurb: string;
  palette: ThemePalette;
  fonts: { display: string; body: string };
  radius: string;
  mood: string;
  popular?: boolean;
  /** Short emotional descriptor — the positioning line ("Moody, black-and-brass, appointment-only"). */
  vibe?: string;
  /** Plain-language business use case — who this template is for. */
  useCase?: string;
  /** One-page conversion focus — shown as chips on the gallery card. */
  conversion?: string[];
  /** Label on the hero's primary CTA ("Book now", "Get a quote", "Order online"…). */
  cta?: string;
  /** 3–4 credibility markers for the trust strip under the hero. */
  trust?: string[];
  /** Part of the current expansion release (shows the "New" badge). */
  isNew?: boolean;
}

/** Shape of one industry's fallback copy in the content engine.
 *  Individual templates can override any slice of it per vibe — see
 *  src/data/vibeCopy.ts. */
export interface IndustryCopy {
  taglines: string[];
  services: { name: string; desc: string; price?: string }[];
  faqs: { q: string; a: string }[];
  specials: { title: string; desc: string; price?: string }[];
  about: (name: string) => string;
  intro: (name: string) => string;
  team: { name: string; role: string }[];
  news: { title: string; excerpt: string }[];
  captions: string[];
}

export interface Service {
  name: string;
  desc: string;
  price?: string;
}
export interface Testimonial {
  name: string;
  text: string;
  stars: number;
}
export interface Faq {
  q: string;
  a: string;
}
export interface TeamMember {
  name: string;
  role: string;
}
export interface Special {
  title: string;
  desc: string;
  price?: string;
}
export interface NewsItem {
  title: string;
  date: string;
  excerpt: string;
}
export interface HoursRow {
  days: string;
  time: string;
}
export interface GalleryItem {
  src: string;
  caption: string;
}

export interface SiteContent {
  businessName: string;
  industry: string;
  tagline: string;
  intro: string;
  about: string;
  address: string;
  phone: string;
  email: string;
  hours: HoursRow[];
  services: Service[];
  gallery: GalleryItem[];
  testimonials: Testimonial[];
  faqs: Faq[];
  specials: Special[];
  team: TeamMember[];
  news: NewsItem[];
  vibe: string;
}

/** What a human types into the brief form before the AI fills the rest. */
export interface Brief {
  businessName: string;
  address: string;
  phone: string;
  email: string;
  vibe: string;
  words: string; // the owner's own words / slogans
  notes: string;
}

/** Manual fill — every field maps 1:1 into the template. No AI, no
 *  generation, no guessing: blank fields simply fall back to the
 *  template's own placeholder copy. */
export interface ManualBrief {
  businessName: string;
  tagline: string;
  intro: string;
  about: string;
  address: string;
  phone: string;
  email: string;
  hours: HoursRow[];
  services: Service[];
}

export function blankManualBrief(): ManualBrief {
  return {
    businessName: "",
    tagline: "",
    intro: "",
    about: "",
    address: "",
    phone: "",
    email: "",
    // Blank rows, not sample hours: an untouched form must not publish a schedule
    // the owner never gave. Blank rows are dropped, so the site shows a placeholder.
    hours: [
      { days: "", time: "" },
      { days: "", time: "" },
      { days: "", time: "" },
    ],
    services: [
      { name: "", desc: "", price: "" },
      { name: "", desc: "", price: "" },
      { name: "", desc: "", price: "" },
    ],
  };
}

export interface PageDef {
  id: string;
  label: string;
}

/** A feature the customer actually picked in the Feature Closet, frozen at
 *  the moment they hit order. The id is the closet's; the name and price are
 *  copied so the order still reads correctly after the catalog changes, and
 *  so the staff portal never has to join against today's prices to answer
 *  "what did this person ask for?". */
export interface FeaturePick {
  id: string;
  name: string;
  /** what it added to the order, in dollars (0 = included) */
  price: number;
  /** which plan or tier covers it, for the portal's own language */
  includedIn: string;
}

export interface OrderRecord {
  id: string;
  kind: "customer" | "staff";
  templateId: string;
  templateName: string;
  pages: number;
  plan: "onetime" | "membership";
  amount: number;
  discountCode?: string;
  form: { customerName: string; customerEmail: string; customerPhone?: string } & Partial<Brief> & { manual?: ManualBrief };
  status: "pending" | "paid" | "demo" | "refunded";
  createdAt: string;
  manifestId?: string;
  chainRoot?: string;
  /** what the customer chose in the Feature Closet, and what it cost.
   *  Without this the studio collects a decision and throws it away. */
  features?: FeaturePick[];
  /** build total before any feature add-ons — lets the portal and the
   *  staff desk show "site $249 + features $300" instead of one opaque sum */
  buildAmount?: number;
  /** what the customer has to do next, surfaced on /portal */
  nextStep?: string;
  /** how the customer paid: full API checkout, or the payment-link fallback */
  checkoutVia?: "payment-link";
  /** manual confirmation trail — set by the owner in Admin → Orders */
  paidVia?: "manual";
  paidAt?: string;
  paidBy?: string;
  stripeSessionId?: string;
}

export interface LeadRecord {
  id: string;
  code: string;
  business: string;
  city: string;
  industry: string;
  privatelyOwned: boolean;
  established5yr: boolean;
  weakWebPresence: boolean;
  notes: string;
  stage: "researched" | "built" | "called" | "won" | "lost";
  owner: string;
  createdAt: string;
}

export interface CodeRecord {
  code: string;
  kind: "discount" | "staff" | "lead";
  value?: number; // percent off for discount codes
  note?: string;
  createdAt: string;
}

/* ── Sales intake — stamped applications (forge-mode-jobs → /intake) ──
 * Every partner fills the app on forge-mode-jobs and gets a server-minted
 * stamp code like FM-APP-[32 hex characters]. It links the application to /intake.
 * Verified codes unlock the Sales Training hub.                        */
export interface ApplicationRecord {
  id: string;
  code: string; // FM-APP- plus 128-bit hexadecimal stamp
  name: string;
  email: string;
  phone?: string;
  salesExperience?: string;
  selfEvaluation?: string[];
  availability?: string;
  why?: string;
  /** Market id from src/config/hiring.json — where the applicant wants to sell. */
  market?: string;
  /** Free-text city/country the applicant typed. */
  location?: string;
  /** Language code from src/config/hiring.json for contacting them. */
  language?: string;
  /** Applicant confirmed they may legally work where they live. */
  workAuthorization?: boolean;
  createdAt: string;
  /**
   * Hiring decisions belong to the owner. Applications are created "pending"
   * and only POST /api/applications/status (owner-only) can move them; the
   * server ignores any status a caller supplies.
   */
  status: "pending" | "approved" | "rejected" | "onboarded";
  statusUpdatedAt?: string;
  statusUpdatedBy?: string;
  /** Set when an older auto-assigned approval was corrected back to pending. */
  statusNote?: string;
  source?: string;
  trainingAccessedAt?: string;
  trainingAccessCount?: number;
  notes?: string;
}

/** A closed sale logged by a rep, with the commission math baked in.
 *  Pay structure (see src/config/pricing.json):
 *    template  — any page-count price from PAGE_PRICING
 *    custom    — off-template build, $500 minimum; owner-approved quote required
 *    base      = amount × 25%  (≥ $125 on a custom sale)
 *    bonus     = legacy-only; new sales receive no tiered-plan bonus
 *    total     = base for new sales; legacy ledger values may remain   */
export interface DealRecord {
  id: string;
  /** lead code (FM-XXXX) if this came out of the pipeline */
  leadCode?: string;
  business: string;
  kind: "template" | "custom";
  /** page count for template builds */
  pages?: number;
  /** what the customer paid */
  amount: number;
  /** Legacy monthly-tier value retained for older deals; new sales ignore it. */
  monthlyTier?: number | null;
  /** Legacy field retained when reading older ledger rows. It never earns a bonus. */
  sameDay?: boolean;
  commissionBase: number;
  commissionBonus: number;
  commissionTotal: number;
  /** rep who closed it */
  rep: string;
  status: "pending" | "paid";
  notes?: string;
  closedAt: string;
  createdAt: string;
}
