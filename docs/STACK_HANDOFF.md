# The Stack — build handoff (preserved)

> **Provenance.** This document was uploaded to this repository on branch
> `dwaynebroussard67-art-patch-2` (commit `43e4c6e`) alongside a 113,175-line
> `keep-the-lights-on-PR.patch`. It was never merged and never built. It is
> preserved here verbatim in the body below so the specification is not lost,
> with this status header added above it.
>
> **Status: SPEC ONLY. Nothing described here is built.** The document itself
> says as much in its own opening line ("Spec received. Nothing built.").
>
> **Project boundary.** "The Stack" is a *separate* host application and
> entitlement system — a different product from this website. It is not a
> roadmap item for this repo, and nothing here has been implemented from it.
> See [`STACK_AUDIT.md`](STACK_AUDIT.md) for the template-contract audit this
> document requested in §0.8, measured against the real code.
>
> **Known conflicts with the current codebase** — read before accepting §0.2:
>
> | The handoff proposes deleting | Why that conflicts here |
> |---|---|
> | Edge-rewriting / HTML-injection layer | This repo's editor *is* the injection layer (`data-fm-sel` / `data-fm-hov` plus the Forge Mode bridge in `src/lib/renderSite.ts`). Removing it removes the editor. |
> | Re-anchor engine | Was never built here, so there is nothing to delete. |
> | Template upgrade paths | Out of scope upstream too. |
> | Custom domains / wildcard subdomains | Conflicts with `vercel.json`'s rewrite and the documented path-based deployment on `forgemodedevelopment.com`. |
> | The Forge Mode editor | It exists and works. §0.2 also says it will be kept, so this row contradicts itself. |
> | The template designs | There are 120 of them in `src/data/templates*.ts`. §0.2 says they are built separately — they are built *here*. |
>
> **The audit's verdict (details in [`STACK_AUDIT.md`](STACK_AUDIT.md)):** the
> contract assumed in §0.8 does not hold today. `data-fm-id` coverage is
> **0%**, `categoryFit` does not exist as a field, there are no `PaletteToken`
> or `TypePairToken` enums, no template carries a version, and the renderer
> produces **nine** body sections — not the "7 blocks" the dossier assumes.
> Per §0.8's own instruction, that is reported rather than quietly widened.

---

# §0 — HANDOFF

**Project:** The Stack
**From:** Arena (builder)
**To:** Dwayne Broussard / Forge Mode
**Against:** THE STACK — BUILD DOSSIER v2
**Status:** Spec received. Nothing built. This document precedes code per §13.

---

## 0.1 What I understand I am building

A salesperson researches a small business and creates an invite. The invite is a link. The
owner opens it on their phone and their own website is already there — their name, their
phone, their industry, set in real type on a real page. They confirm four fields, flip
through a deck of designs filtered to their industry, and pull one out of the stack. It
comes forward and becomes a live site with their content in it.

If they buy, that site is theirs. A **build window** opens and for a defined period they
can edit it themselves in the browser. When the window closes the site stays live and
editing returns to the team.

I am building the host application and the entitlement system. I am not building the
editor, and I am not building the templates.

**The one sentence I will design against:** *the build window is the product, and
everything before it is setup for it.*

---

## 0.2 What I am explicitly NOT building

Recording these because each one is a deletion from an existing Forge Mode architecture,
and deletions get re-added by accident unless they are written down.

| Deleted | Why | Ref |
|---|---|---|
| Edge-rewriting / HTML-injection layer | We render these pages. Persistence is a data merge at render time. | §8.2 |
| Re-anchor engine | Customers are pinned to a template version, so the DOM never moves under their patches. | §8.4 |
| Template upgrade paths | Out of scope for v1. A live site must not change because we improved a template. | §8.4 |
| Custom domains / wildcard subdomains | Path-based `/s/{slug}` for v1. | §8.3 |
| The Forge Mode editor | Exists. I build the mount point and the gate. | §2 |
| The template designs | Built separately. I build the system that consumes them. | §2 |

If any of these starts creeping back into the build, it is a scope failure and I will stop
and flag it rather than absorb it.

---

## 0.3 The entitlement machine, stated precisely

§7 and §12 both single this out as a place where "roughly right" is expensive, so I am
restating it as explicit transitions with guards before I write any of it.

| From | To | Trigger | Guard | Writes |
|---|---|---|---|---|
| — | `preview` | invite created | — | `state='preview'` |
| `preview` | `unlocked` | Stripe webhook `payment.confirmed`, **or** admin `mark-paid` | not already paid (idempotent on event id) | `paid_at`, `open_by = paid_at + 30d` |
| `unlocked` | `active` | `POST /api/editor/open` | `state='unlocked'`, `now <= open_by` | `first_opened_at`, `window_ends_at = now + 14d` |
| `unlocked` | `lapsed` | sweep | `now > open_by`, `first_opened_at IS NULL` | `state='lapsed'` |
| `active` | `closed` | sweep | `now > window_ends_at` | `state='closed'` |
| `closed` \| `lapsed` | `active` | extension granted or purchased | — | `window_ends_at = now + days`, `extensions_granted++` |
| `active` | `active` | extension while still running | — | `window_ends_at = now + days` *(fresh, not stacked — §7.3)* |

**Decisions I am making that the dossier leaves open:**

1. **State is a written column, reconciled two ways.** §3 requires state be a column, not
   a computed guess. But a column alone goes stale between sweeps. So: a cron sweep writes
   transitions and fires notifications, **and** every authenticated read of
   `/api/entitlement` and every server render of an owned site self-heals the row if the
   clock has passed. The column is always authoritative; it is simply never allowed to be
   wrong at the moment someone looks at it.
2. **`first_opened_at` is set in a transaction with `SELECT … FOR UPDATE`, only if null.**
   Two tabs opening at once must not start two clocks or double-charge the window.
3. **Stripe webhooks are idempotent on `event.id`,** stored in a `processed_events` table.
   Stripe retries; a retry must not re-grant a window or reset `open_by`.
4. **Extensions do not stack unused time** (§7.3 explicit). An extension on a still-active
   window *replaces* the end date with `now + days`. I will surface this in the admin UI
   so a rep granting an extension to someone with 9 days left can see they are about to
   set it to 7 — it is the specified behavior but it is surprising, and the rep should see
   it before clicking.
5. **Wall-clock days computed in UTC, displayed in the customer's local timezone.** "3 days
   left" must not flicker when they cross midnight in a different zone than our server.

---

## 0.4 Decisions I am making that the dossier does not specify

Flagging each so they can be overruled cheaply now rather than expensively later.

**Patch targeting — `data-fm-id`.**
Patches need a stable target. CSS paths are fragile; that fragility is exactly what the
re-anchor engine existed to solve. Since these are our templates, I will require every
template to emit a stable authored `data-fm-id` on each block root and each editable
element. Patches key on that string. Combined with version pinning (§8.4), a patch target
becomes permanently stable and re-anchoring stays deleted. **This adds a requirement to
the template contract** and needs your sign-off before P2.

**Card pre-renders are build artifacts, not runtime screenshots.**
§4 requires pre-rendered images in the deck. I will generate them in CI per
template+version+category and store them in Supabase storage, rather than screenshotting
live. Runtime screenshotting is slow, flaky, and a dependency on a headless browser in
production. Cost: a card can go stale against its template. Mitigation: pre-render is
keyed to `template_version`, so a version bump forces regeneration.

**Deck cards show generic category content, not the prospect's own.**
The lift (§4) is "cold metal becomes a live page" — the etched plate resolves *into* their
real site. That beat is stronger if the plate is an abstraction and the reveal is the
first time they see their own name in that design. It also makes cards cacheable across
all prospects in a category instead of per-prospect. If you want per-prospect cards, say
so — it is buildable but it costs the cache and weakens the reveal.

**Email transport: Resend.** Magic links, payment confirmation, and the three window
notifications. Swappable behind one interface. Overrule if you have an existing sender —
domain reputation matters more than my preference here.

**Slugs: `{business-name-kebab}-{4-char-nanoid}`.** Readable, collision-free, no
enumeration of the customer list.

**Notification sweep runs hourly, not daily.** "48 hours left" should be accurate to the
hour, not drift up to a day.

---

## 0.5 Risk register

| # | Risk | Severity | Mitigation |
|---|---|---|---|
| 1 | **Template contract gap is unmeasured.** §HANDOFF names this as the true size of P2 and says nobody has measured it. If existing templates need fields outside `SiteData`, P2's estimate is fiction. | **Highest** | This is the #2 next step and I am blocked on access. See §0.7. |
| 2 | **The lift transition on mid-range Android.** §12 names it as one of two places roughly-right is expensive. Shared-element transitions that are smooth on an iPhone routinely are not on a $200 Android. | High | Build it in P2 with a real device in the loop from day one, not at the end. Budget iteration time. Compositor-only properties (`transform`, `opacity`) — no layout-triggering animation. |
| 3 | **Entitlement gate bypass.** A client-side flag is not an entitlement (§7.5). | High | Gate in the server route that renders the owned site. Add an automated test that requests the editor bundle directly with a `preview`-state session and asserts 403. |
| 4 | **Forwarded-link exposure.** §9: this is a link people forward to their spouse. | High | RLS on every table, verified by test, not by inspection. Session is bound to the prospect the token resolved to. |
| 5 | **AI free-tier throttling.** §11 already mitigates by batching at invite creation. Residual risk is the reword path. | Medium | Degrade to a plain text field on any error. Never surface an error state. |
| 6 | **Generated copy inventing credentials.** §11 — a spec site claiming "serving the area since 1982" ends the sales conversation. | Medium | Guardrails in the system prompt *and* a validator on the output that regex-rejects year claims, superlatives, award language, and license/bond/insurance claims. Rejected generations fall back to category defaults. |
| 7 | **Window copy reading as a paywall trick.** §7.4 — this poisons the product if it lands wrong. | Medium | All customer-facing window strings live in one file, reviewed by you as a set before P4 ships. |
| 8 | **Stripe webhook ordering.** Confirmation can arrive before the browser returns from checkout. | Low | Webhook is the only source of truth. The return page polls `/api/entitlement`. |

---

## 0.6 Build order, as I will execute it

Unchanged from §12. Restated with what "done" means so there is no ambiguity at each gate.

| Phase | Done means |
|---|---|
| **P1 — Spine** | Schema migrated with RLS. Magic-link auth working. Rep can create an invite. One template renders a complete page from a hardcoded `SiteData`. **The contract is either proven or exposed here.** |
| **P2 — The deck** | Pre-render pipeline in CI. Rolling carousel with the heat seam. Lift transition continuous, no route change, no white flash, `prefers-reduced-motion` honored, smooth on a mid-range Android. |
| **P3 — The flow** | S1 arrival → S2 confirm (4 fields + Add more) → S4 live preview with bottom bar → change requests reaching the rep. Category fallbacks verified: skipping every optional field still yields a finished-looking site. |
| **P4 — Entitlement** | Full machine. Manual payment path. Server-side editor gate with a bypass test. Countdown UI. Hourly sweep + 3 notifications. Extensions, granted path, admin view. **PREVIEW → CLOSED demonstrable end to end. Shippable here.** |
| **P5 — Stripe** | Payment interface swapped to the `stripe` implementation. Idempotent webhook. Purchased extensions. |
| **P6 — AI** | Server-only key. Batch generation at invite creation into `generated_copy`. Guardrail validator. Reword with text-field fallback. Zero calls during deck flip, asserted by test. |
| **P7 — Editor mount** | `EditSurface mode="live"`. Patch write. Patch merge at render. `data-fm-id` targeting. |

---

## 0.7 What I need from you — ordered by what blocks me soonest

**Blocking P1:**

1. **Supabase project + Vercel project** — or confirmation I should scaffold locally
   against a local Postgres and you wire the hosted environments later.
2. **The `Category` enum.** The deck filters on it (§5) and every fallback keys off it.
   I need the actual list, not a guess.
3. **One template**, in whatever state it exists, as the P1 render target.

**Blocking P2 (and the §HANDOFF step 2 audit):**

4. **Access to the existing templates.** I cannot audit a gap I cannot see. Right now I
   have no repository, no files, and no design source. Until I do, step 2 of the handoff
   is blocked and P2 has no estimate.
5. **`PaletteToken` and `TypePairToken` enumerations.**
6. **The heat accent color.** One value. §4 is explicit that it is used nowhere else in
   the interface and means exactly one thing.
7. **Sign-off on `data-fm-id`** as a template contract requirement (§0.4).

**Blocking P4:**

8. **Approval of the window copy set** (§7.4). I will draft it; you approve it as a block.

**Blocking P5:**

9. Stripe account + price objects. Not needed before P5 by design.

---

## 0.8 Step 2 of the handoff — the template audit

§HANDOFF names this as the second next step and correctly identifies it as the unmeasured
variable that determines P2's real size.

**It is blocked.** I have no access to the existing templates.

When I have them, the audit output will be one row per template:

| Template | Renders all 7 blocks? | Fields needed outside `SiteData` | `data-fm-id` coverage | `categoryFit` declared | Verdict |
|---|---|---|---|---|---|

with a verdict of **conforms** / **conforms after additive change** / **requires contract
change** / **does not ship**. Per §5, a template needing a field no other template has
either gets that field added to *every* template or it does not ship — so the audit's real
output is a list of proposed additions to `SiteData`, costed.

I will not start P2 before this audit is done.

---

## 0.9 Standing guardrails I am holding myself to

Copied forward from §HANDOFF because they are the things most likely to erode under
delivery pressure:

- The `SiteData` shape is not negotiable.
- The entitlement gate is server-side, always.
- It is a **build window**. It never takes a site away.
- Build against the manual payment path first. Stripe last.
- No internal codenames anywhere a customer can read them.
- No purple-to-blue gradients, no glassmorphism, no rounded-card soup. Cold steel and one
  heat accent. It has to look **made**, not generated.

---

## 0.10 Confirmation

I have read the dossier in full. I am not starting code until this document is accepted.

On acceptance I will begin **P1** — schema, RLS, magic-link auth, invite creation, and one
template rendering from `SiteData` — and I will run the **template audit** in parallel the
moment I have access to the templates.

If the audit comes back showing the contract does not hold, I will stop and report rather
than widen `SiteData` quietly to make a render work. That single render proving or
exposing the contract is the most valuable thing in P1, and it is only valuable if I
report it honestly.
