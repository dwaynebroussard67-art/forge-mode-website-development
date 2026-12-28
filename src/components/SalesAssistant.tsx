import { Bot, Loader2, Send, Sparkles, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import {
  ASSISTANT_QUICK_PROMPTS, ASSISTANT_WELCOME, CONSENT_TEXT, askAssistant, cannedAnswerFor, submitAssistantLead,
  type AssistantTurn,
} from "../lib/assistant";
import { cn } from "../utils/cn";

/* The website assistant. It is an AI, it says so, and it never contacts anyone
 * on its own: a visitor who wants a person must tick the consent box, and only
 * then does their lead reach the owner.
 *
 * Two mounts, one brain:
 *   • <AssistantChatInline /> — the home page itself, Claude/Arena-style:
 *     Sparkle's chat box centered in the opening view with the starter
 *     questions rendered OUTSIDE the box underneath it.
 *   • default export — the floating launcher on other public pages. Hidden
 *     on "/" (the inline chat is already there) and on staff/portal screens. */

const HIDDEN_PREFIXES = [
  "/admin", "/queue", "/training", "/commissions", "/build-request", "/portal", "/console", "/sales-console",
  "/account", "/order", "/builder", "/intake", "/sales", "/join", "/onboard", "/playbook",
];

function AssistantPanel({ inline = false, sourcePage, onClose }: { inline?: boolean; sourcePage: string; onClose?: () => void }) {
  const [messages, setMessages] = useState<AssistantTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [leadMode, setLeadMode] = useState(false);
  const [lead, setLead] = useState({ name: "", email: "", phone: "", note: "" });
  const [consent, setConsent] = useState(false);
  const [leadBusy, setLeadBusy] = useState(false);
  const [leadDone, setLeadDone] = useState(false);
  const [leadError, setLeadError] = useState("");

  const transcript: AssistantTurn[] = messages.length ? messages : ASSISTANT_WELCOME;

  async function sendText(raw: string) {
    const text = raw.trim();
    if (!text || sending) return;
    const next: AssistantTurn[] = [...transcript, { role: "user", content: text }];
    setMessages(next);
    setDraft("");
    setSending(true);
    const r = await askAssistant(next);
    setSending(false);
    if (r.ok && r.reply) {
      setMessages([...next, { role: "assistant", content: r.reply }]);
      if (r.handoff) setLeadMode(true);
      return;
    }
    /* API unreachable (e.g. static-only deploy): the starter questions
     * still get their real answers locally instead of a dead end. */
    const canned = cannedAnswerFor(text);
    if (canned) {
      setMessages([...next, { role: "assistant", content: canned }]);
      return;
    }
    setMessages([
      ...next,
      {
        role: "assistant",
        content: "The assistant is unavailable right now. You can leave your details below and a person will review them, or use the contact page.",
      },
    ]);
    setLeadMode(true);
  }

  function send(e?: FormEvent) {
    e?.preventDefault();
    void sendText(draft);
  }

  const contactOk = lead.name.trim().length >= 2 && (lead.email.trim() !== "" || lead.phone.trim() !== "");

  async function sendLead(e: FormEvent) {
    e.preventDefault();
    if (!consent || !contactOk || leadBusy) return;
    setLeadBusy(true);
    setLeadError("");
    const r = await submitAssistantLead({
      ...lead,
      consent: true,
      sourcePage: sourcePage.slice(0, 200),
    });
    setLeadBusy(false);
    if (r.ok) setLeadDone(true);
    else setLeadError(r.error === "contact-required" ? "Add a valid email or a phone number." : "Could not send right now. Please try the contact page.");
  }

  return (
    <>
    <div
      role={inline ? undefined : "dialog"}
      aria-label="Forge Mode website assistant"
      className={inline
        ? "flex flex-col overflow-hidden rounded-[28px] border border-white/15 bg-white text-ink shadow-2xl"
        : "flex max-h-[70vh] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl"}
    >
      <div className="flex items-center justify-between gap-3 border-b border-line bg-paper-2 px-4 py-3">
        <div className="flex items-center gap-2.5">
          {/* Sparkle: the assistant's face — a pulsing sparkle avatar that
              sits in the box waiting to answer any question. */}
          <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ember text-white shadow-[0_0_0_4px_rgba(255,77,18,0.15)]">
            <Sparkles size={17} className={sending ? "animate-spin [animation-duration:1.6s]" : "animate-pulse"} />
            <span className="ember-dot absolute -right-0.5 -top-0.5 !h-2 !w-2 border border-white" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-sm font-bold leading-tight">{inline ? "Sparkle" : "Forge Mode assistant"}</p>
            <p className="font-mono text-[9px] uppercase tracking-widest text-muted" role="status">
              {sending ? "Sparkle is thinking…" : inline ? "Waiting to answer any question · AI, not a person" : "AI · not a person"}
            </p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-ink/5" aria-label="Close assistant">
            <X size={16} />
          </button>
        )}
      </div>

      <div className={cn("flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm", inline && "max-h-[340px]")} aria-live="polite">
        {transcript.map((m, i) => (
          <div key={i} className={cn("flex items-start gap-2", m.role === "user" && "justify-end")}>
            {inline && m.role === "assistant" && (
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ember/10 text-ember" aria-hidden="true">
                <Sparkles size={13} />
              </span>
            )}
            <div className={cn("max-w-[88%] whitespace-pre-wrap rounded-2xl px-3 py-2 leading-relaxed", m.role === "user" ? "bg-ink text-white" : "bg-paper-2 text-ink")}>
              {m.content}
            </div>
          </div>
        ))}
        {sending && <p className="flex items-center gap-2 text-xs text-muted"><Loader2 size={12} className="animate-spin" /> Thinking…</p>}

        {leadMode && !leadDone && (
          <form onSubmit={sendLead} className="space-y-2 rounded-xl border border-ember/30 bg-ember/5 p-3">
            <p className="text-xs font-semibold text-ink/80">Leave your details for a person to review</p>
            <input className="fm-input !py-2 text-sm" placeholder="Your name" value={lead.name} onChange={(e) => setLead({ ...lead, name: e.target.value })} required />
            <input className="fm-input !py-2 text-sm" placeholder="Email" type="email" value={lead.email} onChange={(e) => setLead({ ...lead, email: e.target.value })} />
            <input className="fm-input !py-2 text-sm" placeholder="Phone (if you prefer)" type="tel" value={lead.phone} onChange={(e) => setLead({ ...lead, phone: e.target.value })} />
            <textarea className="fm-input !py-2 text-sm" rows={2} placeholder="What would you like help with?" value={lead.note} onChange={(e) => setLead({ ...lead, note: e.target.value })} />
            <label className="flex items-start gap-2 text-[11px] leading-snug text-ink/75">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>{CONSENT_TEXT}</span>
            </label>
            {leadError && <p className="text-xs text-red-700">{leadError}</p>}
            <button type="submit" disabled={!consent || !contactOk || leadBusy} className="btn-ember w-full !py-2 !text-xs disabled:opacity-50">
              {leadBusy ? <><Loader2 size={12} className="animate-spin" /> Sending…</> : "Send my details"}
            </button>
            <p className="text-[10px] leading-snug text-muted">Sending details does not create an order or commit you to anything. Nobody will contact you unless you ticked the box above.</p>
          </form>
        )}
        {leadDone && (
          <p className="rounded-xl border border-go/30 bg-go/5 px-3 py-2 text-xs text-ink/80">
            Thanks. Your details are with the team, and your consent is recorded. No sale, price or date has been agreed.
          </p>
        )}
      </div>

      {/* Floating widget keeps its starter questions inside the box;
          the home-page chat renders them OUTSIDE, under the box (below). */}
      {!inline && messages.length === 0 && (
        <div className="flex flex-wrap gap-1.5 px-4 pb-3" aria-label="Starter questions">
          {ASSISTANT_QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt} type="button" disabled={sending}
              onClick={() => void sendText(prompt)}
              className="rounded-full border border-ember/40 bg-ember/5 px-3 py-1.5 text-xs font-semibold text-ember transition-colors hover:bg-ember hover:text-white disabled:opacity-50"
            >{prompt}</button>
          ))}
        </div>
      )}

      <form onSubmit={send} className={cn("flex items-center gap-2 border-t border-line p-3", inline && "p-3.5")}>
        {inline && (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ember/10 text-ember" aria-hidden="true">
            <Sparkles size={16} className={sending ? "animate-spin [animation-duration:1.6s]" : "animate-pulse"} />
          </span>
        )}
        <input
          className={cn("fm-input text-sm", inline ? "!rounded-full !py-3 !px-4" : "!py-2")}
          placeholder={inline ? "Message Sparkle… ask anything" : "Ask about pricing, templates…"}
          value={draft}
          maxLength={1000}
          onChange={(e) => setDraft(e.target.value)}
          aria-label="Message the assistant"
        />
        <button type="submit" disabled={!draft.trim() || sending} className={cn("btn-ember disabled:opacity-50", inline ? "!rounded-full !p-3" : "!p-2.5")} aria-label="Send">
          <Send size={14} />
        </button>
      </form>
      {!leadMode && !leadDone && (
        <button onClick={() => setLeadMode(true)} className="border-t border-line px-4 py-2 text-left text-xs text-muted hover:bg-paper-2">
          Would you like a person to contact you? Leave your details →
        </button>
      )}
    </div>

    {/* Home page: the questions live OUTSIDE the box, under it — tap one
        and it goes straight into the chat above as your first message. */}
    {inline && messages.length === 0 && (
      <div className="mt-4 grid gap-2 sm:grid-cols-2" aria-label="Starter questions">
        {ASSISTANT_QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt} type="button" disabled={sending}
            onClick={() => void sendText(prompt)}
            className="group flex items-center gap-2 rounded-2xl border border-white/20 bg-white/[0.06] px-4 py-3 text-left text-sm font-medium text-white backdrop-blur transition-colors hover:border-ember hover:bg-white/10 disabled:opacity-50"
          >
            <Sparkles size={14} className="shrink-0 text-ember transition-transform group-hover:scale-110" aria-hidden="true" />
            <span>{prompt}</span>
          </button>
        ))}
      </div>
    )}
    </>
  );
}

/** Open-by-default chat for the home hero — the first thing a visitor sees. */
export function AssistantChatInline() {
  const { pathname } = useLocation();
  return <AssistantPanel inline sourcePage={pathname} />;
}

export default function SalesAssistant() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  /* The home page carries the inline chat in its hero; staff and portal
   * screens stay chat-free. Everywhere else keeps the floating launcher. */
  if (pathname === "/" || HIDDEN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col items-end gap-3 md:bottom-6 md:right-6">
      {open && <AssistantPanel sourcePage={pathname} onClose={() => setOpen(false)} />}
      <button
        onClick={() => setOpen((v) => !v)}
        className="btn-ember !rounded-full !px-4 !py-3 shadow-lg"
        aria-expanded={open}
      >
        <Bot size={16} /> {open ? "Hide" : "Ask the AI assistant"}
      </button>
    </div>
  );
}
