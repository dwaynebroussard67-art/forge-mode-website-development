/* ── Research bridge — Forge Mode Research → Build Studio ─────────────
 *
 * The research factory produces, per candidate:
 *
 *   <base>/feed.json              index of candidates
 *   <base>/intel/<slug>.json      one envelope per candidate
 *   <base>/intel/<slug>.json      schema "forge-mode-intel/1"
 *
 * Contract: dwaynebroussard67-art/Forge-mode-research,
 * `INTEGRATION_HANDOFF.md` §1.
 *
 * Three rules this module exists to enforce:
 *
 *   1. **The portal is fetched server-side, never from the browser.** The
 *      deployed portal sits behind access control, and a token shipped to
 *      the client is a token handed to every visitor. The browser calls
 *      our own `/api/research/*`; this module is the only thing that ever
 *      touches the portal URL or its credential.
 *
 *   2. **A malformed envelope is rejected, not passed through.** The
 *      console renders `sections.why_md` as the pitch and
 *      `verification` as trust badges. Serving a half-built envelope
 *      would put invented confidence in front of a customer, so the
 *      shape is checked at the boundary (validateFeed / validateIntel).
 *
 *   3. **Nothing here invents research.** If the portal is unreachable or
 *      unconfigured, every entry point says so. It never falls back to
 *      guessed data, and it never caches a failure as if it were a
 *      result.
 *
 * Configuration (server env only — see server/.env.example):
 *   FM_RESEARCH_PORTAL_BASE   e.g. https://research.forgemodedevelopment.com
 *   FM_RESEARCH_PORTAL_TOKEN  optional bearer token, if the portal is gated
 *   FM_RESEARCH_CACHE_MS      feed cache lifetime, default 300000 (5 min)
 *   FM_RESEARCH_BUNDLED       "false" disables the vendored snapshot below
 *
 * Bundled snapshot: when no portal base is configured, the bridge serves
 * `research-data/` in this repo (feed + intel vendored from the research
 * factory, PR #47) through the same validation as a live portal. One site
 * therefore carries its own evidence-backed pool with no second deploy,
 * while a configured live portal always wins — and fails loud when down
 * instead of silently serving the older snapshot.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FEED_SCHEMA = "forge-mode-feed/1";
const INTEL_SCHEMA = "forge-mode-intel/1";
const CANDIDATE_FIELDS = ["slug", "name", "city", "state", "category", "phone", "founded_year", "packet", "intel"];
const INTEL_TOP = ["schema", "generated", "source", "business", "contact", "verification", "sections", "markdown"];
const INTEL_SECTIONS = ["identity_md", "params_md", "web_audit_md", "why_md", "outreach_md", "site_plan_md", "evidence_md"];
const PARAMETERS = ["privately owned", "5+ years in business", "no strong web presence"];

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;

export const researchBase = () => String(process.env.FM_RESEARCH_PORTAL_BASE || "").replace(/\/+$/, "");
export const researchToken = () => String(process.env.FM_RESEARCH_PORTAL_TOKEN || "");
export const cacheMs = () => Math.max(0, Number(process.env.FM_RESEARCH_CACHE_MS ?? 300000) || 0);
export const researchConfigured = () => researchBase().length > 0;
export const bundledEnabled = () => String(process.env.FM_RESEARCH_BUNDLED ?? "true").toLowerCase() !== "false";
export const BUNDLED_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "research-data");

/* Bundled reads are validated exactly like portal reads — vendoring a
 * snapshot must never become a way to smuggle a malformed envelope past
 * the boundary. A missing/unreadable snapshot is "not configured", the
 * same named reason a missing portal base used to produce. */
let bundledFeedCache = null;
function readBundledJson(rel) {
  try {
    return JSON.parse(fs.readFileSync(path.join(BUNDLED_DIR, rel), "utf8"));
  } catch {
    return null;
  }
}
export function bundledFeed() {
  if (!bundledEnabled()) return null;
  if (!bundledFeedCache) {
    const data = readBundledJson("feed.json");
    if (!data) return null;
    bundledFeedCache = data;
  }
  return bundledFeedCache;
}
export function bundledIntel(slug) {
  if (!bundledEnabled() || !SLUG_RE.test(String(slug || ""))) return null;
  return readBundledJson(path.join("intel", `${slug}.json`));
}
export const bundledAvailable = () => bundledFeed() !== null;

/* ── cache ───────────────────────────────────────────────────────────
 * ETag-aware. A 304 refreshes the age so a quiet portal does not
 * re-download the feed on every console open, while a changed feed is
 * picked up on the next poll. Failures are never stored. */
const cache = { feed: null, intel: new Map() };

export function clearResearchCache() {
  cache.feed = null;
  cache.intel.clear();
  bundledFeedCache = null;
}

function cacheFresh(entry, ttl) {
  return entry && Date.now() - entry.at < ttl;
}

async function portalFetch(path, { etag } = {}) {
  const base = researchBase();
  if (!base) return { ok: false, reason: "research-not-configured" };

  let url;
  try {
    url = new URL(base + path);
  } catch {
    return { ok: false, reason: "research-base-invalid" };
  }
  /* Only http(s), and only to the configured host — the base is server env
   * and never client input, but a bad value should fail closed. */
  if (!["http:", "https:"].includes(url.protocol)) return { ok: false, reason: "research-base-invalid" };

  const headers = { accept: "application/json", "user-agent": "forge-mode-website-development/research-bridge" };
  const token = researchToken();
  if (token) headers.authorization = `Bearer ${token}`;
  if (etag) headers["if-none-match"] = etag;

  let r;
  try {
    r = await fetch(url.href, { headers, signal: AbortSignal.timeout(15000), redirect: "follow" });
  } catch (err) {
    /* Distinguish "we cannot reach it" from "it said no". Both stop the
     * pipeline; only one is the owner's misconfiguration. */
    return { ok: false, reason: "research-unreachable", detail: String(err?.cause?.code || err?.message || err).slice(0, 120) };
  }

  if (r.status === 304) return { ok: true, notModified: true, etag: r.headers.get("etag") || etag };
  if (r.status === 401 || r.status === 403) return { ok: false, reason: "research-unauthorized", status: r.status };
  if (r.status === 404) return { ok: false, reason: "research-not-found", status: 404 };
  if (!r.ok) return { ok: false, reason: "research-error", status: r.status };

  let json;
  try {
    json = await r.json();
  } catch {
    return { ok: false, reason: "research-malformed", detail: "response was not JSON" };
  }
  return { ok: true, json, etag: r.headers.get("etag") || undefined };
}

/* ── contract validation ─────────────────────────────────────────────
 * Minimum bar to be worth showing a rep. Returns a list of problems so
 * the caller can report exactly what is wrong with which candidate
 * rather than a blanket failure. */
export function validateFeed(data) {
  const problems = [];
  if (!data || typeof data !== "object") return ["feed is not an object"];
  if (data.schema !== FEED_SCHEMA) problems.push(`schema is ${JSON.stringify(data.schema)}, expected ${FEED_SCHEMA}`);
  if (!Array.isArray(data.candidates)) {
    problems.push("candidates is not an array");
    return problems;
  }
  data.candidates.forEach((c, i) => {
    const label = c?.slug ? `candidates[${i}] (${c.slug})` : `candidates[${i}]`;
    for (const field of CANDIDATE_FIELDS) {
      if (!(field in (c || {}))) problems.push(`${label} is missing ${field}`);
    }
    if (c?.slug && !SLUG_RE.test(c.slug)) problems.push(`${label} has an unusable slug`);
    for (const field of ["slug", "name"]) {
      if (c && typeof c[field] !== "string") problems.push(`${label}.${field} is not a string`);
    }
    /* Packet and intel paths must be relative — an absolute URL here would
     * mean the portal is telling us to fetch somewhere else entirely. */
    for (const field of ["packet", "intel"]) {
      const v = c?.[field];
      if (typeof v === "string" && (/^[a-z]+:/i.test(v) || v.startsWith("//") || v.includes(".."))) {
        problems.push(`${label}.${field} must be a relative path inside the portal`);
      }
    }
  });
  return problems;
}

export function validateIntel(data, slug) {
  const problems = [];
  if (!data || typeof data !== "object") return ["intel is not an object"];
  for (const key of INTEL_TOP) {
    if (!(key in data)) problems.push(`missing top-level key: ${key}`);
  }
  if (data.schema !== INTEL_SCHEMA) problems.push(`schema is ${JSON.stringify(data.schema)}, expected ${INTEL_SCHEMA}`);
  if (data.source?.slug && slug && data.source.slug !== slug) {
    problems.push(`source.slug is ${JSON.stringify(data.source.slug)} but the file requested was ${slug}`);
  }
  if (data.sections && typeof data.sections === "object") {
    for (const key of INTEL_SECTIONS) {
      const v = data.sections[key];
      if (typeof v !== "string" || !v.trim()) problems.push(`sections.${key} is empty`);
    }
  } else {
    problems.push("sections is not an object");
  }
  /* The pitch is the thing a rep reads aloud. An envelope without it is
   * not usable in a call, however well-formed the rest is. */
  if (typeof data.markdown !== "string" || !data.markdown.trim()) problems.push("markdown fallback is empty");
  if (data.verification && typeof data.verification === "object") {
    for (const p of PARAMETERS) {
      if (!(p in data.verification)) problems.push(`verification is missing "${p}"`);
    }
  } else {
    problems.push("verification is not an object");
  }
  return problems;
}

/* ── public reads ──────────────────────────────────────────────────── */

/* The bundled snapshot, through the same contract check as a live feed.
 * Returns a getFeed-shaped result, or the reason there is nothing to serve. */
function bundledFeedResult() {
  const data = bundledFeed();
  if (!data) return { ok: false, reason: "research-not-configured" };
  const problems = validateFeed(data);
  if (problems.length) {
    return { ok: false, reason: "research-contract-violation", problems: problems.slice(0, 20), generated: data.generated || null, source: "bundled" };
  }
  const candidates = Array.isArray(data.candidates) ? data.candidates : [];
  return {
    ok: true,
    source: "bundled",
    schema: data.schema,
    generated: data.generated || null,
    count: candidates.length,
    candidates,
  };
}

export async function getFeed({ force = false } = {}) {
  if (!researchConfigured()) {
    const bundled = bundledFeedResult();
    if (!bundled.ok) return bundled;
    /* Refreshing a snapshot means re-reading the vendored files; the TTL
     * cache still applies so a console poll does not re-validate the
     * whole feed on every open. */
    const ttl = cacheMs();
    if (!force && cacheFresh(cache.feed, ttl) && cache.feed.value.source === "bundled") {
      return { ok: true, cached: true, ...cache.feed.value };
    }
    cache.feed = { etag: undefined, at: Date.now(), value: bundled };
    return { ok: true, cached: false, ...bundled };
  }
  const ttl = cacheMs();
  if (!force && cacheFresh(cache.feed, ttl)) {
    return { ok: true, cached: true, ...cache.feed.value };
  }

  const res = await portalFetch("/feed.json", { etag: cache.feed?.etag });
  if (!res.ok) return res;

  if (res.notModified && cache.feed) {
    cache.feed.at = Date.now();
    return { ok: true, cached: true, ...cache.feed.value };
  }

  const problems = validateFeed(res.json);
  const candidates = Array.isArray(res.json?.candidates) ? res.json.candidates : [];
  /* A feed that parses but violates the contract is reported, not
   * silently served with the bad rows filtered out — the owner needs to
   * know the factory drifted. */
  if (problems.length) {
    return { ok: false, reason: "research-contract-violation", problems: problems.slice(0, 20), generated: res.json?.generated || null };
  }

  const value = { schema: res.json.schema, generated: res.json.generated || null, count: candidates.length, candidates, source: "portal" };
  cache.feed = { etag: res.etag, at: Date.now(), value };
  return { ok: true, cached: false, ...value };
}

export async function getIntel(slug, { force = false } = {}) {
  if (!SLUG_RE.test(String(slug || ""))) return { ok: false, reason: "invalid-slug" };
  if (!researchConfigured()) {
    const data = bundledIntel(slug);
    if (!data) return { ok: false, reason: bundledAvailable() ? "research-not-found" : "research-not-configured" };
    const problems = validateIntel(data, slug);
    if (problems.length) {
      return { ok: false, reason: "research-contract-violation", problems: problems.slice(0, 20), source: "bundled" };
    }
    cache.intel.set(slug, { etag: undefined, at: Date.now(), value: data });
    return { ok: true, cached: false, source: "bundled", intel: data };
  }

  const ttl = cacheMs();
  const hit = cache.intel.get(slug);
  if (!force && cacheFresh(hit, ttl)) return { ok: true, cached: true, intel: hit.value };

  const res = await portalFetch(`/intel/${slug}.json`, { etag: hit?.etag });
  if (!res.ok) return res;
  if (res.notModified && hit) {
    hit.at = Date.now();
    return { ok: true, cached: true, intel: hit.value };
  }

  const problems = validateIntel(res.json, slug);
  if (problems.length) {
    return { ok: false, reason: "research-contract-violation", problems: problems.slice(0, 20) };
  }

  cache.intel.set(slug, { etag: res.etag, at: Date.now(), value: res.json });
  return { ok: true, cached: false, source: "portal", intel: res.json };
}

/* ── research requests → the factory's queue (socket 2) ──────────────
 * A rep asking for a business to be researched must never need a GitHub
 * account. The request lands as an issue with the `research-queue` label
 * in the research repo; the owner runs the factory against that queue.
 *
 * Deliberately NOT a webhook. `INTEGRATION_HANDOFF.md` §2: no webhook is
 * needed for v1, because candidate arrival is a normal feed poll. An
 * issue that gets filed and answered on the next factory run is the whole
 * mechanism.
 *
 * While this is unconfigured the request is still recorded locally with
 * status "not-filed", so a rep's work is never lost — it just does not
 * reach GitHub, and the console is told exactly that.
 */

export const githubRepo = () => String(process.env.FM_RESEARCH_REPO || "dwaynebroussard67-art/Forge-mode-research");
export const githubToken = () => String(process.env.GITHUB_TOKEN || "");
/* Server-side env only, never client input. Defaults to the real GitHub;
 * the override lets the request path be tested without a token or a
 * network route (scripts/test-research-bridge.mjs). */
export const githubApiBase = () => String(process.env.FM_GITHUB_API_BASE || "https://api.github.com").replace(/\/+$/, "");
export const requestsConfigured = () => githubToken().length > 0 && /^[\w.-]+\/[\w.-]+$/.test(githubRepo());

const requestCache = new Map();
export const lastRequestResult = (key) => requestCache.get(key) || null;

const ISSUE_LABEL = "research-queue";
const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

/* ── batch requests: "this area, this radius, this many businesses" ────
 * The console's Research tab asks for a *batch* — an area, a radius in
 * miles, and a target count (10–15 is the usual ask; the server accepts
 * 1–25) — instead of one named business. A batch request carries no
 * `business`; one is synthesized as its label so every downstream record
 * (issue title, local row, cache key) keeps working unchanged. The fixed
 * parameters do not move for a batch: the factory still verifies
 * privately owned + 5+ years + no strong web presence per business, and
 * logs misses honestly instead of padding the count. */
export const BATCH_DEFAULTS = { radiusMiles: 25, count: 15 };
export const BATCH_LIMITS = { radiusMiles: [1, 200], count: [1, 25] };

const clampInt = (v, [min, max], fallback) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
};

export function normalizeResearchBatch(input = {}) {
  const area = clean(input.area, 120) || clean(input.city, 120);
  const hasBatch =
    Boolean(clean(input.area, 120)) ||
    input.radiusMiles != null || input.radius_miles != null || input.radius != null ||
    input.count != null || input.targetCount != null || input.target_count != null;
  const radiusMiles = clampInt(input.radiusMiles ?? input.radius_miles ?? input.radius, BATCH_LIMITS.radiusMiles, BATCH_DEFAULTS.radiusMiles);
  const count = clampInt(input.count ?? input.targetCount ?? input.target_count, BATCH_LIMITS.count, BATCH_DEFAULTS.count);
  let business = clean(input.business, 120);
  if (!business && hasBatch && area) {
    business = `${count} businesses within ${radiusMiles} mi of ${area}`.slice(0, 120);
  }
  return {
    isBatch: hasBatch,
    business,
    city: area,
    area,
    radiusMiles,
    count,
    trade: clean(input.trade, 80),
    requestedBy: clean(input.requested_by, 60),
    notes: String(input.notes ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ").trim().slice(0, 2000),
  };
}

export async function fileResearchRequest(input = {}) {
  const batch = normalizeResearchBatch(input);
  const { business, city, trade, requestedBy, notes } = batch;

  /* Area first for batches: "25 mi / 15 businesses" with nowhere to
   * look is an area problem, not a missing-business problem. A plain
   * empty request is not a batch and still reports business-required. */
  if (batch.isBatch && !batch.area) return { ok: false, reason: "area-required", batch };
  if (!business) return { ok: false, reason: "business-required" };

  if (!requestsConfigured()) {
    return {
      ok: false,
      reason: githubToken() ? "research-repo-invalid" : "github-not-configured",
      message:
        "The request was recorded but not filed, because no GitHub token is configured on this server. " +
        "Set GITHUB_TOKEN (repo scope) so reps can file requests without a GitHub account.",
      ...(batch.isBatch ? { batch: { area: batch.area, radiusMiles: batch.radiusMiles, count: batch.count } } : {}),
    };
  }

  /* The body is what the factory operator reads before running the loop.
   * Keep it predictable: the same field table every time. */
  const body = [
    `**Requested by:** ${requestedBy || "(not given)"}`,
    `**Business:** ${business}`,
    `**City:** ${city || "(not given)"}`,
    `**Trade / category:** ${trade || "(not given)"}`,
    ...(batch.isBatch
      ? [
          "",
          "### Batch request (Sales Console → Research)",
          `**Area:** ${batch.area}`,
          `**Radius:** ${batch.radiusMiles} miles from the area`,
          `**Target:** up to ${batch.count} accepted research packets`,
          "",
          "Find privately owned businesses inside this radius that pass all three fixed parameters. " +
            "Produce one packet per accepted business and log every miss (unverified / rejected / duplicate) in the ledger — " +
            "never pad the count, and never relax a parameter to reach the target. Fewer verified packets with honest misses is a correct run.",
        ]
      : []),
    "",
    "### Notes from the rep",
    notes || "_(none)_",
    "",
    "### Definition of done",
    "- [ ] Three parameters verified: privately owned, 5+ years in business, no strong web presence",
    "- [ ] Evidence table cites a real source for every claim",
    ...(batch.isBatch
      ? [`- [ ] Up to ${batch.count} accepted packets delivered, or every shortfall explained by logged misses`]
      : []),
    "- [ ] `feed.json` and `intel/<slug>.json` regenerate and pass `tools/check_integration.py`",
    "",
    `_Filed by the Forge Mode console on behalf of a rep. Label \`${ISSUE_LABEL}\` is the queue._`,
  ].join("\n");
  const title = batch.isBatch
    ? `Research request: ${batch.count} businesses within ${batch.radiusMiles} mi of ${batch.area}`
    : `Research request: ${business}`;

  let r;
  try {
    r = await fetch(`${githubApiBase()}/repos/${githubRepo()}/issues`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${githubToken()}`,
        accept: "application/vnd.github+json",
        "content-type": "application/json",
        "user-agent": "forge-mode-website-development/research-bridge",
        "x-github-api-version": "2022-11-28",
      },
      body: JSON.stringify({ title, body, labels: [ISSUE_LABEL] }),
      signal: AbortSignal.timeout(15000),
    });
  } catch (err) {
    return { ok: false, reason: "github-unreachable", detail: String(err?.cause?.code || err?.message || err).slice(0, 120) };
  }

  if (r.status === 401) return { ok: false, reason: "github-unauthorized" };
  if (r.status === 403) return { ok: false, reason: "github-forbidden", message: "The token lacks repo scope, or the rate limit is exhausted." };
  if (r.status === 404) return { ok: false, reason: "github-repo-not-found", message: `Token cannot see ${githubRepo()}.` };
  if (r.status === 410) return { ok: false, reason: "github-issues-disabled" };
  if (!r.ok) {
    let detail = "";
    try { detail = (await r.json())?.message || ""; } catch {}
    return { ok: false, reason: "github-error", status: r.status, detail: String(detail).slice(0, 160) };
  }

  let issue = {};
  try { issue = await r.json(); } catch {}
  const result = {
    ok: true,
    number: issue.number ?? null,
    url: typeof issue.html_url === "string" ? issue.html_url : null,
    label: ISSUE_LABEL,
    ...(batch.isBatch ? { batch: { area: batch.area, radiusMiles: batch.radiusMiles, count: batch.count } } : {}),
  };
  requestCache.set(business.toLowerCase(), { ...result, at: new Date().toISOString() });
  return result;
}

/* ── reported state, for the console and /api/health ──────────────── */
export function researchStatus() {
  const bundled = bundledFeed();
  return {
    /* `configured` keeps its original meaning — a live portal base is set.
     * `source` says where packets actually come from right now. */
    configured: researchConfigured(),
    source: researchConfigured() ? "portal" : bundled ? "bundled" : "none",
    bundled: bundled
      ? { available: true, generated: bundled.generated || null, count: Array.isArray(bundled.candidates) ? bundled.candidates.length : 0 }
      : { available: false, generated: null, count: 0 },
    base: researchConfigured() ? researchBase() : null,
    tokenSet: Boolean(researchToken()),
    cacheSeconds: Math.round(cacheMs() / 1000),
    feedCached: Boolean(cache.feed),
    feedGenerated: cache.feed?.value?.generated || null,
    candidatesCached: cache.feed?.value?.candidates?.length ?? 0,
    intelCached: cache.intel.size,
    /* Socket 2 has its own configuration and its own failure mode, so it
     * reports separately rather than hiding behind `configured`. */
    requests: {
      configured: requestsConfigured(),
      repo: githubRepo(),
      tokenSet: Boolean(githubToken()),
    },
  };
}
