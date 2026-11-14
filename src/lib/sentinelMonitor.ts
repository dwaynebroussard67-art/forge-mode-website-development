/* Client for Forge Sentinel monitoring.
 *
 * The manage key acts as the site's password: it is minted once by the API at
 * registration, kept in this browser's localStorage, and sent as
 * `x-sentinel-key` on every site-scoped request. It is never placed in a URL.
 */

import { apiUrl } from "./store";

export type SentinelLevel = "healthy" | "warning" | "critical" | "down";

export interface SentinelCapabilities {
  monitoring: boolean;
  heal: boolean;
  apiAccess: boolean;
  whiteLabel: boolean;
  maxSites: number;
}

export interface SentinelSite {
  id: string;
  label: string;
  url: string;
  contactEmail: string;
  status: "pending" | "active" | "paused" | "deleted";
  pauseReason: string | null;
  tier: string;
  entitlement: { source: string; endsAt: string | null; status?: string | null };
  capabilities: SentinelCapabilities;
  intervalMinutes: number;
  nextScanAt: string | null;
  lastScanAt: string | null;
  lastScore: number | null;
  lastStatus: SentinelLevel | null;
  lastSummary: string | null;
  consecutiveFailures: number;
  verifiedAt: string | null;
  expectManifest: boolean;
  alerts: { email: boolean; webhook: boolean };
  deploy: { configured: boolean; lastDeployAt: string | null };
  createdAt: string;
}

export interface SentinelScan {
  id: string;
  siteId: string;
  at: string;
  trigger: string;
  url: string;
  fetchOk: boolean;
  fetchError: string | null;
  score: number;
  failures: number;
  warnings: number;
  passed: number;
  manifestValid: boolean;
  summary: string;
  status: SentinelLevel;
  durationMs: number;
  checks: Array<{ id: string; label: string; status: string; score: number }>;
}

export interface SentinelAlert {
  id: string;
  siteId: string;
  at: string;
  level: SentinelLevel;
  previousLevel: SentinelLevel | null;
  title: string;
  score: number;
  scanId: string;
  deliveries: Array<{ channel: string; ok: boolean; to?: string; status?: number | null; error?: string | null }>;
  acknowledgedAt: string | null;
}

export interface SentinelRepair {
  id: string;
  siteId: string;
  at: string;
  status: "proposed" | "deployed" | "expired";
  scoreBefore: number;
  scoreAfter: number;
  failuresBefore: number;
  failuresAfter: number;
  warningsBefore: number;
  warningsAfter: number;
  fixes: Array<{ checkId: string; what: string }>;
  previewBytes: number;
  htmlHash: string;
  expiresAt: string;
  deployedAt: string | null;
  deployResult: { ok: boolean; status: number | null; at: string; error: string | null } | null;
}

export interface SentinelVerification {
  token: string;
  metaTag: string;
  wellKnownUrl: string;
  wellKnownBody: string;
  steps: string[];
}

export interface SentinelSigning {
  alertWebhook: string;
  deploy: string;
  algorithm: string;
  header: string;
}

export interface SentinelRegistration {
  site: SentinelSite;
  manageKey: string;
  signing: SentinelSigning;
  verification: SentinelVerification;
  trial: { days: number; endsAt: string } | null;
  warning: string;
}

export interface SentinelPublicStatus {
  ok: boolean;
  enabled: boolean;
  scheduler: boolean;
  tickSeconds: number;
  sites: { total: number; active: number; pending: number; paused: number };
  scans: { total: number; last24h: number; averageScore: number | null };
  lastScanAt: string | null;
  billing: boolean;
  tiers: Record<string, { id: string; label: string; price: number; sites: number; minIntervalMinutes: number; heal: boolean; apiAccess: boolean; whiteLabel: boolean }>;
  trialDays: number;
  retention: { scansPerSite: number; alerts: number };
}

const STORAGE_KEY = "fm_sentinel_monitors";

export interface StoredMonitor {
  id: string;
  label: string;
  key: string;
  addedAt: string;
}

export function listLocalMonitors(): StoredMonitor[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is StoredMonitor =>
      Boolean(entry && typeof entry.id === "string" && typeof entry.key === "string" && entry.key.startsWith("fm_snt_")));
  } catch {
    return [];
  }
}

export function rememberMonitor(monitor: StoredMonitor): void {
  const rows = listLocalMonitors().filter((entry) => entry.id !== monitor.id);
  rows.unshift(monitor);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rows.slice(0, 20)));
}

export function forgetMonitor(id: string): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(listLocalMonitors().filter((entry) => entry.id !== id)));
}

export class SentinelError extends Error {
  code: string;
  status: number;
  constructor(code: string, status: number) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

async function call<T>(pathname: string, init: RequestInit & { key?: string } = {}): Promise<T> {
  const { key, headers, ...rest } = init;
  let response: Response;
  try {
    response = await fetch(apiUrl(pathname), {
      ...rest,
      headers: {
        ...(rest.body ? { "content-type": "application/json" } : {}),
        ...(key ? { "x-sentinel-key": key } : {}),
        ...(headers || {}),
      },
      signal: rest.signal ?? AbortSignal.timeout(20000),
    });
  } catch {
    throw new SentinelError("api-unreachable", 0);
  }
  const text = await response.text();
  let json: unknown = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }
  if (!response.ok) {
    const code = (json as { error?: string } | null)?.error || `http-${response.status}`;
    throw new SentinelError(code, response.status);
  }
  return json as T;
}

export function friendlySentinelError(error: unknown): string {
  const code = error instanceof SentinelError ? error.code : "unknown";
  const messages: Record<string, string> = {
    "api-unreachable": "The Forge API is not reachable. Monitoring needs the Node API running (npm start), not just the static site.",
    "invalid-sentinel-key": "That monitor key isn't valid anymore. If you deleted the monitor, its key stops working.",
    "verification-token-not-found": "The verification token wasn't found on the page. Check the meta tag is in <head>, then try again.",
    "private-address-blocked": "That address is private or reserved. Sentinel only scans public sites.",
    "private-host-blocked": "That hostname is private. Sentinel only scans public sites.",
    "https-required": "Use an https URL. Plain http is only allowed for an origin the operator explicitly allowlisted.",
    "site-already-registered": "That URL is already registered with this email address.",
    "autoheal-plan-required": "Repair proposals are part of the Auto-Heal plan. Upgrade to propose repairs.",
    "deploy-hook-not-configured": "Add your deploy hook URL first. Sentinel needs somewhere to send an approved page.",
    "explicit-approval-required": "Tick the approval box. Sentinel does not deploy without it.",
    "nothing-to-repair": "The latest scan found nothing Sentinel can safely repair.",
    "repair-expired": "That repair preview expired. Propose a new one from a fresh scan.",
    "billing-not-configured": "Subscription billing isn't connected on this deployment. Email us and the owner can activate the plan manually.",
    "stripe-checkout-failed": "Stripe didn't accept the checkout request. Nothing was charged.",
    "rate-limited": "Too many requests. Wait a few minutes and try again.",
    "sentinel-disabled": "Monitoring is disabled on this deployment.",
    "sentinel-capacity-reached": "This deployment reached its monitor limit. Email us.",
    "valid-contact-email-required": "Enter a working email for alerts.",
    "subscription-required": "This monitor needs an active plan before it can resume.",
    "monitor-inactive": "This monitor is paused or awaiting verification. Verify it or resume monitoring first.",
    "api-access-plan-required": "API access is part of the Agency plan.",
    "key-does-not-match-site": "That key belongs to a different monitor than the id you typed.",
    "invalid-webhook-url": "That webhook URL isn't valid.",
    "https-webhook-required": "Webhook URLs must be https.",
    "invalid-tier": "Pick one of the published plans.",
  };
  return messages[code] || `Something went wrong (${code}).`;
}

export const sentinelApi = {
  status: () => call<SentinelPublicStatus>("/api/sentinel/status"),

  register: (input: {
    url: string;
    label: string;
    contactEmail: string;
    intervalMinutes: number;
    expectManifest?: boolean;
    alerts?: { email?: boolean; webhook?: string };
    deployWebhook?: string;
  }) => call<SentinelRegistration>("/api/sentinel/register", { method: "POST", body: JSON.stringify(input) }),

  get: (key: string) => call<{ ok: boolean; site: SentinelSite; signing: SentinelSigning; scans: SentinelScan[]; alerts: SentinelAlert[] }>("/api/sentinel/site", { key }),

  update: (key: string, patch: Record<string, unknown>) =>
    call<{ ok: boolean; site: SentinelSite; signing: SentinelSigning }>("/api/sentinel/site", { method: "POST", key, body: JSON.stringify(patch) }),

  remove: (key: string) => call<{ ok: boolean; deleted: string }>("/api/sentinel/site", { method: "DELETE", key }),

  verify: (key: string) =>
    call<{ site: SentinelSite; verification: { verified: boolean; method: string }; firstScan: SentinelScan }>("/api/sentinel/verify", { method: "POST", key }),

  scanNow: (key: string) => call<{ ok: boolean; site: SentinelSite; scan: SentinelScan }>("/api/sentinel/site/scan", { method: "POST", key }),

  scans: (key: string, limit = 30) => call<{ ok: boolean; scans: SentinelScan[] }>(`/api/sentinel/site/scans?limit=${limit}`, { key }),

  alerts: (key: string, limit = 30) => call<{ ok: boolean; alerts: SentinelAlert[] }>(`/api/sentinel/site/alerts?limit=${limit}`, { key }),

  repairs: (key: string) => call<{ ok: boolean; repairs: SentinelRepair[] }>("/api/sentinel/site/repairs", { key }),

  proposeRepair: (key: string) => call<{ ok: boolean; repair: SentinelRepair }>("/api/sentinel/site/repair", { method: "POST", key }),

  deploy: (key: string, repairId: string, approved: boolean) =>
    call<{ ok: boolean; repair: SentinelRepair }>("/api/sentinel/site/deploy", { method: "POST", key, body: JSON.stringify({ repairId, approved }) }),

  checkout: (key: string, tier: string) => call<{ url: string; tier: string; price: number }>("/api/sentinel/checkout", { method: "POST", key, body: JSON.stringify({ tier }) }),

  /** Fetch a printable report as text (the key stays in a header, not a URL). */
  reportText: async (key: string, brand = ""): Promise<string> => {
    let response: Response;
    try {
      response = await fetch(apiUrl(`/api/sentinel/site/report${brand ? `?brand=${encodeURIComponent(brand)}` : ""}`), {
        headers: { "x-sentinel-key": key },
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      throw new SentinelError("api-unreachable", 0);
    }
    if (!response.ok) throw new SentinelError(`http-${response.status}`, response.status);
    return response.text();
  },

  /** Fetch a patched page for local review. */
  repairPreview: async (key: string, repairId: string): Promise<string> => {
    let response: Response;
    try {
      response = await fetch(apiUrl(`/api/sentinel/site/repairs/${encodeURIComponent(repairId)}`), {
        headers: { "x-sentinel-key": key },
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      throw new SentinelError("api-unreachable", 0);
    }
    if (!response.ok) throw new SentinelError(`http-${response.status}`, response.status);
    return response.text();
  },
};

/**
 * Open the printable report in a new tab, where the browser's print dialog can
 * save it as a PDF. The report HTML is generated by the API with every field
 * escaped and contains no scripts, so it is safe to render from a blob URL.
 * Patched customer pages are never opened this way — those use a sandboxed
 * iframe instead, because their scripts would inherit this origin.
 */
export function openReportBlob(html: string): void {
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function downloadHtml(html: string, title: string): void {
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${title.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase()}.html`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export const formatWhen = (iso: string | null | undefined): string => {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
};

export const levelTone = (level: string | null | undefined): string => {
  if (level === "healthy") return "text-go";
  if (level === "warning") return "text-amber-600";
  if (level === "critical" || level === "down") return "text-red-600";
  return "text-muted";
};
