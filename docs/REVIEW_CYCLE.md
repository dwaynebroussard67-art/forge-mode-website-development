# 90-day review cycle — Forge Mode Development

The Red Queen rule: every check must make the next failure cheaper to find.
This is the recurring calendar. Items marked **[owner]** need a person with
host/dashboard access; the rest can run from a checkout.

Cadence: quarterly (90 days). Owner of the calendar entry: you. If nobody is
accountable for scheduling it, this document drifts like everything else.

## 1. Dependencies and build

- [ ] `npm ci && npm audit --omit=dev --audit-level=high` — zero high/critical.
- [ ] `npm outdated` — review majors; note intentional holds (e.g. pinned
      `@sparticuz/chromium` for the pilot) in the ops log.
- [ ] `.nvmrc` vs `engines` in `package.json` vs `Dockerfile` vs CI
      (`node-version`) — all four agree.
- [ ] `npm run check:foundation` green on the current default branch.
- [ ] Rebuild the Docker image from a clean context (`Dockerfile`) and boot
      it with a scratch `FM_DATA_DIR`; `/api/health` must come up.

## 2. Secrets and credentials — [owner]

- [ ] Run a maintained scanner (e.g. gitleaks) over full history, not just
      `HEAD`. The CI `npm run secret:scan` covers tracked files only.
- [ ] Rotate credentials on the rotation schedule (staff hashes were
      historically committed — see `docs/SECRET_HYGIENE_REPORT.md`).
- [ ] Review `server/.env` on the host: is every value still needed? Is
      `FM_SERVER_SECRET` ≥ 32 random chars? Is `FM_SENTINEL_ALLOW_ORIGINS`
      **empty**?
- [ ] Check GitHub → Settings → Personal access tokens for stale tokens;
      audit deploy keys; audit who has repo admin.
- [ ] Confirm no `.env`/`*.pem`/`id_rsa` ever landed in history:
      `git log --all --diff-filter=A --name-only | sort | uniq -c | grep -Ei '\.(env|pem|key|p12)$|credentials'`.

## 3. Access control and auth — [owner] with repo access

- [ ] Re-verify `docs/AUTHORIZATION_MATRIX.md` against current source — any
      new route not in the matrix is a finding by definition.
- [ ] Review `staff.json`: disable departed accounts (delete + `tokenVersion`
      bump), confirm `mustChangePassword` is false nowhere stale, confirm no
      account shares a password across people.
- [ ] Confirm forced-reset flow works end-to-end: issue a temporary password,
      log in, confirm 428 on every non-setup route, change password, confirm
      12 h token expiry and revocation.
- [ ] SMTP app passwords (Gmail etc.) rotated; `FM_NOTIFY_TO` still the right
      mailbox(es).
- [ ] `FM_TRUST_PROXY` matches reality: `true` only behind the overwriting
      proxy, never on the raw host.

## 4. Data and migrations — [owner]

- [ ] Re-run the restore rehearsal (`docs/RECOVERY_DRILL.md` §2) with a fresh
      backup; record row counts.
- [ ] Review `server/data/*.bak` and `*.corrupt-*` — investigate anything
      unexpected; never bulk-delete them.
- [ ] If the Supabase port has landed: `supabase migration list`, applied
      versions vs `supabase/migrations/`, backup restored to a scratch
      project and row counts compared. If not landed, re-read §migration in
      `docs/LAUNCH_GATE.md` and re-confirm the risk is accepted consciously.
- [ ] Review retention per `docs/DATA_RETENTION.md`: undecided applications
      older than 180 days deleted; DSAR log current.

## 5. Red-team regression sweep

- [ ] Full suite from a clean clone:
      `npm ci && npm run secret:scan && npm run test:json-store && npm run test:url-safety && npm run test:api-security && npm run test:api-payment && npm run test:api-stripe-webhook && npm run test:api-host && npm run test:api-proxy && npm run security:render && npm run audit:stack && npm run audit:industries && npm run audit:variety && npm run test:database && npm run test:sentinel-monitor && npm run test:sentinel-billing && npm run test:research-bridge && npm run test:pipeline-automation && npm run test:sales-bots && npm run check:foundation && npm run test:hiring && npm run test:customer-pilot && npm audit --omit=dev --audit-level=high`
      — record pass/fail per step. Any failure is a launch blocker until
      triaged.
- [ ] `docs/REDTEAM_CLAIMS_AUDIT.md` and `docs/LAUNCH_GATE.md` re-read: every
      "locally tested" claim still passes; every "owner action required" item
      has an owner and a date or an explicit re-acceptance.
- [ ] Dependency-pinning audit actions in `.github/workflows/maintenance-foundation.yml`
      still SHA-pinned (they are, as of 2026-11-23).

## 6. Adversary model refresh

- [ ] Threat model review: who wants what (applicant data? order bribes?
      staff tokens? Stripe payout redirection? model output exfiltration?).
      Update `docs/AUTHORIZATION_MATRIX.md` notes and `docs/LAUNCH_GATE.md`.
- [ ] SSRF surface re-check: any new outbound `fetch`/`http.request` added
      since the last cycle goes through `server/urlSafety.mjs` — search:
      `grep -n -E "fetch\(|http\.request|https\.request" server/*.mjs`
- [ ] Prompt-injection probes (gap — no automated suite yet): run the manual
      probes from `docs/ARCHITECTURE.md` §test-gaps against the assistant and
      copilot paths; record results.
- [ ] Kill-switch verification: on a **staging** clone, exercise every
      switch in `docs/KILL_SWITCH.md` and confirm the `/api/health` boolean
      flips. A switch nobody has flipped may not work.

## 7. Documentation hygiene

- [ ] Any doc claiming "current" behavior was re-verified this cycle; stale
      docs marked historical at the top (see `docs/README.md`).
- [ ] `README.md` setup instructions run from a fresh clone on a clean VM.
- [ ] `AGENTS.md` contract still reflects how the owner wants work done;
      proposed changes go through the owner, not silent edits.

## Record

| Cycle | Date | Run by | Findings | Next due |
|---|---|---|---|---|
| 0 (baseline) | 2026-11-23 | this branch | See `docs/LAUNCH_GATE.md` for what is and isn't verified | within 90 days of first production deploy |
