#!/usr/bin/env node
/* Staff sign-in diagnostics.
 *
 *   npm run test:staff-login
 *
 * A rep reported "Staff server is unavailable" while signing in. The cause was
 * that the static host answers /api/health and /api/login with index.html
 * (status 200), so the app believed the API was up and then failed parsing
 * HTML as JSON. These checks pin the three failure shapes to three different,
 * truthful messages, and prove a real API verdict still passes through.
 */
import { build } from "vite";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.resolve(root, ".smoke/staff-login");
await fs.mkdir(dir, { recursive: true });
await fs.writeFile(
  path.join(dir, "entry.ts"),
  `export { login, serverUp, apiFailure } from "../../src/lib/store";`,
);
await build({
  configFile: false,
  logLevel: "error",
  build: {
    emptyOutDir: false,
    outDir: dir,
    lib: { entry: path.join(dir, "entry.ts"), formats: ["es"], fileName: () => "test.mjs" },
  },
});
const { login, serverUp, apiFailure } = await import(path.join(dir, "test.mjs"));

/* Minimal browser surface: store.ts only needs localStorage and fetch. */
globalThis.localStorage = {
  store: new Map(),
  getItem(k) { return this.store.has(k) ? this.store.get(k) : null; },
  setItem(k, v) { this.store.set(k, String(v)); },
  removeItem(k) { this.store.delete(k); },
};

const html = (status = 200) => ({
  ok: status < 400,
  status,
  headers: { get: () => "text/html; charset=utf-8" },
  json: async () => { throw new SyntaxError("Unexpected token '<'"); },
});
const json = (body, status = 200) => ({
  ok: status < 400,
  status,
  headers: { get: () => "application/json; charset=utf-8" },
  json: async () => body,
});

let passed = 0;
const check = async (name, fn) => {
  await fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
};
const reset = async () => {
  /* serverUp() caches for 4s; wait it out so each case starts clean. */
  await new Promise((r) => setTimeout(r, 4100));
};

console.log("staff login — failure diagnostics");

await check("a static host answering /api with HTML is named as a setup problem", async () => {
  globalThis.fetch = async () => html();
  assert.equal(await serverUp(), false);
  assert.equal(apiFailure().kind, "not-api");
  const r = await login("torna", "whatever");
  assert.equal(r.ok, false);
  assert.match(r.error, /isn't connected to the staff server/);
  assert.match(r.error, /not your key/i);
  assert.doesNotMatch(r.error, /^Staff server is unavailable/);
});

await reset();
await check("an unreachable or blocked API says so, and does not blame the key", async () => {
  globalThis.fetch = async () => { throw new TypeError("Failed to fetch"); };
  assert.equal(await serverUp(), false);
  assert.equal(apiFailure().kind, "offline");
  const r = await login("torna", "whatever");
  assert.match(r.error, /Can't reach the staff server/);
  assert.match(r.error, /connection/i);
});

await reset();
await check("a real API verdict passes straight through", async () => {
  globalThis.fetch = async (url) => String(url).endsWith("/api/health") ? json({ ok: true, name: "forge-api" }) : json({ ok: false, error: "Wrong username or password." });
  assert.equal(await serverUp(), true);
  const r = await login("torna", "nope");
  assert.equal(r.ok, false);
  assert.equal(r.error, "Wrong username or password.");
});

await reset();
await check("a successful sign-in still stores the session", async () => {
  globalThis.fetch = async (url) => String(url).endsWith("/api/health")
    ? json({ ok: true, name: "forge-api" })
    : json({ ok: true, token: "t-123", name: "Torna", role: "rep", user: "torna", mustChangePassword: false });
  const r = await login("torna", "correct-horse-battery");
  assert.equal(r.ok, true);
  assert.equal(r.role, "rep");
  assert.equal(localStorage.getItem("fm_token"), "t-123");
  assert.equal(localStorage.getItem("fm_user"), "Torna");
});

await reset();
await check("an HTTP error from the API is reported with its status", async () => {
  globalThis.fetch = async () => json({ ok: false, error: "down" }, 503);
  assert.equal(await serverUp(), false);
  assert.equal(apiFailure().kind, "http");
  assert.equal(apiFailure().status, 503);
  const r = await login("torna", "whatever");
  assert.match(r.error, /returned an error \(503\)/);
});

console.log(`\nstaff login diagnostics passed: ${passed} checks.`);
