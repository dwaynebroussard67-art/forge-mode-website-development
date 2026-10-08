/* Probe: invented facts across the 8 Quick Start picks, for two city inputs.
 * Builds once, boots /builder with the hand-off a QuickStart customer produces,
 * and scans the AUTO-GENERATED preview HTML for fabricated facts. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildBundle, bootAt, settle } from "./harness.mjs";

const TEMPLATES = process.env.ALL === "1"
  ? fs.readFileSync(new URL("./template-ids.txt", import.meta.url), "utf8").split("\n").filter(Boolean)
  : ["barber", "diner", "trades", "auto-repair", "butcher", "seafood", "bar", "charter-tide-table"];
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const OFFSET = Number(process.env.OFFSET || 0), COUNT = Number(process.env.COUNT || 9999);
const CITIES = (process.env.CITIES || "Abbeville,").split(",");
const PATTERNS = {
  street: /123 Main Street/,
  "Your Town": /Your Town/,
  "hello@ email": /hello@/,
  "invented hours": /Monday – Friday<\/td><td>8:00 AM/,
  "Serving <city>": /Serving [A-Z][a-z]+\./,
  "Abbeville text": /Abbeville/,
  "leads/submit POST": /fetch\('\/api\/leads\/submit/,
  "placeholder review": /\[Sample review/,
  "named reviewer (fake)": /D\. Broussard|K\. Landry|M\. Thibodeaux/,
  "D. Broussard": /D\. Broussard/,
  "K. Landry": /K\. Landry/,
  "Licensed, insured": /Licensed, insured/,
  "Background-checked": /Background-checked/,
  // After RT-04: placeholders are shown (these hits are expected, not failures).
  "placeholder address": /\[Add your street address\]/,
  "placeholder phone": /\[Add your phone\]/,
  "placeholder hours": /\[Add your business hours\]/,
  // Failures: a dead tel: link (no digits) or an empty mailto: href.
  "BAD tel: href": /href="tel:(?![0-9+])/,
  "BAD mailto: href": /href="mailto:(?=["?])/,
};

const bundle = await buildBundle();
const rows = [];
for (const template of (ONLY || TEMPLATES.slice(OFFSET, OFFSET + COUNT))) {
  for (const city of CITIES) {
    const qs = new URLSearchParams({
      template, pages: process.env.PAGES || "3", quickstart: "1", ai: "1",
      name: "Ray's Tire & Alignment", phone: process.env.PHONE ?? "(337) 555-0199",
      city, tagline: "", about: "", vibe: "sharp",
    });
    const { window } = await bootAt(bundle, `/builder?${qs.toString()}`);
    await settle(2000);
    const srcdoc = window.document.querySelector("iframe")?.getAttribute("srcdoc") || "";
    const hits = Object.entries(PATTERNS).filter(([, re]) => re.test(srcdoc)).map(([k]) => k);
    rows.push({ template, city: city || "(blank)", chars: srcdoc.length, hits });
    console.log("ROW " + JSON.stringify({ template, chars: srcdoc.length, hits }));
    fs.writeFileSync(path.join(os.tmpdir(), `fm-redteam-dump-${process.env.TAG || "x"}-${template}-p${process.env.PAGES || 3}.html`), srcdoc);
    window.close();
  }
}
for (const r of []) {
  console.log(`${r.template.padEnd(18)} city=${r.city.padEnd(9)} chars=${String(r.chars).padEnd(6)} ${r.hits.join(" | ") || "(none)"}`);
}

process.exit(0);
