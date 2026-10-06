import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import HeadlinerGrid from "../components/HeadlinerGrid";
import { Italic } from "../components/ui";
import { HEADLINER_TIERS } from "../data/headliners";
import { templates } from "../data/templates";

export default function Headliners() {
  return (
    <div className="pb-24">
      <section className="grain relative overflow-hidden bg-ink text-white">
        <div className="absolute inset-0 bg-gradient-to-br from-ink via-ink to-ink-2" />
        <div className="relative mx-auto max-w-7xl px-5 pb-16 pt-36 md:px-8 md:pb-20 md:pt-44">
          <p className="mlabel on-dark">Forge Mode · Headliners</p>
          <h1 className="font-display mt-4 max-w-4xl text-4xl font-extrabold tracking-tight md:text-6xl">
            Original starting points. <Italic>Ready for your name.</Italic>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/75 md:text-lg">
            Four distinct South Louisiana site concepts, built as real multi-page previews—not color-swapped sister sites. Pick a package, open it in the Builder, and personalize the business details before checkout.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {Object.values(HEADLINER_TIERS).map((tier) => (
              <span key={tier.label} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 font-mono text-[10px] uppercase tracking-widest text-white/80">
                <CheckCircle2 size={13} className="text-ember" /> {tier.label} · {tier.pages} pages
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pt-12 md:px-8 md:pt-16">
        <HeadlinerGrid />

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-[16px] border border-line bg-white p-5">
            <p className="flex items-center gap-2 font-display text-sm font-bold"><ShieldCheck size={16} className="text-ember" /> What you get</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              A live-rendered site with working page navigation, a selected page-count package, and export through the existing Builder. Your build price follows the current page pricing; scope and delivery timing are confirmed project by project.
            </p>
          </div>
          <div className="rounded-[16px] border border-amber-300 bg-amber-50 p-5">
            <p className="font-display text-sm font-bold text-amber-950">Before publishing</p>
            <p className="mt-2 text-sm leading-relaxed text-amber-950/80">
              Names, photos, hours, service details, and any sample reviews or claims are illustrative. Replace and verify every fact. Live booking, ticketing, payments, hosting, or generator-service credentials are not included unless separately scoped.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <p className="text-sm text-muted">Want to start with a different business? Browse all {templates.length} original template directions.</p>
          <Link to="/templates" className="btn-ghost">
            Browse the full library <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    </div>
  );
}
