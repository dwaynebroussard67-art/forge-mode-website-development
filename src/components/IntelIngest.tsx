/* ── The ingest window ─────────────────────────────────────────────
 * One textarea, one button. Paste everything you found out about the
 * business — labeled lines or a wall of notes — and the boxes fill
 * themselves. The window is deliberately mode-agnostic: the page
 * decides what "fill the boxes" means (the Build Studio brief, the
 * Tonight's-targets entry card). Filled boxes come back as green
 * chips; each chip has an ✕ that puts that one box back.            */

import { Check, Inbox, Loader2, X, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import { INTEL_PLACEHOLDER, parseIntel, type IntelResult } from "../lib/intel";
import { cn } from "../utils/cn";

export interface IntelFilledRow {
  key: string;
  label: string;
  value: string;
}

interface Props {
  text: string;
  setText: (t: string) => void;
  /** Returns how many boxes got filled, so the window can say so. */
  onApply: (r: IntelResult) => number;
  filledRows: IntelFilledRow[];
  onUndo: (key: string) => void;
  onReset: () => void;
  hint?: string;
  cta?: string;
  placeholder?: string;
  rows?: number;
}

export default function IntelIngest({
  text,
  setText,
  onApply,
  filledRows,
  onUndo,
  onReset,
  hint,
  cta = "Plug it in — fill the boxes",
  placeholder = INTEL_PLACEHOLDER,
  rows = 5,
}: Props) {
  const [busy, setBusy] = useState(false);
  const preview = useMemo(
    () => (text.trim().length >= 3 ? parseIntel(text) : null),
    [text]
  );
  const previewCount = useMemo(() => {
    if (!preview) return 0;
    let n = 0;
    (
      ["businessName", "address", "city", "phone", "email", "owner", "industry", "vibe", "words", "about", "notes"] as const
    ).forEach((k) => {
      if (preview[k]) n++;
    });
    if (preview.services.length) n++;
    if (preview.hours.length) n++;
    return n;
  }, [preview]);

  const [notice, setNotice] = useState("");

  function apply() {
    if (!text.trim() || busy) return;
    setBusy(true);
    /* one tick so the button state is visible before any state churn */
    setTimeout(() => {
      try {
        const n = onApply(parseIntel(text));
        setNotice(
          n === 0
            ? "Couldn't find a fillable box in that. Try labels (Name: … Phone: …) or type the boxes directly."
            : ""
        );
      } finally {
        setBusy(false);
      }
    }, 150);
  }

  return (
    <div className="fm-card border-ember/30 bg-ember/5 p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="mlabel ember flex items-center gap-2">
          <Inbox size={13} /> Research ingest
        </p>
        {filledRows.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setNotice("");
              onReset();
            }}
            className="font-mono text-[10px] uppercase tracking-widest text-muted transition-colors hover:text-ember"
          >
            reset all
          </button>
        )}
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        {hint ??
          "Paste everything you found out about the business — labels optional. We read it and fill the boxes for you."}
      </p>

      <textarea
        className="fm-input mt-3 !py-3 font-mono !text-xs leading-relaxed"
        rows={rows}
        placeholder={placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
        spellCheck={false}
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={apply}
          disabled={!text.trim() || busy}
          className={cn("btn-ember !py-2.5 !text-xs disabled:opacity-60", busy && "opacity-70")}
        >
          {busy ? <Loader2 size={13} className="animate-spin" /> : <Zap size={13} />}
          {busy ? "Reading it…" : cta}
        </button>
        {text && (
          <button type="button" onClick={() => setText("")} className="btn-ghost !py-2.5 !text-xs">
            <X size={12} /> Clear
          </button>
        )}
        {preview && previewCount > 0 && filledRows.length === 0 && (
          <span className="ml-auto rounded-full border border-go/40 bg-go/10 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-go">
            {previewCount} box{previewCount === 1 ? "" : "es"} ready to fill
          </span>
        )}
      </div>

      {notice && <p className="mt-2 text-xs leading-relaxed text-red-600">{notice}</p>}

      {filledRows.length > 0 && (
        <div className="mt-4">
          <p className="font-mono text-[10px] uppercase tracking-widest text-go">
            {filledRows.length} box{filledRows.length === 1 ? "" : "es"} filled automatically
          </p>
          <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {filledRows.map((r) => (
              <div
                key={r.key}
                className="flex items-center gap-2 rounded-lg border border-go/30 bg-white px-2.5 py-1.5"
              >
                <Check size={12} className="shrink-0 text-go" />
                <span className="min-w-0 flex-1 truncate text-xs">
                  <span className="font-display font-bold text-ink">{r.label}</span>{" "}
                  <span className="text-muted">· {r.value}</span>
                </span>
                <button
                  type="button"
                  onClick={() => onUndo(r.key)}
                  title="Put this box back"
                  className="shrink-0 text-muted transition-colors hover:text-red-600"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            Every box is still editable — wrong is worse than plain.
          </p>
        </div>
      )}
    </div>
  );
}
