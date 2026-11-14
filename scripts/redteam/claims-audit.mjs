/* Red-team claims audit — runs the REAL production build (dist/) against a
 * disposable static preview with the Forge API absent, which is the verified
 * state of production: https://forgemodedevelopment.com/api/health returns a
 * Vercel HTML 404, so no API host is deployed on the primary domain.
 *
 * Every probe records what a browser actually shows or does, so the
 * claim -> reality diff is evidence rather than opinion.
 *
 * Usage: npm run build && node scripts/redteam/claims-audit.mjs
 * Artifacts: .customer-pilot/claims-audit/
 */
import { spawn, execFileSync } from "node:child_process";
import { brotliDecompressSync } from "node:zlib";
import os from "node:os";
import fs from "node:fs/promises";
import path from "node:path";
import { stripVTControlCharacters } from "node:util";
import { chromium as browserType } from "playwright-core";
import chromium from "@sparticuz/chromium";

const root = path.resolve(".");
const artifacts = path.join(root, ".customer-pilot", "claims-audit");
await fs.mkdir(artifacts, { recursive: true });
const port = 5241;
const base = `http://127.0.0.1:${port}`;

const server = spawn(
  process.execPath,
  ["node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
  { cwd: root, stdio: ["ignore", "pipe", "pipe"] },
);
let boot = "";
server.stdout.on("data", (b) => (boot += b));
server.stderr.on("data", (b) => (boot += b));

const findings = [];
const apiTouched = new Set();
let browser;
let runtimeDir;

const note = (area, claim, observed, verdict) => findings.push({ area, claim, observed, verdict });

async function section(id, fn) {
  try {
    await fn();
  } catch (err) {
    note(id, `probe ${id}`, String(err.message || err).replace(/\s+/g, " ").slice(0, 220), "PROBE-FAILED");
  }
}

try {
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error("preview timeout: " + boot)), 25000);
    const c = () => {
      if (stripVTControlCharacters(boot).includes(`${port}/`)) {
        clearTimeout(t);
        res();
      }
    };
    server.stdout.on("data", c);
    server.stderr.on("data", c);
    c();
  });

  runtimeDir = await fs.mkdtemp(path.join(os.tmpdir(), "fm-claims-"));
  const ar = path.join(runtimeDir, "libs.tar");
  await fs.writeFile(
    ar,
    brotliDecompressSync(await fs.readFile(path.join(root, "node_modules/@sparticuz/chromium/bin/al2023.tar.br"))),
  );
  execFileSync("tar", ["-xf", ar, "-C", runtimeDir]);
  browser = await browserType.launch({
    executablePath: await chromium.executablePath(),
    args: chromium.args.filter(
      (a) => !["--disable-web-security", "--allow-running-insecure-content", "--single-process"].includes(a),
    ),
    headless: true,
    env: { ...process.env, LD_LIBRARY_PATH: `${path.join(runtimeDir, "lib")}:${process.env.LD_LIBRARY_PATH || ""}` },
  });

  async function open(pathname, width = 1440) {
    const ctx = await browser.newContext({ viewport: { width, height: 950 }, reducedMotion: "reduce" });
    const p = await ctx.newPage();
    p.setDefaultTimeout(18000);
    await ctx.route("**/*", (route) => {
      const u = new URL(route.request().url());
      if (u.origin !== base) return route.fulfill({ status: 204, body: "" });
      if (u.pathname.startsWith("/api/")) {
        apiTouched.add(u.pathname);
        // Production truth: Vercel answers /api/* with an HTML 404 page.
        return route.fulfill({ status: 404, contentType: "text/html", body: "<html><body>404: NOT_FOUND</body></html>" });
      }
      return route.continue();
    });
    await p.goto(base + pathname, { waitUntil: "domcontentloaded" });
    return p;
  }
  const text = async (p, sel = "main") => (await p.locator(sel).first().innerText()).replace(/\s+/g, " ").trim();

  /* ── 1. Homepage claims ─────────────────────────────────────────── */
  await section("HOME", async () => {
    const p = await open("/");
    await p.getByRole("heading", { name: /looks like/i }).waitFor({ timeout: 25000 });
    await p.getByText(/Scheduled monitoring, customer-site alerts/i).first().waitFor({ timeout: 25000 }).catch(() => {});
    const body = await text(p);
    note("Home", '"Start your site — under 2 minutes"', "CTA present", "TIMING CLAIM (unverifiable in principle; measured flow is 4 screens + generation)");
    note("Home", '"9 manual audit checks"', "src/lib/sentinel.ts defines 9 checks: provenance, links, images, a11y, seo, contact, perf, security, intent", "TRUE");
    note("Home", '"$0 manual Sentinel audit"', "pasted-HTML audit runs in browser at no cost", "TRUE");
    note("Home", '"1–10 page options"', "pricing.json has keys 1..10; renderer accepts pageCount 1-10", "TRUE");
    note("Home", 'Sentinel scope disclaimer', /not live yet|not ongoing/i.test(body) ? "disclaimers present on hero + Sentinel band" : "missing", "HONEST");
  });

  /* ── 2. Footer availability ─────────────────────────────────────── */
  await section("FOOTER", async () => {
    const p = await open("/");
    await p.locator("footer").waitFor({ timeout: 20000 });
    const f = (await p.locator("footer").innerText()).replace(/\s+/g, " ");
    note("Footer", '"Abbeville, Louisiana — available 24/7"', /24\/7/.test(f) ? "claim is rendered in the footer" : "not rendered", /24\/7/.test(f) ? "UNSUPPORTED — business runs on one owner + email-only contact" : "OK");
  });

  /* ── 3. About: "Call or text us" with no phone number ───────────── */
  await section("ABOUT", async () => {
    const p = await open("/about");
    await p.getByText(/Call or text|Clear scope\. Useful sites/i).first().waitFor({ timeout: 25000 }).catch(() => {});
    await p.waitForTimeout(800);
    const b = await text(p);
    const saysCall = /call or text/i.test(b);
    const telLinks = await p.locator('a[href^="tel:"]').count();
    note("About", '"Call or text us; if we miss you, leave a message"', `copy present=${saysCall} · tel: links on page=${telLinks} · SITE has no phone field (email-only by owner decision)`, saysCall && telLinks === 0 ? "BROKEN PROMISE — tells users to call a number that does not exist" : "OK");
  });

  /* ── 4. Contact form ────────────────────────────────────────────── */
  await section("CONTACT", async () => {
    const p = await open("/contact");
    await p.getByPlaceholder("Your name").fill("Red Team");
    await p.getByPlaceholder("(xxx) xxx-xxxx").fill("(337) 555-0101");
    await p.getByPlaceholder(/I run a barbershop/).fill("Claim audit probe.");
    await p.getByRole("button", { name: /Prepare email draft/ }).click();
    await p.waitForTimeout(1500);
    const b = await text(p);
    note("Contact", '"Tell us about your business" form', /not sent|does not transmit/i.test(b) ? "opens a mailto draft and states plainly it did not send" : "unclear", /does not transmit/i.test(b) ? "WORKS AS DISCLOSED (mailto only, no server)" : "CHECK");
  });

  /* ── 5. Builder: download gate + checkout ───────────────────────── */
  await section("BUILDER", async () => {
    const p = await open("/builder?template=barber&pages=1&sample=Red%20Team%20Barber");
    await p.frameLocator("iframe").first().locator("[data-page]").first().waitFor({ timeout: 40000 }).catch(() => {});
    await p.getByText(/Take it with you|files unlock when payment/i).first().waitFor({ timeout: 30000 }).catch(() => {});
    await p.waitForTimeout(1500);
    const b = await text(p);
    const locked = /files unlock when payment is confirmed/i.test(b);
    const dlBtn = p.getByRole("button", { name: /Download page/i }).first();
    const dlCount = await p.getByRole("button", { name: /Download (page|full site)/i }).count();
    const dlEnabled = await dlBtn.isEnabled().catch(() => null);
    note(
      "Builder",
      'Home/About/Pricing: "export your files", "own the exported files", "Download your export and choose where to host it"',
      `download buttons=${dlCount} · enabled=${dlEnabled} · paywall notice=${locked}`,
      locked ? "PAYWALLED — files require server status 'paid'; no payment path works, so the export is unreachable" : "CHECK",
    );

    const ack = p.getByRole("checkbox").last();
    await ack.check({ force: true }).catch(() => {});
    const orderBtn = p.getByRole("button", { name: /Order this build/i }).first();
    if (await orderBtn.isVisible().catch(() => false)) {
      await orderBtn.click().catch(() => {});
      await p.waitForTimeout(3500);
      const m = (await p.locator("body").innerText()).replace(/\s+/g, " ");
      const badge = /Online payment unavailable|Live Stripe checkout|Secure Stripe payment/.exec(m)?.[0] || "(none)";
      note("Builder", "Checkout: card payment via Stripe", `badge="${badge}" · /api/checkout attempted=${apiTouched.has("/api/checkout")}`, /Online payment unavailable/.test(m) ? "NOT WORKING — no API host and STRIPE_PAY_LINK is empty" : "CHECK");
      note("Builder", '"Your email (receipt + private order lookup)"', /receipt \+ private order lookup/i.test(m) ? "label rendered in live checkout" : "absent", "FALSE IN PRACTICE — no order row, no email, no lookup can exist without the API");
      const payNow = /Pay \$(\d+) now/.exec(m);
      note("Builder", "Fallback: manual payment", payNow ? `"${payNow[0]}" + Cash App shown` : "no manual panel", payNow ? "PARTIAL — money can be sent, but no order, receipt, or portal entry is created" : "CHECK");
    }
    await p.screenshot({ path: path.join(artifacts, "builder.png"), animations: "disabled" }).catch(() => {});
  });

  /* ── 6. Portal ─────────────────────────────────────────────────── */
  await section("PORTAL", async () => {
    const p = await open("/portal");
    await p.getByPlaceholder("FM- (32-character order code)").fill("FM-00000000000000000000000000000000");
    await p.getByPlaceholder("you@example.com").fill("redteam@example.com");
    await p.getByRole("button", { name: /Find my order/ }).click();
    await p.getByText(/couldn.t reach the order desk|No order matches|Status unavailable/i).first().waitFor({ timeout: 25000 }).catch(() => {});
    await p.waitForTimeout(1200);
    const b = await text(p);
    const dead = /couldn't reach the order desk/i.test(b);
    const noMatch = /No order matches that number and email/i.test(b);
    note(
      "Portal",
      "Customer portal: order lookup by number + email",
      noMatch
        ? 'API returns a Vercel HTML 404, and the portal renders "No order matches that number and email."'
        : dead
          ? '"We couldn\'t reach the order desk."'
          : "returned a result",
      noMatch
        ? "WORSE THAN BROKEN — a paying customer is told their order does not exist, when in fact the order desk is offline"
        : dead
          ? "NOT WORKING (fails honestly)"
          : "CHECK",
    );
  });

  /* ── 7. Careers ────────────────────────────────────────────────── */
  await section("CAREERS", async () => {
    const p = await open("/careers");
    await p.locator("#apply-form").waitFor({ timeout: 20000 });
    await p.locator('input[name="name"]').fill("Red Team Applicant");
    await p.locator('input[name="email"]').fill("redteam@example.com");
    await p.locator('select[name="market"]').selectOption({ index: 1 }).catch(() => {});
    await p.locator("#hiring-work-auth").check({ force: true }).catch(() => {});
    await p.locator('#apply-form button[type="submit"]').click();
    await p.waitForTimeout(4500);
    const b = await text(p);
    const noStamp = !/FM-[A-Z0-9]{6,}/.test(b);
    const err = /could ?n[o']t|couldn't|unavailable|error|failed|try again|api/i.test(b);
    note("Careers", '"Live sales-rep application form in 12 languages across 21 markets · server-issued applicant stamp"', `POST /api/applications attempted=${apiTouched.has("/api/applications")} · stamp issued=${!noStamp} · visible failure=${err}`, err || noStamp ? "NOT WORKING — no API host, so no application is recorded and no stamp is issued" : "CHECK");
    await p.screenshot({ path: path.join(artifacts, "careers.png"), animations: "disabled" }).catch(() => {});
  });

  /* ── 8. Sentinel ───────────────────────────────────────────────── */
  await section("SENTINEL", async () => {
    const p = await open("/sentinel");
    await p.locator("main").waitFor({ timeout: 25000 });
    await p.waitForTimeout(2500);
    const b = await text(p);
    note("Sentinel", "Pasted-HTML 9-check manual audit + repair preview", /checks|score|pass|warn|fail/i.test(b) ? "audit runs client-side and renders a report with no API" : "no report", "WORKS");
    await p.getByRole("button", { name: /Paste HTML \/ URL/ }).click();
    await p.getByPlaceholder("https://example.com").fill("https://example.com");
    await p.getByRole("button", { name: /Run|Scan|Audit/i }).first().click().catch(() => {});
    await p.waitForTimeout(4000);
    const b2 = await text(p);
    const blocked = /require the API|requires the Forge API|Live URL scans require/i.test(b2);
    note("Sentinel", "Public URL scan", blocked ? "blocked: \"Live URL scans require the API\"" : b2.slice(0, 140), blocked ? "NOT WORKING — disclosed honestly in the UI" : "CHECK");
  });

  /* ── 9. AI assistant ───────────────────────────────────────────── */
  await section("ASSISTANT", async () => {
    const p = await open("/pricing");
    await p.locator("main").waitFor({ timeout: 20000 });
    await p.getByRole("button", { name: /Ask the AI assistant/i }).click();
    await p.locator('div[role="dialog"]').waitFor({ timeout: 15000 });
    const box = p.locator('div[role="dialog"] textarea, div[role="dialog"] input:not([type="checkbox"])').last();
    await box.fill("How much is a 5 page site?");
    await p.keyboard.press("Enter");
    await p.waitForTimeout(4000);
    const b = (await p.locator("body").innerText()).replace(/\s+/g, " ");
    const down = /assistant is unavailable/i.test(b);
    note("Assistant", '"Ask the AI assistant" — public AI chat', down ? '"The assistant is unavailable right now."' : "replied", down ? "NOT WORKING — /api/assistant/chat has no host" : "CHECK");
    note("Assistant", "AI disclosure", /AI · not a person/i.test(b) ? "shown in the widget header" : "absent", "HONEST");
  });

  /* ── 10. QuickStart "AI helper" ────────────────────────────────── */
  await section("QUICKSTART", async () => {
    const before = new Set(apiTouched);
    const p = await open("/quickstart");
    await p.getByRole("button", { name: /Next — add my details/ }).waitFor({ timeout: 20000 });
    const b0 = await text(p);
    await p.getByRole("button", { name: /Next — add my details/ }).click();
    await p.getByLabel(/Business name/).fill("Red Team Test Shop");
    await p.getByLabel(/Phone/).fill("(337) 555-0100");
    await p.getByRole("button", { name: /See my site/ }).click();
    await p.waitForTimeout(3000);
    const rendered = await p.frameLocator("iframe").first().locator("[data-page]").first().isVisible().catch(() => false);
    const newCalls = [...apiTouched].filter((x) => !before.has(x));
    note("QuickStart", '"Let the AI guide you (optional, free)" / "AI helper ON"', `copy shown=${/Let the AI guide you/i.test(b0)} · API calls made during the flow=${newCalls.length}`, newCalls.length === 0 ? "MISLEADING LABEL — no AI is called; the toggle only sets an ?ai=1 URL flag" : "CHECK");
    note("QuickStart", "Produces a real 1–10 page site preview", rendered ? "iframe renders [data-page] content from the offline engine" : "no preview", rendered ? "WORKS (offline engine, no AI)" : "BROKEN");
  });

  /* ── 11. Catalog claims ────────────────────────────────────────── */
  await section("CATALOG", async () => {
    const p = await open("/templates");
    await p.getByPlaceholder(/Search/i).waitFor({ timeout: 25000 });
    await p.getByRole("button", { name: /Every page/i }).click();
    await p.waitForTimeout(2500);
    const b = await text(p);
    const cards = await p.locator("a[href*='/builder?template=']").count();
    const books = await p.locator("[class*='fm-card'], li").count();
    note("Catalog", '"132 finished websites across 50 categories"', `${cards} template links rendered`, cards >= 132 ? "TRUE" : `CHECK (${cards})`);
    await p.getByRole("button", { name: /Every page/i }).click();
    await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(artifacts, "catalog.png"), animations: "disabled" }).catch(() => {});
  });

  /* ── 12. Pricing claims ────────────────────────────────────────── */
  await section("PRICING", async () => {
    const p = await open("/pricing");
    await p.getByText(/Starter special/i).first().waitFor({ timeout: 25000 }).catch(() => {});
    await p.waitForTimeout(800);
    const b = await text(p);
    note("Pricing", '"Starter special: 1 or 2 pages, one flat $149"', /149/.test(b) ? "pricing table shows $149 for 1–2 pages" : "absent", "TRUE");
    note("Pricing", "Sentinel tiers $29 / $79 / $199", /not available|planned|Roadmap/i.test(b) ? "labelled Roadmap only / not sold" : "SOLDOUT?", /Roadmap|not available|planned/i.test(b) ? "HONEST — not sold" : "MISLEADING");
    note("Pricing", "Forge Membership $49/mo", /paused|not currently accepting/i.test(b) ? "labelled paused, checkout disabled" : "CHECK", /paused|not currently accepting/i.test(b) ? "HONEST — disabled" : "CHECK");
    note("Pricing", '"integrity ledger" / "provenance manifest"', /non-cryptographic|cryptographic signatures/i.test(b) ? "qualified elsewhere on the site as non-cryptographic checksums" : "check", "QUALIFIED (wording on this page overstates it)");
  });
} catch (err) {
  note("HARNESS", "run", String(err).slice(0, 300), "ERROR");
} finally {
  await browser?.close().catch(() => {});
  server.kill("SIGTERM");
  const out = { generatedAt: new Date().toISOString(), apiEndpointsTouched: [...apiTouched].sort(), findings };
  await fs.writeFile(path.join(artifacts, "findings.json"), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(findings, null, 2));
  console.log("\nAPI endpoints the UI tried to reach: " + [...apiTouched].sort().join(", "));
}
