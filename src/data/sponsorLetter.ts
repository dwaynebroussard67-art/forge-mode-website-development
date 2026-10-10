/* ── Keep the Lights On — the open letter to the candy industry ───────
 *
 * Public page: /sponsors. The letter is written to be copied into an
 * email by a human, so the body is kept as plain paragraphs rather than
 * JSX — `letterParagraphs` is also what the "copy letter text" button
 * puts on the clipboard.
 *
 * Two rules this file exists to enforce:
 *   1. No company is named anywhere on this page. Every seat is blank
 *      until a partner says yes in writing.
 *   2. There is no contact list here. Corporate and newsroom contacts
 *      live on the staff-gated /outreach page, because publishing the
 *      names of companies we merely *asked* would turn an invitation
 *      into pressure.
 */

import { SITE } from "../config/site";
import { CAMPAIGN, FUNDRAISER } from "./keepTheLightsOn";

/** Who signs the letter. Confirm before publishing. */
export const FOUNDER = "Dwayne Broussard";

export const SPONSOR_INTRO = {
  eyebrow: "An open letter",
  headline: "An open invitation to everyone who makes candy.",
  lede:
    "When SNAP stopped covering candy in state after state, the people who make candy lost a customer — and the poorest neighborhoods in America lost Halloween. We think there is one obvious fix, and it is a good deal for everybody standing in it. Here is our letter, open for anyone to read.",
} as const;

/** The blank seats. Nobody is named until they choose to be. */
export const SEATS: readonly { id: string; label: string; ask: string; open: boolean }[] = [
  {
    id: "founding",
    label: "Founding partner",
    ask: "Manufacturers & brands — the seat is open and it is the one that sets the tone.",
    open: true,
  },
  {
    id: "retail",
    label: "Retail & wholesale",
    ask: "A real bulk rate may be the single most valuable thing anyone gives us.",
    open: false,
  },
  {
    id: "freight",
    label: "Freight & logistics",
    ask: "Move pallets for us and the freight line stops eating the candy budget.",
    open: false,
  },
  {
    id: "local",
    label: "Local & regional business",
    ask: "Sponsor a single neighborhood in your own city. Put your name on that street.",
    open: false,
  },
];

/** The ask, as a list. Four ways to say yes, cheapest first. */
export const ASKS: readonly { title: string; body: string }[] = [
  {
    title: "A wholesale price",
    body:
      "Honestly, this may be the most useful thing on the list. Cut us a real bulk rate and our dollars go further than any press release could make them go.",
  },
  {
    title: "Product",
    body: "Sealed cases, shipped to our staging points.",
  },
  {
    title: "Freight",
    body: "If you can move pallets, that is money going into candy instead of into trucks.",
  },
  {
    title: "Sponsorship of a single neighborhood",
    body: "Pick one. Put your name on it.",
  },
];

/** What we offer back. */
export const OFFERS: readonly { title: string; body: string }[] = [
  {
    title: "Your mark on everything we make",
    body:
      "On this page, on the trucks, and in every interview we get. We will tell everyone who listens that you showed up.",
  },
  {
    title: "Full approval over representation",
    body:
      "Your brand, your art direction, every asset, every placement — in writing, before anything runs.",
  },
  {
    title: "Public accounting",
    body:
      "Receipts, allocation, and households served are published after Halloween night, including what did not go to plan.",
  },
];

/** Why a brand team would say yes. Six reasons, no spin. */
export const REASONS: readonly { n: string; title: string; body: string }[] = [
  {
    n: "1",
    title: "It is your season",
    body:
      "Halloween is the highest-volume candy window of the year. A goodwill story lands when attention is already pointed at the category.",
  },
  {
    n: "2",
    title: "It is a recovery, not a handout",
    body:
      "You are not offsetting a scandal. You are restoring access that a policy change removed. That is a clean narrative with no defensive posture in it.",
  },
  {
    n: "3",
    title: "You control the representation",
    body:
      "Written approval on every use of your marks, every asset, every placement. We deliberately shipped this page with zero logos to prove we mean it.",
  },
  {
    n: "4",
    title: "The accounting is public",
    body:
      "Receipts, allocation, households served — all published. Nothing you attach your name to can surprise you later.",
  },
  {
    n: "5",
    title: "A wholesale discount costs margin, not cash",
    body:
      "The lowest-friction yes on the list. No foundation approval, no grant cycle, no budget line. Just a price.",
  },
  {
    n: "6",
    title: "Nobody gets named without saying yes",
    body:
      "We will not publish that you were asked, and we will not publish a decline. If you pass, nobody ever knows you were in the conversation.",
  },
];

/* ── The letter, in plain text ────────────────────────────────────────
 * Kept as an array of paragraphs so the page and the clipboard get the
 * exact same words. `{{date}}` is filled at render time.              */
export const LETTER_PARAGRAPHS: readonly string[] = [
  `My name is ${FOUNDER}. I run a small company called ${CAMPAIGN.host}. I am writing about a fundraiser I set up, which my sister, ${CAMPAIGN.coOrganizer}, is co-organizing, and I am going to make this short, because you are busy and the ask is simple.`,

  "Beginning in 2026, a growing list of states stopped allowing candy to be purchased with SNAP benefits. The rules differ state to state and a few have been paused in court, but the direction is clear. In most of those states the benefit amount did not change — only what it can buy did.",

  "You already know what that did to your Halloween volume. I would like to talk about what it did to a street.",

  "In a neighborhood where most households are on assistance, candy coming off the eligible list does not mean families buy it with other money. It means the porch light stays off. And the kids on that block find out, door by dark door, exactly how poor their neighborhood is.",

  "I know that walk. I grew up poor in a way most people would rather not picture — food out of trash cans, toys out of trash bins, clothes under the Christmas tree and real gratitude for them. When you live like that, anything free is enormous. One handful of candy on one night is proof to a child that the world has something in it for them too.",

  "So we are raising money to buy the candy those neighborhoods can no longer buy, and to get it onto their porches so that they can hand it out from their own doors. Not a charity truck parked at the end of the street — the neighbors themselves, with full bowls. The dignity matters as much as the candy.",

  "We take no donated candy, only money, because we will not create a chain of custody that somebody could tamper with. Everything is purchased factory-sealed through licensed retailers and distributors, delivered by carriers, and handed out by vetted staff and neighborhood volunteers. " +
    `${CAMPAIGN.hostShort} takes zero dollars from the fund.`,

  "Here is what we are asking you for. Any one of these helps: a wholesale price — honestly, this may be the most useful thing on the list; product, in sealed cases shipped to our staging points; freight, if you can move pallets; or sponsorship of a single neighborhood. Pick one. Put your name on it.",

  "And here is what we are offering. We will tell everyone who listens that you showed up. Your mark goes on this page, on the trucks, and in every interview we get. We will grant you full approval over how your brand is represented, and we will not use a single logo of yours until you have said yes in writing — which is why this page currently has none on it.",

  "You lost a line of revenue this year to a policy decision you did not make. The families on these streets lost something too, and they had even less say in it. There is a version of this where the people who make candy are the reason those lights come back on.",

  "I would like that to be the story. I think you would too.",
];

/** The letter as one block of text, for the clipboard button. */
export function letterText(): string {
  return [
    `Open letter — to the candy manufacturers, retailers and distributors of the United States`,
    "",
    ...LETTER_PARAGRAPHS,
    "",
    `${FOUNDER}`,
    `Founder, ${CAMPAIGN.host}`,
    `${SITE.email} · ${SITE.phone}`,
    "",
    `${CAMPAIGN.title} — an initiative by ${CAMPAIGN.organizer} and ${CAMPAIGN.coOrganizer}. ${IS_PREVIEW_TEXT()}`,
  ].join("\n\n");
}

function IS_PREVIEW_TEXT(): string {
  return FUNDRAISER.url
    ? `Donations are collected through ${FUNDRAISER.platform}.`
    : "No fundraiser is connected yet; this letter is a draft for review.";
}

/** Mailto for the "talk to us" button, pre-filled with the subject only. */
export function sponsorMailto(): string {
  const subject = encodeURIComponent(
    `${CAMPAIGN.title} — partnership enquiry from a candy brand`
  );
  return `mailto:${SITE.email}?subject=${subject}`;
}
