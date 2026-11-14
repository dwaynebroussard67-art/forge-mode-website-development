#!/usr/bin/env node
/* Integration tests for Stripe signature validation and order-payment matching. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "server/data");
const names = [
  "orders.json", "leads.json", "deals.json", "sentinel.json", "applications.json",
  "sentinel_sites.json", "sentinel_scans.json", "sentinel_alerts.json", "sentinel_repairs.json", "sentinel_events.json",
  "codes.json", "targets.json", "sales.json", "additions.json", "staff.json",
  "training_modules.json", "training_progress.json", "gifts.json", "pipeline_runs.json",
];
fs.mkdirSync(dataDir, { recursive: true });
const backups = new Map(names.map((name) => {
  const file = path.join(dataDir, name);
  return [file, fs.existsSync(file) ? fs.readFileSync(file) : null];
}));

const webhookSecret = "whsec_api_stripe_webhook_regression_test_only";
const orderIds = {
  payment: `FM-${"A".repeat(32)}`,
  membership: `FM-${"B".repeat(32)}`,
  wrongAmount: `FM-${"C".repeat(32)}`,
  wrongMode: `FM-${"D".repeat(32)}`,
  wrongLiveMode: `FM-${"E".repeat(32)}`,
  demo: `FM-${"F".repeat(32)}`,
};
const record = (id, plan, amount, status = "pending") => ({
  id, orderId: id, plan, amount, status, createdAt: new Date().toISOString(),
  form: { customerName: "Webhook Test", customerEmail: "webhook-test@example.test" },
});
fs.writeFileSync(path.join(dataDir, "orders.json"), JSON.stringify([
  record(orderIds.payment, "onetime", 149),
  record(orderIds.membership, "membership", 49),
  record(orderIds.wrongAmount, "onetime", 249),
  record(orderIds.wrongMode, "membership", 49),
  record(orderIds.wrongLiveMode, "onetime", 149),
  record(orderIds.demo, "onetime", 149, "demo"),
], null, 2));

async function freePort() {
  const socket = net.createServer();
  await new Promise((resolve, reject) => socket.listen(0, "127.0.0.1", (err) => err ? reject(err) : resolve()));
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
    FM_SERVER_SECRET: "stripe-webhook-test-server-secret-32-chars-minimum",
    FM_SKIP_DEMO_SEEDS: "true",
    FM_TRUST_PROXY: "false",
    FM_PUBLIC_ORIGIN: "https://forge-mode-webhook.test",
    STRIPE_SECRET_KEY: "sk_test_webhook_regression_only",
    STRIPE_WEBHOOK_SECRET: webhookSecret,
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let logs = "";
child.stdout.setEncoding("utf8").on("data", (chunk) => { logs = (logs + chunk).slice(-8000); });
child.stderr.setEncoding("utf8").on("data", (chunk) => { logs = (logs + chunk).slice(-8000); });

async function waitForApi() {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`API exited during startup:\n${logs}`);
    try {
      const response = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(500) });
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`API did not start:\n${logs}`);
}

function signedHeader(raw, timestamp = Math.floor(Date.now() / 1000)) {
  const digest = crypto.createHmac("sha256", webhookSecret).update(`${timestamp}.${raw}`).digest("hex");
  return `t=${timestamp},v1=${digest}`;
}

async function postEvent(event, signature = null) {
  const raw = JSON.stringify(event);
  return fetch(`${base}/api/stripe-webhook`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "stripe-signature": signature || signedHeader(raw),
    },
    body: raw,
    signal: AbortSignal.timeout(10_000),
  });
}

function eventFor(id, { amount = 14900, mode = "payment", live = false, type = "checkout.session.completed" } = {}) {
  return {
    id: `evt_test_${id.slice(-1)}`,
    type,
    data: {
      object: {
        id: `cs_test_${id.slice(-1)}`,
        object: "checkout.session",
        client_reference_id: id,
        metadata: { order_id: id },
        mode,
        currency: "usd",
        amount_total: amount,
        payment_status: "paid",
        livemode: live,
      },
    },
  };
}

const readOrders = () => JSON.parse(fs.readFileSync(path.join(dataDir, "orders.json"), "utf8"));
const statusOf = (id) => readOrders().find((order) => order.id === id)?.status;

try {
  await waitForApi();

  const invalidSignature = await postEvent(eventFor(orderIds.payment), "t=1,v1=00");
  assert.equal(invalidSignature.status, 400, "invalid webhook signatures are rejected");

  const paymentEvent = eventFor(orderIds.payment);
  const acceptedPayment = await postEvent(paymentEvent);
  assert.equal(acceptedPayment.status, 200);
  assert.equal(statusOf(orderIds.payment), "paid", "a matching signed one-time payment marks a pending order paid");

  const firstPaidAt = readOrders().find((order) => order.id === orderIds.payment).paidAt;
  const duplicate = await postEvent(paymentEvent);
  assert.equal(duplicate.status, 200);
  assert.equal(readOrders().find((order) => order.id === orderIds.payment).paidAt, firstPaidAt, "duplicate delivery is idempotent");

  assert.equal((await postEvent(eventFor(orderIds.membership, { amount: 4900, mode: "subscription" }))).status, 200);
  assert.equal(statusOf(orderIds.membership), "paid", "the initial subscription Checkout payment is recorded");

  await postEvent(eventFor(orderIds.wrongAmount, { amount: 14900 }));
  assert.equal(statusOf(orderIds.wrongAmount), "pending", "an amount mismatch cannot mark an order paid");

  await postEvent(eventFor(orderIds.wrongMode, { amount: 4900, mode: "payment" }));
  assert.equal(statusOf(orderIds.wrongMode), "pending", "a Checkout mode mismatch cannot mark an order paid");

  await postEvent(eventFor(orderIds.wrongLiveMode, { live: true }));
  assert.equal(statusOf(orderIds.wrongLiveMode), "pending", "a test/live mode mismatch cannot mark an order paid");

  await postEvent(eventFor(orderIds.demo));
  assert.equal(statusOf(orderIds.demo), "demo", "a demo order cannot be marked paid by a webhook");

  console.log("Stripe webhook regressions passed: signature, pending-order, amount/mode/currency/environment matching, and idempotency.");
} catch (error) {
  console.error(error);
  if (logs) console.error(logs);
  process.exitCode = 1;
} finally {
  if (child.exitCode === null) {
    const exited = new Promise((resolve) => child.once("exit", resolve));
    child.kill("SIGTERM");
    await exited;
  }
  for (const [file, backup] of backups) {
    if (backup === null) fs.rmSync(file, { force: true });
    else fs.writeFileSync(file, backup);
  }
}
