// Regression tests for lead-pipeline expiry rules. No model or network.
import assert from "node:assert/strict";
import { rollStaleTargets } from "../server/pipeline.mjs";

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

console.log(`\n${passed} passed, 0 failed`);
