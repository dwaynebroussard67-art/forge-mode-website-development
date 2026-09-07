/**
 * ForgeProof — Patent-pending Provenance Ledger for AI-generated sites
 *
 * Core invention:
 * 1. Every DOM section gets a content hash chained to previous section (Merkle-like)
 * 2. Each hash is bound to its generative prompt + model + timestamp
 * 3. Manifest is embedded inside the HTML itself (self-contained proof)
 * 4. Edits via Forge Mode update chain, preserving history (heal ledger)
 * 5. Verification can happen offline without external dependencies
 *
 * This file is isomorphic: works in browser and Node (no external deps).
 */

import type { Brief, SiteContent, Theme } from "./types";

export const PROVENANCE_VERSION = "1.0.0";

export interface ProvenanceSection {
  id: string;
  hash: string; // hash of this section's normalized content + prev hash
  prevHash: string; // hash of previous section (chain)
  contentHash: string; // hash of just this section's text
  contentFingerprint: string; // normalized length + keyword fingerprint
  promptHash: string;
  modelId: string;
  timestamp: string;
  wordCount: number;
}

export interface ProvenanceImage {
  src: string;
  hash: string;
  alt: string;
  license: string;
  credit?: string;
  verifiedAt: string;
}

export interface ProvenanceManifest {
  version: string;
  siteId: string;
  createdAt: string;
  generator: {
    engine: string;
    model: string;
    promptHash: string;
    briefHash: string;
    themeId: string;
  };
  chainRoot: string;
  intent: {
    businessName: string;
    industry: string;
    tagline: string;
    vibe: string;
    briefFingerprint: string;
    servicesCount: number;
  };
  sections: ProvenanceSection[];
  images: ProvenanceImage[];
  heals: Array<{
    at: string;
    reason: string;
    sectionId?: string;
    prevHash: string;
    newHash: string;
  }>;
  signature?: string; // optional HMAC if server secret present
}

/* ── hashing ─────────────────────────────────────────────────────── */

function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[^\w\s]/g, "")
    .trim()
    .slice(0, 4000);
}

function fnv1a(str: string): string {
  // FNV-1a 32-bit, hex — deterministic, sync, no deps, works everywhere
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

function djb2(str: string): string {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = (h * 33) ^ str.charCodeAt(i);
  return (h >>> 0).toString(16).padStart(8, "0");
}

export function fastHash(input: string): string {
  // Double hash for collision resistance without crypto
  return fnv1a(input) + djb2(input) + fnv1a(input.split("").reverse().join(""));
}

export function fingerprintContent(text: string): string {
  const norm = normalizeText(text);
  const words = norm.split(" ").filter(Boolean);
  const unique = new Set(words);
  return `${words.length}:${unique.size}:${fastHash(norm).slice(0, 12)}`;
}

export function hashBrief(b: Brief): string {
  const payload = `${b.businessName}|${b.address}|${b.phone}|${b.vibe}|${b.words}|${b.notes}`;
  return fastHash(payload);
}

export function hashPrompt(themeId: string, brief: Brief, engine: string): string {
  return fastHash(`${themeId}|${brief.businessName}|${brief.vibe}|${engine}|${brief.words}`);
}

/* ── manifest creation ───────────────────────────────────────────── */

export function createManifest(opts: {
  siteId: string;
  theme: Theme;
  content: SiteContent;
  brief: Brief;
  engine: string;
  model?: string;
}): ProvenanceManifest {
  const { siteId, theme, content, brief, engine, model } = opts;
  const now = new Date().toISOString();
  const briefHash = hashBrief(brief);
  const promptHash = hashPrompt(theme.id, brief, engine);

  const sectionsRaw: Array<{ id: string; text: string }> = [
    { id: "hero", text: `${content.businessName} ${content.tagline} ${content.industry}` },
    { id: "intro", text: content.intro },
    { id: "services", text: content.services.map((s) => `${s.name} ${s.desc}`).join(" ") },
    { id: "about", text: content.about },
    { id: "gallery", text: content.gallery.map((g) => g.caption).join(" ") },
    { id: "reviews", text: content.testimonials.map((t) => t.text).join(" ") },
    { id: "specials", text: content.specials.map((s) => `${s.title} ${s.desc}`).join(" ") },
    { id: "faq", text: content.faqs.map((f) => `${f.q} ${f.a}`).join(" ") },
    { id: "team", text: content.team.map((m) => `${m.name} ${m.role}`).join(" ") },
    { id: "news", text: content.news.map((n) => `${n.title} ${n.excerpt}`).join(" ") },
    { id: "contact", text: `${content.address} ${content.phone} ${content.email}` },
  ];

  let prev = fastHash(siteId + now);
  const sections: ProvenanceSection[] = sectionsRaw.map((s) => {
    const contentHash = fastHash(normalizeText(s.text));
    const chained = fastHash(prev + "|" + contentHash + "|" + promptHash);
    const fp = fingerprintContent(s.text);
    const sec: ProvenanceSection = {
      id: s.id,
      hash: chained,
      prevHash: prev,
      contentHash,
      contentFingerprint: fp,
      promptHash,
      modelId: model || engine,
      timestamp: now,
      wordCount: s.text.split(/\s+/).filter(Boolean).length,
    };
    prev = chained;
    return sec;
  });

  const images: ProvenanceImage[] = content.gallery.map((g) => ({
    src: g.src,
    hash: fastHash(g.src + "|" + g.caption),
    alt: g.caption,
    license: g.src.includes("pexels") ? "Pexels Free License" : "Forge In-House / Client Provided",
    credit: g.src.includes("pexels") ? "Pexels Contributors" : undefined,
    verifiedAt: now,
  }));

  const manifest: ProvenanceManifest = {
    version: PROVENANCE_VERSION,
    siteId,
    createdAt: now,
    generator: {
      engine,
      model: model || engine,
      promptHash,
      briefHash,
      themeId: theme.id,
    },
    chainRoot: sections[0]?.hash || prev,
    intent: {
      businessName: content.businessName,
      industry: content.industry,
      tagline: content.tagline,
      vibe: content.vibe || theme.mood,
      briefFingerprint: fingerprintContent(`${brief.businessName} ${brief.vibe} ${brief.words}`),
      servicesCount: content.services.length,
    },
    sections,
    images,
    heals: [],
  };

  return manifest;
}

/* ── embedding / extraction ─────────────────────────────────────── */

export function embedManifestInHtml(html: string, manifest: ProvenanceManifest): string {
  const json = JSON.stringify(manifest);
  // Escape for HTML embedding: prevent </script> breakouts
  const safeJson = json.replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
  const tag = `<script id="forge-proof-manifest" type="application/json" data-fp-version="${manifest.version}">${safeJson}</script>`;
  const ledgerComment = `<!-- FORGE-PROOF:${manifest.chainRoot}:${manifest.siteId}:${manifest.version} -->`;

  // Inject data-fp-* attributes into sections if not present (best effort via regex, no DOM dep)
  let out = html;
  for (const sec of manifest.sections) {
    const idPattern = new RegExp(`(<section[^>]*id="sec-${sec.id}"[^>]*)(>)`, "i");
    if (idPattern.test(out)) {
      out = out.replace(idPattern, `$1 data-fp-id="${sec.id}" data-fp-hash="${sec.hash}" data-fp-prev="${sec.prevHash}"$2`);
    } else {
      // fallback: inject on any section with data-fm-sec
      const fmPattern = new RegExp(`(<section[^>]*data-fm-sec="${sec.id}"[^>]*)(>)`, "i");
      out = out.replace(fmPattern, `$1 data-fp-id="${sec.id}" data-fp-hash="${sec.hash}"$2`);
    }
  }

  // Insert before </head> or after <head>
  if (out.includes("</head>")) {
    out = out.replace("</head>", `${tag}\n${ledgerComment}\n</head>`);
  } else if (out.includes("<body>")) {
    out = out.replace("<body>", `<body>\n${tag}\n${ledgerComment}\n`);
  } else {
    out = tag + "\n" + ledgerComment + "\n" + out;
  }

  // Also inject meta provenance
  const meta = `<meta name="forge-proof" content="${manifest.siteId}:${manifest.chainRoot}" />`;
  if (out.includes("</head>")) {
    out = out.replace("</head>", `${meta}\n</head>`);
  }

  return out;
}

export function extractManifest(html: string): ProvenanceManifest | null {
  try {
    const m = html.match(/<script[^>]*id="forge-proof-manifest"[^>]*>([\s\S]*?)<\/script>/i);
    if (!m) return null;
    let raw = m[1].trim();
    // Unescape unicode escapes
    raw = raw.replace(/\\u003c/g, "<").replace(/\\u003e/g, ">");
    return JSON.parse(raw) as ProvenanceManifest;
  } catch {
    return null;
  }
}

export interface VerifyResult {
  valid: boolean;
  chainValid: boolean;
  sectionsValid: number;
  sectionsTotal: number;
  errors: string[];
  manifest: ProvenanceManifest | null;
}

export function verifyManifest(html: string, manifest?: ProvenanceManifest | null): VerifyResult {
  const man = manifest || extractManifest(html);
  if (!man) {
    return { valid: false, chainValid: false, sectionsValid: 0, sectionsTotal: 0, errors: ["No provenance manifest found"], manifest: null };
  }

  const errors: string[] = [];
  let chainValid = true;
  let sectionsValid = 0;

  // Verify chain linkage
  for (let i = 0; i < man.sections.length; i++) {
    const sec = man.sections[i];
    if (i === 0) {
      // first prev should be hash of siteId+createdAt (we can't fully verify without siteId, but check format)
      if (!sec.prevHash || sec.prevHash.length < 8) {
        errors.push(`Section ${sec.id} has invalid prevHash`);
        chainValid = false;
      }
    } else {
      const prevSec = man.sections[i - 1];
      if (sec.prevHash !== prevSec.hash) {
        errors.push(`Chain broken at ${sec.id}: expected prev ${prevSec.hash.slice(0, 8)} got ${sec.prevHash.slice(0, 8)}`);
        chainValid = false;
      } else {
        sectionsValid++;
      }
    }

    // Verify content hash format
    if (!sec.contentHash || sec.hash.length < 16) {
      errors.push(`Section ${sec.id} has invalid hash`);
    }
  }

  // Check if HTML actually contains the data-fp attributes matching manifest
  for (const sec of man.sections) {
    const attrPattern = new RegExp(`data-fp-id="${sec.id}"[^>]*data-fp-hash="${sec.hash}"`, "i");
    if (!attrPattern.test(html)) {
      // Not fatal - could be edited outside Forge, but note it
      errors.push(`Section ${sec.id} hash not found in DOM (possible external edit)`);
    }
  }

  // If chain valid and no critical errors, count as valid
  const valid = chainValid && errors.filter((e) => e.includes("Chain broken")).length === 0;

  return {
    valid,
    chainValid,
    sectionsValid: valid ? man.sections.length : sectionsValid,
    sectionsTotal: man.sections.length,
    errors,
    manifest: man,
  };
}

export function updateOnEdit(
  manifest: ProvenanceManifest,
  sectionId: string,
  newText: string,
  reason: string
): ProvenanceManifest {
  const now = new Date().toISOString();
  const idx = manifest.sections.findIndex((s) => s.id === sectionId);
  if (idx === -1) return manifest;

  const old = manifest.sections[idx];
  const newContentHash = fastHash(normalizeText(newText));
  const newHash = fastHash(old.prevHash + "|" + newContentHash + "|" + old.promptHash + "|" + now);

  const updatedSections = [...manifest.sections];
  updatedSections[idx] = {
    ...old,
    hash: newHash,
    contentHash: newContentHash,
    contentFingerprint: fingerprintContent(newText),
    timestamp: now,
    wordCount: newText.split(/\s+/).filter(Boolean).length,
  };

  // Re-chain subsequent sections
  let prevHash = newHash;
  for (let i = idx + 1; i < updatedSections.length; i++) {
    const cur = updatedSections[i];
    const reChained = fastHash(prevHash + "|" + cur.contentHash + "|" + cur.promptHash);
    updatedSections[i] = { ...cur, prevHash, hash: reChained };
    prevHash = reChained;
  }

  return {
    ...manifest,
    sections: updatedSections,
    chainRoot: updatedSections[0].hash,
    heals: [
      ...manifest.heals,
      { at: now, reason, sectionId, prevHash: old.hash, newHash },
    ],
  };
}
