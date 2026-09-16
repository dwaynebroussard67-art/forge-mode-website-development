import { Download, KeyRound } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { MLabel } from "../components/ui";
import { downloadText } from "../lib/exporter";
import { isAuthed, login, validateSession } from "../lib/store";
import md from "../../docs/ASSISTANT_PLAYBOOK.md?raw";

/* Tiny markdown renderer for the playbook subset. */
const bold = (s: string) =>
  s.split(/\*\*(.+?)\*\*/g).map((part, j) => (j % 2 === 1 ? <strong key={j} className="font-semibold text-ink">{part}</strong> : part));

const isTableRow = (line: string) => /^\s*\|.*\|\s*$/.test(line);
const isTableRule = (line: string) => /^\s*\|(\s*:?-{2,}:?\s*\|)+\s*$/.test(line);
const splitRow = (line: string) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());

function renderTable(rows: string[], key: number) {
  const [head, ...rest] = rows;
  const bodyRows = rest.filter((r) => !isTableRule(r));
  const headCells = splitRow(head);
  return (
    <div key={key} className="fm-card my-6 overflow-x-auto">
      <table className="fm-table w-full min-w-[420px]">
        <thead>
          <tr>{headCells.map((c, j) => <th key={j} className={j > 0 ? "!text-right" : undefined}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {bodyRows.map((r, i) => (
            <tr key={i}>
              {splitRow(r).map((c, j) => (
                <td key={j} className={j > 0 ? "text-right" : "font-display font-bold"}>{bold(c)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Groups consecutive table rows into one block; everything else is a line. */
function renderDoc(src: string) {
  const lines = src.split("\n");
  const out: ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (isTableRow(lines[i])) {
      const start = i;
      while (i + 1 < lines.length && isTableRow(lines[i + 1])) i++;
      out.push(renderTable(lines.slice(start, i + 1), start));
      continue;
    }
    out.push(renderLine(lines[i], i));
  }
  return out;
}

function renderLine(line: string, i: number) {
  if (line.startsWith("# "))
    return <h1 key={i} className="font-display text-4xl font-extrabold tracking-tight md:text-5xl">{line.slice(2)}</h1>;
  if (line.startsWith("## "))
    return <h2 key={i} className="font-display mt-12 text-2xl font-extrabold tracking-tight text-ember">{line.slice(3)}</h2>;
  if (line.startsWith("### "))
    return <h3 key={i} className="font-display mt-8 text-lg font-bold">{line.slice(4)}</h3>;
  if (line.startsWith("---"))
    return <hr key={i} className="my-10 border-line" />;
  if (line.startsWith("> "))
    return <blockquote key={i} className="my-3 border-l-2 border-ember pl-4 font-serifit italic text-ink/80">{bold(line.slice(2))}</blockquote>;
  if (/^\d+\.\s/.test(line))
    return <p key={i} className="my-2 pl-6 relative text-[15px] leading-relaxed text-ink/80"><span className="idx absolute left-0">{line.match(/^\d+/)![0]}</span>{bold(line.replace(/^\d+\.\s/, ""))}</p>;
  if (line.startsWith("- "))
    return <p key={i} className="my-2 pl-5 relative text-[15px] leading-relaxed text-ink/80"><span className="absolute left-0 text-ember">✳</span>{bold(line.slice(2))}</p>;
  if (line.startsWith("*") && line.endsWith("*"))
    return <p key={i} className="mt-10 font-serifit italic text-muted">{line.replace(/\*/g, "")}</p>;
  if (line.trim() === "") return <div key={i} className="h-2" />;
  return <p key={i} className="my-2 text-[15px] leading-relaxed text-ink/80">{bold(line)}</p>;
}

export default function Playbook() {
  const [authed, setAuthed] = useState(isAuthed());
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const ok = await validateSession();
      if (alive) setAuthed(ok);
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function doLogin(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = await login(user, pass);
      if (r.ok) setAuthed(true);
      else setErr(r.error || "Nope.");
    } catch {
      setErr("Couldn't reach the staff server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!authed) {
    return (
      <div className="grid min-h-[70vh] place-items-center px-5 pt-32 pb-24">
        <form onSubmit={doLogin} className="fm-card w-full max-w-sm bg-white p-8">
          <MLabel ember>Staff only</MLabel>
          <h1 className="font-display mt-3 text-2xl font-extrabold">Clock in to read the playbook.</h1>
          <p className="mt-1 text-sm text-muted">Same credentials as the staff portal. Owner-issued only.</p>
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
          <p className="mt-4 text-center font-mono text-[10px] uppercase tracking-widest text-muted">demo: owner / start-tonight</p>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-5 pb-24 pt-32 md:pt-40">
      <MLabel>Staff only — internal</MLabel>
      <div className="mt-4 flex items-start justify-between gap-6">
        <p className="text-sm text-muted">
          How we research, build and close. New hire? This is your first week's reading.
        </p>
        <button onClick={() => downloadText("FORGE-MODE-PLAYBOOK.md", md, "text/markdown")} className="btn-ghost shrink-0 !py-2 !text-xs">
          <Download size={13} /> .md
        </button>
      </div>
      <hr className="mb-8 mt-6 border-line" />
      <article>{renderDoc(md)}</article>
    </div>
  );
}
