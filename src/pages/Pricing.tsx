import { ArrowRight, BadgeCheck, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { Italic, Reveal, SectionHead } from "../components/ui";
import { MEMBERSHIP, ONETIME_PERKS, PAGE_PRICING, SITE } from "../config/site";

export default function Pricing() {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 md:px-8 md:pt-40">
      <SectionHead label="Pricing" title={<>One price, up front. <Italic>No paywalls after.</Italic></>}>
        Pay for the build, own the files. Or join the membership and keep Forge Mode forever.
        Discount codes exist — ask us, or your assistant probably has one.
      </SectionHead>

      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        {/* one-time table */}
        <Reveal>
          <div className="fm-card overflow-hidden">
            <div className="border-b border-line bg-paper-2/60 px-7 py-5">
              <h3 className="font-display text-xl font-bold">One-time builds</h3>
              <p className="mt-1 text-sm text-muted">
                <span className="font-bold text-ink">Starter special: 1 or 2 pages, one flat $149.</span>{" "}
                Bigger site? Pick your size below — the price scales with the pages.
              </p>
            </div>
            <table className="fm-table w-full">
              <thead>
                <tr><th>Pages</th><th>Best for</th><th className="!text-right">Price</th></tr>
              </thead>
              <tbody>
                {PAGE_PRICING.map((p) => (
                  <tr key={p.pages} className="transition-colors hover:bg-ember/5">
                    <td className="font-display font-bold">
                      {p.pages} page{p.pages > 1 ? "s" : ""}
                      {p.pages <= 2 && (
                        <span className="ml-2 rounded-full bg-go/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-go">
                          Starter $149
                        </span>
                      )}
                    </td>
                    <td className="text-muted">
                      {p.pages <= 2 ? "Single-location, one strong promise — flat rate" :
               p.pages <= 3 ? "Small shops & solo operators" :
               p.pages <= 6 ? "Established local businesses" :
               "Full operations — galleries, teams, news"}
                    </td>
                    <td className="text-right font-display font-bold text-ember">${p.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="space-y-2.5 px-7 py-6">
              {ONETIME_PERKS.map((perk) => (
                <p key={perk} className="flex items-start gap-2.5 text-sm text-ink/80">
                  <Check size={16} className="mt-0.5 shrink-0 text-go" /> {perk}
                </p>
              ))}
            </div>
          </div>
        </Reveal>

        {/* membership */}
        <Reveal delay={0.1}>
          <div className="grain relative overflow-hidden rounded-[18px] bg-ink p-8 text-white">
            <p className="mlabel on-dark">The membership</p>
            <p className="font-display mt-4 text-5xl font-extrabold">
              ${MEMBERSHIP.price}
              <span className="text-base font-medium text-white/60">{MEMBERSHIP.cadence}</span>
            </p>
            <p className="font-serifit mt-3 italic text-white/70">Forge Mode, unlimited. Change anything, anytime.</p>
            <ul className="mt-7 space-y-3">
              {MEMBERSHIP.perks.map((perk) => (
                <li key={perk} className="flex items-start gap-2.5 text-sm text-white/80">
                  <BadgeCheck size={16} className="mt-0.5 shrink-0 text-ember" /> {perk}
                </li>
              ))}
            </ul>
            <Link to="/builder" className="btn-ember mt-9 w-full justify-center">
              Start with any template <ArrowRight size={16} />
            </Link>
            <p className="mt-4 text-center text-xs text-white/50">Cancel anytime. Your site files stay yours either way.</p>
          </div>
        </Reveal>
      </div>

      <Reveal className="mt-12">
        <div className="rounded-[18px] border border-dashed border-ember/50 bg-ember/5 px-7 py-6 text-sm leading-relaxed text-ink/80">
          <p className="font-display font-bold text-ink">The 3 AM rule.</p>
          <p className="mt-1">
            Call us at {SITE.phone} any hour. Somebody answers; if not, we check messages often.
            24-hour build guarantee scales with size — a ten-page dynamic build at 3 AM may cost extra,
            but if the price is right, we start tonight.
          </p>
        </div>
      </Reveal>
    </div>
  );
}
