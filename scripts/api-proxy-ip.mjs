/* Regression: behind a trusted proxy (FM_TRUST_PROXY=true) the rate limiter must
 * key on the address the proxy APPENDED to X-Forwarded-For (the rightmost entry).
 * The leftmost entry is client-supplied; keying on it lets one client take a
 * fresh login bucket per request. Runs against a real server process using a
 * temporary data directory, so the repo's server/data is never touched. */
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "fm-proxy-ip-"));

async function freePort() {
  const socket = net.createServer();
  await new Promise((resolve, reject) => socket.listen(0, "127.0.0.1", (err) => (err ? reject(err) : resolve())));
  const { port } = socket.address();
  await new Promise((resolve) => socket.close(resolve));
  return port;
}

const port = await freePort();
const base = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, [path.join(root, "server/index.mjs")], {
  cwd: root,
  env: {
    ...process.env,
    NODE_ENV: "test",
    PORT: String(port),
    FM_SERVER_SECRET: "api-proxy-ip-test-secret-32-characters-minimum",
    FM_SKIP_DEMO_SEEDS: "true",
    FM_TRUST_PROXY: "true",
    FM_DATA_DIR: dataDir,
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let logs = "";
child.stdout.setEncoding("utf8").on("data", (chunk) => { logs = (logs + chunk).slice(-4000); });
child.stderr.setEncoding("utf8").on("data", (chunk) => { logs = (logs + chunk).slice(-4000); });

async function waitForApi() {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`API exited during startup:\n${logs}`);
    try {
      const r = await fetch(`${base}/api/health`);
      if (r.ok) return;
    } catch {
      /* not listening yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`API did not become healthy:\n${logs}`);
}

// Wrong credentials on purpose: every attempt still consumes the login bucket.
async function attempt(forwardedFor) {
  const r = await fetch(`${base}/api/login`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": forwardedFor },
    body: JSON.stringify({ user: "nobody", pass: "wrong-password" }),
  });
  return r.status;
}

let failures = 0;
const check = (label, ok, detail = "") => {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? `  (${detail})` : ""}`);
};

try {
  await waitForApi();
  const client = "203.0.113.7"; // what the trusted proxy appends for this client
  const LIMIT = 10; // /api/login allows 10 attempts per 15 minutes per address

  const statuses = [];
  for (let i = 1; i <= LIMIT; i++) statuses.push(await attempt(`spoofed-${i}, ${client}`));
  check(`first ${LIMIT} attempts pass while the leftmost entry rotates`, statuses.every((s) => s === 200), statuses.join(","));

  const eleventh = await attempt(`spoofed-${LIMIT + 1}, ${client}`);
  check("attempt 11 from the same appended address is rate-limited", eleventh === 429, `status ${eleventh}`);

  const other = await attempt(`spoofed-x, 198.51.100.9`);
  check("a different appended address has its own bucket", other === 200, `status ${other}`);
} catch (err) {
  failures++;
  console.log(`FAIL  ${err.message}`);
} finally {
  child.kill("SIGTERM");
  fs.rmSync(dataDir, { recursive: true, force: true });
}

if (failures) {
  console.log(`\n${failures} proxy-IP check(s) failed.`);
  process.exit(1);
}
console.log("\nProxy client-IP checks passed: the rate limiter keys on the proxy-appended address.");
