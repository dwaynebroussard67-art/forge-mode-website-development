import { generateContent } from "./contentEngine";
import { renderSite } from "./renderSite";
import type { Brief, SiteContent, Theme } from "./types";
import { BLANK_NAME, sampleFor } from "../data/sampleBusinesses";

/* ── One way to build a preview ───────────────────────────────────────
 * The book reader, the intake quiz, the gallery and the Builder all
 * need the same thing: a theme plus some words, rendered into a real
 * page. This is that one function, so a preview anywhere can never
 * disagree with the preview everywhere else.                         */

export interface PreviewOptions {
  /** "sample" = a believable business name; "blank" = placeholder */
  mode?: "sample" | "blank";
  /** 1–10, changes the page plan */
  pages?: number;
  /** exact business name — wins over mode */
  name?: string;
  /** answers already collected (intake, brief, manual form) */
  brief?: Partial<Brief>;
}

export function previewBrief(theme: Theme, opts: PreviewOptions = {}): Brief {
  const name =
    opts.name?.trim() ||
    opts.brief?.businessName?.trim() ||
    (opts.mode === "blank" ? BLANK_NAME : sampleFor(theme));
  return {
    businessName: name,
    address: opts.brief?.address ?? "",
    phone: opts.brief?.phone ?? "",
    email: opts.brief?.email ?? "",
    vibe: opts.brief?.vibe ?? theme.vibe ?? theme.mood,
    words: opts.brief?.words ?? "",
    notes: opts.brief?.notes ?? "",
  };
}

export function previewContent(theme: Theme, opts: PreviewOptions = {}): SiteContent {
  return generateContent(theme, previewBrief(theme, opts));
}

/** The whole site as one HTML string. Never throws at the caller: a
 *  template that can't render shows the error inside the frame instead
 *  of quietly pretending everything is fine. */
export function buildPreviewHtml(theme: Theme, opts: PreviewOptions = {}): string {
  const pages = Math.min(10, Math.max(1, Math.round(opts.pages ?? 3)));
  try {
    return renderSite(theme, previewContent(theme, opts), { pageCount: pages });
  } catch (err) {
    return `<!doctype html><meta charset="utf-8"><body style="font:14px/1.5 system-ui;padding:40px;color:#7c2d12">
      <h1 style="font-size:18px">Preview failed for ${theme.id}</h1>
      <pre style="white-space:pre-wrap">${String(err)}</pre></body>`;
  }
}
