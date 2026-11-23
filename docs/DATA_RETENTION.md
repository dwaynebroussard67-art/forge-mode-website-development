# Data retention, deletion and export — Forge Mode Development

**Status: internal procedure, not legal advice. The retention periods below are
owner-set recommended defaults and require counsel sign-off before they are
relied on for hiring at international scale (GDPR/CCPA/U.S. state law and
Louisiana labor record rules differ).**

Companion documents: `docs/AUTHORIZATION_MATRIX.md` (who may read what),
`docs/RECOVERY_DRILL.md` (backup/restore), `docs/KILL_SWITCH.md` (stop
outbound flows).

## What data exists, and where

| Store | Contents | Sensitivity | Recommended retention | Deletion path |
|---|---|---|---|---|
| `server/data/applications.json` | Applicant name, contact, market, language, eligibility, stamp, status, access count, IP | **PII — highest** | Undecided/unapproved: 180 days then delete. Hired: employment + 1 year. Rejected: 180 days. | Owner-only file edit by the owner on the host (`sudo`, `FM_DATA_DIR` path). Remove the row; the stamp dies with the row. Verify the applicant no longer matches in a re-search. |
| `server/data/orders.json` | Buyer contact, items, amounts, status, Stripe session refs | PII + financial | 7 years (tax/business records; confirm jurisdiction) | Owner-only; do **not** delete paid orders — mark refunded instead. |
| `server/data/staff.json` | Usernames, names, emails, PBKDF2 hashes, salt, tokenVersion, call notes, W-9 **boolean** | Credentials + HR | Employment + 1 year | Owner removes the account; bump `tokenVersion`; verify login fails. |
| `server/data/training_progress.json`, `training_modules.json` | Completion timestamps, module content | HR | Employment + 1 year | Untrack (done 2026-11-23); host-local file. |
| `server/data/gifts.json` | Gift spec-site requests (name, businessOrProjectName) | Low-PII | 24 months | Untrack (done 2026-11-23); delete row. |
| `server/data/leads.json` (assistant leads) | Name, contact, message + **consent record** (version, text, timestamp) | PII + consent | Until consent is withdrawn, max 12 months | Remove row; confirm withdrawal by email; note it in the DSAR log. |
| `server/data/deals.json`, `sales.json`, `additions.json` | Rep names, business names, amounts, commission ledgers | Business + personal | 7 years (financial) | Do not delete; reverse/adjust instead (owner actions in Admin). |
| `server/data/targets.json`, `pipeline_runs.json` | Prospect business data, research notes, autopilot status | Public data + notes | 24 months or until opt-out | Delete row; **gap: no suppression list exists yet — see below.** |
| `server/data/sentinel_*.json` | Monitored URLs, scan history, alerts, repair proposals, site contact emails | Technical + contact | Life of monitoring + 12 months | Delete site row + site files; rotate/destroy its manage key (owner). |
| `server/data/spec-sites/*.html` | Generated concept previews for prospects | Fictional copy, prospect-identified | 90 days or until published/retired (410) | File deletion by owner; retirement already returns 410 without content. |
| `server/data/sentinel.json` | Anonymous audit summaries | Anonymous | 24 months | Untracked as of 2026-11-23; delete file locally. |
| Git history | Everything ever committed (e.g. historical staff hashes) | **Historical exposure — see SECRET_HYGIENE_REPORT.md** | n/a | History rewrite only with explicit owner approval; rotation is the real fix. |
| Supabase (not live) | Migrations define the intended schema (`supabase/migrations/`) | Same classes as above | Same as above | SQL `delete` + RLS review once ported; **not yet in production**. |

## Handling rules

1. **Access.** Staff roster reads and all application/deal/order exports are
   owner-only in the API (`docs/AUTHORIZATION_MATRIX.md`). The jobs site is
   public intake only. Knowing an applicant stamp opens only that
   application's training, never the queue.
2. **No W-9 documents or TINs are ever stored by the app.** The W-9 flag is a
   boolean recorded by the owner after receiving the paper by an agreed
   off-platform channel. Keep it that way.
3. **Consent is a record, not a vibe.** Assistant leads store the exact
   consent version/text/timestamp; nothing else in the system may contact a
   lead.
4. **Money records are corrected, not erased.** Refunds, reversals and
   clawsbacks are postings, never row deletions (`test:api-payment`).
5. **No data leaves the host except** over the connections documented in
   `docs/API_HOSTING.md` (Stripe API, SMTP, GitHub issue filing when the
   research bridge is configured, and the research portal when configured).
   The frontend bundle never contains secrets.

## DSAR (access/export/delete) procedure — manual until ported to Supabase

1. Verify the requestor's identity at the same assurance level the data
   warrants (email from the address on file; stamp for applicants; support
   reply for customers). Log the request in a DSAR log (create
   `dsar-log.md` on the ops host or an issue; it is intentionally **not** a
   committed file).
2. Locate every row mentioning the requestor across the files table above
   (staff-side files are owner-read-only on the host; do this as the owner).
3. **Export:** produce JSON/CSV of exactly those rows. Do not include other
   people's data (e.g. shared-sale partners are redacted to first name + rep
   id). Deliver over the requestor's own channel; note delivery in the log.
4. **Delete:** remove the rows (except financial rows subject to retention;
   in that case mark and restrict instead). For applications, deleting the
   row invalidates the stamp immediately. Confirm completion to the
   requestor; note it in the log.
5. **Audit:** there is **no immutable audit log yet** — this is a known gap.
   Until one exists (append-only log or Supabase table), the DSAR log plus
   file mtimes is the only evidence trail. Add one during the Supabase port.

## Opt-out / suppression (known gap)

Manual outreach and spec-site pipelines honor opt-outs case by case. There is
no central suppression list enforced before a rep's outreach packet is
generated, and no unsubscribe mechanism exists because the pipeline does not
send email. **If outbound automated outreach is ever enabled, a suppression
list checked before every send is a hard prerequisite**, along with a real
consent/legal review — do not enable it by flipping `FM_PIPELINE_AUTO_BUILD`
on.

## Backup and restore

Covered in `docs/RECOVERY_DRILL.md`. The `*.bak` and `*.corrupt-*` artifacts
written by `server/db.mjs` are part of the recovery toolkit — they contain
whatever was in the table at the last write, so treat them as sensitive.
