#!/usr/bin/env node
/* End-to-end proof that Sentinel monitoring works.
 *
 * Boots the real API server against a throwaway data directory and a local
 * target site, then walks the whole customer path: register → prove control →
 * scheduled/real scan → degradation alert (email + signed webhook) → repair
 * proposal → approved deploy through the site's own hook → printable report →
 * deletion. No Stripe key, SMTP account, or public network is required.
 *
 *   node scripts/test-sentinel-monitor.mjs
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

/* ── the monitored site ───────────────────────────────────────────── */
let verifyToken = "";
let publishedToken = "";
let pageState = "healthy";
let hookEvents = [];
let deployEvents = [];
const page = () => {
  const base = `<!doctype html><html><head><meta charset="utf-8">
<title>Coco's Barbershop — Abbeville, LA</title>
<meta name="description" content="Classic cuts, hot shaves, and walk-ins welcome in downtown Abbeville since 2004.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta property="og:title" content="Coco's Barbershop">
${publishedToken ? `<meta name="forge-sentinel-verify" content="${publishedToken}">` : ""}
</head><body><h1>Coco's Barbershop</h1>
<p>410 N State St, Abbeville, LA 70510</p>
<a href="tel:3375550142">(337) 555-0142</a>
<a href="mailto:coco@shop.com">coco@shop.com</a>
<a href="https://example.com" target="_blank" rel="noopener">Book online</a>
<img src="/images/shop.jpg" alt="The shop">
<h2>Services</h2><h3>Cuts</h3></body></html>`;
  if (pageState === "healthy") return base;
  /* Broken copy: mixed content, a JS link, no viewport/description. */
  return base
    .replace(/<meta name="description"[^>]*>/, "")
    .replace(/<meta name="viewport"[^>]*>/, "")
    .replace("</body>", `<a href="javascript:void(0)">More</a>
<a href="http://example.com" target="_blank">Old link</a>
<script src="http://example.com/old.js"></script></body>`);
};

const target = createServer((req, res) => {
  if (req.url === "/" || req.url?.startsWith("/?")) {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(page());
  }
  if (req.url === "/hook" || req.url === "/deploy") {
    let raw = "";
    req.on("data", (chunk) => { raw += chunk; });
    req.on("end", () => {
      let json = {};
      try { json = JSON.parse(raw); } catch {}
      const record = { headers: req.headers, body: json, raw };
      if (req.url === "/hook") hookEvents.push(record); else deployEvents.push(record);
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ received: true }));
    });
    return;
  }
  res.writeHead(404, { "content-type": "text/plain" });
  res.end("not found");
});
const targetPort = await freePort();
await new Promise((resolve) => target.listen(targetPort, "127.0.0.1", resolve));
const targetOrigin = `http://127.0.0.1:${targetPort}`;

/* ── the API ──────────────────────────────────────────────────────── */
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "forge-sentinel-test-"));
const apiPort = await freePort();
const base = `http://127.0.0.1:${apiPort}`;
const ownerPassword = crypto.randomBytes(24).toString("base64url");
const salt = crypto.randomBytes(16).toString("hex");
fs.writeFileSync(path.join(dataDir, "staff.json"), JSON.stringify({ accounts: [{
  user: "owner", name: "Test Owner", role: "owner", salt,
  hash: crypto.pbkdf2Sync(ownerPassword, salt, 50000, 64, "sha512").toString("hex"),
  tokenVersion: 0, passwordChangedAt: new Date().toISOString(), email: "owner@forge-mode.test",
}] }));

const env = {
  ...process.env,
  NODE_ENV: "test",
  PORT: String(apiPort),
  FM_DATA_DIR: dataDir,
  FM_SERVER_SECRET: "sentinel-monitor-test-secret-32-characters",
  FM_SKIP_DEMO_SEEDS: "true",
  FM_TRUST_PROXY: "false",
  FM_SENTINEL_ALLOW_ORIGINS: targetOrigin,
  FM_SENTINEL_TICK_SECONDS: "3600",
  FM_SENTINEL_TRIAL_DAYS: "14",
};
for (const key of ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "FM_PUBLIC_ORIGIN", "FM_MODEL_URL", "FM_SMTP_HOST", "FM_NOTIFY_TO", "FM_NOTIFY_FROM", "FM_SENTINEL_ALLOW_HTTP"]) delete env[key];

const child = spawn(process.execPath, [path.join(ROOT, "server/index.mjs")], {
  cwd: ROOT,
  env,
  stdio: ["ignore", "pipe", "pipe"],
});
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

let key = "";
let siteId = "";
let alertSecret = "";
let deploySecret = "";
const request = async (pathname, { method = "GET", body, token, sentinelKey, raw = false } = {}) => {
  const response = await fetch(`${base}${pathname}`, {
    method,
    headers: {
      ...(body ? { "content-type": "application/json" } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(sentinelKey ? { "x-sentinel-key": sentinelKey } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (raw) return { status: response.status, text: await response.text(), headers: response.headers };
  let json = null;
  try { json = await response.json(); } catch {}
  return { status: response.status, json };
};

try {
  const health = await waitForHealth();
  check("API boots with Sentinel monitoring on", health.sentinel === true && health.sentinelMonitoring === true);
  check("Scheduler is running", health.sentinelScheduler === true);
  check("Billing is reported off without Stripe keys", health.sentinelBilling === false);

  const status = await request("/api/sentinel/status");
  check("Public status lists 3 plans", status.status === 200 && Object.keys(status.json.tiers || {}).length === 3);
  check("Public status exposes no contact addresses", !JSON.stringify(status.json).includes("@"));
  check("Public status advertises the trial window", status.json.trialDays === 14);

  const badUrl = await request("/api/sentinel/register", { method: "POST", body: { url: "not-a-url", contactEmail: "coco@shop.com" } });
  check("Registration rejects a malformed URL", badUrl.status === 400 && badUrl.json.error === "invalid-url");
  const noEmail = await request("/api/sentinel/register", { method: "POST", body: { url: `${targetOrigin}/`, contactEmail: "" } });
  check("Registration requires a valid contact email", noEmail.status === 400 && noEmail.json.error === "valid-contact-email-required");

  const registered = await request("/api/sentinel/register", {
    method: "POST",
    body: {
      url: `${targetOrigin}/`,
      label: "Coco's Barbershop",
      contactEmail: "coco@shop.com",
      intervalMinutes: 60,
      alerts: { email: true, webhook: `${targetOrigin}/hook` },
    },
  });
  assert.equal(registered.status, 201, JSON.stringify(registered.json));
  siteId = registered.json.site.id;
  key = registered.json.manageKey;
  verifyToken = registered.json.verification.token;
  alertSecret = registered.json.signing?.alertWebhook || "";
  check("Registration returns a one-time manageable site", /^SNT-[A-F0-9]{12}$/.test(siteId) && key.startsWith(`fm_snt_${siteId}_`));
  check("Registration does not start monitoring before verification", registered.json.site.status === "pending" && !registered.json.site.lastScanAt);
  check("Registration starts a 14-day Watch trial", registered.json.trial?.days === 14 && registered.json.site.capabilities.monitoring === true);
  check("Verification proof is concrete (meta tag + well-known)", registered.json.verification.metaTag.includes(verifyToken) && registered.json.verification.wellKnownUrl.startsWith(targetOrigin));

  const unauth = await request("/api/sentinel/site");
  check("Site reads require the manage key", unauth.status === 401);
  const wrongKey = await request("/api/sentinel/site", { sentinelKey: `fm_snt_${siteId}_wrong` });
  check("A wrong manage key is rejected", wrongKey.status === 401);

  const pending = await request("/api/sentinel/site", { sentinelKey: key });
  check("The manage key reads the site", pending.status === 200 && pending.json.site.id === siteId);
  check("Reads never echo the manage key", !JSON.stringify(pending.json).includes(key));

  const failedVerify = await request("/api/sentinel/verify", { method: "POST", sentinelKey: key });
  check("Verification fails before the token is published", failedVerify.status === 422 && failedVerify.json.error === "verification-token-not-found");

  publishedToken = verifyToken;
  const verify = await request("/api/sentinel/verify", { method: "POST", sentinelKey: key });
  check("Verification succeeds once the token is on the page", verify.status === 200 && verify.json.verification.verified === true);
  check("Verification method is recorded", verify.json.verification.method === "meta-tag");
  check("First real scan runs immediately", verify.json.site.status === "active" && verify.json.site.lastScanAt);
  check("First scan produced a healthy score", verify.json.site.lastStatus === "healthy", `score ${verify.json.site.lastScore}`);
  check("Absent Forge manifest is not a false failure for non-Forge sites", verify.json.site.lastScore >= 80);

  const history1 = await request("/api/sentinel/site/scans", { sentinelKey: key });
  check("Scan history is stored", history1.status === 200 && history1.json.scans.length === 1);
  check("History records the exact page that was scanned", history1.json.scans[0].url === `${targetOrigin}/`);

  const manual = await request("/api/sentinel/site/scan", { method: "POST", sentinelKey: key });
  check("Manual scan runs against the registered URL", manual.status === 200 && manual.json.scan.trigger === "manual");
  const history2 = await request("/api/sentinel/site/scans", { sentinelKey: key });
  check("Manual scan is added to history", history2.json.scans.length === 2);
  check("Next scheduled scan is queued", Boolean(manual.json.site.nextScanAt));

  /* Break the site and scan again: this must alert. */
  pageState = "degraded";
  hookEvents = [];
  const degraded = await request("/api/sentinel/site/scan", { method: "POST", sentinelKey: key });
  check("A broken page is detected", degraded.status === 200 && ["critical", "warning"].includes(degraded.json.scan.status), degraded.json.scan.status);
  check("The scan exposes the failing checks", degraded.json.scan.failures > 0);
  const alerts = await request("/api/sentinel/site/alerts", { sentinelKey: key });
  check("Degradation creates an alert", alerts.status === 200 && alerts.json.alerts.length >= 1);
  const alert = alerts.json.alerts[0];
  check("Alert records both delivery channels", alert.deliveries.some((entry) => entry.channel === "email") && alert.deliveries.some((entry) => entry.channel === "webhook"));
  check("Email delivery reports honestly when SMTP is off", alert.deliveries.find((entry) => entry.channel === "email").ok === false);
  check("Webhook alert was actually delivered", alert.deliveries.find((entry) => entry.channel === "webhook").ok === true);
  check("Webhook delivery arrived at the customer endpoint", hookEvents.length === 1 && hookEvents[0].body.event === "sentinel.alert");
  {
    const headers = hookEvents[0]?.headers || {};
    const timestamp = String(headers["x-forge-timestamp"] || "");
    const expected = crypto.createHmac("sha256", alertSecret).update(`${timestamp}.${hookEvents[0].raw}`).digest("hex");
    check("Webhook payload signature verifies with the customer secret", String(headers["x-forge-signature"]) === `sha256=${expected}` && alertSecret.length >= 32);
  }

  /* Trial is Watch: repair is a paid capability. */
  const trialRepair = await request("/api/sentinel/site/repair", { method: "POST", sentinelKey: key });
  check("Repair proposals require the Auto-Heal plan", trialRepair.status === 402 && trialRepair.json.error === "autoheal-plan-required");

  const login = await request("/api/login", { method: "POST", body: { user: "owner", password: ownerPassword, pass: ownerPassword } });
  assert.equal(login.json?.ok, true, JSON.stringify(login.json));
  const ownerToken = login.json.token;
  const ownerOnly = await request("/api/sentinel/admin/overview");
  check("Owner overview is admin-only", ownerOnly.status === 401);
  const overview = await request("/api/sentinel/admin/overview", { token: ownerToken });
  check("Owner can see registered monitors", overview.status === 200 && overview.json.sites.some((site) => site.id === siteId));

  const granted = await request("/api/sentinel/admin/tier", { method: "POST", token: ownerToken, body: { siteId, tier: "autoheal", note: "test grant" } });
  check("Owner can grant a plan", granted.status === 200 && granted.json.site.tier === "autoheal" && granted.json.site.capabilities.heal === true);
  const refreshed = await request("/api/sentinel/site", { sentinelKey: key });
  check("Granted plan reaches the customer view", refreshed.json.site.capabilities.heal === true);

  const repair = await request("/api/sentinel/site/repair", { method: "POST", sentinelKey: key });
  check("Repair proposal is produced", repair.status === 200 && repair.json.repair.fixes.length > 0, `${repair.json?.repair?.fixes?.length || 0} fixes`);
  check("Repair raises the score", repair.json.repair.scoreAfter >= repair.json.repair.scoreBefore);
  const repairId = repair.json.repair.id;
  const preview = await request(`/api/sentinel/site/repairs/${repairId}`, { sentinelKey: key, raw: true });
  check("Patched HTML is available for review", preview.status === 200 && preview.text.includes("<html"));
  check("Review copy fixes mixed content", !preview.text.includes('src="http://example.com/old.js"'));
  check("Review copy is sandboxed when served", String(preview.headers.get("content-security-policy")).includes("sandbox"));

  const deployWithoutHook = await request("/api/sentinel/site/deploy", { method: "POST", sentinelKey: key, body: { repairId, approved: true } });
  check("Deploy refuses without a customer hook", deployWithoutHook.status === 409 && deployWithoutHook.json.error === "deploy-hook-not-configured");

  const hooked = await request("/api/sentinel/site", { method: "POST", sentinelKey: key, body: { deployWebhook: `${targetOrigin}/deploy` } });
  check("Customer can configure a deploy hook", hooked.status === 200 && hooked.json.site.deploy.configured === true);
  deploySecret = hooked.json.signing?.deploy || "";
  check("Deploy hook issues a signing secret to the key holder", deploySecret.length >= 32);
  const notApproved = await request("/api/sentinel/site/deploy", { method: "POST", sentinelKey: key, body: { repairId } });
  check("Deploy requires explicit approval", notApproved.status === 400 && notApproved.json.error === "explicit-approval-required");
  deployEvents = [];
  const deployed = await request("/api/sentinel/site/deploy", { method: "POST", sentinelKey: key, body: { repairId, approved: true } });
  check("Approved repair is delivered", deployed.status === 200 && deployed.json.ok === true);
  check("Deploy hook received the patched page", deployEvents.length === 1 && deployEvents[0].body.event === "sentinel.deploy" && deployEvents[0].body.html.includes("viewport"));
  {
    const headers = deployEvents[0]?.headers || {};
    const timestamp = String(headers["x-forge-timestamp"] || "");
    const expected = crypto.createHmac("sha256", deploySecret).update(`${timestamp}.${deployEvents[0].raw}`).digest("hex");
    check("Deploy payload signature verifies with the customer secret", String(headers["x-forge-signature"]) === `sha256=${expected}`);
  }
  const repairs = await request("/api/sentinel/site/repairs", { sentinelKey: key });
  check("Deployment is recorded", repairs.json.repairs[0].status === "deployed");

  const report = await request("/api/sentinel/site/report", { sentinelKey: key, raw: true });
  check("Printable report renders", report.status === 200 && report.text.includes("Coco") && report.text.includes("Barbershop") && report.text.includes("Recent scans"));
  check("Report disclaims uptime guarantees", report.text.includes("not a guarantee of uptime"));

  const agency = await request("/api/sentinel/admin/tier", { method: "POST", token: ownerToken, body: { siteId, tier: "agency" } });
  check("Agency plan unlocks white-label", agency.json.site.capabilities.whiteLabel === true);
  const branded = await request("/api/sentinel/site/report?brand=Acme%20Studio", { sentinelKey: key, raw: true });
  check("White-label report uses the agency brand", branded.text.includes("Acme Studio"));

  const apiRead = await request(`/api/sentinel/v1/sites/${siteId}`, { sentinelKey: key });
  check("Agency API read works with the per-site key", apiRead.status === 200 && apiRead.json.latestScan?.score > 0);
  const apiWrongSite = await request("/api/sentinel/v1/sites/SNT-DEADBEEF", { sentinelKey: key });
  check("A key cannot read another site", apiWrongSite.status === 403 && apiWrongSite.json.error === "key-does-not-match-site");

  const checkout = await request("/api/sentinel/checkout", { method: "POST", sentinelKey: key, body: { tier: "autoheal" } });
  check("Checkout fails closed without Stripe keys", checkout.status === 503 && checkout.json.error === "billing-not-configured");

  /* Scheduler due-selection: force the stored nextScanAt into the past and
   * prove the tick path selects and scans a due monitor. */
  const sitesFile = path.join(dataDir, "sentinel_sites.json");
  const storedSites = JSON.parse(fs.readFileSync(sitesFile, "utf8"));
  const storedSite = storedSites.find((entry) => entry.id === siteId);
  storedSite.nextScanAt = new Date(Date.now() - 60_000).toISOString();
  fs.writeFileSync(sitesFile, JSON.stringify(storedSites, null, 2));
  const beforeTick = (await request("/api/sentinel/site/scans", { sentinelKey: key })).json.scans.length;
  const tick = await request("/api/sentinel/admin/tick", { method: "POST", token: ownerToken });
  check("Scheduler scans a due monitor", tick.status === 200 && tick.json.ok === true && tick.json.scanned >= 1, `scanned ${tick.json?.scanned}`);
  const afterTick = await request("/api/sentinel/site/scans", { sentinelKey: key });
  check("Scheduled scan is recorded in history", afterTick.json.scans.length === beforeTick + 1 && ["scheduled", "owner"].includes(afterTick.json.scans[0].trigger), `${beforeTick} → ${afterTick.json.scans.length} trigger ${afterTick.json.scans[0]?.trigger}`);
  const autoscan = await request("/api/sentinel/autoscan", { method: "POST", token: ownerToken });
  check("Owner runbook endpoint now performs real work", autoscan.status === 200 && autoscan.json.ok === true);

  /* A lapsed trial must stop scanning and say why. */
  const lapsed = JSON.parse(fs.readFileSync(sitesFile, "utf8"));
  const lapsedSite = lapsed.find((entry) => entry.id === siteId);
  lapsedSite.entitlement = { source: "trial", tier: "watch", endsAt: new Date(Date.now() - 60_000).toISOString() };
  lapsedSite.nextScanAt = new Date(Date.now() - 60_000).toISOString();
  fs.writeFileSync(sitesFile, JSON.stringify(lapsed, null, 2));
  await request("/api/sentinel/admin/tick", { method: "POST", token: ownerToken });
  const lapsedView = await request("/api/sentinel/site", { sentinelKey: key });
  check("A lapsed trial pauses monitoring with a reason", lapsedView.json.site.status === "paused" && lapsedView.json.site.pauseReason === "trial-expired");

  /* SSRF guard still covers verification (allowlist is exact-origin only). */
  const privateSite = await request("/api/sentinel/register", {
    method: "POST",
    body: { url: "https://127.0.0.1/", label: "Metadata", contactEmail: "other@example.com" },
  });
  check("Registration accepts a well-formed https URL", privateSite.status === 201);
  const privateVerify = await request("/api/sentinel/verify", { method: "POST", sentinelKey: privateSite.json.manageKey });
  check("Verification blocks private addresses", privateVerify.status === 400 && /private|unsupported|blocked/.test(privateVerify.json.error), privateVerify.json.error);

  const deleted = await request("/api/sentinel/site", { method: "DELETE", sentinelKey: key });
  check("Customer can delete a monitor and its data", deleted.status === 200 && deleted.json.deleted === siteId);
  const afterDelete = await request("/api/sentinel/site", { sentinelKey: key });
  check("Deleted monitors stop authenticating", afterDelete.status === 401);
  const audits = await request("/api/sentinel/site/scans", { sentinelKey: key });
  check("Deleted scans are unreachable", audits.status === 401);
} catch (error) {
  failures += 1;
  console.error("\n\x1b[31mFAILED\x1b[0m", error?.stack || error);
  if (logs) console.error("\nServer log:\n" + logs.slice(-2500));
} finally {
  child.kill("SIGTERM");
  target.close();
  await new Promise((resolve) => setTimeout(resolve, 200));
  try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch {}
}

console.log("");
if (failures) {
  console.error(`Sentinel monitor test failed: ${failures} check(s).`);
  process.exit(1);
}
console.log("Sentinel monitor test passed: registration, verification, real scans, alerts, repairs, deploy hooks, reports, entitlements, and deletion.");
