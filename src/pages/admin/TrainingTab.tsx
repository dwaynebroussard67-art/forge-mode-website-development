import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  deleteModule, saveModule, trainingState,
  type TrainingModule,
} from "../../lib/portal";
import { cn } from "../../utils/cn";

/* Staff portal → Training: D owns the content (dossier §2 — "edit
 * training content"). Modules are rows; this edits them live. The
 * trainee portal re-reads on next load.                               */

type Draft = Partial<TrainingModule> & { id?: string };

const EMPTY: Draft = {
  dayNumber: 1, phase: "foundation", order: 99, requiresNote: false, title: "", summary: "", content: "",
};

export default function TrainingTab() {
  const [modules, setModules] = useState<TrainingModule[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [flash, setFlash] = useState("");
  const [offline, setOffline] = useState(false);

  async function reload() {
    try {
      const s = await trainingState();
      setModules(s.modules);
      setOffline(!!s.offline);
      setErr("");
    } catch {
      setErr("Couldn't reach the server.");
    }
  }
  useEffect(() => {
    void reload();
  }, []);

  async function save() {
    if (!draft || busy) return;
    setBusy(true);
    setErr("");
    try {
      const r = await saveModule(draft);
      if (!r.ok) {
        setErr(r.error === "title-and-content-required" ? "Title and content are required." : "The server didn't accept that.");
        return;
      }
      setDraft(null);
      setFlash("Saved — trainees see it on their next load.");
      await reload();
    } finally {
      setBusy(false);
    }
  }

  async function remove(m: TrainingModule) {
    if (!confirm(`Delete module “${m.title}”? Trainee progress for it is removed too.`)) return;
    await deleteModule(m.id);
    await reload();
  }

  return (
    <div className="mt-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mlabel ember">Training content</p>
          <h2 className="font-display text-xl font-bold">The 60-day program, module by module</h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">
            Seeded from the operator playbook (Days 1–7 foundation, weekly field check-ins, Day 60 capstone).
            Edit anything — the gate logic (all modules complete, first paid sale, or day {60}) adapts to whatever set of modules exists.
          </p>
        </div>
        <button onClick={() => { setDraft({ ...EMPTY }); setFlash(""); }} className="btn-ember !py-2 !text-xs">
          <Plus size={13} /> New module
        </button>
      </div>

      {flash && <p className="rounded-xl border border-go/40 bg-go/10 px-3 py-2 text-sm text-go">{flash}</p>}
      {offline && <p className="rounded-xl border border-ember/30 bg-ember/5 px-3 py-2 text-sm text-ink/80">Server unavailable — showing the built-in training copy. You can read it now; editing and shared progress require the API.</p>}
      {err && <p className="text-sm text-red-600">{err}</p>}

      {draft && (
        <div className="fm-card p-6">
          <p className="mlabel">{draft.id ? `Editing “${draft.title}”` : "New module"}</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Title</span>
              <input className="fm-input" value={draft.title || ""} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </label>
            <label className="block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Summary line</span>
              <input className="fm-input" value={draft.summary || ""} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} />
            </label>
            <div className="grid grid-cols-3 gap-3">
              <label className="block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Day #</span>
                <input type="number" min={1} className="fm-input" value={draft.dayNumber ?? 1} onChange={(e) => setDraft({ ...draft, dayNumber: Number(e.target.value) })} />
              </label>
              <label className="block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Order</span>
                <input type="number" className="fm-input" value={draft.order ?? 1} onChange={(e) => setDraft({ ...draft, order: Number(e.target.value) })} />
              </label>
              <label className="block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Phase</span>
                <select className="fm-input" value={draft.phase || "field"} onChange={(e) => setDraft({ ...draft, phase: e.target.value as TrainingModule["phase"] })}>
                  <option value="foundation">Foundation</option>
                  <option value="field">Field practice</option>
                  <option value="capstone">Capstone</option>
                </select>
              </label>
            </div>
            <label className="flex items-center gap-2.5 self-end text-sm">
              <input
                type="checkbox"
                checked={!!draft.requiresNote}
                onChange={(e) => setDraft({ ...draft, requiresNote: e.target.checked })}
                className="h-5 w-5 accent-[#c2410c]"
              />
              Requires a check-in note to complete
            </label>
          </div>
          <label className="mt-4 block">
            <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Content (markdown — headings, bold, lists, tables, &gt; quotes)</span>
            <textarea
              className="fm-input font-mono !text-[13px]"
              rows={14}
              value={draft.content || ""}
              onChange={(e) => setDraft({ ...draft, content: e.target.value })}
            />
          </label>
          <div className="mt-4 flex gap-2">
            <button onClick={() => void save()} disabled={busy} className="btn-ember !py-2.5 !text-xs disabled:opacity-60">
              {busy ? <><Loader2 size={13} className="animate-spin" /> Saving…</> : "Save module"}
            </button>
            <button onClick={() => setDraft(null)} className="btn-ghost !py-2.5 !text-xs">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {(modules || []).map((m) => (
          <div key={m.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-white px-4 py-3">
            <span className={cn(
              "grid h-8 w-10 shrink-0 place-items-center rounded-lg font-mono text-[11px] font-bold",
              m.phase === "foundation" ? "bg-ink text-ember" : m.phase === "capstone" ? "bg-ember text-white" : "bg-paper-2 text-muted"
            )}>
              D{m.dayNumber}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-sm font-bold">{m.title}</span>
              <span className="block truncate text-xs text-muted">{m.summary}</span>
            </span>
            {m.requiresNote && <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-muted">check-in</span>}
            <span className="font-mono text-[10px] text-muted">#{m.order}</span>
            <button onClick={() => { setDraft({ ...m }); setFlash(""); window.scrollTo({ top: 200, behavior: "smooth" }); }} className="text-muted transition-colors hover:text-ember" title="Edit">
              <Pencil size={14} />
            </button>
            <button onClick={() => void remove(m)} className="text-muted transition-colors hover:text-red-600" title="Delete">
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        {modules && modules.length === 0 && <p className="text-sm text-muted">No modules — add the first one.</p>}
        {!modules && <p className="text-sm text-muted">Loading modules…</p>}
      </div>
    </div>
  );
}
