/* Probe: PR #34 lazyWithRetry "never reload twice" guard.
 * Simulates a PERSISTENT chunk failure (e.g. a bad deploy: the Gallery chunk
 * 404s on every load). Each page load is a fresh JSDOM that shares the same
 * sessionStorage (like a real tab). We count how many reloads the app asks for. */
import { buildBundle, ROOT } from "./harness.mjs";
import fs from "node:fs";
import path from "node:path";
import { JSDOM, VirtualConsole } from "jsdom";

const bundle = await buildBundle();

// Simulate a 404 on the Gallery chunk for EVERY load: the lazy factory rejects
// with the same message a real browser produces for a failed dynamic import.
const needle = "() => __vitePreload(() => Promise.resolve().then(() => Gallery$1), false ? __VITE_PRELOAD__ : void 0)";
if (!bundle.js.includes(needle)) {
  console.error("patch target not found; bundle layout changed");
  process.exit(2);
}
const patchedJs = bundle.js.replace(
  needle,
  '() => Promise.reject(new TypeError("Failed to fetch dynamically imported module: /assets/Gallery-STALE.js"))',
);

function fakeStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
    get length() {
      return m.size;
    },
    key: (i) => Array.from(m.keys())[i] ?? null,
  };
}

const shell = fs
  .readFileSync(path.join(ROOT, "index.html"), "utf8")
  .replace(/<script type="module" src="\/src\/main\.tsx"><\/script>/, "")
  .replace("</head>", `<style>${bundle.css}</style></head>`)
  .replace("</body>", `<script>window.__boot = function () {\n${patchedJs}\n};</script></body>`);

const shared = fakeStorage();
let reloadRequests = 0;
const LOADS = 6; // stop after 6 page loads so the probe terminates
const timeline = [];

for (let load = 1; load <= LOADS; load += 1) {
  const before = reloadRequests;
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => {
    // jsdom reports window.location.reload() as "Not implemented: navigation"
    if (/Not implemented: navigation/i.test(String(e?.message || e))) reloadRequests += 1;
  });
  const dom = new JSDOM(shell, {
    url: "http://localhost:5173/gallery",
    runScripts: "dangerously",
    resources: "usable",
    pretendToBeVisual: true,
    virtualConsole: vc,
  });
  const { window } = dom;
  Object.defineProperty(window, "sessionStorage", { value: shared, configurable: true });
  window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.IntersectionObserver = class { constructor() { this.root = null; } observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
  window.scrollTo = () => {};
  window.HTMLElement.prototype.scrollIntoView = function () {};
  window.URL.createObjectURL = () => "blob:x";
  window.URL.revokeObjectURL = () => {};
  window.__boot();
  // let the failing import reject and the retry logic run
  for (let i = 0; i < 30; i += 1) await new Promise((r) => setTimeout(r, 50));
  const requested = reloadRequests - before;
  const flag = shared.getItem("fm_chunk_reloaded");
  timeline.push(`load ${load}: reload requested=${requested > 0 ? "YES" : "no"}  sessionStorage[fm_chunk_reloaded]=${flag ?? "<cleared>"}`);
  window.close();
  if (requested === 0) break; // the app stopped asking for reloads
}

console.log(timeline.join("\n"));
console.log(`\nTotal reloads requested over ${timeline.length} page loads: ${reloadRequests}`);
console.log(
  reloadRequests >= LOADS - 1
    ? "RESULT: reload loop — the app keeps reloading on a persistent chunk failure (guard did not hold)."
    : "RESULT: loop bounded — guard held.",
);
process.exit(0);
