import { Bot, Loader2, Send, Sparkles, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { SITE } from "../config/site";
import {
  ASSISTANT_QUICK_PROMPTS, ASSISTANT_WELCOME, CONSENT_TEXT, askAssistant, localAnswerFor, submitAssistantLead,
  type AssistantTurn,
} from "../lib/assistant";
import { cn } from "../utils/cn";

/* The website assistant. It is an AI, it says so, and it never contacts anyone
 * on its own: a visitor who wants a person must tick the consent box, and only
 * then does their lead reach the owner.
 *
 * Two mounts, one brain:
 *   • <AssistantChatInline /> — open by default, the first panel in the home
 *     hero, greeting visitors with why Forge Mode is different plus tappable
 *     starter questions.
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
    /* API unreachable (the deployed site is the static build and has no
     * /api/assistant/chat): answer the typed question here, from the same
     * price list the site charges from. Only a question this engine cannot
     * state at all falls through to the handoff line. */
    const local = localAnswerFor(text);
    if (local) {
      setMessages([...next, { role: "assistant", content: local.reply }]);
      if (local.handoff) setLeadMode(true);
      return;
    }
    setMessages([
      ...next,
      {
        role: "assistant",
        content:
          `I can't answer that one from this page. Leave your details below and a person will review them, or email ${SITE.email} — that reaches the owner directly.`,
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
    else if (r.error === "contact-required") setLeadError("Add a valid email or a phone number.");
    else setLeadError(`Sending from this page isn't connected right now. Email ${SITE.email} and it reaches the owner directly.`);
  }

  return (
    <div
      role={inline ? undefined : "dialog"}
      aria-label="Forge Mode website assistant"
      className={inline
        ? "flex h-full min-h-[26rem] flex-col overflow-hidden rounded-2xl bg-white text-ink shadow-2xl lg:min-h-[30rem]"
        : "flex max-h-[70vh] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl"}
    >
      <div className="flex items-center justify-between gap-3 border-b border-line bg-paper-2 px-4 py-3">
        <div>
          <p className="font-display text-sm font-bold flex items-center gap-2"><Sparkles size={14} className="text-ember" /> {inline ? "Ask Forge Mode" : "Forge Mode assistant"}</p>
          <p className="font-mono text-[9px] uppercase tracking-widest text-muted">AI · not a person{inline ? " · answers right here" : ""}</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-ink/5" aria-label="Close assistant">
            <X size={16} />
          </button>
        )}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm" aria-live="polite">
        {transcript.map((m, i) => (
          <div key={i} className={cn("max-w-[92%] whitespace-pre-wrap rounded-2xl px-3 py-2 leading-relaxed", m.role === "user" ? "ml-auto bg-ink text-white" : "bg-paper-2 text-ink")}>
            {m.content}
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

      {messages.length === 0 && (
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

      <form onSubmit={send} className="flex items-center gap-2 border-t border-line p-3">
        <input
          className="fm-input !py-2 text-sm"
          placeholder="Ask about pricing, the process, or why we're different…"
          value={draft}
          maxLength={1000}
          onChange={(e) => setDraft(e.target.value)}
          aria-label="Message the assistant"
        />
        <button type="submit" disabled={!draft.trim() || sending} className="btn-ember !p-2.5 disabled:opacity-50" aria-label="Send">
          <Send size={14} />
        </button>
      </form>
      {!leadMode && !leadDone && (
        <button onClick={() => setLeadMode(true)} className="border-t border-line px-4 py-2 text-left text-xs text-muted hover:bg-paper-2">
          Would you like a person to contact you? Leave your details →
        </button>
      )}
    </div>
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
