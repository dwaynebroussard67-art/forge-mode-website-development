/* Forge Mode API server — zero dependencies, Node >= 18.
 *
 * ENV (server/.env is loaded automatically):
 *   PORT                  default 8787
 *   FM_MODEL_URL          OpenAI-compatible chat endpoint of the local model
 *                         e.g. http://127.0.0.1:11434/v1/chat/completions (Ollama)
 *                         or   http://127.0.0.1:1234/v1/chat/completions (LM Studio)
 *   FM_MODEL_NAME         model id, e.g. llama3.1 / local model name
 *   STRIPE_SECRET_KEY     sk_live_... / sk_test_...
 *   STRIPE_WEBHOOK_SECRET whsec_...
 */
import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");

/* .env loader */
try {
  const envFile = path.join(__dirname, ".env");
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
} catch {}

const PORT = Number(process.env.PORT || 8787);
const SECRET = process.env.FM_SERVER_SECRET || "forge-dev-secret-change-me";
const dataFile = (n) => path.join(__dirname, "data", n);
const readJson = (n, fb) => {
  try {
    return JSON.parse(fs.readFileSync(dataFile(n), "utf8"));
  } catch {
    return fb;
  }
};
const writeJson = (n, v) => fs.writeFileSync(dataFile(n), JSON.stringify(v, null, 2));
fs.mkdirSync(path.join(__dirname, "data"), { recursive: true });
for (const f of ["orders.json", "leads.json"])
  if (!fs.existsSync(dataFile(f))) writeJson(f, []);
{
  const existing = fs.existsSync(dataFile("codes.json")) ? readJson("codes.json", []) : [];
  if (!Array.isArray(existing) || existing.length === 0) {
    writeJson("codes.json", [
      { code: "WELCOME10", kind: "discount", value: 10, note: "Public welcome discount", createdAt: new Date().toISOString() },
      { code: "START-TONIGHT", kind: "discount", value: 15, note: "Owner special — 24h builds", createdAt: new Date().toISOString() },
    ]);
  }
}

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "content-type,authorization",
  "access-control-max-age": "86400",
};

const send = (res, code, obj) => {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    "content-type": "application/json",
    "cache-control": "no-store",
    ...CORS,
  });
  res.end(body);
};

const body = (req) =>
  new Promise((resolve) => {
    let s = "";
    req.on("data", (c) => (s += c));
    req.on("end", () => {
      try {
        resolve(JSON.parse(s || "{}"));
      } catch {
        resolve({});
      }
    });
  });

const rawBody = (req) =>
  new Promise((resolve) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
  });

const issueToken = (user, name) => {
  const payload = `${user}|${name}|${Date.now() + 1000 * 60 * 60 * 12}`;
  const sig = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
  return `${Buffer.from(payload).toString("base64url")}.${sig}`;
};
const safeEqual = (a, b) => {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) return false;
  try {
    return crypto.timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
};

const checkToken = (req) => {
  const h = req.headers.authorization || "";
  const token = h.replace(/^Bearer\s+/i, "");
  const [b64, sig] = token.split(".");
  if (!b64 || !sig) return null;
  let payload = "";
  try {
    payload = Buffer.from(b64, "base64url").toString();
  } catch {
    return null;
  }
  const expect = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
  if (!safeEqual(sig, expect)) return null;
  const [user, name, exp] = payload.split("|");
  if (!user || Number(exp) < Date.now()) return null;
  return { user, name };
};

/* ── local model population ───────────────────────────────────────── */
async function generateWithLocalModel(payload) {
  const url = process.env.FM_MODEL_URL;
  const model = process.env.FM_MODEL_NAME || "local";
  if (!url) return null;
  const prompt = `You are the copy engine inside Forge Mode, a website builder for small local businesses.
Given a template industry and a short brief, return ONLY valid JSON matching this exact shape (no markdown, no commentary):
{"businessName":"","industry":"","tagline":"","intro":"","about":"","address":"","phone":"","email":"","hours":[{"days":"","time":""}],"services":[{"name":"","desc":"","price":""}],"gallery":[{"src":"","caption":""}],"testimonials":[{"name":"","text":"","stars":5}],"faqs":[{"q":"","a":""}],"specials":[{"title":"","desc":"","price":""}],"team":[{"name":"","role":""}],"news":[{"title":"","date":"","excerpt":""}],"vibe":""}
TEMPLATE: ${payload.templateName} (${payload.industry})
BRIEF: ${JSON.stringify(payload.brief)}
Use the brief's own words and vibe wherever given. Keep the voice human, local and warm — never corporate.`;
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.8,
      }),
      signal: AbortSignal.timeout(45000),
    });
    if (!r.ok) return null;
    const j = await r.json();
    const text = j?.choices?.[0]?.message?.content || "";
    const cleaned = text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    return { content: parsed, engine: `local-model:${model}` };
  } catch {
    return null;
  }
}

/* ── stripe ───────────────────────────────────────────────────────── */
async function stripeCheckout(order) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return { url: null, reason: "stripe-not-configured" };
  const params = new URLSearchParams();
  params.set("mode", order.plan === "membership" ? "subscription" : "payment");
  params.set("line_items[0][quantity]", "1");
  if (order.plan === "membership") {
    const priceId = process.env.STRIPE_MEMBERSHIP_PRICE_ID;
    if (!priceId) return { url: null, reason: "membership-price-id-missing" };
    params.set("line_items[0][price]", priceId);
  } else {
    params.set("line_items[0][price_data][currency]", "usd");
    params.set("line_items[0][price_data][product_data][name]", order.description);
    params.set("line_items[0][price_data][unit_amount]", String(Math.round(order.amount * 100)));
  }
  params.set("success_url", order.successUrl);
  params.set("cancel_url", order.cancelUrl);
  params.set("client_reference_id", order.orderId);
  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });
  const j = await r.json();
  if (!r.ok) return { url: null, reason: j?.error?.message || "stripe-error" };
  return { url: j.url };
}

function verifyStripeSignature(raw, header) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  const t = parts.t;
  const v1 = parts.v1;
  const expect = crypto.createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(expect), Buffer.from(v1));
  } catch {
    return false;
  }
}

/* ── static (production) ──────────────────────────────────────────── */
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".webp": "image/webp" };
function serveStatic(req, res, urlPath) {
  const dist = path.join(ROOT, "dist");
  let p = path.normalize(urlPath).replace(/^([/\\])+/, "");
  if (!p || p === "/") p = "index.html";
  const file = path.join(dist, p);
  if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    const idx = path.join(dist, "index.html");
    if (fs.existsSync(idx)) {
      res.writeHead(200, { "content-type": "text/html" });
      return res.end(fs.readFileSync(idx));
    }
    res.writeHead(404);
    return res.end("not found");
  }
  res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
  res.end(fs.readFileSync(file));
}

/* ── router ───────────────────────────────────────────────────────── */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const p = url.pathname;
  try {
    if (req.method === "OPTIONS") {
      res.writeHead(204, CORS);
      return res.end();
    }

    if (p === "/api/health") {
      return send(res, 200, {
        ok: true,
        name: "forge-api",
        model: Boolean(process.env.FM_MODEL_URL),
        stripe: Boolean(process.env.STRIPE_SECRET_KEY),
        membershipPrice: Boolean(process.env.STRIPE_MEMBERSHIP_PRICE_ID),
        webhook: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
      });
    }

    if (p === "/api/generate" && req.method === "POST") {
      const payload = await body(req);
      const out = await generateWithLocalModel(payload);
      if (!out) return send(res, 200, { content: null, engine: "offline", error: "local-model-unreachable" });
      return send(res, 200, out);
    }

    if (p === "/api/checkout" && req.method === "POST") {
      const o = await body(req);
      const result = await stripeCheckout(o);
      const orders = readJson("orders.json", []);
      const rec = {
        id: o.id || o.orderId || `FM-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
        kind: o.kind || "customer",
        templateId: o.templateId || "",
        templateName: o.templateName || o.description || "Build",
        pages: Number(o.pages) || 1,
        plan: o.plan === "membership" ? "membership" : "onetime",
        amount: Number(o.amount) || 0,
        discountCode: o.discountCode,
        form: o.form || {},
        status: result.url ? "pending" : "demo",
        createdAt: new Date().toISOString(),
        orderId: o.orderId || o.id,
        description: o.description,
      };
      const i = orders.findIndex((x) => x.id === rec.id || x.orderId === rec.id);
      if (i >= 0) orders[i] = { ...orders[i], ...rec };
      else orders.unshift(rec);
      writeJson("orders.json", orders);
      return send(res, 200, result);
    }

    if (p === "/api/stripe-webhook" && req.method === "POST") {
      const raw = await rawBody(req);
      if (!verifyStripeSignature(raw, req.headers["stripe-signature"])) return send(res, 400, { error: "bad-signature" });
      const evt = JSON.parse(raw.toString());
      if (evt.type === "checkout.session.completed") {
        const ref = evt.data?.object?.client_reference_id;
        const orders = readJson("orders.json", []);
        const hit = orders.find((o) => o.id === ref || o.orderId === ref);
        if (hit) {
          hit.status = "paid";
          writeJson("orders.json", orders);
        }
      }
      return send(res, 200, { received: true });
    }

    if (p === "/api/login" && req.method === "POST") {
      const { user, pass } = await body(req);
      const staff = readJson("staff.json", { accounts: [] });
      const acct = (staff.accounts || []).find((a) => a.user === String(user || "").trim().toLowerCase());
      if (!acct) return send(res, 200, { ok: false, error: "Wrong username or password." });
      const test = crypto.pbkdf2Sync(String(pass ?? ""), acct.salt, 50000, 64, "sha512").toString("hex");
      if (!safeEqual(test, acct.hash)) return send(res, 200, { ok: false, error: "Wrong username or password." });
      return send(res, 200, {
        ok: true,
        token: issueToken(acct.user, acct.name),
        name: acct.name,
        user: acct.user,
        role: acct.role || "staff",
      });
    }

    if (p === "/api/me" && (req.method === "GET" || req.method === "POST")) {
      const who = checkToken(req);
      if (!who) return send(res, 401, { error: "auth" });
      const staff = readJson("staff.json", { accounts: [] });
      const acct = (staff.accounts || []).find((a) => a.user === who.user);
      return send(res, 200, { ok: true, user: who.user, name: who.name, role: acct?.role || "staff" });
    }

    /* owner-only: list staff accounts (no password hashes, ever) */
    if (p === "/api/staff" && req.method === "GET") {
      const who = checkToken(req);
      if (!who) return send(res, 401, { error: "auth" });
      const staff = readJson("staff.json", { accounts: [] });
      const me = (staff.accounts || []).find((a) => a.user === who.user);
      if (!me || me.role !== "owner") return send(res, 403, { error: "owner-only" });
      return send(res, 200, (staff.accounts || []).map((a) => ({ user: a.user, name: a.name, role: a.role || "staff" })));
    }

    /* change password: anyone for themselves (current required),
     * owner may also reset another account by username. */
    if (p === "/api/change-password" && req.method === "POST") {
      const who = checkToken(req);
      if (!who) return send(res, 401, { error: "auth" });
      const rec = await body(req);
      const next = String(rec.next || "");
      if (next.length < 8) return send(res, 200, { ok: false, error: "New password needs at least 8 characters." });
      const staff = readJson("staff.json", { accounts: [] });
      const accounts = staff.accounts || [];
      const me = accounts.find((a) => a.user === who.user);
      if (!me) return send(res, 200, { ok: false, error: "Account not found." });
      let target = me;
      const otherUser = String(rec.user || "").trim().toLowerCase();
      if (otherUser && otherUser !== who.user) {
        if (me.role !== "owner") return send(res, 200, { ok: false, error: "Only the owner can reset other accounts." });
        const found = accounts.find((a) => a.user === otherUser);
        if (!found) return send(res, 200, { ok: false, error: `No account named “${otherUser}”.` });
        target = found;
      } else {
        const test = crypto.pbkdf2Sync(String(rec.current ?? ""), me.salt, 50000, 64, "sha512").toString("hex");
        if (!safeEqual(test, me.hash)) return send(res, 200, { ok: false, error: "Current password didn't match." });
      }
      target.salt = crypto.randomBytes(16).toString("hex");
      target.hash = crypto.pbkdf2Sync(next, target.salt, 50000, 64, "sha512").toString("hex");
      writeJson("staff.json", staff);
      return send(res, 200, { ok: true });
    }

    if (p === "/api/codes/validate" && req.method === "GET") {
      const code = String(url.searchParams.get("code") || "").trim();
      if (!code) return send(res, 200, null);
      const all = readJson("codes.json", []);
      const hit = (all || []).find((c) => String(c.code || "").toLowerCase() === code.toLowerCase() && c.kind === "discount");
      return send(res, 200, hit || null);
    }

    /* authenticated collections */
    const coll = { "/api/orders": "orders.json", "/api/leads": "leads.json", "/api/codes": "codes.json" }[p];
    if (coll) {
      const who = checkToken(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (req.method === "GET") return send(res, 200, readJson(coll, []));
      if (req.method === "POST") {
        const rec = await body(req);
        const all = readJson(coll, []);
        const i = all.findIndex((x) => x.id === rec.id || x.code === rec.code);
        if (i >= 0) all[i] = rec;
        else all.unshift(rec);
        writeJson(coll, all);
        return send(res, 200, { ok: true });
      }
    }

    if (p.startsWith("/api/")) return send(res, 404, { error: "nope" });
    return serveStatic(req, res, url.pathname);
  } catch (e) {
    return send(res, 500, { error: String(e?.message || e) });
  }
});

server.listen(PORT, "0.0.0.0", () => console.log(`forge api on :${PORT}`));
