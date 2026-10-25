# Maintenance foundation + customer-experience pilot

**Owner approval and implementation date: October 22, 2026.** Work is local to `arena/849c2f62-forge-mode-website-development`; no merge, push, public deployment, production integration or unattended LLM scheduler was performed.

## Confirmed product rule

A feature is a capability/block, not an additional page. Removing an included feature preserves the selected template's base price, page count, page URLs and navigation. A selected paid add-on contributes only its own configured charge; removing it restores the prior total without discounting the base build. Existing discount policy is unchanged. The current Ready catalog is still included at $0; synthetic paid fixtures test the arithmetic without activating unfinished products.

## Implemented

- Renderer and ZIP exporter now always retain the selected page plan, independent of optional-feature selection.
- Disabled gallery/reviews/FAQ blocks are omitted, but their existing purchased page remains with business introduction and contact navigation. The page is not silently deleted or sold as a new feature. Its title remains part of the template. Single-page sites still omit the disabled block from the scroll.
- Closet explains stable page/base pricing and removable add-on charges.
- Shared add-on-total helper used by Builder; tests cover included removal, paid addition/removal, and retaining a paid charge when an unrelated included item is removed. No server payment authorization or price configuration was changed.
- Regression tests cover preview page counts, stable physical HTML filenames, navigation targets, optional blocks/scripts, and all 1–10 page packages.
- New real Chromium pilot operates on a disposable static Vite preview with fictional businesses. Browser API requests are fulfilled locally as unavailable, external browser requests are blocked, no orders/forms are submitted and no payment is made.
- Pilot found horizontal overflow in the Builder on mobile. Fixed the template picker wrapping/width and grid min-width constraints, including its preview column. The previous tests failed before these fixes; the final browser runs pass.
- `AGENTS.md` records approval limits, protected decisions, reproduction/evidence rules and the owner-confirmed product invariants.
- `.github/workflows/maintenance-foundation.yml` prepares read-only, time-bounded PR/manual checks and seven-day synthetic artifact retention. Actions are pinned to commit SHAs and checkout does not retain credentials. It has not run remotely yet; this does not configure required branch checks or repository rulesets.

## Commands and results

| Command | Result |
|---|---|
| `npm run check:foundation` | Passed: TypeScript, pricing audit, feature/export regression suite, production build |
| `npm run test:customer-pilot` | Six real-browser scenarios passed, zero failed |
| `npm run smoke` with local full stack | 211 checks passed, zero failed; successful staff sign-in skipped because private test credentials were not supplied |
| `git diff --check` | Passed at final review |

Browser journey matrix:

1. Desktop Quick Start → real five-page preview → Builder → Feature Closet.
2. Mobile Quick Start → real five-page preview → Builder → Feature Closet.
3. Desktop charter Headliner → five-page Builder → Feature Closet.
4. Mobile generator-service Headliner → five-page Builder → Feature Closet.

Each journey verifies optional-gallery removal/re-addition, fixed five-page count and order base amount, navigation through every retained page, fact-review behavior, unpaid export lock, no horizontal viewport overflow and no browser runtime exceptions. Each fixture uses an isolated browser context. The price checks are before/after comparisons, not hardcoded prices.

## Reproduce

```sh
npm ci
npm run check:foundation
npm run test:customer-pilot
# Separately, start the full local stack with npm start, then:
npm run smoke
```

The pilot is currently Linux-x64-specific and needs `tar`. Chromium is supplied by a pinned npm dev dependency; its bundled NSS/NSPR libraries are unpacked to a temporary directory for minimal Linux images. No alternate browser-download host is necessary. The packaged headless shell uses no-sandbox flags; run it only on trusted synthetic content in disposable, unprivileged infrastructure without production credentials. Browser request interception is a test safety measure, not an OS-enforced network firewall.

Screenshots, browser trace ZIPs and machine-readable results are in ignored `.customer-pilot/`, separately from `.smoke/` so a broader smoke run does not erase them. These are synthetic test artifacts, not customer records. Do not commit binaries or large traces. CI retains them for seven days.

## Explicit limitations / next tasks

- This pilot provides deterministic autonomous verification, not an unattended LLM repair service. No provider budget or credential broker has been configured. AGENTS.md is guidance; runtime permissions and branch protection require separate setup.
- Six scenarios are a small baseline, not exhaustive browser/device/template certification. Screenshots require owner review for taste and visual direction; no automated aesthetic score is claimed.
- Physical exports are checked by renderer/filename/link tests; the browser pilot deliberately does not unlock files by bypassing payment or claim a real paid download was completed.
- Live API fulfillment, real inbox delivery, real payments/webhooks, staff login and deployed-host behavior are not verified by the static browser pilot.
- Project-scoped feature persistence is implemented below. Broader template coverage, feature-specific setup forms and easier Quick Start closet access remain backlog items.
- Readiness and pricing of paid advanced tools still require separate owner approval and actual implementation.
- Keeping a page when its optional block is disabled follows the owner rule. Future UX can let customers deliberately repurpose that retained page; it must not silently change their package.

## Follow-up completed: project-specific feature selections

The regression was reproduced in Chromium before implementation: removing Gallery from Project A incorrectly removed it from Project B in the same browser. The new focused test failed with `Project B inherited project A selections`.

Implemented in `src/lib/projectFeatures.ts` and Builder:

- Every Builder receives a validated stable `project` query parameter; missing or invalid IDs are replaced without losing other URL parameters.
- Feature records are versioned and keyed by project ID, not a browser-wide active feature list.
- A project change remounts the Builder state instead of reusing another project's selections.
- Legacy `fm_feature_set` choices are imported into the first project opened. The old record is removed only after the project-scoped write succeeds. Later projects use defaults.
- Only known orderable features are loaded; duplicate/unknown/unavailable entries are ignored and foundational features remain included.
- An empty optional selection stays empty after reload. Storage denial and malformed records do not prevent building; a storage-write failure shows a warning rather than claiming persistence.
- The Builder explains how to bookmark the project URL and explicitly states that this saves feature choices only, not the entire website draft. Project IDs are local preference identifiers, not account permissions or shared server records.

Validation after the change:

- `npm run check:foundation`: passed.
- `npm run test:customer-pilot`: six scenarios passed, zero failed (the original four journeys plus two-project isolation/reload and legacy migration/automatic-ID checks).
- `npm run smoke`: 211 passed, zero failed; staff sign-in still skipped without private fixture credentials.
- Storage tests cover legacy import, two projects, empty selections, malformed data, unavailable storage, and quota failure preserving the legacy record.

Pricing, page count, server data, public feature availability and payment gates were not changed. Browser evidence remains in `.customer-pilot/`. No push, merge, deployment, or unattended AI worker was enabled.

## Recheck before merge — October 24, 2026

Two additional defects were reproduced and corrected:

1. **CI startup detection:** forcing colored terminal output (`FORCE_COLOR=1 CI=true`) reproduced the 15-second startup timeout. ANSI formatting split the port from the slash, so the pilot missed the running preview's address. Detection now strips terminal control characters. The CI browser step explicitly forces color so this regression remains covered. Infrastructure failures now populate the JSON failure list and emit GitHub annotations instead of leaving an empty failure list in the artifact.
2. **Legacy cleanup denial:** a storage fixture that permits a scoped save but denies `removeItem` reproduced a fallback to default selections after successful migration. Cleanup is now separate from the successful load, with a consumed-record tombstone to prevent re-import when deletion is denied. A regression test verifies that the original project retains its choices and the next project uses defaults.

After these changes: foundation checks passed, all six browser scenarios passed with CI-style colored output, and 211 smoke checks passed (private staff sign-in remains skipped). No test assertions were weakened, prices/page counts were unchanged, and no real payment or customer message was sent. The PR remains unmerged pending remote validation.
