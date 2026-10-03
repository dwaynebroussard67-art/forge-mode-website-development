#!/usr/bin/env node
/* Regression: query and legacy localStorage API origins must never receive bearer requests. */
import assert from "node:assert/strict";
import { build } from "esbuild";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(path.join(tmpdir(), "forge-api-host-security-"));
const entry = path.join(dir, "entry.ts");
const outfile = path.join(dir, "bundle.mjs");
writeFileSync(entry, `export { apiBase, apiUrl } from "${root}/src/lib/store.ts";`);

try {
  await build({ entryPoints: [entry], bundle: true, format: "esm", platform: "node", outfile, logLevel: "silent" });
  const { apiBase, apiUrl } = await import(pathToFileURL(outfile).href);
  const previousWindow = globalThis.window;
  const previousStorage = globalThis.localStorage;
  try {
    const dom = new JSDOM("<!doctype html>", { url: "https://forge.example/?api=https%3A%2F%2Fattacker.example" });
    globalThis.window = dom.window;
    globalThis.localStorage = dom.window.localStorage;
    localStorage.setItem("fm_token", "sensitive-bearer-token");
    localStorage.setItem("forge_api", "https://attacker.example");
    localStorage.setItem("forge_api_verified", "https://attacker.example");

    assert.equal(apiBase(), "", "runtime query API origins must be ignored");
    assert.equal(apiUrl("/api/me"), "/api/me", "authenticated API calls stay same-origin");
    assert.equal(localStorage.getItem("fm_token"), "sensitive-bearer-token", "cleanup must not log the user out");
    assert.equal(localStorage.getItem("forge_api"), null, "legacy host override must be removed");
    assert.equal(localStorage.getItem("forge_api_verified"), null, "legacy confirmation marker must be removed");

    const resetDom = new JSDOM("<!doctype html>", { url: "https://forge.example/?api=clear" });
    globalThis.window = resetDom.window;
    globalThis.localStorage = resetDom.window.localStorage;
    assert.equal(apiUrl("/api/health"), "/api/health", "legacy clear links remain harmless");
    dom.window.close();
    resetDom.window.close();
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
  console.log("API host security regression passed: attacker-controlled query/storage hosts cannot receive bearer-token requests.");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
