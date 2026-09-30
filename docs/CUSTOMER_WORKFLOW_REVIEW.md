# Customer Workflow Review + Competitive Teardown

*Reviewed 29 Sep 2026 against the live build (`npm start`), by playing the
flow as a real customer — typing into real inputs, clicking real buttons,
paying, and then checking what the business actually received.*

Reproduce any time with:

```bash
npm start          # site :5173 + API :8787
npm run journey    # plays the whole customer journey and reports friction
```

`npm run journey` builds the real bundle, drives it in jsdom with real user
events, hits the real API, and asserts the things a person would notice. It
prints a pass/fail per step and writes `docs/CUSTOMER_JOURNEY_FINDINGS.json`.

---

## 1. The verdict

The engine is genuinely good. The template variety guard, the offline content
engine, the provenance ledger, Forge Mode, the rep pipeline — that machinery
is real and it's better than most of what's in this category.

**The problem was the funnel wrapped around it.** The site could build an
excellent website and could not reliably complete a single sale.

When I played it as Ray, a tyre-shop owner in Abbeville, I hit **4 blockers
and 5 high-severity problems before a single dollar changed hands.** The worst
of them were not bugs. They were decisions that looked fine in code review and
were invisible to everyone who hadn't tried to buy a website as a stranger.

| | Before | After |
| --- | --- | --- |
| Blockers | 4 | **0** |
| High | 5 | **0** |
| Medium | 1 | **0** |
| Console errors | 0 | 0 |

All of it is fixed in this branch and verified by re-running the walkthrough.

---

## 2. What the customer actually experienced

### Step 1–3 · Landing, pricing, gallery

Fine. Prices are visible, the gallery has all 20 industry filters, 44 distinct
templates. No complaints.

### Step 4 · The studio — where it went wrong

I typed "Ray's Tire & Alignment" into the brief and hit *Forge my site*.

**It built me a barbershop.** Template: *"The Chair — Barbershop"*. Not
because anything was broken — because the studio never asked what kind of
business I was, and defaulted to whatever template was first in the list.

This is the single most expensive thing in the review. The auto-detection
already existed in `src/lib/intel.ts` (`detectIndustryKey`) — it was only
ever called on the staff research-ingest path. A customer typing their own
business name never triggered it.

Ray would have seen a tyre shop wearing a barber shop's skin, been told
nothing, and either paid for it or — far more likely — lost confidence in
everything else on the page.

**Also:** the first screen was nine input boxes. No question, no promise,
no idea what was about to happen. Wix opens with *"what will you use this
for?"* because that one answer drives every screen after it.

### Step 6 · The Feature Closet — where it went really wrong

I opened the closet, which looked like a proper catalog. 71 feature cards.

**59 of the 71 were roadmap items.** Not one of them had a price. The
default view showed them all equally, so it read as a store and behaved like
a wishlist. 83% of the shop was not for sale.

Then I picked two features and saved.

**They vanished.** Not on the order. Not in the payload. Not in the API.
Not on the staff desk. `selectedFeatures` lived in React state, was rendered
into a badge showing a count, and was thrown away when the drawer closed. The
customer's selection was cosmetic.

### Step 7–8 · Payment, and what the business received

Checkout worked and produced a real order. But the order contained:

```
id, kind, templateId, templateName, pages, plan, amount,
form, status, createdAt, manifestId, chainRoot
```

No features. The salesperson picking up this order has no idea what to
build beyond "a three-page barber site." Everything Ray chose was gone.

### Step 9 · After paying — nothing

There is no customer portal. I checked every route and every link in the
application: **zero** customer-facing destinations for someone who has paid.

Ray paid, was shown a sentence containing a phone number, and was dropped
back on the studio. No receipt, no status, no record, no way back. Wix,
Squarespace, GoHighLevel and every agency client portal all give the paying
customer a dashboard. We gave them a confirmation toast.

---

## 3. What the competition does — and what I took

I went and looked at how the big names structure this. Nine patterns were
worth stealing; I took five, and deliberately left four.

### Took it

**1. Wix — ask the purpose question first, and use the answer everywhere.**
Wix's onboarding asks what the site is for before anything else [1][2]. It
then carries that answer into template selection, features, and settings.
→ Became **Step 1 of the studio**: a 20-industry picker, plus a
"from your brief, this looks like an auto repair business — **Use it**"
suggestion derived from the existing `detectIndustryKey`. Never applied
silently; guessing wrong quietly is what got us here.
Ray now gets *Honest Wrench — Auto Repair* on one click.

**2. Wix / Squarespace — reduce the choice before showing the prices.**
Squarespace's AI generates several homepage options and lets you pick the
direction, then extends that theme to the rest of the site [3]. Webflow's
onboarding asks role → account type → experience level → site type in
sequence [4]. The pattern: *questions first, catalog second.*
→ Became a **"Which of these is you?"** chooser at the top of `/pricing` —
three questions, three answers, each anchoring to the relevant plan. The
page still shows all six products; it just stops being six unlabelled prices.

**3. GoHighLevel — the client portal shows three things and only three.**
The Client Portal is a branded login where the customer sees their
materials and documents [5]. Agency platforms like OnRamp boil it down to
*"what's been completed, what's due next, and what they need to do"* [6].
Wix Studio ships the same idea as a "client workspace" with a resource kit
— video walkthroughs and a PDF handover [7].
→ Became **`/portal`**. Order number + email/phone, no password (nobody
creates a password for a $249 website). Three panels in a fixed order:
**Where it is** (5-stage timeline with "you are here"), **What you ordered**
(including the feature list, priced), **What happens next** (with the phone
number). Linked from the footer and straight out of the checkout
confirmation.

**4. Wix — a portal login and a recoverable cart are the same thing.**
Wix's docs are precise: a cart is only *recoverable* when the visitor is
logged in and the email is known [8]. Identity is the difference between
"we can email you" and "we have nothing."
→ The portal requires order id **and** the contact detail captured on the
order. Wrong contact returns 404. Guessing an order number gets you nothing.
The endpoint returns a trimmed record — never the staff list, never another
order.

**5. GoHighLevel Snapshots — build once, deploy per customer.**
A snapshot is a reusable pre-configured account; deploying one cuts client
onboarding from 8–40 hours to 20–60 minutes [9]. This is exactly what
`server/pipeline.mjs` + `server/specSite.mjs` already do, and the research
is strong independent validation of that architecture. Worth keeping.

### Deliberately did not take

**Wix's abandoned-cart email sequence.** Their timing is tuned for a store
with a cart, a catalogue and repeat customers [10]. A local owner buying one
website is not a shopper who forgot a purchase — they're a person deciding
whether to trust you. Automating "you left something behind" at that moment
reads as pressure, not service. The 3 AM phone line is a better instrument.

**Wix's template lock-in after publish.** Wix warns you can't swap a template
once published [1]. That's a retention tactic, not a UX principle. Our
position — you own the files, Forge Mode can change anything — is more
honest and more defensible in this market. Don't copy the lock.

**A 14-day free trial.** Squarespace gates on trial [3]. We can't: the
product *is* the build, and a trial means a build we might not get paid for.
24 hours or the price is wrong is a stronger promise and a better filter.

**Checkout progress bars.** Wix uses them [11]. With one product and three
fields, a progress bar is chrome. Not worth it.

---

## 4. What changed in the code

| Fix | Where |
| --- | --- |
| Step 1 industry picker + brief-derived match | `src/pages/Builder.tsx` (`IndustryPicker`) |
| Feature choices persist across reloads | `Builder.tsx` → `localStorage` |
| Features ride on the order, priced and named | `src/lib/types.ts` (`FeaturePick`), `Builder.tsx` |
| Add-on pricing, reusing the shop's own $150 feature price | `src/data/featureCloset.ts` (`featurePrice`) |
| Closet defaults to what's buyable; roadmap behind a filter | `src/components/FeatureCloset.tsx` |
| Features chosen *inside* checkout, total updates live | `Builder.tsx` |
| Staff desk sees a build sheet per order | `src/pages/Admin.tsx` |
| Customer portal + narrow public lookup | `src/pages/Portal.tsx`, `server/index.mjs` |
| "Which of these is you?" chooser | `src/pages/Pricing.tsx` |
| Walkthrough as a permanent check | `npm run journey` |

Feature pricing deliberately reuses the existing addition catalog
(`$150` feature, `$500` custom floor from `src/config/pricing.json`) rather
than inventing a second scale. One source of truth, as the repo intends.

---

## 5. What is still not done

Honest remainder — none of these are blockers, all of them are real:

- **The lead form still only works via `mailto:`.** It opens the visitor's
  email client. No server endpoint, so it breaks on webmail-only devices and
  never lands in the staff portal. The studio calls it "Lead Capture Form" on
  a card that says `state: ready`. That's the next thing I'd fix — a customer
  paying for a lead-capture feature that captures nothing is a refund waiting
  to happen.
- **No abandoned-checkout recovery.** Confirmed as a deliberate omission
  above, but it's a real gap if a customer fills the brief and vanishes.
  The order is never written until they hit pay, so there's no record to
  follow up on. Worth persisting the draft.
- **`/portal` is read-only.** It shows status but the stage never advances —
  that's still manual, in the staff desk.
- **The two pre-existing smoke failures** (`index.html boot fallback`,
  `5-page nav click switches the visible page`) are untouched. Verified
  against the original code: identical 32 passed / 2 failed before my
  changes. Not mine to fix in this pass, but they should be triaged.
- **No email.** The confirmation is on-screen. Nothing is actually sent to
  the customer's inbox.

---

## 6. The one-paragraph version

The build engine was never the problem. The sale was. Forge Mode could
produce a better website in 24 hours than most of this category, and then
threw away everything the customer told it, guessed wrong about what business
they ran, and left them with nowhere to go after they paid. Every fix in this
branch is a case of the software finally *listening* to the customer — which
is the entire difference between a demo and a business.

---

### Sources

1. [How To Use Wix: A Complete Guide for Beginners](https://www.websitebuilderexpert.com/website-builders/how-to-use-wix/) — setup checklist, template preview, publish lock
2. [Onboarding on WIX](https://www.faqprime.com/en/onboarding-on-wix/) — the theme → name → goals → services sequence
3. [Webflow vs. Squarespace 2026](https://www.01net.com/en/website-builder/webflow-vs-squarespace/) — Squarespace ADI multi-design, Webflow onboarding sequence
4. [Webflow Onboarding Flow](https://pageflows.com/post/desktop-web/onboarding/webflow/) — step-by-step capture
5. [100+ GoHighLevel Features](https://gohighlevel.diy/top-100-gohighlevel-features/) — Client Portal, white-label
6. [16 Best Client Onboarding Software](https://www.leadsie.com/blog/best-tools-for-onboarding-agency-clients) — OnRamp, dashClicks, HighLevel portals
7. [Wix Studio](https://www.wix.com/studio) — client workspace, resource kit, handoff
8. [Wix Stores: About Your Analytics Reports](https://support.wix.com/en/article/wix-analytics-about-your-wix-stores-reports) — recoverable cart definition
9. [GoHighLevel for Agencies 2026](https://www.ghlscaleup.com/blog/gohighlevel-for-agencies) — snapshot economics
10. [Wix Abandoned Carts](https://support.wix.com/en/article/wix-stores-setting-up-and-managing-abandoned-carts) — delay + action
11. [5 Tips To Set Up Your Ecommerce Site](https://contentsquare.com/guides/ecommerce-platforms/wix-conversions/) — checkout progress bars, guest checkout
12. [8-Step Client Onboarding Checklist](https://synpost.synup.com/client-onboarding-process-for-marketing-agencies/) — post-signature sequence
