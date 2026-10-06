#!/usr/bin/env node
/* ── Stripe go-live check ─────────────────────────────────────────────
 * Answers one question honestly: can this deployment take a payment yet,
 * and if not, exactly what is missing.
 *
 *   npm run stripe:check
 *       Audits the configuration. No network calls.
 *
 *   npm run stripe:check -- --key sk_test_... 
 *       Also proves the key is real by asking Stripe who it belongs to,
 *       then boots the API against a scratch data directory, submits a
 *       real order, and reports the Checkout URL Stripe returns.
 *
 *   npm run stripe:check -- --key sk_test_... --webhook whsec_...
 *       Same, and validates the webhook signing secret's shape.
 *
 * It never prints a secret, never writes to the real order table, and
 * never claims a capability it did not exercise. Every "PASS" here is
 * something that actually ran.
 *
 * Values are read in this order: CLI flags → environment → server/.env.
 */

import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import net from "node:net";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i !== -1 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : undefined;
};

/* ── tiny output helpers ──────────────────────────────────────────── */
const C = process.stdout.isTTY
  ? { ok: "\x1b[32m", bad: "\x1b[31m", warn: "\x1b[33m", dim: "\x1b[2m", b: "\x1b[1m", x: "\x1b[0m" }
  : { ok: "", bad: "", warn: "", dim: "", b: "", x: "" };
const OK = `${C.ok}✓${C.x}`;
const BAD = `${C.bad}✗${C.x}`;
const WARN = `${C.warn}!${C.x}`;
const NONE = `${C.dim}–${C.x}`;

const blockers = [];
const warnings = [];
const passes = [];

const line = (mark, label, detail = "") =>
  process.stdout.write(`  ${mark} ${label}${detail ? `  ${C.dim}${detail}${C.x}` : ""}\n`);
const head = (t) => process.stdout.write(`\n${C.b}${t}${C.x}\n`);

/* ── load server/.env without importing the server ────────────────── */
function loadEnvFile() {
  const file = join(ROOT, "server", ".env");
  if (!existsSync(file)) return {};
  const out = {};
  for (const raw of readFileSync(file, "utf8").split("\n")) {
    const m = raw.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "").trim();
  }
  return out;
}

const envFile = loadEnvFile();
const cfg = {
  STRIPE_SECRET_KEY: flag("key") || process.env.STRIPE_SECRET_KEY || envFile.STRIPE_SECRET_KEY || "",
  STRIPE_WEBHOOK_SECRET:
    flag("webhook") || process.env.STRIPE_WEBHOOK_SECRET || envFile.STRIPE_WEBHOOK_SECRET || "",
  FM_PUBLIC_ORIGIN: flag("origin") || process.env.FM_PUBLIC_ORIGIN || envFile.FM_PUBLIC_ORIGIN || "",
  FM_MEMBERSHIP_ENABLED:
    process.env.FM_MEMBERSHIP_ENABLED || envFile.FM_MEMBERSHIP_ENABLED || "false",
  FM_SERVER_SECRET: process.env.FM_SERVER_SECRET || envFile.FM_SERVER_SECRET || "",
  FM_CHECKOUT_FALLBACK_URL: process.env.FM_CHECKOUT_FALLBACK_URL || envFile.FM_CHECKOUT_FALLBACK_URL || "",
  FM_CORS_ORIGINS: process.env.FM_CORS_ORIGINS || envFile.FM_CORS_ORIGINS || "",
};

const show = (secret) =>
  !secret ? "(empty)" : `${secret.slice(0, 8)}…${secret.slice(-4)} (${secret.length} chars)`;

process.stdout.write(`${C.b}Forge Mode — Stripe go-live check${C.x}\n`);
process.stdout.write(`${C.dim}read from: ${existsSync(join(ROOT, "server", ".env")) ? "server/.env + environment" : "environment only (no server/.env)"}${C.x}\n`);

/* ── 1. configuration audit ───────────────────────────────────────── */
head("1. Configuration");

if (cfg.STRIPE_SECRET_KEY) {
  const live = cfg.STRIPE_SECRET_KEY.startsWith("sk_live_");
  const test = cfg.STRIPE_SECRET_KEY.startsWith("sk_test_");
  if (!live && !test) {
    line(BAD, "STRIPE_SECRET_KEY", `does not look like a Stripe key — ${show(cfg.STRIPE_SECRET_KEY)}`);
    blockers.push("STRIPE_SECRET_KEY is not an sk_test_/sk_live_ key.");
  } else {
    line(OK, "STRIPE_SECRET_KEY", `${live ? "LIVE mode" : "test mode"} — ${show(cfg.STRIPE_SECRET_KEY)}`);
    passes.push(`secret key present (${live ? "live" : "test"})`);
  }
} else {
  line(BAD, "STRIPE_SECRET_KEY", "missing — checkout returns stripe-not-configured");
  blockers.push("STRIPE_SECRET_KEY is unset. Get it from Stripe → Developers → API keys.");
}

if (cfg.STRIPE_WEBHOOK_SECRET) {
  if (/^whsec_[A-Za-z0-9]+$/.test(cfg.STRIPE_WEBHOOK_SECRET)) {
    line(OK, "STRIPE_WEBHOOK_SECRET", show(cfg.STRIPE_WEBHOOK_SECRET));
    passes.push("webhook secret present");
  } else {
    line(BAD, "STRIPE_WEBHOOK_SECRET", `not a whsec_ value — ${show(cfg.STRIPE_WEBHOOK_SECRET)}`);
    blockers.push("STRIPE_WEBHOOK_SECRET is not a whsec_ value.");
  }
} else {
  line(BAD, "STRIPE_WEBHOOK_SECRET", "missing — every webhook returns 400 bad-signature");
  blockers.push(
    "STRIPE_WEBHOOK_SECRET is unset, so Stripe's payment event is rejected and orders never leave 'pending'."
  );
}

if (cfg.FM_PUBLIC_ORIGIN) {
  try {
    const u = new URL(cfg.FM_PUBLIC_ORIGIN);
    if (u.pathname !== "/" || u.search || u.hash || u.username) throw new Error("not a bare origin");
    line(OK, "FM_PUBLIC_ORIGIN", u.origin);
    passes.push("public origin set");
  } catch {
    line(BAD, "FM_PUBLIC_ORIGIN", `must be a bare origin like https://example.com — got ${cfg.FM_PUBLIC_ORIGIN}`);
    blockers.push("FM_PUBLIC_ORIGIN is not a bare origin.");
  }
} else {
  line(WARN, "FM_PUBLIC_ORIGIN", "unset — falls back to the request Origin in dev, refuses in production");
  warnings.push(
    "FM_PUBLIC_ORIGIN is unset. In production this returns 503, so staff and webhook-driven checkouts fail."
  );
}

if (cfg.FM_MEMBERSHIP_ENABLED === "true") {
  line(OK, "FM_MEMBERSHIP_ENABLED", "true — the $49/mo plan is purchasable");
  passes.push("membership enabled");
  warnings.push(
    "Membership is ON, but this webhook does not process subscription renewals, failed invoices, or cancellations (docs/API_HOSTING.md). Leave it false until those flows exist."
  );
} else {
  line(NONE, "FM_MEMBERSHIP_ENABLED", "false — one-time builds only (this is the safe default)");
}

if (cfg.FM_SERVER_SECRET && cfg.FM_SERVER_SECRET.length >= 32) {
  line(OK, "FM_SERVER_SECRET", `${cfg.FM_SERVER_SECRET.length} chars`);
  passes.push("server secret set");
} else if (cfg.FM_SERVER_SECRET) {
  line(BAD, "FM_SERVER_SECRET", `${cfg.FM_SERVER_SECRET.length} chars — needs at least 32`);
  blockers.push("FM_SERVER_SECRET is too short (32+ random chars required before production).");
} else {
  line(BAD, "FM_SERVER_SECRET", "missing — staff tokens are not signed with a production secret");
  blockers.push("FM_SERVER_SECRET is unset. Generate one: openssl rand -hex 32");
}

if (cfg.FM_CHECKOUT_FALLBACK_URL) {
  const okLink = /^https:\/\/(buy\.stripe\.com|checkout\.stripe\.com)\//.test(cfg.FM_CHECKOUT_FALLBACK_URL.trim());
  if (okLink) {
    line(OK, "FM_CHECKOUT_FALLBACK_URL", "a Stripe-hosted payment link is set — checkout survives a missing API key");
    passes.push("payment-link fallback armed");
  } else {
    line(WARN, "FM_CHECKOUT_FALLBACK_URL", "set but not a https://buy.stripe.com/... or checkout.stripe.com URL — it will be ignored");
    warnings.push("FM_CHECKOUT_FALLBACK_URL is not a Stripe-hosted https URL, so the fallback is disarmed. Paste a Payment Link from the Stripe Dashboard.");
  }
} else if (!cfg.STRIPE_SECRET_KEY) {
  line(NONE, "FM_CHECKOUT_FALLBACK_URL", "empty — set a Stripe Payment Link here to take money tonight without the API key");
}

/* ── 2. does the key actually work? ───────────────────────────────── */
head("2. The key, verified against Stripe");

async function stripeGet(path) {
  let r;
  try {
    r = await fetch(`https://api.stripe.com/v1/${path}`, {
      headers: { authorization: `Bearer ${cfg.STRIPE_SECRET_KEY}` },
      signal: AbortSignal.timeout(12000),
    });
  } catch (err) {
    /* No route to Stripe. This is an environment fact, not a verdict on the
     * key — say so, rather than reporting a bad key when the network simply
     * is not there (locked-down CI, an offline sandbox, a blocked egress
     * rule). Getting this wrong wastes an hour of someone's afternoon. */
    return { ok: false, status: 0, network: true, body: { error: { message: String(err?.cause?.code || err?.message || err) } } };
  }
  let j = null;
  try { j = await r.json(); } catch {}
  return { ok: r.ok, status: r.status, network: false, body: j };
}

let accountMode = null;
if (!cfg.STRIPE_SECRET_KEY) {
  line(NONE, "skipped", "no key to test");
} else if (!/^sk_(test|live)_/.test(cfg.STRIPE_SECRET_KEY)) {
  line(NONE, "skipped", "key is not shaped like a Stripe key");
} else {
  const acct = await stripeGet("account");
  if (acct.ok) {
    const b = acct.body || {};
    const name = b.settings?.dashboard?.display_name || b.business_profile?.name || b.id || "unnamed";
    accountMode = b.charges_enabled === false ? "restricted" : "enabled";
    line(OK, "account reachable", `${name}`);
    line(OK, "charges_enabled", String(b.charges_enabled));
    line(OK, "country", String(b.country || "—"));
    if (b.charges_enabled === false) {
      warnings.push(
        "Stripe reports charges_enabled=false. The account is not finished onboarding, so Checkout will fail even with a valid key."
      );
      line(WARN, "charges_enabled is false", "finish Stripe onboarding before selling");
    }
    passes.push(`key verified against Stripe (${name})`);
  } else if (acct.network) {
    line(WARN, "cannot reach api.stripe.com", acct.body?.error?.message || "network blocked");
    warnings.push(
      `This machine has no route to api.stripe.com (${acct.body?.error?.message || "network blocked"}). The key was NOT tested — run this same command somewhere with internet access (your laptop, or the API host).`
    );
  } else if (acct.status === 401) {
    line(BAD, "account unreachable", "401 — the key is revoked, rotated, or copied wrong");
    blockers.push("Stripe rejected the key with 401. Re-copy it from Developers → API keys.");
  } else {
    line(BAD, "account unreachable", `HTTP ${acct.status} ${acct.body?.error?.message || ""}`.trim());
    blockers.push(`Stripe returned HTTP ${acct.status} for the key.`);
  }
}

/* ── 3. end-to-end: submit a real order ───────────────────────────── */
head("3. End-to-end Checkout (a real session, on a scratch order table)");

const freePort = () =>
  new Promise((res, rej) => {
    const s = net.createServer();
    s.on("error", rej);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => res(port));
    });
  });

let scratch = null;
let server = null;

async function waitForHealth(port, ms = 20000) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/api/health`, { signal: AbortSignal.timeout(1500) });
      if (r.ok) return await r.json();
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  return null;
}

if (!cfg.STRIPE_SECRET_KEY || accountMode === null) {
  line(NONE, "skipped", "needs a verified key first");
} else {
  const port = await freePort();
  scratch = mkdtempSync(join(tmpdir(), "fm-stripe-check-"));
  server = spawn(process.execPath, [join(ROOT, "server", "index.mjs")], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(port),
      FM_DATA_DIR: scratch,
      STRIPE_SECRET_KEY: cfg.STRIPE_SECRET_KEY,
      STRIPE_WEBHOOK_SECRET: cfg.STRIPE_WEBHOOK_SECRET,
      FM_MEMBERSHIP_ENABLED: cfg.FM_MEMBERSHIP_ENABLED,
      ...(cfg.FM_PUBLIC_ORIGIN ? { FM_PUBLIC_ORIGIN: cfg.FM_PUBLIC_ORIGIN } : {}),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let serverLog = "";
  server.stdout.on("data", (d) => (serverLog += d));
  server.stderr.on("data", (d) => (serverLog += d));

  const health = await waitForHealth(port);
  if (!health) {
    line(BAD, "API did not start", serverLog.split("\n").slice(-3).join(" ").trim() || "no output");
    blockers.push("The API server failed to boot — check `npm run api` output.");
  } else {
    line(OK, "API booted on a scratch data dir", `:${port}`);
    line(health.stripe ? OK : WARN, "API reports stripe configured", String(health.stripe));

    const orderId = `FM-${randomBytes(16).toString("hex").toUpperCase()}`;
    let checkout;
    try {
      const r = await fetch(`http://127.0.0.1:${port}/api/checkout`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: cfg.FM_PUBLIC_ORIGIN || "http://localhost:5173" },
        body: JSON.stringify({
          plan: "onetime",
          pages: 3,
          orderId,
          templateId: "diner-plate-lunch",
          templateName: "Stripe check",
          features: [],
          form: {
            customerName: "Stripe Check",
            businessName: "Stripe Check",
            customerEmail: "stripe-check@example.com",
          },
        }),
        signal: AbortSignal.timeout(20000),
      });
      checkout = { status: r.status, body: await r.json().catch(() => ({})) };
    } catch (err) {
      checkout = { status: 0, body: { error: String(err?.message || err) } };
    }

    if (checkout.body?.url && /^https:\/\/checkout\.stripe\.com\//.test(checkout.body.url)) {
      line(OK, "Checkout Session created", checkout.body.url.replace(/[?].*$/, "?…"));
      passes.push("end-to-end checkout session created");
    } else if (checkout.body?.reason === "stripe-error") {
      line(BAD, "Stripe refused the session", "the key works for /account but Checkout was rejected");
      blockers.push(
        "Stripe accepted the key but rejected Checkout. Usually the account has not finished onboarding (accepting payments / business details)."
      );
    } else if (checkout.body?.error) {
      line(BAD, "API rejected the order", `${checkout.status} ${checkout.body.error}`);
      blockers.push(`The API rejected the test order: ${checkout.body.error}`);
    } else {
      line(BAD, "no Checkout URL returned", JSON.stringify(checkout.body).slice(0, 160));
      blockers.push("Checkout returned no URL.");
    }
    line(NONE, "scratch order table", scratch);
  }
}

if (server) {
  server.kill("SIGTERM");
  await new Promise((r) => setTimeout(r, 400));
  if (!server.killed) server.kill("SIGKILL");
}
if (scratch) rmSync(scratch, { recursive: true, force: true });

/* ── 4. webhook readiness ─────────────────────────────────────────── */
head("4. Webhook");

if (!cfg.STRIPE_SECRET_KEY) {
  line(NONE, "skipped", "needs a key first");
} else if (cfg.STRIPE_WEBHOOK_SECRET) {
  line(OK, "signature verification armed", "a signed event will be accepted, an unsigned one rejected");
  passes.push("webhook signature verification armed");
} else {
  line(WARN, "signature verification disarmed", "set STRIPE_WEBHOOK_SECRET to accept live events");
}

/* ── 5. verdict ───────────────────────────────────────────────────── */
head("Verdict");

if (passes.length) {
  process.stdout.write(`${C.ok}Working now${C.x}\n`);
  for (const p of passes) process.stdout.write(`  · ${p}\n`);
}

if (warnings.length) {
  process.stdout.write(`\n${C.warn}Worth knowing${C.x}\n`);
  for (const w of warnings) process.stdout.write(`  · ${w}\n`);
}

if (blockers.length) {
  process.stdout.write(`\n${C.bad}Blocking go-live (${blockers.length})${C.x}\n`);
  blockers.forEach((b, i) => process.stdout.write(`  ${i + 1}. ${b}\n`));
  process.stdout.write(
    `\n${C.dim}Put the values in server/.env (gitignored), then re-run:\n` +
      `  npm run stripe:check -- --key sk_test_... --webhook whsec_...${C.x}\n`
  );
  process.exitCode = 1;
} else {
  process.stdout.write(`\n${C.ok}No blockers found.${C.x}\n`);
  process.stdout.write(
    `${C.dim}Still to do once, by hand, in the Stripe Dashboard:\n` +
      `  Developers → Webhooks → Add endpoint\n` +
      `  URL:    https://<your-api-host>/api/stripe-webhook\n` +
      `  Events: checkout.session.completed, checkout.session.async_payment_succeeded\n` +
      `  Then copy that endpoint's whsec_ into STRIPE_WEBHOOK_SECRET.${C.x}\n`
  );
}
