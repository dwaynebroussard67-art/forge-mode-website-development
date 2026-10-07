# ── Forge Mode API ────────────────────────────────────────────────
# Standalone Node server. No build step: the API uses the Node standard
# library only, so there is nothing to compile and no node_modules needed.
# Secrets are NEVER baked into this image — they arrive as environment
# variables from the host dashboard (Render / Railway / Fly / VPS).
#
#   docker build -t forge-api .
#   docker run -p 8787:8787 \
#     -e FM_SERVER_SECRET=$(openssl rand -hex 32) \
#     -e FM_PUBLIC_ORIGIN=https://forgemodedevelopment.com \
#     -v forge-data:/data forge-api
#
FROM node:22-slim

WORKDIR /app

# The API reads these at runtime and nothing else:
#   server/*.mjs            the server itself
#   src/config/pricing.json the single source of truth for prices
COPY server/ ./server/
COPY src/config/pricing.json ./src/config/pricing.json

# Orders, leads, deals, and staff accounts live here. Mount a persistent
# disk/volume at /data or every redeploy wipes the books.
ENV NODE_ENV=production \
    PORT=8787 \
    FM_DATA_DIR=/data
VOLUME /data

EXPOSE 8787

CMD ["node", "server/index.mjs"]
