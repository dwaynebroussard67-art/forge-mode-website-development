#!/usr/bin/env node
/* Sentinel subscription billing, end to end, against a mock Stripe.
 *
 * Proves the two halves that a UI can only pretend about:
 *   1. Checkout builds a real subscription-mode Stripe request with the
 *      configured plan price and the monitor id in metadata.
 *   2. A signed webhook activates the plan, and a cancellation pauses the
 *      monitor instead of leaving it "active" forever.
 *
 *   node scripts/test-sentinel-billing.mjs
 */
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PRICING = JSON.parse(fs.readFileSync(path.join(ROOT, "src/config/pricing.json"), "utf8"));
let failures = 0;
const check = (label, ok, detail = "") => {
  console.log(`  ${ok ? "\x1b[32m✓\x1b[0m" : "\x1b[31m✗\x1b[0m"} ${label}${detail ? `  \x1b[2m${detail}\x1b[0m` : ""}`);
  if (!ok) failures += 1;
};

const freePort = async () => {
  const socket = net.createServer();
  await new Promise((resolve, reject) => socket.listen(0, "127.0.0.1", (error) => error ? reject(error) : resolve()));
  const { port } = socket.address();
  await new Promise((resolve) => socket.close(resolve));
  return port;
};

/* ── mock Stripe ──────────────────────────────────────────────────── */
const stripeRequests = [];
const stripe = createServer((req, res) => {
  let raw = "";
  req.on("data", (chunk) => { raw += chunk; });
  req.on("end", () => {
    stripeRequests.push({ url: req.url, auth: req.headers.authorization, params: new URLSearchParams(raw) });
    if (req.url === "/v1/checkout/sessions") {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ id: "cs_test_mock123", object: "checkout.session", url: "https://checkout.stripe.test/cs_test_mock123" }));
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: { message: "unknown endpoint" } }));
  });
});
const stripePort = await freePort();
await new Promise((resolve) => stripe.listen(stripePort, "127.0.0.1", resolve));
const stripeBase = `http://127.0.0.1:${stripePort}`;

/* ── monitored site ───────────────────────────────────────────────── */
let verifyToken = "";
let publishedToken = "";
const target = createServer((req, res) => {
  if (req.url === "/" || req.url?.startsWith("/?")) {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(`<!doctype html><html><head><meta charset="utf-8">
<title>Acme Plumbing — Lafayette, LA</title>
<meta name="description" content="Licensed plumbing repairs, drain cleaning, and water heaters across Lafayette.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta property="og:title" content="Acme Plumbing">
${publishedToken ? `<meta name="forge-sentinel-verify" content="${publishedToken}">` : ""}
</head><body><h1>Acme Plumbing</h1><p>2120 Pinhook Rd, Lafayette, LA 70508</p>
<a href="tel:3375550111">(337) 555-0111</a><a href="mailto:service@acme.example">service@acme.example</a>
<h2>Services</h2><h3>Drains</h3></body></html>`);
  }
  res.writeHead(404, { "content-type": "text/plain" });
  res.end("not found");
});
const targetPort = await freePort();
await new Promise((resolve) => target.listen(targetPort, "127.0.0.1", resolve));
const targetOrigin = `http://127.0.0.1:${targetPort}`;

/* ── API ──────────────────────────────────────────────────────────── */
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "forge-sentinel-billing-"));
const apiPort = await freePort();
const base = `http://127.0.0.1:${apiPort}`;
const webhookSecret = "whsec_sentinel_billing_test_secret";
const env = {
  ...process.env,
  NODE_ENV: "test",
  PORT: String(apiPort),
  FM_DATA_DIR: dataDir,
  FM_SERVER_SECRET: "sentinel-billing-test-secret-32-characters",
  FM_SKIP_DEMO_SEEDS: "true",
  FM_SENTINEL_ALLOW_ORIGINS: targetOrigin,
  FM_SENTINEL_TICK_SECONDS: "3600",
  STRIPE_SECRET_KEY: "sk_test_sentinel_billing",
  STRIPE_WEBHOOK_SECRET: webhookSecret,
  FM_STRIPE_API_BASE: stripeBase,
  FM_PUBLIC_ORIGIN: `http://127.0.0.1:${apiPort}`,
};
for (const key of ["FM_MODEL_URL", "FM_SMTP_HOST", "FM_NOTIFY_TO", "FM_NOTIFY_FROM", "FM_SENTINEL_ALLOW_HTTP"]) delete env[key];

const child = spawn(process.execPath, [path.join(ROOT, "server/index.mjs")], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
let logs = "";
child.stdout.on("data", (chunk) => { logs += chunk; });
child.stderr.on("data", (chunk) => { logs += chunk; });

const waitForHealth = async () => {
  for (let attempt = 0; attempt < 80; attempt++) {
    try {
      const response = await fetch(`${base}/api/health`);
      if (response.ok) return await response.json();
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`API did not boot:\n${logs}`);
};

const request = async (pathname, { method = "GET", body, sentinelKey } = {}) => {
  const response = await fetch(`${base}${pathname}`, {
    method,
    headers: { ...(body ? { "content-type": "application/json" } : {}), ...(sentinelKey ? { "x-sentinel-key": sentinelKey } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await response.json(); } catch {}
  return { status: response.status, json };
};

const signedWebhook = async (event) => {
  const raw = JSON.stringify(event);
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto.createHmac("sha256", webhookSecret).update(`${timestamp}.${raw}`).digest("hex");
  const response = await fetch(`${base}/api/stripe-webhook`, {
    method: "POST",
    headers: { "content-type": "application/json", "stripe-signature": `t=${timestamp},v1=${signature}` },
    body: raw,
  });
  return { status: response.status, json: await response.json().catch(() => null) };
};

try {
  const health = await waitForHealth();
  check("Billing capability is reported on", health.sentinelBilling === true);

  const registered = await request("/api/sentinel/register", {
    method: "POST",
    body: { url: `${targetOrigin}/`, label: "Acme Plumbing", contactEmail: "owner@acme.example", intervalMinutes: 60 },
  });
  assert.equal(registered.status, 201, JSON.stringify(registered.json));
  const siteId = registered.json.site.id;
  const key = registered.json.manageKey;
  verifyToken = registered.json.verification.token;
  publishedToken = verifyToken;
  const verified = await request("/api/sentinel/verify", { method: "POST", sentinelKey: key });
  check("Monitor verifies and takes its first scan", verified.status === 200 && verified.json.site.status === "active");
  check("Trial starts on Watch", verified.json.site.tier === "watch" && verified.json.site.capabilities.heal === false);

  stripeRequests.length = 0;
  const checkout = await request("/api/sentinel/checkout", { method: "POST", sentinelKey: key, body: { tier: "autoheal" } });
  check("Checkout returns a Stripe session URL", checkout.status === 200 && checkout.json.url.includes("checkout.stripe.test"), checkout.json?.url);
  const session = stripeRequests[0];
  const params = session?.params;
  check("Stripe saw one checkout session request", stripeRequests.length === 1 && session.url === "/v1/checkout/sessions");
  check("Stripe key is used server-side only", String(session.auth).startsWith("Bearer sk_test_"));
  check("Mode is subscription", params?.get("mode") === "subscription");
  check("Price matches pricing.json", Number(params?.get("line_items[0][price_data][unit_amount]")) === PRICING.sentinelTiers.autoheal.price * 100);
  check("Recurring interval is monthly", params?.get("line_items[0][price_data][recurring][interval]") === "month");
  check("Plan metadata is attached", params?.get("metadata[sentinel_tier]") === "autoheal" && params?.get("metadata[sentinel_site_id]") === siteId);
  check("Customer email is prefilled", params?.get("customer_email") === "owner@acme.example");
  check("Success returns to the console", String(params?.get("success_url")).includes(`/sentinel?monitor=${siteId}`));

  const badSignature = await fetch(`${base}/api/stripe-webhook`, {
    method: "POST",
    headers: { "content-type": "application/json", "stripe-signature": "t=1,v1=deadbeef" },
    body: "{}",
  });
  check("Unsigned webhook events are rejected", badSignature.status === 400);

  const activated = await signedWebhook({
    id: "evt_test_1",
    type: "checkout.session.completed",
    data: { object: { object: "checkout.session", mode: "subscription", customer: "cus_test", subscription: "sub_test", metadata: { sentinel_site_id: siteId, sentinel_tier: "autoheal" } } },
  });
  check("Signed subscription event is accepted", activated.status === 200 && activated.json.received === true);
  const afterActivation = await request("/api/sentinel/site", { sentinelKey: key });
  check("Webhook activates the plan", afterActivation.json.site.tier === "autoheal" && afterActivation.json.site.entitlement.source === "subscription");
  check("Activated plan unlocks repairs", afterActivation.json.site.capabilities.heal === true);

  const repaired = await request("/api/sentinel/site/repair", { method: "POST", sentinelKey: key });
  check("Repair is allowed without an owner grant", repaired.status !== 402, `status ${repaired.status}`);

  const canceled = await signedWebhook({
    id: "evt_test_2",
    type: "customer.subscription.deleted",
    data: { object: { object: "subscription", id: "sub_test", customer: "cus_test", status: "canceled", metadata: { sentinel_site_id: siteId, sentinel_tier: "autoheal" } } },
  });
  check("Cancellation webhook is accepted", canceled.status === 200);
  const afterCancel = await request("/api/sentinel/site", { sentinelKey: key });
  check("Cancellation pauses monitoring", afterCancel.json.site.status === "paused" && afterCancel.json.site.pauseReason === "subscription-ended");
  check("Paused site keeps readable history", Array.isArray((await request("/api/sentinel/site/scans", { sentinelKey: key })).json.scans));
} catch (error) {
  failures += 1;
  console.error("\n\x1b[31mFAILED\x1b[0m", error?.stack || error);
  if (logs) console.error("\nServer log:\n" + logs.slice(-2000));
} finally {
  child.kill("SIGTERM");
  stripe.close();
  target.close();
  await new Promise((resolve) => setTimeout(resolve, 200));
  try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch {}
}

console.log("");
if (failures) {
  console.error(`Sentinel billing test failed: ${failures} check(s).`);
  process.exit(1);
}
console.log("Sentinel billing test passed: subscription checkout shape, signed activation, plan enforcement, and cancellation.");
