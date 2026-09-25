/* ── Forge Mode Incorporated — single source of truth for the brand ──
 * Edit contact details here and they update across the whole site.   */

import pricing from "./pricing.json";

export const SITE = {
  name: "Forge Mode",
  legalName: "Forge Mode Incorporated",
  city: "Abbeville, Louisiana",
  phone: "(337) 296-4793",
  phoneHref: "tel:+13372964793",
  email: "ForgeModeIncorporated@gmail.com",
  slogan: "If the price is right, we'll start tonight.",
  guarantee: "24-hour builds",
} as const;

/** Pricing by page count. One-time buy includes a single Forge Mode pass.
 *  1–2 pages are one flat starter price; 3+ scales with size.          */
export const PAGE_PRICING: { pages: number; price: number }[] = [
  { pages: 1, price: 149 },
  { pages: 2, price: 149 },
  { pages: 3, price: 249 },
  { pages: 4, price: 329 },
  { pages: 5, price: 399 },
  { pages: 6, price: 469 },
  { pages: 7, price: 539 },
  { pages: 8, price: 609 },
  { pages: 9, price: 679 },
  { pages: 10, price: 749 },
];

export const MEMBERSHIP = {
  name: "Forge Membership",
  price: 49,
  cadence: "/month",
  perks: [
    "Unlimited Forge Mode editing on your live site",
    "Change anything — text, colors, images, sections — forever",
    "Priority 24-hour turnaround on new pages",
    "Free hosting walkthrough & domain help",
  ],
};

export const ONETIME_PERKS = [
  "Full site built from your brief in 24 hours or less",
  "One Forge Mode pass — tweak anything, then extract & own it",
  "You own the files. No hostage hosting, no forever fees",
  "Free walkthrough to put it online",
];

export function priceFor(pages: number): number {
  const row = PAGE_PRICING.find((p) => p.pages === pages);
  return row ? row.price : PAGE_PRICING[PAGE_PRICING.length - 1].price;
}

/* ── Custom builds + rep pay ──────────────────────────────────────────
 * The numbers live in ./pricing.json so the API server reads the very
 * same file. Change them there, not here.
 *
 *   • Custom (off-template) sale: $500 minimum, no cap.
 *   • Rep commission: 25% of the sale → $125 minimum on a $500 deal.
 *   • Monthly-plan bonus: flat $50 when a rep or partner signs up a
 *     customer on tier 3 or tier 4 of a monthly plan. It is not a
 *     same-day-close bonus and does not apply to the $49 plan or tier 2.
 *   • Trainee build: the practice site each trainee builds is a real
 *     $250+ value site (training language only — not a sale price).   */
export const CUSTOM_MIN = pricing.customBuildMinimum;
export const COMMISSION_RATE = pricing.commissionRate;
export const MONTHLY_PLAN_BONUS = pricing.monthlyPlanBonus;
export const MONTHLY_PLAN_BONUS_MIN_TIER = pricing.monthlyPlanBonusMinTier;
export const MONTHLY_PLAN_BONUS_MAX_TIER = pricing.monthlyPlanBonusMaxTier;
export const TRAINEE_SITE_VALUE = pricing.traineeSiteValue;

/** Only the top two monthly tiers qualify for the $50 bonus. */
export function qualifiesForMonthlyPlanBonus(monthlyTier: number | null | undefined): boolean {
  const tier = Number(monthlyTier);
  return Number.isInteger(tier) && tier >= MONTHLY_PLAN_BONUS_MIN_TIER && tier <= MONTHLY_PLAN_BONUS_MAX_TIER;
}

export interface CommissionBreakdown {
  /** what the customer paid */
  amount: number;
  /** 25% of amount */
  base: number;
  /** $50 when a tier 3 or tier 4 monthly plan is signed, else 0 */
  bonus: number;
  /** base + bonus */
  total: number;
}

/** Commission on any closed deal. Custom sales are floored at CUSTOM_MIN
 * before the split, so a rep can never book a custom job under $500. The
 * bonus is tied only to the qualifying monthly-plan tier, never timing. */
export function commissionFor(amount: number, monthlyTier: number | null | undefined, custom = false): CommissionBreakdown {
  const paid = Math.max(0, Number(amount) || 0);
  const sale = custom ? Math.max(CUSTOM_MIN, paid) : paid;
  const base = Math.round(sale * COMMISSION_RATE * 100) / 100;
  const bonus = qualifiesForMonthlyPlanBonus(monthlyTier) ? MONTHLY_PLAN_BONUS : 0;
  return { amount: sale, base, bonus, total: Math.round((base + bonus) * 100) / 100 };
}

/** Minimum rep take-home on a custom sale: 25% of $500 = $125. */
export const CUSTOM_MIN_COMMISSION = commissionFor(CUSTOM_MIN, null, true).base;

/* ── Additions — the upsell catalog (dossier §6) ─────────────────────
 * Fixed prices auto-fill; the rep's cut is the same 25% (page $18.75,
 * feature $37.50). Custom work is quoted by D like a new project —
 * no floor, no cap, same 25%.                                       */
export const ADDITION_PAGE_PRICE = pricing.additionPagePrice;
export const ADDITION_FEATURE_PRICE = pricing.additionFeaturePrice;
export const ADDITION_CATALOG: { id: "page" | "feature"; label: string; price: number; blurb: string }[] = [
  { id: "page", label: "New page", price: ADDITION_PAGE_PRICE, blurb: "A single new page on an existing site — gallery, menu, about the crew." },
  { id: "feature", label: "New feature", price: ADDITION_FEATURE_PRICE, blurb: "Booking flow, contact forms, a second location section." },
];
