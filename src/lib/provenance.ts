/**
 * Integrity manifest for Forge-built sites.
 *
 * Product feature, not a filing: hash each section, chain it to the previous
 * one, embed the manifest in the HTML so a later scan can run offline.
 * Heals append to the same ledger. Isomorphic (browser + Node), no deps.
 */

import type { Brief, SiteContent, Theme } from "./types";

export const PROVENANCE_VERSION = "1.0.0";

/** Public manifest identifier, not an authentication token. Use CSPRNG bytes to
 * reduce accidental collisions; the manifest hashes remain non-cryptographic. */
export function newSiteId(): string {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  return `FM-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function boundedString(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length <= max;
}

function isHash(value: unknown, min = 16): value is string {
  return typeof value === "string" && value.length >= min && value.length <= 64 && /^[a-f0-9]+$/i.test(value);
}

/** Runtime validation matters because a manifest can come from pasted HTML. */
export function isProvenanceManifest(value: unknown): value is ProvenanceManifest {
  if (!isRecord(value) || !boundedString(value.version, 40) || !boundedString(value.siteId, 120) ||
      !boundedString(value.createdAt, 80) || !isHash(value.chainRoot)) return false;
  if (!isRecord(value.generator) || !boundedString(value.generator.engine, 120) ||
      !boundedString(value.generator.model, 120) || !isHash(value.generator.promptHash) ||
      !isHash(value.generator.briefHash) || !boundedString(value.generator.themeId, 120)) return false;
  if (!isRecord(value.intent) || !boundedString(value.intent.businessName, 200) ||
      !boundedString(value.intent.industry, 120) || !boundedString(value.intent.tagline, 500) ||
      !boundedString(value.intent.vibe, 500) || !boundedString(value.intent.briefFingerprint, 200) ||
      !Number.isInteger(value.intent.servicesCount) || Number(value.intent.servicesCount) < 0 || Number(value.intent.servicesCount) > 1000) return false;
  if (!Array.isArray(value.sections) || value.sections.length > 100 || !Array.isArray(value.images) || value.images.length > 200 ||
      !Array.isArray(value.heals) || value.heals.length > 500) return false;
  for (const section of value.sections) {
    if (!isRecord(section) || !boundedString(section.id, 80) || !/^[A-Za-z0-9_-]{1,80}$/.test(section.id) ||
        !isHash(section.hash) || !isHash(section.prevHash, 8) || !isHash(section.contentHash) ||
        !boundedString(section.contentFingerprint, 200) || !isHash(section.promptHash) ||
        !boundedString(section.modelId, 120) || !boundedString(section.timestamp, 80) ||
        !Number.isInteger(section.wordCount) || Number(section.wordCount) < 0 || Number(section.wordCount) > 100000) return false;
  }
  for (const image of value.images) {
    if (!isRecord(image) || !boundedString(image.src, 2048) || !isHash(image.hash) ||
        !boundedString(image.alt, 500) || !boundedString(image.license, 300) ||
        (image.credit !== undefined && !boundedString(image.credit, 300)) || !boundedString(image.verifiedAt, 80)) return false;
  }
  for (const heal of value.heals) {
    if (!isRecord(heal) || !boundedString(heal.at, 80) || !boundedString(heal.reason, 500) ||
        (heal.sectionId !== undefined && !boundedString(heal.sectionId, 80)) || !isHash(heal.prevHash, 8) || !isHash(heal.newHash)) return false;
  }
  return true;
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "&#39;");
}

function ledgerToken(value: string): string {
  return /^[A-Za-z0-9._:-]{1,120}$/.test(value) ? value : "invalid";
}

export function embedManifestInHtml(html: string, manifest: ProvenanceManifest): string {
  if (!isProvenanceManifest(manifest) || typeof html !== "string") return html;
  const json = JSON.stringify(manifest);
  // A JSON script element is still parsed by the HTML tokenizer. Escape every
  // character that could terminate it or affect HTML parsing.
  const safeJson = json.replace(/[<>&\u2028\u2029]/g, (char) => ({
    "<": "\\u003c", ">": "\\u003e", "&": "\\u0026", "\u2028": "\\u2028", "\u2029": "\\u2029",
  })[char] || char);
  const version = escapeAttribute(manifest.version);
  const tag = `<script id="forge-proof-manifest" type="application/json" data-fp-version="${version}">${safeJson}</script>`;
  const ledgerComment = `<!-- FORGE-PROOF:${ledgerToken(manifest.chainRoot)}:${ledgerToken(manifest.siteId)}:${ledgerToken(manifest.version)} -->`;

  let out = html
    .replace(/<script\b[^>]*id=["']forge-proof-manifest["'][^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<!--\s*FORGE-PROOF:[\s\S]*?-->/gi, "")
    .replace(/<meta\b[^>]*name=["']forge-proof["'][^>]*>/gi, "");

  // Inject bounded IDs and hex-only hashes as data attributes. Remove earlier
  // copies first so a second embed never produces duplicate attributes.
  for (const sec of manifest.sections) {
    const id = sec.id;
    const idPattern = new RegExp(`(<section\\b[^>]*\\bid="sec-${id}"[^>]*)(>)`, "i");
    const fmPattern = new RegExp(`(<section\\b[^>]*\\bdata-fm-sec="${id}"[^>]*)(>)`, "i");
    const pattern = idPattern.test(out) ? idPattern : fmPattern;
    if (pattern.test(out)) {
      out = out.replace(pattern, (_match, prefix: string, close: string) => {
        const cleanPrefix = prefix.replace(/\sdata-fp-(?:id|hash|prev)="[^"]*"/gi, "");
        return `${cleanPrefix} data-fp-id="${id}" data-fp-hash="${sec.hash}" data-fp-prev="${sec.prevHash}"${close}`;
      });
    }
  }

  if (/<\/head>/i.test(out)) out = out.replace(/<\/head>/i, `${tag}\n${ledgerComment}\n</head>`);
  else if (/<body(?:\s[^>]*)?>/i.test(out)) out = out.replace(/<body(?:\s[^>]*)?>/i, (body) => `${body}\n${tag}\n${ledgerComment}\n`);
  else out = `${tag}\n${ledgerComment}\n${out}`;

  const meta = `<meta name="forge-proof" content="${escapeAttribute(`${ledgerToken(manifest.siteId)}:${ledgerToken(manifest.chainRoot)}`)}" />`;
  if (/<\/head>/i.test(out)) out = out.replace(/<\/head>/i, `${meta}\n</head>`);
  return out;
}

export function extractManifest(html: string): ProvenanceManifest | null {
  try {
    if (typeof html !== "string" || html.length > 2_000_000) return null;
    const m = html.match(/<script\b[^>]*id=["']forge-proof-manifest["'][^>]*>([\s\S]*?)<\/script>/i);
    if (!m || m[1].length > 300_000) return null;
    const raw = m[1].trim()
      .replace(/\\u003c/gi, "<")
      .replace(/\\u003e/gi, ">")
      .replace(/\\u0026/gi, "&");
    const parsed: unknown = JSON.parse(raw);
    return isProvenanceManifest(parsed) ? parsed : null;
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
  const candidate: unknown = manifest || extractManifest(html);
  if (!candidate) {
    return { valid: false, chainValid: false, sectionsValid: 0, sectionsTotal: 0, errors: ["No provenance manifest found"], manifest: null };
  }
  if (!isProvenanceManifest(candidate)) {
    return { valid: false, chainValid: false, sectionsValid: 0, sectionsTotal: 0, errors: ["Malformed provenance manifest"], manifest: null };
  }
  const man = candidate;
  const errors: string[] = [];
  let chainValid = true;
  let sectionsValid = 0;

  if (man.sections.length === 0) {
    errors.push("Provenance manifest has no sections");
    chainValid = false;
  } else if (man.chainRoot !== man.sections[0].hash) {
    errors.push("Manifest root does not match the first section");
    chainValid = false;
  }

  for (let i = 0; i < man.sections.length; i++) {
    const sec = man.sections[i];
    if (i === 0) {
      if (!sec.prevHash || sec.prevHash.length < 8) {
        errors.push(`Section ${sec.id} has invalid prevHash`);
        chainValid = false;
      }
    } else {
      const prevSec = man.sections[i - 1];
      if (sec.prevHash !== prevSec.hash) {
        errors.push(`Chain broken at ${sec.id}`);
        chainValid = false;
      } else sectionsValid++;
    }
    const attrPattern = new RegExp(`data-fp-id="${sec.id}"[^>]*data-fp-hash="${sec.hash}"`, "i");
    if (!attrPattern.test(html)) errors.push(`Section ${sec.id} hash not found in DOM (possible external edit)`);
  }

  const valid = chainValid;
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
