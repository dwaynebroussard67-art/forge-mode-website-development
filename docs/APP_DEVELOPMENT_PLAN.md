# Forge Mode — Adding App Development

> Planning draft only; none of the app prices or recurring plans here are current offers. The current rep commission is 25% base, and the former $50 tiered monthly-plan bonus is inactive for new sales. Revalidate all pricing and implementation assumptions before using this plan.

> **STATUS: UNAPPROVED PRODUCT EXPLORATION — DO NOT SELL OR ADVERTISE FROM THIS FILE.**
> App development, app tiers, and free ministry websites are not current products. The timeline and prices below are historical proposals, not offers or commitments. Website scope, pricing, and expected timing are confirmed project by project; there is no 24-hour delivery guarantee.

Companion docs: `docs/SOCIAL_MEDIA_PACK.md` (the post images + captions),
`docs/ASSISTANT_PLAYBOOK.md` (rep-facing), `docs/jobs-patch/partnering.html`
(the heart/soul page this plan keeps intact).

---

## 0. The one thing that must not break

Earlier drafts treated 24-hour website delivery as a company promise. That is not supported by the current service workflow and must not be repeated. Scope, price, and expected timing are agreed individually. If app development is approved in the future, store review and external platform decisions will need their own estimates and customer-facing caveats.

This remains an internal product-exploration document, not an implementation plan or sales script.

---

## 1. Decide what "app" means — four tiers

Most people who say "I want an app" mean one of four very different things.
Naming them is the single biggest cost saver in this whole document, because
Tier 1 and Tier 3 have a 10x price difference and a 10x time difference.

| Tier | What it actually is | Who needs it | Build time | Proposed price |
|---|---|---|---|---|
| **1. Install layer (PWA)** | The website they already bought, made installable: home-screen icon, offline shell, push notifications, no app store | Almost everybody who asks for an app | Same day, added to a build | **+$400 add-on** to any site |
| **2. Business app (one job)** | One workflow done well: booking, dispatch, punch-clock, inventory, member directory, prayer requests, giving | Established local businesses, churches, contractors, multi-location | 1–2 weeks | **$2,500–$3,500** |
| **3. Real store app** | Multi-screen iOS + Android in the App Store / Play Store, accounts, push, payments | Repeat-visit businesses: gyms, salons, restaurants, churches with big congregations | 4–8 weeks | **$5,000–$12,000** |
| **4. Client portal / internal tool** | A private web app for their staff or customers — dashboards, orders, scheduling | Any business with staff or repeat customers | 2–4 weeks | **$2,500–$6,000** |

**The honest filter** (this becomes a page on the site, see §6):

- Do people come back to you at least monthly? → maybe an app.
- Do you need to reach them with a notification or take money in-app? → yes, consider it.
- Is it a one-time purchase business (roofer, dentist you visit yearly)? → **you need a better website, not an app.**
- Do you just want an installable site? → **Proposed Tier 1 PWA; pricing and timing are not approved or offered.**

Saying that out loud at the top of the funnel is the differentiator. Every other
agency in the country will happily sell a $6,000 app to a barber who needs a
$149 website.

---

## 2. Proposed pricing (to be approved, then changed in ONE place)

All of it goes in `src/config/pricing.json` — the file the site **and** the API
server both read, exactly like today's rep pay. Nothing hardcoded.

```jsonc
// ── PROPOSED ADDITIONS to src/config/pricing.json — NOT APPLIED ──
{
  "customBuildMinimum": 500,        // existing
  "commissionRate": 0.25,           // existing
  "monthlyPlanBonus": 50,           // legacy setting only; no new-sale bonus
  // No trainee-site dollar value is currently assigned.

  "appBuildMinimum": 2500,          // any app build starts here, no exceptions
  "pwaInstallAddOn": 400,           // Tier 1, sold with a website
  "appPublishFee": 250,             // our work to package + submit to both stores
  "appCareMonthly": 129,            // hosting, push, OS updates, store compliance
  "storeFees": { "apple": 99, "google": 25 }  // pass-through, customer's own accounts
}
```

### Rep pay on apps — the decision you have to make

Same 25% structure keeps the playbook simple. But three things change and each
is a real decision:

| Question | Option A | Option B | Recommendation |
|---|---|---|---|
| **Commission floor** | Reuse `customBuildMinimum` ($500) so the floor stays $125 | New `appBuildMinimum` ($2,500) floor → **$625 minimum** | **A** for now — one rule, one playbook, no retraining. Move to B once app volume justifies it. |
| **Monthly-plan bonus** | Carry forward the legacy $50 threshold | Revisit only after approved recurring fulfillment and terms exist | **Current policy: no new-sale bonus.** Do not carry the legacy threshold into an app plan without explicit approval. |
| **Recurring `appCareMonthly`** | Rep gets 25% forever | Rep gets 25% for the first 6 months, then it's house money | **B.** Otherwise the person who closed one app in year one still gets paid in year five. |

**Code impact if approved:** the current `commissionFor()` in `src/config/site.ts` ignores legacy tier inputs for new sales, and the API likewise does not award a new-sale tier bonus. Any future app-specific recurring pay must be explicitly approved, implemented, and tested in both the portal and `server/index.mjs`; do not assume the retired $50 threshold applies.

**Worked examples at 25%** (for playbook §4, after approval):

| Deal | Base commission | New-sale monthly bonus | Notes |
|---|---|---|---|
| $400 PWA add-on | $100 | — | Sold on top of an existing site |
| $2,500 one-job app | $625 | — | App minimum |
| $5,000 store app | $1,250 | — | Hypothetical; requires a separately approved product |
| $12,000 multi-module app | $3,000 | — | Hypothetical; requires a separately approved product |

> ⚠️ The former $50 tiered-plan bonus is inactive for new sales. These figures
> show base arithmetic only; do not promise future app pricing or recurring pay.

---

## 3. The product gap — what's missing to build apps at all

Today the shop is a website factory. Here's exactly what an app factory needs,
file by file, mapped onto what already exists.

| Need | New file | Mirrors existing | Reuse level |
|---|---|---|---|
| App brief schema (screens, roles, data, integrations) | `src/lib/appTypes.ts` | `src/lib/types.ts` | Extend, don't fork |
| App population engine (brief → screens content) | `src/lib/appEngine.ts` | `src/lib/contentEngine.ts` | New engine, same offline-first pattern |
| PWA renderer (manifest + service worker + offline shell) | `src/lib/renderPwa.ts` | `src/lib/renderSite.ts` | **Highest reuse — ships first** |
| Native renderer (Expo / React Native scaffold) | `src/lib/renderNative.ts` | `src/lib/renderSite.ts` | New export target, same brief object |
| App templates (screens, not pages) | `src/data/appTemplates.ts` | `src/data/templates.ts` | New file — 1 scaffold per app archetype |
| App pricing keys | `src/config/pricing.json` | itself | Additive only |
| App backend routes | extend `server/index.mjs` | `/api/orders`, `/api/leads`, `/api/codes` | **Already generalized** — add `"/api/apps": "apps.json"` to the collection map |
| App data | `server/data/apps.json` | `server/data/sentinel.json` | Same pattern |
| Apps marketing page | `src/pages/Apps.tsx` | `src/pages/Sentinel.tsx` | New page, same section rhythm |
| App builder flow | `src/pages/AppBuilder.tsx` | `src/pages/Builder.tsx` | Fork the flow, keep Forge Mode + export |
| Admin visibility | extend `src/pages/Admin.tsx` | tabs: pipeline / deals / orders / codes / intake | Add `apps` + `app care` tabs |

**Good news on the backend:** `server/index.mjs` already has a table-driven
collection map (`/api/orders`, `/api/leads`, `/api/codes`,
`/api/sentinel/history-full` → JSON files). Apps become one more entry in that
map plus a handful of app-specific routes. That's the cheapest possible starting
point.

**The real work is not the CRUD.** It's these five things, in order of pain:

1. **Accounts & roles** — the website portal now has per-user staff accounts,
   role-gated access, hashed passwords, owner-issued accounts, and owner reset
   of staff passwords. Owner recovery is operator-run; email reset is not wired.
   Any future customer-facing app would need its own member-auth model, threat
   review, and recovery flow before it could be offered.
2. **Push notifications** — device tokens, a send endpoint, and a way for the
   customer to compose a notification without calling you.
3. **Store submission ops** — Apple Developer Program ($99/yr) and Google Play
   ($25 one-time) must be in the **customer's** name, not ours. Bundles, signing
   certificates, privacy declarations, age ratings, screenshots. This is
   paperwork, not engineering, and it's where projects die.
4. **Offline/conflict behavior** — what happens when the app is open with no
   signal. Decide it up front or it becomes a rewrite.
5. **Updates without review** — see §4. This is the moat.

---

## 4. The strategic play: Forge Mode for apps

The current website builder supports generating a template-based site, making a
limited set of edits in its local editor, and exporting files. It does not
publish a live site or let an owner change arbitrary production code. Any app
editor or hosted live-configuration system described below is a future proposal,
not a current capability.

> **Possible future model:** screens read text, colors, images and section order
> from a config object. Customer edits might change presentation without a new
> app build, subject to platform policy, security and implementation review.

Do not promise that remote configuration avoids Apple or Google review. Current
store rules and the specific app's behavior must be checked before release.

| Illustrative content idea | Future behavior/code likely to need a new version |
|---|---|
| Text, hours, menu items | New screens or features |
| Colors, images, section order | New permissions or data collection |
| Showing/hiding approved content sections | Payments, accounts, native functionality |

This is a product hypothesis, not a committed retainer, Sentinel for Apps
service, monitoring feature, or customer code-ownership term. Those require
separate implementation, terms, and support plans.

---

## 5. How the funnel changes (by tier, cheapest first)

Order of operations matters. Don't open with store apps.

**Wave 1 — proposed PWA exploration (not a current offer).**
A future installable-web-app option would require an implemented scope, owner-approved
pricing, and project-specific delivery timing. The former $400/same-day estimate is
not a customer quote or commitment; do not advertise or sell this proposal.

**Wave 2 — internal tools (Tier 4).** Uses stacks the shop already knows
(React + the same API server). Real recurring value, no store.

**Wave 3 — store apps (Tier 3).** Only once wave 1 and 2 have produced a
portfolio. Nobody buys a $6,000 app from a company with no apps shipped.

**The pilot to run first:** build one app for your own house — Misfit Ministries
— as the portfolio piece. Sermons, service times, events, prayer requests,
volunteer sign-up, giving link, push announcements. It's the honest version of
"eat your own cooking," it costs nothing in sales, and it's the demo you show
every church in the parish afterward. See `docs/SOCIAL_MEDIA_PACK.md` for the
imagery already generated for that story.

---

## 6. Site changes that move you toward apps (the ideas list)

Every item below is a *proposal* — none of it is built. Ordered by how much
it moves the needle per hour of work.

**High impact, low effort**

1. **Nav** — add `Apps` to `links` in `src/components/Nav.tsx` (between
   Templates and Sentinel).
2. **Home marquee** — the `marquee` array in `src/pages/Home.tsx` gains
   `"Apps too"` / `"Websites in 24 hours. Apps in weeks."`
3. **Home hero line** — second sentence of the subhead becomes the honest split:
   *"Real websites in 24 hours. Real apps when an app is actually the answer —
   and we'll tell you if it isn't."*
4. **Home section: "App or website?"** — the honest filter from §1 as a
   three-question card. It converts because it argues *against* the sale first.
5. **Pricing page** — a Websites / Apps toggle above the existing table.
6. **Contact page** — add "I need an app" to the reasons list so app leads stop
   arriving as website leads.

**Medium effort, high payoff**

7. **`/apps` page** (`src/pages/Apps.tsx`) — hero, the four tiers, the honest
   filter, "what we won't do," process timeline (brief → screens → build →
   review → live), FAQ, CTA to the app brief. Reuse the section rhythm and
   `Reveal` / `SectionHead` from `src/components/ui.tsx`.
8. **Builder fork** — step 0 of `src/pages/Builder.tsx` becomes one question:
   *"Website or App?"* Website keeps today's flow byte-for-byte. App branches to
   a screen-based brief. Same Forge Mode preview, same extract-and-own promise.
9. **Templates page** — a second gallery: app screens instead of pages, from
   `src/data/appTemplates.ts`.
10. **Playbook** (`docs/ASSISTANT_PLAYBOOK.md`) — a new §: app discovery script,
    the four tiers in the rep's own words, the qualifying questions, and the
    "how to say no" script. Reps must be able to talk somebody *out* of an app.
11. **Admin** (`src/pages/Admin.tsx`) — new tabs: `apps` (pipeline) and
    `app care` (recurring list, next update due, store renewal dates).

**Strategic, later**

12. **Sentinel → "Sentinel for Apps"** — the app-flavored check set in §4, same
    $29 / $79 / $199 ladder. Sell it to app customers and to people whose apps
    were built by somebody else.
13. **`docs/APP_LAUNCH_CHECKLIST.md`** — the store-submission runbook
    (bundle IDs, signing, privacy declarations, screenshots, review notes,
    rejection playbook). Write it after the *first* submission, never before.
14. **SEO** — "custom app development Abbeville LA", "app developer Louisiana",
    "church app development". Cheap, and nobody local is targeting it.
15. **Name the track** — *Forge Mode Apps* (calm, obvious) or *The App Forge*
    (louder, more brand). Pick one and never mix them.

---

## 7. Economics — what it actually costs to run

**Per app build**

| Cost | Amount | Notes |
|---|---|---|
| Apple Developer Program | $99/yr | **Customer's** account, passed through |
| Google Play | $25 once | **Customer's** account, passed through |
| Expo EAS build | $0–$99/mo | Free tier is real; paid only for parallel/release builds |
| Push notifications | $0 to start | Expo push is free at this volume |
| Backend hosting | $0–$20/mo | The existing `server/index.mjs` pattern inverts to a VPS cheaply |
| **Our labor** | 30–80 hrs | The real cost. Price the *time*, not the app |

**Retainer math:** `appCareMonthly` $129 × 20 app customers = **$2,580/mo** of
recurring revenue that never needs a new sale. That's the number that makes this
line worth building — not the one-time builds.

**Break-even:** one Tier 3 app at $5,000 ÷ $149 website = **33 websites**.
Which is exactly why this is a *second* product and not a replacement. If apps
ever cannibalize the 24-hour website business, the plan has failed — the site
business is the cash flow, the app business is the compounding asset.

---

## 8. Risks, stated plainly

| Risk | Why it's real | What to do |
|---|---|---|
| **Store rejection** | Apple rejects for metadata, privacy, "minimum functionality" (i.e. an app that's just a wrapped website) | Tier 1 PWA first, store apps only for real functionality. Never sell "we'll wrap your site" as a store app — Apple will kill it. |
| **The 24-hour promise erodes** | A slow app project makes the fast website promise feel like a lie | Separate clocks, separate words, never blend them in one sentence |
| **Support burden** | An app is never "done" — OS updates, SDK churn, push, crash reports | That's what `appCareMonthly` is *for*. If they won't pay for care, don't take the build. |
| **Scope creep** | Every app grows a fifth screen nobody priced | Sell **one job done well** per tier. Second job = second contract. |
| **Rep over-promising** | A rep closes a $2,500 app by promising a $10,000 one | The playbook §4 examples become the only prices a rep may quote; everything else goes to you |
| **You're one person** | Apps are a different discipline and they'll eat the hours | Wave 1 (PWA) buys time to learn. Do not sell Wave 3 until Wave 1 has shipped twice. |

---

## 9. The decision list — what I need from you

1. **Go / no-go** on the four tiers and the terminology in §1?
2. **Pricing:** approve, adjust, or kill the numbers in §2?
3. **Rep pay:** Option A or B for the commission floor, and A or B for recurring?
4. **The name:** *Forge Mode Apps* or *The App Forge*?
5. **The pilot:** is Misfit Ministries the first app build?
6. **The clock:** what's the honest promise — "apps in 2 weeks" or by quote?
7. **The site:** which of §6 items 1–6 do you want first?

Answer those seven and the layout becomes a build order. Nothing above has been
applied to the code — the repo is exactly as you left it.
