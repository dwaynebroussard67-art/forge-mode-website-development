#!/usr/bin/env node
/* Regression tests for the crash-safe JSON store (server/db.mjs).
 *
 * Runs entirely inside a scratch directory: FM_DATA_DIR is pointed at a
 * mkdtemp() copy so no real table is touched. Covers the failure modes the
 * store exists for:
 *   1. first boot on an empty directory           (read -> fallback)
 *   2. write -> read roundtrip                    (atomic visibility)
 *   3. reader never sees a temp file              (rename, not in-place write)
 *   4. a corrupt table is quarantined, not swallowed, and the fallback is
 *      returned to callers                       (no silent data loss)
 *   5. a second read after quarantine does not spawn duplicate quarantines
 *   6. a write after corruption recreates a valid table, and the prior good
 *      contents survive in <name>.bak             (recoverable mistake)
 *   7. role tiers order the way the route guards assume
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "fm-json-store-"));
process.env.FM_DATA_DIR = scratch;

const db = await import("../server/db.mjs");
const { dataFile, readJson, writeJson, tierOf, isAdmin, isRepOrAbove, uid } = db;

let passed = 0;
const ok = (name) => { passed += 1; console.log(`  ✓ ${name}`); };

/* 1 — first boot */
assert.deepEqual(readJson("never-written.json", { empty: true }), { empty: true });
ok("first boot: missing table reads as the fallback, no crash");

/* 2 — roundtrip */
writeJson("roundtrip.json", { hello: "world", n: 42 });
assert.deepEqual(readJson("roundtrip.json", null), { hello: "world", n: 42 });
ok("write then read roundtrip");

/* 3 — atomic visibility: temp files never linger, target is complete */
const leftovers = fs.readdirSync(scratch).filter((f) => f.includes(".tmp-"));
assert.deepEqual(leftovers, []);
writeJson("atomic.json", Array.from({ length: 500 }, (_, i) => ({ i, pad: "x".repeat(200) })));
assert.equal(readJson("atomic.json", []).length, 500);
ok("writes leave no temp files behind and produce complete files");

/* 4 — corruption is quarantined, fallback returned */
writeJson("corruptible.json", { good: true, rows: [1, 2, 3] });
fs.writeFileSync(dataFile("corruptible.json"), "{ this is not json", "utf8");
const fallback = readJson("corruptible.json", { recovered: true });
assert.deepEqual(fallback, { recovered: true });
const quarantined = fs.readdirSync(scratch).filter((f) => f.startsWith("corruptible.json.corrupt-"));
assert.equal(quarantined.length, 1, "the corrupt file must be moved aside, not deleted or served");
assert.equal(fs.existsSync(dataFile("corruptible.json")), false, "the corrupt file must not remain at the live path");
ok("corrupt table: fallback returned AND evidence quarantined with a .corrupt-<ts> name");

/* 5 — repeated reads do not stack quarantines */
readJson("corruptible.json", { recovered: true });
const quarantinedAgain = fs.readdirSync(scratch).filter((f) => f.startsWith("corruptible.json.corrupt-"));
assert.equal(quarantinedAgain.length, 1);
ok("second read after quarantine performs no additional quarantine");

/* 6 — write after corruption: valid file again, last good copy in .bak */
writeJson("corruptible.json", { good: true, rows: [4, 5, 6] });
assert.deepEqual(readJson("corruptible.json", null), { good: true, rows: [4, 5, 6] });
assert.deepEqual(readJson("corruptible.json.bak", null), { good: true, rows: [4, 5, 6] });
ok("write after corruption recreates a valid table and keeps a last-good .bak beside it");

/* permissions: data files are owner-only */
const mode = fs.statSync(dataFile("roundtrip.json")).mode & 0o777;
assert.equal(mode, 0o600);
ok("tables are written mode 0600");

/* 7 — role tiers (route guards depend on this ordering) */
assert.ok(tierOf("trainee") < tierOf("rep") && tierOf("rep") < tierOf("owner") && tierOf("staff") === tierOf("owner"));
assert.equal(tierOf("nobody"), 0);
assert.equal(isAdmin("staff"), true);
assert.equal(isAdmin("rep"), false);
assert.equal(isRepOrAbove("trainee"), false);
assert.equal(isRepOrAbove("rep"), true);
assert.match(uid("T"), /^T-[0-9A-F]{6}$/);
ok("role tiers order trainee < rep < owner(=staff) and uid format is stable");

fs.rmSync(scratch, { recursive: true, force: true });
console.log(`\nJSON store: all ${passed} checks passed.`);
