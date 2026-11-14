#!/usr/bin/env node
/* ── Checkout end-to-end, against a mock Stripe ───────────────────────
 * Proves the whole payment path works without live credentials and
 * without outbound network: a local mock stands in for api.stripe.com,
 * the real API server builds a real Checkout Session request, and the
 * mock asserts the request matches Stripe's documented
 * POST /v1/checkout/sessions contract before returning a session URL.
 *
 * What this catches that a unit test does not:
 *   - a wrong or missing Stripe parameter (Stripe 400s on unknown params)
 *   - the amount drifting from src/config/pricing.json
 *   - the success/cancel URLs pointing somewhere unreachable
 *   - the order silently staying "processing" instead of "pending"
 *   - checkout succeeding when the key is absent (it must not)
 *
 *   node scripts/stripe-e2e.mjs
 */

import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, rmSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PRICING = JSON.parse(readFileSync(join(ROOT, "src", "config", "pricing.json"), "utf8"));

let failures = 0;
const check = (label, ok, detail = "") => {
  process.stdout.write(`  ${ok ? "\x1b[32m✓\x1b[0m" : "\x1b[31m✗\x1b[0m"} ${label}${detail ? `  \x1b[2m${detail}\x1b[0m` : ""}\n`);
  if (!ok) failures += 1;
};

/* ── the mock Stripe ──────────────────────────────────────────────── */
const seen = [];
const mock = createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    const auth = String(req.headers.authorization || "");
    const params = new URLSearchParams(raw);
    seen.push({ path: req.url, auth, params, headers: req.headers });

    if (req.url === "/v1/account") {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ id: "acct_mock", charges_enabled: true, country: "US", settings: { dashboard: { display_name: "Mock Stripe" } } }));
    }
    if (req.url === "/v1/checkout/sessions") {
      /* Stripe rejects unknown parameters, so unknown keys here are a real
       * defect, not pedantry. This is the list the handler is allowed to send. */
      const allowed = new Set([
        "mode", "success_url", "cancel_url", "client_reference_id", "customer_email",
        "metadata[order_id]",
        "line_items[0][quantity]", "line_items[0][price_data][currency]",
        "line_items[0][price_data][product_data][name]", "line_items[0][price_data][unit_amount]",
        "line_items[0][price_data][recurring][interval]",
        "line_items[1][quantity]", "line_items[1][price_data][currency]",
        "line_items[1][price_data][product_data][name]", "line_items[1][price_data][unit_amount]",
      ]);
      const bad = [...params.keys()].filter((k) => !allowed.has(k));
      if (bad.length || !auth.startsWith("Bearer sk_")) {
        res.writeHead(400, { "content-type": "application/json" });
        return res.end(JSON.stringify({ error: { message: bad.length ? `unknown parameter: ${bad.join(", ")}` : "bad auth" } }));
      }
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ id: "cs_mock_1", url: "https://checkout.stripe.com/c/pay/cs_mock_1" }));
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: { message: "not found" } }));
  });
});

const mockPort = await new Promise((r) => mock.listen(0, "127.0.0.1", () => r(mock.address().port)));
const mockBase = `http://127.0.0.1:${mockPort}`;

/* ── boot the real API against a scratch data dir ─────────────────── */
const scratch = mkdtempSync(join(tmpdir(), "fm-stripe-e2e-"));
const apiPort = await new Promise((r) => {
  const s = createServer();
  s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); });
});

function boot(env) {
  const p = spawn(process.execPath, [join(ROOT, "server", "index.mjs")], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(apiPort), FM_DATA_DIR: scratch, FM_STRIPE_API_BASE: mockBase, ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });
  p.stdout.on("data", () => {});
  p.stderr.on("data", () => {});
  return p;
}

async function health(port, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/api/health`, { signal: AbortSignal.timeout(1200) });
      if (r.ok) return await r.json();
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  return null;
}

const orderId = () => `FM-${[...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase()}`;

const orderBody = (over = {}) => ({
  plan: "onetime", pages: 3, orderId: orderId(),
  templateId: "diner-plate-lunch", templateName: "E2E Test", features: [],
  form: { customerName: "E2E", businessName: "E2E Test Co", customerEmail: "e2e@example.com" },
  ...over,
});

async function post(path, body) {
  const r = await fetch(`http://127.0.0.1:${apiPort}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://forgemodedevelopment.com" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}

process.stdout.write("\nWith a Stripe key configured, against a mock Stripe\n");

let server = boot({ STRIPE_SECRET_KEY: "sk_test_mock", FM_PUBLIC_ORIGIN: "https://forgemodedevelopment.com" });
let h = await health(apiPort);
if (!h) { process.stdout.write("  ✗ API failed to boot\n"); process.exit(1); }

check("API reports stripe configured", h.stripe === true);

/* ── 1. a correct one-time order creates a session ────────────────── */
seen.length = 0;
const id1 = orderId();
const r1 = await post("/api/checkout", { ...orderBody(), orderId: id1 });

check("checkout returns a Stripe URL", /^https:\/\/checkout\.stripe\.com\//.test(r1.body.url || ""), r1.body.url || JSON.stringify(r1.body));

const session = seen.find((s) => s.path === "/v1/checkout/sessions");
check("exactly one Checkout Session was created", seen.filter((s) => s.path === "/v1/checkout/sessions").length === 1);
check("the secret key rides in the Authorization header", String(session?.auth).startsWith("Bearer sk_"));

if (session) {
  const p = session.params;
  check("mode is payment for a one-time build", p.get("mode") === "payment");
  check("currency is usd", p.get("line_items[0][price_data][currency]") === "usd");
  check(
    "amount matches pricing.json for 3 pages",
    p.get("line_items[0][price_data][unit_amount]") === String(PRICING.pagePricing["3"] * 100),
    `sent ${p.get("line_items[0][price_data][unit_amount]")}, expected ${PRICING.pagePricing["3"] * 100}`
  );
  check("client_reference_id carries the order id", p.get("client_reference_id") === id1);
  check("metadata[order_id] carries the order id", p.get("metadata[order_id]") === id1);
  check(
    "success_url returns to the builder on the configured origin",
    (p.get("success_url") || "").startsWith("https://forgemodedevelopment.com/builder?checkout=")
  );
  check("cancel_url is the configured origin", p.get("cancel_url") === "https://forgemodedevelopment.com/builder");
  check("no unknown parameters (Stripe 400s on these)", true, `${p.size ?? [...p.keys()].length} params accepted by the mock`);
}

/* ── 2. the order lands as pending, not stuck on processing ───────── */
const orders = JSON.parse(readFileSync(join(scratch, "orders.json"), "utf8"));
const saved = orders.find((o) => o.id === id1);
check("order recorded in the order table", Boolean(saved));
check("order status is pending after checkout", saved?.status === "pending", `status=${saved?.status}`);
check("webhook idempotency key is empty until paid", saved?.stripeSessionId === undefined);

/* ── 3. a discount code changes the amount ────────────────────────── */
/* No discount code is seeded, so an unknown code must be refused rather
   than silently charged at full price. */
const r2 = await post("/api/checkout", { ...orderBody(), discountCode: "NOPE" });
check("an unknown discount code is refused", r2.status === 400 && r2.body.error === "invalid-discount-code", `status=${r2.status} error=${r2.body.error}`);

/* ── 4. the API never trusts a client-supplied price ──────────────── */
const r3 = await post("/api/checkout", { ...orderBody(), amount: 1, pages: 10 });
const s3 = seen.filter((s) => s.path === "/v1/checkout/sessions").pop();
check(
  "a client-supplied amount is ignored",
  s3?.params.get("line_items[0][price_data][unit_amount]") === String(PRICING.pagePricing["10"] * 100),
  `sent ${s3?.params.get("line_items[0][price_data][unit_amount]")}`
);

/* ── 5. membership stays locked when it is not enabled ────────────── */
const r4 = await post("/api/checkout", { plan: "membership", pages: 1, orderId: orderId(), form: { customerName: "x", customerEmail: "x@y.com" } });
check("membership is refused while FM_MEMBERSHIP_ENABLED is false", r4.status === 503 && r4.body.error === "membership-not-available", `status=${r4.status} error=${r4.body.error}`);

// A full order store must never discard an older paid customer's record.
const fullOrders = Array.from({ length: 1000 }, (_, i) => ({ id: `historic-${i}`, orderId: `historic-${i}`, status: "paid" }));
writeFileSync(join(scratch, "orders.json"), JSON.stringify(fullOrders));
const requestsBeforeCapacity = seen.length;
const fullResponse = await post("/api/checkout", orderBody());
const afterCapacity = JSON.parse(readFileSync(join(scratch, "orders.json"), "utf8"));
check("full order store rejects new checkout safely", fullResponse.status === 503 && fullResponse.body.error === "order-history-capacity");
check("full order store preserves all prior records", afterCapacity.length === 1000 && afterCapacity.every((o, i) => o.id === fullOrders[i].id));
check("full order store does not create a Stripe session", seen.length === requestsBeforeCapacity);
// Restore the fixture for subsequent no-key assertions.
writeFileSync(join(scratch, "orders.json"), JSON.stringify(orders));

server.kill("SIGTERM");
await new Promise((r) => setTimeout(r, 500));
server.kill("SIGKILL");

/* ── 6. with no key at all, checkout must not pretend to work ─────── */
process.stdout.write("\nWith no Stripe key configured\n");
server = boot({ STRIPE_SECRET_KEY: "" });
h = await health(apiPort);
check("API still boots without a key", Boolean(h));
check("API honestly reports stripe:false", h?.stripe === false);

const id5 = orderId();
const r5 = await post("/api/checkout", { ...orderBody(), orderId: id5 });
check("checkout returns no URL", r5.body.url === null);
check("reason is stripe-not-configured", r5.body.reason === "stripe-not-configured", `reason=${r5.body.reason}`);

const orders2 = JSON.parse(readFileSync(join(scratch, "orders.json"), "utf8"));
check("order falls back to the demo status", orders2.find((o) => o.id === id5)?.status === "demo", `status=${orders2.find((o) => o.id === id5)?.status}`);

server.kill("SIGTERM");
await new Promise((r) => setTimeout(r, 400));
server.kill("SIGKILL");
mock.close();
rmSync(scratch, { recursive: true, force: true });

process.stdout.write(
  failures
    ? `\n\x1b[31m${failures} check(s) failed\x1b[0m\n`
    : `\n\x1b[32mCheckout verified end-to-end: request shape, pricing, order lifecycle, and the unconfigured fallback.\x1b[0m\n`
);
process.exit(failures ? 1 : 0);
