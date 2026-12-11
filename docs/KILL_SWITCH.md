# Kill switch — worst-case runbook

What to turn off, how, and how to confirm it's off. Every control below is an
environment variable on the API host (`server/.env`) or a systemd unit — no
code changes needed for any of them. After editing `.env`, restart:
`sudo systemctl restart forge-mode` and confirm with
`curl -s https://<api-host>/api/health`.

> This page stops **outbound spend and activity**. It cannot unsend email,
> refund a charge, or revoke money already spent. Those are in
> `docs/PAYMENT_RECONCILIATION.md` and the Stripe Dashboard.

## 60-second total stop

```bash
sudo systemctl stop forge-mode        # the whole API: Sentinel, pipeline, mail, checkout
```

The public site (static Vercel build) keeps serving with no API — checkout,
intake and staff features simply fail closed. Verify: `curl -s -o /dev/null -w '%{http_code}' https://<api-host>/api/health` → connection refused.

To restart selectively, use the per-surface switches below and start again.

## AI / model spend

| Control | Set to | Effect |
|---|---|---|
| `FM_MODEL_URL` | *(empty)* | No local/remote model is called; `/api/generate` and assistant paths fall back to the built-in offline engine (or `engine: "offline"`). |
| `FM_MODEL_NAME` | *(empty)* | Same belt-and-braces. |

`FM_MODEL_URL` is read **server-side only** and never reaches the browser.
There is no other AI spend surface in this repository (no OpenAI/Anthropic keys anywhere in tracked source).

Verify: `GET /api/health` → `"model": false`.

## Sentinel monitoring and auto-heal

| Control | Set to | Effect |
|---|---|---|
| `FM_SENTINEL_ENABLED` | `false` | Scheduler does not run; manual audit endpoints report `sentinel-disabled`. Scans cannot be performed by the service. |
| `FM_SENTINEL_TRIAL_DAYS` | `0` | No free Watch trials are issued to new contacts. |
| `FM_SENTINEL_ALLOW_ORIGINS` | *(always empty in production)* | If set, it punches through the SSRF block for those exact origins. Empty it immediately if it is set. |
| `FM_SENTINEL_ALLOW_HTTP` | *(unset or `false`)* | Never allow plain-HTTP monitors in production. |

Auto-heal **cannot deploy by itself**: repairs are proposals, and deployment
requires an explicit human approval plus a deploy webhook the customer
configured on their own site record. To stop even proposals from being
acted on, leave `FM_SENTINEL_ENABLED=false` and remove per-site deploy
hooks (Admin → Sentinel → site → clear deploy webhook).

Verify: `GET /api/health` → `"sentinelMonitoring": false`, `"sentinelScheduler": false`.

## Pipeline outreach / autonomous builds

The pipeline **never sends messages to anyone** — it builds spec sites and
queues them for a human. But to freeze all automated construction:

| Control | Set to | Effect |
|---|---|---|
| `FM_PIPELINE_AUTO_BUILD` | `false` | No automatic spec-site builds; the queue only fills via explicit owner/rep action. |
| `FM_PIPELINE_TIME` | *(unset)* or `0` | No scheduled run time. |
| `FM_PIPELINE_MAX_ATTEMPTS` | `0` | Even queued targets cannot be auto-built. |

Human-approval requirement is structural (draft-only, spec pages are
`noindex`, retirement returns 410) but this switch removes the automation
entirely.

Verify: `GET /api/pipeline/status` (owner token) → `autoBuild: false`.

## Notifications / outbound email

| Control | Set to | Effect |
|---|---|---|
| `FM_NOTIFY_TO` | *(empty)* | Nothing is emailed anywhere; `notifierConfigured()` → false; applications still record, mail is skipped with a logged reason. |
| `FM_SMTP_HOST` | *(empty)* | Same, at the transport layer. |
| `FM_NOTIFY_FROM` | *(empty)* | Same. |

Use this first if a notification loop is suspected — before rotating SMTP
credentials. Then check counters: `GET /api/notifications/status` (owner) →
`configured: false`.

## Stripe / payments

| Control | Set to | Effect |
|---|---|---|
| `FM_MEMBERSHIP_ENABLED` | `false` | Recurring checkout is refused (it is off by default and must stay off until renewal/cancellation/proration are proven). |
| `FM_CHECKOUT_FALLBACK_URL` | *(empty)* | `/api/checkout` fails closed instead of redirecting to a payment link. |
| `STRIPE_SECRET_KEY` | *(empty)* | API checkout and Sentinel billing are disabled; the site already treats them as unavailable. |
| `STRIPE_WEBHOOK_SECRET` | *(empty)* | Webhook verifies nothing — also stops all payment confirmations. Use only in a real incident; expect orders to stay pending. |

Never remove webhook validation as a "pause" while Stripe itself is live —
clear the key **and** put Stripe in its own pause mode (restricted key or
Dashboard disable) or customers can pay with no order tracking.

Verify: `GET /api/health` → `"stripe": false`, `"webhook": false`, `"membershipAvailable": false`.

## Research bridge (outbound to GitHub / research portal)

| Control | Set to | Effect |
|---|---|---|
| `FM_RESEARCH_PORTAL_BASE` | *(empty)* | No fetches to the research portal; the console reports `research-not-configured`. |
| `FM_RESEARCH_PORTAL_TOKEN` | *(empty)* | Same. |
| `GITHUB_TOKEN` | *(empty)* | Research requests are recorded locally but not filed as GitHub issues. |
| `FM_RESEARCH_REPO` | *(empty)* | Same, belt and braces. |

Verify: `GET /api/research/status` (rep+) → `configured: false`.

## Hiring intake / applicant mail

`POST /api/applications` has no off-switch by design (dropping an applicant on
the floor is not acceptable). To stop **new** applicants during an incident:
block the jobs site at its host, or set `FM_CORS_ORIGINS` to nothing so
cross-origin browser posts are refused (the endpoint itself stays up for the
same-origin intake form). The owner notification mail is controlled by the
`FM_NOTIFY_*` / `FM_SMTP_*` switches above.

## After any kill

1. Leave the switch in `.env` (do not comment it out "temporarily").
2. Restart and verify the matching `/api/health` boolean.
3. Write down what happened, when, and what was turned off — expected in
   `docs/KEEP_THE_LIGHTS_ON.md` style ops log or the incident issue.
4. Tell affected customers/owners by email-only. Do not represent partial
   recovery as full service.
5. Re-enabling is an explicit, deliberate action — one surface at a time,
   verified with the same `/api/health` booleans.
