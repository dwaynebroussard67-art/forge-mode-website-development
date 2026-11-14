# Payment red-team notes

Scope: checkout and order confirmation, tested against disposable local data and a mock Stripe. No real charges, Stripe account changes, production deployment, or production data writes were made.

## Production status and evidence

- The public `https://forgemodedevelopment.com/api/health` returned a Vercel `404: NOT_FOUND` when checked through the page fetcher. The site may be configured to call a different API origin; the deployed frontend configuration and actual API host have not been verified.
- Vercel project listing returned access denied. Stripe is not connected as an Arena app. Consequently the account, live/test mode, account onboarding, payouts, deployed environment, webhook deliveries, actual transactions and bank deposits are **unverified**. A missing apex API endpoint alone does not establish the status of a separate configured API.
- Repository checkout creates a server-priced Stripe Checkout Session with the order ID in client reference and metadata. A signed Stripe event checks the order, currency, amount, mode and live/test environment before marking paid. File export requires paid order status. These describe the repository, not an independently verified deployed integration.

## Defects reproduced and addressed in this branch

1. A matching signed payment event delivered while an order was still `processing` was acknowledged but ignored, leaving the payment unrecorded. The webhook now accepts a matching processing order as well as a pending one, retaining existing signature and matching checks. Regression: `node scripts/api-stripe-webhook.mjs`, using an isolated temporary data directory. This simulates the order state; it is not a live Stripe delivery test.
2. The 1,001st checkout previously removed the oldest order from the JSON store. The server now refuses a new checkout at capacity rather than deleting any customer history or creating a Stripe session. Regression: `node scripts/stripe-e2e.mjs`, using a mock Stripe and temporary storage. This safety limit is not a scalable order database.
3. Previous branch work prevents an unavailable order desk from prompting customers to send untracked direct payment and distinguishes a hosting 404 from a real order-not-found response. These safeguards are not live until released.

## Remaining launch blockers and risks

- Identify the real API host and deployed frontend API configuration; verify HTTPS, durable storage and webhook reachability. The Node JSON store requires a persistent volume and a single instance; it is not a multi-instance transactional database.
- Check the actual Stripe account in its dashboard: correct account, live-mode readiness and charges/payouts enabled, bank account and payout status, checkout and webhook endpoint/event configuration. Never paste secrets into chat or Git.
- Run an end-to-end Stripe **test-mode** payment through the deployed test environment, including signed webhook, recorded amount and order, portal lookup and export unlock. An actual Stripe checkout session, webhook, successful live payment or payout was not verified here.
- The server's payment-link fallback has no automatic webhook reconciliation when no Stripe API key is present; a generic link may not carry the expected metadata. A customer can pay without automatic order confirmation or export unlock. Do not assume this fallback is end-to-end ready.
- Production release, live-key configuration, enabling payment flows, deployment and real charges require separate approval and appropriate access. No production changes were made.

## Checks run

- `node scripts/api-stripe-webhook.mjs` — passed signed-event regression and mismatch/idempotency checks.
- `node scripts/stripe-e2e.mjs` — passed local mock checkout, pricing and capacity checks.
- `node scripts/api-payment-guard.mjs` — 37 passed with synthetic data in temporary storage.

These tests do not validate Stripe's real service or the deployed system.
