import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, Download, KeyRound, Lock, ShieldCheck, Loader2, ExternalLink, FileText, Sparkles, Users, Mail, Clock, AlertCircle, BadgeCheck } from "lucide-react";
import { SITE } from "../config/site";
import { fetchTrainingManifest, recordTrainingAccess, verifyApplication } from "../lib/store";
import { saveBlob } from "../lib/exporter";

type VerifyState =
  | { status: "idle" }
  | { status: "verifying" }
  | { status: "invalid"; code: string }
  | { status: "unavailable"; code: string }
  | { status: "valid"; code: string; name: string; createdAt: string; hiringStatus: string; offline?: boolean };

function normalizeCode(v: string) {
  return String(v || "").trim().toUpperCase().replace(/\s+/g, "");
}

export default function SalesIntake() {
  const [params, setParams] = useSearchParams();
  const urlCode = normalizeCode(params.get("code") || params.get("key") || params.get("stamp") || "");
  const [input, setInput] = useState(urlCode);
  const [state, setState] = useState<VerifyState>({ status: "idle" });
  const [manifest, setManifest] = useState<null | { title: string; version: string; modules: number; downloads: { id: string; label: string; href: string; kind: string }[] }>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  async function runDownload(work: () => Promise<void>, candidate: string) {
    setDownloadError(null);
    setDownloading(candidate);
    try {
      await work();
    } catch (err) {
      setDownloadError("Download failed on this device — here’s a direct link instead (right-click / long-press → Save as).");
      console.error("[training-download]", candidate, err);
      // Drop back to a plain link navigation so the user still gets the file.
      const a = document.createElement("a");
      a.href = candidate;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } finally {
      setDownloading(null);
    }
  }

  const effectiveCode = useMemo(() => {
    if (state.status === "valid" || state.status === "invalid" || state.status === "unavailable") return state.code;
    return urlCode || normalizeCode(input);
  }, [state, urlCode, input]);

  async function doVerify(codeRaw: string) {
    const code = normalizeCode(codeRaw);
    if (!code) return;
    setState({ status: "verifying" });
    const res = await verifyApplication(code);
    if ((res as any).valid) {
      const r = res as Extract<typeof res, { valid: true }>;
      setState({ status: "valid", code: r.code, name: r.application.name, createdAt: r.application.createdAt, hiringStatus: r.application.status, offline: !!(r as any).offline });
      // fetch manifest and record access
      try {
        const m = await fetchTrainingManifest(r.code);
        if (m?.ok && m.training) setManifest(m.training);
      } catch {}
      void recordTrainingAccess(r.code);
      // persist for re-visit
      try { localStorage.setItem("fm_intake_code", r.code); } catch {}
      // keep URL in sync without reload
      setParams((p) => {
        const n = new URLSearchParams(p);
        n.set("code", r.code);
        return n;
      }, { replace: true });
    } else if (res.ok && res.valid === false) {
      setState({ status: "invalid", code: normalizeCode(code) });
      setManifest(null);
    } else {
      setState({ status: "unavailable", code: normalizeCode(code) });
      setManifest(null);
    }
  }

  // auto-verify from URL on mount + when URL changes
  useEffect(() => {
    if (urlCode && state.status === "idle") {
      void doVerify(urlCode);
    }
    // also restore from localStorage if no URL code
    if (!urlCode && state.status === "idle") {
      try {
        const cached = normalizeCode(localStorage.getItem("fm_intake_code") || "");
        if (cached) {
          setInput(cached);
          void doVerify(cached);
        }
      } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlCode]);

  // keep input in sync when URL changes externally
  useEffect(() => {
    if (urlCode) setInput(urlCode);
  }, [urlCode]);

  async function downloadBundle() {
    if (state.status !== "valid") return;
    await runDownload(async () => {
      // Build a ZIP client-side with JSZip so the download works even offline
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();
      zip.file("README.txt", `FORGE MODE — SALES TRAINING BUNDLE\nStamp: ${state.code}\nName: ${state.name}\n\nThis bundle was unlocked by your application stamp. Keep your code private.\n\nCONTENTS:\n- Forge-Mode-Sales-Training-Guide.pdf      (full 6-module guide)\n- Sales-Scripts-Cheatsheet.pdf              (two-page call reference)\n- Daily-Checklist.pdf                       (print & check daily)\n\nIf PDFs fail to download individually, this ZIP is the canonical copy.\nOpen the guide first, then tape the cheatsheet to your wall.\n\nScope, price, and timing are confirmed individually; the slogan is not a delivery guarantee.\n— Forge Mode Development, Abbeville, LA | ${SITE.email}\n`);
      // Fetch the three PDFs as blobs and add them if fetch succeeds
      const urls = [
        "/training/Forge-Mode-Sales-Training-Guide.pdf",
        "/training/Sales-Scripts-Cheatsheet.pdf",
        "/training/Daily-Checklist.pdf",
      ];
      await Promise.all(urls.map(async (u) => {
        const r = await fetch(u, { cache: "no-store" });
        if (!r.ok) throw new Error(`failed to fetch ${u}: HTTP ${r.status}`);
        const buf = await r.arrayBuffer();
        if (buf.byteLength === 0) throw new Error(`empty file for ${u}`);
        const name = u.split("/").pop() || "file.pdf";
        zip.file(name, buf);
      }));
      const blob = await zip.generateAsync({ type: "blob" });
      saveBlob(blob, `Forge-Mode-Training-${state.code}.zip`);
      await recordTrainingAccess(state.code);
    }, "/training/Forge-Mode-Sales-Training-Guide.pdf");
  }

  async function downloadFile(href: string, _label: string) {
    await runDownload(async () => {
      // record access first
      if (state.status === "valid") await recordTrainingAccess(state.code);
      // fetch and force download with stamp in filename
      const r = await fetch(href, { cache: "no-store" });
      if (!r.ok) throw new Error(`failed to fetch ${href}: HTTP ${r.status}`);
      const blob = await r.blob();
      if (blob.size === 0) throw new Error(`empty file for ${href}`);
      const ext = href.endsWith(".pdf") ? "pdf" : href.split(".").pop() || "pdf";
      const id = href.split("/").pop()?.replace(".pdf", "") || "training";
      saveBlob(blob, `Forge-Mode-${id}-${state.status === "valid" ? state.code : "guide"}.${ext}`);
    }, href);
  }

  const demoCode = import.meta.env.DEV ? "FM-APP-DEMO01" : "";

  return (
    <div className="min-h-screen bg-paper">
      {/* Hero — shows different header when unlocked */}
      <section className={state.status === "valid" ? "grain relative overflow-hidden bg-ink text-white" : "relative overflow-hidden bg-paper-2 border-b border-line"}>
        {state.status === "valid" && <div className="absolute inset-0 bg-gradient-to-br from-ink via-ink to-ink/90" />}
        <div className="relative mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-16">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-2xl">
              <p className={state.status === "valid" ? "mlabel on-dark flex items-center gap-2" : "mlabel ember flex items-center gap-2"}>
                <KeyRound size={12} /> {state.status === "valid" ? "Sales intake — stamp accepted" : "Sales intake — key required"}
                {state.status === "valid" && <span className={`ml-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest border ${state.offline ? "bg-amber-200/20 text-amber-200 border-amber-200/30" : "bg-go/20 text-go border-go/30"}`}>
                  {state.offline ? "Development demo" : <><BadgeCheck size={10} /> Server verified</>}
                </span>}
              </p>
              <h1 className={state.status === "valid" ? "font-display mt-3 text-3xl font-extrabold tracking-tight md:text-4xl" : "font-display mt-3 text-3xl font-extrabold tracking-tight text-ink md:text-4xl"}>
                {state.status === "valid" ? (
                  <>Welcome in, {state.name.split(" ")[0]}. <span className="text-ember">Your door is open.</span></>
                ) : (
                  <>That key opens <span className="text-ember">only one door</span>.</>
                )}
              </h1>
              <p className={state.status === "valid" ? "mt-3 text-sm leading-relaxed text-white/75" : "mt-3 text-sm leading-relaxed text-muted"}>
                {state.status === "valid" ? (
                  <>Your application stamp <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-white">{state.code}</code> was cut for you on {new Date(state.createdAt).toLocaleDateString()}. This training is yours — keep the code private. Scope, price, and expected timing are confirmed project by project.</>
                ) : (
                  <>Every application on <strong className="text-ink">forge-mode-jobs</strong> receives a server-issued stamp like <code className="rounded bg-ink px-1.5 py-0.5 font-mono text-white">FM-APP-…</code>. The application server verifies it before opening this intake. Keep the stamp private; it also links your place in the queue.</>
                )}
              </p>
            </div>
            {state.status !== "valid" && (
              <div className="hidden max-w-xs rounded-2xl border border-ember/20 bg-white p-4 text-sm shadow-sm md:block">
                <p className="font-display font-bold text-ink flex items-center gap-2"><ShieldCheck size={14} className="text-ember" /> How the funnel works</p>
                <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted list-decimal list-inside">
                  <li>Fill the application on the jobs site</li>
                  <li>Button → Thanks → “Who you’re partnering with” walkthrough</li>
                  <li>Final button → this intake with <code className="font-mono">?code=FM-APP-...</code></li>
                  <li>Key verified → training bundle downloads</li>
                </ol>
                {demoCode && <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-muted">Local demo key: {demoCode}</p>}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Gate — input */}
      <section className="mx-auto max-w-7xl px-5 py-8 md:px-8">
        {state.status !== "valid" ? (
          <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="fm-card p-6 md:p-8">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink text-white"><Lock size={16} /></span>
                <div>
                  <h2 className="font-display text-lg font-bold">Enter your application stamp</h2>
                  <p className="text-xs text-muted">Found in your email and on the Thanks page — looks like <code className="font-mono">FM-APP-…</code></p>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void doVerify(input);
                }}
                className="mt-6"
              >
                <label className="block">
                  <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-widest text-muted">Stamp / Key</span>
                  <div className="flex gap-2">
                    <input
                      value={input}
                      onChange={(e) => setInput(e.target.value.toUpperCase())}
                      placeholder="FM-APP-…"
                      className="fm-input font-mono uppercase tracking-widest"
                      autoComplete="off"
                      autoCorrect="off"
                      spellCheck={false}
                    />
                    <button type="submit" disabled={!normalizeCode(input) || state.status === "verifying"} className="btn-ember shrink-0 whitespace-nowrap disabled:opacity-50">
                      {state.status === "verifying" ? <><Loader2 size={14} className="animate-spin" /> Verifying</> : <><KeyRound size={14} /> Unlock intake</>}
                    </button>
                  </div>
                </label>
                {state.status === "invalid" && (
                  <p className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    <span>
                      <strong>No stamp found for {state.code}.</strong> Check the code letter-by-letter (0 vs O). If you just applied, wait a moment and try again. Applied through the old forge-mode-jobs page? That stamp was issued away from this system — email {SITE.email} with your name and stamp and Forge Mode will register your existing key for you; you should not need to apply again. Or mint a new key on the Jobs page.
                    </span>
                  </p>
                )}
                {state.status === "unavailable" && (
                  <p role="status" className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    <span>
                      <strong>We couldn’t verify your stamp just now.</strong> It hasn’t been rejected. The application server is unavailable or busy; try again in a moment, or email {SITE.email} for help.
                    </span>
                  </p>
                )}
                {state.status === "idle" && !effectiveCode && (
                  <p className="mt-3 text-xs text-muted">Tip: if you came from <strong>forge-mode-jobs</strong>, your key should already be in the URL. If not, paste it from your confirmation email.</p>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                  {demoCode && <>
                    <span className="text-muted">Local testing:</span>
                    <button
                      type="button"
                      onClick={() => { setInput(demoCode); void doVerify(demoCode); }}
                      className="rounded-full border border-ink bg-ink px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-white hover:bg-ink/90"
                    >
                      Use demo key {demoCode}
                    </button>
                  </>}
                  <a href="https://github.com/dwaynebroussard67-art/forge-mode-jobs" target="_blank" rel="noreferrer" className="ml-1 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-widest text-muted hover:text-ink">
                    Jobs repo <ExternalLink size={10} />
                  </a>
                </div>
              </form>

              <div className="mt-8 grid gap-3 rounded-xl bg-paper-2 p-4">
                <p className="font-display text-xs font-bold uppercase tracking-widest text-muted flex items-center gap-2"><Sparkles size={12} className="text-ember" /> What unlocks when the key is right</p>
                <div className="grid gap-2 text-sm">
                  <p className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-go" /> <span><strong>Sales Training Program</strong> — 6 modules, 7 pages, the exact system: research → build → call & close, commission math, Sentinel.</span></p>
                  <p className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-go" /> <span><strong>Call Scripts & Objection Cheatsheet</strong> — a two-page reference for every call.</span></p>
                  <p className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-go" /> <span><strong>Daily Checklist & Pipeline Sheet</strong> — print it, check boxes with a pen.</span></p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-2 text-xs">
                <Link to="/playbook" className="btn-ghost !py-2 !text-xs"><FileText size={12} /> Read the live Playbook</Link>
                <Link to="/sentinel" className="btn-ghost !py-2 !text-xs"><ShieldCheck size={12} /> See Sentinel</Link>
                <a href={SITE.contactHref} className="btn-ghost !py-2 !text-xs"><Mail size={12} /> {SITE.email}</a>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grain overflow-hidden rounded-2xl bg-ink p-6 text-white">
                <p className="mlabel on-dark">Partner walkthrough — forge-mode-jobs</p>
                <h3 className="font-display mt-3 text-xl font-bold">The path that brings partners here</h3>
                <ol className="mt-4 space-y-3 text-sm text-white/80">
                  <li className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ember text-xs font-bold text-white">1</span><span><strong className="text-white">Application</strong> — 2 minutes. Name, email, experience, why you want it. Submit mints <code className="font-mono text-white/90">FM-APP-…</code>.</span></li>
                  <li className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/15 text-xs font-bold text-white">2</span><span><strong className="text-white">Thanks → “You’re in the queue”</strong> — what Forge Mode actually is and what a day looks like.</span></li>
                  <li className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/15 text-xs font-bold text-white">3</span><span><strong className="text-white">“Who you’re partnering with”</strong> — belief, heart & soul, where we started. The human behind the shop.</span></li>
                  <li className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ember text-xs font-bold text-white">4</span><span><strong className="text-white">This intake</strong> — button appends <code className="font-mono text-white/90">?code=FM-APP-...</code> and lands here. Key verified → training.</span></li>
                </ol>
                <Link to="/careers" className="btn-ember mt-6 w-full justify-center">
                  Open the jobs application <ArrowRight size={14} />
                </Link>
                <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-widest text-white/60">Applications need the configured Forge Mode API</p>
              </div>

              <div className="fm-card p-5">
                <p className="font-display text-sm font-bold flex items-center gap-2"><Users size={14} className="text-ember" /> Need another key?</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">Each application gets exactly one stamp. If you lost yours, re-apply with the same email — a new private code is issued. We never reveal an earlier code just from an email address. If your stamp says “no stamp found,” you may have applied through the old forge-mode-jobs page: email us your name + stamp and we will register that existing key for you — no new application needed.</p>
                <div className="mt-3 flex gap-2">
                  <a href={`mailto:${SITE.email}?subject=Lost%20intake%20key`} className="btn-ghost !py-2 !text-xs flex-1 justify-center"><Mail size={12} /> Email us</a>
                  <a href={SITE.contactHref} className="btn-ghost !py-2 !text-xs flex-1 justify-center"><Mail size={12} /> Email {SITE.email}</a>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ── UNLOCKED — training hub ── */
          <div className="space-y-8">
            <section className="fm-card p-6" aria-label="Hiring progress">
              <h2 className="font-display text-xl font-bold">Your hiring progress</h2>
              <p className="mt-2 text-sm" role="status">{({
                pending: "Application received — awaiting owner review.",
                approved: "Application approved — contact Forge Mode for your onboarding next steps.",
                rejected: "Application reviewed — not selected. Contact Forge Mode with questions.",
                onboarded: "Onboarding recorded by the owner. Contact Forge Mode for account access.",
              } as Record<string, string>)[state.hiringStatus] || "Contact Forge Mode for your application status."}</p>
              <p className="mt-2 text-xs text-muted">Training access is not a job offer or a staff account. Only the owner can approve or onboard an applicant. Reopen this private intake link to check for updates.</p>
            </section>
            {/* sales key → console: same stamp, next door */}
            <section className="fm-card flex flex-wrap items-center justify-between gap-4 p-6" aria-label="Sales console">
              <div className="max-w-xl">
                <h2 className="font-display text-xl font-bold flex items-center gap-2"><KeyRound size={16} className="text-ember" /> Your key also opens the Sales Console</h2>
                <p className="mt-1 text-sm text-muted">This stamp is your sales key: turn it in at the console to work the research pool, file batch research (area + radius + how many), and publish packets to Arena AI to start building. Nothing new to memorize — it is the code you already have.</p>
              </div>
              <Link to="/console" className="btn-ember shrink-0">Open Sales Console <ArrowRight size={14} /></Link>
            </section>
            {/* training header + bundle */}
            <div className="fm-card overflow-hidden">
              <div className="border-b border-line bg-paper-2/60 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="mlabel ember flex items-center gap-2"><Download size={12} /> Sales Training — stamp {state.code}</p>
                  <h2 className="font-display mt-1 text-xl font-bold">Your sales training bundle</h2>
                  <p className="mt-1 text-xs text-muted">
                    {state.offline
                      ? <>Development demo only — this code was not verified by the application server.</>
                      : <>Application stamp verified for {state.name}. Keep the code private so someone else can’t use the intake link.</>}
                  </p>
                </div>
                <button onClick={downloadBundle} disabled={downloading === "bundle"} className="btn-ember shrink-0">
                  {downloading === "bundle" ? <><Loader2 size={14} className="animate-spin" /> Building ZIP</> : <><Download size={14} /> Download full bundle (.zip)</>}
                </button>
              </div>

              {downloadError && (
                <div className="border-b border-line bg-ember/10 px-6 py-4">
                  <p className="flex items-start gap-2 text-sm text-ink">
                    <AlertCircle size={16} className="mt-0.5 shrink-0 text-ember" />
                    <span>{downloadError}</span>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a href="/training/Forge-Mode-Sales-Training-Guide.pdf" target="_blank" rel="noreferrer" className="btn-ghost !py-2 !text-xs">Open the Training Guide</a>
                    <a href="/training/Sales-Scripts-Cheatsheet.pdf" target="_blank" rel="noreferrer" className="btn-ghost !py-2 !text-xs">Open the Cheatsheet</a>
                    <a href="/training/Daily-Checklist.pdf" target="_blank" rel="noreferrer" className="btn-ghost !py-2 !text-xs">Open the Checklist</a>
                  </div>
                  <p className="mt-2 text-xs text-muted">Opening a PDF shows it in a new tab — use your browser's Save / Print → Save as PDF to keep a copy.</p>
                </div>
              )}

              <div className="grid gap-4 p-6 md:grid-cols-3">
                {[
                  {
                    title: "Sales Training Guide",
                    subtitle: "6 modules · 7 pages · the system",
                    desc: "Who you're partnering with, current pricing and 25% base commission, source checks, concept review, permission-based outreach, codes, Sentinel, and next steps.",
                    href: "/training/Forge-Mode-Sales-Training-Guide.pdf",
                    meta: "PDF · ~15 KB · prints cleanly",
                    popular: true,
                  },
                  {
                    title: "Call Scripts Cheatsheet",
                    subtitle: "One page for every call",
                    desc: "Opener (30s), walkthrough (60s), price ladder, 6 objections word-for-word, Won vs Lost close.",
                    href: "/training/Sales-Scripts-Cheatsheet.pdf",
                    meta: "PDF · 2 pages · call reference",
                    popular: false,
                  },
                  {
                    title: "Daily Checklist",
                    subtitle: "Print & check with a pen",
                    desc: "Morning / midday / afternoon boxes, pipeline stages, pay math table. Target: 1 close/day.",
                    href: "/training/Daily-Checklist.pdf",
                    meta: "PDF · 1 page · daily driver",
                    popular: false,
                  },
                ].map((card) => (
                  <div key={card.href} className={`relative flex flex-col rounded-2xl border p-5 ${card.popular ? "border-ember bg-ember/5 ring-2 ring-ember/15" : "border-line bg-white"}`}>
                    {card.popular && <span className="absolute -top-2 left-4 rounded-full bg-ember px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-white">Start here</span>}
                    <div className="grid h-9 w-9 place-items-center rounded-xl bg-ink text-ember">
                      <FileText size={16} />
                    </div>
                    <h3 className="font-display mt-3 text-base font-bold">{card.title}</h3>
                    <p className="font-mono text-[11px] uppercase tracking-widest text-ember">{card.subtitle}</p>
                    <p className="mt-2 text-xs leading-relaxed text-muted">{card.desc}</p>
                    <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-muted">{card.meta}</p>
                    <button
                      onClick={() => downloadFile(card.href, card.title)}
                      disabled={downloading === card.href}
                      className={`mt-4 inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2 font-display text-xs font-bold transition-colors ${card.popular ? "border-ember bg-ember text-white hover:bg-ember/90" : "border-ink bg-ink text-white hover:bg-ink/90"} disabled:opacity-50`}
                    >
                      {downloading === card.href ? <><Loader2 size={12} className="animate-spin" /> Preparing</> : <><Download size={12} /> Download {card.title.split(" ")[0]}</>}
                    </button>
                    <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-widest text-muted">Stamp {state.code} logged on download</p>
                  </div>
                ))}
              </div>

              <div className="mx-6 mb-6 grid gap-2 md:grid-cols-3">
                {[
                  { label: "Training Guide", href: "/training/Forge-Mode-Sales-Training-Guide.pdf" },
                  { label: "Call Scripts Cheatsheet", href: "/training/Sales-Scripts-Cheatsheet.pdf" },
                  { label: "Daily Checklist", href: "/training/Daily-Checklist.pdf" },
                ].map((l) => (
                  <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="rounded-xl border border-line bg-white px-3 py-2 text-xs text-muted no-underline transition-colors hover:border-ember hover:text-ink">
                    Open {l.label} in a new tab <ExternalLink size={11} className="mb-0.5 inline" />
                  </a>
                ))}
              </div>

              {manifest && (
                <div className="mx-6 mb-6 rounded-xl border border-go/30 bg-go/5 px-4 py-3 flex items-start gap-2.5 text-sm">
                  <BadgeCheck size={16} className="mt-0.5 shrink-0 text-go" />
                  <span className="text-ink/80"><strong className="text-ink">{manifest.title}</strong> v{manifest.version} · {manifest.modules} modules verified for this stamp. Bundle and individual PDFs both count as training access — the owner can see you’ve retrieved them.</span>
                </div>
              )}
            </div>

            {/* modules preview */}
            <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="fm-card p-6">
                <p className="mlabel">Inside the guide</p>
                <h3 className="font-display mt-1 text-xl font-bold">Read once, then work it daily</h3>
                <div className="mt-4 space-y-3">
                  {[
                    { n: "01", t: "Who you're partnering with", d: "Belief, heart & soul, why we concentrate on what's good — the partnering walkthrough on the jobs site is the video version of this." },
                    { n: "02", t: "Business model in one page", d: "Template pricing runs $149–$749 by page count. Custom builds start at $500 after owner approval. New sales earn 25% base commission; the former tiered-plan bonus is inactive. Membership checkout is paused; Sentinel monitoring plans run $29–$199/mo on a 14-day trial." },
                    { n: "03", t: "Morning: Research", d: "The 3 boxes — privately owned, 5+ years, weak web presence. Where to hunt, how to log FM-XXXX codes." },
                    { n: "04", t: "Midday: Build", d: "Build Studio: pick template, fill brief in their words, Forge, download to show on the call. Quality bar: would you sign it?" },
                    { n: "05", t: "Afternoon: Call & Close", d: "30-second opener, silence, price ladder, 6 objections, Won vs Lost logging." },
                    { n: "06", t: "Codes, money & next 48 hours", d: "Deals & pay, discount codes, how the stamp lines you up, what to do in 48 hours before your login lands." },
                  ].map((m) => (
                    <div key={m.n} className="flex gap-3 rounded-xl border border-line bg-white p-3">
                      <span className="font-mono text-xs font-bold text-ember">{m.n}</span>
                      <div>
                        <p className="font-display text-sm font-bold">{m.t}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted">{m.d}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <div className="fm-card p-6">
                  <p className="mlabel flex items-center gap-2"><Clock size={12} className="text-ember" /> Your next 48 hours</p>
                  <ol className="mt-3 space-y-2.5 text-sm">
                    <li className="flex gap-2"><span className="font-mono text-ember font-bold">1.</span> Read the guide straight through (30 min).</li>
                    <li className="flex gap-2"><span className="font-mono text-ember font-bold">2.</span> Pick <strong>one</strong> local business you know. Research it and build a 2-page site in <Link to="/builder" className="underline decoration-ember underline-offset-2 hover:text-ember">Build Studio</Link> with their real name + words.</li>
                    <li className="flex gap-2"><span className="font-mono text-ember font-bold">3.</span> Text the preview to someone you trust and say the script out loud.</li>
                    <li className="flex gap-2"><span className="font-mono text-ember font-bold">4.</span> Open <Link to="/playbook" className="underline decoration-ember underline-offset-2 hover:text-ember">/playbook</Link> — the live daily version of this guide.</li>
                    <li className="flex gap-2"><span className="font-mono text-ember font-bold">5.</span> Check email — when D approves your app, you’ll get a staff login and your first lead code.</li>
                  </ol>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Link to="/builder" className="btn-ember justify-center !py-2.5 text-xs">Open Build Studio <ArrowRight size={12} /></Link>
                    <Link to="/playbook" className="btn-ghost justify-center !py-2.5 text-xs">Read Playbook</Link>
                  </div>
                </div>

                <div className="rounded-2xl border border-ember/30 bg-ember/5 p-5">
                  <p className="font-display text-sm font-bold flex items-center gap-2"><ShieldCheck size={14} className="text-ember" /> The price — so you’re never unsure</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink/70">Starter 1–2 pages: $149; 5 pages: $399; 10 pages: $749. Custom builds start at $500; the owner approves scope and quote. New sales earn 25% base commission on the recorded sale amount ($125 on a $500 sale). The former $50 tier-3/4 monthly-plan bonus is inactive for new sales. Forge Membership has a $49/month reference price, but recurring checkout is paused; do not offer it until verified. Paid Sentinel tiers are proposed only. Current pricing is in <code className="font-mono">pricing.json</code>.</p>
                  <Link to="/pricing" className="btn-ghost mt-3 w-full justify-center !py-2 !text-xs">See full pricing <ArrowRight size={12} /></Link>
                </div>

                <div className="fm-card p-5">
                  <p className="font-display text-sm font-bold">Keep your stamp safe</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">Your key <code className="font-mono font-bold text-ink">{state.code}</code> is private. It re-opens this intake anytime — save the link <Link to={`/intake?code=${state.code}`} className="underline decoration-ember underline-offset-2">/intake?code={state.code}</Link> and keep it out of screenshots. Different application = different stamp = different queue position.</p>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => {
                        try { navigator.clipboard.writeText(`${window.location.origin}/intake?code=${state.code}`); } catch {}
                      }}
                      className="btn-ghost flex-1 justify-center !py-2 !text-xs"
                    >
                      Copy private link
                    </button>
                    <button
                      onClick={() => { localStorage.removeItem("fm_intake_code"); setState({ status: "idle" }); setInput(""); setParams({}, { replace: true }); }}
                      className="btn-ghost flex-1 justify-center !py-2 !text-xs"
                    >
                      Lock & exit
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-dashed border-ember/40 bg-ember/5 px-6 py-5 text-center">
              <p className="font-display text-sm font-bold text-ink">Questions? Need your key re-sent?</p>
              <p className="mt-1 text-xs text-muted">Email {SITE.email}; we will follow up when available. Scope, price, and project timing are confirmed individually. Sentinel monitoring is live on a 14-day trial, and the manual audit is always free.</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <a href={`mailto:${SITE.email}`} className="btn-ghost !py-2 !text-xs"><Mail size={12} /> {SITE.email}</a>
                <Link to="/about" className="btn-ghost !py-2 !text-xs">About Forge Mode</Link>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* footer — only when locked, show pricing truth for SEO */}
      {state.status !== "valid" && (
        <section className="mx-auto max-w-7xl px-5 pb-16 md:px-8">
          <div className="rounded-2xl border border-line bg-white px-6 py-5">
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted">Pricing truth — single source</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              All numbers are enforced in <code className="font-mono">src/config/pricing.json</code> and read by both the site and the API server. Change there, change everywhere.
              Custom minimum: <strong className="text-ink">$500</strong>; owner-approved scope and quote required. New sales earn <strong className="text-ink">25% base commission</strong> ($125 on a $500 sale); the former $50 tiered monthly bonus is inactive. Membership is listed at <strong className="text-ink">$49/month</strong> as a reference price, but recurring checkout is paused until payment, fulfillment, renewal, and cancellation handling are verified. Template prices run from <strong className="text-ink">$149</strong> for 1–2 pages to <strong className="text-ink">$749</strong> for 10 pages. If a number here disagrees with pricing.json, pricing.json wins.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
