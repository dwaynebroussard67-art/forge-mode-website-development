#!/usr/bin/env node
/* Regression tests for untrusted AI/customer content in rendered sites. */
import assert from "node:assert/strict";
import { build } from "esbuild";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import { buildContent, renderSpecSite } from "../server/specSite.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "forge-render-security-"));
const entry = join(dir, "entry.ts");
const outfile = join(dir, "bundle.mjs");
writeFileSync(entry, `
export { templates } from "${root}/src/data/templates.ts";
export { generateContent, normalizeGeneratedContent } from "${root}/src/lib/contentEngine.ts";
export { renderSite } from "${root}/src/lib/renderSite.ts";
`);

try {
  await build({
    entryPoints: [entry],
    bundle: true,
    format: "esm",
    platform: "node",
    outfile,
    absWorkingDir: root,
    logLevel: "silent",
  });

  const { templates, generateContent, normalizeGeneratedContent, renderSite } =
    await import(pathToFileURL(outfile).href);
  const theme = templates[0];
  const brief = {
    businessName: "Bad');window.__forgeXss=1;//",
    address: "123 Main Street, Sampletown, LA",
    phone: "(337) 555-0100",
    email: "owner@example.test');window.__forgeXss=2;//",
    vibe: "",
    words: "",
    notes: "",
  };
  const fallback = generateContent(theme, brief);
  const candidate = {
    businessName: brief.businessName,
    email: brief.email,
    services: "not-an-array",
    gallery: [{ src: "javascript:window.__forgeXss=3", caption: "A \"quote\"" }],
  };
  const content = normalizeGeneratedContent(candidate, fallback);
  assert.deepEqual(content.services, fallback.services, "malformed model arrays fall back safely");

  const hostileScript = "</script><script>window.__forgeXss=4</script>";
  const html = renderSite(theme, content, {
    pageCount: 1,
    social: {
      title: hostileScript,
      description: hostileScript,
      campaign: hostileScript,
    },
  });

  assert.match(html, /src="\/images\/brand-studio\.jpg"/, "unsafe image schemes are replaced");
  assert.doesNotMatch(html, /javascript:window\.__forgeXss/, "active image schemes are never rendered");
  assert.doesNotMatch(html, /<\/script><script>window\.__forgeXss/, "script-context data cannot break out of its script");
  assert.doesNotMatch(html, /data-forge-contact|data-contact-form/, "roadmap lead capture is not emitted in generated sites");

  const dom = new JSDOM(html, { url: "https://forge.test/", runScripts: "dangerously" });
  assert.equal(dom.window.__forgeXss, undefined, "hostile customer/model strings do not execute");
  dom.window.close();

  const generatedSpec = await buildContent({
    id: "security-test",
    businessName: "Sample Shop",
    industry: "Barbershop",
    city: "Abbeville",
    phone: "337-555-0100",
    email: "owner@example.test",
    address: "123 Sample Street",
    words: "Approved tagline is not provided",
    notes: "UNVERIFIED-TESTIMONIAL with fabricated hours, prices, and service claims",
  });
  assert.deepEqual(generatedSpec.services, [], "prospect concepts do not generate unverified services or prices");
  assert.deepEqual(generatedSpec.hours, [], "prospect concepts do not invent business hours");
  assert.deepEqual(generatedSpec.testimonials, [], "prospect concepts do not generate testimonials");
  assert.equal(generatedSpec.phone, "", "operator-supplied contact details are not published as verified");
  assert.equal(generatedSpec.email, "", "operator-supplied contact details are not published as verified");
  assert.equal(generatedSpec.address, "", "operator-supplied addresses are not published as verified");
  const specHtml = renderSpecSite({
    ...generatedSpec,
    testimonials: [{ name: "Invented Reviewer", text: "UNVERIFIED-TESTIMONIAL", stars: 5 }],
  }, "barber");
  assert.match(specHtml, /name="robots" content="noindex, nofollow, noarchive"/);
  assert.match(specHtml, /UNOFFICIAL CONCEPT/);
  assert.match(specHtml, /not approved by the business/i);
  assert.match(specHtml, /publicly accessible; noindex is not access control/i);
  assert.match(specHtml, /Add only services and prices the business has reviewed and approved/i);
  assert.match(specHtml, /No testimonials are included/i);
  assert.doesNotMatch(specHtml, /UNVERIFIED-TESTIMONIAL|Invented Reviewer|337-555-0100|owner@example\.test|123 Sample Street/);
  process.stdout.write("Rendered-site security checks passed: XSS defenses, neutral prospect content, public/noindex disclosure, and synthetic-claim suppression.\n");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
