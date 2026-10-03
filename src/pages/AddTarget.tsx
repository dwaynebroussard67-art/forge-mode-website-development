import { Check, Loader2, Moon, Plus, Trash2, UserCheck } from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import IntelIngest, { type IntelFilledRow } from "../components/IntelIngest";
import { getTemplate } from "../data/templates";
import PortalGate from "../components/PortalGate";
import { MLabel } from "../components/ui";
import { type IntelResult } from "../lib/intel";
import { queueTargets, type TargetEntryInput } from "../lib/portal";

/* ── /queue/add-target — "tonight's targets" (dossier §4) ─────────────
 * The rep supplies business details and notes. The scheduled pipeline
 * drafts an unofficial concept site and call-prep notes; it performs
 * no independent web search or factual verification.                 */

const blankEntry = (): TargetEntryInput => ({
  businessName: "", city: "", industry: "", notes: "", owner: "", phone: "", email: "",
  privatelyOwned: false, established: false, weakWebPresence: false,
});

function Boxes({ e, set }: { e: TargetEntryInput; set: (e: TargetEntryInput) => void }) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-3">
      {(
        [
          ["privatelyOwned", "Privately owned"],
          ["established", "5+ years in"],
          ["weakWebPresence", "Little/no web presence"],
        ] as const
      ).map(([key, label]) => (
        <label key={key} className="flex cursor-pointer items-center gap-2 text-xs text-ink/80">
          <input
            type="checkbox"
            checked={e[key]}
            onChange={(ev) => set({ ...e, [key]: ev.target.checked })}
            className="h-4 w-4 accent-[#c2410c]"
          />
          {label}
        </label>
      ))}
    </div>
  );
}

function EntryCard({
  e, set, onRemove, canRemove,
}: {
  e: TargetEntryInput;
  set: (e: TargetEntryInput) => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  return (
    <div className="fm-card p-5">
      <div className="flex items-start justify-between gap-3">
        <input
          className="fm-input font-display !text-base font-bold"
          placeholder="Business name (required)"
          value={e.businessName}
          onChange={(ev) => set({ ...e, businessName: ev.target.value })}
        />
        {canRemove && (
          <button onClick={onRemove} className="mt-2 text-muted transition-colors hover:text-red-600" title="Remove">
            <Trash2 size={16} />
          </button>
        )}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <input className="fm-input !py-2 text-sm" placeholder="City" value={e.city} onChange={(ev) => set({ ...e, city: ev.target.value })} />
        <input className="fm-input !py-2 text-sm" placeholder="Industry (barber, diner, roofer…)" value={e.industry} onChange={(ev) => set({ ...e, industry: ev.target.value })} />
        <input className="fm-input !py-2 text-sm" placeholder="Phone (if you have it)" value={e.phone} onChange={(ev) => set({ ...e, phone: ev.target.value })} />
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <input className="fm-input !py-2 text-sm" placeholder="Owner's name (if you know it)" value={e.owner} onChange={(ev) => set({ ...e, owner: ev.target.value })} />
        <input className="fm-input !py-2 text-sm" placeholder="Email (optional)" value={e.email} onChange={(ev) => set({ ...e, email: ev.target.value })} />
      </div>
      <textarea
        className="fm-input mt-2 !py-2 text-sm"
        rows={2}
        placeholder="What you know — 22 years in, FB page only, owner's son runs it…"
        value={e.notes}
        onChange={(ev) => set({ ...e, notes: ev.target.value })}
      />
      <div className="mt-3">
        <p className="mb-1.5 font-mono text-[10px] uppercase tracking-widest text-muted">Rep assessment only — check a box only when you have current supporting information; the pipeline does not verify it</p>
        <Boxes e={e} set={set} />
      </div>
    </div>
  );
}

function AddTargetForm() {
  const [entries, setEntries] = useState<TargetEntryInput[]>([blankEntry()]);
  const [busy, setBusy] = useState(false);
  const [queued, setQueued] = useState<number | null>(null);
  const [err, setErr] = useState("");

  /* Notes ingest — extract fields from operator-provided text. Parsed
   * details and qualification boxes are suggestions only; they are not
   * independently sourced or verified and must be checked by a human. */
  const [intelText, setIntelText] = useState("");
  const [intelRows, setIntelRows] = useState<Record<string, IntelFilledRow>>({});
  const intelBackup = useRef<TargetEntryInput | null>(null);

  function applyIntel(r: IntelResult): number {
    const rows: Record<string, IntelFilledRow> = {};
    const row = (key: string, label: string, value: string) => {
      rows[key] = { key, label, value: value.slice(0, 60) };
    };
    const first = entries[0] || blankEntry();
    intelBackup.current = { ...first };
    const patch: Partial<TargetEntryInput> = {};
    const put = (key: "businessName" | "city" | "industry" | "phone" | "owner" | "email" | "notes", label: string, val: string) => {
      if (!val) return;
      (patch as Record<string, unknown>)[key] = val;
      row(key, label, val);
    };
    put("businessName", "Name", r.businessName);
    put("city", "City", r.city);
    put("industry", "Industry", r.industry || (r.industryKey ? getTemplate(r.industryKey).industry : ""));
    put("phone", "Phone", r.phone);
    put("owner", "Owner", r.owner);
    put("email", "Email", r.email);
    const noteBits = [r.address ? `at ${r.address}` : "", r.notes].filter(Boolean);
    put("notes", "Notes", noteBits.join(" · ").slice(0, 1000));
    const boxes: [keyof TargetEntryInput, string, boolean | null][] = [
      ["privatelyOwned", "Privately owned", r.boxes.privatelyOwned],
      ["established", "5+ years in", r.boxes.established],
      ["weakWebPresence", "Little/no web", r.boxes.weakWebPresence],
    ];
    for (const [key, label, val] of boxes) {
      if (val == null) continue;
      (patch as Record<string, unknown>)[key] = val;
      row(key, label, val ? "yes" : `no${key === "established" && r.years ? ` (${r.years} yrs)` : ""}`);
    }
    setEntries((es) => [{ ...es[0], ...patch }, ...es.slice(1)]);
    setIntelRows(rows);
    return Object.keys(rows).length;
  }

  function undoIntel(key: string) {
    const b = intelBackup.current;
    if (b) setEntries((es) => [{ ...es[0], [key]: ((b as unknown) as Record<string, unknown>)[key] }, ...es.slice(1)]);
    setIntelRows((rs) => {
      const n = { ...rs };
      delete n[key];
      return n;
    });
  }

  function resetIntel() {
    const b = intelBackup.current;
    if (b) setEntries((es) => [{ ...b }, ...es.slice(1)]);
    setIntelRows({});
  }

  const [self, setSelf] = useState<TargetEntryInput>(blankEntry());
  const [selfBusy, setSelfBusy] = useState(false);
  const [selfDone, setSelfDone] = useState(false);
  const [selfErr, setSelfErr] = useState("");

  async function submitTonight() {
    const clean = entries.filter((e) => e.businessName.trim());
    if (!clean.length || busy) {
      setErr("Add at least one business name.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const r = await queueTargets(clean, "auto");
      if (!r.ok) {
        setErr("Couldn't queue those — try again.");
        return;
      }
      setQueued(r.queued || clean.length);
      setEntries([blankEntry()]);
    } finally {
      setBusy(false);
    }
  }

  async function submitSelf() {
    if (!self.businessName.trim() || selfBusy) return;
    setSelfBusy(true);
    setSelfErr("");
    try {
      const r = await queueTargets([self], "self_sourced");
      if (!r.ok) {
        setSelfErr("Couldn't queue that — try again.");
        return;
      }
      setSelfDone(true);
      setSelf(blankEntry());
    } finally {
      setSelfBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-5 pb-24 pt-32 md:px-8 md:pt-36">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <MLabel ember>Before you clock off</MLabel>
          <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Tonight's targets.</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Add businesses and the source-backed notes you gathered. At its scheduled run, the pipeline
            turns those details into an unofficial concept page and draft call notes; it does not search
            the web or verify claims. Review every detail and use the concept only with clear disclosure.
            Drafts appear in your <Link to="/queue" className="underline decoration-ember underline-offset-2">queue</Link> after processing.
          </p>
        </div>
        <Link to="/queue" className="btn-ghost !py-2.5 !text-xs">Back to the queue</Link>
      </div>

      {queued != null && (
        <div className="mt-6 rounded-2xl border-2 border-go/50 bg-go/5 p-5">
          <p className="flex items-center gap-2 font-display font-bold text-go"><Check size={16} /> {queued} target{queued === 1 ? "" : "s"} queued for tonight.</p>
          <p className="mt-1 text-sm text-muted">The scheduled pipeline will draft a concept page and call notes from these entries. It performs no independent research; review all facts and honor any contact opt-out before outreach.</p>
        </div>
      )}

      <div className="mt-8">
        <IntelIngest
          text={intelText}
          setText={setIntelText}
          onApply={applyIntel}
          filledRows={Object.values(intelRows)}
          onUndo={undoIntel}
          onReset={resetIntel}
          hint="Paste your source-backed notes to prefill the card. Check each extracted detail against its source; the parser and pipeline do not verify business facts or contact information."
          cta="Extract fields from notes"
        />
      </div>

      <div className="mt-8 space-y-4">
        {entries.map((e, i) => (
          <EntryCard
            key={i}
            e={e}
            set={(next) => setEntries(entries.map((x, j) => (j === i ? next : x)))}
            onRemove={() => setEntries(entries.filter((_, j) => j !== i))}
            canRemove={entries.length > 1}
          />
        ))}
        {err && <p className="text-sm text-red-600">{err}</p>}
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setEntries([...entries, blankEntry()])} className="btn-ghost !py-2.5 !text-xs">
            <Plus size={13} /> Another business
          </button>
          <button onClick={() => void submitTonight()} disabled={busy} className="btn-ember !py-2.5 !text-xs disabled:opacity-60">
            {busy ? <><Loader2 size={13} className="animate-spin" /> Queuing…</> : <><Moon size={13} /> Queue {entries.filter((e) => e.businessName.trim()).length || ""} for tonight</>}
          </button>
        </div>
      </div>

      <div className="mt-14 grid gap-6 lg:grid-cols-[1fr_300px]">
        <div>
          <h2 className="font-display flex items-center gap-2 text-xl font-extrabold"><UserCheck size={18} className="text-ember" /> Self-sourced lead</h2>
          <p className="mt-1 text-sm text-muted">
            For a business you know, add only information you have permission to use. The pipeline
            creates an unofficial concept and draft notes from your entry; it does not independently
            research or verify the details.
          </p>
          {selfDone ? (
            <div className="mt-4 rounded-2xl border-2 border-go/50 bg-go/5 p-5 text-sm text-go">
              <p className="font-display font-bold">Queued for an unofficial concept draft.</p>
              <button onClick={() => setSelfDone(false)} className="mt-2 font-mono text-[10px] uppercase tracking-widest text-muted hover:text-ember">add another</button>
            </div>
          ) : (
            <div className="fm-card mt-4 p-5">
              <input
                className="fm-input font-display !text-base font-bold"
                placeholder="Business name (required)"
                value={self.businessName}
                onChange={(e) => setSelf({ ...self, businessName: e.target.value })}
              />
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <input className="fm-input !py-2 text-sm" placeholder="City" value={self.city} onChange={(e) => setSelf({ ...self, city: e.target.value })} />
                <input className="fm-input !py-2 text-sm" placeholder="Industry" value={self.industry} onChange={(e) => setSelf({ ...self, industry: e.target.value })} />
                <input className="fm-input !py-2 text-sm" placeholder="Phone" value={self.phone} onChange={(e) => setSelf({ ...self, phone: e.target.value })} />
              </div>
              <textarea
                className="fm-input mt-2 !py-2 text-sm"
                rows={2}
                placeholder="What you know about them — the owner, the vibe, what they'd want a site to say…"
                value={self.notes}
                onChange={(e) => setSelf({ ...self, notes: e.target.value })}
              />
              {selfErr && <p className="mt-2 text-sm text-red-600">{selfErr}</p>}
              <button onClick={() => void submitSelf()} disabled={selfBusy || !self.businessName.trim()} className="btn-ember mt-3 !py-2.5 !text-xs disabled:opacity-60">
                {selfBusy ? <><Loader2 size={13} className="animate-spin" /> Queuing…</> : <><UserCheck size={13} /> Queue self-sourced</>}
              </button>
            </div>
          )}
        </div>
        <aside className="h-fit rounded-2xl border border-dashed border-ember/40 bg-ember/5 p-5 text-xs leading-relaxed text-ink/70">
          <p className="font-display text-sm font-bold text-ink">Verify before outreach</p>
          <p className="mt-2">Qualification checkboxes and parsed notes are operator assertions, not independent findings. Confirm the source and contact details, disclose that any concept is unofficial, and honor requests not to be contacted.</p>
        </aside>
      </div>
    </div>
  );
}

export default function AddTarget() {
  return (
    <PortalGate minTier={2} area="tonight's targets">
      {() => <AddTargetForm />}
    </PortalGate>
  );
}
