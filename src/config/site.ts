/* ── Forge Mode Incorporated — single source of truth for the brand ──
 * Edit contact details here and they update across the whole site.   */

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
