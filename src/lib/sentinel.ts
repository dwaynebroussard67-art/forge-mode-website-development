/**
 * Forge Sentinel — Autonomous Site Integrity Engine
 *
 * 9-dimensional audit, runs isomorphic (browser + Node).
 * No external deps. Each check returns evidence, never silent fails.
 */

import { verifyManifest, type ProvenanceManifest } from "./provenance";

export type CheckStatus = "pass" | "warn" | "fail";
export type CheckSeverity = "low" | "medium" | "high" | "critical";

export interface AuditCheck {
  id: string;
  label: string;
  severity: CheckSeverity;
  status: CheckStatus;
  score: number; // 0-100 for this check
  evidence: string[];
  fixHint: string;
  autoFixable: boolean;
  meta?: Record<string, unknown>;
}

export interface AuditReport {
  siteId?: string;
  url?: string;
  scannedAt: string;
  score: number; // 0-100 aggregate
  passed: number;
  warnings: number;
  failures: number;
  checks: AuditCheck[];
  manifest: ProvenanceManifest | null;
  manifestValid: boolean;
  durationMs: number;
  summary: string;
}

const stripTags = (s: string) => s.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

function extract(html: string, re: RegExp): string[] {
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    out.push(m[1] || m[0]);
    if (out.length > 500) break; // prevent DoS on huge pages
  }
  return out;
}

function countMatches(html: string, re: RegExp): number {
  return (html.match(re) || []).length;
}

/* ── individual checks ─────────────────────────────────────────── */

function checkProvenance(html: string): AuditCheck {
  const result = verifyManifest(html);
  const status: CheckStatus = result.valid ? "pass" : result.manifest ? "warn" : "fail";
  return {
    id: "provenance",
    label: "Provenance Ledger Integrity",
    severity: result.valid ? "low" : "high",
    status,
    score: result.valid ? 100 : result.manifest ? 60 : 0,
    evidence: result.valid
      ? [`Chain valid: ${result.sectionsValid}/${result.sectionsTotal} sections`, `Root: ${result.manifest?.chainRoot.slice(0, 16)}`]
      : result.errors.slice(0, 5),
    fixHint: result.valid ? "Ledger intact" : result.manifest ? "Re-chain manifest via ForgeProof embed" : "Generate provenance manifest in Builder",
    autoFixable: true,
    meta: { verify: result },
  };
}

function checkLinks(html: string): AuditCheck {
  const hrefs = extract(html, /<a[^>]+href=["']([^"']+)["']/gi);
  const evidence: string[] = [];
  let fails = 0;
  let warns = 0;

  const badPatterns = [/^javascript:/i, /^#$/, /^$/, /^\s*$/];
  const internal = hrefs.filter((h) => h.startsWith("#") || h.startsWith("/") || h.startsWith("./"));
  const external = hrefs.filter((h) => /^https?:\/\//i.test(h));

  for (const h of hrefs) {
    if (badPatterns.some((p) => p.test(h))) {
      fails++;
      evidence.push(`Empty or JS link: "${h.slice(0, 40)}"`);
    }
  }

  // Check for links with no text
  const emptyLinkText = countMatches(html, /<a[^>]*>\s*<\/a>/gi);
  if (emptyLinkText > 0) {
    warns++;
    evidence.push(`${emptyLinkText} link(s) with no text`);
  }

  // Check for target=_blank without rel — count _blank and subtract those with rel
  const blanks = countMatches(html, /target=["']_blank["']/gi);
  const rels = countMatches(html, /rel=["'][^"']*noopener[^"']*["']/gi);
  if (blanks > rels) {
    warns++;
    evidence.push(`${blanks - rels} _blank link(s) missing rel=noopener`);
  }

  evidence.unshift(`Found ${hrefs.length} links (${internal.length} internal, ${external.length} external)`);

  let status: CheckStatus = "pass";
  let score = 100;
  if (fails > 0) {
    status = "fail";
    score = Math.max(0, 100 - fails * 20);
  } else if (warns > 0) {
    status = "warn";
    score = Math.max(60, 100 - warns * 10);
  }

  return {
    id: "links",
    label: "Link Integrity & Safety",
    severity: fails > 0 ? "high" : warns > 0 ? "medium" : "low",
    status,
    score,
    evidence: evidence.slice(0, 8),
    fixHint: fails > 0 ? "Remove empty JS links, add link text" : warns > 0 ? "Add rel=noopener to external links" : "Links look healthy",
    autoFixable: true,
    meta: { total: hrefs.length, internal: internal.length, external: external.length, fails, warns },
  };
}

function checkImages(html: string): AuditCheck {
  const imgs = extract(html, /<img[^>]+src=["']([^"']+)["'][^>]*>/gi);
  const alts = extract(html, /<img[^>]+alt=["']([^"']*)["']/gi);
  const evidence: string[] = [];
  let fails = 0;
  let warns = 0;

  // Missing alt: count img tags minus those with alt attribute
  const imgTags = (html.match(/<img[^>]*>/gi) || []).length;
  const withAlt = (html.match(/<img[^>]*alt=/gi) || []).length;
  const missingAlt = imgTags - withAlt;

  if (missingAlt > 0) {
    warns++;
    evidence.push(`${missingAlt} image(s) missing alt attribute`);
  }

  // Empty alt
  const emptyAlt = alts.filter((a) => a.trim().length === 0).length;
  if (emptyAlt > 0) {
    warns++;
    evidence.push(`${emptyAlt} image(s) with empty alt`);
  }

  // Broken pattern src
  const brokenSrc = imgs.filter((s) => s.includes("undefined") || s.includes("null") || s.trim() === "").length;
  if (brokenSrc > 0) {
    fails++;
    evidence.push(`${brokenSrc} image(s) with broken src`);
  }

  // Check for data URI bloat
  const dataUris = imgs.filter((s) => s.startsWith("data:")).length;
  if (dataUris > 3) {
    warns++;
    evidence.push(`${dataUris} inline data-uri images (performance hit)`);
  }

  evidence.unshift(`${imgs.length} images found, ${withAlt}/${imgTags} have alt`);

  let status: CheckStatus = "pass";
  let score = 100;
  if (fails > 0) {
    status = "fail";
    score = 50;
  } else if (warns > 0) {
    status = "warn";
    score = 75;
  }

  return {
    id: "images",
    label: "Image Integrity & Accessibility",
    severity: fails > 0 ? "high" : warns > 0 ? "medium" : "low",
    status,
    score,
    evidence,
    fixHint: missingAlt > 0 ? "Generate alt text from captions" : brokenSrc > 0 ? "Replace broken src with fallback" : "Images OK",
    autoFixable: true,
    meta: { total: imgs.length, missingAlt, emptyAlt, brokenSrc },
  };
}

function checkAccessibility(html: string): AuditCheck {
  const evidence: string[] = [];
  let fails = 0;
  let warns = 0;

  const h1Count = countMatches(html, /<h1[^>]*>/gi);
  if (h1Count === 0) {
    fails++;
    evidence.push("No H1 found (screen readers & SEO need one)");
  } else if (h1Count > 1) {
    warns++;
    evidence.push(`${h1Count} H1s found — should be 1 per page`);
  }

  // Heading hierarchy skip: h1 -> h3 without h2
  const headings = extract(html, /<(h[1-6])[^>]*>/gi).map((h) => parseInt(h[1], 10));
  for (let i = 1; i < headings.length; i++) {
    if (headings[i] - headings[i - 1] > 1) {
      warns++;
      evidence.push(`Heading jump H${headings[i - 1]} → H${headings[i]} (skip)`);
      break;
    }
  }

  // Form labels
  const inputs = countMatches(html, /<input[^>]*>/gi);
  const labels = countMatches(html, /<label[^>]*>/gi);
  if (inputs > 0 && labels === 0) {
    warns++;
    evidence.push(`${inputs} input(s) with no <label> (a11y)`);
  }

  // Button text
  const emptyButtons = countMatches(html, /<button[^>]*>\s*<\/button>/gi);
  if (emptyButtons > 0) {
    fails++;
    evidence.push(`${emptyButtons} empty button(s)`);
  }

  evidence.unshift(`Headings: H1=${h1Count}, total=${headings.length}, inputs=${inputs}`);

  let status: CheckStatus = "pass";
  let score = 100;
  if (fails > 0) {
    status = "fail";
    score = 60;
  } else if (warns > 0) {
    status = "warn";
    score = 80;
  }

  return {
    id: "a11y",
    label: "Accessibility Heuristics",
    severity: fails > 0 ? "high" : warns > 0 ? "medium" : "low",
    status,
    score,
    evidence: evidence.slice(0, 6),
    fixHint: fails > 0 ? "Ensure single H1 and button text" : warns > 0 ? "Fix heading order, add form labels" : "A11y baseline OK",
    autoFixable: true,
    meta: { h1Count, headings, inputs, labels },
  };
}

function checkSEO(html: string): AuditCheck {
  const evidence: string[] = [];
  let fails = 0;
  let warns = 0;

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]) : "";
  if (!title) {
    fails++;
    evidence.push("Missing <title>");
  } else if (title.length < 20) {
    warns++;
    evidence.push(`Title too short (${title.length} chars): "${title.slice(0, 40)}"`);
  } else if (title.length > 65) {
    warns++;
    evidence.push(`Title too long (${title.length} chars) — may truncate in SERP`);
  } else {
    evidence.push(`Title OK (${title.length} chars)`);
  }

  const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
                    html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']description["']/i);
  const desc = descMatch ? descMatch[1] : "";
  if (!desc) {
    warns++;
    evidence.push("Missing meta description");
  } else if (desc.length < 50) {
    warns++;
    evidence.push(`Meta desc short (${desc.length} chars)`);
  } else {
    evidence.push(`Meta description OK (${desc.length} chars)`);
  }

  const hasViewport = /<meta[^>]*name=["']viewport["']/i.test(html);
  if (!hasViewport) {
    fails++;
    evidence.push("Missing viewport meta (mobile SEO)");
  }

  const hasOg = /<meta[^>]*property=["']og:/i.test(html);
  if (!hasOg) {
    warns++;
    evidence.push("No Open Graph tags (social sharing)");
  }

  let status: CheckStatus = "pass";
  let score = 100;
  if (fails > 0) {
    status = "fail";
    score = 50;
  } else if (warns > 0) {
    status = "warn";
    score = 75;
  }

  return {
    id: "seo",
    label: "SEO & Social Baseline",
    severity: fails > 0 ? "high" : "medium",
    status,
    score,
    evidence,
    fixHint: !title ? "Add <title>" : !desc ? "Add meta description" : !hasViewport ? "Add viewport meta" : "Add OG tags for social",
    autoFixable: true,
    meta: { titleLen: title.length, descLen: desc.length, hasViewport, hasOg },
  };
}

function checkContact(html: string): AuditCheck {
  const evidence: string[] = [];
  let fails = 0;
  let warns = 0;

  const phoneMatches = html.match(/\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g) || [];
  const emailMatches = html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];

  if (phoneMatches.length === 0) {
    warns++;
    evidence.push("No phone number detected");
  } else {
    evidence.push(`Phone found: ${phoneMatches[0]}`);
  }

  if (emailMatches.length === 0) {
    warns++;
    evidence.push("No email detected");
  } else {
    evidence.push(`Email found: ${emailMatches[0]}`);
  }

  const hasAddress = /\d+\s+[A-Za-z]+\s+(Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Lane|Ln)/i.test(html) || /Abbeville|Louisiana|LA/i.test(html);
  if (!hasAddress) {
    warns++;
    evidence.push("No physical address pattern detected");
  }

  let status: CheckStatus = "pass";
  let score = 100;
  if (fails > 0) {
    status = "fail";
    score = 40;
  } else if (warns > 1) {
    status = "warn";
    score = 70;
  } else if (warns > 0) {
    status = "warn";
    score = 85;
  }

  return {
    id: "contact",
    label: "Contact Consistency",
    severity: warns > 1 ? "medium" : "low",
    status,
    score,
    evidence,
    fixHint: "Ensure phone, email, address present and match Google Business",
    autoFixable: false,
    meta: { phones: phoneMatches.length, emails: emailMatches.length, hasAddress },
  };
}

function checkPerformance(html: string): AuditCheck {
  const evidence: string[] = [];
  let warns = 0;

  const sizeKb = Math.round(new TextEncoder().encode(html).length / 1024);
  const domNodes = countMatches(html, /<[^/!][^>]*>/g);
  const imgCount = countMatches(html, /<img/gi);
  const scriptCount = countMatches(html, /<script/gi);
  const inlineStyle = countMatches(html, /style=["']/gi);

  evidence.push(`Size: ${sizeKb}KB, DOM nodes ~${domNodes}, images ${imgCount}, scripts ${scriptCount}`);

  if (sizeKb > 300) {
    warns++;
    evidence.push(`Large HTML (${sizeKb}KB) — consider code splitting`);
  }
  if (domNodes > 1500) {
    warns++;
    evidence.push(`High DOM node count (${domNodes}) — may affect mobile`);
  }
  if (imgCount > 25) {
    warns++;
    evidence.push(`Many images (${imgCount}) — lazy-load recommended`);
  }
  if (inlineStyle > 30) {
    warns++;
    evidence.push(`Many inline styles (${inlineStyle}) — extract to CSS`);
  }

  let status: CheckStatus = warns > 1 ? "warn" : "pass";
  let score = warns > 1 ? 70 : warns > 0 ? 85 : 100;

  return {
    id: "perf",
    label: "Performance Budget",
    severity: warns > 1 ? "medium" : "low",
    status,
    score,
    evidence,
    fixHint: "Reduce DOM, lazy-load images, minify",
    autoFixable: false,
    meta: { sizeKb, domNodes, imgCount, scriptCount },
  };
}

function checkSecurity(html: string): AuditCheck {
  const evidence: string[] = [];
  let fails = 0;
  let warns = 0;

  const httpLinks = (html.match(/href=["']http:\/\//gi) || []).length;
  if (httpLinks > 0) {
    warns++;
    evidence.push(`${httpLinks} http:// link(s) — use https`);
  }

  const forms = countMatches(html, /<form[^>]*>/gi);
  const formHttp = countMatches(html, /<form[^>]*action=["']http:\/\//gi);
  if (formHttp > 0) {
    fails++;
    evidence.push(`${formHttp} form(s) posting to http://`);
  }

  const hasInsecure = /<script[^>]*src=["']http:\/\//i.test(html);
  if (hasInsecure) {
    fails++;
    evidence.push("Insecure script src http://");
  }

  if (forms > 0) evidence.push(`${forms} form(s) found`);

  let status: CheckStatus = "pass";
  let score = 100;
  if (fails > 0) {
    status = "fail";
    score = 40;
  } else if (warns > 0) {
    status = "warn";
    score = 80;
  }

  return {
    id: "security",
    label: "Security Headers & Mixed Content",
    severity: fails > 0 ? "critical" : warns > 0 ? "medium" : "low",
    status,
    score,
    evidence: evidence.length ? evidence : ["No mixed content detected"],
    fixHint: fails > 0 ? "Upgrade all http to https" : warns > 0 ? "Use https everywhere" : "Security baseline OK",
    autoFixable: true,
    meta: { httpLinks, formHttp, forms },
  };
}

function checkIntentDrift(html: string, manifest: ProvenanceManifest | null): AuditCheck {
  const evidence: string[] = [];
  let warns = 0;

  if (!manifest) {
    return {
      id: "intent",
      label: "Semantic Intent Drift",
      severity: "medium",
      status: "warn",
      score: 60,
      evidence: ["No provenance manifest — cannot verify intent preservation"],
      fixHint: "Generate manifest in Builder to enable drift detection",
      autoFixable: false,
    };
  }

  // Compare current text extraction vs intent
  const text = stripTags(html).toLowerCase();
  const biz = manifest.intent.businessName.toLowerCase();

  if (!text.includes(biz.split(" ")[0].toLowerCase())) {
    warns++;
    evidence.push(`Business name "${manifest.intent.businessName}" not prominent in current DOM`);
  }

  if (manifest.intent.tagline && !text.includes(manifest.intent.tagline.toLowerCase().split(" ").slice(0, 3).join(" "))) {
    warns++;
    evidence.push(`Original tagline drift: "${manifest.intent.tagline.slice(0, 40)}..." not found`);
  }

  // Services count check
  const serviceHints = countMatches(html, /class="card"/gi);
  if (serviceHints < manifest.intent.servicesCount * 0.5) {
    warns++;
    evidence.push(`Services count drift: expected ~${manifest.intent.servicesCount}, found ~${serviceHints} cards`);
  }

  evidence.unshift(`Intent: ${manifest.intent.businessName} — ${manifest.intent.industry}`);

  let status: CheckStatus = warns > 1 ? "warn" : warns > 0 ? "warn" : "pass";
  let score = warns > 1 ? 65 : warns > 0 ? 85 : 100;

  return {
    id: "intent",
    label: "Semantic Intent Drift (Patent-Pending)",
    severity: warns > 1 ? "high" : "low",
    status,
    score,
    evidence: evidence.length ? evidence : ["Intent preserved"],
    fixHint: warns > 0 ? "Restore business name/tagline prominence, verify services" : "Intent intact",
    autoFixable: false,
    meta: { warns, bizInText: text.includes(biz.split(" ")[0].toLowerCase()) },
  };
}

/* ── main entry ──────────────────────────────────────────────────── */

export function runAudit(html: string, opts?: { url?: string; siteId?: string; manifest?: ProvenanceManifest | null }): AuditReport {
  const start = Date.now();
  const rawManifest = opts?.manifest ?? null;

  // Defensive: cap input size to prevent DoS
  const capped = html.length > 2_000_000 ? html.slice(0, 2_000_000) : html;

  const checks: AuditCheck[] = [
    checkProvenance(capped),
    checkLinks(capped),
    checkImages(capped),
    checkAccessibility(capped),
    checkSEO(capped),
    checkContact(capped),
    checkPerformance(capped),
    checkSecurity(capped),
    checkIntentDrift(capped, rawManifest || null),
  ];

  // Extract manifest from first check meta if available
  const provCheck = checks.find((c) => c.id === "provenance");
  const manifest = (provCheck?.meta as any)?.verify?.manifest as ProvenanceManifest | null || rawManifest || null;
  const manifestValid = (provCheck?.meta as any)?.verify?.valid as boolean || false;

  const totalScore = Math.round(checks.reduce((sum, c) => sum + c.score, 0) / checks.length);
  const passed = checks.filter((c) => c.status === "pass").length;
  const warnings = checks.filter((c) => c.status === "warn").length;
  const failures = checks.filter((c) => c.status === "fail").length;

  let summary = "";
  if (failures > 0) summary = `${failures} critical issue(s) — site needs healing`;
  else if (warnings > 2) summary = `${warnings} warnings — tune up recommended`;
  else if (totalScore >= 90) summary = "Site integrity excellent — provenance intact";
  else summary = "Site healthy with minor improvements";

  return {
    siteId: opts?.siteId || manifest?.siteId,
    url: opts?.url,
    scannedAt: new Date().toISOString(),
    score: totalScore,
    passed,
    warnings,
    failures,
    checks,
    manifest,
    manifestValid,
    durationMs: Date.now() - start,
    summary,
  };
}
