import { useEffect, useMemo, useState, useRef } from "react";
import { ShieldCheck, Zap, FileCheck, Activity, Download, Hammer, Sparkles, AlertTriangle, CheckCircle2, XCircle, Search, Clock, Lock } from "lucide-react";
import { runAudit, type AuditReport } from "../lib/sentinel";
import { createManifest, embedManifestInHtml, extractManifest, type ProvenanceManifest } from "../lib/provenance";
import { healSite } from "../lib/healer";
import { getTemplate } from "../data/templates";
import { generateContent } from "../lib/contentEngine";
import type { Brief } from "../lib/types";
import { cn } from "../utils/cn";
import { downloadText } from "../lib/exporter";

const SAMPLE_HTML = `<!doctype html><html><head><title>Test</title></head><body><h1>Coco's Barbershop</h1><p>Walk in a stranger, walk out family.</p><a href="javascript:void(0)"></a><img src="/images/ind-barber.jpg"><a href="http://example.com" target="_blank">External</a></body></html>`;

export default function Sentinel() {
  const [htmlInput, setHtmlInput] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [report, setReport] = useState<AuditReport | null>(null);
  const [healed, setHealed] = useState<{ html: string; manifest: ProvenanceManifest | null } | null>(null);
  const [manifest, setManifest] = useState<ProvenanceManifest | null>(null);
  const [scanning, setScanning] = useState(false);
  const [activeTab, setActiveTab] = useState<"audit" | "manifest" | "heal">("audit");
  const [demoMode, setDemoMode] = useState(true);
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
    const siteId = `FM-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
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
    setScanning(true);
    setHealed(null);
    try {
      // Try server-side scan first if html present
      let serverReport: AuditReport | null = null;
      try {
        const r = await fetch("/api/sentinel/scan", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ html: htmlInput, url: urlInput || undefined }),
        });
        if (r.ok) {
          const j = await r.json();
          if (j.report) serverReport = j.report as AuditReport;
        }
      } catch { /* fallback to client */ }

      if (serverReport) {
        setReport(serverReport);
        setManifest(serverReport.manifest);
      } else {
        const man = extractManifest(htmlInput) || manifest;
        const rep = runAudit(htmlInput, { url: urlInput || undefined, manifest: man, siteId: man?.siteId });
        setReport(rep);
        setManifest(rep.manifest || man);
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
              <p className="mlabel on-dark flex items-center gap-2"><ShieldCheck size={14} className="text-ember" /> Forge Sentinel — Autonomous Site Integrity</p>
              <h1 className="font-display mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">Your AI-built site rots in <span className="text-ember">47 days</span> on average. We stop that.</h1>
              <p className="mt-4 max-w-2xl text-white/70">Patent-pending provenance ledger + 9-dimensional autonomous audit + self-healing patches. The first business that guarantees an AI-generated website still works tomorrow.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <span className="rounded-full border border-white/20 bg-white/10 px-4 py-1.5 font-mono text-[11px] uppercase tracking-widest">Provenance-Bound Artifacts</span>
                <span className="rounded-full border border-white/20 bg-white/10 px-4 py-1.5 font-mono text-[11px] uppercase tracking-widest">Semantic Intent Drift Detection</span>
                <span className="rounded-full border border-ember/40 bg-ember/20 px-4 py-1.5 font-mono text-[11px] uppercase tracking-widest text-ember">Patent Pending</span>
              </div>
            </div>
            <div className="grid gap-3 rounded-[18px] border border-white/15 bg-white/5 p-5">
              <div className="flex items-center gap-3"><Activity size={18} className="text-ember" /><span className="font-mono text-xs">Autonomous loop: every 60s in demo, hourly in prod</span></div>
              <div className="flex items-center gap-3"><Lock size={18} className="text-ember" /><span className="font-mono text-xs">No PII leaves device unless you allow server scan</span></div>
              <div className="flex items-center gap-3"><FileCheck size={18} className="text-ember" /><span className="font-mono text-xs">Manifest embedded in HTML itself</span></div>
              <div className="mt-2 grid grid-cols-3 gap-3 text-center">
                <div><p className="font-display text-2xl font-bold text-ember">9</p><p className="font-mono text-[10px] uppercase">checks</p></div>
                <div><p className="font-display text-2xl font-bold text-ember">100%</p><p className="font-mono text-[10px] uppercase">offline</p></div>
                <div><p className="font-display text-2xl font-bold text-ember">$29</p><p className="font-mono text-[10px] uppercase">/mo watch</p></div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
          {/* Left controls */}
          <div className="space-y-5">
            <div className="fm-card p-6">
              <p className="mlabel">Scan target</p>
              <div className="mt-3 flex gap-2">
                <button onClick={()=>setDemoMode(true)} className={cn("rounded-full px-4 py-2 text-xs font-bold", demoMode ? "bg-ink text-white" : "border border-line")}>Demo site</button>
                <button onClick={()=>setDemoMode(false)} className={cn("rounded-full px-4 py-2 text-xs font-bold", !demoMode ? "bg-ink text-white" : "border border-line")}>Paste HTML / URL</button>
              </div>

              {!demoMode && (
                <div className="mt-4 space-y-3">
                  <label className="block"><span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Live URL (optional)</span><input className="fm-input" placeholder="https://cocos-barbershop.com" value={urlInput} onChange={e=>setUrlInput(e.target.value)} /></label>
                  <label className="block"><span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Or paste HTML</span><textarea className="fm-input font-mono text-[11px]" rows={8} value={htmlInput} onChange={e=>setHtmlInput(e.target.value)} placeholder={SAMPLE_HTML} /></label>
                </div>
              )}

              {demoMode && (
                <div className="mt-4 rounded-xl bg-paper-2 p-4">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-muted">Demo: Coco's Barbershop — intentionally degraded</p>
                  <p className="mt-2 text-xs leading-relaxed text-muted">Contains http link, missing alt, JS void link, extra H1 — exactly what AI builders ship and forget.</p>
                  <textarea className="fm-input mt-3 font-mono text-[10px]" rows={6} value={htmlInput} onChange={e=>setHtmlInput(e.target.value)} />
                </div>
              )}

              <button onClick={handleScan} disabled={scanning || !htmlInput} className="btn-ember mt-4 w-full justify-center">
                {scanning ? <><Clock size={16} className="animate-spin" /> Scanning...</> : <><Search size={16} /> Run Sentinel Audit</>}
              </button>

              {report && (
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border border-line bg-white p-3"><p className={cn("font-display text-2xl font-extrabold", scoreColor(report.score))}>{report.score}</p><p className="font-mono text-[10px] uppercase">Score</p></div>
                  <div className="rounded-xl border border-line bg-white p-3"><p className="font-display text-2xl font-bold text-amber-600">{report.warnings}</p><p className="font-mono text-[10px] uppercase">Warns</p></div>
                  <div className="rounded-xl border border-line bg-white p-3"><p className="font-display text-2xl font-bold text-red-600">{report.failures}</p><p className="font-mono text-[10px] uppercase">Fails</p></div>
                </div>
              )}

              {report && report.failures > 0 && (
                <button onClick={handleHeal} className="btn-ghost mt-3 w-full justify-center border-ember text-ember hover:bg-ember hover:text-white">
                  <Hammer size={16} /> Auto-Heal {report.failures} issues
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
              <p className="mlabel ember flex items-center gap-2"><Zap size={13} /> Business Model — Autonomous</p>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed">
                <li><strong>Free:</strong> 1 scan, full report, provenance check</li>
                <li><strong>Watch $29/mo:</strong> Daily autonomous scans, email alerts, drift history</li>
                <li><strong>Auto-Heal $79/mo:</strong> Watch + auto-patches, provenance re-chain, deploy hook</li>
                <li><strong>Agency $199/mo:</strong> 20 sites, white-label certificate, API</li>
              </ul>
              <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-muted">Stripe ready — reuses Forge Mode checkout</p>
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
                <p className="mlabel">Embedded Ledger (patent-pending)</p>
                <p className="mt-2 text-xs text-muted">This JSON is embedded inside the site itself as <code>&lt;script id="forge-proof-manifest"&gt;</code> + <code>data-fp-hash</code> attributes. Chain verification is offline, no external service needed.</p>
                <pre className="mt-4 max-h-[600px] overflow-auto rounded-xl bg-ink p-4 font-mono text-[11px] text-white/80">{JSON.stringify(manifest || report?.manifest, null, 2)}</pre>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl bg-paper-2 p-4"><p className="font-display text-xs font-bold">Claim 1: Chained Section Hashes</p><p className="mt-1 text-[11px] text-muted">Each section hash = H(prevHash | contentHash | promptHash). Tampering breaks chain.</p></div>
                  <div className="rounded-xl bg-paper-2 p-4"><p className="font-display text-xs font-bold">Claim 2: Intent Fingerprint</p><p className="mt-1 text-[11px] text-muted">Brief + vibe fingerprinted, compared at audit time for semantic drift, not pixel diff.</p></div>
                </div>
              </div>
            )}

            {activeTab==="heal" && (
              <div className="space-y-4">
                {healed ? (
                  <>
                    <div className="fm-card border-go/30 bg-go/5 p-6">
                      <p className="mlabel go flex items-center gap-2"><Sparkles size={13} /> Auto-heal applied</p>
                      <p className="mt-2 text-sm">Patched HTML preserves provenance chain. New manifest root: <code className="rounded bg-white px-2 py-1 font-mono text-xs">{healed.manifest?.chainRoot.slice(0,16)}</code></p>
                      <div className="mt-3 flex gap-2">
                        <button onClick={()=>downloadText(`healed-${healed.manifest?.siteId || "site"}.html`, healed.html)} className="btn-ember !py-2 !text-xs"><Download size={14} /> Download Healed HTML</button>
                        <button onClick={()=>setHtmlInput(healed.html)} className="btn-ghost !py-2 !text-xs">Use as new input</button>
                      </div>
                    </div>
                    <div className="overflow-hidden rounded-[18px] border border-line bg-white shadow-xl">
                      <div className="browser-bar flex items-center gap-2 px-4 py-2.5 text-white"><span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" /><span className="ml-2 rounded-md bg-ink-3 px-3 py-1 font-mono text-[10px] text-white/60">healed-preview</span></div>
                      <iframe ref={iframeRef} srcDoc={previewSrc} className="h-[500px] w-full border-0" title="Healed preview" />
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
              <iframe ref={iframeRef} srcDoc={previewSrc} className="h-[420px] w-full border-0" title="Site preview" />
            </div>
          </div>
        </div>

        {/* Patent & Business footer */}
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          <div className="fm-card p-6"><p className="mlabel ember">Problem</p><h3 className="font-display mt-2 font-bold">AI sites rot fast</h3><p className="mt-2 text-xs leading-relaxed text-muted">No one monitors the 12 ways a small business site breaks: links, images, SEO, a11y, contact drift, http downgrade, intent loss. Agencies charge $500/mo for manual checks.</p></div>
          <div className="fm-card p-6"><p className="mlabel ember">Solution</p><h3 className="font-display mt-2 font-bold">Autonomous provenance + healing</h3><p className="mt-2 text-xs leading-relaxed text-muted">Embed a chained ledger at build time. Sentinel re-audits daily, detects semantic drift vs original intent, auto-patches safe fixes, preserves chain for legal proof.</p></div>
          <div className="fm-card border-ink bg-ink p-6 text-white"><p className="mlabel on-dark">Patentable</p><h3 className="font-display mt-2 font-bold">3 independent claims</h3><p className="mt-2 text-xs leading-relaxed text-white/70">1) Chained content hashing bound to prompt, 2) Intent fingerprint drift detection, 3) Minimal deterministic heal that preserves chain. See /docs/PATENT_DRAFT.md</p></div>
        </div>
      </div>
    </div>
  );
}
