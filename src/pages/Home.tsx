import { Activity, ArrowRight, Clock, FileCheck, Handshake, Lock, MousePointerClick, Mail, ShieldCheck, Sparkles, Wrench, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import IntakeQuiz from "../components/IntakeQuiz";
import HeadlinerGrid from "../components/HeadlinerGrid";
import { AssistantChatInline } from "../components/SalesAssistant";
import { MLabel, Reveal, SectionHead, Italic } from "../components/ui";
import { SITE, priceFor } from "../config/site";
import { industryList, templates } from "../data/templates";

const marquee = [
  "Project-specific timing", "Build manifest", "Manual site audit", "Exportable site files", "You choose hosting",
  "Local repair preview",
];

/* Gemini-style flow rows behind the opening: two rows of oversized site
   previews traveling across the whole hero — one left, one right.
   Real templates from the catalog, framed alternately as a browser
   window and a phone, so the boxes read as website / web app / mobile.
   Pure decoration (aria-hidden); Sparkle's chat sits in front. */
function flowRow(start: number, step: number) {
  return Array.from({ length: 6 }, (_, i) => templates[(start + i * step) % templates.length]);
}
const flowRowA = flowRow(0, 9);
const flowRowB = flowRow(4, 11);

function FlowCard({ t, phone = false }: { t: (typeof templates)[number]; phone?: boolean }) {
  if (phone) {
    return (
      <div className="mr-5 w-[168px] shrink-0 rotate-[2deg] overflow-hidden rounded-[26px] border-[5px] border-white/25 bg-black shadow-2xl md:w-[188px]">
        <div className="relative h-[248px] md:h-[268px]">
          <img src={t.image} alt="" loading="lazy" className="h-full w-full object-cover" onError={(e) => ((e.target as HTMLImageElement).style.visibility = "hidden")} />
          <span className="absolute left-1/2 top-2 h-4 w-14 -translate-x-1/2 rounded-full bg-black/70" aria-hidden="true" />
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 pb-3 pt-10">
            <span className="block font-display text-sm font-bold leading-tight text-white">{t.name}</span>
            <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.18em] text-ember">{t.industry} · Mobile</span>
          </span>
        </div>
      </div>
    );
  }
  return (
    <div className="mr-5 w-[292px] shrink-0 -rotate-[1.5deg] overflow-hidden rounded-2xl border border-white/20 bg-ink-3 shadow-2xl md:w-[340px]">
      <div className="flex items-center gap-1.5 bg-black/50 px-3 py-2">
        <span className="h-2 w-2 rounded-full bg-[#ff5f57]" />
        <span className="h-2 w-2 rounded-full bg-[#febc2e]" />
        <span className="h-2 w-2 rounded-full bg-[#28c840]" />
        <span className="ml-2 truncate font-mono text-[9px] uppercase tracking-widest text-white/60">
          {t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.forge-mode.site
        </span>
      </div>
      <div className="relative h-36 overflow-hidden md:h-[168px]">
        <img src={t.image} alt="" loading="lazy" className="h-full w-full object-cover" onError={(e) => ((e.target as HTMLImageElement).style.visibility = "hidden")} />
        <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 font-mono text-[9px] uppercase tracking-widest text-white backdrop-blur">
          {t.industry}
        </span>
      </div>
      <div className="flex items-center justify-between px-4 py-3">
        <div>
          <p className="font-display text-base font-bold leading-tight text-white">{t.name}</p>
          <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-white/55">{t.mood} · Website</p>
        </div>
        <span className="h-2 w-2 shrink-0 rounded-full bg-ember" aria-hidden="true" />
      </div>
    </div>
  );
}

const pains = [
  {
    icon: <Sparkles size={22} />,
    title: "Know what's included",
    body: "Compare the pages, content, support, and third-party services in any website quote. The details matter more than a broad promise.",
    image: "/images/real/contractor-site.jpg",
    alt: "A job site where every task is on the list before work starts",
  },
  {
    icon: <Wrench size={22} />,
    title: "Agree on the scope",
    body: "A useful brief names the deliverables, price, and expected timing before work begins. We confirm those details project by project.",
    image: "/images/real/team-meeting.jpg",
    alt: "Agreeing on scope around the table before any work begins",
  },
  {
    icon: <ShieldCheck size={22} />,
    title: "Plan the handoff",
    body: "Forge Mode provides exportable files; customers choose hosting. Hosting, maintenance, search ranking, and monitoring are separate considerations.",
    image: "/images/real/team-collab.jpg",
    alt: "Handing over files the customer keeps",
  },
];

const steps = [
  { n: "01", title: "Pick a template", body: "Browse the available industry templates and page options. Preview a direction that could fit your business.", image: "/images/apps/app-trio-devices.jpg", alt: "The same site previewed on phone, tablet, and desktop" },
  { n: "02", title: "Add your real details", body: "Enter your business name, contact information, and approved wording. Generated copy may contain invented prices, hours, testimonials, or claims—review every detail.", image: "/images/real/owners-at-counter.jpg", alt: "Owners giving their real business details at the counter" },
  { n: "03", title: "Review & export", body: "Edit supported text and styling in Forge Mode, then export the files. Confirm the scope and delivery timing with us before a project begins.", image: "/images/brand-craft.jpg", alt: "Reviewing the finished build before export" },
];

export default function Home() {
  // Lead with the sites customers can browse. The optional guided path only
  // opens when a visitor asks what the five-question route is.
  const [guidedPromptOpen, setGuidedPromptOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const guidedPromptRef = useRef<HTMLDivElement>(null);
  const guidedPromptTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!guidedPromptOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    guidedPromptRef.current?.querySelector<HTMLElement>("button, a[href]")?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setGuidedPromptOpen(false);
        guidedPromptTriggerRef.current?.focus();
        return;
      }
      if (event.key === "Tab") {
        const controls = guidedPromptRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]");
        if (!controls?.length) return;
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [guidedPromptOpen]);

  function closeGuidedPrompt() {
    setGuidedPromptOpen(false);
    guidedPromptTriggerRef.current?.focus();
  }

  function startGuidedQuiz() {
    setGuidedPromptOpen(false);
    setQuizOpen(true);
  }

  return (
    <div>
      {/* ── HERO ─ */}
      <section className="grain relative flex min-h-svh items-center overflow-hidden bg-ink text-white">
        {/* Gemini-style opening: two rows of big site-preview boxes flowing
            across the whole screen behind Sparkle's chat — top row traveling
            left, bottom row traveling right. The chat box stays the first
            thing you read; the boxes are the moving backdrop. */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,77,18,0.14),transparent_55%)]" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute left-0 top-[4.5rem] w-full opacity-70 [-webkit-mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)] [mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)] md:top-20">
            <div className="fm-flow-left flex w-max items-start">
              {[...flowRowA, ...flowRowA].map((t, i) => (
                <FlowCard key={`a-${i}`} t={t} phone={i % 3 === 1} />
              ))}
            </div>
          </div>
          <div className="absolute bottom-4 left-0 w-full opacity-70 [-webkit-mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)] [mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)] md:bottom-8">
            <div className="fm-flow-right flex w-max items-start">
              {[...flowRowB, ...flowRowB].map((t, i) => (
                <FlowCard key={`b-${i}`} t={t} phone={i % 3 === 2} />
              ))}
            </div>
          </div>
          {/* Scrims keep the center readable while the boxes cover the screen */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(13,13,16,0.85)_0%,rgba(13,13,16,0.6)_42%,rgba(13,13,16,0.28)_68%,rgba(13,13,16,0.6)_100%)]" />
          <div className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-ink/85 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-ink via-ink/50 to-transparent" />
        </div>
        {[
          ["8%", "18%", "0s"], ["18%", "72%", "1.6s"], ["84%", "24%", "0.9s"],
          ["92%", "64%", "2.3s"], ["70%", "10%", "1.2s"], ["28%", "88%", "2.8s"],
        ].map(([left, top, delay], i) => (
          <span key={i} className="fm-build-float absolute text-ember/50" style={{ left, top, animationDelay: delay }} aria-hidden="true">
            <Sparkles size={i % 2 ? 16 : 22} />
          </span>
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/40" aria-hidden="true" />

        <div className="relative z-10 mx-auto w-full max-w-4xl px-5 pb-20 pt-36 text-center md:px-8">
          <MLabel dark>{SITE.city} — clear scope, useful handoff</MLabel>
          <h1 className="font-display mx-auto mt-6 max-w-3xl text-5xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">
            Your business deserves a website that looks like <Italic>you meant it.</Italic>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-white/85">
            <Sparkles size={16} className="mr-1 inline-block align-[-2px] text-ember" aria-hidden="true" />
            <strong className="text-white">Sparkle is waiting to answer any question</strong> — ask below, or tap one of the questions under the box.
          </p>

          {/* The chat box: the first thing on the page, dead center. The
              starter questions render OUTSIDE the box, underneath it. */}
          <div className="mx-auto mt-8 max-w-3xl text-left">
            <AssistantChatInline />
          </div>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link to="/quickstart" className="btn-ember">
              Start your site — under 2 minutes <ArrowRight size={16} />
            </Link>
            <Link to="/templates" className="btn-ghost on-dark border-white/35 text-white hover:border-ember hover:bg-ember hover:text-white">
              Browse all templates
            </Link>
            <a href={SITE.contactHref} title={`Email ${SITE.email}`} className="ml-1 flex items-center gap-2 font-mono text-xs tracking-widest text-white/70 hover:text-ember">
              <Mail size={14} /> {SITE.email}
            </a>
          </div>
          <button
            ref={guidedPromptTriggerRef}
            type="button"
            onClick={() => setGuidedPromptOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={guidedPromptOpen}
            aria-controls="guided-start-prompt"
            className="mt-5 inline-flex items-center gap-2 font-mono text-xs text-white/65 underline decoration-white/30 underline-offset-4 transition-colors hover:text-white"
          >
            <Sparkles size={13} className="text-ember" /> Prefer a guided start? See the optional 5-question path.
          </button>
          <div className="mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-6 border-t border-white/15 pt-6 sm:grid-cols-4">
            {[
              ["Per brief", "delivery timing"],
              ["1–10", "page options"],
              ["9", "manual audit checks"],
              ["$29+", "Sentinel monitoring /mo"],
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
              <p className="mlabel on-dark flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-ember" /> Forge Sentinel — Monitoring + Manual Audit</p>
              <h2 className="font-display mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">Watch the page. <Italic>Approve the repair.</Italic></h2>
              <p className="mt-4 max-w-xl text-white/85">Register a site and Sentinel scans it on your schedule, alerts you by email or signed webhook when it degrades, and proposes safe repairs that only ship after you approve them. Paste any page for a free nine-check audit.</p>
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                <div className="rounded-[14px] border border-white/10 bg-white/5 p-4"><FileCheck size={20} className="text-ember" /><p className="font-display mt-2 text-sm font-bold">Build manifest</p><p className="mt-1 text-xs text-white/80">Optional section hashes travel with the generated HTML; they are not cryptographic signatures.</p></div>
                <div className="rounded-[14px] border border-white/10 bg-white/5 p-4"><Activity size={20} className="text-ember" /><p className="font-display mt-2 text-sm font-bold">Nine checks</p><p className="mt-1 text-xs text-white/80">Review link, image, accessibility, SEO, contact, performance, and security signals.</p></div>
                <div className="rounded-[14px] border border-white/10 bg-white/5 p-4"><Lock size={20} className="text-ember" /><p className="font-display mt-2 text-sm font-bold">Approved repairs</p><p className="mt-1 text-xs text-white/80">Review the patched page first. Delivery goes to your deploy hook, never straight into your live site.</p></div>
              </div>
              <div className="mt-8 flex gap-4">
                <Link to="/sentinel" className="btn-ember">Open the Sentinel console <ArrowRight size={16} /></Link>
                <Link to="/pricing" className="btn-ghost on-dark">See build pricing</Link>
              </div>
            </div>
            <div className="rounded-[18px] border border-white/10 bg-white/5 p-6">
              <p className="font-mono text-[11px] uppercase tracking-widest text-white/60">Sentinel console</p>
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-ink-3 p-4"><p className="font-display text-2xl font-bold text-ember">9</p><p className="font-mono text-[10px] uppercase">checks</p></div>
                <div className="rounded-xl bg-ink-3 p-4"><p className="font-display text-2xl font-bold text-ember">2 MB</p><p className="font-mono text-[10px] uppercase">input cap</p></div>
                <div className="rounded-xl bg-ink-3 p-4"><p className="font-display text-2xl font-bold text-ember">14d</p><p className="font-mono text-[10px] uppercase">free trial</p></div>
              </div>
              <div className="mt-4 rounded-xl bg-ember/10 p-4">
                <p className="font-display text-xs font-bold text-ember">Availability</p>
                <ul className="mt-2 space-y-1 font-mono text-[11px] text-white/85">
                  <li>• Free manual HTML audit in this browser</li>
                  <li>• Registered sites scanned on a schedule</li>
                  <li>• Email + webhook alerts from $29/mo, 14-day trial</li>
                </ul>
              </div>
              <p className="mt-4 font-mono text-[10px] uppercase tracking-widest text-white/80">This is demo copy. Your own monitors are registered in the console.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── SEE WHAT WE'RE DOING NOW — the bench poster ──
          A standing pointer to /doing-now (monthly tiers + workshop).
          Pictures are the tools' own project art; the page labels each
          one live / in-development / concept honestly. */}
      <section className="border-b border-line bg-paper">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
            <Reveal>
              <p className="mlabel ember flex items-center gap-2">
                <Sparkles size={13} /> More than a website shop
              </p>
              <h2 className="font-display mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">
                See what we&rsquo;re <Italic>doing now.</Italic>
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-muted">
                Beside customer sites, the bench is busy: a media engine, memory that follows you
                between AIs, a browser that seats every AI at one table, a studio in a browser,
                and a few wilder things still being built. The monthly tiers — Member, Builder,
                Partner, and Founder Mode — are how customers stay plugged into all of it.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/doing-now" className="btn-ember">
                  See what we&rsquo;re doing now <ArrowRight size={16} />
                </Link>
                <Link to="/doing-now" className="btn-ghost">
                  Compare the tiers
                </Link>
              </div>
              <p className="mt-4 font-mono text-[10px] uppercase tracking-widest text-muted">
                Live tools you can try today · workshop pieces labeled honestly
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="grid grid-cols-2 gap-3">
                {[
                  ["/images/workbench/april-concept.jpg", "April — holographic AI presence (three Android apps)"],
                  ["/images/workbench/soundz-console.jpg", "Forge Soundz — browser recording studio"],
                  ["/images/workbench/memory-passport.jpg", "Memory Passport — own your AI memory"],
                  ["/images/workbench/mythos-hero.webp", "Claude Mythos — neuro-symbolic workbench"],
                ].map(([src, label]) => (
                  <Link
                    key={src}
                    to="/doing-now"
                    className="group relative block h-36 overflow-hidden rounded-[16px] border border-line md:h-44"
                  >
                    <img
                      src={src}
                      alt={label}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => ((e.target as HTMLImageElement).style.visibility = "hidden")}
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3 pb-2.5 pt-8 font-mono text-[9px] uppercase tracking-widest text-white">
                      {label}
                    </span>
                  </Link>
                ))}
              </div>
            </Reveal>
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
                <div className="group h-full overflow-hidden rounded-[18px] border border-line bg-white transition-colors hover:border-ember">
                  <div className="relative h-40 overflow-hidden">
                    <img src={s.image} alt={s.alt} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" onError={(e) => ((e.target as HTMLImageElement).style.visibility = "hidden")} />
                    <span className="absolute bottom-2 left-4 font-mono text-3xl font-semibold text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)]">{s.n}</span>
                  </div>
                  <div className="p-7 pt-5">
                    <h3 className="font-display text-xl font-bold">{s.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-muted">{s.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-10">
            <Link to="/quickstart" className="btn-ember">
              Build yours in 2 minutes <ArrowRight size={16} />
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
              <MLabel dark>The Builder + Sentinel monitoring</MLabel>
              <h2 className="font-display mt-4 text-4xl font-extrabold tracking-tight md:text-6xl">
                Edit supported content. <Italic>Keep your files.</Italic> Watch them with Sentinel.
              </h2>
              <p className="mt-6 max-w-lg text-white/90">
                Use Forge Mode to edit supported text and styling, then export your files. Sentinel
                watches registered sites on a schedule and proposes safe repairs — you approve every
                change before it reaches a deploy hook.
              </p>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <div className="fm-card-dark p-5">
                  <MousePointerClick size={20} className="text-ember" />
                  <p className="font-display mt-3 font-bold">One-time buy</p>
                  <p className="mt-2 text-sm text-white/80">Edit supported text and styling in the Builder, export the agreed files, and choose where to host them. A non-cryptographic manifest is included.</p>
                </div>
                <div className="fm-card-dark p-5">
                  <Handshake size={20} className="text-ember" />
                  <p className="font-display mt-3 font-bold">Sentinel monitoring</p>
                  <p className="mt-2 text-sm text-white/80">Register a site and Sentinel scans it on your schedule, alerts you when it degrades, and proposes repairs you approve. The manual audit is free.</p>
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
              We confirm scope and delivery timing project by project. Sentinel monitoring is a
              separate monthly plan with a 14-day trial; the free manual audit needs no account.
              Email us and we’ll follow up when available.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-4">
              <Link to="/quickstart" className="btn-ember">
                Start your build — 2 minutes <ArrowRight size={16} />
              </Link>
              <Link to="/sentinel" className="btn-ghost">
                <ShieldCheck size={16} /> Open Sentinel
              </Link>
              <a href={SITE.contactHref} title={`Email ${SITE.email}`} className="btn-ghost">
                <Clock size={16} /> {SITE.email}
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {guidedPromptOpen && (
        <div
          className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-ink/70 px-4 py-8 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeGuidedPrompt();
          }}
        >
          <div
            ref={guidedPromptRef}
            id="guided-start-prompt"
            role="dialog"
            aria-modal="true"
            aria-labelledby="guided-start-title"
            aria-describedby="guided-start-description"
            tabIndex={-1}
            className="relative w-full max-w-xl rounded-[20px] border border-line bg-paper p-6 text-ink shadow-2xl outline-none sm:p-8"
          >
            <button
              type="button"
              onClick={closeGuidedPrompt}
              aria-label="Close guided-start invitation"
              className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-line text-muted transition-colors hover:border-ember hover:text-ember"
            >
              <X size={16} />
            </button>
            <p className="mlabel ember">Optional guided start</p>
            <h2 id="guided-start-title" className="font-display mt-4 max-w-md text-3xl font-extrabold tracking-tight sm:text-4xl">
              Want a simpler way to get started?
            </h2>
            <p id="guided-start-description" className="mt-4 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
              Answer five quick questions about your business and the look you want. We’ll suggest a starting design and page count, then create a personalized site preview for you. It’s completely optional—you can browse first or build on your own.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button type="button" onClick={startGuidedQuiz} className="btn-ember">
                Yes, guide me <ArrowRight size={16} />
              </button>
              <Link to="/headliners" onClick={() => setGuidedPromptOpen(false)} className="btn-ghost">
                I’ll browse sites first
              </Link>
            </div>
            <p className="mt-5 font-mono text-[10px] uppercase tracking-widest text-muted">
              Five questions · no signup · review your preview before you decide
            </p>
          </div>
        </div>
      )}
      <IntakeQuiz open={quizOpen} onClose={() => setQuizOpen(false)} />
    </div>
  );
}
