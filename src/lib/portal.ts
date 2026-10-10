/* ── Portal data layer — the sales pipeline + training portal client ──
 * Talks to the same Forge API server as the staff portal (token in
 * localStorage["fm_token"], base from store.ts). Every call returns
 * parsed JSON or an { ok:false, error } shape — pages decide what to
 * show. 401s throw Unauthorized so gates can bounce to the login.     */

import { apiUrl } from "./store";
import { OFFLINE_TRAINING_MODULES } from "../data/trainingModules";

/* ── types (mirror server shapes) ─────────────────────────────────── */

export type Role = "trainee" | "rep" | "owner" | "staff";
export const TIER: Record<string, number> = { trainee: 1, rep: 2, owner: 3, staff: 3 };
export const tierOf = (role: string | undefined | null): number => TIER[role || ""] || 0;
export const isAdmin = (role: string | undefined | null): boolean => tierOf(role) >= 3;

export interface PortalUser {
  user: string;
  name: string;
  role: Role;
  email: string;
  createdAt: string | null;
  approvedAt: string | null;
  trainingCompletedAt: string | null;
  callScheduledAt: string | null;
  callNote: string;
  promotedToRepAt: string | null;
  notApprovedAt: string | null;
  applicationCode: string | null;
  /** Rep payout gate: the owner has recorded a W-9 on file. Boolean only. */
  w9OnFile?: boolean;
  w9RecordedAt?: string | null;
  mustChangePassword?: boolean;
}

export interface TrainingModule {
  id: string;
  dayNumber: number;
  phase: "foundation" | "field" | "capstone";
  title: string;
  summary: string;
  content: string; // markdown
  requiresNote: boolean;
  order: number;
}

export interface ProgressRow {
  userId: string;
  moduleId: string;
  completedAt: string;
  note: string;
}

export interface GiftRecord {
  id: string;
  userId: string;
  businessOrProjectName: string;
  specSiteUrl: string;
  builtAt: string | null;
  requestedAt: string;
}

export type TargetStatus =
  | "queued"
  | "building"
  | "ready"
  | "downloaded"
  | "sold"
  | "declined"
  | "no_contact";

export interface TargetRecord {
  id: string;
  repId: string;
  businessName: string;
  city: string;
  industry: string;
  notes: string;
  contactInfo: { owner: string; phone: string; email: string; address: string; verified: boolean } | null;
  research: {
    summary: string;
    privatelyOwned: boolean;
    established: boolean;
    weakWebPresence: boolean;
    webPresenceNotes: string;
  } | null;
  specSiteUrl: string;
  pitchNotes: string;
  source: "auto" | "self_sourced" | "demo";
  status: TargetStatus;
  requestedAt: string;
  builtAt: string | null;
  readyAt: string | null;
  downloadedAt: string | null;
  outcomeLoggedAt: string | null;
  /** admin-view fields — only present in admin queue responses */
  rolledAt?: string | null;
  outcomeNote?: string;
  lastBuildError?: string | null;
}

export interface SaleRecord {
  id: string;
  repId: string;
  coRepId?: string | null;
  isSharedPartnerView?: boolean;
  targetId: string | null;
  business: string;
  amount: number;
  kind: "template" | "custom";
  pages: number | null;
  /** Legacy monthly-tier value retained for older sales; new sales ignore it. */
  monthlyTier: number | null;
  commissionBase: number;
  commissionBonus: number;
  commissionTotal: number;
  commissionPool?: number;
  coCommissionTotal?: number | null;
  closedAt: string;
  paidAt: string | null;
  notes: string;
  /** Set when the customer order this sale was linked to is paid. */
  orderId?: string | null;
  paidReference?: string | null;
  amountReceived?: number | null;
  /** Set when a refund, chargeback, or void reverses the sale. */
  reversedAt?: string | null;
  reversedKind?: "refund" | "chargeback" | "void" | null;
  clawbackAmount?: number | null;
}

export type AdditionType = "page" | "feature" | "custom";

export interface AdditionRecord {
  id: string;
  repId: string;
  saleId: string | null;
  business: string;
  type: AdditionType;
  description: string;
  price: number | null;
  commission: number | null;
  paymentStatus: "pending" | "paid";
  buildStatus: "quoted" | "building" | "shipped";
  requestedAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  notes: string;
}

export interface CommissionSummary {
  rep: string;
  sales: SaleRecord[];
  additions: AdditionRecord[];
  totals: {
    salesVolume: number;
    salesCommission: number;
    paidCommission: number;
    pendingCommission: number;
    additionsCommission: number;
  };
}

export interface TeamStats {
  user: string;
  targetsToday: number;
  ready: number;
  downloaded: number;
  sold: number;
  declined: number;
  noContact: number;
  engagement: number | null; // % of ready targets that got an outcome, private to D
  salesVolume: number;
  commissionTotal: number;
}

/* ── fetch wrapper ────────────────────────────────────────────────── */

export class Unauthorized extends Error {
  constructor() {
    super("unauthorized");
  }
}

async function portalFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem("fm_token") || "";
  let r: Response;
  try {
    r = await fetch(apiUrl(path), {
      ...init,
      headers: {
        "content-type": "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(init?.headers || {}),
      },
      signal: init?.signal ?? AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error("offline");
  }
  if (r.status === 401) throw new Unauthorized();
  if (!r.ok) throw new Error(`http-${r.status}`);
  try {
    return (await r.json()) as T;
  } catch {
    throw new Error("bad-response");
  }
}

const post = <T>(path: string, payload: unknown) =>
  portalFetch<T>(path, { method: "POST", body: JSON.stringify(payload) });
const del = <T>(path: string) => portalFetch<T>(path, { method: "DELETE" });

/* ── session / me ─────────────────────────────────────────────────── */

export async function portalMe(): Promise<PortalUser | null> {
  try {
    const j = await portalFetch<{ ok: boolean } & PortalUser>("/api/me");
    return j?.ok ? j : null;
  } catch {
    return null;
  }
}

/* ── team (admin) ─────────────────────────────────────────────────── */

export async function listTeam(): Promise<PortalUser[]> {
  return portalFetch<PortalUser[]>("/api/team");
}

export interface CreateAccountInput {
  user: string;
  name: string;
  role: Role;
  email?: string;
  pass: string;
  applicationCode?: string;
}

export async function createAccount(
  input: CreateAccountInput
): Promise<{ ok: boolean; account?: PortalUser; credentials?: { user: string; pass: string }; error?: string }> {
  return post("/api/team", input);
}

export async function setRole(user: string, role: Role): Promise<{ ok: boolean; error?: string }> {
  return post("/api/team/role", { user, role });
}

export async function callDecision(
  user: string,
  approve: boolean,
  note: string
): Promise<{ ok: boolean; error?: string }> {
  return post("/api/team/call-decision", { user, approve, note });
}

export async function teamStats(): Promise<TeamStats[]> {
  return portalFetch<TeamStats[]>("/api/team/stats");
}

/* ── training ─────────────────────────────────────────────────────── */

export interface TrainingState {
  modules: TrainingModule[];
  progress: ProgressRow[];
  user: PortalUser;
  counts: { total: number; done: number };
  /** Present when the static training snapshot is being used. */
  offline?: boolean;
}

const OFFLINE_PROGRESS_KEY = "fm_training_progress";

function offlineUser(): PortalUser {
  const role = (localStorage.getItem("fm_role") || "trainee") as Role;
  const user = localStorage.getItem("fm_user") || "offline-trainee";
  return {
    user,
    name: user === "offline-trainee" ? "Trainee" : user,
    role: ["trainee", "rep", "owner", "staff"].includes(role) ? role : "trainee",
    email: "",
    createdAt: null,
    approvedAt: null,
    trainingCompletedAt: null,
    callScheduledAt: null,
    callNote: "",
    promotedToRepAt: null,
    notApprovedAt: null,
    applicationCode: null,
  };
}

function offlineProgress(): ProgressRow[] {
  try {
    const rows = JSON.parse(localStorage.getItem(OFFLINE_PROGRESS_KEY) || "[]");
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

function saveOfflineProgress(rows: ProgressRow[]) {
  try { localStorage.setItem(OFFLINE_PROGRESS_KEY, JSON.stringify(rows)); } catch {}
}

function offlineTrainingState(): TrainingState {
  const user = offlineUser();
  const progress = offlineProgress().filter((p) => p.userId === user.user);
  const moduleIds = new Set(OFFLINE_TRAINING_MODULES.map((m) => m.id));
  const done = new Set(progress.map((p) => p.moduleId));
  return {
    modules: OFFLINE_TRAINING_MODULES,
    progress,
    user,
    counts: { total: OFFLINE_TRAINING_MODULES.length, done: [...done].filter((id) => moduleIds.has(id)).length },
    offline: true,
  };
}

export async function trainingState(): Promise<TrainingState> {
  try {
    const state = await portalFetch<TrainingState>("/api/training/state");
    if (!Array.isArray(state.modules) || !Array.isArray(state.progress)) throw new Error("bad-training-state");
    return state;
  } catch (error) {
    // A static deploy or a Vite-only dev server has no portal API. Keep the
    // guide readable and let progress stay local instead of spinning forever.
    if (error instanceof Unauthorized) throw error;
    return offlineTrainingState();
  }
}

export async function completeModule(
  moduleId: string,
  note: string
): Promise<{ ok: boolean; error?: string; offline?: boolean }> {
  try {
    return await post("/api/training/progress", { moduleId, note });
  } catch (error) {
    if (error instanceof Unauthorized) throw error;
    const user = offlineUser();
    const rows = offlineProgress().filter((p) => !(p.userId === user.user && p.moduleId === moduleId));
    rows.push({ userId: user.user, moduleId, completedAt: new Date().toISOString(), note: note.trim().slice(0, 2000) });
    saveOfflineProgress(rows);
    return { ok: true, offline: true };
  }
}

export async function uncompleteModule(moduleId: string): Promise<{ ok: boolean; error?: string; offline?: boolean }> {
  try {
    return await del(`/api/training/progress/${encodeURIComponent(moduleId)}`);
  } catch (error) {
    if (error instanceof Unauthorized) throw error;
    const user = offlineUser();
    const before = offlineProgress();
    const rows = before.filter((p) => !(p.userId === user.user && p.moduleId === moduleId));
    saveOfflineProgress(rows);
    return { ok: rows.length !== before.length, offline: true };
  }
}

export async function saveModule(
  m: Partial<TrainingModule> & { id?: string }
): Promise<{ ok: boolean; module?: TrainingModule; error?: string }> {
  return post("/api/training/modules", m);
}

export async function deleteModule(id: string): Promise<{ ok: boolean; error?: string }> {
  return del(`/api/training/modules/${encodeURIComponent(id)}`);
}

export async function scheduleCall(at: string, note: string): Promise<{ ok: boolean; error?: string }> {
  return post("/api/training/schedule-call", { at, note });
}

export async function getGift(): Promise<{ gift: GiftRecord | null; offline?: boolean }> {
  try {
    return await portalFetch<{ gift: GiftRecord | null }>("/api/training/gift");
  } catch (error) {
    if (error instanceof Unauthorized) throw error;
    return { gift: null, offline: true };
  }
}

export async function requestGift(input: {
  businessOrProjectName: string;
}): Promise<{ ok: boolean; gift?: GiftRecord; error?: string }> {
  return post("/api/training/gift", input);
}

export async function rebuildGift(user: string): Promise<{ ok: boolean; gift?: GiftRecord; error?: string }> {
  return post("/api/training/gift/rebuild", { user });
}

export interface TraineeBoardRow extends PortalUser {
  progressCount: number;
  moduleCount: number;
  salesCount: number;
  gift: GiftRecord | null;
}

export async function trainingBoard(): Promise<TraineeBoardRow[]> {
  return portalFetch<TraineeBoardRow[]>("/api/training/board");
}

/* ── targets ──────────────────────────────────────────────────────── */

/** Reps see only what the dossier lets them see (ready + their own
 *  outcomes); admins can pass ?rep= for anyone's full queue. */
export async function listTargets(rep?: string): Promise<TargetRecord[]> {
  const q = rep ? `?rep=${encodeURIComponent(rep)}` : "";
  return portalFetch<TargetRecord[]>(`/api/targets${q}`);
}

export interface TargetEntryInput {
  businessName: string;
  city: string;
  industry: string;
  notes: string;
  owner: string;
  phone: string;
  email: string;
  privatelyOwned: boolean;
  established: boolean;
  weakWebPresence: boolean;
}

export async function queueTargets(
  entries: TargetEntryInput[],
  source: "auto" | "self_sourced"
): Promise<{ ok: boolean; queued?: number; error?: string }> {
  return post("/api/targets", { entries, source });
}

/** The commitment moment — pulls contact info + pitch notes, flips the
 *  target to downloaded. Proof the rep engaged the target. */
export async function downloadPacket(id: string): Promise<{ ok: boolean; target?: TargetRecord; error?: string }> {
  return post(`/api/targets/${encodeURIComponent(id)}/packet`, {});
}

export async function logTargetOutcome(
  id: string,
  outcome: "declined",
  note: string
): Promise<{ ok: boolean; error?: string }> {
  return post(`/api/targets/${encodeURIComponent(id)}/outcome`, { outcome, note });
}

/** Rep copilot: drafts for a rep to review. Nothing is sent by the server.
 *  The drafts never include contact details or pitch notes. */
export interface CopilotDrafts {
  notice: string;
  placeholders: string[];
  callOpener: string;
  voicemail: string;
  email: { subject: string; body: string };
  objections: { say: string; reply: string }[];
  checklist: string[];
}

export async function getCopilotDrafts(id: string): Promise<{ ok: boolean; drafts?: CopilotDrafts; error?: string }> {
  return post(`/api/targets/${encodeURIComponent(id)}/copilot`, {});
}

export async function runPipeline(): Promise<{
  ok: boolean;
  built?: number;
  rolled?: number;
  error?: string;
}> {
  return post("/api/pipeline/run", {});
}

export interface PipelineStatus {
  nextRunAt: string | null;
  lastRunAt: string | null;
  lastRun: { at: string; trigger?: string; built: number; rolled: number; recovered?: number } | null;
  queued: number;
}

export async function pipelineStatus(): Promise<PipelineStatus> {
  return portalFetch<PipelineStatus>("/api/pipeline/status");
}

/* ── sales ────────────────────────────────────────────────────────── */

export async function listSales(rep?: string): Promise<SaleRecord[]> {
  const q = rep ? `?rep=${encodeURIComponent(rep)}` : "";
  return portalFetch<SaleRecord[]>(`/api/sales${q}`);
}

export interface CommissionPartner { user: string; name: string }
export async function listCommissionPartners(): Promise<CommissionPartner[]> {
  return portalFetch<CommissionPartner[]>("/api/team/commission-partners");
}

export interface LogSaleInput {
  targetId: string;
  amount: number;
  kind: "template" | "custom";
  pages?: number;
  monthlyTier?: number | null;
  coRepId?: string | null;
  notes: string;
}

export async function logSale(
  input: LogSaleInput
): Promise<{ ok: boolean; sale?: SaleRecord; error?: string }> {
  return post("/api/sales", input);
}

/* Owner-only. The server requires the amount that actually arrived and a
 * unique payment reference; commission is recomputed on that amount. */
/* Owner-only. Refunds, chargebacks, and voids zero the commission. Money already
 * paid to the rep comes back as a clawback the owner must recover. */
export async function reverseSale(
  id: string,
  kind: "refund" | "chargeback" | "void",
  reference: string,
  note: string
): Promise<{ ok: boolean; error?: string }> {
  return post(`/api/sales/${encodeURIComponent(id)}/reverse`, { kind, reference, note });
}

/* Owner-only. Records that a rep's W-9 is on file. Commission cannot be marked
 * paid to a rep until it is. Stores a flag, never the form itself. */
export async function setRepW9(user: string, onFile: boolean): Promise<{ ok: boolean; error?: string }> {
  return post("/api/team/w9", { user, onFile });
}

export async function markSalePaid(
  id: string,
  amountReceived: number,
  reference: string
): Promise<{ ok: boolean; error?: string }> {
  return post(`/api/sales/${encodeURIComponent(id)}/paid`, { amountReceived, reference });
}

/* ── additions ────────────────────────────────────────────────────── */

export async function listAdditions(rep?: string): Promise<AdditionRecord[]> {
  const q = rep ? `?rep=${encodeURIComponent(rep)}` : "";
  return portalFetch<AdditionRecord[]>(`/api/additions${q}`);
}

export interface CreateAdditionInput {
  saleId?: string;
  business: string;
  type: AdditionType;
  description: string;
  suggestedPrice?: number;
  notes?: string;
}

export async function createAddition(
  input: CreateAdditionInput
): Promise<{ ok: boolean; addition?: AdditionRecord; error?: string }> {
  return post("/api/additions", input);
}

export interface AdditionPatch {
  price?: number;
  paymentStatus?: "pending" | "paid";
  buildStatus?: "quoted" | "building" | "shipped";
  notes?: string;
}

export async function updateAddition(
  id: string,
  patch: AdditionPatch
): Promise<{ ok: boolean; addition?: AdditionRecord; error?: string }> {
  return post(`/api/additions/${encodeURIComponent(id)}`, patch);
}

export async function cancelAddition(id: string): Promise<{ ok: boolean; error?: string }> {
  return del(`/api/additions/${encodeURIComponent(id)}`);
}

/* ── commissions ──────────────────────────────────────────────────── */

export async function commissions(rep?: string): Promise<CommissionSummary[]> {
  const q = rep ? `?rep=${encodeURIComponent(rep)}` : "";
  return portalFetch<CommissionSummary[]>(`/api/commissions${q}`);
}
