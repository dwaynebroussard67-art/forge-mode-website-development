/* Keep the browser's shopping catalog and the server's charge authority in sync. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pricing = JSON.parse(fs.readFileSync(path.join(root, "src/config/pricing.json"), "utf8"));
const closet = fs.readFileSync(path.join(root, "src/data/featureCloset.ts"), "utf8");
const serverIndex = fs.readFileSync(path.join(root, "server/index.mjs"), "utf8");
const errors = [];

for (let pages = 1; pages <= 10; pages++) {
  const price = pricing.pagePricing?.[String(pages)];
  if (!Number.isInteger(price) || price <= 0) errors.push(`Missing/invalid page price for ${pages} page(s)`);
}
if (!Number.isInteger(pricing.membershipPrice) || pricing.membershipPrice <= 0) errors.push("Membership price must be a positive integer");
if (!Number.isInteger(pricing.featureAddonPrice) || pricing.featureAddonPrice <= 0) errors.push("Feature add-on price must be a positive integer");
if (pricing.featureCustomFloor !== pricing.customBuildMinimum) errors.push("Founder feature floor must match customBuildMinimum");
if (pricing.commissionRate !== 0.25) errors.push("One-rep commission must match the owner-confirmed 25% rate");
if (pricing.teamCommissionRate !== 0.45) errors.push("Team commission must match the owner-confirmed 45% combined rate");
if (Math.round(pricing.teamCommissionRate * 100) / 2 !== 22.5) errors.push("Team commission must split evenly at 22.5% per rep");

const closetRows = new Map();
for (const line of closet.split(/\r?\n/)) {
  if (!line.trimStart().startsWith("{ id:")) continue;
  const id = line.match(/\bid:\s*"([a-z0-9-]+)"/i)?.[1];
  const tier = line.match(/\btier:\s*"(core|growth|pro|founder)"/)?.[1];
  const state = line.match(/\bstate:\s*"(ready|beta|roadmap)"/)?.[1];
  if (id && tier && state) closetRows.set(id, { tier, state });
}
const configured = pricing.featurePrices || {};
const fallbackPriceBlock = serverIndex.match(/featurePrices:\s*\{([\s\S]*?)\n\s*\}/)?.[1];
const fallbackPrices = new Map();
if (!fallbackPriceBlock) errors.push("Server fallback feature price map is missing");
else for (const match of fallbackPriceBlock.matchAll(/["']?([a-z0-9-]+)["']?\s*:\s*(-?\d+(?:\.\d+)?)/gi)) {
  fallbackPrices.set(match[1], Number(match[2]));
}
for (const [id, feature] of closetRows) {
  const hasPrice = Object.hasOwn(configured, id);
  if (feature.state !== "ready" && hasPrice) errors.push(`${feature.state} feature ${id} must not be orderable`);
  if (feature.state === "ready" && !hasPrice) errors.push(`Ready feature ${id} has no server price`);
  if (hasPrice) {
    const price = configured[id];
    if (!Number.isInteger(price) || price < 0) errors.push(`Feature ${id} has an invalid price`);
    if (feature.tier === "core" && price !== 0) errors.push(`Core feature ${id} must be included at $0`);
    if (feature.tier === "growth" && price !== pricing.featureAddonPrice) errors.push(`Growth feature ${id} must use featureAddonPrice`);
    if (feature.tier === "founder" && price !== pricing.featureCustomFloor) errors.push(`Founder feature ${id} must use featureCustomFloor`);
  }
}
for (const [id, feature] of closetRows) {
  const hasFallbackPrice = fallbackPrices.has(id);
  if (feature.state === "ready" && !hasFallbackPrice) errors.push(`Ready feature ${id} has no server fallback price`);
  if (feature.state !== "ready" && hasFallbackPrice) errors.push(`Server fallback must not make ${feature.state} feature ${id} orderable`);
  if (hasFallbackPrice) {
    const fallbackPrice = fallbackPrices.get(id);
    if (!Number.isInteger(fallbackPrice) || fallbackPrice < 0) errors.push(`Server fallback price for ${id} is invalid`);
    if (configured[id] !== fallbackPrice) errors.push(`Server fallback price for ${id} does not match pricing.json`);
  }
}
for (const id of Object.keys(configured)) if (!closetRows.has(id)) errors.push(`Price configured for unknown feature ${id}`);
for (const id of fallbackPrices.keys()) if (!closetRows.has(id)) errors.push(`Server fallback price configured for unknown feature ${id}`);

/* Sentinel monitoring plans are subscriptions, not build features, so they
 * live outside featurePrices. The three published prices must stay positive,
 * ordered by capability, and match the site counts the monitor enforces. */
const sentinelTiers = pricing.sentinelTiers || {};
const expectedTiers = { watch: 1, autoheal: 1, agency: 20 };
let previousPrice = 0;
for (const [id, expectedSites] of Object.entries(expectedTiers)) {
  const tier = sentinelTiers[id];
  if (!tier) { errors.push(`Missing Sentinel plan ${id}`); continue; }
  if (!Number.isInteger(tier.price) || tier.price <= 0) errors.push(`Sentinel plan ${id} needs a positive integer price`);
  if (!Number.isInteger(tier.sites) || tier.sites <= 0) errors.push(`Sentinel plan ${id} needs a positive site count`);
  if (tier.price <= previousPrice) errors.push(`Sentinel plans must increase with capability (${id})`);
  if (tier.sites !== expectedSites) errors.push(`Sentinel plan ${id} must allow ${expectedSites} site(s)`);
  previousPrice = tier.price;
}

/* Monthly tiers (owner-published 2026-12-29, shown on /doing-now) are
 * display prices added by email confirmation — no server checkout reads
 * them — but they still live here so the page, the server fallback, and
 * any future enrollment can never drift apart. Member must stay aligned
 * with the long-standing membershipPrice, and prices must climb with the
 * tier ladder. */
const monthlyTiers = pricing.monthlyTiers || {};
let previousTierPrice = 0;
for (const id of ["member", "builder", "partner", "founder"]) {
  const price = monthlyTiers[id];
  if (!Number.isInteger(price) || price <= 0) { errors.push(`Monthly tier ${id} needs a positive integer price`); continue; }
  if (price <= previousTierPrice) errors.push(`Monthly tiers must increase with capability (${id})`);
  previousTierPrice = price;
}
if (monthlyTiers.member !== pricing.membershipPrice) errors.push("Member monthly tier must match membershipPrice");

if (errors.length) {
  console.error("Pricing audit failed:");
  for (const error of errors) console.error(`  - ${error}`);
  process.exitCode = 1;
} else {
  console.log(`Pricing audit passed: ${Object.keys(pricing.pagePricing).length} page prices, $${pricing.membershipPrice}/mo, ${Object.keys(configured).length} orderable features, ${Object.keys(sentinelTiers).length} Sentinel plans, ${Object.keys(monthlyTiers).length} monthly tiers.`);
}
