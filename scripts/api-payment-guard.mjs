#!/usr/bin/env node
/* Regression tests for the money-in guardrails:
 *   - mark-paid needs the exact amount that arrived
 *   - mark-paid needs a payment reference, and one reference settles one order
 *   - a paid order is only reported as paid to a caller who knows the order ID
 *     and its contact (the same check the customer's file unlock uses)
 *
 * Runs its own API process against a throwaway data directory, so it never
 * touches server/data. Usage: npm run test:api-payment */
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "fm-pay-guard-"));

const freePort = () =>
  new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });

const port = await freePort();
const base = `http://127.0.0.1:${port}`;

/* Seed a throwaway owner and three pending orders. */
const salt = crypto.randomBytes(16).toString("hex");
const password = "pay-guard-test-password";
const hash = crypto.pbkdf2Sync(password, salt, 50000, 64, "sha512").toString("hex");
const ownerUser = "payguardowner";
fs.writeFileSync(
  path.join(dataDir, "staff.json"),
  JSON.stringify({ accounts: [{ user: ownerUser, name: "Pay Guard Owner", role: "owner", salt, hash, createdAt: new Date().toISOString() }] }),
);
const hex = () => crypto.randomBytes(16).toString("hex").toUpperCase();
const idA = `FM-${hex()}`;
const idB = `FM-${hex()}`;
const idC = `FM-${hex()}`;
const mkOrder = (id, amount, email, phone) => ({
  id, orderId: id, kind: "customer", templateId: "t", templateName: "T", pages: 3, plan: "onetime",
  amount, buildAmount: amount, features: [], status: "pending", createdAt: new Date().toISOString(),
  form: { customerName: "Buyer", customerEmail: email, customerPhone: phone, businessName: "Test Shop" },
});
fs.writeFileSync(
  path.join(dataDir, "orders.json"),
  JSON.stringify([
    mkOrder(idA, 150, "buyer-a@example.com", "(337) 555-0101"),
    mkOrder(idB, 75, "buyer-b@example.com", "(337) 555-0102"),
    mkOrder(idC, 75, "buyer-c@example.com", "(337) 555-0103"),
  ]),
);

const env = {
  ...process.env,
  FM_DATA_DIR: dataDir,
  PORT: String(port),
  FM_SKIP_DEMO_SEEDS: "true",
  NODE_ENV: "test",
  FM_SERVER_SECRET: process.env.FM_SERVER_SECRET || "pay-guard-test-secret-not-for-production",
};
const child = spawn(process.execPath, [path.join(root, "server/index.mjs")], { cwd: root, env, stdio: ["ignore", "pipe", "pipe"] });
let childLog = "";
child.stdout.on("data", (d) => (childLog += d));
child.stderr.on("data", (d) => (childLog += d));

const cleanup = () => {
  if (!child.killed) child.kill("SIGTERM");
  fs.rmSync(dataDir, { recursive: true, force: true });
};

async function waitForHealth() {
  for (let i = 0; i < 150; i++) {
    try {
      const r = await fetch(`${base}/api/health`);
      if (r.ok) return;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`API did not start:\n${childLog}`);
}

let passed = 0;
const failures = [];
async function check(name, fn) {
  try {
    await fn();
    passed += 1;
    process.stdout.write(`  ✓ ${name}\n`);
  } catch (err) {
    failures.push(`${name} — ${err.message}`);
    process.stdout.write(`  ✗ ${name} — ${err.message}\n`);
  }
}

const post = async (p, body, token) => {
  const r = await fetch(`${base}${p}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const get = async (p) => {
  const r = await fetch(`${base}${p}`);
  return { status: r.status, body: await r.json().catch(() => ({})) };
};

try {
  await waitForHealth();
  const login = await post("/api/login", { user: ownerUser, pass: password });
  assert.equal(login.body.ok, true, "owner login must succeed for the test");
  const token = login.body.token;

  process.stdout.write("\nmoney-in guardrails\n");

  await check("mark-paid without a token is refused", async () => {
    const r = await post("/api/orders/mark-paid", { id: idA, amountReceived: 150, reference: "CA-0001" });
    assert.equal(r.status, 401);
  });

  await check("a partial payment is refused and records nothing", async () => {
    const r = await post("/api/orders/mark-paid", { id: idA, amountReceived: 100, reference: "CA-0001" }, token);
    assert.equal(r.status, 400);
    assert.equal(r.body.error, "amount-mismatch");
    const lookup = await get(`/api/orders/lookup?id=${idA}&email=buyer-a@example.com`);
    assert.equal(lookup.body.status, "pending", "a short payment must not release the order");
  });

  await check("a missing amount is refused", async () => {
    const r = await post("/api/orders/mark-paid", { id: idA, reference: "CA-0001" }, token);
    assert.equal(r.body.error, "amount-mismatch");
  });

  await check("a payment with no reference is refused", async () => {
    const r = await post("/api/orders/mark-paid", { id: idA, amountReceived: 150, reference: "" }, token);
    assert.equal(r.body.error, "reference-required");
  });

  await check("exact amount + reference marks the order paid and stores both", async () => {
    const r = await post("/api/orders/mark-paid", { id: idA, amountReceived: 150, reference: "CA-0001" }, token);
    assert.equal(r.status, 200);
    assert.equal(r.body.ok, true);
    const lookup = await get(`/api/orders/lookup?id=${idA}&email=buyer-a@example.com`);
    assert.equal(lookup.body.status, "paid");
  });

  await check("one payment reference cannot settle a second order", async () => {
    const r = await post("/api/orders/mark-paid", { id: idB, amountReceived: 75, reference: "ca-0001" }, token);
    assert.equal(r.status, 409);
    assert.equal(r.body.error, "reference-already-used");
    const lookup = await get(`/api/orders/lookup?id=${idB}&email=buyer-b@example.com`);
    assert.equal(lookup.body.status, "pending", "the reused reference must not release order B");
  });

  await check("a fresh reference on the second order works", async () => {
    const r = await post("/api/orders/mark-paid", { id: idB, amountReceived: 75, reference: "CA-0002" }, token);
    assert.equal(r.body.ok, true);
  });

  await check("marking an already-paid order is idempotent", async () => {
    const r = await post("/api/orders/mark-paid", { id: idA, amountReceived: 150, reference: "CA-0009" }, token);
    assert.equal(r.body.already, true);
  });

  await check("an unpaid order stays locked for a caller with the wrong contact", async () => {
    const r = await get(`/api/orders/lookup?id=${idC}&email=someone-else@example.com`);
    assert.equal(r.status, 404);
  });

  await check("an unpaid order reports pending to its own customer", async () => {
    const r = await get(`/api/orders/lookup?id=${idC}&email=buyer-c@example.com`);
    assert.equal(r.body.status, "pending");
  });
} catch (err) {
  failures.push(`harness — ${err.message}`);
} finally {
  cleanup();
}

process.stdout.write(`\n${passed} passed, ${failures.length} failed\n`);
if (failures.length) {
  process.stdout.write(`FAILED:\n  - ${failures.join("\n  - ")}\n`);
  process.exit(1);
}
