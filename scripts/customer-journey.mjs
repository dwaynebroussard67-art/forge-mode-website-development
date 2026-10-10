/* Customer journey walkthrough — plays a local business owner going from
 * landing on the site to submitting an order request and checking its status,
 * and reports friction at every step.
 *
 *   node scripts/customer-journey.mjs          (needs `npm start` running)
 *
 * It drives the REAL bundle in jsdom with user-like events (typed input,
 * clicks, route changes) and hits the configured API for orders/codes,
 * so every finding below is something a person would actually experience.
 */
import { build } from "vite";
import crypto from "node:crypto";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, ".journey");
const BASE = process.env.SMOKE_URL || "http://localhost:5173";
const API = process.env.FORGE_API || "http://localhost:8787";
if (!new Set(["localhost", "127.0.0.1", "::1"]).has(new URL(API).hostname)) {
  throw new Error("The customer journey fixture may only target a local API, never a deployed server.");
}
const dataDir = path.join(ROOT, "server/data");
const ordersFile = path.join(dataDir, "orders.json");
const staffFile = path.join(dataDir, "staff.json");
const ordersBackup = fs.existsSync(ordersFile) ? fs.readFileSync(ordersFile) : null;
const staffBackup = fs.existsSync(staffFile) ? fs.readFileSync(staffFile) : null;
const ownerPassword = crypto.randomBytes(24).toString("base64url");
const ownerSalt = crypto.randomBytes(16).toString("hex");
const ownerHash = crypto.pbkdf2Sync(ownerPassword, ownerSalt, 50000, 64, "sha512").toString("hex");
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(staffFile, JSON.stringify({ accounts: [{
  user: "journey-owner", name: "Journey Test Owner", role: "owner", salt: ownerSalt,
  hash: ownerHash, tokenVersion: 0, passwordChangedAt: new Date().toISOString(),
}] }, null, 2), { mode: 0o600 });
process.on("exit", () => {
  if (ordersBackup === null) fs.rmSync(ordersFile, { force: true });
  else fs.writeFileSync(ordersFile, ordersBackup);
  if (staffBackup === null) fs.rmSync(staffFile, { force: true });
  else fs.writeFileSync(staffFile, staffBackup);
});

/* the customer */
const SHOP = {
  businessName: "Ray's Tire & Alignment",
  address: "2212 Old容 Bacony Hwy, Abbeville, LA 70510",
  phone: "(337) 555-0199",
  email: "ray@raystire.com",
  vibe: "Straight talk, honest prices, been here since 1998",
  words: "If it ain't right, we don't charge you.",
  notes: "Family shop. Free coffee while you wait. Open 6 days.",
};
SHOP.address = "2212 Old Country Rd, Abbeville, LA 70510";

/* ── findings ───────────────────────────────────────────────────── */
const friction = [];
function note(step, severity, finding, evidence) {
  friction.push({ step, severity, finding, evidence });
  const c = { BLOCKER: "\x1b[41m\x1b[97m", HIGH: "\x1b[31m", MED: "\x1b[33m", LOW: "\x1b[36m" }[severity] ?? "";
  const reset = c ? "\x1b[0m" : "";
  process.stdout.write(`  ${c}[${severity}]${reset} ${finding}\n`);
  if (evidence) process.stdout.write(`         ${evidence}\n`);
}
const step = (n) => process.stdout.write(`\n\x1b[1m── ${n}\x1b[0m\n`);

/* ── build the real bundle ─────────────────────────────────────── */
process.stdout.write("building bundle…\n");
await build({
  root: ROOT,
  logLevel: "error",
  configFile: false,
  plugins: (await import("@vitejs/plugin-react")).default(),
  resolve: { alias: { "@": path.join(ROOT, "src") } },
  build: {
    outDir: ".journey",
    emptyOutDir: true,
    cssCodeSplit: false,
    minify: false,
    rollupOptions: { output: { format: "iife", inlineDynamicImports: true, entryFileNames: "app.js", assetFileNames: "app.[ext]" } },
  },
});
const js = fs.readFileSync(path.join(OUT, "app.js"), "utf8");
const cssFile = path.join(OUT, "app.css");
const css = fs.existsSync(cssFile) ? fs.readFileSync(cssFile, "utf8") : "";

const consoleErrors = [];
const virtualConsole = new VirtualConsole();
virtualConsole.on("jsdomError", (e) => {
  const m = String(e && e.message ? e.message : e);
  if (/Could not load|Not implemented|Could not parse CSS/i.test(m)) return;
  consoleErrors.push(m);
});
virtualConsole.on("error", (...a) => {
  const m = a.map(String).join(" ");
  if (/Could not parse CSS/i.test(m)) return;
  consoleErrors.push(m);
});

const shell = fs
  .readFileSync(path.join(ROOT, "index.html"), "utf8")
  .replace(/<script type="module" src="\/src\/main\.tsx"><\/script>/, "")
  .replace("</head>", `<style>${css}</style></head>`)
  .replace("</body>", `<script>window.__boot = function () {\n${js}\n};</script></body>`);

const dom = new JSDOM(shell, { url: BASE + "/", runScripts: "dangerously", resources: "usable", pretendToBeVisual: true, virtualConsole });
const { window } = dom;
window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
window.IntersectionObserver = class { constructor() { this.root = null; } observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
window.URL.createObjectURL = () => "blob:journey";
window.URL.revokeObjectURL = () => {};
window.scrollTo = () => {};
window.HTMLElement.prototype.scrollIntoView = function () {};
if (!window.MessageChannel) { const { MessageChannel } = await import("node:worker_threads"); window.MessageChannel = MessageChannel; }
window.fetch = async (input, init) => {
  const url = typeof input === "string" ? new URL(input, BASE).href : input;
  return globalThis.fetch(url, init);
};
window.Request = globalThis.Request; window.Response = globalThis.Response;
window.Headers = globalThis.Headers; window.AbortSignal = AbortSignal;
window.__boot();

const tick = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const settle = async (ms = 400) => { for (let i = 0; i < Math.ceil(ms / 50); i += 1) await tick(50); };
const doc = () => window.document;
/* Scope reads to <main> where it matters, and preserve block boundaries so
 * adjacent table cells like "$149" and "2 pages" don't become "$1492". */
const text = () => {
  const root = doc().querySelector("main") || doc().body;
  const blocks = new Set(["ARTICLE", "BLOCKQUOTE", "BR", "BUTTON", "DD", "DIV", "DL", "DT", "FIELDSET", "FIGCAPTION", "H1", "H2", "H3", "H4", "H5", "H6", "HR", "LABEL", "LI", "OL", "P", "SECTION", "TABLE", "TBODY", "TD", "TFOOT", "TH", "THEAD", "TR", "UL"]);
  const walk = (node) => {
    if (node.nodeType === window.Node.TEXT_NODE) return node.nodeValue || "";
    if (node.nodeType !== window.Node.ELEMENT_NODE) return "";
    const tag = node.tagName.toUpperCase();
    const pad = blocks.has(tag) ? " " : "";
    return pad + Array.from(node.childNodes).map(walk).join("") + pad;
  };
  return walk(root).replace(/\s+/g, " ").trim();
};
const priceTokens = () => [...new Set([...(text().match(/\$[\d,]+/g) || [])])];
const all = (s) => Array.from(doc().querySelectorAll(s));
const byText = (sel, needle) => all(sel).find((el) => (el.textContent || "").replace(/\s+/g, " ").toLowerCase().includes(needle.toLowerCase()));
const fieldByLabel = (needle) => {
  for (const label of all("label")) {
    const t = (label.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
    if (!t.startsWith(needle.toLowerCase())) continue;
    const el = label.querySelector("input, textarea, select");
    if (el) return el;
  }
  return all("input, textarea").find((el) => (el.getAttribute("placeholder") || "").toLowerCase().includes(needle.toLowerCase()));
};
const nativeSetter = (el) => {
  const proto = el.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  return Object.getOwnPropertyDescriptor(proto, "value").set;
};
const type = async (el, value) => {
  if (!el) throw new Error(`type target missing for value: ${String(value).slice(0, 32)}`);
  el.focus();
  nativeSetter(el).call(el, value);
  el.dispatchEvent(new window.Event("input", { bubbles: true }));
  el.dispatchEvent(new window.Event("change", { bubbles: true }));
  await tick(30);
};
let clicks = 0;
const click = async (el, label = "") => {
  if (!el) throw new Error(`click target missing: ${label}`);
  clicks += 1;
  el.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
  await tick(60); await settle(150);
};
const goto = async (p) => { window.history.pushState({}, "", p); window.dispatchEvent(new window.PopStateEvent("popstate", { state: {} })); await settle(300); };

await settle(700);

/* ═══════════════════════════════════════════════════════════════
   STEP 1 — a business owner lands on the site
   ═══════════════════════════════════════════════════════════════ */
step("STEP 1 · landing — what does Ray see first?");
{
  const t = text();
  process.stdout.write(`  headline: "${(doc().querySelector("h1")?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 120)}"\n`);
  process.stdout.write(`  price points on the page: ${priceTokens().join(", ") || "NONE"}\n`);
  const ctas = all("a,button").map((e) => (e.textContent || "").replace(/\s+/g, " ").trim()).filter((s) => s && s.length < 40);
  process.stdout.write(`  calls to action: ${[...new Set(ctas)].slice(0, 10).join(" | ")}\n`);

  if (!/\$/.test(t)) note("landing", "HIGH", "No price anywhere on the landing page", "A local owner has no anchor for whether this is affordable.");
  const startBuild = byText("a,button", "start a build");
  if (!startBuild) note("landing", "HIGH", "No primary 'start a build' CTA rendered as a button/link", "");
  if (consoleErrors.length) note("landing", "HIGH", `${consoleErrors.length} console error(s) on load`, consoleErrors[0]);
}

/* ═══════════════════════════════════════════════════════════════
   STEP 2 — can Ray understand the offer before committing?
   ═══════════════════════════════════════════════════════════════ */
step("STEP 2 · pricing page — understand the offer");
await goto("/pricing");
await settle(500);
{
  const t = text();
  process.stdout.write(`  price points: ${priceTokens().join(", ")}\n`);
  const products = ["one-time builds", "custom builds", "membership", "sentinel watch", "auto-heal", "agency"];
  const present = products.filter((p) => t.toLowerCase().includes(p));
  process.stdout.write(`  products on one page: ${present.length} (${present.join(", ")})\n`);

  /* A page can show many products honestly as long as it first reduces the
     choice to a few questions. That reduction is the thing to test for. */
  const chooser = /which of these is you|start here/i.test(t);
  const questionCards = all("a[href^='#']").filter((a) => /show me/i.test(a.textContent || ""));
  const anchorsResolve = questionCards.every((a) => !!doc().querySelector(a.getAttribute("href")));
  process.stdout.write(`  "which one is you" chooser: ${chooser ? "YES" : "NO"} · question cards: ${questionCards.length} · all anchors resolve: ${anchorsResolve}\n`);
  if (!chooser) {
    note("pricing", "HIGH", `${present.length} products priced on one page with no way to narrow the choice`, "The page never says who should buy which.");
  } else if (!questionCards.length) {
    note("pricing", "MED", "The chooser exists but nothing links to a plan", "");
  } else if (!anchorsResolve) {
    note("pricing", "HIGH", "A chooser card links to an anchor that doesn't exist", "");
  }
}

/* ═══════════════════════════════════════════════════════════════
   STEP 3 — templates: does browsing feel like a real shortlist?
   ═══════════════════════════════════════════════════════════════ */
step("STEP 3 · templates gallery — shortlisting");
await goto("/templates");
await settle(600);
{
  const cards = all("article, a[href^='/builder'], a[href*='builder']");
  process.stdout.write(`  template cards: ${cards.length}\n`);
  const t = text();
  const prices = [...new Set([...t.matchAll(/\$\d[\d,]*/g)].map((m) => m[0]))];
  process.stdout.write(`  prices on cards: ${prices.slice(0, 8).join(", ") || "NONE"}\n`);
  if (!prices.length) note("templates", "MED", "Template cards show no price", "Ray can't judge affordability until he opens each one.");
  /* This library is intentionally browsed as department shelves → category
     books, not as filter chips. Verify the actual category-book workflow. */
  const categoryCards = all("article.fm-card");
  const openBook = byText("button", "open the book");
  process.stdout.write(`  category books: ${categoryCards.length} · open-book controls: ${all("button").filter((b) => /open the book/i.test(b.textContent || "")).length}\n`);
  if (!categoryCards.length || !openBook) note("templates", "HIGH", "The category library has no usable book-opening path", "");
  else {
    await click(openBook, "open first template category");
    const bookPreview = doc().querySelector("iframe");
    if (!bookPreview?.getAttribute("srcdoc")) note("templates", "HIGH", "Opening a category does not show a real template preview", "");
    else process.stdout.write(`  first book opens a live HTML preview (${bookPreview.getAttribute("srcdoc").length} chars)\n`);
    await goto("/builder");
  }
}

/* ═══════════════════════════════════════════════════════════════
   STEP 4 — the build studio. This is the core.
   ═══════════════════════════════════════════════════════════════ */
step("STEP 4 · build studio — fill the brief");
await goto("/builder");
await settle(500);
{
  const t = text();
  if (!/brief/i.test(t)) note("builder", "HIGH", "The studio opens with no explanation of what happens", "");
  const beforeInput = all("input,textarea").length;
  process.stdout.write(`  inputs on first screen: ${beforeInput}\n`);

  /* A wall of inputs is only a problem if nothing comes BEFORE it. Wix
     opens with a question, not a form — so test what's above the fold,
     not how many boxes there are in total. */
  const firstInput = doc().querySelector("input:not([type=range]), textarea");
  let ledWith = "";
  if (firstInput) {
    // compareDocumentPosition against the card: the card that comes before
    // the first input is the panel the customer actually meets first
    const lead = all(".fm-card").find(
      (c) => c.compareDocumentPosition(firstInput) & 4 /* DOCUMENT_POSITION_FOLLOWING */
    );
    ledWith = (lead?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 90);
  }
  process.stdout.write(`  first panel: "${ledWith}"\n`);
  const startsWithAChoice = /what do you do|step 1/i.test(ledWith);
  if (!startsWithAChoice) {
    note("builder", "HIGH", "The studio opens on a form with no question first", `first panel is "${ledWith}"`);
  }
  if (beforeInput > 12) note("builder", "MED", `${beforeInput} inputs on one screen`, "");

  await type(fieldByLabel("business name"), SHOP.businessName);
  await type(fieldByLabel("address"), SHOP.address);
  await type(fieldByLabel("phone"), SHOP.phone);
  await type(fieldByLabel("email"), SHOP.email);
  await type(fieldByLabel("the feel"), SHOP.vibe);
  await type(fieldByLabel("your slogan"), SHOP.words);
  await type(fieldByLabel("what should customers know"), SHOP.notes);

  const forge = byText("button", "forge my site");
  process.stdout.write(`  clicking: "${(forge?.textContent || "").trim()}"\n`);
  const t0 = Date.now();
  await click(forge, "forge");
  await settle(3000);
  process.stdout.write(`  forge took ~${Date.now() - t0}ms\n`);

  const frame = doc().querySelector("iframe");
  const srcdoc = frame?.getAttribute("srcdoc") || "";
  process.stdout.write(`  preview html: ${srcdoc.length} chars\n`);
  const previewText = new JSDOM(srcdoc).window.document.body.textContent || "";
  if (!previewText.includes(SHOP.businessName)) note("builder", "BLOCKER", "The generated preview does not contain the business name Ray typed", "");
  if (!/phone/.test(srcdoc.toLowerCase()) || !srcdoc.includes("555-0199")) note("builder", "HIGH", "Ray's phone number is missing from the built site", "A local business without a click-to-call is not a working site.");
  if (!/(mailto:|<form)/i.test(srcdoc)) note("builder", "HIGH", "No way to contact the business on the built page", "");

  /* ── was the right industry chosen for Ray? ──
   * Ray is a tyre shop. The studio must ask what the business does (Wix's
   * very first onboarding question) and must never guess silently. A real
   * customer accepts the "use it" suggestion if it's right.            */
  const useIt = byText("button", "use it");
  if (useIt) {
    const banner = (useIt.textContent || "").replace(/\s+/g, " ").trim();
    process.stdout.write(`  suggestion shown: "${banner.slice(0, 70)}"\n`);
    await click(useIt, "use it");
    process.stdout.write("  → customer accepted the match\n");
  } else {
    note("builder", "HIGH", "The studio never offers to match the business type from the brief", "A tyre shop gets whatever template happens to be first in the list, silently.");
  }
  await settle(600);
  const sel = doc().querySelector("select.fm-input");
  const chosen = sel?.selectedOptions?.[0]?.textContent?.trim() || "?";
  process.stdout.write(`  template in play: "${chosen}"\n`);
  if (/barber|chair|salon|hair/i.test(chosen) && !/barber|chair|salon|hair/i.test(SHOP.businessName + SHOP.vibe)) {
    note("builder", "BLOCKER", `A tyre shop is still being built on the "${chosen}" template`, "Wrong-industry template, uncorrected.");
  }
  const industryQs = (text().match(/what do you do|step 1/gi) || []).length;
  if (!industryQs) note("builder", "HIGH", "The studio never asks what the business does", "Wix's first onboarding question is exactly this, and it drives everything downstream.");

  // re-forge on the corrected template, the way a customer would
  if (useIt) {
    const reforge = byText("button", "forge my site") || byText("button", "re-forge");
    if (reforge) { await click(reforge, "re-forge"); await settle(3000); }
    const after = doc().querySelector("select.fm-input")?.selectedOptions?.[0]?.textContent?.trim() || "?";
    process.stdout.write(`  after re-forge: "${after}"\n`);
    const src2 = doc().querySelector("iframe")?.getAttribute("srcdoc") || "";
    if (!/auto|wheel|tire|tyre|alignment|brake|mechanic/i.test(src2) && /barber|fade|razor/i.test(src2)) {
      note("builder", "BLOCKER", "The re-forge did not switch the site's content to the new industry", "");
    }
  }
}

/* ═══════════════════════════════════════════════════════════════
   STEP 5 — inspect the live preview artifact before export.
   ═══════════════════════════════════════════════════════════════ */
step("STEP 5 · the live preview artifact");
{
  const frame = doc().querySelector("iframe");
  const srcdoc = frame?.getAttribute("srcdoc") || "";
  const inner = new JSDOM(srcdoc, { runScripts: "dangerously", url: "https://rays.example/" });
  await settle(300);
  const i = inner.window.document;
  const imgs = Array.from(i.querySelectorAll("img"));
  const remote = imgs.filter((im) => /^https?:/i.test(im.getAttribute("src") || ""));
  process.stdout.write(`  images: ${imgs.length} total, ${remote.length} from a remote host\n`);
  if (remote.length) {
    const hosts = [...new Set(remote.map((im) => { try { return new URL(im.getAttribute("src")).host; } catch { return "?"; } }))];
    note("artifact", "HIGH", `${remote.length} images hotlink to ${hosts.join(", ")}`, "If Ray extracts the files and self-hosts, every image breaks — and he was told he owns the files.");
  }
  const forms = i.querySelectorAll("form");
  process.stdout.write(`  forms: ${forms.length} · tel: links: ${i.querySelectorAll('a[href^="tel:"]').length}\n`);
  /* a form is only "wired" if it has a real action, a data-endpoint for
   * JS, or a mailto: fallback in onsubmit — check all three before calling
   * it decorative. */
  const wired = (f) => !!(
    f.getAttribute("action") ||
    f.getAttribute("data-endpoint") ||
    /mailto:/.test(f.getAttribute("onsubmit") || "") ||
    /mailto:/.test(f.innerHTML || "")
  );
  const liveForms = Array.from(forms).filter(wired);
  process.stdout.write(`  forms with a delivery path: ${liveForms.length}/${forms.length}\n`);
  if (forms.length && !liveForms.length) {
    note("artifact", "HIGH", "The lead-capture form has no delivery path", "No action, no endpoint, no mailto fallback. Ray thinks he has a lead form; he has a decorative box.");
  } else if (liveForms.length && /mailto:/.test(liveForms[0].innerHTML)) {
    note("artifact", "MED", "The lead form only works by opening the visitor's email client", "No server endpoint, so it breaks on webmail-only devices and never lands in the staff portal. Functional, but it is a placeholder, not a lead engine.");
  }
  const nav = i.querySelectorAll("a[data-nav]").length;
  process.stdout.write(`  nav links: ${nav}\n`);
  inner.window.close();
}

/* ═══════════════════════════════════════════════════════════════
   STEP 6 — the Feature Closet. Where the customer picks features.
   ═══════════════════════════════════════════════════════════════ */
step("STEP 6 · Feature Closet — choosing what he wants");
{
  const closetBtn = byText("button", "features");
  if (!closetBtn) {
    note("features", "BLOCKER", "The Feature Closet button is not reachable from the studio", "");
  } else {
    await click(closetBtn, "features");
    const featCards = all("article");
    const locked = all("button").filter((b) => /view (member|builder|partner|founder)/i.test(b.textContent || ""));
    const addable = all("button").filter((b) => /add feature/i.test(b.textContent || ""));
    const total = featCards.length;
    const road = featCards.filter((a) => /roadmap/i.test(a.textContent || "")).length;
    const pct = total ? Math.round((road / total) * 100) : 0;
    process.stdout.write(`  feature cards shown: ${total} · addable now: ${addable.length} · locked: ${locked.length} · roadmap in view: ${road} (${pct}%)\n`);
    if (pct > 50) note("features", "HIGH", `${pct}% of what the closet shows is not purchasable`, "Most of the catalog is a wishlist dressed as a store.");

    process.stdout.write(`  prices inside the closet: ${priceTokens().join(", ") || "NONE"}\n`);
    if (!priceTokens().length) note("features", "BLOCKER", "No feature shows a price", "Ray cannot tell what anything costs before he orders.");

    // pick two add-ons like a real customer — unlock the Builder tier view
    if (!addable.length) {
      const builder = all("button").find((b) => /^Builder/.test((b.textContent || "").trim()));
      if (builder) { await click(builder, "builder tier"); await settle(300); }
    }
    const addable2 = all("button").filter((b) => /add feature/i.test(b.textContent || ""));
    for (const p of addable2.slice(0, 2)) await click(p, "add feature");
    const t2 = text();
    const equipped = (t2.match(/(\d+) features equipped/) || [])[1];
    const addOnTotal = (t2.match(/Feature add-ons\s*\$([\d,]+)/) || [])[1];
    process.stdout.write(`  after picking: ${equipped} equipped · add-ons $${addOnTotal || "0"}\n`);

    const save = byText("button", "save my feature set");
    await click(save, "save feature set");
    await settle(300);

    // ── THE CRITICAL TEST: do the choices survive into the order? ──
    const persisted = window.localStorage.getItem("fm_feature_set");
    process.stdout.write(`  feature set persisted across reload: ${persisted ? "YES" : "NO"}\n`);
    if (!persisted) note("features", "HIGH", "Feature choices are lost if the customer leaves and comes back", "They'd have to re-pick everything.");
  }
}

/* ═══════════════════════════════════════════════════════════════
   STEP 7 — review, place an order request, and check payment availability
   ═══════════════════════════════════════════════════════════════ */
step("STEP 7 · checkout — review and submit an order request");
let journeyOrderId = "";
{
  const acknowledgement = all("input[type='checkbox']").find((input) =>
    /confirmed or removed its factual claims/i.test(input.closest("label")?.textContent || "")
  );
  if (!acknowledgement) {
    note("checkout", "BLOCKER", "The fact/permission acknowledgement is missing", "The customer must be able to review the draft notice before export, sharing, or checkout.");
  } else {
    if (!acknowledgement.checked) acknowledgement.click();
    await settle(200);
  }

  const orderBtn = byText("button", "order this build");
  if (!orderBtn) { note("checkout", "BLOCKER", "No 'order this build' button after generating a site", ""); }
  else if (orderBtn.disabled) { note("checkout", "BLOCKER", "Checkout stays disabled after the customer acknowledges the draft review", ""); }
  else {
    await click(orderBtn, "order this build");
    const t = text();
    const fields = all(".modal input").filter((input) => !["checkbox", "color", "range", "hidden"].includes(input.type));
    process.stdout.write(`  checkout fields: ${fields.length} (${fields.map((f) => f.getAttribute("placeholder") || f.type).join(", ")})\n`);
    if (!fieldByLabel("your email")) note("checkout", "HIGH", "No buyer email is collected for the receipt and private order lookup", "");
    const total = (t.match(/\$\d+/g) || []).slice(-3);
    process.stdout.write(`  totals shown: ${total.join(" ")}\n`);

    await type(fieldByLabel("your name"), "Ray Boudreaux");
    await type(fieldByLabel("your email"), SHOP.email);
    const submit = byText("button", "submit order request") || byText("button", "continue to secure checkout");
    if (!submit) {
      note("checkout", "BLOCKER", "The checkout submission button is missing", "");
    } else if (/continue to secure checkout/i.test(submit.textContent || "")) {
      note("checkout", "LOW", "Stripe is configured; skipped the external redirect to avoid creating a checkout session", "Verify payments using Stripe test mode and a signed test webhook.");
    } else {
      await click(submit, "submit order request");
      await settle(1000);
      const after = text();
      const confirm = /order .*received|no online payment was confirmed/i.test(after);
      process.stdout.write(`  order-request confirmation shown: ${confirm}\n`);
      if (!confirm) note("checkout", "HIGH", "No clear order-request confirmation after submitting", after.slice(0, 200));
      journeyOrderId = (after.match(/FM-[A-F0-9]{32}/) || [])[0] || "";
      if (!journeyOrderId) note("checkout", "HIGH", "The order confirmation does not expose a reference ID for customer lookup", after.slice(0, 160));
      else process.stdout.write(`  order reference captured: ${journeyOrderId}\n`);
      if (!/No online payment was confirmed/i.test(after)) note("checkout", "MED", "Checkout confirmation does not clearly distinguish an order request from a paid order", after.slice(0, 200));
    }
  }
}

/* ═══════════════════════════════════════════════════════════════
   STEP 8 — did the business actually receive the order?
   ═══════════════════════════════════════════════════════════════ */
step("STEP 8 · the business side — does the order arrive?");
{
  const login = await fetch(`${API}/api/login`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ user: "journey-owner", pass: ownerPassword }),
  }).then((r) => r.json()).catch(() => null);
  if (!login?.token) { note("ops", "HIGH", "Could not log into the staff API to verify the order landed", ""); }
  else {
    const orders = await fetch(`${API}/api/orders`, { headers: { authorization: `Bearer ${login.token}` } }).then((r) => r.json());
    const mine = (orders || []).filter((o) => journeyOrderId
      ? o.id === journeyOrderId
      : String(o.businessName || o.form?.businessName || "").includes("Ray"));
    process.stdout.write(`  orders server-side: ${(orders || []).length}, matching Ray's request: ${mine.length}\n`);
    if (!mine.length) note("ops", "BLOCKER", "Ray's order request never reached the staff portal", "The customer-facing flow returned a reference, but no matching staff record exists.");
    else {
      const o = mine[0];
      process.stdout.write(`  server order: ${o.templateName} · $${o.amount} · ${o.plan} · status=${o.status}\n`);
      if (!o.features?.length) note("ops", "BLOCKER", "The staff portal cannot see which features Ray selected", "The salesperson has no idea what to build. This is the single most damaging gap found.");
      else process.stdout.write(`  staff can see ${o.features.length} feature(s): ${o.features.map((f) => f.name).join(", ")}\n`);
      if (!o.form?.businessName) note("ops", "MED", "The order has no business name on it", "The desk can't tell whose site this is.");
    }
  }
}

/* ═══════════════════════════════════════════════════════════════
   STEP 9 — after submitting. Can Ray check his request?
   ═══════════════════════════════════════════════════════════════ */
step("STEP 9 · after the request — the customer portal");
{
  await goto(journeyOrderId ? `/portal?order=${encodeURIComponent(journeyOrderId)}` : "/portal");
  await settle(400);
  let t = text();
  process.stdout.write(`  /portal renders: ${/find my order/i.test(t) ? "YES" : "NO"}\n`);
  if (!/find my order/i.test(t)) note("after", "BLOCKER", "There is no customer portal to return to", "A customer with an order request needs a private way to check its status.");

  if (!journeyOrderId) {
    note("after", "HIGH", "Could not capture the order reference for a portal lookup", "The preceding checkout journey did not submit a request.");
  } else {
    const orderId = journeyOrderId;
    const contact = SHOP.email;
    const bad = await fetch(`${API}/api/orders/lookup?id=${encodeURIComponent(orderId)}&email=nope@example.com`);
    if (bad.status !== 404) note("after", "BLOCKER", "The portal handed out an order to a wrong contact detail", "A guessed order number plus any email would expose a customer's order.");

    const good = await fetch(`${API}/api/orders/lookup?id=${encodeURIComponent(orderId)}&email=${encodeURIComponent(contact)}`);
    const j = good.ok ? await good.json() : null;
    process.stdout.write(`  lookup with correct contact: ${good.status}${j ? ` · ${j.features?.length || 0} features · status ${j.status}` : ""}\n`);
    if (!good.ok) note("after", "BLOCKER", "The customer cannot look up their own order request", `status ${good.status}`);
    else {
      if (!j.features?.length) note("after", "MED", "The portal shows no feature selection", "The customer chose features in the Builder; verify the order payload preserved them.");
      if (!j.nextStep) note("after", "HIGH", "The portal says nothing about what happens next", "");
      if (j.status !== "paid") process.stdout.write(`  correctly not represented as paid: status=${j.status}\n`);
    }

    await type(fieldByLabel("order number"), orderId);
    await type(fieldByLabel("email used at checkout"), contact);
    const find = byText("button", "find my order");
    await click(find, "find my order");
    await settle(1200);
    t = text();
    const hasStatus = /payment confirmed|awaiting stripe confirmation|request recorded|status needs confirmation/i.test(t);
    process.stdout.write(`  portal shows a payment/request status: ${hasStatus}\n`);
    process.stdout.write(`  portal shows request details: ${/build request details/i.test(t)}\n`);
    if (!hasStatus) note("after", "HIGH", "The portal does not explain the recorded payment/request status", "A customer needs to distinguish a request from a confirmed payment.");
  }
}

/* ── report ────────────────────────────────────────────────────── */
process.stdout.write(`\n${"═".repeat(72)}\n`);
process.stdout.write(`CLICK COUNT: ${clicks}   CONSOLE ERRORS: ${consoleErrors.length}\n`);
const order = { BLOCKER: 0, HIGH: 0, MED: 0, LOW: 0 };
for (const f of friction) order[f.severity] = (order[f.severity] || 0) + 1;
process.stdout.write(`FINDINGS: ${order.BLOCKER} blocker · ${order.HIGH} high · ${order.MED} medium\n`);
process.stdout.write(`${"═".repeat(72)}\n`);

const outFile = path.join(ROOT, "docs", "CUSTOMER_JOURNEY_FINDINGS.json");
fs.writeFileSync(outFile, JSON.stringify({ generatedAt: new Date().toISOString(), clicks, consoleErrors, findings: friction }, null, 2));
process.stdout.write(`wrote ${path.relative(ROOT, outFile)}\n`);
process.exit(0);
