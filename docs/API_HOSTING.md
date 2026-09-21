# Hosting the Forge API (strict mode)

The site ships in two modes:

| Mode | When | Keys | Staff Portal → Intake tab | Needs |
|------|------|------|---------------------------|-------|
| **Graceful** (default today) | Static deploy (Vercel) only | Well-formed `FM-APP-XXXXXX` stamps unlock training when the API is unreachable; queue lives in the FormSubmit emails | No | nothing |
| **Strict** | API running on an always-on public host | Only server-minted keys unlock; every download counted per key | Yes | one small server |

Strict mode = running `server/index.mjs` somewhere that stays on. It serves the built site **and** the API on one port, and data persists in `server/data/*.json` — so pick a host with a real disk (not an ephemeral serverless tier; those lose keys on restart and lock applicants out).

## Option A — any Linux box (VPS, home server, Pi): one command

```bash
git clone https://github.com/dwaynebroussard67-art/forge-mode-website-development.git /opt/forge-mode
cd /opt/forge-mode && sudo bash scripts/install-service.sh
```

Installs a systemd service (`forge-mode`) on port 8787, auto-restart on boot. Then wire the front ends:

* **Jobs site** — in `index.html`, `thanks.html`, `partnering.html` set `FORGE_API` to `http://YOUR-SERVER:8787` (or an https domain if you put nginx/Caddy in front).
* **Main site** — visit once with `?api=http://YOUR-SERVER:8787` (it remembers per browser; `?api=clear` resets), or rebuild with `VITE_FORGE_API=http://YOUR-SERVER:8787 npm run build`.

Verify: `curl http://YOUR-SERVER:8787/api/applications/verify?code=FM-APP-DEMO01` → `{ "valid": true }`.

## Option B — a managed VM you can click to create

Any $5/mo VM works (DigitalOcean, Hetzner, Vultr, Linode, Oracle Free). Create the box (Ubuntu 24.04, 1GB RAM is plenty), install Node 20+, then run the same one command from Option A. Put a domain + HTTPS in front later if you like — nothing in the stack cares.

## Option C — your own computer (fine while you're the only applicant pipeline)

```bash
npm start   # site :5173 + API :8787
```

Works as long as the machine is on and reachable (port-forward 8787, or use a tunnel). Upgrade to Option A/B when applications start arriving while the machine sleeps.

## What flips when the API is live

* Jobs form mints stamps server-side (dedupe by email within 10 min works).
* `/intake` verifies against the server — random well-formed keys get "No stamp found" again.
* Every training download is counted per stamp (`trainingAccessedAt` / `trainingAccessCount`).
* Staff Portal → Intake tab shows the queue, sorted by application time, with direct `/intake?code=` links.

## What never breaks

Even with a stale/dead `?api=` override, every call falls back to offline behavior — the funnel degrades to Graceful mode instead of blocking.
