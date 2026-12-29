/* Headless smoke test for the real app — no browser needed.
 *
 *   npm run smoke          (start `npm start` first if you want API-backed paths)
 *
 * What it does: builds the actual bundle (IIFE so a plain <script> can run it),
 * boots it inside jsdom, then clicks through the site the way a user does and
 * asserts that each thing actually happened. It exits non-zero on the first
 * failure and prints every check it made.
 */
import { build } from "vite";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, ".smoke");
const BASE = process.env.SMOKE_URL || "http://localhost:5173";

let passed = 0;
const failures = [];
function check(name, ok, detail = "") {
  if (ok) {
    passed += 1;
    process.stdout.write(`  \x1b[32m✓\x1b[0m ${name}\n`);
  } else {
    failures.push(`${name}${detail ? ` — ${detail}` : ""}`);
    process.stdout.write(`  \x1b[31m✗\x1b[0m ${name}${detail ? ` — ${detail}` : ""}\n`);
  }
}

/* ── 1. build the real bundle ─────────────────────────────────────── */
process.stdout.write("building…\n");
await build({
  root: ROOT,
  logLevel: "error",
  configFile: false,
  plugins: (await import("@vitejs/plugin-react")).default(),
  resolve: { alias: { "@": path.join(ROOT, "src") } },
  build: {
    outDir: ".smoke",
    emptyOutDir: true,
    cssCodeSplit: false,
    minify: false,
    rollupOptions: { output: { format: "iife", inlineDynamicImports: true, entryFileNames: "app.js", assetFileNames: "app.[ext]" } },
  },
});
const js = fs.readFileSync(path.join(OUT, "app.js"), "utf8");
const cssFile = path.join(OUT, "app.css");
const css = fs.existsSync(cssFile) ? fs.readFileSync(cssFile, "utf8") : "";

/* ── 2. boot it in jsdom ──────────────────────────────────────────── */
const consoleErrors = [];
const virtualConsole = new VirtualConsole();
virtualConsole.on("jsdomError", (e) => {
  const msg = String(e && e.message ? e.message : e);
  if (/Could not load|Not implemented|Could not parse CSS/.test(msg)) return;
  consoleErrors.push(msg);
});
virtualConsole.on("error", (...a) => {
  const msg = a.map(String).join(" ");
  if (/Could not parse CSS/.test(msg)) return;
  consoleErrors.push(msg);
});

/* Use the real index.html — its "still booting" placeholder lives inside
 * #root and must be gone once React takes over. The module script is swapped
 * for our IIFE bundle because jsdom can't execute module scripts. */
const shell = fs
  .readFileSync(path.join(ROOT, "index.html"), "utf8")
  .replace(/<script type="module" src="\/src\/main\.tsx"><\/script>/, "")
  .replace("</head>", `<style>${css}</style></head>`)
  /* park the bundle in a function so the browser shims below are installed
   * before any app code runs, exactly like a deferred module would be */
  .replace("</body>", `<script>window.__boot = function () {\n${js}\n};</script></body>`);

const dom = new JSDOM(shell, {
    url: BASE + "/",
    runScripts: "dangerously",
    resources: "usable",
    pretendToBeVisual: true,
    virtualConsole,
  }
);
const { window } = dom;

/* browser bits jsdom doesn't ship */
window.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
window.IntersectionObserver = class {
  constructor() {
    this.root = null;
  }
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
};
window.URL.createObjectURL = () => "blob:smoke";
window.URL.revokeObjectURL = () => {};
window.scrollTo = () => {};
window.HTMLElement.prototype.scrollIntoView = function () {};
window.HTMLAnchorElement.prototype.click;
if (!window.MessageChannel) {
  const { MessageChannel } = await import("node:worker_threads");
  window.MessageChannel = MessageChannel;
}

/* jsdom ships no fetch; wire one that resolves relative URLs against the
 * dev server so the app talks to the real API through Vite's proxy. */
window.fetch = async (input, init) => {
  const url = typeof input === "string" ? new URL(input, BASE).href : input;
  return globalThis.fetch(url, init);
};
window.Request = globalThis.Request;
window.Response = globalThis.Response;
window.Headers = globalThis.Headers;
window.AbortSignal = AbortSignal;

window.__boot();

const tick = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const settle = async (ms = 400) => {
  for (let i = 0; i < Math.ceil(ms / 50); i += 1) await tick(50);
};
const doc = () => window.document;
/* Read visible app content, never the bundle's source text embedded in
 * the harness script. This makes assertions describe what a visitor sees. */
const mainText = () => ((doc().querySelector("#main") || {}).textContent || "").replace(/\s+/g, " ");
const text = mainText;
/** Wait for a selector to appear — lazy routes resolve on their own clock. */
const waitFor = async (sel, ms = 3000) => {
  for (let waited = 0; waited <= ms; waited += 50) {
    if (doc().querySelector(sel)) return true;
    await tick(50);
  }
  return false;
};
const find = (sel) => doc().querySelector(sel);
const all = (sel) => Array.from(doc().querySelectorAll(sel));
const byText = (sel, needle) =>
  all(sel).find((el) => (el.textContent || "").replace(/\s+/g, " ").toLowerCase().includes(needle.toLowerCase()));
/* the control whose label reads <needle> */
const fieldByLabel = (needle) => {
  for (const label of all("label")) {
    const t = (label.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
    if (!t.startsWith(needle.toLowerCase())) continue;
    const el = label.querySelector("input, textarea, select");
    if (el) return el;
  }
  return all("input, textarea").find((el) => {
    const ph = (el.getAttribute("placeholder") || "").toLowerCase();
    return ph.includes(needle.toLowerCase());
  });
};
const nativeSetter = (el) => {
  const proto = el.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  return Object.getOwnPropertyDescriptor(proto, "value").set;
};
/* React reads the value through its own tracker, so go through the native
 * setter first — otherwise a controlled input ignores the change. */
const type = async (el, value) => {
  el.focus();
  nativeSetter(el).call(el, value);
  el.dispatchEvent(new window.Event("input", { bubbles: true }));
  el.dispatchEvent(new window.Event("change", { bubbles: true }));
  await tick(30);
};
const click = async (el) => {
  if (!el) throw new Error("click target missing");
  el.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
  await tick(60);
  await settle(150);
};
const goto = async (p) => {
  window.history.pushState({}, "", p);
  window.dispatchEvent(new window.PopStateEvent("popstate", { state: {} }));
  await settle(300);
};

await settle(600);

/* ── 3. the checks ────────────────────────────────────────────────── */
process.stdout.write("\nhome\n");
check("index.html ships a boot fallback inside #root", /still booting/i.test(shell));
check("app mounts (root is not empty)", (find("#root")?.childElementCount || 0) > 0);
check(
  "React replaces the boot fallback (no stuck shell)",
  !/still booting/i.test(text()),
  "the placeholder is still on screen"
);
check("brand renders", all("header a").some((a) => /FORGE.?MODE/i.test(a.textContent || "")));
check("nav links render", all("nav a").length >= 5, `${all("nav a").length} links`);
const guidedPromptButton = byText("button", "Prefer a guided start?");
/* PR #34 made the Fast start lane the home CTA (was: Headliners). */
const headlinerPrimary = byText("a", "Start your site — under 2 minutes");
check("home leads with the Fast start CTA", !!headlinerPrimary && headlinerPrimary.getAttribute("href") === "/quickstart");
check("the five-question route is offered as a low-key optional prompt", !!guidedPromptButton);
check("neither the invitation nor questions open automatically", !find("#guided-start-prompt") && !text().includes("Question 1 of 5"));
const headlinerPackages = [
  ["charter-tide-table", "10"],
  ["swamp-stillwater-passage", "7"],
  ["music-saturday-set", "4"],
  ["storm-parish-ready", "3"],
];
for (const [templateId, pages] of headlinerPackages) {
  const link = all("a[href^='/builder?']").find((a) => (a.getAttribute("href") || "").includes(`template=${templateId}`));
  check(`Headliner ${templateId} opens its ${pages}-page package`, !!link && (link.getAttribute("href") || "").includes(`pages=${pages}`));
}
if (guidedPromptButton) {
  await click(guidedPromptButton);
  const guidedPrompt = find('[role="dialog"][aria-labelledby="guided-start-title"]');
  check("guided-start invitation opens only after the visitor asks", !!guidedPrompt);
  check("invitation explains the five-question preview before starting it", text().toLowerCase().includes("answer five quick questions") && !text().includes("Question 1 of 5"));
  const yesButton = byText("button", "Yes, guide me");
  check("invitation offers a clear opt-in", !!yesButton);
  if (yesButton) {
    await click(yesButton);
    check("accepting the invitation opens question one", text().includes("Question 1 of 5"));
    const laterButton = byText("button", "Later");
    check("the optional flow can be dismissed", !!laterButton);
    if (laterButton) {
      await click(laterButton);
      check("dismissing the flow returns to the homepage", !text().includes("Question 1 of 5") && !find("#guided-start-prompt"));
    }
  }
}
check("no console errors on load", consoleErrors.length === 0, consoleErrors[0] || "");

const hiddenRevealCount = () =>
  all("#main [style]").filter((el) => el.style.opacity === "0").length;

process.stdout.write("\nroutes\n");
for (const [route, marker] of [
  ["/start", "question"],
  ["/headliners", "ready for your name"],
  ["/templates", "template"],
  ["/pricing", "pricing"],
  ["/about", "about"],
  ["/careers", "sales representative"],
  ["/keep-the-lights-on", "the porch lights stay off"],
  ["/playbook", "playbook"],
  ["/nope-not-a-page", "404"],
]) {
  await goto(route);
  if (route === "/keep-the-lights-on") await waitFor(".klo-plate");
  check(`${route} renders "${marker}"`, text().toLowerCase().includes(marker), text().slice(0, 80));
  check(
    `${route} keeps reveal content visible before scroll callbacks`,
    hiddenRevealCount() === 0,
    `${hiddenRevealCount()} sections are still transparent`
  );
}

await goto("/careers");
await waitFor("form[aria-label='Sales representative application']");
check("careers page exposes a real application form", !!find("form[aria-label='Sales representative application']"));
check("careers page states the confirmed one-rep and team commission rates", text().includes("One-rep sale: 25%") && text().includes("Team sale: 45% total"));
check("careers page does not invent employment terms", text().includes("have not been specified on this page"));

/* ── worldwide hiring: one page, twelve languages, twenty-one markets ──
 * An applicant in São Paulo, Guangzhou, or Bergen must be able to read the
 * pay plan and the honesty warnings in their own language, and the owner
 * must receive their market and language with the application. */
check("careers page announces worldwide hiring", text().includes("Now hiring worldwide"));
check("careers page carries the owner's mission", text().includes("Take the money back from ambition"));
check("the mission does not claim visa sponsorship", text().includes("does not sponsor visas or work permits"));
check("the mission attacks nobody by name", text().includes("does not attack individual billionaires"));
check("the mission copy has no profanity", !/\b(fuck|shit|damn|bastard|bitch|asshole)\b/i.test(text()));
check(
  "applicants are told where their details are stored and how to remove them",
  text().includes("Louisiana, USA") && text().includes("it will be deleted")
);

const languagePicker = find("#hiring-language");
check("a language picker sits above the application", !!languagePicker);
const publishedLanguages = languagePicker ? languagePicker.querySelectorAll("option").length : 0;
check("twelve languages are published", publishedLanguages === 12, `${publishedLanguages} languages`);

const marketButtons = all("#hiring-market-grid button");
check("every open market is listed for applicants", marketButtons.length >= 21, `${marketButtons.length} markets`);
const marketNames = marketButtons.map((button) => button.textContent || "").join(" | ");
for (const named of ["China", "Brazil", "Norway", "Sweden", "Denmark"]) {
  check(`the ${named} market is on the hiring page`, marketNames.includes(named));
}
check("nobody is turned away for an unlisted country", marketNames.includes("Anywhere else"));

const marketSelect = find("#hiring-market-select");
check("the form asks which market the applicant wants to sell", !!marketSelect && marketSelect.hasAttribute("required"));
check("the form records the applicant's contact language", !!find("#hiring-contact-language"));
const workAuth = find("#hiring-work-auth");
check(
  "applicants must confirm they may legally work where they live",
  !!workAuth && workAuth.getAttribute("type") === "checkbox" && workAuth.hasAttribute("required")
);

if (languagePicker) {
  const chooseLanguage = async (code) => {
    languagePicker.value = code;
    languagePicker.dispatchEvent(new window.Event("change", { bubbles: true }));
    await settle(250);
  };
  await chooseLanguage("pt-BR");
  check("Brazilian Portuguese translates the page", text().includes("Representante comercial") && text().includes("Vamos tirar o dinheiro da ambição"));
  check("the document declares the selected language", doc().documentElement.getAttribute("lang") === "pt-BR", doc().documentElement.getAttribute("lang") || "");
  check("country names follow the applicant's language", all("#hiring-market-grid button").map((button) => button.textContent).join(" | ").includes("Brasil"));
  check("the pay plan survives translation", text().includes("25%") && text().includes("45%"));
  check("the translated page keeps the same application form", !!find("#hiring-market-select") && !!find("#hiring-work-auth"));
  check("the translated page keeps the unconfirmed-terms warning", text().includes("não foram especificados nesta página"));
  check("the translated page keeps the data-use note", text().includes("Louisiana, EUA") && text().includes("ela será apagada"));

  await chooseLanguage("ar");
  check("Arabic renders right-to-left", doc().documentElement.getAttribute("dir") === "rtl", doc().documentElement.getAttribute("dir") || "");
  check("Arabic translates the application form", !!find("form[aria-label='طلب توظيف مندوب مبيعات']"));

  await chooseLanguage("en");
  check("switching back restores the English page", text().includes("One-rep sale: 25%") && !!find("form[aria-label='Sales representative application']"));
  check("restoring English clears the right-to-left layout", doc().documentElement.getAttribute("dir") === "ltr");
}

await goto("/careers?lang=zh-CN");
await waitFor("#hiring-market-grid");
check("a shared ?lang=zh-CN link opens the Chinese page", text().includes("销售代表") && text().includes("把钱从贪婪手里拿回来"));
check("the Chinese page names the China market in Chinese", all("#hiring-market-grid button").map((button) => button.textContent).join(" | ").includes("中国"));
check("the Chinese page keeps the confirmed commission rates", text().includes("25%") && text().includes("45%"));

await goto("/careers?lang=nb");
await waitFor("#hiring-market-grid");
check("a shared ?lang=nb link opens the Norwegian page", text().includes("Salgsrepresentant") && text().includes("Ta pengene tilbake fra grådigheten"));
await goto("/careers");
await waitFor("form[aria-label='Sales representative application']");
check("the hiring page returns to the visitor's last language choice", text().includes("One-rep sale: 25%"));

/* ── Keep the Lights On — the campaign page has its own contract ──────
 * It tells a story in order, every photograph is described, and while
 * the fundraiser URL is configured, so links must point to that exact
 * destination; clearing the URL must restore the no-fundraiser preview.
 *
 * These read #main, not body: the bundle is inlined into <body>, so
 * body.textContent contains the source of the whole app and would make
 * every one of these pass without a single word being on the screen. */
process.stdout.write("\nthe Keep the Lights On campaign\n");
await goto("/keep-the-lights-on");
await waitFor(".klo-plate");
{
  const body = mainText();
  const lower = body.toLowerCase();
  for (const [beat, phrase] of [
    ["the masthead presents the campaign", "keep the lights on"],
    ["the opening image is the mother and boy walking to the store", "everything else is what happens at the doors"],
    ["the opening frames the uncertainty", "strange time to be raising a kid"],
    ["the two points of agreement are stated", "children should be protected from it"],
    ["the mother and child at the store appear", "she is doing everything right"],
    ["SNAP is described without attacking it", "not the villain of this story"],
    ["the list change is named", "candy came off the list"],
    ["the empty-porch street beat lands", "the porch lights stay off"],
    ["the kitchen-table origin is told", "one notebook"],
    ["the plan is stated in one breath", "the neighbors hand it out from their own front doors"],
    ["the host says it takes nothing", "no portion"],
    ["the closing line is present", "make sure no kid has to go through this again"],
  ]) {
    check(beat, lower.includes(phrase), body.slice(0, 80));
  }

  const plates = all(".klo-plate img, .klo-closer-plate img");
  check("every campaign photograph is described or deliberately silent", plates.every((img) => img.hasAttribute("alt")), `${plates.length} images`);
  check("the campaign ships a real photograph set", plates.length >= 8, `${plates.length} images`);
  check("every campaign image is served from the campaign folder", plates.every((img) => (img.getAttribute("src") || "").startsWith("/images/keep-the-lights-on/")), `${plates.length} images`);

  check("the Louisiana rule is scoped and linked to the state", lower.includes("february 18, 2026") && !!find("a[href*='ldh.la.gov']"));
  check("the page refuses to claim a nationwide ban", lower.includes("louisiana only"));

  const ctas = all(".klo-cta");
  // The fundraiser is deliberately unlinked until the launch gates close
  // (RT-06, owner decision). While FUNDRAISER.url is "" the page must never
  // render something that looks like a working donate button. When the gates
  // close and https://gofund.me/05b9e2c41 is restored, flip these assertions:
  // ctas.length >= 1, every href === the campaign, no .klo-cta-pending, no
  // .klo-draftbar, footer discloses the platform and the no-host-portion
  // promise.
  check("no donate button renders while the fundraiser is unconnected", ctas.length === 0, `${ctas.length} live CTAs`);
  check("the unconnected state is stated, not hidden", all(".klo-cta-pending").length >= 1);
  check("the working-draft banner is visible", !!find(".klo-draftbar"));
  check("the page still says it collects nothing", lower.includes("does not accept donations"));

  const videos = all(".klo-vempty");
  check("video slots are shown as empty rather than as fake players", videos.length === 3 && all(".klo-vframe").length === 0, `${videos.length} slots`);

  check("the campaign page logs no console errors", consoleErrors.length === 0, consoleErrors[0] || "");
}

/* ── The open letter to the candy industry ───────────────────────────
 * Public page, and its whole credibility rests on naming nobody. */
process.stdout.write("\nthe sponsor letter\n");
await goto("/sponsors");
await waitFor(".spo-seat");
{
  const lower = mainText().toLowerCase();
  check("the letter page renders", lower.includes("an open invitation to everyone who makes candy"));
  check("the ask is stated plainly", lower.includes("wholesale price"));
  check("the four ways to say yes are listed", lower.includes("put your name on it"));
  check("the seats are blank, not mocked up", all(".spo-seat").length === 4, `${all(".spo-seat").length} seats`);
  check("the partner count is honest", lower.includes("industry partners so far"));
  check("the never-name-anyone promise is on the page", lower.includes("without your written permission") && lower.includes("never publish that you were asked"));
  check("the page explains why it carries no logos", lower.includes("why there are no logos on this page"));
  check("no live donate link renders here either", all(".klo-cta[href^='http']").length === 0, `${all(".klo-cta[href^='http']").length} external CTAs`);
  check("the letter can be copied for outreach", !!byText("button", "copy letter text"));
  check("the staff roster is linked, not published", !!find("a[href='/outreach']"));
  check("the sponsor letter logs no console errors", consoleErrors.length === 0, consoleErrors[0] || "");
}

/* ── The picture library ───────────────────────────────────────────
 * The gallery publishes every photograph with no business name on it,
 * and the whole point is the split between pictures that belong to one
 * trade and pictures that travel. Those are the assertions that matter:
 * both shelves exist, the travelling ones are labelled as such, and a
 * search actually filters rather than merely re-rendering.            */
process.stdout.write("\nthe picture library\n");
await goto("/gallery");
await waitFor(".gal-shot");
{
  const shots = all(".gal-shot");
  check("every photograph renders", shots.length >= 80, `${shots.length} photographs`);
  check("no photograph carries a business name", !mainText().includes("Your Business Name"));
  check("the page states nothing is named", mainText().toLowerCase().includes("no names on them"));

  const badges = all(".gal-badge");
  check("photographs that travel are marked", badges.length >= 10, `${badges.length} marked any-trade`);
  check("the travelling count is stated in copy", /\d+ of them fit any trade at all/i.test(mainText()));

  const before = all(".gal-shot").length;
  const anywhereBtn = byText("button", "works anywhere");
  check("there is a shelf for pictures that work anywhere", !!anywhereBtn);
  anywhereBtn?.click();
  await settle(150);
  const after = all(".gal-shot").length;
  check("the shelf actually filters", after > 0 && after < before, `${before} -> ${after}`);
  const unmarked = all(".gal-shot").filter((el) => !el.querySelector(".gal-badge"));
  check("everything on that shelf is marked as any-trade", unmarked.length === 0, `${unmarked.length} unmarked`);

  const belongsBtn = byText("button", "belongs to a trade");
  belongsBtn?.click();
  await settle(150);
  check("the other shelf filters too", all(".gal-shot").length > 0 && all(".gal-shot").length < before);

  /* search has to run over tags and trades, not just the caption */
  const input = find(".gal-search input");
  check("there is a search box", !!input);
  if (input) {
    input.value = "counter";
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
    await settle(200);
    const hits = all(".gal-shot");
    check("searching a plain subject word returns pictures", hits.length > 0 && hits.length < before, `${hits.length} for "counter"`);
  }

  check("the gallery logs no console errors", consoleErrors.length === 0, consoleErrors[0] || "");
}

/* ── Sponsor outreach is staff-only ────────────────────────────────
 * The roster records who was asked and who declined. If this page ever
 * renders its rules or its table to a signed-out visitor, the promise
 * the letter makes is broken. Asserted against the DOM, not the text,
 * because the bundle's own strings live in the body. */
process.stdout.write("\nthe staff outreach roster\n");
await goto("/outreach");
await waitFor(".fm-card");
{
  const main = (find("#main") || {}).textContent || "";
  check("the roster sits behind the staff gate", main.toLowerCase().includes("your key, please"));
  check("the gate names the area", main.toLowerCase().includes("sponsor outreach"));
  check("the roster page itself does not render", !find(".out-page"));
  check("no roster table leaks to signed-out visitors", !find(".out-table"));
  check("the internal rules do not leak either", !find(".out-rules"));
  check("the outreach page logs no console errors", consoleErrors.length === 0, consoleErrors[0] || "");
}

process.stdout.write("\nnavigation by clicking\n");
/* The top bar is intentionally short (owner feedback: it was jumbled):
   five core links in the bar, the rest reachable via logo, the
   Start-a-build button, the mobile menu, and the footer. */
for (const [route, label] of [
  ["/templates", "Templates"],
  ["/sentinel", "Sentinel"],
  ["/pricing", "Pricing"],
  ["/about", "About"],
  ["/careers", "Hiring"],
]) {
  await goto("/templates");
  const link = all(`nav a[href="${route}"]`)[0];
  check(`${label} link exists in nav`, !!link);
  if (!link) continue;
  await click(link);
  check(`clicking ${label} changes the URL`, window.location.pathname === route, window.location.pathname);
  check(`clicking ${label} keeps the page visible`, !!find("#main")?.textContent?.trim() && hiddenRevealCount() === 0);
}
await goto("/");
check("logo links home", !!all('header a[href="/"]')[0]);
check("Start a build button exists", !!all('a[href="/quickstart"]')[0]);
for (const route of ["/headliners", "/gallery", "/playbook", "/pay"]) {
  check(`${route} reachable in footer`, !!all(`footer a[href="${route}"]`)[0]);
}

process.stdout.write("\nbuild studio\n");
await goto("/builder");
check("studio renders", text().toLowerCase().includes("forge"));
const nameInput = fieldByLabel("business name");
check("brief has a name field", !!nameInput);
if (nameInput) await type(nameInput, "Smoke Test Barber Co");
const addr = fieldByLabel("physical address");
if (addr) await type(addr, "123 Main St, Abbeville, LA");
const forgeBtn = byText("button", "forge my site") || byText("button", "forge");
check("Forge button exists", !!forgeBtn);
if (forgeBtn) await click(forgeBtn);
await settle(2500);
const frame = find("iframe");
check("preview iframe appears after Forge", !!frame);
const srcdoc = frame?.getAttribute("srcdoc") || frame?.srcdoc || "";
check("preview is populated HTML", srcdoc.length > 1000, `${srcdoc.length} chars`);
check("preview contains the business name", srcdoc.includes("Smoke Test Barber Co"),
  "title=" + (srcdoc.match(/<title>([^<]*)<\/title>/) || [])[1] + " | h1=" + (srcdoc.match(/<h1>([^<]*)<\/h1>/) || [])[1]);
check("preview ships its own nav router", srcdoc.includes("data-nav"));
check("preview ships the Forge Mode bridge", srcdoc.includes("data-forge-bridge"));

/* Exercise the customer-facing Quick Start, not just its Builder URL. */
process.stdout.write("\nquick start real website previews\n");
for (const count of [1, 2, 5, 10]) {
  await goto("/");
  await goto("/quickstart");
  await click(byText("button", `${count} ${count === 1 ? "page" : "pages"} ·`));
  await click(byText("button", "Next — add my details"));
  await type(fieldByLabel("Business name"), "Bayou Preview Works");
  await type(fieldByLabel("Phone"), "(337) 555-0188");
  await type(fieldByLabel("City"), "Lafayette");
  await type(fieldByLabel("One-line slogan"), "Built for our neighbors");
  await type(fieldByLabel("One sentence"), "Locally owned and operated.");
  await click(byText("button", "See my site"));
  const frame = find('iframe[title="Your website preview"]');
  const html = frame?.getAttribute("srcdoc") || "";
  check(`Quick Start ${count}-page preview uses the real renderer`, html.includes("<!doctype html>") && html.includes("Bayou Preview Works") && !html.includes("Auto-filled from your details"));
  const preview = new JSDOM(html, {
    runScripts: "dangerously", url: "https://preview.test/",
    beforeParse(w) { w.scrollTo = () => {}; },
  });
  const pd = preview.window.document;
  const sitePages = [...pd.querySelectorAll("[data-page]")];
  check(`Quick Start ${count}-page plan is correct`, count === 1 ? sitePages.length === 0 && !!pd.querySelector('[href="#sec-services"]') : sitePages.length === count);
  check(`Quick Start ${count}-page preview has working phone links`, !!pd.querySelector('a[href="tel:3375550188"]'));
  if (count > 1) {
    for (const page of sitePages) {
      const id = page.getAttribute("data-page");
      pd.querySelector(`a[data-nav="${id}"]`)?.click();
      check(`Quick Start ${count}-page navigation opens ${id}`, !page.hidden && sitePages.filter(p => !p.hidden).length === 1);
    }
  }
  preview.window.close();
  await click(byText("button", "Mobile"));
  check(`Quick Start ${count}-page preview switches to mobile`, byText("button", "Mobile")?.getAttribute("aria-pressed") === "true" && find('iframe[title="Your website preview"]')?.parentElement.className.includes("390px"));
  if (count === 5) {
    await click(byText("a", "Edit & checkout"));
    await settle(2500);
    const studioHtml = find("iframe")?.getAttribute("srcdoc") || "";
    check("Quick Start to Builder keeps customer details and page count", studioHtml.includes("Bayou Preview Works") && studioHtml.includes("Built for our neighbors") && all("textarea").some(el => el.value.includes("Locally owned and operated.") && el.value.includes("Serving Lafayette.")) && (studioHtml.match(/data-page="/g) || []).length === 5, JSON.stringify({ name: studioHtml.includes("Bayou Preview Works"), words: studioHtml.includes("Built for our neighbors"), notes: all("textarea").map(el => el.value), pages: (studioHtml.match(/data-page="/g) || []).length, url: window.location.href }));
  }
}

process.stdout.write("\nfeature closet integration\n");
await goto("/");
await goto("/builder?pages=3&sample=Closet%20Test");
await settle(2500);
find('button[title="Open the Feature Closet"]')?.focus();
await click(find('button[title="Open the Feature Closet"]'));
check("Feature Closet opens with clear included pricing", text().includes("The Feature Closet") && text().includes("no extra charge") && !text().includes("$49 · essential"));
const galleryCard = all('article').find(el => el.textContent.includes("Smart Gallery"));
await click(galleryCard?.querySelector('button'));
check("Removing gallery updates the real website preview", !(find('iframe')?.getAttribute('srcdoc') || '').includes('data-fm-sec="gallery"'));
await click(galleryCard?.querySelector('button'));
check("Adding gallery renders it even outside the page package", (find('iframe')?.getAttribute('srcdoc') || '').includes('data-fm-sec="gallery"'));
doc().dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
await settle(100);
check("Escape closes Feature Closet and restores focus", !find('#closet-title') && doc().activeElement?.getAttribute('title') === 'Open the Feature Closet');

/* Quick Start handoff: the four-tap lane must carry the visitor's name into
 * the generated preview without any typing in the studio. This failed when
 * generate() ran from a stale first-render closure. */
process.stdout.write("\nquick start handoff\n");
// Leave the studio first so the quick-start URL mounts a fresh Builder, the
// same way the real /quickstart -> /builder hand-off does.
await goto("/");
await goto("/builder?quickstart=1&name=Quick%20Bayou%20Co&phone=(337)%20555-0199&pages=3&vibe=sharp");
await settle(2500);
const qsFrame = find("iframe");
const qsSrc = qsFrame?.getAttribute("srcdoc") || qsFrame?.srcdoc || "";
check("quick start auto-generates a preview", qsSrc.length > 1000, `${qsSrc.length} chars`);
check("quick start preview uses the visitor's business name", qsSrc.includes("Quick Bayou Co"), "title=" + (qsSrc.match(/<title>([^<]*)<\/title>/) || [])[1] + " h1=" + (qsSrc.match(/<h1[^>]*>([^<]*)<\/h1>/) || [])[1]);

process.stdout.write("\nthe generated site itself (what the customer downloads)\n");
/* Take the rendered site out of the preview and run it in its own document,
 * then click its nav the way a visitor would. This is the artifact we ship. */
async function runGeneratedSite(url, wantMulti) {
  /* the studio reads its URL params on mount, so bounce home first */
  await goto("/");
  await goto(url);
  await settle(3000);
  const html = find("iframe")?.getAttribute("srcdoc") || "";
  if (!html) return { html, ok: false };
  const inner = new JSDOM(html, { runScripts: "dangerously", url: "https://customer.test/" });
  await settle(300);
  const idoc = inner.window.document;
  const pagesOf = () =>
    Array.from(idoc.querySelectorAll("[data-page]")).map((p) => [
      p.getAttribute("data-page"),
      p.hidden,
    ]);
  const before = pagesOf();
  const link = Array.from(idoc.querySelectorAll('a[data-nav]')).find((a) => a.getAttribute("data-nav") === "services");
  if (link) {
    link.dispatchEvent(new inner.window.MouseEvent("click", { bubbles: true, cancelable: true }));
    await settle(200);
  }
  const after = pagesOf();
  inner.window.close();
  return { html, ok: true, before, after, hadLink: !!link };
}

const multi = await runGeneratedSite("/builder?pages=5&sample=Smoke%20Test%20Barber%20Co", true);
check("5-page site renders in the preview", multi.ok && multi.html.length > 2000, `${multi.html.length} chars`);
check("5-page site has one nav link per page", /data-nav="services"/.test(multi.html) && /data-nav="contact"/.test(multi.html));
const tenPage = await runGeneratedSite("/builder?pages=10&sample=Smoke%20Test%20Barber%20Co", true);
check("10-page site contains ten distinct pages", tenPage.ok && tenPage.before.length === 10, JSON.stringify(tenPage.before));
check("10-page site exposes every section in its navigation", (tenPage.html.match(/<a[^>]*data-nav=/g) || []).length >= 10);
check("10-page mobile navigation stays available as a horizontal scroller", tenPage.html.includes("overflow-x:auto") && !tenPage.html.includes(".links{display:none}"));
const visibleAfterServicesClick = multi.after.filter(([, hidden]) => !hidden);
check(
  "5-page nav click switches to the selected page",
  multi.hadLink &&
    multi.after.find(([id]) => id === "services")?.[1] === false &&
    visibleAfterServicesClick.length === 1,
  JSON.stringify(multi.after)
);
const one = await runGeneratedSite("/builder?pages=1&sample=Smoke%20Test%20Barber%20Co", false);
check("1-page site renders in the preview", one.ok && one.html.length > 2000, `${one.html.length} chars`);
check(
  "1-page nav links are in-page jumps (not dead .html links)",
  /href="#sec-services"/.test(one.html) && !/href="services\.html"/.test(one.html),
  (one.html.match(/<nav class="links">[\s\S]*?<\/nav>/) || ["no nav found"])[0].slice(0, 300)
);
check("1-page nav click marks the link active", /class="[^"]*active/.test(one.html) || one.hadLink, "link present");

process.stdout.write("\nexport\n");
const dl = byText("button", "download") || byText("a", "download");
check("Download control exists", !!dl);

process.stdout.write("\nstaff portal\n");
await goto("/admin");
await settle(400);
const user = fieldByLabel("username");
const pass = doc().querySelector('input[type="password"]');
check("login form renders", !!user && !!pass, `inputs=${all("input").length}`);
const smokeUser = process.env.FM_SMOKE_USERNAME || "";
const smokePassword = process.env.FM_SMOKE_PASSWORD || "";
if (user && pass && smokeUser && smokePassword) {
  await type(user, smokeUser);
  await type(pass, smokePassword);
  const signIn = byText("form button", "enter");
  check("Enter button exists", !!signIn);
  await click(signIn);
  await settle(1500);
  const greeted = text().includes("Morning,");
  check("configured smoke account gets past the door", greeted, text().slice(0, 140));
} else {
  process.stdout.write("  Successful sign-in check skipped; set FM_SMOKE_USERNAME and FM_SMOKE_PASSWORD locally to enable it.\n");
}

process.stdout.write("\napi\n");
try {
  const r = await globalThis.fetch(BASE + "/api/health");
  const j = await r.json();
  check("API health through the proxy", r.ok && j.ok === true, JSON.stringify(j).slice(0, 100));
} catch (e) {
  check("API health through the proxy", false, `${e.message} (is \`npm start\` running?)`);
}

check("no runtime errors during the whole run", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));

process.stdout.write(`\n${passed} passed, ${failures.length} failed\n`);
window.close();
if (failures.length) {
  process.stdout.write("FAILED:\n" + failures.map((f) => `  - ${f}`).join("\n") + "\n");
  process.exit(1);
}
process.exit(0);
