import { Activity, ArrowRight, Clock, FileCheck, Handshake, Lock, MousePointerClick, Phone, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import IntakeQuiz from "../components/IntakeQuiz";
import HeadlinerGrid from "../components/HeadlinerGrid";
import { MLabel, Reveal, SectionHead, Italic } from "../components/ui";
import { SITE, priceFor } from "../config/site";
import { industryList, templates } from "../data/templates";

const marquee = [
  "Project-specific timing", "Build manifest", "Manual site audit", "Exportable site files", "You choose hosting",
  "Local repair preview",
];

const pains = [
  {
    icon: <Sparkles size={22} />,
    title: "Know what's included",
    body: "Compare the pages, content, support, and third-party services in any website quote. The details matter more than a broad promise.",
  },
  {
    icon: <Wrench size={22} />,
    title: "Agree on the scope",
    body: "A useful brief names the deliverables, price, and expected timing before work begins. We confirm those details project by project.",
  },
  {
    icon: <ShieldCheck size={22} />,
    title: "Plan the handoff",
    body: "Forge Mode provides exportable files; customers choose hosting. Hosting, maintenance, search ranking, and monitoring are separate considerations.",
  },
];

const steps = [
  { n: "01", title: "Pick a template", body: "Browse the available industry templates and page options. Preview a direction that could fit your business." },
  { n: "02", title: "Add your real details", body: "Enter your business name, contact information, and approved wording. Generated copy may contain invented prices, hours, testimonials, or claims—review every detail." },
  { n: "03", title: "Review & export", body: "Edit supported text and styling in Forge Mode, then export the files. Confirm the scope and delivery timing with us before a project begins." },
];

export default function Home() {
  // Keep the guided intake opt-in: visitors see the homepage first, and can
  // start the five-question preview from the primary hero action.
  const [quizOpen, setQuizOpen] = useState(false);

  return (
    <div>
      {/* ── HERO ─ */}
      <section className="grain relative flex min-h-[92vh] items-end overflow-hidden bg-ink text-white">
        <img src="/images/hero-forge.jpg" alt="" className="kenburns absolute inset-0 h-full w-full object-cover object-right opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/60" />
        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-20 pt-40 md:px-8">
          <MLabel dark>{SITE.city} — clear scope, useful handoff</MLabel>
          <h1 className="font-display mt-6 max-w-4xl text-5xl font-extrabold leading-[1.02] tracking-tight md:text-7xl lg:text-8xl">
            Your business deserves a website that looks like <Italic>you meant it.</Italic>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-white/90">
            Start with a site preview and downloadable files. We confirm scope, price, and delivery
            timing for each project. Sentinel is a free manual audit and local repair preview—not
            ongoing customer-site monitoring.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => setQuizOpen(true)} className="btn-ember">
              Answer 5 questions, see your site <ArrowRight size={16} />
            </button>
            <Link to="/sentinel" className="btn-ghost on-dark border-ember text-ember hover:bg-ember hover:text-white">
              <ShieldCheck size={16} /> Try Sentinel manual audit
            </Link>
            <a href={SITE.phoneHref} title={`Call or text ${SITE.phone}`} className="ml-1 flex items-center gap-2 font-mono text-xs tracking-widest text-white/70 hover:text-ember">
              <Phone size={14} /> {SITE.phone}
            </a>
          </div>
          <div className="mt-14 grid max-w-3xl grid-cols-4 gap-6 border-t border-white/15 pt-6">
            {[
              ["Per brief", "delivery timing"],
              ["1–10", "page options"],
              ["9", "manual audit checks"],
              ["$0", "manual Sentinel audit"],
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
              <p className="mlabel on-dark flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-ember" /> Forge Sentinel — Manual Audit Preview</p>
              <h2 className="font-display mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">Check the page. <Italic>Review the repair.</Italic></h2>
              <p className="mt-4 max-w-xl text-white/85">Run a free, manual audit on HTML you provide, then inspect a local repair preview. Scheduled monitoring, customer-site alerts, subscriptions, and automatic deployment are not live yet.</p>
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                <div className="rounded-[14px] border border-white/10 bg-white/5 p-4"><FileCheck size={20} className="text-ember" /><p className="font-display mt-2 text-sm font-bold">Build manifest</p><p className="mt-1 text-xs text-white/80">Optional section hashes travel with the generated HTML; they are not cryptographic signatures.</p></div>
                <div className="rounded-[14px] border border-white/10 bg-white/5 p-4"><Activity size={20} className="text-ember" /><p className="font-display mt-2 text-sm font-bold">Nine checks</p><p className="mt-1 text-xs text-white/80">Review link, image, accessibility, SEO, contact, performance, and security signals.</p></div>
                <div className="rounded-[14px] border border-white/10 bg-white/5 p-4"><Lock size={20} className="text-ember" /><p className="font-display mt-2 text-sm font-bold">Repair preview</p><p className="mt-1 text-xs text-white/80">Download a patched copy for review. Sentinel does not deploy changes to a live site.</p></div>
              </div>
              <div className="mt-8 flex gap-4">
                <Link to="/sentinel" className="btn-ember">Try free manual audit <ArrowRight size={16} /></Link>
                <Link to="/pricing" className="btn-ghost on-dark">See build pricing</Link>
              </div>
            </div>
            <div className="rounded-[18px] border border-white/10 bg-white/5 p-6">
              <p className="font-mono text-[11px] uppercase tracking-widest text-white/60">Current Sentinel preview</p>
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-ink-3 p-4"><p className="font-display text-2xl font-bold text-ember">9</p><p className="font-mono text-[10px] uppercase">checks</p></div>
                <div className="rounded-xl bg-ink-3 p-4"><p className="font-display text-2xl font-bold text-ember">2 MB</p><p className="font-mono text-[10px] uppercase">input cap</p></div>
                <div className="rounded-xl bg-ink-3 p-4"><p className="font-display text-2xl font-bold text-ember">Free</p><p className="font-mono text-[10px] uppercase">manual scan</p></div>
              </div>
              <div className="mt-4 rounded-xl bg-ember/10 p-4">
                <p className="font-display text-xs font-bold text-ember">Availability</p>
                <ul className="mt-2 space-y-1 font-mono text-[11px] text-white/85">
                  <li>• Free manual HTML audit in this browser</li>
                  <li>• Public URL scan requires the separate Forge API</li>
                  <li>• Scheduled monitoring and email alerts are not live</li>
                  <li>• $29 / $79 / $199 plans are planned, not sold</li>
                </ul>
              </div>
              <p className="mt-4 font-mono text-[10px] uppercase tracking-widest text-white/80">Demo page — no customer site is monitored by this preview.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── PAINS ── */}
      <section className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
        <SectionHead
          label="What to look for"
          title={<>A good website project starts with <Italic>clear answers.</Italic></>}
        >
          Ask what is included, when work is expected, who keeps the files, and what happens after launch.
          Here is how Forge Mode approaches those questions.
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

      {/* ── READY-TO-PERSONALIZE HEADLINERS ── */}
      <section className="border-y border-line bg-paper-2/50">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <SectionHead label="Forge Mode Headliners" title={<>Original builds. <Italic>Pick your page size.</Italic></>}>
              Four distinct South Louisiana starting points—not sister-site clones. Each opens in the Builder with its 3-, 4-, 7-, or 10-page package selected.
            </SectionHead>
            <Link to="/headliners" className="btn-ghost mb-14 shrink-0">
              Explore all four <ArrowRight size={15} />
            </Link>
          </div>
          <HeadlinerGrid />
          <p className="mt-5 text-xs leading-relaxed text-muted">
            Sample business details and reviews are illustrative. Replace and verify them before publishing; current prices are one-time build prices, with scope and delivery timing confirmed per project.
          </p>
        </div>
      </section>

      {/* ── TEMPLATE STRIP ── */}
      <section className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead label="Template gallery" title={<>{industryList().length} industries. <Italic>{templates.length} directions.</Italic> One to ten pages.</>}>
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
              <MLabel dark>The Builder + manual Sentinel audit</MLabel>
              <h2 className="font-display mt-4 text-4xl font-extrabold tracking-tight md:text-6xl">
                Edit supported content. <Italic>Keep your files.</Italic> Check a page with Sentinel.
              </h2>
              <p className="mt-6 max-w-lg text-white/90">
                Use Forge Mode to edit supported text and styling, then export your files. Sentinel
                can manually inspect supplied HTML and preview repairs; it does not monitor or deploy
                to your live site.
              </p>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <div className="fm-card-dark p-5">
                  <MousePointerClick size={20} className="text-ember" />
                  <p className="font-display mt-3 font-bold">One-time buy</p>
                  <p className="mt-2 text-sm text-white/80">Edit supported text and styling in the Builder, export the agreed files, and choose where to host them. A non-cryptographic manifest is included.</p>
                </div>
                <div className="fm-card-dark p-5">
                  <Handshake size={20} className="text-ember" />
                  <p className="font-display mt-3 font-bold">Sentinel manual audit</p>
                  <p className="mt-2 text-sm text-white/80">Free local audit and repair preview. Scheduled scans, hosted alerts, and auto-deployment are planned, not available.</p>
                </div>
              </div>
            </div>
            <Reveal delay={0.15}>
              <div className="overflow-hidden rounded-[18px] border border-line-dark shadow-2xl">
                <div className="browser-bar flex items-center gap-2 px-4 py-3">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
                  <span className="ml-3 rounded-md bg-ink-3 px-3 py-1 font-mono text-[10px] text-white/60">DEMO — sample page audit · illustrative score</span>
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
            <p className="mlabel ember mx-auto justify-center">Start with a clear brief</p>
            <h2 className="font-display mx-auto mt-5 max-w-3xl text-4xl font-extrabold tracking-tight md:text-6xl">
              “{SITE.slogan}”
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-muted">
              We confirm scope and delivery timing project by project. Sentinel's free manual audit
              is separate from paid site work; ongoing monitoring is not available. Call or text us
              and leave a message if we miss you.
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

      <IntakeQuiz open={quizOpen} onClose={() => setQuizOpen(false)} />
    </div>
  );
}
