# Red-team: PR #34 "Fix white-screen-on-click + mobile Fast Start lane"

- **Date:** 2026-10-08 (UTC)
- **PR:** #34, merged 2026-10-08 17:05:44Z. Merge commit `35f9782` (HEAD of `master`). Head `712eac3`, base `df3d679` (PR #33 merge).
- **Author:** `dwaynebroussard67-art`, co-author `arena-agent`. No reviews on the PR.
- **Diff under review:** 6 files, +749 / −73: `App.tsx`, `Nav.tsx`, `intel.ts`, `Builder.tsx`, `Home.tsx`, new `QuickStart.tsx`.
- **Working branch:** `arena/7f05fb44-forge-mode-website-development`. All fixes below are on this branch.
- **Scope:** what PR #34 built, what it claims, what is still not built, and every crack found in what should work. Product, pricing, and policy items are routed to the owner (section 5), not changed.

## 0. Status 2026-10-10 — merged with master (addendum)

Master moved three PRs after `35f9782`: **#35** (money-in guardrails), **#38** ("Red-team fixes on PR #34" — an overlapping repair of RT-01/RT-02 by another session), and **#37** (worldwide hiring: 12-language careers, 21 markets, owner-only hiring decisions, application email). This branch merged master (`a0cd837`) in `a9d5e5d`; resolution choices:

- **RT-01 (reload loop):** kept master/PR #38's refined guard (timestamp-windowed, tighter chunk-error signatures) and added back the WebKit signature `Importing a module script failed` from this branch's fix. Harness: loop bounded, 1 reload over 2 loads.
- **RT-02 (hand-off):** kept master/PR #38's state-driven `quickForge` effect and the pages clamp; verified the typed name and phone still reach the preview (harness 10/10). `generate()` keeps its optional override params as an escape hatch.
- **RT-06 (fundraiser unlink):** kept this branch's unlink over master's inherited live URL — master's copy predated the owner decision, and its own retained comment says the url "stays empty until the fundraiser is actually live". Smoke now asserts the unconnected state, with flip instructions in `scripts/smoke.mjs`.
- **Nav:** kept both the restored `/playbook` link and master's new `/careers` link.
- Journey field matcher kept "the feel" (merged Builder renders "The feel you want"; "vibe" matched nothing).

Post-merge verification: `tsc` PASS, `npm run build` PASS, smoke **173/0**, journey **0 blocker · 0 high · 0 medium**, reload-loop and Quick Start hand-off harnesses PASS, invented-facts probe shows placeholders only (trades "Licensed, insured" remains an owner decision), `test:api-proxy` (RT-03), `test:api-security`, `test:api-production`, `test:api-host`, `test:api-stripe-webhook`, `test:research-bridge`, `security:render`, and all audits (`variety`, `industries`, `pricing`, `stack`, `library`, master's `audit:hiring`) PASS. Stripe live checks still need keys.

Master also brought `server/notify.mjs` (SMTP application email, `FM_SMTP_*` env) — the transport RT-07 planned to add. RT-07 should now build on that instead of a new client.

## 1. Bottom line

- PR #34 is not safe as merged. Two of its headline fixes do not work: the chunk-retry guard reloads on every load, and the Quick Start hand-off drops the customer's brief from the generated preview. Its own smoke run was red (three new failures) and its "placeholder purge" claim was false.
- The stated fixes for the white screen and the Quick Start hand-off now work (section 3). The reload loop and hand-off are fixed; the reproductions are in `scripts/redteam/`.
- The largest customer-facing risk is partly fixed. Every generated site used to ship an invented street address, email, phone, and business hours. Those are now visible bracketed placeholders (RT-04). Template copy still carries credential claims ("Licensed, insured", "Background-checked, CPR-certified") and one childcare FAQ with fixed hours. Keeping, removing, or labeling that copy is an owner decision (section 5, decision 2).
- Keep the Lights On is unlinked on this branch (RT-06). The page had linked a live GoFundMe campaign while the README said "not launched" and three launch gates were open. The link comes back only when the gates close (section 5, decision 1).
- I also found a rate-limit bypass (client-controlled `X-Forwarded-For`). It is fixed with a regression test. It needs a check on the live Render service.
- Visitor inquiries from generated sites are saved in Forge Mode's sales table and are not emailed to the business. The visitor now sees "Message saved", which says so (RT-07). Routing messages to the business needs a mail sender, a way to verify the business's address, and your decisions (section 5, decision 3).

## 2. Verification ledger (HEAD `35f9782` → this branch)

| Check | HEAD (PR #34 as merged) | This branch | Notes |
|---|---|---|---|
| `npm run build` | PASS | PASS | |
| `npx tsc --noEmit` | FAIL, 1 error (TS2367, `keepTheLightsOn.ts:150`) | PASS | RT-19 |
| `npm run smoke` (with `npm start` running) | 119 passed / 9 failed | 132 passed / 0 failed | Base `df3d679`: 126 / 6. This branch went 127 / 5 → 132 / 0 when Keep the Lights On was unlinked (RT-06). The API-health check needs `npm start`. |
| `npm run journey` | Crashes at step 4 (harness labels no longer match) | Exit 0, `0 blocker · 0 high · 1 medium` | Remaining medium is a stale check (RT-25). Writes `docs/CUSTOMER_JOURNEY_FINDINGS.json`. |
| `audit:variety --strict` | PASS | PASS | |
| `audit:industries --strict` | PASS | PASS | 29/29 |
| `audit:pricing`, `audit:stack`, `audit:library` | PASS | PASS | |
| `security:render` | PASS | PASS | |
| `test:api-security`, `test:api-stripe-webhook`, `test:api-production`, `test:api-host`, `test:research-bridge` | PASS | PASS | |
| `test:api-proxy` (new) | not present | PASS | Fails on HEAD (attempt 11 returns 200). See RT-03. |
| `stripe:check`, `test:stripe-e2e` | not run | not run | Need Stripe keys. Live checkout is unverified. |
| Reload-loop reproduction (`scripts/redteam/reload-loop.mjs`) | 6 reloads over 6 loads | 1 reload over 2 loads | Loop bounded (RT-01). |
| Quick Start hand-off (`scripts/redteam/quickstart-handoff.mjs`) | 8 pass / 2 fail | 10 pass / 0 fail | Preview now shows the typed name and phone (RT-02). |

Re-run after the RT-04 and RT-06 changes: build, tsc, smoke, the journey, and every audit and API check in the table exit 0. The invented-facts probe now shows placeholders and no dead `tel:` or `mailto:` links (section 3).

Environment limits: there is no browser in the sandbox. RT-01 and RT-02 were reproduced in jsdom against the real production bundle, not in a real browser. Outbound access to gofund.me is blocked, so the campaign's live status is unverified.

## 3. Fixes on this branch

| ID | Fix | File(s) |
|---|---|---|
| RT-01 | Chunk-retry flag is now cleared only by the error boundary's manual Reload. It is no longer cleared on route mount or on any successful load. The global rejection handler no longer re-arms the budget. Result: at most one automatic reload per tab session. | `src/App.tsx` |
| RT-02 | `generate()` takes the patched brief and page count as arguments. The hand-off effect passes them in instead of reading the first render's blank state. | `src/pages/Builder.tsx` |
| RT-03 | Rate limiter and job-application IP stamp use the rightmost `X-Forwarded-For` entry, the one the trusted proxy appended. New regression test `npm run test:api-proxy`. | `server/index.mjs`, `scripts/api-proxy-ip.mjs`, `package.json` |
| RT-05 | Three invented named reviewers (with 5-star ratings) replaced by bracketed placeholders, in both template sets and the normalizer fallback. Same rule as `server/specSite.mjs` (no invented testimonials). | `src/lib/contentEngine.ts` |
| RT-14 | Quick Start is three steps. The unreachable fourth step and its stepper label are removed. | `src/pages/QuickStart.tsx` |
| RT-15 | Placeholder leftovers removed: Contact form ("Coco", "(337) 555-0142"), Builder manual address ("410 N State St, Abbeville, LA"), Admin deal form ("Coco's Barbershop"). Sentinel's demo is kept because it is labeled as a demo. | `src/pages/Contact.tsx`, `src/pages/Builder.tsx`, `src/pages/Admin.tsx` |
| RT-16 | Quick Start no longer sends a default city. It was `SITE.city \|\| "Abbeville"`. | `src/pages/QuickStart.tsx` |
| RT-17 | Smoke expectations updated to PR #34's intended replacements: home CTA is Fast start (`/quickstart`) and the nav link is "Fast start". Journey harness selectors updated to the renamed labels. | `scripts/smoke.mjs`, `scripts/customer-journey.mjs` |
| RT-18 | `/pay` and `/playbook` restored to the nav. PR #34 removed them without listing it. A code comment says to remove them if the removal was intended. | `src/components/Nav.tsx` |
| RT-19 | `FUNDRAISER` typed as `{ url: string; platform: string }` instead of `as const`. Value unchanged. `tsc` passes. | `src/data/keepTheLightsOn.ts` |
| RT-04 (contact facts) | The address, phone, and hours fallbacks are now bracketed placeholders: `[Add your street address]`, `[Add your phone]`, and a `[Add your business hours]` row. The email is empty, so its line is hidden. The title and kicker show `[Add your city]`. A placeholder never becomes a `tel:` or `mailto:` link; the nav and hero fall back to the contact section. The manual form starts with blank hours rows, and the contact form skips its mailto fallback when there is no recipient. Template copy is unchanged (open, section 5). | `src/lib/contentEngine.ts`, `src/lib/renderSite.ts`, `src/lib/types.ts` |
| RT-06 | `FUNDRAISER.url` is empty again, so the page, the Sponsors page, and the sponsor letter show the unconnected state. The URL is kept in a comment for restoring. The KTLO status line now says "Not launched". Smoke: 127 / 5 → 132 / 0. | `src/data/keepTheLightsOn.ts`, `docs/KEEP_THE_LIGHTS_ON.md` |
| RT-07 (interim) | The success message no longer says "Message sent". It says the note is saved and has not been emailed to the business yet. Routing is still open (section 5, decision 3). | `src/lib/renderSite.ts` |
| RT-21 | `lazyPrefetch` no longer exported (Fast Refresh warning). | `src/App.tsx` |
| — | Journey findings file regenerated by the journey run (0 blocker, 0 high, 1 medium). | `docs/CUSTOMER_JOURNEY_FINDINGS.json` |

Reproduction tooling is committed under `scripts/redteam/` (jsdom is already a dev dependency). Run from the repo root:

- `node scripts/redteam/reload-loop.mjs`
- `node scripts/redteam/quickstart-handoff.mjs`
- `ONLY=barber,auto-repair,trades PAGES=10 CITIES="," node scripts/redteam/quickstart-invented-facts.mjs` (set `PHONE=` empty to test the no-phone case)

For the pre-PR state, export the base and point the probes at it: `git archive 35f9782 | tar -x -C /tmp/base && ln -s "$PWD/node_modules" /tmp/base/node_modules && PROBE_ROOT=/tmp/base node scripts/redteam/reload-loop.mjs`. Replace `35f9782` with `df3d679` for the pre-#34 tree.

## 4. Findings, severity-ranked

Severity: **HIGH** = wrong or fabricated content reaches customers, a security control can be bypassed, records can be lost, or a core flow fails. **MED** = misleading UI or copy, a broken secondary flow, or a failing gate. **LOW** = hygiene or cosmetic.

Status: **FIXED** = changed on this branch and verified. **OPEN-DECISION** = needs an owner decision; not changed. **OPEN-NOT-BUILT** = the capability does not exist. **OPEN-LOW** = noted, not changed.

| ID | Sev | Finding | Status |
|---|---|---|---|
| RT-01 | HIGH | Chunk-retry guard reloads on every load when a chunk is persistently missing. PR body claims "so we never reload twice". | FIXED (jsdom) |
| RT-02 | HIGH | Quick Start hand-off ignores the customer's brief. The auto-generated preview shows a default business name and drops the typed phone. | FIXED (jsdom) |
| RT-03 | HIGH | Rate limiter (and the job-application IP stamp) trusts the leftmost, client-supplied `X-Forwarded-For` entry. | FIXED (test); live Render check needed |
| RT-04 | HIGH | Invented business facts on every generated site: street, town, email, hours, and credential claims. | PARTLY FIXED. Contact facts are placeholders. Credential claims and FAQ hours are OPEN-DECISION |
| RT-05 | HIGH | Fabricated named reviews shown by default in templates whose layout includes a reviews section. | FIXED |
| RT-06 | HIGH | Keep the Lights On links a live GoFundMe campaign, contradicting the README and the open launch gates. | FIXED. Unlinked until the gates close |
| RT-07 | HIGH | Inquiries from generated sites are saved in Forge Mode's sales-lead table and are not emailed to the business. The visitor's success message was false. | INTERIM FIX (visitor copy). Routing OPEN-DECISION |
| RT-08 | HIGH | Silent deletion at caps: orders over 1,000 (oldest deleted), leads over 500, applications over 2,000. | OPEN-DECISION (latent) |
| RT-09 | MED | Feature Closet selections change the order and the price, not the generated site. Some "ready" labels promise output that does not exist. | OPEN-NOT-BUILT |
| RT-10 | MED | "AI helper" toggle is a no-op. The Builder never reads it. Copy says the helper fills in hours and services. | OPEN-DECISION |
| RT-11 | MED | If Stripe is configured but the session fails, the order is saved as status "demo". | OPEN-DECISION |
| RT-12 | MED | Quick Start promises a follow-up ("we'll confirm by text", "We call to confirm") that nothing implements. | OPEN-DECISION |
| RT-13 | MED | Sep 29 review's open items are still open: lead form is mailto-only, no draft persistence, portal is read-only, no customer email. | OPEN-NOT-BUILT |
| RT-14 | MED | Step 4 of Quick Start is unreachable, and the stepper showed four steps. | FIXED |
| RT-15 | MED | PR body's "placeholder purge" claim is false; placeholders remained on the Contact form, Builder, and Admin. | FIXED |
| RT-16 | MED | Quick Start sent a default city ("Abbeville") in every hand-off. Conditional: did not render in the eight picks tested, but can reach copy where the about text renders. | FIXED |
| RT-17 | MED | PR #34 left smoke red (three new failures, including "Guided start" and "Playbook" nav checks) and broke the journey harness. | FIXED |
| RT-18 | MED | `/pay` and `/playbook` removed from the nav without being listed. | FIXED |
| RT-19 | MED | `npx tsc --noEmit` failed on HEAD (TS2367). `IS_PREVIEW` was dead at the type level. | FIXED |
| RT-20 | MED | Pricing: all eight orderable features are priced at $0, and `featureAddonPrice` ($150) is not used by any orderable feature. | OPEN-DECISION (pricing) |
| RT-21 | LOW | `lazyPrefetch` exported from `App.tsx` (Fast Refresh). | FIXED |
| RT-22 | LOW | `AppErrorBoundary` fallback omits Nav and Footer. | OPEN-LOW |
| RT-23 | LOW | `SITE_LABEL.phone` hard-coded in `App.tsx`. Matches `SITE.phone` today. | OPEN-LOW |
| RT-24 | LOW | Runtime data tracked in git despite `.gitignore`: `server/data/sentinel.json` (4 scan records with URLs), `gifts.json`, `training_progress.json` (empty). | OPEN-LOW |
| RT-25 | LOW | Journey's "0/20 industry filter chips" check is stale. The templates page now uses a shelf/book browser. | OPEN-LOW |
| RT-26 | LOW | `.nvmrc` pins Node 20; the sandbox ran Node 22. | untested |

### Details for HIGH and MED findings

**RT-01 Reload loop (HIGH, fixed).** `ScrollTop` called `clearRetry()` on every pathname mount. That removed `fm_chunk_reloaded` from sessionStorage, so a persistently missing chunk reloaded on every load. Before: 6 reloads over 6 loads. After: 1 reload over 2 loads. Also, the global rejection handler cleared the flag on its second hit, so a hover prefetch could re-arm the budget; that is now fixed too. Reproduce: `node scripts/redteam/reload-loop.mjs`.

**RT-02 Hand-off ignores the brief (HIGH, fixed).** The hand-off effect ran `generate()` from the first render's closure, which still held the blank default brief, so the generated preview used a default business name and dropped the typed phone. Before: 8 pass / 2 fail. After: 10 / 0. Reproduce: `node scripts/redteam/quickstart-handoff.mjs`.

**RT-03 Spoofable rate limit (HIGH, fixed).** With `FM_TRUST_PROXY=true`, the limiter keyed on `split(",")[0]`, the leftmost entry. Behind a proxy that appends (the usual behavior), that entry is client-controlled. Each request could rotate it and get a fresh bucket, which defeats login brute-force protection (10 attempts per 15 minutes) and the other limits. Before: attempt 11 from the same appended address returned 200. After: 429. The job-application IP stamp used the same value and is also fixed. Assumption to verify on Render: one proxy hop that appends. If Render adds a second hop, the rightmost entry will be that hop, and the hop count should be set explicitly instead.

**RT-04 Invented business facts (HIGH, PARTLY FIXED).** Probe over all 132 templates using the Quick Start hand-off with a blank city: every generated site contained "123 Main Street", "Your Town", a `hello@` email, and the fixed hours Monday–Friday 8:00 AM–6:00 PM, Saturday 8:00 AM–2:00 PM, Sunday closed. The title tag also carried the fallback address. The fallbacks were in `src/lib/contentEngine.ts` (address, phone, email, and hours, in both the manual and brief paths) and in the blank manual form's hours defaults (`src/lib/types.ts`). **Fixed on this branch:** those are now `[Add your street address]`, `[Add your phone]`, and `[Add your business hours]`, with the email empty and its line hidden. Placeholders never become `tel:` or `mailto:` links, and the title shows `[Add your city]`. The owner's answer covered the address, email, and hours. The phone was not named, but it is the same kind of invented fact (a 555 number), so it is treated the same way. Reverse that if you disagree. **Still open (owner decision):** template copy states credential claims ("Licensed, insured, and proud of it" at `contentEngine.ts` ~141; "Fully — and we'll hand you the paperwork" ~151; "Licensed Contractor" ~164; "Background-checked" and "CPR-certified" at ~669 and ~694) and a childcare FAQ with fixed hours ("6:30 AM to 5:30 PM", ~693). That copy is shared by all 132 templates, so the choice of placeholder, removal, or labeled sample copy is yours. The repo already has the right pattern: `server/specSite.mjs` says "Business hours have not been supplied or approved", and `scripts/render-security.mjs` asserts that prospect pages do not invent hours or testimonials. Reproduce: `ONLY=barber,auto-repair,trades PAGES=10 CITIES="," node scripts/redteam/quickstart-invented-facts.mjs`. Result on this branch: street, "Your Town", `hello@`, and invented hours are absent; placeholders are present; there are no dead `tel:` or `mailto:` links. Still present: "Licensed, insured" (trades). Named reviewers are absent (RT-05).

**RT-05 Fabricated reviews (HIGH, fixed).** Three named reviewers with 5-star ratings ("D. Broussard", "K. Landry", "M. Thibodeaux") were the default testimonials in both template sets and the normalizer fallback. 67 of 132 templates include a reviews section in their layout. The section appears when the page plan includes it (confirmed at 10 pages for barber, auto-repair, and trades). Before: two named hits per site. After: zero named reviewers, three bracketed placeholders per site.

**RT-06 Keep the Lights On status (HIGH, FIXED).** The evidence contradicted itself:
- `src/data/keepTheLightsOn.ts` line 12 says "`FUNDRAISER.url` is empty on purpose", and `IS_PREVIEW` is derived from the URL. But the URL (line ~42) was set to `https://gofund.me/05b9e2c41`, so the unconnected state was off at runtime.
- `README.md` line 56: "not launched, no fundraiser connected".
- `docs/KEEP_THE_LIGHTS_ON.md` line 7 said "launched with live GoFundMe link". Its checklist still listed open gates: record the three videos and fill `VOICES[].src` (empty); confirm the organizer credit and whether the campaign is held under a personal GoFundMe; decide the closing line.
- The page and Sponsors copy say donations are "held by GoFundMe" and that Forge Mode "does not receive any portion". That is unverified if the campaign is personal.
- The five smoke failures asserted the unconnected state, so they failed under the live link.
- PR #33 ("Add GoFundMe campaign link…", merged 16:01:29Z) is the change that added the link.

**Fixed on this branch:** `FUNDRAISER.url` is empty again. The donate button, the Sponsors page, and the sponsor letter all follow it. The status line now says "Not launched", and the URL is kept in a comment for restoring. Smoke goes from 127 / 5 to 132 / 0. The campaign's live state is still unknown, because gofund.me is not reachable from the sandbox.

**RT-07 Lead destination (HIGH, OPEN-DECISION).** The generated-site contact form posts to `/api/leads/submit` (`src/lib/renderSite.ts` line 499). That is the only caller of that endpoint. The server stores the message as a sales-pipeline record (`stage: "researched"`, `owner: "website"`, `server/index.mjs` lines ~1831–1832). The business never receives the message, yet the visitor sees "Message sent". The Contact page (Forge Mode's own) is mailto-only.
I tried rerouting the form to `mailto:` and reverted it, because the fallback email was the invented `hello@<name>.com`, and visitor messages could have gone to a domain that belongs to someone else. That fallback is now empty (RT-04), so a `mailto:` reroute would have no recipient. The owner's answer: send to the business's own email when it is set, otherwise to `forgemodeincorporated@gmail.com`. It is not built yet, for three reasons. (1) No mail sender exists, and the server is documented as zero-dependency Node, so one has to be added or written. (2) The recipient must not come from the browser. The form already sends a client-chosen `email` field to `/api/leads/submit`, so without a server-side binding the endpoint becomes an open relay that can email any address. (3) Whether the business owns the address it gives is a product decision. The lead record also stores the business's address in its `email` field, not the visitor's, because the visitor's own email is not collected. Interim fix: the visitor sees "Message saved" and is told the note has not been emailed to the business.

**RT-08 Silent record deletion (HIGH, OPEN-DECISION, latent).** `server/index.mjs` line ~1861: `if (orders.length > 1000) orders.splice(1000)`. New records are unshifted to the front, so the oldest order records are deleted. The same pattern applies to leads (line ~1836, cap 500) and applications (line ~1405, cap 2000). Consequence for money: once an order is deleted, the Stripe webhook cannot match a later successful payment to it, so the customer's payment stays unmatched. The sandbox has zero rows, so this is latent. The fix needs a retention decision (archive rather than delete).

**RT-09 Feature Closet (MED, OPEN-NOT-BUILT).** Selected features are sent in the order body (`src/pages/Builder.tsx` line ~672) and priced. `renderSite(t, c, opts)` (`src/lib/renderSite.ts` line 574) accepts no feature input, and nothing in the renderer references feature ids, so the generated site is the same whether or not features are selected. The closet has 9 "ready", 3 "beta", and 60 "roadmap" entries. "Location & Directions" is "ready", but the renderer has no map or directions output. "Sticky Conversion Bar" is "beta" with no implementation; it is not priced, so it cannot be bought. "Lead Capture Form" is "ready", but its delivery is RT-07.

**RT-10 AI helper (MED, OPEN-DECISION).** `QuickStart.tsx` line ~133 labels the toggle "AI helper ON" or "AI helper OFF — I'll pick", and line ~290 says "AI helper will fill in hours, services and a short intro from what you give us above." `Builder.tsx` never reads the `ai` URL parameter, so the toggle changes nothing. The hours it claims to fill are the invented ones from RT-04. The PR body says the toggle is "labeled honestly" and "drives the existing smart-fill engine". Neither is true.

**RT-11 Stripe failure marked "demo" (MED, OPEN-DECISION).** `server/index.mjs` line ~1881: `saved.status = result.url ? "pending" : "demo"`. If Stripe is configured but session creation fails, the real order is saved as "demo", and the customer's portal shows a demo status.

**RT-12 Follow-up promises (MED, OPEN-DECISION).** `QuickStart.tsx` line ~248 says "Phone * (we'll confirm by text)", and the footer says "We call to confirm". No SMS or call workflow exists in the code.

**RT-13 Sep 29 open items (MED, OPEN-NOT-BUILT).** Confirmed still open against the code:
- Lead form is mailto-only (`Contact.tsx` lines ~13–25 and ~114). Matches the review's section 5, "The lead form still only works via `mailto:`".
- No draft persistence. Only `fm_feature_set` is saved to localStorage (`Builder.tsx` lines ~293–304). The brief and generated site are lost on refresh.
- `/portal` is read-only. The only customer-facing route is `GET /api/orders/lookup`. The only status change is a staff action (`/api/orders/mark-paid`); the portal does not advance stages.
- No customer email. No mail transport exists in `package.json` or in the server.

**RT-14 Dead step 4 (MED, fixed).** `next()` was bound only at steps 1 and 2, and step 3's action is a link to `/builder`. Step 4 could never be reached, but the stepper still showed four steps. Now three.

**RT-15 Placeholder claim (MED, fixed).** PR body: "Stripped the Coco's Barbershop / 410 N State / (337) 555-0142 / coco@shop.com placeholder copy from every user-facing field label, input placeholder…". Before the fix, `Contact.tsx` (placeholder "Coco", phone "(337) 555-0142"), `Builder.tsx` (address "410 N State St, Abbeville, LA"), and `Admin.tsx` ("Coco's Barbershop") still had them. Remaining: the Sentinel demo, which is labeled "Demo: … intentionally degraded", and comments in `intel.ts`. Both are acceptable.

**RT-16 Default city (MED, fixed).** Quick Start always sent `city=Abbeville` (`SITE.city.split(",")[0] || "Abbeville"`), which the Builder adds to the brief notes as "Serving Abbeville.". Across the eight Quick Start picks, that line did not render in the output, so the impact is conditional. It is now blank by default.

**RT-17 Smoke and journey (MED, fixed).** On HEAD, smoke had three new failures from PR #34: "home leads with ready-to-personalize sites", "Guided start link exists in nav", and "Playbook link exists in nav". The journey crashed at step 4 because PR #34 renamed three brief labels ("Physical address" → "Address", "The vibe you're going for" → "The feel you want", "Your own words / slogans" → "Your slogan or one-line promise", "Anything else prevalent" → "What should customers know?") without updating the harness. The PR body's test plan says "npm run smoke passes the navigation-by-clicking suite". That was false.

**RT-18 Nav removals (MED, fixed).** `/pay` and `/playbook` were dropped from the nav without being listed. Restored with a comment.

**RT-19 Type check (MED, fixed).** `FUNDRAISER` used `as const`, so `url` was the literal string and `FUNDRAISER.url === ""` (the `IS_PREVIEW` guard) failed to type-check. The guard was dead code at the type level. The production build (Vite) does not type-check, so `npm run build` still passed.

**RT-20 Pricing (MED, OPEN-DECISION).** `src/config/pricing.json` prices all eight orderable features at 0 and defines `featureAddonPrice: 150`, which no orderable feature uses. Please confirm the intent. I did not change prices.

### Checked and held up

- Server-side price calculation (`calculateOrder`): plan, page count (1–10), feature allowlist, and discount codes are all validated server-side. The client cannot set a price.
- Stripe webhook: signature, mode, currency, livemode, amount, and idempotency are all checked, and `test:api-stripe-webhook` passes.
- Order lookup needs a 128-bit order ID plus a matching contact, and it is rate-limited.
- Login uses PBKDF2 and a rate limit. Legacy bootstrap accounts are blocked in production (`test:api-production`).
- Membership is gated off (`FM_MEMBERSHIP_ENABLED=false` in `render.yaml`).
- Quick Start and server price tables agree (`audit:pricing` passes).
- README claim "132 original templates across 50 categories" matches the code: 132 IDs and 50 distinct industries.

## 5. Decisions for the owner (not changed here)

1. **Keep the Lights On link.** *Answered: unlink until the three gates close. Done on this branch (RT-06).* Still open: confirm the campaign is not personal, or update the copy that says Forge Mode receives no portion.
2. **Missing business facts.** *Answered: visible placeholders, and hide the email link until one is set. Done for address, phone, email, and hours (RT-04).* Still open: the template credential claims ("Licensed, insured", "Background-checked, CPR-certified") and the childcare FAQ's fixed hours. Choose one: placeholder them, remove them, or keep them as labeled sample copy.
3. **Where inquiries go.** *Answered: the business's own email when it is set, otherwise forgemodeincorporated@gmail.com. Not built yet.* Decisions needed: (a) how the business's address is verified before any visitor message goes to it (recommended: a one-time confirmation to that address before forwarding starts); (b) which mail sender to use, as an API key or SMTP credentials stored as Render environment variables (the sandbox cannot reach mail providers, so delivery cannot be tested here). Until then the visitor sees "Message saved" (interim fix, RT-07).
4. **Feature Closet.** Recommended: relabel "ready" items to match what the renderer does, or implement the add-ons before selling them. Stop showing selections as "equipped" for features the site does not contain.
5. **AI helper.** Recommended: remove the toggle and the AI copy until a model is wired. No behavior changes.
6. **Retention.** Recommended: never delete order records. Archive them, and decide retention for leads and applications.
7. **Stripe failure status.** Recommended: "payment unavailable" or "pending" when Stripe is configured but the session fails, not "demo".
8. **Pricing.** Confirm that the eight $0 features are intended, and whether the $150 add-on price should apply to anything.
9. **Hygiene.** Confirm whether `server/data/*.json` should be untracked from git (RT-24).

## 6. Not built vs. supposed to be built

### A. Claimed or implied, but not built

| Item | Where it is claimed | Actual state |
|---|---|---|
| Business receives website inquiries | Feature Closet "Lead Capture Form" (ready); Sep 29 review | Not built. Inquiries go to Forge Mode's sales table (RT-07). |
| Customer email (confirmation, status updates) | Sep 29 review, section 5 ("No email") | Not built. No mail transport exists. |
| Draft persistence (brief, generated site) | Sep 29 review, section 5 | Not built. Only the feature selection persists. |
| Portal stage progression and status updates | Sep 29 review; `/portal` | Not built. Portal is read-only; the only status changes are staff actions such as `/api/orders/mark-paid`. |
| AI helper (fills hours, services, intro) | Quick Start copy; PR #34 | Not built. Toggle is a no-op (RT-10). |
| Feature selections change the site | Feature Closet; Builder "features equipped" | Not built. Renderer has no feature hook (RT-09). |
| Location & Directions | Feature Closet "ready" | Not built. No map or directions output. |
| Sticky Conversion Bar | Feature Closet "beta" | Not built. Not priced, so not sold. |
| Channel Copy Studio | Feature Closet "beta" | Not built. Not priced, so not sold. |
| Campaign Link Builder | Feature Closet "beta" | Partly present: the share dialog in the generated site builds a campaign URL. Not verified end to end. |
| Follow-up call or text after Quick Start | Quick Start copy (RT-12) | Not built. No workflow exists. |
| Customer portal (in the closet as roadmap) | Feature Closet "roadmap" | `/portal` exists in read-only form, so the closet label is inconsistent. |
| Email-based password reset | README: "not configured" | Not built (documented). Owner recovery is manual. |
| Live Stripe checkout | Builder checkout | Configured by environment. Not verified here (no keys). |

### B. Still open from the Sep 29 review (`docs/CUSTOMER_WORKFLOW_REVIEW.md`, section 5)

- Lead form mailto-only: still open (RT-13).
- No checkout draft persistence: still open (RT-13).
- `/portal` read-only: still open (RT-13).
- No customer email: still open (RT-13).

### C. Keep the Lights On launch gates (`docs/KEEP_THE_LIGHTS_ON.md`)

The link is unset on this branch until these close (RT-06).

- Record the three videos and fill `VOICES[].src` (currently empty). Not built.
- Confirm the organizer credit and whether the campaign is held under a personal GoFundMe. Open.
- Decide the closing line. Open.
- Verify the live GoFundMe link. Not verifiable from the sandbox.

### D. Not counted as gaps (by design; listed separately)

- **`docs/APP_DEVELOPMENT_PLAN.md`**: an unapproved app-factory exploration. The document itself says "Nothing above has been applied."
- **`docs/STACK_HANDOFF.md`**: "The Stack", a separate spec-only product. `audit:stack` passes with 0 render errors.

### E. Not gaps, but worth knowing

- Membership is off by configuration (`FM_MEMBERSHIP_ENABLED=false`).
- The templates page replaced industry filter chips with a shelf/book browser (README). The journey's "0/20 chips" check is stale (RT-25).

## 7. Claims vs. evidence (PR #34 body)

| PR #34 claim | Evidence | Verdict |
|---|---|---|
| "loop-prevention flag … so we never reload twice" | 6 reloads over 6 loads on HEAD. Now 1 over 2. | False on HEAD; fixed |
| "npm run smoke passes the navigation-by-clicking suite" | Three new smoke failures on HEAD, including two nav-link checks | False; fixed |
| "Stripped the Coco's Barbershop / 410 N State / (337) 555-0142 / coco@shop.com placeholder copy from every user-facing field label, input placeholder…" | Contact, Builder, and Admin still had them | False; fixed |
| "AI helper toggle is in place and labeled honestly. Right now it drives the existing smart-fill engine." | Builder never reads `ai` | False; open (RT-10) |
| "Manually verified /quickstart renders the four-step flow" | Step 4 unreachable | False; fixed |
| "hands off to /builder with name+phone+vibe pre-filled and auto-generates" | Form pre-fill works. The generated preview ignored the brief (8/2 on HEAD) | Partly true; fixed (RT-02) |
| "Primary CTAs (hero, desktop nav, mobile menu) now point at /quickstart" | Verified (smoke and journey) | True |
| "Accessible at /quickstart, /fast, and /build" | Routes present in `App.tsx` (lines 330–332); smoke exercises `/quickstart` | True |
| "Tap 2: only business name + phone required" | `ready` requires name and phone | True |
| "Nav links re-ordered to surface Fast Start above the fold" | Verified in the nav | True |
| Generated sites are "neutral" and free of placeholder copy | Invented address, email, phone, and hours shipped on all templates (RT-04). Now placeholders. Template credential claims and FAQ hours still ship. | False as merged. Contact facts fixed here; template copy still open |

## 8. Coordination and unconfirmed references

- PR #34 had already landed (2026-10-08 17:05:44Z) before this review, so no waiting or polling was needed.
- No inter-agent messaging tool exists. Coordination happens only through repo and PR artifacts, and I cannot see live activity in other agent conversations.
- **"Retina"**: no branch, PR, issue, or document with that name exists in the repo or in `gh pr list`. Its role is unconfirmed, so I did not hand off to it. Please confirm the role or the branch name.
- **"Dakota"**: no matching artifact found. Unconfirmed.
- Other PRs for context: #33 (GoFundMe link, source of RT-06). Closed without merge: #3, #14, #18, #25.

## 9. Limits of this review

- No browser in the sandbox. RT-01 and RT-02 were reproduced in jsdom against the real bundle. Before merge, run both flows on the Vercel preview of this branch in a real browser.
- gofund.me is unreachable from the sandbox. The campaign's live status is unverified.
- No Stripe keys. `stripe:check` and `test:stripe-e2e` were not run.
- RT-03 assumes Render's proxy appends to `X-Forwarded-For` as a single hop. Verify on the live service by sending two requests with different spoofed first entries and confirming the login limit holds.
- Production data volumes are unknown. The sandbox's order and lead stores are empty (RT-08 is latent).
- Sandbox ran Node 22. `.nvmrc` pins Node 20.

- Sites, saved drafts, and orders created before this change still contain the old invented facts. Those need to be found and corrected by hand. This branch only changes what is generated from now on.

## 10. Files changed on this branch

- `src/App.tsx`: retry-flag policy (RT-01), `lazyPrefetch` not exported (RT-21), rejection-handler fix.
- `src/pages/Builder.tsx`: `generate()` takes the hand-off brief and page count (RT-02); manual address placeholder (RT-15).
- `src/pages/QuickStart.tsx`: three steps (RT-14); blank default city (RT-16).
- `src/lib/contentEngine.ts`: bracketed placeholder reviews replace named fakes (RT-05). Address, phone, and hours fallbacks are placeholders, and the email is empty (RT-04).
- `src/components/Nav.tsx`: `/pay` and `/playbook` restored (RT-18).
- `src/pages/Contact.tsx`, `src/pages/Admin.tsx`: placeholder copy (RT-15).
- `src/data/keepTheLightsOn.ts`: `FUNDRAISER` typed as strings (RT-19). URL unset until the gates close (RT-06).
- `src/lib/renderSite.ts`: placeholders never become `tel:` or `mailto:` links; the email line is hidden while empty; title and kicker show `[Add your city]`; nav and hero fall back to the contact anchor; the contact form skips its mailto fallback when there is no recipient (RT-04). The success message says the note is saved, not sent (RT-07 interim).
- `src/lib/types.ts`: blank manual-form hours rows instead of sample hours (RT-04).
- `docs/KEEP_THE_LIGHTS_ON.md`: status line says not launched and names the unset link (RT-06).
- `server/index.mjs`: rightmost forwarded address for rate limits and application IP stamps (RT-03).
- `scripts/smoke.mjs`: updated the three PR #34 expectations (RT-17). KTLO assertions unchanged.
- `scripts/customer-journey.mjs`: renamed labels (RT-17).
- `scripts/api-proxy-ip.mjs` (new), `package.json` (`test:api-proxy`): regression test for RT-03.
- `scripts/redteam/` (new): reproduction probes for RT-01, RT-02, RT-04, RT-05. Plus `template-ids.txt` (132 IDs). The invented-facts probe checks the placeholders and for dead links, and takes `PHONE=`.
- `docs/CUSTOMER_JOURNEY_FINDINGS.json`: regenerated by the journey run.
- `docs/RED_TEAM_PR34.md` (this file).
