# Supabase project split — what happened on 2026-11-23

Status: **current** (executed 2026-11-23; verified same day). Project: existing
Forge Mode Supabase project `igntycrdenhiyzjsxpwk` (us-east-2,
`db.igntycrdenhiyzjsxpwk.supabase.co`). **No new or duplicate project was
created**, per the owner's standing relay (AGENTS.md / LAUNCH_DOSSIER_STATUS D6).

## What the project actually held

A complete but **empty** schema from a different product family ("Reanchor":
sessions, splits, signal/listen flows, Reanchor plan catalog/counters, founding
members, plus `accounts`, `subscriptions`, `payment_events`, `project_*` and
`session_*` tables):

- 23 base tables + 1 view (`reanchor_usage_summary`), 7 functions, 2 sequences
- 0 rows in every table; 0 `auth.users`; 13 MB database
- 1 private storage bucket `forge-audio` (left in place, untouched)
- Migration history 0001–0005 (`initial_schema` … `signals_splits_and_listen_links`),
  applied by an earlier toolchain — `statement`/`created_by` are NULL and the
  table lacks the unique index the Supabase Management API migration runner
  needs, so `create_migration` cannot record anything there

This repository contains **nothing** named `reanchor`; Forge Mode's WP1/WP2
migrations (`supabase/migrations/`) had never been applied to it.

## What was applied (owner-approved "archive, then apply")

1. `create schema archive_reanchor;`
2. Every Reanchor table/view/function moved: `alter table/view/function …
   set schema archive_reanchor` (functions resolved dynamically by OID; two
   early migration attempts failed harmlessly — nothing applied either time).
3. Forge Mode **WP1** `20261024000100_foundation.sql` applied: 20 tables,
   `money_cents` domain, indexes, RLS on all 20 tables, service-role-only
   grants, `revoke create on schema public`, append-only `audit_log` trigger
   `audit_log_immutable`.
4. Forge Mode **WP2** `20261024000200_training.sql` applied: 16 curriculum
   rows seeded (3 phases).

Application path: **direct SQL in explicit `BEGIN…COMMIT` transactions** via the
Supabase SQL connector — not through the Management API migration runner, which
is incompatible with this project's pre-existing migration history table.
Consequence: `list_migrations` still shows only 0001–0005. The applied files
remain the source of truth in this repo; the schema itself is verified live.

## Verified after applying

| Check | Result |
|---|---|
| `public` base tables | 20 |
| of those with RLS enabled | 20 |
| `money_cents` domain | present |
| `audit_log_immutable` trigger | present |
| `training_modules` rows | 16 (phases: foundation, field, capstone) |
| customer/staff/audit rows | 0 (fresh) |
| `archive_reanchor` tables/views | 24 (+7 functions, +2 sequences) |
| `auth.users` | 0 |

## Not done (and not implied)

- **The API is not cut over to Supabase.** `server/index.mjs` still uses the
  hardened file-backed JSON store (WP1 migration = schema only). WP3 is the
  service-layer port; `src/lib/database.types.ts` is still generated from local
  PGlite, not from the hosted catalog.
- Supabase **security and performance advisors** have not been run against the
  hosted project.
- WP4 (Sentinel recurring billing) remains disabled and is out of scope.
- The `forge-audio` bucket was not inspected or moved; nothing depends on it.
- If the Reanchor product is revived, its schema is intact in
  `archive_reanchor` (move statements are reversible with
  `alter table archive_reanchor.x set schema public`).
