/* Forge Mode API server — zero dependencies, Node >= 20.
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
import https from "node:https";
import { lookup as dnsLookup } from "node:dns/promises";
import { isIP } from "node:net";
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
  getFeed, getIntel, fileResearchRequest, researchStatus, clearResearchCache,
  researchConfigured, requestsConfigured, normalizeResearchBatch,
} from "./research.mjs";
import {
  ASSISTANT_DISCLOSURE, CONSENT_VERSION, assistantReply, captureAssistantLead, copilotDrafts,
} from "./salesBots.mjs";
import {
  runPipeline, startPipelineScheduler, pipelineStatus, newTarget, buildTarget, queueView, scheduleAutoBuild, AUTO_BUILD_ENABLED,
} from "./pipeline.mjs";
import {
  configureNotifier, notifierConfigured, notifierStatus, notifyApplication, sendTestNotification, notifyAssistantLead,
  notifySentinelAlert,
} from "./notify.mjs";
import { createSentinel, SENTINEL_DATA_FILES, SENTINEL_TIERS } from "./sentinelMonitor.mjs";
import { loadEnvFile } from "./envfile.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");

/* .env loader — shared with the operator scripts so both read settings alike */
loadEnvFile(process.env);

const PORT = Number(process.env.PORT || 8787);
const DEFAULT_SECRET = "forge-dev-secret-change-me";
const configuredSecret = process.env.FM_SERVER_SECRET || "";
if (process.env.NODE_ENV === "production" && (configuredSecret.length < 32 || configuredSecret === DEFAULT_SECRET)) {
  console.error("[security] Set FM_SERVER_SECRET to at least 32 random characters before running the API in production.");
  process.exit(1);
}
const SECRET = configuredSecret || DEFAULT_SECRET;
for (const f of ["orders.json", "leads.json", "deals.json", "sentinel.json", "applications.json", ...SENTINEL_DATA_FILES])
  if (!fs.existsSync(dataFile(f))) writeJson(f, []);
/* Demo seeds are opt-in only (FM_SEED_DEMO=1) for local demos and
   tests. Fresh installs — including the owner's home-hosted copy —
   start with an empty intake and queue; no fake people, no fake
   businesses. (Owner request, 2026-12-29: take the demo stuff off.) */
const SEED_DEMO = process.env.FM_SEED_DEMO === "1";
{
  const storedApplications = readJson("applications.json", []);
  if (Array.isArray(storedApplications) && process.env.NODE_ENV === "production") {
    const withoutDemoStamp = storedApplications.filter((application) =>
      !(String(application.code || "").toUpperCase() === "FM-APP-DEMO01" &&
        String(application.email || "").toLowerCase() === "demo@forge-mode.test" &&
        application.source === "seed")
    );
    if (withoutDemoStamp.length !== storedApplications.length) writeJson("applications.json", withoutDemoStamp);
  } else if (Array.isArray(storedApplications) && storedApplications.length === 0 && SEED_DEMO) {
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
        why: "Local development seed only.",
        createdAt: new Date().toISOString(),
        status: "pending",
        source: "seed",
      },
    ]);
  }
}

/* ── rep pay + custom pricing — same file the site reads ─────────────
 *   src/config/pricing.json is the single source of truth:
 *   customBuildMinimum 500 · commissionRate 0.25.
 *   The $50 tier 3/4 bonus values are retained for future planning only;
 *   no tiered monthly product is offered and new client-supplied tiers are ignored.
 *   monthlyTiers (below) mirrors the owner-published /doing-now tier prices for
 *   display consistency only — no server-side tier enrollment or pay rule reads them.
 * The server re-runs the math on every deal it stores so a tampered
 * client can't book a below-floor custom job or pay itself a bigger cut. */
const PRICING = (() => {
  const fallback = {
    customBuildMinimum: 500, commissionRate: 0.25, teamCommissionRate: 0.45, monthlyPlanBonus: 50,
    monthlyPlanBonusMinTier: 3, monthlyPlanBonusMaxTier: 4,
    additionPagePrice: 75, additionFeaturePrice: 150,
    pagePricing: { "1": 149, "2": 149, "3": 249, "4": 329, "5": 399, "6": 469, "7": 539, "8": 609, "9": 679, "10": 749 },
    membershipPrice: 49, featureAddonPrice: 150, featureCustomFloor: 500,
    monthlyTiers: { member: 49, builder: 110, partner: 175, founder: 245 },
    featurePrices: {
      "social-share": 0, "seo-basics": 0, "mobile": 0,
      map: 0, testimonials: 0, gallery: 0, faq: 0,
    },
    sentinelTiers: {
      watch: { price: 29, sites: 1 },
      autoheal: { price: 79, sites: 1 },
      agency: { price: 199, sites: 20 },
    },
  };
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
function commissionFor(amount, monthlyTier, custom) {
  const paid = Math.max(0, Number(amount) || 0);
  const sale = custom ? Math.max(PRICING.customBuildMinimum, paid) : paid;
  const base = round2(sale * PRICING.commissionRate);
  const bonus = qualifiesForMonthlyPlanBonus(monthlyTier) ? PRICING.monthlyPlanBonus : 0;
  return { amount: sale, base, bonus, total: round2(base + bonus) };
}
function teamCommissionFor(amount) {
  const paid = Math.max(0, Number(amount) || 0);
  const rate = Math.min(1, Math.max(0, Number(PRICING.teamCommissionRate) || 0));
  const each = round2(paid * rate / 2);
  // Commission is rounded to cents per rep; the recorded pool equals both
  // posted shares, so the ledger never promises an unallocated penny.
  return { pool: round2(each * 2), each };
}
/* Reverse a sale's commission. The sale stays on the books for audit, but
 * zeroed commission drops it from every pending and payable total. If the
 * commission was already paid out, the amount is recorded as a clawback the
 * owner must recover from the rep. */
function reverseSale(sale, { kind, reference, note, by, now }) {
  const clawback = sale.paidAt ? round2(Number(sale.commissionPool ?? sale.commissionTotal) || 0) : 0;
  sale.commissionBeforeReversal = sale.commissionTotal;
  sale.reversedAt = now;
  sale.reversedKind = kind;
  sale.reversalReference = reference || null;
  sale.reversalNote = str(note, 300);
  sale.reversedBy = str(by, 80);
  sale.clawbackAmount = clawback;
  sale.commissionTotal = 0;
  sale.commissionBase = 0;
  sale.commissionBonus = 0;
  sale.commissionPool = 0;
  if (sale.coCommissionTotal != null) sale.coCommissionTotal = 0;
  return sale;
}
/* API sanity ceiling: sales and custom additions over $1,000,000 are rejected.
 * Larger quotes require an alternate, owner-approved handling path. */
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
  if (!["template", "custom"].includes(rec.kind)) return { error: "invalid-deal-kind" };
  const custom = rec.kind === "custom";
  const rawAmount = Number(rec.amount);
  const amount = Number.isFinite(rawAmount) ? round2(rawAmount) : 0;
  const business = str(rec.business, 200);
  if (!business) return { error: "business-required" };
  if (!(amount > 0)) return { error: "amount-required" };
  if (amount > SALE_SANITY_MAX) return { error: "amount-unreasonable" };
  const pagesNum = Number(rec.pages);
  const pages = custom ? undefined : Number.isInteger(pagesNum) && pagesNum >= 1 && pagesNum <= 10 ? pagesNum : null;
  if (!custom && pages === null) return { error: "valid-page-count-required" };
  if (!custom) {
    const catalogPrice = Number(PRICING.pagePricing?.[String(pages)]);
    if (!Number.isFinite(catalogPrice) || amount !== catalogPrice) return { error: "template-price-mismatch" };
  }
  if (custom && amount < PRICING.customBuildMinimum) return { error: `custom-minimum-${PRICING.customBuildMinimum}` };
  const owner = isAdmin(who?.role);
  if (existing && !owner && existing.rep !== who?.name) return { error: "not-your-deal", code: 403 };
  if (existing && !owner && existing.status === "paid") return { error: "paid-deals-are-owner-only", code: 403 };
  // Tiered monthly products are not currently offered. Ignore client-supplied
  // monthlyTier values; preserve only a tier already recorded on a legacy deal.
  const monthlyTier = existing?.monthlyTier ?? null;
  const c = commissionFor(amount, monthlyTier, custom);
  const now = new Date().toISOString();
  let status = existing?.status === "paid" ? "paid" : "pending";
  if (owner) status = rec.status === "paid" ? "paid" : "pending";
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
      rep: owner ? str(rec.rep, 80) || who.name : existing?.rep || who?.name || who?.user || "Staff",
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
 * Every application from forge-mode-jobs gets a server-minted, high-entropy stamp.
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
// New stamps carry 128 random bits. Accept stored short legacy stamps so
// applicants from older deployments can still verify; never mint that format.
const APP_CODE_RE = /^FM-APP-(?:[A-F0-9]{32}|[A-Z0-9]{4,10})$/i;

/* ── global hiring config — the same file the Careers page reads ──────
 *   src/config/hiring.json lists the languages and markets an applicant
 *   may pick. The API validates against that list so a hand-written
 *   request cannot file somebody under a market that does not exist and
 *   quietly sort a real applicant into a bucket nobody reads.
 */
const HIRING = (() => {
  const fallback = {
    defaultLanguage: "en",
    languages: [{ code: "en", label: "English", englishLabel: "English", htmlLang: "en", dir: "ltr" }],
    markets: [{ id: "anywhere-else", englishLabel: "Anywhere else — worldwide", countries: [] }],
  };
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(ROOT, "src", "config", "hiring.json"), "utf8"));
    const languages = Array.isArray(parsed.languages) ? parsed.languages.filter((entry) => entry && typeof entry.code === "string" && entry.code) : [];
    const markets = Array.isArray(parsed.markets) ? parsed.markets.filter((entry) => entry && typeof entry.id === "string" && entry.id) : [];
    if (!languages.length || !markets.length) return fallback;
    return { defaultLanguage: String(parsed.defaultLanguage || "en"), languages, markets };
  } catch {
    return fallback;
  }
})();

/** English labels for the owner's inbox and queue — applicants see their own language. */
const hiringMarketLabel = (id) => HIRING.markets.find((market) => market.id === id)?.englishLabel || "";
const hiringLanguageLabel = (code) => HIRING.languages.find((entry) => entry.code === code)?.englishLabel || "";
/** Where the owner reviews applications, when the deployment says so. */
const hiringOrigin = () => {
  const configured = process.env.FM_PUBLIC_ORIGIN || process.env.FM_SITE_ORIGIN || "";
  if (!configured) return process.env.NODE_ENV === "production" ? "" : "http://localhost:5173";
  return String(configured).replace(/\/+$/, "");
};

/* Hiring decisions belong to a person, not to the server. Every public
 * application lands as "pending" and only the owner can move it. */
const APPLICATION_STATUSES = ["pending", "approved", "rejected", "onboarded"];
const PUBLIC_APPLICATION_SOURCES = new Set(["jobs-site", "forge-mode-careers", "seed"]);
/** Only these two doors exist today; anything else is recorded as the jobs site. */
const APPLICATION_SOURCES = new Set(["jobs-site", "forge-mode-careers"]);

function resolveHiringMarketId(value) {
  const raw = str(value, 60).trim();
  if (!raw) return "";
  const hit = HIRING.markets.find((market) => String(market.id).toLowerCase() === raw.toLowerCase());
  return hit ? String(hit.id) : "";
}

/** pt-PT → pt-BR and zh → zh-CN rather than rejecting an applicant over casing. */
function resolveHiringLanguageCode(value) {
  const raw = str(value, 20).trim().replace(/_/g, "-");
  if (!raw) return "";
  const lower = raw.toLowerCase();
  const exact = HIRING.languages.find((entry) => String(entry.code).toLowerCase() === lower);
  if (exact) return String(exact.code);
  const base = lower.split("-")[0];
  const sameBase = HIRING.languages.find((entry) => String(entry.code).split("-")[0].toLowerCase() === base);
  return sameBase ? String(sameBase.code) : "";
}

/* One-time correction: earlier builds stamped every incoming application
 * "approved" without anybody deciding anything. Records no person has touched
 * are returned to "pending" so the owner's intake queue reports the truth. A
 * decision an owner actually made (statusUpdatedAt/statusUpdatedBy) is never
 * rewritten, and the migration is idempotent. Runs after the constants above. */
{
  const storedApplications = readJson("applications.json", []);
  if (Array.isArray(storedApplications) && storedApplications.length) {
    let corrected = 0;
    const migrated = storedApplications.map((application) => {
      const autoApproved = application?.status === "approved" && !application?.statusUpdatedAt && !application?.statusUpdatedBy;
      const fromPublicForm = PUBLIC_APPLICATION_SOURCES.has(String(application?.source || ""));
      if (!autoApproved || !fromPublicForm) return application;
      corrected += 1;
      return { ...application, status: "pending", statusNote: "Corrected from an automatically assigned approval; no hiring decision was made." };
    });
    if (corrected) writeJson("applications.json", migrated);
  }
}

const normalizeAppCode = (v) => String(v || "").trim().toUpperCase().replace(/\s+/g, "");
function genAppCode(existing) {
  const set = new Set((Array.isArray(existing) ? existing : []).map((a) => String(a.code || "").toUpperCase()));
  for (let tries = 0; tries < 64; tries++) {
    const rand = crypto.randomBytes(16).toString("hex").toUpperCase();
    const code = `FM-APP-${rand}`;
    if (!set.has(code)) return code;
  }
  throw new Error("could-not-mint-unique-application-stamp");
}
function normalizeApplication(rec, existing) {
  const name = str(rec.name || rec["Full Name"] || rec.fullName, 120);
  const email = str(rec.email || rec.Email, 200).toLowerCase();
  const phone = str(rec.phone || rec.Phone, 40);
  const availability = str(rec.availability || rec.Availability || rec.avail, 120);
  const why = str(rec.why || rec["Why This Job"] || rec.whyThisJob, 2000);
  const salesExperience = str(rec.salesExperience || rec["Sales Experience"], 40);
  /* Worldwide hiring fields. Market decides who gets contacted first and in
   * which language, so an unrecognized value is rejected rather than stored
   * as free text. A legacy "region" string that matches a real market is
   * accepted so older forms keep working. */
  const rawMarket = str(rec.market || rec.Region, 60);
  const market = resolveHiringMarketId(rawMarket || rec.region);
  const rawLanguage = str(rec.language || rec.preferredLanguage, 20);
  const language = resolveHiringLanguageCode(rawLanguage);
  const location = str(rec.location || rec.city || rec.Location, 120);
  const workAuthorization = rec.workAuthorization === true || /^(true|on|yes|1)$/i.test(String(rec.workAuthorization ?? ""));
  let selfEval = rec.selfEvaluation || rec["Self-Evaluation"] || rec.selfEval || [];
  if (typeof selfEval === "string") selfEval = selfEval.split(/,\s*/);
  if (!Array.isArray(selfEval)) selfEval = [String(selfEval)];
  selfEval = selfEval.map((s) => str(s, 60)).filter(Boolean).slice(0, 10);
  if (!name) return { error: "name-required" };
  if (!email || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(email)) return { error: "email-required" };
  if (rawMarket && !market) return { error: "invalid-market" };
  if (rawLanguage && !language) return { error: "invalid-language" };
  // The code and queue metadata are server-owned. Never honor a caller's
  // chosen stamp, application status, creation time, or access history.
  const all = Array.isArray(existing) ? existing : readJson("applications.json", []);
  const code = genAppCode(all);
  const now = new Date().toISOString();
  return {
    app: {
      id: `APP-${crypto.randomBytes(8).toString("hex").toUpperCase()}`,
      code,
      name,
      email,
      phone: phone || undefined,
      salesExperience: salesExperience || undefined,
      selfEvaluation: selfEval.length ? selfEval : undefined,
      availability: availability || undefined,
      why: why || undefined,
      market: market || undefined,
      location: location || undefined,
      language: language || undefined,
      workAuthorization: workAuthorization || undefined,
      createdAt: now,
      /* An application is a request to be considered, not a hiring decision.
       * It stays "pending" until the owner moves it via /api/applications/status. */
      status: "pending",
      source: APPLICATION_SOURCES.has(str(rec.source, 40)) ? str(rec.source, 40) : "jobs-site",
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
    writeJson("codes.json", process.env.NODE_ENV === "production" ? [] : [
      { code: "WELCOME10", kind: "discount", value: 10, note: "Public welcome discount", createdAt: new Date().toISOString() },
      { code: "START-TONIGHT", kind: "discount", value: 15, note: "Owner special — confirm availability", createdAt: new Date().toISOString() },
      { code: "SENTINEL20", kind: "discount", value: 20, note: "Sentinel launch", createdAt: new Date().toISOString() },
    ]);
  }
}

/* Fresh installs never receive shared demo logins. Older local/production
 * data files can still contain the former seeded usernames; production login
 * blocks those legacy accounts until an operator rotates them with the secure
 * owner-account command or the owner issues a reset. */
const LEGACY_BOOTSTRAP_USERS = new Set(["owner", "assistant", "trainee", "rep"]);

/* ── demo queue seed — OPT-IN ONLY (FM_SEED_DEMO=1), for the `rep`
 * account, built through the real pipeline path (offline engine,
 * deterministic) so a demo queue shows every state a rep can see.  */
void (async () => {
  try {
    if (!SEED_DEMO) return;
    const existing = readJson("targets.json", []);
    if (Array.isArray(existing) && existing.length > 0) return;
    if (!findUser("rep")) return;
    const mk = (entry, source) => newTarget("rep", entry, source);
    const seeds = [
      { t: mk({ businessName: "Coco's Barbershop", city: "Abbeville", industry: "barber", notes: "22 years in, Facebook page only, owner's son runs it", privatelyOwned: true, established: true, weakWebPresence: true }, "demo"), state: "ready" },
      { t: mk({ businessName: "Maw Maw's Plate Lunch", city: "Abbeville", industry: "diner", notes: "Google listing with a phone number and nothing else", privatelyOwned: true, established: true, weakWebPresence: true }, "demo"), state: "ready" },
      { t: mk({ businessName: "Boudreaux Auto Detail", city: "Kaplan", industry: "auto detail", notes: "posts before/afters in a Facebook group, books in comments", phone: "337-555-0147", owner: "Boudreaux", privatelyOwned: true, established: true, weakWebPresence: true }, "demo"), state: "downloaded" },
      { t: mk({ businessName: "Vidrine Motor Works", city: "New Iberia", industry: "auto repair", notes: "hand-written hours taped to the door, Facebook only, 18 years on the same block", phone: "337-555-0192", owner: "Vidrine", privatelyOwned: true, established: true, weakWebPresence: true }, "demo"), state: "ready" },
      { t: mk({ businessName: "Arnaud's Meat Market", city: "Church Point", industry: "butcher", notes: "phone number on a bass pro hat sign, no website, boucherie season rush", privatelyOwned: true, established: true, weakWebPresence: true }, "demo"), state: "ready" },
      { t: mk({ businessName: "Thibodeaux Family Dental", city: "Erath", industry: "dental", notes: "old site says under construction since 2009", privatelyOwned: true, established: true, weakWebPresence: true }, "demo"), state: "no_contact" },
      { t: mk({ businessName: "Guidroo's Lawn & Garden", city: "Maurice", industry: "lawn", notes: "trailer with a wrap, no web presence at all", privatelyOwned: true, established: true, weakWebPresence: true }, "demo"), state: "queued" },
    ];
    const now = Date.now();
    for (const { t, state } of seeds) {
      if (state === "queued") continue; // stays queued so "run the pipeline" has work on first boot
      const out = await buildTarget(t, { useModel: false });
      Object.assign(t, out);
      t.contactInfo = { owner: t.owner || "", phone: t.phone || "", email: t.email || "", address: t.address || "", verified: false };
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

const CORS_BASE_HEADERS = {
  "access-control-allow-methods": "GET,POST,DELETE,OPTIONS",
  "access-control-allow-headers": "content-type,authorization,x-sentinel-key",
  "access-control-max-age": "86400",
};
function normalizeCorsOrigin(value) {
  try {
    const url = new URL(String(value || "").trim());
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    return url.origin;
  } catch { return null; }
}
function allowedCorsOrigins() {
  const values = [process.env.FM_PUBLIC_ORIGIN, ...String(process.env.FM_CORS_ORIGINS || "").split(",")];
  return new Set(values.map(normalizeCorsOrigin).filter(Boolean));
}
const PRODUCTION_CORS_ORIGINS = allowedCorsOrigins();
function applyCorsHeaders(req, res) {
  const origin = String(req.headers.origin || "");
  if (process.env.NODE_ENV !== "production") {
    res.setHeader("access-control-allow-origin", "*");
    for (const [key, value] of Object.entries(CORS_BASE_HEADERS)) res.setHeader(key, value);
    return;
  }
  res.setHeader("vary", "Origin");
  if (origin && PRODUCTION_CORS_ORIGINS.has(origin)) {
    res.setHeader("access-control-allow-origin", origin);
    for (const [key, value] of Object.entries(CORS_BASE_HEADERS)) res.setHeader(key, value);
  }
}

const send = (res, code, obj) => {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(body);
};

/* Behind a proxy that trusts one hop (FM_TRUST_PROXY=true) the proxy APPENDS
 * the real client address to X-Forwarded-For. The leftmost entry is whatever
 * the client sent, so trusting it let any caller pick a fresh rate-limit
 * bucket per request (login brute force included). Use the rightmost entry,
 * the one our own proxy wrote. */
function forwardedClientIp(req) {
  if (process.env.FM_TRUST_PROXY !== "true") return "";
  const parts = String(req.headers["x-forwarded-for"] || "").split(",").map((part) => part.trim()).filter(Boolean);
  return parts.length ? parts[parts.length - 1] : "";
}

const rateBuckets = new Map();
let rateOperations = 0;
function consumeRateLimit(req, scope, limit, windowMs) {
  let address = req.socket?.remoteAddress || "unknown";
  const forwarded = forwardedClientIp(req);
  if (forwarded) address = forwarded.slice(0, 100);
  const key = `${scope}:${address}`;
  const now = Date.now();
  let bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    rateBuckets.set(key, bucket);
  }
  bucket.count++;
  if (++rateOperations % 256 === 0 || rateBuckets.size > 5000) {
    for (const [key, value] of rateBuckets) if (value.resetAt <= now) rateBuckets.delete(key);
    while (rateBuckets.size > 10000) rateBuckets.delete(rateBuckets.keys().next().value);
  }
  return bucket.count <= limit;
}
function enforceRateLimit(req, res, scope, limit, windowMs) {
  if (consumeRateLimit(req, scope, limit, windowMs)) return false;
  send(res, 429, { error: "rate-limited", retryAfterSeconds: Math.ceil(windowMs / 1000) });
  return true;
}

const MAX_REQUEST_BYTES = 2 * 1024 * 1024;
const requestError = (statusCode, message) => Object.assign(new Error(message), { statusCode });

function requestBytes(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    const fail = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
      req.resume();
    };
    req.on("data", (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > MAX_REQUEST_BYTES) return fail(requestError(413, "request-too-large"));
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks, size));
    });
    req.on("aborted", () => fail(requestError(400, "request-aborted")));
    req.on("error", (err) => fail(err));
  });
}

const body = async (req) => {
  const bytes = await requestBytes(req);
  try {
    const value = JSON.parse(bytes.toString("utf8") || "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) throw requestError(400, "invalid-json-object");
    return value;
  } catch (err) {
    if (err?.statusCode) throw err;
    throw requestError(400, "invalid-json");
  }
};

const rawBody = (req) => requestBytes(req);

const MAX_REMOTE_HTML_BYTES = 2 * 1024 * 1024;
const REMOTE_FETCH_TIMEOUT_MS = 8_000;

function publicIPv4(address) {
  const parts = address.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && ((b === 0 && (c === 0 || c === 2)) || b === 168)) return false;
  if (a === 192 && b === 88 && c === 99) return false;
  if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  return true;
}

function expandedIPv6(address) {
  let value = address.toLowerCase().split("%")[0];
  if (value.includes(".")) {
    const splitAt = value.lastIndexOf(":");
    const v4 = value.slice(splitAt + 1);
    if (isIP(v4) !== 4) return null;
    const [a, b, c, d] = v4.split(".").map(Number);
    value = `${value.slice(0, splitAt)}:${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const halves = value.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const fill = 8 - left.length - right.length;
  if (fill < 0 || (halves.length === 1 && fill !== 0)) return null;
  const groups = [...left, ...Array(fill).fill("0"), ...right].map((part) => Number.parseInt(part || "0", 16));
  return groups.length === 8 && groups.every((n) => Number.isInteger(n) && n >= 0 && n <= 0xffff) ? groups : null;
}

function publicAddress(address) {
  const family = isIP(address);
  if (family === 4) return publicIPv4(address);
  if (family !== 6) return false;
  const groups = expandedIPv6(address);
  if (!groups) return false;
  const [first, second] = groups;
  // Allow only global-unicast 2000::/3; exclude documentation, Teredo and 6to4.
  if (first < 0x2000 || first > 0x3fff) return false;
  if ((first === 0x2001 && (second === 0 || second === 0x0db8)) || first === 0x2002) return false;
  return true;
}

function remoteUrl(input) {
  if (typeof input !== "string" || input.length > 2048) throw requestError(400, "invalid-url");
  let url;
  try { url = new URL(input); } catch { throw requestError(400, "invalid-url"); }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw requestError(400, "unsupported-url");
  if ((url.protocol === "http:" && url.port && url.port !== "80") || (url.protocol === "https:" && url.port && url.port !== "443")) throw requestError(400, "unsupported-port");
  url.hash = "";
  return url;
}

async function lookupPublicHost(host, deadline) {
  const normalized = host.replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();
  if (!normalized || normalized === "localhost" || normalized.endsWith(".localhost") || normalized.endsWith(".local") || normalized.endsWith(".internal")) {
    throw requestError(400, "private-host-blocked");
  }
  const family = isIP(normalized);
  let answers;
  if (family) answers = [{ address: normalized, family }];
  else {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw requestError(504, "fetch-timeout");
    let timer;
    try {
      answers = await Promise.race([
        dnsLookup(normalized, { all: true, verbatim: true }),
        new Promise((_, reject) => { timer = setTimeout(() => reject(requestError(504, "fetch-timeout")), remaining); }),
      ]);
    } finally { clearTimeout(timer); }
  }
  if (!Array.isArray(answers) || answers.length === 0 || answers.some((answer) => !publicAddress(answer.address))) {
    throw requestError(400, "private-address-blocked");
  }
  return { host: normalized, address: answers[0].address, family: answers[0].family };
}

function requestRemoteHtml(url, pinned, deadline) {
  return new Promise((resolve, reject) => {
    const transport = url.protocol === "https:" ? https : http;
    const remaining = deadline - Date.now();
    if (remaining <= 0) return reject(requestError(504, "fetch-timeout"));
    const isLiteral = isIP(pinned.host) !== 0;
    const req = transport.request({
      protocol: url.protocol,
      hostname: pinned.host,
      port: url.port || (url.protocol === "https:" ? 443 : 80),
      path: `${url.pathname || "/"}${url.search}`,
      method: "GET",
      headers: { accept: "text/html,application/xhtml+xml,text/plain;q=0.8", "user-agent": "ForgeMode-Sentinel/1.0" },
      lookup: (_hostname, _options, callback) => callback(null, pinned.address, pinned.family),
      ...(url.protocol === "https:" && !isLiteral ? { servername: pinned.host } : {}),
    }, (response) => {
      const status = Number(response.statusCode || 0);
      const location = response.headers.location;
      if ([301, 302, 303, 307, 308].includes(status) && location) {
        response.resume();
        return resolve({ redirect: location });
      }
      if (status < 200 || status >= 300) {
        response.resume();
        return reject(requestError(502, "remote-site-unavailable"));
      }
      const contentType = String(response.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
      if (!["text/html", "application/xhtml+xml", "text/plain"].includes(contentType)) {
        response.destroy();
        return reject(requestError(415, "remote-content-not-html"));
      }
      const length = Number(response.headers["content-length"] || 0);
      if (length > MAX_REMOTE_HTML_BYTES) {
        response.destroy();
        return reject(requestError(413, "remote-content-too-large"));
      }
      const chunks = [];
      let size = 0;
      response.on("data", (chunk) => {
        size += chunk.length;
        if (size > MAX_REMOTE_HTML_BYTES) {
          response.destroy(requestError(413, "remote-content-too-large"));
          req.destroy();
        } else chunks.push(chunk);
      });
      response.on("end", () => resolve({ html: Buffer.concat(chunks, size).toString("utf8") }));
      response.on("error", reject);
    });
    const timer = setTimeout(() => req.destroy(requestError(504, "fetch-timeout")), remaining);
    req.on("error", (err) => { clearTimeout(timer); reject(err?.statusCode ? err : requestError(502, "remote-site-unavailable")); });
    req.on("close", () => clearTimeout(timer));
    req.end();
  });
}

async function fetchPublicHtml(input) {
  const deadline = Date.now() + REMOTE_FETCH_TIMEOUT_MS;
  let current = remoteUrl(input);
  for (let redirects = 0; redirects <= 3; redirects++) {
    const pinned = await lookupPublicHost(current.hostname, deadline);
    const result = await requestRemoteHtml(current, pinned, deadline);
    if (result.html !== undefined) return result.html;
    if (redirects === 3) throw requestError(400, "too-many-redirects");
    try { current = remoteUrl(new URL(result.redirect, current).href); }
    catch (err) { if (err?.statusCode) throw err; throw requestError(400, "invalid-redirect"); }
  }
  throw requestError(400, "too-many-redirects");
}

/* ── outbound requests for Sentinel monitoring ──────────────────────
 * Scans and verification reuse fetchPublicHtml (redirect-aware, DNS-pinned,
 * private/reserved ranges rejected). Deploy hooks and alert webhooks need
 * POST, so the same pinned-lookup approach is repeated here for JSON.
 *
 * FM_SENTINEL_ALLOW_ORIGINS is an operator-only escape hatch for monitoring a
 * self-hosted site (or exercising the service in tests). It is read from the
 * environment at boot and can never be extended by a request body, so it does
 * not reopen the SSRF hole the public scan endpoint closes. */
const SENTINEL_ALLOW_ORIGINS = new Set(
  String(process.env.FM_SENTINEL_ALLOW_ORIGINS || "")
    .split(",").map((entry) => entry.trim()).filter(Boolean)
    .map((entry) => { try { return new URL(entry).origin; } catch { return ""; } })
    .filter(Boolean)
);
const sentinelOriginAllowed = (value) => {
  try { return SENTINEL_ALLOW_ORIGINS.has(new URL(value).origin); } catch { return false; }
};

async function fetchSentinelText(input) {
  if (sentinelOriginAllowed(input)) {
    const response = await fetch(input, {
      redirect: "follow",
      headers: { accept: "text/html,application/xhtml+xml,text/plain;q=0.8" },
      signal: AbortSignal.timeout(REMOTE_FETCH_TIMEOUT_MS),
    });
    if (!response.ok) throw requestError(502, "remote-site-unavailable");
    const text = await response.text();
    if (Buffer.byteLength(text, "utf8") > MAX_REMOTE_HTML_BYTES) throw requestError(413, "remote-content-too-large");
    return text;
  }
  return fetchPublicHtml(input);
}

function remoteJsonUrl(input) {
  const url = new URL(input);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw requestError(400, "invalid-webhook-url");
  return url;
}

async function postSentinelJson(input, body, headers = {}) {
  const url = remoteJsonUrl(input);
  if (sentinelOriginAllowed(url.href)) {
    const response = await fetch(url.href, {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": "ForgeMode-Sentinel/1.0", ...headers },
      body,
      signal: AbortSignal.timeout(REMOTE_FETCH_TIMEOUT_MS),
    });
    const text = await response.text().catch(() => "");
    return { ok: response.ok, status: response.status, error: response.ok ? null : `http-${response.status}`, body: text.slice(0, 2000) };
  }
  const deadline = Date.now() + REMOTE_FETCH_TIMEOUT_MS;
  /* POSTs do not follow redirects: a deploy hook is the endpoint the customer
   * configured, and following a 307 would let a compromised host aim our
   * payload somewhere else. */
  const current = url;
  {
    const pinned = await lookupPublicHost(current.hostname, deadline);
    const result = await new Promise((resolve, reject) => {
      const remaining = deadline - Date.now();
      if (remaining <= 0) return reject(requestError(504, "fetch-timeout"));
      const transport = current.protocol === "https:" ? https : http;
      const payload = Buffer.from(body, "utf8");
      const req = transport.request({
        protocol: current.protocol,
        hostname: pinned.host,
        port: current.port || (current.protocol === "https:" ? 443 : 80),
        path: `${current.pathname || "/"}${current.search}`,
        method: "POST",
        headers: {
          "content-type": "application/json",
          "content-length": String(payload.length),
          "user-agent": "ForgeMode-Sentinel/1.0",
          ...headers,
        },
        lookup: (_hostname, _options, callback) => callback(null, pinned.address, pinned.family),
        ...(current.protocol === "https:" && isIP(pinned.host) === 0 ? { servername: pinned.host } : {}),
      }, (response) => {
        const status = Number(response.statusCode || 0);
        response.resume();
        resolve({ ok: status >= 200 && status < 300, status, error: status >= 200 && status < 300 ? null : `http-${status}` });
      });
      const timer = setTimeout(() => req.destroy(requestError(504, "fetch-timeout")), remaining);
      req.on("error", (error) => { clearTimeout(timer); reject(error?.statusCode ? error : requestError(502, "webhook-unreachable")); });
      req.on("close", () => clearTimeout(timer));
      req.end(payload);
    });
    return result;
  }
}

const issueToken = (user, name) => {
  const account = findUser(user);
  if (!account) return "";
  const now = Date.now();
  const payload = JSON.stringify({
    user: account.user,
    name: account.name || name || account.user,
    iat: now,
    exp: now + 1000 * 60 * 60 * 12,
    ver: Number(account.tokenVersion) || 0,
  });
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
  const tokenParts = token.split(".");
  if (tokenParts.length !== 2) return null;
  const [b64, sig] = tokenParts;
  if (!b64 || !sig) return null;
  let payload = "";
  try {
    payload = Buffer.from(b64, "base64url").toString();
  } catch {
    return null;
  }
  const expect = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
  if (!safeEqual(sig, expect)) return null;
  let claims;
  try {
    claims = payload.startsWith("{")
      ? JSON.parse(payload)
      : (() => { const [user, name, exp] = payload.split("|"); return { user, name, exp: Number(exp), ver: 0 }; })();
  } catch {
    return null;
  }
  const user = String(claims?.user || "").toLowerCase();
  const account = user ? findUser(user) : null;
  const exp = Number(claims?.exp);
  const iat = Number(claims?.iat || 0);
  if (!account || !Number.isFinite(exp) || exp <= Date.now() || (iat && iat > Date.now() + 60_000)) return null;
  if ((Number(claims?.ver) || 0) !== (Number(account.tokenVersion) || 0)) return null;
  return { user: account.user, name: account.name || String(claims?.name || account.user) };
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
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function boundedString(value, max) {
  return typeof value === "string" && value.length <= max;
}
function isHash(value, min = 16) {
  return typeof value === "string" && value.length >= min && value.length <= 64 && /^[a-f0-9]+$/i.test(value);
}
function isProvenanceManifest(value) {
  if (!isRecord(value) || !boundedString(value.version, 40) || !boundedString(value.siteId, 120) ||
      !boundedString(value.createdAt, 80) || !isHash(value.chainRoot)) return false;
  if (!isRecord(value.generator) || !boundedString(value.generator.engine, 120) ||
      !boundedString(value.generator.model, 120) || !isHash(value.generator.promptHash) ||
      !isHash(value.generator.briefHash) || !boundedString(value.generator.themeId, 120)) return false;
  if (!isRecord(value.intent) || !boundedString(value.intent.businessName, 200) ||
      !boundedString(value.intent.industry, 120) || !boundedString(value.intent.tagline, 500) ||
      !boundedString(value.intent.vibe, 500) || !boundedString(value.intent.briefFingerprint, 200) ||
      !Number.isInteger(value.intent.servicesCount) || value.intent.servicesCount < 0 || value.intent.servicesCount > 1000) return false;
  if (!Array.isArray(value.sections) || value.sections.length > 100 || !Array.isArray(value.images) || value.images.length > 200 ||
      !Array.isArray(value.heals) || value.heals.length > 500) return false;
  for (const section of value.sections) {
    if (!isRecord(section) || !boundedString(section.id, 80) || !/^[A-Za-z0-9_-]{1,80}$/.test(section.id) ||
        !isHash(section.hash) || !isHash(section.prevHash, 8) || !isHash(section.contentHash) ||
        !boundedString(section.contentFingerprint, 200) || !isHash(section.promptHash) ||
        !boundedString(section.modelId, 120) || !boundedString(section.timestamp, 80) ||
        !Number.isInteger(section.wordCount) || section.wordCount < 0 || section.wordCount > 100000) return false;
  }
  for (const image of value.images) {
    if (!isRecord(image) || !boundedString(image.src, 2048) || !isHash(image.hash) ||
        !boundedString(image.alt, 500) || !boundedString(image.license, 300) ||
        (image.credit !== undefined && !boundedString(image.credit, 300)) || !boundedString(image.verifiedAt, 80)) return false;
  }
  for (const heal of value.heals) {
    if (!isRecord(heal) || !boundedString(heal.at, 80) || !boundedString(heal.reason, 500) ||
        (heal.sectionId !== undefined && !boundedString(heal.sectionId, 80)) || !isHash(heal.prevHash, 8) || !isHash(heal.newHash)) return false;
  }
  return true;
}
function extractManifest(html) {
  try {
    if (typeof html !== "string" || html.length > 2_000_000) return null;
    const m = html.match(/<script\b[^>]*id=["']forge-proof-manifest["'][^>]*>([\s\S]*?)<\/script>/i);
    if (!m || m[1].length > 300_000) return null;
    const raw = m[1].trim().replace(/\\u003c/gi, "<").replace(/\\u003e/gi, ">").replace(/\\u0026/gi, "&");
    const parsed = JSON.parse(raw);
    return isProvenanceManifest(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
function verifyManifest(html, manifest) {
  const candidate = manifest || extractManifest(html);
  if (!candidate) return { valid: false, chainValid: false, sectionsValid: 0, sectionsTotal: 0, errors: ["No provenance manifest found"], manifest: null };
  if (!isProvenanceManifest(candidate)) return { valid: false, chainValid: false, sectionsValid: 0, sectionsTotal: 0, errors: ["Malformed provenance manifest"], manifest: null };
  const man = candidate;
  const errors = [];
  let chainValid = true;
  let sectionsValid = 0;
  if (man.sections.length === 0) {
    errors.push("Provenance manifest has no sections");
    chainValid = false;
  } else if (man.chainRoot !== man.sections[0].hash) {
    errors.push("Manifest root does not match the first section");
    chainValid = false;
  }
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
    const attrPattern = new RegExp(`data-fp-id="${sec.id}"[^>]*data-fp-hash="${sec.hash}"`, "i");
    if (!attrPattern.test(html)) errors.push(`Section ${sec.id} hash not found in DOM (possible external edit)`);
  }
  return { valid: chainValid, chainValid, sectionsValid: chainValid ? man.sections.length : sectionsValid, sectionsTotal: man.sections.length, errors, manifest: man };
}
function escapeHtmlAttribute(value) {
  return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "&#39;");
}
function escapeHtmlText(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function ledgerToken(value) {
  return /^[A-Za-z0-9._:-]{1,120}$/.test(String(value)) ? String(value) : "invalid";
}
function embedManifestInHtml(html, manifest) {
  if (typeof html !== "string" || !isProvenanceManifest(manifest)) return html;
  const json = JSON.stringify(manifest).replace(/[<>&\u2028\u2029]/g, (char) => ({
    "<": "\\u003c", ">": "\\u003e", "&": "\\u0026", "\u2028": "\\u2028", "\u2029": "\\u2029",
  })[char] || char);
  const tag = `<script id="forge-proof-manifest" type="application/json" data-fp-version="${escapeHtmlAttribute(manifest.version)}">${json}</script>`;
  const ledgerComment = `<!-- FORGE-PROOF:${ledgerToken(manifest.chainRoot)}:${ledgerToken(manifest.siteId)}:${ledgerToken(manifest.version)} -->`;
  let out = html
    .replace(/<script\b[^>]*id=["']forge-proof-manifest["'][^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<!--\s*FORGE-PROOF:[\s\S]*?-->/gi, "")
    .replace(/<meta\b[^>]*name=["']forge-proof["'][^>]*>/gi, "");
  for (const sec of manifest.sections) {
    const idPattern = new RegExp(`(<section\\b[^>]*\\bid="sec-${sec.id}"[^>]*)(>)`, "i");
    if (idPattern.test(out)) {
      out = out.replace(idPattern, (_match, prefix, close) => `${prefix.replace(/\sdata-fp-(?:id|hash|prev)="[^"]*"/gi, "")} data-fp-id="${sec.id}" data-fp-hash="${sec.hash}" data-fp-prev="${sec.prevHash}"${close}`);
    }
  }
  if (/<\/head>/i.test(out)) out = out.replace(/<\/head>/i, `${tag}\n${ledgerComment}\n</head>`);
  else if (/<body(?:\s[^>]*)?>/i.test(out)) out = out.replace(/<body(?:\s[^>]*)?>/i, (body) => `${body}\n${tag}\n${ledgerComment}\n`);
  else out = `${tag}\n${ledgerComment}\n${out}`;
  const meta = `<meta name="forge-proof" content="${escapeHtmlAttribute(`${ledgerToken(manifest.siteId)}:${ledgerToken(manifest.chainRoot)}`)}" />`;
  if (/<\/head>/i.test(out)) out = out.replace(/<\/head>/i, `${meta}\n</head>`);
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
  const rawCandidate = opts.manifest || extractManifest(capped) || null;
  const rawManifest = isProvenanceManifest(rawCandidate) ? rawCandidate : null;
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
    const before3 = out;
    out = out.replace(/<script([^>]*?)src=(["'])http:\/\/([^"']+)\2/gi, (_m, pre, q, rest) => `<script${pre}src=${q}https://${rest}${q}`);
    out = out.replace(/<form([^>]*?)action=(["'])http:\/\/([^"']+)\2/gi, (_m, pre, q, rest) => `<form${pre}action=${q}https://${rest}${q}`);
    if (out !== before3) fixes.push({ checkId: "security", what: "Upgraded insecure script/form targets" });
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
      const safeAlt = escapeHtmlAttribute(altText.slice(0, 80));
      return match.replace("<img", `<img alt="${safeAlt}"`);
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
    if (!/<title[^>]*>[\s\S]*?<\/title>/i.test(out) && manifest) {
      const title = escapeHtmlText(`${manifest.intent.businessName} — ${manifest.intent.industry}`);
      out = out.replace("</head>", `<title>${title}</title>\n</head>`);
      changed = true;
    }
    if (!/<meta[^>]*name=["']description["']/i.test(out) && manifest) {
      const description = escapeHtmlAttribute(manifest.intent.tagline.slice(0, 150));
      out = out.replace("</head>", `<meta name="description" content="${description}">\n</head>`);
      changed = true;
    }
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
async function stripeCheckout(order, publicOrigin) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return { url: null, reason: "stripe-not-configured" };
  const params = new URLSearchParams();
  const base = new URL(publicOrigin);
  const successUrl = new URL(`/builder?checkout=${encodeURIComponent(order.orderId)}`, base).href;
  const cancelUrl = new URL("/builder", base).href;
  params.set("mode", order.plan === "membership" ? "subscription" : "payment");
  params.set("line_items[0][quantity]", "1");
  if (order.plan === "membership") {
    params.set("line_items[0][price_data][currency]", "usd");
    params.set("line_items[0][price_data][product_data][name]", "Forge Membership");
    params.set("line_items[0][price_data][recurring][interval]", "month");
    params.set("line_items[0][price_data][unit_amount]", String(Math.round(Number(PRICING.membershipPrice) * 100)));
    if (order.featureAddOns > 0) {
      params.set("line_items[1][quantity]", "1");
      params.set("line_items[1][price_data][currency]", "usd");
      params.set("line_items[1][price_data][product_data][name]", "One-time feature add-ons");
      params.set("line_items[1][price_data][unit_amount]", String(Math.round(order.featureAddOns * 100)));
    }
  } else {
    params.set("line_items[0][price_data][currency]", "usd");
    params.set("line_items[0][price_data][product_data][name]", order.description);
    params.set("line_items[0][price_data][unit_amount]", String(Math.round(order.amount * 100)));
  }
  params.set("success_url", successUrl);
  params.set("cancel_url", cancelUrl);
  if (order.form?.customerEmail) params.set("customer_email", order.form.customerEmail);
  params.set("client_reference_id", order.orderId);
  params.set("metadata[order_id]", order.orderId);
  /* Server-side env only, never client input. Defaults to the real Stripe.
   * The override exists so the checkout path can be exercised end-to-end
   * against a local mock (scripts/stripe-e2e.mjs) — proving the request we
   * build is correct without needing live credentials or a network route
   * to Stripe. Only ever set this on a machine you already control. */
  const apiBase = process.env.FM_STRIPE_API_BASE || "https://api.stripe.com";
  const r = await fetch(`${apiBase.replace(/\/+$/, "")}/v1/checkout/sessions`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
    signal: AbortSignal.timeout(8000),
  });
  let j = {};
  try { j = await r.json(); } catch {}
  if (!r.ok) return { url: null, reason: "stripe-error" };
  return { url: typeof j.url === "string" ? j.url : null, reason: j.url ? undefined : "stripe-error" };
}

/* ── payment-link fallback ──────────────────────────────────────────
 * One step below full API checkout: the owner pastes a Stripe Payment Link
 * (made in the Dashboard, no code) into FM_CHECKOUT_FALLBACK_URL and the
 * customer still gets a working pay button while the API key is missing.
 * Only https Stripe-hosted URLs are accepted; anything else is ignored so a
 * typo can never redirect a customer to a phishing page. The order id rides
 * along as client_reference_id so the owner can match money to orders. */
function checkoutFallbackUrl(orderId) {
  const raw = String(process.env.FM_CHECKOUT_FALLBACK_URL || "").trim();
  if (!raw) return null;
  let parsed;
  try { parsed = new URL(raw); } catch { return null; }
  if (parsed.protocol !== "https:") return null;
  if (!/^(buy\.stripe\.com|checkout\.stripe\.com)$/.test(parsed.hostname)) return null;
  parsed.searchParams.set("client_reference_id", String(orderId || ""));
  return parsed.href;
}

function publicCheckoutOrigin(req) {
  const configured = process.env.FM_PUBLIC_ORIGIN || process.env.FM_SITE_ORIGIN;
  const candidate = configured || (process.env.NODE_ENV === "production" ? "" : req.headers.origin || "http://localhost:5173");
  if (!candidate) throw requestError(503, "public-origin-not-configured");
  let parsed;
  try { parsed = new URL(candidate); } catch { throw requestError(503, "invalid-public-origin"); }
  if (!/[a-z0-9.-]+$/i.test(parsed.hostname) && isIP(parsed.hostname.replace(/^\[|\]$/g, "")) === 0) {
    throw requestError(503, "invalid-public-origin");
  }
  if (parsed.username || parsed.password || parsed.pathname !== "/" || parsed.search || parsed.hash) throw requestError(503, "invalid-public-origin");
  if (process.env.NODE_ENV === "production" && parsed.protocol !== "https:") throw requestError(503, "https-public-origin-required");
  if (!["http:", "https:"].includes(parsed.protocol)) throw requestError(503, "invalid-public-origin");
  return parsed.origin;
}

function cleanOrderForm(value) {
  const form = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const cleaned = {
    customerName: str(form.customerName, 120),
    customerEmail: str(form.customerEmail, 200).toLowerCase(),
    customerPhone: str(form.customerPhone, 40),
    businessName: str(form.businessName, 160),
    address: str(form.address, 300),
    phone: str(form.phone, 60),
    email: str(form.email, 200).toLowerCase(),
    vibe: str(form.vibe, 500),
    words: str(form.words, 1500),
    notes: str(form.notes, 3000),
  };
  if (form.manual && typeof form.manual === "object" && !Array.isArray(form.manual)) {
    const manual = form.manual;
    cleaned.manual = {
      businessName: str(manual.businessName, 160),
      tagline: str(manual.tagline, 500),
      intro: str(manual.intro, 1500),
      about: str(manual.about, 3000),
      address: str(manual.address, 300),
      phone: str(manual.phone, 60),
      email: str(manual.email, 200).toLowerCase(),
      hours: Array.isArray(manual.hours) ? manual.hours.slice(0, 14).map((row) => ({ days: str(row?.days, 100), time: str(row?.time, 100) })) : [],
      services: Array.isArray(manual.services) ? manual.services.slice(0, 30).map((row) => ({ name: str(row?.name, 120), desc: str(row?.desc, 500), price: str(row?.price, 60) })) : [],
    };
  }
  return cleaned;
}

function membershipCheckoutAvailable() {
  return process.env.FM_MEMBERSHIP_ENABLED === "true" &&
    Boolean(process.env.STRIPE_SECRET_KEY) && Boolean(process.env.STRIPE_WEBHOOK_SECRET);
}

function calculateOrder(o) {
  const plan = o.plan;
  if (!["onetime", "membership"].includes(plan)) return { error: "invalid-plan", status: 400 };
  if (plan === "membership" && !membershipCheckoutAvailable()) return { error: "membership-not-available", status: 503 };
  const pages = Number(o.pages);
  if (!Number.isInteger(pages) || pages < 1 || pages > 10) return { error: "invalid-pages", status: 400 };
  const pagePrice = Number(PRICING.pagePricing?.[String(pages)]);
  const membershipPrice = Number(PRICING.membershipPrice);
  const base = plan === "membership" ? membershipPrice : pagePrice;
  if (!Number.isFinite(base) || base <= 0) return { error: "pricing-unavailable", status: 503 };

  const inputFeatures = o.features === undefined ? [] : o.features;
  if (!Array.isArray(inputFeatures) || inputFeatures.length > 40) return { error: "invalid-features", status: 400 };
  const chosen = new Set();
  const features = [];
  for (const entry of inputFeatures) {
    const id = typeof entry?.id === "string" ? entry.id : "";
    if (!/^[a-z0-9-]{1,64}$/i.test(id) || chosen.has(id)) return { error: "invalid-features", status: 400 };
    chosen.add(id);
    const price = PRICING.featurePrices?.[id];
    if (typeof price !== "number" || !Number.isFinite(price) || price < 0) return { error: `feature-not-orderable:${id}`, status: 400 };
    features.push({
      id,
      name: str(entry.name || id, 120),
      price,
      includedIn: str(entry.includedIn, 60),
    });
  }
  const featureAddOns = features.reduce((sum, feature) => sum + feature.price, 0);
  const discountCode = str(o.discountCode, 64).toUpperCase();
  let discountPercent = 0;
  if (discountCode) {
    if (plan === "membership") return { error: "discount-not-available-on-membership", status: 400 };
    const codes = readJson("codes.json", []);
    const hit = (Array.isArray(codes) ? codes : []).find((c) => String(c.code || "").toUpperCase() === discountCode && c.kind === "discount");
    const value = Number(hit?.value);
    if (!hit || !Number.isFinite(value) || value <= 0 || value > 100) return { error: "invalid-discount-code", status: 400 };
    discountPercent = value;
  }
  const gross = base + featureAddOns;
  const amount = Math.max(0, Math.round(gross * (1 - discountPercent / 100)));
  if (!(amount > 0) && plan === "onetime") return { error: "invalid-total", status: 400 };
  const orderId = str(o.orderId || o.id, 48).toUpperCase();
  // Customer lookup is a passwordless flow: order IDs must be unguessable,
  // independent of the public provenance/site ID.
  if (!/^FM-[A-F0-9]{32}$/.test(orderId)) return { error: "invalid-order-id", status: 400 };
  const form = cleanOrderForm(o.form);
  if (!form.customerName && !form.businessName) return { error: "customer-name-required", status: 400 };
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(form.customerEmail)) return { error: "valid-customer-email-required", status: 400 };
  const templateId = str(o.templateId, 80);
  const templateName = str(o.templateName || o.description, 120) || "Build";
  return {
    order: {
      id: orderId,
      orderId,
      kind: "customer",
      templateId,
      templateName,
      pages,
      plan,
      amount,
      buildAmount: base,
      featureAddOns,
      features,
      nextStep: str(o.nextStep, 300),
      discountCode: discountPercent ? discountCode : "",
      form,
      description: `${templateName} template — ${pages} page${pages === 1 ? "" : "s"} build`,
    },
  };
}
function verifyStripeSignature(raw, header) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || typeof header !== "string" || header.length > 4096) return false;
  const fields = header.split(",").map((part) => part.trim().split(/=(.*)/s).slice(0, 2));
  const timestamp = fields.find(([key]) => key === "t")?.[1];
  const signatures = fields.filter(([key]) => key === "v1").map(([, value]) => value).filter(Boolean);
  const seconds = Number(timestamp);
  if (!Number.isInteger(seconds) || Math.abs(Date.now() / 1000 - seconds) > 300 || signatures.length === 0) return false;
  const expected = Buffer.from(crypto.createHmac("sha256", secret).update(`${timestamp}.${raw}`).digest("hex"), "hex");
  return signatures.some((value) => {
    if (!/^[a-f0-9]{64}$/i.test(value)) return false;
    const actual = Buffer.from(value, "hex");
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  });
}

/* ── static (production) ──────────────────────────────────────────── */
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".webp": "image/webp", ".pdf": "application/pdf", ".txt": "text/plain", ".zip": "application/zip" };
function isPathInside(root, target) {
  const relative = path.relative(root, target);
  return relative === "" || (relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}

function serveStatic(req, res, urlPath) {
  const dist = path.resolve(ROOT, "dist");
  let decoded;
  try { decoded = decodeURIComponent(urlPath); }
  catch {
    res.writeHead(400, { "content-type": "text/plain; charset=utf-8", "x-content-type-options": "nosniff" });
    return res.end("bad path");
  }
  const relative = decoded.replace(/\\/g, "/").replace(/^\/+/, "") || "index.html";
  const file = path.resolve(dist, relative);
  if (!isPathInside(dist, file)) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8", "x-content-type-options": "nosniff" });
    return res.end("not found");
  }
  let realFile = "";
  let isFile = false;
  try {
    const realRoot = fs.realpathSync(dist);
    realFile = fs.realpathSync(file);
    isFile = isPathInside(realRoot, realFile) && fs.statSync(realFile).isFile();
  } catch {}
  if (!isFile) {
    const idx = path.join(dist, "index.html");
    if (fs.existsSync(idx)) {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "x-content-type-options": "nosniff" });
      return res.end(fs.readFileSync(idx));
    }
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8", "x-content-type-options": "nosniff" });
    return res.end("not found");
  }
  // Training PDFs download instead of opening in a tab — some in-app
  // browsers (Gmail, Instagram, …) refuse to save a PDF that renders
  // inline, so force an attachment so the user actually gets the file.
  let headers = {
    "content-type": `${MIME[path.extname(realFile)] || "application/octet-stream"}${path.extname(realFile) === ".html" ? "; charset=utf-8" : ""}`,
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
  };
  if (/^\/training\/[^/]+\.pdf$/i.test(urlPath)) {
    headers = { ...headers, "content-disposition": `attachment; filename="${path.basename(realFile)}"` };
  }
  res.writeHead(200, headers);
  res.end(fs.readFileSync(realFile));
}

/* ── Sentinel monitoring service ──────────────────────────────────────
 * The engine lives in server/sentinelMonitor.mjs. It gets the one audit
 * implementation, the one healer, a guarded fetcher and the mailer, so a
 * scheduled scan behaves exactly like a manual scan.
 *
 * Do not synthesize scans from order forms: those are not customer-site
 * snapshots. Only registered, token-verified URLs are scanned on a schedule. */
const sentinel = createSentinel({
  env: process.env,
  pricing: PRICING,
  readJson,
  writeJson,
  fetchHtml: fetchSentinelText,
  fetchText: fetchSentinelText,
  postJson: postSentinelJson,
  runAudit,
  healSite,
  notify: { sentinelAlert: notifySentinelAlert },
});

/* ── router ───────────────────────────────────────────────────────── */
const server = http.createServer({ maxHeaderSize: 16 * 1024, requestTimeout: 30_000, headersTimeout: 10_000, keepAliveTimeout: 5_000 }, async (req, res) => {
  try {
    applyCorsHeaders(req, res);
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      return res.end();
    }

    const loginSession = checkToken(req);
    const loginAccount = loginSession ? findUser(loginSession.user) : null;
    const setupAllowed = new Set([
      "GET /api/health", "GET /api/pricing", "POST /api/login",
      "GET /api/me", "POST /api/me", "POST /api/change-password",
      "POST /api/applications", "GET /api/applications/verify", "POST /api/applications/verify",
      "GET /api/hiring/options",
      "GET /api/intake/verify", "POST /api/intake/verify", "POST /api/training/access",
      "GET /api/training/manifest", "POST /api/generate", "POST /api/checkout",
      "POST /api/stripe-webhook", "GET /api/codes/validate", "GET /api/orders/lookup",
      "POST /api/leads/submit",
    ]);
    if (loginAccount?.mustChangePassword && p.startsWith("/api/") && !setupAllowed.has(`${req.method} ${p}`)) {
      return send(res, 428, { ok: false, error: "password-change-required", message: "Set a new password before using portal features." });
    }

    if (p === "/api/health") {
      return send(res, 200, {
        ok: true,
        name: "forge-api",
        model: Boolean(process.env.FM_MODEL_URL),
        stripe: Boolean(process.env.STRIPE_SECRET_KEY),
        checkoutFallback: checkoutFallbackUrl("health-check") !== null,
        membershipPrice: Number.isFinite(Number(PRICING.membershipPrice)) && Number(PRICING.membershipPrice) > 0,
        membershipAvailable: membershipCheckoutAvailable(),
        webhook: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
        notify: notifierConfigured(),
        sentinel: true,
        sentinelMonitoring: sentinel.enabled,
        sentinelScheduler: sentinel.status().scheduler,
        sentinelBilling: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),
        pricing: PRICING,
      });
    }

    /* public: the pay structure, so anyone can sanity-check the numbers */
    if (p === "/api/pricing" && req.method === "GET") return send(res, 200, PRICING);

    /* public: the languages and markets the hiring page offers, so the
     * separate jobs site builds the same pickers instead of guessing. */
    if (p === "/api/hiring/options" && req.method === "GET") {
      if (enforceRateLimit(req, res, "hiring-options", 60, 15 * 60 * 1000)) return;
      return send(res, 200, {
        ok: true,
        defaultLanguage: HIRING.defaultLanguage,
        languages: HIRING.languages.map((entry) => ({
          code: String(entry.code),
          label: String(entry.label || entry.code),
          englishLabel: String(entry.englishLabel || entry.label || entry.code),
          htmlLang: String(entry.htmlLang || entry.code),
          dir: entry.dir === "rtl" ? "rtl" : "ltr",
        })),
        markets: HIRING.markets.map((entry) => ({
          id: String(entry.id),
          englishLabel: String(entry.englishLabel || entry.id),
          countries: Array.isArray(entry.countries) ? entry.countries.map((code) => String(code)) : [],
        })),
        statuses: APPLICATION_STATUSES,
      });
    }

    /* owner-only: is the application mail armed, and did the last one land?
     * The password is never part of this response. */
    if (p === "/api/notifications/status" && req.method === "GET") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { ok: false, error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { ok: false, error: "owner-only" });
      return send(res, 200, { ok: true, ...notifierStatus() });
    }
    if (p === "/api/notifications/test" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { ok: false, error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { ok: false, error: "owner-only" });
      if (enforceRateLimit(req, res, "notification-test", 5, 60 * 60 * 1000)) return;
      const result = await sendTestNotification(`Requested by ${who.user}.`);
      return result.ok
        ? send(res, 200, { ok: true })
        : send(res, 502, { ok: false, error: String(result.error || "delivery-failed").slice(0, 300) });
    }

    /* ── Sales applications — public create + verify, owner list ── */
    if (p === "/api/applications" && req.method === "POST") {
      /* Hiring is worldwide now, and applicants often share one address behind
       * a carrier NAT, a campus, or a café router. Twelve an hour still stops
       * a script from filling the queue, but it no longer turns away the
       * fourth real applicant behind one mobile network. */
      if (enforceRateLimit(req, res, "application-create", 12, 60 * 60 * 1000)) return;
      const rec = await body(req);
      // allow CORS from forge-mode-jobs static site; no token needed to apply
      const existing = readJson("applications.json", []);
      const n = normalizeApplication(rec || {}, existing);
      if (n.error) return send(res, 400, { ok: false, error: n.error });
      const forwarded = forwardedClientIp(req);
      n.app.ip = str(forwarded || req.socket?.remoteAddress, 60) || undefined;
      // Never disclose or re-issue an earlier stamp based only on an email
      // address; every submission receives a fresh server-minted code.
      const all = Array.isArray(existing) ? existing : [];
      all.unshift(n.app);
      if (all.length > 2000) all.splice(2000);
      writeJson("applications.json", all);
      send(res, 200, { ok: true, code: n.app.code, application: { code: n.app.code, name: n.app.name, createdAt: n.app.createdAt, status: n.app.status } });
      /* Tell the owner somebody applied — after the applicant already has
       * their stamp, so a mail server that is down can never cost us an
       * application. Worldwide applicants arrive outside office hours. */
      void notifyApplication(n.app, {
        marketLabel: hiringMarketLabel(n.app.market),
        languageLabel: hiringLanguageLabel(n.app.language),
        origin: hiringOrigin(),
      }).catch(() => {});
      return;
    }
    /* ── owner-only: register an applicant who applied elsewhere ──────
     * The old forge-mode-jobs site minted FM-APP stamps in the browser
     * and emailed them to the owner — those applications were never
     * recorded here, so the applicant's key verifies nowhere ("no stamp
     * found") through no fault of hers. This endpoint is how the owner
     * puts her in the system without making her apply again: pass her
     * name/email and, if known, the exact legacy stamp she already
     * holds, and that stamp becomes a real, verifiable record. Without
     * a legacy stamp the server mints a fresh key and the owner hands
     * her that instead. Owner-only on purpose: honoring a stamp the
     * server did not mint is an owner decision, never a public one —
     * the public form above still refuses caller-chosen codes. */
    if (p === "/api/applications/import" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { ok: false, error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { ok: false, error: "owner-only" });
      if (enforceRateLimit(req, res, "application-import", 20, 60 * 60 * 1000)) return;
      const rec = await body(req);
      const name = str(rec.name || rec["Full Name"] || rec.fullName, 120);
      const email = str(rec.email || rec.Email, 200).toLowerCase();
      if (!name) return send(res, 400, { ok: false, error: "name-required" });
      if (!email || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(email)) return send(res, 400, { ok: false, error: "email-required" });
      const legacy = normalizeAppCode(rec.legacyCode || rec.code || rec.stamp || "").slice(0, 48);
      if (legacy && (!APP_CODE_RE.test(legacy) || legacy === "FM-APP-DEMO01")) {
        return send(res, 400, { ok: false, error: "invalid-code" });
      }
      const wantedStatus = str(rec.status, 20).toLowerCase();
      if (wantedStatus && !["pending", "approved", "onboarded"].includes(wantedStatus)) {
        return send(res, 400, { ok: false, error: "invalid-status" });
      }
      const existing = readJson("applications.json", []);
      const allExisting = Array.isArray(existing) ? existing : [];
      const pubOf = (app) => ({ code: app.code, name: app.name, email: app.email, createdAt: app.createdAt, status: app.status });
      /* Idempotent by stamp, then by email: re-registering someone who
       * is already in the system returns the existing record instead of
       * minting a second queue position for the same person. */
      if (legacy) {
        const hit = findApplication(legacy);
        if (hit) return send(res, 200, { ok: true, imported: false, existing: true, code: hit.code, application: pubOf(hit) });
      } else {
        const emailHit = allExisting.find((a) => String(a.email || "").toLowerCase() === email);
        if (emailHit) return send(res, 200, { ok: true, imported: false, existing: true, code: emailHit.code, application: pubOf(emailHit) });
      }
      const n = normalizeApplication({ ...rec, name, email, source: "jobs-site" }, allExisting);
      if (n.error) return send(res, 400, { ok: false, error: n.error });
      const app = n.app;
      if (legacy) app.code = legacy;
      /* The owner registering someone from a prior application IS the
       * recognition decision — default approved (the old jobs model
       * auto-approved on completion); the owner may pass a status. */
      app.status = wantedStatus || "approved";
      app.source = "owner-import";
      app.notes = "Registered by the owner from a prior application.";
      app.statusUpdatedAt = new Date().toISOString();
      app.statusUpdatedBy = who.user;
      /* Preserve her original queue position when the owner knows
       * roughly when she applied (the date on her application email). */
      const appliedAt = new Date(str(rec.appliedAt || rec.createdAt, 40));
      if (!Number.isNaN(appliedAt.getTime()) && appliedAt.getTime() <= Date.now()) {
        app.createdAt = appliedAt.toISOString();
      }
      const all = [...allExisting];
      all.unshift(app);
      if (all.length > 2000) all.splice(2000);
      writeJson("applications.json", all);
      return send(res, 200, { ok: true, imported: true, code: app.code, application: pubOf(app) });
    }
    if ((p === "/api/applications/verify" || p === "/api/intake/verify") && (req.method === "GET" || req.method === "POST")) {
      if (enforceRateLimit(req, res, "application-verify", 20, 15 * 60 * 1000)) return;
      let code = "";
      if (req.method === "GET") code = String(url.searchParams.get("code") || url.searchParams.get("key") || url.searchParams.get("stamp") || "").trim();
      else {
        const b = await body(req);
        code = String(b.code || b.key || b.stamp || "").trim();
      }
      if (!code) return send(res, 400, { ok: false, error: "code-required" });
      const normalizedCode = normalizeAppCode(code).slice(0, 48);
      if (!APP_CODE_RE.test(normalizedCode)) return send(res, 200, { ok: true, valid: false, code: normalizedCode });
      const hit = findApplication(normalizedCode);
      if (!hit) return send(res, 200, { ok: true, valid: false, code: normalizeAppCode(code) });
      // Verification itself does not change status; explicit access is counted below.
      return send(res, 200, {
        ok: true,
        valid: true,
        code: hit.code,
        application: { code: hit.code, name: hit.name, createdAt: hit.createdAt, status: hit.status },
      });
    }
    /* Owner-only: the hiring decision. Public applications arrive "pending";
     * nothing else in this system may approve, reject, or onboard a person. */
    if (p === "/api/applications/status" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { ok: false, error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { ok: false, error: "owner-only" });
      if (enforceRateLimit(req, res, "application-status", 200, 60 * 60 * 1000)) return;
      const rec = await body(req);
      const code = normalizeAppCode(rec.code || rec.key || rec.stamp).slice(0, 48);
      const status = str(rec.status, 20).toLowerCase();
      if (!code) return send(res, 400, { ok: false, error: "code-required" });
      if (!APPLICATION_STATUSES.includes(status)) return send(res, 400, { ok: false, error: "invalid-status" });
      const stored = readJson("applications.json", []);
      const all = Array.isArray(stored) ? stored : [];
      const idx = all.findIndex((application) => String(application.code || "").toUpperCase() === code);
      if (idx < 0) return send(res, 404, { ok: false, error: "not-found" });
      const notes = str(rec.notes, 500);
      all[idx] = {
        ...all[idx],
        status,
        statusUpdatedAt: new Date().toISOString(),
        statusUpdatedBy: who.user,
        notes: notes || all[idx].notes,
      };
      delete all[idx].statusNote;
      writeJson("applications.json", all);
      return send(res, 200, { ok: true, application: { code: all[idx].code, name: all[idx].name, status } });
    }
    if (p === "/api/applications" && req.method === "GET") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const all = readJson("applications.json", []);
      return send(res, 200, Array.isArray(all) ? all : []);
    }
    if (p === "/api/training/access" && req.method === "POST") {
      if (enforceRateLimit(req, res, "training-access", 20, 15 * 60 * 1000)) return;
      const rec = await body(req);
      const code = normalizeAppCode(rec.code || rec.key || rec.stamp).slice(0, 48);
      if (!code) return send(res, 400, { ok: false, error: "code-required" });
      if (!APP_CODE_RE.test(code)) return send(res, 200, { ok: false, error: "invalid-code" });
      const hit = findApplication(code);
      if (!hit) return send(res, 200, { ok: false, error: "invalid-code" });
      const storedApplications = readJson("applications.json", []);
      const all = Array.isArray(storedApplications) ? storedApplications : [];
      const idx = all.findIndex((a) => String(a.code).toUpperCase() === code);
      if (idx >= 0) {
        all[idx].trainingAccessedAt = new Date().toISOString();
        all[idx].trainingAccessCount = Number(all[idx].trainingAccessCount || 0) + 1;
        writeJson("applications.json", all);
      }
      return send(res, 200, { ok: true, code: hit.code });
    }
    if (p === "/api/training/manifest" && req.method === "GET") {
      if (enforceRateLimit(req, res, "training-manifest", 20, 15 * 60 * 1000)) return;
      const code = normalizeAppCode(String(url.searchParams.get("code") || "")).slice(0, 48);
      if (!code) return send(res, 400, { ok: false, error: "code-required" });
      if (!APP_CODE_RE.test(code)) return send(res, 200, { ok: false, valid: false, error: "invalid-code" });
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
      if (enforceRateLimit(req, res, `training-progress:${who.user}`, 60, 60 * 60 * 1000)) return;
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
        id: `GIFT-${crypto.randomBytes(16).toString("hex").toUpperCase()}`,
        userId: who.user,
        businessOrProjectName: name,
        specSiteUrl: "",
        builtAt: null,
        requestedAt: existing?.requestedAt || new Date().toISOString(),
      };
      // This is a neutral concept preview, not an editable or production site.
      // The URL is public; the random id reduces casual enumeration but is not access control.
      const built = await buildSpecSite({
        id: gift.id,
        businessName: name,
        city: "",
        industry: "",
      });
      gift.specSiteUrl = built.url;
      gift.builtAt = new Date().toISOString();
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
      gift.id = `GIFT-${crypto.randomBytes(16).toString("hex").toUpperCase()}`;
      const built = await buildSpecSite({
        id: gift.id,
        businessName: gift.businessOrProjectName,
        city: "",
        industry: "",
      });
      gift.specSiteUrl = built.url;
      gift.builtAt = new Date().toISOString();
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
      if (p === "/api/deals" && req.method === "GET") {
        const visible = isAdmin(who.role) ? deals : deals.filter((deal) => deal.rep === who.name || deal.rep === who.user);
        return send(res, 200, visible);
      }
      if (p === "/api/deals" && req.method === "POST") {
        if (enforceRateLimit(req, res, `deal-write:${who.user}`, 60, 60 * 60 * 1000)) return;
        const rec = await body(req);
        const i = rec && rec.id ? deals.findIndex((x) => x.id === String(rec.id)) : -1;
        const n = normalizeDeal(rec || {}, who, i >= 0 ? deals[i] : undefined);
        if (n.error) return send(res, n.code || 400, { ok: false, error: n.error, pricing: PRICING });
        if (i < 0 && deals.length >= 5000) return send(res, 503, { ok: false, error: "deal-history-capacity" });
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
      if (enforceRateLimit(req, res, "generate", 20, 60 * 1000)) return;
      const payload = await body(req);
      const out = await generateWithLocalModel(payload);
      if (!out) return send(res, 200, { content: null, engine: "offline", error: "local-model-unreachable" });
      return send(res, 200, out);
    }

    /* ── Sentinel monitoring ───────────────────────────────────────
     * A customer's manage key (minted once at registration) authenticates
     * every site-scoped route. Staff tokens are not accepted here and the
     * key is never echoed back by a read route. */
    if (p === "/api/sentinel/status" && req.method === "GET") {
      return send(res, 200, sentinel.publicStats());
    }

    if (p === "/api/sentinel/register" && req.method === "POST") {
      if (enforceRateLimit(req, res, "sentinel-register", 5, 60 * 60 * 1000)) return;
      const payload = await body(req);
      try {
        return send(res, 201, sentinel.registerSite(payload));
      } catch (error) {
        return send(res, Number(error?.statusCode) || 500, { error: error?.statusCode ? error.message : "internal-server-error" });
      }
    }

    /* Read-only API for Agency plans. One credential per monitor, so an
     * agency integration can poll status without sharing a staff login. */
    if (p.startsWith("/api/sentinel/v1/sites/") && req.method === "GET") {
      const site = sentinel.authenticate(String(req.headers["x-sentinel-key"] || ""));
      if (!site) return send(res, 401, { error: "invalid-sentinel-key" });
      const requested = p.slice("/api/sentinel/v1/sites/".length).replace(/\/+$/, "");
      if (requested !== site.id) return send(res, 403, { error: "key-does-not-match-site" });
      const caps = sentinel.capabilities(sentinel.findSite(site.id));
      if (!caps.active || !caps.apiAccess) return send(res, 402, { error: "api-access-plan-required" });
      const scans = sentinel.scansFor(site.id, 5);
      return send(res, 200, {
        ok: true,
        site: sentinel.siteView(sentinel.findSite(site.id)),
        latestScan: scans[0] || null,
        scans,
      });
    }

    if (p.startsWith("/api/sentinel/site") || p === "/api/sentinel/verify" || p === "/api/sentinel/checkout") {
      const key = String(req.headers["x-sentinel-key"] || "");
      const site = sentinel.authenticate(key);
      if (!site) return send(res, 401, { error: "invalid-sentinel-key" });

      if (p === "/api/sentinel/verify" && req.method === "POST") {
        if (enforceRateLimit(req, res, "sentinel-verify", 20, 60 * 60 * 1000)) return;
        try {
          return send(res, 200, await sentinel.verifySite(site));
        } catch (error) {
          return send(res, Number(error?.statusCode) || 500, { error: error?.statusCode ? error.message : "internal-server-error" });
        }
      }

      if (p === "/api/sentinel/site" && req.method === "GET") {
        const state = sentinel.siteView(sentinel.findSite(site.id));
        return send(res, 200, {
          ok: true,
          site: state,
          signing: sentinel.signingSecrets(site),
          scans: sentinel.scansFor(site.id, 10),
          alerts: sentinel.alertsFor(site.id, 5),
        });
      }

      if (p === "/api/sentinel/site" && req.method === "POST") {
        if (enforceRateLimit(req, res, "sentinel-update", 20, 60 * 60 * 1000)) return;
        const payload = await body(req);
        try {
          const updated = sentinel.findSite(site.id);
          sentinel.updateSite(updated, payload);
          return send(res, 200, { ok: true, site: sentinel.siteView(updated), signing: sentinel.signingSecrets(updated) });
        } catch (error) {
          return send(res, Number(error?.statusCode) || 500, { error: error?.statusCode ? error.message : "internal-server-error" });
        }
      }

      if (p === "/api/sentinel/site" && req.method === "DELETE") {
        return send(res, 200, sentinel.deleteSite(site));
      }

      if (p === "/api/sentinel/site/scan" && req.method === "POST") {
        if (enforceRateLimit(req, res, "sentinel-scan-now", 30, 60 * 60 * 1000)) return;
        if (site.status !== "active") return send(res, 409, { error: "monitor-inactive" });
        try {
          const result = await sentinel.scanSite(sentinel.findSite(site.id), { reason: "manual" });
          return send(res, 200, {
            ok: true,
            site: sentinel.siteView(sentinel.findSite(site.id)),
            scan: result.scan,
          });
        } catch (error) {
          return send(res, Number(error?.statusCode) || 500, { error: error?.statusCode ? error.message : "internal-server-error" });
        }
      }

      if (p === "/api/sentinel/site/scans" && req.method === "GET") {
        const limit = Number(url.searchParams.get("limit") || 30);
        return send(res, 200, { ok: true, scans: sentinel.scansFor(site.id, limit) });
      }

      if (p === "/api/sentinel/site/alerts" && req.method === "GET") {
        const limit = Number(url.searchParams.get("limit") || 30);
        return send(res, 200, { ok: true, alerts: sentinel.alertsFor(site.id, limit) });
      }

      if (p === "/api/sentinel/site/repairs" && req.method === "GET") {
        return send(res, 200, { ok: true, repairs: sentinel.repairsFor(site.id) });
      }

      if (p.startsWith("/api/sentinel/site/repairs/") && req.method === "GET") {
        const repair = sentinel.findRepair(site.id, decodeURIComponent(p.slice("/api/sentinel/site/repairs/".length)));
        if (!repair || !repair.html) return send(res, 404, { error: "repair-preview-not-found" });
        res.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
          "x-content-type-options": "nosniff",
          "content-security-policy": "sandbox",
          "x-robots-tag": "noindex, nofollow, noarchive",
        });
        return res.end(repair.html);
      }

      if (p === "/api/sentinel/site/repair" && req.method === "POST") {
        if (enforceRateLimit(req, res, "sentinel-repair", 10, 60 * 60 * 1000)) return;
        try {
          return send(res, 200, { ok: true, repair: await sentinel.proposeRepair(sentinel.findSite(site.id)) });
        } catch (error) {
          return send(res, Number(error?.statusCode) || 500, { error: error?.statusCode ? error.message : "internal-server-error" });
        }
      }

      if (p === "/api/sentinel/site/deploy" && req.method === "POST") {
        if (enforceRateLimit(req, res, "sentinel-deploy", 10, 60 * 60 * 1000)) return;
        const payload = await body(req);
        try {
          const result = await sentinel.deployRepair(sentinel.findSite(site.id), str(payload.repairId, 40), { approved: payload.approved === true });
          return send(res, 200, result);
        } catch (error) {
          return send(res, Number(error?.statusCode) || 500, { error: error?.statusCode ? error.message : "internal-server-error" });
        }
      }

      if (p === "/api/sentinel/site/report" && req.method === "GET") {
        const html = sentinel.reportHtml(sentinel.findSite(site.id), { brand: url.searchParams.get("brand") || "" });
        res.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
          "x-content-type-options": "nosniff",
          "content-security-policy": "sandbox",
          "x-robots-tag": "noindex, nofollow, noarchive",
        });
        return res.end(html);
      }

      if (p === "/api/sentinel/checkout" && req.method === "POST") {
        if (enforceRateLimit(req, res, "sentinel-checkout", 10, 60 * 60 * 1000)) return;
        const payload = await body(req);
        try {
          const origin = publicCheckoutOrigin(req);
          return send(res, 200, await sentinel.createCheckout(sentinel.findSite(site.id), payload, origin));
        } catch (error) {
          return send(res, Number(error?.statusCode) || 500, { error: error?.statusCode ? error.message : "internal-server-error" });
        }
      }

      return send(res, 404, { error: "nope" });
    }

    if (p.startsWith("/api/sentinel/admin/")) {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });

      if (p === "/api/sentinel/admin/overview" && req.method === "GET") {
        return send(res, 200, sentinel.adminOverview());
      }
      if (p === "/api/sentinel/admin/tick" && req.method === "POST") {
        return send(res, 200, await sentinel.tick({ reason: "owner" }));
      }
      if (p === "/api/sentinel/admin/tier" && req.method === "POST") {
        const payload = await body(req);
        try {
          return send(res, 200, { ok: true, site: sentinel.adminSetTier(str(payload.siteId, 40), payload) });
        } catch (error) {
          return send(res, Number(error?.statusCode) || 500, { error: error?.statusCode ? error.message : "internal-server-error" });
        }
      }
      return send(res, 404, { error: "nope" });
    }

    /* ── Sentinel manual audit (stateless) ─────────────────────────── */
    if (p === "/api/sentinel/scan" && req.method === "POST") {
      if (enforceRateLimit(req, res, "sentinel-scan", 20, 60 * 1000)) return;
      const payload = await body(req);
      let html = typeof payload.html === "string" ? payload.html : "";
      if (payload.html !== undefined && typeof payload.html !== "string") return send(res, 400, { error: "invalid-html" });
      const urlToFetch = typeof payload.url === "string" ? payload.url.slice(0, 2048) : "";
      if (payload.url !== undefined && typeof payload.url !== "string") return send(res, 400, { error: "invalid-url" });
      if (!html && urlToFetch) {
        try { html = await fetchPublicHtml(urlToFetch); }
        catch (err) {
          const status = Number(err?.statusCode) || 502;
          return send(res, status, { error: err?.statusCode ? err.message : "fetch-failed", report: null });
        }
      }
      if (!html || html.length < 10) return send(res, 400, { error: "html-required" });
      if (Buffer.byteLength(html, "utf8") > MAX_REMOTE_HTML_BYTES) return send(res, 413, { error: "html-too-large" });
      const siteId = str(payload.siteId, 120) || undefined;
      const report = runAudit(html, { url: urlToFetch || undefined, siteId, manifest: payload.manifest || null });
      try {
        const existing = readJson("sentinel.json", []);
        const history = Array.isArray(existing) ? existing : [];
        history.unshift({
          at: new Date().toISOString(),
          siteId: report.siteId || siteId || "anonymous",
          url: urlToFetch || null,
          score: report.score,
          failures: report.failures,
          warnings: report.warnings,
          summary: report.summary,
          checks: report.checks.map((check) => ({ id: check.id, status: check.status, score: check.score })),
        });
        if (history.length > 200) history.splice(200);
        writeJson("sentinel.json", history);
      } catch (err) { console.error("[sentinel] history write failed:", err?.message || err); }
      return send(res, 200, { report, manifest: report.manifest });
    }

    if (p === "/api/sentinel/heal" && req.method === "POST") {
      if (enforceRateLimit(req, res, "sentinel-heal", 20, 60 * 1000)) return;
      const payload = await body(req);
      const html = payload.html;
      if (typeof html !== "string" || html.length < 10) return send(res, 400, { error: "html-required" });
      if (Buffer.byteLength(html, "utf8") > MAX_REMOTE_HTML_BYTES) return send(res, 413, { error: "html-too-large" });
      // Never trust a client-supplied report/check list; recompute it from the
      // bounded source HTML. An optional manifest is schema-validated by runAudit.
      const suppliedManifest = payload.manifest || payload.report?.manifest || null;
      const report = runAudit(html, { manifest: suppliedManifest });
      const result = healSite(html, report, { themeFallbackImage: "/images/brand-studio.jpg" });
      return send(res, 200, result);
    }

    if (p === "/api/sentinel/history" && req.method === "GET") {
      const storedHistory = readJson("sentinel.json", []);
      const history = Array.isArray(storedHistory) ? storedHistory : [];
      // Only admins see the full, operator-facing history. Anonymous users
      // and reps receive the same small summary projection.
      const who = whoWithRole(req);
      if (!who || !isAdmin(who.role)) {
        const publicHist = history.slice(0, 20).map((h) => ({ at: h.at, siteId: h.siteId, score: h.score, failures: h.failures, warnings: h.warnings, summary: h.summary }));
        return send(res, 200, publicHist);
      }
      return send(res, 200, history);
    }

    if (p === "/api/sentinel/stats" && req.method === "GET") {
      const storedHistory = readJson("sentinel.json", []);
      const history = Array.isArray(storedHistory) ? storedHistory : [];
      const avgScore = history.length ? Math.round(history.reduce((s, h) => s + (Number(h.score) || 0), 0) / history.length) : 0;
      const totalScans = history.length;
      const failing = history.filter((h) => (h.failures || 0) > 0).length;
      return send(res, 200, { totalScans, avgScore, failing, healthy: totalScans - failing, lastScan: history[0]?.at || null });
    }

    /* Owner-triggered run of the scheduled monitor (same job the interval
     * timer runs). Kept under the old route name so existing operator
     * runbooks still work; it now performs real scans of verified sites. */
    if (p === "/api/sentinel/autoscan" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      return send(res, 200, await sentinel.tick({ reason: "owner" }));
    }

    if (p === "/api/leads/submit" && req.method === "POST") {
      if (enforceRateLimit(req, res, "lead-submit", 8, 60 * 60 * 1000)) return;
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
      if (enforceRateLimit(req, res, "checkout", 8, 15 * 60 * 1000)) return;
      const input = await body(req);
      const calculated = calculateOrder(input);
      if (calculated.error) return send(res, calculated.status, { error: calculated.error });
      const order = calculated.order;
      const existingOrders = readJson("orders.json", []);
      const orders = Array.isArray(existingOrders) ? existingOrders : [];
      if (orders.some((existing) => existing.id === order.id || existing.orderId === order.id)) {
        return send(res, 409, { error: "order-id-already-used" });
      }
      // Do not delete historical customer orders to make room for a checkout.
      if (orders.length >= 1000) return send(res, 503, { error: "order-history-capacity" });

      const initial = {
        ...order,
        status: "processing",
        createdAt: new Date().toISOString(),
        manifestId: str(input.manifestId, 80) || undefined,
        chainRoot: str(input.chainRoot, 120) || undefined,
      };
      orders.unshift(initial);
      writeJson("orders.json", orders);

      let result = { url: null, reason: "stripe-not-configured" };
      if (process.env.STRIPE_SECRET_KEY) {
        try {
          const origin = publicCheckoutOrigin(req);
          result = await stripeCheckout(order, origin);
        } catch (err) {
          result = { url: null, reason: err?.statusCode ? err.message : "stripe-unavailable" };
        }
      } else {
        // Safety net: no API key, but the owner set a Payment Link — the
        // customer still gets a working pay button instead of a dead end.
        const fallback = checkoutFallbackUrl(order.orderId);
        if (fallback) result = { url: fallback, reason: undefined, via: "payment-link" };
      }
      const latest = readJson("orders.json", []);
      const savedOrders = Array.isArray(latest) ? latest : [];
      const saved = savedOrders.find((entry) => entry.id === order.id || entry.orderId === order.id);
      if (saved && saved.status !== "paid") saved.status = result.url ? "pending" : "demo";
      if (saved && result.via) saved.checkoutVia = result.via;
      writeJson("orders.json", savedOrders);
      return send(res, 200, result);
    }

    if (p === "/api/stripe-webhook" && req.method === "POST") {
      const raw = await rawBody(req);
      if (!verifyStripeSignature(raw, req.headers["stripe-signature"])) return send(res, 400, { error: "bad-signature" });
      let evt;
      try { evt = JSON.parse(raw.toString("utf8")); }
      catch { return send(res, 400, { error: "invalid-event" }); }
      /* Sentinel subscriptions are handled first: their events carry a
       * sentinel_site_id in metadata and never touch the order table. */
      try {
        const sentinelResult = sentinel.applyStripeEvent(evt);
        if (sentinelResult.handled) return send(res, 200, { received: true });
      } catch (error) {
        console.error("[sentinel] subscription event failed:", error?.message || error);
        return send(res, 500, { error: "sentinel-event-failed" });
      }
      const session = evt?.data?.object;
      const paymentSucceeded = evt?.type === "checkout.session.async_payment_succeeded" ||
        (evt?.type === "checkout.session.completed" && session?.payment_status === "paid");
      if (paymentSucceeded && process.env.STRIPE_SECRET_KEY && session && typeof session.client_reference_id === "string") {
        const orders = readJson("orders.json", []);
        const list = Array.isArray(orders) ? orders : [];
        const hit = list.find((order) => order.id === session.client_reference_id || order.orderId === session.client_reference_id);
        const expectedMode = hit?.plan === "membership" ? "subscription" : "payment";
        const expectedLiveMode = process.env.STRIPE_SECRET_KEY.startsWith("sk_live_");
        const matchingSession = hit &&
          session.metadata?.order_id === hit.orderId &&
          session.mode === expectedMode &&
          session.currency === "usd" &&
          session.livemode === expectedLiveMode &&
          Number(session.amount_total) === Math.round(Number(hit.amount) * 100) &&
          typeof session.id === "string";
        // Stripe can deliver a payment before the checkout request finishes
        // saving its pending status. A verified matching event must not be
        // acknowledged and lost while that order is still processing.
        const eligibleStatus = hit && (hit.status === "processing" || hit.status === "pending" ||
          (hit.status === "paid" && hit.stripeSessionId === session.id));
        if (matchingSession && eligibleStatus) {
          hit.status = "paid";
          hit.paidAt = hit.paidAt || new Date().toISOString();
          hit.stripeSessionId = str(session.id, 120);
          writeJson("orders.json", list);
        }
      }
      return send(res, 200, { received: true });
    }

    if (p === "/api/login" && req.method === "POST") {
      if (enforceRateLimit(req, res, "login", 10, 15 * 60 * 1000)) return;
      const input = await body(req);
      const user = String(input.user || "").trim().toLowerCase().slice(0, 64);
      const pass = typeof input.pass === "string" ? input.pass : "";
      if (pass.length > 256) return send(res, 200, { ok: false, error: "Wrong username or password." });
      const acct = findUser(user);
      if (acct && process.env.NODE_ENV === "production" && LEGACY_BOOTSTRAP_USERS.has(acct.user) && !acct.passwordChangedAt && !acct.mustChangePassword) {
        return send(res, 503, { ok: false, error: "This legacy account needs an owner or server-operator reset before sign-in." });
      }
      const salt = acct?.salt || "forge-mode-dummy-login-salt";
      const test = crypto.pbkdf2Sync(pass, salt, 50000, 64, "sha512").toString("hex");
      if (!acct || !safeEqual(test, acct.hash)) return send(res, 200, { ok: false, error: "Wrong username or password." });
      return send(res, 200, {
        ok: true,
        token: issueToken(acct.user, acct.name),
        name: acct.name,
        user: acct.user,
        role: acct.role || "staff",
        mustChangePassword: acct.mustChangePassword === true,
      });
    }

    if (p === "/api/me" && (req.method === "GET" || req.method === "POST")) {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      return send(res, 200, {
        ok: true,
        user: who.user,
        name: who.name,
        role: who.role,
        email: who.account?.email || "",
        mustChangePassword: who.account?.mustChangePassword === true,
      });
    }

    /* ── research bridge — Forge Mode Research → Build Studio ───────
     * Socket 1 of INTEGRATION_HANDOFF.md. The portal is fetched
     * server-side only; a token never reaches the browser. Every route
     * here is staff-or-above, because the envelopes contain a business's
     * contact details and an unreleased pitch.
     *
     * When the portal is not configured these answer with a named
     * reason ("research-not-configured") rather than an empty list, so
     * the console can say what is wrong instead of showing a rep a
     * blank screen that looks like "no candidates exist".
     *
     * The Sales Console door (docs/SALES_CONSOLE_PIPELINE.md): a rep+
     * staff session OR a verified sales key. The key is the FM-APP stamp
     * the Jobs application minted — verified here against the stored
     * application, never by shape alone, and never for a rejected
     * applicant. Key callers get the pool, batch requests and publishes;
     * staff-only surfaces (admin, queue internals, hiring decisions)
     * stay account-gated elsewhere.                                     */
    if (p.startsWith("/api/research/")) {
      const researchCaller = () => {
        const who = whoWithRole(req);
        if (who && tierOf(who.role) >= 2) {
          return { via: "account", id: who.user, user: who.user, name: who.user, role: who.role };
        }
        const key = normalizeAppCode(req.headers["x-fm-sales-key"] || "");
        if (key && APP_CODE_RE.test(key)) {
          const hit = findApplication(key);
          if (hit && String(hit.status || "") !== "rejected") {
            return { via: "sales-key", id: `key:${hit.code}`, name: hit.name || "", code: hit.code };
          }
        }
        return who ? { denied: "rep-or-above" } : { denied: "auth" };
      };
      const caller = researchCaller();
      if (caller.denied === "auth") return send(res, 401, { error: "auth" });
      if (caller.denied) return send(res, 403, { error: caller.denied });
      const displayName = caller.via === "account" ? caller.user : caller.name || "Sales-key rep";
      /* Internal owner ids (a full sales key for key callers) never leave
       * the server; list routes return only the public fields. */
      const publicRow = (row) => {
        const { requestedById, publishedById, ...rest } = row || {};
        return rest;
      };

      if (p === "/api/research/status" && req.method === "GET") {
        const st = researchStatus();
        /* Key holders learn that research is live and where it comes
         * from — not the portal's address or whether its token is set. */
        return send(res, 200, caller.via === "sales-key" ? { ...st, base: null, tokenSet: false } : st);
      }

      if (p === "/api/research/feed" && req.method === "GET") {
        if (enforceRateLimit(req, res, "research-feed", 60, 60 * 1000)) return;
        const force = url.searchParams.get("refresh") === "1";
        const result = await getFeed({ force });
        return send(res, result.ok ? 200 : 502, result);
      }

      if (p.startsWith("/api/research/intel/") && req.method === "GET") {
        if (enforceRateLimit(req, res, "research-intel", 120, 60 * 1000)) return;
        const slug = decodeURIComponent(p.slice("/api/research/intel/".length)).replace(/\.json$/, "");
        const result = await getIntel(slug, { force: url.searchParams.get("refresh") === "1" });
        return send(res, result.ok ? 200 : result.reason === "invalid-slug" ? 400 : 502, result);
      }

      if (p === "/api/research/requests" && req.method === "POST") {
        if (enforceRateLimit(req, res, "research-request", 20, 15 * 60 * 1000)) return;
        const input = await body(req);
        const batch = normalizeResearchBatch(input);
        const result = await fileResearchRequest({
          ...input,
          requested_by: input.requested_by || displayName,
        });
        /* Recorded either way: a rep's request must not evaporate because
         * the server lacks a token. The console reads `filed` to know
         * whether the factory will actually see it. */
        const list = readJson("research-requests.json", []);
        const rows = Array.isArray(list) ? list : [];
        rows.unshift({
          id: uid(),
          business: batch.business || str(input.business, 120),
          city: batch.city || str(input.city, 80),
          trade: str(input.trade, 80),
          notes: String(input.notes ?? "").slice(0, 2000),
          ...(batch.isBatch ? { area: batch.area, radiusMiles: batch.radiusMiles, count: batch.count } : {}),
          requestedBy: displayName,
          requestedById: caller.id,
          via: caller.via,
          requestedAt: new Date().toISOString(),
          filed: result.ok === true,
          issue: result.url || null,
          issueNumber: result.number ?? null,
          failure: result.ok ? null : result.reason,
        });
        writeJson("research-requests.json", rows.slice(0, 500));
        return send(res, result.ok ? 200 : 502, result);
      }

      if (p === "/api/research/requests" && req.method === "GET") {
        const list = readJson("research-requests.json", []);
        const rows = (Array.isArray(list) ? list : [])
          .filter((row) => row.requestedById === caller.id || (!row.requestedById && caller.via === "account" && row.requestedBy === caller.user))
          .slice(0, 50)
          .map(publicRow);
        return send(res, 200, { ok: true, requests: rows });
      }

      /* ── publish — a packet leaves the console for the build ────────
       * "Publish" in the console means: this verified packet is handed
       * to Arena AI / the Build Studio to start building. The server
       * records who published what and when (the browser still builds
       * the paste-ready Arena prompt from the intel it fetched), and
       * refuses slugs the feed does not contain — a publish record for
       * an invented candidate would be a lie in the pipeline. */
      if (p === "/api/research/publish" && req.method === "POST") {
        if (enforceRateLimit(req, res, `research-publish:${caller.id}`, 30, 60 * 1000)) return;
        const input = await body(req);
        const slug = str(input.slug, 80).toLowerCase();
        if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(slug)) {
          return send(res, 400, { ok: false, reason: "invalid-slug" });
        }
        const feedResult = await getFeed();
        if (!feedResult.ok) return send(res, 502, { ok: false, reason: feedResult.reason || "research-unreachable" });
        const candidate = (feedResult.candidates || []).find((c) => c.slug === slug);
        if (!candidate) return send(res, 404, { ok: false, reason: "candidate-not-found" });
        const list = readJson("research-publish.json", []);
        const rows = Array.isArray(list) ? list : [];
        const record = {
          id: uid(),
          slug,
          name: candidate.name || slug,
          publishedBy: displayName,
          publishedById: caller.id,
          via: caller.via,
          publishedAt: new Date().toISOString(),
        };
        rows.unshift(record);
        writeJson("research-publish.json", rows.slice(0, 500));
        return send(res, 200, { ok: true, publish: publicRow(record) });
      }

      if (p === "/api/research/publish" && req.method === "GET") {
        const list = readJson("research-publish.json", []);
        const rows = (Array.isArray(list) ? list : [])
          .filter((row) => row.publishedById === caller.id)
          .slice(0, 100)
          .map(publicRow);
        return send(res, 200, { ok: true, publishes: rows });
      }

      return send(res, 404, { error: "not-found" });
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
      if (enforceRateLimit(req, res, `target-queue:${who.user}`, 20, 60 * 60 * 1000)) return;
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
      const existingForRep = out.filter((target) => target.repId === repId).length;
      if (existingForRep + rows.length > 1000 || out.length + rows.length > 10_000) return send(res, 409, { ok: false, error: "target-queue-capacity" });
      out.push(...rows);
      writeJson("targets.json", out);
      scheduleAutoBuild(); // builds within FM_PIPELINE_AUTO_DELAY_SECONDS instead of waiting for the nightly run
      return send(res, 200, { ok: true, queued: rows.length, source, autoBuild: AUTO_BUILD_ENABLED() });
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
      if (t.source === "demo") return send(res, 403, { ok: false, error: "demo-target-not-contactable" });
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
      if (t.source === "demo") return send(res, 403, { ok: false, error: "demo-target-not-contactable" });
      if (!isAdmin(who.role) && t.repId !== who.user) return send(res, 403, { ok: false, error: "not-your-target" });
      if (t.status !== "downloaded") return send(res, 400, { ok: false, error: "download-the-packet-first" });
      if (rec.outcome !== "declined") return send(res, 400, { ok: false, error: "sold-happens-by-logging-the-sale" });
      t.status = "declined";
      t.outcomeLoggedAt = new Date().toISOString();
      t.outcomeNote = str(rec.note, 500);
      writeJson("targets.json", arr);
      return send(res, 200, { ok: true, target: queueView(t, { admin: true }) });
    }

    /* ── sales bots (server/salesBots.mjs) ───────────────────────────
     * The website assistant is public and rate-limited. It answers, and it
     * captures a lead only with explicit consent. The rep copilot drafts
     * messages for a rep to review; it never sends anything.          */
    if (p === "/api/assistant/chat" && req.method === "POST") {
      if (enforceRateLimit(req, res, "assistant-chat", 30, 10 * 60 * 1000)) return;
      const payload = await body(req);
      const out = await assistantReply(payload?.messages, { pricing: PRICING, membershipAvailable: membershipCheckoutAvailable() });
      if (out.error) return send(res, 400, { ok: false, error: out.error });
      return send(res, 200, { ok: true, disclosure: ASSISTANT_DISCLOSURE, ...out });
    }
    if (p === "/api/assistant/lead" && req.method === "POST") {
      if (enforceRateLimit(req, res, "assistant-lead", 5, 60 * 60 * 1000)) return;
      const payload = await body(req);
      const out = captureAssistantLead(payload && typeof payload === "object" ? payload : {});
      if (!out.ok) return send(res, 400, { ok: false, error: out.error });
      void notifyAssistantLead(out.lead).catch(() => undefined);
      return send(res, 200, { ok: true, id: out.lead.id, consent: { version: CONSENT_VERSION, recorded: true } });
    }
    if (p === "/api/assistant/leads" && req.method === "GET") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const rows = readJson("assistant_leads.json", []);
      return send(res, 200, Array.isArray(rows) ? rows : []);
    }
    if (p.startsWith("/api/targets/") && p.endsWith("/copilot") && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isRepOrAbove(who.role)) return send(res, 403, { error: "rep-only" });
      if (enforceRateLimit(req, res, `copilot:${who.user}`, 60, 60 * 60 * 1000)) return;
      const id = decodeURIComponent(p.slice("/api/targets/".length, -"/copilot".length));
      const list = readJson("targets.json", []);
      const t = (Array.isArray(list) ? list : []).find((x) => x.id === id);
      if (!t) return send(res, 404, { ok: false, error: "no-such-target" });
      if (t.source === "demo") return send(res, 403, { ok: false, error: "demo-target-not-contactable" });
      if (!isAdmin(who.role) && t.repId !== who.user) return send(res, 403, { ok: false, error: "not-your-target" });
      if (!["ready", "downloaded", "declined"].includes(t.status)) return send(res, 400, { ok: false, error: `not-draftable-${t.status}` });
      const drafts = copilotDrafts(t, {
        repName: who.account?.name || who.name || "",
        pricing: PRICING,
        siteUrl: t.specSiteUrl || "",
      });
      return send(res, 200, { ok: true, drafts, includesContact: false });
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
        .filter((s) => (rep ? s.repId === rep || s.coRepId === rep : true))
        .map((s) => rep && s.coRepId === rep && s.repId !== rep
          ? { ...s, commissionBase: s.coCommissionTotal, commissionTotal: s.coCommissionTotal, isSharedPartnerView: true }
          : s)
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
      if (t.source === "demo") return send(res, 403, { ok: false, error: "demo-target-not-contactable" });
      // trainees may only close their own field-practice targets (dossier §5);
      // reps close their own; admins close for anyone
      if (!isAdmin(who.role) && t.repId !== who.user) return send(res, 403, { ok: false, error: "not-your-target" });
      if (!["ready", "downloaded"].includes(t.status)) return send(res, 400, { ok: false, error: "target-already-" + t.status });
      if (!["template", "custom"].includes(rec.kind)) return send(res, 400, { ok: false, error: "invalid-deal-kind" });
      const custom = rec.kind === "custom";
      const pagesNum = Number(rec.pages);
      const pages = custom ? null : Number.isInteger(pagesNum) && pagesNum >= 1 && pagesNum <= 10 ? pagesNum : null;
      if (!custom && pages === null) return send(res, 400, { ok: false, error: "valid-page-count-required" });
      const catalogPrice = custom ? null : Number(PRICING.pagePricing?.[String(pages)]);
      const rawAmount = Number(rec.amount);
      const suppliedAmount = Number.isFinite(rawAmount) ? round2(rawAmount) : 0;
      const amount = custom ? suppliedAmount : catalogPrice;
      if (!(amount > 0) || !Number.isFinite(amount)) return send(res, 400, { ok: false, error: "amount-required" });
      if (amount > SALE_SANITY_MAX) return send(res, 400, { ok: false, error: "amount-unreasonable" });
      if (!custom && suppliedAmount !== amount) return send(res, 400, { ok: false, error: "template-price-mismatch" });
      if (custom && amount < PRICING.customBuildMinimum) return send(res, 400, { ok: false, error: `custom-minimum-${PRICING.customBuildMinimum}` });
      // The current customer offer has no tiered monthly plans. Ignore
      // client-supplied monthly tiers. Shared sales require a second active
      // representative account; partner commission is calculated server-side.
      const monthlyTier = null;
      const coRepId = str(rec.coRepId, 40).toLowerCase();
      if (coRepId && !isRepOrAbove(who.role)) return send(res, 403, { ok: false, error: "team-sales-rep-account-required" });
      if (coRepId && coRepId === t.repId) return send(res, 400, { ok: false, error: "team-partner-must-be-another-rep" });
      if (coRepId && !users().some((account) => account.user === coRepId && account.role === "rep")) {
        return send(res, 400, { ok: false, error: "team-partner-not-active-rep" });
      }
      const c = commissionFor(amount, monthlyTier, custom);
      const teamCut = coRepId ? teamCommissionFor(amount) : null;
      const personalCommission = teamCut?.each ?? c.total;
      const now = new Date().toISOString();
      const sale = {
        id: uid("S"),
        repId: t.repId,
        coRepId: coRepId || null,
        targetId: t.id,
        business: t.businessName,
        amount: c.amount,
        kind: custom ? "custom" : "template",
        pages,
        monthlyTier,
        commissionBase: personalCommission,
        commissionBonus: teamCut ? 0 : c.bonus,
        commissionTotal: personalCommission,
        commissionPool: teamCut?.pool ?? c.total,
        coCommissionTotal: teamCut?.each ?? null,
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
      if (sale.paidAt) return send(res, 200, { ok: true, already: true, sale });
      /* Money-in guardrails (same discipline as /api/orders/mark-paid).
       * A sale is self-logged at catalog list price, so it cannot be trusted
       * as money. Paying it out requires the amount that actually arrived and
       * a unique payment reference. Commission is then recomputed on what was
       * received, so a discount never inflates a rep's payout. */
      const input = await body(req);
      const received = Math.round(Number(input.amountReceived) * 100) / 100;
      const listAmount = Math.round(Number(sale.amount) * 100) / 100;
      if (!Number.isFinite(received) || received <= 0 || received > listAmount) {
        return send(res, 400, { ok: false, error: "amount-invalid", max: listAmount });
      }
      const reference = str(input.reference, 80).trim();
      if (reference.length < 3) return send(res, 400, { ok: false, error: "reference-required" });
      const referenceKey = reference.toLowerCase();
      const storedOrders = readJson("orders.json", []);
      const orderList = Array.isArray(storedOrders) ? storedOrders : [];
      /* Optional link to the customer order this money came from. That order
       * must already be paid with this exact reference and amount, and it can
       * back only one live sale. */
      const linkId = str(input.orderId, 48).trim().toUpperCase();
      const linked = linkId
        ? orderList.find((o) => String(o.id || "").toUpperCase() === linkId || String(o.orderId || "").toUpperCase() === linkId)
        : null;
      if (linkId) {
        if (!linked || linked.status !== "paid") return send(res, 400, { ok: false, error: "order-not-paid" });
        if (String(linked.paidReference || "").toLowerCase() !== referenceKey) return send(res, 400, { ok: false, error: "reference-does-not-match-order" });
        if (Math.round(Number(linked.paidAmount) * 100) !== Math.round(received * 100)) return send(res, 400, { ok: false, error: "amount-does-not-match-order" });
        if (arr.some((s) => s !== sale && s.orderId === linked.id && !s.reversedAt)) return send(res, 409, { ok: false, error: "order-already-linked" });
      }
      const usedElsewhere =
        arr.some((s) => s !== sale && String(s.paidReference || "").toLowerCase() === referenceKey) ||
        orderList.some((o) => o !== linked && String(o.paidReference || "").toLowerCase() === referenceKey);
      if (usedElsewhere) return send(res, 409, { ok: false, error: "reference-already-used" });
      /* 1099 gate: every rep who would receive money needs a W-9 on file. A
       * rep with no account is also refused, so the default is "no payout". */
      const payees = [...new Set([sale.repId, sale.coRepId].filter(Boolean))];
      const noW9 = payees.filter((u) => findUser(u)?.w9OnFile !== true);
      if (noW9.length) return send(res, 409, { ok: false, error: "w9-missing", users: noW9 });
      const cut = sale.coRepId ? teamCommissionFor(received) : null;
      const base = cut ? cut.each : round2(received * PRICING.commissionRate);
      const bonus = cut ? 0 : Number(sale.commissionBonus) || 0;
      sale.projectedCommissionTotal = sale.commissionTotal;
      sale.amountReceived = received;
      sale.commissionBase = base;
      sale.commissionBonus = bonus;
      sale.commissionTotal = round2(base + bonus);
      sale.commissionPool = cut ? cut.pool : sale.commissionTotal;
      if (cut) sale.coCommissionTotal = cut.each;
      sale.paidReference = reference;
      sale.orderId = linked ? linked.id : null;
      sale.paidBy = str(who.name || who.user, 80);
      sale.paidAt = new Date().toISOString();
      writeJson("sales.json", arr);
      checkTrainingGate(sale.repId); // first verified sale opens the gate
      return send(res, 200, { ok: true, sale });
    }

    /* ── reversals: refunds, chargebacks, voided sales ──────────────
     * Owner-only. A reversal zeroes the commission. Money already paid out to
     * the rep stays on the record as a clawback to recover. */
    if (p.startsWith("/api/sales/") && p.endsWith("/reverse") && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const id = decodeURIComponent(p.slice("/api/sales/".length, -"/reverse".length));
      const sales = readJson("sales.json", []);
      const arr = Array.isArray(sales) ? sales : [];
      const sale = arr.find((s) => s.id === id);
      if (!sale) return send(res, 404, { ok: false, error: "no-such-sale" });
      if (sale.reversedAt) return send(res, 200, { ok: true, already: true, sale });
      const input = await body(req);
      const kind = str(input.kind, 20).trim().toLowerCase();
      if (!["refund", "chargeback", "void"].includes(kind)) return send(res, 400, { ok: false, error: "kind-invalid" });
      const reference = str(input.reference, 80).trim();
      if (sale.paidAt && reference.length < 3) return send(res, 400, { ok: false, error: "reference-required" });
      if (reference) {
        const key = reference.toLowerCase();
        const storedOrders = readJson("orders.json", []);
        const used =
          arr.some((s) => String(s.reversalReference || "").toLowerCase() === key) ||
          (Array.isArray(storedOrders) ? storedOrders : []).some((o) => String(o.refundReference || "").toLowerCase() === key);
        if (used) return send(res, 409, { ok: false, error: "reference-already-used" });
      }
      reverseSale(sale, { kind, reference, note: input.note, by: who.name || who.user, now: new Date().toISOString() });
      writeJson("sales.json", arr);
      return send(res, 200, { ok: true, sale });
    }

    /* ── additions — the upsell pipeline (dossier §6) ───────────────
     * Same engine as the base sale: catalog prices auto-fill
     * (page $75 / feature $150, 25% to the rep), custom goes to
     * `quoted` until the owner or rep submits an owner-approved price; the API
     * applies a $1,000,000 sanity ceiling.
     * The app blocks build status until an owner records verified payment.
     * It records shipped status and commission; it does not collect the
     * addition payment or issue an automatic rep payout.             */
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
      if (enforceRateLimit(req, res, `addition-create:${who.user}`, 60, 60 * 60 * 1000)) return;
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
      const additionRows = Array.isArray(list) ? list : [];
      if (additionRows.length >= 5000) return send(res, 503, { ok: false, error: "addition-history-capacity" });
      additionRows.unshift(addition);
      writeJson("additions.json", additionRows);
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
      // pricing override — owner-approved custom quote, subject to sanity ceiling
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
        if (rec.buildStatus === "shipped") a.shippedAt = new Date().toISOString(); // owner handles payout separately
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
        ? (repParam ? [repParam] : [...new Set([...sales.flatMap((s) => [s.repId, s.coRepId]), ...additions.map((a) => a.repId)])].filter(Boolean))
        : [who.user];
      const out = reps.map((rep) => {
        const mySales = sales
          .filter((s) => s.repId === rep || s.coRepId === rep)
          .map((s) => s.coRepId === rep && s.repId !== rep
            ? { ...s, commissionBase: s.coCommissionTotal, commissionTotal: s.coCommissionTotal, isSharedPartnerView: true }
            : s)
          .sort((a, b) => (b.closedAt || "").localeCompare(a.closedAt || ""));
        const myAdditions = additions.filter((a) => a.repId === rep).sort((a, b) => (b.requestedAt || "").localeCompare(a.requestedAt || ""));
        const sum = (xs, k) => round2(xs.reduce((s, x) => s + (Number(x[k]) || 0), 0));
        const shippedAdditions = myAdditions.filter((a) => a.buildStatus === "shipped");
        return {
          rep,
          sales: mySales,
          additions: myAdditions,
          totals: {
            salesVolume: sum(mySales.filter((s) => !s.reversedAt), "amount"),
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
          const mySales = sArr
            .filter((s) => s.repId === a.user || s.coRepId === a.user)
            .map((s) => s.coRepId === a.user && s.repId !== a.user
              ? { ...s, commissionTotal: s.coCommissionTotal }
              : s);
          return {
            user: a.user,
            targetsToday: mine.filter((t) => t.readyAt && new Date(t.readyAt).getTime() >= startOfDay.getTime()).length,
            ready: mine.filter((t) => t.status === "ready").length,
            downloaded: mine.filter((t) => t.status === "downloaded").length,
            sold,
            declined,
            noContact,
            engagement: decided + noContact > 0 ? Math.round((decided / (decided + noContact)) * 100) : null,
            salesVolume: round2(mySales.filter((x) => !x.reversedAt).reduce((s, x) => s + (Number(x.amount) || 0), 0)),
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
    if (p === "/api/team/commission-partners" && req.method === "GET") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isRepOrAbove(who.role)) return send(res, 403, { error: "rep-only" });
      const partners = users()
        .filter((account) => account.role === "rep" && account.user !== who.user)
        .map((account) => ({ user: account.user, name: account.name }))
        .sort((a, b) => a.name.localeCompare(b.name));
      return send(res, 200, partners);
    }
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
      if (pass.length < 12 || pass.length > 256) return send(res, 400, { ok: false, error: "password-must-be-12-to-256-chars" });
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
        mustChangePassword: true,
        passwordResetAt: now,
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

    /* Owner records that a rep's W-9 is on file. Commission cannot be marked
     * paid to a rep without it. Only a boolean is stored; the form itself,
     * which holds a taxpayer ID, stays with the owner's tax records. */
    if (p === "/api/team/w9" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const rec = await body(req);
      const accounts = users();
      const acct = accounts.find((a) => a.user === String(rec.user || "").trim().toLowerCase());
      if (!acct) return send(res, 404, { ok: false, error: "no-such-user" });
      if (acct.role !== "rep") return send(res, 400, { ok: false, error: "not-a-rep" });
      acct.w9OnFile = rec.onFile === true;
      acct.w9RecordedAt = acct.w9OnFile ? new Date().toISOString() : null;
      acct.w9RecordedBy = str(who.name || who.user, 80);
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

    /* Password management: a user can change their own password with the
     * current password (or set a first password using a temporary credential).
     * An owner can issue a one-time reset for someone else; it is revoked from
     * all existing sessions and forced to change on next sign-in. */
    if (p === "/api/change-password" && req.method === "POST") {
      const who = checkToken(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (enforceRateLimit(req, res, `password-change:${who.user}`, 8, 15 * 60 * 1000)) return;
      const rec = await body(req);
      const next = typeof rec.next === "string" ? rec.next : "";
      const current = typeof rec.current === "string" ? rec.current : "";
      if (next.length < 12 || next.length > 256 || current.length > 256) {
        return send(res, 400, { ok: false, error: "password-must-be-12-to-256-chars" });
      }
      const accounts = users();
      const me = accounts.find((a) => a.user === who.user);
      if (!me) return send(res, 200, { ok: false, error: "Account not found." });
      const otherUser = String(rec.user || "").trim().toLowerCase();
      const resettingOther = !!otherUser && otherUser !== me.user;
      let target = me;

      if (resettingOther) {
        if (!isAdmin(me.role)) return send(res, 200, { ok: false, error: "Only the owner can reset other accounts." });
        if (typeof rec.newUsername === "string" && rec.newUsername.trim()) {
          return send(res, 400, { ok: false, error: "A reset cannot also rename the target account." });
        }
        const found = accounts.find((a) => a.user === otherUser);
        if (!found) return send(res, 200, { ok: false, error: `No account named “${otherUser}”.` });
        target = found;
      } else if (me.mustChangePassword === true && current.length === 0) {
        // The caller proved possession of the temporary password at login.
      } else {
        const test = hashPassword(current, me.salt);
        if (!safeEqual(test, me.hash)) return send(res, 200, { ok: false, error: "Current password didn't match." });
      }

      let nextUsername = "";
      if (typeof rec.newUsername === "string" && rec.newUsername.trim()) {
        if (target !== me || resettingOther) return send(res, 400, { ok: false, error: "Only your own username can be changed." });
        if (me.role !== "owner") return send(res, 403, { ok: false, error: "Only the owner can change the owner username." });
        nextUsername = rec.newUsername.trim().toLowerCase();
        if (!/^[a-z0-9._-]{3,40}$/.test(nextUsername)) {
          return send(res, 400, { ok: false, error: "username-must-be-3-to-40-safe-characters" });
        }
        if (accounts.some((a) => a !== me && a.user === nextUsername)) {
          return send(res, 409, { ok: false, error: "username-taken" });
        }
      }

      const isSelfChange = target === me;
      target.salt = crypto.randomBytes(16).toString("hex");
      target.hash = hashPassword(next, target.salt);
      target.tokenVersion = (Number(target.tokenVersion) || 0) + 1;
      target.passwordResetAt = new Date().toISOString();
      target.mustChangePassword = !isSelfChange;
      if (isSelfChange) {
        if (nextUsername) target.user = nextUsername;
        target.passwordChangedAt = target.passwordResetAt;
      } else {
        delete target.passwordChangedAt;
      }
      saveUsers(accounts);
      const sessionToken = isSelfChange ? issueToken(target.user, target.name) : undefined;
      return send(res, 200, {
        ok: true,
        ...(sessionToken ? { token: sessionToken, user: target.user, mustChangePassword: false } : {}),
      });
    }

    if (p === "/api/codes/validate" && req.method === "GET") {
      if (enforceRateLimit(req, res, "discount-validation", 60, 60 * 1000)) return;
      const code = String(url.searchParams.get("code") || "").trim().slice(0, 64);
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
      if (enforceRateLimit(req, res, "order-lookup", 20, 15 * 60 * 1000)) return;
      const id = String(url.searchParams.get("id") || "").trim().toUpperCase().slice(0, 48);
      const who = String(url.searchParams.get("email") || url.searchParams.get("phone") || "").trim().toLowerCase().slice(0, 200);
      if (!/^FM-[A-F0-9]{32}$/.test(id) || !who) return send(res, 400, { error: "id-and-contact-required" });
      const storedOrders = readJson("orders.json", []);
      const all = Array.isArray(storedOrders) ? storedOrders : [];
      const norm = (v) => String(v || "").replace(/[^\d]/g, "");
      const isEmailQuery = who.includes("@");
      const hit = all.find((o) => {
        if (String(o.id || "").toUpperCase() !== id) return false;
        const form = o.form || {};
        const email = String(form.customerEmail || "").trim().toLowerCase();
        const phone = norm(form.customerPhone || "");
        const queryPhone = norm(who);
        return isEmailQuery
          ? !!email && email === who
          : phone.length >= 10 && queryPhone.length >= 10 && phone.slice(-10) === queryPhone.slice(-10);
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

    /* owner-only: confirm a payment the webhook did not see (payment-link
     * fallback, phone payment, cash in hand). The owner looked at real money
     * first — this endpoint only records that fact on the books. */
    if (p === "/api/orders/mark-paid" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const input = await body(req);
      const id = str(input.id, 48).toUpperCase();
      if (!/^FM-[A-F0-9]{32}$/.test(id)) return send(res, 400, { error: "invalid-order-id" });
      const stored = readJson("orders.json", []);
      const list = Array.isArray(stored) ? stored : [];
      const hit = list.find((o) => o.id === id || o.orderId === id);
      if (!hit) return send(res, 404, { error: "not-found" });
      if (hit.status === "paid") return send(res, 200, { ok: true, already: true, id: hit.id });
      if (hit.status === "refunded") return send(res, 409, { ok: false, error: "order-refunded" });
      /* Money-in guardrails. Marking an order paid is the moment a build is
       * released, so it must be tied to real money: the exact amount that
       * arrived and a unique payment reference (Cash App payment ID, etc.).
       * One payment reference can only ever settle one order. */
      const received = Math.round(Number(input.amountReceived) * 100) / 100;
      if (!Number.isFinite(received) || Math.round(received * 100) !== Math.round(Number(hit.amount) * 100)) {
        return send(res, 400, { error: "amount-mismatch", expected: Number(hit.amount) });
      }
      const reference = str(input.reference, 80).trim();
      if (reference.length < 3) return send(res, 400, { error: "reference-required" });
      const referenceKey = reference.toLowerCase();
      if (list.some((o) => o !== hit && String(o.paidReference || "").toLowerCase() === referenceKey)) {
        return send(res, 409, { error: "reference-already-used" });
      }
      hit.status = "paid";
      hit.paidAt = new Date().toISOString();
      hit.paidVia = "manual";
      hit.paidBy = str(who.name || who.user, 80);
      hit.paidAmount = received;
      hit.paidReference = reference;
      writeJson("orders.json", list);
      return send(res, 200, { ok: true, id: hit.id });
    }

    /* Refund a paid order (owner-only). The order leaves "paid", so the build
     * stays locked, and every sale linked to it is reversed in the same step.
     * Refunds are recorded here; the money itself moves in Stripe or the bank. */
    if (p === "/api/orders/refund" && req.method === "POST") {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      const input = await body(req);
      const id = str(input.id, 48).toUpperCase();
      if (!/^FM-[A-F0-9]{32}$/.test(id)) return send(res, 400, { error: "invalid-order-id" });
      const stored = readJson("orders.json", []);
      const list = Array.isArray(stored) ? stored : [];
      const hit = list.find((o) => o.id === id || o.orderId === id);
      if (!hit) return send(res, 404, { error: "not-found" });
      if (hit.status === "refunded") return send(res, 200, { ok: true, already: true, id: hit.id });
      if (hit.status !== "paid") return send(res, 400, { error: "order-not-paid" });
      const reference = str(input.reference, 80).trim();
      if (reference.length < 3) return send(res, 400, { error: "reference-required" });
      const key = reference.toLowerCase();
      const salesStored = readJson("sales.json", []);
      const salesList = Array.isArray(salesStored) ? salesStored : [];
      const used =
        list.some((o) => o !== hit && String(o.refundReference || "").toLowerCase() === key) ||
        salesList.some((s) => s.orderId !== hit.id && String(s.reversalReference || "").toLowerCase() === key);
      if (used) return send(res, 409, { error: "reference-already-used" });
      const now = new Date().toISOString();
      const by = str(who.name || who.user, 80);
      hit.status = "refunded";
      hit.refundedAt = now;
      hit.refundReference = reference;
      hit.refundNote = str(input.note, 300);
      hit.refundedBy = by;
      writeJson("orders.json", list);
      let reversed = 0;
      for (const sale of salesList) {
        if (sale.orderId === hit.id && !sale.reversedAt) {
          reverseSale(sale, { kind: "refund", reference, note: `order ${hit.id} refunded`, by, now });
          reversed += 1;
        }
      }
      if (reversed) writeJson("sales.json", salesList);
      return send(res, 200, { ok: true, id: hit.id, status: "refunded", salesReversed: reversed });
    }

    /* authenticated collections */
    const coll = { "/api/orders": "orders.json", "/api/leads": "leads.json", "/api/codes": "codes.json", "/api/sentinel/history-full": "sentinel.json" }[p];
    if (coll) {
      const who = whoWithRole(req);
      if (!who) return send(res, 401, { error: "auth" });
      if (!isAdmin(who.role)) return send(res, 403, { error: "owner-only" });
      if (req.method === "GET") {
        const rows = readJson(coll, []);
        return send(res, 200, Array.isArray(rows) ? rows : []);
      }
      if (req.method === "POST") {
        if (p === "/api/orders" || p === "/api/sentinel/history-full") return send(res, 405, { error: "method-not-allowed" });
        const rec = await body(req);
        const rawRows = readJson(coll, []);
        const all = Array.isArray(rawRows) ? rawRows : [];
        if (p === "/api/leads") {
          const id = str(rec.id, 64);
          if (!id) return send(res, 400, { error: "lead-id-required" });
          const lead = {
            id,
            code: str(rec.code, 32),
            business: str(rec.business, 200),
            city: str(rec.city, 120),
            industry: str(rec.industry, 100),
            privatelyOwned: truthy(rec.privatelyOwned),
            established5yr: truthy(rec.established5yr),
            weakWebPresence: truthy(rec.weakWebPresence),
            notes: str(rec.notes, 3000),
            stage: ["researched", "built", "called", "won", "lost"].includes(rec.stage) ? rec.stage : "researched",
            owner: str(rec.owner, 100) || who.name,
            createdAt: validIso(rec.createdAt) || new Date().toISOString(),
          };
          const i = all.findIndex((row) => row.id === id);
          if (i >= 0) all[i] = { ...all[i], ...lead };
          else all.unshift(lead);
        } else {
          const code = str(rec.code, 32).toUpperCase();
          const kind = ["discount", "staff", "lead"].includes(rec.kind) ? rec.kind : null;
          const value = Number(rec.value);
          if (!kind || !/^[A-Z0-9-]{2,32}$/.test(code)) return send(res, 400, { error: "invalid-code" });
          if (kind === "discount" && (!Number.isFinite(value) || value <= 0 || value > 100)) return send(res, 400, { error: "invalid-discount" });
          const row = { code, kind, ...(kind === "discount" ? { value } : {}), note: str(rec.note, 300), createdAt: validIso(rec.createdAt) || new Date().toISOString() };
          const i = all.findIndex((entry) => String(entry.code || "").toUpperCase() === code);
          if (i >= 0) all[i] = row;
          else all.unshift(row);
        }
        writeJson(coll, all.slice(0, 2000));
        return send(res, 200, { ok: true });
      }
      return send(res, 405, { error: "method-not-allowed" });
    }

    /* Spec pages are public previews. Share a personalized page only
     * with appropriate permission. Old revisions are retired rather than
     * serving generated business claims that were never verified.       */
    if (p.startsWith("/specs/") && req.method === "GET") {
      const relative = decodeURIComponent(p.slice("/specs/".length)).replace(/\\/g, "/").replace(/^\/+/, "");
      const root = path.resolve(SPEC_SITES_DIR);
      const candidate = path.resolve(root, relative);
      let full = "";
      try {
        const realRoot = fs.realpathSync(root);
        const realCandidate = fs.realpathSync(candidate);
        if (isPathInside(root, candidate) && isPathInside(realRoot, realCandidate) && fs.statSync(realCandidate).isFile()) full = realCandidate;
      } catch {}
      if (full) {
        const html = fs.readFileSync(full, "utf8");
        if (!html.includes('<meta name="forge-spec-revision" content="2">')) {
          res.writeHead(410, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "x-robots-tag": "noindex, nofollow, noarchive" });
          return res.end("<!doctype html><meta charset=utf-8><title>Preview retired</title><main style='font-family:sans-serif;max-width:42rem;margin:4rem auto;padding:1rem'><h1>This preview has been retired</h1><p>Its draft content may not have been verified. Ask Forge Mode Development to generate a current concept preview before sharing it.</p></main>");
        }
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "x-robots-tag": "noindex, nofollow, noarchive" });
        return res.end(html);
      }
      res.writeHead(404, { "content-type": "text/html; charset=utf-8", "x-content-type-options": "nosniff", "x-robots-tag": "noindex, nofollow, noarchive" });
      return res.end("<!doctype html><meta charset=utf-8><title>Preview not found</title><main style='font-family:sans-serif;text-align:center;padding:4rem'><h1>Preview not found</h1><p>Forge Mode Development</p></main>");
    }

    if (p.startsWith("/api/")) return send(res, 404, { error: "nope" });
    return serveStatic(req, res, url.pathname);
  } catch (e) {
    if (res.headersSent || res.writableEnded) return res.destroy();
    const status = Number(e?.statusCode) || (e instanceof URIError || e instanceof SyntaxError ? 400 : 500);
    if (status >= 500) console.error("[api] request failed:", e?.stack || e);
    const error = status === 413 ? "request-too-large" : status === 400 ? (e?.message || "invalid-request") : "internal-server-error";
    return send(res, status, { error });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`forge api on :${PORT} — sentinel monitoring ${sentinel.enabled ? "enabled" : "disabled"}`);
  const mail = configureNotifier(process.env);
  console.log(mail.configured
    ? `[notify] application mail armed — ${mail.host}:${mail.port} → ${mail.to.join(", ")}`
    : `[notify] application mail OFF (${mail.reason}) — set FM_SMTP_HOST, FM_NOTIFY_TO, FM_NOTIFY_FROM; see docs/GLOBAL_HIRING_ROLLOUT.md`);
  startPipelineScheduler();
  if (sentinel.enabled) {
    sentinel.start();
    const state = sentinel.status();
    console.log(`[sentinel] scheduler every ${state.tickSeconds}s — ${state.sites.active} active, ${state.sites.pending} pending verification, ${state.sites.paused} paused`);
    console.log(state.billing
      ? "[sentinel] subscription billing armed (Stripe)"
      : "[sentinel] subscription billing OFF — monitoring runs on trials and owner grants until STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET are set");
  } else {
    console.log("[sentinel] monitoring disabled by FM_SENTINEL_ENABLED");
  }
});
