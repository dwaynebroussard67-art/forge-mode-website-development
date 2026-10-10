#!/usr/bin/env node
/* Regression tests for the money-in guardrails:
 *   - mark-paid needs the exact amount that arrived
 *   - mark-paid needs a payment reference, and one reference settles one order
 *   - a paid order is only reported as paid to a caller who knows the order ID
 *     and its contact (the same check the customer's file unlock uses)
 *   - a sale is paid out only against the amount that arrived and a unique
 *     reference; commission is recomputed on that amount, never list price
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
const repAccount = (user, w9OnFile) => ({ user, name: user, role: "rep", salt, hash, createdAt: new Date().toISOString(), w9OnFile });
fs.writeFileSync(
  path.join(dataDir, "staff.json"),
  JSON.stringify({
    accounts: [
      { user: ownerUser, name: "Pay Guard Owner", role: "owner", salt, hash, createdAt: new Date().toISOString() },
      repAccount("rep-solo", true),
      repAccount("rep-a", true),
      repAccount("rep-b", true),
      repAccount("rep-nodoc", false),
    ],
  }),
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

/* Two self-logged sales at list price. Commission on each is what the rep was
 * shown before any money arrived. */
const saleSolo = { id: "S-SOLO-1", repId: "rep-solo", coRepId: null, targetId: "T1", business: "Solo Shop", amount: 249, kind: "template", pages: 3, monthlyTier: null, commissionBase: 62.25, commissionBonus: 0, commissionTotal: 62.25, commissionPool: 62.25, coCommissionTotal: null, closedAt: new Date().toISOString(), paidAt: null, notes: "" };
const saleTeam = { id: "S-TEAM-1", repId: "rep-a", coRepId: "rep-b", targetId: "T2", business: "Team Shop", amount: 329, kind: "template", pages: 4, monthlyTier: null, commissionBase: 74.03, commissionBonus: 0, commissionTotal: 74.03, commissionPool: 148.06, coCommissionTotal: 74.03, closedAt: new Date().toISOString(), paidAt: null, notes: "" };
const saleLink = { ...saleSolo, id: "S-LINK-1", business: "Linked Shop", amount: 149, commissionBase: 37.25, commissionTotal: 37.25, commissionPool: 37.25 };
const saleLinkTwo = { ...saleLink, id: "S-LINK-2", business: "Double Shop" };
const saleNoDoc = { ...saleSolo, id: "S-NODOC-1", repId: "rep-nodoc", business: "No Form Shop", amount: 149, commissionBase: 37.25, commissionTotal: 37.25, commissionPool: 37.25 };
fs.writeFileSync(path.join(dataDir, "sales.json"), JSON.stringify([saleSolo, saleTeam, saleLink, saleLinkTwo, saleNoDoc]));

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

  process.stdout.write("\nsale payout guardrails\n");

  await check("sale paid without a token is refused", async () => {
    const r = await post("/api/sales/S-SOLO-1/paid", { amountReceived: 200, reference: "SALE-1" });
    assert.equal(r.status, 401);
  });

  await check("sale paid above list price is refused", async () => {
    const r = await post("/api/sales/S-SOLO-1/paid", { amountReceived: 300, reference: "SALE-1" }, token);
    assert.equal(r.status, 400);
    assert.equal(r.body.error, "amount-invalid");
  });

  await check("sale paid with zero or missing amount is refused", async () => {
    const zero = await post("/api/sales/S-SOLO-1/paid", { amountReceived: 0, reference: "SALE-1" }, token);
    const none = await post("/api/sales/S-SOLO-1/paid", { reference: "SALE-1" }, token);
    assert.equal(zero.body.error, "amount-invalid");
    assert.equal(none.body.error, "amount-invalid");
  });

  await check("sale paid with no reference is refused", async () => {
    const r = await post("/api/sales/S-SOLO-1/paid", { amountReceived: 200, reference: "" }, token);
    assert.equal(r.body.error, "reference-required");
  });

  await check("a sale cannot reuse an order's payment reference", async () => {
    const r = await post("/api/sales/S-SOLO-1/paid", { amountReceived: 200, reference: "ca-0001" }, token);
    assert.equal(r.status, 409);
    assert.equal(r.body.error, "reference-already-used");
  });

  await check("discounted solo sale: commission is recomputed on the $200 received, not $249 list", async () => {
    const r = await post("/api/sales/S-SOLO-1/paid", { amountReceived: 200, reference: "SALE-SOLO-1" }, token);
    assert.equal(r.status, 200);
    assert.equal(r.body.sale.paidAt != null, true);
    assert.equal(r.body.sale.amountReceived, 200);
    assert.equal(r.body.sale.commissionTotal, 50);
    assert.equal(r.body.sale.projectedCommissionTotal, 62.25, "the list-price projection is kept for audit");
  });

  await check("a paid sale is idempotent and its commission does not move", async () => {
    const r = await post("/api/sales/S-SOLO-1/paid", { amountReceived: 150, reference: "SALE-SOLO-2" }, token);
    assert.equal(r.body.already, true);
    assert.equal(r.body.sale.commissionTotal, 50);
  });

  await check("team sale: both shares are recomputed on the $300 received", async () => {
    const r = await post("/api/sales/S-TEAM-1/paid", { amountReceived: 300, reference: "SALE-TEAM-1" }, token);
    assert.equal(r.status, 200);
    assert.equal(r.body.sale.commissionTotal, 67.5);
    assert.equal(r.body.sale.coCommissionTotal, 67.5);
    assert.equal(r.body.sale.commissionPool, 135);
  });

  process.stdout.write("\nW-9 payout gate\n");

  await check("a sale for a rep with no W-9 on file cannot be marked paid", async () => {
    const r = await post("/api/sales/S-NODOC-1/paid", { amountReceived: 149, reference: "NODOC-1" }, token);
    assert.equal(r.status, 409);
    assert.equal(r.body.error, "w9-missing");
    assert.deepEqual(r.body.users, ["rep-nodoc"]);
    const sales = await fetch(`${base}/api/sales`, { headers: { authorization: `Bearer ${token}` } }).then((x) => x.json());
    assert.equal(sales.find((x) => x.id === "S-NODOC-1").paidAt, null, "nothing may be recorded as paid");
  });

  await check("a rep cannot record a W-9 flag", async () => {
    const login2 = await post("/api/login", { user: "rep-solo", pass: password });
    const r = await post("/api/team/w9", { user: "rep-nodoc", onFile: true }, login2.body.token);
    assert.equal(r.status, 403);
    assert.equal(r.body.error, "owner-only");
  });

  await check("the owner records the W-9 and the public account shows only a flag", async () => {
    const r = await post("/api/team/w9", { user: "rep-nodoc", onFile: true }, token);
    assert.equal(r.status, 200);
    assert.equal(r.body.account.w9OnFile, true);
    assert.equal(r.body.account.tin, undefined);
    assert.equal(Object.prototype.hasOwnProperty.call(r.body.account, "hash"), false);
  });

  await check("after the W-9 is on file the same payout goes through", async () => {
    const r = await post("/api/sales/S-NODOC-1/paid", { amountReceived: 149, reference: "NODOC-1" }, token);
    assert.equal(r.status, 200);
    assert.equal(r.body.sale.commissionTotal, 37.25);
  });

  await check("W-9 flags are only for reps", async () => {
    const r = await post("/api/team/w9", { user: "payguardowner", onFile: true }, token);
    assert.equal(r.body.error, "not-a-rep");
  });

  await check("an unknown user cannot be given a W-9 flag", async () => {
    const r = await post("/api/team/w9", { user: "nobody", onFile: true }, token);
    assert.equal(r.status, 404);
  });

  process.stdout.write("\nlinking, reversals and refunds\n");

  await check("a sale cannot link to an unpaid order", async () => {
    const r = await post("/api/sales/S-LINK-1/paid", { amountReceived: 75, reference: "CA-0002", orderId: idC }, token);
    assert.equal(r.body.error, "order-not-paid");
  });

  await check("a sale link with the wrong reference is refused", async () => {
    const r = await post("/api/sales/S-LINK-1/paid", { amountReceived: 75, reference: "CA-9999", orderId: idB }, token);
    assert.equal(r.body.error, "reference-does-not-match-order");
  });

  await check("a sale link with the wrong amount is refused", async () => {
    const r = await post("/api/sales/S-LINK-1/paid", { amountReceived: 74, reference: "CA-0002", orderId: idB }, token);
    assert.equal(r.body.error, "amount-does-not-match-order");
  });

  await check("a valid link stores the order ID on the sale", async () => {
    const r = await post("/api/sales/S-LINK-1/paid", { amountReceived: 75, reference: "CA-0002", orderId: idB }, token);
    assert.equal(r.status, 200);
    assert.equal(r.body.sale.orderId, idB);
    assert.equal(r.body.sale.commissionTotal, 18.75);
  });

  await check("one order cannot back a second live sale", async () => {
    const r = await post("/api/sales/S-LINK-2/paid", { amountReceived: 75, reference: "CA-0002", orderId: idB }, token);
    assert.equal(r.status, 409);
    assert.equal(r.body.error, "order-already-linked");
  });

  await check("reversing a sale needs a known kind", async () => {
    const r = await post("/api/sales/S-SOLO-1/reverse", { kind: "oops", reference: "CB-1" }, token);
    assert.equal(r.body.error, "kind-invalid");
  });

  await check("a chargeback on a paid sale zeroes commission and records the clawback", async () => {
    const r = await post("/api/sales/S-SOLO-1/reverse", { kind: "chargeback", reference: "CB-1", note: "dispute" }, token);
    assert.equal(r.status, 200);
    assert.equal(r.body.sale.commissionTotal, 0);
    assert.equal(r.body.sale.clawbackAmount, 50, "the $50 already paid out must be recoverable");
    assert.equal(r.body.sale.reversedKind, "chargeback");
  });

  await check("reversing an already-reversed sale is idempotent", async () => {
    const r = await post("/api/sales/S-SOLO-1/reverse", { kind: "chargeback", reference: "CB-2" }, token);
    assert.equal(r.body.already, true);
  });

  await check("a reversal reference cannot be reused", async () => {
    const r = await post("/api/sales/S-LINK-2/reverse", { kind: "void", reference: "CB-1" }, token);
    assert.equal(r.status, 409);
    assert.equal(r.body.error, "reference-already-used");
  });

  await check("refunding an order reverses its linked sale and locks the order", async () => {
    const r = await post("/api/orders/refund", { id: idB, reference: "RF-1", note: "customer asked" }, token);
    assert.equal(r.status, 200);
    assert.equal(r.body.status, "refunded");
    assert.equal(r.body.salesReversed, 1);
    const lookup = await get(`/api/orders/lookup?id=${idB}&email=buyer-b@example.com`);
    assert.equal(lookup.body.status, "refunded");
    const sales = await fetch(`${base}/api/sales`, { headers: { authorization: `Bearer ${token}` } }).then((x) => x.json());
    const linked = sales.find((x) => x.id === "S-LINK-1");
    assert.equal(linked.commissionTotal, 0, "the refunded sale must drop out of payable totals");
    assert.equal(linked.clawbackAmount, 18.75);
  });

  await check("a refunded order cannot be marked paid again", async () => {
    const r = await post("/api/orders/mark-paid", { id: idB, amountReceived: 75, reference: "CA-0077" }, token);
    assert.equal(r.status, 409);
    assert.equal(r.body.error, "order-refunded");
  });

  await check("refunding an unpaid order is refused", async () => {
    const r = await post("/api/orders/refund", { id: idC, reference: "RF-2" }, token);
    assert.equal(r.body.error, "order-not-paid");
  });

  await check("a refund reference already used by a sale reversal is refused", async () => {
    const r = await post("/api/orders/refund", { id: idA, reference: "CB-1" }, token);
    assert.equal(r.status, 409);
    assert.equal(r.body.error, "reference-already-used");
    const lookup = await get(`/api/orders/lookup?id=${idA}&email=buyer-a@example.com`);
    assert.equal(lookup.body.status, "paid", "the refused refund must not change the order");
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
