import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight, BadgeCheck, Check, Copy, Download, ExternalLink, FileText, Hammer,
  KeyRound, Loader2, Lock, MapPin, Phone, RefreshCw, Rocket, Search, ShieldCheck,
} from "lucide-react";
import Markdown from "../components/Markdown";
import { verifyApplication } from "../lib/store";
import { listTargets, portalMe, tierOf, type TargetRecord } from "../lib/portal";
import {
  RESEARCH_CRITERIA, RADIUS_OPTIONS, buildArenaPublishPrompt, buildArenaResearchPrompt,
  explainResearchFailure, getSalesKey, intelToBrief, publishResearch, researchFeed,
  researchIntel, researchPublishes, researchRequests, researchStatus, requestResearch,
  setSalesKey,
  type IntelEnvelope, type ResearchBatchSpec, type ResearchCandidate, type ResearchFeed,
  type ResearchPublishRow, type ResearchRequestRow, type ResearchStatus,
} from "../lib/research";
import { cn } from "../utils/cn";

/* ── /console — the Sales Console ─────────────────────────────────────
 * One door, two keys (docs/SALES_CONSOLE_PIPELINE.md):
 *   • the sales key — the FM-APP stamp minted by the Jobs application
 *     (/careers → /intake), turned in here, or
 *   • a rep+ staff session from the training portal (/training).
 *
 * Behind the door, in pipeline order:
 *   Pool      — every evidence-backed research packet (live portal feed,
 *               or the bundled research-data/ snapshot), brief + publish.
 *   Research  — tell the factory: this area, this many miles, this many
 *               businesses. Filed as a queue issue and/or handed to an
 *               Arena session as a ready-to-paste prompt.
 *   Publish   — a packet leaves for the build: an Arena AI prompt built
 *               from the verified packet, plus a Build Studio handoff.
 *   Mine      — the rep's own queue data + request/publish history.
 */

type Gate = "checking" | "locked" | "open";
type Tab = "pool" | "research" | "mine";
interface Identity { via: "account" | "sales-key"; name: string; detail: string }

const normalizeCode = (v: string) => String(v || "").trim().toUpperCase().replace(/\s+/g, "");

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* fall through */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch { return false; }
}

function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export default function SalesConsole() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const urlCode = normalizeCode(params.get("code") || params.get("key") || params.get("stamp") || "");

  const [gate, setGate] = useState<Gate>("checking");
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [keyInput, setKeyInput] = useState(urlCode || getSalesKey());
  const [keyBusy, setKeyBusy] = useState(false);
  const [keyError, setKeyError] = useState("");

  const [tab, setTab] = useState<Tab>("pool");
  const [status, setStatus] = useState<ResearchStatus | null>(null);
  const [feed, setFeed] = useState<ResearchFeed | null>(null);
  const [feedError, setFeedError] = useState("");
  const [feedBusy, setFeedBusy] = useState(false);
  const [requests, setRequests] = useState<ResearchRequestRow[]>([]);
  const [publishes, setPublishes] = useState<ResearchPublishRow[]>([]);
  const [targets, setTargets] = useState<TargetRecord[] | null>(null);

  const [q, setQ] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [briefSlug, setBriefSlug] = useState<string | null>(null);
  const [brief, setBrief] = useState<IntelEnvelope | null>(null);
  const [briefBusy, setBriefBusy] = useState(false);
  const [briefError, setBriefError] = useState("");
  const [publishPanel, setPublishPanel] = useState<{ slug: string; prompt: string; recorded: boolean; note: string } | null>(null);
  const [publishBusy, setPublishBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const briefRef = useRef<HTMLDivElement | null>(null);

  /* ── batch research form ── */
  const [mode, setMode] = useState<"batch" | "single">("batch");
  const [area, setArea] = useState("");
  const [radiusMiles, setRadiusMiles] = useState(25);
  const [count, setCount] = useState(15);
  const [trade, setTrade] = useState("");
  const [notes, setNotes] = useState("");
  const [business, setBusiness] = useState("");
  const [city, setCity] = useState("");
  const [reqBusy, setReqBusy] = useState(false);
  const [reqResult, setReqResult] = useState<{ ok: boolean; text: string; issueUrl?: string | null; prompt: string } | null>(null);

  const openWith = useCallback((id: Identity) => {
    setIdentity(id);
    setGate("open");
  }, []);

  const tryKey = useCallback(async (raw: string): Promise<boolean> => {
    const code = normalizeCode(raw);
    if (!code) return false;
    setKeyBusy(true); setKeyError("");
    const res = await verifyApplication(code);
    setKeyBusy(false);
    if ((res as any).valid) {
      const app = (res as any).application || {};
      if (String(app.status || "").toLowerCase() === "rejected") {
        setKeyError("This sales key belongs to an application that was not selected, so it no longer opens the console. Email Forge Mode if you think that is a mistake.");
        return false;
      }
      setSalesKey(String((res as any).code || code));
      openWith({ via: "sales-key", name: String(app.name || "Rep"), detail: String((res as any).code || code) });
      return true;
    }
    if (res?.ok && (res as any).valid === false) {
      setKeyError("That key did not verify. Check you copied the whole FM-APP key from your application. Applied through the old forge-mode-jobs page? That key was issued away from this system — contact Forge Mode with your name and key and the owner can register your existing key for you; you should not need to apply again. Or mint a new key on the Jobs page.");
    } else {
      setKeyError("The console could not reach the Forge Mode API to verify your key. Check your connection and try again — your key was not rejected, it just was not checked.");
    }
    return false;
  }, [openWith]);

  /* Boot: staff session first, then a turned-in / saved sales key. */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const me = await portalMe();
        if (alive && me && tierOf(me.role) >= 2) {
          openWith({ via: "account", name: me.name || me.user, detail: `Rep account · ${me.user}` });
          return;
        }
      } catch { /* fall through to the key door */ }
      if (!alive) return;
      const turnedIn = urlCode || getSalesKey();
      if (turnedIn) {
        const ok = await tryKey(turnedIn);
        if (alive && ok) {
          if (urlCode) setParams({}, { replace: true });
          return;
        }
      }
      if (alive) setGate("locked");
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadFeed = useCallback(async (refresh = false) => {
    setFeedBusy(true); setFeedError("");
    const [st, fd] = await Promise.all([researchStatus(), researchFeed({ refresh })]);
    if (st.ok) setStatus(st);
    if (fd.ok) { setFeed(fd); } else { setFeedError(explainResearchFailure(fd.reason)); }
    setFeedBusy(false);
  }, []);

  const loadMine = useCallback(async (id: Identity | null) => {
    const [rq, pb] = await Promise.all([researchRequests(), researchPublishes()]);
    if (rq.ok) setRequests(rq.requests || []);
    if (pb.ok) setPublishes(pb.publishes || []);
    if (id?.via === "account") {
      try { setTargets(await listTargets()); } catch { setTargets([]); }
    }
  }, []);

  useEffect(() => {
    if (gate !== "open") return;
    void loadFeed();
    void loadMine(identity);
  }, [gate, identity, loadFeed, loadMine]);

  const publishedBySlug = useMemo(() => {
    const m = new Map<string, ResearchPublishRow>();
    for (const p of publishes) if (!m.has(p.slug)) m.set(p.slug, p);
    return m;
  }, [publishes]);

  const cities = useMemo(
    () => [...new Set((feed?.candidates || []).map((c) => [c.city, c.state].filter(Boolean).join(", ")).filter(Boolean))].sort(),
    [feed],
  );
  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (feed?.candidates || []).filter((c) => {
      const place = [c.city, c.state].filter(Boolean).join(", ");
      if (cityFilter && place !== cityFilter) return false;
      if (!needle) return true;
      return `${c.name} ${c.category} ${c.city} ${c.state} ${c.slug}`.toLowerCase().includes(needle);
    });
  }, [feed, q, cityFilter]);

  async function loadBrief(slug: string): Promise<IntelEnvelope | null> {
    setBriefSlug(slug); setBrief(null); setBriefError(""); setBriefBusy(true);
    const res = await researchIntel(slug);
    setBriefBusy(false);
    if (!res.ok) { setBriefError(explainResearchFailure(res.reason)); return null; }
    setBrief(res.intel);
    requestAnimationFrame(() => briefRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    return res.intel;
  }

  async function doPublish(c: ResearchCandidate) {
    setPublishBusy(c.slug);
    const intel = brief && briefSlug === c.slug ? brief : await loadBrief(c.slug);
    if (!intel) { setPublishBusy(null); return; }
    const prompt = buildArenaPublishPrompt(intel);
    const res = await publishResearch(c.slug);
    setPublishPanel({
      slug: c.slug, prompt, recorded: res.ok,
      note: res.ok ? "" : `${explainResearchFailure(res.reason)} The Arena prompt below still works — it just was not recorded.`,
    });
    if (res.ok && res.publish) setPublishes((prev) => [res.publish, ...prev.filter((p) => p.id !== res.publish.id)]);
    setPublishBusy(null);
    requestAnimationFrame(() => briefRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function openBuilder(c: ResearchCandidate) {
    setPublishBusy(c.slug);
    const intel = brief && briefSlug === c.slug ? brief : await loadBrief(c.slug);
    setPublishBusy(null);
    if (!intel) return;
    navigate(`/builder?intel=${encodeURIComponent(intel.markdown || "")}`);
  }

  async function submitResearch(ev: React.FormEvent) {
    ev.preventDefault();
    if (reqBusy) return;
    setReqBusy(true); setReqResult(null);
    const spec: ResearchBatchSpec = mode === "batch"
      ? { area: area.trim(), radiusMiles, count, trade: trade.trim() || undefined, notes: notes.trim() || undefined }
      : { area: "", radiusMiles, count, business: business.trim(), trade: trade.trim() || undefined, notes: notes.trim() || undefined };
    const input = mode === "batch"
      ? { area: spec.area, radiusMiles: spec.radiusMiles, count: spec.count, trade: spec.trade, notes: spec.notes }
      : { business: spec.business, city: city.trim() || undefined, trade: spec.trade, notes: spec.notes };
    const res = await requestResearch(input);
    setReqBusy(false);
    const prompt = buildArenaResearchPrompt(spec);
    if (res.ok) {
      setReqResult({
        ok: true,
        text: res.url
          ? `Filed as research queue issue — the factory picks it up from there. You can also paste the Arena prompt below into a session to run it right now.`
          : "Recorded. The factory will see it on its next run.",
        issueUrl: res.url || null, prompt,
      });
    } else {
      setReqResult({
        ok: false,
        text: `${explainResearchFailure(res.reason)} Your request was still recorded (see Mine), and the Arena prompt below runs the same batch immediately.`,
        prompt,
      });
    }
    void loadMine(identity);
  }

  async function doCopy(label: string, text: string) {
    const ok = await copyText(text);
    setCopied(ok ? label : null);
    if (!ok) setCopied(null);
    if (ok) setTimeout(() => setCopied((c) => (c === label ? null : c)), 2500);
  }

  function lockKey() {
    setSalesKey("");
    setIdentity(null); setGate("locked"); setKeyInput(""); setKeyError("");
  }

  /* ── locked gate ─────────────────────────────────────────────── */
  if (gate !== "open") {
    return (
      <div className="min-h-screen bg-paper pb-24 pt-28 md:pt-36">
        <div className="mx-auto max-w-3xl px-5 md:px-8">
          <p className="mlabel ember flex items-center gap-2"><KeyRound size={12} /> Sales Console — key required</p>
          <h1 className="font-display mt-3 text-4xl font-extrabold tracking-tight md:text-5xl">
            Turn in your sales key.<br /><span className="text-ember">The console opens.</span>
          </h1>
          <p className="mt-4 max-w-2xl leading-relaxed text-muted">
            Every Jobs application mints a private sales key (<code className="font-mono text-ink">FM-APP-…</code>).
            Turn it in here and the console opens: the research pool, batch research requests, and
            publishing packets to Arena AI to start building.
          </p>

          <ol className="mt-8 grid gap-3 text-sm sm:grid-cols-3">
            {[
              ["1 · Apply (Jobs)", "Fill out the application. Your key is minted the moment you submit."],
              ["2 · Turn in the key", "Paste it below — or arrive from your intake link and it is carried for you."],
              ["3 · Work the console", "Research an area, get verified packets, publish one to Arena and build."],
            ].map(([t, d]) => (
              <li key={t} className="fm-card p-4">
                <p className="font-display font-bold">{t}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{d}</p>
              </li>
            ))}
          </ol>

          <form className="fm-card mt-8 p-6" onSubmit={(ev) => { ev.preventDefault(); void tryKey(keyInput); }}>
            <label className="text-sm font-semibold" htmlFor="sales-key">
              Your sales key
              <input
                id="sales-key" className="fm-input mt-2 font-mono uppercase" value={keyInput}
                onChange={(e) => { setKeyInput(e.target.value); setKeyError(""); }}
                placeholder="FM-APP-…" autoComplete="off" spellCheck={false} maxLength={64}
              />
            </label>
            {gate === "checking" && <p className="mt-3 flex items-center gap-2 text-xs text-muted"><Loader2 size={13} className="animate-spin" /> Checking for a saved key or rep session…</p>}
            {keyError && <p role="alert" className="mt-3 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-900">{keyError}</p>}
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="submit" disabled={keyBusy || !normalizeCode(keyInput)} className="btn-ember disabled:opacity-50">
                {keyBusy ? <><Loader2 size={15} className="animate-spin" /> Verifying…</> : <><KeyRound size={15} /> Open the console</>}
              </button>
              <Link to="/careers" className="btn-ghost">Get a key — apply on Jobs <ArrowRight size={14} /></Link>
              <Link to="/training" className="btn-ghost">Rep sign-in <ArrowRight size={14} /></Link>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Already have a rep account? Signing in at Training opens the same console with your full queue attached.
              The key is verified against your application on the server — it is not a password, so keep it private.
            </p>
          </form>
        </div>
      </div>
    );
  }

  const briefData = brief ? intelToBrief(brief) : null;
  const sourceLabel = status?.source === "bundled"
    ? `Bundled research snapshot · ${feed?.count ?? status.bundled?.count ?? 0} packets${status.bundled?.generated ? ` · generated ${status.bundled.generated}` : ""}`
    : status?.source === "portal"
      ? `Live research portal · ${feed?.count ?? 0} packets`
      : "Research packets";

  return (
    <div className="min-h-screen bg-paper pb-24 pt-28 md:pt-36">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="mlabel ember flex items-center gap-2"><Lock size={12} /> Sales Console</p>
            <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">
              Welcome in, {identity?.name.split(" ")[0]}.
            </h1>
            <p className="mt-1 text-sm text-muted">
              {identity?.via === "sales-key" ? <>Opened with sales key <code className="font-mono text-ink">{identity.detail}</code></> : identity?.detail}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <Link to="/queue" className="btn-ghost !py-2 !text-xs"><FileText size={12} /> My queue</Link>
            <Link to="/builder" className="btn-ghost !py-2 !text-xs"><Hammer size={12} /> Build Studio</Link>
            <Link to="/training" className="btn-ghost !py-2 !text-xs">Training <ArrowRight size={12} /></Link>
            <Link to="/commissions" className="btn-ghost !py-2 !text-xs">Commissions</Link>
            {identity?.via === "sales-key" && (
              <button type="button" onClick={lockKey} className="btn-ghost !py-2 !text-xs"><Lock size={12} /> Lock key</button>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Sales console">
          {([["pool", "Research pool"], ["research", "Research — new batch"], ["mine", "Mine — builds & history"]] as [Tab, string][]).map(([id, label]) => (
            <button
              key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              className={cn("rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                tab === id ? "border-ember bg-ember text-white" : "border-line bg-white text-ink hover:border-ember/60")}
            >{label}</button>
          ))}
        </div>

        {tab === "pool" && (
          <section className="mt-6" aria-label="Research pool">
            <div className="fm-card flex flex-wrap items-center justify-between gap-3 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck size={15} className="text-ember" /> {sourceLabel}</p>
              <button type="button" onClick={() => void loadFeed(true)} disabled={feedBusy} className="btn-ghost !py-1.5 !text-xs">
                {feedBusy ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />} Refresh packets
              </button>
            </div>
            {feedError && (
              <p role="alert" className="mt-4 rounded-xl border border-amber-400/60 bg-amber-50 p-4 text-sm text-amber-950">
                {feedError} If you just filed a batch in the Research tab, its packets appear here after the next factory run — hit Refresh.
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-3">
              <label className="relative min-w-[220px] flex-1">
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input className="fm-input !pl-9" placeholder="Search business, trade, or town…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search research pool" />
              </label>
              <select className="fm-input !w-auto" value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} aria-label="Filter by town">
                <option value="">All towns</option>
                {cities.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <span className="self-center text-xs text-muted">{visible.length} shown</span>
            </div>

            {feedBusy && !feed && <p className="mt-8 flex items-center gap-2 text-muted"><Loader2 size={16} className="animate-spin" /> Loading packets…</p>}
            {feed && visible.length === 0 && (
              <p className="fm-card mt-6 p-6 text-sm text-muted">No packets match. Clear the search — or file a batch in the Research tab and the next factory run adds them here.</p>
            )}

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((c) => {
                const published = publishedBySlug.get(c.slug);
                return (
                  <article key={c.slug} className="fm-card flex flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-lg font-bold leading-tight">{c.name}</h3>
                      {published
                        ? <span className="shrink-0 rounded-full bg-go/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-go">Sent to build</span>
                        : <span className="shrink-0 rounded-full bg-ember/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-ember">Packet ready</span>}
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted"><MapPin size={11} /> {[c.city, c.state].filter(Boolean).join(", ")}{c.founded_year ? ` · est. ${c.founded_year}` : ""}</p>
                    <p className="mt-2 line-clamp-2 text-sm text-muted">{c.category}</p>
                    <p className="mt-2 text-sm">{c.phone ? <a className="inline-flex items-center gap-1 font-semibold hover:text-ember" href={`tel:${c.phone.replace(/[^0-9+]/g, "")}`}><Phone size={12} /> {c.phone}</a> : <span className="text-muted">Phone not listed</span>}</p>
                    <div className="mt-auto pt-4">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => void loadBrief(c.slug)} className="btn-ghost !py-1.5 !text-xs"><FileText size={12} /> Brief</button>
                        <button type="button" disabled={publishBusy === c.slug} onClick={() => void doPublish(c)} className="btn-ember !py-1.5 !text-xs disabled:opacity-50">
                          {publishBusy === c.slug ? <Loader2 size={12} className="animate-spin" /> : <Rocket size={12} />} Publish to Arena
                        </button>
                        <button type="button" disabled={publishBusy === c.slug} onClick={() => void openBuilder(c)} className="btn-ghost !py-1.5 !text-xs disabled:opacity-50"><Hammer size={12} /> Builder</button>
                      </div>
                      {published?.publishedAt && <p className="mt-2 text-[11px] text-muted">Published {new Date(published.publishedAt).toLocaleDateString()} by {published.publishedBy || "you"}</p>}
                    </div>
                  </article>
                );
              })}
            </div>

            {(briefSlug || publishPanel) && (
              <div ref={briefRef} className="mt-8 space-y-6">
                {publishPanel && (
                  <section className="rounded-2xl bg-ink p-6 text-white" aria-label="Publish to Arena">
                    <p className="mlabel on-dark flex items-center gap-2"><Rocket size={12} /> Publish — Arena AI build prompt</p>
                    <h2 className="font-display mt-2 text-xl font-bold">Paste this into Arena AI to start the build</h2>
                    <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/75">
                      Publishing hands the verified packet to an Arena session working in this repo. The agent builds the
                      website from the packet's own facts — nothing invented — and reports the files it created.
                      {publishPanel.recorded ? " This publish is recorded in your history (Mine tab)." : ""}
                    </p>
                    {publishPanel.note && <p className="mt-3 rounded-xl border border-amber-300/40 bg-amber-300/10 p-3 text-xs text-amber-100">{publishPanel.note}</p>}
                    <textarea readOnly value={publishPanel.prompt} rows={12} className="mt-4 w-full rounded-xl border border-white/15 bg-white/5 p-4 font-mono text-[11px] leading-relaxed text-white/90" aria-label="Arena AI build prompt" />
                    <div className="mt-4 flex flex-wrap gap-2 text-xs">
                      <button type="button" onClick={() => void doCopy("publish", publishPanel.prompt)} className="btn-ember !py-2 !text-xs">
                        {copied === "publish" ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy Arena prompt</>}
                      </button>
                      {brief?.markdown && (
                        <button type="button" onClick={() => downloadText(`${publishPanel.slug}.md`, brief.markdown)} className="btn-ghost on-dark !py-2 !text-xs"><Download size={12} /> Download packet (.md)</button>
                      )}
                      <button type="button" onClick={() => { setPublishPanel(null); }} className="btn-ghost on-dark !py-2 !text-xs">Close</button>
                    </div>
                  </section>
                )}

                <section className="fm-card p-6" aria-label="Research brief">
                  <p className="mlabel ember flex items-center gap-2"><FileText size={12} /> Research brief</p>
                  {briefBusy && <p className="mt-4 flex items-center gap-2 text-sm text-muted"><Loader2 size={14} className="animate-spin" /> Loading packet…</p>}
                  {briefError && <p role="alert" className="mt-4 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-900">{briefError}</p>}
                  {brief && briefData && (
                    <>
                      <h2 className="font-display mt-2 text-2xl font-bold">{briefData.businessName}</h2>
                      <p className="mt-1 text-sm text-muted">{[briefData.city, briefData.state].filter(Boolean).join(", ")} · {briefData.category}{briefData.founded ? ` · founded ${briefData.founded}` : ""}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {briefData.verified.map((v) => (
                          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-go/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest text-go"><BadgeCheck size={11} /> {v} — verified</span>
                        ))}
                      </div>
                      <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                        {briefData.phone && <div className="flex justify-between rounded-lg bg-paper-2/70 px-3 py-2"><dt className="font-mono text-[10px] uppercase tracking-widest text-muted">Phone</dt><dd className="font-semibold"><a href={`tel:${briefData.phone.replace(/[^0-9+]/g, "")}`}>{briefData.phone}</a></dd></div>}
                        {briefData.email && <div className="flex justify-between rounded-lg bg-paper-2/70 px-3 py-2"><dt className="font-mono text-[10px] uppercase tracking-widest text-muted">Email</dt><dd className="font-semibold">{briefData.email}</dd></div>}
                        {briefData.address && <div className="flex justify-between rounded-lg bg-paper-2/70 px-3 py-2"><dt className="font-mono text-[10px] uppercase tracking-widest text-muted">Address</dt><dd className="text-right font-semibold">{briefData.address}</dd></div>}
                      </dl>
                      {briefData.pitch && (
                        <div className="mt-5"><h3 className="font-display font-bold">Why they deserve a website</h3><div className="mt-1 text-sm"><Markdown source={briefData.pitch} /></div></div>
                      )}
                      {briefData.pagePlan && (
                        <div className="mt-5"><h3 className="font-display font-bold">Suggested site plan</h3><div className="mt-1 text-sm"><Markdown source={briefData.pagePlan} /></div></div>
                      )}
                      <details className="mt-5">
                        <summary className="cursor-pointer text-sm font-semibold text-ember">Evidence &amp; web-presence audit</summary>
                        {briefData.webAudit && <div className="mt-3 text-sm"><Markdown source={briefData.webAudit} /></div>}
                        {briefData.evidence && <div className="mt-3 text-sm"><Markdown source={briefData.evidence} /></div>}
                      </details>
                    </>
                  )}
                  {!briefBusy && !brief && !briefError && <p className="mt-3 text-sm text-muted">Pick “Brief” on any packet above.</p>}
                </section>
              </div>
            )}
          </section>
        )}

        {tab === "research" && (
          <section className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]" aria-label="Request research">
            <form className="fm-card p-6" onSubmit={submitResearch}>
              <p className="mlabel ember">Research — tell the AI where to look</p>
              <h2 className="font-display mt-2 text-2xl font-bold">New research batch</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Give an area, a radius in miles, and how many businesses you want. The factory verifies every one against
                the same three fixed criteria — privately owned, 5+ years in business, no strong web presence — with dated
                sources, and hands back however many genuinely pass as packets. Misses are logged, never padded.
              </p>
              <div className="mt-4 flex gap-2" role="radiogroup" aria-label="Request type">
                {([["batch", "Area + radius + count"], ["single", "One business"]] as const).map(([id, label]) => (
                  <button key={id} type="button" role="radio" aria-checked={mode === id} onClick={() => setMode(id)}
                    className={cn("rounded-full border px-3.5 py-1.5 text-xs font-semibold",
                      mode === id ? "border-ember bg-ember text-white" : "border-line bg-white hover:border-ember/60")}>{label}</button>
                ))}
              </div>

              {mode === "batch" ? (
                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  <label className="text-sm font-semibold sm:col-span-1">Area
                    <input className="fm-input mt-1" value={area} onChange={(e) => setArea(e.target.value)} placeholder="Abbeville, LA or 70510" required maxLength={120} />
                  </label>
                  <label className="text-sm font-semibold">Radius
                    <select className="fm-input mt-1" value={radiusMiles} onChange={(e) => setRadiusMiles(Number(e.target.value))}>
                      {RADIUS_OPTIONS.map((r) => <option key={r} value={r}>{r} miles</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-semibold">How many businesses?
                    <input className="fm-input mt-1" type="number" min={1} max={25} step={1} value={count}
                      onChange={(e) => setCount(Math.min(25, Math.max(1, Number(e.target.value) || 15)))} />
                    <span className="mt-1 block text-[11px] font-normal text-muted">Usual ask: 10–15 accepted packets.</span>
                  </label>
                </div>
              ) : (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-semibold">Business name
                    <input className="fm-input mt-1" value={business} onChange={(e) => setBusiness(e.target.value)} placeholder="Guidry's HVAC" required maxLength={120} />
                  </label>
                  <label className="text-sm font-semibold">City / state
                    <input className="fm-input mt-1" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Abbeville, LA" maxLength={120} />
                  </label>
                </div>
              )}

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold">Trade / category <span className="font-normal text-muted">(optional)</span>
                  <input className="fm-input mt-1" value={trade} onChange={(e) => setTrade(e.target.value)} placeholder="HVAC contractor, auto repair…" maxLength={120} />
                </label>
                <label className="text-sm font-semibold">Notes for the researcher <span className="font-normal text-muted">(optional)</span>
                  <input className="fm-input mt-1" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Owner mentioned wanting a site; no website on the truck…" maxLength={300} />
                </label>
              </div>

              <ul className="mt-4 space-y-1 text-xs text-muted">
                {RESEARCH_CRITERIA.map((c) => (
                  <li key={c} className="flex items-center gap-2"><BadgeCheck size={12} className="text-go" /> Fixed criterion: <strong className="text-ink">{c}</strong></li>
                ))}
              </ul>

              <button type="submit" disabled={reqBusy} className="btn-ember mt-6 disabled:opacity-50">
                {reqBusy ? <><Loader2 size={15} className="animate-spin" /> Sending…</> : <><Rocket size={15} /> Send to research</>}
              </button>
            </form>

            <aside className="space-y-4">
              <div className="fm-card p-5">
                <h3 className="font-display font-bold">How this reaches the AI</h3>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
                  <li>Your batch files as a <code className="font-mono text-ink">research-queue</code> issue the factory works from.</li>
                  <li>Or paste the generated prompt straight into an Arena AI session to run it now.</li>
                  <li>Verified packets land back in the Research pool — refresh there to see them.</li>
                </ol>
                <p className="mt-3 text-xs text-muted">
                  {status?.requests?.configured
                    ? "GitHub queue is connected on this server — requests file themselves, no GitHub account needed."
                    : "GitHub queue is not connected on this server — requests are recorded here, and the Arena prompt runs the batch immediately."}
                </p>
              </div>
              {reqResult && (
                <div className="fm-card p-5" role="status">
                  <p className="text-sm leading-relaxed">{reqResult.text}</p>
                  {reqResult.issueUrl && <a href={reqResult.issueUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-ember hover:underline">View the queue issue <ExternalLink size={12} /></a>}
                  <textarea readOnly value={reqResult.prompt} rows={10} className="mt-3 w-full rounded-xl border border-line bg-paper-2/60 p-3 font-mono text-[11px] leading-relaxed" aria-label="Arena research prompt" />
                  <button type="button" onClick={() => void doCopy("research", reqResult.prompt)} className="btn-ember mt-3 !py-2 !text-xs">
                    {copied === "research" ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy Arena research prompt</>}
                  </button>
                </div>
              )}
            </aside>
          </section>
        )}

        {tab === "mine" && (
          <section className="mt-6 grid gap-6 lg:grid-cols-2" aria-label="My builds and history">
            <div className="fm-card p-6">
              <h2 className="font-display text-xl font-bold">Websites &amp; queue</h2>
              {identity?.via === "sales-key" ? (
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Your key opened the console, research pool, and publishing. Your personal call queue and commissions live
                  behind the rep sign-in — <Link to="/training" className="font-semibold text-ember underline">sign in at Training</Link> and
                  the same console picks your account up automatically.
                </p>
              ) : targets === null ? (
                <p className="mt-2 flex items-center gap-2 text-sm text-muted"><Loader2 size={14} className="animate-spin" /> Loading your queue…</p>
              ) : targets.length === 0 ? (
                <p className="mt-2 text-sm text-muted">Nothing in your queue yet. Publish a packet to Arena, then open the <Link to="/queue" className="font-semibold text-ember underline">Queue</Link> to work it.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {targets.slice(0, 12).map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 rounded-xl bg-paper-2/70 px-3 py-2 text-sm">
                      <span className="min-w-0"><strong className="block truncate">{t.businessName}</strong><span className="text-xs text-muted">{t.city} · {t.status}</span></span>
                      {t.specSiteUrl && <a href={t.specSiteUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 font-semibold text-ember hover:underline">Preview <ExternalLink size={11} className="inline" /></a>}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <Link to="/queue" className="btn-ghost !py-2 !text-xs">Open Queue</Link>
                <Link to="/commissions" className="btn-ghost !py-2 !text-xs">Commissions</Link>
                <Link to="/builder" className="btn-ghost !py-2 !text-xs">Build Studio</Link>
              </div>
            </div>

            <div className="space-y-6">
              <div className="fm-card p-6">
                <h2 className="font-display text-xl font-bold">Published to build</h2>
                {publishes.length === 0 ? <p className="mt-2 text-sm text-muted">Nothing published yet — hit “Publish to Arena” on any packet in the pool.</p> : (
                  <ul className="mt-3 space-y-2 text-sm">
                    {publishes.slice(0, 10).map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl bg-paper-2/70 px-3 py-2">
                        <span><strong>{p.name}</strong> <span className="font-mono text-[11px] text-muted">({p.slug})</span></span>
                        <span className="shrink-0 text-xs text-muted">{p.publishedAt ? new Date(p.publishedAt).toLocaleDateString() : ""}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="fm-card p-6">
                <h2 className="font-display text-xl font-bold">My research requests</h2>
                {requests.length === 0 ? <p className="mt-2 text-sm text-muted">No requests yet. The Research tab files your first batch.</p> : (
                  <ul className="mt-3 space-y-2 text-sm">
                    {requests.slice(0, 10).map((r) => (
                      <li key={r.id} className="rounded-xl bg-paper-2/70 px-3 py-2">
                        <strong>{r.business}</strong>
                        <span className="block text-xs text-muted">
                          {r.filed ? <>Filed{r.issueNumber ? <> · <a className="text-ember hover:underline" href={r.issue || undefined} target="_blank" rel="noopener noreferrer">issue #{r.issueNumber}</a></> : ""}</> : <>Recorded, not filed yet{r.failure ? ` (${r.failure})` : ""}</>}
                          {r.requestedAt ? ` · ${new Date(r.requestedAt).toLocaleDateString()}` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
