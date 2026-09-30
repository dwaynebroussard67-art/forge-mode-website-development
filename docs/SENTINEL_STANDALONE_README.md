# Forge Sentinel — Autonomous Site Integrity Engine (Standalone Guide)

This document provides complete instructions for maintaining Forge Sentinel inside Forge Mode or extracting it into a separate, dedicated GitHub repository (`forge-sentinel`).

---

## 1. What is Forge Sentinel?

Forge Sentinel is an autonomous site integrity business and engine built for the web. While most website builders abandon a site the second it is published (leading to "AI rot", broken links, expired certificates, and layout drift within 47 days), Sentinel continuously audits, monitors, and auto-heals client websites.

### Core Capabilities:
- **9-Dimensional Autonomous Audit**: Evaluates responsive viewports, broken anchors, image health, heading hierarchy, contact fidelity, performance, cryptographic provenance, and security.
- **Autonomous Scan Loop**: Runs periodic background sweeps (`server/index.mjs` cron loop) without human intervention.
- **Cryptographic Provenance Ledger**: Injects hash-chained manifests (`<script id="forge-proof-manifest">`) into generated sites to guarantee authenticity.
- **Deterministic Auto-Healer (`src/lib/healer.ts`)**: Safely fixes missing tags, invalid anchors, and markup corruption without breaking design.
- **Tiered Recurring Revenue Model**:
  - **Sentinel Watch ($29/mo)**: Daily autonomous scans, 9-dimensional audit, email alerts on fail, drift history.
  - **Sentinel Auto-Heal ($79/mo)**: Everything in Watch + automated patch deployment, netlify/vercel hooks, webhook alerts.
  - **Agency Sentinel ($199/mo)**: 20 sites included, white-label certificates, client PDF reports, priority healing queue.

---

## 2. Where Sentinel Lives in this Repository

Sentinel is already fully integrated and operational in Forge Mode:
- **Engine**: `src/lib/sentinel.ts` (audit checks, scoring, and report generation).
- **Auto-Healer**: `src/lib/healer.ts` (deterministic safe patches).
- **Provenance**: `src/lib/provenance.ts` (cryptographic hash chaining and manifest creation).
- **Dashboard UI**: `src/pages/Sentinel.tsx` (accessible at `/sentinel`).
- **Server Loop & Endpoints**: `server/index.mjs` (`/api/sentinel/scan`, `/api/sentinel/heal`, `/api/sentinel/history`, `/api/sentinel/stats`, `/api/sentinel/autoscan`).
- **Data Store**: `server/data/sentinel.json`.
- **Pricing & Plans**: `src/pages/Pricing.tsx` (Sentinel tiers integrated into the main pricing structure).

---

## 3. How to Spin Up a Dedicated `forge-sentinel` Repository

If you decide to separate Forge Sentinel into its own dedicated GitHub repository:

1. Create a new empty repository on GitHub named:
   `https://github.com/dwaynebroussard67-art/forge-sentinel`
2. Sentinel's standalone files are organized as follows:
   - `src/sentinel.ts`
   - `src/healer.ts`
   - `src/provenance.ts`
   - `src/Sentinel.tsx`
   - `server/sentinel-server.mjs`
   - `docs/AUTOMATION.md`
   - `docs/PATENT_DRAFT.md`
3. To initialize the new repository on your machine:
   ```bash
   mkdir forge-sentinel && cd forge-sentinel
   git init
   # Copy the Sentinel files from this repo
   git add .
   git commit -m "Initial commit: Forge Sentinel autonomous site integrity engine"
   git remote add origin https://github.com/dwaynebroussard67-art/forge-sentinel.git
   git branch -M main
   git push -u origin main
   ```
4. A pre-packaged standalone zip is preserved in `archives/forge-sentinel-standalone.zip`.

---

## 4. Current Status in Forge Mode
Sentinel is currently active, passing all typechecks, running autonomous loops on port 8787, and protecting every website forged through the Build Studio.
