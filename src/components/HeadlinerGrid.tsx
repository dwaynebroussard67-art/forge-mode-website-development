import { ArrowRight, Layers } from "lucide-react";
import { Link } from "react-router-dom";
import { priceFor } from "../config/site";
import { getTemplate } from "../data/templates";
import { HEADLINERS, HEADLINER_TIERS } from "../data/headliners";
import { sampleFor } from "../data/sampleBusinesses";

export default function HeadlinerGrid() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {HEADLINERS.map((headliner) => {
        const theme = getTemplate(headliner.templateId);
        const tier = HEADLINER_TIERS[headliner.tier];
        const params = new URLSearchParams({
          template: theme.id,
          pages: String(tier.pages),
          sample: sampleFor(theme),
        });

        return (
          <article key={headliner.templateId} className="group overflow-hidden rounded-[18px] border border-line bg-white transition-all hover:-translate-y-1 hover:border-ember hover:shadow-xl">
            <Link
              to={`/builder?${params.toString()}`}
              aria-label={`Personalize ${theme.name}, ${tier.pages} pages, ${tier.label} package`}
              className="flex h-full flex-col"
            >
              <div className="relative aspect-[1.55] overflow-hidden bg-paper-2">
                <img
                  src={theme.image}
                  alt={`${theme.industry} site preview, ${theme.name}`}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                  onError={(e) => ((e.target as HTMLImageElement).style.visibility = "hidden")}
                />
                <span className="absolute left-3 top-3 rounded-full bg-ink/85 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-white backdrop-blur">
                  {tier.label} · {tier.pages} pages
                </span>
                <span className="absolute bottom-3 right-3 rounded-full border border-white/25 bg-ink/70 px-2.5 py-1 font-mono text-[9px] uppercase tracking-widest text-white/85 backdrop-blur">
                  Headliner
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="mlabel ember">{theme.industry}</p>
                <h3 className="font-display mt-2 text-xl font-bold tracking-tight">{theme.name}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{headliner.pitch}</p>
                <div className="mt-5 flex items-end justify-between gap-3 border-t border-line pt-4">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-muted">
                    <Layers size={12} /> {tier.pages} pages
                  </span>
                  <span className="text-right">
                    <span className="block font-display text-xl font-extrabold text-ember">${priceFor(tier.pages)}</span>
                    <span className="block font-mono text-[9px] uppercase tracking-wider text-muted">one-time build</span>
                  </span>
                </div>
                <span className="mt-4 inline-flex items-center gap-2 font-display text-xs font-bold text-ember">
                  Personalize this site <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </article>
        );
      })}
    </div>
  );
}
