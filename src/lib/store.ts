import type { CodeRecord, LeadRecord, OrderRecord } from "./types";

/* Data layer: talks to the Forge API server when it's up; falls back
 * to localStorage so the demo works anywhere.                         */

let serverState: boolean | null = null;

export async function serverUp(): Promise<boolean> {
  if (serverState !== null) return serverState;
  try {
    const r = await fetch("/api/health", { signal: AbortSignal.timeout(1500) });
    serverState = r.ok;
  } catch {
    serverState = false;
  }
  return serverState;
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

/* ── codes ────────────────────────────────────────────────────────── */

export async function listCodes(): Promise<CodeRecord[]> {
  const remote = await api<CodeRecord[]>("/api/codes");
  return remote ?? lsGet<CodeRecord[]>("fm_codes", seedCodes());
}

function seedCodes(): CodeRecord[] {
  const seeds: CodeRecord[] = [
    { code: "WELCOME10", kind: "discount", value: 10, note: "Public welcome discount", createdAt: new Date().toISOString() },
    { code: "START-TONIGHT", kind: "discount", value: 15, note: "Owner special — 24h builds", createdAt: new Date().toISOString() },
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
  const all = await listCodes();
  const hit = all.find((c) => c.code.toLowerCase() === code.trim().toLowerCase() && c.kind === "discount");
  return hit ?? null;
}

/* ── auth ─────────────────────────────────────────────────────────── */

export async function login(user: string, pass: string): Promise<{ ok: boolean; name?: string; error?: string }> {
  const remote = await api<{ ok: boolean; token?: string; name?: string; error?: string }>("/api/login", {
    method: "POST",
    body: JSON.stringify({ user, pass }),
  });
  if (remote) {
    if (remote.ok && remote.token) localStorage.setItem("fm_token", remote.token);
    return { ok: remote.ok, name: remote.name, error: remote.error };
  }
  // Offline demo credentials so the portal is explorable without the server.
  const demo: Record<string, { pass: string; name: string }> = {
    owner: { pass: "start-tonight", name: "Owner" },
    assistant: { pass: "research-call-close", name: "Assistant" },
  };
  const d = demo[user.toLowerCase()];
  if (d && d.pass === pass) {
    localStorage.setItem("fm_token", `demo-${user.toLowerCase()}`);
    localStorage.setItem("fm_user", d.name);
    return { ok: true, name: d.name };
  }
  return { ok: false, error: "Wrong username or password." };
}

export function sessionName(): string {
  return localStorage.getItem("fm_user") || (localStorage.getItem("fm_token")?.startsWith("demo-owner") ? "Owner" : "Staff");
}

export function logout(): void {
  localStorage.removeItem("fm_token");
  localStorage.removeItem("fm_user");
}
