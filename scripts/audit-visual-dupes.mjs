#!/usr/bin/env node
/* ── Visual duplicate finder ─────────────────────────────────────────
 * "Two templates are the same website" is a question about what a visitor
 * perceives, not about names. This script measures the five things a
 * person actually sees, per template:
 *
 *   photo    — the hero/gallery image a browser clicks on
 *   palette  — background + accent + text colours
 *   type     — the display/body font pairing
 *   layout   — hero/nav/cards/rhythm/order axes
 *   words    — the copy the engine renders for that theme
 *
 * It reports every pair that matches on photo+palette+type+layout, and any
 * group of templates that share a hero photo at all.
 *
 * Usage: node scripts/audit-visual-dupes.mjs [--json]
 */
import { build } from "esbuild";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHash } from "node:crypto";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const asJson = process.argv.includes("--json");

const ENTRY = `
export { templates } from "${ROOT}/src/data/templates.ts";
export { generateContent } from "${ROOT}/src/lib/contentEngine.ts";
export { renderSite } from "${ROOT}/src/lib/renderSite.ts";
export { sampleFor } from "${ROOT}/src/data/sampleBusinesses.ts";
`;

const dir = mkdtempSync(join(tmpdir(), "fm-dupes-"));
const out = join(dir, "catalog.mjs");
writeFileSync(join(dir, "entry.ts"), ENTRY);
await build({
  entryPoints: [join(dir, "entry.ts")],
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: out,
  logLevel: "error",
  external: ["react", "react-dom", "react/jsx-runtime"],
  alias: { "@": join(ROOT, "src") },
});
const mod = await import(pathToFileURL(out).href);
rmSync(dir, { recursive: true, force: true });

const { templates, renderSite, generateContent, sampleFor } = mod;

const h = (s) => createHash("sha1").update(String(s)).digest("hex").slice(0, 10);

const rows = templates.map((t) => {
  let skeleton = "";
  let words = "";
  try {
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
    skeleton = h(
      html
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/>[^<]+</g, "><")
        .replace(/\s(target|href|src|alt|class|id|style)="[^"]*"/gi, "")
        .replace(/\s+/g, " "),
    );
    words = h(
      [
        content.businessName, content.tagline, content.intro,
        ...(content.services || []).map((s) => s.name + s.desc),
        ...(content.faq || []).map((f) => f.q + f.a),
      ].join("|"),
    );
  } catch {
    skeleton = "ERR";
  }
  return {
    id: t.id,
    name: t.name,
    industry: t.industry,
    mood: t.mood,
    image: t.image,
    realImage: t.realImage || "",
    palette: t.palette,
    paletteKey: [t.palette.bg, t.palette.accent, t.palette.text].join("|"),
    fonts: `${t.fonts.display} / ${t.fonts.body}`,
    fontsKey: `${t.fonts.display}|${t.fonts.body}`,
    radius: t.radius,
    layout: t.layout,
    layoutKey: t.layout
      ? `${t.layout.hero}|${t.layout.nav}|${t.layout.cards}|${t.layout.rhythm}|${(t.layout.order || []).join(",")}`
      : "none",
    vibe: t.vibe || "",
    useCase: t.useCase || "",
    skeleton,
    words,
    theme: t,
  };
});

const pairs = (keyFn, label) => {
  const g = new Map();
  for (const r of rows) {
    const k = keyFn(r);
    if (!g.has(k)) g.set(k, []);
    g.get(k).push(r);
  }
  return [...g.entries()].filter(([, v]) => v.length > 1).map(([k, v]) => ({ key: k, group: v }));
};

const report = {
  total: rows.length,
  sameImage: pairs((r) => r.image, "image"),
  sameRealImage: pairs((r) => r.realImage, "realImage").filter((g) => g.key),
  samePalette: pairs((r) => r.paletteKey, "palette"),
  sameFonts: pairs((r) => r.fontsKey, "fonts"),
  sameLayout: pairs((r) => `${r.industry}|${r.layoutKey}`, "layout"),
  fullVisualClone: pairs(
    (r) => `${r.image}|${r.paletteKey}|${r.fontsKey}|${r.layoutKey}`,
    "visual",
  ),
  sameSkeleton: pairs((r) => r.skeleton, "skeleton"),
  sameWords: pairs((r) => r.words, "words"),
  tripleStack: pairs(
    (r) => `${r.paletteKey}|${r.fontsKey}|${r.layoutKey}`,
    "palette+fonts+layout",
  ),
};

if (asJson) {
  console.log(
    JSON.stringify(
      {
        ...report,
        rows: rows.map(({ theme, ...r }) => r),
      },
      null,
      2,
    ),
  );
} else {
  const show = (title, groups) => {
    console.log(`\n━━ ${title} — ${groups.length} duplicate group(s)`);
    for (const g of groups) {
      console.log(`  • ${g.key}`);
      for (const r of g.group) console.log(`      ${r.id.padEnd(30)} ${r.industry.padEnd(28)} ${r.name}`);
    }
  };
  console.log(`Forge Mode catalog: ${rows.length} templates`);
  show("SAME HERO PHOTO", report.sameImage);
  show("SAME PALETTE (bg/accent/text)", report.samePalette);
  show("SAME FONT PAIR", report.sameFonts);
  show("SAME LAYOUT AXES IN SAME INDUSTRY", report.sameLayout);
  show("PALETTE + FONTS + LAYOUT ALL IDENTICAL", report.tripleStack);
  show("FULL VISUAL CLONE (photo + palette + fonts + layout)", report.fullVisualClone);
  show("IDENTICAL RENDERED DOM SKELETON", report.sameSkeleton);
  show("IDENTICAL GENERATED COPY", report.sameWords);
}
