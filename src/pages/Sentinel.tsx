import { useEffect, useMemo, useState, useRef } from "react";
import { ShieldCheck, Zap, FileCheck, Activity, Download, Hammer, Sparkles, AlertTriangle, CheckCircle2, XCircle, Search, Clock, Lock } from "lucide-react";
import { runAudit, type AuditReport } from "../lib/sentinel";
import { createManifest, embedManifestInHtml, extractManifest, newSiteId, type ProvenanceManifest } from "../lib/provenance";
import { healSite } from "../lib/healer";
import { apiUrl } from "../lib/store";
import { getTemplate } from "../data/templates";
import { generateContent } from "../lib/contentEngine";
import type { Brief } from "../lib/types";
import { cn } from "../utils/cn";
import { downloadText } from "../lib/exporter";
import SentinelConsole from "../components/SentinelConsole";

const SAMPLE_HTML = `<!doctype html><html><head><title>Test</title></head><body><h1>Coco's Barbershop</h1><p>Walk in a stranger, walk out family.</p><a href="javascript:void(0)"></a><img src="/images/ind-barber.jpg"><a href="http://example.com" target="_blank">External</a></body></html>`;

export default function Sentinel() {
  const [htmlInput, setHtmlInput] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [report, setReport] = useState<AuditReport | null>(null);
  const [healed, setHealed] = useState<{ html: string; manifest: ProvenanceManifest | null } | null>(null);
  const [manifest, setManifest] = useState<ProvenanceManifest | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const [activeTab, setActiveTab] = useState<"audit" | "manifest" | "heal">("audit");
  const [demoMode, setDemoMode] = useState(true);
  const [view, setView] = useState<"monitor" | "audit">("monitor");
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Generate demo site on mount
  useEffect(() => {
    const theme = getTemplate("barber");
    const brief: Brief = {
      businessName: "Coco's Barbershop",
      address: "410 N State St, Abbeville, LA 70510",
      phone: "(337) 555-0142",
      email: "coco@shop.com",
      vibe: "Sharp, classic, no-nonsense",
      words: "Walk in a stranger, walk out family.",
      notes: "20 years in the same spot. Cash & card.",
    };
    const content = generateContent(theme, brief);
    const siteId = newSiteId();
    const man = createManifest({ siteId, theme, content, brief, engine: "forge-offline-engine", model: "forge-v1" });
    // Render minimal site HTML for demo
    const rawHtml = `<!doctype html><html><head><meta charset="utf-8"><title>${content.businessName} — ${content.industry}</title><meta name="description" content="${content.tagline}"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><header><h1>${content.businessName}</h1><p>${content.tagline}</p></header><section id="sec-services"><h2>Services</h2>${content.services.map(s=>`<div class="card"><h3>${s.name}</h3><p>${s.desc}</p></div>`).join("")}</section><section id="sec-contact"><p>${content.address} — ${content.phone}</p><a href="http://example.com" target="_blank">Old http link</a><img src="/images/ind-barber.jpg"><a href="javascript:void(0)"></a></section></body></html>`;
    const withManifest = embedManifestInHtml(rawHtml, man);
    setHtmlInput(withManifest);
    setManifest(man);
    const r = runAudit(withManifest, { siteId, manifest: man });
    setReport(r);
  }, []);

  const scoreColor = (s: number) => s >= 90 ? "text-go" : s >= 70 ? "text-amber-600" : "text-red-600";
  const statusIcon = (st: string) => st === "pass" ? <CheckCircle2 size={16} className="text-go" /> : st === "warn" ? <AlertTriangle size={16} className="text-amber-500" /> : <XCircle size={16} className="text-red-500" />;

  async function handleScan() {
    const html = htmlInput.trim();
    const url = urlInput.trim();
    if (!html && !url) {
      setScanError("Paste HTML or enter a public URL to scan.");
      return;
    }
    setScanning(true);
    setScanError("");
    setHealed(null);
    try {
      let serverReport: AuditReport | null = null;
      let serverError = "";
      try {
        const r = await fetch(apiUrl("/api/sentinel/scan"), {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ html: html || undefined, url: url || undefined }),
        });
        const result = await r.json().catch(() => null);
        if (r.ok && result?.report) serverReport = result.report as AuditReport;
        else serverError = String(result?.error || `API returned ${r.status}`);
      } catch {
        serverError = "The Sentinel API could not be reached.";
      }

      if (serverReport) {
        setReport(serverReport);
        setManifest(serverReport.manifest);
      } else if (!html) {
        setScanError(`Live URL scans require the API. ${serverError} Paste the page HTML to run a local scan instead.`);
        setReport(null);
        return;
      } else {
        const man = extractManifest(html) || manifest;
        const rep = runAudit(html, { url: url || undefined, manifest: man, siteId: man?.siteId });
        setReport(rep);
        setManifest(rep.manifest || man);
        setScanError(`Local scan only — the API did not save this result to server history. ${serverError}`);
      }
      setActiveTab("audit");
    } finally {
      setScanning(false);
    }
  }

  function handleHeal() {
    if (!report) return;
    const result = healSite(htmlInput, report, { themeFallbackImage: "/images/brand-studio.jpg" });
    setHealed({ html: result.patchedHtml, manifest: result.newManifest });
    // Re-audit healed
    const newReport = runAudit(result.patchedHtml, { manifest: result.newManifest || undefined });
    setReport(newReport);
    setActiveTab("heal");
  }

  const previewSrc = useMemo(() => healed?.html || htmlInput, [healed, htmlInput]);

  return (
    <div className="min-h-screen bg-paper-2/40 pb-24 pt-24 md:pt-28">
      <div className="mx-auto max-w-[1500px] px-4 md:px-6">
        {/* Hero */}
        <div className="mb-8 rounded-[24px] bg-ink p-8 text-white md:p-12">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-3xl">
              <p className="mlabel on-dark flex items-center gap-2"><ShieldCheck size={14} className="text-ember" /> Forge Sentinel — Site Monitoring</p>
              <h1 className="font-display mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">Watch the site. <span className="text-ember">Approve the repair.</span></h1>
              <p className="mt-4 max-w-2xl text-white/70">Register a site, prove you control it, and Sentinel scans it on your schedule — recording every result, emailing and webhooking you when it degrades, and proposing safe repairs you approve before anything ships. The manual 9-check audit is still free below.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <span className="rounded-full border border-white/20 bg-white/10 px-4 py-1.5 font-mono text-[11px] uppercase tracking-widest">Scheduled scans</span>
                <span className="rounded-full border border-white/20 bg-white/10 px-4 py-1.5 font-mono text-[11px] uppercase tracking-widest">Email + webhook alerts</span>
                <span className="rounded-full border border-ember/40 bg-ember/20 px-4 py-1.5 font-mono text-[11px] uppercase tracking-widest text-ember">Approved repairs</span>
              </div>
            </div>
            <div className="grid gap-3 rounded-[18px] border border-white/15 bg-white/5 p-5">
              <div className="flex items-center gap-3"><Activity size={18} className="text-ember" /><span className="font-mono text-xs">Owner-verified sites scanned on a schedule</span></div>
              <div className="flex items-center gap-3"><Lock size={18} className="text-ember" /><span className="font-mono text-xs">A manage key per site; no shared passwords</span></div>
              <div className="flex items-center gap-3"><FileCheck size={18} className="text-ember" /><span className="font-mono text-xs">Repairs ship only when you approve them</span></div>
              <div className="mt-2 grid grid-cols-3 gap-3 text-center">
                <div><p className="font-display text-2xl font-bold text-ember">9</p><p className="font-mono text-[10px] uppercase">checks</p></div>
                <div><p className="font-display text-2xl font-bold text-ember">2 MB</p><p className="font-mono text-[10px] uppercase">input cap</p></div>
                <div><p className="font-display text-2xl font-bold text-ember">14 days</p><p className="font-mono text-[10px] uppercase">free trial</p></div>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-center gap-2">
          {([
            ["monitor", "Monitoring console"],
            ["audit", "Manual audit"],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={cn("rounded-full px-5 py-2.5 font-display text-sm font-bold", view === id ? "bg-ink text-white" : "border border-line bg-white hover:border-ember")}
            >
              {label}
            </button>
          ))}
          <span className="ml-auto font-mono text-[10px] uppercase tracking-widest text-muted">
            {view === "monitor" ? "Registered sites · schedules · alerts · repairs" : "Paste HTML or a public URL · 9 checks"}
          </span>
        </div>

        {view === "monitor" && <SentinelConsole />}

        {view === "audit" && (
        <>
        <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
          {/* Left controls */}
          <div className="space-y-5">
            <div className="fm-card p-6">
              <p className="mlabel">Scan target</p>
              <div className="mt-3 flex gap-2">
                <button onClick={()=>{setDemoMode(true);setHtmlInput(SAMPLE_HTML);setUrlInput("");setReport(null);setManifest(null);setHealed(null);setScanError("");}} className={cn("rounded-full px-4 py-2 text-xs font-bold", demoMode ? "bg-ink text-white" : "border border-line")}>Demo site</button>
                <button onClick={()=>{setDemoMode(false);setHtmlInput("");setUrlInput("");setReport(null);setManifest(null);setHealed(null);setScanError("");}} className={cn("rounded-full px-4 py-2 text-xs font-bold", !demoMode ? "bg-ink text-white" : "border border-line")}>Paste HTML / URL</button>
              </div>

              {!demoMode && (
                <div className="mt-4 space-y-3">
                  <label className="block"><span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Public URL (requires the Forge API)</span><input className="fm-input" placeholder="https://example.com" value={urlInput} onChange={e=>setUrlInput(e.target.value)} /></label>
                  <label className="block"><span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Or paste HTML (manual local scan)</span><textarea className="fm-input font-mono text-[11px]" rows={8} value={htmlInput} onChange={e=>setHtmlInput(e.target.value)} placeholder={SAMPLE_HTML} /></label>
                </div>
              )}

              {demoMode && (
                <div className="mt-4 rounded-xl bg-paper-2 p-4">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-muted">Demo: Coco's Barbershop — intentionally degraded</p>
                  <p className="mt-2 text-xs leading-relaxed text-muted">Contains http link, missing alt, JS void link, extra H1 — exactly what AI builders ship and forget.</p>
                  <textarea className="fm-input mt-3 font-mono text-[10px]" rows={6} value={htmlInput} onChange={e=>setHtmlInput(e.target.value)} />
                </div>
              )}

              <button onClick={handleScan} disabled={scanning || (!htmlInput.trim() && !urlInput.trim())} className="btn-ember mt-4 w-full justify-center">
                {scanning ? <><Clock size={16} className="animate-spin" /> Scanning...</> : <><Search size={16} /> Run Sentinel Audit</>}
              </button>
              {scanError && <p role="status" className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">{scanError}</p>}

              {report && (
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border border-line bg-white p-3"><p className={cn("font-display text-2xl font-extrabold", scoreColor(report.score))}>{report.score}</p><p className="font-mono text-[10px] uppercase">Score</p></div>
                  <div className="rounded-xl border border-line bg-white p-3"><p className="font-display text-2xl font-bold text-amber-600">{report.warnings}</p><p className="font-mono text-[10px] uppercase">Warns</p></div>
                  <div className="rounded-xl border border-line bg-white p-3"><p className="font-display text-2xl font-bold text-red-600">{report.failures}</p><p className="font-mono text-[10px] uppercase">Fails</p></div>
                </div>
              )}

              {report && report.failures > 0 && (
                <button onClick={handleHeal} className="btn-ghost mt-3 w-full justify-center border-ember text-ember hover:bg-ember hover:text-white">
                  <Hammer size={16} /> Preview repairs for {report.failures} issues
                </button>
              )}
            </div>

            {manifest && (
              <div className="fm-card p-6">
                <p className="mlabel ember flex items-center gap-2"><FileCheck size={13} /> Provenance Manifest</p>
                <div className="mt-3 space-y-2 font-mono text-[11px]">
                  <div className="flex justify-between"><span className="text-muted">Site ID</span><span className="font-bold">{manifest.siteId}</span></div>
                  <div className="flex justify-between"><span className="text-muted">Chain Root</span><span>{manifest.chainRoot.slice(0,16)}...</span></div>
                  <div className="flex justify-between"><span className="text-muted">Engine</span><span>{manifest.generator.engine}</span></div>
                  <div className="flex justify-between"><span className="text-muted">Sections</span><span>{manifest.sections.length}</span></div>
                  <div className="flex justify-between"><span className="text-muted">Heals</span><span>{manifest.heals.length}</span></div>
                  <div className="flex justify-between"><span className="text-muted">Version</span><span>{manifest.version}</span></div>
                </div>
                <button onClick={()=>downloadText(`${manifest.siteId}-manifest.json`, JSON.stringify(manifest, null, 2))} className="btn-ghost mt-4 w-full justify-center !py-2 !text-xs"><Download size={14} /> Export Manifest</button>
              </div>
            )}

            <div className="fm-card border-ember/30 bg-ember/5 p-6">
              <p className="mlabel ember flex items-center gap-2"><Zap size={13} /> What this tab does</p>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed">
                <li><strong>Free:</strong> ninth-check audit on pasted HTML or a public URL</li>
                <li><strong>Local:</strong> pasted HTML is checked in your browser; URL scans go to the API</li>
                <li><strong>Repair preview:</strong> deterministic safe fixes you can inspect or download</li>
                <li><strong>Deploy:</strong> nothing is written to a live site from this tab</li>
                <li><strong>Ongoing:</strong> scheduled monitoring lives in the Monitoring console tab</li>
              </ul>
              <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-muted">A local repair preview does not deploy changes to a customer site.</p>
            </div>
          </div>

          {/* Right: report + preview */}
          <div className="space-y-5">
            {/* Tabs */}
            <div className="flex gap-2">
              {[
                ["audit", "Audit Report"],
                ["manifest", "Ledger"],
                ["heal", "Healed Preview"],
              ].map(([id, label])=>(
                <button key={id} onClick={()=>setActiveTab(id as "audit" | "manifest" | "heal")} className={cn("rounded-full px-4 py-2 font-display text-xs font-bold", activeTab===id ? "bg-ink text-white" : "border border-line bg-white")}>{label}</button>
              ))}
            </div>

            {report && activeTab==="audit" && (
              <div className="space-y-3">
                <div className="fm-card p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="mlabel">Summary</p>
                      <p className="mt-2 max-w-xl text-sm leading-relaxed">{report.summary}</p>
                      <p className="mt-2 font-mono text-[11px] text-muted">Scanned in {report.durationMs}ms • {new Date(report.scannedAt).toLocaleString()} • Manifest {report.manifestValid ? "VALID" : "MISSING/INVALID"}</p>
                    </div>
                    <div className={cn("grid h-16 w-16 place-items-center rounded-full border-4 font-display text-xl font-extrabold", report.score>=90 ? "border-go text-go" : report.score>=70 ? "border-amber-500 text-amber-600" : "border-red-500 text-red-600")}>{report.score}</div>
                  </div>
                </div>

                <div className="grid gap-3">
                  {report.checks.map(ch=>(
                    <div key={ch.id} className={cn("fm-card p-5", ch.status==="fail" ? "border-red-200 bg-red-50/40" : ch.status==="warn" ? "border-amber-200 bg-amber-50/40" : "")}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-2">
                          {statusIcon(ch.status)}
                          <p className="font-display text-sm font-bold">{ch.label}</p>
                          <span className={cn("rounded-full px-2 py-0.5 font-mono text-[10px] uppercase", ch.severity==="critical" ? "bg-red-600 text-white" : ch.severity==="high" ? "bg-red-100 text-red-700" : ch.severity==="medium" ? "bg-amber-100 text-amber-700" : "bg-paper-2 text-muted")}>{ch.severity}</span>
                          {ch.autoFixable && <span className="rounded-full bg-ink px-2 py-0.5 font-mono text-[10px] uppercase text-white">auto-fixable</span>}
                        </div>
                        <span className={cn("font-display text-sm font-bold", scoreColor(ch.score))}>{ch.score}</span>
                      </div>
                      <ul className="mt-3 list-disc space-y-1 pl-5 text-xs leading-relaxed text-muted">
                        {ch.evidence.map((e,i)=><li key={i}>{e}</li>)}
                      </ul>
                      <p className="mt-3 rounded-lg bg-white p-3 font-mono text-[11px]">Fix: {ch.fixHint}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab==="manifest" && (
              <div className="fm-card p-6">
                <p className="mlabel">Embedded integrity manifest</p>
                <p className="mt-2 text-xs text-muted">This JSON lives in the site as <code>&lt;script id="forge-proof-manifest"&gt;</code> plus <code>data-fp-hash</code> attributes. A later scan can verify it without calling home.</p>
                <pre className="mt-4 max-h-[600px] overflow-auto rounded-xl bg-ink p-4 font-mono text-[11px] text-white/80">{JSON.stringify(manifest || report?.manifest, null, 2)}</pre>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl bg-paper-2 p-4"><p className="font-display text-xs font-bold">Chained section hashes</p><p className="mt-1 text-[11px] text-muted">Each section hash includes the previous one. Edit a block, the chain notices.</p></div>
                  <div className="rounded-xl bg-paper-2 p-4"><p className="font-display text-xs font-bold">Intent fingerprint</p><p className="mt-1 text-[11px] text-muted">Name, tagline, vibe, and service count from the brief, compared on later scans.</p></div>
                </div>
              </div>
            )}

            {activeTab==="heal" && (
              <div className="space-y-4">
                {healed ? (
                  <>
                    <div className="fm-card border-go/30 bg-go/5 p-6">
                      <p className="mlabel go flex items-center gap-2"><Sparkles size={13} /> Local repair preview ready</p>
                      <p className="mt-2 text-sm">Review the patched copy before publishing it. The local manifest was updated; its hashes are not a cryptographic signature. Root: <code className="rounded bg-white px-2 py-1 font-mono text-xs">{healed.manifest?.chainRoot.slice(0,16)}</code></p>
                      <div className="mt-3 flex gap-2">
                        <button onClick={()=>downloadText(`healed-${healed.manifest?.siteId || "site"}.html`, healed.html)} className="btn-ember !py-2 !text-xs"><Download size={14} /> Download Healed HTML</button>
                        <button onClick={()=>setHtmlInput(healed.html)} className="btn-ghost !py-2 !text-xs">Use as new input</button>
                      </div>
                    </div>
                    <div className="overflow-hidden rounded-[18px] border border-line bg-white shadow-xl">
                      <div className="browser-bar flex items-center gap-2 px-4 py-2.5 text-white"><span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" /><span className="ml-2 rounded-md bg-ink-3 px-3 py-1 font-mono text-[10px] text-white/60">healed-preview</span></div>
                      <iframe ref={iframeRef} srcDoc={previewSrc} sandbox="" referrerPolicy="no-referrer" className="h-[500px] w-full border-0" title="Healed preview" />
                    </div>
                  </>
                ) : (
                  <div className="fm-card p-10 text-center">
                    <p className="font-display font-bold">No heal yet</p>
                    <p className="mt-2 text-sm text-muted">Run audit, then hit Auto-Heal to see patched HTML and updated ledger.</p>
                  </div>
                )}
              </div>
            )}

            {/* Live preview always */}
            <div className="overflow-hidden rounded-[18px] border border-line bg-white shadow-xl">
              <div className="flex items-center justify-between bg-ink px-4 py-2.5 text-white">
                <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" /><span className="ml-2 hidden rounded-md bg-ink-3 px-3 py-1 font-mono text-[10px] text-white/60 sm:block">{manifest?.siteId || "site"}.com — Sentinel Preview</span></div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-white/60">{report ? `${report.score}/100` : "no score"}</span>
              </div>
              <iframe ref={iframeRef} srcDoc={previewSrc} sandbox="" referrerPolicy="no-referrer" className="h-[420px] w-full border-0" title="Site preview" />
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          <div className="fm-card p-6"><p className="mlabel ember">Audit</p><h3 className="font-display mt-2 font-bold">Check a supplied page</h3><p className="mt-2 text-xs leading-relaxed text-muted">The audit checks links, images, accessibility hints, SEO, contact details, performance signals, security patterns, provenance, and intent.</p></div>
          <div className="fm-card p-6"><p className="mlabel ember">Repair</p><h3 className="font-display mt-2 font-bold">Review a patched copy</h3><p className="mt-2 text-xs leading-relaxed text-muted">Safe changes are previewed in a downloadable HTML copy. Nothing is deployed to a live site; inspect the output before using it.</p></div>
          <div className="fm-card border-ink bg-ink p-6 text-white"><p className="mlabel on-dark">Ongoing</p><h3 className="font-display mt-2 font-bold">Monitoring console</h3><p className="mt-2 text-xs leading-relaxed text-white/70">Register a site, publish the verification token, and Sentinel scans it on your schedule with alerts, history, and approved repairs.</p></div>
        </div>
        </>
        )}
      </div>
    </div>
  );
}
