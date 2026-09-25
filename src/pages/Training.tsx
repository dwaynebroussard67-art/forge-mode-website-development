import {
  CalendarCheck, Check, ChevronDown, ExternalLink, Gift, GraduationCap, Hammer,
  Loader2, Lock, RotateCcw, Target as TargetIcon, ThumbsDown, Video, X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Markdown from "../components/Markdown";
import PortalGate from "../components/PortalGate";
import { MLabel } from "../components/ui";
import { TRAINEE_SITE_VALUE } from "../config/site";
import {
  callDecision, completeModule, downloadPacket, getGift, isAdmin, listTargets,
  logTargetOutcome, requestGift, rebuildGift, scheduleCall,
  trainingBoard, trainingState, uncompleteModule,
  type GiftRecord, type ProgressRow, type TargetRecord, type TraineeBoardRow,
  type TrainingModule, type PortalUser,
} from "../lib/portal";
import { SaleForm } from "./Queue";
import { cn } from "../utils/cn";

/* ── /training — the 60-day portal (dossier §5, §5a) ──────────────────
 * Trainee: modules + progress; the last module opens the call with D,
 * not the rep queue. Rep: stays open for reference. Admin: the board —
 * every trainee's progress, the call decisions, the gift sites.      */

const PHASES: { id: TrainingModule["phase"]; label: string; hint: string }[] = [
  { id: "foundation", label: "Foundation", hint: "Days 1–7 — read it straight, work it daily" },
  { id: "field", label: "Field practice", hint: "Days 8–59 — real targets, weekly check-ins" },
  { id: "capstone", label: "Capstone", hint: "Day 60 — your gift site + the call with D" },
];

const jitsiRoom = (user: string) => `https://meet.jit.si/forge-mode-call-${encodeURIComponent(user)}`;

function VideoCall({ user, when }: { user: string; when: string | null }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-ink">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-dark px-4 py-2.5">
        <p className="mlabel on-dark flex items-center gap-2"><Video size={12} className="text-ember" /> Live call room</p>
        <a href={jitsiRoom(user)} target="_blank" rel="noreferrer" className="font-mono text-[10px] uppercase tracking-widest text-muted-dark hover:text-ember">
          Open full window <ExternalLink size={9} className="inline" />
        </a>
      </div>
      <iframe
        title="End-of-training video call"
        src={jitsiRoom(user)}
        allow="camera; microphone; display-capture; autoplay"
        className="h-[440px] w-full border-0 bg-ink-2"
      />
      {when && (
        <p className="border-t border-line-dark px-4 py-2 text-center font-mono text-[10px] uppercase tracking-widest text-muted-dark">
          Scheduled for {new Date(when).toLocaleString()} — the room is open now if you're both early
        </p>
      )}
    </div>
  );
}

/* ── the trainee/rep experience ─────────────────────────────────────── */

function ModuleList({
  modules, progress, canWork, onDone, onUndo, busyId,
}: {
  modules: TrainingModule[];
  progress: ProgressRow[];
  canWork: boolean;
  onDone: (m: TrainingModule, note: string) => void;
  onUndo: (m: TrainingModule) => void;
  busyId: string | null;
}) {
  const [open, setOpen] = useState<string | null>(modules.find((m) => !progress.some((p) => p.moduleId === m.id))?.id ?? null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const done = useMemo(() => new Map(progress.map((p) => [p.moduleId, p])), [progress]);

  return (
    <div className="space-y-10">
      {PHASES.map((phase) => {
        const rows = modules.filter((m) => m.phase === phase.id);
        if (rows.length === 0) return null;
        return (
          <section key={phase.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-extrabold">{phase.label}</h2>
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted">{phase.hint}</p>
            </div>
            <div className="mt-4 space-y-3">
              {rows.map((m) => {
                const p = done.get(m.id);
                const isOpen = open === m.id;
                const noteOk = !m.requiresNote || !!((notes[m.id] || "").trim() || p?.note);
                return (
                  <div key={m.id} className={cn("fm-card overflow-hidden transition-shadow", isOpen && "ring-1 ring-ember/30")}>
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : m.id)}
                      className="flex w-full items-center gap-4 px-5 py-4 text-left"
                    >
                      <span className={cn(
                        "grid h-9 w-9 shrink-0 place-items-center rounded-xl font-mono text-xs font-bold",
                        p ? "bg-go text-white" : "bg-paper-2 text-muted"
                      )}>
                        {p ? <Check size={16} /> : `D${m.dayNumber}`}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display font-bold">{m.title}</span>
                        <span className="block truncate text-xs text-muted">{m.summary}</span>
                      </span>
                      {m.requiresNote && <span className="hidden rounded-full border border-line px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-muted sm:block">check-in</span>}
                      <ChevronDown size={16} className={cn("shrink-0 text-muted transition-transform", isOpen && "rotate-180")} />
                    </button>

                    {isOpen && (
                      <div className="border-t border-line px-5 py-5 md:px-6">
                        <Markdown source={m.content} />
                        <div className="mt-6 rounded-xl border border-line bg-paper-2/60 p-4">
                          {p ? (
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <p className="text-sm">
                                <span className="font-mono text-[10px] uppercase tracking-widest text-go">Completed {new Date(p.completedAt).toLocaleDateString()}</span>
                                {p.note && <span className="mt-1 block text-xs text-muted">Your check-in: “{p.note}”</span>}
                              </p>
                              {canWork && (
                                <button onClick={() => onUndo(m)} disabled={busyId === m.id} className="btn-ghost !py-2 !text-xs disabled:opacity-50">
                                  <RotateCcw size={12} /> Reopen
                                </button>
                              )}
                            </div>
                          ) : canWork ? (
                            <div>
                              {m.requiresNote && (
                                <label className="block">
                                  <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Check-in note (required)</span>
                                  <textarea
                                    className="fm-input !py-2 text-sm"
                                    rows={3}
                                    placeholder="Answer the module's check-in question honestly — D reads these."
                                    value={notes[m.id] || ""}
                                    onChange={(e) => setNotes({ ...notes, [m.id]: e.target.value })}
                                  />
                                </label>
                              )}
                              <button
                                onClick={() => onDone(m, (notes[m.id] || "").trim())}
                                disabled={busyId === m.id || !noteOk}
                                className="btn-ember mt-3 !py-2.5 !text-xs disabled:opacity-50"
                              >
                                {busyId === m.id ? <><Loader2 size={13} className="animate-spin" /> Saving…</> : <><Check size={13} /> Mark {m.title.split(" ")[0].toLowerCase()} complete</>}
                              </button>
                              {!noteOk && <p className="mt-2 text-xs text-red-600">This module needs its check-in note first.</p>}
                            </div>
                          ) : (
                            <p className="flex items-center gap-2 text-xs text-muted"><Lock size={12} /> Read-only — your training days are logged and done.</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function SchedulePanel({ user, gift, reload }: { user: PortalUser; gift: GiftRecord | null; reload: () => void }) {
  const [at, setAt] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [giftForm, setGiftForm] = useState({ businessOrProjectName: "", industry: "", notes: "" });
  const [giftBusy, setGiftBusy] = useState(false);
  const [giftErr, setGiftErr] = useState("");

  async function doSchedule() {
    if (busy) return;
    setBusy(true);
    setErr("");
    try {
      const r = await scheduleCall(at, note);
      if (!r.ok) setErr(r.error === "pick-a-time" ? "Pick a date and time first." : "Couldn't save that — try again.");
      else await reload();
    } finally {
      setBusy(false);
    }
  }

  async function doGift() {
    if (giftBusy || !giftForm.businessOrProjectName.trim()) return;
    setGiftBusy(true);
    setGiftErr("");
    try {
      const r = await requestGift(giftForm);
      if (!r.ok) setGiftErr("Couldn't build it — check the name and try again.");
      else await reload();
    } finally {
      setGiftBusy(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
      <div className="space-y-6">
        <div className="grain rounded-2xl bg-ink p-6 text-white md:p-8">
          <p className="mlabel on-dark flex items-center gap-2"><GraduationCap size={12} className="text-ember" /> Training complete</p>
          <h2 className="font-display mt-3 text-2xl font-extrabold md:text-3xl">You finished the program. Now — the call with D.</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/75">
            Completing training doesn't make you a rep — this call does. On it: your field-week numbers,
            what you learned the hard way, one live pitch. D clicks <strong className="text-white">Approve</strong> or{" "}
            <strong className="text-white">Do Not Approve</strong> live. Either way, your site is already yours — that's your
            pay for finishing, not a bonus on top.
          </p>
        </div>

        {user.callScheduledAt ? (
          <VideoCall user={user.user} when={user.callScheduledAt} />
        ) : (
          <div className="fm-card p-6">
            <p className="mlabel flex items-center gap-2"><CalendarCheck size={12} className="text-ember" /> Schedule your call</p>
            <p className="mt-1 text-xs text-muted">Pick a time in the next few days — D sees it on his board instantly.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Date & time</span>
                <input type="datetime-local" className="fm-input" value={at} onChange={(e) => setAt(e.target.value)} />
              </label>
              <label className="block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Anything D should know first</span>
                <input className="fm-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
              </label>
            </div>
            {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
            <button onClick={() => void doSchedule()} disabled={busy} className="btn-ember mt-4 !py-2.5 !text-xs disabled:opacity-60">
              {busy ? <><Loader2 size={13} className="animate-spin" /> Saving…</> : <><CalendarCheck size={13} /> Lock in the call</>}
            </button>
          </div>
        )}
      </div>

      {/* the gift site — compensation, stated plainly */}
      <div className="space-y-4">
        {gift?.builtAt ? (
          <div className="fm-card p-6">
            <p className="mlabel flex items-center gap-2"><Gift size={12} className="text-ember" /> Your site — paid in full</p>
            <h3 className="font-display mt-2 text-lg font-bold">{gift.businessOrProjectName}</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Built by the same Forge Mode engine, ${TRAINEE_SITE_VALUE}+ value, yours whether D approves you or not.
              Editor access is on — change anything, forever.
            </p>
            <div className="mt-4 grid gap-2">
              <a href={gift.specSiteUrl} target="_blank" rel="noreferrer" className="btn-ember justify-center !py-2.5 !text-xs">
                <ExternalLink size={13} /> Open your site
              </a>
              <Link to="/builder" className="btn-ghost justify-center !py-2.5 !text-xs">
                <Hammer size={13} /> Edit it in the Build Studio
              </Link>
            </div>
            <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-widest text-muted">Built {new Date(gift.builtAt).toLocaleDateString()}</p>
          </div>
        ) : (
          <div className="fm-card p-6">
            <p className="mlabel flex items-center gap-2"><Gift size={12} className="text-ember" /> Claim your site</p>
            <h3 className="font-display mt-2 text-lg font-bold">What should we build you?</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Any business or personal project — a ${TRAINEE_SITE_VALUE}+ value site, yours the moment it's built. Request it
              <strong className="text-ink"> before the call</strong> so D hands it over live, not as a promise.
            </p>
            <label className="mt-4 block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Business / project name</span>
              <input className="fm-input" value={giftForm.businessOrProjectName} onChange={(e) => setGiftForm({ ...giftForm, businessOrProjectName: e.target.value })} placeholder="Broussard Landscaping, my photography, …" />
            </label>
            <label className="mt-3 block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">What's it about? (their words, vibe, anything)</span>
              <textarea className="fm-input mt-1 !py-2 text-sm" rows={3} value={giftForm.notes} onChange={(e) => setGiftForm({ ...giftForm, notes: e.target.value })} placeholder="Family roofing crew, 22 years in, dad still climbs…" />
            </label>
            {giftErr && <p className="mt-2 text-xs text-red-600">{giftErr}</p>}
            <button onClick={() => void doGift()} disabled={giftBusy || !giftForm.businessOrProjectName.trim()} className="btn-ember mt-4 w-full justify-center !py-2.5 !text-xs disabled:opacity-50">
              {giftBusy ? <><Loader2 size={13} className="animate-spin" /> Forging your site…</> : <><Gift size={13} /> Build my site</>}
            </button>
          </div>
        )}
        <div className="rounded-2xl border border-dashed border-line bg-paper-2/50 px-5 py-4 text-xs leading-relaxed text-muted">
          <strong className="text-ink">Plain talk:</strong> if D says not approved, you keep the site and nothing else opens —
          no hard feelings, and you'll hear it stated plainly on the call. If he says approved, your key opens the rep
          queue the same day.
        </div>
      </div>
    </div>
  );
}

/* Field practice (§5, days 8–59): trainees work real targets D queued
 * for them — same queue system, same packet rules, same outcomes —
 * without opening the rep's /queue. A paid field-practice close is
 * the "first verified sale" gate trigger.                        */
function FieldPractice() {
  const [targets, setTargets] = useState<TargetRecord[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [saleOpen, setSaleOpen] = useState<string | null>(null);

  async function refresh() {
    try {
      setTargets(await listTargets());
    } catch {
      setTargets([]);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);

  if (!targets) return null;
  const live = targets.filter((t) => ["ready", "downloaded", "sold", "declined"].includes(t.status));
  if (live.length === 0) return null;

  return (
    <section className="mt-12 rounded-2xl border border-dashed border-ember/40 bg-ember/5 p-6">
      <p className="mlabel ember flex items-center gap-2"><TargetIcon size={12} /> Field practice — real targets D queued for you</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Work them like a rep: pull the packet when you're about to call, log every outcome. A close that D marks paid
        counts as your <strong className="text-ink">first verified sale</strong> — it opens your end-of-training call early.
      </p>
      <div className="mt-4 space-y-3">
        {live.map((t) => (
          <div key={t.id} className="rounded-xl border border-line bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-display text-sm font-bold">{t.businessName}</p>
                <p className="text-xs text-muted">{[t.city, t.industry].filter(Boolean).join(" · ")} · {t.status.replace("_", " ")}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {t.specSiteUrl && <a href={t.specSiteUrl} target="_blank" rel="noreferrer" className="btn-ghost !px-3 !py-1.5 !text-[11px]"><ExternalLink size={11} /> Spec site</a>}
                {t.status === "ready" && (
                  <button
                    onClick={async () => { setBusy(t.id); await downloadPacket(t.id); setBusy(null); await refresh(); }}
                    disabled={busy === t.id}
                    className="btn-ember !px-3 !py-1.5 !text-[11px] disabled:opacity-60"
                  >
                    {busy === t.id ? <Loader2 size={11} className="animate-spin" /> : null} Pull packet
                  </button>
                )}
                {t.status === "downloaded" && (
                  <>
                    <button onClick={() => setSaleOpen(saleOpen === t.id ? null : t.id)} className="btn-ember !px-3 !py-1.5 !text-[11px]">I closed it</button>
                    <button
                      onClick={async () => { setBusy(t.id); await logTargetOutcome(t.id, "declined", "field practice"); setBusy(null); await refresh(); }}
                      disabled={busy === t.id}
                      className="btn-ghost !px-3 !py-1.5 !text-[11px]"
                    >
                      <ThumbsDown size={11} /> Declined
                    </button>
                  </>
                )}
              </div>
            </div>
            {t.status === "downloaded" && t.contactInfo && (
              <p className="mt-2 text-xs text-muted">
                Contact: {[t.contactInfo.owner, t.contactInfo.phone, t.contactInfo.email].filter(Boolean).join(" · ") || "none on file — check their Google listing"}
              </p>
            )}
            {saleOpen === t.id && <SaleForm target={t} onDone={() => { setSaleOpen(null); void refresh(); }} />}
          </div>
        ))}
      </div>
    </section>
  );
}

function TrainingPortal({ user, refresh }: { user: PortalUser; refresh: () => void }) {
  const [state, setState] = useState<{ modules: TrainingModule[]; progress: ProgressRow[]; counts: { total: number; done: number }; offline?: boolean } | null>(null);
  const [gift, setGift] = useState<GiftRecord | null>(null);
  const [err, setErr] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [flash, setFlash] = useState("");

  async function reload() {
    try {
      const s = await trainingState();
      setState({ modules: s.modules, progress: s.progress, counts: s.counts, offline: s.offline });
      const g = await getGift();
      setGift(g.gift);
      refresh();
    } catch (e) {
      setErr(e instanceof Error && e.message === "unauthorized" ? "Session expired — sign in again." : "Couldn't reach the server.");
    }
  }

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onDone(m: TrainingModule, note: string) {
    setBusyId(m.id);
    setFlash("");
    try {
      const r = await completeModule(m.id, note);
      if (r.ok) {
        if ((r as { gateOpened?: boolean }).gateOpened) setFlash("gate");
        else setFlash("saved");
        await reload();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function onUndo(m: TrainingModule) {
    setBusyId(m.id);
    try {
      await uncompleteModule(m.id);
      setFlash("");
      await reload();
    } finally {
      setBusyId(null);
    }
  }

  if (err) {
    return <div className="mx-auto max-w-xl px-5 py-16 pt-40 text-center text-sm text-muted">{err}</div>;
  }
  if (!state) {
    return (
      <div className="mx-auto max-w-3xl px-5 pt-40 pb-24 text-center">
        <p className="mlabel flex items-center justify-center gap-2"><Loader2 size={14} className="animate-spin text-ember" /> Loading your program…</p>
      </div>
    );
  }

  const pct = state.counts.total ? Math.round((state.counts.done / state.counts.total) * 100) : 0;
  const dayN = user.approvedAt ? Math.min(60, Math.floor((Date.now() - new Date(user.approvedAt).getTime()) / 86400000) + 1) : 1;

  /* not approved — the plain, final state (§5a) */
  if (user.role === "trainee" && user.notApprovedAt && !user.promotedToRepAt) {
    return (
      <div className="mx-auto max-w-xl px-5 pt-40 pb-24 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-paper-2"><X size={20} className="text-muted" /></span>
        <MLabel ember>The call happened</MLabel>
        <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight">Not approved — and your site is still yours.</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          That's the whole outcome. No hard feelings, and nothing else opens. The site you claimed is paid in full —
          keep it, keep editing it in the Build Studio, and thank you for the sixty days.
        </p>
        {gift?.specSiteUrl && (
          <a href={gift.specSiteUrl} target="_blank" rel="noreferrer" className="btn-ember mt-6">Open your site</a>
        )}
      </div>
    );
  }

  /* gate open — schedule the call + claim the gift (§5a) */
  if (user.role === "trainee" && user.trainingCompletedAt) {
    return (
      <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 md:px-8 md:pt-36">
        <SchedulePanel user={user} gift={gift} reload={reload} />
      </div>
    );
  }

  /* in training (or rep reference) — the modules */
  return (
    <div className="mx-auto max-w-4xl px-5 pb-24 pt-32 md:px-8 md:pt-36">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <MLabel ember>Training portal{user.role === "rep" ? " — reference" : ""}</MLabel>
          <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">
            Day {dayN}, {user.name.split(" ")[0]}.
          </h1>
          <p className="mt-1 text-sm text-muted">
            {user.role === "rep"
              ? "You're a rep — this stays open forever. The playbook never changes."
              : "Work one module at a time. The last one opens the call with D — not the rep queue."}
          </p>
        </div>
        {user.role === "rep" && (
          <Link to="/queue" className="btn-ember !py-2.5 !text-xs">Go to your queue →</Link>
        )}
      </div>

      {state.offline && (
        <p className="mt-6 rounded-xl border border-ember/30 bg-ember/5 px-4 py-3 text-sm text-ink/80">
          Server unavailable — you can still read the full training copy. Offline completions stay on this device; reconnect before relying on shared progress.
        </p>
      )}

      <div className="mt-6 fm-card p-5">
        <div className="flex items-baseline justify-between">
          <p className="mlabel">Progress</p>
          <p className="font-display text-2xl font-extrabold text-ember">{state.counts.done}/{state.counts.total} <span className="text-sm font-bold text-muted">modules · {pct}%</span></p>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-paper-2">
          <div className="h-full rounded-full bg-ember transition-all" style={{ width: `${pct}%` }} />
        </div>
        {flash === "gate" && (
          <p className="mt-3 rounded-xl border border-go/40 bg-go/10 px-3 py-2 text-sm text-go">
            <strong>That was the last module — training complete.</strong> The schedule panel is open above the moment you reload. Your site and the call come next.
          </p>
        )}
      </div>

      <div className="mt-10">
        <ModuleList
          modules={state.modules}
          progress={state.progress}
          canWork={user.role === "trainee"}
          onDone={onDone}
          onUndo={onUndo}
          busyId={busyId}
        />
      </div>

      {user.role === "trainee" && <FieldPractice />}
    </div>
  );
}

/* ── the admin board — every trainee, the calls, the gifts ─────────── */

function AdminBoard() {
  const [rows, setRows] = useState<TraineeBoardRow[] | null>(null);
  const [err, setErr] = useState("");
  const [busyUser, setBusyUser] = useState<string | null>(null);
  const [callUser, setCallUser] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [flash, setFlash] = useState("");

  async function reload() {
    try {
      setRows(await trainingBoard());
    } catch {
      setErr("Couldn't reach the server.");
    }
  }
  useEffect(() => {
    void reload();
  }, []);

  async function decide(user: string, approve: boolean) {
    setBusyUser(user);
    setFlash("");
    try {
      const r = await callDecision(user, approve, note);
      setFlash(r.ok ? `${user} — ${approve ? "approved, key opens the rep queue now" : "not approved; gift site stays theirs"}` : r.error || "Couldn't record that.");
      setNote("");
      await reload();
    } finally {
      setBusyUser(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 md:px-8 md:pt-36">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <MLabel ember>Training board — D's view</MLabel>
          <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Every trainee, one board.</h1>
          <p className="mt-1 text-sm text-muted">Progress, scheduled calls, gift sites — and the Approve / Do Not Approve call decision. Content lives in <Link to="/admin" className="underline decoration-ember underline-offset-2">Staff portal → Training</Link>.</p>
        </div>
        <Link to="/admin" className="btn-ghost !py-2 !text-xs">Edit training content</Link>
      </div>

      {flash && <p className="mt-4 rounded-xl border border-go/40 bg-go/10 px-3 py-2 text-sm text-go">{flash}</p>}
      {err && <p className="mt-4 text-sm text-red-600">{err}</p>}

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        {(rows || []).map((t) => {
          const pct = t.moduleCount ? Math.round((t.progressCount / t.moduleCount) * 100) : 0;
          const status =
            t.role === "rep" ? { label: `Rep since ${t.promotedToRepAt ? new Date(t.promotedToRepAt).toLocaleDateString() : "—"}`, cls: "border-go/40 bg-go/10 text-go" }
            : t.notApprovedAt ? { label: "Not approved — kept the site", cls: "border-line bg-paper-2 text-muted" }
            : t.trainingCompletedAt ? { label: t.callScheduledAt ? `Call ${new Date(t.callScheduledAt).toLocaleString()}` : "Training complete — call unscheduled", cls: "border-ember/40 bg-ember/10 text-ember" }
            : { label: `In training · ${t.progressCount}/${t.moduleCount} modules`, cls: "border-line bg-paper-2 text-muted" };
          return (
            <div key={t.user} className="fm-card p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-lg font-bold">{t.name} <span className="ml-1 font-mono text-[11px] font-normal text-muted">({t.user})</span></p>
                  <p className="mt-0.5 text-xs text-muted">{t.salesCount} sale{t.salesCount === 1 ? "" : "s"} · gift {t.gift?.builtAt ? "built" : t.gift ? "requested" : "not requested"}</p>
                </div>
                <span className={cn("shrink-0 rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-widest", status.cls)}>{status.label}</span>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-paper-2">
                <div className="h-full rounded-full bg-ember" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1.5 font-mono text-[10px] uppercase tracking-widest text-muted">{pct}% · approved {t.approvedAt ? new Date(t.approvedAt).toLocaleDateString() : "—"}</p>

              <div className="mt-4 flex flex-wrap gap-2">
                {t.role === "trainee" && t.trainingCompletedAt && (
                  <>
                    <button onClick={() => void decide(t.user, true)} disabled={busyUser === t.user} className="btn-ember !px-4 !py-2 !text-xs disabled:opacity-60">
                      <Check size={12} /> Approve
                    </button>
                    <button onClick={() => void decide(t.user, false)} disabled={busyUser === t.user} className="btn-ghost !py-2 !text-xs disabled:opacity-60">
                      <X size={12} /> Do Not Approve
                    </button>
                    {t.callScheduledAt && (
                      <button onClick={() => setCallUser(callUser === t.user ? null : t.user)} className="btn-ghost !py-2 !text-xs">
                        <Video size={12} /> Join the call
                      </button>
                    )}
                  </>
                )}
                {t.gift?.builtAt && (
                  <>
                    <a href={t.gift.specSiteUrl} target="_blank" rel="noreferrer" className="btn-ghost !py-2 !text-xs"><ExternalLink size={12} /> Gift site</a>
                    <button
                      onClick={async () => { setBusyUser(t.user); await rebuildGift(t.user); setFlash(`${t.user}'s gift site rebuilt`); await reload(); setBusyUser(null); }}
                      disabled={busyUser === t.user}
                      className="btn-ghost !py-2 !text-xs disabled:opacity-60"
                    >
                      <Hammer size={12} /> Rebuild gift
                    </button>
                  </>
                )}
              </div>
              {callUser === t.user && <div className="mt-4"><VideoCall user={t.user} when={t.callScheduledAt} /></div>}
            </div>
          );
        })}
        {rows && rows.length === 0 && (
          <p className="text-sm text-muted">No trainees yet — approve an applicant in Staff portal → Team & keys.</p>
        )}
        {!rows && <p className="text-sm text-muted">Loading the board…</p>}
      </div>

      <div className="mt-8 fm-card p-5">
        <label className="block">
          <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Note attached to the next decision (optional)</span>
          <input className="fm-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Strong field numbers / needs another month on objections…" />
        </label>
      </div>
    </div>
  );
}

export default function Training() {
  return (
    <PortalGate minTier={1} area="training">
      {(user, refresh) => (isAdmin(user.role) ? <AdminBoard /> : <TrainingPortal user={user} refresh={refresh} />)}
    </PortalGate>
  );
}
