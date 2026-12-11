# Stripe and manual-payment reconciliation — runbook

The API creates orders and the webhook **marks them paid**. Everything else —
bank deposits, Cash App screenshots, Stripe payouts — is reconciled by a human
on a schedule. This page is that schedule and those checks.

Companion docs: `docs/PAYMENTS_RED_TEAM.md`, `docs/MONEY_RED_TEAM.md`,
`docs/LAUNCH_GATE.md` #4.

## Non-negotiable invariants (already enforced by the app + tests)

1. A signed Checkout Session never marks an order paid unless it **matches**
   on: pending order id, amount, one-time plan mode, USD currency, and
   test/live environment. (`npm run test:api-stripe-webhook`)
2. Client-supplied prices are never trusted; amounts are recomputed
   server-side from `src/config/pricing.json`. (`test:api-payment`)
3. Refunds reverse the linked sale's commission and lock the order; a refund
   reference cannot be reused. (`test:api-payment`)
4. Unverified lead-form submissions cannot be ordered. (`test:api-security`)
5. Manual payments (Cash App/Zelle/PayPal/screenshot) **never** create an
   order, receipt, or entitlement by themselves. They are money in an
   account, matched by email. Until the match exists, the customer has
   nothing.

If any of those fail on a deployed host, payments stop: see `docs/KILL_SWITCH.md`
§ Stripe.

## Daily reconciliation (10 minutes)

1. Stripe Dashboard → Payments → filter to the last day. For each:
   - Find the order in `server/data/orders.json` (staff view: **Admin → Orders**,
     or `GET /api/orders` as owner) matching the `client_reference_id`/order id
     /email.
   - Status must be `paid` and `amount` must equal the payment exactly.
   - If paid in Stripe but **not** marked in the app (webhook missed), do
     **not** hand-edit JSON. Use **Admin → Orders → Mark paid** (owner action,
     audited by the action itself) with the Stripe session id in your notes,
     then figure out why the webhook failed (`GET /api/health` → `webhook` flag;
     `STRIPE_WEBHOOK_SECRET`; endpoint URL must hit the **Node API host**, not
     the static Vercel frontend).
2. Cross-check `sales.json`: every paid order that was rep-referred has a sale
   row with `orderId` set. A paid order with no sale row means commission was
   never recorded — fix that before the next payout run.
3. Check `/api/notifications/status` once a week for delivery failures if any
   notification-based reconciliation steps depend on email.

## Manual payment intake (Cash App / Zelle / PayPal)

The public `/pay` page instructs customers to put **name + order number** in
the payment note and email the screenshot. When one arrives:

1. Open the screenshot; confirm the amount equals the Builder total the
   customer quoted, the note has a name (and order number if from Builder),
   and the handle matches `MANUAL_PAY` in `src/config/site.ts`.
2. Find or create the order record. There is no automatic link between the
   manual payment and any order — correspondence is by email thread.
   - If a Builder order exists (`orders.json`), mark it paid via **Admin →
     Orders → Mark paid** with a note `manual: cashapp:<handle> <date>`.
   - If no order exists (customer paid from the `/pay` page without checkout),
     create the record by hand in Admin → Orders per the normal process, note
     `manual`, and issue scope confirmation by email. **No files/export unlock
     until payment is confirmed — this includes manual payments.**
3. Confirm over the same email thread, and only then start scope/timing.
4. Log the match in your ops ledger (date, handle, amount, order id, email).
   A weekly sweep of unmatched manual payments is required while this path
   exists — an unmatched screenshot is an untracked liability.

### Before relying on Cash App

`docs/MONEY_RED_TEAM.md` lists an open item: **confirm the receiving account
is suitable for business payments** (Cash App personal vs. Cash App for
Business terms) and that screenshots are stored safely. That is an owner/
compliance decision — this runbook cannot clear it. Until it's closed, the
Stripe path (or invoice-style email) should be preferred.

## Weekly reconciliation (30 minutes)

- Match Stripe payouts to the sum of paid orders in the period.
- Sweep unmatched manual payments (see above).
- Check `sentinel_repair`/deploy hooks had no unapproved activity (Sentinel
  deploys only after human approval — verify the hook log if any deploy
  fired).
- `git log -- since="7 days ago" -- server/data` should be empty (data files
  are untracked; if anything shows up, find out why before doing anything
  else).
- Confirm `orders.json.bak` / `orders.json.corrupt-*` handling in
  `docs/RECOVERY_DRILL.md` is current.

## Monthly

- Re-run `npm run test:api-stripe-webhook` and `npm run test:api-payment`
  against the **production** configuration values in a disposable clone — not
  against live data (see `AGENTS.md` § local validation) — and record the date
  in the ops log.
- Export the order/sales tables (owner) and store the extract outside the
  host per your backup policy.
- Review `FM_MEMBERSHIP_ENABLED` — it must still read `false` unless the
  full recurring lifecycle has shipped and been tested (see
  `docs/SENTINEL_SUBSCRIPTION_REQUIREMENTS.md`).

## Refund path

Owner only: **Admin → Orders → Refund**. This locks the order, reverses the
linked sale's commission (idempotent), and refuses reused refund references.
Stripe-side, issue the refund in the Stripe Dashboard — the app does not move
money. The two must both happen; doing only one leaves the ledger lying.

## If the webhook has been dropping events

1. Treat every paid-in-Stripe order as suspect until inverted. Do not trust
   `status` from before the fault window.
2. Stripe Dashboard → Developers → Events → replay `checkout.session.completed`
   for the affected window **after** fixing the endpoint. The handler is
   idempotent for replays.
3. For any order whose money landed but which the replay cannot link (e.g.
   no pending order existed), create the order, mark it paid as owner, and
   note the recovery in the ops ledger.
