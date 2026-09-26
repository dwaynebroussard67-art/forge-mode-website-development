#!/usr/bin/env node
/* ── Template variety audit ──────────────────────────────────────────
 * Answers one question with numbers instead of adjectives:
 *   "Are these templates actually different, or the same site renamed?"
 *
 * It bundles the REAL modules (src/data/templates.ts, the content engine,
 * the site renderer) with esbuild, renders a 1-page site for every
 * template from an identical brief, and then compares what a visitor can
 * actually perceive:
 *
 *   skeleton  — the DOM shape of the rendered page, with all text, inline
 *               colours, <style> and <script> stripped away. Two templates
 *               that share a skeleton are the same layout wearing a
 *               different name.
 *   look      — palette + font pairing + corner radius.
 *   card      — what the gallery card shows (photo + positioning + chips),
 *               which is what a browser of the library actually sees.
 *   words     — the copy the engine fills in (services, FAQs, taglines).
 *
 * Usage:  node scripts/auditVariety.mjs [--json] [--strict]
 *         --strict exits 1 when any industry has a duplicated skeleton.  */

import { build } from "esbuild";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHash } from "node:crypto";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const asJson = process.argv.includes("--json");
const strict = process.argv.includes("--strict");

/* ── load the real modules through esbuild ─────────────────────────── */

const ENTRY = `
export { templates } from "${ROOT}/src/data/templates.ts";
export { generateContent } from "${ROOT}/src/lib/contentEngine.ts";
export { renderSite } from "${ROOT}/src/lib/renderSite.ts";
`;

async function loadModules() {
  const dir = mkdtempSync(join(tmpdir(), "forge-variety-"));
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

/* ── fingerprints ──────────────────────────────────────────────────── */

const sha = (s) => createHash("sha1").update(s).digest("hex").slice(0, 10);

/** The page's DOM shape only — tag names and class lists, in order.
 *  Every other attribute (alt/src/href/placeholder) and every text node
 *  carries copy, not structure, so it is dropped: two templates that
 *  produce the same token stream are the same layout with different words. */
function skeletonOf(html) {
  const body = html.slice(html.indexOf("<body"));
  const stripped = body
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<style[\s\S]*?<\/style>/g, "");
  const tags = stripped.match(/<\/?[a-zA-Z][^>]*>/g) ?? [];
  return tags
    .map((tag) => {
      const closing = tag.startsWith("</");
      const name = (tag.match(/^<\/?([a-zA-Z0-9]+)/) ?? [, "?"])[1];
      const cls = (tag.match(/\sclass="([^"]*)"/) ?? [])[1];
      return `${closing ? "/" : ""}${name}${cls ? "." + cls.trim().split(/\s+/).join(".") : ""}`;
    })
    .join(" ");
}

/** `skeleton` with the renderer's only content-conditional removed
 *  (`<span class="price">`, emitted when a copy set carries prices) and
 *  repeated siblings collapsed. This is the honest count of how many
 *  layouts were actually designed, as opposed to how many ways the same
 *  layout can be perturbed by copy. */
function shapeOf(skeleton) {
  return skeleton
    .split(" ")
    .filter((tok) => tok !== "span.price" && tok !== "/span")
    .filter((tok, i, arr) => tok !== arr[i - 1])
    .join(" ");
}

/** The bluntest test of all: the page's elements in first-occurrence order,
 *  with every repeat removed. If two templates agree here they are built
 *  from the same parts in the same order — only the repetition counts (how
 *  many services, how many photos) differ, which copy decides, not design. */
function partsOf(skeleton) {
  const seen = new Set();
  return skeleton
    .split(" ")
    .filter((tok) => tok !== "span.price" && tok !== "/span")
    .filter((tok) => (seen.has(tok) ? false : (seen.add(tok), true)))
    .join(" ");
}

/** Which sections the page contains, in the order they appear. */
function sectionsOf(html) {
  return [...html.matchAll(/data-fm-sec="([^"]+)"/g)].map((m) => m[1]).join(">");
}

const BRIEF = {
  businessName: "Audit Business",
  address: "100 Sample Street, Lafayette, LA 70501",
  phone: "(337) 555-0100",
  email: "hello@auditbusiness.com",
  vibe: "",
  words: "",
  notes: "",
};

function measure(theme, generateContent, renderSite) {
  const content = generateContent(theme, BRIEF);
  const html = renderSite(theme, content, { pageCount: 1 });
  const skeleton = skeletonOf(html);
  const look = [
    JSON.stringify(theme.palette),
    theme.fonts.display,
    theme.fonts.body,
    theme.radius,
  ].join("|");
  const card = [
    theme.image,
    theme.realImage ?? "",
    theme.vibe ?? "",
    (theme.useCase ?? "").trim(),
    (theme.conversion ?? []).join(","),
    (theme.trust ?? []).join(","),
    theme.cta ?? "",
  ].join("|");
  const words = [
    content.tagline,
    content.services.map((s) => `${s.name}:${s.desc}`).join("~"),
    content.faqs.map((f) => f.q).join("~"),
    content.specials.map((s) => s.title).join("~"),
  ].join("|");

  return {
    id: theme.id,
    name: theme.name,
    industry: theme.industry,
    skeleton: sha(skeleton),
    skeletonLen: skeleton.length,
    shape: sha(shapeOf(skeleton)),
    parts: sha(partsOf(skeleton)),
    sections: sectionsOf(html),
    look: sha(look),
    card: sha(card),
    words: sha(words),
    image: theme.image,
    fonts: `${theme.fonts.display}/${theme.fonts.body}`,
    layout: theme.layout ? JSON.stringify(theme.layout) : "(none)",
  };
}

/* ── report ────────────────────────────────────────────────────────── */

const groupBy = (rows, key) =>
  rows.reduce((acc, r) => ((acc[r[key]] ??= []).push(r), acc), {});

function main(rows) {
  if (asJson) {
    console.log(JSON.stringify(rows, null, 2));
    return 0;
  }

  const byIndustry = groupBy(rows, "industry");
  const industries = Object.keys(byIndustry).sort();

  console.log(`\n${"─".repeat(70)}`);
  console.log(`TEMPLATE VARIETY AUDIT — ${rows.length} templates, ${industries.length} industries`);
  console.log(`${"─".repeat(70)}\n`);

  let clonePairs = 0;
  let lookDupes = 0;
  let cardDupes = 0;
  let wordDupes = 0;
  const badIndustries = [];

  console.log("industry                    n  layouts(designed)  exact DOM dupes  distinct looks  distinct cards  distinct copy");
  console.log("─".repeat(98));

  for (const ind of industries) {
    const set = byIndustry[ind];
    const n = set.length;
    const shapes = new Set(set.map((r) => r.shape)).size;
    const layouts = new Set(set.map((r) => r.skeleton)).size;
    const looks = new Set(set.map((r) => r.look)).size;
    const cards = new Set(set.map((r) => r.card)).size;
    const words = new Set(set.map((r) => r.words)).size;
    clonePairs += n - layouts;
    lookDupes += n - looks;
    cardDupes += n - cards;
    wordDupes += n - words;
    if (layouts < n) badIndustries.push(ind);
    const flag = layouts < n ? "  ← clones" : "";
    console.log(
      `${ind.padEnd(28)} ${String(n).padStart(2)}  ${String(shapes).padStart(17)}  ${String(n - layouts).padStart(15)}  ${String(looks).padStart(14)}  ${String(cards).padStart(14)}  ${String(words).padStart(13)}${flag}`
    );
  }

  const totalShapes = new Set(rows.map((r) => r.shape)).size;
  const totalSkeletons = new Set(rows.map((r) => r.skeleton)).size;
  const totalLooks = new Set(rows.map((r) => r.look)).size;
  const totalCards = new Set(rows.map((r) => r.card)).size;
  const totalWords = new Set(rows.map((r) => r.words)).size;

  console.log(`\n${"─".repeat(70)}`);
  console.log("WHOLE LIBRARY");
  console.log(`${"─".repeat(70)}`);
  const totalParts = new Set(rows.map((r) => r.parts)).size;
  console.log(`  distinct part-sets         : ${totalParts} / ${rows.length}   (same parts in same order → same layout)`);
  console.log(`  layouts, repeats collapsed : ${totalShapes} / ${rows.length}`);
  console.log(`  distinct page skeletons    : ${totalSkeletons} / ${rows.length}   (exact DOM shape)`);
  console.log(`  distinct looks            : ${totalLooks} / ${rows.length}`);
  console.log(`  distinct gallery cards  : ${totalCards} / ${rows.length}`);
  console.log(`  distinct copy sets      : ${totalWords} / ${rows.length}`);
  console.log(`\n  templates that are a skeleton-clone of a sibling in the same industry: ${clonePairs}`);
  console.log(`  templates that are a look-clone of a sibling                        : ${lookDupes}`);
  console.log(`  templates that are a gallery-card clone of a sibling                : ${cardDupes}`);
  console.log(`  templates that are a copy clone of a sibling                        : ${wordDupes}`);

  if (badIndustries.length) {
    console.log(`\n  industries with cloned skeletons: ${badIndustries.join(", ")}`);
  }

  /* name the worst offenders so this is actionable */
  const skelGroups = groupBy(rows, "skeleton");
  const dupes = Object.entries(skelGroups).filter(([, v]) => v.length > 1);
  if (dupes.length) {
    console.log(`\n${"─".repeat(70)}`);
    console.log(`IDENTICAL-SKELETON CLUSTERS (${dupes.length} clusters, worst first)`);
    console.log(`${"─".repeat(70)}`);
    dupes
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 8)
      .forEach(([key, set]) => {
        console.log(`\n  ${key} — ${set.length} templates, same DOM shape:`);
        for (const r of set) console.log(`      · ${r.name.padEnd(28)} [${r.industry}]`);
      });
  }

  if (strict && clonePairs > 0) {
    console.log(`\n✖ --strict: ${clonePairs} template(s) share a page skeleton with a sibling.`);
    return 1;
  }
  console.log("");
  return 0;
}

const { templates, generateContent, renderSite } = await loadModules();
const rows = templates.map((t) => measure(t, generateContent, renderSite));
process.exit(main(rows));
