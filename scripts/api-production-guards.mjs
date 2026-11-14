#!/usr/bin/env node
/* Fresh-production boot regressions: no shared accounts are seeded, legacy
 * bootstrap identities fail closed until rotated, and demo stamps fail closed. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "server/data");
const names = ["applications.json", "staff.json", "targets.json", "codes.json", "sentinel.json", "orders.json", "deals.json",
  "sentinel_sites.json", "sentinel_scans.json", "sentinel_alerts.json", "sentinel_repairs.json", "sentinel_events.json"];
const backups = new Map(names.map((name) => {
  const file = path.join(dataDir, name);
  return [file, fs.existsSync(file) ? fs.readFileSync(file) : null];
}));

async function freePort() {
  const socket = net.createServer();
  await new Promise((resolve, reject) => socket.listen(0, "127.0.0.1", (err) => err ? reject(err) : resolve()));
  const port = socket.address().port;
  await new Promise((resolve) => socket.close(resolve));
  return port;
}

const port = await freePort();
const base = `http://127.0.0.1:${port}`;
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, "staff.json"), JSON.stringify({ accounts: [] }), { mode: 0o600 });
fs.writeFileSync(path.join(dataDir, "applications.json"), JSON.stringify([{
  id: "demo-seed-1", code: "FM-APP-DEMO01", name: "Demo Applicant", email: "demo@forge-mode.test",
  createdAt: new Date().toISOString(), status: "approved", source: "seed",
}]));
fs.writeFileSync(path.join(dataDir, "targets.json"), "[]");
fs.writeFileSync(path.join(dataDir, "codes.json"), "[]");

const child = spawn(process.execPath, [path.join(root, "server/index.mjs")], {
  cwd: root,
  env: {
    ...process.env,
    NODE_ENV: "production",
    PORT: String(port),
    FM_SERVER_SECRET: "production-guard-test-secret-with-more-than-32-chars",
    FM_PUBLIC_ORIGIN: "https://forgemodedevelopment.com",
    FM_CORS_ORIGINS: "https://jobs.example.test",
    FM_SKIP_DEMO_SEEDS: "true",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let logs = "";
child.stdout.setEncoding("utf8").on("data", (chunk) => { logs = (logs + chunk).slice(-8000); });
child.stderr.setEncoding("utf8").on("data", (chunk) => { logs = (logs + chunk).slice(-8000); });

async function waitForApi() {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Production API exited:\n${logs}`);
    try {
      const response = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(500) });
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Production API did not start:\n${logs}`);
}

async function getJson(url, init) {
  const response = await fetch(url, init);
  return { response, json: await response.json() };
}

try {
  await waitForApi();

  const allowedMain = await fetch(`${base}/api/health`, { headers: { origin: "https://forgemodedevelopment.com" } });
  assert.equal(allowedMain.headers.get("access-control-allow-origin"), "https://forgemodedevelopment.com");
  const allowedJobs = await fetch(`${base}/api/health`, { headers: { origin: "https://jobs.example.test" } });
  assert.equal(allowedJobs.headers.get("access-control-allow-origin"), "https://jobs.example.test");
  const deniedOrigin = await fetch(`${base}/api/health`, { headers: { origin: "https://attacker.example" } });
  assert.equal(deniedOrigin.headers.get("access-control-allow-origin"), null);
  const deniedPreflight = await fetch(`${base}/api/applications`, {
    method: "OPTIONS",
    headers: { origin: "https://attacker.example", "access-control-request-method": "POST", "access-control-request-headers": "content-type" },
  });
  assert.equal(deniedPreflight.headers.get("access-control-allow-origin"), null);
  console.log("Production CORS allowlist passed: main and configured jobs origins allowed; unknown origins receive no CORS grant.");

  const noDefaultAccount = await getJson(`${base}/api/login`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ user: "owner", pass: crypto.randomBytes(24).toString("base64url") }),
  });
  assert.equal(noDefaultAccount.response.status, 200);
  assert.equal(noDefaultAccount.json.ok, false);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dataDir, "staff.json"), "utf8")).accounts, []);

  const legacyPassword = crypto.randomBytes(24).toString("base64url");
  const legacySalt = crypto.randomBytes(16).toString("hex");
  const legacyHash = crypto.pbkdf2Sync(legacyPassword, legacySalt, 50000, 64, "sha512").toString("hex");
  fs.writeFileSync(path.join(dataDir, "staff.json"), JSON.stringify({ accounts: [{
    user: "owner", name: "Legacy Owner", role: "owner", salt: legacySalt, hash: legacyHash,
  }] }), { mode: 0o600 });
  const blockedLegacyLogin = await getJson(`${base}/api/login`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ user: "owner", pass: legacyPassword }),
  });
  assert.equal(blockedLegacyLogin.response.status, 503);
  assert.match(blockedLegacyLogin.json.error, /server-operator reset/i);

  const verify = await getJson(`${base}/api/applications/verify?code=FM-APP-DEMO01`);
  assert.equal(verify.response.status, 200);
  assert.equal(verify.json.valid, false);
  const savedApps = JSON.parse(fs.readFileSync(path.join(dataDir, "applications.json"), "utf8"));
  assert.equal(savedApps.some((app) => app.code === "FM-APP-DEMO01"), false);

  const seededTargets = JSON.parse(fs.readFileSync(path.join(dataDir, "targets.json"), "utf8"));
  assert.equal(seededTargets.length, 0, "production must not seed demo pipeline targets");
  const seededCodes = JSON.parse(fs.readFileSync(path.join(dataDir, "codes.json"), "utf8"));
  assert.equal(seededCodes.length, 0, "production must not silently seed demo discount codes");

  console.log("Production guard regressions passed: no default accounts are seeded; legacy bootstrap logins are blocked until rotated; demo application stamps, targets, and discounts stay unavailable.");
} catch (error) {
  console.error(`Production guard regression failed: ${error.stack || error}`);
  console.error(logs);
  process.exitCode = 1;
} finally {
  child.kill("SIGTERM");
  await Promise.race([
    new Promise((resolve) => child.once("exit", resolve)),
    new Promise((resolve) => setTimeout(resolve, 3_000)),
  ]);
  if (child.exitCode === null) child.kill("SIGKILL");
  for (const [file, content] of backups) {
    if (content === null) {
      try { fs.rmSync(file, { force: true }); } catch {}
    } else {
      fs.writeFileSync(file, content);
    }
  }
}
