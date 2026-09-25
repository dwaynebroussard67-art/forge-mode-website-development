# Forge Mode API server

Zero-dependency Node server (Node 18+). Start it with:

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
| `POST /api/login`     | Staff login (PBKDF2-hashed passwords in `data/staff.json`).     |
| `GET/POST /api/orders` `/api/leads` `/api/codes` | Token-protected data for the staff portal. |
| `GET/POST /api/deals` · `DELETE /api/deals/:id` | Closed sales with rep commission. The server recomputes the math from `src/config/pricing.json` on every write ($500 custom floor, 25% base, $50 only for a tier 3 or tier 4 monthly plan) so a client can't book a cheaper custom job or a bigger cut. The $49 plan, tier 2, and same-day timing do not qualify. **Reps** can only log deals under their own name, edit/delete their own *unpaid* deals, and never mark anything paid. **Owner** can log for any rep, mark paid/unpaid, and edit or delete anything. |
| `GET /api/pricing` | Public read of the pay structure — handy for sanity-checking the numbers. |

In production it also serves the built frontend from `dist/`.

## Staff accounts

Seeded in `data/staff.json` (PBKDF2-SHA512, 50k rounds):

| Username    | Password            | Role      |
| ----------- | ------------------- | --------- |
| `owner`     | `start-tonight`     | owner     |
| `assistant` | `research-call-close` | staff   |

**Change these before going live.** Generate a replacement hash with:

```bash
node -e "const c=require('crypto');const s=c.randomBytes(16).toString('hex');console.log(JSON.stringify({salt:s,hash:c.pbkdf2Sync('NEW-PASS',s,50000,64,'sha512').toString('hex')}))"
```

## Stripe setup

1. Create a product + **recurring price** ($49/mo) for the membership; put the price id in `.env`.
2. Put your secret key in `.env`.
3. Add a webhook to `https://your-host/api/stripe-webhook` listening for `checkout.session.completed`; put the signing secret in `.env`.

## Local model

Point `FM_MODEL_URL` at any OpenAI-compatible chat completions endpoint (Ollama,
LM Studio, llama.cpp server). The builder sends the brief and expects the
`SiteContent` JSON shape back; if the model is down, the offline engine fills in.
