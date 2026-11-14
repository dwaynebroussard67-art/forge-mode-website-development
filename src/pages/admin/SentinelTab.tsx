import { useCallback, useEffect, useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, RefreshCw, ShieldCheck } from "lucide-react";
import { apiUrl } from "../../lib/store";
import { cn } from "../../utils/cn";

/* Owner view of the Sentinel monitors: who is watching what, which plans are
 * granted, and a manual scheduler run. Plan grants happen here because a
 * deployment without Stripe cannot take a subscription. */

interface AdminSite {
  id: string;
  label: string;
  url: string;
  contactEmail: string;
  status: string;
  pauseReason: string | null;
  tier: string;
  entitlement: { source: string; endsAt: string | null };
  capabilities: { monitoring: boolean; heal: boolean; apiAccess: boolean; whiteLabel: boolean };
  intervalMinutes: number;
  lastScanAt: string | null;
  nextScanAt: string | null;
  lastScore: number | null;
  lastStatus: string | null;
  consecutiveFailures: number;
  verifiedAt: string | null;
  keyPreview: string;
  scans: number;
  deployments: number;
}

interface AdminAlert {
  id: string;
  siteId: string;
  at: string;
  level: string;
  title: string;
  score: number;
  deliveries: Array<{ channel: string; ok: boolean; error?: string | null }>;
}

interface Overview {
  ok: boolean;
  status: {
    enabled: boolean;
    scheduler: boolean;
    tickSeconds: number;
    sites: { total: number; active: number; pending: number; paused: number };
    scans: { total: number; last24h: number; averageScore: number | null };
    lastScanAt: string | null;
    billing: boolean;
    trialDays: number;
  };
  sites: AdminSite[];
  recentAlerts: AdminAlert[];
}

const token = () => (typeof window === "undefined" ? "" : localStorage.getItem("fm_token") || "");

async function adminCall<T>(pathname: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(apiUrl(pathname), {
    ...init,
    headers: { "content-type": "application/json", authorization: `Bearer ${token()}`, ...(init.headers || {}) },
  });
  const json = await response.json().catch(() => null);
  if (!response.ok) throw new Error(String((json as { error?: string } | null)?.error || `http-${response.status}`));
  return json as T;
}

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—");

export default function SentinelTab() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      setOverview(await adminCall<Overview>("/api/sentinel/admin/overview"));
      setError("");
    } catch (caught) {
      setError(String((caught as Error)?.message || caught));
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function grant(siteId: string, tier: string) {
    setBusy(siteId);
    setNotice("");
    setError("");
    try {
      await adminCall("/api/sentinel/admin/tier", { method: "POST", body: JSON.stringify({ siteId, tier }) });
      setNotice(tier === "none" ? "Plan revoked; monitoring paused." : `Plan set to ${tier}.`);
      await load();
    } catch (caught) {
      setError(String((caught as Error)?.message || caught));
    } finally {
      setBusy("");
    }
  }

  async function runTick() {
    setBusy("tick");
    setNotice("");
    setError("");
    try {
      const result = await adminCall<{ ok: boolean; due?: number; scanned?: number }>("/api/sentinel/admin/tick", { method: "POST" });
      setNotice(result.ok ? `Scheduler run: ${result.due ?? 0} due, ${result.scanned ?? 0} scanned.` : "Scheduler run skipped.");
      await load();
    } catch (caught) {
      setError(String((caught as Error)?.message || caught));
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="mt-8 space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="fm-card p-4"><p className="mlabel">Monitors</p><p className="font-display mt-1 text-2xl font-extrabold">{overview?.status.sites.total ?? "—"}</p><p className="text-[11px] text-muted">{overview ? `${overview.status.sites.active} active · ${overview.status.sites.paused} paused` : "loading"}</p></div>
        <div className="fm-card p-4"><p className="mlabel">Scans (24h)</p><p className="font-display mt-1 text-2xl font-extrabold">{overview?.status.scans.last24h ?? "—"}</p><p className="text-[11px] text-muted">Average {overview?.status.scans.averageScore ?? "—"}/100</p></div>
        <div className="fm-card p-4"><p className="mlabel">Scheduler</p><p className="font-display mt-1 flex items-center gap-2 text-lg font-extrabold">{overview?.status.scheduler ? <><Activity size={16} className="text-go" /> Running</> : "Offline"}</p><p className="text-[11px] text-muted">{overview ? `Every ${overview.status.tickSeconds}s` : ""}</p></div>
        <div className="fm-card p-4"><p className="mlabel">Billing</p><p className="font-display mt-1 flex items-center gap-2 text-lg font-extrabold">{overview?.status.billing ? <><CheckCircle2 size={16} className="text-go" /> Stripe</> : <><ShieldCheck size={16} className="text-ember" /> Manual</>}</p><p className="text-[11px] text-muted">{overview?.status.billing ? "Subscriptions self-serve" : "Grant plans here"}</p></div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={runTick} disabled={Boolean(busy)} className="btn-ghost !py-2 !text-xs"><RefreshCw size={13} className={busy === "tick" ? "animate-spin" : ""} /> Run scheduler now</button>
        <button type="button" onClick={() => void load()} className="btn-ghost !py-2 !text-xs">Refresh</button>
        <span className="font-mono text-[10px] uppercase tracking-widest text-muted">Last scan {when(overview?.status.lastScanAt || null)}</span>
      </div>

      {error && <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
      {notice && <div className="rounded-xl border border-go/30 bg-go/5 p-3 text-sm">{notice}</div>}

      <div className="fm-card overflow-x-auto p-4">
        <p className="mlabel">Monitored sites</p>
        {overview && overview.sites.length === 0 && <p className="mt-2 text-sm text-muted">No monitors registered yet. Customers add their own from /sentinel.</p>}
        {overview && overview.sites.length > 0 && (
          <table className="fm-table mt-3 w-full text-left">
            <thead><tr><th>Site</th><th>Status</th><th>Plan</th><th>Score</th><th>Last / next scan</th><th>Contact</th><th>Actions</th></tr></thead>
            <tbody>
              {overview.sites.map((site) => (
                <tr key={site.id}>
                  <td>
                    <p className="font-display text-xs font-bold">{site.label}</p>
                    <p className="font-mono text-[10px] text-muted">{site.id} · {site.url}</p>
                    <p className="font-mono text-[10px] text-muted">{site.keyPreview} · {site.scans} scans · {site.deployments} deploys</p>
                  </td>
                  <td>
                    <span className={cn("font-mono text-[10px] uppercase tracking-widest", site.status === "active" ? "text-go" : site.status === "pending" ? "text-amber-600" : "text-muted")}>{site.status}</span>
                    {site.pauseReason && <p className="font-mono text-[10px] text-muted">{site.pauseReason}</p>}
                  </td>
                  <td>
                    <p className="font-display text-xs font-bold capitalize">{site.tier}</p>
                    <p className="font-mono text-[10px] text-muted">{site.entitlement.source}{site.entitlement.endsAt ? ` · ends ${when(site.entitlement.endsAt)}` : ""}</p>
                  </td>
                  <td className={cn("font-display text-sm font-bold", site.lastStatus === "healthy" ? "text-go" : site.lastStatus ? "text-amber-700" : "text-muted")}>{site.lastScore ?? "—"}</td>
                  <td className="text-[11px]">{when(site.lastScanAt)}<br /><span className="text-muted">{site.status === "active" ? when(site.nextScanAt) : "paused"}</span></td>
                  <td className="text-[11px]">{site.contactEmail}</td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {(["watch", "autoheal", "agency", "none"] as const).map((tier) => (
                        <button key={tier} type="button" disabled={busy === site.id} onClick={() => grant(site.id, tier)}
                          className={cn("rounded-full border px-2 py-1 font-mono text-[9px] uppercase tracking-wider", site.tier === tier ? "border-ember text-ember" : "border-line text-muted hover:border-ink")}>
                          {tier}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="fm-card p-4">
        <p className="mlabel">Recent alerts</p>
        {overview?.recentAlerts?.length ? (
          <ul className="mt-2 space-y-2">
            {overview.recentAlerts.map((alert) => (
              <li key={alert.id} className="rounded-lg border border-line px-3 py-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-display font-bold">
                    {alert.level === "healthy" ? <CheckCircle2 size={13} className="text-go" /> : <AlertTriangle size={13} className="text-amber-600" />}
                    {alert.title}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-muted">{when(alert.at)}</span>
                </div>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-muted">
                  score {alert.score} · {alert.deliveries.length ? alert.deliveries.map((d) => `${d.channel}:${d.ok ? "ok" : d.error || "failed"}`).join(" · ") : "no channels"}
                </p>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-muted">No alerts recorded.</p>}
      </div>
    </div>
  );
}
