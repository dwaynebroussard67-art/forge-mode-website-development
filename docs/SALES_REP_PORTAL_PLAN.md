# Sales Rep Portal — what will work, what won't

**Status:** assessment for the owner. Nothing in here is built.
**Date:** 2026-10-06
**Question asked:** *"There's a sales rep portal I want to add… tell me what will work and what won't."*

---

## 0. The short version

**Most of what you described already exists in this repo** — you may not
realize how much. The rep tier, the queue, the target list, the audit
engine, the hosted spec sites, and the call-prep scripts are all here and
working. What's genuinely missing is five things, and three of them need a
decision from you before anyone writes code.

The idea I'd push back on: **tracking *who* looked at a site.** Everything
else — opens, time on page, what was read, whether a different device
opened it — is buildable and useful. "A different person signed in" is not
a thing that can happen on a site with no login, and building anything that
*claims* to know who a visitor is would be both unreliable and the single
fastest way to lose the trust the pitch depends on.

---

## 1. What already exists (before you spend a dollar)

| What you asked for | What's already here | Where |
|---|---|---|
| **A special key for approved reps** | Four-tier auth: `trainee`(1) → `rep`(2) → `owner`/`staff`(3). Owner approves an applicant and mints the account. | `src/lib/portal.ts`, `PortalGate.tsx`, `server/index.mjs` |
| **Application → you get in contact → they get a key** | The whole funnel exists: stamped `FM-APP-` codes, application queue, owner approval, 60-day training, promotion to rep. | `/intake`, `docs/JOBS_FUNNEL_INTAKE_SPEC.md`, `docs/SALES_PIPELINE.md` |
| **A rep's list of businesses they've called** | The target queue, with statuses (`queued` → `ready` → outcome / `no_contact`), 24-hour TTL, self-sourced flag. | `/queue`, `server/pipeline.mjs` |
| **"Research" button** | The pipeline organises supplied notes and builds a concept site per target, generating draft call-prep notes. It does **not** search the web — see §3. | `server/pipeline.mjs`, `src/lib/intel.ts` |
| **"Audit" button (red-team the research)** | Sentinel: nine heuristic checks (provenance, links, images, a11y, SEO, contact, perf, security, intent) plus deterministic repair preview. | `src/lib/sentinel.ts`, `server/index.mjs` |
| **Websites built as well as salesman scripts** | `buildSpecSite()` renders a real site per target; `buildPitchNotes()` writes the call-prep script. Both already run nightly. | `server/specSite.mjs` |
| **Hosting on our own infrastructure** | Spec sites are already served by our API at `/specs/<path>`. | `server/index.mjs:2565` |
| **Rep commissions** | Base 25%, custom-build minimum, ledger. | `/commissions`, `src/config/pricing.json` |

**So the ask is smaller than it sounds.** You are not starting from zero on
any of it.

---

## 2. The five things that are actually missing

### 2.1 The shared "up for grabs" pool — **buildable, cheap, worth it**

You described: a rep researches ten businesses, keeps the best, releases the
rest to a pool every rep can see live.

There is no pool today. The targets table is per-owner, not shared.

**What works:** add a `pool` status and a shared view. A rep releases a
target → it becomes visible to every rep at tier 2 → a rep claims it → it's
theirs.

**What will bite you, and the fix:**
- **Two reps calling the same business at the same time.** Needs a *claim
  lock*: claiming sets `claimedBy` + `claimedUntil` (say 72 hours) in one
  atomic write. Without it, the pool becomes the reason reps quit.
- **Stale leads.** A business that was released in March is not the same
  business in October. Every pooled row needs an age stamp and a visible
  "researched N days ago," and rows should expire out of the pool rather
  than accumulate.
- **Duplicate research.** Two reps researching the same town on the same
  night will both find the same plumber. De-duplicate on
  `businessName + phone` at insert time, not at display time.

That is a day or two of server work and a screen. **This is the highest
value-per-hour item on your list.**

### 2.2 A per-rep branded domain — **buildable, but pick the right shape**

You said: put it on our own infrastructure, so we control it, like
`forgemodedevelopment.com/bears-meat-market`.

Three ways to do it, and they are not equal:

| Shape | Cost | Looks like | Risk |
|---|---|---|---|
| **A. Path on our domain** — `forgemodedevelopment.com/spec/bears-meat-market` | Free | Obviously our site | Lowest. No DNS, no cert, works today. |
| **B. Wildcard subdomain** — `bears-meat-market.forgemodedemo.com` | Free (one wildcard DNS record + one wildcard cert) | A real standalone site | Low. One cert covers every prospect forever. |
| **C. Their own domain** — `bearsmeatmarket.com` | ~$12/yr *per prospect* | Undeniably theirs | **High — see below.** |

**Recommendation: B.** It reads as a real site, it stays on our
infrastructure, it costs nothing per prospect, and it scales to hundreds of
previews on one certificate. A is the fallback if you want zero setup.

**Why C is a trap, even though it's the most impressive:** registering a
domain in someone else's business name *before they have agreed to anything*
is the kind of thing that turns a generous pitch into a threatening one. It
also creates a real cost per cold call — you'd be paying for domains for
businesses that will mostly say no — and if a prospect ever takes it badly,
you've spent money to make an enemy. **Offer the domain as part of the deal
once they say yes, not as the opening move.** That's also the honest version
of the pitch: *"here it is on a temporary link; say the word and it moves to
your own name."*

### 2.3 Analytics on the preview sites — **buildable; here is the honest version**

You want: how many times it was opened, what was clicked, what was looked
at and for how long, whether anything was read — timed to tell you the
right moment to call back.

**What actually works, cheaply:**
- **First-party, cookie-less, aggregate:** page views, unique-ish visitors
  (a daily-rotating device hash), time on page, scroll depth, which
  sections were expanded, whether the contact form or phone link was
  clicked.
- **"Someone besides the rep opened it."** — comparing the rep's own
  device hash against everyone else is reliable and is the single most
  useful signal you named. It is the difference between "nobody looked" and
  "they looked four times."
- **Call-back timing.** A simple rule beats a model: *opened more than once
  in the last hour, or spent over 90 seconds on the pricing section* → call
  now. That's a conditional, not an algorithm, and it will outperform a
  fancy one at your volume.

**What will not work, and I'd refuse to fake:**
- **"A different person signed in."** Preview sites have no accounts, so
  nobody signs in and there is nothing to identify. The closest true
  statement is *"opened from a second device,"* which is a guess and needs
  to be labelled as one. If you ever tell a prospect you know who opened
  their link and you're wrong, you have torched the only asset this
  business runs on.
- **Real-time per-person tracking that you act on.** Two problems.
  First, it is legally exposed: the business owner never consented to being
  measured, and some states treat device fingerprinting as personal data.
  Second, and worse for you: **the moment a prospect realizes the free site
  was a tracking device, the pitch inverts.** The whole reason "I couldn't
  find your website so I built you one" works is that it's generous. A
  measured, profiled, scored target is not a gift.

**The line I'd hold:** measure the *site*, not the *person*. On the page
itself, say so — a small footer line on every preview: *"This is a
preview we built for you. We can see when it's been opened, the way any
website can."* That sentence costs you nothing, is true, and is the reason
a prospect will still take your call when they notice.

### 2.4 "AI researches ten businesses per form" — **the part that's mostly not built, and shouldn't be freestyle**

This is the biggest gap. Read `docs/ASSISTANT_PLAYBOOK.md` and
`server/pipeline.mjs`: the current design deliberately does **not**
research. It organises what a human supplied. That was a defensible choice
and it is why the pipeline is safe today.

If you want the machine to go find candidates, here is what changes:

**Workable:**
- Pull from **public business directories** you're allowed to read, record
  the source URL for every field, and treat every fact as unverified until
  the audit step.
- Cap it: ten candidates per run, one town at a time. Volume is not your
  problem; accuracy is.
- **Every scraped field carries its source.** This is the same principle
  the campaign page uses for the SNAP claim — if you can't point at where
  a fact came from, it doesn't go in front of a customer.

**Not workable / risky:**
- **Automated outreach.** Emailing or texting scraped contacts to cold
  pitch a website runs into consent rules fast. Phone calls you make
  yourself, with a script, are a completely different risk profile. Keep
  the human on the dial.
- **Making up details.** A generated spec site claiming "serving the area
  since 1982" ends the sales conversation and possibly worse. The existing
  renderer already suppresses unverified claims (`security:render` asserts
  this). Whatever you add must keep that property.
- **Scraping behind a login, or ignoring a site's terms.** Not worth it.

### 2.5 The rep "shell/domain" itself — **easy, once §2.2 is chosen**

A per-rep landing shell with their numbers, their list, their pool view,
their analytics. The auth tiers already give you the grouping; it's a
screen plus a filter, not a new system.

---

## 3. The workflow you described, mapped

Your sequence was: **research → audit → production → build site + script.**

That maps onto what's here almost exactly, with one addition:

```
   ┌─────────────┐    ┌──────────────┐    ┌───────────────┐    ┌──────────────┐
   │  RESEARCH   │ →  │    AUDIT     │ →  │  PRODUCTION   │ →  │  BUILD       │
   │             │    │  (red team)  │    │               │    │              │
   │ pipeline +  │    │ Sentinel's   │    │ rep claims or │    │ buildSpecSite│
   │ sources     │    │ 9 checks +   │    │  releases to  │    │ buildPitch-  │
   │ recorded    │    │ source re-   │    │  the POOL     │    │ Notes        │
   │             │    │ verification │    │               │    │              │
   └─────────────┘    └──────────────┘    └───────────────┘    └──────────────┘
                                                 ↑
                                      the piece that doesn't exist yet
```

**The audit gate is the good idea here.** Making "audited" a *state a lead
must reach* before a website is built for it is exactly right — it's the
same shape as the existing `queued → ready` transition, and Sentinel already
does the work. My only change: the audit should check **provenance** (is
there a source for this phone number?) not just site quality. A site built
on a wrong phone number is worse than no site.

---

## 4. What I'd build, in order

| # | Thing | Effort | Blocked on |
|---|---|---|---|
| 1 | **Shared pool** with atomic claim, 72h hold, dedupe on name+phone, age expiry | ~2 days | nothing |
| 2 | **Wildcard subdomain hosting** for spec sites (`{slug}.forgemodedemo.com`) | ~1 day | your domain choice (§2.2) |
| 3 | **Preview analytics** — first-party, cookie-less, aggregate + "second device opened it" | ~2 days | §2.2, and the disclosure line |
| 4 | **Audit-as-a-gate** — a lead can't reach `ready` until it's been through Sentinel and has sources | ~1 day | nothing |
| 5 | **Per-rep shell** — their numbers, list, pool, analytics | ~1–2 days | 1 + 3 |
| 6 | **Assisted research from public sources** with per-field provenance | ~1 week | a legal read on §2.4 |

Items 1 and 4 are unblocked and high-value. **I'd start there.**

---

## 5. What won't work, stated plainly

1. **"Free" has a floor.** Hosting is cheap but not zero: a Node API host
   plus a domain. Previews on our own domain are free per prospect.
   *Buying a domain per prospect is not free and I'd advise against it.*
2. **You cannot know who opened a link.** You can know *that* it was
   opened, how often, from roughly how many devices, and for how long.
   Anything claiming more is a guess dressed as a fact.
3. **Automated cold outreach will get you in trouble** faster than it gets
   you customers. The dial stays human.
4. **The pool needs anti-collision or it will hurt you.** Two reps calling
   one bakery is worse than no pool at all.
5. **"The AI researches businesses" is not a switch.** It's a pipeline with
   sourcing rules, caps, provenance, and a human approving before anything
   faces a customer. It's buildable — it just isn't a button.

---

## 6. What I need from you

1. **Domain shape** — path on `forgemodedevelopment.com`, or wildcard
   subdomain? (I recommend the wildcard.)
2. **Hosting** — is there a Node host for the API yet? Several features
   above depend on the API being always-on, and
   `docs/JOBS_FUNNEL_INTAKE_SPEC.md` says it isn't deployed.
3. **The analytics disclosure line** — approve the footer sentence on
   preview sites. Without it I'm not comfortable building §2.3.
4. **Pool rules** — how long may a rep hold a claimed lead before it
   returns to the pool?
