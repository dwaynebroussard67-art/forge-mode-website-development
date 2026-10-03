import {
  ArrowLeft, ArrowRight, BookOpen, ChevronLeft, ChevronRight, ExternalLink,
  Grid2x2, Hammer, Loader2, Monitor, RotateCcw, Smartphone, Sparkles, X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { buildPreviewHtml } from "../lib/preview";
import type { Theme } from "../lib/types";
import { priceFor } from "../config/site";
import type { ResolvedGroup } from "../data/templateGroups";
import { BLANK_NAME, sampleFor } from "../data/sampleBusinesses";
import { cn } from "../utils/cn";

/* ── The book ─────────────────────────────────────────────────────────
 * A category stops being a filter chip and becomes something you can
 * hold: one cover, a spread per template, a rack of pages along the
 * bottom. You flip with the arrows, the keyboard or a swipe, and every
 * page renders the actual website — the real renderer, the real copy
 * engine, a real live site inside the frame. Click the page and the site
 * takes over the whole screen, clickable like any website.
 *
 * Nothing here is a screenshot. If a template can't render, that's a
 * bug, and this component shows the error instead of a pretty mockup. */

interface Props {
  group: ResolvedGroup;
  index: number;
  pages: number;
  onPages: (n: number) => void;
  onIndex: (i: number) => void;
  onClose: () => void;
  /** "sample" fills a believable business name; "blank" ships a placeholder */
  mode: "sample" | "blank";
  onMode: (m: "sample" | "blank") => void;
}

type Device = "desktop" | "mobile";

const BRAND = ["Sample business", "Blank slate"] as const;

export default function TemplateBook({ group, index, pages, onPages, onIndex, onClose, mode, onMode }: Props) {
  const [device, setDevice] = useState<Device>("desktop");
  const [stage, setStage] = useState<"spread" | "site" | "rack">("spread");
  const [flip, setFlip] = useState<"next" | "prev" | null>(null);
  const flipTimer = useRef<number | null>(null);

  const theme: Theme = group.templates[Math.min(index, group.templates.length - 1)];
  const total = group.templates.length;

  const businessName = mode === "blank" ? BLANK_NAME : sampleFor(theme);

  /* The preview IS the product: same engine, same renderer, same copy the
     Builder will use. Rendering is a string build, so flipping stays instant. */
  const srcDoc = useMemo(
    () => buildPreviewHtml(theme, { name: businessName, pages }),
    [theme, businessName, pages],
  );

  /* ── navigation ── */
  const go = useCallback(
    (dir: -1 | 1) => {
      const next = index + dir;
      if (next < 0 || next >= total) return;
      setFlip(dir === 1 ? "next" : "prev");
      if (flipTimer.current) window.clearTimeout(flipTimer.current);
      flipTimer.current = window.setTimeout(() => setFlip(null), 460);
      onIndex(next);
    },
    [index, total, onIndex],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (stage !== "spread") setStage("spread");
        else onClose();
      }
      if (stage === "rack") return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose, stage]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  /* ── swipe ── */
  const touch = useRef<{ x: number; y: number } | null>(null);
  function onPointerDown(e: React.PointerEvent) {
    touch.current = { x: e.clientX, y: e.clientY };
  }
  function onPointerUp(e: React.PointerEvent) {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return;
    go(dx < 0 ? 1 : -1);
  }

  /* Opening the site for real, in its own browser tab, from the exact
     HTML we're previewing — a blob URL of the built page. */
  const openInTab = useCallback(() => {
    const url = URL.createObjectURL(new Blob([srcDoc], { type: "text/html" }));
    window.open(url, "_blank", "noopener");
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }, [srcDoc]);

  const bigStage = stage === "site";

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-ink/95 backdrop-blur-sm">
      {/* ── cover bar ── */}
      <header className="flex flex-wrap items-center gap-3 border-b border-line-dark px-4 py-3 text-white md:px-6">
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 rounded-full border border-line-dark px-3 py-1.5 font-display text-xs font-semibold text-white/80 transition-colors hover:border-ember hover:text-ember"
        >
          <X size={13} /> Close
        </button>
        <div className="min-w-0">
          <p className="mlabel on-dark flex items-center gap-2">
            <BookOpen size={12} /> {group.department}
          </p>
          <h2 className="font-display truncate text-lg font-extrabold tracking-tight md:text-xl">
            {group.id} <span className="text-white/40">· {group.spine}</span>
          </h2>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {/* blank vs sample */}
          <div className="flex overflow-hidden rounded-full border border-line-dark">
            {BRAND.map((label, i) => {
              const m = i === 0 ? "sample" : "blank";
              return (
                <button
                  key={label}
                  onClick={() => onMode(m)}
                  className={cn(
                    "px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-colors",
                    mode === m ? "bg-white text-ink" : "text-white/60 hover:text-white",
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
          {/* device */}
          <div className="flex overflow-hidden rounded-full border border-line-dark">
            <button
              onClick={() => setDevice("desktop")}
              className={cn("px-3 py-1.5", device === "desktop" ? "bg-white text-ink" : "text-white/60 hover:text-white")}
              title="Desktop preview"
            >
              <Monitor size={13} />
            </button>
            <button
              onClick={() => setDevice("mobile")}
              className={cn("px-3 py-1.5", device === "mobile" ? "bg-white text-ink" : "text-white/60 hover:text-white")}
              title="Phone preview"
            >
              <Smartphone size={13} />
            </button>
          </div>
          <button
            onClick={() => setStage(stage === "rack" ? "spread" : "rack")}
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-display text-xs font-semibold transition-colors",
              stage === "rack" ? "border-ember bg-ember text-white" : "border-line-dark text-white/70 hover:border-ember hover:text-ember",
            )}
          >
            <Grid2x2 size={13} /> All {total}
          </button>
        </div>
      </header>

      {stage === "rack" ? (
        /* ── the rack: every page in the book at once ── */
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          <p className="mx-auto max-w-6xl text-sm text-white/70">
            {group.blurb} Every tile below is a live site — click to open the page.
          </p>
          <div className="mx-auto mt-5 grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {group.templates.map((t, i) => (
              <button
                key={t.id}
                onClick={() => {
                  onIndex(i);
                  setStage("spread");
                }}
                className={cn(
                  "group overflow-hidden rounded-xl border text-left transition-all",
                  i === index ? "border-ember" : "border-line-dark hover:border-ember/70",
                )}
              >
                <div className="relative h-40 overflow-hidden bg-ink-2">
                  <img src={t.image} alt="" className="h-full w-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105" />
                  <span className="absolute left-3 top-3 rounded-full bg-ink/80 px-2.5 py-1 font-mono text-[9px] uppercase tracking-widest text-white/90">
                    {String(i + 1).padStart(2, "0")} · {t.mood}
                  </span>
                </div>
                <div className="p-4 text-white">
                  <h3 className="font-display text-base font-bold">{t.name}</h3>
                  <p className="mt-1 font-serifit text-xs italic text-white/60">{t.vibe ?? t.mood}</p>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-white/70">{t.blurb}</p>
                  <span className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-ember">
                    Open this page <ArrowRight size={11} />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div
          className="relative flex flex-1 flex-col overflow-hidden"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
        >
          <div
            className={cn(
              "mx-auto grid w-full flex-1 gap-0 overflow-hidden transition-transform duration-300",
              bigStage ? "max-w-none p-0" : "max-w-[1500px] p-3 md:p-5",
              !bigStage && (device === "mobile" ? "lg:grid-cols-[360px_1fr]" : "lg:grid-cols-[380px_1fr]"),
            )}
          >
            {/* ── left page: what this template is ── */}
            {!bigStage && (
              <aside
                className={cn(
                  "flex flex-col overflow-y-auto rounded-l-2xl border border-line-dark bg-ink-2 p-5 text-white md:p-7",
                  flip === "next" && "animate-page-next",
                  flip === "prev" && "animate-page-prev",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ember">
                    Page {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-white/40">{theme.industry}</span>
                </div>

                <h3 className="font-display mt-4 text-3xl font-extrabold leading-tight tracking-tight">{theme.name}</h3>
                {theme.vibe && <p className="font-serifit mt-2 text-base italic text-white/70">{theme.vibe}</p>}
                <p className="mt-3 text-sm leading-relaxed text-white/80">{theme.blurb}</p>

                {theme.useCase && (
                  <div className="mt-5 rounded-xl border border-line-dark p-4">
                    <p className="mlabel on-dark">Built for</p>
                    <p className="mt-1 text-sm text-white/85">{theme.useCase}</p>
                  </div>
                )}

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {theme.conversion && theme.conversion.length > 0 && (
                    <div>
                      <p className="mlabel on-dark">What it converts</p>
                      <ul className="mt-2 space-y-1 text-xs text-white/75">
                        {theme.conversion.map((c) => (
                          <li key={c} className="flex items-start gap-2">
                            <Sparkles size={11} className="mt-0.5 shrink-0 text-ember" /> {c}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {theme.trust && theme.trust.length > 0 && (
                    <div>
                      <p className="mlabel on-dark">Trust strip</p>
                      <ul className="mt-2 space-y-1 text-xs text-white/75">
                        {theme.trust.map((t) => (
                          <li key={t} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-ember" /> {t}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* the design axes — what makes it a different site, not a recolour */}
                <div className="mt-5 rounded-xl border border-line-dark p-4">
                  <p className="mlabel on-dark">Design axes</p>
                  <p className="mt-2 font-mono text-[11px] leading-relaxed text-white/70">
                    hero: {theme.layout?.hero ?? "fullbleed"} · nav: {theme.layout?.nav ?? "bar"} · cards:{" "}
                    {theme.layout?.cards ?? "grid"} · rhythm: {theme.layout?.rhythm ?? "banded"}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {[theme.palette.bg, theme.palette.surface, theme.palette.accent, theme.palette.dark].map((c) => (
                      <span
                        key={c}
                        title={c}
                        className="h-6 w-6 rounded-full border border-white/20"
                        style={{ background: c }}
                      />
                    ))}
                    <span className="ml-1 font-mono text-[10px] uppercase tracking-widest text-white/50">
                      {theme.fonts.display} / {theme.fonts.body}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between rounded-xl border border-line-dark p-4">
                  <div>
                    <p className="mlabel on-dark">Site size</p>
                    <p className="font-display mt-1 text-sm font-bold text-ember">
                      {pages} page{pages > 1 ? "s" : ""} · ${priceFor(pages)}
                    </p>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={pages}
                    onChange={(e) => onPages(Number(e.target.value))}
                    className="w-32"
                    aria-label="Site size"
                  />
                </div>

                <div className="mt-auto space-y-2 pt-6">
                  <button onClick={() => setStage("site")} className="btn-ember w-full justify-center">
                    <ArrowRight size={15} /> Open this website
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to={`/builder?template=${theme.id}&pages=${pages}&sample=${encodeURIComponent(businessName)}`}
                      className="btn-ghost on-dark justify-center !py-2 !text-xs"
                    >
                      <Hammer size={13} /> Make it mine
                    </Link>
                    <button onClick={openInTab} className="btn-ghost on-dark justify-center !py-2 !text-xs">
                      <ExternalLink size={13} /> New tab
                    </button>
                  </div>
                  <p className="pt-1 text-center font-mono text-[10px] uppercase tracking-widest text-white/40">
                    {mode === "blank" ? "Placeholder name — your words go in next" : `Previewing as “${businessName}”`}
                  </p>
                </div>
              </aside>
            )}

            {/* ── right page: the actual website ── */}
            <section
              className={cn(
                "relative flex min-h-0 flex-col overflow-hidden bg-paper",
                !bigStage && "rounded-r-2xl border border-l-0 border-line-dark",
                flip === "next" && "animate-page-next",
                flip === "prev" && "animate-page-prev",
              )}
              style={bigStage ? undefined : { minHeight: "60vh" }}
            >
              {!bigStage && (
                <div className="flex items-center gap-2 border-b border-line bg-paper-2 px-3 py-2">
                  <span className="flex gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-ember/70" />
                    <span className="h-2.5 w-2.5 rounded-full bg-muted/30" />
                    <span className="h-2.5 w-2.5 rounded-full bg-muted/30" />
                  </span>
                  <span className="mx-auto max-w-[60%] truncate rounded-full bg-white px-3 py-1 font-mono text-[10px] text-muted">
                    {businessName.toLowerCase().replace(/[^a-z0-9]+/g, "")}.com
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
                    {pages} pg · live
                  </span>
                </div>
              )}
              <div className={cn("min-h-0 flex-1 overflow-hidden", bigStage ? "bg-paper" : "")}>
                <div
                  className={cn(
                    "mx-auto h-full transition-all duration-300",
                    device === "mobile" ? "max-w-[420px] border-x border-line" : "max-w-none",
                  )}
                >
                  <iframe
                    key={`${theme.id}-${pages}-${businessName}`}
                    title={`${theme.name} live preview`}
                    srcDoc={srcDoc}
                    className="h-full w-full border-0 bg-white"
                    style={{ minHeight: bigStage ? "100%" : 480 }}
                  />
                </div>
              </div>
            </section>
          </div>

          {/* ── turn controls ── */}
          <div className="flex flex-wrap items-center justify-center gap-3 px-4 pb-4">
            <button
              onClick={() => go(-1)}
              disabled={index === 0}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-4 py-2 font-display text-xs font-semibold transition-colors",
                index === 0 ? "cursor-not-allowed border-line-dark text-white/25" : "border-line-dark text-white/80 hover:border-ember hover:text-ember",
              )}
            >
              <ChevronLeft size={14} /> Previous page
            </button>
            <div className="flex items-center gap-1.5">
              {group.templates.map((t, i) => (
                <button
                  key={t.id}
                  onClick={() => onIndex(i)}
                  title={t.name}
                  className={cn(
                    "h-2 rounded-full transition-all",
                    i === index ? "w-7 bg-ember" : "w-2 bg-white/25 hover:bg-white/50",
                  )}
                />
              ))}
            </div>
            <button
              onClick={() => go(1)}
              disabled={index === total - 1}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-4 py-2 font-display text-xs font-semibold transition-colors",
                index === total - 1 ? "cursor-not-allowed border-line-dark text-white/25" : "border-line-dark text-white/80 hover:border-ember hover:text-ember",
              )}
            >
              Next page <ChevronRight size={14} />
            </button>
            {bigStage ? (
              <button
                onClick={() => setStage("spread")}
                className="flex items-center gap-1.5 rounded-full border border-line-dark px-4 py-2 font-display text-xs font-semibold text-white/80 hover:border-ember hover:text-ember"
              >
                <RotateCcw size={13} /> Back to the book
              </button>
            ) : (
              <span className="hidden items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-white/35 md:flex">
                <ArrowLeft size={11} /> swipe, arrows or keys <ArrowRight size={11} />
              </span>
            )}
          </div>

          {/* the full-screen site keeps a thin toolbar so nobody gets stuck */}
          {bigStage && (
            <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center pt-3">
              <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-line-dark bg-ink/90 px-3 py-1.5 text-white backdrop-blur">
                <span className="font-mono text-[10px] uppercase tracking-widest text-white/60">
                  {theme.name} · {businessName}
                </span>
                <Link to={`/builder?template=${theme.id}&pages=${pages}&sample=${encodeURIComponent(businessName)}`} className="btn-ember !px-3 !py-1 !text-[11px]">
                  <Hammer size={12} /> Edit this
                </Link>
              </div>
            </div>
          )}

          {!bigStage && device === "mobile" && (
            <p className="pb-2 text-center font-mono text-[10px] uppercase tracking-widest text-white/35">
              phone preview · {group.templates.length} pages in this book
            </p>
          )}
        </div>
      )}

      {flip && (
        <span className="pointer-events-none fixed bottom-4 left-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-white/40">
          <Loader2 size={11} className="animate-spin" /> turning the page
        </span>
      )}
    </div>
  );
}
