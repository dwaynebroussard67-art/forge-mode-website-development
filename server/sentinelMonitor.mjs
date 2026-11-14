/* Forge Sentinel — managed site monitoring.
 *
 * This is the operational half of Sentinel: a customer registers a site,
 * proves control of it, and the API then scans that URL on a schedule,
 * records every result, alerts on degradation, and can produce a repair
 * proposal for a human to review and deploy through the customer's own
 * deploy hook.
 *
 * Design rules this module keeps:
 *   • Nothing is monitored until the person registering it proves control by
 *     publishing a token on their site (meta tag or well-known file).
 *   • Every scan is a real HTTP request to the registered URL. We never
 *     synthesize a "customer site" from an order form (the old autoscan did;
 *     it was removed).
 *   • Secrets are minted once and stored as hashes where possible. The manage
 *     key is returned exactly once, at registration.
 *   • Repairs are proposals. Deployment happens only after an explicit
 *     approval and only to a deploy hook the customer configured.
 *   • All outbound requests go through fetchHtml/postJson injected by
 *     index.mjs so the SSRF checks in one place cover scans, verification
 *     and deploy hooks alike.
 *
 * The module has no imports besides node:crypto so it stays testable and the
 * audit/heal/notify implementations remain single-sourced in index.mjs.
 */
import crypto from "node:crypto";

const SITES_FILE = "sentinel_sites.json";
const SCANS_FILE = "sentinel_scans.json";
const ALERTS_FILE = "sentinel_alerts.json";
const REPAIRS_FILE = "sentinel_repairs.json";
const EVENTS_FILE = "sentinel_events.json";

const MAX_SITES = 500;
const MAX_SCANS_KEPT = 2000;
const SCANS_PER_SITE = 90;
const MAX_ALERTS_KEPT = 500;
const MAX_REPAIRS_KEPT = 40;
const MAX_EVENTS_KEPT = 500;
const MAX_STORED_REPAIR_BYTES = 700 * 1024;
const DEFAULT_TRIAL_DAYS = 14;
const DEFAULT_INTERVAL_MINUTES = 1440;
const WEEK_MINUTES = 7 * 24 * 60;

export const SENTINEL_TIERS = {
  watch: {
    id: "watch",
    label: "Sentinel Watch",
    fallbackPrice: 29,
    sites: 1,
    minIntervalMinutes: 60,
    heal: false,
    apiAccess: true,
    whiteLabel: false,
  },
  autoheal: {
    id: "autoheal",
    label: "Sentinel Auto-Heal",
    fallbackPrice: 79,
    sites: 1,
    minIntervalMinutes: 60,
    heal: true,
    apiAccess: true,
    whiteLabel: false,
  },
  agency: {
    id: "agency",
    label: "Agency Sentinel",
    fallbackPrice: 199,
    sites: 20,
    minIntervalMinutes: 15,
    heal: true,
    apiAccess: true,
    whiteLabel: true,
  },
};

const STATUS_ORDER = { healthy: 0, warning: 1, critical: 2, down: 3 };

const str = (value, max) => String(value ?? "").trim().slice(0, max);
const sha256 = (value) => crypto.createHash("sha256").update(String(value)).digest("hex");
const newId = (prefix, bytes = 6) => `${prefix}-${crypto.randomBytes(bytes).toString("hex").toUpperCase()}`;
const nowIso = () => new Date().toISOString();
const plusMinutes = (date, minutes) => new Date(new Date(date).getTime() + minutes * 60_000).toISOString();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function bad(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

/**
 * A site registered without a Forge provenance manifest is not defective for
 * lacking one. Reclassify only that check, and only when the failure is the
 * missing ledger, then recompute the aggregate. Everything else is untouched.
 */
function withoutManifestPenalty(report) {
  const check = report.checks?.find((entry) => entry.id === "provenance");
  if (!check || check.status !== "fail" || report.manifest) return report;
  const checks = report.checks.map((entry) => entry.id !== "provenance" ? entry : {
    ...entry,
    status: "warn",
    severity: "low",
    score: 70,
    evidence: [
      ...(entry.evidence || []),
      "No Forge provenance manifest on this page. This site was not registered as a Forge build, so the ledger is not applicable.",
    ],
    fixHint: "Optional: publish a Forge provenance manifest with the site.",
  });
  const passed = checks.filter((entry) => entry.status === "pass").length;
  const warnings = checks.filter((entry) => entry.status === "warn").length;
  const failures = checks.filter((entry) => entry.status === "fail").length;
  const score = Math.round(checks.reduce((sum, entry) => sum + entry.score, 0) / checks.length);
  return { ...report, checks, passed, warnings, failures, score };
}

export function levelForScan(scan) {
  if (!scan) return "warning";
  if (scan.status === "down" || scan.fetchOk === false) return "down";
  if ((scan.failures || 0) > 0) return "critical";
  if ((scan.score || 0) < 70) return "critical";
  if ((scan.warnings || 0) > 2 || (scan.score || 0) < 90) return "warning";
  return "healthy";
}

function normalizeInterval(minutes, tier) {
  const min = SENTINEL_TIERS[tier]?.minIntervalMinutes || 60;
  const value = Math.round(Number(minutes) || DEFAULT_INTERVAL_MINUTES);
  return Math.min(WEEK_MINUTES, Math.max(min, value));
}

function validWebhook(value, allowHttpOrigin = null) {
  const raw = str(value, 2048);
  if (!raw) return "";
  let url;
  try { url = new URL(raw); } catch { throw bad(400, "invalid-webhook-url"); }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw bad(400, "invalid-webhook-url");
  /* A hook receives site content; plain http is refused unless the operator
   * explicitly allowlisted that exact origin (self-hosted receiver / tests). */
  if (url.protocol === "http:" && !allowHttpOrigin?.(url.href)) throw bad(400, "https-webhook-required");
  return url.href;
}

/**
 * Create the Sentinel service. Dependencies are injected so there is exactly
 * one audit implementation, one SSRF-guarded fetcher, and one mailer.
 */
export function createSentinel(deps) {
  const env = deps.env || process.env;
  const read = (file, fallback) => deps.readJson(file, fallback);
  const write = (file, value) => deps.writeJson(file, value);

  const enabled = !/^(0|false|no|off)$/i.test(String(env.FM_SENTINEL_ENABLED ?? "true"));
  const tickSeconds = Math.min(3600, Math.max(15, Number(env.FM_SENTINEL_TICK_SECONDS || 60)));
  const trialDays = Math.min(90, Math.max(0, Number(env.FM_SENTINEL_TRIAL_DAYS ?? DEFAULT_TRIAL_DAYS)));
  const maxScansPerTick = Math.min(20, Math.max(1, Number(env.FM_SENTINEL_MAX_SCANS_PER_TICK || 5)));
  const allowOrigins = new Set(
    String(env.FM_SENTINEL_ALLOW_ORIGINS || "")
      .split(",").map((entry) => entry.trim()).filter(Boolean)
      .map((entry) => { try { return new URL(entry).origin; } catch { return ""; } })
      .filter(Boolean)
  );
  const allowHttpAnywhere = /^(1|true|yes)$/i.test(String(env.FM_SENTINEL_ALLOW_HTTP || ""));

  const pricing = () => {
    const tiers = deps.pricing?.sentinelTiers || {};
    return Object.fromEntries(Object.entries(SENTINEL_TIERS).map(([id, tier]) => {
      const configured = Number(tiers?.[id]?.price ?? tiers?.[id]);
      return [id, {
        ...tier,
        price: Number.isFinite(configured) && configured > 0 ? configured : tier.fallbackPrice,
        sites: Number(tiers?.[id]?.sites) || tier.sites,
      }];
    }));
  };

  const billingConfigured = () => Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET);
  const isTestOrigin = (url) => {
    try { return allowOrigins.has(new URL(url).origin); } catch { return false; }
  };

  /* ── storage helpers ─────────────────────────────────────────────── */

  const allSites = () => {
    const rows = read(SITES_FILE, []);
    return Array.isArray(rows) ? rows : [];
  };
  const saveSites = (rows) => write(SITES_FILE, rows.slice(0, MAX_SITES));
  const allScans = () => {
    const rows = read(SCANS_FILE, []);
    return Array.isArray(rows) ? rows : [];
  };
  const allAlerts = () => {
    const rows = read(ALERTS_FILE, []);
    return Array.isArray(rows) ? rows : [];
  };
  const allRepairs = () => {
    const rows = read(REPAIRS_FILE, []);
    return Array.isArray(rows) ? rows : [];
  };
  const logEvent = (siteId, kind, detail = {}) => {
    const rows = read(EVENTS_FILE, []);
    const list = Array.isArray(rows) ? rows : [];
    list.unshift({ id: newId("EV"), at: nowIso(), siteId, kind, detail });
    write(EVENTS_FILE, list.slice(0, MAX_EVENTS_KEPT));
  };

  function findSite(id) {
    return allSites().find((site) => site.id === id && site.status !== "deleted") || null;
  }

  function saveSite(site) {
    const rows = allSites();
    const index = rows.findIndex((row) => row.id === site.id);
    site.updatedAt = nowIso();
    if (index >= 0) rows[index] = site;
    else rows.unshift(site);
    saveSites(rows);
    return site;
  }

  /* ── entitlements ────────────────────────────────────────────────── */

  function entitlementState(site, at = new Date()) {
    const entitlement = site.entitlement || {};
    const now = new Date(at).getTime();
    if (entitlement.source === "owner") {
      return { active: true, tier: entitlement.tier || "agency", source: "owner", endsAt: null };
    }
    if (entitlement.source === "subscription") {
      const status = String(entitlement.subscriptionStatus || "active");
      const active = ["active", "trialing"].includes(status);
      return { active, tier: entitlement.tier || site.tier || "watch", source: "subscription", endsAt: null, status };
    }
    if (entitlement.source === "trial") {
      const endsAt = entitlement.endsAt || site.trialEndsAt || null;
      const active = Boolean(endsAt) && new Date(endsAt).getTime() > now;
      return { active, tier: "watch", source: "trial", endsAt };
    }
    return { active: false, tier: "none", source: "none", endsAt: null };
  }

  function capabilities(site) {
    const state = entitlementState(site);
    const tier = SENTINEL_TIERS[state.tier] || null;
    return {
      ...state,
      monitoring: state.active,
      heal: Boolean(state.active && tier?.heal),
      apiAccess: Boolean(state.active && tier?.apiAccess),
      whiteLabel: Boolean(state.active && tier?.whiteLabel),
      maxSites: state.active ? (tier?.sites || 1) : 0,
      intervalMinutes: site.intervalMinutes || DEFAULT_INTERVAL_MINUTES,
    };
  }

  /** Pause sites whose trial or subscription lapsed. Returns the updated site. */
  function enforceEntitlement(site) {
    const state = entitlementState(site);
    if (site.status === "active" && !state.active) {
      site.status = "paused";
      site.pauseReason = site.entitlement?.source === "trial" ? "trial-expired" : "subscription-required";
      site.nextScanAt = null;
      site.updatedAt = nowIso();
    }
    return site;
  }

  /* ── public views ────────────────────────────────────────────────── */

  function siteView(site) {
    const caps = capabilities(site);
    return {
      id: site.id,
      label: site.label,
      url: site.url,
      contactEmail: site.contactEmail,
      status: site.status,
      pauseReason: site.pauseReason || null,
      tier: caps.tier,
      entitlement: {
        source: caps.source,
        endsAt: caps.endsAt || null,
        status: caps.status || null,
      },
      capabilities: {
        monitoring: caps.monitoring,
        heal: caps.heal,
        apiAccess: caps.apiAccess,
        whiteLabel: caps.whiteLabel,
        maxSites: caps.maxSites,
      },
      intervalMinutes: site.intervalMinutes,
      nextScanAt: site.nextScanAt,
      lastScanAt: site.lastScanAt || null,
      lastScore: site.lastScore ?? null,
      lastStatus: site.lastStatus || null,
      lastSummary: site.lastSummary || null,
      consecutiveFailures: site.consecutiveFailures || 0,
      verifiedAt: site.verifiedAt || null,
      expectManifest: site.expectManifest === true,
      alerts: { email: site.alerts?.email !== false, webhook: Boolean(site.alerts?.webhook) },
      deploy: { configured: Boolean(site.deploy?.webhook), lastDeployAt: site.deploy?.lastDeployAt || null },
      createdAt: site.createdAt,
    };
  }

  function publicStats() {
    const sites = allSites().filter((site) => site.status !== "deleted");
    const scans = allScans();
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const last24 = scans.filter((scan) => new Date(scan.at).getTime() > dayAgo);
    return {
      ok: true,
      enabled,
      scheduler: Boolean(timer),
      tickSeconds,
      sites: {
        total: sites.length,
        active: sites.filter((site) => site.status === "active").length,
        pending: sites.filter((site) => site.status === "pending").length,
        paused: sites.filter((site) => site.status === "paused").length,
      },
      scans: {
        total: scans.length,
        last24h: last24.length,
        averageScore: last24.length
          ? Math.round(last24.reduce((sum, scan) => sum + (Number(scan.score) || 0), 0) / last24.length)
          : null,
      },
      lastScanAt: scans[0]?.at || null,
      billing: billingConfigured(),
      tiers: Object.fromEntries(Object.values(pricing()).map((tier) => [tier.id, {
        id: tier.id,
        label: tier.label,
        price: tier.price,
        sites: tier.sites,
        minIntervalMinutes: tier.minIntervalMinutes,
        heal: tier.heal,
        apiAccess: tier.apiAccess,
        whiteLabel: tier.whiteLabel,
      }])),
      trialDays,
      retention: { scansPerSite: SCANS_PER_SITE, alerts: MAX_ALERTS_KEPT },
    };
  }

  /* ── registration + verification ─────────────────────────────────── */

  function normalizeSiteUrl(input) {
    const raw = str(input, 2048);
    let url;
    try { url = new URL(raw); } catch { throw bad(400, "invalid-url"); }
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw bad(400, "invalid-url");
    if (url.protocol === "http:" && !allowHttpAnywhere && !isTestOrigin(url.href)) throw bad(400, "https-required");
    if (!isTestOrigin(url.href)) {
      if (url.port && url.port !== "80" && url.port !== "443") throw bad(400, "unsupported-port");
    }
    url.hash = "";
    if (url.pathname !== "/" || url.search) {
      // Scan the exact page the operator named; later scans reuse this URL.
      url.hash = "";
    }
    return url.href;
  }

  function sitesForContact(email) {
    return allSites().filter((site) => site.status !== "deleted" && String(site.contactEmail || "").toLowerCase() === email.toLowerCase());
  }

  function trialUsed(email) {
    return sitesForContact(email).some((site) => site.entitlement?.source === "trial" &&
      Boolean(site.entitlement?.endsAt || site.trialEndsAt));
  }

  function registerSite(input = {}) {
    if (!enabled) throw bad(503, "sentinel-disabled");
    const url = normalizeSiteUrl(input.url);
    const label = str(input.label, 80) || (() => { try { return new URL(url).hostname; } catch { return "My site"; } })();
    const contactEmail = str(input.contactEmail, 200).toLowerCase();
    if (!EMAIL_RE.test(contactEmail)) throw bad(400, "valid-contact-email-required");
    const sites = allSites();
    if (sites.filter((site) => site.status !== "deleted").length >= MAX_SITES) throw bad(503, "sentinel-capacity-reached");
    const duplicate = sites.find((site) => site.status !== "deleted" &&
      String(site.url).replace(/\/$/, "") === url.replace(/\/$/, "") &&
      String(site.contactEmail || "").toLowerCase() === contactEmail);
    if (duplicate) throw bad(409, "site-already-registered");

    const tier = "watch";
    const intervalMinutes = normalizeInterval(input.intervalMinutes, tier);
    const id = newId("SNT", 6);
    const manageKey = `fm_snt_${id}_${crypto.randomBytes(24).toString("base64url")}`;
    const verifyToken = crypto.randomBytes(18).toString("hex");
    const deploySecret = crypto.randomBytes(32).toString("hex");
    const now = nowIso();
    const useTrial = !trialUsed(contactEmail) && trialDays > 0;
    const site = {
      id,
      label,
      url,
      contactEmail,
      status: "pending",
      keyHash: sha256(manageKey),
      keyPreview: manageKey.slice(0, 16) + "…",
      verifyToken,
      verifiedAt: null,
      expectManifest: input.expectManifest === true,
      tier,
      entitlement: useTrial
        ? { source: "trial", tier: "watch", startedAt: now, endsAt: plusMinutes(now, trialDays * 1440) }
        : { source: "none", tier: "none", startedAt: now, endsAt: null },
      trialEndsAt: useTrial ? plusMinutes(now, trialDays * 1440) : null,
      intervalMinutes,
      nextScanAt: null,
      lastScanAt: null,
      lastScore: null,
      lastStatus: null,
      lastSummary: null,
      consecutiveFailures: 0,
      lastAlertLevel: null,
      alerts: {
        email: input.alerts?.email !== false,
        webhook: validWebhook(input.alerts?.webhook, isTestOrigin),
        webhookSecret: crypto.randomBytes(32).toString("hex"),
      },
      deploy: {
        webhook: validWebhook(input.deployWebhook, isTestOrigin),
        secret: deploySecret,
        lastDeployAt: null,
        ...(input.deployWebhook ? {} : {}),
      },
      createdAt: now,
      updatedAt: now,
    };
    sites.unshift(site);
    saveSites(sites);
    logEvent(id, "registered", { url, trial: useTrial });
    return {
      site: siteView(site),
      manageKey,
      /* The customer must be able to verify webhook signatures, so the
       * signing secrets travel with the manage key. Store them; they are
       * not shown again except through an authenticated site read. */
      signing: {
        alertWebhook: site.alerts.webhook ? site.alerts.webhookSecret : "",
        deploy: site.deploy.webhook ? site.deploy.secret : "",
      },
      verification: verificationInstructions(site),
      trial: useTrial ? { days: trialDays, endsAt: site.entitlement.endsAt } : null,
      warning: useTrial ? "" : "A trial was already used for this email. Monitoring starts after a subscription or an owner grant.",
    };
  }

  function verificationInstructions(site) {
    let origin = "";
    try { origin = new URL(site.url).origin; } catch {}
    return {
      token: site.verifyToken,
      metaTag: `<meta name="forge-sentinel-verify" content="${site.verifyToken}">`,
      wellKnownUrl: `${origin}/.well-known/forge-sentinel.txt`,
      wellKnownBody: site.verifyToken,
      steps: [
        "Publish the meta tag in the page <head>, or serve the token as plain text at the well-known URL.",
        "Click Verify. Sentinel fetches the page and checks the token.",
        "Monitoring begins with the first scan once verification passes.",
      ],
    };
  }

  function authenticate(key) {
    const raw = str(key, 300);
    if (!raw.startsWith("fm_snt_")) return null;
    const id = raw.split("_")[2] || "";
    if (!/^SNT-[A-F0-9]{6,64}$/i.test(id)) return null;
    const site = findSite(id);
    if (!site || !site.keyHash) return null;
    const candidate = Buffer.from(sha256(raw), "hex");
    const expected = Buffer.from(String(site.keyHash), "hex");
    if (candidate.length !== expected.length || !crypto.timingSafeEqual(candidate, expected)) return null;
    return site;
  }

  async function fetchForSite(site) {
    return deps.fetchHtml(site.url);
  }

  async function verifySite(site) {
    if (site.status === "deleted") throw bad(404, "site-not-found");
    let html;
    try {
      html = await fetchForSite(site);
    } catch (error) {
      throw bad(Number(error?.statusCode) || 502, error?.message || "verification-fetch-failed");
    }
    const token = String(site.verifyToken || "");
    const metaPattern = new RegExp(`<meta[^>]+name=["']forge-sentinel-verify["'][^>]*content=["']${token}["']`, "i");
    const metaPatternReversed = new RegExp(`<meta[^>]+content=["']${token}["'][^>]*name=["']forge-sentinel-verify["']`, "i");
    let verified = token.length >= 16 && (metaPattern.test(html) || metaPatternReversed.test(html));
    let method = verified ? "meta-tag" : "";
    if (!verified) {
      try {
        const wellKnown = new URL("/.well-known/forge-sentinel.txt", site.url).href;
        const body = await deps.fetchText(wellKnown);
        if (body.includes(token)) { verified = true; method = "well-known"; }
      } catch { /* not published; meta tag may still have matched */ }
    }
    if (!verified) throw bad(422, "verification-token-not-found");

    site.verifiedAt = nowIso();
    site.verifiedVia = method;
    site.status = "active";
    site.pauseReason = null;
    site.nextScanAt = nowIso();
    logEvent(site.id, "verified", { method });
    enforceEntitlement(site);
    if (site.status === "active") site.nextScanAt = nowIso();
    saveSite(site);
    const firstScan = await scanSite(site, { reason: "verification" });
    return { site: siteView(findSite(site.id)), verification: { verified: true, method }, firstScan: firstScan.summaryView };
  }

  /* ── scanning ────────────────────────────────────────────────────── */

  function pruneScans(rows, siteId) {
    const forSite = rows.filter((row) => row.siteId === siteId).slice(0, SCANS_PER_SITE);
    const others = rows.filter((row) => row.siteId !== siteId);
    return [...forSite, ...others]
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, MAX_SCANS_KEPT);
  }

  async function scanSite(site, opts = {}) {
    if (!site) throw bad(404, "site-not-found");
    const started = Date.now();
    const at = nowIso();
    let html = "";
    let fetchOk = true;
    let fetchError = "";
    try {
      html = await fetchForSite(site);
    } catch (error) {
      fetchOk = false;
      fetchError = str(error?.message || "fetch-failed", 120);
    }

    let report = null;
    if (fetchOk) {
      try {
        report = deps.runAudit(html, { url: site.url, siteId: site.siteId || undefined });
        if (report && site.expectManifest !== true) report = withoutManifestPenalty(report);
      } catch (error) {
        fetchOk = false;
        fetchError = "audit-failed";
      }
    }

    const level = fetchOk ? levelForScan(report) : "down";
    const status = level;
    const scan = {
      id: newId("SCN", 5),
      siteId: site.id,
      at,
      trigger: opts.reason || "schedule",
      url: site.url,
      fetchOk,
      fetchError: fetchError || null,
      httpBytes: fetchOk ? Buffer.byteLength(html, "utf8") : 0,
      htmlHash: fetchOk ? sha256(html) : null,
      score: report?.score ?? 0,
      failures: report?.failures ?? 0,
      warnings: report?.warnings ?? 0,
      passed: report?.passed ?? 0,
      manifestValid: Boolean(report?.manifestValid),
      summary: fetchOk ? report?.summary || "" : `Site did not respond: ${fetchError}`,
      status,
      durationMs: Date.now() - started,
      checks: (report?.checks || []).map((check) => ({ id: check.id, label: check.label, status: check.status, score: check.score })),
    };

    const scans = allScans();
    scans.unshift(scan);
    write(SCANS_FILE, pruneScans(scans, site.id));

    const previousLevel = site.lastStatus || null;
    site.lastScanAt = at;
    site.lastScore = scan.score;
    site.lastStatus = status;
    site.lastSummary = scan.summary;
    site.consecutiveFailures = fetchOk ? 0 : (site.consecutiveFailures || 0) + 1;
    site.nextScanAt = site.status === "active" ? plusMinutes(at, site.intervalMinutes) : null;
    saveSite(site);

    const alert = await maybeAlert(site, scan, { previousLevel, reason: opts.reason || "schedule" });
    return {
      scan,
      alert,
      summaryView: {
        id: scan.id,
        at: scan.at,
        score: scan.score,
        status: scan.status,
        failures: scan.failures,
        warnings: scan.warnings,
        summary: scan.summary,
        durationMs: scan.durationMs,
      },
    };
  }

  /* ── alerts ──────────────────────────────────────────────────────── */

  function alertSubject(site, level) {
    const name = site.label || site.url;
    if (level === "down") return `[Sentinel] ${name} is not responding`;
    if (level === "critical") return `[Sentinel] ${name} needs attention`;
    if (level === "warning") return `[Sentinel] ${name} has warnings`;
    return `[Sentinel] ${name} recovered`;
  }

  function alertBody(site, scan, previousLevel) {
    const lines = [
      `Sentinel scan for ${site.label} (${site.url})`,
      "",
      `Result:      ${String(scan.status).toUpperCase()} — score ${scan.score}/100`,
      `Failures:    ${scan.failures}`,
      `Warnings:    ${scan.warnings}`,
      `Scanned at:  ${scan.at}`,
      `Duration:    ${scan.durationMs}ms`,
      `Previous:    ${previousLevel ? String(previousLevel).toUpperCase() : "first scan"}`,
      "",
      scan.summary,
      "",
    ];
    if (scan.checks?.length) {
      lines.push("Checks:");
      for (const check of scan.checks) lines.push(`  • ${check.label}: ${check.status.toUpperCase()} (${check.score})`);
      lines.push("");
    }
    if (scan.status === "down") {
      lines.push("Sentinel will keep retrying on the site's schedule. If this is a false alarm,");
      lines.push("pause the monitor until the site is back so you are not alerted repeatedly.");
    } else {
      lines.push("Open the Sentinel console to review the evidence and, on the Auto-Heal plan,");
      lines.push("propose a repair. Nothing is changed or deployed without your approval.");
    }
    lines.push("", "Sentinel scans the public HTML it receives. It is not an uptime SLA.");
    return lines.join("\r\n");
  }

  async function maybeAlert(site, scan, context) {
    const level = scan.status;
    const previousLevel = context.previousLevel;
    const firstScan = !previousLevel;
    const rank = STATUS_ORDER[level] ?? 0;
    const previousRank = previousLevel ? STATUS_ORDER[previousLevel] ?? 0 : -1;
    const degraded = rank > previousRank;
    const recovered = level === "healthy" && previousLevel && previousLevel !== "healthy";
    const repeatDown = level === "down" && (site.consecutiveFailures || 0) > 0 && (site.consecutiveFailures % 6 === 0);
    if (firstScan && level === "healthy") return null;
    if (!degraded && !recovered && !repeatDown) return null;

    const alert = {
      id: newId("ALT", 5),
      siteId: site.id,
      at: nowIso(),
      level,
      previousLevel: previousLevel || null,
      title: alertSubject(site, level),
      score: scan.score,
      scanId: scan.id,
      deliveries: [],
      acknowledgedAt: null,
    };

    if (site.alerts?.email !== false) {
      try {
        const result = deps.notify?.sentinelAlert
          ? await deps.notify.sentinelAlert({
              site: { id: site.id, label: site.label, url: site.url, contactEmail: site.contactEmail },
              alert,
              body: alertBody(site, scan, previousLevel),
            })
          : { ok: false, error: "notify-not-wired" };
        alert.deliveries.push({ channel: "email", to: site.contactEmail, ok: Boolean(result?.ok), error: result?.ok ? null : str(result?.error || "unknown", 120) });
      } catch (error) {
        alert.deliveries.push({ channel: "email", to: site.contactEmail, ok: false, error: str(error?.message || "email-failed", 120) });
      }
    }

    if (site.alerts?.webhook) {
      try {
        const result = await postSignedWebhook(site.alerts.webhook, site.alerts.webhookSecret, {
          event: "sentinel.alert",
          site: { id: site.id, label: site.label, url: site.url },
          alert: { level, title: alert.title, score: scan.score, at: alert.at },
          scan: { id: scan.id, status: scan.status, score: scan.score, failures: scan.failures, warnings: scan.warnings, summary: scan.summary },
        });
        alert.deliveries.push({ channel: "webhook", ok: result.ok, status: result.status || null, error: result.ok ? null : str(result.error || "webhook-failed", 120) });
      } catch (error) {
        alert.deliveries.push({ channel: "webhook", ok: false, error: str(error?.message || "webhook-failed", 120) });
      }
    }

    const alerts = allAlerts();
    alerts.unshift(alert);
    write(ALERTS_FILE, alerts.slice(0, MAX_ALERTS_KEPT));
    site.lastAlertLevel = level;
    site.lastAlertAt = alert.at;
    saveSite(site);
    logEvent(site.id, "alert", { level, deliveries: alert.deliveries.map((delivery) => ({ channel: delivery.channel, ok: delivery.ok })) });
    return alert;
  }

  async function postSignedWebhook(url, secret, payload) {
    const body = JSON.stringify(payload);
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = crypto.createHmac("sha256", String(secret || "")).update(`${timestamp}.${body}`).digest("hex");
    return deps.postJson(url, body, {
      "x-forge-timestamp": timestamp,
      "x-forge-signature": `sha256=${signature}`,
      "x-forge-event": String(payload?.event || "sentinel"),
    });
  }

  /* ── history + reads ─────────────────────────────────────────────── */

  /** Signing secrets for the key holder only. Never included in siteView(),
   *  so admin listings and the public API surface cannot leak them. */
  function signingSecrets(site) {
    return {
      alertWebhook: site.alerts?.webhook ? site.alerts.webhookSecret || "" : "",
      deploy: site.deploy?.webhook ? site.deploy.secret || "" : "",
      algorithm: "HMAC-SHA256 over `${x-forge-timestamp}.${rawBody}`",
      header: "x-forge-signature: sha256=<hex>",
    };
  }

  function scansFor(siteId, limit = 30) {
    return allScans().filter((scan) => scan.siteId === siteId).slice(0, Math.min(90, Math.max(1, Number(limit) || 30)));
  }

  function alertsFor(siteId, limit = 30) {
    return allAlerts().filter((alert) => alert.siteId === siteId).slice(0, Math.min(100, Math.max(1, Number(limit) || 30)));
  }

  function repairsFor(siteId) {
    return allRepairs()
      .filter((repair) => repair.siteId === siteId)
      .map(({ html, ...rest }) => ({ ...rest, previewBytes: html?.length || 0 }))
      .slice(0, 10);
  }

  function findRepair(siteId, repairId) {
    return allRepairs().find((repair) => repair.siteId === siteId && repair.id === repairId) || null;
  }

  /* ── repair proposals + deploy ───────────────────────────────────── */

  async function proposeRepair(site) {
    const caps = capabilities(site);
    if (!caps.heal) throw bad(402, "autoheal-plan-required");
    if (site.status !== "active") throw bad(409, "monitor-inactive");
    let html;
    try {
      html = await fetchForSite(site);
    } catch (error) {
      throw bad(Number(error?.statusCode) || 502, error?.message || "fetch-failed");
    }
    const report = deps.runAudit(html, { url: site.url });
    const result = deps.healSite(html, report, { themeFallbackImage: "/images/brand-studio.jpg" });
    if (result.unchanged) throw bad(409, "nothing-to-repair");
    const after = deps.runAudit(result.patchedHtml, { url: site.url });
    const storedHtml = result.patchedHtml.length <= MAX_STORED_REPAIR_BYTES ? result.patchedHtml : null;
    const repair = {
      id: newId("RPR", 5),
      siteId: site.id,
      at: nowIso(),
      status: "proposed",
      scoreBefore: report.score,
      scoreAfter: after.score,
      failuresBefore: report.failures,
      failuresAfter: after.failures,
      warningsBefore: report.warnings,
      warningsAfter: after.warnings,
      fixes: result.fixesApplied,
      previewBytes: result.patchedHtml.length,
      html: storedHtml,
      htmlTooLarge: !storedHtml,
      htmlHash: sha256(result.patchedHtml),
      expiresAt: plusMinutes(nowIso(), 24 * 60),
      deployedAt: null,
      deployResult: null,
    };
    const rows = allRepairs();
    rows.unshift(repair);
    write(REPAIRS_FILE, rows.slice(0, MAX_REPAIRS_KEPT));
    logEvent(site.id, "repair-proposed", { repairId: repair.id, fixes: repair.fixes.length });
    const { html: _ignored, ...view } = repair;
    return view;
  }

  async function deployRepair(site, repairId, input = {}) {
    const caps = capabilities(site);
    if (!caps.heal) throw bad(402, "autoheal-plan-required");
    if (site.status !== "active") throw bad(409, "monitor-inactive");
    if (!site.deploy?.webhook) throw bad(409, "deploy-hook-not-configured");
    const rows = allRepairs();
    const repair = rows.find((row) => row.siteId === site.id && row.id === repairId);
    if (!repair) throw bad(404, "repair-not-found");
    if (repair.status === "deployed") throw bad(409, "already-deployed");
    if (new Date(repair.expiresAt).getTime() < Date.now()) throw bad(409, "repair-expired");
    if (!repair.html) throw bad(413, "repair-preview-too-large-to-deploy");
    if (input.approved !== true) throw bad(400, "explicit-approval-required");
    const result = await postSignedWebhook(site.deploy.webhook, site.deploy.secret, {
      event: "sentinel.deploy",
      site: { id: site.id, label: site.label, url: site.url },
      repair: { id: repair.id, htmlSha256: repair.htmlHash, scoreBefore: repair.scoreBefore, scoreAfter: repair.scoreAfter },
      html: repair.html,
    });
    repair.deployResult = { ok: result.ok, status: result.status || null, at: nowIso(), error: result.ok ? null : str(result.error || "deploy-failed", 160) };
    if (result.ok) {
      repair.status = "deployed";
      repair.deployedAt = nowIso();
      site.deploy.lastDeployAt = repair.deployedAt;
      site.nextScanAt = plusMinutes(nowIso(), 2);
      saveSite(site);
    }
    write(REPAIRS_FILE, rows);
    logEvent(site.id, "repair-deploy", { repairId: repair.id, ok: result.ok });
    if (!result.ok) throw bad(502, result.error || "deploy-failed");
    return { ok: true, repair: (({ html, ...rest }) => rest)(repair) };
  }

  /* ── printable report ────────────────────────────────────────────── */

  const escapeHtml = (value) => String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  function reportHtml(site, opts = {}) {
    const caps = capabilities(site);
    const scans = scansFor(site.id, 30);
    const alerts = alertsFor(site.id, 12);
    const brand = caps.whiteLabel ? str(opts.brand, 80) : "";
    const owner = brand || "Forge Sentinel";
    const average = scans.length ? Math.round(scans.reduce((sum, scan) => sum + (Number(scan.score) || 0), 0) / scans.length) : 0;
    const row = (label, value) => `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`;
    const bar = (score) => `<span class="bar"><i style="width:${Math.max(0, Math.min(100, Number(score) || 0))}%"></i></span>`;
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(site.label)} — Sentinel report</title>
<style>
:root{color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#f6f5f2;color:#151515;font:14px/1.55 ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
main{max-width:900px;margin:0 auto;padding:40px 28px 64px}.head{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;border-bottom:3px solid #151515;padding-bottom:18px}
.eyebrow{font:600 11px/1 ui-monospace,monospace;letter-spacing:.18em;text-transform:uppercase;color:#b4451f}
h1{margin:8px 0 4px;font-weight:800;letter-spacing:-.02em;font-size:28px}.sub{color:#5b5b5b;margin:0}
.score{font:800 44px/1 ui-sans-serif,system-ui;color:#b4451f}.score small{font:600 11px/1 ui-monospace,monospace;color:#5b5b5b;display:block;margin-top:6px;letter-spacing:.12em}
.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:24px 0}.card{border:1px solid #dcd9d3;background:#fff;border-radius:10px;padding:14px}
.card b{display:block;font-size:22px}.card span{font:600 10px/1.4 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.12em;color:#6b6b6b}
table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #dcd9d3;border-radius:10px;overflow:hidden;margin:10px 0 24px}
th,td{text-align:left;padding:10px 12px;border-bottom:1px solid #ece9e3;vertical-align:top}th{width:34%;font-size:12px;color:#5b5b5b;font-weight:600}tr:last-child td,tr:last-child th{border-bottom:0}
h2{font-size:15px;text-transform:uppercase;letter-spacing:.12em;font-family:ui-monospace,monospace;margin:28px 0 8px}
.scan{display:grid;grid-template-columns:130px 70px 1fr 80px;align-items:center;gap:10px;padding:7px 0;border-bottom:1px dashed #dcd9d3;font-size:12px}
.bar{display:inline-block;width:80px;height:7px;background:#eee9e1;border-radius:99px;overflow:hidden}.bar i{display:block;height:100%;background:#b4451f}
.ok{color:#1f7a45;font-weight:700}.warn{color:#a86a00;font-weight:700}.bad{color:#b42318;font-weight:700}
footer{margin-top:36px;border-top:1px solid #dcd9d3;padding-top:14px;color:#6b6b6b;font-size:11px}
@media print{body{background:#fff}main{padding:0}.card,table{break-inside:avoid}}
</style></head><body><main>
<div class="head">
  <div><p class="eyebrow">${escapeHtml(owner)} · site integrity report</p><h1>${escapeHtml(site.label)}</h1>
  <p class="sub">${escapeHtml(site.url)}</p>
  <p class="sub">Generated ${escapeHtml(nowIso())}</p></div>
  <div style="text-align:right"><div class="score">${escapeHtml(String(site.lastScore ?? "—"))}<small>LAST SCORE</small></div></div>
</div>
<div class="cards">
  <div class="card"><b>${escapeHtml(String(scans.length))}</b><span>Scans in report</span></div>
  <div class="card"><b>${escapeHtml(String(average))}</b><span>Average score</span></div>
  <div class="card"><b>${escapeHtml(String(site.consecutiveFailures || 0))}</b><span>Consecutive failures</span></div>
  <div class="card"><b>${escapeHtml(String(site.lastStatus || "pending"))}</b><span>Current status</span></div>
</div>
<table>${row("Monitor ID", site.id)}${row("Status", `${site.status}${site.pauseReason ? ` (${site.pauseReason})` : ""}`)}
${row("Scan interval", `${site.intervalMinutes} minutes`)}${row("Verified", `${site.verifiedAt || "not yet"}${site.verifiedVia ? ` · ${site.verifiedVia}` : ""}`)}
${row("Last scan", site.lastScanAt || "none")}${row("Next scan", site.nextScanAt || "paused")}</table>
<h2>Recent scans</h2>
${scans.length ? scans.map((scan) => `<div class="scan"><span>${escapeHtml(scan.at)}</span><span class="${scan.status === "healthy" ? "ok" : scan.status === "warning" ? "warn" : "bad"}">${escapeHtml(scan.status)}</span>${bar(scan.score)}<strong>${escapeHtml(String(scan.score))}</strong></div>`).join("") : "<p class='sub'>No scans recorded.</p>"}
<h2>Alerts</h2>
${alerts.length ? `<table>${alerts.map((alert) => `<tr><th>${escapeHtml(alert.at)}</th><td>${escapeHtml(alert.title)} <span class="sub">(${escapeHtml(alert.level)})</span></td></tr>`).join("")}</table>` : "<p class='sub'>No alerts recorded.</p>"}
<footer>Sentinel performs point-in-time checks on the HTML served at the registered URL. Results are not a guarantee of uptime, accessibility, SEO ranking, or security. Repairs are proposals unless a deployment was explicitly approved and delivered to the site owner's hook. ${escapeHtml(owner)}.</footer>
</main></body></html>`;
  }

  /* ── billing ─────────────────────────────────────────────────────── */

  async function createCheckout(site, input = {}, publicOrigin = "") {
    const tierId = str(input.tier, 20).toLowerCase();
    const tier = pricing()[tierId];
    if (!tier) throw bad(400, "invalid-tier");
    if (!billingConfigured()) throw bad(503, "billing-not-configured");
    if (!publicOrigin) throw bad(503, "public-origin-not-configured");
    const params = new URLSearchParams();
    const base = new URL(publicOrigin);
    params.set("mode", "subscription");
    params.set("line_items[0][quantity]", "1");
    params.set("line_items[0][price_data][currency]", "usd");
    params.set("line_items[0][price_data][product_data][name]", tier.label);
    params.set("line_items[0][price_data][recurring][interval]", "month");
    params.set("line_items[0][price_data][unit_amount]", String(Math.round(tier.price * 100)));
    params.set("success_url", new URL(`/sentinel?monitor=${encodeURIComponent(site.id)}&checkout=success`, base).href);
    params.set("cancel_url", new URL(`/sentinel?monitor=${encodeURIComponent(site.id)}&checkout=cancelled`, base).href);
    params.set("client_reference_id", site.id);
    params.set("customer_email", site.contactEmail);
    params.set("metadata[sentinel_site_id]", site.id);
    params.set("metadata[sentinel_tier]", tierId);
    params.set("subscription_data[metadata][sentinel_site_id]", site.id);
    params.set("subscription_data[metadata][sentinel_tier]", tierId);
    const apiBase = env.FM_STRIPE_API_BASE || "https://api.stripe.com";
    const response = await fetch(`${apiBase.replace(/\/+$/, "")}/v1/checkout/sessions`, {
      method: "POST",
      headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "content-type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      signal: AbortSignal.timeout(8000),
    });
    let payload = {};
    try { payload = await response.json(); } catch {}
    if (!response.ok || typeof payload?.url !== "string") throw bad(502, "stripe-checkout-failed");
    logEvent(site.id, "checkout-started", { tier: tierId });
    return { url: payload.url, tier: tierId, price: tier.price };
  }

  function activateSubscription({ siteId, tier, customerId, subscriptionId, status }) {
    const site = findSite(siteId);
    if (!site) return null;
    const tierId = SENTINEL_TIERS[tier] ? tier : "watch";
    site.tier = tierId;
    site.entitlement = {
      source: "subscription",
      tier: tierId,
      startedAt: site.entitlement?.source === "subscription" ? site.entitlement.startedAt : nowIso(),
      endsAt: null,
      stripeCustomerId: customerId || site.entitlement?.stripeCustomerId || null,
      stripeSubscriptionId: subscriptionId || site.entitlement?.stripeSubscriptionId || null,
      subscriptionStatus: status || "active",
    };
    site.status = "active";
    site.pauseReason = null;
    site.intervalMinutes = normalizeInterval(site.intervalMinutes, tierId);
    site.nextScanAt = site.nextScanAt || nowIso();
    saveSite(site);
    logEvent(site.id, "subscription-activated", { tier: tierId, subscriptionId: subscriptionId || null });
    return siteView(site);
  }

  function applyStripeEvent(event) {
    const type = String(event?.type || "");
    const object = event?.data?.object || {};
    const siteId = object?.metadata?.sentinel_site_id || object?.subscription_details?.metadata?.sentinel_site_id || "";
    const tier = object?.metadata?.sentinel_tier || object?.subscription_details?.metadata?.sentinel_tier || "watch";
    if (!siteId) return { handled: false };
    if (type === "checkout.session.completed" && object.mode === "subscription") {
      activateSubscription({
        siteId,
        tier,
        customerId: typeof object.customer === "string" ? object.customer : "",
        subscriptionId: typeof object.subscription === "string" ? object.subscription : "",
        status: "active",
      });
      return { handled: true };
    }
    if (type === "customer.subscription.created" || type === "customer.subscription.updated") {
      const status = String(object.status || "");
      if (["active", "trialing"].includes(status)) {
        activateSubscription({
          siteId,
          tier,
          customerId: typeof object.customer === "string" ? object.customer : "",
          subscriptionId: typeof object.id === "string" ? object.id : "",
          status,
        });
      } else if (["past_due", "unpaid", "canceled", "incomplete_expired"].includes(status)) {
        const site = findSite(siteId);
        if (site) {
          site.entitlement = { ...(site.entitlement || {}), subscriptionStatus: status };
          site.status = "paused";
          site.pauseReason = status === "past_due" || status === "unpaid" ? "payment-failed" : "subscription-ended";
          site.nextScanAt = null;
          saveSite(site);
          logEvent(site.id, "subscription-paused", { status });
        }
      }
      return { handled: true };
    }
    if (type === "customer.subscription.deleted") {
      const site = findSite(siteId);
      if (site) {
        site.entitlement = { source: "none", tier: "none", endsAt: null, subscriptionStatus: "canceled" };
        site.status = "paused";
        site.pauseReason = "subscription-ended";
        site.nextScanAt = null;
        saveSite(site);
        logEvent(site.id, "subscription-ended", {});
      }
      return { handled: true };
    }
    return { handled: false };
  }

  /* ── owner operations ────────────────────────────────────────────── */

  function adminOverview() {
    const sites = allSites().filter((site) => site.status !== "deleted");
    return {
      ok: true,
      status: publicStats(),
      sites: sites.map((site) => ({
        ...siteView(site),
        keyPreview: site.keyPreview,
        scans: allScans().filter((scan) => scan.siteId === site.id).length,
        deployments: allRepairs().filter((repair) => repair.siteId === site.id && repair.status === "deployed").length,
      })),
      recentAlerts: allAlerts().slice(0, 20),
    };
  }

  function adminSetTier(siteId, input = {}) {
    const site = findSite(siteId);
    if (!site) throw bad(404, "site-not-found");
    const tier = str(input.tier, 20).toLowerCase();
    if (tier === "none") {
      site.entitlement = { source: "none", tier: "none", endsAt: null };
      site.status = "paused";
      site.pauseReason = "owner-disabled";
      site.nextScanAt = null;
    } else if (SENTINEL_TIERS[tier]) {
      site.tier = tier;
      site.entitlement = {
        source: "owner",
        tier,
        startedAt: nowIso(),
        endsAt: input.endsAt || null,
        note: str(input.note, 200),
      };
      site.status = site.verifiedAt ? "active" : "pending";
      site.pauseReason = null;
      site.intervalMinutes = normalizeInterval(site.intervalMinutes, tier);
      site.nextScanAt = site.verifiedAt ? nowIso() : null;
    } else {
      throw bad(400, "invalid-tier");
    }
    saveSite(site);
    logEvent(site.id, "owner-tier", { tier, note: str(input.note, 200) });
    return siteView(site);
  }

  function updateSite(site, input = {}) {
    if (input.label !== undefined) site.label = str(input.label, 80) || site.label;
    if (input.contactEmail !== undefined) {
      const email = str(input.contactEmail, 200).toLowerCase();
      if (!EMAIL_RE.test(email)) throw bad(400, "valid-contact-email-required");
      site.contactEmail = email;
    }
    if (input.intervalMinutes !== undefined) {
      const caps = capabilities(site);
      const tier = caps.active ? caps.tier : site.tier;
      site.intervalMinutes = normalizeInterval(input.intervalMinutes, tier);
    }
    if (input.alerts && typeof input.alerts === "object") {
      if (typeof input.alerts.email === "boolean") site.alerts.email = input.alerts.email;
      if (input.alerts.webhook !== undefined) site.alerts.webhook = validWebhook(input.alerts.webhook, isTestOrigin);
    }
    if (input.deployWebhook !== undefined) site.deploy.webhook = validWebhook(input.deployWebhook, isTestOrigin);
    if (input.status === "paused" && site.status === "active") {
      site.status = "paused";
      site.pauseReason = "paused-by-owner";
      site.nextScanAt = null;
    } else if (input.status === "active" && site.status === "paused") {
      const caps = capabilities(site);
      if (!caps.monitoring) throw bad(402, "subscription-required");
      site.status = "active";
      site.pauseReason = null;
      site.nextScanAt = nowIso();
    }
    saveSite(site);
    logEvent(site.id, "updated", { fields: Object.keys(input) });
    return siteView(site);
  }

  function deleteSite(site) {
    const sites = allSites().map((row) => row.id === site.id ? { ...row, status: "deleted", keyHash: null, verifyToken: null, deletedAt: nowIso() } : row);
    saveSites(sites);
    write(SCANS_FILE, allScans().filter((scan) => scan.siteId !== site.id));
    write(ALERTS_FILE, allAlerts().filter((alert) => alert.siteId !== site.id));
    write(REPAIRS_FILE, allRepairs().filter((repair) => repair.siteId !== site.id));
    logEvent(site.id, "deleted", {});
    return { ok: true, deleted: site.id };
  }

  /* ── scheduler ───────────────────────────────────────────────────── */

  let timer = null;
  let running = false;
  let lastTickAt = null;
  let lastTickResult = null;

  async function tick(options = {}) {
    if (!enabled) return { ok: false, error: "sentinel-disabled" };
    if (running) return { ok: false, error: "tick-in-progress" };
    running = true;
    const started = nowIso();
    const due = [];
    try {
      const sites = allSites();
      let changed = false;
      for (const site of sites) {
        if (site.status === "deleted") continue;
        if (site.status !== "active") continue;
        const before = site.status;
        enforceEntitlement(site);
        if (site.status !== before) { saveSite(site); changed = true; continue; }
        if (!site.nextScanAt || new Date(site.nextScanAt).getTime() <= Date.now()) due.push(site);
      }
      if (changed && !due.length) lastTickResult = { ok: true, scanned: 0, paused: true };
      const batch = due.slice(0, options.limit ? Math.min(maxScansPerTick, Number(options.limit)) : maxScansPerTick);
      const results = [];
      for (const site of batch) {
        try {
          const result = await scanSite(site, { reason: options.reason || "scheduled" });
          results.push({ siteId: site.id, ok: true, score: result.scan.score, status: result.scan.status });
        } catch (error) {
          results.push({ siteId: site.id, ok: false, error: str(error?.message || "scan-failed", 120) });
        }
      }
      lastTickAt = started;
      lastTickResult = { ok: true, at: started, due: due.length, scanned: results.length, results };
      return lastTickResult;
    } finally {
      running = false;
      if (lastTickAt !== started) lastTickAt = nowIso();
    }
  }

  function start() {
    if (!enabled || timer) return false;
    timer = setInterval(() => { void tick().catch((error) => console.error("[sentinel] tick failed:", error?.message || error)); }, tickSeconds * 1000);
    timer.unref?.();
    void tick().catch(() => {});
    return true;
  }

  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  function status() {
    return {
      ...publicStats(),
      scheduler: Boolean(timer),
      lastTickAt,
      lastTickResult,
      capabilities: pricing(),
      allowHttp: allowHttpAnywhere,
      allowedOrigins: [...allowOrigins],
    };
  }

  return {
    enabled,
    status,
    publicStats,
    registerSite,
    verificationInstructions,
    signingSecrets,
    authenticate,
    findSite,
    siteView,
    verifySite,
    scanSite,
    scansFor,
    alertsFor,
    repairsFor,
    findRepair,
    reportHtml,
    proposeRepair,
    deployRepair,
    createCheckout,
    applyStripeEvent,
    updateSite,
    deleteSite,
    adminOverview,
    adminSetTier,
    tick,
    start,
    stop,
    levelForScan,
    capabilities,
    entitlementState,
  };
}

export const SENTINEL_DATA_FILES = [SITES_FILE, SCANS_FILE, ALERTS_FILE, REPAIRS_FILE, EVENTS_FILE];
