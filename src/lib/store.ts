import { commissionFor, CUSTOM_MIN } from "../config/site";
import type { CodeRecord, DealRecord, LeadRecord, OrderRecord } from "./types";

/* Data layer: talks to the Forge API server when it's up; falls back
 * to localStorage so the demo works anywhere.                         */

/* ── Where does the API live? ─────────────────────────────────────────
 * Default: this site's own origin (npm start / node server/index.mjs,
 * or any host that serves both the site and the API).
 * When the site is deployed statically (e.g. Vercel) and the API runs
 * on its own always-on host, point the site at it — first match wins:
 *   1. ?api=https://your-api-host   (one visit, remembered automatically)
 *      ?api=clear                   (forgets the override)
 *   2. localStorage.setItem("forge_api", "https://your-api-host")
 *   3. build-time env: VITE_FORGE_API=https://your-api-host
 * A dead or wrong override never bricks anything: every call falls back
 * to offline behavior when the API can't be reached.                    */
export function apiBase(): string {
  if (typeof window === "undefined") return "";
  try {
    const qs = new URLSearchParams(window.location.search).get("api");
    if (qs) {
      if (/^(clear|same|reset)$/i.test(qs.trim())) localStorage.removeItem("forge_api");
      else localStorage.setItem("forge_api", qs.trim());
    }
    const stored = localStorage.getItem("forge_api");
    if (stored) return stored.replace(/\/+$/, "");
  } catch {}
  const env = (import.meta as { env?: Record<string, string> }).env?.VITE_FORGE_API;
  if (env) return String(env).replace(/\/+$/, "");
  return "";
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

export async function serverUp(): Promise<boolean> {
  if (serverState !== null && Date.now() - serverCheckedAt < SERVER_TTL_MS) return serverState;
  try {
    const r = await fetch(apiUrl("/api/health"), { signal: timeoutSignal(1500) });
    serverState = r.ok;
  } catch {
    serverState = false;
  }
  serverCheckedAt = Date.now();
  return serverState;
}

export interface HealthStatus {
  ok: boolean;
  model?: boolean;
  stripe?: boolean;
  membershipPrice?: boolean;
  webhook?: boolean;
  sentinel?: boolean;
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
    if (r.status === 401) throw new Error("unauthorized");
    return (await r.json()) as T;
  } catch {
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

export async function saveOrder(o: OrderRecord): Promise<void> {
  const all = lsGet<OrderRecord[]>("fm_orders", []);
  lsSet("fm_orders", [o, ...all]);
  await api(apiUrl("/api/orders"), { method: "POST", body: JSON.stringify(o) });
}

export async function listOrders(): Promise<OrderRecord[]> {
  const remote = await api<OrderRecord[]>(apiUrl("/api/orders"));
  return remote ?? lsGet<OrderRecord[]>("fm_orders", []);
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
  if (m) return `Custom builds start at $${m[1]}. Quote at least that — there's no cap on the top end.`;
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
    return `Custom builds start at $${CUSTOM_MIN}. Quote at least that — there's no cap on the top end.`;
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
    { code: "START-TONIGHT", kind: "discount", value: 15, note: "Owner special — 24h builds", createdAt: new Date().toISOString() },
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
  | { ok: true; valid: true; code: string; offline?: boolean; application: { code: string; name: string; email: string; createdAt: string; status: string } }
  | { ok: true; valid: false; code: string }
  | { ok: false; error: string };

/* Shape of a real application stamp (server uses the same rule). */
const STAMP_RE = /^FM-APP-[A-Z0-9]{4,10}$/i;

export async function verifyApplication(code: string): Promise<VerifyResult> {
  const q = String(code || "").trim();
  if (!q) return { ok: false, error: "code-required" };
  // try server first — it's the source of truth
  try {
    const r = await fetch(apiUrl(`/api/applications/verify?code=${encodeURIComponent(q)}`), { signal: timeoutSignal(3500) });
    if (r.ok) {
      const j = (await r.json()) as VerifyResult & { ok: boolean };
      if (j && typeof (j as any).valid === "boolean") return j as VerifyResult;
    }
  } catch {}
  // offline / demo fallback: allow the seed demo code and any FM-APP- code cached in localStorage
  const normalized = q.toUpperCase().trim();
  if (normalized === "FM-APP-DEMO01") {
    return { ok: true, valid: true, code: normalized, application: { code: normalized, name: "Demo Applicant", email: "demo@forge-mode.test", createdAt: new Date().toISOString(), status: "approved" } };
  }
  const cached = lsGet<ApplicationRecord[]>("fm_applications", []);
  const hit = cached.find((a) => String(a.code || "").toUpperCase() === normalized);
  if (hit) return { ok: true, valid: true, code: hit.code, application: { code: hit.code, name: hit.name, email: hit.email, createdAt: hit.createdAt, status: hit.status } };
  // Server unreachable AND the stamp is well-formed: the jobs site mints
  // FM-APP-XXXXXX locally whenever the API is down, so blocking a correctly
  // shaped key here would brick the funnel on a static deploy. Accept it,
  // flag it offline, and cache it. A reachable server is ALWAYS authoritative
  // — if it says valid:false, that answer is returned above, never softened.
  if (STAMP_RE.test(normalized)) {
    const rec: ApplicationRecord = {
      id: `offline-${normalized}`,
      code: normalized,
      name: "Partner",
      email: "",
      createdAt: new Date().toISOString(),
      status: "approved",
    };
    if (!cached.some((a) => String(a.code || "").toUpperCase() === normalized)) {
      cached.unshift(rec);
      try { localStorage.setItem("fm_applications", JSON.stringify(cached.slice(0, 200))); } catch {}
    }
    return { ok: true, valid: true, code: normalized, offline: true, application: { code: rec.code, name: rec.name, email: rec.email, createdAt: rec.createdAt, status: rec.status } };
  }
  return { ok: true, valid: false, code: normalized };
}

export async function createApplication(payload: Record<string, unknown>): Promise<{ ok: boolean; code?: string; application?: { code: string; name: string; email: string; createdAt: string; status: string }; error?: string; deduped?: boolean }> {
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
        status: j.application?.status || "approved",
      };
      const all = lsGet<ApplicationRecord[]>("fm_applications", []);
      if (!all.some((a) => a.code === rec.code)) {
        all.unshift(rec);
        lsSet("fm_applications", all);
      }
    }
    return j;
  } catch {
    // offline — mint a local demo code so the flow can still be tested
    const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
    const code = `FM-APP-${rand}`;
    const rec: ApplicationRecord = {
      id: `local-${code}`,
      code,
      name: String((payload as any).name || (payload as any)["Full Name"] || ""),
      email: String((payload as any).email || (payload as any).Email || "").toLowerCase(),
      createdAt: new Date().toISOString(),
      status: "approved",
    };
    const all = lsGet<ApplicationRecord[]>("fm_applications", []);
    all.unshift(rec);
    lsSet("fm_applications", all);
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
    return { ok: true };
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

export async function listApplications(): Promise<ApplicationRecord[]> {
  const remote = await api<ApplicationRecord[]>(apiUrl("/api/applications"));
  return remote ?? lsGet<ApplicationRecord[]>("fm_applications", []);
}


/* ── auth ─────────────────────────────────────────────────────────── */

function rememberSession(token: string, name?: string, role?: string) {
  localStorage.setItem("fm_token", token);
  if (name) localStorage.setItem("fm_user", name);
  if (role) localStorage.setItem("fm_role", role);
}

export async function login(
  user: string,
  pass: string
): Promise<{ ok: boolean; name?: string; role?: string; error?: string }> {
  const remote = await api<{ ok: boolean; token?: string; name?: string; role?: string; error?: string }>(apiUrl("/api/login"), {
    method: "POST",
    body: JSON.stringify({ user: String(user || "").trim(), pass }),
  });
  if (remote) {
    if (remote.ok && remote.token) rememberSession(remote.token, remote.name, remote.role);
    return { ok: !!remote.ok, name: remote.name, role: remote.role, error: remote.error };
  }
  // Offline demo credentials so the portal is explorable without the server.
  const demo: Record<string, { pass: string; name: string; role: string }> = {
    owner: { pass: "start-tonight", name: "Owner", role: "owner" },
    assistant: { pass: "research-call-close", name: "Assistant", role: "staff" },
    trainee: { pass: "first-week", name: "Trainee", role: "trainee" },
    rep: { pass: "close-tonight", name: "Rep", role: "rep" },
  };
  const d = demo[String(user || "").trim().toLowerCase()];
  if (d && d.pass === pass) {
    rememberSession(`demo-${String(user).trim().toLowerCase()}`, d.name, d.role);
    return { ok: true, name: d.name, role: d.role };
  }
  return { ok: false, error: "Wrong username or password." };
}

export async function changePassword(
  current: string,
  next: string,
  user?: string
): Promise<{ ok: boolean; error?: string }> {
  if (!(await serverUp())) return { ok: false, error: "Staff server is offline — start it to change passwords." };
  try {
    const token = localStorage.getItem("fm_token") || "";
    const r = await fetch(apiUrl("/api/change-password"), {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ current, next, user }),
      signal: timeoutSignal(8000),
    });
    return (await r.json()) as { ok: boolean; error?: string };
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
  if (!(await serverUp())) return true;
  try {
    const r = await fetch(apiUrl("/api/me"), {
      headers: { authorization: `Bearer ${token}` },
      signal: timeoutSignal(2000),
    });
    if (r.ok) {
      const j = (await r.json()) as { name?: string; role?: string };
      if (j?.name) localStorage.setItem("fm_user", j.name);
      if (j?.role) localStorage.setItem("fm_role", j.role);
      return true;
    }
    if (r.status === 401) {
      logout();
      return false;
    }
  } catch {
    /* network blip — keep the local session */
  }
  return true;
}

export function sessionName(): string {
  const stored = localStorage.getItem("fm_user");
  if (stored) return stored;
  const token = localStorage.getItem("fm_token") || "";
  if (token.startsWith("demo-owner")) return "Owner";
  if (token.startsWith("demo-assistant")) return "Assistant";
  return "Staff";
}

export function sessionRole(): string {
  return localStorage.getItem("fm_role") || "staff";
}

export function logout(): void {
  localStorage.removeItem("fm_token");
  localStorage.removeItem("fm_user");
  localStorage.removeItem("fm_role");
}
