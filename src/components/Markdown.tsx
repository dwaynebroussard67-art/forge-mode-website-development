import type { ReactNode } from "react";

/* Tiny markdown renderer for the Forge Mode doc subset (playbook,
 * training modules, pitch notes): headings, rules, quotes, lists,
 * tables, bold. Extracted from Playbook.tsx so the training portal
 * renders module content the same way the playbook renders.         */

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

export function renderLine(line: string, i: number | string) {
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

export default function Markdown({ source }: { source: string }) {
  return <article>{renderDoc(source)}</article>;
}
