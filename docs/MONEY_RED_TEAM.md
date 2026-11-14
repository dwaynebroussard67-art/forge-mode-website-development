# Money red team — Forge Mode

Date: 2026-10-10. Branch: `arena/83ded611-forge-mode-website-development`.
Scope: costs, revenue to date and expected, how the business earns, when it earns, next steps, and the funnel that makes a customer's dollar the owner's dollar. Numbers come from `scripts/money-model.mjs` (`npm run money:model`). Prices are tagged **verified** (checked against a current source on 2026-10-10) or **assumed** (edit the `ASSUMED` block and rerun).

---

## 1. Verdict

- **Revenue to date: $0 that this repo can show.** There is no `orders.json` or `sales.json` in `server/data`. The only data is `gifts.json` (0), `sentinel.json`, and `training_progress.json`. The live Render disk (`/data`) is the only place real orders or sales could exist. The owner must check it before anyone claims a number.
- **The code is close on the payment path, but the business is not ready to take money.** The charge is priced on the server, and the webhook checks signature, metadata, mode, currency, and amount. The gaps are the business wrapper: no entity or bank proof, no terms or refund policy, Vercel on a non-commercial plan, and no refund or chargeback handling.
- **Two money bugs were found and fixed in this pass** (sections 6 and 8). A rep's commission was calculated on list price, not on what arrived, and an owner "mark paid" on a sale required no money check.
- **Predicted profit depends on sales volume we have not measured.** At one sale a month the business covers its fixed costs and pays back setup in about 34 months. At four a month, about 4 months. There is no conversion data yet.

---

## 2. What it costs to run

### Monthly fixed

| Item | Per month | Basis |
| --- | ---: | --- |
| Render Starter web service | $7.00 | verified ([1](https://kuberns.com/blogs/render-pricing/)) |
| Render persistent disk, 1 GB (`render.yaml` `sizeGB: 1`) | $0.25 | verified, $0.25/GB/mo ([2](https://www.srvrlss.io/provider/render/)) |
| Vercel Pro (required; Hobby forbids commercial use) | $20.00 | verified ([3](https://figment.so/blog/vercel-pricing)) |
| LA LLC annual report, amortised ($35/yr) | $2.92 | verified, reported ([4](https://startbusinessbystate.com/louisiana/llc/)) |
| Domain, amortised | $1.25 | assumed |
| Business email | $0.00 | assumed (set the real cost once chosen) |
| Bookkeeping | $50.00 | assumed placeholder |
| Insurance (general liability / E&O) | $40.00 | assumed placeholder; get a quote |
| **Total fixed** | **$121.42** | |

Render bandwidth is excluded. Hobby workspace includes 5 GB and then $0.15/GB ([1](https://kuberns.com/blogs/render-pricing/)). Traffic is far below that today, but it should be watched.

### One-time setup

| Item | Amount | Basis |
| --- | ---: | --- |
| LA LLC Articles of Organization + Initial Report | $125.00 | Reported as $100 now and $125 from 2026-10-01 ([4](https://startbusinessbystate.com/louisiana/llc/)). Other sources still say $100 ([5](https://www.laregisteredagent.org/llc/)). **Confirm at geauxBIZ before filing.** |
| Counsel review: terms, refund policy, LA sales tax, entity | $1,500.00 | assumed, low end |
| CPA setup review | $500.00 | assumed |
| **Total setup** | **$2,125.00** | |

Registered agent service is optional. It is about $99/yr if the owner does not act as agent ([5](https://www.laregisteredagent.org/llc/)).

### Per-sale cost

| Cost | Rule | Source |
| --- | --- | --- |
| Stripe card fee | 2.9% + $0.30 per successful US online card payment | verified ([6](https://checkoutpage.com/blog/stripe-processing-fees)) |
| Dispute | $15 when a dispute is received, another $15 if you contest, returned if you win | verified ([6](https://checkoutpage.com/blog/stripe-processing-fees)) |
| Rep commission, solo | 25% of the amount received (after this pass's fix) | `pricing.json` |
| Rep commission, team | 45% of the amount received, split between two reps | `pricing.json` |
| International card | +1.5% (not modelled; the buyers are local) | verified ([6](https://checkoutpage.com/blog/stripe-processing-fees)) |

---

## 3. What it has made, and what it will make

**Made to date:** $0 evidenced in this workspace. Confirm the production disk before any figure is quoted.

**Expected, per sale** (blended mix, assumed 40% 1–2 pages, 30% 3 pages, 20% 4–5 pages, 10% custom at the $500 floor):

| | Per sale |
| --- | ---: |
| Average list price | $257.10 |
| Stripe fee | about $7.76 |
| Rep commission (solo 25%) | about $64.28 |
| Dispute expectation (1% × $15) | $0.15 |
| **Net to company per sale** | **$184.92** |

Discount sensitivity: at 15% off, with commission on the amount collected, net falls to $157.12. The cost of a discount falls partly on the rep, so commission must follow the amount actually paid (fixed this pass).

---

## 4. How it makes money

Revenue lines in the code today:

1. **Template sales (one-time).** $149 for 1–2 pages, $249 for 3, $329 for 4, $399 for 5, rising to $749 for 10 (`pricing.json`).
2. **Custom builds.** $500 floor; the owner sets the price.
3. **Additions to existing customers.** $75 per page, $150 per feature. Feature add-ons are $0 in the catalog by default.
4. **Membership.** $49, **off by default** (`FM_MEMBERSHIP_ENABLED=false`, and `membershipCheckoutAvailable` disallows discounts).

Not revenue yet:

- Sentinel monthly tiers ($29, $79, $199) are implemented and orderable once Stripe subscription checkout is configured; 14-day Watch trial otherwise. Actual recurring revenue depends on configured billing and customers (`docs/BUSINESS_PLAN.md`).
- The ownership concept is blocked pending counsel. It must not take payment (`docs/OWNERSHIP-PROPOSAL_COUNSEL_REVIEW.md`).

**Structural weakness:** revenue is mostly project-based, so it stops when sales stop. Sentinel is the only recurring line, and it needs configured billing and paying monitors before it counts. Hosting and maintenance are not sold, even though the company pays Render and Vercel every month.

---

## 5. When it is predicted to make money

Timing scenarios, 36 months from go-live, using the blended net of $184.92 and fixed costs of $121.42. Sales volumes are **assumptions**, not measurements.

| Scenario | Sales / month | Gross / year | Net / year before fixed | Profit / year after fixed | Setup paid back |
| --- | ---: | ---: | ---: | ---: | --- |
| Quiet | 1 | $3,085 | $2,219 | $762 | month 34 |
| Base | 4 | $12,341 | $8,876 | $7,419 | month 4 |
| Push | 12 | $37,022 | $26,628 | $25,171 | month 2 |

- Break-even on fixed costs alone: **0.66 sales a month**.
- Break-even including setup spread over 12 months: **1.61 sales a month**.

**Cash timing is later than the sale.** A new Stripe account waits 7–14 days for its first payout after the first live payment ([7](https://aliteq.com/stripe-holding-funds-reserve), [8](https://support.stripe.com/topics/payouts)). Card funds are available about 2 business days after each charge. Stripe can hold a rolling reserve of 30–90 days, and in rare cases longer ([7](https://aliteq.com/stripe-holding-funds-reserve)). The first deposit is likely 2–3 weeks after the first card payment, and a reserve can delay more.

**Gate.** Predicted revenue cannot start until the gates in section 7 are closed. Those are days of work, not months, but they have not been done.

---

## 6. Red-team findings

| ID | Severity | Finding | Evidence | Status |
| --- | --- | --- | --- | --- |
| F1 | High | Template sale commission was calculated on the **list** price. A discount cut the company's cash while the rep's payout stayed the same. | `server/index.mjs` `/api/sales` POST (`amount: c.amount`) | **Fixed.** Paid-out commission is recalculated on the amount received. The list-price projection is kept as `projectedCommissionTotal`. |
| F2 | High | Owner "mark paid" on a sale set `paidAt` with no amount and no reference. The same action opened a trainee's gate. | `/api/sales/:id/paid` | **Fixed.** Requires `amountReceived` (more than 0, not more than the list amount) and a reference that is unique across sales and orders. The gate now opens only after that. |
| F3 | High | No refund, chargeback, or clawback handling. A refunded sale stayed paid and its commission stayed payable. | repo-wide grep: none | **Fixed (round 2).** `POST /api/orders/refund` marks the order refunded and reverses its linked sales. `POST /api/sales/:id/reverse` handles refund, chargeback, or void. Reversal zeroes commission, and any amount already paid out is recorded as a `clawbackAmount` to recover. Owner UI on the commissions page. Order refund is on the Admin orders tab. |
| F4 | High | No terms of sale, refund policy, or privacy page. Stripe activation and a legal storefront both need them. | repo-wide grep: none | **Open.** Counsel to draft. |
| F5 | High | Vercel Hobby is non-commercial only. Taking visitor payments counts as commercial use. | verified ([3](https://figment.so/blog/vercel-pricing), [9](https://www.promptstoproduct.com/vercel-free-tier-limits)) | **Open (ops).** Move the project to Pro ($20/mo) before taking any payment. |
| F6 | High | No evidence of an LLC, EIN, or business bank account. Money could land in a personal account. | none in repo | **Open (ops).** See section 8. |
| F7 | Medium | The owner's `mark-paid` flow is written around a "Cash App payment ID" reference. A personal Cash App cannot receive payment for goods or services and risks suspension ([10](https://cash.app/legal/us/en-us/cash-payment-terms), [11](https://cash.app/help/us/en-US/6523-cash-for-business-faqs)). | comment in `/api/orders/mark-paid` | **Open.** Confirm the account in use is a Cash App Business account, or move manual payments to a business bank transfer. |
| F8 | Medium | Without `STRIPE_SECRET_KEY` the webhook never runs. Orders stay `pending` until the owner marks them paid. | `/api/checkout`, webhook | **Accepted** as the manual path. `mark-paid` already requires an exact amount and a unique reference. |
| F9 | Medium | No link from a sale to its customer order. Reconciliation was manual. | `sales.json` schema | **Fixed (round 2).** Sale payout accepts an optional `orderId`. The order must already be paid with the same reference and amount, and one live sale per order. |
| F10 | Medium | Sales tax is not modelled. Louisiana taxes custom software and digital services from 2025 ([12](https://taxcloud.com/sales-tax/louisiana/), [13](https://handsoffsalestax.com/is-saas-taxable-in-louisiana/)). Web design is treated differently by state ([14](https://syncgtm.com/blog/do-web-development-services-have-sales-tax)). Parish rates vary. | none in code | **Open.** CPA or LDR guidance before the first sale. |
| F11 | Medium | Reps are paid commissions, but no W-9 collection or 1099 tracking existed. 1099-NEC is required from $2,000 per payee in 2026 ([15](https://onpay.com/insights/1099-reporting-threshold-updates/)). | none in code | **Gate built (round 3).** A rep's commission cannot be marked paid until the owner records a W-9 on file under Team. Only a boolean is stored, never the form or the taxpayer ID. Not yet built: the 1099-NEC year-end total per rep, and additions commission, which has no payout gate. |
| F12 | Medium | The ownership concept, read literally, totals 100% across two groups. | `docs/OWNERSHIP-PROPOSAL_COUNSEL_REVIEW.md` | **Open, blocked.** Do not take payment for it. |
| F13 | Low | Monthly plan bonus ($50) is kept in `pricing.json` but not offered. | `pricing.json` note | Documented. |
| F14 | Pass | Customer prices are computed on the server. The webhook checks signature, `client_reference_id`, metadata, mode, USD, livemode, and `amount_total`. | `server/index.mjs` | Pass. |
| F15 | Pass | `mark-paid` on orders requires an exact amount and a reference that is unique across orders. | `server/index.mjs` | Pass. |

---

## 7. Next steps to make money, in order

**Gate (before the first payment is accepted):**

1. Form the LA LLC. Confirm the fee at geauxBIZ ($100 or $125). Get the EIN.
2. Open a business bank account in the LLC's name. Use it as the Stripe payout destination.
3. Open a Stripe account under the LLC. Set the payout destination to the business account only.
4. Move the Vercel project to Pro.
5. Publish terms of sale, a refund policy, and a privacy notice. Link them at checkout. Counsel drafts.
6. Get a written CPA or LDR view on Louisiana sales tax for these services.
7. Collect a W-9 from each rep before any commission is paid. The payout gate is built: the owner records the flag under Team, and mark-paid refuses until it is set.

**Then (ordered by money impact):**

8. ~~Add refund and chargeback handling (F3).~~ Done: API, sales UI (round 2), order refund button on the Admin orders tab (round 3). Still open: a written rule for what happens to a built site after a refund (today the build stays locked; the owner decides).
9. ~~Link each sale to its order (F9).~~ Done in round 2.
10. Replace the Cash App instruction with a business-account instruction (F7). Owner action.
11. Measure real conversion: leads per week, quotes sent, sales closed, average price. Until that exists, the "Base" scenario is a guess.
12. Decide whether recurring revenue (hosting, maintenance, or the Sentinel tiers, once counsel clears them) is worth building. It is the only way to cover fixed costs without new sales each month.

---

## 8. The funnel: making the customer's dollar the owner's dollar

Each step names who holds the money and what has to be true.

1. **Entity first.** The LA LLC owns the business. Customer money belongs to the LLC from the moment it arrives, not to the owner personally.
2. **Business bank account** in the LLC's name, with its EIN. This is the only deposit account used for sales.
3. **Storefront is commercial.** Vercel Pro. Terms, refund policy, and privacy notice are live and linked at checkout.
4. **Card payment:** the buyer pays through Stripe Checkout. Stripe holds the funds, then releases them after about 2 business days. The first payout takes 7–14 days. The payout goes only to the LLC's business bank.
5. **Fallback payment link (no webhook):** the buyer still pays through Stripe, so the money follows the same route. The owner then records the payment in `/api/orders/mark-paid` with the exact amount and a unique reference. Only then does the build release.
6. **Manual channels** (check, bank transfer, or Cash App): only into a **business** account. A personal account is not allowed for goods and services (F7).
7. **Reps:** commission is calculated on the amount received (fixed in round 1). It is marked paid only after the owner records payment and the rep's W-9 flag is set (round 3).
8. **Owner's money:** the LLC pays the owner through a documented distribution or owner's draw. Record each one. The LLC is a pass-through, so the owner pays income tax on profit whether or not it is distributed.
9. **Tax reporting:** Stripe sends the LLC a 1099-K above its thresholds ($20,000 and 200 transactions, per the 2026 rules reported by [15](https://onpay.com/insights/1099-reporting-threshold-updates/)). The LLC files 1099-NEC for reps paid $2,000 or more.
10. **Sales tax:** collect where the CPA or LDR says it applies. If it does, it is pass-through money, not revenue, so keep it out of the net figures.
11. **Not in this funnel:** any payment for the ownership concept, until counsel clears it.

If any step is missing, the dollar is not clearly the owner's. It may be the owner's personally, the company's, or in dispute, and that is the risk this funnel removes.

---

## 9. What changed

Round 3:
- `server/index.mjs`: `POST /api/team/w9` (owner-only, reps only) records a W-9 flag. `/api/sales/:id/paid` refuses with `w9-missing` unless every payee has the flag. A rep without an account is also refused.
- `server/db.mjs`: the public user carries `w9OnFile` and `w9RecordedAt`, never the form.
- Admin orders tab: a Refund button on paid orders, using `refundOrder` in `src/lib/store.ts`.
- Team tab: a W-9 on file / missing toggle on each rep.
- `scripts/api-payment-guard.mjs`: 37 checks (was 31). `scripts/api-security.mjs`: the shared-sale check sets the W-9 flags first.

Round 2:
- `server/index.mjs`: `/api/sales/:id/paid` now requires an amount received and a unique payment reference. Commission is recomputed on the amount received. The list-price projection is kept for audit. The trainee gate opens only after this check.
- `src/lib/portal.ts`, `src/pages/Commissions.tsx`: the owner is prompted for the amount and reference. A rejection is shown as an error.
- `scripts/money-model.mjs` and `npm run money:model`: the reproducible model used in sections 2–5.

Round 2:
- `server/index.mjs`:
  - `reverseSale` helper. A reversal zeroes commission and keeps the pre-reversal figure and any clawback for audit.
  - `POST /api/sales/:id/reverse`: owner-only. Kind must be refund, chargeback, or void. A paid sale needs a unique reference.
  - `POST /api/orders/refund`: owner-only. Only a paid order can be refunded. It sets the order to `refunded`, reverses every linked sale, and locks the order against re-payment.
  - `/api/sales/:id/paid` accepts an optional `orderId`, checked against the order's paid reference and amount.
  - `/api/orders/mark-paid` refuses refunded orders.
  - Reversed sales are excluded from rep sales volume.
- `src/lib/portal.ts`, `src/pages/Commissions.tsx`: reverse action on each sale, with a "reversed · kind · recover $X" label.
- `scripts/api-payment-guard.mjs`: 31 checks (was 18).
- `scripts/api-security.mjs`: the owner-paid call now sends the required amount and reference. Its expected commission is unchanged. This was a regression from round 1 that I had not caught: I had not rerun this suite after changing the sale-paid endpoint.

## 10. Verification

Round 2, run at the commit that contains these changes:
- `npm run test:api-payment` — 31/31.
- `npm run test:api-security` — pass (exit 0).
- `npm run test:api-stripe-webhook` — pass.
- `npm run test:api-notify`, `test:api-production`, `test:api-host`, `test:research-bridge` — pass.
- `npm run test:sales-bots` — 28/28.
- `npm run test:pipeline-automation` — 8/8.
- `npx tsc --noEmit` — clean. `npm run build` — ok.
- `npm run money:model` — runs.

Round 3 (commit containing the W-9 gate and order refund UI):
- `npm run test:api-payment` — 37/37 (6 new W-9 gate checks).
- `npm run test:api-security` — pass. Its shared-sale payout now sets W-9 flags first.
- `npm run test:api-stripe-webhook`, `test:api-notify`, `test:api-production`, `test:api-host`, `test:research-bridge` — pass.
- `npm run test:sales-bots` — 28/28. `npm run test:pipeline-automation` — 8/8.
- `npx tsc --noEmit` — clean. `npm run build` — ok.

Not rerun: `npm run smoke` (the dev stack). It does not exercise the changed money routes.

## 11. Open questions for the owner

1. What does `/data/orders.json` and `/data/sales.json` on Render show? Any real money?
2. Does an LLC, EIN, or business bank account exist yet?
3. Which Cash App account receives the manual payments: personal or business?
4. Is the site on Vercel Hobby or Pro right now?
5. Are reps employees or contractors? Contractors need W-9s and possibly 1099-NECs.
6. Refunds: when an order is refunded, should a built site be taken down, or left up for the owner to decide case by case?

## Sources

1. [Render pricing, Starter $7/mo, Hobby bandwidth](https://kuberns.com/blogs/render-pricing/)
2. [Render persistent disk $0.25/GB/mo](https://www.srvrlss.io/provider/render/)
3. [Vercel Hobby is non-commercial; Pro $20/seat](https://figment.so/blog/vercel-pricing)
4. [Louisiana LLC fees, $125 from 2026-10-01 (reported)](https://startbusinessbystate.com/louisiana/llc/)
5. [Louisiana LLC $100 filing fee, $99/yr registered agent](https://www.laregisteredagent.org/llc/)
6. [Stripe US 2.9% + 30¢, disputes $15](https://checkoutpage.com/blog/stripe-processing-fees)
7. [Stripe reserves, 30–90 days](https://aliteq.com/stripe-holding-funds-reserve)
8. [Stripe first payout, support topic](https://support.stripe.com/topics/payouts)
9. [Vercel Hobby limits and commercial-use restriction](https://www.promptstoproduct.com/vercel-free-tier-limits)
10. [Cash App Business terms, personal-account restriction](https://cash.app/legal/us/en-us/cash-payment-terms)
11. [Cash App Business FAQs](https://cash.app/help/us/en-US/6523-cash-for-business-faqs)
12. [Louisiana sales tax, SaaS and custom software taxable from 2025](https://taxcloud.com/sales-tax/louisiana/)
13. [Louisiana SaaS taxability (HB 8)](https://handsoffsalestax.com/is-saas-taxable-in-louisiana/)
14. [Web development sales tax by state](https://syncgtm.com/blog/do-web-development-services-have-sales-tax)
15. [1099-NEC and 1099-K thresholds under OBBBA](https://onpay.com/insights/1099-reporting-threshold-updates/)

Notes on source quality: several figures come from secondary sites, not the vendors' own pages. The Louisiana LLC fee change, the Cash App 2.75% figure, and the Louisiana web-services sales-tax treatment are the least certain. Confirm each with the primary source before relying on it.
