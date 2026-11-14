/**
 * Forge Sentinel Healer — Minimal deterministic auto-fixes
 * Preserves provenance chain, never invents content, never leaks PII
 */

import type { AuditReport } from "./sentinel";
import type { ProvenanceManifest } from "./provenance";
import { embedManifestInHtml, updateOnEdit, fastHash } from "./provenance";

export interface HealResult {
  patchedHtml: string;
  newManifest: ProvenanceManifest | null;
  fixesApplied: Array<{ checkId: string; what: string }>;
  unchanged: boolean;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function healSite(html: string, report: AuditReport, opts?: { themeFallbackImage?: string }): HealResult {
  let out = html;
  const fixes: Array<{ checkId: string; what: string }> = [];
  let manifest = report.manifest;

  const findCheck = (id: string) => report.checks.find((c) => c.id === id);

  // 1. Security: add rel=noopener to _blank
  const secCheck = findCheck("security");
  if (secCheck && secCheck.status !== "pass") {
    const before = out;
    // Add rel to _blank links missing it
    out = out.replace(/<a([^>]*?)target=(["'])_blank\2([^>]*?)>/gi, (match, pre, q, post) => {
      if (/rel=/.test(match)) {
        // ensure noopener present
        if (!/noopener/.test(match)) {
          return match.replace(/rel=(["'])([^"']*)\1/i, (_m: string, qq: string, val: string) => `rel=${qq}${val} noopener${qq}`);
        }
        return match;
      }
      return `<a${pre}target=${q}_blank${q} rel="noopener noreferrer"${post}>`;
    });
    if (out !== before) fixes.push({ checkId: "security", what: "Added rel=noopener to _blank links" });

    // Upgrade http:// to https:// for same-site-ish links (conservative: only href)
    const before2 = out;
    out = out.replace(/href=(["'])http:\/\/([^"']+)\1/gi, (m, qq, rest) => {
      // Only upgrade if not explicitly http-only domain (heuristic: keep if localhost)
      if (rest.includes("localhost") || rest.includes("127.0.0.1")) return m;
      return `href=${qq}https://${rest}${qq}`;
    });
    if (out !== before2) fixes.push({ checkId: "security", what: "Upgraded http:// to https:// where safe" });

    // Insecure script and form targets: the check already fails on these, so
    // the repair must actually change them rather than reporting a fix it
    // did not make.
    const before3 = out;
    out = out.replace(/<script([^>]*?)src=(["'])http:\/\/([^"']+)\2/gi, (_m, pre, q, rest) => `<script${pre}src=${q}https://${rest}${q}`);
    out = out.replace(/<form([^>]*?)action=(["'])http:\/\/([^"']+)\2/gi, (_m, pre, q, rest) => `<form${pre}action=${q}https://${rest}${q}`);
    if (out !== before3) fixes.push({ checkId: "security", what: "Upgraded insecure script/form targets to https" });
  }

  // 2. Links: remove empty href="javascript:void(0)" -> replace with #
  const linkCheck = findCheck("links");
  if (linkCheck && linkCheck.status !== "pass") {
    const before = out;
    out = out.replace(/href=(["'])javascript:[^"']*\1/gi, 'href="#"');
    out = out.replace(/<a([^>]*?)>\s*<\/a>/gi, (m) => {
      // If empty link, add aria-hidden and text from title or generic
      if (m.includes("aria-label")) return m;
      return m.replace("<a", '<a aria-label="Link"');
    });
    if (out !== before) fixes.push({ checkId: "links", what: "Sanitized JS links and empty anchors" });
  }

  // 3. Images: add missing alt from figcaption or fallback
  const imgCheck = findCheck("images");
  if (imgCheck) {
    const before = out;
    // Add alt where missing: try to infer from nearby figcaption or src
    out = out.replace(/<img([^>]*?)>/gi, (match) => {
      if (/alt=/.test(match)) return match;
      // Try to find caption in same figure? We can't easily without DOM, so use generic + hash
      const srcMatch = match.match(/src=["']([^"']+)["']/i);
      const src = srcMatch ? srcMatch[1] : "image";
      const altText = src.split("/").pop()?.replace(/[-_]/g, " ").replace(/\.\w+$/, "") || "Site image";
      const safeAlt = escapeHtml(altText.slice(0, 80));
      return match.replace("<img", `<img alt="${safeAlt}"`);
    });

    // Replace broken src patterns
    out = out.replace(/src=["'](undefined|null|)\s*["']/gi, `src="${opts?.themeFallbackImage || "/images/brand-studio.jpg"}"`);

    if (out !== before) fixes.push({ checkId: "images", what: "Added missing alt text and fixed broken src" });

    // Update manifest image hashes if we changed src
    if (manifest && out !== before) {
      // Re-hash images section
      const now = new Date().toISOString();
      manifest = {
        ...manifest,
        images: manifest.images.map((img) => ({
          ...img,
          hash: fastHash(img.src + "|" + img.alt),
          verifiedAt: now,
        })),
        heals: [
          ...manifest.heals,
          { at: now, reason: "Image integrity heal: alt/src", prevHash: manifest.chainRoot, newHash: fastHash(out.slice(0, 2000)) },
        ],
      };
    }
  }

  // 4. A11y: fix multiple H1 -> convert extras to H2
  const a11yCheck = findCheck("a11y");
  if (a11yCheck) {
    const h1Matches = [...out.matchAll(/<h1[^>]*>[\s\S]*?<\/h1>/gi)];
    if (h1Matches.length > 1) {
      let count = 0;
      out = out.replace(/<h1([^>]*)>([\s\S]*?)<\/h1>/gi, (m, attrs, inner) => {
        count++;
        if (count === 1) return m;
        return `<h2${attrs}>${inner}</h2>`;
      });
      fixes.push({ checkId: "a11y", what: `Converted ${h1Matches.length - 1} extra H1 to H2` });
      if (manifest) {
        manifest = updateOnEdit(manifest, "hero", `Fixed H1 count ${h1Matches.length}->1`, "a11y-heal:h1");
      }
    }
  }

  // 5. SEO: add missing meta if absent
  const seoCheck = findCheck("seo");
  if (seoCheck) {
    let changed = false;
    if (!/<meta[^>]*name=["']viewport["']/i.test(out)) {
      out = out.replace("</head>", `<meta name="viewport" content="width=device-width, initial-scale=1">\n</head>`);
      changed = true;
    }
    if (!/<title[^>]*>[\s\S]*?<\/title>/i.test(out) && manifest) {
      const title = escapeHtml(`${manifest.intent.businessName} — ${manifest.intent.industry}`);
      out = out.replace("</head>", `<title>${title}</title>\n</head>`);
      changed = true;
    }
    if (!/<meta[^>]*name=["']description["']/i.test(out) && manifest) {
      const desc = escapeHtml(manifest.intent.tagline.slice(0, 150));
      out = out.replace("</head>", `<meta name="description" content="${desc}">\n</head>`);
      changed = true;
    }
    if (changed) fixes.push({ checkId: "seo", what: "Injected missing SEO meta" });
  }

  // 6. Provenance: re-embed if chain broken but we have manifest
  const provCheck = findCheck("provenance");
  if (provCheck && provCheck.status !== "pass" && manifest) {
    // Re-embed manifest with updated chain root if we fixed things
    const before = out;
    // Remove old manifest script if present
    out = out.replace(/<script[^>]*id="forge-proof-manifest"[^>]*>[\s\S]*?<\/script>/i, "");
    out = out.replace(/<!-- FORGE-PROOF:.*?-->/g, "");
    out = out.replace(/<meta name="forge-proof"[^>]*>/i, "");
    out = embedManifestInHtml(out, manifest);
    if (out !== before) fixes.push({ checkId: "provenance", what: "Re-embedded provenance manifest with updated chain" });
  }

  // Final: if we have manifest and fixes, ensure manifest is embedded
  if (manifest && fixes.length > 0) {
    // If manifest not already embedded after fixes, embed
    if (!out.includes('id="forge-proof-manifest"')) {
      out = embedManifestInHtml(out, manifest);
    }
  }

  return {
    patchedHtml: out,
    newManifest: manifest,
    fixesApplied: fixes,
    unchanged: fixes.length === 0,
  };
}
