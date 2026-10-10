// Unit checks for the nightly pipeline's soft mark and merge rules.
// No model, no network: the pure helpers are exercised directly.
import assert from "node:assert/strict";
import { rollStaleTargets, applyBuildPatches } from "../server/pipeline.mjs";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const now = Date.parse("2026-10-10T12:00:00Z");
const ago = (ms) => new Date(now - ms).toISOString();
const ttl = { readyTtlMs: 24 * HOUR, downloadTtlMs: 7 * DAY };

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

console.log("pipeline soft mark");

check("ready with no outcome after 24h rolls to no_contact", () => {
  const list = [{ id: "a", status: "ready", readyAt: ago(25 * HOUR) }];
  assert.equal(rollStaleTargets(list, now, ttl), 1);
  assert.equal(list[0].status, "no_contact");
  assert.ok(list[0].rolledAt);
});

check("ready inside 24h stays ready", () => {
  const list = [{ id: "a", status: "ready", readyAt: ago(23 * HOUR) }];
  assert.equal(rollStaleTargets(list, now, ttl), 0);
  assert.equal(list[0].status, "ready");
});

check("downloaded packet older than 24h but inside 7 days is NOT rolled", () => {
  const list = [{ id: "a", status: "downloaded", readyAt: ago(3 * DAY), downloadedAt: ago(2 * DAY) }];
  assert.equal(rollStaleTargets(list, now, ttl), 0);
  assert.equal(list[0].status, "downloaded");
});

check("downloaded packet older than 7 days rolls to no_contact", () => {
  const list = [{ id: "a", status: "downloaded", readyAt: ago(9 * DAY), downloadedAt: ago(8 * DAY) }];
  assert.equal(rollStaleTargets(list, now, ttl), 1);
  assert.equal(list[0].status, "no_contact");
});

check("sold and declined rows are never rolled", () => {
  const list = [
    { id: "s", status: "sold", readyAt: ago(30 * DAY), downloadedAt: ago(30 * DAY) },
    { id: "d", status: "declined", readyAt: ago(30 * DAY), downloadedAt: ago(30 * DAY) },
  ];
  assert.equal(rollStaleTargets(list, now, ttl), 0);
  assert.deepEqual(list.map((t) => t.status), ["sold", "declined"]);
});

console.log("pipeline merge");

check("a finished build lands on a row that is still queued", () => {
  const list = [{ id: "a", status: "queued" }];
  assert.equal(applyBuildPatches(list, new Map([["a", { status: "ready", readyAt: "x" }]])), 1);
  assert.equal(list[0].status, "ready");
});

check("a row the rep downloaded during the build keeps the rep's status", () => {
  // the build ran against a queued snapshot; by merge time the row is ready for the rep
  const list = [{ id: "a", status: "downloaded", downloadedAt: "x" }];
  assert.equal(applyBuildPatches(list, new Map([["a", { status: "ready" }]])), 0);
  assert.equal(list[0].status, "downloaded");
});

check("a row the owner deleted during the build is skipped, not resurrected", () => {
  const list = [];
  assert.equal(applyBuildPatches(list, new Map([["gone", { status: "ready" }]])), 0);
  assert.equal(list.length, 0);
});

check("a failed build keeps the row queued for the next run", () => {
  const list = [{ id: "a", status: "queued" }];
  applyBuildPatches(list, new Map([["a", { status: "queued", lastBuildError: "boom" }]]));
  assert.equal(list[0].status, "queued");
  assert.equal(list[0].lastBuildError, "boom");
});

console.log(`\n${passed} passed, 0 failed`);
