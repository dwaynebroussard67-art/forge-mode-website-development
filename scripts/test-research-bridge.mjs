#!/usr/bin/env node
/* ── Research bridge end-to-end ───────────────────────────────────────
 * Stands a mock research portal and a mock GitHub in front of the real
 * API server and drives every socket-1 and socket-2 path:
 *
 *   status → feed → intel → request
 *
 * The point is to prove the pipe actually carries a payload. The research
 * repo's own INTEGRATION_STATUS.md says "no socket has ever carried a real
 * payload"; this script is what makes that sentence false for socket 1.
 *
 *   node scripts/test-research-bridge.mjs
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

/* ── fixture: one conforming envelope, built to the real contract ──── */
const SLUG = "bertrands-plumbing-heating";
const intel = (over = {}) => ({
  schema: "forge-mode-intel/1",
  generated: "2026-10-06",
  source: { repo: "dwaynebroussard67-art/Forge-mode-research", packet: `packets/2026-09-29-${SLUG}.md`, slug: SLUG },
  business: {
    name: "Bertrand's Plumbing & Heating", category: "plumbing and heating contractor",
    city: "Abbeville", state: "LA", address: "8401 Bertrand Rd, Abbeville, LA 70510",
    founded_text: '1978 (BBB "Business Started: 1/1/1978")', founded_year: "1978",
  },
  contact: { phone: "(337) 893-8949", phone_field: "(337) 893-8949", email: "not found — use phone" },
  verification: { "privately owned": "verified", "5+ years in business": "verified", "no strong web presence": "verified" },
  sections: {
    identity_md: "| Field | Value |\n|---|---|\n| Name | Bertrand's |",
    params_md: "| Parameter | Status |\n|---|---|\n| privately owned | verified |",
    web_audit_md: "- `bertrandsplumbing.com` resolves but serves an unrelated parking page.",
    why_md: "A 48-year-old sole proprietorship with no working site.",
    outreach_md: "| Phone | (337) 893-8949 |",
    site_plan_md: "- Pages: Home, Services, About, Contact",
    evidence_md: "| 1 | BBB | https://example.com | 2026-10-06 | ownership |",
  },
  markdown: "# Research Packet — Bertrand's Plumbing & Heating\n\nfull packet body",
  ...over,
});

const candidate = (slug = SLUG, name = "Bertrand's Plumbing & Heating") => ({
  slug, name, city: "Abbeville", state: "LA", category: "plumbing and heating contractor",
  phone: "(337) 893-8949", founded_year: 1978,
  packet: `packets/2026-09-29-${slug}.md`, intel: `intel/${slug}.json`,
});

let PORTAL_FEED = { schema: "forge-mode-feed/1", generated: "2026-10-06", count: 3, candidates: [candidate(), candidate("auto-go-transmissions", "Auto Go Transmissions"), candidate("copy-services-inc", "Copy Services Inc")] };
let portalHits = { feed: 0, intel: 0, withEtag: 0, githubIssues: 0 };
let portalScenario = "ok"; // ok | malformed | unauthorized | down

const portal = createServer((req, res) => {
  if (portalScenario === "down") { req.socket.destroy(); return; }
  if (portalScenario === "unauthorized") { res.writeHead(401, { "content-type": "application/json" }); return res.end('{"error":"no"}'); }

  if (req.url.startsWith("/feed.json")) {
    portalHits.feed += 1;
    if (req.headers["if-none-match"]) portalHits.withEtag += 1;
    let body = PORTAL_FEED;
    if (portalScenario === "malformed") body = { schema: "forge-mode-feed/1", candidates: [{ slug: "x y z", name: 42 }] };
    const payload = JSON.stringify(body);
    const etag = `"${crypto.createHash("sha1").update(payload).digest("hex")}"`;
    if (req.headers["if-none-match"] === etag) { res.writeHead(304); return res.end(); }
    res.writeHead(200, { "content-type": "application/json", etag });
    return res.end(payload);
  }
  const m = req.url.match(/^\/intel\/([^/]+)\.json$/);
  if (m) {
    portalHits.intel += 1;
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify(intel({ source: { ...intel().source, slug: m[1] } })));
  }
  res.writeHead(404, { "content-type": "application/json" });
  res.end('{"error":"not found"}');
});

const github = createServer((req, res) => {
  if (req.method === "POST" && req.url === "/repos/dwaynebroussard67-art/Forge-mode-research/issues") {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      portalHits.githubIssues += 1;
      portalHits.lastIssue = JSON.parse(raw);
      const authorized = String(req.headers.authorization || "").includes("ghp_test");
      if (!authorized) { res.writeHead(401, { "content-type": "application/json" }); return res.end('{"message":"Bad credentials"}'); }
      res.writeHead(201, { "content-type": "application/json" });
      res.end(JSON.stringify({ number: 42, html_url: "https://github.com/dwaynebroussard67-art/Forge-mode-research/issues/42" }));
    });
    return;
  }
  res.writeHead(404); res.end("{}");
});

const listen = (s) => new Promise((r) => s.listen(0, "127.0.0.1", () => r(s.address().port)));
const portalPort = await listen(portal);
const portalBase = `http://127.0.0.1:${portalPort}`;
const githubPort = await listen(github);
const githubBase = `http://127.0.0.1:${githubPort}`;

/* ── scratch data dir + accounts ───────────────────────────────────── */
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "fm-research-"));
const account = (user, role, pass) => {
  const salt = crypto.randomBytes(16).toString("hex");
  return {
    user, name: user, role, salt,
    hash: crypto.pbkdf2Sync(pass, salt, 50000, 64, "sha512").toString("hex"),
    tokenVersion: 0, passwordChangedAt: new Date().toISOString(),
  };
};
const PASS = { rep: crypto.randomBytes(18).toString("base64url"), trainee: crypto.randomBytes(18).toString("base64url") };
fs.writeFileSync(path.join(scratch, "staff.json"), JSON.stringify({ accounts: [account("rep", "rep", PASS.rep), account("trainee", "trainee", PASS.trainee)] }, null, 2));

const freePort = () => new Promise((r) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
const apiPort = await freePort();
const api = `http://127.0.0.1:${apiPort}`;

function boot(env) {
  const p = spawn(process.execPath, [path.join(ROOT, "server", "index.mjs")], {
    cwd: ROOT,
    env: {
      ...process.env, NODE_ENV: "test", PORT: String(apiPort), FM_DATA_DIR: scratch,
      FM_SERVER_SECRET: "research-bridge-test-secret-32-characters",
      FM_RESEARCH_PORTAL_BASE: portalBase,
      FM_RESEARCH_REPO: "dwaynebroussard67-art/Forge-mode-research",
      ...env,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  p.stdout.on("data", () => {}); p.stderr.on("data", () => {});
  return p;
}

async function waitHealth(ms = 20000) {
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
const asRep = (p, opts = {}) => call(p, { ...opts, headers: { authorization: `Bearer ${repToken}`, "content-type": "application/json", ...(opts.headers || {}) } });

/* ── start ─────────────────────────────────────────────────────────── */
let server = boot({ GITHUB_TOKEN: "" });
if (!(await waitHealth())) { process.stdout.write("  ✗ API failed to boot\n"); process.exit(1); }

const login = await call("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user: "rep", pass: PASS.rep }) });
const repToken = login.body.token;
check("rep can sign in", Boolean(repToken));

/* ── 1. status ────────────────────────────────────────────────────── */
section("1. Status — the console can tell what is wired");
let st = await asRep("/api/research/status");
check("status names the portal as configured", st.body.configured === true);
check("status reports the base it will fetch", String(st.body.base || "").startsWith("http"));
check("status reports socket 2 (requests) as not configured", st.body.requests?.configured === false, `tokenSet=${st.body.requests?.tokenSet}`);

/* ── 2. feed ──────────────────────────────────────────────────────── */
section("2. Feed — socket 1 carries a payload");
portalHits = { feed: 0, intel: 0, withEtag: 0, githubIssues: 0 };
const feed = await asRep("/api/research/feed");
check("feed returns ok", feed.body.ok === true, feed.body.reason || "");
check("feed carries all three candidates", feed.body.count === 3, `count=${feed.body.count}`);
check("candidate fields survive the crossing", feed.body.candidates?.[0]?.phone === "(337) 893-8949");
check("the portal was fetched exactly once", portalHits.feed === 1, `hits=${portalHits.feed}`);

const feed2 = await asRep("/api/research/feed");
check("a second read is served from cache", feed2.body.cached === true);
check("the portal was not fetched again", portalHits.feed === 1, `hits=${portalHits.feed}`);

const feed3 = await asRep("/api/research/feed?refresh=1");
check("?refresh=1 re-checks the portal", portalHits.feed === 2, `hits=${portalHits.feed}`);
check("the re-check sent If-None-Match", portalHits.withEtag >= 1, `etag requests=${portalHits.withEtag}`);

/* ── 3. intel ─────────────────────────────────────────────────────── */
section("3. Intel — one envelope, validated");
const one = await asRep(`/api/research/intel/${SLUG}`);
check("intel returns ok", one.body.ok === true, one.body.reason || "");
check("envelope keeps its schema tag", one.body.intel?.schema === "forge-mode-intel/1");
check("the pitch is present (why_md)", String(one.body.intel?.sections?.why_md || "").length > 10);
check("the page plan is present (site_plan_md)", String(one.body.intel?.sections?.site_plan_md || "").length > 10);
check("all three parameters are marked verified", Object.values(one.body.intel?.verification || {}).every((v) => v === "verified"));
check("the markdown fallback survived", String(one.body.intel?.markdown || "").includes("Research Packet"));
check("a second read is cached", (await asRep(`/api/research/intel/${SLUG}`)).body.cached === true);

/* ── 4. boundaries ────────────────────────────────────────────────── */
section("4. Boundaries — what must not get through");
const trav = await asRep("/api/research/intel/..%2f..%2f..%2fetc%2fpasswd");
check("path traversal in a slug is refused", trav.status === 400 && trav.body.reason === "invalid-slug", `status=${trav.status} reason=${trav.body.reason}`);

const noAuth = await call("/api/research/feed");
check("an anonymous read is refused", noAuth.status === 401, `status=${noAuth.status}`);

const tl = await call("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user: "trainee", pass: PASS.trainee }) });
const traineeRead = await call("/api/research/feed", { headers: { authorization: `Bearer ${tl.body.token}` } });
check("a trainee cannot read rep research", traineeRead.status === 403, `status=${traineeRead.status}`);

/* ── 5. a malformed feed is refused, not shown ────────────────────── */
section("5. Contract — a drifted factory is reported, not rendered");
portalScenario = "malformed";
const bad = await asRep("/api/research/feed?refresh=1");
check("a non-conforming feed is refused", bad.body.ok === false && bad.body.reason === "research-contract-violation", `reason=${bad.body.reason}`);
check("the specific violations are named", Array.isArray(bad.body.problems) && bad.body.problems.length > 0, `${bad.body.problems?.length || 0} problems`);
check("the console is told the factory drifted", bad.status === 502, `status=${bad.status}`);
portalScenario = "ok";

/* ── 6. requests → GitHub (socket 2) ──────────────────────────────── */
section("6. Research requests — the rep never needs a GitHub account");
const unfiled = await asRep("/api/research/requests", { method: "POST", body: JSON.stringify({ business: "Thibodeaux Hardware", city: "Erath", trade: "hardware store" }) });
check("with no token the request is refused honestly", unfiled.body.ok === false && unfiled.body.reason === "github-not-configured", `reason=${unfiled.body.reason}`);
const recorded = JSON.parse(fs.readFileSync(path.join(scratch, "research-requests.json"), "utf8"));
check("the rep's request is still recorded locally", recorded.length === 1 && recorded[0].business === "Thibodeaux Hardware");
check("and it is marked not-filed", recorded[0].filed === false);

/* restart with a token, as a configured server would run */
server.kill("SIGTERM"); await new Promise((r) => setTimeout(r, 400)); server.kill("SIGKILL");
server = boot({ GITHUB_TOKEN: "ghp_test_token", FM_GITHUB_API_BASE: githubBase });
await waitHealth();
const repToken2 = (await call("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user: "rep", pass: PASS.rep }) })).body.token;

st = await call("/api/research/status", { headers: { authorization: `Bearer ${repToken2}` } });
check("status now reports socket 2 configured", st.body.requests?.configured === true);

/* the actual filing — the whole point of socket 2 */
portalHits.githubIssues = 0;
const filed = await call("/api/research/requests", {
  method: "POST",
  headers: { authorization: `Bearer ${repToken2}`, "content-type": "application/json" },
  body: JSON.stringify({ business: "Thibodeaux Hardware", city: "Erath", trade: "hardware store", notes: "Owner mentioned wanting a site." }),
});
check("the request is filed", filed.body.ok === true, JSON.stringify(filed.body).slice(0, 120));
check("GitHub received exactly one issue", portalHits.githubIssues === 1, `issues=${portalHits.githubIssues}`);
check("the issue title follows the contract", portalHits.lastIssue?.title === "Research request: Thibodeaux Hardware", portalHits.lastIssue?.title);
check("the issue carries the research-queue label", (portalHits.lastIssue?.labels || []).includes("research-queue"));
check("the body names the rep", String(portalHits.lastIssue?.body || "").includes("rep"));
check("the body states the three-parameter definition of done", String(portalHits.lastIssue?.body || "").includes("no strong web presence"));
check("the issue number comes back to the console", filed.body.number === 42 && String(filed.body.url).endsWith("/issues/42"));

const row = JSON.parse(fs.readFileSync(path.join(scratch, "research-requests.json"), "utf8"))[0];
check("the local record marks it filed", row.filed === true && row.issueNumber === 42);

/* a missing business name must be refused before anything is filed */
portalHits.githubIssues = 0;
const empty = await call("/api/research/requests", { method: "POST", headers: { authorization: `Bearer ${repToken2}`, "content-type": "application/json" }, body: JSON.stringify({ city: "Erath" }) });
check("a request with no business name is refused", empty.body.ok === false && empty.body.reason === "business-required");
check("and nothing was filed", portalHits.githubIssues === 0);

/* ── 7. no live portal — the bundled snapshot serves ──────────────── */
section("7. No portal configured — bundled research-data/ snapshot serves instead");
server.kill("SIGTERM"); await new Promise((r) => setTimeout(r, 400)); server.kill("SIGKILL");
server = boot({ FM_RESEARCH_PORTAL_BASE: "" });
await waitHealth();
const t3 = (await call("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user: "rep", pass: PASS.rep }) })).body.token;
const unconf = await call("/api/research/feed", { headers: { authorization: `Bearer ${t3}` } });
check("bundled feed serves when no portal is configured", unconf.body.ok === true && unconf.body.source === "bundled", `source=${unconf.body.source} reason=${unconf.body.reason}`);
check("bundled feed carries the vendored candidates", Array.isArray(unconf.body.candidates) && unconf.body.candidates.length >= 10, `count=${unconf.body.count}`);
const bundledOne = await call("/api/research/intel/winmill-tires", { headers: { authorization: `Bearer ${t3}` } });
check("bundled intel envelope serves", bundledOne.body.ok === true && bundledOne.body.intel?.schema === "forge-mode-intel/1", `reason=${bundledOne.body.reason}`);
const unconfStatus = await call("/api/research/status", { headers: { authorization: `Bearer ${t3}` } });
check("status says configured:false (no live portal)", unconfStatus.body.configured === false);
check("status names the bundled source", unconfStatus.body.source === "bundled" && unconfStatus.body.bundled?.available === true);

/* With the snapshot explicitly disabled, the old named reason returns —
 * an unconfigured console must never render a silent empty list. */
server.kill("SIGTERM"); await new Promise((r) => setTimeout(r, 400)); server.kill("SIGKILL");
server = boot({ FM_RESEARCH_PORTAL_BASE: "", FM_RESEARCH_BUNDLED: "false" });
await waitHealth();
const t3b = (await call("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user: "rep", pass: PASS.rep }) })).body.token;
const noBundled = await call("/api/research/feed", { headers: { authorization: `Bearer ${t3b}` } });
check("bundled disabled returns the named not-configured reason", noBundled.body.ok === false && noBundled.body.reason === "research-not-configured", `reason=${noBundled.body.reason}`);

/* ── 8. unreachable portal ────────────────────────────────────────── */
section("8. Unreachable portal");
server.kill("SIGTERM"); await new Promise((r) => setTimeout(r, 400)); server.kill("SIGKILL");
server = boot({ FM_RESEARCH_PORTAL_BASE: "http://127.0.0.1:1" });
await waitHealth();
const t4 = (await call("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user: "rep", pass: PASS.rep }) })).body.token;
const dead = await call("/api/research/feed", { headers: { authorization: `Bearer ${t4}` } });
check("a dead portal is reported as unreachable", dead.body.ok === false && dead.body.reason === "research-unreachable", `reason=${dead.body.reason}`);

server.kill("SIGTERM"); await new Promise((r) => setTimeout(r, 400)); server.kill("SIGKILL");
portal.close(); github.close();
fs.rmSync(scratch, { recursive: true, force: true });

process.stdout.write(
  failures
    ? `\n\x1b[31m${failures} check(s) failed\x1b[0m\n`
    : `\n\x1b[32mResearch bridge verified: feed, intel, caching, boundaries, contract enforcement, requests, and every unconfigured path.\x1b[0m\n`
);
process.exit(failures ? 1 : 0);
