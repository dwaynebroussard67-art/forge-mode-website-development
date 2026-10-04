import {
  ArrowLeft, ArrowRight, BookOpen, Check, Hammer, Loader2, Maximize2, Minimize2,
  RefreshCw, Search, ShieldCheck, Sparkles, X, Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { priceFor } from "../config/site";
import { groupList, type ResolvedGroup } from "../data/templateGroups";
import {
  EMPTY_ANSWERS, GOALS, QUESTIONS, VIBES, loadIntake, markIntakeSeen, previewNameFor,
  resolveIntake, saveIntake, type GoalId, type IntakeAnswers, type VibeId,
} from "../lib/intake";
import { buildPreviewHtml } from "../lib/preview";
import type { Theme } from "../lib/types";
import { cn } from "../utils/cn";

/* ── Five questions, then a website ───────────────────────────────────
 * This is the first thing a visitor meets: five questions with sensible
 * defaults, so a customer can answer by tapping, and by the end they are
 * looking at their own site — rendered live, in this panel, before they
 * have talked to anybody.
 *
 * No AI runs here. The questions are the model: business type picks the
 * book, the goal picks the conversion pattern, the vibe picks the
 * palette and the layout, their own words become the headline, and the
 * page count sets the price. A model (when one is online) only rewrites
 * the supporting copy afterwards, in the Builder, over the same answers.
 *
 * Every answer survives a reload and travels into the Builder via
 * localStorage, so nobody answers these twice.                      */

interface Props {
  open: boolean;
  onClose: () => void;
  /** full-page mode (the /start route) hides the "close" affordance */
  standalone?: boolean;
}

type Step = 0 | 1 | 2 | 3 | 4 | 5; // 5 = the result

export default function IntakeQuiz({ open, onClose, standalone = false }: Props) {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>(0);
  const [a, setA] = useState<IntakeAnswers>(() => loadIntake() ?? EMPTY_ANSWERS);
  const [picked, setPicked] = useState<Theme | null>(null);
  const [full, setFull] = useState(false);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  const groups = useMemo(() => groupList(), []);

  const result = useMemo(() => resolveIntake(a), [a]);
  const theme = picked ?? result.theme;

  const srcDoc = useMemo(
    () => buildPreviewHtml(theme, { name: previewNameFor(a, theme), pages: a.pages, brief: result.brief }),
    [theme, a, result.brief],
  );

  useEffect(() => {
    if (!open) return;
    markIntakeSeen();
    if (step === 1) window.setTimeout(() => nameRef.current?.focus(), 120);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (full) setFull(false);
        else if (standalone) navigate("/templates");
        else onClose();
      }
      if (e.key === "Enter" && step < 5 && !(e.target as HTMLElement)?.dataset?.multiline) next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, step, full, standalone]);

  if (!open) return null;

  function set<K extends keyof IntakeAnswers>(key: K, value: IntakeAnswers[K]) {
    setA((prev) => ({ ...prev, [key]: value }));
    if (key !== "pages") setPicked(null);
  }

  function next() {
    if (step < 5) setStep((s) => Math.min(5, s + 1) as Step);
  }
  function back() {
    if (step === 0) return;
    setStep((s) => Math.max(0, s - 1) as Step);
  }
  function finish() {
    saveIntake(a);
    markIntakeSeen();
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      setStep(5);
    }, 260);
  }
  function restart() {
    setPicked(null);
    setStep(0);
  }

  /* step 5 is the result screen; clamp so the question copy is always defined */
  const q = QUESTIONS[Math.min(step, 4)];

  const filteredGroups: ResolvedGroup[] = search.trim()
    ? groups.filter((g) => `${g.id} ${g.spine} ${g.templates.map((t) => t.name).join(" ")}`.toLowerCase().includes(search.trim().toLowerCase()))
    : groups;

  const builderHref = `/builder?template=${theme.id}&pages=${a.pages}&sample=${encodeURIComponent(previewNameFor(a, theme))}&intake=1`;

  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-ink">
      {/* ── progress ── */}
      <header className="flex items-center gap-3 border-b border-line-dark px-4 py-3 text-white md:px-6">
        <span className="flex items-center gap-2 font-display text-sm font-bold">
          <span className="grid h-7 w-7 place-items-center rounded-lg border border-line-dark bg-ink-3 text-ember">F</span>
          FORGE<span className="text-ember">MODE</span>
        </span>
        <div className="ml-2 hidden items-center gap-1.5 sm:flex">
          {QUESTIONS.map((q, i) => (
            <button
              key={q.key}
              onClick={() => setStep(i as Step)}
              title={q.title}
              className={cn(
                "h-1.5 rounded-full transition-all",
                i < step ? "w-8 bg-ember" : i === step ? "w-12 bg-white" : "w-8 bg-white/20 hover:bg-white/40",
              )}
            />
          ))}
        </div>
        <span className="font-mono text-[10px] uppercase tracking-widest text-white/50">
          {step < 5 ? `Question ${step + 1} of 5` : "Your site"}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-line-dark px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-white/60 sm:flex">
            <ShieldCheck size={11} /> No AI needed
          </span>
          <button
            onClick={standalone ? () => navigate("/templates") : onClose}
            className="flex items-center gap-1.5 rounded-full border border-line-dark px-3 py-1.5 font-display text-xs font-semibold text-white/75 hover:border-ember hover:text-ember"
          >
            <X size={13} /> {standalone ? "Browse instead" : "Later"}
          </button>
        </div>
      </header>

      {/* ── body ── */}
      <div className={cn("min-h-0 flex-1 overflow-y-auto", full && "overflow-hidden")}>
        {step < 5 ? (
          <div className="mx-auto w-full max-w-4xl px-5 py-8 md:py-12">
            <p className="mlabel ember flex items-center gap-2">
              <Sparkles size={12} /> Question {step + 1} of 5
            </p>
            <h2 className="font-display mt-3 text-3xl font-extrabold leading-tight tracking-tight text-white md:text-4xl">
              {q.title}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-white/70 md:text-base">{q.help}</p>

            {/* ── 1. what kind of business ── */}
            {step === 0 && (
              <div className="mt-7">
                <label className="relative block max-w-md">
                  <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Type it: barber, breeder, boil house, boutique…"
                    className="w-full rounded-full border border-line-dark bg-ink-2 py-3 pl-10 pr-4 text-sm text-white placeholder:text-white/35 focus:border-ember focus:outline-none"
                  />
                </label>

                <button
                  onClick={() => set("kind", "")}
                  className={cn(
                    "mt-4 flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                    a.kind === "" ? "border-ember bg-ember/10" : "border-line-dark hover:border-ember/60",
                  )}
                >
                  <span className={cn("grid h-8 w-8 place-items-center rounded-lg", a.kind === "" ? "bg-ember text-white" : "bg-ink-3 text-white/60")}>
                    {a.kind === "" ? <Check size={15} /> : <Zap size={15} />}
                  </span>
                  <span>
                    <span className="block font-display text-sm font-bold text-white">Not sure yet — you pick</span>
                    <span className="block text-xs text-white/60">We'll rank every template against your other four answers.</span>
                  </span>
                </button>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredGroups.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => set("kind", g.id)}
                      className={cn(
                        "group overflow-hidden rounded-xl border text-left transition-colors",
                        a.kind === g.id ? "border-ember" : "border-line-dark hover:border-ember/60",
                      )}
                    >
                      <span className="flex items-center gap-3 p-3">
                        <img src={g.cover} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                        <span className="min-w-0">
                          <span className="block truncate font-display text-sm font-bold text-white">{g.id}</span>
                          <span className="block truncate text-[11px] text-white/55">{g.spine}</span>
                        </span>
                        <span className="ml-auto shrink-0 font-mono text-[10px] text-white/40">{g.count}</span>
                      </span>
                    </button>
                  ))}
                </div>
                {filteredGroups.length === 0 && (
                  <p className="mt-6 rounded-xl border border-line-dark p-5 text-sm text-white/70">
                    No category called “{search}” yet. Leave it on <strong>Not sure yet</strong> and we'll rank
                    everything against your answers — or tell us the business and we'll build the category.
                  </p>
                )}
              </div>
            )}

            {/* ── 2. the name ── */}
            {step === 1 && (
              <div className="mt-7 max-w-xl">
                <input
                  ref={nameRef}
                  value={a.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="Dugas' Meat Market"
                  className="w-full rounded-2xl border border-line-dark bg-ink-2 px-5 py-4 font-display text-2xl font-bold text-white placeholder:text-white/25 focus:border-ember focus:outline-none"
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => set("name", "")} className="btn-ghost on-dark !py-2 !text-xs">
                    Use a placeholder for now
                  </button>
                  <span className="self-center text-xs text-white/50">
                    Blank is fine — the preview shows a sample business until you decide.
                  </span>
                </div>
              </div>
            )}

            {/* ── 3. the job to be done ── */}
            {step === 2 && (
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                {GOALS.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => set("goal", g.id as GoalId)}
                    className={cn(
                      "rounded-xl border p-4 text-left transition-colors",
                      a.goal === g.id ? "border-ember bg-ember/10" : "border-line-dark hover:border-ember/60",
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <span className={cn("grid h-6 w-6 place-items-center rounded-full", a.goal === g.id ? "bg-ember text-white" : "bg-ink-3 text-white/50")}>
                        {a.goal === g.id ? <Check size={13} /> : <ArrowRight size={12} />}
                      </span>
                      <span className="font-display text-base font-bold text-white">{g.label}</span>
                    </span>
                    <span className="mt-2 block text-xs leading-relaxed text-white/60">{g.hint}</span>
                  </button>
                ))}
              </div>
            )}

            {/* ── 4. the feel ── */}
            {step === 3 && (
              <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {VIBES.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => set("vibe", v.id as VibeId)}
                    className={cn(
                      "rounded-xl border p-4 text-left transition-colors",
                      a.vibe === v.id ? "border-ember bg-ember/10" : "border-line-dark hover:border-ember/60",
                    )}
                  >
                    <span className="flex gap-1.5">
                      {v.swatches.map((c) => (
                        <span key={c} className="h-5 w-5 rounded-full border border-white/15" style={{ background: c }} />
                      ))}
                    </span>
                    <span className="mt-3 block font-display text-base font-bold text-white">{v.label}</span>
                    <span className="mt-1 block text-xs text-white/60">{v.hint}</span>
                  </button>
                ))}
              </div>
            )}

            {/* ── 5. their own words + size ── */}
            {step === 4 && (
              <div className="mt-7 max-w-2xl space-y-6">
                <textarea
                  data-multiline="1"
                  value={a.words}
                  onChange={(e) => set("words", e.target.value)}
                  rows={3}
                  placeholder="Example: Three generations on the same block — and the gumbo's better than ever."
                  className="w-full rounded-2xl border border-line-dark bg-ink-2 px-5 py-4 text-base text-white placeholder:text-white/30 focus:border-ember focus:outline-none"
                />
                <div>
                  <div className="flex items-center justify-between">
                    <span className="mlabel on-dark">How big should it be?</span>
                    <span className="font-display text-sm font-bold text-ember">
                      {a.pages} page{a.pages > 1 ? "s" : ""} · ${priceFor(a.pages)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={a.pages}
                    onChange={(e) => set("pages", Number(e.target.value))}
                    className="mt-3 w-full"
                  />
                  <div className="mt-1 flex justify-between font-mono text-[10px] text-white/40">
                    <span>1 — one long page</span><span>5</span><span>10 — full site</span>
                  </div>
                </div>
                <p className="text-xs text-white/50">
                  Every size renders instantly. Start at one page and add pages later without losing a word.
                </p>
              </div>
            )}
          </div>
        ) : (
          /* ── the build: their answers, already a website ── */
          <div className={cn("mx-auto w-full", full ? "max-w-none p-0" : "max-w-[1500px] px-4 py-6 md:px-6")}>
            <div className={cn("grid gap-5", full ? "" : "lg:grid-cols-[380px_1fr]")}>
              {!full && (<aside>
                <p className="mlabel ember flex items-center gap-2">
                  <Check size={12} /> Five answers, one site
                </p>
                <h2 className="font-display mt-3 text-3xl font-extrabold leading-tight text-white">
                  {previewNameFor(a, theme)} is up.
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-white/70">
                  That's <strong className="text-white">{theme.name}</strong> from the {theme.industry} book — chosen
                  because {result.reason}.
                </p>

                <div className="mt-5 rounded-xl border border-line-dark p-4 text-sm text-white/80">
                  <p className="mlabel on-dark">Your answers</p>
                  <dl className="mt-2 space-y-1 text-xs">
                    <div className="flex justify-between gap-3"><dt className="text-white/50">Business</dt><dd className="truncate text-right">{a.name || "Sample business"}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-white/50">Category</dt><dd className="truncate text-right">{a.kind || "Best match"}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-white/50">Goal</dt><dd className="text-right">{GOALS.find((g) => g.id === a.goal)?.label}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-white/50">Feel</dt><dd className="text-right">{VIBES.find((v) => v.id === a.vibe)?.label}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-white/50">Size</dt><dd className="text-right">{a.pages} page{a.pages > 1 ? "s" : ""} · ${priceFor(a.pages)}</dd></div>
                  </dl>
                </div>

                {result.alternates.length > 0 && (
                  <div className="mt-5">
                    <p className="mlabel on-dark">Other looks in this book</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {result.alternates.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => setPicked(t.id === theme.id ? null : t)}
                          className={cn(
                            "rounded-full border px-3 py-1.5 font-display text-xs font-semibold transition-colors",
                            t.id === theme.id ? "border-ember bg-ember text-white" : "border-line-dark text-white/70 hover:border-ember hover:text-ember",
                          )}
                        >
                          {t.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-6 space-y-2">
                  <Link to={builderHref} className="btn-ember w-full justify-center">
                    <Hammer size={15} /> Make it mine
                  </Link>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to={`/templates?group=${encodeURIComponent(theme.industry)}&t=${theme.id}&pages=${a.pages}`}
                      className="btn-ghost on-dark justify-center !py-2 !text-xs"
                    >
                      <BookOpen size={13} /> Flip the book
                    </Link>
                    <button onClick={restart} className="btn-ghost on-dark justify-center !py-2 !text-xs">
                      <RefreshCw size={13} /> Start over
                    </button>
                  </div>
                </div>

                <p className="mt-4 rounded-xl border border-line-dark p-3 text-[11px] leading-relaxed text-white/55">
                  Built with zero AI: the catalog, the copy engine and the renderer are deterministic, so this
                  exact site comes out of these exact five answers every time — offline, instantly, free. When a
                  local model is available the Builder can rewrite the wording; it never changes your structure,
                  your price or your template.
                </p>
              </aside>)}

              <section className="overflow-hidden rounded-xl border border-line-dark bg-paper">
                  <div className="flex items-center gap-2 border-b border-line bg-paper-2 px-3 py-2">
                    <span className="flex gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-ember/70" />
                      <span className="h-2.5 w-2.5 rounded-full bg-muted/30" />
                      <span className="h-2.5 w-2.5 rounded-full bg-muted/30" />
                    </span>
                    <span className="mx-auto max-w-[60%] truncate rounded-full bg-white px-3 py-1 font-mono text-[10px] text-muted">
                      {previewNameFor(a, theme).toLowerCase().replace(/[^a-z0-9]+/g, "")}.com
                    </span>
                    <button onClick={() => setFull(true)} className="text-muted hover:text-ember" title="Full screen">
                      <Maximize2 size={13} />
                    </button>
                  </div>
                <iframe
                  key={`${theme.id}-${a.pages}-${a.name}-${a.words}`}
                  title="Your site"
                  srcDoc={srcDoc}
                  className={cn("w-full border-0 bg-white", full ? "h-[calc(100vh-210px)]" : "h-[68vh] min-h-[440px]")}
                />
              </section>
            </div>
          </div>
        )}
      </div>

      {/* ── footer controls ── */}
      <footer className="flex flex-wrap items-center gap-3 border-t border-line-dark px-4 py-3 text-white md:px-6">
        {step < 5 ? (
          <>
            <button
              onClick={back}
              disabled={step === 0}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-4 py-2 font-display text-xs font-semibold",
                step === 0 ? "cursor-not-allowed border-line-dark text-white/25" : "border-line-dark text-white/80 hover:border-ember hover:text-ember",
              )}
            >
              <ArrowLeft size={13} /> Back
            </button>
            <span className="hidden font-mono text-[10px] uppercase tracking-widest text-white/35 sm:block">
              Most people finish in under a minute
            </span>
            <div className="ml-auto flex items-center gap-3">
              {step < 4 ? (
                <button onClick={next} className="btn-ember !px-5">
                  Next <ArrowRight size={14} />
                </button>
              ) : (
                <button onClick={finish} disabled={busy} className="btn-ember !px-5">
                  {busy ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
                  {busy ? "Building…" : "Build my site"}
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <span className="font-mono text-[10px] uppercase tracking-widest text-white/40">
              {full ? "Full-screen site — Esc to return" : "Scroll inside the frame — it's a real website"}
            </span>
            <div className="ml-auto flex items-center gap-2">
              {full && (
                <button onClick={() => setFull(false)} className="btn-ghost on-dark !py-2 !text-xs">
                  <Minimize2 size={13} /> Exit full screen
                </button>
              )}
              <Link to={builderHref} className="btn-ember !px-4 !py-2 !text-xs">
                <Hammer size={13} /> Open the Builder
              </Link>
            </div>
          </>
        )}
      </footer>
    </div>
  );
}
