# Keep the Lights On — campaign status

**Route:** `/keep-the-lights-on`
**Content source:** `src/data/keepTheLightsOn.ts`
**Presented by:** Forge Mode Website Development Incorporated
**Organized by:** Dwayne Broussard (lead organizer; holds the GoFundMe) and Jodi Suire (co-organizer)
**Status:** Written and built. Not launched. The GoFundMe link is unset (`FUNDRAISER.url` in `src/data/keepTheLightsOn.ts`) until the launch gates in the checklist below are closed. The link was live from PR #33 and was unlinked on 2026-10-08 (red-team RT-06). Three videos are still missing.

---

## What this page is

A long-scroll campaign page for a Halloween candy fund. The argument, in
order:

0. **The walk** — the opening photograph. A mother and her son on their
   way to the store. Nothing about them looks like a statistic, and that
   is the point.
1. **The world we live in** — prices are up, trust in government is down,
   and the uncertainty lands hardest on families with the least room for
   it. Two things we can still agree on: nobody knows what the government
   does next, and children should be protected from it either way.
2. **The store** — a mother and her daughter at checkout, paying with a
   benefits card. She is doing everything right.
3. **The program** — SNAP is credited, not attacked. It is not the villain
   of this story.
4. **The list** — beginning in 2026, state by state, candy came off the
   list of what SNAP can buy. On most streets that is a footnote. On a
   street where nearly every house is on the program, it is not.
5. **The street** — empty bowls, dark porches, and a boy who knocks on
   four doors and comes home early.
6. **The table** — two people, one kitchen table, one notebook.
7. **The plan** — you give what you can, we buy in bulk, trucks bring it
   into the neighborhood, neighbors hand it out from their own front
   doors. Money only, never donated candy. Forge Mode takes $0. Receipts
   published.
8. **What the money does** — the trucks back in, the bags go to the
   neighbors, and on the thirty-first the whole block comes on at once.
9. **Who is hosting this** — Forge Mode, and what it takes out (nothing).
10. **In our own words** — three video slots.
11. **The closer** — one wordless photograph, then the ask.

The page is built so the *walk* carries the argument. No sentence is laid
over a photograph, and captions sit in white space underneath the image.

---

## The honesty rules this page is held to

These are enforced by `scripts/smoke.mjs`, not just by good intentions.

| Rule | How it is enforced |
|---|---|
| Donation destination is explicit | `FUNDRAISER.url` is currently empty, so the page does not render donation links. When configured, verify the destination is live and controlled by the organizer before promotion. |
| Preview state is derived | A draft banner renders only when `FUNDRAISER.url` is empty; `IS_PREVIEW` is derived from that value. |
| Collection claims match the configured state | The current page states that no fundraiser is connected. When a link is configured, the footer distinguishes a connected GoFundMe destination from the preview state; a configured link is not independent verification of organizer ownership or fundraiser status. |
| Videos are never faked | An unrecorded slot renders a labelled placeholder, never a dead player. |
| The policy claim is scoped and sourced | The only external factual claim is Louisiana's rule, linked to the Louisiana Department of Health, and explicitly described as Louisiana only — never a national ban. |
| Every photograph is described | Every image has authored `alt` text; the closing frame is deliberately silent (`alt=""` + `aria-hidden`). |
| Images are illustrative | The footer says so, and says no candy brand endorsement is implied. |

---

## To launch it

1. **Approve the wording.** The copy is a first pass written from the
   organizer's own account. It is expected to change.
2. **Verify the fundraiser link** in `FUNDRAISER.url` in
   `src/data/keepTheLightsOn.ts` against the organizer's live, controlled
   campaign before promoting it. Clearing the URL turns off donation links
   and restores the preview state.
3. **Record the three videos** and fill in `VOICES[].src`. The slots are
   founder-origin, founder-plan, and the organizer's close.
4. **Confirm the organizer credit** — Dwayne Broussard is listed as lead
   organizer and Jodi Suire as co-organizer; verify the spelling and
   fundraiser ownership before connecting or promoting a live link.
5. **Decide the closing line.** It currently reads *"Make sure no kid has
   to go through this again."* Alternates that were on the table:
   - *"Somebody's kid is standing here right now."*
   - *"He's not going to knock. The light's off."*

---

## Editing it

Everything a reader sees lives in `src/data/keepTheLightsOn.ts`:

| Export | Controls |
|---|---|
| `CAMPAIGN` | Title, subtitle, hashtag, organizer and host names |
| `FUNDRAISER` | The donation URL and platform label |
| `VOICES` | The three video slots — who, what it covers, and the embed URL |
| `POLICY` | The Louisiana rule: date, headline, body, scope, source link |
| `PROMISES` | The four commitments in section seven |
| `PHOTOS` | Which photograph appears in which beat |
| `IS_PREVIEW` | Derived from `FUNDRAISER.url` — do not set it by hand |

Images live in `public/images/keep-the-lights-on/` (25 files, ~5 MB,
re-encoded to 1600 px wide for the web). 24 came from the campaign
photography set; `boy-and-mother-to-store.jpg` is the opening frame.

---

## What this page is not

- It is not a charity. There is no 501(c)(3) and no fiscal sponsor. If one
  is secured later, the tax-deductibility line in the footer must change.
- It is not a political campaign and does not endorse a party, a candidate,
  or a policy position. It names a frustration that a lot of people share
  and then moves to something concrete that can be done regardless of how
  any of it is resolved.
- It is not a Forge Mode product. Forge Mode hosts and pays for the page
  and takes no portion of donations. Nothing here changes the website
  pricing, the rep commission, or the sales pipeline.
