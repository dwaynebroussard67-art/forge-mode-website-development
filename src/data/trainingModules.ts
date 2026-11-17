/* Offline snapshot of the 60-day training program (dossier §5), restructured from
 * docs/ASSISTANT_PLAYBOOK.md — the operator playbook — into dated
 * modules instead of one long document.
 *
 *   Days 1–7   foundation, read straight from the playbook
 *   Days 8–59  graduated field practice, one check-in module per week
 *   Day 60     capstone — concept preview + the training review call
 *
 * Content is owned by D and editable at runtime from Staff Portal →
 * Training. The API remains the source of truth; this snapshot keeps the
 * training portal readable when the static site cannot reach the API.  */

import type { TrainingModule } from "../lib/portal";

export const OFFLINE_TRAINING_MODULES: TrainingModule[] = [
  {
    id: "d01",
    dayNumber: 1,
    phase: "foundation",
    order: 1,
    requiresNote: false,
    title: "The one-paragraph job",
    summary: "What you actually do all day — and who you're partnering with.",
    content: `Forge Mode Development builds template-based websites and provides the Builder and Forge Sentinel. Sales staff research potential prospects using current public sources, record source notes, and review draft concepts. The scheduled prospect pipeline processes lead details supplied by staff; it is not a web-search service, does not independently verify business claims, and is not Sentinel monitoring.

The pipeline may prepare an unofficial concept page and draft pitch notes. They are not the business's official or approved website. Generated text can contain inaccurate details. Do not claim an endorsement, publish a prospect's concept, or send a personalized page without appropriate permission. Development demos are for practice only: do not contact demo targets or record outcomes against them.

A typical workflow:

- **Source check:** confirm the business is active; record where and when each material fact was found.
- **Draft review:** remove or label unverified details, fake or sample claims, unsupported features, and invented contact information.
- **Outreach:** identify yourself and Forge Mode Development, use appropriate contact methods, ask permission before sharing a concept, and honor opt-outs.
- **Order:** confirm the customer's approved scope, features, current price, expected timing, file handoff, and separate hosting/domain costs before checkout.

Forge Mode Development is based in Abbeville, Louisiana. Project scope and timing are confirmed individually. The slogan “If the price is right, we start tonight” is not a delivery guarantee. We compete through clear scope and honest work, not unsupported comparisons.`,
  },
  {
    id: "d02",
    dayNumber: 2,
    phase: "foundation",
    order: 2,
    requiresNote: false,
    title: "The business model in one page",
    summary: "Current prices, customer options, and scope to confirm before an order.",
    content: `The page-count prices are: 1–2 pages $149; 3 pages $249; 4 pages $329; 5 pages $399; 6 pages $469; 7 pages $539; 8 pages $609; 9 pages $679; 10 pages $749. Check the live pricing page before quoting.

- **Custom builds** start at **$500** and require an approved scope and quote. Do not describe unbuilt or untested work as available.
- **Forge Membership** is listed at **$49/month**, but recurring checkout is disabled unless the owner enables and configures it. Do not offer it as available until payment handling, fulfillment, renewal, and cancellation are verified in the live environment.
- **One-time builds** include an export of the agreed site files. Customers choose and pay for hosting and domains separately unless their written scope says otherwise.
- **Forge Sentinel** offers scheduled monitoring for registered sites: hourly-to-weekly scans, email and signed-webhook alerts, per-site history, and printable reports. Auto-Heal plans add repair proposals that the customer must review and approve before anything is delivered to their own deploy hook. Plans are $29 / $79 / $199 per month with a 14-day Watch trial; Stripe activates them when billing is configured, otherwise the owner activates them. The manual nine-check audit is free. Never describe Sentinel as an uptime SLA or as automatic deployment.

Commission: **25% base on the amount recorded for the sale**. The server recalculates it from the current pricing file; new monthly-tier labels do not create a bonus. The former $50 tier-3/4 bonus is inactive for new sales, and no tiered monthly customer plan is currently offered. Example base amounts: a $149 starter pays $37.25; a $399 five-page build pays $99.75; a $500 custom build pays $125. Confirm figures against current terms; these are arithmetic examples, not payout guarantees.`,
  },
  {
    id: "d03",
    dayNumber: 3,
    phase: "foundation",
    order: 3,
    requiresNote: false,
    title: "Source-check a prospective target",
    summary: "Potential-prospect notes: what is verified, what is not, and where the source came from.",
    content: `Use current, legitimate sources to assess potential prospects. The queue's qualification flags are operator assertions; neither the prospect pipeline nor its optional model independently verifies them. A blank or uncertain fact is not a “yes.” Record the source and date or leave it unconfirmed.

1. **Ownership:** check a reliable current source; do not infer private ownership from a name or storefront.
2. **Operating history:** record a dated source if you claim five or more years. Do not treat a model estimate as verification.
3. **Web presence:** inspect current business pages and record what you actually saw. A search result may be stale.

You can use public business listings, the business's own public pages, local directories, and direct observation. Avoid unsupported inferences, sensitive personal information, or private contact details. Check that the business is active. Follow applicable contact rules and stop if asked not to contact them.

When entering a target, use only details you have a legitimate basis to use. Write concise source notes. The scheduled prospect pipeline uses these supplied details to draft a concept page and call notes; it does not search the web or validate facts. Never treat a demo target as a real prospect.`,
  },
  {
    id: "d04",
    dayNumber: 4,
    phase: "foundation",
    order: 4,
    requiresNote: false,
    title: "Build: the Build Studio discipline",
    summary: "Review an unofficial concept, remove unsupported details, and get permission before sharing.",
    content: `The queued prospect pipeline can generate an unofficial draft concept from supplied details. It does not research a business or create an approved customer website. Your job is to verify scope, remove unsupported facts, and protect the prospect from misleading claims.

1. Choose a template that fits the prospect's stated needs, not merely the closest visual category.
2. Use current, supportable details and preserve their source in your notes. Do not copy reviews or personal data into marketing content without permission.
3. Treat every generated statement as unverified. Remove or clearly mark invented hours, prices, service areas, credentials, testimonials, team members, booking availability, warranties, and other claims.
4. Review every page, link, phone number, email address, accessibility detail, and feature claim. Beta and Roadmap features are not available for paid orders.
5. Keep the result visibly identified as an unofficial concept. Do not publicly publish or send a personalized prospect page without appropriate permission. If the business agrees to review it, say it is a sample and ask them to verify all facts.
6. Before a paid build, obtain the customer's approved brief and confirm scope, price, expected timing, and file handoff.

Quality bar: a polished draft is still a draft. Never present it as the business's real or approved site.`,
  },
  {
    id: "d05",
    dayNumber: 5,
    phase: "foundation",
    order: 5,
    requiresNote: false,
    title: "The pitch: script + silence",
    summary: "Introduce the concept honestly and confirm scope, price, and timing before an order.",
    content: `Use appropriate business contact methods and times. Identify yourself and Forge Mode Development clearly. Never contact development-demo targets, and stop if a prospect asks not to be contacted.

**Permission-based opener:**

> “Hello, I'm {you} with Forge Mode Development. We build websites for local businesses. I have an unofficial sample concept based on limited public information; it may contain mistakes and is not approved by your business. Would you be open to hearing more?”

If they agree, explain what information you used and ask permission before sharing a personalized link or sending a message. If they decline, thank them and end the contact. Do not imply that the business has a relationship with Forge Mode.

**Price and scope:**

> “A one- or two-page build is $149; three pages are $249. We will confirm the scope, included features, price, and expected timing for your project before you order. You receive the agreed exported files; hosting and domain costs are separate.”

Forge Membership is listed at $49/month, but recurring checkout is disabled unless the owner enables and configures it. Do not describe it as available until production payment handling, fulfillment, renewal, and cancellation are verified. Sentinel monitoring is a separate monthly plan ($29 Watch, $79 Auto-Heal, $199 Agency) with a 14-day trial. Scans check the HTML a site serves; they are not an uptime SLA, and repairs ship only after the customer approves them. Do not promise SEO results, lead volume, overnight delivery, or unsupported features.

Requests outside current Ready features require review. Custom builds start at **$500** and must be scoped and quoted before the customer agrees.`,
  },
  {
    id: "d06",
    dayNumber: 6,
    phase: "foundation",
    order: 6,
    requiresNote: false,
    title: "Objections & the close",
    summary: "Respond without pressure, false comparisons, or unsupported promises.",
    content: `**“We already have a social page.”** — “That may already meet your needs. What would you want a separate website to do?” Do not disparage another platform or imply Google rankings.

**“Too expensive.”** — Review a smaller scope using current pricing, or let the prospect decide. Use a discount only when it is authorized. Custom work does not go below $500.

**“I need to think about it.”** — “Of course. Would you like any follow-up? I will only contact you again if you agree.” Do not manufacture urgency or repeatedly follow up without permission.

**“Can you add a feature?”** — Check the current feature status and scope. Only Ready features are orderable. Refer custom work for approval and a quote; do not promise unbuilt work.

**Closing:** create an order only after the customer approves its scope and price. Use the authorized payment flow and log the outcome accurately. A prospect concept is not a sale. Respect opt-outs and record no-contact requests.`,
  },
  {
    id: "d07",
    dayNumber: 7,
    phase: "foundation",
    order: 7,
    requiresNote: false,
    title: "Codes, money & the rules",
    summary: "Commission rules, accurate payment records, and honest outreach standards.",
    content: `**How commission is calculated.** New sales currently pay **25% base** on the approved amount recorded for the sale. The API recalculates commission; client-supplied monthly-tier labels are ignored. The former $50 tier-3/4 monthly-plan bonus is inactive for new sales. Historical records may retain legacy values. A $75 page addition calculates to $18.75; a $150 Ready-feature addition calculates to $37.50; custom additions calculate at 25% of the owner-approved amount.

| Sale | 25% base | New monthly bonus | Total base commission |
| ---- | -------- | ----------------- | --------------------- |
| $149 starter | $37.25 | — | **$37.25** |
| $399 five-page build | $99.75 | — | **$99.75** |
| $500 custom minimum | $125 | — | **$125** |

- Use the authorized checkout and record customer-approved scope, payment, and outcomes accurately.
- Discounts require owner authorization; commission is calculated on the amount actually paid.
- Never claim an unverified fact, feature, affiliation, customer, testimonial, delivery time, or support commitment.
- Use only your own authorized account. Do not share credentials or access another person's account.
- Do not promise after-hours response, continuous monitoring, automatic repairs, or same-day delivery.

**Daily workflow:** source-check targets, review concepts, request permission before sharing, confirm the approved order, and record outcomes. Follow the current owner-approved schedule rather than treating sample quotas or slogans as guarantees.`,
  },
  {
    id: "w02",
    dayNumber: 8,
    phase: "field",
    order: 8,
    requiresNote: true,
    title: "Field week 1 — source-check target notes",
    summary: "Source-check prospect notes and keep unverified qualification fields explicit.",
    content: `This week, practice sourcing and documentation using approved training examples or real prospects only when authorized. For each entry, record the business's public source and the date checked. Mark uncertain ownership, operating history, or website status as unconfirmed; do not infer or fabricate qualification.

The scheduled pipeline can create a draft concept from information staff submit. It does not browse the web or verify targets. Use development demo targets only for practice, and never contact them or claim they are customers.

**Check-in:** which details were directly supported by current sources, and which remained unknown?`,
  },
  {
    id: "w03",
    dayNumber: 15,
    phase: "field",
    order: 9,
    requiresNote: true,
    title: "Field week 2 — review unofficial concepts",
    summary: "Review unofficial concepts and correct or remove unsupported claims.",
    content: `Review each unofficial concept against its source notes. Look for inaccurate prices, invented operating hours, unsupported service claims, fake testimonials, personal information, broken links, misleading feature promises, and incorrect contact details. Remove unsupported text rather than polishing it into a stronger claim.

Do not publicly publish or send a personalized prospect concept without appropriate permission. If a business agrees to review it, label it as a sample and invite them to verify the facts. Development demos remain non-contactable.

**Check-in:** what did the draft get wrong, and what evidence did you use to correct it?`,
  },
  {
    id: "w04",
    dayNumber: 22,
    phase: "field",
    order: 10,
    requiresNote: true,
    title: "Field week 3 — permission-based outreach",
    summary: "Practice permission-based outreach and record outcomes honestly.",
    content: `Practice the permission-based opener with an approved training example. For real outreach, identify yourself and Forge Mode Development, explain that the page is an unofficial concept, and ask whether the business is willing to review it. Follow appropriate contact rules; do not send unsolicited personalized links or continue after a refusal.

Record each contact and outcome honestly. A voicemail or unanswered call is not automatically a decline, and no outcome should be fabricated. Ask before following up and honor any do-not-contact request.

**Check-in:** which wording clearly distinguished the sample from an approved business site?`,
  },
  {
    id: "w05",
    dayNumber: 29,
    phase: "field",
    order: 11,
    requiresNote: true,
    title: "Field week 4 — answer questions honestly",
    summary: "Answer real questions without pressure or unverified competitor claims.",
    content: `Use real, permission-based conversations to improve the script. Record only necessary business information, and do not store sensitive personal details. If a prospect declines or asks not to be contacted, respect that request. Do not use pressure tactics, unsupported competitor claims, fabricated urgency, or unverified savings claims.

**Check-in:** what questions did prospects raise, and how did you respond without making an unsupported promise?`,
  },
  {
    id: "w06",
    dayNumber: 36,
    phase: "field",
    order: 12,
    requiresNote: true,
    title: "Field week 5 — keep draft stages distinct",
    summary: "Keep prospect notes, draft concepts, outreach, and outcomes distinct.",
    content: `Keep target notes, draft concepts, outreach, and outcomes distinct. The daily scheduled prospect pipeline can turn queued information into an unofficial spec site and pitch-note draft; it does not conduct independent web research, verify facts, or monitor customer sites.

Review each draft before any approved sharing. Do not mark qualification flags true without a current source. Record opt-outs accurately and do not treat demo records as prospects or sales.

**Check-in:** what part of the process needs human verification before the next step?`,
  },
  {
    id: "w07",
    dayNumber: 43,
    phase: "field",
    order: 13,
    requiresNote: true,
    title: "Field week 6 — confirm scope before an order",
    summary: "Confirm scope, current pricing, approved features, and project timing before an order.",
    content: `Discuss a sale only after the prospect has agreed to review the concept and the facts have been checked. Confirm page count, current price, included Ready features, hosting/domain responsibility, the file handoff, and the expected delivery timing for that project. Obtain approval before creating an order.

Custom builds start at $500; submit them for an approved scope and quote. The phrase “If the price is right, we start tonight” is a slogan, not an SLA. Give prospects time to decide and use only authorized discounts.

**Check-in:** what scope and timing did the customer explicitly approve?`,
  },
  {
    id: "w08",
    dayNumber: 50,
    phase: "field",
    order: 14,
    requiresNote: true,
    title: "Field week 7 — membership availability and additions",
    summary: "Explain membership availability and current addition pricing accurately.",
    content: `Explain the purchase options without overstating them. A one-time build is scoped and exported for the customer to host. Forge Membership is listed at $49/month, but do not offer it until the owner confirms recurring checkout is enabled and verifies production payment handling, fulfillment, renewal, and cancellation.

For paid additions, pages are $75 each and Ready feature additions are $150 each; custom additions require an approved quote. Beta and Roadmap features are not orderable. Confirm payment and scope before work begins. Sentinel monitoring is not included.

**Check-in:** could the customer explain which charges recur and what is or is not included?`,
  },
  {
    id: "w09",
    dayNumber: 57,
    phase: "field",
    order: 15,
    requiresNote: true,
    title: "Field week 8 — follow the verified workflow",
    summary: "Use source checks, permission-based outreach, and customer-approved orders.",
    content: `Run the workflow with the current owner-approved tools and schedule:

- Source-check target details and record what remains unknown.
- Review the generated concept as an unofficial, fact-unverified draft.
- Use appropriate contact methods and get permission before sharing it.
- Confirm approved scope, price, features, hosting/domain responsibilities, and timing before checkout.
- Record payment and outcome accurately, and honor opt-outs.

The nightly pipeline is sales prospect drafting, not independent research or Sentinel monitoring. Development demos are non-contactable.

**Check-in:** report what was verified, what needed correction, and what was approved.`,
  },
  {
    id: "d60",
    dayNumber: 60,
    phase: "capstone",
    order: 16,
    requiresNote: true,
    title: "Capstone — concept preview and review call",
    summary: "Day 60 — generate an unofficial concept preview and schedule the training review call.",
    content: `Training is complete. You may request a generated concept preview for a business or personal project you choose, and schedule a review call with D.

**1. Your concept preview.** The page is generated from the project name you submit. It is an illustrative draft, not a reviewed, approved, downloadable, or production-ready website. The generated preview does not grant Build Studio editing access, hosting, a domain, deployment, or a verified dollar-value deliverable. Generated details may be inaccurate; review them before any use. The link is publicly accessible even though the page asks search engines not to index it. Do not put private or sensitive information in the form.

The training preview is provided regardless of the call decision. It does not make you a rep or imply employment.

**2. The call with D.** Schedule the review after completing the modules. Completing training does not make you a rep; the owner records the approval decision separately.

- **Approved** → the account role changes to rep and the rep queue becomes available.
- **Not approved** → the account does not become a rep. The generated concept preview remains available as the training deliverable.

**Check-in:** one paragraph — what you learned and what you would improve in the workflow.`,
  },
];
