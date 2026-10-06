#!/usr/bin/env node
/* ── The Stack — template contract audit ─────────────────────────────
 *
 * The Stack handoff (docs/STACK_HANDOFF.md, §0.8) names this audit as the
 * second next step and calls it "the unmeasured variable that determines
 * P2's real size." It asks for one row per template:
 *
 *   Template | Renders all 7 blocks? | Fields needed outside SiteData |
 *   data-fm-id coverage | categoryFit declared | Verdict
 *
 * This script answers that against the real code instead of against the
 * dossier's assumptions, and rewrites the data block in
 * docs/STACK_AUDIT.md between the BEGIN/END GENERATED markers.
 *
 *   node scripts/stack-audit.mjs           # print a summary
 *   node scripts/stack-audit.mjs --write   # also rewrite the doc block
 *   node scripts/stack-audit.mjs --json    # machine-readable, no writes
 *
 * It deliberately does NOT change any template. The audit's job is to
 * measure, and per §0.8 the honest report is the valuable output.
 */

import { build } from "esbuild";
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DOC = join(ROOT, "docs", "STACK_AUDIT.md");
const asJson = process.argv.includes("--json");
const write = process.argv.includes("--write");

/* ── load the real modules ─────────────────────────────────────────── */

const ENTRY = `
export { templates } from "${ROOT}/src/data/templates.ts";
export { generateContent } from "${ROOT}/src/lib/contentEngine.ts";
export { renderSite, PAGE_ORDER, SECTION_ORDER } from "${ROOT}/src/lib/renderSite.ts";
`;

async function loadModules() {
  const dir = mkdtempSync(join(tmpdir(), "forge-stack-audit-"));
  const entry = join(dir, "entry.ts");
  const outfile = join(dir, "bundle.mjs");
  writeFileSync(entry, ENTRY);
  await build({
    entryPoints: [entry],
    bundle: true,
    format: "esm",
    platform: "node",
    outfile,
    absWorkingDir: ROOT,
    logLevel: "silent",
  });
  const mod = await import(pathToFileURL(outfile).href);
  rmSync(dir, { recursive: true, force: true });
  return mod;
}

const BRIEF = {
  businessName: "Audit Sample Co.",
  industry: "",
  address: "123 Main Street, Your Town, LA 70510",
  phone: "(337) 555-0142",
  email: "hello@example.com",
  words: "",
  vibe: "",
  notes: "",
};

/* ── what the renderer emits, and what the contract assumes ────────── */

/** Body sections the renderer can produce. The Stack's dossier says
 *  "7 blocks"; the real renderer has nine body sections plus a hero and
 *  an intro band, so the block list has to be reconciled before P2. */
const BODY_SECTIONS = ["services", "about", "gallery", "reviews", "specials", "faq", "team", "news", "contact"];

/** SiteContent fields each section actually consumes. Read off the
 *  renderer's section functions. This is the "fields needed outside
 *  SiteData" question, asked in the only direction that resolves: which
 *  fields each block requires, and whether every template supplies them. */
const SECTION_FIELDS = {
  services: ["services"],
  about: ["about", "address", "phone"],
  gallery: ["gallery"],
  reviews: ["testimonials"],
  specials: ["specials"],
  faq: ["faqs"],
  team: ["team"],
  news: ["news"],
  contact: ["address", "phone", "email", "hours"],
};

const countBlocks = (html) => {
  const sections = (html.match(/<section\b/g) || []).length;
  const pages = (html.match(/data-page="/g) || []).length;
  return Math.max(sections, pages);
};

const main = async () => {
  const { templates, generateContent, renderSite } = await loadModules();

  const rows = [];
  const paletteSet = new Set();
  const fontSet = new Set();
  const industrySet = new Set();

  for (const t of templates) {
    let emptySections = [];
    let blocks = 0;
    let tagged = 0;
    let renderError = null;

    try {
      const content = generateContent(t, BRIEF);

      /* Which sections would render with nothing real in them? */
      for (const id of BODY_SECTIONS) {
        const fields = SECTION_FIELDS[id] || [];
        const empty = fields.some((f) => {
          const v = content[f];
          if (Array.isArray(v)) return v.length === 0;
          return !v;
        });
        if (empty) emptySections.push(id);
      }

      const html = renderSite(t, content, { pages: 1, single: false });
      blocks = countBlocks(html);
      tagged = (html.match(/data-fm-id=/g) || []).length;
    } catch (err) {
      renderError = String(err && err.message ? err.message : err);
    }

    paletteSet.add(JSON.stringify(t.palette));
    fontSet.add(`${t.fonts.display}|${t.fonts.body}`);
    industrySet.add(t.industry);

    rows.push({
      id: t.id,
      name: t.name,
      industry: t.industry,
      blocks,
      tagged,
      fmCoverage: blocks ? Math.round((tagged / blocks) * 100) : 0,
      emptySections,
      hasCategoryFit: false, // no such field exists on Theme
      hasVersion: false, //            no such field exists on Theme
      error: renderError,
    });
  }

  const totals = {
    templates: rows.length,
    industries: industrySet.size,
    distinctPalettes: paletteSet.size,
    distinctFontPairs: fontSet.size,
    blocksPerTemplate: rows.length ? Math.round(rows.reduce((a, r) => a + r.blocks, 0) / rows.length) : 0,
    fmTagged: rows.reduce((a, r) => a + r.tagged, 0),
    fmCoverage: 0,
    categoryFit: 0,
    versioned: 0,
    withEmptySections: rows.filter((r) => r.emptySections.length).length,
    renderErrors: rows.filter((r) => r.error).length,
  };
  const totalBlocks = rows.reduce((a, r) => a + r.blocks, 0);
  totals.fmCoverage = totalBlocks ? Math.round((totals.fmTagged / totalBlocks) * 100) : 0;

  if (asJson) {
    process.stdout.write(JSON.stringify({ totals, rows }, null, 2) + "\n");
    return;
  }

  /* ── console summary ─────────────────────────────────────────────── */
  const line = (k, v) => process.stdout.write(`  ${k.padEnd(38)}: ${v}\n`);
  process.stdout.write("\nThe Stack — template contract audit\n\n");
  line("templates audited", totals.templates);
  line("industries (free-form strings)", totals.industries);
  line("distinct palettes", `${totals.distinctPalettes} (free-form hex — no PaletteToken enum)`);
  line("distinct font pairings", `${totals.distinctFontPairs} (free-form strings — no TypePairToken enum)`);
  line("body sections per template", `${BODY_SECTIONS.length} (+ hero + intro; the dossier assumes 7 blocks)`);
  line("average block roots rendered", totals.blocksPerTemplate);
  line("block roots carrying data-fm-id", `${totals.fmTagged} of ${totalBlocks} (${totals.fmCoverage}%)`);
  line("templates declaring categoryFit", `${totals.categoryFit} of ${totals.templates}`);
  line("templates pinned to a version", `${totals.versioned} of ${totals.templates}`);
  line("templates with an empty section", totals.withEmptySections);
  line("render errors", totals.renderErrors);
  process.stdout.write("\n");

  /* ── refresh the generated block in the doc ──────────────────────── */
  if (write) {
    if (!existsSync(DOC)) {
      process.stdout.write(`! ${DOC} does not exist — nothing to rewrite.\n`);
      process.exitCode = 1;
      return;
    }
    const BEGIN = "<!-- BEGIN GENERATED: stack-audit -->";
    const END = "<!-- END GENERATED: stack-audit -->";
    const doc = readFileSync(DOC, "utf8");
    const a = doc.indexOf(BEGIN);
    const b = doc.indexOf(END);
    if (a === -1 || b === -1) {
      process.stdout.write(`! ${DOC} is missing the BEGIN/END GENERATED markers.\n`);
      process.exitCode = 1;
      return;
    }

    const table = [
      "| Template | Industry | Blocks | `data-fm-id` | Empty sections | `categoryFit` | Version | Verdict |",
      "|---|---|---:|---:|---|---|---|---|",
      ...rows.map((r) => {
        const verdict = r.error
          ? "does not render"
          : r.emptySections.length
            ? "conforms after additive change"
            : "requires contract change";
        return `| \`${r.id}\` — ${r.name} | ${r.industry} | ${r.blocks} | ${r.fmCoverage}% | ${r.emptySections.length ? r.emptySections.join(", ") : "—"} | no | no | ${verdict} |`;
      }),
    ].join("\n");

    const summary = [
      "```",
      `templates audited                    : ${totals.templates}`,
      `industries (free-form strings)       : ${totals.industries}`,
      `distinct palettes                    : ${totals.distinctPalettes}   (free-form hex, no PaletteToken enum)`,
      `distinct font pairings               : ${totals.distinctFontPairs}   (free-form strings, no TypePairToken enum)`,
      `body sections rendered per template  : ${BODY_SECTIONS.length}   (+ hero + intro; the dossier assumes 7 blocks)`,
      `average block roots per template     : ${totals.blocksPerTemplate}`,
      `block roots carrying data-fm-id      : ${totals.fmTagged} of ${totalBlocks}  (${totals.fmCoverage}%)`,
      `templates declaring categoryFit      : ${totals.categoryFit} of ${totals.templates}`,
      `templates pinned to a version        : ${totals.versioned} of ${totals.templates}`,
      `templates with an empty section      : ${totals.withEmptySections}`,
      `render errors                        : ${totals.renderErrors}`,
      "```",
    ].join("\n");

    const replacement = [
      BEGIN,
      "",
      "_Generated by `node scripts/stack-audit.mjs --write`. Do not hand-edit this block._",
      "",
      "### Headline numbers",
      "",
      summary,
      "",
      "### Every template",
      "",
      table,
      "",
      END,
    ].join("\n");

    writeFileSync(DOC, doc.slice(0, a) + replacement + doc.slice(b + END.length), "utf8");
    process.stdout.write(`✓ rewrote the generated block in ${DOC}\n`);
  }
};

main();
