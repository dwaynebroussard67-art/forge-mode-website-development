import { ArrowRight, Clock, Handshake, MousePointerClick, Phone, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import { Link } from "react-router-dom";
import { MLabel, Reveal, SectionHead, Italic } from "../components/ui";
import { SITE, priceFor } from "../config/site";
import { templates } from "../data/templates";

const marquee = [
  "24-hour builds", "Locally owned clients only", "No paywalls", "You own the files",
  "Real humans answer", "Forge Mode on every site", "If the price is right, we start tonight",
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
  { n: "01", title: "Pick a template", body: "Twelve industries, one to ten pages. Flip through live previews like a menu — find the vibe that feels like your business." },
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
          <MLabel dark>{SITE.city} — est. on a promise</MLabel>
          <h1 className="font-display mt-6 max-w-4xl text-5xl font-extrabold leading-[1.02] tracking-tight md:text-7xl lg:text-8xl">
            Your business deserves a website that looks like <Italic>you meant it.</Italic>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-white/75">
            Real websites for real local businesses — researched, built and live within 24 hours.
            No Silicon Valley ransom. No AI paywall games. A human answers the phone.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link to="/builder" className="btn-ember">
              Build yours now <ArrowRight size={16} />
            </Link>
            <Link to="/templates" className="btn-ghost on-dark text-white">
              Flip through templates
            </Link>
            <a href={SITE.phoneHref} title={`Call or text ${SITE.phone}`} className="ml-1 flex items-center gap-2 font-mono text-xs tracking-widest text-white/70 hover:text-ember">
              <Phone size={14} /> {SITE.phone}
            </a>
          </div>
          <div className="mt-14 grid max-w-2xl grid-cols-3 gap-6 border-t border-white/15 pt-6">
            {[
              ["24h", "build guarantee"],
              ["1–10", "pages, your call"],
              ["$0", "hostage fees, forever"],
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
          <SectionHead label="Template gallery" title={<>Twelve industries. <Italic>Any size.</Italic> One to ten pages.</>}>
            Every template renders as a real, finished website — populated with your name, your address, your words.
          </SectionHead>
          <Link to="/templates" className="btn-ghost mb-14 shrink-0">
            See all {templates.length} templates <ArrowRight size={15} />
          </Link>
        </div>
        <div className="-mx-5 overflow-x-auto px-5 pb-4 md:-mx-8 md:px-8">
          <div className="flex gap-5" style={{ width: "max-content" }}>
            {templates.map((t) => (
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
              <MLabel dark>The universal DOM editor</MLabel>
              <h2 className="font-display mt-4 text-4xl font-extrabold tracking-tight md:text-6xl">
                Forge Mode changes <Italic>anything</Italic> on any page.
              </h2>
              <p className="mt-6 max-w-lg text-white/70">
                Click any element on your site — any headline, price, photo, section — and change it.
                Buy it once with a single Forge pass, or join the membership and edit forever.
                Either way the files are yours.
              </p>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <div className="fm-card-dark p-5">
                  <MousePointerClick size={20} className="text-ember" />
                  <p className="font-display mt-3 font-bold">One-time buy</p>
                  <p className="mt-2 text-sm text-white/60">Pay for the build, tweak it with one Forge pass, extract the files, own it forever.</p>
                </div>
                <div className="fm-card-dark p-5">
                  <Handshake size={20} className="text-ember" />
                  <p className="font-display mt-3 font-bold">Membership · $49/mo</p>
                  <p className="mt-2 text-sm text-white/60">Unlimited Forge Mode. Change anything, anytime, as often as you like.</p>
                </div>
              </div>
            </div>
            <Reveal delay={0.15}>
              <div className="overflow-hidden rounded-[18px] border border-line-dark shadow-2xl">
                <div className="browser-bar flex items-center gap-2 px-4 py-3">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
                  <span className="ml-3 rounded-md bg-ink-3 px-3 py-1 font-mono text-[10px] text-white/60">cocos-barbershop.com — Forge Mode ON</span>
                </div>
                <img src="/images/real/barber-at-work.jpg" alt="Live template preview" className="h-72 w-full object-cover md:h-96" />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── REAL PEOPLE ── */}
      <section className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
        <SectionHead label="Real people, real businesses" title={<>Built for the folks who <Italic>answer their own phone.</Italic></>}>
          Privately owned. Established. Underserved by the internet — until now. That's who we build for.
        </SectionHead>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { img: "/images/real/owners-at-counter.jpg", name: "Lena & Marc D.", biz: "Café owners, 11 years in", quote: "We had a Facebook page and a prayer. Now the regulars send people to the website." },
            { img: "/images/real/barber-shop-floor.jpg", name: "Coco", biz: "Barber, one chair and a line out the door", quote: "They put my name, my words, my shop on it. It feels like me." },
            { img: "/images/real/contractor-site.jpg", name: "R. Fontenot", biz: "Roofing, 20+ years", quote: "Twenty years of word of mouth, finally written down where Google can see it." },
          ].map((t, i) => (
            <Reveal key={t.name} delay={i * 0.08}>
              <figure className="fm-card overflow-hidden">
                <div className="h-56 overflow-hidden">
                  <img src={t.img} alt={t.name} className="h-full w-full object-cover" />
                </div>
                <figcaption className="p-6">
                  <p className="font-serifit text-lg italic leading-snug text-ink">“{t.quote}”</p>
                  <p className="font-display mt-4 text-sm font-bold">{t.name}</p>
                  <p className="text-xs text-muted">{t.biz}</p>
                </figcaption>
              </figure>
            </Reveal>
          ))}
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
              Call at 3 AM and somebody will answer. If we miss, we check messages often.
              And if the price is right — we start tonight.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-4">
              <Link to="/builder" className="btn-ember">
                Start your build <ArrowRight size={16} />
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
