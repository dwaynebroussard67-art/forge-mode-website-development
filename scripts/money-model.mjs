#!/usr/bin/env node
/* Reproducible money model for docs/MONEY_RED_TEAM.md.
 *
 * Reads the live catalog from src/config/pricing.json, applies the processing
 * and commission rules the code enforces, and prints markdown tables.
 * Every third-party price is tagged VERIFIED (checked 2026-10-10 against the
 * vendor or a current source) or ASSUMED (edit ASSUMED below and rerun).
 *
 * Usage: node scripts/money-model.mjs            (prints markdown)
 *        npm run money:model                                                 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PRICING = JSON.parse(fs.readFileSync(path.join(root, "src", "config", "pricing.json"), "utf8"));
const r2 = (n) => Math.round(n * 100) / 100;
const usd = (n) => `$${(Math.round(n * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* ── third-party prices ───────────────────────────────────────────── */
const VERIFIED = {
  stripeCardPct: 0.029, // US online card: 2.9% + 30¢ (Stripe public pricing)
  stripeCardFixed: 0.3,
  stripeDisputeFee: 15, // per dispute received; $15 more if you contest (returned if you win)
  renderStarter: 7, // always-on web service, per month
  renderDiskPerGb: 0.25, // persistent disk, per GB per month
  renderDiskGb: 1, // render.yaml: sizeGB: 1
  vercelPro: 20, // per seat per month; required for commercial use (Hobby is non-commercial)
  laLlcArticlesFee: 125, // $100 until 2026-10-01, $125 after (SOS schedule as reported; confirm at geauxBIZ)
  laLlcAnnualReport: 35, // per year; $30 online before 2026-10-01 (reported)
};

const ASSUMED = {
  domainPerYear: 15, // .com renewal, estimate
  workspaceEmailPerMonth: 0, // set to the real business-email cost once chosen
  bookkeepingPerMonth: 50, // placeholder until a bookkeeper is quoted
  insurancePerMonth: 40, // general liability / E&O placeholder; quote needed
  registeredAgentPerYear: 99, // optional; quoted by a service, not required if you act as agent
  counselSetup: 1500, // one-time: terms, refund policy, LA sales-tax and entity review (low end)
  cpaSetup: 500, // one-time: entity and sales-tax setup review
  disputeRate: 0.01, // share of card sales disputed; placeholder
  // Mix of what customers buy (sums to 1). Built from pagePricing.
  mix: [
    { label: "1–2 pages", share: 0.4, price: PRICING.pagePricing["1"] },
    { label: "3 pages", share: 0.3, price: PRICING.pagePricing["3"] },
    { label: "4–5 pages (avg)", share: 0.2, price: (PRICING.pagePricing["4"] + PRICING.pagePricing["5"]) / 2 },
    { label: "custom build (floor)", share: 0.1, price: PRICING.customBuildMinimum },
  ],
  // Sales per month in each timing scenario.
  scenarios: [
    { name: "Quiet", perMonth: 1 },
    { name: "Base", perMonth: 4 },
    { name: "Push", perMonth: 12 },
  ],
  // Discount applied to the collected amount, after the commission fix.
  discount: 0,
};

/* ── per-sale economics, matching the code ────────────────────────── */
// Commission is on the amount actually received (server fix in /api/sales/:id/paid).
function perSale(list, { discount = ASSUMED.discount, team = false } = {}) {
  const collected = r2(list * (1 - discount));
  const stripe = r2(collected * VERIFIED.stripeCardPct + VERIFIED.stripeCardFixed);
  const commissionRate = team ? PRICING.teamCommissionRate : PRICING.commissionRate;
  const commission = r2(collected * commissionRate);
  const dispute = r2(ASSUMED.disputeRate * VERIFIED.stripeDisputeFee);
  const net = r2(collected - stripe - commission - dispute);
  return { list, collected, stripe, commission, dispute, net };
}

const blended = (opts) => {
  const rows = ASSUMED.mix.map((m) => ({ ...m, ...perSale(m.price, opts) }));
  const avgPrice = rows.reduce((s, m) => s + m.price * m.share, 0);
  const avgNet = rows.reduce((s, m) => s + m.net * m.share, 0);
  return { rows, avgPrice: r2(avgPrice), avgNet: r2(avgNet) };
};

/* ── fixed monthly and one-time costs ─────────────────────────────── */
const monthlyFixed = [
  ["Render Starter web service", VERIFIED.renderStarter, "verified"],
  ["Render persistent disk (1 GB)", VERIFIED.renderDiskPerGb * VERIFIED.renderDiskGb, "verified"],
  ["Vercel Pro (commercial use)", VERIFIED.vercelPro, "verified"],
  ["LA LLC annual report (amortised)", VERIFIED.laLlcAnnualReport / 12, "verified"],
  ["Domain (amortised)", ASSUMED.domainPerYear / 12, "assumed"],
  ["Business email", ASSUMED.workspaceEmailPerMonth, "assumed"],
  ["Bookkeeping", ASSUMED.bookkeepingPerMonth, "assumed"],
  ["Insurance placeholder", ASSUMED.insurancePerMonth, "assumed"],
];
const fixedTotal = r2(monthlyFixed.reduce((s, [, v]) => s + v, 0));
const setup = [
  ["LA LLC Articles of Organization", VERIFIED.laLlcArticlesFee, "verified (confirm)"],
  ["Counsel review (terms, refunds, sales tax)", ASSUMED.counselSetup, "assumed"],
  ["CPA setup review", ASSUMED.cpaSetup, "assumed"],
];
const setupTotal = setup.reduce((s, [, v]) => s + v, 0);

/* ── output ───────────────────────────────────────────────────────── */
const out = [];
const p = (s = "") => out.push(s);

p("## Per-sale economics (list price → net)");
p("");
p("| Pages | List | Stripe fee | Rep commission (solo 25%) | Dispute expectation | Net to company | Team net (45% split) |");
p("| --- | ---: | ---: | ---: | ---: | ---: | ---: |");
for (const n of Object.keys(PRICING.pagePricing)) {
  const s = perSale(PRICING.pagePricing[n]);
  const t = perSale(PRICING.pagePricing[n], { team: true });
  p(`| ${n} | ${usd(s.list)} | ${usd(s.stripe)} | ${usd(s.commission)} | ${usd(s.dispute)} | ${usd(s.net)} | ${usd(t.net)} |`);
}
p("");
const b = blended({});
p("## Blended customer mix (assumed)");
p("");
p("| Customer buys | Share | List | Net |");
p("| --- | ---: | ---: | ---: |");
for (const m of b.rows) p(`| ${m.label} | ${Math.round(m.share * 100)}% | ${usd(m.price)} | ${usd(m.net)} |`);
p(`| **Blended** | 100% | **${usd(b.avgPrice)}** | **${usd(b.avgNet)}** |`);
p("");
p(`Discount sensitivity (15% off, commission on collected amount): net ${usd(blended({ discount: 0.15 }).avgNet)} per sale.`);
p("");
p("## Fixed costs");
p("");
p("| Item | Per month | Basis |");
p("| --- | ---: | --- |");
for (const [name, v, basis] of monthlyFixed) p(`| ${name} | ${usd(v)} | ${basis} |`);
p(`| **Total fixed** | **${usd(fixedTotal)}** | |`);
p("");
p("| One-time setup | Amount | Basis |");
p("| --- | ---: | --- |");
for (const [name, v, basis] of setup) p(`| ${name} | ${usd(v)} | ${basis} |`);
p(`| **Total setup** | **${usd(setupTotal)}** | |`);
p("");
p(`Break-even on fixed costs alone: ${(fixedTotal / b.avgNet).toFixed(2)} sales per month.`);
p(`Break-even including setup over 12 months: ${((fixedTotal * 12 + setupTotal) / b.avgNet / 12).toFixed(2)} sales per month.`);
p("");
p("## Timing scenarios (36 months from go-live)");
p("");
p("| Scenario | Sales / month | Gross / year | Net / year before fixed | Profit / year after fixed | Month setup is paid back |");
p("| --- | ---: | ---: | ---: | ---: | --- |");
for (const sc of ASSUMED.scenarios) {
  const grossYr = sc.perMonth * 12 * b.avgPrice;
  const netYr = sc.perMonth * 12 * b.avgNet;
  const profitYr = netYr - fixedTotal * 12;
  let cum = -setupTotal;
  let payback = "not within 36 months";
  for (let m = 1; m <= 36; m++) {
    cum += sc.perMonth * b.avgNet - fixedTotal;
    if (cum >= 0) {
      payback = `month ${m}`;
      break;
    }
  }
  p(`| ${sc.name} | ${sc.perMonth} | ${usd(grossYr)} | ${usd(netYr)} | ${usd(profitYr)} | ${payback} |`);
}
p("");
p("Cash timing for a new Stripe account: funds become available about 2 business days after each card payment; the first payout is typically 7–14 days after the first live payment, and Stripe can hold a reserve for 30–90 days.");
p("");

console.log(out.join("\n"));
