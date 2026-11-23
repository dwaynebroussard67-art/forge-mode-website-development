# Forge Mode database foundation (WP1)

Owner approved the Cloudflare/Supabase defaults on October 24, 2026. Target the **existing** `forge-mode` project, ref `igntycrdenhiyzjsxpwk`; never create a duplicate or touch Misfit projects. This directory is reviewed migration source. Update 2026-11-23: WP1+WP2 have since been applied to the hosted `forge-mode` project (ref `igntycrdenhiyzjsxpwk`) after the owner-approved archive of the previously empty Reanchor schema into `archive_reanchor`; see `docs/SUPABASE_SPLIT.md`. Application was via direct SQL in explicit transactions because this project's migration-history table predates the Supabase Management API runner; `list_migrations` therefore still shows 0001–0005. Advisors have not been run.

## Files / reproducible checks

- `migrations/20261024000100_foundation.sql`: 20 tables, constraints/indexes, RLS, service-only grants, append-only audit trigger.
- `migrations/20261024000200_training.sql`: 16 curricular modules generated from the existing `server/seed/trainingModules.mjs`. Contains no customers, demo prospects, staff accounts, passwords or tokens.
- `src/lib/database.types.ts`: Row/Insert/Update/relationship types generated from the applied migration catalog, not a hand-maintained second schema.
- `scripts/test-database-foundation.mjs`: fresh disposable PostgreSQL via pinned dev-only PGlite. It provides a minimal `auth.users` fixture for foreign-key tests; this is **not** a Supabase Auth emulator or a substitute for hosted integration tests.

```sh
npm ci
npm run db:generate     # regenerate seed + TS types, while running assertions
npm run test:database   # fresh schema + assertions + seed/type drift checks
npm run check:foundation
```

The normal CI runs `test:database` without generation so stale checked-in types/seeds fail the build. PGlite is a PostgreSQL runtime, not a SQL string parser. Local permission/constraint tests do not prove deployed Supabase grants/advisors or Edge behavior.

## Schema contract for the API port

- Table names replace the dossier's 16 stores (`staff.json` becomes `staff_profiles`) plus `stripe_events`, `rate_limits`, `job_queue`, and `audit_log`.
- IDs use existing text business identifiers where practical; database-generated records use UUIDs. Staff IDs are Auth user UUIDs, not legacy usernames. Username is a separate unique display/login-mapping field. **Do not import old hashes or salts.**
- Public `staff_profiles.id` references `auth.users.id` with `ON DELETE RESTRICT`. Deactivate profiles rather than deleting financial/audit history. `role` is one constrained field: trainee/rep/admin/staff. Map old `owner` to the approved admin bootstrap in WP2, never automatically register an admin from a public application.
- All browser roles (`anon`, `authenticated`, `PUBLIC`) have table grants revoked, and all 20 tables enable RLS. There are intentionally no direct-client policies. API service-role code must authenticate protected routes, enforce admin MFA, and scope every staff/rep query by the verified role/UUID. This is still WP2/WP3 work.
- All typed monetary fields use constrained `money_cents` (nonnegative bigint up to JavaScript's safe integer maximum). Currency is USD. Convert from the old dollar amounts explicitly and recompute prices/commissions server-side; do not trust browser totals or JSON feature snapshots as monetary authority.
- The initial WP1 orders schema currently supports one-time builds only; this is an implementation limitation, not the approved launch scope. The latest owner relay approves builds plus Sentinel subscriptions. WP4 must add reviewed subscription/invoice/customer persistence and lifecycle handling through a new migration; do not rewrite the initial migration to hide this gap. `orders.payment_status` and `orders.fulfillment_status` are separate. Routes must enforce valid transitions, immutable purchased page counts, and terminal refunds; the schema's allowed-value checks do not implement the full order state machine.
- `orders.stripe_checkout_session_id` is unique. `stripe_events.id` is the Stripe event primary key. These are ingredients, **not a completed exactly-once payment handler**. WP4 must atomically claim/process an event with the correct order update and test crash recovery.
- Existing target outcomes are queued/building/ready/downloaded/sold/declined/no_contact/build_failed, not renamed won/lost states. API adapters still need explicit camelCase-to-snake_case mappings and complete route/field inventory before the Node backend can be retired.
- `rate_limits` uses hashed keys and expiring windows. The atomic increment/limit function is WP3, not a read-then-write client loop.
- `job_queue` provides idempotency, bounded attempts, available times and lease fields. Claim/reclaim/heartbeat and `SKIP LOCKED` processing procedures plus crash/concurrency tests are WP5. Schema presence alone does not start any scheduler.
- `audit_log`: service role has SELECT/INSERT only, not UPDATE/DELETE/TRUNCATE. A trigger also blocks UPDATE/DELETE/TRUNCATE through the table owner. A database superuser can deliberately remove protections; this is append-only application storage, not cryptographic tamper-proof evidence. Never put secrets, W-9/TIN data, raw payment details or password material into audit details.
- `*_at` timestamps use `timestamptz`. UTC storage does not by itself solve Chicago DST scheduling; WP5 must handle that.
- No demo seeds are deployed. `FM_SKIP_DEMO_SEEDS` remains relevant to the old Node development server; the SQL curriculum migration has no environment-variable bypass and always inserts only the real curriculum. Synthetic examples exist only in the disposable test database.

## Hosted rollout gate — not yet completed

After review/merge approval, an authorized operator applies both SQL files, in order, through the Supabase migration mechanism. They must run as a migration owner able to reference Auth and grant/revoke the existing Supabase roles; never send SQL using a browser key. Do not copy a connection string or service key into chat or Git.

Before applying: confirm the linked project ref, verify its migration history/schema, and stop if it is no longer empty or if another integrator has applied conflicting work. Do not reset a cloud database to make a migration pass. Migrations are ordered and intentionally do not silently ignore pre-existing tables/constraints.

After applying, record migration versions and run hosted checks for:

1. 20 tables and enabled RLS, no anon/authenticated/PUBLIC table grants, and service-role audit privileges.
2. Session/event/idempotency uniqueness, amount/status checks and Auth foreign keys.
3. Actual Supabase security **and performance** advisor results; investigate rather than suppress warnings.
4. Generated types versus the hosted catalog and a fresh-project migration rehearsal.
5. Exactly 16 curriculum rows and zero synthetic/customer/staff rows before real onboarding.

**WP1/WP2 applied 2026-11-23** (schema + curriculum; see `docs/SUPABASE_SPLIT.md`). Advisor validation (security + performance), generated-types refresh against the hosted catalog, and the WP3 service-layer port are still pending. The website still uses the old Node API until WP3 is implemented and tested. Nothing here deploys the hiring backend, configures Cloudflare, sends email, places a charge, switches DNS or exposes the service role.
