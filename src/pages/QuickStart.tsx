/* ── Quick Start — the microwave lane ─────────────────────────────────
 * Four taps to a paid draft site, optimized for phones:
 *   1. Pick a look (the most popular starting points, big thumbable cards)
 *   2. Add your details (5 fields, mobile-first, no jargon)
 *   3. Preview your site (auto-generated)
 *   4. Pay & we start
 *
 * The full template library and advanced studio are one tap away for
 * folks who want to browse everything. The AI helper is the same
 * smart-fill engine that already powers the Builder; it does not call
 * out to an external service until a paid API key is wired in, but
 * the UI slot is here and clearly marked so the moment we have keys
 * it's a one-line swap.
 */

import {
  ArrowRight, CheckCircle2, Sparkles, Wand2, Zap, Clock, Phone,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MLabel } from "../components/ui";
import { SITE, priceFor } from "../config/site";
import { templates } from "../data/templates";
import { cn } from "../utils/cn";

/* The eight "most picked" starting points — chosen by the `popular`
 * flag on the themes. These are the microwave buttons: they look
 * great out of the box with any business info and cover the trades
 * people ask for most often in the Abbeville market. */
const PICKS = templates.filter((t) => (t as { popular?: boolean }).popular).slice(0, 8);

const VIBE_OPTIONS = [
  { id: "sharp", label: "Sharp & classic", hint: "Dark, premium, timeless" },
  { id: "friendly", label: "Friendly & bright", hint: "Warm, welcoming, family-run" },
  { id: "bold", label: "Bold & modern", hint: "Big type, high energy" },
  { id: "moody", label: "Moody & private", hint: "Low-light, appointment-only" },
];

type Step = 1 | 2 | 3 | 4;

export default function QuickStart() {
  const [step, setStep] = useState<Step>(1);
  const [pick, setPick] = useState<string>(PICKS[0]?.id || templates[0].id);
  const [pages, setPages] = useState(3);
  const [vibe, setVibe] = useState("sharp");
  const [details, setDetails] = useState({
    businessName: "",
    phone: "",
    city: SITE.city.split(",")[0] || "Abbeville",
    tagline: "",
    about: "",
  });
  const [aiHelper, setAiHelper] = useState(true);

  const theme = useMemo(() => templates.find((t) => t.id === pick) || templates[0], [pick]);

  function next() {
    if (step < 4) setStep((s) => (s + 1) as Step);
  }
  function back() {
    if (step > 1) setStep((s) => (s - 1) as Step);
  }

  const ready = details.businessName.trim().length > 1 && details.phone.trim().length > 5;
  const builderHref = `/builder?template=${pick}&pages=${pages}&quickstart=1&ai=${aiHelper ? 1 : 0}&name=${encodeURIComponent(details.businessName)}&phone=${encodeURIComponent(details.phone)}&city=${encodeURIComponent(details.city)}&tagline=${encodeURIComponent(details.tagline)}&about=${encodeURIComponent(details.about)}&vibe=${encodeURIComponent(vibe)}`;

  return (
    <div className="min-h-screen bg-paper pb-28 pt-20 md:pt-28">
      <div className="mx-auto max-w-xl px-4 sm:px-6">
        {/* Head */}
        <div className="mb-6 text-center">
          <MLabel ember className="mx-auto justify-center">
            <Zap size={12} /> Fast start · under 2 minutes
          </MLabel>
          <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight md:text-4xl">
            Four taps <span className="text-ember">to a live preview.</span>
          </h1>
          <p className="mt-2 text-sm text-muted">
            Pick a look, drop in your info, and see your site. If none fit, browse the full library.
          </p>
        </div>

        {/* Stepper */}
        <div className="mb-6 flex items-center justify-between gap-2">
          {(["Pick a look", "Your details", "Preview", "Check out"] as const).map((label, i) => {
            const n = (i + 1) as Step;
            const done = step > n;
            const active = step === n;
            return (
              <div key={label} className="flex flex-1 items-center gap-2">
                <div
                  className={cn(
                    "grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold",
                    active && "bg-ember text-white",
                    done && "bg-go text-white",
                    !active && !done && "border border-line bg-white text-muted",
                  )}
                >
                  {done ? <CheckCircle2 size={14} /> : n}
                </div>
                <span className={cn("hidden font-display text-xs font-semibold sm:block", active ? "text-ink" : "text-muted")}>
                  {label}
                </span>
                {i < 3 && <div className={cn("h-px flex-1", done ? "bg-go" : "bg-line")} />}
              </div>
            );
          })}
        </div>

        {/* STEP 1 — pick a look */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-ember/30 bg-ember/5 p-4">
              <div className="flex items-start gap-3">
                <Sparkles size={18} className="mt-0.5 shrink-0 text-ember" />
                <div>
                  <p className="font-display text-sm font-bold">
                    Let the AI guide you (optional, free)
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Answer one question about your vibe and we auto-fill the rest for a faster preview. When paid AI is hooked up this gets smarter — same button, smarter answers.
                  </p>
                  <button
                    type="button"
                    onClick={() => setAiHelper((v) => !v)}
                    className={cn(
                      "mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-display text-xs font-bold transition-all",
                      aiHelper ? "bg-ember text-white" : "border border-line bg-white text-muted",
                    )}
                  >
                    <Wand2 size={12} /> {aiHelper ? "AI helper ON" : "AI helper OFF — I'll pick"}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <p className="mlabel mb-3">1 · Pick your look</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-2">
                {PICKS.map((t) => {
                  const active = pick === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPick(t.id)}
                      className={cn(
                        "group overflow-hidden rounded-2xl border bg-white text-left transition-all",
                        active ? "border-ember ring-2 ring-ember/30" : "border-line hover:border-ember/60",
                      )}
                    >
                      <div className="relative aspect-[4/3] overflow-hidden bg-ink-2">
                        <img
                          src={t.image}
                          alt={t.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          onError={(e) => ((e.target as HTMLImageElement).style.visibility = "hidden")}
                        />
                        {active && (
                          <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-ember text-white">
                            <CheckCircle2 size={15} />
                          </span>
                        )}
                      </div>
                      <div className="p-3">
                        <p className="font-display text-sm font-bold leading-tight">{t.name}</p>
                        <p className="mt-0.5 text-[11px] text-muted">{t.industry}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mlabel mb-3">Page count</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {[1, 3, 5, 7, 10].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPages(n)}
                    className={cn(
                      "shrink-0 rounded-full border px-4 py-2 font-display text-sm font-bold transition-all",
                      pages === n ? "border-ember bg-ember text-white" : "border-line bg-white text-ink hover:border-ember/60",
                    )}
                  >
                    {n} {n === 1 ? "page" : "pages"} · ${priceFor(n)}
                  </button>
                ))}
              </div>
            </div>

            {aiHelper && (
              <div>
                <p className="mlabel mb-3">What vibe fits you?</p>
                <div className="grid grid-cols-2 gap-2">
                  {VIBE_OPTIONS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVibe(v.id)}
                      className={cn(
                        "rounded-xl border p-3 text-left transition-all",
                        vibe === v.id ? "border-ember bg-ember/5" : "border-line bg-white hover:border-ember/50",
                      )}
                    >
                      <p className="font-display text-sm font-bold">{v.label}</p>
                      <p className="mt-0.5 text-[11px] text-muted">{v.hint}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={next}
              className="btn-ember w-full justify-center"
            >
              Next — add my details <ArrowRight size={16} />
            </button>

            <Link to="/templates" className="block text-center text-xs text-muted underline decoration-muted/40 underline-offset-4 hover:text-ember">
              Don't see it? Browse the full template library ({templates.length}+ options)
            </Link>
          </div>
        )}

        {/* STEP 2 — your details */}
        {step === 2 && (
          <div className="space-y-4">
            <p className="mlabel">2 · Your details</p>
            <div className="fm-card space-y-4 p-5">
              <Field label="Business name *">
                <input
                  className="fm-input"
                  autoFocus
                  placeholder="Your business name"
                  value={details.businessName}
                  onChange={(e) => setDetails({ ...details, businessName: e.target.value })}
                  autoComplete="organization"
                />
              </Field>
              <Field label="Phone * (we'll confirm by text)">
                <input
                  className="fm-input"
                  type="tel"
                  placeholder="(337) 555-0123"
                  value={details.phone}
                  onChange={(e) => setDetails({ ...details, phone: e.target.value })}
                  autoComplete="tel"
                />
              </Field>
              <Field label="City">
                <input
                  className="fm-input"
                  placeholder={SITE.city}
                  value={details.city}
                  onChange={(e) => setDetails({ ...details, city: e.target.value })}
                  autoComplete="address-level2"
                />
              </Field>
              <Field label="One-line slogan (optional)">
                <input
                  className="fm-input"
                  placeholder="e.g. Done right, every time."
                  value={details.tagline}
                  onChange={(e) => setDetails({ ...details, tagline: e.target.value })}
                />
              </Field>
              <Field label="One sentence about you (optional)">
                <textarea
                  className="fm-input"
                  rows={2}
                  placeholder="Family-run, in the same spot for 20 years."
                  value={details.about}
                  onChange={(e) => setDetails({ ...details, about: e.target.value })}
                />
              </Field>
            </div>

            {aiHelper && (
              <div className="flex items-start gap-2 rounded-xl border border-ember/30 bg-ember/5 p-3 text-xs">
                <Wand2 size={14} className="mt-0.5 shrink-0 text-ember" />
                <p className="text-ink/80">
                  AI helper will fill in hours, services and a short intro from what you give us above. You can change everything before you pay.
                </p>
              </div>
            )}

            <div className="flex gap-2">
              <button type="button" onClick={back} className="btn-ghost flex-1 justify-center">
                Back
              </button>
              <button
                type="button"
                onClick={next}
                disabled={!ready}
                className="btn-ember flex-[2] justify-center disabled:cursor-not-allowed disabled:opacity-50"
              >
                See my site <ArrowRight size={16} />
              </button>
            </div>
            {!ready && (
              <p className="text-center text-[11px] text-muted">Business name and phone are the only two we need to build a preview.</p>
            )}
          </div>
        )}

        {/* STEP 3 — preview */}
        {step === 3 && (
          <div className="space-y-4">
            <p className="mlabel">3 · Your preview</p>
            <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-xl">
              <div className="browser-bar flex items-center gap-2 px-3 py-2 text-white">
                <span className="h-2 w-2 rounded-full bg-[#ff5f57]" />
                <span className="h-2 w-2 rounded-full bg-[#febc2e]" />
                <span className="h-2 w-2 rounded-full bg-[#28c840]" />
                <span className="ml-2 truncate font-mono text-[10px] text-white/60">
                  {details.businessName.toLowerCase().replace(/[^a-z0-9]+/g, "") || "yoursite"}.com · preview
                </span>
              </div>
              <div className="mx-auto max-w-[380px] border-x border-line bg-paper" style={{ minHeight: 420 }}>
                <div className="p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="font-display text-sm font-bold">{details.businessName || "Your business"}</span>
                    <span className="font-mono text-[10px] uppercase text-muted">Menu</span>
                  </div>
                  <div
                    className="rounded-xl p-6"
                    style={{
                      background: theme.palette.bg,
                      color: theme.palette.text,
                    }}
                  >
                    <p className="font-mono text-[9px] uppercase tracking-widest" style={{ color: theme.palette.muted }}>
                      {theme.industry} · {pages} pages
                    </p>
                    <h1 className="font-display mt-3 text-2xl font-extrabold leading-tight">
                      {details.tagline || (details.businessName ? `Welcome to ${details.businessName}` : "Your headline here.")}
                    </h1>
                    {details.about && <p className="mt-3 text-sm opacity-80">{details.about}</p>}
                    <button
                      className="mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold"
                      style={{ background: theme.palette.accent, color: theme.palette.onAccent }}
                    >
                      Call now <ArrowRight size={12} />
                    </button>
                  </div>
                  <div className="mt-4 space-y-2">
                    {["Services", "About", "Contact"].map((s) => (
                      <div key={s} className="rounded-lg border border-line bg-white p-3">
                        <p className="font-display text-sm font-bold">{s}</p>
                        <p className="mt-1 text-[11px] text-muted">Auto-filled from your details and template style.</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <p className="text-center text-[11px] leading-relaxed text-muted">
              This is a quick preview using <strong>{theme.name}</strong>. Tap <em>Forge it</em> to generate the real pages, edit anything, then check out.
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={back} className="btn-ghost flex-1 justify-center">
                Back
              </button>
              <Link to={builderHref} className="btn-ember flex-[2] justify-center text-center">
                <Sparkles size={16} /> Forge it — ${priceFor(pages)}
              </Link>
            </div>
          </div>
        )}

        {/* STEP 4 — done, next step */}
        {step === 4 && (
          <div className="space-y-4 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-go/10 text-go">
              <CheckCircle2 size={32} />
            </div>
            <h2 className="font-display text-2xl font-extrabold">You're all set.</h2>
            <p className="text-sm text-muted">
              After payment we'll call to confirm scope and start tonight. Questions? Call or text anytime.
            </p>
            <a href={SITE.phoneHref} className="btn-ember mx-auto justify-center">
              <Phone size={16} /> {SITE.phone}
            </a>
          </div>
        )}

        {/* Foot trust row */}
        <div className="mt-8 grid grid-cols-3 gap-3 border-t border-line pt-6 text-center">
          {[
            [<Clock size={14} />, "~2 minutes"],
            [<CheckCircle2 size={14} />, "You own the files"],
            [<Phone size={14} />, "We call to confirm"],
          ].map(([icon, label], i) => (
            <div key={i} className="flex flex-col items-center gap-1 text-muted">
              <span className="text-ember">{icon}</span>
              <span className="font-mono text-[10px] uppercase tracking-widest">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">
        {label}
      </span>
      {children}
    </label>
  );
}
