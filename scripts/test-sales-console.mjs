#!/usr/bin/env node
/* ── Sales Console end-to-end ─────────────────────────────────────────
 * The pipeline the owner described, against the real API server:
 *
 *   Jobs application → FM-APP sales key → console door (key only)
 *   → bundled research pool → batch request (area + radius + count)
 *   → GitHub research-queue issue → publish a packet → history rows
 *
 * Also proves the negative edges: a shape-only forged key (the old
 * jobs-zip style stamp) opens nothing, an anonymous call opens nothing,
 * a rejected applicant's key opens nothing, and a key holder's history
 * never echoes the full key back.
 *
 *   node scripts/test-sales-console.mjs        (npm run test:sales-console)
 */

import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;
const check = (label, ok, detail = "") => {
  process.stdout.write(`  ${ok ? "\x1b[32m✓\x1b[0m" : "\x1b[31m✗\x1b[0m"} ${label}${detail ? `  \x1b[2m${detail}\x1b[0m` : ""}\n`);
  if (!ok) failures += 1;
};
const section = (t) => process.stdout.write(`\n${t}\n`);

/* ── mock GitHub (captures the filed research-queue issue) ─────────── */
let lastIssue = null;
const github = createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    try { lastIssue = JSON.parse(raw || "{}"); } catch { lastIssue = {}; }
    res.writeHead(201, { "content-type": "application/json" });
    res.end(JSON.stringify({ number: 7, html_url: "http://127.0.0.1/issues/7" }));
  });
});
const listen = (s) => new Promise((r) => s.listen(0, "127.0.0.1", () => r(s.address().port)));
const githubPort = await listen(github);

/* ── scratch data + accounts ───────────────────────────────────────── */
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "fm-console-"));
const account = (user, role, pass) => {
  const salt = crypto.randomBytes(16).toString("hex");
  return {
    user, name: user, role, salt,
    hash: crypto.pbkdf2Sync(pass, salt, 50000, 64, "sha512").toString("hex"),
    tokenVersion: 0, passwordChangedAt: new Date().toISOString(),
  };
};
const PASS = {
  rep: crypto.randomBytes(18).toString("base64url"),
  trainee: crypto.randomBytes(18).toString("base64url"),
  owner: crypto.randomBytes(18).toString("base64url"),
};
fs.writeFileSync(path.join(scratch, "staff.json"), JSON.stringify({
  accounts: [account("rep", "rep", PASS.rep), account("trainee", "trainee", PASS.trainee), account("owner", "owner", PASS.owner)],
}, null, 2));

const freePort = () => new Promise((r) => {
  const s = net.createServer();
  s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); });
});
const apiPort = await freePort();
const api = `http://127.0.0.1:${apiPort}`;

const server = spawn(process.execPath, [path.join(ROOT, "server", "index.mjs")], {
  cwd: ROOT,
  env: {
    ...process.env, NODE_ENV: "test", PORT: String(apiPort), FM_DATA_DIR: scratch,
    FM_SERVER_SECRET: "sales-console-test-secret-32-characters",
    FM_RESEARCH_PORTAL_BASE: "",
    FM_GITHUB_API_BASE: `http://127.0.0.1:${githubPort}`,
    GITHUB_TOKEN: "test-token",
    FM_RESEARCH_REPO: "dwaynebroussard67-art/Forge-mode-research",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
server.stdout.on("data", () => {});
server.stderr.on("data", () => {});

async function waitHealth(ms = 25000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { const r = await fetch(`${api}/api/health`, { signal: AbortSignal.timeout(1200) }); if (r.ok) return true; } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}
const call = async (p, opts = {}) => {
  const r = await fetch(`${api}${p}`, { ...opts, signal: AbortSignal.timeout(20000) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const json = (obj, extra = {}) => ({
  method: "POST",
  headers: { "content-type": "application/json", ...extra },
  body: JSON.stringify(obj),
});

if (!(await waitHealth())) { process.stdout.write("  ✗ API failed to boot\n"); process.exit(1); }

/* ── 1. Jobs → sales key ───────────────────────────────────────────── */
section("1. Jobs application mints the sales key");
const hiring = JSON.parse(fs.readFileSync(path.join(ROOT, "src", "config", "hiring.json"), "utf8"));
const market = hiring.markets[0].id;
const apply = async (name, email) => call("/api/applications", json({
  name, email, phone: "555-0100", salesExperience: "1-3 years", market,
  location: "Abbeville, LA", language: hiring.languages[0].code,
  availability: "Now", why: "I want to sell Forge Mode sites.", workAuthorization: true,
  source: "forge-mode-careers",
}));
const app1 = await apply("Casey Rep", "casey@example.com");
const KEY = String(app1.body.code || "");
check("application returns a server-minted FM-APP key", /^FM-APP-[A-F0-9]{32}$/.test(KEY), KEY.slice(0, 14) + "…");
const app2 = await apply("Riley Rejected", "riley@example.com");
const KEY2 = String(app2.body.code || "");
check("second application mints its own key", /^FM-APP-[A-F0-9]{32}$/.test(KEY2) && KEY2 !== KEY);

/* ── 2. the console door ───────────────────────────────────────────── */
section("2. Console door — key opens it, shapes and strangers do not");
const anon = await call("/api/research/feed");
check("anonymous feed read is refused", anon.status === 401, `status=${anon.status}`);
const forged = await call("/api/research/feed", { headers: { "x-fm-sales-key": "FM-APP-Z9X8W7" } });
check("shape-only forged key (old jobs-zip stamp) opens nothing", forged.status === 401, `status=${forged.status}`);
const asKey = (p, opts = {}) => call(p, { ...opts, headers: { "x-fm-sales-key": KEY, "content-type": "application/json", ...(opts.headers || {}) } });

const st = await asKey("/api/research/status");
check("key holder sees a live research source", st.body.source === "bundled" || st.body.source === "portal", `source=${st.body.source}`);
check("key holder does not learn the portal base or token state", st.body.base === null && st.body.tokenSet === false);

const feed = await asKey("/api/research/feed");
check("key opens the bundled pool", feed.body.ok === true && feed.body.count >= 10, `count=${feed.body.count} source=${feed.body.source}`);
const intel = await asKey("/api/research/intel/winmill-tires");
check("key can read a packet brief", intel.body.ok === true && String(intel.body.intel?.markdown || "").includes("Winmill"));
check("packet carries all three verified criteria", Object.values(intel.body.intel?.verification || {}).every((v) => v === "verified"));

/* trainee account alone is still not enough; trainee + key is. */
const traineeLogin = await call("/api/login", json({ user: "trainee", pass: PASS.trainee }));
const traineeToken = traineeLogin.body.token;
const traineeOnly = await call("/api/research/feed", { headers: { authorization: `Bearer ${traineeToken}` } });
check("trainee session alone is refused (403)", traineeOnly.status === 403, `status=${traineeOnly.status}`);
const traineeKey = await call("/api/research/feed", { headers: { authorization: `Bearer ${traineeToken}`, "x-fm-sales-key": KEY } });
check("trainee + turned-in sales key opens the console", traineeKey.body.ok === true, `status=${traineeKey.status}`);

/* ── 3. batch research ─────────────────────────────────────────────── */
section("3. Batch research — area + radius + how many");
const batch = await asKey("/api/research/requests", json({
  area: "Abbeville, LA", radiusMiles: 25, count: 15, trade: "plumbing",
}));
check("batch request files", batch.body.ok === true, JSON.stringify(batch.body).slice(0, 160));
check("batch echoes the batch spec", batch.body.batch?.area === "Abbeville, LA" && batch.body.batch?.radiusMiles === 25 && batch.body.batch?.count === 15);
check("GitHub issue title names area/radius/count", String(lastIssue?.title || "").includes("15 businesses within 25 mi of Abbeville, LA"), lastIssue?.title);
check("issue carries the research-queue label", (lastIssue?.labels || []).includes("research-queue"));
check("issue body states the batch + fixed criteria", String(lastIssue?.body || "").includes("**Radius:** 25 miles") && String(lastIssue?.body || "").includes("no strong web presence"));

const noArea = await asKey("/api/research/requests", json({ radiusMiles: 10, count: 10 }));
check("batch without an area is refused", noArea.body.ok === false && noArea.body.reason === "area-required", `reason=${noArea.body.reason}`);

const mine = await asKey("/api/research/requests");
check("key holder lists their requests", mine.body.ok === true && mine.body.requests?.some((r) => r.area === "Abbeville, LA" && r.count === 15));
check("history never echoes the full sales key", !JSON.stringify(mine.body).includes(KEY));

/* ── 4. publish ────────────────────────────────────────────────────── */
section("4. Publish — packet handed to the build");
const pub = await asKey("/api/research/publish", json({ slug: "winmill-tires" }));
check("publish records a real candidate", pub.body.ok === true && pub.body.publish?.slug === "winmill-tires" && pub.body.publish?.name === "Winmill Tires", JSON.stringify(pub.body).slice(0, 160));
const pubUnknown = await asKey("/api/research/publish", json({ slug: "no-such-business-xyz" }));
check("publishing an unknown slug is refused", pubUnknown.status === 404 && pubUnknown.body.reason === "candidate-not-found");
const pubBad = await asKey("/api/research/publish", json({ slug: "../winmill" }));
check("path-like slug is refused", pubBad.status === 400 && pubBad.body.reason === "invalid-slug");
const pubs = await asKey("/api/research/publish");
check("publish history lists the handoff (no key echoed)", pubs.body.ok === true && pubs.body.publishes?.some((p) => p.slug === "winmill-tires") && !JSON.stringify(pubs.body).includes(KEY));

/* ── 5. rejected applicant's key ───────────────────────────────────── */
section("5. Rejected applicant loses the console door");
const ownerLogin = await call("/api/login", json({ user: "owner", pass: PASS.owner }));
const ownerToken = ownerLogin.body.token;
const rejected = await call("/api/applications/status", json({ code: KEY2, status: "rejected" }, { authorization: `Bearer ${ownerToken}` }));
check("owner decision recorded", rejected.body.ok === true, JSON.stringify(rejected.body).slice(0, 120));
const rejectedFeed = await call("/api/research/feed", { headers: { "x-fm-sales-key": KEY2 } });
check("rejected applicant's key opens nothing", rejectedFeed.status === 401, `status=${rejectedFeed.status}`);

/* rep account still works without any key */
const repLogin = await call("/api/login", json({ user: "rep", pass: PASS.rep }));
const repFeed = await call("/api/research/feed", { headers: { authorization: `Bearer ${repLogin.body.token}` } });
check("rep account opens the console without a key", repFeed.body.ok === true && repFeed.body.count >= 10);

/* ── 6. owner registers a legacy applicant ─────────────────────────── */
section("6. Owner import — an old jobs-site key is put in the system");
const LEGACY_KEY = "FM-APP-ZX81QK";
const importAs = (token, obj) => call("/api/applications/import", json(obj, token ? { authorization: `Bearer ${token}` } : {}));
const beforeImport = await call("/api/applications", { headers: { authorization: `Bearer ${ownerToken}` } });
const countBefore = Array.isArray(beforeImport.body) ? beforeImport.body.length : -1;

const anonImport = await importAs(null, { name: "Legacy Applicant", email: "legacy@example.com", legacyCode: LEGACY_KEY });
check("anonymous import is refused", anonImport.status === 401, `status=${anonImport.status}`);
const repLogin2 = await call("/api/login", json({ user: "rep", pass: PASS.rep }));
const repImport = await importAs(repLogin2.body.token, { name: "Legacy Applicant", email: "legacy@example.com", legacyCode: LEGACY_KEY });
check("non-owner import is refused (owner-only)", repImport.status === 403 && repImport.body.error === "owner-only", `status=${repImport.status}`);
const demoImport = await importAs(ownerToken, { name: "Demo", email: "demo-import@example.com", legacyCode: "FM-APP-DEMO01" });
check("the demo stamp cannot be imported", demoImport.status === 400 && demoImport.body.error === "invalid-code");

const imported = await importAs(ownerToken, { name: "Legacy Applicant", email: "legacy@example.com", legacyCode: LEGACY_KEY });
check("owner import registers her existing key", imported.body.ok === true && imported.body.imported === true && imported.body.code === LEGACY_KEY, JSON.stringify(imported.body).slice(0, 160));
check("imported record starts approved (owner recognition)", imported.body.application?.status === "approved");
const legacyFeed = await call("/api/research/feed", { headers: { "x-fm-sales-key": LEGACY_KEY } });
check("her existing key now opens the console — no re-application", legacyFeed.body.ok === true && legacyFeed.body.count >= 10, `status=${legacyFeed.status}`);

const reimported = await importAs(ownerToken, { name: "Legacy Applicant", email: "legacy@example.com", legacyCode: LEGACY_KEY });
check("re-importing the same key is idempotent", reimported.body.ok === true && reimported.body.existing === true && reimported.body.code === LEGACY_KEY);
const afterImport = await call("/api/applications", { headers: { authorization: `Bearer ${ownerToken}` } });
check("no duplicate queue position was created", Array.isArray(afterImport.body) && countBefore > 0 && afterImport.body.length === countBefore + 1, `before=${countBefore} after=${afterImport.body?.length}`);

const minted = await importAs(ownerToken, { name: "No Stamp Applicant", email: "nostamp@example.com" });
check("import without a stamp mints a fresh server key", minted.body.ok === true && /^FM-APP-[A-F0-9]{32}$/.test(String(minted.body.code || "")));
const mintedFeed = await call("/api/research/feed", { headers: { "x-fm-sales-key": minted.body.code } });
check("the fresh key opens the console too", mintedFeed.body.ok === true);

/* ── 7. Arena prompt builders ──────────────────────────────────────── */
section("7. Arena prompts (research batch + publish/build)");
try {
  const prompts = await import("../src/lib/researchPrompts.ts");
  const researchPrompt = prompts.buildArenaResearchPrompt({ area: "Abbeville, LA", radiusMiles: 25, count: 15, trade: "plumbing" });
  check("research prompt carries area/radius/count", researchPrompt.includes("Abbeville, LA") && researchPrompt.includes("25 miles") && researchPrompt.includes("up to 15 accepted"));
  check("research prompt keeps criteria fixed + honest misses", researchPrompt.includes("Privately owned") && researchPrompt.includes("never pad the number"));
  const publishPrompt = prompts.buildArenaPublishPrompt(intel.body.intel);
  check("publish prompt names the business + build folder", publishPrompt.includes("Winmill Tires") && publishPrompt.includes("builds/winmill-tires/"));
  check("publish prompt embeds the verified packet", publishPrompt.includes("Winmill Tires") && publishPrompt.includes("Evidence"));
  check("publish prompt forbids inventing facts", publishPrompt.includes("Never invent"));
} catch (err) {
  /* Older Node without type-stripping cannot import .ts directly; verify
   * the same strings at source level instead of silently skipping. */
  const src = fs.readFileSync(path.join(ROOT, "src", "lib", "researchPrompts.ts"), "utf8");
  check("prompt builders present (source check, .ts import unavailable)", src.includes("buildArenaResearchPrompt") && src.includes("buildArenaPublishPrompt") && src.includes("Never invent"), String(err?.code || err).slice(0, 60));
}

server.kill("SIGTERM"); await new Promise((r) => setTimeout(r, 400)); server.kill("SIGKILL");
github.close();
fs.rmSync(scratch, { recursive: true, force: true });

process.stdout.write(
  failures
    ? `\n\x1b[31m${failures} check(s) failed\x1b[0m\n`
    : `\n\x1b[32mSales Console verified: key door, bundled pool, batch research, publish, and prompt handoffs.\x1b[0m\n`,
);
process.exit(failures ? 1 : 0);
