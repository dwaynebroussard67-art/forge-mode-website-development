/* ── Careers — the worldwide hiring page ─────────────────────────────────
 * One page, twelve languages, twenty-one markets. Copy comes from
 * src/data/hiringLocales.ts (English is the base, every locale overrides it
 * completely) and country names come from the browser's own Intl data, so a
 * visitor in Guangzhou, São Paulo, or Oslo reads their market in their
 * language without us maintaining 250 translated place names.
 *
 * What this page is allowed to promise is deliberately narrow: the owner's
 * confirmed commission rates, the stated long-term ownership intention, and
 * an honest "we will confirm the job terms with you". Nothing else — no
 * visas, no benefits, no territory, no base pay.
 */
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, Globe2, Loader2, Mail } from "lucide-react";
import { SITE } from "../config/site";
import { apiUrl } from "../lib/store";
import {
  DEFAULT_HIRING_LANGUAGE,
  HIRING_LANGUAGES,
  HIRING_MARKETS,
  WORLDWIDE_MARKET_ID,
  hiringCopy,
  marketLabel,
  resolveHiringLanguage,
} from "../data/hiringLocales";

const inputClass = "fm-input";
const LANGUAGE_STORAGE_KEY = "fm_hiring_language";

/** The visitor's own language, if we happen to speak it. */
function browserLanguage(): string {
  try {
    if (typeof navigator === "undefined") return DEFAULT_HIRING_LANGUAGE;
    const candidates = [...(navigator.languages || []), navigator.language].filter(Boolean);
    for (const candidate of candidates) {
      const base = String(candidate).replace(/_/g, "-").split("-")[0].toLowerCase();
      const match = HIRING_LANGUAGES.find((entry) => entry.code.split("-")[0].toLowerCase() === base);
      if (match) return match.code;
    }
  } catch {
    /* no usable language hints — fall through to the configured default */
  }
  return DEFAULT_HIRING_LANGUAGE;
}

function readStoredLanguage(): string {
  try {
    return localStorage.getItem(LANGUAGE_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export default function Careers() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const feedback = useRef<HTMLParagraphElement>(null);
  /* The URL is authoritative (shareable links like /careers?lang=pt-BR), then
   * the visitor's last choice, then their browser language. Derived instead of
   * copied into state so a language change in the address bar is honored. */
  const urlLanguage = params.get("lang");
  const [storedLanguage, setStoredLanguage] = useState(readStoredLanguage);
  const langCode = useMemo(
    () => resolveHiringLanguage(urlLanguage || storedLanguage || browserLanguage()).code,
    [urlLanguage, storedLanguage]
  );
  const t = useMemo(() => hiringCopy(langCode), [langCode]);
  const activeLanguage = HIRING_LANGUAGES.find((entry) => entry.code === langCode) || HIRING_LANGUAGES[0];

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (error) {
      feedback.current?.focus();
      feedback.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [error]);
  const [market, setMarket] = useState("");
  /* Contact language follows the page language until the applicant overrides
   * it, so a Brazilian applicant is never contacted in English by accident. */
  const [contactLanguage, setContactLanguage] = useState(langCode);
  const [result, setResult] = useState<{ code: string; name: string } | null>(null);

  useEffect(() => {
    setContactLanguage(langCode);
  }, [langCode]);

  /* Keep the document honest about what language is on screen, and put it
   * back the way we found it when the visitor leaves this page. */
  useEffect(() => {
    const root = document.documentElement;
    const previousLang = root.getAttribute("lang");
    const previousDir = root.getAttribute("dir");
    const previousTitle = document.title;
    root.setAttribute("lang", activeLanguage.htmlLang);
    root.setAttribute("dir", activeLanguage.dir);
    document.title = `${t.titleLead} — Forge Mode`;
    return () => {
      if (previousLang === null) root.removeAttribute("lang");
      else root.setAttribute("lang", previousLang);
      if (previousDir === null) root.removeAttribute("dir");
      else root.setAttribute("dir", previousDir);
      document.title = previousTitle;
    };
  }, [activeLanguage, t.titleLead]);

  function chooseLanguage(code: string) {
    const resolved = resolveHiringLanguage(code);
    setStoredLanguage(resolved.code);
    setError("");
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, resolved.code);
    } catch {
      /* private browsing without storage: the picker still works in-session */
    }
    const next = new URLSearchParams(params);
    next.set("lang", resolved.code);
    setParams(next, { replace: true });
  }

  function pickMarket(id: string) {
    setMarket(id);
    setError("");
    const form = document.getElementById("apply-form");
    if (form && typeof form.scrollIntoView === "function") form.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const chosenMarket = String(form.get("market") || market || "").trim();
    const workAuthorization = form.get("workAuthorization") === "on" || form.get("workAuthorization") === "true";
    if (!chosenMarket) {
      setError(t.errMarket);
      return;
    }
    if (!workAuthorization) {
      setError(t.errWorkAuth);
      return;
    }
    setBusy(true);
    setError("");
    const payload = {
      name: String(form.get("name") || "").trim(),
      email: String(form.get("email") || "").trim(),
      phone: String(form.get("phone") || "").trim(),
      salesExperience: String(form.get("experience") || "").trim(),
      market: chosenMarket,
      location: String(form.get("location") || "").trim(),
      language: contactLanguage,
      availability: String(form.get("availability") || "").trim(),
      why: String(form.get("why") || "").trim(),
      workAuthorization: true,
      source: "forge-mode-careers",
    };
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(apiUrl("/api/applications"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok || !data?.code) {
        const messages: Record<string, string> = {
          "name-required": t.errName,
          "email-required": t.errEmail,
          "market-required": t.errMarket,
          "invalid-market": t.errInvalidMarket,
          "invalid-language": t.errInvalidLanguage,
          "work-authorization-required": t.errWorkAuth,
          "rate-limited": t.errRate,
        };
        setError(messages[data?.error] || (!data || response.status >= 500 || response.status === 404 ? t.errUnavailable : t.errGeneric));
        return;
      }
      setResult({ code: String(data.code), name: payload.name });
      formElement.reset();
      setMarket("");
      // Only a server-issued receipt may open intake. Storage is optional.
      try { localStorage.setItem("fm_intake_code", String(data.code)); } catch {}
      navigate(`/intake?code=${encodeURIComponent(String(data.code))}`);
    } catch {
      setError(t.errUnavailable);
    } finally {
      window.clearTimeout(timeout);
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper pb-24 pt-28 md:pt-36">
      <div className="mx-auto max-w-5xl px-5 md:px-8">
        {/* ── language picker — the front door for every market ── */}
        <div className="flex flex-wrap items-center justify-between gap-3" id="hiring-language-bar">
          <label className="flex w-full min-w-0 max-w-full items-center gap-2 text-sm font-semibold sm:w-auto">
            <Globe2 size={15} className="text-ember" />
            <span>{t.languageSwitch}</span>
            <select
              className={`${inputClass} min-w-0 max-w-full flex-1 !w-auto !py-1.5`}
              value={langCode}
              onChange={(event) => chooseLanguage(event.target.value)}
              aria-label={t.languageSwitch}
              id="hiring-language"
            >
              {HIRING_LANGUAGES.map((entry) => (
                <option key={entry.code} value={entry.code}>
                  {entry.label} · {entry.englishLabel}
                </option>
              ))}
            </select>
          </label>
          <p className="font-mono text-[11px] text-muted">/careers?lang={langCode}</p>
        </div>

        <p className="mlabel ember mt-8">{t.badge}</p>
        <h1 className="font-display mt-4 max-w-4xl text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">
          {t.titleLead} <span className="text-ember">{t.titleAccent}</span>
        </h1>
        <p className="mt-5 max-w-3xl text-lg leading-relaxed text-muted">{t.lede}</p>

        {/* ── the reason for the worldwide push ── */}
        <section className="mt-10 rounded-2xl border border-ember/30 bg-ember/5 p-6 md:p-9" aria-labelledby="mission-title">
          <p className="mlabel ember">{t.missionLabel}</p>
          <h2 id="mission-title" className="font-display mt-2 text-3xl font-extrabold leading-tight md:text-4xl">
            {t.missionTitle}
          </h2>
          <div className="mt-5 max-w-3xl space-y-4 text-base leading-relaxed text-ink/85">
            <p>{t.missionP1}</p>
            <p>{t.missionP2}</p>
          </div>
          <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted">{t.missionNote}</p>
        </section>

        {/* ── open markets ── */}
        <section className="mt-8 fm-card p-6 md:p-8" aria-labelledby="markets-title">
          <p className="mlabel">{t.marketsLabel}</p>
          <h2 id="markets-title" className="font-display mt-2 text-2xl font-extrabold">{t.marketsTitle}</h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">{t.marketsBody}</p>
          <p className="mlabel ember mt-6">{t.marketsOpen}</p>
          <ul className="mt-3 flex flex-wrap gap-2" id="hiring-market-grid">
            {HIRING_MARKETS.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => pickMarket(entry.id)}
                  aria-pressed={market === entry.id}
                  className={`rounded-full border px-3.5 py-1.5 text-left text-xs transition-colors ${
                    market === entry.id
                      ? "border-ember bg-ember text-white"
                      : "border-line bg-white text-ink hover:border-ember/60 hover:text-ember"
                  }`}
                  title={entry.englishLabel}
                >
                  {marketLabel(entry.id, langCode)}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <section className="fm-card p-6 md:p-8" aria-labelledby="comp-title">
            <p className="mlabel">{t.compLabel}</p>
            <h2 id="comp-title" className="font-display mt-2 text-2xl font-extrabold">{t.compTitle}</h2>
            <ul className="mt-5 space-y-4 text-sm leading-relaxed text-muted">
              <li><strong className="text-ink">{t.compOneTitle}</strong> {t.compOneBody}</li>
              <li><strong className="text-ink">{t.compTeamTitle}</strong> {t.compTeamBody}</li>
              <li><strong className="text-ink">{t.compAddonTitle}</strong> {t.compAddonBody}</li>
            </ul>
            <p className="mt-5 rounded-xl border border-amber-500/30 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
              {t.compNote}
            </p>
            <p className="mt-3 text-xs leading-relaxed text-muted">{t.compCurrency}</p>
            <div className="mt-6 border-t border-line pt-5">
              <p className="mlabel ember">{t.ownershipLabel}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t.ownershipBody}</p>
            </div>
          </section>

          <section className="fm-card p-6 md:p-8" aria-labelledby="details-title">
            <p className="mlabel">{t.termsLabel}</p>
            <h2 id="details-title" className="font-display mt-2 text-2xl font-extrabold">{t.termsTitle}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{t.termsBody}</p>
            <p className="mt-4 rounded-xl border border-line bg-paper-2 p-4 text-sm leading-relaxed text-ink/80">
              {t.termsWorkAuth}
            </p>
            <p className="mt-5 text-sm text-muted">{t.callPrompt}</p>
            <a href={SITE.contactHref} className="mt-3 inline-flex items-center gap-2 font-mono text-sm text-ember hover:underline">
              <Mail size={15} /> {SITE.email}
            </a>
            <p className="mt-2 text-sm text-muted">{t.contactLabel}: Dwayne Broussard · {SITE.email}</p>
          </section>
        </div>

        <section id="apply-form" className="mt-8 rounded-2xl bg-ink p-6 text-white md:p-9" aria-labelledby="apply-title">
          {result ? (
            <div role="status" aria-live="polite">
              <CheckCircle2 className="text-ember" size={28} />
              <h2 className="font-display mt-3 text-2xl font-extrabold">{t.successTitle.replace("{name}", result.name)}</h2>
              <p className="mt-2 max-w-2xl text-sm text-white/75">
                {t.successCodeLead} <code className="rounded bg-white/10 px-2 py-1 font-mono text-white">{result.code}</code>. {t.successKeep}
              </p>
              <Link to={`/intake?code=${encodeURIComponent(result.code)}`} className="btn-ember mt-5 inline-flex">{t.continueIntake} <ArrowRight size={15} /></Link>
              <button type="button" className="ml-3 mt-5 text-sm text-white/70 underline" onClick={() => setResult(null)}>{t.done}</button>
            </div>
          ) : (
            <>
              <p className="mlabel on-dark">{t.applyLabel}</p>
              <h2 id="apply-title" className="font-display mt-2 text-2xl font-extrabold">{t.applyTitle}</h2>
              <p className="mt-2 text-sm text-white/70">{t.applyBody}</p>
              {/* International applicants are covered by data laws that expect
                * this to be said out loud: what is stored, where, and how to
                * get it removed. Keep it true to what the API actually does. */}
              <p className="mt-3 max-w-3xl rounded-xl border border-white/10 bg-white/5 p-4 text-xs leading-relaxed text-white/65" id="hiring-privacy-note">
                {t.privacyNote}
              </p>
              <form aria-label={t.formAria} onSubmit={submit} onInvalidCapture={(event) => {
                const field = event.target as HTMLInputElement;
                setError(field.validationMessage);
              }} className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold">{t.fName}<input className={`${inputClass} mt-1`} name="name" autoComplete="name" required maxLength={120} /></label>
                <label className="text-sm font-semibold">{t.fEmail}<input className={`${inputClass} mt-1`} name="email" type="email" autoComplete="email" required maxLength={200} /></label>
                <label className="text-sm font-semibold">{t.fPhone}<input className={`${inputClass} mt-1`} name="phone" type="tel" autoComplete="tel" maxLength={40} /></label>
                <label className="text-sm font-semibold">
                  {t.fExperience}
                  <select className={`${inputClass} mt-1`} name="experience" defaultValue="">
                    <option value="">{t.fChoose}</option>
                    <option>{t.expNone}</option>
                    <option>{t.expSome}</option>
                    <option>{t.expExperienced}</option>
                  </select>
                </label>
                <label className="text-sm font-semibold">
                  {t.fMarket}
                  <select
                    className={`${inputClass} mt-1`}
                    name="market"
                    value={market}
                    onChange={(event) => setMarket(event.target.value)}
                    required
                    id="hiring-market-select"
                  >
                    <option value="">{t.fMarketChoose}</option>
                    {HIRING_MARKETS.map((entry) => (
                      <option key={entry.id} value={entry.id}>{marketLabel(entry.id, langCode)}</option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-semibold">{t.fLocation}<input className={`${inputClass} mt-1`} name="location" maxLength={120} /></label>
                <label className="text-sm font-semibold">
                  {t.fLanguage}
                  <select
                    className={`${inputClass} mt-1`}
                    name="language"
                    value={contactLanguage}
                    onChange={(event) => setContactLanguage(event.target.value)}
                    id="hiring-contact-language"
                  >
                    {HIRING_LANGUAGES.map((entry) => (
                      <option key={entry.code} value={entry.code}>{entry.label} · {entry.englishLabel}</option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-semibold">{t.fAvailability}<input className={`${inputClass} mt-1`} name="availability" maxLength={120} /></label>
                <label className="text-sm font-semibold sm:col-span-2">{t.fWhy}<textarea className={`${inputClass} mt-1`} name="why" rows={4} maxLength={2000} /></label>
                <label className="sm:col-span-2 flex items-start gap-3 text-sm leading-relaxed text-white/80">
                  <input type="checkbox" name="workAuthorization" className="mt-1 h-4 w-4 shrink-0 accent-ember" required id="hiring-work-auth" />
                  {t.fWorkAuth}
                </label>
                {error && <p className="sm:col-span-2 rounded-lg border border-red-300/40 bg-red-950/40 p-3 text-sm text-red-100" role="alert" ref={feedback} tabIndex={-1}>{error} <a className="underline" href={SITE.contactHref}>{SITE.email}</a></p>}
                <button disabled={busy} className="btn-ember sm:col-span-2 sm:justify-center disabled:opacity-60" type="submit">
                  {busy ? <><Loader2 size={15} className="animate-spin" /> {t.submitting}</> : <>{t.submit} <ArrowRight size={15} /></>}
                </button>
              </form>
            </>
          )}
        </section>

        <p className="mt-6 text-xs leading-relaxed text-muted">
          {t.marketsLabel}: {marketLabel(WORLDWIDE_MARKET_ID, langCode)}
        </p>
      </div>
    </div>
  );
}
