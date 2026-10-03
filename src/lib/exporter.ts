/* ── Safe downloads ─────────────────────────────────────────────────
 * `saveBlob` is the one path every download goes through. It survives
 * the two things that make a click *look* like a download but produce
 * no file:
 *
 *   1. The page is embedded in an <iframe> (preview panes, the Build
 *      Studio preview, some webviews) — an <a download> click inside a
 *      sandboxed iframe is silently dropped. We hand the navigation to
 *      the top window instead.
 *   2. The temp URL got revoked before the fetch finished — we revoke
 *      only after the click is dispatched, and never revoke a blob we
 *      just handed to a top-frame navigation.                       */

function inSandboxedFrame(): boolean {
  try {
    if (window.self !== window.top) return true;
    // A hidden/sandboxed top frame (rare) also drops synthetic clicks.
    return window.innerHeight === 0 && window.innerWidth === 0;
  } catch {
    // Cross-origin access to window.top throws → we are sandboxed.
    return true;
  }
}

/** Trigger a file download from a Blob, surviving sandboxed iframes. */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  if (inSandboxedFrame() && window.top && window.top !== window.self) {
    try {
      window.top.location.assign(url);
      return; // top frame takes the navigation — do not revoke the URL yet
    } catch {
      /* fall through to the anchor attempt */
    }
  }
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser a beat to read the blob before revoking it.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Download a resource already reachable at `href` under `filename`. */
export function downloadUrl(href: string, filename: string): void {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.rel = "noopener";
  if (inSandboxedFrame() && window.top && window.top !== window.self) {
    // Top-frame navigation can't force a download attribute, but it
    // still saves the file (native content-disposition included).
    try {
      window.top.location.assign(href);
      return;
    } catch {
      /* fall through */
    }
  }
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function downloadText(filename: string, text: string, mime = "text/html"): void {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  saveBlob(blob, filename);
}

export async function downloadZip(folderName: string, files: Record<string, string>): Promise<void> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (const [name, content] of Object.entries(files)) zip.file(name, content);
  const blob = await zip.generateAsync({ type: "blob" });
  saveBlob(blob, `${folderName.replace(/[^a-z0-9-]+/gi, "-").toLowerCase()}-site.zip`);
}
