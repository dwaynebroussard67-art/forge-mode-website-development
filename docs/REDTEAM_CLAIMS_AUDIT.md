# Forge Mode — public claims red team

> **Evidence correction:** This is a historical, partly simulated audit, not proof that Stripe or the deployed API is disconnected. The browser harness mocked API responses; the Vercel settings and deployed `VITE_FORGE_API` value were not verified. A 404 at the website's own `/api/health` does not rule out a separate API host. Some verdicts below overstate the evidence and should not be treated as confirmed production behavior. The harness also contains hard-coded verdicts and has not been updated to assess the later branch fixes.

**Original audit label:** 5 November 2026 · branch `arena/9efc5500-forge-mode-website-development`

**Follow-up on this branch (not deployed):** The portal now distinguishes the order API's explicit `no-match` JSON from hosting errors. Builder checkout no longer offers untracked direct payments when the order desk is unavailable, and advises customers not to pay. Export remains gated on confirmed payment; the API and production deployment remain unresolved. The findings below describe the pre-fix audit snapshot.
**Against:** `https://forgemodedevelopment.com` (live) and the `dist/` production bundle built from this commit.
**Method:** every claim was driven in a real Chromium browser with the Forge API absent (the verified production condition), plus live HTTP probes of the deployed domain. Nothing here is inferred from copy alone.

Reproduce: `npm run build && node scripts/redteam/claims-audit.mjs`
Evidence: `.customer-pilot/claims-audit/findings.json` + screenshots.

---

## 1. The finding that matters

**No Forge API is deployed in production.** Every server-backed feature on the site is dead, while the marketing describes it in the present tense.

| Probe | Result |
|---|---|
| `GET https://forgemodedevelopment.com/api/health` | **Vercel `404: NOT_FOUND`** (HTML error page, not the API's JSON) |
| `GET https://api.forgemodedevelopment.com/api/health` | host unreachable |
| Supabase project `forge-mode` (`igntycrdenhiyzjsxpwk`) | **`INACTIVE`** (was `ACTIVE_HEALTHY` on 24 Oct) |
| Edge functions on that project | **0** |
| Hosted migrations | unreadable — connection timeout (project is paused) |
| Vercel project settings | **access denied** — connector token lacks scope |

The frontend resolves API calls to its own origin (`apiBase()` in `src/lib/store.ts:25`, `VITE_FORGE_API` unset). Because Vercel rewrites everything except `api/` to `index.html` and has no `api/` function, every call returns the Vercel 404 page.

Endpoints the UI tried to reach during the audit:
`/api/health` · `/api/applications` · `/api/orders/lookup` · `/api/sentinel/scan` · `/api/assistant/chat`

**Severity: P0.** Four of these are customer-facing and two involve money.

---

## 2. Claim-by-claim verdicts

Legend — **BROKEN**: claim is false in production · **MISLEADING**: technically shipped but implies more than it does · **HONEST**: accurately disclosed · **TRUE**: verified working.

### P0 — money and customer data

| # | Claim on site | Where | Reality | Verdict |
|---|---|---|---|---|
| 1 | "Pay for the one-time build and **own the exported files**" · "**export your files**" · "**Download your export** and choose where to host it" | `Pricing.tsx:10`, `Home.tsx`, `About.tsx` | Download buttons are rendered **disabled**. They unlock only when the server returns `status === "paid"` (`Builder.tsx:342, 1017-1020`). With no API, **the export is unreachable by anyone**, including someone who pays by Cash App. | **BROKEN** — the core deliverable is paywalled behind a system that does not exist |
| 2 | Checkout: "Pay securely with Stripe" | `Builder.tsx:719`, `Pay.tsx:16` | `STRIPE_PAY_LINK = ""` (`site.ts:30`) and `/api/checkout` 404s. Checkout modal shows badge **"Online payment unavailable"**. | **BROKEN** (fails honestly) |
| 3 | "Your email (**receipt + private order lookup**)" | `Builder.tsx:1241` | No order row, no receipt email, no lookup can exist. Label still promised in the live checkout. | **MISLEADING** |
| 4 | Fallback: "Pay $149 now" + Cash App `$deadmanwalkin79` | `Builder.tsx:1283` | Money **can** be accepted, but no order, receipt, or portal entry is created — the customer's payment is untracked and the files stay locked. | **DANGEROUS** |
| 5 | Customer portal: look up order by number + email | `Portal.tsx:97` | API 404 is rendered to the customer as **"No order matches that number and email."** A paying customer is told their order does not exist. | **WORSE THAN BROKEN** |
| 6 | "**Live** sales-rep application form … server-issued applicant stamp" | `Careers.tsx`, `/api/applications` | Submission fails visibly; **no applicant is recorded and no stamp is issued**. Form still accepts full personal data. | **BROKEN** |

### P1 — false or misleading statements

| # | Claim | Where | Reality | Verdict |
|---|---|---|---|---|
| 7 | "**Call or text us**; if we miss you, leave a message" | `About.tsx:33, 46` | **No phone number exists anywhere on the site** (0 `tel:` links). Owner decision was email-only contact. Tells people to use a channel that was deliberately removed. | **BROKEN PROMISE** |
| 8 | "Abbeville, Louisiana — **available 24/7**" | `Footer.tsx:18` | One-owner business with email-only contact and stated "we'll follow up when available" on the same page. | **UNSUPPORTED** |
| 9 | "Let the **AI** guide you (optional, free)" · "**AI helper ON**" | `QuickStart.tsx:131-144` | Toggle sets `?ai=1` in a URL. **Zero AI calls** — audit measured 0 network requests. Everything is the offline content engine. | **MISLEADING LABEL** |
| 10 | "Ask the **AI** assistant" | `SalesAssistant.tsx` | Returns "The assistant is unavailable right now." | **BROKEN** |
| 11 | "One-time builds — now with an **integrity ledger**" | `Pricing.tsx:99` | Manifests are **non-cryptographic checksums**, correctly qualified elsewhere (`Home`, `About`, `Sentinel`). The word "ledger" implies tamper-evidence it does not have. | **OVERSTATED WORDING** |
| 12 | `/pay` tells a 3-step "Pay on Stripe's secure page" story *and* shows "Online payment opening soon" on the same page | `Pay.tsx:16` vs `:77` | Self-contradicting. Page is in the public nav. | **CONTRADICTION** |
| 13 | "Start your site — **under 2 minutes**" | `Home.tsx:114`, Nav | Unverifiable marketing claim; the flow is 4 screens plus preview generation. | **SOFT CLAIM** |

### HONEST — explicitly labelled not-built

These are accurate and should be left alone:

- Sentinel: "Scheduled monitoring, customer-site alerts, subscriptions, and automatic deployment **are not live yet**" (homepage, Pricing, Sentinel)
- Sentinel URL scan blocks with **"Live URL scans require the API"** — honest failure
- Sentinel tiers $29/$79/$199: **"Roadmap only … not available today"**
- Forge Membership $49/mo: **"paused and not currently accepting signups"**, checkout disabled
- Manifests: **"non-cryptographic checksums, not signatures"**
- AI assistant: **"AI · not a person"** disclosure
- Contact form: **"does not transmit … prepare a message draft"**
- Keep the Lights On: **"The donation link isn't connected yet"**
- Generated copy: **"may contain invented prices, hours, testimonials"** warning

### TRUE — verified working

| Claim | Evidence |
|---|---|
| 132 templates, 50 categories | 132 template links rendered in "Every page" |
| 1–10 page packages | `pricing.json` keys 1..10; renderer accepts all |
| $149 flat for 1–2 pages, $249 → $749 ladder | pricing table matches `pricing.json` |
| **9** manual audit checks | `sentinel.ts` defines exactly 9: provenance, links, images, a11y, seo, contact, perf, security, intent |
| Free manual Sentinel audit | runs fully client-side, **no API needed**, renders a real report |
| 2 MB input cap | `sentinel.ts:539`, `server/index.mjs:523` |
| Site preview generation (1–10 pages) | iframe renders real `[data-page]` content from the offline engine |
| 12 languages / 21 markets | `hiring.json`: 12 languages, 21 markets |
| 60 static prototypes | `prototypes/` contains 60 |

---

## 3. What is actually functioning today

Working in production with **no** server:

1. The full 132-template catalog, gallery, book reader, and per-category browsing.
2. QuickStart → Builder → **live site preview** for any template at 1–10 pages.
3. Forge Mode click-to-edit on the preview.
4. **Sentinel pasted-HTML audit** (9 checks) and local repair preview.
5. Contact form (mailto draft, correctly disclosed).
6. All pricing display, including the honest "paused"/"not sold" labels.

Working **only with the API running locally** (verified by the test suite, not in production): staff auth, orders, checkout, Stripe webhooks, applications + notifications, portal lookup, the assistant, the pipeline, commissions, training.

---

## 4. The "coming soon" register

What the site says is not built — and is therefore not a lie, just debt:

- Sentinel scheduled monitoring, customer-site alerts, hosted repairs, auto-deploy, paid tiers ($29/$79/$199)
- Forge Membership $49/mo recurring (checkout + fulfillment + cancellation)
- Live card payments (Stripe link empty; API checkout absent)
- Public URL scanning (needs API)
- The AI assistant (needs API + model)
- Keep the Lights On fundraiser (no processor connected)
- Email-based password reset

---

## 5. Where we actually are

The site is **honest about its roadmap but dishonest about its present tense.** Sentinel, pricing and the campaign pages are carefully qualified. The transaction path is not: it advertises file ownership, receipts and order lookup as if they work, and in production none of them do. The most damaging single behaviour is #5 — a paying customer being told *"No order matches that number and email."*

This also violates the project's own operating contract in `AGENTS.md`:

> "Never represent a form, button, placeholder, local mock, or test-mode transaction as a working production integration."

---

## 6. Recommended next actions, in order

1. **P0 — deploy the API or turn the transaction path off.** Either host `server/index.mjs` (Render/Railway/Fly, per `docs/API_HOSTING.md`), or gate the Builder's order button and Careers form behind a live health check and show "email us" instead. Do not leave a form that silently discards a paying customer.
2. **P0 — fix the portal's 404 handling.** A network/404 failure must never render as "no order matches." Distinguish `404` (no such order) from `503`/unreachable (order desk offline).
3. **P0 — resolve the export paywall.** Either ship an offline unlock (export after acknowledgement, payment reconciled by email) or stop advertising "own the exported files" until the paid-status check has a backend.
4. **P1 — remove "call or text us" and "available 24/7."** No phone exists; both are checkable in seconds by a prospect.
5. **P1 — rename the QuickStart "AI helper"** to what it is: a vibe-based auto-fill. Or wire it to `/api/generate` when the API is up.
6. **P1 — resolve the `/pay` contradiction** and the "integrity ledger" wording.
7. **P2 — verify the deployed bundle matches this branch** before any of the above is called fixed. Repository edits are not production changes until released.

---

## 7. Scope and limits of this audit

- Verified live: the domain, its `/api/*` behaviour, the repo's own build.
- **Not** verified: the deployed bundle's exact `VITE_FORGE_API` value (no access to Vercel project settings — connector permission denied); the DNS/Cloudflare state; Stripe dashboard; whether the Supabase migrations were ever applied (project paused).
- The 132-template photo de-duplication in this branch is **not deployed**. The live gallery still shows the duplicate images.
- Price/claim statements were read from source and the rendered bundle, not from a signed contract.
