import { commissionFor, CUSTOM_MIN } from "../config/site";
import type { CodeRecord, DealRecord, LeadRecord, OrderRecord } from "./types";

/* Data layer: talks to the Forge API server when it's up; falls back
 * to localStorage so the demo works anywhere.                         */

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
    const r = await fetch("/api/health", { signal: timeoutSignal(1500) });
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
    const r = await fetch("/api/health", { signal: timeoutSignal(1500) });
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
  await api("/api/orders", { method: "POST", body: JSON.stringify(o) });
}

export async function listOrders(): Promise<OrderRecord[]> {
  const remote = await api<OrderRecord[]>("/api/orders");
  return remote ?? lsGet<OrderRecord[]>("fm_orders", []);
}

/* ── leads (assistant pipeline) ───────────────────────────────────── */

export async function saveLead(l: LeadRecord): Promise<void> {
  const all = lsGet<LeadRecord[]>("fm_leads", []);
  const i = all.findIndex((x) => x.id === l.id);
  if (i >= 0) all[i] = l;
  else all.unshift(l);
  lsSet("fm_leads", all);
  await api("/api/leads", { method: "POST", body: JSON.stringify(l) });
}

export async function listLeads(): Promise<LeadRecord[]> {
  const remote = await api<LeadRecord[]>("/api/leads");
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
  const remote = await api<DealRecord[]>("/api/deals");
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
    const r = await api<{ ok: boolean; deal?: DealRecord; error?: string }>("/api/deals", {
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
  sameDay: boolean;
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
  const c = commissionFor(input.amount, input.sameDay, custom);
  const now = new Date().toISOString();
  return {
    id: uid(),
    leadCode: input.leadCode?.trim() || undefined,
    business: input.business.trim(),
    kind: input.kind,
    pages: custom ? undefined : input.pages,
    amount: c.amount,
    sameDay: input.sameDay,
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
  const remote = await api<CodeRecord[]>("/api/codes");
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
  await api("/api/codes", { method: "POST", body: JSON.stringify(rec) });
  return rec;
}

export async function validateCode(code: string): Promise<CodeRecord | null> {
  const q = code.trim();
  if (!q) return null;
  if (await serverUp()) {
    try {
      const r = await fetch(`/api/codes/validate?code=${encodeURIComponent(q)}`, { signal: timeoutSignal(2500) });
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
  const remote = await api<{ ok: boolean; token?: string; name?: string; role?: string; error?: string }>("/api/login", {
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
    const r = await fetch("/api/change-password", {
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
  const remote = await api<{ user: string; name: string; role: string }[]>("/api/staff");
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
    const r = await fetch("/api/me", {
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
