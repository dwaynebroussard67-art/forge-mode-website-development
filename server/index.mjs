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
import {
  DATA_DIR, SPEC_SITES_DIR, dataFile, readJson, writeJson, uid, validIso, str,
  tierOf, isAdmin, isRepOrAbove, users, saveUsers, findUser, publicUser, hashPassword,
} from "./db.mjs";
import {
  sortedModules, progressFor, setProgress, clearProgress, checkTrainingGate,
  giftFor, saveGift, gifts, TRAINING_DAYS,
} from "./training.mjs";
import { buildSpecSite } from "./specSite.mjs";
import {
  runPipeline, startPipelineScheduler, pipelineStatus, newTarget, buildTarget, queueView,
} from "./pipeline.mjs";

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
for (const f of ["orders.json", "leads.json", "deals.json", "sentinel.json", "applications.json"])
  if (!fs.existsSync(dataFile(f))) writeJson(f, []);
if (Array.isArray(readJson("applications.json", [])) && readJson("applications.json", []).length === 0) {
  try {
    writeJson("applications.json", [
      {
        id: "demo-seed-1",
        code: "FM-APP-DEMO01",
        name: "Demo Applicant",
        email: "demo@forge-mode.test",
        phone: "",
        salesExperience: "Some",
        selfEvaluation: ["Self-motivated", "Coachable"],
        availability: "Immediately",
        why: "Demo seed — remove before launch or keep for testing the gated intake.",
        createdAt: new Date().toISOString(),
        status: "approved",
        source: "seed",
      },
    ]);
  } catch {}
}

/* ── rep pay + custom pricing — same file the site reads ─────────────
 * src/config/pricing.json is the single source of truth:
 *   customBuildMinimum 500 · commissionRate 0.25 · monthlyPlanBonus 50
 *   monthlyPlanBonusMinTier 3 · monthlyPlanBonusMaxTier 4 (only tiers 3/4 qualify)
 * The server re-runs the math on every deal it stores so a tampered
 * client can't book a $250 custom job or pay itself a bigger cut.     */
const PRICING = (() => {
  const fallback = { customBuildMinimum: 500, commissionRate: 0.25, monthlyPlanBonus: 50, monthlyPlanBonusMinTier: 3, monthlyPlanBonusMaxTier: 4, traineeSiteValue: 250, additionPagePrice: 75, additionFeaturePrice: 150 };
  try {
    return { ...fallback, ...JSON.parse(fs.readFileSync(path.join(ROOT, "src", "config", "pricing.json"), "utf8")) };
  } catch {
    return fallback;
  }
})();
const round2 = (n) => Math.round(n * 100) / 100;
function qualifiesForMonthlyPlanBonus(monthlyTier) {
  const tier = Number(monthlyTier);
  return Number.isInteger(tier) && tier >= Number(PRICING.monthlyPlanBonusMinTier || 3) && tier <= Number(PRICING.monthlyPlanBonusMaxTier || 4);
}
function normalizeMonthlyTier(value) {
  const tier = Number(value);
  return Number.isInteger(tier) && tier >= 1 && tier <= 4 ? tier : null;
}
function commissionFor(amount, monthlyTier, custom) {
  const paid = Math.max(0, Number(amount) || 0);
  const sale = custom ? Math.max(PRICING.customBuildMinimum, paid) : paid;
  const base = round2(sale * PRICING.commissionRate);
  const bonus = qualifiesForMonthlyPlanBonus(monthlyTier) ? PRICING.monthlyPlanBonus : 0;
  return { amount: sale, base, bonus, total: round2(base + bonus) };
}
/* Sanity ceiling on a single sale. Not a business cap — custom work has no
 * cap — just a guard against a typo'd extra zero or a garbage number. */
const SALE_SANITY_MAX = 1_000_000;
/* Boolean("false") is true in JS — only accept an actual yes. */
const truthy = (v) => v === true || v === 1 || v === "true" || v === "1" || v === "yes";

/* Validate + recompute a deal. `existing` is the stored record when this is
 * an update; `who` is the token holder with `.role` attached.
 *   • business + amount required; custom floors at the minimum
 *   • the client's commission fields are ignored — always recomputed
 *   • non-owners: rep is always themselves, can't touch other reps' deals,
 *     can't mark anything paid (the owner does that when money lands)   */
function normalizeDeal(rec, who, existing) {
  const custom = rec.kind === "custom";
  const amountRaw = Number(rec.amount);
  const amount = Number.isFinite(amountRaw) ? round2(amountRaw) : 0;
  const business = str(rec.business, 200);
  if (!business) return { error: "business-required" };
  if (!(amount > 0)) return { error: "amount-required" };
  if (amount > SALE_SANITY_MAX) return { error: "amount-unreasonable" };
  if (custom && amount < PRICING.customBuildMinimum) return { error: `custom-minimum-${PRICING.customBuildMinimum}` };
  const isOwner = who?.role === "owner";
  if (existing && !isOwner && existing.rep !== who?.name) return { error: "not-your-deal", code: 403 };
  if (existing && !isOwner && existing.status === "paid") return { error: "paid-deals-are-owner-only", code: 403 };
  // The bonus is earned by a qualifying monthly plan, not by closing fast.
  // Ignore the old sameDay flag so legacy clients cannot trigger it.
  const monthlyTier = normalizeMonthlyTier(rec.monthlyTier);
  const c = commissionFor(amount, monthlyTier, custom);
  const now = new Date().toISOString();
  const pagesNum = Math.trunc(Number(rec.pages));
  const pages = custom ? undefined : pagesNum >= 1 && pagesNum <= 10 ? pagesNum : undefined;
  let status = existing?.status === "paid" ? "paid" : "pending";
  if (isOwner) status = rec.status === "paid" ? "paid" : "pending";
  return {
    deal: {
      id: str(rec.id, 64) || `D-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      leadCode: str(rec.leadCode, 32) || undefined,
      business,
      kind: custom ? "custom" : "template",
      pages,
      amount: c.amount,
      monthlyTier,
      commissionBase: c.base,
      commissionBonus: c.bonus,
      commissionTotal: c.total,
      rep: isOwner ? str(rec.rep, 80) || who.name : existing?.rep || who?.name || who?.user || "Staff",
      status,
      notes: str(rec.notes, 2000) || undefined,
      closedAt: validIso(rec.closedAt) || existing?.closedAt || now,
      createdAt: existing?.createdAt || validIso(rec.createdAt) || now,
    },
  };
}
/* token → { user, name, role } — role comes from staff.json, never the token */
function whoWithRole(req) {
  const who = checkToken(req);
  if (!who) return null;
  const acct = findUser(who.user);
  return { ...who, role: acct?.role || "staff", account: acct || null };
}

/* ── sales applications — gated intake (forge-mode-jobs → this site) ──
 * Every application from forge-mode-jobs gets a stamp code like FM-APP-X7K9Q2.
 * That code is the only key that opens /intake on this site.
 * Flow:
 *   1. Applicant fills form on forge-mode-jobs (jobs repo).
 *      - jobs JS POSTs to POST /api/applications OR the static form
 *        includes the stamp in the email and the redirect.
 *   2. Thanks/walkthrough pages on jobs site link to /intake?code=FM-APP-....
 *   3. This site verifies the code via GET /api/applications/verify?code=...
 *      and, if valid, unlocks the Sales Training download.
 *   No auth required to create or verify — the code itself is the key.
 *   Listing all applications is owner-only.
 */
const APP_CODE_RE = /^FM-APP-[A-Z0-9]{4,10}$/i;
const normalizeAppCode = (v) => String(v || "").trim().toUpperCase().replace(/\s+/g, "");
function genAppCode(existing) {
  const set = new Set((existing || []).map((a) => String(a.code || "").toUpperCase()));
  for (let tries = 0; tries < 20; tries++) {
    const rand = crypto.randomBytes(4).toString("hex").toUpperCase().slice(0, 6);
    const code = `FM-APP-${rand}`;
    if (!set.has(code)) return code;
  }
  return `FM-APP-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}
function normalizeApplication(rec, existing) {
  const name = str(rec.name || rec["Full Name"] || rec.fullName, 120);
  const email = str(rec.email || rec.Email, 200).toLowerCase();
  const phone = str(rec.phone || rec.Phone, 40);
  const availability = str(rec.availability || rec.Availability || rec.avail, 120);
  const why = str(rec.why || rec["Why This Job"] || rec.whyThisJob, 2000);
  const salesExperience = str(rec.salesExperience || rec["Sales Experience"], 40);
  let selfEval = rec.selfEvaluation || rec["Self-Evaluation"] || rec.selfEval || [];
  if (typeof selfEval === "string") selfEval = selfEval.split(/,\s*/);
  if (!Array.isArray(selfEval)) selfEval = [String(selfEval)];
  selfEval = selfEval.map((s) => str(s, 60)).filter(Boolean).slice(0, 10);
  if (!name) return { error: "name-required" };
  if (!email || !/[^@]+@[^@]+\.[^@]+/.test(email)) return { error: "email-required" };
  // code: use provided if it looks like ours and isn't taken, else mint one
  const all = existing || readJson("applications.json", []);
  let code = normalizeAppCode(rec.code || rec.applicationCode || rec.stamp);
  if (!APP_CODE_RE.test(code) || all.some((a) => String(a.code).toUpperCase() === code)) {
    code = genAppCode(all);
  }
  const now = new Date().toISOString();
  return {
    app: {
      id: str(rec.id, 64) || `APP-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
      code,
      name,
      email,
      phone: phone || undefined,
      salesExperience: salesExperience || undefined,
      selfEvaluation: selfEval.length ? selfEval : undefined,
      availability: availability || undefined,
      why: why || undefined,
      createdAt: validIso(rec.createdAt) || now,
      status: ["pending", "approved", "rejected", "onboarded"].includes(rec.status) ? rec.status : "approved",
      source: str(rec.source, 40) || "jobs-site",
      ip: str(rec.ip, 60) || undefined,
      trainingAccessedAt: validIso(rec.trainingAccessedAt) || undefined,
      notes: str(rec.notes, 2000) || undefined,
    },
  };
}
function findApplication(code) {
  const key = normalizeAppCode(code);
  if (!key) return null;
  const all = readJson("applications.json", []);
  return (Array.isArray(all) ? all : []).find((a) => String(a.code || "").toUpperCase() === key) || null;
}

{
  const existing = fs.existsSync(dataFile("codes.json")) ? readJson("codes.json", []) : [];
  if (!Array.isArray(existing) || existing.length === 0) {
    writeJson("codes.json", [
      { code: "WELCOME10", kind: "discount", value: 10, note: "Public welcome discount", createdAt: new Date().toISOString() },
      { code: "START-TONIGHT", kind: "discount", value: 15, note: "Owner special — 24h builds", createdAt: new Date().toISOString() },
      { code: "SENTINEL20", kind: "discount", value: 20, note: "Sentinel launch", createdAt: new Date().toISOString() },
    ]);
  }
}

/* ── portal account seeds — the demo tier logins (dossier §2) ───────
 * owner (D) exists already. Seed one trainee + one rep so every tier
 * of the portal is demoable before D approves a real applicant.
 * Fixed demo passwords, documented in README — change before launch. */
{
  const accounts = users();
  const seedOne = (user, name, role, pass, extra = {}) => {
    if (accounts.some((a) => a.user === user)) return;
    const salt = crypto.randomBytes(16).toString("hex");
    accounts.push({
      user, name, role, salt, hash: hashPassword(pass, salt),
      email: `${user}@forge-mode.test`,
      createdAt: new Date().toISOString(),
      approvedAt: new Date().toISOString(),
      ...extra,
    });
  };
  const before = accounts.length;
  seedOne("trainee", "Demo Trainee", "trainee", "first-week");
  seedOne("rep", "Demo Rep", "rep", "close-tonight", { promotedToRepAt: new Date().toISOString() });
  if (accounts.length !== before) saveUsers(accounts);
}

/* ── demo queue seed — first boot only, for the `rep` account, built
 * through the real pipeline path (offline engine, deterministic) so
 * the queue demos instantly in every state the rep can see.       */
void (async () => {
  try {
    const existing = readJson("targets.json", []);
    if (Array.isArray(existing) && existing.length > 0) return;
    if (!findUser("rep")) return;
    const mk = (entry, source) => newTarget("rep", entry, source);
    const seeds = [
      { t: mk({ businessName: "Coco's Barbershop", city: "Abbeville", industry: "barber", notes: "22 years in, Facebook page only, owner's son runs it", privatelyOwned: true, established: true, weakWebPresence: true }, "auto"), state: "ready" },
      { t: mk({ businessName: "Maw Maw's Plate Lunch", city: "Abbeville", industry: "diner", notes: "Google listing with a phone number and nothing else", privatelyOwned: true, established: true, weakWebPresence: true }, "auto"), state: "ready" },
      { t: mk({ businessName: "Boudreaux Auto Detail", city: "Kaplan", industry: "auto detail", notes: "posts before/afters in a Facebook group, books in comments", phone: "337-555-0147", owner: "Boudreaux", privatelyOwned: true, established: true, weakWebPresence: true }, "auto"), state: "downloaded" },
      { t: mk({ businessName: "Vidrine Motor Works", city: "New Iberia", industry: "auto repair", notes: "hand-written hours taped to the door, Facebook only, 18 years on the same block", phone: "337-555-0192", owner: "Vidrine", privatelyOwned: true, established: true, weakWebPresence: true }, "auto"), state: "ready" },
      { t: mk({ businessName: "Arnaud's Meat Market", city: "Church Point", industry: "butcher", notes: "phone number on a bass pro hat sign, no website, boucherie season rush", privatelyOwned: true, established: true, weakWebPresence: true }, "auto"), state: "ready" },
      { t: mk({ businessName: "Thibodeaux Family Dental", city: "Erath", industry: "dental", notes: "old site says under construction since 2009", privatelyOwned: true, established: true, weakWebPresence: true }, "auto"), state: "no_contact" },
      { t: mk({ businessName: "Guidroo's Lawn & Garden", city: "Maurice", industry: "lawn", notes: "trailer with a wrap, no web presence at all", privatelyOwned: true, established: true, weakWebPresence: true }, "auto"), state: "queued" },
    ];
    const now = Date.now();
    for (const { t, state } of seeds) {
      if (state === "queued") continue; // stays queued so "run the pipeline" has work on first boot
      const out = await buildTarget(t, { useModel: false });
      Object.assign(t, out);
      t.contactInfo = { owner: t.owner || "", phone: t.phone || "", email: t.email || "", address: t.address || "", verified: !!(t.phone || t.email) };
      t.builtAt = new Date(now - (state === "no_contact" ? 50 : 3) * 60 * 60 * 1000).toISOString();
      t.readyAt = t.builtAt;
      t.status = state === "downloaded" ? "downloaded" : "ready";
      if (state === "downloaded") t.downloadedAt = new Date(now - 2 * 60 * 60 * 1000).toISOString();
      if (state === "no_contact") {
        t.status = "no_contact";
        t.rolledAt = new Date(now - 26 * 60 * 60 * 1000).toISOString();
      }
    }
    writeJson("targets.json", seeds.map((s) => s.t));
    console.log(`[pipeline] seeded ${seeds.length} demo targets for 'rep'`);
  } catch (e) {
    console.error("[pipeline] seed skipped:", e?.message || e);
  }
})();

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,DELETE,OPTIONS",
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

/* ── provenance helpers (server copy, no deps) ───────────────────── */
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
function djb2(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = (h * 33) ^ str.charCodeAt(i);
  return (h >>> 0).toString(16).padStart(8, "0");
}
function fastHash(input) {
  return fnv1a(input) + djb2(input) + fnv1a(input.split("").reverse().join(""));
}
function extractManifest(html) {
  try {
    const m = html.match(/<script[^>]*id="forge-proof-manifest"[^>]*>([\s\S]*?)<\/script>/i);
    if (!m) return null;
    let raw = m[1].trim().replace(/\\u003c/g, "<").replace(/\\u003e/g, ">");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
function verifyManifest(html, manifest) {
  const man = manifest || extractManifest(html);
  if (!man) return { valid: false, chainValid: false, sectionsValid: 0, sectionsTotal: 0, errors: ["No provenance manifest found"], manifest: null };
  const errors = [];
  let chainValid = true;
  let sectionsValid = 0;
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
  }
  const valid = chainValid && errors.filter((e) => e.includes("Chain broken")).length === 0;
  return { valid, chainValid, sectionsValid: valid ? man.sections.length : sectionsValid, sectionsTotal: man.sections.length, errors, manifest: man };
}
function embedManifestInHtml(html, manifest) {
  const json = JSON.stringify(manifest).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
  const tag = `<script id="forge-proof-manifest" type="application/json" data-fp-version="${manifest.version}">${json}</script>`;
  const ledgerComment = `<!-- FORGE-PROOF:${manifest.chainRoot}:${manifest.siteId}:${manifest.version} -->`;
  let out = html;
  for (const sec of manifest.sections) {
    const idPattern = new RegExp(`(<section[^>]*id="sec-${sec.id}"[^>]*)(>)`, "i");
    if (idPattern.test(out)) out = out.replace(idPattern, `$1 data-fp-id="${sec.id}" data-fp-hash="${sec.hash}" data-fp-prev="${sec.prevHash}"$2`);
  }
  if (out.includes("</head>")) out = out.replace("</head>", `${tag}\n${ledgerComment}\n</head>`);
  else if (out.includes("<body>")) out = out.replace("<body>", `<body>\n${tag}\n${ledgerComment}\n`);
  else out = tag + "\n" + ledgerComment + "\n" + out;
  const meta = `<meta name="forge-proof" content="${manifest.siteId}:${manifest.chainRoot}" />`;
  if (out.includes("</head>")) out = out.replace("</head>", `${meta}\n</head>`);
  return out;
}

/* ── sentinel audit (server copy) ────────────────────────────────── */
function countMatches(html, re) {
  return (html.match(re) || []).length;
}
function extract(html, re) {
  const out = [];
  let m;
  while ((m = re.exec(html)) !== null) {
    out.push(m[1] || m[0]);
    if (out.length > 500) break;
  }
  return out;
}
function stripTags(s) {
  return s.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
function checkProvenance(html) {
  const result = verifyManifest(html);
  const status = result.valid ? "pass" : result.manifest ? "warn" : "fail";
  return { id: "provenance", label: "Provenance Ledger Integrity", severity: result.valid ? "low" : "high", status, score: result.valid ? 100 : result.manifest ? 60 : 0, evidence: result.valid ? [`Chain valid: ${result.sectionsValid}/${result.sectionsTotal}`, `Root: ${result.manifest?.chainRoot.slice(0, 16)}`] : result.errors.slice(0, 5), fixHint: result.valid ? "Ledger intact" : "Re-chain manifest", autoFixable: true, meta: { verify: result } };
}
function checkLinks(html) {
  const hrefs = extract(html, /<a[^>]+href=["']([^"']+)["']/gi);
  let fails = 0, warns = 0;
  const evidence = [];
  const bad = [/^javascript:/i, /^#$/, /^$/, /^\s*$/];
  for (const h of hrefs) if (bad.some((p) => p.test(h))) { fails++; evidence.push(`Empty/JS link: "${h.slice(0, 40)}"`); }
  const empty = countMatches(html, /<a[^>]*>\s*<\/a>/gi);
  if (empty > 0) { warns++; evidence.push(`${empty} empty anchor(s)`); }
  const blanks = countMatches(html, /target=["']_blank["']/gi);
  const rels = countMatches(html, /rel=["'][^"']*noopener[^"']*["']/gi);
  if (blanks > rels) { warns++; evidence.push(`${blanks - rels} _blank missing rel=noopener`); }
  evidence.unshift(`Found ${hrefs.length} links`);
  let status = "pass", score = 100;
  if (fails > 0) { status = "fail"; score = Math.max(0, 100 - fails * 20); }
  else if (warns > 0) { status = "warn"; score = Math.max(60, 100 - warns * 10); }
  return { id: "links", label: "Link Integrity & Safety", severity: fails > 0 ? "high" : warns > 0 ? "medium" : "low", status, score, evidence: evidence.slice(0, 8), fixHint: fails > 0 ? "Remove empty JS links" : "Add rel=noopener", autoFixable: true, meta: { total: hrefs.length, fails, warns } };
}
function checkImages(html) {
  const imgs = extract(html, /<img[^>]+src=["']([^"']+)["'][^>]*>/gi);
  const alts = extract(html, /<img[^>]+alt=["']([^"']*)["']/gi);
  const evidence = [];
  let fails = 0, warns = 0;
  const imgTags = (html.match(/<img[^>]*>/gi) || []).length;
  const withAlt = (html.match(/<img[^>]*alt=/gi) || []).length;
  const missingAlt = imgTags - withAlt;
  if (missingAlt > 0) { warns++; evidence.push(`${missingAlt} missing alt`); }
  const emptyAlt = alts.filter((a) => a.trim().length === 0).length;
  if (emptyAlt > 0) { warns++; evidence.push(`${emptyAlt} empty alt`); }
  const broken = imgs.filter((s) => s.includes("undefined") || s.trim() === "").length;
  if (broken > 0) { fails++; evidence.push(`${broken} broken src`); }
  evidence.unshift(`${imgs.length} images, ${withAlt}/${imgTags} have alt`);
  let status = "pass", score = 100;
  if (fails > 0) { status = "fail"; score = 50; } else if (warns > 0) { status = "warn"; score = 75; }
  return { id: "images", label: "Image Integrity & Accessibility", severity: fails > 0 ? "high" : warns > 0 ? "medium" : "low", status, score, evidence, fixHint: missingAlt > 0 ? "Generate alt from captions" : "Images OK", autoFixable: true, meta: { total: imgs.length, missingAlt, broken } };
}
function checkA11y(html) {
  const evidence = [];
  let fails = 0, warns = 0;
  const h1Count = countMatches(html, /<h1[^>]*>/gi);
  if (h1Count === 0) { fails++; evidence.push("No H1"); } else if (h1Count > 1) { warns++; evidence.push(`${h1Count} H1s — should be 1`); }
  const headings = extract(html, /<(h[1-6])[^>]*>/gi).map((h) => parseInt(h[1], 10));
  for (let i = 1; i < headings.length; i++) if (headings[i] - headings[i - 1] > 1) { warns++; evidence.push(`Heading jump H${headings[i - 1]}→H${headings[i]}`); break; }
  const inputs = countMatches(html, /<input[^>]*>/gi);
  const labels = countMatches(html, /<label[^>]*>/gi);
  if (inputs > 0 && labels === 0) { warns++; evidence.push(`${inputs} inputs no label`); }
  const emptyBtn = countMatches(html, /<button[^>]*>\s*<\/button>/gi);
  if (emptyBtn > 0) { fails++; evidence.push(`${emptyBtn} empty buttons`); }
  evidence.unshift(`H1=${h1Count}, headings=${headings.length}, inputs=${inputs}`);
  let status = "pass", score = 100;
  if (fails > 0) { status = "fail"; score = 60; } else if (warns > 0) { status = "warn"; score = 80; }
  return { id: "a11y", label: "Accessibility Heuristics", severity: fails > 0 ? "high" : warns > 0 ? "medium" : "low", status, score, evidence: evidence.slice(0, 6), fixHint: fails > 0 ? "Fix H1 and buttons" : "Fix heading order", autoFixable: true, meta: { h1Count } };
}
function checkSEO(html) {
  const evidence = [];
  let fails = 0, warns = 0;
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]) : "";
  if (!title) { fails++; evidence.push("Missing <title>"); } else if (title.length < 20) { warns++; evidence.push(`Title short (${title.length})`); } else if (title.length > 65) { warns++; evidence.push(`Title long (${title.length})`); } else evidence.push(`Title OK (${title.length})`);
  const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) || html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']description["']/i);
  const desc = descMatch ? descMatch[1] : "";
  if (!desc) { warns++; evidence.push("Missing meta description"); } else evidence.push(`Meta desc OK (${desc.length})`);
  const hasViewport = /<meta[^>]*name=["']viewport["']/i.test(html);
  if (!hasViewport) { fails++; evidence.push("Missing viewport meta"); }
  const hasOg = /<meta[^>]*property=["']og:/i.test(html);
  if (!hasOg) { warns++; evidence.push("No OG tags"); }
  let status = "pass", score = 100;
  if (fails > 0) { status = "fail"; score = 50; } else if (warns > 0) { status = "warn"; score = 75; }
  return { id: "seo", label: "SEO & Social Baseline", severity: fails > 0 ? "high" : "medium", status, score, evidence, fixHint: !title ? "Add title" : !desc ? "Add meta desc" : "Add OG", autoFixable: true, meta: { titleLen: title.length, descLen: desc.length, hasViewport, hasOg } };
}
function checkContact(html) {
  const evidence = [];
  let warns = 0;
  const phones = html.match(/\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g) || [];
  const emails = html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  if (phones.length === 0) { warns++; evidence.push("No phone"); } else evidence.push(`Phone: ${phones[0]}`);
  if (emails.length === 0) { warns++; evidence.push("No email"); } else evidence.push(`Email: ${emails[0]}`);
  const hasAddr = /\d+\s+[A-Za-z]+\s+(Street|St|Avenue|Ave|Road|Rd)/i.test(html) || /Abbeville|Louisiana|LA/i.test(html);
  if (!hasAddr) { warns++; evidence.push("No address"); }
  let status = warns > 1 ? "warn" : warns > 0 ? "warn" : "pass";
  let score = warns > 1 ? 70 : warns > 0 ? 85 : 100;
  return { id: "contact", label: "Contact Consistency", severity: warns > 1 ? "medium" : "low", status, score, evidence, fixHint: "Ensure phone/email/address", autoFixable: false, meta: { phones: phones.length, emails: emails.length, hasAddr } };
}
function checkPerf(html) {
  const evidence = [];
  let warns = 0;
  const sizeKb = Math.round(Buffer.byteLength(html, "utf8") / 1024);
  const domNodes = countMatches(html, /<[^/!][^>]*>/g);
  const imgCount = countMatches(html, /<img/gi);
  evidence.push(`Size ${sizeKb}KB, nodes ${domNodes}, imgs ${imgCount}`);
  if (sizeKb > 300) { warns++; evidence.push(`Large HTML ${sizeKb}KB`); }
  if (domNodes > 1500) { warns++; evidence.push(`High DOM ${domNodes}`); }
  if (imgCount > 25) { warns++; evidence.push(`Many images ${imgCount}`); }
  let status = warns > 1 ? "warn" : "pass";
  let score = warns > 1 ? 70 : warns > 0 ? 85 : 100;
  return { id: "perf", label: "Performance Budget", severity: warns > 1 ? "medium" : "low", status, score, evidence, fixHint: "Reduce DOM, lazy-load", autoFixable: false, meta: { sizeKb, domNodes, imgCount } };
}
function checkSecurity(html) {
  const evidence = [];
  let fails = 0, warns = 0;
  const httpLinks = (html.match(/href=["']http:\/\//gi) || []).length;
  if (httpLinks > 0) { warns++; evidence.push(`${httpLinks} http:// links`); }
  const formHttp = countMatches(html, /<form[^>]*action=["']http:\/\//gi);
  if (formHttp > 0) { fails++; evidence.push(`${formHttp} form http`); }
  if (/<script[^>]*src=["']http:\/\//i.test(html)) { fails++; evidence.push("Insecure script http"); }
  let status = "pass", score = 100;
  if (fails > 0) { status = "fail"; score = 40; } else if (warns > 0) { status = "warn"; score = 80; }
  return { id: "security", label: "Security Headers & Mixed Content", severity: fails > 0 ? "critical" : warns > 0 ? "medium" : "low", status, score, evidence: evidence.length ? evidence : ["No mixed content"], fixHint: fails > 0 ? "Upgrade http to https" : "Security OK", autoFixable: true, meta: { httpLinks, formHttp } };
}
function checkIntent(html, manifest) {
  if (!manifest) return { id: "intent", label: "Semantic Intent Drift", severity: "medium", status: "warn", score: 60, evidence: ["No manifest — cannot verify intent"], fixHint: "Generate manifest", autoFixable: false };
  const evidence = [];
  let warns = 0;
  const text = stripTags(html).toLowerCase();
  const biz = manifest.intent.businessName.toLowerCase();
  if (!text.includes(biz.split(" ")[0].toLowerCase())) { warns++; evidence.push(`Business name "${manifest.intent.businessName}" not prominent`); }
  if (manifest.intent.tagline && !text.includes(manifest.intent.tagline.toLowerCase().split(" ").slice(0, 3).join(" "))) { warns++; evidence.push(`Tagline drift: "${manifest.intent.tagline.slice(0, 40)}"`); }
  const cards = countMatches(html, /class="card"/gi);
  if (cards < manifest.intent.servicesCount * 0.5) { warns++; evidence.push(`Services drift: expected ${manifest.intent.servicesCount}, found ${cards}`); }
  evidence.unshift(`Intent: ${manifest.intent.businessName} — ${manifest.intent.industry}`);
  let status = warns > 1 ? "warn" : warns > 0 ? "warn" : "pass";
  let score = warns > 1 ? 65 : warns > 0 ? 85 : 100;
  return { id: "intent", label: "Semantic Intent Drift", severity: warns > 1 ? "high" : "low", status, score, evidence: evidence.length ? evidence : ["Intent preserved"], fixHint: warns > 0 ? "Restore name/tagline" : "Intent intact", autoFixable: false, meta: { warns } };
}
function runAudit(html, opts = {}) {
  const start = Date.now();
  const capped = html.length > 2_000_000 ? html.slice(0, 2_000_000) : html;
  const rawManifest = opts.manifest || extractManifest(capped) || null;
  const checks = [
    checkProvenance(capped),
    checkLinks(capped),
    checkImages(capped),
    checkA11y(capped),
    checkSEO(capped),
    checkContact(capped),
    checkPerf(capped),
    checkSecurity(capped),
    checkIntent(capped, rawManifest),
  ];
  const provCheck = checks.find((c) => c.id === "provenance");
  const manifest = provCheck?.meta?.verify?.manifest || rawManifest || null;
  const manifestValid = provCheck?.meta?.verify?.valid || false;
  const totalScore = Math.round(checks.reduce((s, c) => s + c.score, 0) / checks.length);
  const passed = checks.filter((c) => c.status === "pass").length;
  const warnings = checks.filter((c) => c.status === "warn").length;
  const failures = checks.filter((c) => c.status === "fail").length;
  let summary = "";
  if (failures > 0) summary = `${failures} critical issue(s) — site needs healing`;
  else if (warnings > 2) summary = `${warnings} warnings — tune up recommended`;
  else if (totalScore >= 90) summary = "Site integrity excellent — provenance intact";
  else summary = "Site healthy with minor improvements";
  return { siteId: opts.siteId || manifest?.siteId, url: opts.url, scannedAt: new Date().toISOString(), score: totalScore, passed, warnings, failures, checks, manifest, manifestValid, durationMs: Date.now() - start, summary };
}
function healSite(html, report, opts = {}) {
  let out = html;
  const fixes = [];
  let manifest = report.manifest;
  const findCheck = (id) => report.checks.find((c) => c.id === id);
  const secCheck = findCheck("security");
  if (secCheck && secCheck.status !== "pass") {
    const before = out;
    out = out.replace(/<a([^>]*?)target=(["'])_blank\2([^>]*?)>/gi, (match, pre, q, post) => {
      if (/rel=/.test(match)) {
        if (!/noopener/.test(match)) return match.replace(/rel=(["'])([^"']*)\1/i, (_m, qq, val) => `rel=${qq}${val} noopener${qq}`);
        return match;
      }
      return `<a${pre}target=${q}_blank${q} rel="noopener noreferrer"${post}>`;
    });
    if (out !== before) fixes.push({ checkId: "security", what: "Added rel=noopener" });
    const before2 = out;
    out = out.replace(/href=(["'])http:\/\/([^"']+)\1/gi, (m, qq, rest) => {
      if (rest.includes("localhost") || rest.includes("127.0.0.1")) return m;
      return `href=${qq}https://${rest}${qq}`;
    });
    if (out !== before2) fixes.push({ checkId: "security", what: "Upgraded http to https" });
  }
  const linkCheck = findCheck("links");
  if (linkCheck && linkCheck.status !== "pass") {
    const before = out;
    out = out.replace(/href=(["'])javascript:[^"']*\1/gi, 'href="#"');
    out = out.replace(/<a([^>]*?)>\s*<\/a>/gi, (m) => m.includes("aria-label") ? m : m.replace("<a", '<a aria-label="Link"'));
    if (out !== before) fixes.push({ checkId: "links", what: "Sanitized JS links" });
  }
  const imgCheck = findCheck("images");
  if (imgCheck) {
    const before = out;
    out = out.replace(/<img([^>]*?)>/gi, (match) => {
      if (/alt=/.test(match)) return match;
      const srcMatch = match.match(/src=["']([^"']+)["']/i);
      const src = srcMatch ? srcMatch[1] : "image";
      const altText = src.split("/").pop()?.replace(/[-_]/g, " ").replace(/\.\w+$/, "") || "Site image";
      return match.replace("<img", `<img alt="${altText.slice(0, 80)}"`);
    });
    out = out.replace(/src=["'](undefined|null|)\s*["']/gi, `src="${opts.themeFallbackImage || "/images/brand-studio.jpg"}"`);
    if (out !== before) {
      fixes.push({ checkId: "images", what: "Added alt and fixed src" });
      if (manifest) {
        const now = new Date().toISOString();
        manifest = { ...manifest, images: manifest.images.map((img) => ({ ...img, hash: fastHash(img.src + "|" + img.alt), verifiedAt: now })), heals: [...manifest.heals, { at: now, reason: "Image heal", prevHash: manifest.chainRoot, newHash: fastHash(out.slice(0, 2000)) }] };
      }
    }
  }
  const a11yCheck = findCheck("a11y");
  if (a11yCheck) {
    const h1Matches = [...out.matchAll(/<h1[^>]*>[\s\S]*?<\/h1>/gi)];
    if (h1Matches.length > 1) {
      let count = 0;
      out = out.replace(/<h1([^>]*)>([\s\S]*?)<\/h1>/gi, (m, attrs, inner) => { count++; if (count === 1) return m; return `<h2${attrs}>${inner}</h2>`; });
      fixes.push({ checkId: "a11y", what: `Fixed ${h1Matches.length - 1} extra H1` });
    }
  }
  const seoCheck = findCheck("seo");
  if (seoCheck) {
    let changed = false;
    if (!/<meta[^>]*name=["']viewport["']/i.test(out)) { out = out.replace("</head>", `<meta name="viewport" content="width=device-width, initial-scale=1">\n</head>`); changed = true; }
    if (!/<title[^>]*>[\s\S]*?<\/title>/i.test(out) && manifest) { out = out.replace("</head>", `<title>${manifest.intent.businessName} — ${manifest.intent.industry}</title>\n</head>`); changed = true; }
    if (!/<meta[^>]*name=["']description["']/i.test(out) && manifest) { out = out.replace("</head>", `<meta name="description" content="${manifest.intent.tagline.slice(0, 150)}">\n</head>`); changed = true; }
    if (changed) fixes.push({ checkId: "seo", what: "Injected SEO meta" });
  }
  const provCheck = findCheck("provenance");
  if (provCheck && provCheck.status !== "pass" && manifest) {
    const before = out;
    out = out.replace(/<script[^>]*id="forge-proof-manifest"[^>]*>[\s\S]*?<\/script>/i, "");
    out = out.replace(/<!-- FORGE-PROOF:.*?-->/g, "");
    out = out.replace(/<meta name="forge-proof"[^>]*>/i, "");
    out = embedManifestInHtml(out, manifest);
    if (out !== before) fixes.push({ checkId: "provenance", what: "Re-embedded manifest" });
  }
  if (manifest && fixes.length > 0 && !out.includes('id="forge-proof-manifest"')) out = embedManifestInHtml(out, manifest);
  return { patchedHtml: out, newManifest: manifest, fixesApplied: fixes, unchanged: fixes.length === 0 };
}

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
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".webp": "image/webp", ".pdf": "application/pdf", ".txt": "text/plain", ".zip": "application/zip" };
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
  // Training PDFs download instead of opening in a tab — some in-app
  // browsers (Gmail, Instagram, …) refuse to save a PDF that renders
  // inline, so force an attachment so the user actually gets the file.
  let headers = { "content-type": MIME[path.extname(file)] || "application/octet-stream" };
  if (/^\/training\/[^/]+\.pdf$/i.test(urlPath)) {
    headers = { ...headers, "content-disposition": `attachment; filename="${path.basename(file)}"` };
  }
  res.writeHead(200, headers);
  res.end(fs.readFileSync(file));
}

/* ── autonomous sentinel loop ─────────────────────────────────────── */
let sentinelInterval = null;
function startSentinelLoop() {
  if (sentinelInterval) clearInterval(sentinelInterval);
  const intervalMs = Number(process.env.SENTINEL_INTERVAL_MS || 60000); // 60s demo, set 3600000 for prod
  console.log(`[sentinel] autonomous loop every ${intervalMs}ms`);
  sentinelInterval = setInterval(async () => {
    try {
      const orders = readJson("orders.json", []);
      if (!orders.length) return;
      const history = readJson("sentinel.json", []);
      // Scan last 5 orders that have form data
      for (const order of orders.slice(0, 5)) {
        if (!order.form?.customerName && !order.form?.businessName) continue;
        // Simulate HTML snapshot if not stored
        const fakeHtml = `<html><head><title>${order.form.customerName || order.templateName}</title></head><body><h1>${order.form.customerName || "Site"}</h1><p>${order.form.words || ""}</p></body></html>`;
        const report = runAudit(fakeHtml, { siteId: order.id });
        history.unshift({ at: new Date().toISOString(), siteId: order.id, score: report.score, failures: report.failures, warnings: report.warnings, summary: report.summary });
        if (history.length > 200) history.pop();
      }
      writeJson("sentinel.json", history);
      console.log(`[sentinel] scanned ${Math.min(5, orders.length)} sites, history ${history.length}`);
    } catch (e) {
      console.error("[sentinel] loop error", e);
    }
  }, intervalMs);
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
        sentinel: true,
        pricing: PRICING,
      });
    }

    /* public: the pay structure, so anyone can sanity-check the numbers */
    if (p === "/api/pricing" && req.method === "GET") return send(res, 200, PRICING);

    /* ── Sales applications — public create + verify, owner list ── */
    if (p === "/api/applications" && req.method === "POST") {
      const rec = await body(req);
      // allow CORS from forge-mode-jobs static site; no token needed to apply
      const existing = readJson("applications.json", []);
      const n = normalizeApplication(rec || {}, existing);
      if (n.error) return send(res, 400, { ok: false, error: n.error });
      // de-dupe by email within last 10 min — return existing code instead of minting duplicates
      const recent = (Array.isArray(existing) ? existing : []).find(
        (a) => String(a.email || "").toLowerCase() === String(n.app.email || "").toLowerCase() && Date.now() - new Date(a.createdAt).getTime() < 10 * 60 * 1000
      );
      if (recent && !rec.code) {
        return send(res, 200, { ok: true, code: recent.code, application: recent, deduped: true });
      }
      const all = Array.isArray(existing) ? existing : [];
      all.unshift(n.app);
      if (all.length > 2000) all.splice(2000);
      writeJson("applications.json", all);
      return send(res, 200, { ok: true, code: n.app.code, application: { code: n.app.code, name: n.app.name, email: n.app.email, createdAt: n.app.createdAt, status: n.app.status } });
    }
    if ((p === "/api/applications/verify" || p === "/api/intake/verify") && (req.method === "GET" || req.method === "POST")) {
      let code = "";
      if (req.method === "GET") code = String(url.searchParams.get("code") || url.searchParams.get("key") || url.searchParams.get("stamp") || "").trim();
      else {
        const b = await body(req);
        code = String(b.code || b.key || b.stamp || "").trim();
      }
      if (!code) return send(res, 400, { ok: false, error: "code-required" });
      const hit = findApplication(code);
      if (!hit) return send(res, 200, { ok: true, valid: false, code: normalizeAppCode(code) });
      // count as accessed for analytics, but don't change status
      return send(res, 200, {
        ok: true,
        valid: true,
        code: hit.code,
        application: { code: hit.code, name: hit.name, email: hit.email, createdAt: hit.createdAt, status: hit.status },
      });
    }
    if (p === "/api/applications" && req.method === "GET") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (who.role !== "owner") return send(res, 403, { error: "owner-only" });
      const all = readJson("applications.json", []);
      return send(res, 200, Array.isArray(all) ? all : []);
    }
    if (p === "/api/training/access" && req.method === "POST") {
      const rec = await body(req);
      const code = normalizeAppCode(rec.code || rec.key || rec.stamp);
      if (!code) return send(res, 400, { ok: false, error: "code-required" });
      const hit = findApplication(code);
      if (!hit) return send(res, 200, { ok: false, error: "invalid-code" });
      const all = readJson("applications.json", []);
      const idx = all.findIndex((a) => String(a.code).toUpperCase() === code);
      if (idx >= 0) {
        all[idx].trainingAccessedAt = new Date().toISOString();
        all[idx].trainingAccessCount = Number(all[idx].trainingAccessCount || 0) + 1;
        writeJson("applications.json", all);
      }
      return send(res, 200, { ok: true, code: hit.code });
    }
    if (p === "/api/training/manifest" && req.method === "GET") {
      const code = normalizeAppCode(String(url.searchParams.get("code") || ""));
      if (!code) return send(res, 400, { ok: false, error: "code-required" });
      const hit = findApplication(code);
      if (!hit) return send(res, 200, { ok: false, valid: false, error: "invalid-code" });
      return send(res, 200, {
        ok: true,
        valid: true,
        code: hit.code,
        name: hit.name,
        training: {
          title: "Forge Mode Sales Training Program",
          version: "1.0",
          modules: 6,
          downloads: [
            { id: "playbook", label: "Sales Training Guide (PDF)", href: "/training/Forge-Mode-Sales-Training-Guide.pdf", kind: "pdf" },
            { id: "cheatsheet", label: "Call Scripts & Objection Cheatsheet", href: "/training/Sales-Scripts-Cheatsheet.pdf", kind: "pdf" },
            { id: "checklist", label: "Daily Checklist & Pipeline Sheet", href: "/training/Daily-Checklist.pdf", kind: "pdf" },
          ],
        },
      });
    }

    /* ── training portal (dossier §5, §5a) — login-gated ───────────
     * /api/training/* above (manifest/access) is the PUBLIC stamped
     * intake for applicants; everything below is the 60-day portal
     * behind a trainee/rep/admin key.                               */
    if (p === "/api/training/state" && req.method === "GET") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      const acct = checkTrainingGate(who.account); // day-60 calendar trigger
      const mods = sortedModules();
      const progress = progressFor(who.user);
      const done = new Set(progress.map((r) => r.moduleId));
      return send(res, 200, {
        modules: mods,
        progress,
        user: publicUser(acct),
        counts: { total: mods.length, done: [...done].filter((id) => mods.some((m) => m.id === id)).length },
        trainingDays: TRAINING_DAYS,
      });
    }
    if (p === "/api/training/progress" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      const rec = await body(req);
      const mod = sortedModules().find((m) => m.id === String(rec.moduleId || ""));
      if (!mod) return send(res, 404, { ok: false, error: "no-such-module" });
      const note = str(rec.note, 2000);
      if (mod.requiresNote && !note) return send(res, 400, { ok: false, error: "this-module-needs-a-checkin-note" });
      setProgress(who.user, mod.id, note);
      const acct = checkTrainingGate(who.account);
      return send(res, 200, { ok: true, gateOpened: !!(acct && acct.trainingCompletedAt && !who.account?.trainingCompletedAt) });
    }
    if (p.startsWith("/api/training/progress/") && req.method === "DELETE") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      const moduleId = decodeURIComponent(p.slice("/api/training/progress/".length));
      const removed = clearProgress(who.user, moduleId);
      return send(res, 200, { ok: removed });
    }

    /* training content — D edits the modules (dossier §2 admin powers) */
    if (p === "/api/training/modules" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const rec = await body(req);
      const title = str(rec.title, 160);
      const content = str(rec.content, 20000);
      if (!title || !content) return send(res, 400, { ok: false, error: "title-and-content-required" });
      const rows = readJson("training_modules.json", []);
      const list = Array.isArray(rows) ? rows : [];
      const id = str(rec.id, 40) || `m-${crypto.randomBytes(3).toString("hex")}`;
      const mod = {
        id,
        dayNumber: Math.max(1, Math.trunc(Number(rec.dayNumber)) || 1),
        phase: ["foundation", "field", "capstone"].includes(rec.phase) ? rec.phase : "field",
        order: Math.trunc(Number(rec.order)) || list.length + 1,
        requiresNote: truthy(rec.requiresNote),
        title,
        summary: str(rec.summary, 240),
        content,
      };
      const i = list.findIndex((m) => m.id === id);
      if (i >= 0) list[i] = mod;
      else list.push(mod);
      writeJson("training_modules.json", list);
      return send(res, 200, { ok: true, module: mod });
    }
    if (p.startsWith("/api/training/modules/") && req.method === "DELETE") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const id = decodeURIComponent(p.slice("/api/training/modules/".length));
      const rows = readJson("training_modules.json", []);
      writeJson("training_modules.json", (Array.isArray(rows) ? rows : []).filter((m) => m.id !== id));
      const prog = readJson("training_progress.json", []);
      writeJson("training_progress.json", (Array.isArray(prog) ? prog : []).filter((r) => r.moduleId !== id));
      return send(res, 200, { ok: true });
    }

    /* §5a — the end-of-training call + the gift site */
    if (p === "/api/training/schedule-call" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      const acct = who.account;
      if (!acct || !acct.trainingCompletedAt) return send(res, 400, { ok: false, error: "finish-training-first" });
      const rec = await body(req);
      const at = validIso(rec.at);
      if (!at) return send(res, 400, { ok: false, error: "pick-a-time" });
      const accounts = users();
      const hit = accounts.find((a) => a.user === acct.user);
      hit.callScheduledAt = at;
      hit.callNote = str(rec.note, 500);
      saveUsers(accounts);
      return send(res, 200, { ok: true, user: publicUser(hit) });
    }

    /* the call decision — the actual promotion trigger (dossier §5a).
     * D clicks Approve or Do Not Approve in the admin view. Nothing
     * else flips role to rep.                                        */
    if (p === "/api/team/call-decision" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const rec = await body(req);
      const target = findUser(rec.user);
      if (!target) return send(res, 404, { ok: false, error: "no-such-user" });
      if (!target.trainingCompletedAt) return send(res, 400, { ok: false, error: "training-not-complete" });
      const approve = truthy(rec.approve);
      const accounts = users();
      const hit = accounts.find((a) => a.user === target.user);
      const note = str(rec.note, 1000);
      if (approve) {
        hit.role = "rep";
        hit.promotedToRepAt = new Date().toISOString();
        hit.notApprovedAt = null;
        hit.callNote = note || hit.callNote;
      } else {
        hit.notApprovedAt = new Date().toISOString();
        hit.callNote = note || hit.callNote;
      }
      saveUsers(accounts);
      return send(res, 200, { ok: true, user: publicUser(hit) });
    }

    if (p === "/api/training/gift" && req.method === "GET") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      return send(res, 200, { gift: giftFor(who.user) });
    }
    if (p === "/api/training/gift" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      const acct = who.account;
      if (!acct || !acct.trainingCompletedAt) return send(res, 400, { ok: false, error: "finish-training-first" });
      const rec = await body(req);
      const name = str(rec.businessOrProjectName, 160);
      if (!name) return send(res, 400, { ok: false, error: "name-required" });
      const existing = giftFor(who.user);
      if (existing && existing.builtAt) return send(res, 400, { ok: false, error: "already-built" });
      const gift = {
        id: existing?.id || uid("G"),
        userId: who.user,
        businessOrProjectName: name,
        industry: str(rec.industry, 80),
        notes: str(rec.notes, 2000),
        specSiteUrl: "",
        builtAt: null,
        editorAccessGranted: false,
        requestedAt: existing?.requestedAt || new Date().toISOString(),
      };
      // same intake as a target, minus the research step — built immediately
      // so it exists to hand over on the call, not as a promise.
      const built = await buildSpecSite({
        id: `gift-${who.user}`,
        businessName: name,
        city: "",
        industry: gift.industry,
        notes: gift.notes,
        words: gift.notes,
      });
      gift.specSiteUrl = built.url;
      gift.builtAt = new Date().toISOString();
      gift.editorAccessGranted = true;
      saveGift(gift);
      return send(res, 200, { ok: true, gift });
    }
    if (p === "/api/training/gift/rebuild" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const rec = await body(req);
      const gift = gifts().find((g) => g.userId === str(rec.user, 60));
      if (!gift) return send(res, 404, { ok: false, error: "no-gift-request" });
      const built = await buildSpecSite({
        id: `gift-${gift.userId}`,
        businessName: gift.businessOrProjectName,
        city: "",
        industry: gift.industry,
        notes: gift.notes,
        words: gift.notes,
      });
      gift.specSiteUrl = built.url;
      gift.builtAt = new Date().toISOString();
      gift.editorAccessGranted = true;
      saveGift(gift);
      return send(res, 200, { ok: true, gift });
    }

    /* admin board — every trainee's progress, calls and gifts at a glance */
    if (p === "/api/training/board" && req.method === "GET") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const mods = sortedModules();
      const sales = readJson("sales.json", []);
      const rows = users()
        .filter((a) => a.role === "trainee" || a.role === "rep")
        .map((a) => ({
          ...publicUser(a),
          progressCount: progressFor(a.user).length,
          moduleCount: mods.length,
          salesCount: (Array.isArray(sales) ? sales : []).filter((s) => s.repId === a.user).length,
          gift: giftFor(a.user),
        }))
        .sort((x, y) => (y.createdAt || "").localeCompare(x.createdAt || ""));
      return send(res, 200, rows);
    }

    /* deals — closed sales with rep commission (token-protected) */
    if (p === "/api/deals" || p.startsWith("/api/deals/")) {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      const stored = readJson("deals.json", []);
      const deals = Array.isArray(stored) ? stored : [];
      if (p === "/api/deals" && req.method === "GET") return send(res, 200, deals);
      if (p === "/api/deals" && req.method === "POST") {
        const rec = await body(req);
        const i = rec && rec.id ? deals.findIndex((x) => x.id === String(rec.id)) : -1;
        const n = normalizeDeal(rec || {}, who, i >= 0 ? deals[i] : undefined);
        if (n.error) return send(res, n.code || 400, { ok: false, error: n.error, pricing: PRICING });
        if (i >= 0) deals[i] = n.deal;
        else deals.unshift(n.deal);
        writeJson("deals.json", deals);
        return send(res, 200, { ok: true, deal: n.deal });
      }
      if (p.startsWith("/api/deals/") && req.method === "DELETE") {
        let id = "";
        try {
          id = decodeURIComponent(p.slice("/api/deals/".length));
        } catch {
          return send(res, 400, { ok: false, error: "bad-id" });
        }
        const hit = deals.find((x) => x.id === id);
        if (!hit) return send(res, 404, { ok: false, error: "not-found" });
        if (who.role !== "owner" && hit.rep !== who.name) return send(res, 403, { ok: false, error: "not-your-deal" });
        if (who.role !== "owner" && hit.status === "paid") return send(res, 403, { ok: false, error: "paid-deals-are-owner-only" });
        writeJson("deals.json", deals.filter((x) => x.id !== id));
        return send(res, 200, { ok: true, removed: 1 });
      }
      return send(res, 405, { error: "method-not-allowed" });
    }

    if (p === "/api/generate" && req.method === "POST") {
      const payload = await body(req);
      const out = await generateWithLocalModel(payload);
      if (!out) return send(res, 200, { content: null, engine: "offline", error: "local-model-unreachable" });
      return send(res, 200, out);
    }

    /* ── Sentinel endpoints ─────────────────────────────────────── */
    if (p === "/api/sentinel/scan" && req.method === "POST") {
      const payload = await body(req);
      let html = payload.html || "";
      const urlToFetch = payload.url;
      if (!html && urlToFetch) {
        try {
          const r = await fetch(urlToFetch, { signal: AbortSignal.timeout(8000), headers: { "user-agent": "ForgeSentinel/1.0" } });
          html = await r.text();
          html = html.slice(0, 2_000_000);
        } catch (e) {
          return send(res, 200, { error: `fetch-failed: ${String(e.message || e)}`, report: null });
        }
      }
      if (!html || typeof html !== "string" || html.length < 10) {
        return send(res, 400, { error: "html-required" });
      }
      const report = runAudit(html, { url: urlToFetch, siteId: payload.siteId, manifest: payload.manifest || null });
      // Save to history
      try {
        const history = readJson("sentinel.json", []);
        history.unshift({ at: new Date().toISOString(), siteId: report.siteId || payload.siteId || "anonymous", url: urlToFetch || null, score: report.score, failures: report.failures, warnings: report.warnings, summary: report.summary, report });
        if (history.length > 200) history.splice(200);
        writeJson("sentinel.json", history);
      } catch {}
      return send(res, 200, { report, manifest: report.manifest });
    }

    if (p === "/api/sentinel/heal" && req.method === "POST") {
      const payload = await body(req);
      const html = payload.html;
      const report = payload.report;
      if (!html || !report) return send(res, 400, { error: "html-and-report-required" });
      const result = healSite(html, report, { themeFallbackImage: "/images/brand-studio.jpg" });
      return send(res, 200, result);
    }

    if (p === "/api/sentinel/history" && req.method === "GET") {
      const history = readJson("sentinel.json", []);
      // Public but truncated if no auth
      const who = checkToken(req);
      if (!who) {
        const publicHist = history.slice(0, 20).map((h) => ({ at: h.at, siteId: h.siteId, score: h.score, failures: h.failures, warnings: h.warnings, summary: h.summary }));
        return send(res, 200, publicHist);
      }
      return send(res, 200, history);
    }

    if (p === "/api/sentinel/stats" && req.method === "GET") {
      const history = readJson("sentinel.json", []);
      const avgScore = history.length ? Math.round(history.reduce((s, h) => s + (h.score || 0), 0) / history.length) : 0;
      const totalScans = history.length;
      const failing = history.filter((h) => (h.failures || 0) > 0).length;
      return send(res, 200, { totalScans, avgScore, failing, healthy: totalScans - failing, lastScan: history[0]?.at || null });
    }

    if (p === "/api/sentinel/autoscan" && req.method === "POST") {
      const orders = readJson("orders.json", []);
      const history = readJson("sentinel.json", []);
      let scanned = 0;
      for (const order of orders.slice(0, 10)) {
        const fakeHtml = `<html><head><title>${order.form?.customerName || order.templateName}</title><meta name="description" content="${order.form?.words || ""}"></head><body><h1>${order.form?.customerName || "Site"}</h1><p>${order.form?.words || ""}</p><a href="http://example.com" target="_blank">link</a><img src="${order.templateId ? "/images/ind-" + order.templateId + ".jpg" : "/images/brand-studio.jpg"}"></body></html>`;
        const report = runAudit(fakeHtml, { siteId: order.id });
        history.unshift({ at: new Date().toISOString(), siteId: order.id, score: report.score, failures: report.failures, warnings: report.warnings, summary: report.summary, report });
        scanned++;
      }
      if (history.length > 200) history.splice(200);
      writeJson("sentinel.json", history);
      return send(res, 200, { scanned, totalHistory: history.length });
    }

    if (p === "/api/leads/submit" && req.method === "POST") {
      const data = await body(req);
      const name = String(data?.name || "").trim().slice(0, 100);
      const phone = String(data?.phone || "").trim().slice(0, 50);
      const email = String(data?.email || "").trim().slice(0, 100);
      const message = String(data?.message || "").trim().slice(0, 2000);
      const site = String(data?.site || "").trim().slice(0, 100);
      if (!name || (!phone && !email)) {
        return send(res, 400, { error: "Name and contact info required" });
      }
      const leads = readJson("leads.json", []);
      const leadRec = {
        id: `LD-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
        code: `WEB-${crypto.randomBytes(2).toString("hex").toUpperCase()}`,
        business: site || name,
        city: "",
        industry: "inquiry",
        privatelyOwned: true,
        established5yr: false,
        weakWebPresence: false,
        notes: `From: ${name} | Phone: ${phone} | Email: ${email} | Note: ${message}`,
        stage: "researched",
        owner: "website",
        createdAt: new Date().toISOString(),
      };
      leads.unshift(leadRec);
      if (leads.length > 500) leads.splice(500);
      writeJson("leads.json", leads);
      return send(res, 200, { ok: true, id: leadRec.id });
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
        buildAmount: Number(o.buildAmount) || 0,
        /* the Feature Closet choice — what the customer actually asked for.
         * Normalised to {id,name,price,includedIn} so a bad payload can
         * never smuggle an arbitrary object into the order desk. */
        features: Array.isArray(o.features)
          ? o.features
              .filter((f) => f && typeof f.id === "string")
              .slice(0, 200)
              .map((f) => ({
                id: String(f.id).slice(0, 64),
                name: String(f.name || f.id).slice(0, 120),
                price: Number(f.price) || 0,
                includedIn: String(f.includedIn || "").slice(0, 60),
              }))
          : [],
        nextStep: typeof o.nextStep === "string" ? o.nextStep.slice(0, 300) : undefined,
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
      const acct = findUser(user);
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
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      return send(res, 200, { ok: true, user: who.user, name: who.name, role: who.role, email: who.account?.email || "" });
    }

    /* ── targets — the rep queue (dossier §4) ─────────────────────
     * Reps see only what the dossier lets them see: ready rows show
     * the business name + spec site and nothing else. Contact info
     * and pitch notes leave the server only through the packet
     * download, which is the rep's commitment moment.            */
    if (p === "/api/targets" && req.method === "GET") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (tierOf(who.role) < 1) return send(res, 403, { error: "login-required" });
      const repParam = str(url.searchParams.get("rep"), 60);
      const admin = isAdmin(who.role);
      const rep = admin ? repParam || undefined : who.user; // admins can open any rep's queue; trainees see their own practice targets
      const list = readJson("targets.json", []);
      const rows = (Array.isArray(list) ? list : [])
        .filter((t) => (rep ? t.repId === rep : true))
        .map((t) => queueView(t, { admin }))
        .filter(Boolean)
        .sort((a, b) => (b.readyAt || b.requestedAt || "").localeCompare(a.readyAt || a.requestedAt || ""));
      return send(res, 200, rows);
    }
    if (p === "/api/targets" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isRepOrAbove(who.role)) return send(res, 403, { error: "rep-only" });
      const rec = await body(req);
      const source = rec.source === "self_sourced" ? "self_sourced" : "auto";
      const entries = Array.isArray(rec.entries) ? rec.entries.slice(0, 30) : [];
      const clean = entries
        .map((e) => ({ ...e, businessName: str(e?.businessName, 160) }))
        .filter((e) => e.businessName);
      if (!clean.length) return send(res, 400, { ok: false, error: "add-at-least-one-business" });
      const repId = isAdmin(who.role) && rec.rep ? str(rec.rep, 60) : who.user;
      const list = readJson("targets.json", []);
      const out = Array.isArray(list) ? list : [];
      const rows = clean.map((e) => newTarget(repId, e, source));
      out.push(...rows);
      writeJson("targets.json", out);
      return send(res, 200, { ok: true, queued: rows.length, source });
    }
    if (p.startsWith("/api/targets/") && p.endsWith("/packet") && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (tierOf(who.role) < 1) return send(res, 403, { error: "login-required" });
      const id = decodeURIComponent(p.slice("/api/targets/".length, -"/packet".length));
      const list = readJson("targets.json", []);
      const arr = Array.isArray(list) ? list : [];
      const t = arr.find((x) => x.id === id);
      if (!t) return send(res, 404, { ok: false, error: "no-such-target" });
      if (!isAdmin(who.role) && t.repId !== who.user) return send(res, 403, { ok: false, error: "not-your-target" });
      if (!["ready", "downloaded", "sold", "declined"].includes(t.status)) {
        return send(res, 400, { ok: false, error: `not-ready-${t.status}` });
      }
      // the commitment moment — first pull writes downloaded_at and flips status
      if (t.status === "ready") {
        t.status = "downloaded";
        t.downloadedAt = new Date().toISOString();
        writeJson("targets.json", arr);
      }
      return send(res, 200, { ok: true, target: queueView(t, { admin: true }) });
    }
    if (p.startsWith("/api/targets/") && p.endsWith("/outcome") && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (tierOf(who.role) < 1) return send(res, 403, { error: "login-required" });
      const id = decodeURIComponent(p.slice("/api/targets/".length, -"/outcome".length));
      const rec = await body(req);
      const list = readJson("targets.json", []);
      const arr = Array.isArray(list) ? list : [];
      const t = arr.find((x) => x.id === id);
      if (!t) return send(res, 404, { ok: false, error: "no-such-target" });
      if (!isAdmin(who.role) && t.repId !== who.user) return send(res, 403, { ok: false, error: "not-your-target" });
      if (t.status !== "downloaded") return send(res, 400, { ok: false, error: "download-the-packet-first" });
      if (rec.outcome !== "declined") return send(res, 400, { ok: false, error: "sold-happens-by-logging-the-sale" });
      t.status = "declined";
      t.outcomeLoggedAt = new Date().toISOString();
      t.outcomeNote = str(rec.note, 500);
      writeJson("targets.json", arr);
      return send(res, 200, { ok: true, target: queueView(t, { admin: true }) });
    }

    /* ── the overnight pipeline ──────────────────────────────────── */
    if (p === "/api/pipeline/run" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const run = await runPipeline({ trigger: "manual" });
      return send(res, 200, { ok: true, ...run });
    }
    if (p === "/api/pipeline/status" && req.method === "GET") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      return send(res, 200, pipelineStatus());
    }

    /* ── sales against targets (dossier §4: the sold outcome) ──────
     * Creating the sale row IS the sold flag. The server recomputes
     * the commission from pricing.json — the client's math is never
     * trusted. Trainees may log sales too (field practice); a paid
     * sale opens their training gate (Round 4 wires the payout).   */
    if (p === "/api/sales" && req.method === "GET") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (tierOf(who.role) < 1) return send(res, 403, { error: "login-required" });
      const repParam = str(url.searchParams.get("rep"), 60);
      const rep = isAdmin(who.role) ? repParam || undefined : who.user;
      const list = readJson("sales.json", []);
      const rows = (Array.isArray(list) ? list : [])
        .filter((s) => (rep ? s.repId === rep : true))
        .sort((a, b) => (b.closedAt || "").localeCompare(a.closedAt || ""));
      return send(res, 200, rows);
    }
    if (p === "/api/sales" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (tierOf(who.role) < 1) return send(res, 403, { error: "login-required" });
      const rec = await body(req);
      const list = readJson("targets.json", []);
      const arr = Array.isArray(list) ? list : [];
      const t = arr.find((x) => x.id === str(rec.targetId, 40));
      if (!t) return send(res, 404, { ok: false, error: "no-such-target" });
      // trainees may only close their own field-practice targets (dossier §5);
      // reps close their own; admins close for anyone
      if (!isAdmin(who.role) && t.repId !== who.user) return send(res, 403, { ok: false, error: "not-your-target" });
      if (!["ready", "downloaded"].includes(t.status)) return send(res, 400, { ok: false, error: "target-already-" + t.status });
      const amountRaw = Number(rec.amount);
      const amount = Number.isFinite(amountRaw) ? round2(amountRaw) : 0;
      const custom = rec.kind === "custom";
      if (!(amount > 0)) return send(res, 400, { ok: false, error: "amount-required" });
      if (amount > SALE_SANITY_MAX) return send(res, 400, { ok: false, error: "amount-unreasonable" });
      if (custom && amount < PRICING.customBuildMinimum) return send(res, 400, { ok: false, error: `custom-minimum-${PRICING.customBuildMinimum}` });
      // A close only gets the $50 when it includes monthly tier 3 or 4.
      // Timing and the legacy sameDay flag are deliberately ignored.
      const monthlyTier = normalizeMonthlyTier(rec.monthlyTier);
      const c = commissionFor(amount, monthlyTier, custom);
      const now = new Date().toISOString();
      const sale = {
        id: uid("S"),
        repId: t.repId,
        targetId: t.id,
        business: t.businessName,
        amount: c.amount,
        kind: custom ? "custom" : "template",
        pages: custom ? null : Math.trunc(Number(rec.pages)) || null,
        monthlyTier,
        commissionBase: c.base,
        commissionBonus: c.bonus,
        commissionTotal: c.total,
        closedAt: now,
        paidAt: null,
        notes: str(rec.notes, 1000),
      };
      const sales = readJson("sales.json", []);
      (Array.isArray(sales) ? sales : []).unshift(sale);
      writeJson("sales.json", sales);
      // the sale row flips the target — dossier §4, automatic
      t.status = "sold";
      t.outcomeLoggedAt = now;
      t.outcomeNote = `sold — ${sale.id}`;
      writeJson("targets.json", arr);
      return send(res, 200, { ok: true, sale });
    }

    /* ── sales payout wiring (dossier §10 Round 4) ──────────────────
     * D flips a sale to paid when the money lands. A paid sale is
     * also the "first verified sale" that opens a trainee's gate.  */
    if (p.startsWith("/api/sales/") && p.endsWith("/paid") && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const id = decodeURIComponent(p.slice("/api/sales/".length, -"/paid".length));
      const sales = readJson("sales.json", []);
      const arr = Array.isArray(sales) ? sales : [];
      const sale = arr.find((s) => s.id === id);
      if (!sale) return send(res, 404, { ok: false, error: "no-such-sale" });
      if (!sale.paidAt) {
        sale.paidAt = new Date().toISOString();
        writeJson("sales.json", arr);
      }
      checkTrainingGate(sale.repId); // first verified sale opens the gate
      return send(res, 200, { ok: true, sale });
    }

    /* ── additions — the upsell pipeline (dossier §6) ───────────────
     * Same engine as the base sale: catalog prices auto-fill
     * (page $75 / feature $150, 25% to the rep), custom goes to
     * `quoted` until D or the rep prices it — no floor, no cap.
     * Payment collects before building starts (payment_status=paid
     * gates build_status=building), and shipping triggers the
     * commission payout the same day.                            */
    const ADDITION_TYPES = ["page", "feature", "custom"];
    const additionCommission = (price) => round2(Math.max(0, Number(price) || 0) * PRICING.commissionRate);
    const catalogPriceFor = (type) =>
      type === "page" ? PRICING.additionPagePrice : type === "feature" ? PRICING.additionFeaturePrice : null;

    if (p === "/api/additions" && req.method === "GET") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isRepOrAbove(who.role)) return send(res, 403, { error: "rep-only" });
      const repParam = str(url.searchParams.get("rep"), 60);
      const rep = isAdmin(who.role) ? repParam || undefined : who.user;
      const list = readJson("additions.json", []);
      const rows = (Array.isArray(list) ? list : [])
        .filter((a) => (rep ? a.repId === rep : true))
        .sort((a, b) => (b.requestedAt || "").localeCompare(a.requestedAt || ""));
      return send(res, 200, rows);
    }
    if (p === "/api/additions" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isRepOrAbove(who.role)) return send(res, 403, { error: "rep-only" });
      const rec = await body(req);
      const type = ADDITION_TYPES.includes(rec.type) ? rec.type : null;
      const description = str(rec.description, 2000);
      if (!type) return send(res, 400, { ok: false, error: "pick-a-type" });
      if (!description) return send(res, 400, { ok: false, error: "describe-the-work" });
      const sales = readJson("sales.json", []);
      const sale = Array.isArray(sales) ? sales.find((s) => s.id === str(rec.saleId, 40)) : null;
      if (rec.saleId && !sale) return send(res, 404, { ok: false, error: "no-such-sale" });
      if (sale && !isAdmin(who.role) && sale.repId !== who.user) return send(res, 403, { ok: false, error: "not-your-sale" });
      const now = new Date().toISOString();
      const price = catalogPriceFor(type); // custom → null until quoted
      const addition = {
        id: uid("A"),
        repId: sale?.repId || who.user,
        saleId: sale?.id || null,
        business: sale?.business || str(rec.business, 160) || "—",
        type,
        description,
        price,
        commission: price == null ? null : additionCommission(price),
        paymentStatus: "pending",
        buildStatus: "quoted",
        requestedAt: now,
        paidAt: null,
        shippedAt: null,
        notes: str(rec.notes, 1000),
      };
      const list = readJson("additions.json", []);
      (Array.isArray(list) ? list : []).unshift(addition);
      writeJson("additions.json", list);
      return send(res, 200, { ok: true, addition });
    }
    if (p.startsWith("/api/additions/") && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const id = decodeURIComponent(p.slice("/api/additions/".length));
      const rec = await body(req);
      const list = readJson("additions.json", []);
      const arr = Array.isArray(list) ? list : [];
      const a = arr.find((x) => x.id === id);
      if (!a) return send(res, 404, { ok: false, error: "no-such-request" });
      // pricing override — D's call on custom quotes (no floor, no cap)
      if (rec.price != null) {
        const price = round2(Number(rec.price));
        if (!(price > 0) || price > SALE_SANITY_MAX) return send(res, 400, { ok: false, error: "price-unreasonable" });
        a.price = price;
        a.commission = additionCommission(price);
      }
      if (rec.paymentStatus === "paid" && a.paymentStatus !== "paid") {
        a.paymentStatus = "paid";
        a.paidAt = new Date().toISOString();
      } else if (rec.paymentStatus === "pending") {
        a.paymentStatus = "pending";
        a.paidAt = null;
      }
      if (rec.buildStatus) {
        if (!["quoted", "building", "shipped"].includes(rec.buildStatus)) return send(res, 400, { ok: false, error: "bad-build-status" });
        // payment gates the build — no pay, no build (dossier §6)
        if (rec.buildStatus === "building" && a.paymentStatus !== "paid") return send(res, 400, { ok: false, error: "collect-payment-first" });
        if (rec.buildStatus === "shipped" && a.paymentStatus !== "paid") return send(res, 400, { ok: false, error: "collect-payment-first" });
        a.buildStatus = rec.buildStatus;
        if (rec.buildStatus === "shipped") a.shippedAt = new Date().toISOString(); // payout triggers same day
      }
      if (rec.notes != null) a.notes = str(rec.notes, 1000);
      writeJson("additions.json", arr);
      return send(res, 200, { ok: true, addition: a });
    }
    if (p.startsWith("/api/additions/") && req.method === "DELETE") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isRepOrAbove(who.role)) return send(res, 403, { error: "rep-only" });
      const id = decodeURIComponent(p.slice("/api/additions/".length));
      const list = readJson("additions.json", []);
      const arr = Array.isArray(list) ? list : [];
      const a = arr.find((x) => x.id === id);
      if (!a) return send(res, 404, { ok: false, error: "no-such-request" });
      if (!isAdmin(who.role) && a.repId !== who.user) return send(res, 403, { ok: false, error: "not-yours" });
      if (a.paymentStatus === "paid" || a.buildStatus !== "quoted") return send(res, 400, { ok: false, error: "already-in-motion" });
      writeJson("additions.json", arr.filter((x) => x.id !== id));
      return send(res, 200, { ok: true });
    }

    /* ── commissions — one ledger per rep (dossier §2, §7) ──────────
     * Base sales + paid additions, pending vs paid, computed from the
     * same pricing.json the whole shop runs on.                   */
    if (p === "/api/commissions" && req.method === "GET") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isRepOrAbove(who.role)) return send(res, 403, { error: "rep-only" });
      const repParam = str(url.searchParams.get("rep"), 60);
      const sales = Array.isArray(readJson("sales.json", [])) ? readJson("sales.json", []) : [];
      const additions = Array.isArray(readJson("additions.json", [])) ? readJson("additions.json", []) : [];
      const reps = isAdmin(who.role)
        ? (repParam ? [repParam] : [...new Set([...sales.map((s) => s.repId), ...additions.map((a) => a.repId)])].filter(Boolean))
        : [who.user];
      const out = reps.map((rep) => {
        const mySales = sales.filter((s) => s.repId === rep).sort((a, b) => (b.closedAt || "").localeCompare(a.closedAt || ""));
        const myAdditions = additions.filter((a) => a.repId === rep).sort((a, b) => (b.requestedAt || "").localeCompare(a.requestedAt || ""));
        const sum = (xs, k) => round2(xs.reduce((s, x) => s + (Number(x[k]) || 0), 0));
        const shippedAdditions = myAdditions.filter((a) => a.buildStatus === "shipped");
        return {
          rep,
          sales: mySales,
          additions: myAdditions,
          totals: {
            salesVolume: sum(mySales, "amount"),
            salesCommission: sum(mySales, "commissionTotal"),
            paidCommission: round2(
              sum(mySales.filter((s) => s.paidAt), "commissionTotal") +
                sum(shippedAdditions, "commission")
            ),
            pendingCommission: round2(
              sum(mySales.filter((s) => !s.paidAt), "commissionTotal") +
                sum(myAdditions.filter((a) => a.buildStatus !== "shipped" && a.commission != null), "commission")
            ),
            additionsCommission: sum(myAdditions.filter((a) => a.commission != null), "commission"),
          },
        };
      });
      return send(res, 200, out);
    }

    /* ── team stats — the private capacity signal (dossier §4) ─────
     * no_contact is D's private count of how much of a rep's daily
     * queue actually gets worked. Not a strike, never rep-facing.  */
    if (p === "/api/team/stats" && req.method === "GET") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const targets = readJson("targets.json", []);
      const tArr = Array.isArray(targets) ? targets : [];
      const sales = readJson("sales.json", []);
      const sArr = Array.isArray(sales) ? sales : [];
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const rows = users()
        .filter((a) => a.role === "rep" || a.role === "trainee")
        .map((a) => {
          const mine = tArr.filter((t) => t.repId === a.user);
          const recent = mine.filter((t) => t.readyAt && new Date(t.readyAt).getTime() >= weekAgo);
          const sold = recent.filter((t) => t.status === "sold").length;
          const declined = recent.filter((t) => t.status === "declined").length;
          const noContact = recent.filter((t) => t.status === "no_contact").length;
          const decided = sold + declined;
          const mySales = sArr.filter((s) => s.repId === a.user);
          return {
            user: a.user,
            targetsToday: mine.filter((t) => t.readyAt && new Date(t.readyAt).getTime() >= startOfDay.getTime()).length,
            ready: mine.filter((t) => t.status === "ready").length,
            downloaded: mine.filter((t) => t.status === "downloaded").length,
            sold,
            declined,
            noContact,
            engagement: decided + noContact > 0 ? Math.round((decided / (decided + noContact)) * 100) : null,
            salesVolume: round2(mySales.reduce((s, x) => s + (Number(x.amount) || 0), 0)),
            commissionTotal: round2(mySales.reduce((s, x) => s + (Number(x.commissionTotal) || 0), 0)),
          };
        });
      return send(res, 200, rows);
    }

    /* ── team — the key system (dossier §2, §8). Owner-only.
     * Approve-by-hand flow: D reviews the stamped application in the
     * Intake tab, creates the Trainee account here (one action), and
     * sends the credentials himself — no email service is wired, the
     * UI shows them once for copy/paste. No account exists for anyone
     * D doesn't approve.                                               */
    if (p === "/api/team" && req.method === "GET") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const accounts = users()
        .filter((a) => ["trainee", "rep", "owner", "staff"].includes(a.role))
        .map((a) => publicUser(a))
        .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
      return send(res, 200, accounts);
    }
    if (p === "/api/team" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const rec = await body(req);
      const user = str(rec.user, 40).toLowerCase().replace(/[^a-z0-9._-]/g, "");
      const name = str(rec.name, 120);
      const role = ["trainee", "rep", "owner", "staff"].includes(rec.role) ? rec.role : "trainee";
      const email = str(rec.email, 200).toLowerCase();
      const pass = String(rec.pass || "");
      if (!user || user.length < 3) return send(res, 400, { ok: false, error: "username-3-plus-chars" });
      if (!name) return send(res, 400, { ok: false, error: "name-required" });
      if (pass.length < 8) return send(res, 400, { ok: false, error: "password-8-plus-chars" });
      const accounts = users();
      if (accounts.some((a) => a.user === user)) return send(res, 400, { ok: false, error: "username-taken" });
      const applicationCode = str(rec.applicationCode, 32).toUpperCase() || null;
      const salt = crypto.randomBytes(16).toString("hex");
      const now = new Date().toISOString();
      accounts.push({
        user, name, role, email, salt, hash: hashPassword(pass, salt),
        createdAt: now,
        approvedAt: now,
        promotedToRepAt: role === "rep" ? now : null,
        applicationCode,
      });
      saveUsers(accounts);
      // link back to the stamped application, if it exists
      if (applicationCode) {
        const all = readJson("applications.json", []);
        const idx = Array.isArray(all) ? all.findIndex((a) => String(a.code).toUpperCase() === applicationCode) : -1;
        if (idx >= 0) {
          all[idx].status = "onboarded";
          all[idx].accountUser = user;
          writeJson("applications.json", all);
        }
      }
      return send(res, 200, { ok: true, account: publicUser(findUser(user)), credentials: { user, pass } });
    }
    if (p === "/api/team/role" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const rec = await body(req);
      const target = findUser(rec.user);
      if (!target) return send(res, 404, { ok: false, error: "no-such-user" });
      const role = ["trainee", "rep", "owner", "staff"].includes(rec.role) ? rec.role : null;
      if (!role) return send(res, 400, { ok: false, error: "bad-role" });
      if (target.user === who.user && role !== "owner") return send(res, 400, { ok: false, error: "cannot-demote-self" });
      const accounts = users();
      const acct = accounts.find((a) => a.user === target.user);
      acct.role = role;
      if (role === "rep" && !acct.promotedToRepAt) acct.promotedToRepAt = new Date().toISOString();
      if (role !== "rep") acct.promotedToRepAt = null;
      saveUsers(accounts);
      return send(res, 200, { ok: true, account: publicUser(acct) });
    }

    /* owner-only: list staff accounts (no password hashes, ever) */
    if (p === "/api/staff" && req.method === "GET") {
      const who = checkToken(req);
      if (!who) return send(res, 401, { error: "auth" });
      const me = findUser(who.user);
      if (!me || !isAdmin(me.role)) return send(res, 403, { error: "owner-only" });
      return send(res, 200, users().map((a) => ({ user: a.user, name: a.name, role: a.role || "staff" })));
    }

    /* change password: anyone for themselves (current required),
     * owner may also reset another account by username. */
    if (p === "/api/change-password" && req.method === "POST") {
      const who = checkToken(req);
      if (!who) return send(res, 401, { error: "auth" });
      const rec = await body(req);
      const next = String(rec.next || "");
      if (next.length < 8) return send(res, 200, { ok: false, error: "New password needs at least 8 characters." });
      const accounts = users();
      const me = accounts.find((a) => a.user === who.user);
      if (!me) return send(res, 200, { ok: false, error: "Account not found." });
      let target = me;
      const otherUser = String(rec.user || "").trim().toLowerCase();
      if (otherUser && otherUser !== who.user) {
        if (!isAdmin(me.role)) return send(res, 200, { ok: false, error: "Only the owner can reset other accounts." });
        const found = accounts.find((a) => a.user === otherUser);
        if (!found) return send(res, 200, { ok: false, error: `No account named “${otherUser}”.` });
        target = found;
      } else {
        const test = hashPassword(rec.current ?? "", me.salt);
        if (!safeEqual(test, me.hash)) return send(res, 200, { ok: false, error: "Current password didn't match." });
      }
      target.salt = crypto.randomBytes(16).toString("hex");
      target.hash = hashPassword(next, target.salt);
      saveUsers(accounts);
      return send(res, 200, { ok: true });
    }

    if (p === "/api/codes/validate" && req.method === "GET") {
      const code = String(url.searchParams.get("code") || "").trim();
      if (!code) return send(res, 200, null);
      const all = readJson("codes.json", []);
      const hit = (all || []).find((c) => String(c.code || "").toLowerCase() === code.toLowerCase() && c.kind === "discount");
      return send(res, 200, hit || null);
    }

    /* ── customer self-service lookup ──────────────────────────────────
     * A paying customer has no login, so this is how they see their own
     * order. It is deliberately narrow: you need the order id AND a detail
     * that was captured on the order itself. Guessing an id alone returns
     * nothing, and the response is trimmed to what that customer is
     * entitled to see — never the staff list, never other orders. */
    if (p === "/api/orders/lookup" && req.method === "GET") {
      const id = String(url.searchParams.get("id") || "").trim().toLowerCase();
      const who = String(url.searchParams.get("email") || url.searchParams.get("phone") || "").trim().toLowerCase();
      if (!id || !who) return send(res, 400, { error: "id-and-contact-required" });
      const all = readJson("orders.json", []) || [];
      const norm = (v) => String(v || "").replace(/[^\d+]/g, "").slice(-10);
      const hit = all.find((o) => {
        if (String(o.id || "").toLowerCase() !== id) return false;
        const form = o.form || {};
        const email = String(form.email || "").toLowerCase();
        const phone = String(form.phone || "");
        return (
          (email && email === who) ||
          (phone && who && (phone.toLowerCase() === who || (norm(phone) && norm(phone) === norm(who))))
        );
      });
      if (!hit) return send(res, 404, { error: "no-match" });
      return send(res, 200, {
        id: hit.id,
        status: hit.status,
        plan: hit.plan,
        pages: hit.pages,
        templateName: hit.templateName,
        amount: hit.amount,
        buildAmount: hit.buildAmount,
        features: Array.isArray(hit.features) ? hit.features : [],
        createdAt: hit.createdAt,
        nextStep: hit.nextStep,
        businessName: (hit.form || {}).businessName || "",
        customerName: (hit.form || {}).customerName || "",
        chainRoot: hit.chainRoot,
        manifestId: hit.manifestId,
      });
    }

    /* authenticated collections */
    const coll = { "/api/orders": "orders.json", "/api/leads": "leads.json", "/api/codes": "codes.json", "/api/sentinel/history-full": "sentinel.json" }[p];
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

    /* spec sites — public, self-contained files. A rep texts this link
     * to the business owner on the call; the prospect sees the site,
     * never the portal.                                               */
    if (p.startsWith("/specs/") && req.method === "GET") {
      const file = path.normalize(decodeURIComponent(p.slice("/specs/".length))).replace(/^([/\\])+/, "");
      const full = path.join(SPEC_SITES_DIR, file);
      if (full.startsWith(SPEC_SITES_DIR) && fs.existsSync(full) && fs.statSync(full).isFile()) {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
        return res.end(fs.readFileSync(full));
      }
      res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
      return res.end("<!doctype html><meta charset=utf-8><body style='font-family:sans-serif;text-align:center;padding:4rem'><h1>404 — no such spec site</h1><p>If the price is right, we start tonight.</p>");
    }

    if (p.startsWith("/api/")) return send(res, 404, { error: "nope" });
    return serveStatic(req, res, url.pathname);
  } catch (e) {
    return send(res, 500, { error: String(e?.message || e) });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`forge api on :${PORT} — sentinel enabled`);
  startSentinelLoop();
  startPipelineScheduler();
});
