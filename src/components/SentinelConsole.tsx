import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, Check, CheckCircle2, Clock, Copy, Download, ExternalLink,
  FileText, Globe, KeyRound, Loader2, Mail, Pause, Play, RefreshCw, ShieldCheck,
  Trash2, Wrench, XCircle,
} from "lucide-react";
import {
  downloadHtml, forgetMonitor, formatWhen, friendlySentinelError, levelTone, listLocalMonitors,
  openReportBlob, rememberMonitor, sentinelApi,
  type SentinelAlert, type SentinelPublicStatus, type SentinelRegistration,
  type SentinelRepair, type SentinelScan, type SentinelSigning, type SentinelSite, type StoredMonitor,
} from "../lib/sentinelMonitor";
import { cn } from "../utils/cn";

/* The monitoring console. Everything here talks to the same Node API the rest
 * of the portal uses; without it the panel says so instead of pretending a
 * schedule exists. */

const LEVEL_LABEL: Record<string, string> = {
  healthy: "Healthy",
  warning: "Warnings",
  critical: "Needs attention",
  down: "Not responding",
};

const INTERVALS = [
  { minutes: 60, label: "Every hour" },
  { minutes: 360, label: "Every 6 hours" },
  { minutes: 1440, label: "Once a day" },
  { minutes: 10080, label: "Once a week" },
];

function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          setCopied(false);
        }
      }}
      className="btn-ghost !px-2.5 !py-1.5 !text-[11px]"
    >
      {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? "Copied" : label}
    </button>
  );
}

function StatusPill({ level }: { level: string | null | undefined }) {
  const label = level ? LEVEL_LABEL[level] || level : "Not scanned";
  const icon = level === "healthy"
    ? <CheckCircle2 size={13} />
    : level === "warning"
      ? <AlertTriangle size={13} />
      : level ? <XCircle size={13} /> : <Clock size={13} />;
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest",
      level === "healthy" ? "bg-go/10 text-go" : level === "warning" ? "bg-amber-100 text-amber-700" : level ? "bg-red-100 text-red-700" : "bg-paper-2 text-muted",
    )}>
      {icon} {label}
    </span>
  );
}

export default function SentinelConsole() {
  const [publicStatus, setPublicStatus] = useState<SentinelPublicStatus | null>(null);
  const [monitors, setMonitors] = useState<StoredMonitor[]>(() => (typeof window === "undefined" ? [] : listLocalMonitors()));
  const [selectedId, setSelectedId] = useState<string>(() => (typeof window === "undefined" ? "" : listLocalMonitors()[0]?.id || ""));
  const [showForm, setShowForm] = useState(false);
  const [showAttach, setShowAttach] = useState(false);
  const [attachId, setAttachId] = useState("");
  const [attachKey, setAttachKey] = useState("");
  const [brandName, setBrandName] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [site, setSite] = useState<SentinelSite | null>(null);
  const [signing, setSigning] = useState<SentinelSigning | null>(null);
  const [scans, setScans] = useState<SentinelScan[]>([]);
  const [alerts, setAlerts] = useState<SentinelAlert[]>([]);
  const [repairs, setRepairs] = useState<SentinelRepair[]>([]);
  const [preview, setPreview] = useState<{ id: string; html: string } | null>(null);
  const [tab, setTab] = useState<"overview" | "history" | "repairs" | "settings">("overview");

  const selected = useMemo(() => monitors.find((entry) => entry.id === selectedId) || null, [monitors, selectedId]);

  const [form, setForm] = useState({
    url: "",
    label: "",
    contactEmail: "",
    intervalMinutes: 1440,
    alertEmail: "true",
    alertWebhook: "",
    deployWebhook: "",
    expectManifest: false,
  });
  const [registration, setRegistration] = useState<SentinelRegistration | null>(null);

  useEffect(() => {
    sentinelApi.status().then(setPublicStatus).catch(() => setPublicStatus(null));
  }, []);

  const refreshStatus = useCallback(() => {
    sentinelApi.status().then(setPublicStatus).catch(() => {});
  }, []);

  const load = useCallback(async (monitor: StoredMonitor | null) => {
    if (!monitor) { setSite(null); setSigning(null); setScans([]); setAlerts([]); setRepairs([]); return; }
    setBusy("load");
    setError("");
    try {
      const [siteResponse, scansResponse, alertsResponse, repairResponse] = await Promise.all([
        sentinelApi.get(monitor.key),
        sentinelApi.scans(monitor.key, 30).catch(() => ({ ok: true, scans: [] as SentinelScan[] })),
        sentinelApi.alerts(monitor.key, 20).catch(() => ({ ok: true, alerts: [] as SentinelAlert[] })),
        sentinelApi.repairs(monitor.key).catch(() => ({ ok: true, repairs: [] as SentinelRepair[] })),
      ]);
      setSite(siteResponse.site);
      setSigning(siteResponse.signing);
      setScans(scansResponse.scans);
      setAlerts(alertsResponse.alerts);
      setRepairs(repairResponse.repairs);
      setPreview(null);
      rememberMonitor({ ...monitor, label: siteResponse.site.label });
    } catch (caught) {
      setError(friendlySentinelError(caught));
      setSite(null);
    } finally {
      setBusy("");
    }
  }, []);

  useEffect(() => { void load(selected); }, [selected, load]);

  async function run(label: string, action: () => Promise<void>) {
    setBusy(label);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (caught) {
      setError(friendlySentinelError(caught));
    } finally {
      setBusy("");
    }
  }

  async function attachExisting(event: React.FormEvent) {
    event.preventDefault();
    await run("attach", async () => {
      const key = attachKey.trim();
      const expectedId = attachId.trim();
      const result = await sentinelApi.get(key);
      if (expectedId && expectedId !== result.site.id) throw new Error("key-does-not-match-site");
      rememberMonitor({ id: result.site.id, label: result.site.label, key, addedAt: new Date().toISOString() });
      setMonitors(listLocalMonitors());
      setSelectedId(result.site.id);
      setShowAttach(false);
      setAttachKey("");
      setAttachId("");
      setNotice(`Monitor ${result.site.id} attached to this browser.`);
    });
  }

  async function register(event: React.FormEvent) {
    event.preventDefault();
    await run("register", async () => {
      const result = await sentinelApi.register({
        url: form.url.trim(),
        label: form.label.trim(),
        contactEmail: form.contactEmail.trim(),
        intervalMinutes: form.intervalMinutes,
        expectManifest: form.expectManifest,
        alerts: { email: form.alertEmail === "true", webhook: form.alertWebhook.trim() },
        deployWebhook: form.deployWebhook.trim(),
      });
      const monitor: StoredMonitor = { id: result.site.id, label: result.site.label, key: result.manageKey, addedAt: new Date().toISOString() };
      rememberMonitor(monitor);
      setMonitors(listLocalMonitors());
      setSelectedId(monitor.id);
      setRegistration(result);
      setSite(result.site);
      setSigning(result.signing);
      setShowForm(false);
      setNotice("Monitor created. Save the key below, publish the token, then verify.");
      refreshStatus();
    });
  }

  async function verify() {
    if (!selected) return;
    await run("verify", async () => {
      const result = await sentinelApi.verify(selected.key);
      setSite(result.site);
      setRegistration(null);
      setNotice(`Verified via ${result.verification.method}. First scan scored ${result.firstScan.score}/100.`);
      await load(selected);
    });
  }

  async function scanNow() {
    if (!selected) return;
    await run("scan", async () => {
      const result = await sentinelApi.scanNow(selected.key);
      setSite(result.site);
      setNotice(`Scan finished: ${result.scan.score}/100 (${result.scan.status}).`);
      await load(selected);
      refreshStatus();
    });
  }

  async function proposeRepair() {
    if (!selected) return;
    await run("repair", async () => {
      const result = await sentinelApi.proposeRepair(selected.key);
      setNotice(`Repair ready: ${result.repair.fixes.length} safe fix(es), score ${result.repair.scoreBefore} → ${result.repair.scoreAfter}.`);
      setTab("repairs");
      await load(selected);
    });
  }

  async function previewRepair(repair: SentinelRepair) {
    if (!selected) return;
    await run(`preview-${repair.id}`, async () => {
      const html = await sentinelApi.repairPreview(selected.key, repair.id);
      setPreview({ id: repair.id, html });
    });
  }

  async function deployRepair(repair: SentinelRepair) {
    if (!selected) return;
    await run(`deploy-${repair.id}`, async () => {
      const result = await sentinelApi.deploy(selected.key, repair.id, true);
      setNotice(result.ok ? "Approved page delivered to your deploy hook. The next scan runs in two minutes." : "Deploy did not succeed.");
      await load(selected);
    });
  }

  async function openReport() {
    if (!selected) return;
    await run("report", async () => {
      const html = await sentinelApi.reportText(selected.key, site?.capabilities.whiteLabel ? (brandName.trim() || site.label) : "");
      openReportBlob(html);
    });
  }

  async function togglePause() {
    if (!selected || !site) return;
    await run("pause", async () => {
      const result = await sentinelApi.update(selected.key, { status: site.status === "active" ? "paused" : "active" });
      setSite(result.site);
      setNotice(result.site.status === "paused" ? "Monitoring paused. No scans will run." : "Monitoring resumed.");
    });
  }

  async function subscribe(tier: string) {
    if (!selected) return;
    await run("subscribe", async () => {
      const result = await sentinelApi.checkout(selected.key, tier);
      window.location.href = result.url;
    });
  }

  async function removeMonitor() {
    if (!selected) return;
    if (!window.confirm("Delete this monitor and its stored scan history? This cannot be undone.")) return;
    await run("delete", async () => {
      await sentinelApi.remove(selected.key);
      forgetMonitor(selected.id);
      const left = listLocalMonitors();
      setMonitors(left);
      setSelectedId(left[0]?.id || "");
      setSite(null);
      setRegistration(null);
      setNotice("Monitor and its scan data were deleted.");
      refreshStatus();
    });
  }

  async function saveSettings(event: React.FormEvent) {
    event.preventDefault();
    if (!selected) return;
    await run("settings", async () => {
      const result = await sentinelApi.update(selected.key, {
        label: form.label.trim() || site?.label,
        contactEmail: form.contactEmail.trim() || site?.contactEmail,
        intervalMinutes: form.intervalMinutes,
        alerts: { email: form.alertEmail === "true", webhook: form.alertWebhook.trim() },
        deployWebhook: form.deployWebhook.trim(),
      });
      setSite(result.site);
      setSigning(result.signing);
      setNotice("Monitor settings saved.");
      await load(selected);
    });
  }

  /* Prime the settings form whenever the selected monitor loads. */
  useEffect(() => {
    if (!site) return;
    setForm((current) => ({
      ...current,
      url: site.url,
      label: site.label,
      contactEmail: site.contactEmail,
      intervalMinutes: site.intervalMinutes,
      alertEmail: site.alerts.email ? "true" : "false",
      alertWebhook: current.alertWebhook,
      deployWebhook: current.deployWebhook,
      expectManifest: site.expectManifest,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [site?.id, site?.intervalMinutes, site?.alerts.email, site?.label, site?.contactEmail]);

  const tiers = publicStatus ? Object.values(publicStatus.tiers) : [];
  const canHeal = Boolean(site?.capabilities.heal);
  const planLabel = site ? (publicStatus?.tiers[site.tier]?.label || (site.tier === "watch" ? "Sentinel Watch" : site.tier === "none" ? "No plan" : site.tier)) : "";

  return (
    <div className="space-y-5">
      {/* status strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="fm-card p-4">
          <p className="mlabel">Monitors</p>
          <p className="font-display mt-1 text-2xl font-extrabold">{publicStatus?.sites.total ?? monitors.length}</p>
          <p className="text-[11px] text-muted">{publicStatus ? `${publicStatus.sites.active} active · ${publicStatus.sites.pending} pending` : "API not reachable"}</p>
        </div>
        <div className="fm-card p-4">
          <p className="mlabel">Scans (24h)</p>
          <p className="font-display mt-1 text-2xl font-extrabold">{publicStatus?.scans.last24h ?? 0}</p>
          <p className="text-[11px] text-muted">Average {publicStatus?.scans.averageScore ?? "—"}/100</p>
        </div>
        <div className="fm-card p-4">
          <p className="mlabel">Scheduler</p>
          <p className="font-display mt-1 flex items-center gap-2 text-lg font-extrabold">
            {publicStatus?.scheduler ? <><Activity size={16} className="text-go" /> Running</> : <><Clock size={16} className="text-amber-600" /> Offline</>}
          </p>
          <p className="text-[11px] text-muted">{publicStatus ? `Checks every ${publicStatus.tickSeconds}s` : "Start the API to run scans"}</p>
        </div>
        <div className="fm-card p-4">
          <p className="mlabel">Billing</p>
          <p className="font-display mt-1 flex items-center gap-2 text-lg font-extrabold">
            {publicStatus?.billing ? <><CheckCircle2 size={16} className="text-go" /> Stripe</> : <><Mail size={16} className="text-ember" /> Invoice</>}
          </p>
          <p className="text-[11px] text-muted">{publicStatus?.billing ? "Self-serve subscriptions on" : "Email the owner to activate a plan"}</p>
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
      {notice && <div className="rounded-xl border border-go/30 bg-go/5 p-3 text-sm text-ink">{notice}</div>}
      {!publicStatus && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          The monitoring API isn&apos;t answering. Scheduled scans and alerts run in the Node API (<code>npm start</code> or a deployed Forge API), not in the static site.
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[300px_1fr]">
        {/* monitor list */}
        <div className="space-y-3">
          <div className="fm-card p-4">
            <div className="flex items-center justify-between gap-1">
              <p className="mlabel">Your monitors</p>
              <div className="flex gap-1">
                <button type="button" onClick={() => { setShowAttach(true); setShowForm(false); setNotice(""); }} className="btn-ghost !px-2 !py-1.5 !text-[10px]" title="Restore a monitor key saved elsewhere">
                  Attach
                </button>
                <button type="button" onClick={() => { setShowForm(true); setShowAttach(false); setRegistration(null); setNotice(""); }} className="btn-ghost !px-2 !py-1.5 !text-[10px]">
                  + Add
                </button>
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              {monitors.length === 0 && <p className="text-xs text-muted">No monitors yet. Add a site to start a free 14-day Watch trial.</p>}
              {monitors.map((monitor) => (
                <button
                  key={monitor.id}
                  type="button"
                  onClick={() => { setSelectedId(monitor.id); setRegistration(null); setShowForm(false); }}
                  className={cn(
                    "w-full rounded-lg border px-3 py-2 text-left transition-colors",
                    monitor.id === selectedId ? "border-ember bg-ember/5" : "border-line bg-white hover:border-ember/60",
                  )}
                >
                  <span className="block truncate font-display text-sm font-bold">{monitor.label || monitor.id}</span>
                  <span className="block font-mono text-[10px] uppercase tracking-widest text-muted">{monitor.id}</span>
                </button>
              ))}
            </div>
          </div>

          {showAttach && (
            <form onSubmit={attachExisting} className="fm-card space-y-3 p-4">
              <p className="mlabel ember">Attach an existing monitor</p>
              <p className="text-[11px] leading-relaxed text-muted">On another browser or after clearing storage, paste the monitor key you saved. The site id is optional — the key identifies it.</p>
              <label className="block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Monitor key</span>
                <input className="fm-input" required value={attachKey} onChange={(event) => setAttachKey(event.target.value)} placeholder="fm_snt_SNT-…" autoComplete="off" spellCheck={false} />
              </label>
              <label className="block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Monitor id (optional)</span>
                <input className="fm-input" value={attachId} onChange={(event) => setAttachId(event.target.value)} placeholder="SNT-…" />
              </label>
              <button type="submit" disabled={busy === "attach"} className="btn-ember w-full justify-center !py-2 !text-xs">
                {busy === "attach" ? <Loader2 size={13} className="animate-spin" /> : <KeyRound size={13} />} Attach monitor
              </button>
            </form>
          )}

          {(showForm || monitors.length === 0) && (
            <form onSubmit={register} className="fm-card space-y-3 p-4">
              <p className="mlabel ember">Add a site</p>
              <label className="block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Public URL</span>
                <input className="fm-input" required value={form.url} onChange={(event) => setForm({ ...form, url: event.target.value })} placeholder="https://cocosbarbershop.com" />
              </label>
              <label className="block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Label</span>
                <input className="fm-input" value={form.label} onChange={(event) => setForm({ ...form, label: event.target.value })} placeholder="Coco's Barbershop" />
              </label>
              <label className="block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Alert email</span>
                <input className="fm-input" type="email" required value={form.contactEmail} onChange={(event) => setForm({ ...form, contactEmail: event.target.value })} placeholder="you@yoursite.com" />
              </label>
              <label className="block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Scan interval</span>
                <select className="fm-input" value={form.intervalMinutes} onChange={(event) => setForm({ ...form, intervalMinutes: Number(event.target.value) })}>
                  {INTERVALS.map((option) => <option key={option.minutes} value={option.minutes}>{option.label}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Email alerts</span>
                <select className="fm-input" value={form.alertEmail} onChange={(event) => setForm({ ...form, alertEmail: event.target.value })}>
                  <option value="true">Send alerts to the address above</option>
                  <option value="false">Dashboard only</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Alert webhook (optional)</span>
                <input className="fm-input" value={form.alertWebhook} onChange={(event) => setForm({ ...form, alertWebhook: event.target.value })} placeholder="https://hooks.example.com/sentinel" />
              </label>
              <label className="block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Deploy hook (Auto-Heal, optional)</span>
                <input className="fm-input" value={form.deployWebhook} onChange={(event) => setForm({ ...form, deployWebhook: event.target.value })} placeholder="https://your-ci.example.com/sentinel-deploy" />
              </label>
              <label className="flex items-start gap-2 text-[11px] text-muted">
                <input type="checkbox" className="mt-0.5" checked={form.expectManifest} onChange={(event) => setForm({ ...form, expectManifest: event.target.checked })} />
                This site was built with Forge Mode and should carry its integrity manifest.
              </label>
              <button type="submit" disabled={busy === "register"} className="btn-ember w-full justify-center !py-2 !text-xs">
                {busy === "register" ? <Loader2 size={13} className="animate-spin" /> : <ShieldCheck size={13} />} Start monitoring
              </button>
              <p className="text-[10px] leading-relaxed text-muted">
                Monitoring begins only after you publish the verification token on the site. {publicStatus?.trialDays ? `New email addresses get a ${publicStatus.trialDays}-day Watch trial; no card is taken here.` : ""}
              </p>
            </form>
          )}
        </div>

        {/* dashboard */}
        <div className="space-y-4">
          {registration && (
            <div className="fm-card border-ember/40 bg-ember/5 p-5">
              <p className="mlabel ember flex items-center gap-2"><KeyRound size={13} /> Save your monitor key now</p>
              <p className="mt-2 text-xs leading-relaxed text-muted">This key is the password for this monitor. It is shown once and cannot be recovered — only reset by deleting and re-adding the site. It is stored in this browser already.</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <code className="max-w-full overflow-x-auto rounded-lg bg-white px-3 py-2 font-mono text-[11px]">{registration.manageKey}</code>
                <CopyButton value={registration.manageKey} />
              </div>
              <div className="mt-4 rounded-xl bg-white p-4">
                <p className="font-display text-xs font-bold">1. Publish the verification token</p>
                <p className="mt-1 text-[11px] text-muted">Put this in the page <code>&lt;head&gt;</code>:</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <code className="max-w-full overflow-x-auto rounded bg-paper-2 px-2 py-1.5 font-mono text-[10px]">{registration.verification.metaTag}</code>
                  <CopyButton value={registration.verification.metaTag} />
                </div>
                <p className="mt-3 text-[11px] text-muted">Or serve the token as plain text at <code>{registration.verification.wellKnownUrl}</code>.</p>
                <p className="mt-2 font-display text-xs font-bold">2. Verify</p>
                <button type="button" onClick={verify} disabled={busy === "verify"} className="btn-ember mt-2 !py-2 !text-xs">
                  {busy === "verify" ? <Loader2 size={13} className="animate-spin" /> : <ShieldCheck size={13} />} Verify and scan now
                </button>
              </div>
            </div>
          )}

          {!site && !registration && (
            <div className="fm-card p-10 text-center">
              <ShieldCheck size={26} className="mx-auto text-ember" />
              <p className="font-display mt-3 text-lg font-bold">Pick a monitor or add your first site.</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">Sentinel fetches the page on your schedule, records every result, and alerts you when the score drops or the site stops responding.</p>
            </div>
          )}

          {site && (
            <>
              <div className="fm-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl font-extrabold">{site.label}</h3>
                      <StatusPill level={site.lastStatus} />
                      <span className={cn("rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest",
                        site.status === "active" ? "bg-ink text-white" : site.status === "pending" ? "bg-amber-100 text-amber-700" : "bg-paper-2 text-muted")}>
                        {site.status}
                      </span>
                    </div>
                    <a href={site.url} target="_blank" rel="noreferrer noopener" className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-muted hover:text-ember">
                      {site.url} <ExternalLink size={10} />
                    </a>
                    <p className="mt-2 text-xs text-muted">{site.lastSummary || "No scan recorded yet."}</p>
                    {site.pauseReason && <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-amber-700">Paused: {site.pauseReason.replace(/-/g, " ")}</p>}
                  </div>
                  <div className="text-right">
                    <p className={cn("font-display text-4xl font-extrabold", levelTone(site.lastStatus))}>{site.lastScore ?? "—"}<span className="text-sm text-muted">/100</span></p>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Last scan {formatWhen(site.lastScanAt)}</p>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Next {site.status === "active" ? formatWhen(site.nextScanAt) : "paused"}</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={scanNow} disabled={Boolean(busy) || site.status !== "active"} className="btn-ember !py-2 !text-xs" title={site.status === "active" ? "" : "Monitoring is paused or pending verification"}>
                    {busy === "scan" ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} Scan now
                  </button>
                  {site.status === "pending" ? (
                    <button type="button" onClick={verify} disabled={Boolean(busy)} className="btn-ghost !py-2 !text-xs"><ShieldCheck size={13} /> Verify site</button>
                  ) : (
                    <button type="button" onClick={togglePause} disabled={Boolean(busy) || site.status === "deleted"} className="btn-ghost !py-2 !text-xs">
                      {site.status === "active" ? <><Pause size={13} /> Pause</> : <><Play size={13} /> Resume</>}
                    </button>
                  )}
                  <button type="button" onClick={proposeRepair} disabled={Boolean(busy) || !canHeal || site.status !== "active"} title={!canHeal ? "Included with Auto-Heal" : site.status !== "active" ? "Monitoring must be active" : ""} className="btn-ghost !py-2 !text-xs"><Wrench size={13} /> Propose repair</button>
                  <button type="button" onClick={openReport} disabled={Boolean(busy)} className="btn-ghost !py-2 !text-xs"><FileText size={13} /> Printable report</button>
                  <button type="button" onClick={removeMonitor} disabled={Boolean(busy)} className="btn-ghost !py-2 !text-xs text-red-700"><Trash2 size={13} /> Delete</button>
                </div>
                <p className="mt-3 rounded-lg bg-paper-2 p-2.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                  {planLabel}
                  {site.entitlement.source === "trial" && site.entitlement.endsAt ? ` · trial ends ${formatWhen(site.entitlement.endsAt)}` : ""}
                  {` · every ${site.intervalMinutes >= 1440 ? `${Math.round(site.intervalMinutes / 1440)} day(s)` : `${site.intervalMinutes} min`}`}
                  {site.alerts.email ? " · email alerts" : ""}{site.alerts.webhook ? " · webhook alerts" : ""}{site.deploy.configured ? " · deploy hook" : ""}
                </p>
              </div>

              {!site.capabilities.monitoring && (
                <div className="fm-card border-amber-300 bg-amber-50 p-4">
                  <p className="font-display text-sm font-bold text-amber-950">Monitoring is paused until a plan is active.</p>
                  <p className="mt-1 text-xs text-amber-900">Your trial ended or this site never had one. Scan results and history stay available.</p>
                  {publicStatus?.billing ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {tiers.map((tier) => (
                        <button key={tier.id} type="button" onClick={() => subscribe(tier.id)} disabled={Boolean(busy)} className="btn-ghost !py-2 !text-xs">
                          {tier.label} — ${tier.price}/mo
                        </button>
                      ))}
                    </div>
                  ) : (
                    <a href="mailto:ForgeModeIncorporated@gmail.com?subject=Sentinel%20plan" className="btn-ghost mt-3 !py-2 !text-xs"><Mail size={13} /> Email the owner to activate</a>
                  )}
                </div>
              )}

              {site.capabilities.monitoring && !site.capabilities.heal && (
                <div className="fm-card border-ember/30 bg-ember/5 p-4 text-xs">
                  <p className="font-display text-sm font-bold">Repairs are part of Auto-Heal.</p>
                  <p className="mt-1 text-muted">Watch monitors get scheduled scans, history, and alerts. Upgrade to propose safe repairs and deliver them through your own deploy hook.</p>
                  {publicStatus?.billing && (
                    <button type="button" onClick={() => subscribe("autoheal")} disabled={Boolean(busy)} className="btn-ember mt-3 !py-2 !text-xs">
                      Upgrade to Auto-Heal — ${publicStatus.tiers.autoheal?.price ?? 79}/mo
                    </button>
                  )}
                </div>
              )}

              {preview && (
                <div className="fm-card overflow-hidden p-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-ink px-4 py-2.5 text-white">
                    <p className="font-mono text-[10px] uppercase tracking-widest">Sandboxed review · repair {preview.id}</p>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => downloadHtml(preview.html, `repair-${preview.id}`)} className="btn-ghost !border-white/30 !px-2.5 !py-1 !text-[10px] !text-white"><Download size={11} /> Download</button>
                      <button type="button" onClick={() => setPreview(null)} className="btn-ghost !border-white/30 !px-2.5 !py-1 !text-[10px] !text-white">Close</button>
                    </div>
                  </div>
                  <iframe sandbox="" referrerPolicy="no-referrer" title="Repair preview" srcDoc={preview.html} className="h-[420px] w-full border-0 bg-white" />
                  <p className="px-4 py-2 text-[10px] text-muted">Scripts and forms are disabled in this preview. Nothing here is live.</p>
                </div>
              )}

              <div className="flex gap-2">
                {(["overview", "history", "repairs", "settings"] as const).map((id) => (
                  <button key={id} type="button" onClick={() => setTab(id)}
                    className={cn("rounded-full px-4 py-2 font-display text-xs font-bold capitalize", tab === id ? "bg-ink text-white" : "border border-line bg-white")}>
                    {id}
                  </button>
                ))}
              </div>

              {tab === "overview" && (
                <div className="space-y-3">
                  <div className="fm-card p-5">
                    <p className="mlabel">Latest checks</p>
                    {scans[0] ? (
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {scans[0].checks.map((entry) => (
                          <div key={entry.id} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2">
                            <span className="flex min-w-0 items-center gap-2 text-xs">
                              {entry.status === "pass" ? <CheckCircle2 size={13} className="shrink-0 text-go" /> : entry.status === "warn" ? <AlertTriangle size={13} className="shrink-0 text-amber-500" /> : <XCircle size={13} className="shrink-0 text-red-500" />}
                              <span className="truncate">{entry.label}</span>
                            </span>
                            <span className="font-display text-xs font-bold">{entry.score}</span>
                          </div>
                        ))}
                      </div>
                    ) : <p className="mt-2 text-sm text-muted">No checks yet.</p>}
                  </div>

                  <div className="fm-card p-5">
                    <div className="flex items-center justify-between">
                      <p className="mlabel">Recent alerts</p>
                      <span className="font-mono text-[10px] uppercase tracking-widest text-muted">{alerts.length} recorded</span>
                    </div>
                    {alerts.length === 0 ? (
                      <p className="mt-2 text-sm text-muted">No alerts. That means no degradation since monitoring began.</p>
                    ) : (
                      <ul className="mt-3 space-y-2">
                        {alerts.slice(0, 8).map((alert) => (
                          <li key={alert.id} className="rounded-lg border border-line px-3 py-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className={cn("font-display text-xs font-bold", levelTone(alert.level))}>{alert.title}</span>
                              <span className="font-mono text-[10px] uppercase tracking-widest text-muted">{formatWhen(alert.at)}</span>
                            </div>
                            <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-muted">
                              {alert.deliveries.length === 0 ? "No delivery channels configured" : alert.deliveries.map((delivery) => `${delivery.channel}: ${delivery.ok ? "delivered" : delivery.error || "not delivered"}`).join(" · ")}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {tab === "history" && (
                <div className="fm-card p-5">
                  <p className="mlabel">Scan history</p>
                  {scans.length === 0 ? <p className="mt-2 text-sm text-muted">No scans yet.</p> : (
                    <div className="mt-3 overflow-x-auto">
                      <table className="fm-table w-full text-left">
                        <thead><tr><th>When</th><th>Trigger</th><th>Status</th><th>Score</th><th>Failures</th><th>Duration</th></tr></thead>
                        <tbody>
                          {scans.map((scan) => (
                            <tr key={scan.id}>
                              <td className="whitespace-nowrap text-xs">{formatWhen(scan.at)}</td>
                              <td className="font-mono text-[10px] uppercase tracking-wider text-muted">{scan.trigger}</td>
                              <td className={cn("text-xs font-bold capitalize", levelTone(scan.status))}>{scan.status}</td>
                              <td className="font-display text-sm font-bold">{scan.score}</td>
                              <td className="text-xs">{scan.failures}</td>
                              <td className="text-xs text-muted">{scan.durationMs}ms</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {tab === "repairs" && (
                <div className="space-y-3">
                  {!canHeal && (
                    <div className="fm-card p-4 text-sm text-muted">Repair proposals require the Auto-Heal plan. Scheduled scans and alerts keep working.</div>
                  )}
                  <div className="flex gap-2">
                    <button type="button" onClick={proposeRepair} disabled={Boolean(busy) || !canHeal} className="btn-ember !py-2 !text-xs"><Wrench size={13} /> Propose a repair from the live page</button>
                  </div>
                  {repairs.length === 0 ? (
                    <div className="fm-card p-6 text-sm text-muted">No repair proposals yet. Sentinel fixes only deterministic issues (mixed content, JS links, missing alt text, missing viewport) and never invents copy.</div>
                  ) : repairs.map((repair) => (
                    <div key={repair.id} className="fm-card p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-display text-sm font-bold">Repair {repair.id} · {repair.status}</p>
                          <p className="font-mono text-[10px] uppercase tracking-widest text-muted">{formatWhen(repair.at)} · expires {formatWhen(repair.expiresAt)}</p>
                          <p className="mt-2 text-xs">Score {repair.scoreBefore} → <strong>{repair.scoreAfter}</strong> · failures {repair.failuresBefore} → {repair.failuresAfter}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => previewRepair(repair)} disabled={Boolean(busy)} className="btn-ghost !py-2 !text-xs"><Download size={13} /> Review page</button>
                          {repair.status === "proposed" && (
                            <button type="button" onClick={() => deployRepair(repair)} disabled={Boolean(busy) || !site.deploy.configured}
                              title={site.deploy.configured ? "Send the approved page to your deploy hook" : "Add a deploy hook in Settings first"}
                              className="btn-ember !py-2 !text-xs"><Globe size={13} /> Approve &amp; deploy</button>
                          )}
                        </div>
                      </div>
                      <ul className="mt-3 space-y-1 text-xs text-muted">
                        {repair.fixes.map((fix) => <li key={`${fix.checkId}-${fix.what}`}>• {fix.what}</li>)}
                      </ul>
                      {!site.deploy.configured && <p className="mt-2 rounded-lg bg-paper-2 p-2 text-[11px] text-muted">Add your deploy hook under Settings to deliver approved pages. Sentinel never writes to your live site directly.</p>}
                      {repair.deployResult && <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-muted">Deploy {repair.deployResult.ok ? "delivered" : `failed: ${repair.deployResult.error}`} · {formatWhen(repair.deployResult.at)}</p>}
                    </div>
                  ))}
                </div>
              )}

              {tab === "settings" && (
                <form onSubmit={saveSettings} className="fm-card space-y-3 p-5">
                  <p className="mlabel">Monitor settings</p>
                  <label className="block">
                    <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Label</span>
                    <input className="fm-input" value={form.label} onChange={(event) => setForm({ ...form, label: event.target.value })} />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Alert email</span>
                    <input className="fm-input" type="email" value={form.contactEmail} onChange={(event) => setForm({ ...form, contactEmail: event.target.value })} />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Scan interval</span>
                    <select className="fm-input" value={form.intervalMinutes} onChange={(event) => setForm({ ...form, intervalMinutes: Number(event.target.value) })}>
                      {INTERVALS.map((option) => <option key={option.minutes} value={option.minutes}>{option.label}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Email alerts</span>
                    <select className="fm-input" value={form.alertEmail} onChange={(event) => setForm({ ...form, alertEmail: event.target.value })}>
                      <option value="true">On</option>
                      <option value="false">Off</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Alert webhook</span>
                    <input className="fm-input" value={form.alertWebhook} onChange={(event) => setForm({ ...form, alertWebhook: event.target.value })} placeholder={site.alerts.webhook ? "configured — enter a new URL to replace" : "https://hooks.example.com/sentinel"} />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Deploy hook</span>
                    <input className="fm-input" value={form.deployWebhook} onChange={(event) => setForm({ ...form, deployWebhook: event.target.value })} placeholder={site.deploy.configured ? "configured — enter a new URL to replace" : "https://your-ci.example.com/sentinel-deploy"} />
                    <span className="mt-1 block text-[10px] text-muted">Sentinel POSTs approved HTML here with an HMAC-SHA256 signature (<code>x-forge-signature</code>). Your endpoint owns the actual deploy.</span>
                  </label>
                  <button type="submit" disabled={busy === "settings"} className="btn-ember !py-2 !text-xs">
                    {busy === "settings" ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Save settings
                  </button>
                  {site.capabilities.whiteLabel && (
                    <label className="block">
                      <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">White-label report brand</span>
                      <input className="fm-input" value={brandName} onChange={(event) => setBrandName(event.target.value)} placeholder={site.label} />
                    </label>
                  )}
                  <div className="rounded-xl border border-line bg-paper-2/60 p-3">
                    <p className="font-display text-xs font-bold">Webhook signing secrets</p>
                    <p className="mt-1 text-[10px] leading-relaxed text-muted">{signing?.algorithm || "HMAC-SHA256"} · header {signing?.header || "x-forge-signature"}. Verify every payload before you trust it.</p>
                    {signing?.alertWebhook ? (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-muted">Alerts</span>
                        <code className="max-w-full overflow-x-auto rounded bg-white px-2 py-1 font-mono text-[10px]">{signing.alertWebhook}</code>
                        <CopyButton value={signing.alertWebhook} />
                      </div>
                    ) : <p className="mt-2 text-[10px] text-muted">Add an alert webhook to generate its signing secret.</p>}
                    {signing?.deploy ? (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-muted">Deploy</span>
                        <code className="max-w-full overflow-x-auto rounded bg-white px-2 py-1 font-mono text-[10px]">{signing.deploy}</code>
                        <CopyButton value={signing.deploy} />
                      </div>
                    ) : <p className="mt-2 text-[10px] text-muted">Add a deploy hook to generate its signing secret.</p>}
                  </div>
                  <p className="text-[10px] text-muted">Monitor ID {site.id} · verified {formatWhen(site.verifiedAt)} · created {formatWhen(site.createdAt)}</p>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
