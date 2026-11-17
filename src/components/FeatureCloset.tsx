import { Check, ChevronDown, LockKeyhole, Search, Shirt, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { FEATURE_CLOSET, FEATURE_TIERS, TIER_RANK, featurePrice, type FeatureCategory, type FeatureTier } from "../data/featureCloset";
import { cn } from "../utils/cn";

const CATEGORIES: ("All" | FeatureCategory)[] = ["All", "Growth", "Conversion", "Content", "Business", "Trust", "Design"];
type StatusFilter = "available" | "ready" | "beta" | "roadmap" | "all";

export default function FeatureCloset({ open, onClose, selected, onSelected }: { open: boolean; onClose: () => void; selected: string[]; onSelected: (ids: string[]) => void }) {
  const dialogRef = useRef<HTMLElement>(null);
  const [tier, setTier] = useState<FeatureTier>("core");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [query, setQuery] = useState("");
  /* Default to what you can actually buy. Showing 59 unsellable roadmap
   * cards alongside 9 real ones made the closet read as a wishlist. */
  const [status, setStatus] = useState<StatusFilter>("available");
  const visible = useMemo(() => FEATURE_CLOSET.filter((f) =>
    (category === "All" || f.category === category) &&
    (status === "all" || (status === "available" ? f.state === "ready" : f.state === status)) &&
    (!query || `${f.name} ${f.description}`.toLowerCase().includes(query.toLowerCase()))
  ), [category, query, status]);
  /* what the selected set costs on this order, so the customer sees a
   * number move the moment they touch a card. Every hook has to run before
   * the `open` early-return below, or the hook count changes between
   * renders and React tears the drawer down. */
  const addOns = useMemo(
    () => selected.reduce((sum, id) => {
      const f = FEATURE_CLOSET.find((x) => x.id === id);
      return sum + (f ? featurePrice(f).price : 0);
    }, 0),
    [selected]
  );
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLButtonElement>('button[aria-label="Close Feature Closet"]')?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onClose(); }
      if (event.key !== "Tab") return;
      const controls = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input, select, a[href]') || []);
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", keydown, true);
    return () => { document.body.style.overflow = overflow; document.removeEventListener("keydown", keydown, true); previous?.focus(); };
  }, [open]);
  if (!open) return null;
  const unlocked = (featureTier: FeatureTier) => TIER_RANK[tier] >= TIER_RANK[featureTier];
  const toggle = (id: string) => onSelected(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const availableCount = FEATURE_CLOSET.filter((f) => unlocked(f.tier) && f.state === "ready").length;
  const roadmapCount = FEATURE_CLOSET.filter((f) => f.state === "roadmap").length;

  /* z-60: the closet is opened from *inside* the checkout modal, so it has
     to sit above it rather than under it */
  return <div className="fixed inset-0 z-[60] overflow-y-auto bg-ink/80 p-3 backdrop-blur-sm md:p-6" onClick={onClose}>
    <section ref={dialogRef} className="mx-auto min-h-[88vh] max-w-6xl overflow-hidden rounded-[22px] bg-paper shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="closet-title" onClick={(e) => e.stopPropagation()}>
      <header className="border-b border-line bg-ink px-5 py-5 text-white md:px-8">
        <div className="flex items-start gap-4">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ember"><Shirt size={22} /></div>
          <div className="min-w-0"><p className="font-mono text-[10px] uppercase tracking-[.2em] text-ember">Choose capabilities, not clutter</p><h2 id="closet-title" className="font-display text-2xl font-extrabold md:text-3xl">The Feature Closet</h2><p className="mt-1 max-w-2xl text-sm text-white/60">Choose optional blocks for your preview and exported files. Available tools are included at no extra charge. Advanced tools are not sold yet; the tabs below only browse the catalog.</p></div>
          <button onClick={onClose} aria-label="Close Feature Closet" className="ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-white/70 hover:bg-white/20 hover:text-white"><X size={18} /></button>
        </div>
        <div className="mt-5 grid gap-2 sm:grid-cols-4">
          {FEATURE_TIERS.map((t) => <button key={t.id} onClick={() => setTier(t.id)} className={cn("rounded-xl border p-3 text-left transition", tier === t.id ? "border-ember bg-ember/15" : "border-white/10 bg-white/5 hover:border-white/25")}><span className="block font-display text-sm font-bold">{t.name}</span><span className="mt-0.5 block text-[10px] text-white/50">{t.short}</span></button>)}
        </div>
      </header>

      <div className="border-b border-line bg-white px-5 py-4 md:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative flex-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="fm-input !pl-9" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search features" placeholder="Search features…" /></label>
          <label className="relative"><select aria-label="Feature availability" className="fm-input appearance-none !pr-10" value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}><option value="available">Ready / orderable</option><option value="ready">Ready now</option><option value="beta">Beta preview</option><option value="roadmap">On the roadmap ({roadmapCount})</option><option value="all">Everything</option></select><ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" /></label>
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">{CATEGORIES.map((c) => <button key={c} onClick={() => setCategory(c)} className={cn("shrink-0 rounded-full border px-3 py-1.5 font-display text-[11px] font-bold", category === c ? "border-ember bg-ember text-white" : "border-line text-muted hover:border-ember")}>{c}</button>)}</div>
      </div>

      <div className="px-5 py-6 md:px-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-muted"><strong className="text-ink">{availableCount}</strong> features available on the {FEATURE_TIERS.find((t) => t.id === tier)?.name} view · <strong className="text-ink">{selected.length}</strong> selected</p><p className="text-[11px] text-muted"><span className="text-go">● Ready</span> · <span className="text-amber-600">● Beta</span> · <span>○ Roadmap</span></p></div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((f) => { const Icon = f.icon; const canUse = unlocked(f.tier); const equipped = selected.includes(f.id); const price = featurePrice(f); const operable = price.orderable; const essential = ["seo-basics", "mobile", "map"].includes(f.id); return <article key={f.id} className={cn("relative flex min-h-52 flex-col rounded-2xl border bg-white p-5 transition", equipped ? "border-go ring-2 ring-go/15" : "border-line", !canUse && "bg-paper-2/70")}>
            <div className="flex items-start gap-3"><div className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", canUse ? "bg-ember/10 text-ember" : "bg-ink/5 text-muted")}><Icon size={19} /></div><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-display text-sm font-bold">{f.name}</h3><span className={cn("rounded-full px-2 py-0.5 font-mono text-[8px] uppercase tracking-wider", f.state === "ready" ? "bg-go/10 text-go" : f.state === "beta" ? "bg-amber-100 text-amber-700" : "bg-ink/5 text-muted")}>{f.state}</span></div><p className="mt-0.5 font-mono text-[9px] uppercase tracking-widest text-muted">{f.category} · {FEATURE_TIERS.find((t) => t.id === f.tier)?.name}</p></div></div>
            <p className="mt-3 text-xs leading-relaxed text-ink/75">{f.description}</p>
            <p className="mt-3 font-display text-sm font-extrabold">
              <span className={operable && price.price === 0 ? "text-go" : operable ? "text-ember" : "text-muted"}>{price.label}</span>
              {price.price > 0 && operable && <span className="ml-1.5 text-[10px] font-medium text-muted">one-time, includes on your build</span>}
            </p>
            <p className="mt-2 text-[10px] leading-relaxed text-muted">{f.id === "lead-form" ? "No form is included yet: a verified recipient and business-directed delivery path are not configured." : f.id === "map" ? "Included in every build. Directions use the address supplied in your brief; no embedded map is included." : essential ? "Always included as part of the site foundation." : "Updates the preview and exported files. Gallery, reviews, and FAQ appear on Home when outside your page package."}</p>
            <div className="mt-auto pt-4">{!canUse ? <button className="flex w-full items-center justify-center gap-2 rounded-xl border border-line py-2 font-display text-xs font-bold text-muted" onClick={() => setTier(f.tier)}><LockKeyhole size={13} /> View {FEATURE_TIERS.find((t) => t.id === f.tier)?.name}</button> : !operable ? <button disabled className="w-full rounded-xl border border-dashed border-line py-2 font-display text-xs font-bold text-muted">Visible roadmap — not billed</button> : essential ? <button disabled className="w-full rounded-xl border border-line py-2 text-xs text-muted">Always included</button> : <button aria-pressed={equipped} onClick={() => toggle(f.id)} className={cn("flex w-full items-center justify-center gap-2 rounded-xl py-2 font-display text-xs font-bold", equipped ? "bg-go text-white" : "border border-ember text-ember hover:bg-ember hover:text-white")}>{equipped ? <><Check size={13} /> Selected</> : <><Sparkles size={13} /> Add feature</>}</button>}</div>
          </article>; })}
        </div>
        {!visible.length && <div className="py-20 text-center text-sm text-muted">Nothing in this rack matches those filters.</div>}
      </div>
      <footer className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-line bg-white/95 px-5 py-4 backdrop-blur md:px-8">
        <div className="mr-auto">
          <p className="font-display text-sm font-bold">{selected.length} features selected</p>
          <p className="text-[10px] text-muted">Roadmap items cannot be selected or charged. Optional blocks update your preview and exports. Your template’s page count and base price stay the same when you remove an included feature. Paid add-ons are charged only while selected; removing one removes its add-on charge. Changes save immediately in this browser.</p>
        </div>
        {addOns > 0 && (
          <div className="mr-2 text-right">
            <p className="font-mono text-[9px] uppercase tracking-widest text-muted">Feature add-ons</p>
            <p className="font-display text-xl font-extrabold text-ember">+${addOns.toLocaleString()}</p>
          </div>
        )}
        <button onClick={onClose} className="btn-ember">Done — view my website <Check size={15} /></button>
      </footer>
    </section>
  </div>;
}
