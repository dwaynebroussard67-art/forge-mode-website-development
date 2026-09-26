#!/usr/bin/env node
/* ── Variety preview ─────────────────────────────────────────────────
 * Renders one real HTML file per template into dist/variety/ with an
 * index that lists them by industry, so "are these actually different?"
 * can be answered by clicking through them instead of by reading data.
 *
 * Usage:  node scripts/previewVariety.mjs        (writes, then prints path)
 *         node scripts/previewVariety.mjs --serve (writes and serves on :4173)
 *
 * Output lands in dist/, which is gitignored. */

import { build } from "esbuild";
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "dist", "variety");
const serve = process.argv.includes("--serve");

const dir = mkdtempSync(join(tmpdir(), "forge-preview-"));
const entry = join(dir, "entry.ts");
writeFileSync(
  entry,
  `export { templates } from "${ROOT}/src/data/templates.ts";
export { generateContent } from "${ROOT}/src/lib/contentEngine.ts";
export { renderSite } from "${ROOT}/src/lib/renderSite.ts";`
);
await build({
  entryPoints: [entry],
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: join(dir, "bundle.mjs"),
  absWorkingDir: ROOT,
  logLevel: "silent",
});
const { templates, generateContent, renderSite } = await import(
  pathToFileURL(join(dir, "bundle.mjs")).href
);
rmSync(dir, { recursive: true, force: true });

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const BRIEF = {
  businessName: "",
  address: "412 Johnston Street, Lafayette, LA 70501",
  phone: "(337) 555-0142",
  email: "",
  vibe: "",
  words: "",
  notes: "",
};

const byIndustry = new Map();
for (const t of templates) {
  const content = generateContent(t, { ...BRIEF, businessName: t.name });
  const html = renderSite(t, content, { pageCount: 1 });
  writeFileSync(join(OUT, `${t.id}.html`), html);
  if (!byIndustry.has(t.industry)) byIndustry.set(t.industry, []);
  byIndustry.get(t.industry).push(t);
}

/* The index deliberately sits the industry's templates side by side, so a
 * clone shows up as two identical columns. */
const cards = [...byIndustry.entries()]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([industry, list]) => `
  <section class="ind">
    <h2>${industry}</h2>
    <div class="row">
      ${list
        .map(
          (t) => `
        <a class="card" href="${t.id}.html" target="_blank" rel="noopener">
          <span class="lay">${t.layout?.hero ?? "fullbleed"} · ${t.layout?.nav ?? "bar"} · ${t.layout?.cards ?? "grid"} · ${t.layout?.rhythm ?? "banded"}</span>
          <strong>${t.name}</strong>
          <em>${t.mood}</em>
          <span class="sw" style="--a:${t.palette.accent};--b:${t.palette.bg};--c:${t.palette.surface}"></span>
        </a>`
        )
        .join("")}
    </div>
  </section>`)
  .join("");

writeFileSync(
  join(OUT, "index.html"),
  `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Template variety — ${templates.length} sites</title>
<style>
:root{color-scheme:dark}
body{margin:0;background:#0c0b0d;color:#f2eee6;font:15px/1.55 ui-sans-serif,system-ui,sans-serif;padding:40px 24px 80px}
.wrap{max-width:1100px;margin:0 auto}
h1{font-size:2rem;margin:0 0 .2em}
p.sub{color:#9a938a;margin:0 0 36px}
h2{font-size:.78rem;text-transform:uppercase;letter-spacing:.18em;color:#e0562d;margin:34px 0 12px}
.row{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
.card{display:block;background:#17161a;border:1px solid #26242a;border-radius:10px;padding:14px;text-decoration:none;color:inherit}
.card:hover{border-color:#e0562d}
.card strong{display:block;margin:.35em 0 .15em}
.card em{display:block;font-style:normal;color:#9a938a;font-size:.85rem}
.lay{font:11px/1.4 ui-monospace,monospace;color:#6f6a63;letter-spacing:.02em}
.sw{display:block;height:26px;margin-top:12px;border-radius:5px;background:linear-gradient(90deg,var(--b) 0 33%,var(--c) 33% 66%,var(--a) 66% 100%)}
</style></head><body><div class="wrap">
<h1>${templates.length} templates · ${byIndustry.size} industries</h1>
<p class="sub">Each card opens a real rendered site. The mono line is the layout it was built with — hero · nav · cards · rhythm. Two cards in one industry with the same mono line are the same website twice.</p>
${cards}
</div></body></html>`
);

console.log(`wrote ${templates.length} sites → ${OUT}`);

if (serve) {
  const { createServer } = await import("node:http");
  const { readFile } = await import("node:fs/promises");
  createServer(async (req, res) => {
    const url = (req.url || "/").split("?")[0];
    /* Rendered sites ask for /images/..., which lives in public/. Try the
     * variety folder first, then fall back to the real asset tree. */
    const candidates = [
      join(OUT, url === "/" ? "index.html" : url),
      join(ROOT, "public", url),
    ];
    for (const file of candidates) {
      try {
        const buf = await readFile(file);
        const type = file.endsWith(".html")
          ? "text/html; charset=utf-8"
          : file.endsWith(".jpg") || file.endsWith(".jpeg")
            ? "image/jpeg"
            : file.endsWith(".css")
              ? "text/css"
              : "application/octet-stream";
        res.writeHead(200, { "Content-Type": type });
        res.end(buf);
        return;
      } catch {
        /* try the next candidate */
      }
    }
    res.writeHead(404).end("not found");
  }).listen(4173, "0.0.0.0", () => console.log("serving on http://0.0.0.0:4173"));
}
