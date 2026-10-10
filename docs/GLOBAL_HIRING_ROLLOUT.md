# Global hiring rollout — what is live, what is not, and what to check before hiring abroad

Owner-directed goal: hire sales representatives **everywhere** — China, Brazil, Scandinavia, and
every market in between — publish the hiring page in the applicant's own language, and carry the
owner's message that the money should come back to local businesses instead of the biggest players.

This document is the honest status. It separates **built and tested** from **owner decisions still
open** and **legal work that a website cannot do**.

---

## 1. Built and tested

| Piece | Where | Status |
| --- | --- | --- |
| Careers page in 12 languages | `src/pages/Careers.tsx`, `src/data/hiringLocales.ts` | ✅ live in this build |
| Language + market configuration (single source of truth) | `src/config/hiring.json` | ✅ read by site **and** API |
| 21 markets covering 123 countries, incl. a worldwide catch-all | `src/config/hiring.json` | ✅ |
| Country names in the applicant's own language | browser `Intl.DisplayNames` | ✅ no hand-maintained place-name list |
| Shareable localized links (`/careers?lang=pt-BR`, `?lang=zh-CN`, `?lang=nb`) | `src/pages/Careers.tsx` | ✅ tested |
| Right-to-left layout for Arabic | `document.documentElement.dir` | ✅ tested |
| Application records market, city/country, contact language, work-eligibility confirmation | `server/index.mjs` → `normalizeApplication` | ✅ tested end-to-end |
| Server rejects unknown markets/languages | `invalid-market`, `invalid-language` (HTTP 400) | ✅ tested |
| Public option list for the separate jobs site | `GET /api/hiring/options` | ✅ tested |
| Owner-only hiring decision | `POST /api/applications/status` | ✅ tested (401 anonymous, 403 rep, 200 owner) |
| Owner queue shows markets represented + decision buttons | `src/pages/Admin.tsx` → *intake* tab | ✅ |
| **Email the owner the moment an application lands** | `server/notify.mjs` (hand-rolled SMTP, no vendor) | ✅ tested against a real SMTP conversation |
| Mail status + test button in the owner queue | `GET /api/notifications/status`, `POST /api/notifications/test`, Admin → intake | ✅ owner-only, never returns the password |
| Translation/pay-plan integrity guard | `npm run audit:hiring` | ✅ 12 × 69 strings |

**Languages published:** English, Español, Português (Brasil), Français, Deutsch, Svenska,
Norsk (bokmål), Dansk, العربية, हिन्दी, 简体中文, 日本語.

### Verification run
`npm run audit:hiring`, `npm run audit:pricing`, `npm run test:api-security`,
`npm run test:api-notify`, `npm run smoke`, `npm run journey`, `npm run build`,
`npx tsc --noEmit`, `npm audit` — all pass, 0 vulnerabilities.

---

## 2.1 Application email — setup in five minutes, costs nothing

Worldwide applicants arrive at 3 a.m. local time. The API now emails the owner the moment one
lands, and the email carries what matters for a global queue: **name, market, city/country, the
language to contact them in, experience, availability, work-eligibility confirmation, their own
words, the application stamp, and an explicit "status: pending — nothing approves automatically."**

It is a hand-rolled SMTP client (`server/notify.mjs`) — no Sendgrid, no Resend, no monthly bill.
Any SMTP mailbox works; the free path is the Gmail account the business already has:

```bash
# server/.env
FM_SMTP_HOST=smtp.gmail.com
FM_SMTP_PORT=465
FM_SMTP_SECURE=true
FM_SMTP_USER=your-address@gmail.com
FM_SMTP_PASS=16-character-app-password     # Google Account → Security → App passwords
FM_NOTIFY_FROM="Forge Mode Hiring <your-address@gmail.com>"
FM_NOTIFY_TO=your-address@gmail.com        # comma-separated for more than one inbox
```

Then `npm run notify:test` (or **Admin → intake → Send test email**) delivers one message and
prints exactly why it failed if it does not. Use port `587` with `FM_SMTP_SECURE=false` for
STARTTLS hosts.

Guarantees built into it:
- The applicant is answered **first**; mail is fire-and-forget afterwards. A dead mail server has
  never cost an application — that is tested by killing the SMTP server mid-suite.
- One delivery at a time with a single retry, so a burst cannot open a dozen sockets or hammer a
  mailbox into a rate limit.
- Settings come from the environment only. No request body can redirect mail to an attacker or
  change the host.
- The password is never logged, never emailed, and never returned by the status endpoint.
- Non-Latin applicant names arrive intact: RFC 2047 encoded subject, base64 UTF-8 body
  (tested with 李明 / 广州).
- Unconfigured is a valid state: the API boots, logs `[notify] application mail OFF (…)`, and
  applications keep working.

---

## 2. Fixed while doing this: applications were auto-"approved"

`normalizeApplication` used to stamp **every** incoming public application
`status: "approved"`, and the client fell back to `"approved"` when the API did not answer.

*What it did and did not grant:* access to `/intake` and the training download is keyed by the
unguessable application **code**, not by status — so no applicant gained access they should not
have had. The real damage was on the owner's side: the intake panel counted every stranger as
**Approved**, which is a hiring decision nobody made. With applications arriving from a dozen
countries, that number would have become meaningless.

**Fix**
- New applications are created `status: "pending"`.
- Only `POST /api/applications/status` (owner token) can move an application to
  `approved` / `rejected` / `onboarded`. Rep-tier tokens get 403; anonymous gets 401.
- The decision records `statusUpdatedAt` and `statusUpdatedBy`.
- One-time boot migration: older records that were auto-approved and never touched by a person are
  returned to `pending` with a `statusNote` explaining why. A decision an owner actually made is
  never rewritten. Migration is idempotent.
- `npm run audit:hiring` fails if the server ever auto-approves new applications again.

---

## 3. The mission copy — owner's message, kept honest

The page now carries the owner's reason for hiring everywhere, in every language:

> **Take the money back from ambition.** For years the biggest players have charged small
> businesses for ads, listings, and websites they never own — then watched those same storefronts
> close. The money left town and it did not come back.

Two deliberate choices the owner can overrule at any time:

1. **No profanity on a hiring page.** The feeling is kept; the wording is printable. It travels
   better in China, Scandinavia, and Brazil, and it cannot be screenshotted into a reason not to
   hire us.
2. **Nobody is named.** Accusing identifiable billionaires or companies of "watching us die and
   killing us" is a defamation risk in every one of these jurisdictions, and it costs nothing to
   skip — the page says plainly: *"This page does not attack named billionaires or competitors."*

Change any of it in `src/data/hiringLocales.ts` (English base first, then the locale you care
about); `npm run audit:hiring` will flag a locale left behind.

---

## 4. Owner decisions still open (the page deliberately does not claim these)

These are printed on the page as *not specified*, in all 12 languages, because inventing them would
be a promise we cannot keep:

- Territory rules — exclusive or shared? Per city, per country, per language?
- Employment vs. independent contractor in each country.
- Schedule, minimum activity, and what "five years of service" means for a part-time rep abroad.
- Base pay, if any, and expense/mileage treatment.
- **How reps are paid internationally** — commission is recorded in USD. Brazil pays in BRL under
  Brazilian payroll rules; China pays in CNY under foreign-exchange controls; Scandinavia pays in
  NOK/SEK/DKK with tax withholding. Nothing in this repo moves money to a rep yet.
- Training and equipment: who provides, who pays.
- Whether the 10%-after-five-years ownership offer extends to reps who are not US persons
  (see `docs/OWNERSHIP-PROPOSAL_COUNSEL_REVIEW.md`).

---

## 5. Legal and compliance work a website cannot do

**This is not legal advice. It is the list of things that will bite when the first international
applicant says yes.**

1. **Commission-only pay is restricted or unlawful in several of these markets.** Brazil (CLT),
   China (labor contract law), and the Nordic countries all impose minimum-wage and employment-
   classification rules that a pure 25% commission structure can violate. Some US states restrict
   commission-only roles too. Confirm per country *before* posting an offer.
2. **Worker classification.** Misclassifying an employee as a contractor carries back taxes and
   penalties in Brazil, the EU/EEA, and China. A written local contract is needed per country.
3. **Data protection.** The form collects name, email, phone, city/country, and language from
   people in the EU/EEA (GDPR), Brazil (LGPD), China (PIPL), and others. The page now discloses
   what is collected, that it is stored on Forge Mode's own server in Louisiana, USA, that it is
   not sold or shared, that no background check runs, and how to ask for deletion. Still to do:
   - decide a retention period and actually delete on request (there is **no delete endpoint** —
     today it is a manual edit of `server/data/applications.json`);
   - cross-border transfer mechanism for EU/UK applicants if volume grows;
   - PIPL is the strictest here: storing Chinese applicants' personal data outside China can
     require a security assessment. Get advice before recruiting hard in mainland China.
4. **Visas.** The page states plainly that Forge Mode does not sponsor visas or work permits, and
   applicants confirm they are legally eligible to work where they live. Keep that.
5. **Securities/tax on the ownership offer.** Granting 10% to a non-US person has tax and
   securities consequences in their country as well as yours. That belongs in the counsel review.
6. **Translation review.** The 12 locales are complete and machine-consistent, but they have not
   been read by a native-speaking HR person in each market. Before spending money on ads in a
   market, have one local speaker read `/careers?lang=…` for that market.

---

## 6. Deployment dependencies (still required for real submissions)

The hiring page works in this workspace preview. For the public site to receive applications:

1. Deploy the API (`docs/API_HOSTING.md`) and set `VITE_FORGE_API` at build time to its public URL.
2. Allow the frontend origin in the API's CORS allowlist (`FM_PUBLIC_ORIGIN`).
3. Set `FM_TRUST_PROXY=true` behind a proxy so the 12-applications-per-hour limit counts real
   client IPs. Without it, every applicant behind the proxy shares one bucket and the twelfth
   person in an hour is turned away.
4. Set the `FM_SMTP_*` / `FM_NOTIFY_*` variables on the API host (§2.1) and confirm
   `GET /api/health` reports `"notify": true`. Many cheap VPS plans block outbound 465/587 —
   `npm run notify:test` finds that out in ten seconds instead of during a real hiring push.
5. Set `FM_PUBLIC_ORIGIN` so the email's "review the queue" and applicant links point at the
   deployed site instead of `localhost`.
6. Keep the queue's 2000-record cap in mind: it drops the oldest records once full. Email
   notification now exists; a real database does not. If worldwide hiring succeeds, that is the
   next thing to outgrow.

---

## 7. How to add a language or a market

**Language**
1. Add the entry to `languages` in `src/config/hiring.json` (`code`, `label`, `englishLabel`,
   `htmlLang`, `dir`).
2. Add a full copy set in `src/data/hiringLocales.ts` and register it in `OVERRIDES`.
3. `npm run audit:hiring` — it fails until every one of the 69 strings exists, the commission
   numbers still read 25% / 45% / 22.5% / 10%, the honesty sentences survived translation, and
   country names resolve in the new language.

**Market**
1. Add `{ id, englishLabel, countries: [ISO-3166 alpha-2] }` to `markets` in
   `src/config/hiring.json`. Nothing else needs translating — country names come from `Intl`.
2. `npm run audit:hiring` — it rejects duplicate ids, invalid ISO codes, and any country claimed by
   two markets (which would split one applicant pool between two buckets).

---

## 8. Not built (say so out loud rather than imply it)

- Payroll, payouts, or contracts in any currency.
- Equity/ownership issuance, a cap table, or five-year service tracking
  (see `docs/OWNER-DIRECTED_OWNERSHIP_TERMS_DRAFT.md`).
- SMS or push notification (email is built; text messages would need a paid gateway).
- An application delete/purge endpoint — removal on request is a manual edit of
  `server/data/applications.json` today, and the page tells applicants they can ask for it.
- Applicant-facing status lookup ("was I approved?") — deliberately absent, since the application
  code is the only key and it opens intake, not a decision.
- Per-country pricing, tax, or invoicing.
- An application delete/purge endpoint.
