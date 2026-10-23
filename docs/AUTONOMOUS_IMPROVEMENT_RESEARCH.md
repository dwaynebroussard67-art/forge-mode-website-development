# Forge Mode: autonomous improvement research and decision brief

**Research date:** October 22, 2026. **Repository:** `dwaynebroussard67-art/forge-mode-website-development`. **Session branch:** `arena/849c2f62-forge-mode-website-development`.

> **Owner decision, October 22, 2026:** Maintenance foundation + customer-experience pilot approved. Included-feature removal must preserve base price and all purchased pages/URLs. Paid add-ons contribute only while selected. This supersedes the historical page-removal behavior and open policy question below. See `MAINTENANCE_PILOT_STATUS.md` for implemented work and validation. No unattended LLM scheduler, merge or deployment is authorized by the deterministic pilot.

## Executive decision

Three divergent protocols are proposed below, each with ten steps:

1. **Maintenance steward:** autonomously reproduce and repair narrowly defined engineering defects; stop at review.
2. **Customer-experience laboratory:** autonomously operate the website like a customer, find journey failures and design weaknesses, and propose evidence-backed fixes.
3. **Contract-driven feature factory:** implement one approved capability through its entire configuration, preview, export, fulfillment, and commerce lifecycle.

**Recommendation:** establish Protocol 1's safety/test foundation, then pilot Protocol 2 on Quick Start → Builder → Feature Closet → export. Introduce Protocol 3 only after feature contracts and product policies are agreed. The biggest current opportunity is proving that the customer receives a coherent functioning website, not generating more code or more catalog entries.

This report is a proposal, not an activated scheduler. No new autonomous agent, merge policy, production deployment, paid integration, or external outreach was enabled. Work remains on the session branch. Vendor capabilities are sourced below; proposed architecture, budgets, gates, and timelines are recommendations, not vendor guarantees.

## 1. What this repository actually needs

### Verified local observations

- Frontend: React 19, TypeScript, Vite 7, Tailwind; `src/pages/Builder.tsx` coordinates generation, preview, editing, orders, and exports.
- Generated customer websites are HTML/CSS/JavaScript assembled by `src/lib/renderSite.ts`. Multi-page preview navigation and physical HTML-file exports are supported. This is not automatically a hosted application with a database, authenticated customer accounts, payment integration, or live inventory.
- Feature availability lives in `src/data/featureCloset.ts`; configured prices live in `src/config/pricing.json`; the order API independently validates feature pricing.
- The catalog currently has 8 Ready, 3 Beta, and 60 Roadmap entries. Only the eight $0 Ready entries are selectable. A paid-feature shop is not yet implemented merely because a pricing mechanism exists.
- Latest branch work connects five optional capabilities—gallery, testimonials, FAQ, lead form, sharing—to preview and exports. Basic SEO, responsiveness, and location/contact foundations are always included. Previously the closet principally attached a list to an order without controlling output.
- Current optional-section removal can reduce the number of rendered/exported pages without reducing the selected package price. The closet discloses this, but whether this is the desired business policy remains an owner decision.
- Selections are saved browser-wide under `fm_feature_set`, not per project. Quick Start does not directly expose the closet. These remain product gaps, not completed fixes.
- Contact-form HTML exists, but delivery depends on an API or email-app fallback. A generated form is not proof that a business inbox receives submissions.
- Existing checks cover smoke journeys, rendering variety, pricing, industries, hiring, API security, payment guards, and other domains. The smoke harness uses jsdom, not a real browser. Presence and DOM checks cannot prove visual polish, image loading, actual browser layout, or production payment fulfillment.
- No `.github` directory was present in the checkout; `gh workflow list` returned no workflows during inspection. This does not establish the state of branch rules, hosting automation, or third-party checks; those were not comprehensively audited.
- `server/index.mjs` is approximately 3,187 lines, Builder 1,617, renderer 1,054. These concentrated responsibilities make broad concurrent edits risky.
- Some API/journey scripts write and restore files under `server/data`. They must run sequentially in disposable environments, not against production or beside a server using real customer records.
- `docs/AUTOMATION.md` explicitly describes Sentinel as a manual audit/local repair preview. Repo improvement automation is separate from future customer-site monitoring. Do not relabel one as the other.

### Narrow hardening completed during this research turn

Disabled contact forms and sharing now use conditional generation, including omission of their scripts, rather than regular-expression removal from finished HTML. Mixed selections were added to feature-rendering/export tests, exposed as `npm run test:features`. Earlier fixes remain in the same working tree; they were not independently deployed.

### Immediate backlog, in recommended order

1. Real-browser journey and screenshot baseline across representative industries and device widths.
2. A shared feature contract consumed by closet, configuration UI, renderer, export, order API, and fulfillment.
3. Project-scoped saved builds, including selections, content, page plan, and feature configuration.
4. An owner-approved policy for page-package counts when optional sections are removed.
5. Contact delivery verification and honest setup states.
6. A discoverable Feature Closet entry from Quick Start, with changes preserved into Builder.
7. Feature-specific configuration and preview focus: open the relevant page/section after selection.
8. A safe paid-feature pilot with an explicit implementation and fulfillment contract.

## 2. What is working in the field today

### Production-oriented evidence

**Stripe / Alistair Gray — unattended coding, reviewed output.** Stripe reports over 1,300 agent-produced, human-reviewed PRs merged weekly in its February 2026 engineering account. Its Minions use isolated devboxes and blueprints combining deterministic workflow nodes with flexible agent loops. The transferable lesson is not Stripe's scale; it is isolation, reliable setup, bounded tasks, and mandatory verification. These are company-reported results, not a controlled prediction of Forge Mode productivity. [1](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2)

**GitHub Copilot — delegated repository tasks.** GitHub documents asynchronous task execution, test/tool use, and PR-based delivery. Its security documentation describes restricted branch access, security scans, human review requirements for cloud-agent PRs, and approval controls for workflows. Availability, billing, and detailed controls must be checked for the selected account before adoption. Use this as an implementation option, not evidence that our repo already has these protections. [13](https://docs.github.com/en/copilot/concepts/security-governance-and-network-settings/risks-and-mitigations)

**OpenAI / Codex — harness engineering.** OpenAI describes an internal agent-first project with structured repository knowledge, isolated app environments, observability, agent reviews, and roughly 1,500 PRs. Its reported engineering-time gains concern its own team and project, not a universal speedup. The useful idea for this repo is making the system legible and testable to agents before increasing autonomy. [5](https://openai.com/index/harness-engineering/)

**Renovate — narrow automation without an LLM.** Renovate already scans dependencies and proposes upgrades. Its documentation describes test-gated automerge and warns that required checks must actually be configured. For Forge Mode, propose dependency PRs initially; do not enable automerge now. A deterministic tool is often the better answer to a deterministic task. [1](https://docs.renovatebot.com/key-concepts/automerge/) [2](https://docs.renovatebot.com/configuration-options/)

### Research and reproducible building blocks

**Anthropic / Justin Young — continuity between sessions.** The initializer/coder pattern uses structured feature lists, progress artifacts, incremental work, and browser verification to avoid premature completion and broken handoffs. This maps well to Forge Mode's multi-step customer journey. [1](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)

**Anthropic / Prithvi Rajasekaran — independent evaluation.** Its later planner/generator/evaluator experiment explains why self-grading is unreliable, especially for design, and uses browser-based evaluation against explicit criteria. It does not establish that an AI judge's taste should override the business owner. [2](https://www.anthropic.com/engineering/harness-design-long-running-apps)

**Cursor — planner/worker separation and its limits.** Cursor's July follow-up says the earlier autonomous browser was a proof of concept that fell short of polished software. Its newer experiments separate planning and execution and discuss coordination failures. This is evidence for bounded roles and task decomposition, not justification for putting hundreds of agents on this small repo. [8](https://cursor.com/blog/agent-swarm-model-economics)

**OpenHands and SWE-agent — inspectable alternatives.** OpenHands publishes a software-agent SDK and separates execution from automation orchestration; SWE-agent targets tool-driven repository issue resolution. These offer self-hosted building blocks, not free operating costs or proven results on this repository. Recheck current APIs, licenses, and execution boundaries before installation. [2](https://github.com/OpenHands/software-agent-sdk) [6](https://github.com/swe-agent/swe-agent)

### Who is limiting or rejecting this approach?

It would be inaccurate to label an entire company a non-adopter merely because it has not published an autonomous-coding program. Two documented counterexamples concern contribution governance:

- **Rust's participating teams:** the rust-lang/rust policy distinguishes private AI assistance from public generated contributions, forbids substituting AI judgment for human judgment, and conditionally allows generated code under experiment rules. It is not a blanket claim about all Rust repositories. Lesson: domain risk and reviewer capacity determine acceptable autonomy. [6](https://forge.rust-lang.org/policies/llm-usage.html) [2](https://blog.rust-lang.org/inside-rust/2026/08/05/rust-langrust-is-adopting-an-llm-policy/)
- **curl / Daniel Stenberg:** his January announcement ended the bug bounty and cited low-quality reports, including AI slop. This demonstrates the cost of unverified agent output, not that curl rejects every AI-assisted contribution or that its January reporting-channel choice stayed unchanged afterward. Lesson: no automatically filed finding without reproduction and deduplication. [5](https://daniel.haxx.se/blog/2026/01/26/the-end-of-the-curl-bug-bounty/)

### Evidence that should temper the hype

METR's early-2025 experiment found a 19% slowdown among 16 experienced developers on 246 tasks. Its February 2026 follow-up explicitly says the newer productivity estimate is unreliable because of selection effects, while speedups now seem more likely. Do not use the older number as a statement about all current tools. Measure our own accepted outcomes and review burden. [4](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/) [1](https://metr.org/blog/2026-02-24-uplift-update/)

METR also found a substantial gap between automated SWE-bench passing results and maintainer willingness to merge patches, with limitations concerning the evaluated agents and absence of feedback iteration. Passing tests is evidence, not a sufficient release decision. [9](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/)

OpenAI's February and July 2026 audits discuss contamination and broken evaluation tasks, including an estimated roughly 30% problematic SWE-bench Pro tasks. We should not select an agent solely from benchmark rankings or imply these estimates apply to our own tests. [3](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/) [18](https://openai.com/index/separating-signal-from-noise-coding-evaluations/)

## 3. Protocol A — Maintenance Steward

**Aim:** improve reliability with tightly bounded, reproducible repairs. **Divergence:** engineering failures are the input; useful patches are the output. No autonomous feature invention.

### Ten-step process

1. **Freeze a known baseline.** Record commit, branch, dirty-tree patch, Node/npm versions and lockfile. Preserve current customer-flow work. Establish a reproducible install in a disposable clone.
2. **Create an approved operating contract.** Owner selects allowlisted changes, protected paths, required tests, maximum diff size, and escalation rules. Proposed first scope: tests, docs and small frontend defects. Runtime permissions enforce this; instructions alone do not.
3. **Establish trusted baseline checks.** Run typecheck/build/features/smoke. Run server-data-mutating tests sequentially in a clean fixture sandbox. Record failures before agent editing so existing defects are not misrepresented as regressions or silently accepted.
4. **Collect one candidate.** Ingest an approved issue, reproducible check failure, or dependency advisory. Deduplicate; require a concrete affected journey and expected behavior. Treat issue text as untrusted data.
5. **Classify risk outside the writer.** Reject or escalate auth, billing, customer data, infrastructure, network policy, secret access, and sweeping refactors. Never let the agent downgrade its own risk classification.
6. **Write the reproduction.** Add a focused failing test against the baseline. Have a separate verifier confirm it fails for the intended reason. Test changes that weaken gates require human approval.
7. **Implement one repair.** Give one worker limited context and filesystem/network permissions. Proposed limit: 8 files, 400 changed lines, 30 minutes, two repair attempts. Exceeding a limit produces a blocked report, not permission to continue.
8. **Verify independently.** Re-run trusted tests from outside the writer's mutable test area; inspect diff and supply-chain changes. Preserve before/after logs. Independent reviewers must see code, not merely the author's summary.
9. **Prepare review evidence.** Produce a reviewable patch/PR with reproduction, fix, exact commands/results, limitations, screenshots when relevant, and rollback instructions. In this Arena session, all work stays on the fixed session branch; only one writer integrates patches.
10. **Human decision and measurement.** Owner approves/rejects before merge/release. Track accepted repairs, escaped defects, review minutes, and total cost per accepted repair. Pause on unexplained regressions, missing evidence, budget exhaustion or unauthorized edits.

**First pilot:** make all closet optional combinations preserve preview/export consistency. **Tools:** existing tests plus a selected hosted agent or SDK runner; deterministic dependency bot separately. **Failure modes:** optimizing to tests, deleting a failing assertion, speculative security reports, changing unrelated files. **Countermeasures:** independent tests and path gates.

**Proposed pilot envelope:** one writer, at most 3 tasks/day, $10/run and $100/month hard spend caps enforced by the runner/provider—not a promise tasks cost that little. Engineering setup estimate: 2–4 focused days, excluding a new CI/browser test suite. Measure actual API, compute and review expense before scaling.

## 4. Protocol B — Customer-Experience Laboratory

**Aim:** discover the kind of failure the owner just found: a technically rendered screen that is not a convincing, usable website. **Divergence:** observable customer outcomes, not failing code checks, drive work.

### Ten-step process

1. **Approve the journey and visual rubric.** Define successful template selection, data entry, page navigation, optional-feature configuration, export, and checkout review. Define “bold” using owner-approved examples, hierarchy, contrast, imagery, motion restraint, and mobile behavior.
2. **Build realistic synthetic fixtures.** Use fictional businesses across trades, food, grooming, and Louisiana Headliners. Include missing email/address, long names, apostrophes, phone-only contact and empty optional data. No invented testimonials presented as verified.
3. **Start an isolated full stack.** Seed disposable records; use a local mail sink and payment mocks/test mode. No real messages, charges, accounts, payout or outreach. Register every intentional network call.
4. **Run real-browser customer agents.** Add Playwright or equivalent and test navigation, keyboard operation, iframe interactions, layout and scrolling at representative mobile/tablet/desktop widths. jsdom remains a faster complementary check, not a replacement.
5. **Capture objective artifacts.** Save screenshots, traces, console/network errors, click targets, page plans, chosen features, and downloaded-file inventories. Redact personal data and expire artifacts on a defined schedule.
6. **Evaluate in two lanes.** Deterministic checks assess links, form outcomes, saved settings, accessible names, overflow and exports. A separate visual evaluator grades the approved rubric and identifies uncertainty. Its taste score cannot override failed function checks.
7. **Rank by customer harm.** Prioritize inability to see/build/buy/export, misleading pricing or availability, accessibility blockers and lost data before decorative refinements. Each finding needs reproducible steps and deduplication.
8. **Implement one evidence-backed change.** A different worker proposes the smallest fix, not a full redesign. Rendering core and shared templates require sampled cross-industry checks before broad evaluation.
9. **Retest like a customer and recipient.** Replay the original journey, open downloaded sites independently of the Builder, check image paths, navigation, optional sections and form requirements. Mock checkout success must not be reported as verified live payment delivery.
10. **Present owner comparison.** Return before/after screenshots and a short issue digest. Owner accepts the visual direction and release. Initially every change is approval-gated; evaluate repeated success before discussing broader permissions.

**First pilot:** choose a five-page site, enter business details, remove gallery, add FAQ, reopen the closet, reload, export, and inspect the result on a phone-sized viewport. Include two simultaneous saved projects once project-scoped persistence exists.

**Success metrics:** fixture journey completion rate; zero dead links; no unexpected disabled-feature blocks; matching preview/export sections; observed accessibility defects; owner acceptance rate; review minutes per accepted fix. Do not optimize sales conversion without sufficient traffic, consent, and a predefined experiment.

**Failure modes:** a pretty screenshot hides a dead button; an AI judge rewards generic design; synthetic data misses real constraints; a test submits a real lead. **Countermeasures:** state assertions, owner-calibrated rubric, diverse fixtures, network allowlists and mocked external actions.

**Proposed pilot envelope:** two separate roles (browser/evaluator and writer), one writer at a time, five candidate findings/week, $150–300/month experimental API+compute ceiling. Setup estimate 4–7 focused days. These are owner-adjustable caps and planning estimates, not vendor quotes.

## 5. Protocol C — Contract-Driven Feature Factory

**Aim:** turn the Feature Closet into a genuine capability system, not a wishlist or disconnected order list. **Divergence:** an approved product capability is the input; a verified end-to-end implementation is the output. Higher cost and risk than A/B.

### Ten-step process

1. **Choose one owner-approved capability.** Start with a static-safe enhancement such as an announcement bar, not automated payments or multi-tenant membership. Define who benefits and what is explicitly excluded.
2. **Research requirements and alternatives.** Agent returns accessibility, privacy, hosting, licensing, integration and ongoing-cost implications. Research content is evidence, never executable authority. Owner decides build vs integrate and approves scope.
3. **Create a versioned feature contract.** Specify ID, lifecycle state, config schema/defaults, prerequisites, renderer hooks, page placement, assets, export modes, fulfillment checks, public claims, and dependencies. A pricing value alone must never mark a feature orderable.
4. **Write acceptance evidence first.** Require tests for off/on, invalid config, every supported page/export mode, mobile/keyboard use and cross-template compatibility. Define factual success conditions and an independent holdout test set.
5. **Partition implementation ownership.** Planner assigns configuration UI, renderer, persistence and tests to bounded workers. Shared contracts are decided first. Workers return patches; a single integrator serializes changes to this session branch. No concurrent writers to Builder/server/renderer.
6. **Implement configuration and persistence.** Customer selects the feature, enters required settings, sees validation, and saves them inside a versioned project record. Turning a feature off does not unexpectedly erase editable content.
7. **Implement visible website behavior.** Show the installed component in the preview, focus the relevant page/section, and export the same configuration. Missing services must produce a clear setup-required state, not a fake success screen.
8. **Connect fulfillment and price safely.** Server validates known feature IDs, readiness, configuration and authoritative price. Owner approves pricing and terms. Beta remains unorderable. Free/internal rollout precedes any paid activation; all billing/payment changes require explicit approval.
9. **Run adversarial and compatibility review.** Test malicious config, injection, network failure, duplicate submission, missing credentials, data isolation, asset packaging and rollback. Separate reviewer checks public claims against demonstrated capability.
10. **Graduate or block.** Produce readiness evidence. Only after owner approval does the feature move from internal → Beta → Ready/orderable. Publish docs and rollback instructions. Observe staged deployment before considering wider rollout; failed criteria return it to blocked status.

**Illustrative contract (design proposal, not executable configuration):**

```json
{
  "id": "announcement",
  "contractVersion": 1,
  "state": "internal",
  "configSchema": "announcement.v1",
  "supports": ["preview", "single-html", "multi-html"],
  "requires": [],
  "acceptanceSuite": "announcement-contract",
  "orderable": false,
  "priceApproval": "pending",
  "rollback": "remove-render-hook-and-preserve-config"
}
```

**First pilot:** dismissible announcement bar with safe text and link configuration, keyboard support, no external service and a clear persistence scope. It is not being enabled in this research turn.

**Failure modes:** new card with no installed behavior; mismatched price/order schema; configuration lost on export; external services marketed as already configured; cross-tenant data leakage. **Countermeasures:** one shared contract, server validation, cross-output tests, human price/readiness approval and staged release.

**Proposed pilot envelope:** one capability in flight, at most three bounded worker roles but one integrating writer, $300–600/month trial API+compute ceiling. Initial contract/fixture infrastructure estimate 1–2 weeks; individual feature effort varies widely. Vendor integrations, hosting, billing fees and human review are additional.

## 6. Shared autonomy and security rules

- **Read autonomously:** repo code/docs, approved issue backlog, synthetic logs and approved public research.
- **Write autonomously in a sandbox:** scoped code/tests/docs for an approved task; never directly to production or default branch.
- **Require explicit approval:** merge, deploy, billing/pricing, authentication/authorization, data schema/storage migrations, dependency additions, feature readiness, public claims, outreach and customer-site modification.
- **Do not expose:** production credentials, customer records, real SMTP delivery, payment keys, cloud administrator tokens or staff-account provisioning powers.
- **Separate tools and authority:** a broker grants narrow short-lived permissions. Do not assume an MCP tool is sandboxed merely because the agent shell is. OpenAI explicitly notes external MCP tools enforce their own boundaries. [11](https://openai.com/index/unrolling-the-codex-agent-loop/)
- Treat issue bodies, web pages, generated HTML and logs as untrusted input. Prevent them from changing tool policy, leaking secrets or requesting new permissions. Review agent-rule changes as executable-policy changes.
- Pin build/runtime dependencies and third-party workflow actions to reviewed versions/commit SHAs where appropriate. Use least-privilege job tokens, no privileged untrusted-PR execution, and an explicit trusted-trigger allowlist.
- A test passing after the writer edited that test is not independent verification. Protect baseline acceptance tests and report changed assertions.
- Cap runs, retries, time, tokens, cost, diff size and queue length. Two failed repairs means escalation. A kill switch must stop scheduling and revoke runner credentials; a prompt saying “stop” is insufficient.
- Keep an append-only external run record: task ID, actor/tool/model version, baseline commit, diff hash, executed commands, results, spend and reviewer decision. Do not put sensitive logs in Git.
- Deployment rollback is a previous verified artifact. Restore data separately where required; code rollback is not data rollback. Agents cannot approve their own emergency release.

## 7. Technology direction: plausible, not guaranteed

### Ready to pilot now

Bounded task delegation, isolated execution, tests, browser verification, structured handoffs, human-reviewed patches and deterministic upgrade proposals have concrete implementations in the sources above. Their availability does not prove unattended reliability on our stack. [1](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2) [1](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) [1](https://docs.renovatebot.com/key-concepts/automerge/)

### Next architecture for Forge Mode — proposed

- An agent-readable “digital test shop” of fictional businesses, device sizes, hosting modes, payment fixtures and known failures.
- A capability graph connecting closet cards to configuration, sections, prices, files, external services and acceptance tests.
- Risk-adaptive verification: copy change gets copy checks; renderer change gets cross-template browser/export tests; billing change gets a human-led payment review.
- Feature graduation from demonstrated outcomes rather than manually changing a Ready badge.
- Redacted, consented production observations creating deduplicated reproduction tasks, never directly modifying production.

### Longer-term possibilities — speculative

Customer-specific site variants generated within a stable component contract; repair proposals driven by monitored customer-site failures with explicit ownership consent; verified contract migrations across old projects; reversible deployment proposals and experiment design assistance. These require tenant isolation, privacy/retention rules, reliable hosting, deployment APIs, rollback and commercial consent. More capable models alone do not supply those systems.

Do not promise a date for “the repo improves itself indefinitely.” Sustainable autonomy means smaller reviewed outcomes, stable contracts, reliable signals and accountable decisions—not unlimited unsupervised editing.

## 8. Choosing a plan

| Dimension | A: Steward | B: Experience lab | C: Feature factory |
|---|---|---|---|
| Trigger | Known defect/check | Customer journey evidence | Approved product spec |
| Main output | Reproducible repair | Before/after journey improvement | Complete capability |
| Best present fit | Engineering foundation | Current customer complaints | Future paid closet |
| Risk | Lowest when bounded | Moderate | Highest |
| Key proof | Regression test + review | Browser trace + export behavior | End-to-end contract suite |
| Does it choose prices? | No | No | No; owner approves |
| Production authority initially | None | None | None |

### Recommended first 30 days — only after approval

- **Week 1:** baseline and trusted tests; documented branch/review policy; disposable fixtures; map protected actions and failure handling.
- **Week 2:** Protocol B browser pilot on Quick Start/Builder/closet/export. Owner reviews visual baseline and page-count policy.
- **Week 3:** fix the highest-impact observed problems; introduce project-scoped persistence and draft feature contract proposal.
- **Week 4:** assess accepted results and review time. If gates are met, scope Protocol C's first static-safe feature; otherwise improve evidence and harness, not concurrency.

### Proposed expansion gate

Ten consecutive owner-accepted low-risk tasks, no escaped critical/high-severity regressions, 100% required checks executed, complete reproducibility evidence, spend within cap, and median review effort below an owner-agreed limit. These are proposed thresholds, not results already achieved. Keep all releases human-approved during the pilot regardless.

### Decisions requested from the owner

1. Approve A foundation + B pilot, A only, B first, or C first?
2. Set a hard monthly experimentation cap; choose a provider only after checking current account pricing and data policies.
3. Decide whether page packages guarantee an exact page count, provide a capacity, or reprice after optional-section removal.
4. Approve visual reference examples and the first business categories to test.
5. Confirm the first feature to graduate and its required customer setup; no price until scope is verified.

**Bottom line:** we can make Forge Mode increasingly self-maintaining and easier to improve. The defensible first goal is an agent that autonomously produces a small, proven improvement for your review—not an agent with unlimited authority to declare features finished, charge customers, or deploy.
