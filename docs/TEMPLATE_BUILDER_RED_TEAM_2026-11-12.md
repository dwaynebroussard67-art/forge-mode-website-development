# Template and Builder red-team review

**Reviewed:** 2026-11-12 UTC  
**Scope:** template-library click-through, generated-site preview, Builder handoff, template/render contracts, API security regressions, database migration tests, and dependency audit.

**Safety:** browser/API journeys used synthetic data and local processes. No production API, hosted Supabase project, real email, payment, customer data, or deployment was touched.

## Bottom line

Selecting **Every page → Open live** loads that specific template as rendered HTML, not an image. Its navigation changes the visible pages; flipping changes the rendered template; and **Make it mine** carries the selected template, sample name, and page count into Builder. The same renderer supplies the preview and Builder. The current Chromium pilot verifies all of those steps.

The catalog contains complete, browsable **website drafts**, not business-approved, publish-ready sites. The library now says so, and a sticky draft notice remains in the preview. Sample copy, prices, credentials, hours, people, reviews, news, and imagery still require verification/replacement before publication. Booking, online ordering, payments, and business-directed inquiry delivery are not established by the template preview.

## Findings and fixes

### HIGH — Lead Capture Form had no verified business-delivery integration

**Finding:** The previous `lead-form` state was `ready`, although its generated form posted to `/api/leads/submit`, which stores inquiries in Forge Mode's internal leads list and does not email the business. A static customer export may not have that API route at all.

**Applied locally:** `lead-form` is now marked Roadmap, removed from the orderable price list and server fallback, excluded from default rendering, and gated against explicit/stale feature selections. The feature catalog says no form ships until a verified recipient and business-directed delivery path exist. The API checkout regression now confirms this feature is rejected as unorderable. Generated template sites no longer render that form or its handler.

**Still unresolved:** `/api/leads/submit` remains an internal storage endpoint and is not a mail-delivery service. No business email delivery, recipient ownership check, consent/retention policy, or customer-hosted submission path was added. Those require product and operational decisions plus end-to-end verification.

### MEDIUM — Booking/ordering/reservation labels implied unavailable integrations

**Finding:** Source template CTAs such as “Book a chair,” “Order online,” and “Reserve a table” linked only to the contact page; booking and payments remain Roadmap capabilities.

**Applied locally:** contact-bound hero CTAs are rewritten to inquiry wording such as “Ask about appointments,” “Ask about ordering,” and “Ask about reservations”; phone-first labels direct visitors to contact details. Intake explanations now call the goal-oriented copy a draft. The template library no longer calls the collection “finished websites”; it labels them browsable drafts and says to verify details before launch. Regression coverage exercised **48** catalog CTAs matching unsupported booking/commerce/availability actions.

**Still unresolved:** no booking, scheduling, inventory, ordering, or payment integration was created. Other sample prose may still describe promotions, prices, credentials, booking, or service claims; the draft notice is not verification. Review and replace all such content before publishing a business site.

### MEDIUM — “Location & Directions” had no directions output

**Applied locally:** the ready `map` feature now adds an external Google Maps directions URL on the Contact page when the feature is selected and a non-empty, non-placeholder address is supplied. The address is URL-encoded and the link opens with `noopener noreferrer`. The catalog description now accurately says this is an external directions link, not an embedded map.

**Limit:** the address is not independently verified and the external map destination was not opened in the browser pilot. No embedded map or provider API was added.

### LOW — Development dependency advisories

**Applied locally:** updated Vite from `7.3.6` to `7.3.8` and transitive Undici from `8.11.2` to `8.12.4`, then reinstalled from the lockfile. Both versions are outside the advisory ranges reported in the review.

**Result:** `npm audit` and `npm audit --omit=dev` report **0 vulnerabilities**.

## Template workflow evidence

The Chromium pilot journey exercises:

1. Open `/templates`, choose **Every page**, and click a specific template card's **Open live** control.
2. Assert the opened template ID matches that card, rendered HTML is present, and the sample draft disclosure is visible.
3. Assert no unverified lead form is rendered and the contact CTA does not promise an unavailable booking/commerce integration.
4. Open the website view and navigate the three-page sample site.
5. Flip to another template and verify its rendered site changes.
6. Choose **Make it mine** and verify the chosen template, sample business name, and page count reach Builder.

`npm run test:customer-pilot`: **7 browser journeys passed, 0 failed**. The template journey selected `barber-after-hours`. Browser assertions and traces are in ignored `.customer-pilot/`; screenshots are evidence for human review, not an automated design-quality verdict.

## Validation results

- `npm ci` — installed from the lockfile; **0 vulnerabilities** reported.
- `npm run check:foundation` — passed: TypeScript, pricing/fallback consistency audit, feature/render/export/pricing tests, and production build on Vite `7.3.8`.
- `npm run test:features` (included in `check:foundation`) — passed across 1–10-page sites and ZIP navigation; covers disabled Roadmap forms, address-gated directions links, all **48** risky CTAs, and project-feature persistence invariants.
- `npm run security:render` — passed XSS defenses and prospect-content safeguards; confirms Roadmap lead capture is not emitted.
- `npm run audit:stack` — 132 templates, 0 render errors, 0 empty sections. It still reports **0/660** stable block IDs, **0/132** `categoryFit` declarations, and **0/132** pinned template versions. This is catalog contract/versioning debt, not a broken preview path; resolving it would be a broad metadata migration.
- `npm run audit:variety` — strict audit passed: 132/132 distinct page skeletons, looks, cards, and copy sets.
- `npm run audit:industries` — 29/29 detection cases passed.
- `npm run audit:library` — current catalog of 83 referenced photographs.
- `node scripts/api-security.mjs` in a disposable source copy with synthetic files — passed, including a checkout request for `lead-form` returning `feature-not-orderable:lead-form`. No test wrote to this worktree's `server/data`.
- `npm audit` — 0 vulnerabilities; `npm audit --omit=dev` — 0 vulnerabilities.
- Earlier in this review, `npm run test:database` passed 127 local PGlite assertions, including 20 RLS tables and generated type/seed checks. This does not prove the migration, grants, or hosted RLS behavior are deployed.
- Earlier in this review, mock Stripe end-to-end tests passed against a local mock server. No real Stripe configuration, payment, email, or hosted endpoint was exercised.

## Remaining limits and decisions

This remains repository-level and local-browser evidence, not a production penetration test. The deployed Supabase migration/RLS state, Vercel/hosting/DNS configuration, real email delivery, hosted endpoints, live Stripe account, and customer-owned addresses were not tested. `stripe:check` previously reported missing live secrets, as expected in this runner.

Before a customer site is described as ready to publish, replace/verify every business-specific claim and image, supply correct contact details, confirm the inquiry destination, and separately configure/test any promised booking, ordering, payment, hosting, or domain integration. The current template preview is a navigable website draft—not a verified live business site.
