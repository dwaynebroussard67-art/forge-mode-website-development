/* Shared jsdom harness for probing the REAL bundle (not a mock). Builds the
 * app as an IIFE into a temp dir, boots it in jsdom at a given path. */
import { build } from "vite";
import path from "node:path";
import fs from "node:fs";
import { JSDOM, VirtualConsole } from "jsdom";
import os from "node:os";

/* Repo root by default; PROBE_ROOT points the probes at another checkout
 * (for example a `git archive` of the base commit, to reproduce a before state). */
export const ROOT = process.env.PROBE_ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "..");
export const OUT = path.join(os.tmpdir(), "fm-redteam-out");
export const BASE = "http://localhost:5173";

export async function buildBundle() {
  await build({
    root: ROOT,
    logLevel: "error",
    configFile: false,
    plugins: (await import("@vitejs/plugin-react")).default(),
    resolve: { alias: { "@": path.join(ROOT, "src") } },
    build: {
      outDir: OUT,
      emptyOutDir: true,
      cssCodeSplit: false,
      minify: false,
      rollupOptions: { output: { format: "iife", inlineDynamicImports: true, entryFileNames: "app.js", assetFileNames: "app.[ext]" } },
    },
  });
  return {
    js: fs.readFileSync(path.join(OUT, "app.js"), "utf8"),
    css: fs.existsSync(path.join(OUT, "app.css")) ? fs.readFileSync(path.join(OUT, "app.css"), "utf8") : "",
  };
}

export async function bootAt(bundle, urlPath, extra = {}) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => {
    const m = String(e?.message || e);
    if (!/Could not load|Not implemented|Could not parse CSS/.test(m)) errors.push(m);
  });
  vc.on("error", (...a) => {
    const m = a.map(String).join(" ");
    if (!/Could not parse CSS/.test(m)) errors.push(m);
  });
  const shell = fs
    .readFileSync(path.join(ROOT, "index.html"), "utf8")
    .replace(/<script type="module" src="\/src\/main\.tsx"><\/script>/, "")
    .replace("</head>", `<style>${bundle.css}</style></head>`)
    .replace("</body>", `<script>window.__boot = function () {\n${bundle.js}\n};</script></body>`);
  const dom = new JSDOM(shell, {
    url: BASE + urlPath,
    runScripts: "dangerously",
    resources: "usable",
    pretendToBeVisual: true,
    virtualConsole: vc,
  });
  const { window } = dom;
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  window.IntersectionObserver = class {
    constructor() {
      this.root = null;
    }
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  };
  window.URL.createObjectURL = () => "blob:probe";
  window.URL.revokeObjectURL = () => {};
  window.scrollTo = () => {};
  window.HTMLElement.prototype.scrollIntoView = function () {};
  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? new URL(input, BASE).href : input;
    return globalThis.fetch(url, init);
  };
  window.Request = globalThis.Request;
  window.Response = globalThis.Response;
  window.Headers = globalThis.Headers;
  window.AbortSignal = AbortSignal;
  if (!window.MessageChannel) {
    const { MessageChannel } = await import("node:worker_threads");
    window.MessageChannel = MessageChannel;
  }
  Object.assign(window, extra.windowExtras || {});
  window.__boot();
  return { dom, window, errors };
}

export const tick = (ms = 60) => new Promise((r) => setTimeout(r, ms));
export const settle = async (ms = 400) => {
  for (let i = 0; i < Math.ceil(ms / 50); i += 1) await tick(50);
};
