# Stripe Setup — payment integration notes

> **Safety warning:** This document contains older fallback instructions that
> do not establish a complete, automatically reconciled payment and file-release
> flow. Do not use Paths B or C as proof that an order is recorded or files will
> unlock. A Stripe Payment Link without the API may take money without creating
> an order; the API Payment Link fallback requires manual reconciliation and is
> not automatically marked paid by the existing webhook. Verify the API host,
> durable order storage, Stripe account, webhook and a test-mode purchase before
> enabling production payments. When the order desk is unavailable (e.g. a
> frontend-only Vercel deployment), the Builder blocks card checkout and file
> unlock, and routes buyers to the manual payment options on /pay instead of
> dead-ending them (owner-directed fix, 2026-12-29). That change is not live
> until deployed.

Path A describes the intended full checkout. The remaining paths are historical
fallback notes, not a substitute for an end-to-end verified integration.

**Three rules that never change:**

1. Secrets go in `server/.env` on your machine, and in the **host dashboard**
   (Vercel / Render / your VPS env screen) in production. Nowhere else.
2. Secrets **never** go in GitHub, in chat, in email, or in any `VITE_*`
   variable (those ship to every visitor's browser).
3. Test mode first (`sk_test_...`, card `4242 4242 4242 4242`), live mode
   (`sk_live_...`) only when real customers pay real money.

---

## Path A — Full checkout (the real thing, ~15 min)

### Step 1 — Get the secret key (2 min)

1. Open the [Stripe Dashboard](https://dashboard.stripe.com/) and log in.
2. Top-right toggle: make sure **Test mode** is ON (orange badge) for now.
3. Left sidebar → **Developers** → **API keys**.
4. Under **Standard keys**, find **Secret key** → click **Reveal test key**.
5. Copy it. It starts with `sk_test_...`.

### Step 2 — Paste it in exactly one place (1 min)

Open **`server/.env`** in this repo (it already exists on your machine —
it is gitignored, so it can never leak to GitHub). Find this line:

```
STRIPE_SECRET_KEY=
```

Paste after the `=`, no quotes, no spaces:

```
STRIPE_SECRET_KEY=sk_test_51ABC...yourkeyhere
```

Save the file. **Restart the API server** so it picks the file up:

```bash
# stop the old one (Ctrl+C), then:
node server/index.mjs
# or, for frontend + API together:
npm start
```

### Step 3 — Verify the key is real (1 min)

```bash
npm run stripe:check -- --key sk_test_51ABC...yourkeyhere
```

You want to see `✓ account reachable` and `✓ Checkout Session created`
with a `https://checkout.stripe.com/...` URL. If it says
`charges_enabled is false`, Stripe needs you to finish onboarding first
(Settings → Business settings) — no key will work until that's done.

### Step 4 — Run a test purchase yourself (3 min)

1. Open the site, go to **/builder**, pick anything, open checkout.
2. You should now see the green **"Live Stripe checkout"** badge and the
   button says **"Continue to secure checkout"**.
3. Fill in name + your own email, pay with:
   - Card: `4242 4242 4242 4242`, any future expiry, any CVC.
4. You'll land back on `/builder?checkout=FM-...`.
5. Open **/portal**, enter the order number + email → status should read
   **"Awaiting Stripe confirmation"** until Step 5 is done, then **paid**.

### Step 5 — Webhook: the part that marks orders PAID (5 min)

Without this, money lands but orders never flip to "paid" on your books.

1. Dashboard → **Developers** → **Webhooks** → **Add endpoint**.
2. Endpoint URL: `https://<your-api-host>/api/stripe-webhook`
   (local testing only: use the Stripe CLI — see below — `localhost` can't
   receive webhooks from the internet).
3. **Select events** → add BOTH:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
4. **Add endpoint** → open it → **Signing secret** → **Reveal** → copy
   (`whsec_...`).
5. Paste into `server/.env`:
   ```
   STRIPE_WEBHOOK_SECRET=whsec_...yoursecret...
   ```
6. Restart the API. Re-run the test purchase — the portal should now show
   **"Payment confirmed"** and Admin → Orders shows **paid**.

Local webhook testing (optional):

```bash
stripe login
stripe listen --forward-to localhost:8787/api/stripe-webhook
# it prints a whsec_... — put THAT in server/.env while testing locally
```

### Step 6 — Go live (when real money moves)

1. Dashboard toggle → **Live mode** OFF test mode.
2. Developers → API keys → copy the **live** secret (`sk_live_...`).
3. Replace the test key in `server/.env` AND in your **production host's**
   environment variables (same for `STRIPE_WEBHOOK_SECRET` — live endpoints
   have their own `whsec_...`; test secrets never work in live mode).
4. Redeploy / restart production. Run `npm run stripe:check` against
   production values to confirm: no blockers.

---

## Path B — Payment Link safety net (tonight, ~5 min, no API key)

Use this when customers are waiting and Path A isn't done yet.

1. Dashboard → **Payment Links** → **Create payment link**.
2. Add one product, e.g. "Website build deposit — $149" (any amount; you
   match it to the order by hand in Step 5).
3. **Create link** → copy the URL (`https://buy.stripe.com/...`).
4. Paste into `server/.env`:
   ```
   FM_CHECKOUT_FALLBACK_URL=https://buy.stripe.com/yourlinkhere
   ```
5. Restart the API. The Builder now shows **"Secure Stripe payment link"**
   and the button says **"Continue to secure checkout"** — customers can pay.
6. When Stripe emails you a payment: Dashboard → **Payments** → confirm the
   amount → open your site's **Admin → Orders** → click **Mark paid** on the
   matching order. Now it's on the books and the customer's portal flips to
   **"Payment confirmed"**.

Notes:

- The order number is attached to the link automatically
  (`client_reference_id`), so you can match payments to orders in the
  Dashboard.
- Only `https://buy.stripe.com/...` and `https://checkout.stripe.com/...`
  URLs are accepted — anything else is ignored on purpose.
- The moment `STRIPE_SECRET_KEY` is set, full checkout takes over and the
  fallback retires quietly. Leave the link in place as a backup.

---

## Path C — No API at all (tonight, $0, nothing deployed)

Use this when there is no API host yet (only the Vercel frontend exists).
The customer pays through a Stripe-hosted page; you match each payment by
email in the Stripe Dashboard. No server, no webhook, no new services.

1. Dashboard → **Payment Links** → **Create payment link**.
2. One product, e.g. "Website build", with **"Customer sets the price" ON**
   (this is what lets one link cover every $149–$749 total).
3. Leave email collection ON. **Create link** → copy the
   `https://buy.stripe.com/...` URL. **This URL is public, not a secret** —
   it is safe to text, email, or paste into the site code.
4. Paste it into `src/config/site.ts`:
   ```
   export const STRIPE_PAY_LINK = "https://buy.stripe.com/yourlinkhere";
   ```
5. Push → Vercel redeploys automatically. Done.

What the customer sees:

- A **Pay** link in the nav → `/pay` explains the three steps with a big
  secure-pay button (text them that URL: `forgemodedevelopment.com/pay`).
- In the Builder, checkout shows their exact total with a
  **"Pay $X securely"** button instead of a dead order form.

What you do per sale: Stripe emails you each payment → Dashboard →
**Payments** → match the email + amount to the customer → call/text to
confirm scope and timing. When the API is deployed later, delete nothing:
paste the keys per Path A and automatic checkout, order tracking, and the
portal take over on their own.

## Where everything lives (cheat sheet)

| What | Local (your machine) | Production (the internet) |
|---|---|---|
| Secret key | `server/.env` → `STRIPE_SECRET_KEY=` | Host dashboard env vars → `STRIPE_SECRET_KEY` |
| Webhook secret | `server/.env` → `STRIPE_WEBHOOK_SECRET=` | Host dashboard env vars → `STRIPE_WEBHOOK_SECRET` |
| Payment link | `server/.env` → `FM_CHECKOUT_FALLBACK_URL=` | Host dashboard env vars → `FM_CHECKOUT_FALLBACK_URL` |
| Return domain | automatic in dev | `FM_PUBLIC_ORIGIN=https://your-real-domain` |
| Staff secret | already generated in `server/.env` | generate fresh: `openssl rand -hex 32` |

`server/.env` is in `.gitignore`. `git status` will never show it. If it
ever does, STOP — something changed the ignore rules.

## Troubleshooting

| You see | It means | Fix |
|---|---|---|
| "Online payment unavailable" + "Submit order request" | No key AND no payment link | Path A Step 2 or Path B Step 4 |
| `stripe-not-configured` | Same as above (API didn't load a key) | Check spelling, no quotes/spaces, restart API |
| `stripe-error` on checkout | Key is real but Stripe refused | Finish Stripe onboarding; check Dashboard → Developers → Logs |
| Portal stuck on "Awaiting Stripe confirmation" | Webhook not arriving | Path A Step 5; live URL must be https; check signing secret |
| `bad-signature` in API logs | Wrong `whsec_...` | Test and live endpoints have DIFFERENT secrets — use the matching one |
| `public-origin-not-configured` / 503 in production | `FM_PUBLIC_ORIGIN` missing | Set it to your real `https://` domain on the host |
| Mark paid says "owner only" | You're logged in as staff | Log in with the owner account |

## The full money path, end to end

```
/builder → checkout → Stripe pays → webhook → orders.json "paid"
  → /portal "Payment confirmed" → Admin → Orders "paid" → you build
```

Prove it without spending a cent:

```bash
npm run test:stripe-e2e   # full path against a mock Stripe, no key needed
npm run stripe:check      # honest audit of YOUR configuration right now
```
