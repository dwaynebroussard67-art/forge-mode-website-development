import { Check, HandCoins, KeyRound, LogOut, Package, Plus, Settings, ShieldCheck, Tags, Trash2, Users } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { MLabel } from "../components/ui";
import {
  COMMISSION_RATE, commissionFor, CUSTOM_MIN, CUSTOM_MIN_COMMISSION, PAGE_PRICING, priceFor,
} from "../config/site";
import {
  addCode, apiUrl, changePassword, copyTextToClipboard, dealProblem, health, importApplication, listApplications, listCodes, listDeals, listLeads, listOrders, listStaff,
  login, logout, markOrderPaid, newDeal, refundOrder, newLead, notificationStatus, removeDeal, requiresPasswordChange, saveDeal, saveLead, sendNotificationTest, sessionName, sessionRole, sessionUser, setApplicationStatus, validateSession,
  type HealthStatus, type NotificationStatus,
} from "../lib/store";
import { HIRING_LANGUAGES, HIRING_MARKETS } from "../data/hiringLocales";
import { isAdmin } from "../lib/portal";
import TeamTab from "./admin/TeamTab";
import TrainingTab from "./admin/TrainingTab";
import SentinelTab from "./admin/SentinelTab";
import type { ApplicationRecord, CodeRecord, DealRecord, LeadRecord, OrderRecord } from "../lib/types";
import { cn } from "../utils/cn";

const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const pct = `${Math.round(COMMISSION_RATE * 100)}%`;

/* The owner reads the intake queue in English, so market and language names
 * use the config's English labels rather than the applicant's language. */
const MARKET_LABELS = new Map(HIRING_MARKETS.map((market) => [market.id, market.englishLabel]));
const LANGUAGE_LABELS = new Map(HIRING_LANGUAGES.map((language) => [language.code, language.englishLabel]));
const marketEnglishLabel = (id?: string) => (id ? MARKET_LABELS.get(id) || id : "Market not stated");
const languageEnglishLabel = (code?: string) => (code ? LANGUAGE_LABELS.get(code) || code : "Language not stated");
const HIRING_DECISIONS = ["approved", "rejected", "onboarded"] as const;

function generateTemporaryPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789-_!";
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

const STAGES: LeadRecord["stage"][] = ["researched", "built", "called", "won", "lost"];
const STAGE_STYLE: Record<string, string> = {
  researched: "bg-paper-2 text-muted border-line",
  built: "bg-ink text-white border-ink",
  called: "bg-ember/10 text-ember border-ember/40",
  won: "bg-go/10 text-go border-go/40",
  lost: "bg-red-50 text-red-600 border-red-200",
};

export default function Admin() {
  const [authed, setAuthed] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"pipeline" | "team" | "training" | "deals" | "orders" | "codes" | "intake" | "sentinel" | "setup">("pipeline");

  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [orderMsg, setOrderMsg] = useState("");
  const [orderBusy, setOrderBusy] = useState<string | null>(null);
  const [codes, setCodes] = useState<CodeRecord[]>([]);
  const [apps, setApps] = useState<ApplicationRecord[]>([]);
  const [newPct, setNewPct] = useState(10);
  const [newNote, setNewNote] = useState("");
  const [flash, setFlash] = useState("");
  /* intake — hiring decisions are the owner's alone */
  const [intakeMsg, setIntakeMsg] = useState("");
  const [intakeBusy, setIntakeBusy] = useState<string | null>(null);
  /* manual registration — applicants from the old jobs site whose stamp
   * was never recorded here (see POST /api/applications/import) */
  const [impName, setImpName] = useState("");
  const [impEmail, setImpEmail] = useState("");
  const [impPhone, setImpPhone] = useState("");
  const [impKey, setImpKey] = useState("");
  const [impAppliedAt, setImpAppliedAt] = useState("");
  const [impBusy, setImpBusy] = useState(false);
  /* application mail — worldwide applicants arrive outside office hours */
  const [notify, setNotify] = useState<NotificationStatus | null>(null);
  const [notifyMsg, setNotifyMsg] = useState("");
  const [notifyBusy, setNotifyBusy] = useState(false);

  /* deals — log a close, see the commission before you save it */
  const [deals, setDeals] = useState<DealRecord[]>([]);
  const [dBusiness, setDBusiness] = useState("");
  const [dLead, setDLead] = useState("");
  const [dKind, setDKind] = useState<DealRecord["kind"]>("template");
  const [dPages, setDPages] = useState(1);
  const [dAmount, setDAmount] = useState<string>(String(CUSTOM_MIN));
  const [dNotes, setDNotes] = useState("");
  const [dMsg, setDMsg] = useState("");
  const [dBusy, setDBusy] = useState(false);
  const dealAmount = dKind === "template" ? priceFor(dPages) : Number(dAmount) || 0;
  const dealPreview = useMemo(() => commissionFor(dealAmount, null, dKind === "custom"), [dealAmount, dKind]);
  const dealErr = dealProblem({ business: dBusiness, kind: dKind, amount: dealAmount });

  const [status, setStatus] = useState<HealthStatus | null | undefined>(undefined);
  const [staff, setStaff] = useState<{ user: string; name: string; role: string }[]>([]);
  const [pwCur, setPwCur] = useState("");
  const [pwNext, setPwNext] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [ownerUsername, setOwnerUsername] = useState(sessionUser());
  const [pwMsg, setPwMsg] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [resetUser, setResetUser] = useState("");
  const [resetMsg, setResetMsg] = useState("");
  const [resetCredentials, setResetCredentials] = useState<{ user: string; pass: string } | null>(null);
  const [resetCopiedFor, setResetCopiedFor] = useState("");

  async function refresh() {
    setLeads(await listLeads());
    setDeals(await listDeals());
    setOrders(await listOrders());
    setCodes(await listCodes());
    setStatus(await health());
    if (sessionRole() === "owner") {
      setStaff(await listStaff());
      try { setApps(await listApplications()); } catch {}
      try { setNotify(await notificationStatus()); } catch {}
    }
  }

  async function testApplicationMail() {
    setNotifyBusy(true);
    setNotifyMsg("");
    const outcome = await sendNotificationTest();
    setNotifyMsg(outcome.ok
      ? "Test email sent. Check the inbox — if it is not there in a minute, look at the delivery history below."
      : outcome.error || "That test email did not go out.");
    setNotify(await notificationStatus());
    setNotifyBusy(false);
  }

  /** Where the worldwide hiring push is actually landing, newest queue first. */
  const marketCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const application of apps) {
      const key = application.market || "";
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || marketEnglishLabel(a[0]).localeCompare(marketEnglishLabel(b[0])));
  }, [apps]);

  async function decideApplication(application: ApplicationRecord, next: ApplicationRecord["status"]) {
    setIntakeBusy(application.code);
    setIntakeMsg("");
    const outcome = await setApplicationStatus(application.code, next);
    if (!outcome.ok) {
      setIntakeMsg(outcome.error || "That decision wasn't recorded.");
    } else {
      setIntakeMsg(`${application.name} — ${next}.`);
      await refresh();
    }
    setIntakeBusy(null);
  }

  /** Put an applicant in the system by hand — no re-application needed.
   *  With her existing key pasted in, that exact key starts working at
   *  /intake and /console; without one, a fresh key is minted below. */
  async function registerManualApplicant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (impBusy) return;
    setImpBusy(true);
    setIntakeMsg("");
    const outcome = await importApplication({
      name: impName.trim(),
      email: impEmail.trim(),
      phone: impPhone.trim() || undefined,
      legacyCode: impKey.trim() || undefined,
      appliedAt: impAppliedAt || undefined,
    });
    setImpBusy(false);
    if (!outcome.ok || !outcome.code) {
      setIntakeMsg(outcome.error || "She wasn't registered. Try again.");
      return;
    }
    setIntakeMsg(outcome.existing
      ? `${impName.trim()} was already in the system — her working key is ${outcome.code}. Send her to /console or /intake?code=${outcome.code} and she is in; no need to redo anything.`
      : `${impName.trim()} is registered — working key ${outcome.code}. Tell her to paste it at /console (or open /intake?code=${outcome.code}). ${impKey.trim() ? "Her existing key now works." : "This is a fresh key — send it to her privately."}`);
    setImpName(""); setImpEmail(""); setImpPhone(""); setImpKey(""); setImpAppliedAt("");
    await refresh();
  }

  /* Owner looked at real money in the Stripe Dashboard (or took cash on the
   * phone) and now writes it on the books. Only unpaid orders grow a button. */
  async function confirmOrderPaid(o: OrderRecord) {
    if (orderBusy) return;
    /* Money in must match the order before anything is released: the amount
     * that actually arrived and the payment reference from Cash App / Stripe. */
    const amountInput = window.prompt(`Amount actually received for ${o.id} (order total $${o.amount}):`, String(o.amount));
    if (amountInput === null) return;
    const amountReceived = Number(amountInput.trim());
    const reference = window.prompt(`Payment reference for ${o.id} (Cash App payment ID, or Stripe ID). One reference can only settle one order:`, "");
    if (reference === null) return;
    setOrderBusy(o.id);
    setOrderMsg("");
    try {
      const r = await markOrderPaid(o.id, amountReceived, reference.trim());
      setOrders(await listOrders());
      setOrderMsg(r.ok
        ? `Order ${o.id} marked paid — $${o.amount} on the books.`
        : (r.error || "Couldn't mark that order paid."));
    } finally {
      setOrderBusy(null);
    }
  }

  async function confirmOrderRefund(o: OrderRecord) {
    if (orderBusy) return;
    const reference = window.prompt(`Refund reference for ${o.id} (Stripe refund ID or bank reference). Must be unique:`, "");
    if (reference === null) return;
    const note = window.prompt("Reason (optional):", "") ?? "";
    setOrderBusy(o.id);
    setOrderMsg("");
    try {
      const r = await refundOrder(o.id, reference.trim(), note.trim());
      setOrders(await listOrders());
      setOrderMsg(r.ok
        ? `Order ${o.id} refunded. Any linked sale commission is reversed.`
        : (r.error || "Couldn't refund that order."));
    } finally {
      setOrderBusy(null);
    }
  }

  async function logDeal() {
    if (dBusy) return;
    if (dealErr) {
      setDMsg(dealErr);
      return;
    }
    setDBusy(true);
    try {
      const r = await saveDeal(
        newDeal({
          business: dBusiness,
          leadCode: dLead,
          kind: dKind,
          pages: dKind === "template" ? dPages : undefined,
          amount: dealAmount,
          rep: sessionName(),
          notes: dNotes,
        })
      );
      setDeals(await listDeals());
      if (!r.ok || !r.deal) {
        setDMsg(r.error || "Couldn't log that deal.");
        return;
      }
      const d = r.deal; // what the server actually stored — not what we sent
      setDMsg(`Logged ${d.business} — ${money(d.amount)} sale, ${money(d.commissionTotal)} base commission pending owner review/payout.`);
      setDBusiness("");
      setDLead("");
      setDNotes("");
    } finally {
      setDBusy(false);
    }
  }

  async function setDealStatus(d: DealRecord, status: DealRecord["status"]) {
    const r = await saveDeal({ ...d, status });
    setDeals(await listDeals());
    setDMsg(r.ok ? "" : r.error || "Couldn't update that deal.");
  }

  async function deleteDeal(d: DealRecord) {
    if (!confirm(`Remove ${d.business || "this deal"} (${money(d.amount)}) from the ledger?`)) return;
    const r = await removeDeal(d.id);
    setDeals(await listDeals());
    setDMsg(r.ok ? "" : r.error || "Couldn't remove that deal.");
  }

  const isOwner = sessionRole() === "owner";
  const mine = deals.filter((d) => d.rep === sessionName());
  const sum = (xs: DealRecord[], k: keyof Pick<DealRecord, "amount" | "commissionTotal" | "commissionBonus">) =>
    xs.reduce((s, d) => s + (Number(d[k]) || 0), 0);
  const thisMonth = deals.filter((d) => {
    const t = new Date(d.closedAt);
    const n = new Date();
    return t.getFullYear() === n.getFullYear() && t.getMonth() === n.getMonth();
  });
  useEffect(() => {
    let alive = true;
    void (async () => {
      const ok = await validateSession();
      if (!alive) return;
      setAuthed(ok);
      setAuthChecking(false);
      if (ok && !requiresPasswordChange()) await refresh();
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (authed && !requiresPasswordChange()) void refresh();
  }, [authed]);

  async function doLogin(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = await login(user, pass);
      if (r.ok) {
        setAuthed(true);
        if (r.user) setOwnerUsername(r.user);
        setPass("");
      } else setErr(r.error || "Nope.");
    } catch {
      setErr("Couldn't reach the staff server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function submitForcedPassword(e: FormEvent) {
    e.preventDefault();
    if (pwNext.length < 12) {
      setPwMsg("Choose at least 12 characters.");
      return;
    }
    if (pwNext !== pwConfirm) {
      setPwMsg("The passwords do not match.");
      return;
    }
    setPwBusy(true);
    const result = await changePassword("", pwNext);
    setPwBusy(false);
    if (!result.ok) {
      setPwMsg(result.error || "Couldn't set the new password.");
      return;
    }
    setPwNext("");
    setPwConfirm("");
    setPwMsg("");
    await refresh();
  }

  async function update(l: LeadRecord) {
    await saveLead(l);
    setLeads(await listLeads());
  }

  if (authChecking) {
    return <div className="grid min-h-[70vh] place-items-center bg-ink px-5 text-sm text-white">Checking staff session…</div>;
  }

  if (!authed) {
    return (
      <div className="fixed inset-0 z-[60] grid place-items-center bg-ink px-5">
        <form onSubmit={doLogin} className="fm-card w-full max-w-sm bg-white p-8">
          <MLabel ember>Staff portal</MLabel>
          <h1 className="font-display mt-3 text-2xl font-extrabold">Clock in.</h1>
          <p className="mt-1 text-sm text-muted">Use the owner-issued account. If staff access is lost, ask the owner for a reset. Owner recovery requires access to the API server; there is no email reset.</p>
          <label className="mt-6 block">
            <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Username</span>
            <input className="fm-input" value={user} onChange={(e) => setUser(e.target.value)} autoFocus autoComplete="username" required />
          </label>
          <label className="mt-4 block">
            <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Password</span>
            <input type="password" className="fm-input" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password" required />
          </label>
          {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
          <button type="submit" disabled={busy} className="btn-ember mt-6 w-full justify-center">
            <KeyRound size={15} /> {busy ? "Checking…" : "Enter"}
          </button>
          <p className="mt-3 text-center text-xs leading-relaxed text-muted">Usernames are case-insensitive. A new or reset account must replace its temporary password on first sign-in.</p>
        </form>
      </div>
    );
  }

  /* Route map (dossier §7): /admin is admin-tier only. Trainees and reps
   * get a plain "not yours" screen instead of the staff portal.        */
  if (!isAdmin(sessionRole())) {
    return (
      <div className="mx-auto max-w-lg px-5 pt-40 pb-24 text-center">
        <p className="mlabel ember">Admin only</p>
        <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight">This door is D's.</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          The staff portal is the admin tier. Your key opens training, the queue and commissions — not this.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a href="/training" className="btn-ember">Back to your portal</a>
        </div>
      </div>
    );
  }

  if (requiresPasswordChange()) {
    return (
      <div className="grid min-h-screen place-items-center bg-ink px-5 py-20">
        <form onSubmit={submitForcedPassword} className="fm-card w-full max-w-md bg-white p-8">
          <MLabel ember>Security setup</MLabel>
          <h1 className="font-display mt-3 text-2xl font-extrabold">Set a private password.</h1>
          <p className="mt-1 text-sm leading-relaxed text-muted">This temporary sign-in is restricted. Choose a new password of at least 12 characters before using the staff portal.</p>
          <label className="mt-6 block">
            <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">New password</span>
            <input type="password" className="fm-input" value={pwNext} onChange={(e) => setPwNext(e.target.value)} autoFocus autoComplete="new-password" required minLength={12} />
          </label>
          <label className="mt-4 block">
            <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Confirm new password</span>
            <input type="password" className="fm-input" value={pwConfirm} onChange={(e) => setPwConfirm(e.target.value)} autoComplete="new-password" required minLength={12} />
          </label>
          {pwMsg && <p className="mt-3 text-sm text-red-600">{pwMsg}</p>}
          <button type="submit" disabled={pwBusy} className="btn-ember mt-6 w-full justify-center">
            <KeyRound size={14} /> {pwBusy ? "Updating…" : "Set password and continue"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 md:px-8 md:pt-36">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <MLabel ember>Staff portal</MLabel>
          <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight">Morning, {sessionName()}.</h1>
          <p className="mt-1 text-sm text-muted">Research → build 2–3 → call & close. The playbook never changes.</p>
        </div>
        <button
          onClick={() => { logout(); setAuthed(false); }}
          className="btn-ghost !py-2 !text-xs"
        >
          <LogOut size={13} /> Clock out
        </button>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        {(
          [
            ["pipeline", "Pipeline", <Users size={14} key="u" />],
            ["team", "Team & keys", <KeyRound size={14} key="k2" />],
            ["training", "Training", <Users size={14} key="u2" />],
            ["deals", "Deals & pay", <HandCoins size={14} key="d" />],
            ["orders", "Orders", <Package size={14} key="p" />],
            ["codes", "Codes", <Tags size={14} key="t" />],
            ["intake", "Intake", <KeyRound size={14} key="k" />],
            ["sentinel", "Sentinel", <ShieldCheck size={14} key="s2" />],
            ["setup", "Setup", <Settings size={14} key="s" />],
          ] as const
        ).map(([id, label, icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              "flex items-center gap-2 rounded-full border px-4 py-2 font-display text-xs font-bold transition-all",
              tab === id ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:border-ink"
            )}
          >
            {icon} {label}
          </button>
        ))}
      </div>

      {/* ── team & keys (dossier §2) ── */}
      {tab === "team" && <TeamTab />}

      {/* ── training content (dossier §2, §5) ── */}
      {tab === "training" && <TrainingTab />}

      {/* ── Sentinel monitors (owner grants; no billing required) ── */}
      {tab === "sentinel" && <SentinelTab />}

      {/* ── pipeline ── */}
      {tab === "pipeline" && (
        <div className="mt-8">
          <button
            onClick={async () => { await saveLead(newLead(sessionName(), "")); setLeads(await listLeads()); }}
            className="btn-ember !py-2.5 !text-xs"
          >
            <Plus size={14} /> New lead from research
          </button>
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {leads.map((l) => (
              <div key={l.id} className="fm-card p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-ember">{l.code} · {l.owner}</p>
                    <input
                      className="font-display mt-1 w-full bg-transparent text-lg font-bold outline-none placeholder:text-muted"
                      placeholder="Business name"
                      value={l.business}
                      onChange={(e) => update({ ...l, business: e.target.value })}
                    />
                    <input
                      className="mt-1 w-full bg-transparent text-xs text-muted outline-none placeholder:text-muted"
                      placeholder="City · industry"
                      value={`${l.city}${l.industry ? " · " + l.industry : ""}`}
                      onChange={(e) => {
                        const [city, industry] = e.target.value.split(" · ");
                        update({ ...l, city: city || "", industry: industry || "" });
                      }}
                    />
                  </div>
                  <span className={cn("shrink-0 rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-widest", STAGE_STYLE[l.stage])}>
                    {l.stage}
                  </span>
                </div>

                <div className="mt-4 grid gap-2">
                  {(
                    [
                      ["privatelyOwned", "Privately owned — not a chain"],
                      ["established5yr", "In business 5+ years"],
                      ["weakWebPresence", "Little / no web presence"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex cursor-pointer items-center gap-2.5 text-sm text-ink/80">
                      <span
                        className={cn(
                          "grid h-5 w-5 place-items-center rounded border transition-all",
                          l[key] ? "border-go bg-go text-white" : "border-line bg-white"
                        )}
                        onClick={(e) => { e.preventDefault(); update({ ...l, [key]: !l[key] }); }}
                      >
                        {l[key] && <Check size={13} />}
                      </span>
                      {label}
                    </label>
                  ))}
                </div>

                <textarea
                  className="fm-input mt-4 !py-2 text-xs"
                  rows={2}
                  placeholder="Notes — 22 yrs in, FB page only, owner's son runs it…"
                  value={l.notes}
                  onChange={(e) => update({ ...l, notes: e.target.value })}
                />

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {STAGES.map((s) => (
                    <button
                      key={s}
                      onClick={() => update({ ...l, stage: s })}
                      className={cn(
                        "rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-widest transition-all",
                        l.stage === s ? STAGE_STYLE[s] : "border-line text-muted hover:border-ink hover:text-ink"
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {leads.length === 0 && (
              <p className="text-sm text-muted">No leads yet. Morning research first — then log them here.</p>
            )}
          </div>
        </div>
      )}

      {/* ── deals & pay ── */}
      {tab === "deals" && (
        <div className="mt-8">
          {/* the pay structure, stated once, in plain words */}
          <div className="grid gap-4 md:grid-cols-4">
            {(
              [
                ["Custom builds", `${money(CUSTOM_MIN)} min`, "Owner-approved scope and quote required; portal amounts are capped at $1,000,000."],
                ["Your cut", pct, `Of every sale. A ${money(CUSTOM_MIN)} custom job pays you ${money(CUSTOM_MIN_COMMISSION)} minimum.`],
                ["Tiered-plan bonus", "Inactive", "The $50 tier 3–4 threshold is retained for future planning; no tiered monthly product is offered and the API awards no bonus."],
                ["Template builds", `${money(PAGE_PRICING[0].price)}–${money(PAGE_PRICING[PAGE_PRICING.length - 1].price)}`, `${pct} base commission; no monthly-plan bonus is active.`],
              ] as const
            ).map(([label, big, hint]) => (
              <div key={label} className="fm-card p-5">
                <p className="mlabel">{label}</p>
                <p className="font-display mt-2 text-2xl font-extrabold text-ember">{big}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{hint}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-8 lg:grid-cols-[380px_1fr]">
            {/* log a close */}
            <div className="fm-card h-fit p-6">
              <p className="mlabel">Log a close</p>
              <p className="mt-1 text-xs text-muted">Your commission shows before you save. What you see is what gets paid.</p>

              <label className="mt-4 block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Business</span>
                <input className="fm-input" value={dBusiness} onChange={(e) => setDBusiness(e.target.value)} placeholder="Your business name" />
              </label>
              <label className="mt-3 block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Lead code (optional)</span>
                <input className="fm-input font-mono" value={dLead} onChange={(e) => setDLead(e.target.value.toUpperCase())} placeholder="FM-8Q2T" />
              </label>

              <p className="mb-1 mt-4 font-display text-[11px] font-bold uppercase tracking-wider text-muted">What did they buy?</p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["template", "Template build", "priced by pages"],
                    ["custom", "Custom build", `${money(CUSTOM_MIN)} minimum`],
                  ] as const
                ).map(([k, label, sub]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setDKind(k)}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-left transition-all",
                      dKind === k ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"
                    )}
                  >
                    <span className="block font-display text-sm font-bold">{label}</span>
                    <span className={cn("block font-mono text-[10px] uppercase tracking-widest", dKind === k ? "text-white/60" : "text-muted")}>{sub}</span>
                  </button>
                ))}
              </div>

              {dKind === "template" ? (
                <label className="mt-3 block">
                  <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Pages</span>
                  <select className="fm-input" value={dPages} onChange={(e) => setDPages(Number(e.target.value))}>
                    {PAGE_PRICING.map((p) => (
                      <option key={p.pages} value={p.pages}>
                        {p.pages} page{p.pages > 1 ? "s" : ""} — {money(p.price)}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className="mt-3 block">
                  <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Sale price (≥ {money(CUSTOM_MIN)}, ≤ $1,000,000)</span>
                  <input
                    type="number"
                    min={CUSTOM_MIN}
                    max={1000000}
                    step={25}
                    className="fm-input"
                    value={dAmount}
                    onChange={(e) => setDAmount(e.target.value)}
                    placeholder={String(CUSTOM_MIN)}
                  />
                </label>
              )}

              <div className="mt-4 rounded-lg border border-line bg-paper-2 px-3 py-2 text-[11px] leading-relaxed text-muted">
                Recurring membership sales are paused. The legacy $50 tier 3–4 bonus is inactive until a tiered monthly product and its verification process exist.
              </div>

              <textarea
                className="fm-input mt-3 !py-2 text-xs"
                rows={2}
                placeholder="Notes — paid by card on the phone, wants a 2nd location page later…"
                value={dNotes}
                onChange={(e) => setDNotes(e.target.value)}
              />

              {/* live commission preview */}
              <div className="mt-4 rounded-xl border border-ember/30 bg-ember/5 p-4">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="text-muted">Sale</span>
                  <span className="font-display font-bold">{money(dealPreview.amount)}</span>
                </div>
                <div className="mt-1 flex items-baseline justify-between text-sm">
                  <span className="text-muted">{pct} base</span>
                  <span className="font-display font-bold">{money(dealPreview.base)}</span>
                </div>
                <div className="mt-1 flex items-baseline justify-between text-sm">
                  <span className="text-muted">Monthly-plan bonus</span>
                  <span className="font-display font-bold">{dealPreview.bonus ? `+${money(dealPreview.bonus)}` : "—"}</span>
                </div>
                <div className="mt-2 flex items-baseline justify-between border-t border-ember/30 pt-2">
                  <span className="font-display text-sm font-bold">You make</span>
                  <span className="font-display text-2xl font-extrabold text-ember">{money(dealPreview.total)}</span>
                </div>
                {dKind === "custom" && dealAmount > 0 && dealAmount < CUSTOM_MIN && (
                  <p className="mt-2 text-xs text-red-600">Custom builds don't go under {money(CUSTOM_MIN)}. Preview shows the floor.</p>
                )}
              </div>

              <button onClick={() => void logDeal()} disabled={dBusy} className="btn-ember mt-4 w-full justify-center !py-2.5 !text-xs disabled:opacity-60">
                <Plus size={14} /> {dBusy ? "Saving…" : "Log this close"}
              </button>
              {dMsg && (
                <p className={cn("mt-3 text-center text-xs", dMsg.startsWith("Logged") ? "font-mono uppercase tracking-widest text-go" : "text-red-600")}>{dMsg}</p>
              )}
            </div>

            {/* the ledger */}
            <div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="fm-card p-5">
                  <p className="mlabel">My earnings — all time</p>
                  <p className="font-display mt-2 text-3xl font-extrabold text-ember">{money(sum(mine, "commissionTotal"))}</p>
                  <p className="mt-1 text-xs text-muted">{mine.length} close{mine.length === 1 ? "" : "s"} · {money(sum(mine, "commissionBonus"))} in qualifying monthly-plan bonuses</p>
                </div>
                <div className="fm-card p-5">
                  <p className="mlabel">Shop — this month</p>
                  <p className="font-display mt-2 text-3xl font-extrabold">{money(sum(thisMonth, "amount"))}</p>
                  <p className="mt-1 text-xs text-muted">{thisMonth.length} deal{thisMonth.length === 1 ? "" : "s"} · {money(sum(thisMonth, "commissionTotal"))} owed in commission</p>
                </div>
                <div className="fm-card p-5">
                  <p className="mlabel">Shop — all time</p>
                  <p className="font-display mt-2 text-3xl font-extrabold">{money(sum(deals, "amount"))}</p>
                  <p className="mt-1 text-xs text-muted">{deals.length} deal{deals.length === 1 ? "" : "s"} · {deals.filter((d) => d.kind === "custom").length} custom</p>
                </div>
              </div>

              <div className="fm-card mt-4 overflow-x-auto">
                <table className="fm-table w-full min-w-[720px]">
                  <thead>
                    <tr><th>Closed</th><th>Business</th><th>Build</th><th className="!text-right">Sale</th><th className="!text-right">{pct}</th><th className="!text-right">Bonus</th><th className="!text-right">Rep gets</th><th>Rep</th><th>Status</th><th></th></tr>
                  </thead>
                  <tbody>
                    {deals.map((d) => (
                      <tr key={d.id}>
                        <td className="text-xs text-muted">{new Date(d.closedAt).toLocaleDateString()}</td>
                        <td>
                          <span className="font-display font-bold">{d.business || "—"}</span>
                          {d.leadCode && <span className="ml-2 font-mono text-[10px] uppercase tracking-widest text-ember">{d.leadCode}</span>}
                          {d.notes && <p className="mt-0.5 max-w-[260px] truncate text-[11px] text-muted" title={d.notes}>{d.notes}</p>}
                        </td>
                        <td className="text-xs">
                          {d.kind === "custom" ? (
                            <span className="rounded-full border border-ember/40 bg-ember/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-ember">custom</span>
                          ) : (
                            <span className="text-muted">{d.pages ?? "—"} pg template</span>
                          )}
                        </td>
                        <td className="text-right font-display font-bold">{money(d.amount)}</td>
                        <td className="text-right">{money(d.commissionBase)}</td>
                        <td className="text-right">{d.commissionBonus ? <span className="text-go">+{money(d.commissionBonus)}</span> : <span className="text-muted">—</span>}</td>
                        <td className="text-right font-display font-bold text-ember">{money(d.commissionTotal)}</td>
                        <td className="text-xs">{d.rep}</td>
                        <td>
                          {isOwner ? (
                            <button
                              type="button"
                              title={d.status === "paid" ? "Mark as not yet paid" : "Mark as paid out to the rep"}
                              onClick={() => void setDealStatus(d, d.status === "paid" ? "pending" : "paid")}
                              className={cn("rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase transition-colors hover:border-ink", d.status === "paid" ? "border-go/40 bg-go/10 text-go" : "border-ember/40 bg-ember/10 text-ember")}
                            >
                              {d.status}
                            </button>
                          ) : (
                            <span className={cn("rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase", d.status === "paid" ? "border-go/40 bg-go/10 text-go" : "border-ember/40 bg-ember/10 text-ember")}>
                              {d.status}
                            </span>
                          )}
                        </td>
                        <td>
                          {(isOwner || (d.rep === sessionName() && d.status !== "paid")) && (
                            <button
                              type="button"
                              title="Remove from ledger"
                              aria-label={`Remove ${d.business}`}
                              onClick={() => void deleteDeal(d)}
                              className="text-muted transition-colors hover:text-red-600"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {deals.length === 0 && (
                      <tr><td colSpan={10} className="py-8 text-center text-muted">No closes yet. Log the first one on the left — the math is done for you.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── orders ── */}
      {tab === "orders" && (
        <div className="space-y-4">
          {orderMsg && (
            <p className="rounded-xl border border-ember/30 bg-ember/5 px-4 py-3 text-xs leading-relaxed text-ink/80">{orderMsg}</p>
          )}
          <div className="fm-card overflow-x-auto">
            <table className="fm-table w-full min-w-[720px]">
              <thead>
                <tr><th>Order</th><th>Business</th><th>Template</th><th>Pages</th><th>Plan</th><th>Amount</th><th>Status</th><th>Date</th><th>Paid?</th></tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="font-mono text-xs">{o.id}{o.checkoutVia === "payment-link" ? <span className="ml-1 rounded-full bg-paper-2 px-1.5 py-0.5 font-mono text-[9px] uppercase text-muted">link</span> : null}</td>
                    <td className="font-display text-sm font-bold">{o.form?.businessName || o.form?.customerName || "—"}</td>
                    <td>{o.templateName}</td>
                    <td>{o.pages}</td>
                    <td>{o.plan}</td>
                    <td className="font-display font-bold">${o.amount}</td>
                    <td>
                      <span className={cn("rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase", o.status === "paid" ? "border-go/40 bg-go/10 text-go" : o.status === "demo" ? "border-line bg-paper-2 text-muted" : "border-ember/40 bg-ember/10 text-ember")}>
                        {o.status}
                      </span>
                    </td>
                    <td className="text-xs text-muted">{new Date(o.createdAt).toLocaleDateString()}</td>
                    <td>
                      {o.status === "refunded" ? (
                        <span className="font-mono text-[10px] uppercase text-muted">refunded</span>
                      ) : o.status === "paid" ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="font-mono text-[10px] uppercase text-go">✓{o.paidVia === "manual" ? " manual" : ""}</span>
                          {isAdmin(sessionRole()) && (
                            <button
                              type="button"
                              onClick={() => void confirmOrderRefund(o)}
                              disabled={orderBusy === o.id}
                              title="Issue the refund in Stripe first, then record it here. This locks the build and reverses linked commission."
                              className="rounded-full border border-ember/40 bg-ember/10 px-2.5 py-1 font-mono text-[10px] uppercase text-ember transition-colors hover:border-ember disabled:opacity-50"
                            >
                              {orderBusy === o.id ? "…" : "Refund"}
                            </button>
                          )}
                        </span>
                      ) : isAdmin(sessionRole()) ? (
                        <button
                          type="button"
                          onClick={() => void confirmOrderPaid(o)}
                          disabled={orderBusy === o.id}
                          title="Check the Stripe Dashboard first, then record this payment on the books."
                          className="rounded-full border border-go/40 bg-go/10 px-2.5 py-1 font-mono text-[10px] uppercase text-go transition-colors hover:border-go disabled:opacity-50"
                        >
                          {orderBusy === o.id ? "…" : "Mark paid"}
                        </button>
                      ) : (
                        <span className="font-mono text-[10px] uppercase text-muted">owner only</span>
                      )}
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr><td colSpan={9} className="py-8 text-center text-muted">No orders yet — they'll land here the moment checkout runs.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {/* ── the build sheet ────────────────────────────────────────
              An order without its feature list is a guess. Each row below
              is the literal brief the desk has to work from: who, which
              template, what they paid for on top, and what they want next.
              This used to be invisible, so the build started from a guess. */}
          <div className="fm-card p-6">
            <p className="mlabel ember">Build sheets</p>
            <p className="mt-1 text-xs text-muted">
              What each customer actually asked for. Open the portal link in a new tab to see it exactly as they do.
            </p>
            <div className="mt-4 space-y-3">
              {orders.filter((o) => o.features?.length).length === 0 && (
                <p className="py-6 text-center text-sm text-muted">
                  No orders carry a feature set yet.
                </p>
              )}
              {orders.filter((o) => o.features?.length).map((o) => {
                const addOns = (o.features || []).reduce((n, f) => n + (f.price || 0), 0);
                const contact = o.form?.email || o.form?.phone || "";
                return (
                  <details key={o.id} className="rounded-xl border border-line bg-paper-2/50 px-4 py-3">
                    <summary className="cursor-pointer list-none">
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="font-mono text-xs">{o.id}</span>
                        <span className="font-display text-sm font-bold">
                          {o.form?.businessName || o.form?.customerName || o.id}
                        </span>
                        <span className="text-xs text-muted">{o.templateName} · {o.pages}p</span>
                        <span className="ml-auto text-xs font-bold text-ember">
                          {addOns > 0 ? `+$${addOns} features` : "all included"}
                        </span>
                      </span>
                    </summary>
                    <div className="mt-3 border-t border-line pt-3">
                      <ul className="flex flex-wrap gap-1.5">
                        {(o.features || []).map((f) => (
                          <li
                            key={f.id}
                            className={cn(
                              "rounded-full border px-2.5 py-1 text-[11px]",
                              f.price ? "border-ember/40 bg-ember/5 text-ember" : "border-line bg-white text-muted"
                            )}
                          >
                            {f.name}{f.price ? ` · $${f.price}` : ""}
                          </li>
                        ))}
                      </ul>
                      <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-muted">
                        {o.form?.phone && <span>📞 {o.form.phone}</span>}
                        {o.form?.email && <span>✉ {o.form.email}</span>}
                        {o.form?.address && <span>📍 {o.form.address}</span>}
                        {contact && (
                          <a
                            className="font-display font-bold text-ember hover:underline"
                            href={`/portal?order=${encodeURIComponent(o.id)}&contact=${encodeURIComponent(contact)}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            See their portal →
                          </a>
                        )}
                      </div>
                    </div>
                  </details>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── codes ── */}
      {tab === "codes" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="fm-card overflow-x-auto">
            <table className="fm-table w-full min-w-[480px]">
              <thead><tr><th>Code</th><th>Kind</th><th>Value</th><th>Note</th></tr></thead>
              <tbody>
                {codes.map((c) => (
                  <tr key={c.code}>
                    <td className="font-mono font-semibold text-ember">{c.code}</td>
                    <td className="capitalize text-muted">{c.kind}</td>
                    <td>{c.value ? `${c.value}%` : "—"}</td>
                    <td className="text-xs text-muted">{c.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="fm-card h-fit p-6">
            <p className="mlabel">Mint a discount code</p>
            <label className="mt-4 block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Percent off</span>
              <input type="number" min={5} max={50} className="fm-input" value={newPct} onChange={(e) => setNewPct(Number(e.target.value))} />
            </label>
            <label className="mt-3 block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Note</span>
              <input className="fm-input" value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Fall fair special" />
            </label>
            <button
              onClick={async () => {
                const r = await addCode("discount", newPct, newNote);
                setFlash(`Minted ${r.code} — ${newPct}% off.`);
                setCodes(await listCodes());
              }}
              className="btn-ember mt-4 w-full justify-center !py-2.5 !text-xs"
            >
              <Plus size={14} /> Mint code
            </button>
            {flash && <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-widest text-go">{flash}</p>}
          </div>
        </div>
      )}

      {/* ── intake — sales applications (owner only) ── */}
      {tab === "intake" && (
        <div className="mt-8">
          {!isOwner ? (
            <div className="fm-card p-8 text-center">
              <p className="mlabel ember">Owner only</p>
              <p className="mt-2 text-sm text-muted">The intake queue is visible to the owner account. The API host provisions the owner login; this page does not create a default account.</p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="mlabel ember">Gated intake</p>
                  <h2 className="font-display text-xl font-bold">Stamped applications → intake keys</h2>
                  <p className="mt-1 text-xs text-muted">The API mints a high-entropy stamp when an application is submitted. That key opens <code className="font-mono">/intake?code=FM-APP-...</code> and unlocks the training download. Newest first — queue order is application time.</p>
                </div>
                {import.meta.env.DEV && <a href="/intake?code=FM-APP-DEMO01" target="_blank" rel="noreferrer" className="btn-ghost !py-2 !text-xs">Open intake (local demo)</a>}
              </div>
              <div className="mt-5 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full border border-line bg-white px-3 py-1 font-mono uppercase tracking-widest">Total: {apps.length}</span>
                <span className="rounded-full border border-amber-500/40 bg-amber-50 px-3 py-1 font-mono uppercase tracking-widest text-amber-900">Pending review: {apps.filter(a=>a.status==="pending").length}</span>
                <span className="rounded-full border border-go/30 bg-go/10 px-3 py-1 font-mono uppercase tracking-widest text-go">Approved: {apps.filter(a=>a.status==="approved").length}</span>
                <span className="rounded-full border border-ember/30 bg-ember/5 px-3 py-1 font-mono uppercase tracking-widest text-ember">Trained: {apps.filter(a=>a.trainingAccessedAt).length}</span>
                <button onClick={() => refresh()} className="rounded-full border border-ink bg-ink px-3 py-1 font-mono uppercase tracking-widest text-white">Refresh</button>
              </div>
              {apps.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="mlabel">Markets represented</span>
                  {marketCounts.map(([marketId, count]) => (
                    <span key={marketId || "unspecified"} className="rounded-full border border-line bg-white px-3 py-1 font-mono">
                      {marketEnglishLabel(marketId)}: {count}
                    </span>
                  ))}
                </div>
              )}
              {intakeMsg && <p className="mt-3 rounded-lg border border-line bg-paper-2 px-3 py-2 text-xs text-ink" role="status">{intakeMsg}</p>}
              <p className="mt-3 text-xs leading-relaxed text-muted">
                Applications arrive <strong className="text-ink">pending</strong>. Nothing in this system approves a person automatically — only the owner can move an application, and the API refuses that call from any other account.
              </p>
              {/* ── manual registration: applicants whose key was never recorded here ── */}
              <form className="fm-card mt-4 p-5" onSubmit={registerManualApplicant} aria-label="Register an applicant by hand">
                <p className="mlabel ember">Key not found for someone who already applied?</p>
                <h3 className="font-display mt-1 text-lg font-bold">Register her in the system — no re-application needed</h3>
                <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted">
                  Applicants from the old <strong className="text-ink">forge-mode-jobs</strong> page got a stamp in their browser that this
                  server never recorded, so their key “signs in” nowhere here. Take her name + email from her application email
                  (it landed in your inbox with her stamp), paste that stamp below if she still has it, and that exact key starts
                  working at <code className="font-mono">/intake</code> and <code className="font-mono">/console</code>. Leave the stamp
                  blank and a fresh key is minted for you to send her. Owner-only — only you can do this.
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-semibold">Full name *
                    <input className="fm-input mt-1" value={impName} onChange={(e) => setImpName(e.target.value)} required maxLength={120} autoComplete="name" />
                  </label>
                  <label className="text-sm font-semibold">Email *
                    <input className="fm-input mt-1" type="email" value={impEmail} onChange={(e) => setImpEmail(e.target.value)} required maxLength={200} autoComplete="email" />
                  </label>
                  <label className="text-sm font-semibold">Phone <span className="font-normal text-muted">(optional)</span>
                    <input className="fm-input mt-1" value={impPhone} onChange={(e) => setImpPhone(e.target.value)} maxLength={40} autoComplete="tel" />
                  </label>
                  <label className="text-sm font-semibold">Her existing key <span className="font-normal text-muted">(optional — from her application email)</span>
                    <input className="fm-input mt-1 font-mono uppercase" value={impKey} onChange={(e) => setImpKey(e.target.value)} placeholder="FM-APP-…" maxLength={48} autoComplete="off" spellCheck={false} />
                  </label>
                  <label className="text-sm font-semibold">Applied around <span className="font-normal text-muted">(optional — keeps her queue place)</span>
                    <input className="fm-input mt-1" type="date" value={impAppliedAt} onChange={(e) => setImpAppliedAt(e.target.value)} max={new Date().toISOString().slice(0, 10)} />
                  </label>
                </div>
                <button type="submit" disabled={impBusy} className="btn-ember mt-4 disabled:opacity-50">
                  {impBusy ? "Registering…" : <><KeyRound size={14} /> Register her in the system</>}
                </button>
              </form>
              {/* ── application mail: worldwide applicants arrive at 3 a.m. ── */}
              <div className="fm-card mt-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="mlabel ember">Application email</p>
                    <h3 className="font-display mt-1 text-lg font-bold">
                      {notify?.configured ? "New applications email you the moment they land." : "Application email is not configured."}
                    </h3>
                    {notify?.configured ? (
                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        <code className="font-mono">{notify.host}:{notify.port}</code>
                        {notify.secure ? " · implicit TLS" : " · STARTTLS or plain"}
                        {" → "}
                        <span className="font-mono">{(notify.to || []).join(", ")}</span>
                        {" · "}delivered {notify.delivered ?? 0} · failed {notify.failed ?? 0} · skipped {notify.skipped ?? 0}
                      </p>
                    ) : (
                      <div className="mt-2 max-w-2xl text-xs leading-relaxed text-muted">
                        <p>{notify?.reason || "The API has no mail settings."} Applications still arrive here — you just have to open this tab to see them.</p>
                        <pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-paper-2 p-3 font-mono text-[11px] leading-relaxed text-ink">{`FM_SMTP_HOST=smtp.gmail.com
FM_SMTP_PORT=465
FM_SMTP_SECURE=true
FM_SMTP_USER=your-address@gmail.com
FM_SMTP_PASS=16-character-app-password
FM_NOTIFY_FROM="Forge Mode Hiring <your-address@gmail.com>"
FM_NOTIFY_TO=your-address@gmail.com`}</pre>
                        <p className="mt-2">Put those in <code className="font-mono">server/.env</code> (free — a Gmail app password, no mail service to pay for), restart the API, then run <code className="font-mono">npm run notify:test</code> or use the button here. Steps: <code className="font-mono">docs/GLOBAL_HIRING_ROLLOUT.md</code>.</p>
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span className={cn(
                      "rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-widest",
                      notify?.configured ? "border-go/40 bg-go/10 text-go" : "border-line bg-paper-2 text-muted"
                    )}>
                      {notify?.configured ? "Armed" : "Off"}
                    </span>
                    <button type="button" onClick={() => testApplicationMail()} disabled={notifyBusy}
                      className="btn-ghost !py-1.5 !text-xs disabled:opacity-60">
                      {notifyBusy ? "Sending…" : "Send test email"}
                    </button>
                  </div>
                </div>
                {notifyMsg && <p className="mt-3 rounded-lg border border-line bg-paper-2 px-3 py-2 text-xs text-ink" role="status">{notifyMsg}</p>}
                {notify?.history?.length ? (
                  <ul className="mt-3 space-y-1 border-t border-line pt-3 text-[11px] text-muted">
                    {notify.history.slice(0, 5).map((entry, index) => (
                      <li key={`${entry.at}-${index}`} className="flex flex-wrap gap-2">
                        <span className={entry.ok ? "text-go" : "text-red-600"}>{entry.ok ? "sent" : "failed"}</span>
                        <span className="font-mono">{new Date(entry.at).toLocaleString()}</span>
                        <span className="truncate">{entry.subject}</span>
                        {entry.error && <span className="truncate text-red-600" title={entry.error}>{entry.error}</span>}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="fm-card mt-4 overflow-x-auto">
                <table className="fm-table w-full min-w-[1020px]">
                  <thead><tr><th>Stamp</th><th>Applicant</th><th>Contact</th><th>Market</th><th>Avail</th><th>Applied</th><th>Training</th><th>Status</th><th>Decision</th><th>Link</th></tr></thead>
                  <tbody>
                    {apps.map((a) => (
                      <tr key={a.id || a.code}>
                        <td className="font-mono text-xs font-bold text-ember">{a.code}</td>
                        <td>
                          <span className="font-display font-bold">{a.name}</span>
                          {a.salesExperience && <span className="ml-2 rounded-full bg-paper-2 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-muted">{a.salesExperience}</span>}
                          {a.why && <p className="mt-0.5 max-w-[280px] truncate text-[11px] text-muted" title={a.why}>{a.why}</p>}
                        </td>
                        <td className="text-xs"><span className="block">{a.email}</span>{a.phone && <span className="text-muted">{a.phone}</span>}</td>
                        <td className="text-xs">
                          <span className="block font-semibold text-ink">{marketEnglishLabel(a.market)}</span>
                          {a.location && <span className="block text-muted">{a.location}</span>}
                          <span className="block text-muted">{languageEnglishLabel(a.language)}</span>
                          {a.workAuthorization && <span className="mt-1 block font-mono text-[10px] uppercase tracking-widest text-go">Work eligibility confirmed</span>}
                        </td>
                        <td className="text-xs text-muted">{a.availability || "—"}</td>
                        <td className="text-xs text-muted">{new Date(a.createdAt).toLocaleString()}</td>
                        <td className="text-xs">{a.trainingAccessedAt ? <span className="rounded-full bg-go/10 px-2 py-0.5 font-mono text-[10px] text-go">{new Date(a.trainingAccessedAt).toLocaleDateString()} · {a.trainingAccessCount || 1}x</span> : <span className="text-muted">—</span>}</td>
                        <td>
                          <span title={a.statusNote || (a.statusUpdatedBy ? `Set by ${a.statusUpdatedBy}${a.statusUpdatedAt ? ` on ${new Date(a.statusUpdatedAt).toLocaleString()}` : ""}` : undefined)}
                            className={"rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase " + (a.status==="approved"?"border-go/30 bg-go/10 text-go":a.status==="rejected"?"border-red-300 bg-red-50 text-red-600":"border-line bg-paper-2 text-muted")}>{a.status}</span>
                          {a.statusNote && <span className="mt-1 block max-w-[160px] text-[10px] leading-snug text-amber-700">{a.statusNote}</span>}
                        </td>
                        <td>
                          <div className="flex flex-wrap gap-1">
                            {HIRING_DECISIONS.map((next) => (
                              <button
                                key={next}
                                type="button"
                                disabled={intakeBusy === a.code || a.status === next}
                                onClick={() => decideApplication(a, next)}
                                className={cn(
                                  "rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest disabled:opacity-40",
                                  next === "approved" && "border-go/40 bg-go/10 text-go hover:bg-go/20",
                                  next === "rejected" && "border-red-300 bg-red-50 text-red-600 hover:bg-red-100",
                                  next === "onboarded" && "border-ember/40 bg-ember/10 text-ember hover:bg-ember/20"
                                )}
                              >
                                {next}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td><a href={`/intake?code=${encodeURIComponent(a.code)}`} target="_blank" className="font-mono text-[11px] text-ember hover:underline">/intake?code={a.code}</a></td>
                      </tr>
                    ))}
                    {apps.length===0 && <tr><td colSpan={10} className="py-8 text-center text-muted">No stamped applications yet. Apply on <a href="/careers" className="text-ember underline">/careers</a>, submit one on forge-mode-jobs, or use the API <code className="font-mono">POST /api/applications</code> to mint one.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 rounded-xl border border-dashed border-line bg-paper-2/60 px-4 py-3 text-xs leading-relaxed text-muted">
                <strong className="text-ink">Wiring:</strong> this site's <code className="font-mono">/careers</code> page and the forge-mode-jobs form both <code className="font-mono">POST</code> to <code className="font-mono">{apiUrl("/api/applications")}</code> (CORS * allowed, no auth), take the returned <code className="font-mono">code</code>, and send the applicant to <code className="font-mono">{window.location.origin}/intake?code=FM-APP-...</code>. The key is the queue position — earliest <code className="font-mono">createdAt</code> is first in line. <code className="font-mono">/careers</code> also sends <code className="font-mono">market</code>, <code className="font-mono">location</code>, and <code className="font-mono">language</code>; the server accepts only values from <code className="font-mono">src/config/hiring.json</code>, and any client may read that list at <code className="font-mono">GET /api/hiring/options</code>.{" "}
                <strong className="text-ink">API host:</strong> <code className="font-mono">{apiUrl("") || window.location.origin}</code>{apiUrl("") ? "" : " (same origin — set VITE_FORGE_API at build time to use a separate API; runtime URL overrides are disabled)"}
              </div>
            </>
          )}
        </div>
      )}

      {/* ── setup: hookup status + passwords ── */}
      {tab === "setup" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <div className="fm-card h-fit p-6">
            <p className="mlabel">Hookup status</p>
            <p className="mt-1 text-xs text-muted">These are configuration signals, not end-to-end payment tests. Verify a test checkout and signed webhook delivery before accepting live payments.</p>
            <div className="mt-5 space-y-3">
              <StatusRow
                ok={status != null}
                label="Staff server"
                hint={status === undefined ? "Checking…" : status === null ? "Not reachable — run: node server/index.mjs" : "Online — logins, orders & codes sync here."}
              />
              <StatusRow
                ok={!!status?.stripe}
                label="Stripe secret key"
                hint={status?.stripe ? "Key is configured; complete a test checkout before accepting live payments." : "Add STRIPE_SECRET_KEY on the API host and restart the server."}
              />
              <StatusRow
                ok={!!status?.membershipPrice}
                label="Membership reference amount"
                hint={status?.membershipPrice ? "Amount comes from src/config/pricing.json; no Stripe Price ID is used." : "Check membershipPrice in src/config/pricing.json."}
              />
              <StatusRow
                ok={!!status?.membershipAvailable}
                label="Recurring membership checkout"
                hint={status?.membershipAvailable ? "Enabled by configuration; verify fulfillment, renewals, and cancellation in test mode." : "Paused by default. Keep it paused until recurring fulfillment, renewal, and cancellation are ready."}
              />
              <StatusRow
                ok={!!status?.webhook}
                label="Stripe webhook signing secret"
                hint={status?.webhook ? "Secret is configured; send a signed test event to verify endpoint reachability." : "Point a webhook at /api/stripe-webhook and set its signing secret on the API host."}
              />
              <StatusRow
                ok={!!status?.model}
                label="AI model (optional)"
                hint={status?.model ? "Local model connected." : "Not set — fine. The built-in engine + Type-it-yourself cover it."}
              />
            </div>
            <button onClick={() => refresh()} className="btn-ghost mt-5 w-full justify-center !py-2 !text-xs">
              Re-check connections
            </button>
          </div>

          <div className="space-y-8">
            <div className="fm-card p-6">
              <p className="mlabel">Login security</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Passwords are one-way hashed. They cannot be recovered; a reset replaces the credential and revokes existing sessions.
              </p>
              {isOwner && (
                <label className="mt-4 block">
                  <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Owner username (case-insensitive)</span>
                  <input className="fm-input font-mono" value={ownerUsername} onChange={(e) => setOwnerUsername(e.target.value.toLowerCase())} autoComplete="username" />
                </label>
              )}
              <label className="mt-4 block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Current password</span>
                <input type="password" className="fm-input" value={pwCur} onChange={(e) => setPwCur(e.target.value)} autoComplete="current-password" />
              </label>
              <label className="mt-3 block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">New password (12+ characters)</span>
                <input type="password" className="fm-input" value={pwNext} onChange={(e) => setPwNext(e.target.value)} autoComplete="new-password" minLength={12} />
              </label>
              <label className="mt-3 block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Confirm new password</span>
                <input type="password" className="fm-input" value={pwConfirm} onChange={(e) => setPwConfirm(e.target.value)} autoComplete="new-password" minLength={12} />
              </label>
              <button
                onClick={async () => {
                  if (pwNext.length < 12) { setPwMsg("Choose a password of at least 12 characters."); return; }
                  if (pwNext !== pwConfirm) { setPwMsg("The passwords do not match."); return; }
                  setPwBusy(true);
                  const r = await changePassword(pwCur, pwNext, undefined, isOwner ? ownerUsername : undefined);
                  setPwBusy(false);
                  setPwMsg(r.ok ? `Login security updated${r.user ? ` for ${r.user}` : ""}.` : r.error || "Couldn't update login security.");
                  if (r.ok) {
                    setPwCur("");
                    setPwNext("");
                    setPwConfirm("");
                    if (r.user) setOwnerUsername(r.user);
                  }
                }}
                disabled={pwBusy}
                className="btn-ember mt-4 w-full justify-center !py-2.5 !text-xs disabled:opacity-60"
              >
                <KeyRound size={14} /> {pwBusy ? "Updating…" : isOwner ? "Update username and password" : "Update password"}
              </button>
              {pwMsg && <p className="mt-3 text-center text-xs text-muted">{pwMsg}</p>}
            </div>

            {sessionRole() === "owner" && (
              <div className="fm-card p-6">
                <p className="mlabel">Staff accounts</p>
                <div className="mt-3 space-y-2">
                  {staff.map((s) => (
                    <div key={s.user} className="flex items-center justify-between rounded-xl border border-line px-4 py-2.5 text-sm">
                      <span className="font-display font-bold">{s.name} <span className="font-mono text-[11px] font-normal text-muted">({s.user})</span></span>
                      <span className="rounded-full border border-line px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-muted">{s.role}</span>
                    </div>
                  ))}
                  {staff.length === 0 && <p className="text-xs text-muted">Start the staff server to manage accounts.</p>}
                </div>
                <p className="mlabel mt-6">Reset a staff password</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">Issues a random temporary password, revokes that user’s active sessions, and requires a private password change at next sign-in. Deliver it through a separate private channel.</p>
                <input className="fm-input mt-3" placeholder="staff username" value={resetUser} onChange={(e) => setResetUser(e.target.value)} autoComplete="off" />
                <button
                  onClick={async () => {
                    const target = resetUser.trim().toLowerCase();
                    if (!target) { setResetMsg("Enter the staff username first."); return; }
                    if (target === sessionUser().toLowerCase()) { setResetMsg("Use Login security above to change your own password."); return; }
                    const temporary = generateTemporaryPassword();
                    const r = await changePassword("", temporary, target);
                    setResetMsg(r.ok ? "Temporary password issued. It is shown below once; copy it now." : r.error || "Couldn't reset it.");
                    if (r.ok) {
                      setResetCredentials({ user: target, pass: temporary });
                      setResetUser("");
                    }
                  }}
                  className="btn-ghost mt-3 w-full justify-center !py-2.5 !text-xs"
                >
                  Generate temporary password
                </button>
                {resetMsg && <p className="mt-3 text-center text-xs text-muted">{resetMsg}</p>}
                {resetCredentials && (
                  <div className="mt-4 rounded-xl border border-go/40 bg-go/5 p-4">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Temporary login — send privately</p>
                    <p className="mt-2 font-mono text-sm"><strong>Username:</strong> {resetCredentials.user}</p>
                    <p className="mt-1 break-all font-mono text-sm"><strong>Password:</strong> {resetCredentials.pass}</p>
                    <button
                      type="button"
                      onClick={async () => {
                        const text = `Username: ${resetCredentials.user}\nTemporary password: ${resetCredentials.pass}\nSign in to ${window.location.origin}/training and choose a private password immediately.`;
                        if (await copyTextToClipboard(text)) setResetCopiedFor(`${resetCredentials.user}:${resetCredentials.pass}`);
                      }}
                      className="btn-ghost mt-3 w-full justify-center !py-2 !text-xs"
                    >
                      {resetCopiedFor === `${resetCredentials.user}:${resetCredentials.pass}` ? "Copied ✓" : "Copy reset details"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusRow({ ok, label, hint }: { ok: boolean; label: string; hint: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-line px-4 py-3">
      <span className={cn("mt-1 h-2.5 w-2.5 shrink-0 rounded-full", ok ? "bg-go" : "bg-red-500")} />
      <div>
        <p className="font-display text-sm font-bold">{label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">{hint}</p>
      </div>
    </div>
  );
}
