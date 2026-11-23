# Documentation map — Forge Mode Development

How to read these docs. **Historical documents describe the state at the time
they were written and are marked as such below; when a historical doc and the
code disagree, the code (and this map) win.**

Status legend used across the repository:

- **current** — verified against the source as of the date on the doc
- **historical** — snapshot of an investigation; may be stale; do not act on it
  without re-checking
- **draft** — proposed, not yet agreed by the owner
- **reference** — stable description of a mechanism or policy

## Current and authoritative

| Doc | Status | Purpose |
|---|---|---|
| `README.md` (repo root) | current | Setup, scripts, project overview |
| `AGENTS.md` | current | Operating contract for agents/sessions (owner-approved) |
| `docs/LAUNCH_GATE.md` | current | What must be true before any public launch; links every item to evidence |
| `docs/AUTHORIZATION_MATRIX.md` | current (source-verified 2026-11-23) | Every API route and its guard |
| `docs/ARCHITECTURE.md` | current | Boundaries, module map, test gaps |
| `docs/KILL_SWITCH.md` | current | Worst-case stops: AI, Sentinel, pipeline, mail, Stripe, research bridge |
| `docs/DATA_RETENTION.md` | current (draft-for-legal) | Retention/deletion/export procedure for applicant, customer and rep data |
| `docs/PAYMENT_RECONCILIATION.md` | current | Daily/weekly/monthly reconciliation; manual Cash App/Zelle/PayPal intake |
| `docs/RECOVERY_DRILL.md` | current | Backup, restore rehearsal, host rebuild, rollback |
| `docs/REVIEW_CYCLE.md` | current | The 90-day review calendar |
| `docs/API_HOSTING.md` | current | How to host the API; env vars; static-Vercel split; training-PDF boundary |
| `docs/API_VPS_SETUP.md` | current | The ~$5/month always-on API host runbook (owner decision 2026-11-23): provider pick, least-privilege VM, systemd + Caddy/TLS, DNS, backups, monitoring |
| `docs/SUPABASE_SPLIT.md` | current | 2026-11-23 record: empty Reanchor schema archived, Forge Mode WP1/WP2 applied and verified on the hosted project |
| `docs/SECRET_HYGIENE_REPORT.md` | current (appended 2026-11-23) | Credential exposure record + required owner actions |
| `docs/LAUNCH_DOSSIER_STATUS.md` | current (owner-maintained) | Owner decision log |
| `docs/SENTINEL_SUBSCRIPTION_REQUIREMENTS.md` | current | Why recurring checkout is disabled by default |
| `docs/REDTEAM_CLAIMS_AUDIT.md` | historical (partially acted on) | Public-claims audit; its P1 items are fixed in source (see LAUNCH_GATE) |
| `docs/MONEY_RED_TEAM.md`, `docs/PAYMENTS_RED_TEAM.md` | current (owner actions listed) | Payment-path open items |

## Historical / reference only — do not act on without re-checking

| Doc | Notes |
|---|---|
| `docs/API_DEPLOY_TONIGHT.md` | Aspirational deploy notes; the API was still not live as of writing |
| `docs/RED_TEAM_PR34.md` | Audit of an earlier PR; superseded by LAUNCH_GATE |
| `docs/TEMPLATE_BUILDER_RED_TEAM_2026-11-12.md` | dated audit; verify current state before citing |
| `docs/REDTEAM_CLAIMS_AUDIT.md` §numbered findings | pre-fix snapshot; kept for the record |
| `docs/APP_DEVELOPMENT_PLAN.md`, `docs/SALES_REP_PORTAL_PLAN.md`, `docs/TEMPLATE_EXPANSION.md`, `docs/TEMPLATE_LIBRARY.md`, `docs/AUTONOMOUS_IMPROVEMENT_RESEARCH.md`, `docs/FEATURE_CLOSET_RESEARCH.md`, `docs/FIVE_QUESTIONS.md` | plans/research, not commitments; nothing here is "in progress" unless code exists |
| `docs/BUSINESS_PLAN.md`, `docs/AD_CAMPAIGN_PACK.md`, `docs/SOCIAL_MEDIA_PACK.md`, `docs/SALES_REP_JOB_AD.md`, `docs/GLOBAL_HIRING_ROLLOUT.md`, `docs/JOBS_FUNNEL_INTAKE_SPEC.md`, `docs/SOCIAL_MEDIA_PACK.md` | business/marketing material |
| `docs/PATENT_DRAFT.md`, `docs/OWNER-DIRECTED_OWNERSHIP_TERMS_DRAFT.md`, `docs/OWNERSHIP-PROPOSAL_COUNSEL_REVIEW.md` | legal drafts — counsel territory |
| `docs/SECRET_SCAN_REDACTED.json` | machine scan output; raw output deliberately not committed |
| `docs/CUSTOMER_JOURNEY_FINDINGS.json`, `.customer-pilot/` | test artifacts |

## Conventions

- Every material claim in a doc should name its evidence (command, suite,
  file:line) or be labelled **unverified**.
- A doc that says "current" without a date will go stale; add dates.
- Fix the docs in the same change that fixes the code — drift is a finding,
  not a style issue.
- `AGENTS.md` outranks every plan document when they disagree.
