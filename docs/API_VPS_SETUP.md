# Forge Mode API on a small VPS — the ~$5/month path

Status: **runbook — not executed**. Nothing here has been deployed. This is the
exact sequence for the small always-on computer the API needs, written against
this repository as of 2026-11-23. It assumes you picked the paid VPS option;
the static site works today without any of this.

## Why the API can't live on Vercel

Vercel serves the built static site (`dist/`). The API (`server/index.mjs`) is a
long-running Node process: staff bearer tokens, rate limits, the Sentinel
scheduler, and the JSON data store (orders, applications) all need a machine
that stays on and keeps a disk. That is what this buys you.

## What it costs (total, no subscriptions)

| Item | Cost |
|---|---|
| VPS (smallest size) | ~$4.50–6 / month, billed to your card, cancel anytime |
| TLS certificate (Caddy → Let's Encrypt) | $0 |
| Domain (`api.forgemodedevelopment.com` A record) | $0 — domain already owned |
| Backups to the same VM + downloadable copy | $0 (disk space only) |
| Monitoring (UptimeRobot free tier or equivalent) | $0 |
| Expanded Stripe use | $0 until charges flow; 2.9% + 30¢ per transaction |

No new monthly service besides the VPS itself.

### Provider pick (choose one — all run Ubuntu 24.04)

- **Hetzner Cloud CX22** — ~€4.35/mo, 2 vCPU/4 GB. Cheapest; availability and
  signup vary by country.
- **DigitalOcean Basic Droplet** — $6/mo, 1 vCPU/1 GB. Easiest UI; US regions.
- **Vultr or Akamai Cloud (Linode)** — $5–6/mo, 1 vCPU/1 GB. Equivalent.

Specs don't matter beyond "runs Node and keeps a disk". Do not use an
"always-on free tier" that reboots or wipes the disk (Render/Koyeb free):
orders and applications would silently vanish.

## Steps (about 45–60 minutes the first time)

### 1. Create the VM

Ubuntu 24.04 LTS, smallest size, **SSH key authentication** (never a password),
region = nearest your customers (e.g. US East). Note the public IP, e.g. `203.0.113.10`.

### 2. Base setup

```bash
ssh root@YOUR_VPS_IP
apt update && apt upgrade -y
apt install -y ufw git curl build-essential python3
ufw allow OpenSSH && ufw allow 80/tcp && ufw allow 443/tcp && ufw --force enable
```

### 3. Node 22 LTS

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs
node --version   # v22.x
```

### 4. App user + directories (least privilege)

```bash
useradd --system --create-home --shell /usr/sbin/nologin forgemode
mkdir -p /opt/forge-mode /var/lib/forge-mode /var/backups/forge-mode
chown -R forgemode:forgemode /opt/forge-mode /var/lib/forge-mode
```

### 5. Deploy the code

Use a **read-only GitHub deploy key** (repo → Settings → Deploy keys, read-only)
so no personal token ever sits on the VM:

```bash
ssh-keygen -t ed25519 -C "forge-mode-vps" -f /root/.ssh/forge_deploy -N ""
cat /root/.ssh/forge_deploy.pub   # paste into GitHub → Deploy keys (read-only)
printf 'Host github.com\n  IdentityFile /root/.ssh/forge_deploy\n  IdentitiesOnly yes\n' >> /root/.ssh/config
chmod 600 /root/.ssh/config
git clone https://github.com/dwaynebroussard67-art/forge-mode-website-development.git /opt/forge-mode
cd /opt/forge-mode && npm ci --omit=dev
chown -R forgemode:forgemode /opt/forge-mode
```

### 6. Environment file (secrets never in the repo)

`/etc/forge-mode.env` — mode `600`, owner `root:forgemode`:

```ini
NODE_ENV=production
PORT=8787
FM_DATA_DIR=/var/lib/forge-mode
# Generate with: openssl rand -hex 32
FM_SERVER_SECRET=PUT_64_HEX_CHARS_HERE
# Point the site origin at the API when serving the browser cross-origin (option A below).
# For same-origin proxying (option B) this can stay unset.
# FM_PUBLIC_ORIGIN=https://forgemodedevelopment.com
# Fill in later, only when moving off Stripe test/manual to live charges:
# STRIPE_SECRET_KEY=sk_live_…
# STRIPE_WEBHOOK_SECRET=whsec_…
# Optional: notification mail for owner alerts (server/notify.mjs)
# FM_SMTP_HOST=smtp.gmail.com
# FM_SMTP_USER=dwaynebroussard67@gmail.com
# FM_SMTP_PASS=<gmail app password, NOT the account password>
```

```bash
chmod 600 /etc/forge-mode.env && chown root:forgemode /etc/forge-mode.env
```

### 7. systemd service — auto-start, auto-restart

`/etc/systemd/system/forge-mode.service`:

```ini
[Unit]
Description=Forge Mode API
After=network.target

[Service]
Type=simple
User=forgemode
WorkingDirectory=/opt/forge-mode
EnvironmentFile=/etc/forge-mode.env
ExecStart=/usr/bin/node server/index.mjs
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ReadWritePaths=/var/lib/forge-mode

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload && systemctl enable --now forge-mode
curl -s http://127.0.0.1:8787/api/health
# expect: {"ok":true, ...}
```

### 8. HTTPS with Caddy (free certificates, automatic renewal)

```bash
apt install -y caddy
printf 'api.forgemodedevelopment.com {\n  reverse_proxy 127.0.0.1:8787\n}\n' > /etc/caddy/Caddyfile
systemctl reload caddy
```

### 9. DNS at GoDaddy

Add an **A record**: host `api`, value `YOUR_VPS_IP`, TTL 600. Wait for
propagation (`dig api.forgemodedevelopment.com`), then:

```bash
curl -s https://api.forgemodedevelopment.com/api/health
```

### 10. Backups (the store is the business)

```bash
printf '#!/bin/sh\ntar czf /var/backups/forge-mode/fm-$(date +\\%%F).tgz -C /var/lib/forge-mode .\nfind /var/backups/forge-mode -name "fm-*.tgz" -mtime +14 -delete\n' > /etc/cron.daily/forge-mode-backup
chmod +x /etc/cron.daily/forge-mode-backup
```

Contains salted staff password hashes — treat the backup folder like a vault
(docs/RECOVERY_DRILL.md). **Do one restore rehearsal** from a scratch dir before
calling this done. Initial data dir starts empty; seed owner via
`npm run account:owner` on the VM.

### 11. Monitoring

Free uptime monitor (e.g. UptimeRobot free tier) hitting
`https://api.forgemodedevelopment.com/api/health` every 5 minutes, alert to
`dwaynebroussard67@gmail.com`. If this endpoint goes red, checkout/applications/
portal are down — treat as urgent (docs/KILL_SWITCH.md shows the reverse: how to stop it).

## Wiring the static site to the API — two options

**Option A — build-time `VITE_FORGE_API=https://api.forgemodedevelopment.com`**
The SPA calls the VPS directly. The API must allow the site origin, so set
`FM_PUBLIC_ORIGIN=https://forgemodedevelopment.com` in `/etc/forge-mode.env`
(CORS is allowlist-only; nothing else is permitted). Requires a Vercel rebuild.
Cross-origin bearer traffic between your own two origins — acceptable but more
moving parts.

**Option B — Vercel rewrite, same-origin (recommended)**
Add to `vercel.json` rewrites, *before* the SPA fallback:

```json
{ "source": "/api/:path*", "destination": "https://api.forgemodedevelopment.com/api/:path*" }
```

Then the browser only ever talks to `forgemodedevelopment.com/api/…`, no CORS,
no env var in the SPA. `vercel.json` currently excludes `api/` from the SPA
fallback already, so the slot is clean. **This is a production config change —
do it only when you approve the release.**

## Honest status notes

- Until this VM exists and passes the health check from the public internet,
  every `/api/*` route on the live site is down and the site falls back to the
  email-contact flow. That is by design, not a bug.
- The API ships with a file-backed JSON store (hardened this week: atomic
  writes, corrupt-table quarantine, last-good `.bak`). Fine at your current
  volume. The WP3 service layer is what moves orders/applications to hosted
  Supabase; until then the VPS disk + backups are the durability story.
- Stripe stays in fallback/manual mode until you explicitly activate it; see
  `docs/PAYMENT_RECONCILIATION.md`. Do not set `STRIPE_*` keys "just to see".
- Updating the API later: `cd /opt/forge-mode && git pull && npm ci --omit=dev && systemctl restart forge-mode` — then re-check `/api/health`.
