# Sales, Training, and Prospect Pipeline — Current Scope

This document describes the implemented Forge Mode workflow and its limits. It is not a promise of production deployment, independent prospect research, payment availability, live publishing, or ongoing site monitoring.

## At a glance

- Staff accounts are provisioned by the owner; there are no shared demo logins. Owner bootstrap and recovery require access to the API host.
- The training portal records module progress and review-call requests. Training completion does not automatically promote an account.
- The scheduled pipeline handles **rep/operator-queued prospect targets**. It drafts from supplied notes and qualification checkboxes; it does not browse the web or verify those assertions.
- A generated prospect page is an unofficial concept preview. It is not an approved business site, commissioned deliverable, hosted deployment, or proof of customer contact.
- Supplied contact details are unverified. The API forces verification status to `false`; ready queue rows initially expose only the business name and concept URL.
- Sentinel is separate: its current offer is a manual audit and local repair preview, not scheduled customer-site monitoring.

## Accounts and training

Run `npm run account:owner` **on the API host** to provision the first owner account. Choose a private username and set a new password in the local terminal; do not publish bootstrap values. New and reset staff credentials must be changed before portal features unlock. The owner can manage accounts and issue staff resets in the Admin area. There is no email-based owner reset; recovering the owner account requires operator access to the API host.

The training portal contains learning modules, progress notes, and an owner review workflow. A trainee's training-complete state can be reached by completing the modules, a sale the owner marks paid, or the configured 60-day threshold. That state opens the review step; **only the owner can approve a promotion to rep**. The portal records a requested call time but does not host a call or confirm a meeting.

A training-gift request can produce a **public concept preview**. It has no assigned dollar value and is not a production handoff: it does not promise a domain, hosting, customer approval, source-file transfer, or a particular delivery time. Review all sample facts before sharing.

## Prospect queue and scheduled pipeline

The pipeline is triggered by targets entered by a rep or operator. Business name, notes, qualification checkboxes, and any supplied phone, email, or address are input data—not independently verified findings. The optional configured local model can draft a summary from those notes; it has no web-search capability. Without the model, the system uses the supplied notes and its offline template engine.

For queued targets, the server can:

1. Organize the submitted notes and checkbox assertions.
2. Generate an unofficial template-based concept page and draft call notes.
3. Mark the item ready for a rep to review.

The server does **not** research a business independently, confirm contact details, validate the rep's qualification assertions, contact a prospect, publish a live business site, or log a real sale automatically. Concept copy can contain errors and must be checked against legitimate, current sources. Do not share a personalized preview without appropriate permission.

The daily scheduler uses `FM_PIPELINE_TIME` (default `01:00`) and only runs while the API process is up. A manual owner-triggered run is also available. `FM_TARGET_TTL_HOURS` controls how long a ready/downloaded target without an outcome remains active (default 24 hours). Expired items are marked `no_contact` for the owner; that is a capacity/status signal, not a rep-facing strike or automated discipline.

A ready row initially gives the rep the business name and concept URL. Contact fields are supplied by the operator and are not verified. When the rep requests the contact packet, those fields may be returned with `verified: false`; this action does not verify the contact or prove that outreach occurred. Record actual outcomes accurately and honor opt-outs.

## Current pricing and commissions

The single source of pricing truth is [`src/config/pricing.json`](../src/config/pricing.json). Confirm the public pricing page and an owner-approved quote before making an offer.

| Pages | Current listed price |
| ---: | ---: |
| 1–2 | $149 |
| 3 | $249 |
| 4 | $329 |
| 5 | $399 |
| 6 | $469 |
| 7 | $539 |
| 8 | $609 |
| 9 | $679 |
| 10 | $749 |

- Custom builds have a **$500 minimum** and the portal enforces a **$1,000,000 maximum**; amounts beyond that require a separate owner-approved handling path. The owner must approve scope, price, and expected timing.
- Catalogued page and feature additions are listed at $75 and $150. Custom additions require an owner-approved quote; the API rejects addition quotes above $1,000,000. The app records payment/build/payout states but does not collect addition payments or issue rep payouts automatically.
- The public site lists Forge Membership at $49/month, but recurring checkout is disabled unless the owner deliberately enables and configures it. Do not offer it as available until fulfillment, renewal, cancellation, and payment handling are verified in the live environment.
- One-rep sales and additions pay 25% of the recorded sale amount. Team sales pay a 45% total pool, split evenly between the two reps (22.5% of the sale each, rounded to cents per rep). The queue offers active reps as team partners; the API validates the partner account and calculates the shares server-side, and both rep ledgers show the individual amount. Owner marking a sale paid covers both recorded shares; it is not proof until payouts are confirmed. The legacy $50 tier-3/4 monthly-plan bonus is inactive for new sales; client-supplied tier labels are ignored. Historical records may retain legacy values.
- A pending sale or commission record is not proof that money landed. The owner controls paid status and payout timing. Use only the payment flow the owner has verified as active.

## Storage, deployment, and separate products

The API stores staff, training, queue, sales, and related records in local JSON files. This is not a managed database or an account-recovery service; protect and back up the API host's data according to the deployment plan.

Build Studio generates template-based sites, supports limited local edits, and exports files. It does not publish or host a customer's site, provide arbitrary production-code editing, or create native mobile apps. Hosting and domain charges are separate unless a signed project scope explicitly says otherwise.

Forge Sentinel is not the prospect pipeline. The currently available Sentinel experience is a manual audit of supplied HTML and a local repair preview. Scheduled monitoring, automated customer-site scans, alerting, and paid monitoring plans are not available for purchase.

## Environment and local verification

| Variable | Default | Purpose |
| --- | --- | --- |
| `FM_PIPELINE_TIME` | `01:00` | Daily prospect-pipeline run time (API process must be running) |
| `FM_TARGET_TTL_HOURS` | `24` | Ready target expiry window (no outcome by the next run rolls it to `no_contact`) |
| `FM_DOWNLOAD_TTL_DAYS` | `7` | Downloaded packet expiry window, measured from the download. A rep can still log the sale inside this window. |
| `FM_MODEL_URL` / `FM_MODEL_NAME` | unset | Optional local text-drafting model; not web research |

Run the application locally with `npm start`. Relevant checks include `npm run smoke`, `npm run test:api-security`, `npm run test:api-stripe-webhook`, `npm run test:api-production`, and `npm run test:api-host`. Local tests do not configure DNS, Stripe Dashboard settings, production accounts, or a live deployment.
