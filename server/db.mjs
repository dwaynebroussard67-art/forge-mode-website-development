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

/* A table file that cannot be parsed is never silently treated as empty
 * data: it is set aside as `<name>.corrupt-<timestamp>-<rand>` so an operator
 * can inspect or restore it, and only then does the reader fall back. Losing
 * the reference to a bad file destroys evidence silently; keeping it is the
 * difference between "restore from backup" and "recreate from memory". */
export const readJson = (n, fb) => {
  const file = dataFile(n);
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (err) {
    /* ENOENT means "never written yet" — the normal first-boot path. Only
     * quarantine files that exist but cannot be read or parsed. */
    if (err?.code !== "ENOENT") {
      try {
        const quarantine = `${file}.corrupt-${new Date().toISOString().replace(/[:.]/g, "-")}-${crypto.randomBytes(3).toString("hex")}`;
        fs.renameSync(file, quarantine);
        console.error(`[db] could not read ${n} (${err?.message || err}); moved aside to ${path.basename(quarantine)}`);
      } catch { /* nothing more we can do — fall through to the fallback */ }
    }
    return fb;
  }
};

/* Writes are crash-safe: serialize to a temp file in the same directory,
 * fsync it, atomically rename it over the target, then fsync the directory.
 * A reader always sees either the previous complete file or the new complete
 * file — never a half-written one. A `.bak` of the last good write is kept
 * beside the live file so a single bad write is not the end of the data. */
export const writeJson = (n, v) => {
  const file = dataFile(n);
  const tmp = `${file}.tmp-${process.pid}-${crypto.randomBytes(6).toString("hex")}`;
  const payload = JSON.stringify(v, null, 2);
  let fd;
  try {
    fd = fs.openSync(tmp, "w", 0o600);
    fs.writeSync(fd, payload);
    fs.fsyncSync(fd);
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
  try {
    fs.renameSync(tmp, file);
  } catch (err) {
    try { fs.unlinkSync(tmp); } catch {}
    throw err;
  }
  try { fs.chmodSync(file, 0o600); } catch {}
  try {
    const dirFd = fs.openSync(DATA_DIR, "r");
    try { fs.fsyncSync(dirFd); } finally { fs.closeSync(dirFd); }
  } catch { /* directory fsync is best-effort on filesystems that refuse it */ }
  try { fs.copyFileSync(file, `${file}.bak`); } catch {}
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
/** Legacy hash: pbkdf2-sha512 ×50,000. Retained so existing accounts keep
 * working; do not use for new passwords. */
export function hashPassword(pass, salt) {
  return crypto.pbkdf2Sync(String(pass ?? ""), salt, 50000, 64, "sha512").toString("hex");
}

/* ── staff password hashing (strong, async) ──────────────────────────
 * Legacy accounts verify against pbkdf2-sha512 ×50,000 and are transparently
 * upgraded to scrypt (N=16384, r=8, p=1) the next time they log in — see
 * verifyPassword's needsUpgrade. Both paths run async so a slow password
 * check never freezes the request loop. Strong hashes carry a "s1:" marker
 * so future parameter bumps are a new marker, not a guessing game. */
const SCRYPT_PARAMS = Object.freeze({ N: 16384, r: 8, p: 1 });

export function hashPasswordStrong(pass, salt) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(String(pass ?? ""), String(salt ?? ""), 64, SCRYPT_PARAMS, (err, dk) => {
      if (err) reject(err);
      else resolve(`s1:${dk.toString("hex")}`);
    });
  });
}

/** Verify a password against either hash family.
 *  Returns { ok, needsUpgrade } — needsUpgrade is true only when a legacy
 *  password verified and should be re-hashed with hashPasswordStrong now. */
export function verifyPassword(pass, salt, stored) {
  return new Promise((resolve) => {
    const storedStr = typeof stored === "string" ? stored : "";
    if (storedStr.startsWith("s1:")) {
      const expected = Buffer.from(storedStr.slice(3), "hex");
      if (expected.length === 0) return resolve({ ok: false, needsUpgrade: false });
      crypto.scrypt(String(pass ?? ""), String(salt ?? ""), expected.length, SCRYPT_PARAMS, (err, dk) => {
        if (err) return resolve({ ok: false, needsUpgrade: false });
        resolve({ ok: crypto.timingSafeEqual(expected, dk), needsUpgrade: false });
      });
      return;
    }
    crypto.pbkdf2(String(pass ?? ""), String(salt ?? ""), 50000, 64, "sha512", (err, dk) => {
      if (err) return resolve({ ok: false, needsUpgrade: false });
      const expected = Buffer.from(storedStr, "hex");
      const ok = expected.length === dk.length && crypto.timingSafeEqual(expected, dk);
      resolve({ ok, needsUpgrade: ok });
    });
  });
}
