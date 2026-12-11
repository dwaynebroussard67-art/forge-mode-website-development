#!/usr/bin/env node
/* Regression tests for the authentication + backup hardening (2026-11-23):
 *   server/db.mjs          scrypt strong hashing, async verify, transparent
 *                          legacy (pbkdf2) upgrade semantics, tamper rejection
 *   server/backup-data.mjs one-shot dated backup, artifact exclusion, pruning
 *
 * Runs entirely inside scratch directories (mkdtemp); no real table, password,
 * or backup folder is touched. FM_DATA_DIR / FM_BACKUP_DIR are redirected. */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { execFileSync } from "node:child_process";

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "fm-data-safety-"));
const backupRoot = path.join(scratch, "backups");
const liveDir = path.join(scratch, "live");
fs.mkdirSync(liveDir, { recursive: true });
process.env.FM_DATA_DIR = liveDir;

const db = await import("../server/db.mjs");
const { hashPassword, hashPasswordStrong, verifyPassword, users, saveUsers } = db;

const serverFile = path.join(process.cwd(), "server", "index.mjs");
const serverSource = fs.readFileSync(serverFile, "utf8");

let passed = 0;
const ok = (name) => { passed += 1; console.log(`  ✓ ${name}`); };

/* 1 — strong hash carries the s1: marker and a 64-byte (128 hex) payload */
const salt = "0123456789abcdef0123456789abcdef";
const strong = await hashPasswordStrong("correct horse battery", salt);
assert.match(strong, /^s1:[0-9a-f]{128}$/);
ok("hashPasswordStrong: s1:-prefixed scrypt hash with 128-hex payload");

/* 2 — roundtrip: strong hash verifies, no upgrade offered */
assert.deepEqual(await verifyPassword("correct horse battery", salt, strong), { ok: true, needsUpgrade: false });
ok("verifyPassword: scrypt roundtrip ok, needsUpgrade=false");

/* 3 — wrong password rejected on the strong path */
assert.deepEqual(await verifyPassword("wrong", salt, strong), { ok: false, needsUpgrade: false });
ok("verifyPassword: wrong password rejected (strong path)");

/* 4 — legacy pbkdf2 hash still verifies AND is flagged for upgrade */
const legacy = hashPassword("legacy pass 123", salt);
assert.equal((await verifyPassword("legacy pass 123", salt, legacy)).ok, true);
assert.equal((await verifyPassword("legacy pass 123", salt, legacy)).needsUpgrade, true);
ok("verifyPassword: legacy pbkdf2 verifies and is flagged needsUpgrade");

/* 5 — legacy wrong password rejected */
assert.deepEqual(await verifyPassword("legacy pass 124", salt, legacy), { ok: false, needsUpgrade: false });
ok("verifyPassword: wrong password rejected (legacy path)");

/* 6 — the transparent-upgrade flow end to end (what /api/login now does) */
const pre = users().find((a) => a.user === "safety-probe");
assert.equal(pre, undefined, "fixture account must not exist yet");
saveUsers([{ user: "safety-probe", name: "Probe", role: "staff", salt, hash: legacy }]);
const found = users().find((a) => a.user === "safety-probe");
const cur = await verifyPassword("legacy pass 123", found.salt, found.hash);
assert.equal(cur.ok && cur.needsUpgrade, true);
const upgraded = await hashPasswordStrong("legacy pass 123", found.salt);
saveUsers(users().map((u) => (u.user === "safety-probe" ? { ...u, hash: upgraded } : u)));
const after = users().find((a) => a.user === "safety-probe");
assert.match(after.hash, /^s1:/);
assert.deepEqual(await verifyPassword("legacy pass 123", after.salt, after.hash), { ok: true, needsUpgrade: false });
ok("transparent upgrade: legacy account rehashes to scrypt on login and still signs in");

/* 7 — tampered strong hash rejected (last hex digit flipped) */
const flipped = strong.slice(0, -1) + (strong.endsWith("0") ? "1" : "0");
assert.deepEqual(await verifyPassword("correct horse battery", salt, flipped), { ok: false, needsUpgrade: false });
ok("verifyPassword: tampered scrypt hash rejected");

/* 8 — tampered legacy hash rejected */
const flippedLegacy = legacy.slice(0, -1) + (legacy.endsWith("0") ? "1" : "0");
assert.deepEqual(await verifyPassword("legacy pass 123", salt, flippedLegacy), { ok: false, needsUpgrade: false });
ok("verifyPassword: tampered pbkdf2 hash rejected");

/* 9 — backup: end-to-end run exits 0 on a populated live dir */
fs.writeFileSync(path.join(liveDir, "orders.json"), JSON.stringify([{ id: "FM-1" }]));
fs.writeFileSync(path.join(liveDir, "applications.json"), JSON.stringify([{ code: "FM-APP-X" }]));
fs.writeFileSync(path.join(liveDir, "orders.json.bak"), "stale crash artifact");
fs.writeFileSync(path.join(liveDir, "orders.json.corrupt-123"), "quarantined evidence");
fs.writeFileSync(path.join(liveDir, "notes.txt"), "not a table");
const backupScript = path.join(process.cwd(), "server", "backup-data.mjs");
const env = { ...process.env, FM_DATA_DIR: liveDir, FM_BACKUP_DIR: backupRoot };
const out = execFileSync(process.execPath, [backupScript], { env, encoding: "utf8" });
const expectedTables = fs.readdirSync(liveDir).filter((f) => f.endsWith(".json") && !/\.(bak|corrupt-|tmp-)/.test(f)).sort();
assert.match(out, new RegExp(`${expectedTables.length} table\\(s\\) copied`));
ok(`backup-data.mjs runs and reports ${expectedTables.length} tables copied`);

/* 10 — the dated folder contains exactly the live tables (no artifacts) */
const firstDir = fs.readdirSync(backupRoot).find((d) => d.startsWith("backup-"));
const expectedAll = fs.existsSync(path.join(liveDir, "spec-sites")) ? [...expectedTables, "spec-sites"].sort() : expectedTables;
assert.deepEqual(fs.readdirSync(path.join(backupRoot, firstDir)).sort(), expectedAll);
ok("backup folder contains exactly the live tables");

/* 11 — crash artifacts and non-table files are excluded */
for (const junk of ["orders.json.bak", "orders.json.corrupt-123", "notes.txt"]) {
  assert.equal(fs.existsSync(path.join(backupRoot, firstDir, junk)), false, `${junk} must not be copied`);
}
ok("artifacts (.bak/.corrupt/non-json) are excluded from backups");

/* 12 — missing data dir fails loudly with exit 1 */
assert.throws(
  () => execFileSync(process.execPath, [backupScript], {
    env: { ...process.env, FM_DATA_DIR: path.join(scratch, "does-not-exist"), FM_BACKUP_DIR: backupRoot },
    stdio: "pipe",
  }),
  /non-zero|Command failed/i,
);
ok("backup with no data dir exits non-zero instead of pretending success");

/* 13 — pruning keeps only the newest 14 backup folders */
for (let i = 0; i < 14; i += 1) {
  fs.mkdirSync(path.join(backupRoot, `backup-2020-01-${String(i + 1).padStart(2, "0")}-00-00-00`), { recursive: true });
}
execFileSync(process.execPath, [backupScript], { env, stdio: "pipe" });
const folders = fs.readdirSync(backupRoot).filter((d) => d.startsWith("backup-")).sort();
assert.equal(folders.length, 14);
assert.equal(folders.includes("backup-2020-01-01-00-00-00"), false, "oldest folder must be pruned");
ok("pruning keeps the newest 14 folders and drops the oldest");

/* 14 — empty/non-hex stored hashes reject gracefully instead of throwing */
assert.deepEqual(await verifyPassword("anything", salt, ""), { ok: false, needsUpgrade: false });
assert.deepEqual(await verifyPassword("anything", salt, "s1:nothex"), { ok: false, needsUpgrade: false });
assert.deepEqual(await verifyPassword("anything", salt, null), { ok: false, needsUpgrade: false });
ok("verifyPassword: empty/garbage/null stored hashes reject without throwing");

/* 15 — login route uses the async verify + transparent upgrade (source guard) */
assert.match(serverSource, /await verifyPassword\(pass, salt, acct\?\.hash\)/);
assert.match(serverSource, /hashPasswordStrong\(pass, acct\.salt\)/);
assert.match(serverSource, /FM_TRUST_PROXY_HOPS/);
ok("server/index.mjs wires verifyPassword, transparent upgrade and FM_TRUST_PROXY_HOPS into login/proxy paths");

/* 16 — no synchronous pbkdf2 remains on the login path; scrypt params are the documented floor */
assert.equal(/pbkdf2Sync\(pass, salt/.test(serverSource), false, "sync pbkdf2 must not sit on the login path");
const dbSource = fs.readFileSync(path.join(process.cwd(), "server", "db.mjs"), "utf8");
assert.match(dbSource, /N:\s*16384,\s*r:\s*8,\s*p:\s*1/);
assert.match(dbSource, /crypto\.scrypt\(/);
ok("login path is async; scrypt N=16384 r=8 p=1 documented in db.mjs");

console.log(`\n${passed} data-safety checks passed`);
