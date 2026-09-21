#!/usr/bin/env bash
# Forge Mode — install the API + site as a systemd service on any Linux box.
#
# This is the "strict mode" back end: it mints and verifies application
# stamps (FM-APP-XXXXXX), counts training downloads, and feeds the Staff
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
#        - main site: open once with ?api=http://YOUR-SERVER-IP:8787
#          (it remembers), or build with VITE_FORGE_API=...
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

cd "$INSTALL_DIR"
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
  echo "   Verify:    http://YOUR-SERVER-IP:$PORT/api/applications/verify?code=FM-APP-DEMO01"
  echo "Now point the jobs site's FORGE_API and the main site's ?api= at this host."
else
  echo "API did not answer yet — check: journalctl -u forge-mode -f"
fi
