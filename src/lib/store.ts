import { commissionFor, CUSTOM_MIN } from "../config/site";
import type { CodeRecord, DealRecord, LeadRecord, OrderRecord } from "./types";

/* Data layer: staff authentication is server-only. Non-sensitive UI state
 * can fall back to localStorage when the API is offline.                */

/* ── Where does the API live? ─────────────────────────────────────────
 * Default: this site's own origin (the Node server or Vite proxy).
 * A build-time VITE_FORGE_API configures a separate API. Runtime API hosts
 * are never accepted from URLs or localStorage: doing so would let a
 * phishing link redirect bearer-token requests to an attacker. Old browser
 * overrides are deleted for safety; api=clear is retained for legacy links.
 */
function safeApiOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    if (window.location.protocol === "https:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function apiBase(): string {
  if (typeof window === "undefined") return "";
  const env = (import.meta as { env?: Record<string, string> }).env?.VITE_FORGE_API;
  try {
    // Remove values left behind by the former, unsafe browser override.
    // Arbitrary `?api=` values are ignored; clear/same/reset remain harmless
    // cleanup aliases for old shared links.
    const qs = new URLSearchParams(window.location.search).get("api");
    if (qs && /^(clear|same|reset)$/i.test(qs.trim())) {
      localStorage.removeItem("forge_api");
      localStorage.removeItem("forge_api_verified");
    }
    localStorage.removeItem("forge_api");
    localStorage.removeItem("forge_api_verified");
  } catch {}
  return env ? safeApiOrigin(String(env)) || "" : "";
}

/** Prefix an /api/... path with the configured API origin. */
export const apiUrl = (path: string): string => apiBase() + path;

let serverState: boolean | null = null;
let serverCheckedAt = 0;
const SERVER_TTL_MS = 4000;

function timeoutSignal(ms: number): AbortSignal | undefined {
  return typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
    ? AbortSignal.timeout(ms)
    : undefined;
}

/* Why did the last API call fail?
 *
 * Staff sign-in used to report one message for every failure — "Staff server
 * is unavailable" — which reads like the server is down even when the real
 * problem is that the static host answers /api/* with index.html (a build
 * without VITE_FORGE_API), or a proxy/CORS block, or an HTTP error. That made
 * a rep's "I can't get in" impossible to diagnose from the screen.
 *
 * These are deliberately coarse: enough to tell the owner which of the three
 * situations it is, with no server internals and no token material. */
export type ApiFailure = "offline" | "not-api" | "http" | null;
let lastApiFailure: ApiFailure = null;
let lastApiStatus = 0;

/** What went wrong on the most recent API call, and the HTTP status if any. */
export function apiFailure(): { kind: ApiFailure; status: number } {
  return { kind: lastApiFailure, status: lastApiStatus };
}

function noteFailure(kind: ApiFailure, status = 0) {
  lastApiFailure = kind;
  lastApiStatus = status;
}

/* The health probe has to prove it reached the API, not just any 200.
 * A static host serving the SPA fallback answers /api/health with
 * index.html and status 200, which the old r.ok check read as "online" —
 * every later call then died parsing HTML as JSON. */
export async function serverUp(): Promise<boolean> {
  if (serverState !== null && Date.now() - serverCheckedAt < SERVER_TTL_MS) return serverState;
  try {
    const r = await fetch(apiUrl("/api/health"), { signal: timeoutSignal(1500) });
    const type = r.headers.get("content-type") || "";
    if (!r.ok) {
      serverState = false;
      noteFailure("http", r.status);
    } else if (!/application\/json/i.test(type)) {
      serverState = false;
      noteFailure("not-api", r.status);
    } else {
      const body = (await r.json().catch(() => null)) as { ok?: boolean } | null;
      serverState = body?.ok === true;
      if (serverState) noteFailure(null, r.status);
      else noteFailure(body ? "http" : "not-api", r.status);
    }
  } catch {
    serverState = false;
    noteFailure("offline");
  }
  serverCheckedAt = Date.now();
  return serverState;
}

export interface HealthStatus {
  ok: boolean;
  model?: boolean;
  stripe?: boolean;
  checkoutFallback?: boolean;
  membershipPrice?: boolean;
  membershipAvailable?: boolean;
  webhook?: boolean;
  /** true when the API can email the owner about a new application */
  notify?: boolean;
  sentinel?: boolean;
  /** true when the monitoring engine is enabled on the API */
  sentinelMonitoring?: boolean;
  /** true when the recurring scan scheduler is running */
  sentinelScheduler?: boolean;
  /** true when Stripe subscription checkout for Sentinel is configured */
  sentinelBilling?: boolean;
}

export async function health(): Promise<HealthStatus | null> {
  try {
    const r = await fetch(apiUrl("/api/health"), { signal: timeoutSignal(1500) });
    if (!r.ok) return null;
    return (await r.json()) as HealthStatus;
  } catch {
    return null;
  }
}

async function api<T>(path: string, init?: RequestInit): Promise<T | null> {
  if (!(await serverUp())) return null;
  try {
    const token = localStorage.getItem("fm_token") || "";
    const r = await fetch(path, {
      ...init,
      headers: {
        "content-type": "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(init?.headers || {}),
      },
      signal: init?.signal ?? timeoutSignal(8000),
    });
    if (r.status === 401) {
      noteFailure("http", 401);
      throw new Error("unauthorized");
    }
    if (!r.ok) noteFailure("http", r.status);
    const type = r.headers.get("content-type") || "";
    if (type && !/application\/json/i.test(type)) {
      /* A web page where JSON belongs: the request reached the static site,
       * not the API. */
      noteFailure("not-api", r.status);
      return null;
    }
    return (await r.json()) as T;
  } catch {
    if (lastApiFailure === null) noteFailure("offline");
    return null;
  }
}

function lsGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
const lsSet = (key: string, v: unknown) => localStorage.setItem(key, JSON.stringify(v));

const uid = () => Math.random().toString(36).slice(2, 8).toUpperCase();

/* ── orders ───────────────────────────────────────────────────────── */

export async function listOrders(): Promise<OrderRecord[]> {
  const remote = await api<OrderRecord[]>(apiUrl("/api/orders"));
  return remote ?? lsGet<OrderRecord[]>("fm_orders", []);
}

/** Owner-only: record that money actually landed for an order the webhook
 *  did not see (payment-link fallback, phone payment, cash). The owner
 *  checks the Stripe Dashboard first — this only writes it on the books. */
export async function markOrderPaid(
  id: string,
  amountReceived: number,
  reference: string,
): Promise<{ ok: boolean; error?: string }> {
  if (await serverUp()) {
    const r = await api<{ ok: boolean; already?: boolean; error?: string }>(apiUrl("/api/orders/mark-paid"), {
      method: "POST",
      body: JSON.stringify({ id, amountReceived, reference }),
    });
    if (!r) return { ok: false, error: "Couldn't reach the order desk. Try again." };
    if (!r.ok) {
      if (r.error === "owner-only") return { ok: false, error: "Only the owner can mark orders paid." };
      if (r.error === "not-found") return { ok: false, error: "That order isn't on the desk anymore." };
      if (r.error === "amount-mismatch") return { ok: false, error: "The amount doesn't match the order total. Nothing was recorded." };
      if (r.error === "reference-required") return { ok: false, error: "Enter the payment reference (for example the Cash App payment ID)." };
      if (r.error === "reference-already-used") return { ok: false, error: "That payment reference already settled another order. Nothing was recorded." };
      return { ok: false, error: "The order desk didn't accept that. Try again." };
    }
    return { ok: true };
  }
  return { ok: false, error: "The order desk is offline — start the API server first." };
}

/** Owner-only: refund a paid order. The build locks, and linked sale commission is reversed. */
export async function refundOrder(
  id: string,
  reference: string,
  note: string,
): Promise<{ ok: boolean; error?: string }> {
  if (await serverUp()) {
    const r = await api<{ ok: boolean; already?: boolean; error?: string }>(apiUrl("/api/orders/refund"), {
      method: "POST",
      body: JSON.stringify({ id, reference, note }),
    });
    if (!r) return { ok: false, error: "Couldn't reach the order desk. Try again." };
    if (!r.ok) {
      if (r.error === "owner-only") return { ok: false, error: "Only the owner can refund orders." };
      if (r.error === "order-not-paid") return { ok: false, error: "Only a paid order can be refunded." };
      if (r.error === "reference-required") return { ok: false, error: "Enter the refund reference (for example the Stripe refund ID)." };
      if (r.error === "reference-already-used") return { ok: false, error: "That refund reference was already used. Nothing was recorded." };
      return { ok: false, error: "The order desk didn't accept that. Try again." };
    }
    return { ok: true };
  }
  return { ok: false, error: "The order desk is offline — start the API server first." };
}

/* ── leads (assistant pipeline) ───────────────────────────────────── */

export async function saveLead(l: LeadRecord): Promise<void> {
  const all = lsGet<LeadRecord[]>("fm_leads", []);
  const i = all.findIndex((x) => x.id === l.id);
  if (i >= 0) all[i] = l;
  else all.unshift(l);
  lsSet("fm_leads", all);
  await api(apiUrl("/api/leads"), { method: "POST", body: JSON.stringify(l) });
}

export async function listLeads(): Promise<LeadRecord[]> {
  const remote = await api<LeadRecord[]>(apiUrl("/api/leads"));
  return remote ?? lsGet<LeadRecord[]>("fm_leads", []);
}

export function newLead(owner: string, industry: string): LeadRecord {
  return {
    id: uid(),
    code: `FM-${uid().slice(0, 4)}`,
    business: "",
    city: "",
    industry,
    privatelyOwned: false,
    established5yr: false,
    weakWebPresence: false,
    notes: "",
    stage: "researched",
    owner,
    createdAt: new Date().toISOString(),
  };
}

/* ── deals (closed sales + rep commission) ────────────────────────── */

export async function listDeals(): Promise<DealRecord[]> {
  const remote = await api<DealRecord[]>(apiUrl("/api/deals"));
  return remote ?? lsGet<DealRecord[]>("fm_deals", []);
}

const DEAL_ERRORS: Record<string, string> = {
  "business-required": "Who bought it? Add the business name.",
  "amount-required": "Enter what they paid.",
  "amount-unreasonable": "That sale amount doesn't look right — check the number.",
  "not-your-deal": "That's another rep's deal. Only the owner can change it.",
  "paid-deals-are-owner-only": "That deal is already paid out — only the owner can remove it.",
  "not-found": "That deal is already gone.",
  auth: "Your session expired. Clock in again.",
};
function dealErrorText(code: string): string {
  if (DEAL_ERRORS[code]) return DEAL_ERRORS[code];
  const m = code.match(/^custom-minimum-(\d+)$/);
  if (m) return `Custom builds start at $${m[1]}. The owner must approve scope and quote before an offer.`;
  return "The staff server didn't accept that. Try again.";
}

/** Save (or update) a deal. The server is the authority: it recomputes the
 *  commission and enforces who may change what. localStorage only becomes
 *  the record when the server is offline (demo mode). Returns the record
 *  as the server stored it, so the UI never shows numbers it didn't confirm. */
export async function saveDeal(d: DealRecord): Promise<{ ok: boolean; deal?: DealRecord; error?: string }> {
  if (await serverUp()) {
    const r = await api<{ ok: boolean; deal?: DealRecord; error?: string }>(apiUrl("/api/deals"), {
      method: "POST",
      body: JSON.stringify(d),
    });
    if (!r) return { ok: false, error: dealErrorText("auth") };
    if (!r.ok || !r.deal) return { ok: false, error: dealErrorText(r.error || "") };
    return { ok: true, deal: r.deal };
  }
  const all = lsGet<DealRecord[]>("fm_deals", []);
  const i = all.findIndex((x) => x.id === d.id);
  if (i >= 0) all[i] = d;
  else all.unshift(d);
  lsSet("fm_deals", all);
  return { ok: true, deal: d };
}

export async function removeDeal(id: string): Promise<{ ok: boolean; error?: string }> {
  if (await serverUp()) {
    const r = await api<{ ok: boolean; error?: string }>(`/api/deals/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!r) return { ok: false, error: dealErrorText("auth") };
    if (!r.ok) return { ok: false, error: dealErrorText(r.error || "") };
    return { ok: true };
  }
  lsSet("fm_deals", lsGet<DealRecord[]>("fm_deals", []).filter((x) => x.id !== id));
  return { ok: true };
}

export interface NewDealInput {
  business: string;
  kind: DealRecord["kind"];
  pages?: number;
  amount: number;
  monthlyTier?: number | null;
  rep: string;
  leadCode?: string;
  notes?: string;
  status?: DealRecord["status"];
}

/** Build a deal record with the commission math applied. Custom sales
 *  are floored at $500 — the record stores the floored amount so what
 *  the rep sees is what gets paid. */
export function newDeal(input: NewDealInput): DealRecord {
  const custom = input.kind === "custom";
  const c = commissionFor(input.amount, input.monthlyTier, custom);
  const now = new Date().toISOString();
  return {
    id: uid(),
    leadCode: input.leadCode?.trim() || undefined,
    business: input.business.trim(),
    kind: input.kind,
    pages: custom ? undefined : input.pages,
    amount: c.amount,
    monthlyTier: input.monthlyTier ?? null,
    commissionBase: c.base,
    commissionBonus: c.bonus,
    commissionTotal: c.total,
    rep: input.rep,
    status: input.status ?? "pending",
    notes: input.notes?.trim() || undefined,
    closedAt: now,
    createdAt: now,
  };
}

/** Human-readable reason a deal can't be logged, or null if it's fine. */
export function dealProblem(input: Pick<NewDealInput, "business" | "kind" | "amount">): string | null {
  if (!input.business.trim()) return "Who bought it? Add the business name.";
  if (!(input.amount > 0)) return "Enter what they paid.";
  if (input.kind === "custom" && input.amount < CUSTOM_MIN)
    return `Custom builds start at $${CUSTOM_MIN}. The owner must approve scope and quote before an offer.`;
  return null;
}

/* ── codes ────────────────────────────────────────────────────────── */

export async function listCodes(): Promise<CodeRecord[]> {
  const remote = await api<CodeRecord[]>(apiUrl("/api/codes"));
  return remote ?? lsGet<CodeRecord[]>("fm_codes", seedCodes());
}

function seedCodes(): CodeRecord[] {
  const seeds: CodeRecord[] = [
    { code: "WELCOME10", kind: "discount", value: 10, note: "Public welcome discount", createdAt: new Date().toISOString() },
    { code: "START-TONIGHT", kind: "discount", value: 15, note: "Owner special — confirm availability", createdAt: new Date().toISOString() },
    { code: "SENTINEL20", kind: "discount", value: 20, note: "Sentinel launch", createdAt: new Date().toISOString() },
  ];
  lsSet("fm_codes", seeds);
  return seeds;
}

export async function addCode(kind: CodeRecord["kind"], value?: number, note?: string): Promise<CodeRecord> {
  const rec: CodeRecord = {
    code: kind === "discount" ? `FM-${uid().slice(0, 4)}` : `STAFF-${uid()}`,
    kind,
    value,
    note,
    createdAt: new Date().toISOString(),
  };
  const all = await listCodes();
  lsSet("fm_codes", [rec, ...all]);
  await api(apiUrl("/api/codes"), { method: "POST", body: JSON.stringify(rec) });
  return rec;
}

export async function validateCode(code: string): Promise<CodeRecord | null> {
  const q = code.trim();
  if (!q) return null;
  if (await serverUp()) {
    try {
      const r = await fetch(apiUrl(`/api/codes/validate?code=${encodeURIComponent(q)}`), { signal: timeoutSignal(2500) });
      if (r.ok) {
        const hit = (await r.json()) as CodeRecord | null;
        if (hit && hit.code) return hit;
      }
    } catch {
      /* fall through to local */
    }
  }
  const all = lsGet<CodeRecord[]>("fm_codes", seedCodes());
  return all.find((c) => c.code.toLowerCase() === q.toLowerCase() && c.kind === "discount") ?? null;
}

/* ── sales intake — stamped applications (forge-mode-jobs → /intake) ─ */
import type { ApplicationRecord } from "./types";

export type VerifyResult =
  | { ok: true; valid: true; code: string; offline?: boolean; application: { code: string; name: string; email?: string; createdAt: string; status: string } }
  | { ok: true; valid: false; code: string }
  | { ok: false; error: string };

function localStamp(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return `FM-APP-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

export async function verifyApplication(code: string): Promise<VerifyResult> {
  const q = String(code || "").trim();
  if (!q) return { ok: false, error: "code-required" };
  const normalized = q.toUpperCase().replace(/\s+/g, "");
  // The server is the sole production authority. A 404, 429, timeout, or
  // malformed response is an outage—not proof that the applicant's stamp is bad.
  try {
    const r = await fetch(apiUrl(`/api/applications/verify?code=${encodeURIComponent(normalized)}`), { signal: timeoutSignal(3500) });
    if (r.ok) {
      const j = (await r.json()) as VerifyResult & { ok: boolean };
      if (j && "valid" in j && typeof j.valid === "boolean") return j as VerifyResult;
    }
  } catch {}

  // A development-only door keeps local screenshots/test flows usable. It is
  // deliberately unavailable in production and is never treated as a real stamp.
  if (import.meta.env.DEV) {
    if (normalized === "FM-APP-DEMO01") {
      return { ok: true, valid: true, code: normalized, offline: true, application: { code: normalized, name: "Demo Applicant", email: "demo@forge-mode.test", createdAt: new Date().toISOString(), status: "pending" } };
    }
    const cached = lsGet<ApplicationRecord[]>("fm_applications", []);
    const hit = cached.find((application) => String(application.code || "").toUpperCase() === normalized);
    if (hit) {
      return { ok: true, valid: true, code: hit.code, offline: true, application: { code: hit.code, name: hit.name, email: hit.email, createdAt: hit.createdAt, status: hit.status } };
    }
  }
  return { ok: false, error: "verification-unavailable" };
}

export async function createApplication(payload: Record<string, unknown>): Promise<{ ok: boolean; code?: string; application?: { code: string; name: string; email?: string; createdAt: string; status: string }; error?: string }> {
  try {
    const r = await fetch(apiUrl("/api/applications"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: timeoutSignal(8000),
    });
    const j = (await r.json()) as any;
    if (j?.ok && j?.code) {
      // cache locally so offline verify works
      const rec: ApplicationRecord = {
        id: `local-${j.code}`,
        code: j.code,
        name: String((payload as any).name || (payload as any)["Full Name"] || ""),
        email: String((payload as any).email || (payload as any).Email || "").toLowerCase(),
        createdAt: j.application?.createdAt || new Date().toISOString(),
        status: j.application?.status || "pending",
      };
      const all = lsGet<ApplicationRecord[]>("fm_applications", []);
      if (!all.some((a) => a.code === rec.code)) {
        all.unshift(rec);
        lsSet("fm_applications", all);
      }
    }
    return j;
  } catch {
    // Offline stamps only exist in a development build. Production must fail
    // closed because a client-minted code cannot prove an application exists.
    if (!import.meta.env.DEV) return { ok: false, error: "application-service-unavailable" };
    let code: string;
    try { code = localStamp(); }
    catch { return { ok: false, error: "secure-random-unavailable" }; }
    const rec: ApplicationRecord = {
      id: `local-${code}`,
      code,
      name: String((payload as any).name || (payload as any)["Full Name"] || ""),
      email: String((payload as any).email || (payload as any).Email || "").toLowerCase(),
      createdAt: new Date().toISOString(),
      status: "pending",
      source: "offline-demo",
    };
    const all = lsGet<ApplicationRecord[]>("fm_applications", []);
    all.unshift(rec);
    lsSet("fm_applications", all.slice(0, 200));
    return { ok: true, code, application: { code, name: rec.name, email: rec.email, createdAt: rec.createdAt, status: rec.status } };
  }
}

export async function recordTrainingAccess(code: string): Promise<{ ok: boolean; error?: string }> {
  const q = String(code || "").trim();
  if (!q) return { ok: false, error: "code-required" };
  try {
    const r = await fetch(apiUrl("/api/training/access"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: q }),
      signal: timeoutSignal(4000),
    });
    const j = (await r.json()) as any;
    return { ok: !!j?.ok, error: j?.error };
  } catch {
    return { ok: false, error: "training-access-unavailable" };
  }
}

export async function fetchTrainingManifest(code: string): Promise<{ ok: boolean; valid?: boolean; code?: string; name?: string; training?: { title: string; version: string; modules: number; downloads: { id: string; label: string; href: string; kind: string }[] }; error?: string } | null> {
  const q = String(code || "").trim();
  if (!q) return null;
  try {
    const r = await fetch(apiUrl(`/api/training/manifest?code=${encodeURIComponent(q)}`), { signal: timeoutSignal(4000) });
    if (r.ok) return (await r.json()) as any;
  } catch {}
  // offline fallback
  const v = await verifyApplication(q);
  if ((v as any)?.valid) {
    return {
      ok: true,
      valid: true,
      code: (v as any).code,
      name: (v as any).application?.name,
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
    };
  }
  return { ok: false, valid: false, error: "invalid-code" };
}

/* ── application mail ───────────────────────────────────────────────────
 * Worldwide applicants arrive outside office hours, so the API can email the
 * owner the moment one lands. These two calls let the owner see whether that
 * mail is armed and prove it works without waiting for a stranger to apply.
 * Both are owner-only on the server; the SMTP password never reaches us. */
export interface NotificationStatus {
  ok?: boolean;
  configured: boolean;
  reason?: string;
  host?: string | null;
  port?: number | null;
  secure?: boolean;
  from?: string | null;
  to?: string[];
  authenticated?: boolean;
  delivered?: number;
  failed?: number;
  skipped?: number;
  history?: { at: string; ok: boolean; kind: string; subject?: string; error?: string }[];
  error?: string;
}

export async function notificationStatus(): Promise<NotificationStatus | null> {
  const remote = await api<NotificationStatus>(apiUrl("/api/notifications/status"));
  if (!remote) return null;
  if (remote.error === "owner-only" || remote.error === "auth") return { configured: false, reason: remote.error };
  return remote;
}

export async function sendNotificationTest(): Promise<{ ok: boolean; error?: string }> {
  if (!(await serverUp())) return { ok: false, error: "The API isn't reachable, so no test mail was sent." };
  const r = await api<{ ok: boolean; error?: string }>(apiUrl("/api/notifications/test"), { method: "POST", body: JSON.stringify({}) });
  if (!r) return { ok: false, error: "The mail desk didn't answer. Check the SMTP settings and try again." };
  if (!r.ok) {
    if (r.error === "owner-only") return { ok: false, error: "Only the owner can send a test email." };
    if (r.error === "rate-limited") return { ok: false, error: "Too many test emails this hour. Wait a little and try again." };
    return { ok: false, error: `Delivery failed: ${r.error || "unknown reason"}` };
  }
  return { ok: true };
}

export async function listApplications(): Promise<ApplicationRecord[]> {
  const remote = await api<ApplicationRecord[]>(apiUrl("/api/applications"));
  return remote ?? lsGet<ApplicationRecord[]>("fm_applications", []);
}

/**
 * Owner-only hiring decision. Applications arrive "pending"; the server
 * refuses this call from any other account and never trusts a client-set
 * status on the way in. A local build without the API has no owner, so this
 * fails loudly instead of pretending a decision was recorded.
 */
export async function setApplicationStatus(
  code: string,
  status: ApplicationRecord["status"],
  notes?: string
): Promise<{ ok: boolean; error?: string }> {
  const stamp = String(code || "").trim();
  if (!stamp) return { ok: false, error: "No application code was supplied." };
  if (!(await serverUp())) return { ok: false, error: "The API isn't reachable, so the decision wasn't recorded. Try again." };
  const r = await api<{ ok: boolean; error?: string }>(apiUrl("/api/applications/status"), {
    method: "POST",
    body: JSON.stringify({ code: stamp, status, notes: notes || undefined }),
  });
  if (!r) return { ok: false, error: "The intake desk didn't answer. The decision wasn't recorded." };
  if (!r.ok) {
    if (r.error === "owner-only") return { ok: false, error: "Only the owner can move an application through hiring." };
    if (r.error === "not-found") return { ok: false, error: "That application isn't in the queue anymore." };
    if (r.error === "invalid-status") return { ok: false, error: "That status isn't one of pending, approved, rejected, or onboarded." };
    return { ok: false, error: "The intake desk rejected that. Try again." };
  }
  /* keep the offline mirror in step so a refresh before the next fetch is right */
  const all = lsGet<ApplicationRecord[]>("fm_applications", []);
  const hit = all.find((application) => String(application.code || "").toUpperCase() === stamp.toUpperCase());
  if (hit) {
    hit.status = status;
    if (notes) hit.notes = notes;
    lsSet("fm_applications", all);
  }
  return { ok: true };
}

/**
 * Owner-only: register an applicant who applied through the old
 * forge-mode-jobs site (browser-minted stamp, emailed to the owner,
 * never recorded here) — or whose record was lost — so the key she
 * already holds verifies at /intake and /console. Pass her existing
 * stamp as `legacyCode` to make *that* key work; omit it and the server
 * mints a fresh key the owner can hand her. She never has to apply again.
 */
export async function importApplication(input: {
  name: string;
  email: string;
  phone?: string;
  legacyCode?: string;
  market?: string;
  location?: string;
  appliedAt?: string;
}): Promise<{ ok: boolean; code?: string; existing?: boolean; error?: string }> {
  if (!String(input.name || "").trim()) return { ok: false, error: "Name is required." };
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(String(input.email || "").trim())) return { ok: false, error: "A valid email is required." };
  if (!(await serverUp())) return { ok: false, error: "The API isn't reachable, so she wasn't registered. Try again." };
  const r = await api<{ ok: boolean; code?: string; existing?: boolean; error?: string }>(apiUrl("/api/applications/import"), {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!r?.ok || !r.code) {
    if (r?.error === "owner-only") return { ok: false, error: "Only the owner can register an applicant by hand." };
    if (r?.error === "invalid-code") return { ok: false, error: "That key doesn't look like an FM-APP key. Check it letter-by-letter, or leave it blank to mint a fresh one." };
    if (r?.error === "rate-limited") return { ok: false, error: "Too many registrations this hour. Wait a little and try again." };
    return { ok: false, error: "The intake desk didn't register her. Try again." };
  }
  return { ok: true, code: r.code, existing: r.existing };
}


/* ── auth ─────────────────────────────────────────────────────────── */

function rememberSession(token: string, name?: string, role?: string, user?: string, mustChangePassword = false) {
  localStorage.setItem("fm_token", token);
  if (name) localStorage.setItem("fm_user", name);
  if (role) localStorage.setItem("fm_role", role);
  if (user) localStorage.setItem("fm_login_user", user.toLowerCase());
  if (mustChangePassword) localStorage.setItem("fm_force_password_change", "1");
  else localStorage.removeItem("fm_force_password_change");
}

export async function login(
  user: string,
  pass: string
): Promise<{ ok: boolean; name?: string; role?: string; user?: string; mustChangePassword?: boolean; error?: string }> {
  const remote = await api<{
    ok: boolean; token?: string; name?: string; role?: string; user?: string;
    mustChangePassword?: boolean; error?: string;
  }>(apiUrl("/api/login"), {
    method: "POST",
    body: JSON.stringify({ user: String(user || "").trim(), pass }),
  });
  if (remote) {
    if (remote.ok && remote.token) rememberSession(remote.token, remote.name, remote.role, remote.user, remote.mustChangePassword);
    return {
      ok: !!remote.ok,
      name: remote.name,
      role: remote.role,
      user: remote.user,
      mustChangePassword: remote.mustChangePassword,
      error: remote.error,
    };
  }
  /* Nothing came back at all. Say which kind of "nothing": a rep can act on
   * "this site isn't wired to the staff server" (tell the owner) but not on a
   * message that blames the server for a build setting. */
  const why = apiFailure();
  if (why.kind === "not-api") {
    return {
      ok: false,
      error:
        "This site isn't connected to the staff server yet — the address answered with a web page instead of the API. It's not your key. Please tell the owner: /api answered HTML.",
    };
  }
  if (why.kind === "http") {
    return {
      ok: false,
      error: `The staff server is online but returned an error (${why.status}). Try again in a minute, and tell the owner if it keeps happening.`,
    };
  }
  return {
    ok: false,
    error: "Can't reach the staff server from this device. Check your connection and try again — if it keeps happening, tell the owner: /api unreachable.",
  };
}

export async function changePassword(
  current: string,
  next: string,
  user?: string,
  newUsername?: string
): Promise<{ ok: boolean; error?: string; token?: string; user?: string; mustChangePassword?: boolean }> {
  if (!(await serverUp())) return { ok: false, error: "Staff server is offline — start it to change passwords." };
  try {
    const token = localStorage.getItem("fm_token") || "";
    const r = await fetch(apiUrl("/api/change-password"), {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ current, next, user, newUsername }),
      signal: timeoutSignal(8000),
    });
    const result = (await r.json()) as { ok: boolean; error?: string; token?: string; user?: string; mustChangePassword?: boolean };
    if (result.ok && result.token) localStorage.setItem("fm_token", result.token);
    if (result.ok && result.user) localStorage.setItem("fm_login_user", result.user.toLowerCase());
    if (result.ok && result.mustChangePassword) localStorage.setItem("fm_force_password_change", "1");
    else if (result.ok) localStorage.removeItem("fm_force_password_change");
    return result;
  } catch {
    return { ok: false, error: "Couldn't reach the staff server." };
  }
}

export async function listStaff(): Promise<{ user: string; name: string; role: string }[]> {
  const remote = await api<{ user: string; name: string; role: string }[]>(apiUrl("/api/staff"));
  return remote ?? [];
}

export function isAuthed(): boolean {
  return !!localStorage.getItem("fm_token");
}

export async function validateSession(): Promise<boolean> {
  const token = localStorage.getItem("fm_token");
  if (!token) return false;
  // Discard tokens from the former local-only demo implementation.
  if (token.startsWith("demo-")) {
    logout();
    return false;
  }
  // A server-issued token must be checked by the API. A cached browser role
  // alone is never sufficient to open a staff portal.
  if (!(await serverUp())) return false;
  try {
    const r = await fetch(apiUrl("/api/me"), {
      headers: { authorization: `Bearer ${token}` },
      signal: timeoutSignal(2000),
    });
    if (r.ok) {
      const j = (await r.json()) as { user?: string; name?: string; role?: string; mustChangePassword?: boolean };
      if (j?.name) localStorage.setItem("fm_user", j.name);
      if (j?.user) localStorage.setItem("fm_login_user", j.user.toLowerCase());
      if (j?.role) localStorage.setItem("fm_role", j.role);
      if (j?.mustChangePassword) localStorage.setItem("fm_force_password_change", "1");
      else localStorage.removeItem("fm_force_password_change");
      return true;
    }
    if (r.status === 401) {
      logout();
      return false;
    }
  } catch {
    /* network blip — do not trust a cached session for staff access */
  }
  return false;
}

export function sessionName(): string {
  return localStorage.getItem("fm_user") || sessionUser() || "Staff";
}

export function sessionUser(): string {
  return localStorage.getItem("fm_login_user") || "";
}

export function sessionRole(): string {
  return localStorage.getItem("fm_role") || "staff";
}

export function requiresPasswordChange(): boolean {
  return localStorage.getItem("fm_force_password_change") === "1";
}

export function logout(): void {
  localStorage.removeItem("fm_token");
  localStorage.removeItem("fm_user");
  localStorage.removeItem("fm_login_user");
  localStorage.removeItem("fm_role");
  localStorage.removeItem("fm_force_password_change");
}
