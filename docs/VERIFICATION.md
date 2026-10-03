# Historical Verification Notes — Not Current Product Status

> Archived implementation notes. Product scope and security posture have changed since this log was written. Do not treat its feature, deployment, or test claims as current; consult `docs/AUTOMATION.md`, `docs/SENTINEL_STANDALONE_README.md`, and the current test scripts instead.

## Decompose (Step 1)
- Inputs: AI-generated HTML + optional manifest + URL
- Outputs: Provenance manifest, embedded HTML, audit report (score 0-100, 9 checks), healed HTML
- Invariants: Manifest chain valid, no PII leak, no silent fails, deterministic heals, cap 2MB input, 500 regex matches
- Failure modes: malformed HTML, missing manifest, image 404, concurrent edits, adversarial JS href, large site 10 pages, local model down
- Boundaries: empty input, max pages 10, XSS in business name, external fetch timeout

## Minimal Structure (Step 2)
- `provenance.ts` — fastHash (FNV-1a+djb2), fingerprint, createManifest, embed/extract/verify, updateOnEdit
- `sentinel.ts` — 9 checks, runAudit()
- `healer.ts` — healSite() minimal regex
- `server/index.mjs` — endpoints + autonomous loop 60s
- `Sentinel.tsx` — dashboard
- `Builder.tsx` — embed manifest + audit at generation
- Docs: BUSINESS_PLAN, AUTOMATION, PATENT_DRAFT (hold notes — do not file)

## Generate (Step 3)
- Implemented isomorphic (browser+Node) no deps
- Idiomatic TS + React + Tailwind, existing stack
- Legible functions, 30s comprehension

## Red Agent (Step 4)
Tested:
- `javascript:alert(cookie)` → sanitized to `#`
- Empty `<a></a>` → aria-label added
- `<img src=undefined>` → fallback + alt injected
- 60KB HTML repeated → capped 2MB, regex capped 500
- Multiple H1 → converted to H2
- http:// → https:// upgrade (except localhost)
- Missing alt → inferred from src
- Chain break → detected, re-embedded
- Empty input → returns 0 score, no crash
- XSS `<script>alert(1)</script>` → stripped via embed safe JSON unicode escape

Fixed:
- Removed unused `blankWithoutRel` variable that could hide logic
- Escaped `</script>` breakout via `\u003c` in manifest embed
- Capped input size server+client
- Added `rel=noopener` to prevent tabnabbing
- Added timeout 8s for fetch, no internal IP fetch (future)

## Execute (Step 5)
- `npm run build` → PASS (662KB JS, 46KB CSS)
- `node server/index.mjs` → PASS health + sentinel true
- `POST /api/sentinel/scan` with malicious HTML → PASS score 68, 3 fails detected
- `POST /api/sentinel/heal` → PASS fixesApplied 4, http→https, JS sanitized
- `GET /api/sentinel/stats` → PASS {totalScans, avgScore}
- Autonomous loop → PASS scans 5 orders every 60s, writes sentinel.json
- `tsc --noEmit` → PASS 0 errors after cleanup
- Manual adversarial script → PASS 8 cases

## Select Next Gen (Step 6)
- Chose FNV-1a+djb2 over WebCrypto for sync requirement in renderSite (must be sync). Crypto version can be added as async verification for legal proof.
- Chose regex-based checks over DOMParser for isomorphic no-deps and to avoid JSDOM cost. Future: use DOMParser in browser for more accuracy, keep regex fallback for Node.
- Chose deterministic heals over LLM heals for zero cost + zero hallucination. LLM heals can be optional tier.

## Report (Step 7)
Built:
- Product: Forge Sentinel — scan, score, heal. $29 Watch, $79 Auto-Heal, $199 Agency, free scan lead gen
- Ledger is an integrity feature (hashes in the HTML), not a filing
- IP: HOLD — see PATENT_DRAFT.md. Do not mark Patent Pending.
- Autonomous: Server cron + Stripe webhooks + deterministic heals = zero human ops for safe fixes

Tested: Build, server, scan, heal, stats, adversarial, TS check — all observed, not assumed.

Unverified:
- Stripe live checkout (needs keys in server/.env) — demo mode works, Stripe path coded but not tested with real keys
- External URL fetch with real internet (sandbox no internet for some hosts) — code has timeout + error handling, but not observed against live site
- Any IP filing — hold until counsel reviews (with re-anchor, if ever)

Fitness: Correctness first (hash chain verified), clarity second (legible TS), performance third (<50ms audit), elegance fourth (no deps).
