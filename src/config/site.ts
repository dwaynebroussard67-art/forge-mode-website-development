/* ── Forge Mode Development — single source of truth for the brand ──
 * Edit contact details here and they update across the whole site.   */

import pricing from "./pricing.json";

export const SITE = {
  name: "Forge Mode",
  legalName: "Forge Mode Development",
  domain: "forgemodedevelopment.com",
  url: "https://forgemodedevelopment.com",
  city: "Abbeville, Louisiana",
  contactHref: "mailto:ForgeModeIncorporated@gmail.com",
  email: "ForgeModeIncorporated@gmail.com",
  slogan: "If the price is right, we'll start tonight.",
} as const;

/* ── No-API pay link (public — NOT a secret) ──────────────────────────
 * A Stripe Payment Link (https://buy.stripe.com/...) that customers click
 * to pay while no API host is deployed. This URL is PUBLIC — it is the same
 * link a customer would tap in a text message — so it is safe to keep here
 * in the frontend code. It is NOT a secret key; never put sk_... here.
 *
 * Recommended link setup (Stripe Dashboard → Payment Links → Create link):
 *   • One product with "customer sets the price" ON, so the buyer types the
 *     exact total the Builder shows them ($149–$749+).
 *   • Collect email at checkout (Stripe default) so each payment can be
 *     matched to its customer by hand until the API is deployed.
 * Leave "" and the Stripe button is hidden; if manual payment methods are
 * also blank, the site shows the phone number instead. */
export const STRIPE_PAY_LINK = "";

/* ── Manual payments (public handles — NOT secrets) ───────────────────
 * Cash App / Zelle / PayPal for taking money with zero infrastructure:
 * no API, no webhook, no new services. These are the same handles a
 * customer would see on an invoice, so they are safe to keep in the
 * frontend code. The customer puts their name + total in the payment note,
 * then emails the screenshot to SITE.email; the owner confirms by hand.
 * Leave a field "" and its button hides itself. */
export const MANUAL_PAY = {
  /** "$YourTag" → button opens https://cash.app/$YourTag */
  cashapp: "$deadmanwalkin79",
  /** phone or email enrolled with Zelle → shown as "Zelle us at ..." */
  zelle: "",
  /** full https://paypal.me/... link → button opens it */
  paypal: "",
};

/** Turns "$YourTag" into the tappable https://cash.app/$YourTag link. */
export function cashAppUrl(tag: string): string {
  return `https://cash.app/$${tag.trim().replace(/^\$/, "")}`;
}

export const PAGE_PRICING: { pages: number; price: number }[] = Object.entries(pricing.pagePricing).map(([pages, price]) => ({
  pages: Number(pages),
  price,
}));

export const MEMBERSHIP = {
  name: "Forge Membership",
  price: pricing.membershipPrice,
  cadence: "/month",
  perks: [
    "Forge Mode editing for supported text and styling",
    "Downloadable site files remain yours if you cancel",
    "Help with requested changes or pages, with scope and timing agreed first",
    "Hosting guidance by request; hosting and domain charges are separate",
  ],
};

/* ── Monthly tiers — the "stay with the forge" ladder ─────────────────
 * Owner-published prices (2026-12-29) for the four tiers shown on
 * /doing-now. They live in pricing.json beside membershipPrice (Member
 * matches it by design — the audit enforces the alignment). These are
 * published display prices: a tier is added by email conversation and
 * confirmed before anything charges, because recurring self-serve
 * checkout is not enabled yet. No server pay/enrollment rule reads
 * these numbers; the retained commission monthlyPlanBonus stays inert. */
export const MONTHLY_TIERS: {
  id: "member" | "builder" | "partner" | "founder";
  name: string;
  price: number;
  cadence: string;
}[] = [
  { id: "member", name: "Member", price: Number(pricing.monthlyTiers?.member ?? pricing.membershipPrice), cadence: "/month" },
  { id: "builder", name: "Builder", price: Number(pricing.monthlyTiers?.builder ?? 110), cadence: "/month" },
  { id: "partner", name: "Partner", price: Number(pricing.monthlyTiers?.partner ?? 175), cadence: "/month" },
  { id: "founder", name: "Founder Mode", price: Number(pricing.monthlyTiers?.founder ?? 245), cadence: "/month" },
];

/* ── Sentinel monitoring plans ───────────────────────────────────────
 * Prices live in pricing.json so the API and the page cannot drift. The
 * capabilities below mirror the enforced tiers in server/sentinelMonitor.mjs:
 * Watch = schedule + alerts + history, Auto-Heal adds repair proposals and
 * approved deploys, Agency adds 20 sites, white-label reports and API access. */
export const SENTINEL_PLANS: {
  id: "watch" | "autoheal" | "agency";
  name: string;
  price: number;
  cadence: string;
  sites: number;
  popular?: boolean;
  perks: string[];
}[] = [
  {
    id: "watch",
    name: "Sentinel Watch",
    price: Number(pricing.sentinelTiers?.watch?.price ?? 29),
    cadence: "/month",
    sites: 1,
    perks: [
      "Scans every hour, day, or week — your choice",
      "Email and signed-webhook alerts on degradation",
      "90-scan history per site with check-level detail",
      "Integrity-manifest checks when a site carries one",
      "Printable integrity report",
    ],
  },
  {
    id: "autoheal",
    name: "Sentinel Auto-Heal",
    price: Number(pricing.sentinelTiers?.autoheal?.price ?? 79),
    cadence: "/month",
    sites: 1,
    popular: true,
    perks: [
      "Everything in Watch",
      "Repair proposals for deterministic defects",
      "Side-by-side review before anything ships",
      "Approved deploys through your own deploy hook, HMAC-signed",
      "Priority position in the repair queue",
    ],
  },
  {
    id: "agency",
    name: "Agency Sentinel",
    price: Number(pricing.sentinelTiers?.agency?.price ?? 199),
    cadence: "/month",
    sites: 20,
    perks: [
      "Everything in Auto-Heal",
      "Up to 20 monitored client sites",
      "White-label printable reports",
      "API access with a per-site manage key",
      "Priority repair queue",
    ],
  },
];

export const ONETIME_PERKS = [
  "A site built from your brief, with scope and delivery timing confirmed before work begins",
  "Forge Mode editing for supported text and styling, then export your files",
  "You keep the exported files and choose where to host them",
  "Sentinel monitoring is sold separately; the free manual audit is always available",
];

export function priceFor(pages: number): number {
  const row = PAGE_PRICING.find((p) => p.pages === pages);
  return row ? row.price : PAGE_PRICING[PAGE_PRICING.length - 1].price;
}

/* ── Custom builds + rep pay ──────────────────────────────────────────
 * The numbers live in ./pricing.json so the API server reads the very
 * same file. Change them there, not here.
 *
 *   • Custom (off-template) sale: $500 minimum; scope and quote require owner approval.
 *   • One-rep sale commission: 25% of the recorded sale amount → $125 on a $500 deal.
 *   • Team sale: 45% total split evenly (22.5% per rep), when a second active rep is recorded on the sale.
 *   • The $50 tier 3/4 monthly-plan bonus is retained as a future threshold
 *     only. No tiered monthly customer product is currently offered; the API
 *     ignores client-supplied monthly tiers and awards no such bonus.
 *   • The trainee gift is a public concept preview with no assigned dollar value. */
export const CUSTOM_MIN = pricing.customBuildMinimum;
export const COMMISSION_RATE = pricing.commissionRate;
export const TEAM_COMMISSION_RATE = Number(pricing.teamCommissionRate ?? 0.45);
export const TEAM_REP_COMMISSION_RATE = TEAM_COMMISSION_RATE / 2;

export interface CommissionBreakdown {
  /** agreed sale amount */
  amount: number;
  /** base share of the agreed amount */
  base: number;
  /** Reserved for historical records; no monthly-plan bonus is active. */
  bonus: number;
  /** base commission only */
  total: number;
}

/** Current commission on a logged deal. Custom sales are floored at
 * CUSTOM_MIN before the split. Tiered monthly products are not offered, so
 * the retained legacy monthlyTier argument cannot award a bonus. */
export function commissionFor(amount: number, _monthlyTier: number | null | undefined, custom = false): CommissionBreakdown {
  const sale = custom ? Math.max(CUSTOM_MIN, Math.max(0, Number(amount) || 0)) : Math.max(0, Number(amount) || 0);
  const base = Math.round(sale * COMMISSION_RATE * 100) / 100;
  return { amount: sale, base, bonus: 0, total: base };
}

/** Minimum rep take-home on a custom sale: 25% of $500 = $125. */
export const CUSTOM_MIN_COMMISSION = commissionFor(CUSTOM_MIN, null, true).base;

/* ── Additions — the upsell catalog (dossier §6) ─────────────────────
 * Fixed prices auto-fill; the rep's cut is the same 25% (page $18.75,
 * feature $37.50). Custom work needs owner-approved pricing and is subject
 * to the API sanity limit.                                          */
export const ADDITION_PAGE_PRICE = pricing.additionPagePrice;
export const ADDITION_FEATURE_PRICE = pricing.additionFeaturePrice;
export const ADDITION_CATALOG: { id: "page" | "feature"; label: string; price: number; blurb: string }[] = [
  { id: "page", label: "New page", price: ADDITION_PAGE_PRICE, blurb: "A single new page on an existing site — gallery, menu, about the crew." },
  { id: "feature", label: "New feature", price: ADDITION_FEATURE_PRICE, blurb: "Booking flow, contact forms, a second location section." },
];
