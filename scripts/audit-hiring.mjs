/* Keep the worldwide hiring page honest before it ships to real applicants.
 *
 *   npm run audit:hiring
 *
 * What it protects:
 *   1. No half-translated page. Every language in src/config/hiring.json must
 *      have a complete copy set — a missing key means an applicant in that
 *      market reads a stray English sentence in the middle of their language.
 *   2. No renegotiated pay. Translators rephrase; they do not change numbers.
 *      Every locale must still say 25% / 45% / 22.5% and the 10% ownership
 *      intention, because that is the owner's confirmed plan.
 *   3. No invented terms. Every locale must keep the "job terms are not
 *      specified here" honesty and the work-eligibility requirement.
 *   4. Sane geography. Unique market ids, valid ISO country codes, and no
 *      country claimed by two markets (which would split one applicant pool).
 *   5. Country names actually resolve in every configured language.
 */
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(fs.readFileSync(path.join(root, "src/config/hiring.json"), "utf8"));
const localeSource = path.join(root, "src/data/hiringLocales.ts");
const errors = [];

/* esbuild bundles the TS module (and its JSON import) so this plain script can
 * inspect the real exported copy instead of re-parsing TypeScript by hand. */
const outfile = path.join(root, "node_modules", ".cache", "hiring-locales-audit.mjs");
fs.mkdirSync(path.dirname(outfile), { recursive: true });
await build({
  entryPoints: [localeSource],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile,
  logLevel: "silent",
});
const locales = await import(`${pathToFileURL(outfile).href}?t=${Date.now()}`);

const languages = Array.isArray(config.languages) ? config.languages : [];
const markets = Array.isArray(config.markets) ? config.markets : [];

/* ── configuration sanity ── */
if (!languages.length) errors.push("hiring.json lists no languages");
if (!markets.length) errors.push("hiring.json lists no markets");
if (!languages.some((entry) => entry.code === config.defaultLanguage)) {
  errors.push(`defaultLanguage "${config.defaultLanguage}" is not in the languages list`);
}
const seenLanguageCodes = new Set();
for (const entry of languages) {
  if (!entry?.code) errors.push("a language entry has no code");
  if (seenLanguageCodes.has(entry.code)) errors.push(`duplicate language code ${entry.code}`);
  seenLanguageCodes.add(entry.code);
  if (!entry.label) errors.push(`${entry.code} has no native label`);
  if (!entry.englishLabel) errors.push(`${entry.code} has no English label`);
  if (entry.htmlLang !== entry.code) errors.push(`${entry.code} should set htmlLang to its own tag`);
  if (!["ltr", "rtl"].includes(entry.dir)) errors.push(`${entry.code} has an invalid text direction`);
}
const arabic = languages.find((entry) => entry.code === "ar");
if (arabic && arabic.dir !== "rtl") errors.push("Arabic must render right-to-left");

/* ── geography sanity ── */
const seenMarketIds = new Set();
const countryOwner = new Map();
for (const market of markets) {
  if (!market?.id) errors.push("a market entry has no id");
  if (seenMarketIds.has(market.id)) errors.push(`duplicate market id ${market.id}`);
  seenMarketIds.add(market.id);
  if (!market.englishLabel) errors.push(`market ${market.id} has no English label`);
  if (!Array.isArray(market.countries)) errors.push(`market ${market.id} has no country list`);
  if (market.id !== "anywhere-else" && !market.countries?.length) {
    errors.push(`market ${market.id} lists no countries`);
  }
  for (const code of market.countries || []) {
    if (!/^[A-Z]{2}$/.test(code)) errors.push(`market ${market.id} has an invalid ISO country code "${code}"`);
    if (countryOwner.has(code)) errors.push(`${code} appears in both ${countryOwner.get(code)} and ${market.id}`);
    countryOwner.set(code, market.id);
  }
}
if (!seenMarketIds.has("anywhere-else")) errors.push("a catch-all worldwide market must exist so nobody is turned away");

/* ── copy completeness and integrity ── */
const english = locales.hiringCopy(config.defaultLanguage);
const keys = Object.keys(english);
const digits = (value) => String(value).replace(/\D/g, "");

for (const entry of languages) {
  const copy = locales.hiringCopy(entry.code);
  for (const key of keys) {
    if (typeof copy[key] !== "string" || !copy[key].trim()) errors.push(`${entry.code} is missing copy for "${key}"`);
  }
  for (const key of Object.keys(copy)) {
    if (!keys.includes(key)) errors.push(`${entry.code} has an unknown key "${key}" (add it to the English base too)`);
  }
  /* The pay plan is the owner's, in every language. */
  if (!digits(copy.compOneTitle).includes("25")) errors.push(`${entry.code} must state the 25% one-rep rate`);
  if (!digits(copy.compTeamTitle).includes("45")) errors.push(`${entry.code} must state the 45% team rate`);
  if (!digits(copy.compTeamBody).includes("225")) errors.push(`${entry.code} must state the 22.5% per-rep team share`);
  if (!digits(copy.compAddonTitle).includes("25")) errors.push(`${entry.code} must state the 25% add-on rate`);
  if (!digits(copy.ownershipBody).includes("10")) errors.push(`${entry.code} must state the 10% ownership intention`);
  if (!/\{name\}/.test(copy.successTitle)) errors.push(`${entry.code} successTitle must keep the {name} placeholder`);
  /* Nobody may promise terms the owner has not confirmed. */
  if (!/not been specified|não foram especificados|no se han especificado|n’ont pas été précisés|nicht angegeben|inte angetts|ikke spesifisert|er ikke angivet|لم تُحدَّد|निर्दिष्ट नहीं|未在本页面说明|このページでは指定されていません/.test(copy.termsBody)) {
    errors.push(`${entry.code} must keep the honest "job terms are not specified here" sentence`);
  }
  if (copy.termsBody.length < 60) errors.push(`${entry.code} termsBody looks truncated`);
  if (!copy.fWorkAuth || copy.fWorkAuth.length < 10) errors.push(`${entry.code} must keep the work-eligibility confirmation`);
}

/* ── country names resolve in every language ── */
for (const entry of languages) {
  for (const market of markets) {
    if (!market.countries?.length) continue;
    const label = locales.marketLabel(market.id, entry.code);
    if (!label || label.length < 2) errors.push(`${entry.code}: market ${market.id} produced no readable label`);
    /* A raw ISO code in the label means Intl had no name for it in this
     * language. "USA" in Swedish is a real name, so compare whole tokens. */
    const tokens = label.split(/[·+,]/).map((token) => token.trim());
    if (market.countries.some((code) => tokens.includes(code))) {
      errors.push(`${entry.code}: market ${market.id} fell back to raw country codes (${label})`);
    }
  }
  const worldwide = locales.marketLabel("anywhere-else", entry.code);
  const englishWorldwide = locales.hiringCopy(config.defaultLanguage).anywhereElse;
  if (!worldwide) errors.push(`${entry.code}: worldwide market label is empty`);
  else if (entry.code !== config.defaultLanguage && worldwide === englishWorldwide) {
    errors.push(`${entry.code}: worldwide market label did not localize`);
  }
}

/* ── the client and server must agree on what is accepted ── */
const server = fs.readFileSync(path.join(root, "server/index.mjs"), "utf8");
if (!server.includes("src\", \"config\", \"hiring.json") && !server.includes("hiring.json")) {
  errors.push("server/index.mjs no longer reads src/config/hiring.json");
}
if (!server.includes("invalid-market")) errors.push("server must reject an unrecognized market");
if (!server.includes("invalid-language")) errors.push("server must reject an unsupported language");
if (/status: "approved"/.test(server.split("normalizeApplication")[1]?.split("function findApplication")[0] || "")) {
  errors.push("new applications must not be auto-approved — hiring decisions belong to the owner");
}
const careers = fs.readFileSync(path.join(root, "src/pages/Careers.tsx"), "utf8");
if (!careers.includes("hiringCopy(")) errors.push("Careers.tsx must render localized copy");
if (!careers.includes("workAuthorization")) errors.push("Careers.tsx must collect the work-eligibility confirmation");

fs.rmSync(outfile, { force: true });

if (errors.length) {
  console.error("Hiring audit failed:");
  for (const error of errors) console.error(`  - ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    `Hiring audit passed: ${languages.length} languages × ${keys.length} strings, ${markets.length} markets covering ${countryOwner.size} countries.`
  );
}
