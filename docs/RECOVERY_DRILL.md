# Recovery drill — backup, restore, redeploy

A drill you have not run is a hope, not a plan. This is the quarterly
procedure. It is designed to be executable on paper in under an hour and
on a real host in an evening.

What it covers: the JSON store, the systemd service, the frontend, rollback.
What it does **not** cover: Supabase (migrations exist but the live API is
not ported — see `supabase/README.md`), Stripe (external state; you can
only reconcile against it, not restore it), DNS, and email.

## 0. Roles and preconditions

- Drill owner: the human doing it. Approver: the owner (you).
- You need: SSH/root on the API host, access to the repo, and a scratch
  directory you are allowed to fill and delete.
- Never drill against a production data directory mounted live. Copy it.

## 1. Back up (5 minutes)

```bash
sudo ls -la "$FM_DATA_DIR"        # or: sudo ls -la /opt/forge-mode/server/data
sudo tar -C "$(dirname "$FM_DATA_DIR")" -czf "backup-$(date +%Y%m%d-%H%M).tar.gz" "$(basename "$FM_DATA_DIR")"
sudo sha256sum backup-*.tar.gz > SHA256SUMS
```

The kit: every `server/data/*.json` including `staff.json` (contains salted
password hashes — **treat the tarball like a password vault**; encrypt it
for anything other than same-host storage, e.g. `gpg -c` or a restricted
mount), plus `server/.env` (contains Stripe/SMTP/secret values — never
commit it, never paste it), plus `src/config/pricing.json` (covered by Git).

`server/db.mjs` also leaves `*.bak` (last good write) beside each table and
`*.corrupt-*` (quarantined unreadable files) after a parse failure. Include
both in the backup and never delete them during a restore — they are the
only copy of the last good state.

## 2. Restore rehearsal (15 minutes, scratch dir)

```bash
rm -rf /tmp/fm-restore && mkdir -p /tmp/fm-restore
tar -C /tmp/fm-restore -xzf backup-YYYYMMDD-HHMM.tar.gz
export FM_DATA_DIR=/tmp/fm-restore/data   # adjust to the extracted layout
npm ci --no-audit --no-fund
PORT=8799 FM_SERVER_SECRET="drill-secret-not-for-production-000" \
  FM_DATA_DIR=/tmp/fm-restore/data node server/index.mjs &
sleep 1
curl -s localhost:8799/api/health
```

Expected: `"ok": true`, `sentinelMonitoring`/`sentinelScheduler` as
configured in the environment you loaded, and **401** on any staff route
without a token. Count rows to prove data came back:

```bash
curl -s -H "Authorization: Bearer <owner-token>" localhost:8799/api/orders | head
# and/or: wc -c /tmp/fm-restore/data/*.json
```

Kill the drill server. Delete `/tmp/fm-restore`. If any step fails, the
backup or the procedure is wrong — fix the procedure now, not during an
incident.

## 3. Full host rebuild (30–60 minutes)

On a fresh Linux host:

```bash
git clone https://github.com/dwaynebroussard67-art/forge-mode-website-development.git /opt/forge-mode
cd /opt/forge-mode && sudo bash scripts/install-service.sh   # systemd: forge-mode.service
# restore the data directory and server/.env from the backup tarball (paths per §1)
sudo systemctl restart forge-mode
curl -s https://<api-host>/api/health
```

Fail-closed checks that must hold:

- Boot **without** a 32+ char `FM_SERVER_SECRET` in production exits with an
  error — confirm the service refuses to start. That is intentional.
- Boot and confirm `"stripe": false` until `STRIPE_SECRET_KEY` is restored.
- Confirm the webhook endpoint receives a signed test event (Stripe CLI
  `stripe trigger checkout.session.completed` against a **test-mode** key)
  and does not crash the service.

## 4. Frontend recovery

The frontend is a static Vite build on Vercel (`vercel.json`). Recovery is:
connect the repo, `vercel deploy --prod` (or push the release tag). It does
**not** recover the API — that is the whole reason `docs/API_HOSTING.md`
exists and the #1 production risk in the launch gate. After any frontend
deploy, verify:

- `/api/health` on the **API host** (not the static site — Vercel will 404 there by design)
- The checkout button’s behavior with `VITE_FORGE_API` set correctly
- The jobs funnel (`FORGE_API`, `FORGE_INTAKE`) if you run it

## 5. Rollback

```bash
cd /opt/forge-mode
git fetch origin && git checkout <last-good-commit>
npm ci --no-audit --no-fund && npm run check:foundation
sudo systemctl restart forge-mode
```

Re-verify §2-style counts before returning to service. Data files are not in
Git — a rollback of code never rolls back data; restore data from the §1
tarball if the bad release wrote garbage (then quarantine the garbage too).

## 6. Drill record

Record after each drill (this file, dated section or the ops log):

- date, host, who ran it
- backup age and size; `sha256sum -c` result
- whether §2 row counts matched; whether §3 fail-closed checks held
- what broke, what was fixed
- next drill date (≤ 90 days)

Last drill: **none recorded — first drill outstanding.**
Independent verification of production (DNS, live `/api/health`, Stripe
webhook delivery) has not been performed as part of this repository work.
