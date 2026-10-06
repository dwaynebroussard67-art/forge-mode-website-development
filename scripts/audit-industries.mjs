#!/usr/bin/env node
/* ── Industry detection audit ─────────────────────────────────────────
 * Both engines classify a business into an industry by keyword, and they
 * are supposed to agree:
 *
 *   src/lib/intel.ts      — the Build Studio's notes ingest (client)
 *   server/specSite.mjs   — the overnight pipeline (server)
 *
 * They drifted before (PR #14 fixed six collisions) and they drifted
 * again during wave 5: "escrow" filed title companies as real-estate
 * agencies, bare "banquet" filed event halls as wedding venues, and the
 * `pets` list matched "pet" inside "Petit" and "cat" inside "catalog".
 *
 * Two jobs:
 *   1. assert both engines return the SAME key for the same input
 *   2. assert the specific categories in CASES land where they should
 *
 *   node scripts/audit-industries.mjs
 *   node scripts/audit-industries.mjs --strict   # exit 1 on any failure
 *
 * Detection returns null (client) or "generic" (server) when nothing
 * matches — that difference is expected and normalised here.
 */

import { build } from "esbuild";
import { writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { detectIndustry as detectServer } from "../server/specSite.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const strict = process.argv.includes("--strict");

/* `want` is the expected template key. `null` means "either engine may
 * pick anything, but they must agree with each other". */
const CASES = [
  /* ── wave 6: the six new categories ── */
  ["mortgage-signature-page", "Acadiana Title & Closing", "title company, escrow and closing services"],
  ["mortgage-signature-page", "Sterling Escrow Co", "escrow company"],
  ["mortgage-clear-to-close", "Bayou Mortgage Group", "mortgage broker, pre-approval and refinance"],
  ["dental-ortho-line", "Pelican Orthodontics", "braces and clear aligners for kids"],
  ["dental-gentle-room", "Bayou Teche Family Dental", "dentist office, cleanings and fillings"],
  ["wedding-the-reception", "The Cypress Barn", "wedding venue and reception hall"],
  ["wedding-petal-and-stem", "Magnolia & Moss", "florist, wedding flowers and bouquets"],
  ["studio-marley-floor", "Riverside Dance Academy", "dance studio, ballet and tap classes"],
  ["studio-open-mat", "Vermilion Karate", "martial arts dojo, karate for kids"],
  ["tutoring-first-position", "Second Line Music School", "piano lessons and guitar lessons"],
  ["tutoring-the-study", "Bayou Learning Studio", "tutoring and SAT prep"],
  ["seasonal-rolling-store", "The Rolling Pantry", "mobile boutique and pop-up shop"],
  ["seasonal-the-stand", "Thibodeaux Farm Stand", "farm stand with a pumpkin patch"],

  /* ── the collisions that keep coming back ── */
  ["pets", "Le Petit Pet Grooming", "dog grooming and boarding"], // "pet" inside "Petit"
  ["boutique", "Petit Boutique", "clothing shop and gifts"], //        "cat" inside "catalog"
  ["realestate-corner-office", "Gautreaux Realty", "real estate agent, escrow and listings"], //   "escrow" belongs to agents too
  ["venue-the-barn", "Bayou Event Center", "banquet hall for rent"], //       bare "banquet" is an event word
  ["dental", "Acadiana Family Clinic", "medical clinic, family medicine"], // ortho must not steal general clinics
  ["law", "Bertrand & Sons Law", "attorney at law"],
  ["barber", "Coco's Barbershop", "haircuts and fades"],
  ["diner", "Mable's Plate Lunch", "cafe and grill"],
  ["butcher", "Arnaud's Meat Market", "butcher shop and boudin"],
  ["landscape", "Green Leaf Lawn Care", "lawn mowing and landscaping"], // "law" inside "lawn"
  ["charter-tide-table", "Vermilion Line Guide Service", "fishing charter and inshore guide"],
  ["storm-parish-ready", "Parish Ready Power", "standby generator installation"],
  ["auto-repair", "Vidrine Motor Works", "auto repair and mechanic"],
  ["auto", "Showroom Detail", "ceramic coating and car detailing"],

  /* ── agreement only: no strong signal either way ── */
  [null, "Petroleum Services LLC", "industrial supplier"],
  [null, "Bayou Business Solutions", "consulting"],
];

const dir = mkdtempSync(join(tmpdir(), "forge-industries-"));
const entry = join(dir, "entry.ts");
const outfile = join(dir, "bundle.mjs");
writeFileSync(entry, `export { detectIndustryKey } from "${ROOT}/src/lib/intel.ts";`);
await build({ entryPoints: [entry], bundle: true, format: "esm", platform: "node", outfile, absWorkingDir: ROOT, logLevel: "silent" });
const { detectIndustryKey } = await import(pathToFileURL(outfile).href);
rmSync(dir, { recursive: true, force: true });

const norm = (v) => (v === null || v === undefined || v === "generic" ? "(none)" : v);

let pass = 0;
const failures = [];

for (const [want, name, hint] of CASES) {
  const server = norm(detectServer(name, hint));
  const client = norm(detectIndustryKey(name, hint, ""));
  const agree = server === client;
  const correct = want === null || server === want;
  const ok = agree && correct;

  if (ok) pass += 1;
  else {
    failures.push(
      `${name} — ${!agree ? `engines disagree (client=${client}, server=${server})` : `expected ${want}, got ${server}`}`
    );
  }
  process.stdout.write(
    `  ${ok ? "\x1b[32m✓\x1b[0m" : "\x1b[31m✗\x1b[0m"} ${name.padEnd(28)} ${String(server).padEnd(24)}` +
      `${agree ? "" : ` client=${client}`}${want && server !== want ? `  (wanted ${want})` : ""}\n`
  );
}

process.stdout.write(`\n${pass}/${CASES.length} detection cases pass — both engines agree\n`);
if (failures.length) {
  process.stdout.write(`\nFAILED:\n${failures.map((f) => `  - ${f}`).join("\n")}\n`);
}
if (strict && failures.length) process.exit(1);
