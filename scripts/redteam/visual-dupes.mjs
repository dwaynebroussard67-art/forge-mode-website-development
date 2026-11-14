#!/usr/bin/env node
/* ── Visual duplicate proof sheet ────────────────────────────────────
 * Renders a real Chromium screenshot of the actual gallery card each
 * template shows a visitor, then stitches same-photo siblings side by side
 * so a duplicate is obvious in one look.
 *
 * Usage: node scripts/redteam/visual-dupes.mjs
 * Artifacts: .customer-pilot/visual-dupes/
 */
import { spawn, execFileSync } from "node:child_process";
import { brotliDecompressSync } from "node:zlib";
import os from "node:os";
import fs from "node:fs/promises";
import path from "node:path";
import { stripVTControlCharacters } from "node:util";
import { createHash } from "node:crypto";
import { chromium as browserType } from "playwright-core";
import chromium from "@sparticuz/chromium";
import { build } from "esbuild";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

const root = path.resolve(".");
const artifacts = path.join(root, ".customer-pilot", "visual-dupes");
await fs.mkdir(artifacts, { recursive: true });

/* load the catalog through esbuild, the way the other audits do */
const dir = mkdtempSync(path.join(tmpdir(), "fm-vd-"));
writeFileSync(
  path.join(dir, "e.ts"),
  `export { templates } from "${root}/src/data/templates.ts";\nexport { generateContent } from "${root}/src/lib/contentEngine.ts";\nexport { renderSite } from "${root}/src/lib/renderSite.ts";\nexport { sampleFor } from "${root}/src/data/sampleBusinesses.ts";\n`,
);
await build({
  entryPoints: [path.join(dir, "e.ts")],
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: path.join(dir, "o.mjs"),
  logLevel: "error",
  alias: { "@": path.join(root, "src") },
  external: ["react", "react-dom", "react/jsx-runtime"],
});
const { templates, renderSite, generateContent, sampleFor } = await import(
  pathToFileURL(path.join(dir, "o.mjs")).href
);
rmSync(dir, { recursive: true, force: true });

const h = (s) => createHash("sha1").update(String(s)).digest("hex").slice(0, 12);
const footprint = (t) => {
  const content = generateContent(t, {
    businessName: sampleFor(t),
    address: "1 Main St, Abbeville, LA",
    phone: "(337) 555-0100",
    email: "hi@example.com",
    vibe: t.mood || "",
    words: "",
    notes: "",
  });
  const html = renderSite(t, content, { pageCount: 1 });
  const skeleton = html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/>[^<]+</g, "><")
    .replace(/\s(target|href|src|alt|class|id|style)="[^"]*"/gi, "")
    .replace(/\s+/g, " ");
  const visual = [t.image, t.palette.bg, t.palette.accent, t.palette.text, t.palette.surface,
    t.fonts.display, t.fonts.body, t.radius,
    t.layout?.hero, t.layout?.nav, t.layout?.cards, t.layout?.rhythm, (t.layout?.order || []).join(",")].join("|");
  return { skeleton: h(skeleton), visual: h(visual), html };
};

const rows = templates.map((t) => ({ t, ...footprint(t) }));

/* group by the *perceived* image: same photo, same fonts, same palette shell */
const byImage = new Map();
for (const r of rows) {
  if (!byImage.has(r.t.image)) byImage.set(r.t.image, []);
  byImage.get(r.t.image).push(r);
}
const groups = [...byImage.entries()].filter(([, v]) => v.length > 1);

const report = groups.map(([image, list]) => ({
  image,
  templates: list.map((r) => ({
    id: r.t.id, name: r.t.name, industry: r.t.industry, mood: r.t.mood,
    fonts: `${r.t.fonts.display} / ${r.t.fonts.body}`,
    palette: `${r.t.palette.bg} ${r.t.palette.accent}`,
    layout: r.t.layout ? [r.t.layout.hero, r.t.layout.nav, r.t.layout.cards, r.t.layout.rhythm].join("·") : "",
    skeleton: r.skeleton, visual: r.visual,
  })),
  /** are the two cards byte-identical in what a visitor sees? */
  identicalCards: new Set(list.map((r) => r.visual)).size === 1 && new Set(list.map((r) => r.skeleton)).size === 1,
  identicalPhoto: true,
  identicalFonts: new Set(list.map((r) => `${r.t.fonts.display}|${r.t.fonts.body}`)).size === 1,
  identicalLayout: new Set(list.map((r) => JSON.stringify(r.t.layout))).size === 1,
}));

await fs.writeFile(path.join(artifacts, "dupes.json"), JSON.stringify(report, null, 2));

/* ── screenshot a side-by-side proof for the worst groups ──────────── */
const port = 5223;
const base = `http://127.0.0.1:${port}`;
const server = spawn(
  process.execPath,
  ["node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
  { cwd: root, stdio: ["ignore", "pipe", "pipe"] },
);
let log = "";
server.stdout.on("data", (b) => (log += b));
server.stderr.on("data", (b) => (log += b));
let browser;
let runtimeDir;
try {
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error("preview timeout: " + log)), 20000);
    const c = () => { if (stripVTControlCharacters(log).includes(`${port}/`)) { clearTimeout(t); res(); } };
    server.stdout.on("data", c); server.stderr.on("data", c); c();
  });
  runtimeDir = await fs.mkdtemp(path.join(os.tmpdir(), "fm-vd-b-"));
  const archive = path.join(runtimeDir, "libs.tar");
  await fs.writeFile(archive, brotliDecompressSync(await fs.readFile(path.join(root, "node_modules/@sparticuz/chromium/bin/al2023.tar.br"))));
  execFileSync("tar", ["-xf", archive, "-C", runtimeDir]);
  browser = await browserType.launch({
    executablePath: await chromium.executablePath(),
    args: chromium.args.filter((a) => !["--disable-web-security", "--allow-running-insecure-content", "--single-process"].includes(a)),
    headless: true,
    env: { ...process.env, LD_LIBRARY_PATH: `${path.join(runtimeDir, "lib")}:${process.env.LD_LIBRARY_PATH || ""}` },
  });

  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, reducedMotion: "reduce" });
  await page.goto(base + "/templates", { waitUntil: "domcontentloaded" });
  await page.locator("main").waitFor({ timeout: 20000 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(artifacts, "gallery-all.png"), animations: "disabled" }).catch(() => {});

  /* Build a single HTML proof sheet: each group = the same photo repeated
   * next to each template's name, industry and mood. */
  const sheet = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{font:14px/1.4 system-ui,sans-serif;background:#0b0b0d;color:#f5f2ed;margin:0;padding:24px}
    h1{font-size:20px;margin:0 0 4px} .sub{color:#9a958a;margin-bottom:24px;font-size:13px}
    .g{border:1px solid #2a2a30;border-radius:14px;padding:14px;margin-bottom:18px;background:#121216}
    .row{display:flex;gap:14px;flex-wrap:wrap}
    .c{width:250px;border-radius:10px;overflow:hidden;background:#1a1a1e;border:1px solid #2a2a30}
    .c img{width:100%;height:150px;object-fit:cover;display:block}
    .m{padding:10px} .n{font-weight:700} .i{color:#9a958a;font-size:12px}
    .tag{display:inline-block;margin-top:6px;font-size:10px;letter-spacing:.08em;text-transform:uppercase;
      background:#ff4d1222;color:#ff7a45;border:1px solid #ff4d1255;border-radius:99px;padding:2px 8px}
  </style></head><body>
  <h1>Forge Mode — templates sharing one hero photo</h1>
  <div class="sub">${groups.length} photo groups · ${groups.reduce((n, [, v]) => n + v.length, 0)} of ${templates.length} templates.
  A visitor clicking any card in a row lands on the same picture.</div>
  ${report.map((g) => `<div class="g"><div class="row">${g.templates.map((t) => `
    <div class="c"><img src="${base}${g.image}">
      <div class="m"><div class="n">${t.name}</div><div class="i">${t.industry}</div>
      <div class="i">${t.mood || ""}</div>
      <div class="tag">${g.identicalLayout ? "same layout" : "different layout"}</div></div></div>`).join("")}
  </div></div>`).join("")}
  </body></html>`;
  const sheetPath = path.join(artifacts, "proof-sheet.html");
  await fs.writeFile(sheetPath, sheet);
  const sheetPage = await browser.newPage({ viewport: { width: 1400, height: 1200 }, reducedMotion: "reduce" });
  await sheetPage.goto("file://" + sheetPath, { waitUntil: "load" });
  await sheetPage.waitForTimeout(1200);
  await sheetPage.screenshot({ path: path.join(artifacts, "proof-sheet.png"), fullPage: true, animations: "disabled", timeout: 60000 }).catch(() => {});

  console.log(JSON.stringify({
    groups: report.length,
    templatesInDuplicatePhotoGroups: report.reduce((n, g) => n + g.templates.length, 0),
    identicalCards: report.filter((g) => g.identicalCards).length,
    identicalFonts: report.filter((g) => g.identicalFonts).length,
    identicalLayout: report.filter((g) => g.identicalLayout).length,
    report,
  }, null, 2));
  console.log("\nArtifacts: " + artifacts);
} finally {
  await browser?.close().catch(() => {});
  server.kill("SIGTERM");
}
