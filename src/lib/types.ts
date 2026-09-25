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

export interface Theme {
  id: string;
  name: string;
  industry: string;
  image: string;
  realImage?: string;
  blurb: string;
  palette: ThemePalette;
  fonts: { display: string; body: string };
  radius: string;
  mood: string;
  popular?: boolean;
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
    hours: [
      { days: "Monday – Friday", time: "8:00 AM – 6:00 PM" },
      { days: "Saturday", time: "8:00 AM – 2:00 PM" },
      { days: "Sunday", time: "Closed" },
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

export interface OrderRecord {
  id: string;
  kind: "customer" | "staff";
  templateId: string;
  templateName: string;
  pages: number;
  plan: "onetime" | "membership";
  amount: number;
  discountCode?: string;
  form: { customerName: string } & Partial<Brief> & { manual?: ManualBrief };
  status: "pending" | "paid" | "demo";
  createdAt: string;
  manifestId?: string;
  chainRoot?: string;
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
 * Every partner fills the app on forge-mode-jobs and gets a stamp code
 * like FM-APP-XXXXXX. That code is the only key that opens /intake.
 * Verified codes unlock the Sales Training download.                  */
export interface ApplicationRecord {
  id: string;
  code: string; // FM-APP-XXXXXX — the stamp/key
  name: string;
  email: string;
  phone?: string;
  salesExperience?: string;
  selfEvaluation?: string[];
  availability?: string;
  why?: string;
  createdAt: string;
  status: "pending" | "approved" | "rejected" | "onboarded";
  source?: string;
  trainingAccessedAt?: string;
  trainingAccessCount?: number;
  notes?: string;
}

/** A closed sale logged by a rep, with the commission math baked in.
 *  Pay structure (see src/config/pricing.json):
 *    template  — any page-count price from PAGE_PRICING
 *    custom    — off-template build, $500 minimum, no cap
 *    base      = amount × 25%  (≥ $125 on a custom sale)
 *    bonus     = $50 flat when a tier 3 or tier 4 monthly plan is signed
 *    total     = base + bonus                                          */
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
  /** monthly plan tier sold with the close; only 3 or 4 earns the bonus */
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
