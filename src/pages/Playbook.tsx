import { Download } from "lucide-react";
import { MLabel } from "../components/ui";
import { downloadText } from "../lib/exporter";
import md from "../../docs/ASSISTANT_PLAYBOOK.md?raw";

/* Tiny markdown renderer for the playbook subset. */
function renderLine(line: string, i: number) {
  const bold = (s: string) =>
    s.split(/\*\*(.+?)\*\*/g).map((part, j) => (j % 2 === 1 ? <strong key={j} className="font-semibold text-ink">{part}</strong> : part));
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
      <article>{md.split("\n").map(renderLine)}</article>
    </div>
  );
}
