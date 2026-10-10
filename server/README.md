# Forge Mode API server

Zero-dependency Node server (Node 20+). Start it with:

```bash
node server/index.mjs
```

It serves:

| Endpoint              | Purpose                                                        |
| --------------------- | -------------------------------------------------------------- |
| `GET  /api/health`    | Liveness probe                                                  |
| `POST /api/generate`  | Populates a template via your **local model** (Ollama / LM Studio / any OpenAI-compatible endpoint). Returns 503 when no model is configured — the site then uses its built-in offline engine, so nothing ever blocks. |
| `POST /api/checkout`  | Creates a **Stripe Checkout** session (one-time or subscription). Without a key it records the order in demo mode. |
| `POST /api/stripe-webhook` | Verifies Stripe signatures and marks orders `paid`.        |
| `POST /api/login`     | Staff login (PBKDF2-hashed passwords in `data/staff.json`); temporary accounts must change password before using protected routes. |
| `POST /api/change-password` | Change the current account password, rename the owner login, or (owner-only) issue a forced-change staff reset. |
| `GET/POST /api/orders` `/api/leads` `/api/codes` | Token-protected data for the staff portal. |
| `GET/POST /api/deals` · `DELETE /api/deals/:id` | Closed sales with rep commission. The server recomputes the math from `src/config/pricing.json` on every write ($500 custom floor, 25% base); the former monthly-plan bonus is inactive and client-supplied tiers are ignored for new deals. **Reps** can only log deals under their own name, edit/delete their own *unpaid* deals, and never mark anything paid. **Owner** can log for any rep, mark paid/unpaid, and edit or delete anything. |
| `GET /api/pricing` | Public read of the pay structure — handy for sanity-checking the numbers. |
| `GET /api/pipeline/status` · `POST /api/pipeline/run` | Owner-only. Auto-build settings, queue counts, and the last run; manual run trigger. Queued targets build automatically (`FM_PIPELINE_AUTO_BUILD`, `FM_PIPELINE_AUTO_DELAY_SECONDS`, `FM_PIPELINE_MAX_ATTEMPTS`). See `docs/SALES_PIPELINE.md`. |

In production it also serves the built frontend from `dist/`.

## Staff accounts and recovery

Fresh installs create **no shared/default staff accounts**. User records live in
`server/data/staff.json`; passwords are PBKDF2-SHA512 hashes, never returned by
the API. On the API host, run the interactive bootstrap/recovery command as the
service account:

```bash
npm run account:owner
```

It defaults the owner username to `ironscribe` on a fresh install, normalizes
usernames to lowercase (login is case-insensitive), asks for the password twice
without echoing it, and invalidates existing owner sessions. The password is not
written to a credential file or command history. Use a new private password;
never paste it into chat or source files.

In Admin → Setup, an owner can also change their username and password together.
An owner can issue a random temporary password to another staff account; the
reset revokes that account's sessions, and its next login is limited to choosing
a new private password (minimum 12 characters). New accounts follow the same
first-sign-in flow. Send temporary credentials through a separate private
channel.

There is no email-based self-service reset configured. The system cannot recover
an original password from its hash. If the owner loses access, someone with
server-file access must run `npm run account:owner` on the API host; deploy the
API and its persistent `server/data` storage before expecting account changes to
work online.

If installing manually, generate a strong random `FM_SERVER_SECRET` (at least
32 characters) before starting with `NODE_ENV=production`. Never commit
`server/.env` or a production `staff.json`. The installer creates an empty,
private account store and prints the command for setting up the owner; it does
not print or save a shared bootstrap password.

## Stripe checkout and webhook setup

Stripe Checkout is created with inline `price_data`; this code does not read a Stripe Price ID. The $49/month reference amount is read from `src/config/pricing.json`. Membership checkout is **disabled by default** with `FM_MEMBERSHIP_ENABLED=false` while renewal, entitlement delivery, and cancellation handling remain incomplete; one-time checkout is separate.

1. Deploy the Node API over HTTPS on its own host. The static Vercel frontend does not run `server/index.mjs` or provide `/api/stripe-webhook`.
2. On the **API host only**, set `STRIPE_SECRET_KEY`, `FM_PUBLIC_ORIGIN=https://forgemodedevelopment.com`, and a strong `FM_SERVER_SECRET`. Never put secret keys in `VITE_*` variables or browser code.
3. In Stripe Dashboard → Developers → Webhooks, add the exact API endpoint, for example `https://api.forgemodedevelopment.com/api/stripe-webhook`. Select `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
4. Copy the endpoint's `whsec_...` signing secret into `STRIPE_WEBHOOK_SECRET` on the API host and restart/redeploy the API. Do not paste secrets into chat or commit `.env`.
5. Send a test Checkout payment and verify the order changes to `paid` in the staff order view / authenticated order portal. The browser success return is not payment proof; only a correctly signed webhook matching the pending order, amount, mode, currency, and live/test environment marks it paid.

For local testing, use Stripe CLI to forward events to `http://localhost:8787/api/stripe-webhook` and set the temporary signing secret printed by `stripe listen` in the local server environment. Do not use the CLI secret in production.

**Current limits:** the webhook records the initial Checkout payment only. It does not deliver membership entitlements, process subscription renewals or failed invoices, create a billing portal, or cancel subscriptions. Do not advertise automated recurring-plan fulfillment or self-service cancellation until those flows are implemented and tested.

## Local model

Point `FM_MODEL_URL` at any OpenAI-compatible chat completions endpoint (Ollama,
LM Studio, llama.cpp server). The builder sends the brief and expects the
`SiteContent` JSON shape back; if the model is down, the offline engine fills in.
