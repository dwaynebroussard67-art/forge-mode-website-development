# Sentinel subscriptions — accepted owner relay

The latest owner relay supersedes the dossier's builds-only default. Approved implementation scope: **one-time builds plus Sentinel recurring plans** on Cloudflare Pages and the existing Forge Mode Supabase project; email-only business contact; optional AI generation off; Supabase Auth with admin MFA. No new paid subscription for development infrastructure is authorized.

PR #40 is already merged. Its checks do not establish production deployment, database application or subscription readiness. DNS cutover, production release and Stripe activation remain separately gated. Credential resets and the exposed GitHub-token revocation are owner actions whose completion has not been verified.

## Actual code inspection

- `server/index.mjs` has a legacy Forge Membership Checkout branch using subscription mode and a flag requiring Stripe keys. This is **not** a complete Sentinel subscription implementation.
- Forge Membership's existing $49/month reference price is not a Sentinel plan and must not silently be repurposed.
- The Node webhook currently handles Checkout completion / asynchronous initial-payment success. It does not implement recurring invoice settlement, renewal failures, subscription cancellation, entitlement periods or a customer billing portal.
- The initial WP1 `orders.plan` constraint allows only `onetime`; there is no subscription/invoice/customer model yet. Extend with a new reviewed migration, not by silently editing a historical migration.
- Sentinel automated scheduled monitoring, alerts and hosted automatic repairs do not exist. Current public tier prices are proposals, not evidence of an agreed manual-service contract.

## WP4 acceptance scope

1. Keep authoritative build pricing/page-count invariants unchanged. Add a separate server-owned Sentinel catalog with stable plan IDs, currency, integer-cent recurring amounts and interval. Confirm plan pricing and service terms with the owner before checkout is activated. Never accept browser-supplied amounts or arbitrary Stripe price IDs as authority.
2. Implement subscription Checkout independently of build payment. Persist authenticated/customer-bound Stripe customer, subscription and Checkout IDs, selected plan/version, invoice IDs, paid service periods and cancellation state. Never treat an email address alone as authorization to manage a subscription.
3. Support signed fixture tests for initial payment, paid renewal, payment failure, recovery, subscription update/deletion, cancellation at period end and immediate cancellation. Handle refunds and disputes according to an explicit service policy. Do not promise refunds the owner has not approved.
4. Persist webhook claims and the corresponding state changes atomically, or use recoverable processing with tested retries. Deduplicate events **and** invoice fulfillment. Test crash after claim, concurrent duplicates, out-of-order deliveries, stale events and subscription-to-customer binding. An old success must not reactivate a cancelled service or override a refund/dispute.
5. Derive access and delivery obligations from verified paid periods and the agreed grace/cancellation policy, not from the return URL, a browser toggle or Checkout completion alone. Cancellation requests and failed renewals must not silently erase already-paid obligations.
6. Add secure customer cancellation/billing-management routes, owner views, audit entries, renewal-failure notifications and a durable manual-delivery/outbox queue. Include one fulfillment obligation per paid invoice/period, with uniqueness, assignment, due time, delivery evidence and failure escalation. Supabase's service role remains server-only.
7. Do not retain `FM_MEMBERSHIP_ENABLED=false` as a permanent product-scope rejection of Sentinel. Use an explicit Sentinel launch-readiness/activation control after billing and fulfillment implementation. Keep the legacy membership product separate. Missing keys or unapproved launch configuration must still fail closed with clear messages; approval to implement is not approval to start charging.
8. Test all recurring behavior with throwaway signing secrets, synthetic customers and mocked Stripe responses. Arena does not access the Stripe dashboard or use real keys. The external operator's verified test payment and real low-value payment/refund remain separate acceptance steps.

## Manual service contract required before activation

Owner must specify each offered tier's:

- Price, billing interval and covered sites; whether setup fees or trials exist.
- Exact manual audit/check/report deliverables and frequency.
- Who performs the work, staffing capacity, delivery due dates and support channel.
- Whether a tier includes fixes, what needs customer permission, and what is excluded.
- Cancellation effective date, paid-period coverage, renewal-failure/grace behavior and refund terms.

Until approved, these are open decisions—not features to invent. Do not sell an automated daily monitoring, emergency response or auto-heal promise under a manual-delivery plan. Product pages, checkout text and confirmation emails must say the service is manually delivered and disclose its actual schedule before payment.

## Deployment / external Stripe handoff

After WP3/WP4 are deployed and the operator verifies the canonical `/api/*` Edge Function route:

1. External Stripe operator registers test-mode webhooks for Checkout **and the recurring invoice/subscription lifecycle events required by the implementation**. The dossier's original two Checkout events alone are insufficient for subscriptions.
2. Owner stores test keys directly in Supabase server-side secrets, never chat/Git/client variables.
3. Operator verifies initial payment, exactly-once processing, renewal/failure/cancellation paths and recorded manual-service obligations.
4. Only after separate live activation approval: owner completes live account setup; operator configures live endpoints; owner installs live keys securely; operator verifies a real low-value payment and refund.

A relay describing an automatic handoff does not configure a scheduler or give this agent Stripe access. No subscription billing code, cloud configuration or payment activation was changed by this requirements update.
