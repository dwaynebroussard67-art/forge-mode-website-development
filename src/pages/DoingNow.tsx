import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronRight,
  ExternalLink,
  Hammer,
  Mail,
  Minus,
  Play,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Italic, Reveal, SectionHead } from "../components/ui";
import { MONTHLY_TIERS, PAGE_PRICING, SENTINEL_PLANS, SITE } from "../config/site";
import {
  LIVE_NOW,
  TIER_NAMES,
  TIER_ORDER,
  WORKBENCH,
  tierIncludes,
  tierLabel,
  type TierId,
  type WorkbenchProduct,
} from "../data/workbench";
import { cn } from "../utils/cn";

/* ── See what we're doing now ─────────────────────────────────────────
 * Two jobs, one page:
 *  1. The end of the purchase flow — a customer who just bought a site
 *     lands here and sees why staying on a monthly tier is worth it.
 *  2. A standing "we're dynamic, we're building more" poster, linked
 *     from the home page, Pricing, Pay, the footer, and the menu.
 * Tier prices ($49/$110/$175/$245, owner-set) come from pricing.json
 * via MONTHLY_TIERS. Enrollment is still by email confirmation — no
 * card is taken on this page — because recurring self-serve checkout
 * is not enabled yet. */

const TIERS: {
  id: TierId;
  blurb: string;
  perks: string[];
  featured?: boolean;
}[] = [
  {
    id: "member",
    blurb: "Stay plugged into the shop after your build ships.",
    perks: [
      "Media Engine — the daily media pipeline",
      "Forge Mode editing help for supported text and styling",
      "First word on everything new that lands on the bench",
    ],
  },
  {
    id: "builder",
    blurb: "Member, plus Forge Load joins the kit.",
    perks: [
      "Everything in Member",
      "Forge Load — the load-out bay we're kitting out",
      "First looks at Forge Load pieces as they land",
    ],
  },
  {
    id: "partner",
    blurb: "Member, plus a watchful eye and tools that remember.",
    featured: true,
    perks: [
      "Everything in Member",
      "Sentinel watching your site all month long",
      "Memory Passport — your AI memory, portable and yours",
      "Forge Flight — every AI you use, seated at one table",
    ],
  },
  {
    id: "founder",
    blurb: "The whole bench, including what's still being built.",
    perks: [
      "Everything in Partner",
      "April, Advocate, Claude Mythos, Forge Soundz, FloatZero & Twin Labs",
      "Early, honest looks at in-development builds as they come up",
      "Workshop pieces labeled by their real status — no fake 'live' badges",
    ],
  },
];

function tierPrice(id: TierId): number {
  return MONTHLY_TIERS.find((t) => t.id === id)?.price ?? 0;
}

function tierMailto(tier: TierId): string {
  const subject = encodeURIComponent(`I'd like the ${TIER_NAMES[tier]} tier`);
  const body = encodeURIComponent(
    `Hi Forge Mode,\n\nI just found the monthly tiers and I'm interested in ${TIER_NAMES[tier]}.\nPlease confirm the price and what's included before anything is charged.\n`,
  );
  return `mailto:${SITE.email}?subject=${subject}&body=${body}`;
}

function statusPill(p: WorkbenchProduct) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest",
        p.status === "live" && "border-go/40 bg-go/10 text-go",
        p.status === "built" && "border-ink bg-ink text-white",
        p.status === "workshop" && "border-ember/40 bg-ember/10 text-ember",
        p.status === "concept" && "border-ink/30 bg-ink text-white",
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {p.statusLabel}
    </span>
  );
}

function PlayButton({ p, className }: { p: WorkbenchProduct; className?: string }) {
  if (!p.playLink) return null;
  const cls = cn("btn-ember justify-center !py-2.5 !text-xs", className);
  return p.playLink.external ? (
    <a href={p.playLink.href} target="_blank" rel="noreferrer" className={cls}>
      <Play size={13} /> {p.playLink.label} <ExternalLink size={12} />
    </a>
  ) : (
    <Link to={p.playLink.href} className={cls}>
      <Play size={13} /> {p.playLink.label} <ArrowRight size={12} />
    </Link>
  );
}

export default function DoingNow() {
  const [open, setOpen] = useState<WorkbenchProduct | null>(null);
  const [shot, setShot] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function showProduct(p: WorkbenchProduct) {
    setShot(0);
    setOpen(p);
  }

  const bench = WORKBENCH.filter((p) => p.status !== "live");
  const shotsOf = (p: WorkbenchProduct) => [
    { src: p.image, caption: p.imageCaption },
    ...(p.gallery ?? []).filter((g) => g.src !== p.image),
  ];

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 md:px-8 md:pt-40">
      <SectionHead
        label="See what we're doing now"
        title={
          <>
            You bought the site. <Italic>Here&rsquo;s why people stay.</Italic>
          </>
        }
      >
        {/* End-of-purchase framing first: this is the page a new customer
            meets right after buying, and the poster everyone else finds
            from the home page, Pricing, and the menu. */}
        <span className="block">
          A Forge site is a one-time build you own outright — that never changes. But the shop
          doesn&rsquo;t stop at launch, and the monthly tiers are how you stay on the bench with us:
          media machinery, a site that&rsquo;s watched all month, memory that follows you between
          AIs, and a workshop full of things still being built. Scroll, tap a card, and poke
          around. What&rsquo;s live says so. What isn&rsquo;t, says that too.
        </span>
      </SectionHead>

      <Reveal className="-mt-4 mb-12 flex flex-wrap gap-2">
        {[
          ["#tiers", "The four tiers"],
          ["#live", "Try what's up right now"],
          ["#bench", "In the workshop"],
          ["#compare", "Compare every tier"],
        ].map(([href, label]) => (
          <a
            key={href}
            href={href}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-4 py-2 font-display text-xs font-bold transition-colors hover:border-ember hover:text-ember"
          >
            {label} <ChevronRight size={13} />
          </a>
        ))}
      </Reveal>

      {/* ── THE TIERS ───────────────────────────────────────────────── */}
      <div id="tiers" className="scroll-mt-28">
        <SectionHead
          label="Monthly tiers"
          title={
            <>
              Four ways to <Italic>stay with the forge.</Italic>
            </>
          }
        >
          <span className="block">
            Every tier stacks on the one below it. The difference is how much of the bench you get —
            and how early you see it being built.
          </span>
        </SectionHead>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {TIERS.map((tier, i) => (
            <Reveal key={tier.id} delay={i * 0.08}>
              <div
                className={cn(
                  "flex h-full flex-col rounded-[18px] border p-7",
                  tier.featured
                    ? "border-ember bg-ink text-white shadow-xl ring-2 ring-ember/30"
                    : "fm-card",
                )}
              >
                {tier.featured && (
                  <span className="mb-3 inline-flex w-max items-center gap-1.5 rounded-full bg-ember px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-white">
                    <Sparkles size={11} /> The sweet spot
                  </span>
                )}
                <p className={cn("mlabel", tier.featured && "on-dark")}>Monthly tier</p>
                <h3 className="font-display mt-2 text-3xl font-extrabold tracking-tight">
                  {TIER_NAMES[tier.id]}
                </h3>
                <p className={cn("mt-2 text-sm", tier.featured ? "text-white/75" : "text-muted")}>
                  {tier.blurb}
                </p>
                <p className="mt-5">
                  <span className="font-display text-5xl font-extrabold tracking-tight">
                    ${tierPrice(tier.id)}
                  </span>
                  <span className={cn("text-base font-medium", tier.featured ? "text-white/60" : "text-muted")}>
                    /month
                  </span>
                </p>
                <p
                  className={cn(
                    "mt-4 rounded-xl px-4 py-3 text-xs leading-relaxed",
                    tier.featured ? "bg-white/10 text-white/85" : "bg-ember/5 text-ink/80",
                  )}
                >
                  <strong>Added by email conversation.</strong> Email us about this tier and
                  we&rsquo;ll confirm what&rsquo;s included and your start date before anything is
                  charged — no card is taken on this page.
                </p>
                <ul className="mt-6 flex-1 space-y-2.5">
                  {tier.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2 text-sm">
                      <Check
                        size={15}
                        className={cn("mt-0.5 shrink-0", tier.featured ? "text-ember" : "text-go")}
                      />
                      <span className={tier.featured ? "text-white/85" : "text-ink/80"}>{perk}</span>
                    </li>
                  ))}
                </ul>
                <a
                  href={tierMailto(tier.id)}
                  className={cn("mt-7 w-full justify-center !py-2.5 !text-xs", tier.featured ? "btn-ember" : "btn-ghost")}
                >
                  <Mail size={13} /> Ask about {TIER_NAMES[tier.id]}
                </a>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-5">
          <p className="rounded-[18px] border border-dashed border-ember/50 bg-ember/5 px-7 py-5 text-sm leading-relaxed text-ink/80">
            <strong className="text-ink">The prices above are the published monthly tier prices</strong>{" "}
            — ${tierPrice("member")}/mo Member, ${tierPrice("builder")}/mo Builder, $
            {tierPrice("partner")}/mo Partner, ${tierPrice("founder")}/mo Founder Mode. Tiers are
            added by email conversation while recurring checkout is verified; nothing charges until
            we&rsquo;ve confirmed scope and start date with you. Also on the shelf: one-time builds
            from ${PAGE_PRICING[0].price}, and Sentinel as a standalone plan from $
            {SENTINEL_PLANS[0].price}/month with a 14-day trial — see{" "}
            <Link to="/pricing" className="font-display font-bold text-ember hover:underline">
              Pricing
            </Link>
            . Your exported site files stay yours either way.
          </p>
        </Reveal>
      </div>

      {/* ── TRY WHAT'S UP ───────────────────────────────────────────── */}
      <div id="live" className="mt-20 scroll-mt-28">
        <SectionHead
          label="No reading required"
          title={
            <>
              Try what&rsquo;s up <Italic>right now.</Italic>
            </>
          }
        >
          <span className="block">
            These are real and running today — this site&rsquo;s own Builder and Sentinel audit,
            plus the Memory Passport deployment. Go poke at them; that&rsquo;s the point.
          </span>
        </SectionHead>

        <div className="grid gap-5 md:grid-cols-3">
          {LIVE_NOW.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.08}>
              <article className="group flex h-full flex-col overflow-hidden rounded-[18px] border border-line bg-white transition-colors hover:border-ember">
                <button
                  type="button"
                  onClick={() => showProduct(p)}
                  className="relative block h-44 shrink-0 cursor-pointer overflow-hidden text-left"
                  aria-label={`Look closer at ${p.name}`}
                >
                  <img
                    src={p.image}
                    alt={p.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => ((e.target as HTMLImageElement).style.visibility = "hidden")}
                  />
                  <span className="absolute left-3 top-3">{statusPill(p)}</span>
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pb-3 pt-10 font-mono text-[10px] uppercase tracking-widest text-white">
                    Tap to look closer
                  </span>
                </button>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-display text-xl font-bold">{p.name}</h3>
                  <p className="mt-1 font-display text-xs font-bold text-ember">{p.tagline}</p>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{p.blurb}</p>
                  <p className="mt-4 font-mono text-[10px] uppercase tracking-widest text-muted">
                    Included in: {tierLabel(p.minTier)}
                  </p>
                  <PlayButton p={p} className="mt-4 w-full" />
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <p className="mt-5 text-center text-sm text-muted">
          Want the full tour first?{" "}
          <Link to="/templates" className="font-display font-bold text-ember hover:underline">
            Browse the template gallery
          </Link>{" "}
          — every preview there is a real site you can open in the Builder.
        </p>
      </div>

      {/* ── THE WORKSHOP ────────────────────────────────────────────── */}
      <div id="bench" className="mt-20 scroll-mt-28">
        <SectionHead
          label="The rest of the bench"
          title={
            <>
              Built, building, <Italic>and labeled honestly.</Italic>
            </>
          }
        >
          <span className="block">
            Everything else on the bench — finished systems and half-built ones alike, each labeled
            by what the code actually supports: <strong>Built</strong> means complete code in the
            shop, <strong>In development</strong> means real work still underway. Founder Mode
            includes the whole bench; lower tiers include the pieces named above. Tap any card for
            the close-up.
          </span>
        </SectionHead>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {bench.map((p, i) => (
            <Reveal key={p.id} delay={(i % 3) * 0.08}>
              <article className="group flex h-full flex-col overflow-hidden rounded-[18px] border border-line bg-white transition-colors hover:border-ember">
                <button
                  type="button"
                  onClick={() => showProduct(p)}
                  className="relative block h-40 shrink-0 cursor-pointer overflow-hidden text-left"
                  aria-label={`Look closer at ${p.name}`}
                >
                  <img
                    src={p.image}
                    alt={p.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => ((e.target as HTMLImageElement).style.visibility = "hidden")}
                  />
                  <span className="absolute left-3 top-3">{statusPill(p)}</span>
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pb-3 pt-10 font-mono text-[10px] uppercase tracking-widest text-white">
                    Tap to look closer
                  </span>
                </button>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-display text-lg font-bold">{p.name}</h3>
                  <p className="mt-1 font-display text-xs font-bold text-ember">{p.tagline}</p>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{p.blurb}</p>
                  <p className="mt-4 font-mono text-[10px] uppercase tracking-widest text-muted">
                    Included in: {tierLabel(p.minTier)}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>

      {/* ── COMPARE ─────────────────────────────────────────────────── */}
      <div id="compare" className="mt-20 scroll-mt-28">
        <SectionHead
          label="The reference table"
          title={
            <>
              Every tool, <Italic>every tier.</Italic>
            </>
          }
        >
          <span className="block">
            The whole bench on one card. A check means the tier includes it — tiers stack, so
            everything in a lower tier stays included above it.
          </span>
        </SectionHead>

        <Reveal>
          <div className="fm-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="fm-table w-full min-w-[760px]">
                <thead>
                  <tr>
                    <th>Tool</th>
                    <th className="!text-center">Member<br />${tierPrice("member")}/mo</th>
                    <th className="!text-center">Builder<br />${tierPrice("builder")}/mo</th>
                    <th className="!text-center">Partner<br />${tierPrice("partner")}/mo</th>
                    <th className="!text-center">Founder Mode<br />${tierPrice("founder")}/mo</th>
                  </tr>
                </thead>
                <tbody>
                  {WORKBENCH.map((p) => (
                    <tr key={p.id} className="transition-colors hover:bg-ember/5">
                      <td>
                        <button
                          type="button"
                          onClick={() => showProduct(p)}
                          className="text-left font-display font-bold hover:text-ember"
                        >
                          {p.name}
                        </button>
                        <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-widest text-muted">
                          {p.statusLabel}
                        </span>
                      </td>
                      {TIER_ORDER.map((t) => (
                        <td key={t} className="text-center">
                          {tierIncludes(p.minTier, t) ? (
                            <Check size={16} className="mx-auto text-go" aria-label={`Included in ${TIER_NAMES[t]}`} />
                          ) : (
                            <Minus size={16} className="mx-auto text-muted/50" aria-label={`Not in ${TIER_NAMES[t]}`} />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-line bg-paper-2/60 px-7 py-4 text-xs leading-relaxed text-muted">
              Status words mean what they say: <strong className="text-ink">live</strong> runs today
              somewhere you can open it, <strong className="text-ink">built</strong> is complete
              code in the shop (entry points, tests or verify scripts — Twin Labs&rsquo; 491-test
              suite was run green while this page was rewritten), and{" "}
              <strong className="text-ink">in development</strong> is real code still being
              finished. We&rsquo;d rather lose a sale to an honest label than win one to a fake screenshot.
            </p>
          </div>
        </Reveal>
      </div>

      {/* ── CLOSE ───────────────────────────────────────────────────── */}
      <Reveal className="mt-12">
        <div className="grain relative overflow-hidden rounded-[18px] bg-ink px-7 py-10 text-center text-white md:px-12">
          <p className="mlabel on-dark justify-center">Still yours, either way</p>
          <h2 className="font-display mx-auto mt-3 max-w-2xl text-3xl font-extrabold tracking-tight md:text-4xl">
            Buy the site once. <Italic>Stay for the bench.</Italic>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/75">
            Skipping a tier costs you nothing you already own — your exported files, your hosting
            choice, and your site stay yours. Staying just means the next thing on the bench is
            already in your corner when it lands.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <a href={`mailto:${SITE.email}?subject=${encodeURIComponent("Monthly tiers — which one fits me?")}`} className="btn-ember">
              <Mail size={16} /> Ask which tier fits
            </a>
            <Link to="/pricing" className="btn-ghost on-dark">
              <ShieldCheck size={16} /> See today's pricing
            </Link>
            <Link to="/builder" className="btn-ghost on-dark">
              <Hammer size={16} /> Back to the Builder
            </Link>
          </div>
          <p className="mt-6 font-mono text-[10px] uppercase tracking-widest text-white/50">
            Pictures: product art from our own project files, plus Forge shop photography where noted on each card.
          </p>
        </div>
      </Reveal>

      {/* ── CLOSE-UP POP-UP ─────────────────────────────────────────── */}
      {open && (
        <div
          className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-ink/70 px-4 py-8 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="workbench-title"
            className="relative w-full max-w-3xl overflow-hidden rounded-[20px] border border-line bg-paper text-ink shadow-2xl"
          >
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(null)}
              aria-label={`Close ${open.name}`}
              className="absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-muted transition-colors hover:border-ember hover:text-ember"
            >
              <X size={16} />
            </button>

            <div className="relative h-64 bg-ink sm:h-80">
              <img
                key={shotsOf(open)[shot]?.src}
                src={shotsOf(open)[shot]?.src}
                alt={open.name}
                className="h-full w-full object-cover"
                onError={(e) => ((e.target as HTMLImageElement).style.visibility = "hidden")}
              />
              <span className="absolute left-4 top-4">{statusPill(open)}</span>
            </div>
            <p className="border-b border-line bg-paper-2/60 px-6 py-3 font-mono text-[11px] leading-relaxed text-muted">
              {shotsOf(open)[shot]?.caption}
            </p>

            {shotsOf(open).length > 1 && (
              <div className="flex gap-2 overflow-x-auto border-b border-line px-6 py-3">
                {shotsOf(open).map((s, i) => (
                  <button
                    key={s.src}
                    type="button"
                    onClick={() => setShot(i)}
                    aria-label={`Show picture ${i + 1} of ${open.name}`}
                    aria-pressed={i === shot}
                    className={cn(
                      "h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-colors",
                      i === shot ? "border-ember" : "border-transparent opacity-70 hover:opacity-100",
                    )}
                  >
                    <img src={s.src} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="px-6 py-6 sm:px-8">
              <p className="mlabel ember flex items-center gap-2">
                <BadgeCheck size={13} /> Included in {tierLabel(open.minTier)}
              </p>
              <h3 id="workbench-title" className="font-display mt-2 text-3xl font-extrabold tracking-tight">
                {open.name}
              </h3>
              <p className="mt-1 font-display text-sm font-bold text-ember">{open.tagline}</p>
              <p className="mt-4 text-sm leading-relaxed text-ink/85">{open.blurb}</p>
              <ul className="mt-5 space-y-2.5">
                {open.points.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-ink/80">
                    <Check size={15} className="mt-0.5 shrink-0 text-go" /> {point}
                  </li>
                ))}
              </ul>
              {open.note && (
                <p className="mt-5 rounded-xl bg-paper-2 px-5 py-4 text-xs leading-relaxed text-muted">
                  {open.note}
                </p>
              )}
              <div className="mt-6 flex flex-wrap gap-3">
                <PlayButton p={open} />
                {open.visitLink && (
                  <a
                    href={open.visitLink.href}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-ghost justify-center !py-2.5 !text-xs"
                  >
                    <ExternalLink size={13} /> {open.visitLink.label}
                  </a>
                )}
                <a
                  href={`mailto:${SITE.email}?subject=${encodeURIComponent(`Tell me more about ${open.name}`)}`}
                  className="btn-ghost justify-center !py-2.5 !text-xs"
                >
                  <Mail size={13} /> Ask us about it
                </a>
                <Link to="/pricing" onClick={() => setOpen(null)} className="btn-ghost justify-center !py-2.5 !text-xs">
                  See pricing <ArrowRight size={12} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <noscript>
        <p className="mt-8 text-center text-sm text-muted">
          Email {SITE.email} for the tier list — Member (Media Engine), Builder (plus Forge Load),
          Partner (plus Sentinel, Memory Passport, Forge Flight), and Founder Mode (everything on
          the bench).
        </p>
      </noscript>
    </div>
  );
}
