/* Shared data layer for the portal tables — same JSON-file convention as
 * orders/leads/deals: files under server/data/, seeded at boot if missing.
 * Kept in one module so index.mjs and pipeline.mjs read the same store.  */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/* Where the JSON tables live.
 *
 * Defaults to server/data/ for a plain checkout. FM_DATA_DIR overrides it,
 * which matters in two places:
 *
 *   - Tests and dry runs (`npm run stripe:check`) point it at a scratch
 *     directory so verifying checkout never writes a fake order into the
 *     real order table.
 *   - A deployed host points it at a mounted volume, so the order and
 *     application tables survive a redeploy. Without this the store has to
 *     live inside the repo directory, which is exactly the thing a
 *     container or serverless platform wipes.
 *
 * The store is still a single-writer JSON file store, not a database: see
 * docs/API_HOSTING.md. Moving DATA_DIR does not change that.
 */
export const DATA_DIR = process.env.FM_DATA_DIR
  ? path.resolve(process.env.FM_DATA_DIR)
  : path.join(__dirname, "data");
export const SPEC_SITES_DIR = path.join(DATA_DIR, "spec-sites");

fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
fs.mkdirSync(SPEC_SITES_DIR, { recursive: true, mode: 0o700 });
try { fs.chmodSync(DATA_DIR, 0o700); } catch {}
try { fs.chmodSync(SPEC_SITES_DIR, 0o700); } catch {}

export const dataFile = (n) => path.join(DATA_DIR, n);
export const readJson = (n, fb) => {
  try {
    return JSON.parse(fs.readFileSync(dataFile(n), "utf8"));
  } catch {
    return fb;
  }
};
/* Writes land in a sibling temp file, are flushed, then renamed over the
 * table. rename(2) is atomic on one filesystem, so a reader either sees the
 * previous complete document or the new complete one — never a truncated
 * one. A plain writeFileSync truncates first and fills second, and a reader
 * in that window gets a JSON parse error; that is what broke the hiring
 * regression in CI (run 52279949603) and would equally blank a table for a
 * web request. See scripts/test-db-atomic-write.mjs. */
export const writeJson = (n, v) => {
  const file = dataFile(n);
  const tmp = `${file}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  const json = JSON.stringify(v, null, 2);
  const fd = fs.openSync(tmp, "w", 0o600);
  try {
    fs.writeFileSync(fd, json);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  try { fs.chmodSync(tmp, 0o600); } catch {}
  try {
    fs.renameSync(tmp, file);
  } catch (error) {
    try { fs.unlinkSync(tmp); } catch {}
    throw error;
  }
};

/* Short uppercase id with a prefix, e.g. T-4F7Q2X. */
export const uid = (prefix) => `${prefix}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

export const validIso = (v) =>
  typeof v === "string" && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null;
export const str = (v, max) => String(v ?? "").trim().slice(0, max);

/* ── the portal tables (dossier §3) ──────────────────────────────────
 *   users               → server/data/staff.json accounts (role field)
 *   training_modules    → training_modules.json
 *   training_progress   → training_progress.json
 *   targets             → targets.json
 *   sales               → sales.json
 *   addition_requests   → additions.json
 *   training_gifts      → gifts.json                                   */
export const TABLES = [
  "targets.json",
  "sales.json",
  "additions.json",
  "training_progress.json",
  "gifts.json",
  "pipeline_runs.json",
];
for (const t of TABLES) if (!fs.existsSync(dataFile(t))) writeJson(t, []);

/* ── role tiers (dossier §2) ─────────────────────────────────────────
 * A user's tier is one field — the account role — never a bundle of
 * permissions to keep in sync.
 *   trainee (1) < rep (2) < admin (3) — "staff" is the legacy name for
 *   the owner's own hire and carries admin-tier portal access.        */
export const TIER = { trainee: 1, rep: 2, owner: 3, staff: 3 };
export function tierOf(role) {
  return TIER[role] || 0;
}
export const isAdmin = (role) => tierOf(role) >= 3;
export const isRepOrAbove = (role) => tierOf(role) >= 2;

/* ── users (staff.json accounts) ───────────────────────────────────── */
export function users() {
  const staff = readJson("staff.json", { accounts: [] });
  return Array.isArray(staff.accounts) ? staff.accounts : [];
}
export function saveUsers(accounts) {
  writeJson("staff.json", { accounts });
}
export function findUser(user) {
  const u = String(user || "").trim().toLowerCase();
  return users().find((a) => a.user === u) || null;
}
/** Public shape of an account — password material never leaves the server. */
export function publicUser(a, extra = {}) {
  if (!a) return null;
  return {
    user: a.user,
    name: a.name,
    role: a.role || "staff",
    email: a.email || "",
    createdAt: a.createdAt || null,
    approvedAt: a.approvedAt || null,
    trainingCompletedAt: a.trainingCompletedAt || null,
    callScheduledAt: a.callScheduledAt || null,
    callNote: a.callNote || "",
    promotedToRepAt: a.promotedToRepAt || null,
    notApprovedAt: a.notApprovedAt || null,
    applicationCode: a.applicationCode || null,
    /* A boolean only. The W-9 itself (it holds a TIN) is never stored here. */
    w9OnFile: a.w9OnFile === true,
    w9RecordedAt: a.w9RecordedAt || null,
    ...extra,
  };
}
export function hashPassword(pass, salt) {
  return crypto.pbkdf2Sync(String(pass ?? ""), salt, 50000, 64, "sha512").toString("hex");
}
