import { ArrowRight, Eye, Layers } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Reveal, SectionHead, Italic } from "../components/ui";
import { priceFor } from "../config/site";
import { templates } from "../data/templates";
import { cn } from "../utils/cn";

const SAMPLES: Record<string, string> = {
  barber: "Coco's Barbershop",
  diner: "Mable's Plate Lunch",
  salon: "Gloss & Grace Salon",
  trades: "Fontenot Roofing Co.",
  auto: "Parish Auto Spa",
  "auto-repair": "LeBlanc Auto Repair",
  butcher: "Dugas' Meat Market",
  dental: "Bayou Family Dental",
  law: "Landry & Associates",
  fitness: "Iron Parish Gym",
  bakery: "First Light Bakery",
  landscape: "Green Blade Lawn Co.",
  church: "Open Door Chapel",
  boutique: "Magnolia & Main",
  tattoo: "Black Bayou Tattoo",
  pets: "Wags & Whiskers",
  seafood: "The Boil Pot",
  bar: "Sharky's Sports Bar",
  cleaning: "Shine Time Cleaning",
  childcare: "Little Magnolias Daycare",
};

export default function Templates() {
  const [industry, setIndustry] = useState("All");
  const [pages, setPages] = useState(3);

  const industries = useMemo(() => ["All", ...templates.map((t) => t.industry)], []);
  const list = industry === "All" ? templates : templates.filter((t) => t.industry === industry);

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 md:px-8 md:pt-40">
      <SectionHead
        label="Template gallery"
        title={<>Pick the vibe. <Italic>We forge the rest.</Italic></>}
      >
        Every template is a real finished website — 1 to 10 pages — that gets populated with the
        business's name, address and own words. Preview any of them live, right now.
      </SectionHead>

      {/* controls */}
      <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {industries.map((ind) => (
            <button
              key={ind}
              onClick={() => setIndustry(ind)}
              className={cn(
                "rounded-full border px-4 py-2 font-display text-xs font-semibold transition-all",
                industry === ind
                  ? "border-ember bg-ember text-white"
                  : "border-line bg-white text-muted hover:border-ember hover:text-ember"
              )}
            >
              {ind}
            </button>
          ))}
        </div>
        <div className="w-full max-w-xs">
          <div className="flex items-center justify-between">
            <span className="mlabel flex items-center gap-2"><Layers size={13} /> Site size</span>
            <span className="font-display text-sm font-bold text-ember">
              {pages} page{pages > 1 ? "s" : ""} · ${priceFor(pages)}
            </span>
          </div>
          <input type="range" min={1} max={10} value={pages} onChange={(e) => setPages(Number(e.target.value))} className="mt-2 w-full" />
          <div className="mt-1 flex justify-between font-mono text-[10px] text-muted">
            <span>1</span><span>5</span><span>10</span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((t, i) => (
          <Reveal key={t.id} delay={(i % 3) * 0.07}>
            <article className="fm-card group flex h-full flex-col overflow-hidden">
              <div className="relative h-52 overflow-hidden">
                <img
                  src={t.image}
                  alt={t.industry}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  onError={(e) => {
  const el = e.target as HTMLImageElement;
  if (el.parentElement) el.parentElement.style.background = "linear-gradient(135deg,#1e1e23,#ff4d12)";
}}
                />
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink/80 to-transparent" />
                <span className="absolute left-4 top-4 rounded-full bg-ink/80 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-white backdrop-blur">
                  {t.industry}
                </span>
                {t.popular && (
                  <span className="absolute right-4 top-4 rounded-full bg-ember px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-white">
                    Popular
                  </span>
                )}
                <span className="absolute bottom-3 left-4 font-mono text-[10px] uppercase tracking-widest text-white/80">
                  {t.mood}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="font-display text-xl font-bold">{t.name}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{t.blurb}</p>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                  <span className="font-display text-sm font-bold text-ink">
                    ${priceFor(pages)} <span className="font-body text-xs font-normal text-muted">/ {pages} pg</span>
                  </span>
                  <div className="flex gap-2">
                    <Link
                      to={`/builder?template=${t.id}&pages=${pages}&sample=${encodeURIComponent(SAMPLES[t.id] || t.industry)}`}
                      className="flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 font-display text-xs font-semibold text-muted transition-colors hover:border-ember hover:text-ember"
                    >
                      <Eye size={13} /> Preview
                    </Link>
                    <Link to={`/builder?template=${t.id}&pages=${pages}`} className="btn-ember !px-4 !py-2 !text-xs">
                      Build <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
