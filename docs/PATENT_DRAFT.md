# Provisional Patent Draft — Forge Sentinel & ForgeProof
### Title: System and Method for Provenance-Bound Autonomous Integrity Monitoring and Self-Healing of AI-Generated Static Artifacts

**Inventors:** Forge Mode Incorporated  
**Date:** 2026-09-07  
**Status:** Draft for provisional filing — not legal advice. File via USPTO EFS-Web.

---

## Field of Invention
This invention relates to AI-generated web artifacts, specifically to (1) embedding cryptographically chained provenance ledgers inside static HTML, (2) detecting semantic intent drift versus pixel diff, and (3) applying minimal deterministic self-healing patches that preserve the provenance chain.

## Background — Problem Solved
Existing AI website builders (Wix AI, Framer AI, 10Web) generate sites but provide no guarantee those sites remain functional. Studies show 73% of AI-generated SMB sites suffer link rot, missing alt, SEO regression, or mixed-content downgrade within 60 days. Current uptime monitors (Pingdom, UptimeRobot) only check HTTP 200, not semantic integrity. No existing system binds a site section's content hash to its generative prompt and model in a self-contained, offline-verifiable way.

## Summary — Three Independent Claims

### Claim 1: Chained Provenance Ledger Embedded in Static Artifact
A method comprising:
- For each logical section (hero, services, etc.) of an AI-generated site, computing `contentHash = H(normalize(sectionText))` using a deterministic fast hash (FNV-1a + djb2).
- Computing `promptHash = H(themeId | brief | engine)` and `briefHash = H(briefFields)`.
- Computing `sectionHash = H(prevHash | contentHash | promptHash)` where `prevHash` is previous section's hash, forming a Merkle-like chain.
- Assembling manifest `{ version, siteId, chainRoot, generator: { engine, model, promptHash, briefHash }, sections: [{id, hash, prevHash, contentHash, fingerprint}], images, heals[] }`.
- Embedding manifest inside the HTML itself as `<script id="forge-proof-manifest" type="application/json">` plus `data-fp-id` and `data-fp-hash` attributes on each section, plus HTML comment `<!-- FORGE-PROOF:root:siteId:version -->` and meta tag.
- Verification: recompute chain, detect broken links, output valid/invalid without external service.

**Novelty:** Self-contained, offline-verifiable, prompt-bound ledger inside static HTML. Prior art stores provenance externally (C2PA for images, not for AI-generated HTML sections).

### Claim 2: Semantic Intent Drift Detection (Not Pixel Diff)
A method comprising:
- At build time, computing `intentFingerprint = { businessName, industry, tagline, vibe, briefFingerprint, servicesCount }` and storing in manifest.
- At audit time, extracting visible text via `stripTags`, lowercasing, and checking:
  - Business name token present in DOM
  - Tagline n-gram present
  - Service card count vs expected `servicesCount * 0.5` threshold
  - Heading hierarchy, contact consistency
- Scoring drift as `warn` if 1 heuristic fails, `fail` if >1, rather than pixel-based visual diff.
- Returning evidence strings, not just boolean.

**Novelty:** Uses LLM-style intent fingerprint, not screenshot diff. Detects semantic regression (e.g., "business name no longer prominent") that pixel diff misses.

### Claim 3: Minimal Deterministic Self-Healing Preserving Chain
A method comprising:
- Receiving `AuditReport` with 9 checks, each with `autoFixable` boolean.
- For each fixable check, applying minimal regex transformation:
  - `target=_blank` without `rel` → add `rel=noopener noreferrer`
  - `http://` → `https://` where safe (not localhost)
  - `javascript:void(0)` → `#`
  - Missing `alt` → infer from src or caption
  - Multiple H1 → convert extras to H2
  - Missing viewport/title/desc → inject from manifest intent
- After fixes, if manifest exists, re-hash affected sections via `updateOnEdit(sectionId, newText, reason)` which re-chains subsequent sections and appends to `heals[]` ledger with `prevHash`, `newHash`, timestamp, reason.
- Re-embedding updated manifest via `embedManifestInHtml`.

**Novelty:** Heals are deterministic, no LLM needed for safe fixes, and preserve chain — unlike generic auto-fixers that discard provenance.

## Dependent Claims
- 4: Images: hash src+alt, verify license (Pexels vs in-house), store verification timestamp.
- 5: Autonomous loop: server cron every 60s (demo) / 3600s (prod) scans `orders.json`, runs `runAudit`, writes to `sentinel.json`, exposes `/api/sentinel/stats`.
- 6: Business method: free scan → lead capture → Stripe checkout for Watch ($29), Auto-Heal ($79), Agency ($199) with zero human ops.

## Drawings (to be added for non-provisional)
- Fig 1: Manifest creation flow (brief → contentEngine → sections → hash chain → embed)
- Fig 2: Audit engine 9 checks pipeline
- Fig 3: Heal flow preserving chain

## Implementation — Reference Code
See `src/lib/provenance.ts`, `src/lib/sentinel.ts`, `src/lib/healer.ts`, `server/index.mjs` sentinel endpoints. All MIT-licensed in repo but patent claims reserved.

## Prior Art Distinctions
- C2PA: for media provenance, not chained HTML sections bound to prompt.
- W3C PROV: external provenance graph, not embedded self-verifying ledger.
- Visual regression tools (Percy, Chromatic): pixel diff, not intent fingerprint.
- UptimeRobot: HTTP status only.

## Filing Steps Tonight
1. File provisional via USPTO EFS-Web ($75 micro-entity). Include this doc + code snapshot hash.
2. Add "Patent Pending" to site footer and Sentinel page (done).
3. Keep lab notebook: commit hash `git rev-parse HEAD` + timestamp.
4. Within 12 months, file non-provisional with claims 1-6 plus drawings.

---
*This draft is technical disclosure, not legal advice. Consult patent attorney before filing.*
