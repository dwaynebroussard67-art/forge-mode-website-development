import { Check, Copy, Download, Plus, Trash2, Upload } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PortalGate from "../components/PortalGate";
import { MLabel } from "../components/ui";
import { CAMPAIGN } from "../data/keepTheLightsOn";
import {
  OUTREACH_CATEGORIES,
  OUTREACH_RULES,
  OUTREACH_STATUSES,
  ROSTER_STORAGE_KEY,
  type OutreachCategoryId,
  type OutreachStatusId,
  type OutreachTarget,
} from "../data/outreachTargets";
import { letterText } from "../data/sponsorLetter";
import "./Outreach.css";

/* ── Sponsor outreach — staff worksheet ───────────────────────────────
 * Gated at tier 2 (rep and above). Two jobs:
 *
 *   1. Hand over the approved letter, verbatim, in one click.
 *   2. Keep the roster of who was approached — behind the gate, because
 *      who was asked and who declined is nobody's business but ours.
 *
 * The roster starts EMPTY on purpose. This repo does not research or
 * verify contact details, so inventing a tidy list of press addresses
 * would be the most damaging thing this page could do. A human fills it
 * in, and it persists in this browser with JSON export to hand it off.
 */

const EMPTY: Omit<OutreachTarget, "id" | "updatedAt"> = {
  company: "",
  category: "wholesale",
  status: "todo",
  contactName: "",
  contactEmail: "",
  channel: "",
  notes: "",
};

function load(): OutreachTarget[] {
  try {
    const raw = localStorage.getItem(ROSTER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OutreachTarget[]) : [];
  } catch {
    return [];
  }
}

function save(rows: OutreachTarget[]) {
  try {
    localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(rows));
  } catch {
    /* private mode — the page still works, it just will not remember */
  }
}

const categoryLabel = (id: OutreachCategoryId) =>
  OUTREACH_CATEGORIES.find((c) => c.id === id)?.label ?? id;

function OutreachInner() {
  const [rows, setRows] = useState<OutreachTarget[]>([]);
  const [draft, setDraft] = useState<Omit<OutreachTarget, "id" | "updatedAt">>(EMPTY);
  const [copied, setCopied] = useState(false);
  const [filter, setFilter] = useState<OutreachStatusId | "all">("all");
  const [importError, setImportError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => setRows(load()), []);
  useEffect(() => save(rows), [rows]);

  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const s of OUTREACH_STATUSES) out[s.id] = 0;
    for (const r of rows) out[r.status] = (out[r.status] ?? 0) + 1;
    return out;
  }, [rows]);

  const visible = filter === "all" ? rows : rows.filter((r) => r.status === filter);

  async function copyLetter() {
    try {
      await navigator.clipboard.writeText(letterText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  }

  function addRow() {
    if (!draft.company.trim()) return;
    setRows((r) => [
      ...r,
      {
        ...draft,
        company: draft.company.trim(),
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        updatedAt: new Date().toISOString(),
      },
    ]);
    setDraft(EMPTY);
  }

  function patch(id: string, next: Partial<OutreachTarget>) {
    setRows((r) =>
      r.map((row) =>
        row.id === id ? { ...row, ...next, updatedAt: new Date().toISOString() } : row
      )
    );
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `keep-the-lights-on-outreach-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJson(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error("not a roster");
        setRows(parsed as OutreachTarget[]);
        setImportError("");
      } catch {
        setImportError("That file is not a roster export from this page.");
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="out-page">
      <header className="out-head">
        <MLabel ember>Staff only — sponsor outreach</MLabel>
        <h1 className="out-h1">Who we have asked, and what they said.</h1>
        <p className="out-lede">
          The public letter lives at <Link to="/sponsors">/sponsors</Link>. This page is the working
          side of it: the approved wording, and the roster of every conversation — including the
          ones that ended in a no, which never leave this page.
        </p>
        <div className="out-head-actions">
          <button type="button" className="btn-ember" onClick={copyLetter}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? "Letter copied" : "Copy the letter"}
          </button>
          <Link to="/sponsors" className="btn-ghost">
            Read the public letter
          </Link>
        </div>
      </header>

      {/* ── the rules ─────────────────────────────────────────────── */}
      <section className="out-card" aria-labelledby="out-rules">
        <h2 id="out-rules" className="out-h2">
          The rules that hold for every row below
        </h2>
        <ul className="out-rules">
          {OUTREACH_RULES.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <p className="out-warn">
          <strong>This roster is not researched for you.</strong> It starts empty because nothing in
          this repo independently researches or verifies contact details — a wrong press address is
          worse than a blank field, because somebody will send to it.
        </p>
      </section>

      {/* ── where to look ─────────────────────────────────────────── */}
      <section className="out-card" aria-labelledby="out-where">
        <h2 id="out-where" className="out-h2">
          Where to look, cheapest yes first
        </h2>
        <div className="out-cats">
          {OUTREACH_CATEGORIES.map((c) => (
            <article key={c.id} className="out-cat">
              <p className="out-cat-n">{counts["todo"] >= 0 ? categoryLabel(c.id) : ""}</p>
              <h3>{c.ask}</h3>
              <p>{c.why}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── the roster ────────────────────────────────────────────── */}
      <section className="out-card" aria-labelledby="out-roster">
        <div className="out-roster-head">
          <h2 id="out-roster" className="out-h2">
            The roster
          </h2>
          <p className="out-storage">
            Saved in this browser only. Export before you hand this off or clear your browser data.
          </p>
        </div>

        <div className="out-statusbar" role="group" aria-label="Filter by status">
          <button
            type="button"
            className={filter === "all" ? "out-chip out-chip-on" : "out-chip"}
            onClick={() => setFilter("all")}
          >
            All <b>{rows.length}</b>
          </button>
          {OUTREACH_STATUSES.map((s) => (
            <button
              key={s.id}
              type="button"
              className={filter === s.id ? "out-chip out-chip-on" : "out-chip"}
              onClick={() => setFilter(s.id)}
            >
              {s.label} <b>{counts[s.id] ?? 0}</b>
            </button>
          ))}
        </div>

        {rows.length === 0 ? (
          <p className="out-empty">
            Nothing here yet. That is expected — the roster ships empty, and the first company gets
            added below once a human has an actual contact.
          </p>
        ) : visible.length === 0 ? (
          <p className="out-empty">No rows with that status.</p>
        ) : (
          <div className="out-tablewrap">
            <table className="out-table">
              <thead>
                <tr>
                  <th scope="col">Company</th>
                  <th scope="col">Type</th>
                  <th scope="col">Contact</th>
                  <th scope="col">Status</th>
                  <th scope="col">Notes</th>
                  <th scope="col">
                    <span className="sr-only">Remove</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <input
                        className="fm-input out-cell"
                        value={r.company}
                        onChange={(e) => patch(r.id, { company: e.target.value })}
                        aria-label={`Company for ${r.company || "row"}`}
                      />
                      <span className="out-stamp">
                        {new Date(r.updatedAt).toLocaleDateString()}
                      </span>
                    </td>
                    <td>
                      <select
                        className="fm-input out-cell"
                        value={r.category}
                        onChange={(e) =>
                          patch(r.id, { category: e.target.value as OutreachCategoryId })
                        }
                        aria-label="Category"
                      >
                        {OUTREACH_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        className="fm-input out-cell"
                        value={r.contactName}
                        placeholder="Name"
                        onChange={(e) => patch(r.id, { contactName: e.target.value })}
                        aria-label="Contact name"
                      />
                      <input
                        className="fm-input out-cell out-cell-tight"
                        value={r.contactEmail}
                        placeholder="Email or form URL"
                        onChange={(e) => patch(r.id, { contactEmail: e.target.value })}
                        aria-label="Contact email or form"
                      />
                    </td>
                    <td>
                      <select
                        className="fm-input out-cell"
                        value={r.status}
                        onChange={(e) => patch(r.id, { status: e.target.value as OutreachStatusId })}
                        aria-label="Status"
                      >
                        {OUTREACH_STATUSES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <textarea
                        className="fm-input out-cell out-notes"
                        value={r.notes}
                        placeholder="What was said — stays here"
                        onChange={(e) => patch(r.id, { notes: e.target.value })}
                        aria-label="Notes"
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="out-del"
                        onClick={() => setRows((all) => all.filter((x) => x.id !== r.id))}
                        aria-label={`Remove ${r.company || "row"}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="out-actions">
          <button type="button" className="btn-ghost" onClick={exportJson} disabled={!rows.length}>
            <Download size={15} /> Export JSON
          </button>
          <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}>
            <Upload size={15} /> Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="out-file"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importJson(f);
              e.target.value = "";
            }}
          />
          {importError ? <span className="out-import-error">{importError}</span> : null}
        </div>
      </section>

      {/* ── add a row ─────────────────────────────────────────────── */}
      <section className="out-card" aria-labelledby="out-add">
        <h2 id="out-add" className="out-h2">
          Add a company
        </h2>
        <div className="out-form">
          <label className="out-field">
            <span>Company</span>
            <input
              className="fm-input"
              value={draft.company}
              onChange={(e) => setDraft({ ...draft, company: e.target.value })}
              placeholder="Who is the letter going to?"
            />
          </label>
          <label className="out-field">
            <span>Type</span>
            <select
              className="fm-input"
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value as OutreachCategoryId })}
            >
              {OUTREACH_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="out-field">
            <span>Contact name</span>
            <input
              className="fm-input"
              value={draft.contactName}
              onChange={(e) => setDraft({ ...draft, contactName: e.target.value })}
              placeholder="A person, if we have one"
            />
          </label>
          <label className="out-field">
            <span>Email or form URL</span>
            <input
              className="fm-input"
              value={draft.contactEmail}
              onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })}
              placeholder="Where the letter actually goes"
            />
          </label>
          <label className="out-field out-field-wide">
            <span>Notes</span>
            <input
              className="fm-input"
              value={draft.notes}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              placeholder="Anything the next person needs to know"
            />
          </label>
        </div>
        <button type="button" className="btn-ember out-addbtn" onClick={addRow} disabled={!draft.company.trim()}>
          <Plus size={15} /> Add to roster
        </button>
      </section>

      <p className="out-foot">
        {CAMPAIGN.title} is an initiative by {CAMPAIGN.organizer} and {CAMPAIGN.coOrganizer}, hosted by {CAMPAIGN.hostShort}.
        Nothing on this page is public, and nothing here collects donations.
      </p>
    </div>
  );
}

export default function Outreach() {
  return (
    <PortalGate minTier={2} area="sponsor outreach">
      {() => <OutreachInner />}
    </PortalGate>
  );
}
