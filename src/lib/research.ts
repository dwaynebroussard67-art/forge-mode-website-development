/* ── Research client — the console's view of the research factory ─────
 *
 * This file never talks to the research portal. It talks to our own API,
 * which is the only thing holding the portal URL and its credential. That
 * is the whole design (INTEGRATION_HANDOFF.md §1): the portal sits behind
 * access control, and anything shipped to the browser should be assumed
 * public.
 *
 * Server contract:
 *   GET  /api/research/status              → what is wired, what is not
 *   GET  /api/research/feed[?refresh=1]    → candidate index
 *   GET  /api/research/intel/<slug>        → one forge-mode-intel/1 envelope
 *   POST /api/research/requests            → file research (single or batch)
 *   GET  /api/research/requests            → my recorded requests
 *   POST /api/research/publish {slug}      → record a packet handed to the build
 *   GET  /api/research/publish             → my publish history
 *
 * Every call carries the rep session token when present and the sales
 * key (x-fm-sales-key) when turned in — either one opens the console
 * server-side (rep account, or server-verified FM-APP stamp).
 *
 * Every call resolves to a discriminated result rather than throwing, so
 * a screen can render "the factory is not connected yet" — which is
 * actionable — instead of an empty list, which reads as "nobody is out
 * there" and is a lie.
 */

import { apiUrl } from "./store";

export {
  RESEARCH_CRITERIA,
  BATCH_DEFAULTS,
  RADIUS_OPTIONS,
  buildArenaResearchPrompt,
  buildArenaPublishPrompt,
} from "./researchPrompts";
export type { ResearchBatchSpec } from "./researchPrompts";

/* The sales key is the FM-APP stamp the Jobs application minted. The
 * intake page already keeps it in localStorage (`fm_intake_code`); the
 * console also accepts one turned in directly (`fm_console_key`). The
 * server verifies it against the stored application on every call — the
 * browser copy is only ever a bearer claim, never proof by itself. */
export function getSalesKey(): string {
  try {
    return (
      sessionStorage.getItem("fm_console_key") ||
      localStorage.getItem("fm_intake_code") ||
      ""
    );
  } catch {
    return "";
  }
}
export function setSalesKey(code: string) {
  try {
    if (code) sessionStorage.setItem("fm_console_key", code);
    else sessionStorage.removeItem("fm_console_key");
  } catch {}
}

/* ── shapes (mirror server/research.mjs + the portal contract) ────── */

export interface ResearchCandidate {
  slug: string;
  name: string;
  city: string;
  state: string;
  category: string;
  phone: string;
  founded_year: string | number | null;
  packet: string;
  intel: string;
}

export interface ResearchFeed {
  schema: string;
  generated: string | null;
  count: number;
  candidates: ResearchCandidate[];
  source?: string;
}

export interface IntelEnvelope {
  schema: string;
  generated: string;
  source: { repo: string; packet: string; slug: string };
  business: {
    name: string;
    category: string;
    city: string;
    state: string;
    address?: string;
    founded_text?: string;
    founded_year?: string | number | null;
  };
  contact: { phone: string; phone_field?: string; email?: string };
  verification: Record<string, string>;
  sections: {
    identity_md: string;
    params_md: string;
    web_audit_md: string;
    why_md: string;
    outreach_md: string;
    site_plan_md: string;
    evidence_md: string;
  };
  /** The full packet markdown. Always present — the paste fallback. */
  markdown: string;
}

export interface ResearchStatus {
  /** A live portal base is configured on the server. */
  configured: boolean;
  /** Where packets actually come from: "portal" | "bundled" | "none".
   *  Bundled = the vendored `research-data/` snapshot in this repo. */
  source?: string;
  bundled?: { available: boolean; generated: string | null; count: number };
  base: string | null;
  tokenSet: boolean;
  cacheSeconds: number;
  feedCached: boolean;
  feedGenerated: string | null;
  candidatesCached: number;
  intelCached: number;
  requests: { configured: boolean; repo: string; tokenSet: boolean };
}

export interface ResearchRequestRow {
  id: string;
  business: string;
  city?: string;
  trade?: string;
  notes?: string;
  area?: string;
  radiusMiles?: number;
  count?: number;
  requestedBy?: string;
  via?: string;
  requestedAt?: string;
  filed?: boolean;
  issue?: string | null;
  issueNumber?: number | null;
  failure?: string | null;
}

export interface ResearchPublishRow {
  id: string;
  slug: string;
  name: string;
  publishedBy?: string;
  via?: string;
  publishedAt?: string;
}

export type ResearchResult<T> =
  | ({ ok: true } & T)
  | { ok: false; reason: string; message?: string; problems?: string[]; detail?: string };

/* ── plain-English meaning for every failure the server can return ──
 * A rep should never see a raw reason code. Each of these says what
 * happened and what to do about it. */
export const RESEARCH_REASON_TEXT: Record<string, string> = {
  "research-not-configured":
    "The research factory is not connected to this server yet. Nothing is lost — there is simply no feed to read.",
  "research-base-invalid": "The research portal address on the server is not a valid URL.",
  "research-unreachable": "The research portal could not be reached. It may be down, or the address may be wrong.",
  "research-unauthorized": "The research portal refused the server's credentials.",
  "research-not-found": "The research portal has no file at that address.",
  "research-error": "The research portal returned an error.",
  "research-malformed": "The research portal returned something that is not JSON.",
  "research-contract-violation":
    "The research portal's files do not match the agreed format, so they were not shown. The factory needs to be re-run.",
  "invalid-slug": "That candidate reference is not valid.",
  "business-required": "A business name is required.",
  "area-required": "An area is required — tell research where to look.",
  "candidate-not-found": "That business is not in the research pool, so it cannot be published.",
  "github-not-configured":
    "No GitHub token is set on the server, so the request was recorded but not filed where the factory can see it.",
  "github-unauthorized": "The GitHub token was rejected. It may have been revoked.",
  "github-forbidden": "The GitHub token does not have permission to open issues.",
  "github-repo-not-found": "The GitHub token cannot see the research repository.",
  "github-issues-disabled": "Issues are disabled on the research repository.",
  "github-unreachable": "GitHub could not be reached from the server.",
  "github-error": "GitHub returned an error while filing the request.",
  auth: "Your session expired. Sign in again.",
  "rep-or-above": "Research is available to approved reps and above.",
  "rate-limited": "Too many requests just now. Wait a moment and try again.",
};

export const explainResearchFailure = (reason: string, fallback?: string): string =>
  RESEARCH_REASON_TEXT[reason] || fallback || "Something went wrong reading the research feed.";

/* ── transport ─────────────────────────────────────────────────────── */

async function call<T>(path: string, init?: RequestInit): Promise<ResearchResult<T>> {
  const token = localStorage.getItem("fm_token") || "";
  const salesKey = getSalesKey();
  let r: Response;
  try {
    r = await fetch(apiUrl(path), {
      ...init,
      headers: {
        "content-type": "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(salesKey ? { "x-fm-sales-key": salesKey } : {}),
        ...(init?.headers || {}),
      },
      signal: init?.signal ?? AbortSignal.timeout(20000),
    });
  } catch {
    return { ok: false, reason: "research-unreachable", message: "The Forge Mode API is not reachable." };
  }
  if (r.status === 401) return { ok: false, reason: "auth" };
  if (r.status === 403) return { ok: false, reason: "rep-or-above" };
  if (r.status === 429) return { ok: false, reason: "rate-limited" };
  let json: Record<string, unknown> = {};
  try {
    json = (await r.json()) as Record<string, unknown>;
  } catch {
    return { ok: false, reason: "research-malformed" };
  }
  return json as unknown as ResearchResult<T>;
}

export const researchStatus = () => call<ResearchStatus>("/api/research/status");

export const researchFeed = (opts: { refresh?: boolean } = {}) =>
  call<ResearchFeed>(`/api/research/feed${opts.refresh ? "?refresh=1" : ""}`);

export const researchIntel = (slug: string, opts: { refresh?: boolean } = {}) =>
  call<{ intel: IntelEnvelope }>(
    `/api/research/intel/${encodeURIComponent(slug)}${opts.refresh ? "?refresh=1" : ""}`
  );

export const requestResearch = (input: {
  /** Single-business request. Omit for a batch (area/radius/count) request. */
  business?: string;
  city?: string;
  /** Batch: area the radius is measured from (city/state or ZIP). */
  area?: string;
  /** Batch: search radius in miles. */
  radiusMiles?: number;
  /** Batch: target number of accepted packets (usual ask: 10–15). */
  count?: number;
  trade?: string;
  notes?: string;
}) =>
  call<{
    number: number | null;
    url: string | null;
    label: string;
    batch?: { area: string; radiusMiles: number; count: number };
  }>("/api/research/requests", {
    method: "POST",
    body: JSON.stringify(input),
  });

export const researchRequests = () =>
  call<{ requests: ResearchRequestRow[] }>("/api/research/requests");

/* Publish = hand a verified packet to the build (Arena prompt + Build
 * Studio). The server records the handoff; the prompt itself is built
 * client-side from the intel envelope (buildArenaPublishPrompt). */
export const publishResearch = (slug: string) =>
  call<{ publish: ResearchPublishRow }>("/api/research/publish", {
    method: "POST",
    body: JSON.stringify({ slug }),
  });

export const researchPublishes = () =>
  call<{ publishes: ResearchPublishRow[] }>("/api/research/publish");

/* ── mapping an envelope onto the Build Studio brief ────────────────
 * INTEGRATION_HANDOFF.md §1 asks for this mapping so a candidate can be
 * taken from the console into the builder without a copy-paste. Kept
 * here rather than in the page so both the console and any future
 * importer agree on what a field means.
 *
 * The pitch and page plan are the rep-facing parts: `why_md` is what
 * gets said on the call, `site_plan_md` drives the build.
 */
export function intelToBrief(intel: IntelEnvelope) {
  const b = intel.business || ({} as IntelEnvelope["business"]);
  const c = intel.contact || ({} as IntelEnvelope["contact"]);
  return {
    businessName: b.name || "",
    city: b.city || "",
    state: b.state || "",
    address: b.address || "",
    category: b.category || "",
    phone: c.phone && !/not found/i.test(c.phone) ? c.phone : "",
    /** `email` is often the literal string "not found — use phone". Do not
     *  pass that through as an address; 18 of 20 packets are phone-only. */
    email: c.email && !/not found/i.test(c.email) ? c.email : "",
    founded: b.founded_year ?? b.founded_text ?? "",
    /** Rendered as trust badges. Values come from the factory's gate, not
     *  from anything the browser can influence. */
    verified: Object.entries(intel.verification || {})
      .filter(([, v]) => /^verified$/i.test(String(v)))
      .map(([k]) => k),
    pitch: intel.sections?.why_md || "",
    pagePlan: intel.sections?.site_plan_md || "",
    webAudit: intel.sections?.web_audit_md || "",
    evidence: intel.sections?.evidence_md || "",
    /** Always available, so a rep who wants the raw packet can still paste it. */
    markdown: intel.markdown || "",
    source: { packet: intel.source?.packet || "", slug: intel.source?.slug || "" },
  };
}
