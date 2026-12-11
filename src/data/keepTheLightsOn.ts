/* ── Keep the Lights On — campaign content ────────────────────────────
 *
 * Every word, image and link a visitor reads on /keep-the-lights-on
 * lives in this file. The page renders from it, so copy can be edited
 * without touching layout, and the honesty rules below can be checked
 * in one place.
 *
 * ── What is true today, and what this file must not claim ────────────
 *
 * The fundraiser URL is configured below and the campaign page renders
 * donation links to that destination. Confirm the destination is still live
 * before promoting the campaign. A missing URL automatically puts the page
 * back into its preview/no-donation state.
 *
 * Imagery note: the photographs in this campaign are illustrative
 * artwork, not photographs of real families receiving real candy, and
 * the trucks carry original campaign graphics. The page says so.
 *
 * Policy note: the only external factual claim on the page is the
 * Louisiana SNAP restriction below. It is sourced, linked, and scoped to
 * Louisiana. Do not widen it into a national claim.
 */

/** Who is behind the campaign. */
export const CAMPAIGN = {
  title: "Keep the Lights On",
  subtitle: "A Halloween candy fund for the streets that can’t afford one.",
  tagline: "#KeepHalloweenHappy",
  /** Lead organizer. Holds the GoFundMe campaign. */
  organizer: "Dwayne Broussard",
  /** Co-organizer. Brought the idea up; co-organizes the campaign. */
  coOrganizer: "Jodi Suire",
  host: "Forge Mode Website Development Incorporated",
  hostShort: "Forge Mode",
} as const;

/** The donation destination. `url` stays empty until the fundraiser is
 *  actually live — an empty string is a feature, not an oversight. */
/* Typed as strings, not literals: with `as const` the url is the literal
 * "https://gofund.me/…", so `FUNDRAISER.url === ""` (IS_PREVIEW below) fails
 * to type-check and the unconnected-state guard silently becomes dead code. */
export const FUNDRAISER: { readonly url: string; readonly platform: string } = {
  /** GoFundMe campaign link for Keep the Lights On. Unlinked on purpose
   *  until the launch gates in docs/KEEP_THE_LIGHTS_ON.md are closed
   *  (red-team RT-06, owner decision). Restore https://gofund.me/05b9e2c41
   *  only then. */
  url: "",
  platform: "GoFundMe",
};

/** Filled in when the videos exist. `src` stays empty until then, and the
 *  page shows the slot's purpose instead of a broken player. */
export const VOICES: readonly {
  id: string;
  who: string;
  role: string;
  blurb: string;
  /** Embed URL (YouTube/Vimeo/self-hosted). Empty = not recorded yet. */
  src: string;
}[] = [
  {
    id: "founder-origin",
    who: "The founder",
    role: "Forge Mode",
    blurb:
      "Four doors and then you go home. Growing up below the line, and why a free handful of candy was never a small thing.",
    src: "",
  },
  {
    id: "founder-plan",
    who: "The founder",
    role: "The plan, plainly",
    blurb:
      "Where every dollar would go, why we would never take donated candy, and why Forge Mode takes no portion of it.",
    src: "",
  },
  {
    id: "organizer-close",
    who: "Jodi Suire",
    role: "Co-organizer",
    blurb: "Jodi closes it out in her own words.",
    src: "",
  },
];

/** The Louisiana rule, exactly as the state describes it. */
export const POLICY = {
  label: "The rule, precisely",
  effective: "February 18, 2026",
  headline: "A payment restriction — not a candy ban.",
  body:
    "Louisiana’s SNAP Food Restriction Waiver took effect February 18, 2026. SNAP benefits in Louisiana can no longer buy soft drinks, energy drinks, or candy. It does not change who qualifies or how much a household receives, and families may still buy those items with cash, debit, or other funds.",
  /** Two-year federal pilot; restricts only these three categories. */
  scope:
    "It is a two-year pilot, it is Louisiana only, and it covers three categories — nothing else in the grocery basket changed.",
  sourceLabel: "Read the Louisiana Department of Health guidance",
  sourceUrl: "https://ldh.la.gov/page/snap-food-restriction-waiver",
  sourceNote:
    "This page describes Louisiana only. Rules, definitions, and legal status differ from state to state and change often — so we will always say which state we mean.",
} as const;

/** Hard commitments the campaign is held to. These are not styling. */
export const PROMISES: readonly { title: string; body: string }[] = [
  {
    title: "Money only. Never donated candy.",
    body:
      "Nothing comes out of a stranger’s pantry. Factory-sealed product, ordered through licensed suppliers, so there is no point in the chain where a tamperer gets close to a child.",
  },
  {
    title: "Forge Mode takes $0.",
    body:
      "Not a fee, not expenses, not a penny. Forge Mode pays for this page and the artwork, and takes nothing back out of the fund.",
  },
  {
    title: "Receipts published.",
    body:
      "Every purchase, every street served, every dollar accounted for — posted on this page after Halloween night, including what did not go to plan.",
  },
  {
    title: "Neighbors hand it out.",
    body:
      "Not a charity van at the end of the street. Pallets go to the people who live there, and they fill their own bowls and answer their own doors. The dignity matters as much as the candy.",
  },
];

/* ── The photographs. All illustrative. `alt` is written for a reader
 *    who cannot see the image, not as a caption. */
const IMG = "/images/keep-the-lights-on";
export const PHOTOS = {
  masthead: `${IMG}/forge-mode-hq.jpg`,
  walkToStore: `${IMG}/boy-and-mother-to-store.jpg`,
  grocery: `${IMG}/snap-grocery.jpg`,
  policy: `${IMG}/policy-signing.jpg`,
  darkDoor: `${IMG}/dark-door-before.jpg`,
  kitchenTable: `${IMG}/origin-kitchen-table.jpg`,
  truckBacking: `${IMG}/truck-backing-in.jpg`,
  flowing: `${IMG}/candy-flowing-neighborhood.jpg`,
  litStreet: `${IMG}/lit-street-after.jpg`,
  joy: `${IMG}/child-joy-closeup.jpg`,
  parent: `${IMG}/mother-relief.jpg`,
  walking: `${IMG}/parents-walking-kids.jpg`,
  studio: `${IMG}/forge-mode-studio.jpg`,
  closer: `${IMG}/tragedy-final.jpg`,
  convoy: `${IMG}/truck-convoy-highway.jpg`,
  fleet: `${IMG}/truck-fleet-lineup.jpg`,
  distribution: `${IMG}/professional-distribution.jpg`,
  kids: `${IMG}/kids-receiving-candy.jpg`,
  truckLights: `${IMG}/truck-forgemode-lights.jpg`,
  truckArrival: `${IMG}/truck-arrival-neighborhood.jpg`,
  truckAerial: `${IMG}/truck-aerial-dusk.jpg`,
  truckHighway: `${IMG}/truck-highway-dusk.jpg`,
  truckChocolate: `${IMG}/truck-chocolate-fleet.jpg`,
  truckRainbow: `${IMG}/truck-rainbow-fleet.jpg`,
  truckHappy: `${IMG}/truck-keep-halloween-happy.jpg`,
} as const;

/** True while the fundraiser is unconnected. Drives the draft banner. */
export const IS_PREVIEW = !FUNDRAISER.url.trim();
