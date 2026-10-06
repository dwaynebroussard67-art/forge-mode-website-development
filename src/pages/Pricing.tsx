import { ArrowRight, BadgeCheck, Check, ShieldCheck, Wrench, Zap, Activity } from "lucide-react";
import { Link } from "react-router-dom";
import { Italic, Reveal, SectionHead } from "../components/ui";
import { CUSTOM_MIN, MEMBERSHIP, ONETIME_PERKS, PAGE_PRICING, SITE } from "../config/site";

export default function Pricing() {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 md:px-8 md:pt-40">
      <SectionHead label="Pricing — Builds + Sentinel" title={<>A clear build price. <Italic>A feature plan you can see.</Italic></>}>
        Pay for the one-time build and own the exported files. The Builder labels included, paid, and unavailable features in the Feature Closet before checkout.
      </SectionHead>

      {/* ── which one do I need? ──────────────────────────────────────
          The page used to present six priced products at once and never
          say who should buy which. Wix/Squarespace both reduce the choice
          to three questions first, then show the plan table. Same idea,
          in this shop's own words. */}
      <Reveal>
        <div className="mt-4 rounded-[18px] border border-line bg-white p-6 md:p-8">
          <p className="mlabel">Start here — which of these is you?</p>
          <h3 className="font-display mt-2 text-xl font-bold">Three questions, three answers.</h3>
          <p className="mt-1 text-sm text-muted">
            One-time builds are available. The proposed $49/month membership is paused and not accepting signups while recurring service, renewal, and cancellation processes are verified. Site hosting and domains are separate.
          </p>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {[
              {
                id: "build",
                q: "I just need a website",
                a: "One-time pricing, a project-specific timeline, and exported files.",
                price: `from $${PAGE_PRICING[0].price}`,
                anchor: "one-time",
                image: "/images/brand-studio.jpg",
                alt: "A finished website taking shape in the Forge studio",
                points: ["1–2 pages flat $149", "Preview and export your files", "You receive an integrity manifest", "No subscription"],
              },
              {
                id: "membership",
                q: "I want ongoing editing help",
                a: "The recurring membership is paused and not currently accepting signups.",
                price: "Paused",
                anchor: "membership",
                image: "/images/brand-editor.jpg",
                alt: "Editing a site's words and styling with help",
                points: [`Proposed reference price: $${MEMBERSHIP.price}/mo`, "Recurring service and renewal handling are not ready", "Cancellation process is not yet verified", "Choose a one-time build meanwhile"],
              },
              {
                id: "watch",
                q: "I want monitoring later",
                a: "Scheduled monitoring is planned, not live yet.",
                price: "Coming later",
                anchor: "sentinel",
                image: "/images/brand-ember.jpg",
                alt: "The Sentinel ember watching over a finished site",
                points: ["Free manual audit available now", "Daily scans are not running", "Email alerts are not live", "No Sentinel subscription is sold"],
              },
            ].map((c) => (
              <a
                key={c.id}
                href={`#${c.anchor}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-paper-2/40 transition-all hover:border-ember hover:bg-ember/5"
              >
                <div className="relative h-36 shrink-0 overflow-hidden">
                  <img src={c.image} alt={c.alt} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" onError={(e) => ((e.target as HTMLImageElement).style.visibility = "hidden")} />
                </div>
                <div className="flex flex-1 flex-col p-5">
                <p className="font-display text-sm font-bold">{c.q}</p>
                <p className="mt-1 text-xs text-muted">{c.a}</p>
                <p className="mt-3 font-display text-2xl font-extrabold text-ember">{c.price}</p>
                <ul className="mt-3 space-y-1.5">
                  {c.points.map((p) => (
                    <li key={p} className="flex items-start gap-1.5 text-[11px] text-ink/75">
                      <Check size={11} className="mt-0.5 shrink-0 text-go" /> {p}
                    </li>
                  ))}
                </ul>
                <span className="mt-4 inline-flex items-center gap-1 font-display text-[11px] font-bold text-ember">
                  Show me <ArrowRight size={11} className="transition-transform group-hover:translate-x-0.5" />
                </span>
                </div>
              </a>
            ))}
          </div>
          <p className="mt-5 text-center text-xs text-muted">
            None of them? Bookings, a live menu, 200 photos, a second location — that's a{" "}
            <a href={SITE.phoneHref} className="font-display font-bold text-ember hover:underline">
              custom build from ${CUSTOM_MIN}
            </a>
            . Scope, price, and timing require owner approval.
          </p>
        </div>
      </Reveal>

      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        {/* one-time table */}
        <Reveal>
          <div id="one-time" className="fm-card scroll-mt-28 overflow-hidden">
            <div className="border-b border-line bg-paper-2/60 px-7 py-5">
              <h3 className="font-display text-xl font-bold">One-time builds — now with an integrity ledger</h3>
              <p className="mt-1 text-sm text-muted">
                <span className="font-bold text-ink">Starter special: 1 or 2 pages, one flat $149.</span>{" "}
                Each export includes a non-cryptographic provenance manifest; a free manual Sentinel audit is available separately. Bigger site? The price scales with the pages.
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
                  <Check size={16} className="mt-0.5 shrink-0 text-go" /> {perk} + integrity ledger
                </p>
              ))}
              <p className="flex items-start gap-2.5 text-sm text-ink/80"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-ember" /> Free manual Sentinel audit available separately</p>
            </div>
          </div>

          {/* custom builds */}
          <div className="fm-card mt-8 flex flex-col gap-5 p-7 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <p className="mlabel ember flex items-center gap-2"><Wrench size={13} /> Custom builds</p>
              <h3 className="font-display mt-2 text-xl font-bold">Need something the templates don't do?</h3>
              <p className="mt-1 text-sm text-muted">
                Online booking, a menu that changes daily, a 200-photo gallery, a second location — we scope it,
                quote it, and build it. Custom work starts at <span className="font-bold text-ink">${CUSTOM_MIN} flat</span>, priced
                by what the job actually takes. You still own every file.
              </p>
            </div>
            <div className="shrink-0 text-left md:text-right">
              <p className="font-display text-4xl font-extrabold text-ember">${CUSTOM_MIN}<span className="text-sm font-medium text-muted">+ one-time</span></p>
              <a href={SITE.phoneHref} className="btn-ghost mt-3 !py-2 !text-xs">Call for a quote <ArrowRight size={12} /></a>
            </div>
          </div>

          {/* Sentinel roadmap — do not sell until monitoring and billing exist. */}
          <div id="sentinel" className="mt-8">
            <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              <strong>Roadmap only:</strong> the prices below are proposed. Scheduled monitoring, alerts, hosted repairs, and Sentinel subscription checkout are not available today. The free manual audit is available now.
            </div>
            <div className="grid gap-4 md:grid-cols-3">
            {[
              { name: "Sentinel Watch", price: "$29", cadence: "/mo", availability: "Planned — not available", perks: ["Daily scans (planned)", "9-check manual audit available", "Email alerts (planned)", "Manifest checks (manual)", "Monitoring history (planned)"], cta: "Not available yet" },
              { name: "Sentinel Auto-Heal", price: "$79", cadence: "/mo", availability: "Planned — not available", perks: ["Watch features (planned)", "Local repair preview available", "Hosted auto-patching (planned)", "Deployment hooks (planned)", "Alerts (planned)"], cta: "Not available yet", popular: true },
              { name: "Agency Sentinel", price: "$199", cadence: "/mo", availability: "Planned — not available", perks: ["20 monitored sites (planned)", "White-label reports (planned)", "API access (planned)", "Client PDF reports (planned)", "Priority repair queue (planned)"], cta: "Not available yet" },
            ].map((tier) => (
              <div key={tier.name} className={`fm-card p-6 ${tier.popular ? "border-ember ring-2 ring-ember/20" : ""}`}>
                {tier.popular && <span className="mb-2 inline-block rounded-full bg-ember px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-white">Most Popular</span>}
                <h4 className="font-display font-bold">{tier.name}</h4>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-ember">{tier.availability}</p>
                <p className="font-display mt-2 text-3xl font-extrabold">{tier.price}<span className="text-sm font-medium text-muted">{tier.cadence}</span></p>
                <ul className="mt-4 space-y-2">
                  {tier.perks.map((pk) => <li key={pk} className="flex gap-2 text-xs"><Check size={12} className="mt-0.5 shrink-0 text-go" />{pk}</li>)}
                </ul>
                <Link to="/sentinel" className={`btn-ghost mt-5 w-full justify-center !py-2 !text-xs ${tier.popular ? "border-ember text-ember" : ""}`}>Try the free manual audit <ArrowRight size={12} /></Link>
              </div>
            ))}
            </div>
          </div>
        </Reveal>

        {/* membership */}
        <Reveal delay={0.1}>
          <div className="space-y-6">
            <div id="membership" className="grain relative scroll-mt-28 overflow-hidden rounded-[18px] bg-ink p-8 text-white">
              <p className="mlabel on-dark">The Forge Membership · Paused</p>
              <p className="font-display mt-4 text-5xl font-extrabold">
                ${MEMBERSHIP.price}
                <span className="text-base font-medium text-white/60">{MEMBERSHIP.cadence} reference price</span>
              </p>
              <p className="font-serifit mt-3 italic text-white/70">Proposed benefits only: supported Builder edits and scoped help. No recurring signup is available while delivery, renewal, and cancellation handling are finalized. Sentinel monitoring is not included.</p>
              <ul className="mt-7 space-y-3">
                {MEMBERSHIP.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2.5 text-sm text-white/80">
                    <BadgeCheck size={16} className="mt-0.5 shrink-0 text-ember" /> {perk}
                  </li>
                ))}
              </ul>
              <Link to="/builder" className="btn-ember mt-9 w-full justify-center">
                Start a one-time build <ArrowRight size={16} />
              </Link>
              <p className="mt-4 text-center text-xs text-white/50">Monthly checkout is disabled. Downloaded one-time build files remain yours.</p>
            </div>

            <div className="fm-card border-ember/30 bg-ember/5 p-6">
              <p className="mlabel ember flex items-center gap-2"><Zap size={13} /> Sentinel — current scope</p>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed">
                <li><strong>Manual audit:</strong> paste HTML for an in-browser 9-check report</li>
                <li><strong>Public URL:</strong> requires the separately hosted API</li>
                <li><strong>Repair:</strong> download and review a patched copy; no live deploy</li>
                <li><strong>Not connected:</strong> scheduled site scans, email alerts, paid tiers, and auto-deploy</li>
                <li><strong>Current history:</strong> server scans may be recorded when the API is configured</li>
              </ul>
              <Link to="/sentinel" className="btn-ghost mt-4 w-full justify-center !py-2 !text-xs"><Activity size={12} /> Try the manual audit</Link>
            </div>
          </div>
        </Reveal>
      </div>

      <Reveal className="mt-12">
        <div className="rounded-[18px] border border-dashed border-ember/50 bg-ember/5 px-7 py-6 text-sm leading-relaxed text-ink/80">
          <p className="font-display font-bold text-ink">Clear scope + Sentinel.</p>
          <p className="mt-1">
            Call or text {SITE.phone}; if we miss you, leave a message. We confirm scope, pricing, and
            expected delivery timing for each project before work begins. “If the price is right, we
            start tonight” is our slogan, not a 24-hour turnaround guarantee. Sentinel’s free manual
            audit is available now; ongoing monitoring is not live.
          </p>
        </div>
      </Reveal>
    </div>
  );
}
