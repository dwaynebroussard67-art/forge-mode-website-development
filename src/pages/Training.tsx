import {
  CalendarCheck, Check, ChevronDown, ExternalLink, Gift, GraduationCap, Hammer,
  Loader2, Lock, RotateCcw, Target as TargetIcon, ThumbsDown, X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Markdown from "../components/Markdown";
import PortalGate from "../components/PortalGate";
import { MLabel } from "../components/ui";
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
 * Trainee: modules + progress; completion, a verified paid sale, or day 60
 * opens the review scheduler, not automatic rep access. Rep: reference. Admin: the board —
 * every trainee's progress, call decisions, and concept previews.     */

const PHASES: { id: TrainingModule["phase"]; label: string; hint: string }[] = [
  { id: "foundation", label: "Foundation", hint: "Days 1–7 — read it straight, work it daily" },
  { id: "field", label: "Field practice", hint: "Days 8–59 — source checks, concept review, and approved outreach" },
  { id: "capstone", label: "Capstone", hint: "Day 60 — concept preview + training review call" },
];

function ScheduledCall({ when }: { when: string | null }) {
  return (
    <div className="fm-card p-6">
      <p className="mlabel flex items-center gap-2"><CalendarCheck size={12} className="text-ember" /> Call scheduled</p>
      {when && <p className="mt-2 font-display text-lg font-bold">{new Date(when).toLocaleString()}</p>}
      <p className="mt-2 text-xs leading-relaxed text-muted">
        This portal records the time only; it does not host or secure a meeting room. Coordinate the call method directly with Forge Mode and do not share sensitive information through a public meeting link.
      </p>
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
  const [giftForm, setGiftForm] = useState({ businessOrProjectName: "" });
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
      if (!r.ok) setGiftErr("Couldn't generate the preview — check the project name and try again.");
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
            Completing training does not change your role. The owner records an approval decision after the review call.
            You may also request a generated concept preview below; it is not a reviewed production site, and its public link
            is not private. Do not enter sensitive information.
          </p>
        </div>

        {user.callScheduledAt ? (
          <ScheduledCall when={user.callScheduledAt} />
        ) : (
          <div className="fm-card p-6">
            <p className="mlabel flex items-center gap-2"><CalendarCheck size={12} className="text-ember" /> Schedule your call</p>
            <p className="mt-1 text-xs text-muted">Choose a proposed time; the request is saved for the owner to review. Coordinate the meeting method separately.</p>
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

      {/* A generated concept preview is a training deliverable, not a production website. */}
      <div className="space-y-4">
        {gift?.builtAt ? (
          <div className="fm-card p-6">
            <p className="mlabel flex items-center gap-2"><Gift size={12} className="text-ember" /> Concept preview generated</p>
            <h3 className="font-display mt-2 text-lg font-bold">{gift.businessOrProjectName}</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              This is an illustrative draft. Its details are not verified, and the preview is not linked to the Build Studio,
              a hosting account, or a custom domain. Review it before using or sharing it.
            </p>
            <div className="mt-4 grid gap-2">
              <a href={gift.specSiteUrl} target="_blank" rel="noreferrer" className="btn-ember justify-center !py-2.5 !text-xs">
                <ExternalLink size={13} /> Open concept preview
              </a>
            </div>
            <p className="mt-3 rounded-lg bg-paper-2 px-3 py-2 text-xs leading-relaxed text-muted">
              The link is publicly accessible. “Noindex” is not access control; do not include private or sensitive information.
            </p>
            <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-widest text-muted">Generated {new Date(gift.builtAt).toLocaleDateString()}</p>
          </div>
        ) : (
          <div className="fm-card p-6">
            <p className="mlabel flex items-center gap-2"><Gift size={12} className="text-ember" /> Training concept preview</p>
            <h3 className="font-display mt-2 text-lg font-bold">Choose a practice project</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              After training, you can request a generated concept preview. It is not a verified production site, and it does
              not include a Build Studio editor, hosting, or a domain. Its public link is not private, so do not enter sensitive information.
            </p>
            <label className="mt-4 block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Business / project name</span>
              <input className="fm-input" value={giftForm.businessOrProjectName} onChange={(e) => setGiftForm({ ...giftForm, businessOrProjectName: e.target.value })} placeholder="A fictional business or personal project" />
            </label>
            {giftErr && <p className="mt-2 text-xs text-red-600">{giftErr}</p>}
            <button onClick={() => void doGift()} disabled={giftBusy || !giftForm.businessOrProjectName.trim()} className="btn-ember mt-4 w-full justify-center !py-2.5 !text-xs disabled:opacity-50">
              {giftBusy ? <><Loader2 size={13} className="animate-spin" /> Generating preview…</> : <><Gift size={13} /> Generate concept preview</>}
            </button>
          </div>
        )}
        <div className="rounded-2xl border border-dashed border-line bg-paper-2/50 px-5 py-4 text-xs leading-relaxed text-muted">
          <strong className="text-ink">Plain talk:</strong> the concept preview remains available regardless of the call decision.
          Approval is recorded separately; it changes your role and access to the rep queue, not the accuracy or status of the preview.
        </div>
      </div>
    </div>
  );
}

/* Field practice (§5, days 8–59): trainees review assigned targets and
 * concepts. Demo records are non-contactable; operator-supplied facts are
 * unverified until checked.                                        */
function FieldPractice() {
  const [targets, setTargets] = useState<TargetRecord[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [saleOpen, setSaleOpen] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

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
      <p className="mlabel ember flex items-center gap-2"><TargetIcon size={12} /> Field practice — assigned targets and draft concepts</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Re-check supplied facts and source notes before outreach. A concept is not an approved customer site. Ask permission before sharing it, use appropriate contact methods, and honor opt-outs. Only a sale recorded and marked paid by the owner counts as verified.
      </p>
      {actionError && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{actionError}</p>}
      <div className="mt-4 space-y-3">
        {live.map((t) => (
          <div key={t.id} className="rounded-xl border border-line bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-display text-sm font-bold">{t.businessName}</p>
                <p className="text-xs text-muted">{[t.city, t.industry].filter(Boolean).join(" · ")} · {t.source === "demo" ? "Development demo" : t.status.replace("_", " ")}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {t.specSiteUrl && <a href={t.specSiteUrl} target="_blank" rel="noreferrer" className="btn-ghost !px-3 !py-1.5 !text-[11px]"><ExternalLink size={11} /> Spec site</a>}
                {t.status === "ready" && t.source !== "demo" && (
                  <button
                    onClick={async () => {
                      setBusy(t.id);
                      setActionError("");
                      try {
                        const result = await downloadPacket(t.id);
                        if (!result.ok) setActionError(result.error || "Could not download this packet.");
                        else await refresh();
                      } catch {
                        setActionError("Could not reach the server. Try again.");
                      } finally {
                        setBusy(null);
                      }
                    }}
                    disabled={busy === t.id}
                    className="btn-ember !px-3 !py-1.5 !text-[11px] disabled:opacity-60"
                  >
                    {busy === t.id ? <Loader2 size={11} className="animate-spin" /> : null} Pull packet
                  </button>
                )}
                {t.status === "downloaded" && t.source !== "demo" && (
                  <>
                    <button onClick={() => setSaleOpen(saleOpen === t.id ? null : t.id)} className="btn-ember !px-3 !py-1.5 !text-[11px]">I closed it</button>
                    <button
                      onClick={async () => {
                        setBusy(t.id);
                        setActionError("");
                        try {
                          const result = await logTargetOutcome(t.id, "declined", "field practice");
                          if (!result.ok) setActionError(result.error || "Could not record the outcome.");
                          else await refresh();
                        } catch {
                          setActionError("Could not reach the server. Try again.");
                        } finally {
                          setBusy(null);
                        }
                      }}
                      disabled={busy === t.id}
                      className="btn-ghost !px-3 !py-1.5 !text-[11px]"
                    >
                      <ThumbsDown size={11} /> Declined
                    </button>
                  </>
                )}
              </div>
            </div>
            {t.source === "demo" && (
              <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">Development demo — do not contact, download a sales packet, or record an outcome.</p>
            )}
            {t.status === "downloaded" && t.source !== "demo" && t.contactInfo && (
              <p className="mt-2 text-xs text-muted">
                Contact: {[t.contactInfo.owner, t.contactInfo.phone, t.contactInfo.email].filter(Boolean).join(" · ") || "none on file"} · operator-supplied; verify before use
              </p>
            )}
            {saleOpen === t.id && t.source !== "demo" && <SaleForm target={t} onDone={() => { setSaleOpen(null); void refresh(); }} />}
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
        <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight">The training review is complete.</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          The owner did not approve rep access. Your account stays in the trainee role; this does not change the status or accuracy of any generated concept preview.
        </p>
        {gift?.specSiteUrl && (
          <a href={gift.specSiteUrl} target="_blank" rel="noreferrer" className="btn-ember mt-6">Open concept preview</a>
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
              ? "You're a rep — the current training modules remain available for reference."
              : "The training gate may open after all modules, a verified paid sale, or day 60. It does not automatically approve rep access."}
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
            <strong>That was the last module — training complete.</strong> The review-call scheduler and concept-preview request are available after the portal refreshes.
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
      setFlash(r.ok ? `${user} — ${approve ? "approved, rep queue access enabled" : "not approved; training preview remains available"}` : r.error || "Couldn't record that.");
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
          <p className="mt-1 text-sm text-muted">Progress, proposed calls, training concept previews, and the approval decision. Content lives in <Link to="/admin" className="underline decoration-ember underline-offset-2">Staff portal → Training</Link>.</p>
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
                        <CalendarCheck size={12} /> Call details
                      </button>
                    )}
                  </>
                )}
                {t.gift?.builtAt && (
                  <>
                    <a href={t.gift.specSiteUrl} target="_blank" rel="noreferrer" className="btn-ghost !py-2 !text-xs"><ExternalLink size={12} /> Concept preview</a>
                    <button
                      onClick={async () => { setBusyUser(t.user); await rebuildGift(t.user); setFlash(`${t.user}'s concept preview rebuilt`); await reload(); setBusyUser(null); }}
                      disabled={busyUser === t.user}
                      className="btn-ghost !py-2 !text-xs disabled:opacity-60"
                    >
                      <Hammer size={12} /> Rebuild preview
                    </button>
                  </>
                )}
              </div>
              {callUser === t.user && <div className="mt-4"><ScheduledCall when={t.callScheduledAt} /></div>}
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
