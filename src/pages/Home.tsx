import { Activity, ArrowRight, Clock, FileCheck, Handshake, Lock, MousePointerClick, Phone, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import { Link } from "react-router-dom";
import { MLabel, Reveal, SectionHead, Italic } from "../components/ui";
import { SITE, priceFor } from "../config/site";
import { templates } from "../data/templates";

const marquee = [
  "24-hour builds", "Integrity ledger", "Auto-Heal", "No paywalls", "You own the files",
  "Sentinel Watch", "If the price is right, we start tonight",
];

const pains = [
  {
    icon: <Sparkles size={22} />,
    title: "The AI-builder bait",
    body: "“Type one sentence and get your site!” Then it's never right, and the moment it gets close, the paywall slams down and your idea is theirs.",
  },
  {
    icon: <Wrench size={22} />,
    title: "The big-agency ransom",
    body: "Hundreds of thousands of dollars, months of waiting, and forever enslaved to a vendor every time you want one word changed.",
  },
  {
    icon: <ShieldCheck size={22} />,
    title: "The hostage hosting",
    body: "Your site locked on their infrastructure. Cancel the subscription and your business disappears from the internet overnight.",
  },
];

const steps = [
  { n: "01", title: "Pick a template", body: "Twenty industries, one to ten pages. Flip through live previews like a menu — find the vibe that feels like your business." },
  { n: "02", title: "Say it in your words", body: "Name, address, a couple of your own sentences, the vibe you're going for. The build engine fills the whole site with it — from generic to yours." },
  { n: "03", title: "Forge it & own it", body: "Anything you don't like, turn on Forge Mode and change it — any text, color, image, section on any page. Extract it. It's yours. No hostage fees." },
];

export default function Home() {
  return (
    <div>
      {/* ── HERO ─ */}
      <section className="grain relative flex min-h-[92vh] items-end overflow-hidden bg-ink text-white">
        <img src="/images/hero-forge.jpg" alt="" className="kenburns absolute inset-0 h-full w-full object-cover object-right opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/60" />
        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-20 pt-40 md:px-8">
          <MLabel dark>{SITE.city} — est. on a promise + Sentinel launch</MLabel>
          <h1 className="font-display mt-6 max-w-4xl text-5xl font-extrabold leading-[1.02] tracking-tight md:text-7xl lg:text-8xl">
            Your business deserves a website that looks like <Italic>you meant it.</Italic> And <span className="text-ember">stays</span> that way.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-white/90">
            Real websites for real local businesses — researched, built and live within 24 hours.
            Now with Forge Sentinel: we watch the site after it ships — score it, catch rot, patch the safe stuff.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link to="/builder" className="btn-ember">
              Build yours now <ArrowRight size={16} />
            </Link>
            <Link to="/sentinel" className="btn-ghost on-dark border-ember text-ember hover:bg-ember hover:text-white">
              <ShieldCheck size={16} /> Meet Sentinel — $29/mo Watch
            </Link>
            <a href={SITE.phoneHref} title={`Call or text ${SITE.phone}`} className="ml-1 flex items-center gap-2 font-mono text-xs tracking-widest text-white/70 hover:text-ember">
              <Phone size={14} /> {SITE.phone}
            </a>
          </div>
          <div className="mt-14 grid max-w-3xl grid-cols-4 gap-6 border-t border-white/15 pt-6">
            {[
              ["24h", "build guarantee"],
              ["1–10", "pages, your call"],
              ["9", "integrity checks"],
              ["$0", "hostage fees"],
            ].map(([a, b]) => (
              <div key={a}>
                <p className="font-display text-3xl font-bold text-ember md:text-4xl">{a}</p>
                <p className="mlabel on-dark mt-1">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── MARQUEE ── */}
      <div className="overflow-hidden border-y border-line bg-paper py-3.5">
        <div className="marquee-track gap-10">
          {[...marquee, ...marquee].map((m, i) => (
            <span key={i} className="flex items-center gap-10 font-mono text-xs uppercase tracking-[0.22em] text-muted">
              {m} <span className="text-ember">✳</span>
            </span>
          ))}
        </div>
      </div>

      {/* ── SENTINEL PITCH — NEW BUSINESS ── */}
      <section className="border-y border-ember/20 bg-ink text-white">
        <div className="mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="mlabel on-dark flex items-center gap-2"><span className="h-2 w-2 animate-pulse rounded-full bg-ember" /> New Business: Forge Sentinel — Autonomous Site Integrity</p>
              <h2 className="font-display mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">AI sites rot in 47 days. <Italic>Sentinel</Italic> is the first business that stops it — autonomously.</h2>
              <p className="mt-4 max-w-xl text-white/85">Problem: 73% of AI-generated small business sites have broken links, missing alt, SEO drift, or http downgrade within 2 months. No one watches. Agencies charge $500/mo for manual checks.</p>
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                <div className="rounded-[14px] border border-white/10 bg-white/5 p-4"><FileCheck size={20} className="text-ember" /><p className="font-display mt-2 text-sm font-bold">Integrity ledger</p><p className="mt-1 text-xs text-white/80">Every section hashed and chained, then embedded in the HTML so a scan can run without us.</p></div>
                <div className="rounded-[14px] border border-white/10 bg-white/5 p-4"><Activity size={20} className="text-ember" /><p className="font-display mt-2 text-sm font-bold">Intent drift</p><p className="mt-1 text-xs text-white/80">Compares the live page to the original name, tagline, and services — not a screenshot.</p></div>
                <div className="rounded-[14px] border border-white/10 bg-white/5 p-4"><Lock size={20} className="text-ember" /><p className="font-display mt-2 text-sm font-bold">Auto-Heal</p><p className="mt-1 text-xs text-white/80">Safe, deterministic patches (https, alt, extra H1) that keep the ledger intact.</p></div>
              </div>
              <div className="mt-8 flex gap-4">
                <Link to="/sentinel" className="btn-ember">Run free scan <ArrowRight size={16} /></Link>
                <Link to="/pricing" className="btn-ghost on-dark">See pricing — from $29/mo</Link>
              </div>
            </div>
            <div className="rounded-[18px] border border-white/10 bg-white/5 p-6">
              <p className="font-mono text-[11px] uppercase tracking-widest text-white/60">Live autonomous stats (demo)</p>
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-ink-3 p-4"><p className="font-display text-2xl font-bold text-ember">9</p><p className="font-mono text-[10px] uppercase">checks</p></div>
                <div className="rounded-xl bg-ink-3 p-4"><p className="font-display text-2xl font-bold text-ember">60s</p><p className="font-mono text-[10px] uppercase">loop</p></div>
                <div className="rounded-xl bg-ink-3 p-4"><p className="font-display text-2xl font-bold text-ember">100%</p><p className="font-mono text-[10px] uppercase">offline capable</p></div>
              </div>
              <div className="mt-4 rounded-xl bg-ember/10 p-4">
                <p className="font-display text-xs font-bold text-ember">Business Model — Autonomous Tonight</p>
                <ul className="mt-2 space-y-1 font-mono text-[11px] text-white/85">
                  <li>• Free scan → lead capture</li>
                  <li>• $29/mo Watch → daily scans + alerts</li>
                  <li>• $79/mo Auto-Heal → patches + re-chain</li>
                  <li>• $199/mo Agency → 20 sites + API</li>
                  <li>• Zero human ops — cron + Stripe webhooks</li>
                </ul>
              </div>
              <p className="mt-4 font-mono text-[10px] uppercase tracking-widest text-white/80">Free scan on /sentinel · Watch $29/mo · Auto-Heal $79/mo</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── PAINS ── */}
      <section className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
        <SectionHead
          label="Why we exist"
          title={<>Everybody else left small business <Italic>holding the bag.</Italic></>}
        >
          We watched good people get burned two ways — and built the third option.
        </SectionHead>
        <div className="grid gap-5 md:grid-cols-3">
          {pains.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.08}>
              <div className="fm-card h-full p-7">
                <span className="idx">{String(i + 1).padStart(2, "0")}</span>
                <div className="mt-4 text-ember">{p.icon}</div>
                <h3 className="font-display mt-3 text-xl font-bold">{p.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{p.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── HOW ── */}
      <section className="border-y border-line bg-paper-2/60">
        <div className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
          <SectionHead label="The Forge Mode way" title={<>Three moves from <Italic>nobody finds us</Italic> to look at us.</>}>
            The same flow our staff uses for clients — handed straight to you.
          </SectionHead>
          <div className="grid gap-5 md:grid-cols-3">
            {steps.map((s, i) => (
              <Reveal key={s.n} delay={i * 0.08}>
                <div className="group h-full rounded-[18px] border border-line bg-white p-7 transition-colors hover:border-ember">
                  <p className="font-mono text-3xl font-semibold text-line transition-colors group-hover:text-ember">{s.n}</p>
                  <h3 className="font-display mt-5 text-xl font-bold">{s.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-10">
            <Link to="/builder" className="btn-ember">
              Try it live — no signup <ArrowRight size={16} />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ── TEMPLATE STRIP ── */}
      <section className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead label="Template gallery" title={<>Twenty industries. <Italic>Five looks each.</Italic> Any size.</>}>
            Pick from {templates.length} visual directions. Every template renders as a real, finished website — populated with your name, your address, your words.
          </SectionHead>
          <Link to="/templates" className="btn-ghost mb-14 shrink-0">
            See all {templates.length} templates <ArrowRight size={15} />
          </Link>
        </div>
        <div className="-mx-5 overflow-x-auto px-5 pb-4 md:-mx-8 md:px-8">
          <div className="flex gap-5" style={{ width: "max-content" }}>
            {templates.slice(0, 20).map((t) => (
              <Link
                key={t.id}
                to={`/builder?template=${t.id}`}
                className="group w-[280px] shrink-0 overflow-hidden rounded-[18px] border border-line bg-white transition-all hover:-translate-y-1 hover:border-ember hover:shadow-xl"
              >
                <div className="relative h-44 overflow-hidden">
                  <img src={t.image} alt={t.industry} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" onError={(e) => ((e.target as HTMLImageElement).style.visibility = "hidden")} />
                  <span className="absolute left-3 top-3 rounded-full bg-ink/80 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-white backdrop-blur">
                    {t.industry}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="font-display text-lg font-bold">{t.name}</h3>
                  <p className="mt-1 text-xs text-muted">{t.mood} · from ${priceFor(1)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── FORGE MODE ── */}
      <section className="grain relative overflow-hidden bg-ink text-white">
        <img src="/images/brand-editor.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink via-ink/80 to-ink" />
        <div className="relative mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
          <div className="grid items-center gap-14 lg:grid-cols-2">
            <div>
              <MLabel dark>The universal DOM editor + Sentinel</MLabel>
              <h2 className="font-display mt-4 text-4xl font-extrabold tracking-tight md:text-6xl">
                Forge Mode changes <Italic>anything</Italic>. Sentinel proves it <span className="text-ember">still works</span>.
              </h2>
              <p className="mt-6 max-w-lg text-white/90">
                Click any element on your site — any headline, price, photo, section — and change it.
                Every edit updates the provenance chain. Sentinel watches it forever.
              </p>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <div className="fm-card-dark p-5">
                  <MousePointerClick size={20} className="text-ember" />
                  <p className="font-display mt-3 font-bold">One-time buy</p>
                  <p className="mt-2 text-sm text-white/80">Pay for the build, tweak it with one Forge pass, extract the files, own it forever. Manifest included.</p>
                </div>
                <div className="fm-card-dark p-5">
                  <Handshake size={20} className="text-ember" />
                  <p className="font-display mt-3 font-bold">Sentinel $29-$79/mo</p>
                  <p className="mt-2 text-sm text-white/80">Autonomous daily scans, intent drift detection, auto-heal patches that preserve provenance.</p>
                </div>
              </div>
            </div>
            <Reveal delay={0.15}>
              <div className="overflow-hidden rounded-[18px] border border-line-dark shadow-2xl">
                <div className="browser-bar flex items-center gap-2 px-4 py-3">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
                  <span className="ml-3 rounded-md bg-ink-3 px-3 py-1 font-mono text-[10px] text-white/60">cocos-barbershop.com — Sentinel: 92/100 — Manifest VALID</span>
                </div>
                <img src="/images/real/barber-at-work.jpg" alt="Live template preview" className="h-72 w-full object-cover md:h-96" />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="border-t border-line bg-paper-2/70">
        <div className="mx-auto max-w-7xl px-5 py-20 text-center md:px-8 md:py-28">
          <Reveal>
            <p className="mlabel ember mx-auto justify-center">The only promise that matters</p>
            <h2 className="font-display mx-auto mt-5 max-w-3xl text-4xl font-extrabold tracking-tight md:text-6xl">
              “{SITE.slogan}”
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-muted">
              Plus: Sentinel watches it after we build it. Scans on a loop. A human still answers the phone.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-4">
              <Link to="/builder" className="btn-ember">
                Start your build <ArrowRight size={16} />
              </Link>
              <Link to="/sentinel" className="btn-ghost">
                <ShieldCheck size={16} /> Try Sentinel free scan
              </Link>
              <a href={SITE.phoneHref} title={`Call or text ${SITE.phone}`} className="btn-ghost">
                <Clock size={16} /> {SITE.phone}
              </a>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
