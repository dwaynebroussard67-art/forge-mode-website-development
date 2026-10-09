#!/usr/bin/env node
/* Pipeline automation regressions — runs the real server/pipeline.mjs against a
 * scratch data directory (FM_DATA_DIR), so no real table is touched.
 *
 *   npm run test:pipeline-automation
 *
 * Asserts:
 *   • queued targets are built to `ready` with a concept URL and no verified contact
 *   • a failing build is retried, then parked as `build_failed` with its reason
 *   • a rep write that lands while a build is running survives the run
 *   • overlapping runs never claim the same target twice
 *   • `build_failed` rows stay hidden from the rep-facing queue
 *   • stale `building` rows from a crashed run are recovered
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "fm-pipeline-"));
process.env.FM_DATA_DIR = scratch;
process.env.FM_PIPELINE_MAX_ATTEMPTS = "3";
delete process.env.FM_MODEL_URL; // deterministic offline engine
process.env.FM_PIPELINE_AUTO_DELAY_SECONDS = "0";

const db = await import("../server/db.mjs");
const pipe = await import("../server/pipeline.mjs");

let passed = 0;
const check = async (name, fn) => {
  await fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
};

const row = (id, extra = {}) => ({
  id,
  repId: "rep1",
  businessName: `Test Business ${id}`,
  city: "Baton Rouge",
  industry: "",
  notes: "supplied by test",
  owner: "",
  phone: "",
  email: "",
  address: "",
  privatelyOwned: true,
  established: true,
  weakWebPresence: true,
  research: null,
  contactInfo: null,
  specSiteUrl: "",
  pitchNotes: "",
  source: "auto",
  status: "queued",
  requestedAt: new Date().toISOString(),
  builtAt: null,
  readyAt: null,
  downloadedAt: null,
  outcomeLoggedAt: null,
  outcomeNote: "",
  ...extra,
});

const table = () => db.readJson("targets.json", []);
const seed = (rows) => db.writeJson("targets.json", rows);
const byId = (id) => table().find((t) => t.id === id);

const failingBuild = async () => {
  throw new Error("simulated build failure");
};

console.log("pipeline automation");

await check("queued targets build to ready without verified contact", async () => {
  seed([row("T-OK1"), row("T-OK2")]);
  const run = await pipe.runPipeline({ trigger: "manual" });
  assert.equal(run.claimed, 2);
  assert.equal(run.built, 2);
  for (const id of ["T-OK1", "T-OK2"]) {
    const t = byId(id);
    assert.equal(t.status, "ready");
    assert.ok(t.specSiteUrl, "concept URL attached");
    assert.equal(t.contactInfo.verified, false, "contact is never marked verified");
    assert.equal(t.buildAttempts, 1);
  }
});

await check("a failing build is retried, then parked as build_failed with its reason", async () => {
  seed([row("T-BAD")]);
  const r1 = await pipe.runPipeline({ trigger: "manual", build: failingBuild });
  assert.equal(r1.failed, 1);
  assert.equal(byId("T-BAD").status, "queued", "first failure goes back in the queue");

  await pipe.runPipeline({ trigger: "manual", build: failingBuild });
  assert.equal(byId("T-BAD").status, "queued", "second failure still retries");

  const r3 = await pipe.runPipeline({ trigger: "manual", build: failingBuild });
  assert.equal(r3.gaveUp, 1);
  const t = byId("T-BAD");
  assert.equal(t.status, "build_failed");
  assert.equal(t.buildAttempts, 3);
  assert.match(t.lastBuildError, /simulated build failure/);
  assert.ok(t.failedAt);

  const r4 = await pipe.runPipeline({ trigger: "manual", build: failingBuild });
  assert.equal(r4.claimed, 0, "parked targets are not retried forever");
});

await check("a rep write made during a build is not overwritten by the run", async () => {
  seed([row("T-SLOW")]);
  const slowBuild = async (t) => {
    // a rep queues a new target while this build is in flight
    const current = db.readJson("targets.json", []);
    current.push(row("T-REP-WRITE"));
    db.writeJson("targets.json", current);
    await new Promise((resolve) => setTimeout(resolve, 50));
    return pipe.buildTarget(t);
  };
  await pipe.runPipeline({ trigger: "manual", build: slowBuild });
  assert.ok(byId("T-REP-WRITE"), "rep's row survived");
  assert.equal(byId("T-REP-WRITE").status, "queued", "new row waits for the next run, untouched");
  assert.equal(byId("T-SLOW").status, "ready");
});

await check("overlapping runs never claim the same target twice", async () => {
  seed([row("T-RACE")]);
  let builds = 0;
  const countingBuild = async (t) => {
    builds += 1;
    await new Promise((resolve) => setTimeout(resolve, 30));
    return pipe.buildTarget(t);
  };
  const [a, b] = await Promise.all([
    pipe.runPipeline({ trigger: "auto", build: countingBuild }),
    pipe.runPipeline({ trigger: "scheduled", build: countingBuild }),
  ]);
  assert.equal(builds, 1, "built exactly once");
  assert.equal(a.claimed + b.claimed, 1);
});

await check("build_failed rows are hidden from the rep queue but visible to the owner", async () => {
  const parked = row("T-PARK", { status: "build_failed", lastBuildError: "x", failedAt: new Date().toISOString() });
  assert.equal(pipe.queueView(parked, { admin: false }), null);
  assert.ok(pipe.queueView(parked, { admin: true }));
});

await check("a build abandoned by a crashed run is recovered, then parked after its attempts", async () => {
  const stale = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  seed([row("T-STALE", { status: "building", buildStartedAt: stale, buildAttempts: 1 })]);
  const run = await pipe.runPipeline({ trigger: "manual" });
  assert.equal(run.recovered, 1);
  assert.equal(byId("T-STALE").status, "ready", "requeued and then built in the same run");

  seed([row("T-STALE2", { status: "building", buildStartedAt: stale, buildAttempts: 3 })]);
  await pipe.runPipeline({ trigger: "manual" });
  assert.equal(byId("T-STALE2").status, "build_failed", "attempts already spent, so it parks");
});

await check("a rep's queued target is built automatically, without waiting for the nightly run", async () => {
  seed([row("T-AUTO")]);
  assert.equal(pipe.scheduleAutoBuild(), true, "auto-build scheduled");
  assert.equal(pipe.scheduleAutoBuild(), false, "a second submission joins the pending run");
  for (let i = 0; i < 50 && byId("T-AUTO").status !== "ready"; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.equal(byId("T-AUTO").status, "ready");
});

await check("status summarizes the queue for the owner", async () => {
  const s = pipe.pipelineStatus();
  assert.equal(typeof s.buildFailed, "number");
  assert.equal(typeof s.readyForReview, "number");
  assert.equal(s.maxBuildAttempts, 3);
  assert.equal(typeof s.autoBuild, "boolean");
});

fs.rmSync(scratch, { recursive: true, force: true });
console.log(`\n${passed} pipeline automation checks passed`);
