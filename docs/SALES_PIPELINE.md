# Forge Mode — Sales Pipeline + Training Portal (Build Note)

This is the build note for the system the dossier describes: the four-tier key
model, the 60-day training portal, and the overnight research→build pipeline
that feeds reps their daily call queue. It covers what was built, where each
dossier rule is enforced, the defaults chosen for the flagged open decisions,
and how to verify every flow by hand.

Nothing here replaces the public application funnel — `/intake` (stamped
applications from forge-mode-jobs) works exactly as before. This is what
happens **after** D approves someone.

---

## 1. Access tiers (dossier §2)

A user's tier is a single field — `role` on their account in
`server/data/staff.json`. Never a bundle of permissions.

| Tier | Role value | What the key opens |
| ---- | ---------- | ------------------ |
| Applicant | *(no account)* | Nothing — the stamped `/intake` download only |
| Trainee | `trainee` | `/training` (portal + field-practice panel) |
| Rep | `rep` | `/training` (reference) + `/queue` + `/queue/add-target` + `/build-request` + `/commissions` (own) |
| Admin (D) | `owner` / `staff` | Everything — every rep's queue and ledger, team keys, training content, call decisions, pipeline control |

**Flow:** application (existing form, unchanged) → D reviews by hand in
Staff Portal → **Team & keys** → *Approve → cut Trainee key*. The account is
created with `approved_at`; D sends the credentials himself (shown once in the
UI for copy/paste — no email service is wired into the server). No account
exists for anyone D doesn't approve.

**Promotion is never automatic.** Trainee → `training_complete` is a status
flip (see §3); `role` only becomes `rep` when D clicks **Approve** on the
end-of-training call (`promoted_to_rep_at` is stamped then).

### Route map (§7), enforced client-side by `PortalGate` and server-side per endpoint

| Route | Trainee | Rep | Admin |
| ----- | ------- | --- | ----- |
| `/training` | ✅ | ✅ (reference) | ✅ (board) |
| `/queue` | ❌ | ✅ | ✅ (any rep's) |
| `/queue/add-target` | ❌ | ✅ | ✅ |
| `/build-request` | ❌ | ✅ | ✅ (manage) |
| `/commissions` | ❌ | ✅ (own only) | ✅ (all) |
| `/admin` | ❌ | ❌ | ✅ |

### Demo keys (seeded at first boot — change before launch)

| Username | Password | Tier |
| -------- | -------- | ---- |
| `owner` | `start-tonight` | Admin (D) |
| `trainee` | `first-week` | Trainee |
| `rep` | `close-tonight` | Rep |
| `assistant` | `research-call-close` | Admin-tier (legacy staff) |

---

## 2. Data model (dossier §3)

The dossier specifies Supabase/Postgres. This repo runs a zero-dependency
Node server with JSON-file storage (the pattern every existing table uses), so
the tables landed as seeded JSON stores — same shapes, same names, swappable
for Postgres later without touching the API surface:

| Dossier table | Store | Notes |
| ------------- | ----- | ----- |
| `users` | `server/data/staff.json` accounts | PBKDF2-hashed passwords, `role`, `approved_at`, `promoted_to_rep_at`, `training_completed_at`, `call_scheduled_at`, `not_approved_at`, `application_code` |
| `training_modules` | `training_modules.json` | Seeded from the operator playbook, editable by D at runtime |
| `training_progress` | `training_progress.json` | `(user_id, module_id, completed_at, note)` — check-in notes required on field modules |
| `targets` | `targets.json` | Full status machine, see §4 |
| `sales` | `sales.json` | Commission recomputed server-side from `pricing.json` on every write |
| `addition_requests` | `additions.json` | Catalog prices auto-fill; customs quoted by D |
| `training_gifts` | `gifts.json` | The §5a compensation site |

All money math flows through `src/config/pricing.json` — page $75 / feature
$150 additions were added there alongside the existing $500 custom minimum,
25% commission, $50 tier 3/4 monthly-plan bonus and $250 trainee-site value. Change it
once, it changes everywhere.

---

## 3. Training program (§5) + end-of-training call (§5a)

**Content:** `docs/ASSISTANT_PLAYBOOK.md` restructured into dated modules —
Days 1–7 foundation (one playbook topic per day), eight weekly field-practice
check-in modules (Days 8–59, each requires a reflection note), Day 60
capstone. D edits all of it at Staff Portal → **Training**.

**The gate** (`server/training.mjs → checkTrainingGate`) — resolves open
decision #1 with the dossier's stated default, *whichever comes first*:

1. **All modules complete**, or
2. **First verified sale** — verified = D marked the sale paid (money landed), or
3. **Day 60** on the calendar since `approved_at`.

The gate flips `training_completed_at` and unlocks exactly one thing: the
**schedule-your-call panel** (embedded video room — a keyed Jitsi Meet room
`forge-mode-call-<username>`, no custom build needed). It never flips the role.

**The call:** D sees every trainee on `/training` (admin board) with progress,
scheduled time, gift status and two buttons — **Approve** / **Do Not
Approve**, with an optional note. Approve → `role: rep` + `promoted_to_rep_at`.
Do Not Approve → `not_approved_at`; the trainee sees a plain final state.

**The gift (either outcome):** once `training_complete`, the trainee requests
what they want built — same intake as a target, minus research — and the
engine builds it **immediately** (same spec-site engine as the pipeline), so
it exists to hand over live on the call. `editor_access_granted` = the Build
Studio (`/builder`) is theirs. Framed as $250+ value: it's the compensation
for finishing training, not a bonus on top of one — which is why not-approved
trainees keep it, stated plainly.

**Field practice (days 8–59):** trainees work real targets D queues for them
(the admin queue view's rep selector includes trainees). The training portal
shows a *field practice* panel — same packet rules, same outcomes — without
opening the rep `/queue`. A field-practice close the trainee logs and D marks
paid is the "first verified sale" trigger.

---

## 4. The overnight pipeline (§4)

**Trigger:** reps submit *tonight's targets* at `/queue/add-target` before
clocking off (batch entry + three-box attestations), or a self-sourced lead
(same form, skips research). Rows land `status: queued`.

**The nightly run** (`server/pipeline.mjs`, daily at `FM_PIPELINE_TIME`,
default 01:00; manual "Run the pipeline now" for admins):

1. **Research** the business — three-box filter; a local model (if
   `FM_MODEL_URL` is set) drafts the research summary, otherwise the rep's
   attestations + notes stand. Contact info is never invented.
2. **Build the spec site** — same engine as the gift site: industry theme
   (20 industries), model-populated or deterministic offline copy, single
   self-contained HTML served publicly at `/specs/<id>.html`.
3. **Generate pitch notes** — the playbook's script structure personalized to
   the business (opener, walkthrough, price ladder, objections, close + log).
4. Flip to `ready`, stamp `built_at` / `ready_at`.

Status machine: `queued → building → ready → downloaded → sold | declined`,
plus `no_contact` (the soft mark). Crash recovery resets a `building` row
stuck >30 min back to `queued` — a rep never sees a half-built entry.

**Information gate (the "key" behavior of §4):**
- The queue list for reps returns only `ready` + outcome rows. `queued`,
  `building` and `no_contact` never reach a rep.
- A `ready` row exposes **only the business name + spec site URL**. Contact
  info and pitch notes exist on the server but are stripped from the list
  response.
- They leave the server only through `POST /api/targets/:id/packet` — the
  **download action**, which writes `downloaded_at` and flips the status.
  That download is the system's proof the rep engaged the target.
- Reps pull all ten at once or one at a time — the portal imposes no schedule.

**Outcomes (rep-set, both required):**
- **Sold** — happens automatically when a `sales` row is created against the
  target (queue → *Sold it* → sale form; server recomputes 25% + $50).
- **Declined** — one flag for "said no" or "couldn't reach," with a one-line
  reason.

**The soft mark:** any `ready`/`downloaded` target with no outcome by the next
morning's run rolls to `no_contact` — private to D, surfaced only in the admin
stats table as a *worked rate* alongside rolled-off counts. Not a strike,
never rep-facing, no automated consequence. Default window: 24h from `ready_at`
(rolls at the next morning's refresh); `FM_TARGET_TTL_HOURS=48` gives the
dossier's alternate 48-hour window — one env var, no code change.

---

## 5. Additions / upsells (§6)

Same engine, same rules as the base sale, at `/build-request`:

- **Page** $75 → $18.75 to the rep, **Feature** $150 → $37.50 — catalog
  items, price auto-fills from `pricing.json`, no quoting.
- **Custom** — no fixed price: the request lands `build_status: quoted` with
  no price until D (or the rep's suggestion, which D confirms) prices it in
  the admin view. No floor, no cap, same 25%.
- **Payment gates the build:** `build_status` cannot move to `building` or
  `shipped` until `payment_status: paid` (D marks it, Stripe wiring per the
  standing open item).
- **Shipping pays out the same day** — `shipped` stamps `shipped_at` and the
  commission counts as paid in the ledger.

Reps can cancel their own requests while still quoted + unpaid. Everything
else is owner-only.

---

## 6. Commissions (§2, §7)

`/commissions` — one ledger per rep: base sales (25% + qualifying tier 3/4 monthly-plan bonus,
pending vs paid) plus shipped additions (25%). Admins see every rep and flip
sales to **paid** right in the ledger — the same mechanism as Deals & pay.
Totals are computed server-side on every request; the client's math is never
trusted.

The legacy **Deals & pay** tab (Staff Portal) remains for hand-logged
template/custom closes; `/commissions` is the pipeline's ledger
(target-linked sales + additions).

---

## 7. Environment knobs

| Variable | Default | Effect |
| -------- | ------- | ------ |
| `FM_PIPELINE_TIME` | `01:00` | Local time of the nightly run |
| `FM_TARGET_TTL_HOURS` | `24` | Hours a ready target stays live before the soft mark rolls it |
| `FM_MODEL_URL` / `FM_MODEL_NAME` | *(unset)* | Local model for spec-site population, research summaries and pitch angles; without it the deterministic offline engine covers everything |
| `SENTINEL_INTERVAL_MS` | `60000` | Pre-existing sentinel loop |

All degrade gracefully: no model configured → offline engine; server down →
site still runs, portal shows its own offline states.

---

## 8. Verify it by hand

```bash
npm install && npm start          # site :5173 + API :8787
```

1. **Applicant → Trainee:** log in `owner / start-tonight` → Staff portal →
   Team & keys → Approve the demo application → cut the key → log in as the
   new trainee.
2. **Training:** as `trainee / first-week`, complete modules at `/training`
   (field weeks require notes) → gate opens → schedule the call → request the
   gift site (built instantly, visible at its `/specs/` URL). As owner,
   Approve on the board → trainee's key opens the queue.
3. **Pipeline:** as `rep / close-tonight`, queue businesses at
   `/queue/add-target`; as owner, `/queue` → *Run the pipeline now* → back as
   rep: new `ready` targets, spec sites open, contact hidden until *Download
   packet*; log outcomes.
4. **Soft mark:** set `FM_TARGET_TTL_HOURS` low (or wait) — unworked targets
   vanish from the rep queue and appear only in the admin stats as rolled.
5. **Sale + payout:** rep → *Sold it* on a downloaded target → owner flips it
   paid at `/commissions`.
6. **Additions:** rep → `/build-request` (page/feature/custom) → owner prices
   the custom, collects payment, ships → commission pays out.

API-level: every flow above is curl-able — `/api/team`, `/api/training/*`,
`/api/targets(+/:id/packet|outcome)`, `/api/pipeline/run|status`,
`/api/sales(+/:id/paid)`, `/api/additions`, `/api/commissions`,
`/api/team/stats` — all Bearer-token protected with the tier rules described
here.
