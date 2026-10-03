#!/usr/bin/env bash
# Forge Mode — install the API + site as a systemd service on any Linux box.
#
# This is the "strict mode" back end: it mints and verifies application
# server-minted application stamps, counts training downloads, and feeds the Staff
# Portal → Intake tab. Data lives in server/data/*.json on this machine,
# so use a host that stays on.
#
# Usage (on the server, as a user with sudo):
#   1. Put this repo on the box:
#        git clone https://github.com/dwaynebroussard67-art/forge-mode-website-development.git /opt/forge-mode
#   2. sudo bash scripts/install-service.sh
#   3. Point the front ends at it:
#        - jobs site: set FORGE_API in index.html/thanks.html/partnering.html
#          to http://YOUR-SERVER-IP:8787  (or a domain behind a proxy)
#        - main site: build with VITE_FORGE_API=https://YOUR-API-DOMAIN
#          (runtime ?api= overrides are intentionally ignored)
#
# Env overrides: PORT (default 8787), SERVICE_USER (default: current user),
# INSTALL_DIR (default: repo checkout this script lives in).
set -euo pipefail

SERVICE_USER="${SERVICE_USER:-$(logname 2>/dev/null || whoami)}"
INSTALL_DIR="${INSTALL_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
PORT="${PORT:-8787}"

if [[ $EUID -ne 0 ]]; then
  echo "Re-run with sudo: sudo bash $0" >&2
  exit 1
fi

command -v node >/dev/null 2>&1 || { echo "node >= 20 is required (curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt-get install -y nodejs)"; exit 1; }
NODE_MAJOR="$(node -p 'Number(process.versions.node.split(".")[0])')"
[[ "$NODE_MAJOR" -ge 20 ]] || { echo "Node.js >= 20 is required; found $(node --version)." >&2; exit 1; }

cd "$INSTALL_DIR"

# Production refuses to boot with the built-in development signing secret.
# Create a private environment file and mint a strong secret if one is missing.
ENV_FILE="$INSTALL_DIR/server/.env"
export ENV_FILE
mkdir -p "$(dirname "$ENV_FILE")"
node --input-type=module <<'NODE'
import fs from "node:fs";
import crypto from "node:crypto";
const file = process.env.ENV_FILE;
let text = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
const match = text.match(/^\s*FM_SERVER_SECRET\s*=\s*(.*)\s*$/m);
const current = match?.[1]?.replace(/^["']|["']$/g, "") || "";
if (current.length < 32 || current === "forge-dev-secret-change-me") {
  const secret = crypto.randomBytes(48).toString("hex");
  if (match) text = text.replace(match[0], `FM_SERVER_SECRET=${secret}`);
  else text += `${text && !text.endsWith("\n") ? "\n" : ""}FM_SERVER_SECRET=${secret}\n`;
  fs.writeFileSync(file, text, { mode: 0o600 });
  console.log(`Created/replaced FM_SERVER_SECRET in ${file}`);
}
try { fs.chmodSync(file, 0o600); } catch {}
NODE

# Accounts are never seeded with shared credentials. Keep the store private;
# the service operator creates or recovers the owner interactively after install.
mkdir -p "$INSTALL_DIR/server/data"
if [[ ! -f "$INSTALL_DIR/server/data/staff.json" ]]; then
  printf '{"accounts":[]}\n' > "$INSTALL_DIR/server/data/staff.json"
fi
chmod 600 "$INSTALL_DIR/server/data/staff.json"

chown "$SERVICE_USER" "$ENV_FILE"
# The service writes every JSON store and generated spec site, not only staff.json.
# A custom SERVICE_USER must own the entire private data tree to avoid silent
# read-only operation after a root-run installation.
chown -R "$SERVICE_USER" "$INSTALL_DIR/server/data"
if [[ -f "$INSTALL_DIR/server/owner-credentials.txt" ]]; then
  chown "$SERVICE_USER" "$INSTALL_DIR/server/owner-credentials.txt"
fi
chmod 600 "$ENV_FILE" "$INSTALL_DIR/server/data/staff.json"

echo ">> npm install + production build"
sudo -u "$SERVICE_USER" bash -lc "cd '$INSTALL_DIR' && npm install --no-audit --no-fund && npm run build"

echo ">> writing /etc/systemd/system/forge-mode.service"
cat > /etc/systemd/system/forge-mode.service <<EOF
[Unit]
Description=Forge Mode API + site (server/index.mjs serves dist/)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=$SERVICE_USER
WorkingDirectory=$INSTALL_DIR
Environment=PORT=$PORT
Environment=NODE_ENV=production
ExecStart=$(command -v node) $INSTALL_DIR/server/index.mjs
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now forge-mode.service
sleep 1
systemctl status forge-mode.service --no-pager -l | head -12 || true

echo ""
echo ">> health check"
if curl -fsS "http://127.0.0.1:$PORT/api/health" >/dev/null; then
  echo "OK — API is live on port $PORT."
  echo "   Site:      http://YOUR-SERVER-IP:$PORT/"
  echo "   Health:    http://YOUR-SERVER-IP:$PORT/api/health"
  echo "No shared/default staff account was created. Bootstrap or recover the owner interactively:"
  echo "   sudo -u $SERVICE_USER -H node $INSTALL_DIR/scripts/owner-account.mjs"
  echo "Enter the owner username (use ironscribe if desired) and a fresh private password at the prompts."
  echo "Set FM_PUBLIC_ORIGIN=https://your-site.example in server/.env before enabling Stripe."
  echo "Build the main site with VITE_FORGE_API=https://api.forgemodedevelopment.com and set FORGE_API in the jobs pages."
else
  echo "API did not answer yet — check: journalctl -u forge-mode -f"
  echo "Ensure server/.env has FM_SERVER_SECRET (the installer creates one), then restart the service."
fi
