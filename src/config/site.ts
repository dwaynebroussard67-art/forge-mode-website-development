/* ── Forge Mode Incorporated — single source of truth for the brand ──
 * Edit contact details here and they update across the whole site.   */

export const SITE = {
  name: "Forge Mode",
  legalName: "Forge Mode Incorporated",
  city: "Abbeville, Louisiana",
  phone: "(337) 296-4793",
  phoneHref: "tel:+13372964793",
  // TODO(owner): put your personal email address here — it shows in the
  // footer, contact page and on every order confirmation.
  email: "builds@forgemode.site",
  slogan: "If the price is right, we'll start tonight.",
  guarantee: "24-hour builds",
} as const;

/** Pricing by page count. One-time buy includes a single Forge Mode pass. */
export const PAGE_PRICING: { pages: number; price: number }[] = [
  { pages: 1, price: 149 },
  { pages: 2, price: 229 },
  { pages: 3, price: 299 },
  { pages: 4, price: 379 },
  { pages: 5, price: 449 },
  { pages: 6, price: 519 },
  { pages: 7, price: 589 },
  { pages: 8, price: 659 },
  { pages: 9, price: 729 },
  { pages: 10, price: 799 },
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
