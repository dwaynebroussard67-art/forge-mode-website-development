#!/usr/bin/env node
/* Integration regressions for API auth, privacy, pricing, and request boundaries.
 * This starts an isolated local server and restores every data file it touches.
 */
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "server/data");
const dataNames = [
  "orders.json", "leads.json", "deals.json", "sentinel.json", "applications.json",
  "codes.json", "targets.json", "sales.json", "additions.json", "staff.json",
  "training_modules.json", "training_progress.json", "gifts.json", "pipeline_runs.json",
];
const backups = new Map(dataNames.map((name) => {
  const file = path.join(dataDir, name);
  return [file, fs.existsSync(file) ? fs.readFileSync(file) : null];
}));

async function freePort() {
  const socket = net.createServer();
  await new Promise((resolve, reject) => socket.listen(0, "127.0.0.1", (err) => err ? reject(err) : resolve()));
  const { port } = socket.address();
  await new Promise((resolve) => socket.close(resolve));
  return port;
}

const port = await freePort();
const base = `http://127.0.0.1:${port}`;
const env = {
  ...process.env,
  NODE_ENV: "test",
  PORT: String(port),
  FM_SERVER_SECRET: "api-security-test-secret-32-characters-minimum",
  FM_SKIP_DEMO_SEEDS: "true",
  FM_TRUST_PROXY: "false",
};
for (const key of ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "FM_PUBLIC_ORIGIN", "FM_MODEL_URL"]) delete env[key];

// Isolated random credentials: tests never embed or rely on a shared login.
const ownerPassword = crypto.randomBytes(24).toString("base64url");
const repPassword = crypto.randomBytes(24).toString("base64url");
const fixtureAccount = (user, role, password) => {
  const salt = crypto.randomBytes(16).toString("hex");
  return {
    user, name: user === "owner" ? "Test Owner" : "Test Rep", role, salt,
    hash: crypto.pbkdf2Sync(password, salt, 50000, 64, "sha512").toString("hex"),
    tokenVersion: 0, passwordChangedAt: new Date().toISOString(),
  };
};
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, "staff.json"), JSON.stringify({ accounts: [
  fixtureAccount("owner", "owner", ownerPassword),
  fixtureAccount("rep", "rep", repPassword),
] }, null, 2), { mode: 0o600 });

const child = spawn(process.execPath, [path.join(root, "server/index.mjs")], {
  cwd: root,
  env,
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
      const res = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(500) });
      if (res.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`API did not start:\n${logs}`);
}

async function request(route, { method = "GET", token, body, rawBody, headers = {} } = {}) {
  const response = await fetch(`${base}${route}`, {
    method,
    headers: {
      ...(body !== undefined || rawBody !== undefined ? { "content-type": "application/json" } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    ...(rawBody !== undefined ? { body: rawBody } : {}),
    signal: AbortSignal.timeout(20_000),
  });
  const text = await response.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  return { response, json };
}

async function login(user, pass) {
  const { response, json } = await request("/api/login", { method: "POST", body: { user, pass } });
  assert.equal(response.status, 200, `login ${user} status: ${JSON.stringify(json)}`);
  assert.equal(json.ok, true, `login ${user} result: ${JSON.stringify(json)}`);
  return json.token;
}

function recordCheck(label) { console.log(`  ✓ ${label}`); }

try {
  await waitForApi();
  console.log("API security regressions:");

  const health = await request("/api/health");
  assert.equal(health.json.ok, true);
  recordCheck("health endpoint is available");

  const malformed = await request("/api/login", { method: "POST", rawBody: "{" });
  assert.equal(malformed.response.status, 400);
  assert.equal(malformed.json.error, "invalid-json");
  const nonObject = await request("/api/login", { method: "POST", rawBody: "null" });
  assert.equal(nonObject.response.status, 400);
  recordCheck("malformed and non-object JSON fail closed with 400");

  const tooLarge = await request("/api/sentinel/heal", { method: "POST", rawBody: JSON.stringify({ html: "x".repeat(2 * 1024 * 1024) }) });
  assert.equal(tooLarge.response.status, 413);
  recordCheck("oversized request bodies are rejected");

  const blockedLoopback = await request("/api/sentinel/scan", { method: "POST", body: { url: "http://127.0.0.1/" } });
  assert.equal(blockedLoopback.response.status, 400);
  assert.match(blockedLoopback.json.error, /private-address-blocked/);
  const blockedMetadata = await request("/api/sentinel/scan", { method: "POST", body: { url: "http://169.254.169.254/latest/meta-data/" } });
  assert.equal(blockedMetadata.response.status, 400);
  recordCheck("Sentinel blocks loopback and cloud-metadata addresses before fetching");

  const forgedManifest = {
    version: "1",
    siteId: "XSS-TEST",
    createdAt: new Date().toISOString(),
    chainRoot: "a".repeat(24),
    generator: { engine: "test", model: "test", promptHash: "b".repeat(24), briefHash: "c".repeat(24), themeId: "test" },
    intent: {
      businessName: "<script>alert(1)</script>",
      industry: "Test",
      tagline: `\"><script>alert(2)</script>`,
      vibe: "test",
      briefFingerprint: "test",
      servicesCount: 0,
    },
    sections: [], images: [], heals: [],
  };
  const healed = await request("/api/sentinel/heal", {
    method: "POST",
    body: { html: "<!doctype html><html><head></head><body><h1>Test</h1><img src=\"https://example.test/\"></body></html>", manifest: forgedManifest },
  });
  assert.equal(healed.response.status, 200, JSON.stringify(healed.json));
  assert.doesNotMatch(healed.json.patchedHtml, /<title><script>alert\(1\)<\/script>/i);
  assert.doesNotMatch(healed.json.patchedHtml, /content="\"><script>alert\(2\)/i);
  recordCheck("Sentinel healing escapes untrusted manifest title and description text");

  const ownerToken = await login("owner", ownerPassword);
  const repToken = await login("rep", repPassword);

  const temporaryPassword = crypto.randomBytes(24).toString("base64url");
  const createdAccount = await request("/api/team", {
    method: "POST", token: ownerToken,
    body: { user: "security-trainee", name: "Security Test Trainee", role: "trainee", pass: temporaryPassword },
  });
  assert.equal(createdAccount.response.status, 200, JSON.stringify(createdAccount.json));
  assert.equal(createdAccount.json.credentials.pass, temporaryPassword);
  const firstLogin = await request("/api/login", {
    method: "POST", body: { user: "SECURITY-TRAINEE", pass: temporaryPassword },
  });
  assert.equal(firstLogin.json.ok, true);
  assert.equal(firstLogin.json.mustChangePassword, true);
  const restrictedBeforeChange = await request("/api/training/state", { token: firstLogin.json.token });
  assert.equal(restrictedBeforeChange.response.status, 428);
  const privatePassword = crypto.randomBytes(24).toString("base64url");
  const firstPasswordChange = await request("/api/change-password", {
    method: "POST", token: firstLogin.json.token, body: { current: "", next: privatePassword },
  });
  assert.equal(firstPasswordChange.json.ok, true);
  assert.equal(firstPasswordChange.json.mustChangePassword, false);
  const invalidTemporarySession = await request("/api/me", { token: firstLogin.json.token });
  assert.equal(invalidTemporarySession.response.status, 401);
  const trainingAfterChange = await request("/api/training/state", { token: firstPasswordChange.json.token });
  assert.equal(trainingAfterChange.response.status, 200);
  const resetPassword = crypto.randomBytes(24).toString("base64url");
  const staffReset = await request("/api/change-password", {
    method: "POST", token: ownerToken,
    body: { user: "security-trainee", current: "", next: resetPassword },
  });
  assert.equal(staffReset.json.ok, true);
  const revokedStaffSession = await request("/api/me", { token: firstPasswordChange.json.token });
  assert.equal(revokedStaffSession.response.status, 401);
  const resetLogin = await request("/api/login", {
    method: "POST", body: { user: "security-trainee", pass: resetPassword },
  });
  assert.equal(resetLogin.json.ok, true);
  assert.equal(resetLogin.json.mustChangePassword, true);
  const resetRestriction = await request("/api/training/state", { token: resetLogin.json.token });
  assert.equal(resetRestriction.response.status, 428);
  recordCheck("owner-created accounts get forced first-login changes, and owner resets revoke sessions and issue temporary credentials");

  for (const route of ["/api/orders", "/api/leads", "/api/codes", "/api/sentinel/history-full"]) {
    const { response } = await request(route, { token: repToken });
    assert.equal(response.status, 403, `${route} must be admin-only`);
  }
  const noToken = await request("/api/orders");
  assert.equal(noToken.response.status, 401);
  recordCheck("sensitive collections reject unauthenticated and rep-tier access");

  const privateHistory = [{ at: new Date().toISOString(), siteId: "history-test", url: "https://private.example.test", checks: [{ id: "private-check" }], score: 90, failures: 0, warnings: 1, summary: "test" }];
  fs.writeFileSync(path.join(dataDir, "sentinel.json"), JSON.stringify(privateHistory));
  const repHistory = await request("/api/sentinel/history", { token: repToken });
  assert.equal(repHistory.response.status, 200);
  assert.equal("url" in repHistory.json[0], false);
  assert.equal("checks" in repHistory.json[0], false);
  const adminHistory = await request("/api/sentinel/history", { token: ownerToken });
  assert.equal(adminHistory.json[0].url, privateHistory[0].url);
  recordCheck("full Sentinel history is admin-only; other viewers get a summary projection");

  const repDealBad = await request("/api/deals", {
    method: "POST", token: repToken,
    body: { id: "REP-FORGED-PRICE", kind: "template", pages: 3, amount: 1, business: "Price Test", status: "paid" },
  });
  assert.equal(repDealBad.response.status, 400);
  assert.equal(repDealBad.json.error, "template-price-mismatch");
  const repDeal = await request("/api/deals", {
    method: "POST", token: repToken,
    body: { id: "REP-TEST-DEAL", kind: "template", pages: 3, amount: 249, business: "Rep Test Deal", status: "paid", monthlyTier: 4 },
  });
  assert.equal(repDeal.response.status, 200, JSON.stringify(repDeal.json));
  assert.equal(repDeal.json.deal.status, "pending", "a rep cannot mark a deal paid");
  assert.equal(repDeal.json.deal.monthlyTier, null, "an unoffered monthly tier cannot be claimed");
  assert.equal(repDeal.json.deal.commissionBonus, 0, "an unoffered monthly tier cannot earn a bonus");
  const ownerDeal = await request("/api/deals", {
    method: "POST", token: ownerToken,
    body: { id: "OWNER-TEST-DEAL", kind: "custom", amount: 500, business: "Owner Test Deal", rep: "Owner", status: "paid" },
  });
  assert.equal(ownerDeal.response.status, 200, JSON.stringify(ownerDeal.json));
  const repDeals = await request("/api/deals", { token: repToken });
  assert.deepEqual(repDeals.json.map((deal) => deal.id), ["REP-TEST-DEAL"]);
  const ownerDeals = await request("/api/deals", { token: ownerToken });
  assert.equal(ownerDeals.json.length, 2);
  recordCheck("deals are rep-scoped, template prices are catalog-validated, and only admins can mark paid");

  fs.writeFileSync(path.join(dataDir, "targets.json"), JSON.stringify([
    { id: "T-TEST-PRICE", repId: "rep", businessName: "Test Target", status: "ready", source: "auto", contactInfo: { owner: "", phone: "555-0101", email: "", address: "", verified: true } },
    { id: "T-DEMO-ONLY", repId: "rep", businessName: "Demo Target", status: "ready", source: "demo" },
  ]));
  fs.writeFileSync(path.join(dataDir, "sales.json"), "[]");
  const forgedSale = await request("/api/sales", {
    method: "POST", token: repToken,
    body: { targetId: "T-TEST-PRICE", kind: "template", pages: 3, amount: 1 },
  });
  assert.equal(forgedSale.response.status, 400);
  assert.equal(forgedSale.json.error, "template-price-mismatch");
  const verifiedContactPacket = await request("/api/targets/T-TEST-PRICE/packet", { method: "POST", token: repToken });
  assert.equal(verifiedContactPacket.response.status, 200);
  assert.equal(verifiedContactPacket.json.target.contactInfo.verified, false, "legacy truthy flags do not certify rep-supplied contacts");
  const validSale = await request("/api/sales", {
    method: "POST", token: repToken,
    body: { targetId: "T-TEST-PRICE", kind: "template", pages: 3, amount: 249, monthlyTier: 4 },
  });
  assert.equal(validSale.response.status, 200, JSON.stringify(validSale.json));
  assert.equal(validSale.json.sale.monthlyTier, null, "tier labels are ignored for unoffered monthly products");
  assert.equal(validSale.json.sale.commissionBonus, 0);
  assert.equal(validSale.json.sale.commissionTotal, 62.25);
  const addOn = await request("/api/additions", {
    method: "POST", token: repToken,
    body: { saleId: validSale.json.sale.id, type: "page", description: "One added page", price: 1 },
  });
  assert.equal(addOn.response.status, 200, JSON.stringify(addOn.json));
  assert.equal(addOn.json.addition.price, 75, "addition price is server-owned");
  const demoPacket = await request("/api/targets/T-DEMO-ONLY/packet", { method: "POST", token: repToken });
  assert.equal(demoPacket.response.status, 403);
  assert.equal(demoPacket.json.error, "demo-target-not-contactable");
  const demoSale = await request("/api/sales", {
    method: "POST", token: repToken,
    body: { targetId: "T-DEMO-ONLY", kind: "template", pages: 3, amount: 249 },
  });
  assert.equal(demoSale.response.status, 403);
  assert.equal(demoSale.json.error, "demo-target-not-contactable");
  const newTarget = await request("/api/targets", {
    method: "POST", token: repToken,
    body: { entries: [{ businessName: "Unverified Example" }] },
  });
  assert.equal(newTarget.response.status, 200, JSON.stringify(newTarget.json));
  const targetRows = JSON.parse(fs.readFileSync(path.join(dataDir, "targets.json"), "utf8"));
  const unverifiedTarget = targetRows.find((target) => target.businessName === "Unverified Example");
  assert.ok(unverifiedTarget);
  assert.equal(unverifiedTarget.privatelyOwned, false);
  assert.equal(unverifiedTarget.established, false);
  assert.equal(unverifiedTarget.weakWebPresence, false);
  recordCheck("demo targets cannot produce contact packets or sales; qualification assertions default to unverified");
  recordCheck("sales and additions use catalog prices and server-calculated commissions");
  recordCheck("client-supplied tier 3/4 monthly labels cannot create an unavailable $50 commission bonus");

  const testOrderId = "FM-1234567890ABCDEF1234567890ABCDEF";
  const invalidOrderId = await request("/api/checkout", {
    method: "POST",
    body: { orderId: "FM-INVALID001", plan: "onetime", pages: 1, form: { customerName: "Test", customerEmail: "test@example.test" } },
  });
  assert.equal(invalidOrderId.response.status, 400);
  assert.equal(invalidOrderId.json.error, "invalid-order-id");
  const invalidCheckout = await request("/api/checkout", {
    method: "POST",
    body: { orderId: testOrderId, plan: "membership", pages: 1, discountCode: "WELCOME10", form: { customerName: "Test", customerEmail: "test@example.test" } },
  });
  assert.equal(invalidCheckout.response.status, 503);
  assert.equal(invalidCheckout.json.error, "membership-not-available");
  recordCheck("recurring membership checkout stays closed until fulfillment, renewal, and cancellation handling are ready");
  const unreadyFeatureCheckout = await request("/api/checkout", {
    method: "POST",
    body: {
      id: testOrderId, orderId: testOrderId, plan: "onetime", pages: 3,
      features: [{ id: "sticky-cta", name: "Beta preview", price: 0 }],
      form: { customerName: "Security Test Customer", customerEmail: "security-test@example.test" },
    },
  });
  assert.equal(unreadyFeatureCheckout.response.status, 400);
  assert.equal(unreadyFeatureCheckout.json.error, "feature-not-orderable:sticky-cta");
  const checkout = await request("/api/checkout", {
    method: "POST",
    body: {
      id: testOrderId, orderId: testOrderId, plan: "onetime", pages: 3,
      amount: 1, buildAmount: 1, discountCode: "WELCOME10",
      features: [{ id: "social-share", name: "Client renamed", price: 999 }],
      form: { customerName: "Security Test Customer", customerEmail: "security-test@example.test", businessName: "Security Test", email: "public-business@example.test", phone: "3375550100" },
    },
  });
  assert.equal(checkout.response.status, 200, JSON.stringify(checkout.json));
  assert.equal(checkout.json.url, null, "Stripe should be disabled in the test process");
  const ownerOrders = await request("/api/orders", { token: ownerToken });
  const savedOrder = ownerOrders.json.find((order) => order.id === testOrderId);
  assert.ok(savedOrder);
  assert.equal(savedOrder.buildAmount, 249);
  assert.equal(savedOrder.featureAddOns, 0, "server pricing overrides the client's feature price");
  assert.equal(savedOrder.amount, 224);
  const duplicateCheckout = await request("/api/checkout", {
    method: "POST", body: { id: testOrderId, orderId: testOrderId, plan: "onetime", pages: 3, form: { customerName: "Test", customerEmail: "security-test@example.test" } },
  });
  assert.equal(duplicateCheckout.response.status, 409);
  const lookup = await request(`/api/orders/lookup?id=${testOrderId}&email=security-test%40example.test`);
  assert.equal(lookup.response.status, 200);
  assert.equal("email" in lookup.json, false);
  assert.equal("form" in lookup.json, false);
  const wrongLookup = await request(`/api/orders/lookup?id=${testOrderId}&email=wrong%40example.test`);
  assert.equal(wrongLookup.response.status, 404);
  const publicBusinessEmail = await request(`/api/orders/lookup?id=${testOrderId}&email=public-business%40example.test`);
  assert.equal(publicBusinessEmail.response.status, 404, "public business email must not authenticate an order lookup");
  const publicBusinessPhone = await request(`/api/orders/lookup?id=${testOrderId}&phone=3375550100`);
  assert.equal(publicBusinessPhone.response.status, 404, "public business phone must not authenticate an order lookup");
  recordCheck("checkout rejects beta add-ons, recomputes ready-feature prices, requires unguessable IDs/private buyer contact, and prevents duplicate IDs");

  const application = await request("/api/applications", {
    method: "POST", body: { name: "Privacy Test", email: "privacy-test@example.test", code: "FM-APP-ATTACK", status: "onboarded", createdAt: "2000-01-01T00:00:00Z" },
  });
  assert.equal(application.response.status, 200, JSON.stringify(application.json));
  assert.match(application.json.code, /^FM-APP-[A-F0-9]{32}$/);
  assert.notEqual(application.json.code, "FM-APP-ATTACK");
  assert.equal("email" in application.json.application, false);
  const verified = await request(`/api/applications/verify?code=${encodeURIComponent(application.json.code)}`);
  assert.equal(verified.json.valid, true);
  assert.equal("email" in verified.json.application, false);
  const duplicateEmail = await request("/api/applications", {
    method: "POST", body: { name: "Second Privacy Test", email: "privacy-test@example.test", code: application.json.code },
  });
  assert.notEqual(duplicateEmail.json.code, application.json.code, "email alone must not disclose/recover an earlier stamp");
  assert.equal(duplicateEmail.json.application.status, "approved", "client-supplied status is ignored");
  recordCheck("application stamps are server-minted, not enumerable by email, and verification omits applicant email");

  const oldToken = ownerToken;
  const ownerNextPassword = crypto.randomBytes(24).toString("base64url");
  const passwordChange = await request("/api/change-password", {
    method: "POST", token: oldToken,
    body: { current: ownerPassword, next: ownerNextPassword, newUsername: "IronScribe" },
  });
  assert.equal(passwordChange.response.status, 200, JSON.stringify(passwordChange.json));
  assert.equal(passwordChange.json.ok, true);
  assert.equal(passwordChange.json.user, "ironscribe", "owner usernames normalize to lowercase");
  assert.ok(passwordChange.json.token);
  const oldSession = await request("/api/me", { token: oldToken });
  assert.equal(oldSession.response.status, 401);
  const refreshedSession = await request("/api/me", { token: passwordChange.json.token });
  assert.equal(refreshedSession.response.status, 200);
  assert.equal(refreshedSession.json.user, "ironscribe");
  const caseInsensitiveLogin = await request("/api/login", {
    method: "POST", body: { user: "IRONSCRIBE", pass: ownerNextPassword },
  });
  assert.equal(caseInsensitiveLogin.json.ok, true, "login usernames must be case-insensitive");
  recordCheck("owner can change their username and password; old tokens are revoked and case-insensitive login works");

  console.log("API security regression suite passed.");
} catch (error) {
  console.error(`API security regression suite failed: ${error.stack || error}`);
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
