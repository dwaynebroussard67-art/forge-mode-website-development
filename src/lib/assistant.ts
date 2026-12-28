/* Client for the public website assistant (server/salesBots.mjs).
 * No login: visitors can ask questions. Leads need explicit consent, which the
 * widget collects and the server records. */
import { apiUrl } from "./store";

export const ASSISTANT_DISCLOSURE =
  "I'm an automated AI assistant for Forge Mode, not a person. I can explain pricing and how the process works. I can't promise a sale or a delivery date; the owner approves scope, price and timing for each project.";

export const CONSENT_TEXT =
  "I agree that Forge Mode Development may contact me about my website request at the email address or phone number I entered. I can withdraw this at any time by replying to that message or writing to us, and I can ask for no further contact.";

export interface AssistantTurn {
  role: "user" | "assistant";
  content: string;
}

/* The chat is the first thing on the home page, so its opening turns carry
 * the "why are we different" answer before a visitor has to ask. Every
 * line is a claim the site already makes elsewhere — listed pricing with
 * scope/price/timing confirmed per project, exported files the customer
 * keeps with hosting of their choice, facts about the business verified
 * rather than invented, and Sentinel's free manual audit. Nothing here
 * promises a sale, a ranking, or a delivery date. */
export const ASSISTANT_WELCOME: AssistantTurn[] = [
  { role: "assistant", content: ASSISTANT_DISCLOSURE },
  {
    role: "assistant",
    content:
      "Welcome to Forge Mode — here's what makes us different from everybody else:\n\n• Built around your actual business — your name, services, hours and town, in a design that fits what you do.\n• Clear listed pricing for 1–10 page sites, with scope, price and timing confirmed per project before work begins.\n• You keep the exported files and choose your own hosting. No lock-in.\n• Real facts only, verified — and Sentinel's free manual audit can check a site and preview fixes.\n\nAsk me anything — or tap one of the questions under the box.",
  },
];

/* Tappable starter questions, shown OUTSIDE the chat box on the home page
 * (under it, Claude/Arena-style) and inside the floating widget elsewhere.
 * Each one is also a real question the assistant (server rules or model)
 * can answer; when the API is unreachable the same answers are served
 * locally — see cannedAnswerFor. */
export const ASSISTANT_QUICK_PROMPTS = [
  "Why are you different from other web designers?",
  "What does a website cost?",
  "How do I start my website?",
  "What happens after my site launches?",
] as const;

export const DIFFERENT_ANSWER =
  "What makes Forge Mode different: we build around your real business — verified name, services, hours and contact details, never invented facts. Pricing is listed up front for 1–10 page sites, and scope, price and timing are confirmed per project before work begins. You keep the exported files and choose your own hosting, so there is no lock-in. And Sentinel can audit a site for free and preview fixes before anything changes.";

export const AFTER_LAUNCH_ANSWER =
  "After launch, the exported files are yours and hosting is your choice (hosting and domains are separate unless your project scope says otherwise). Sentinel is in manual-audit beta: paste a page or URL for the free nine-check audit, and any repair is previewed for your approval first. Nothing changes on your site without that approval.";

/** Local answers for the starter questions when the assistant API cannot
 *  be reached (e.g. a static-only deployment). Returning null lets the
 *  caller fall back to the generic unavailable message. */
export function cannedAnswerFor(text: string): string | null {
  const q = String(text || "").toLowerCase();
  if (/different|stand out|why forge|compare|other (designers|companies|agencies)|unique/.test(q)) return DIFFERENT_ANSWER;
  if (/after (my site launches|launch|it launches)|once .*live|happens after/.test(q)) return AFTER_LAUNCH_ANSWER;
  if (/cost|price|how much/.test(q)) return "Listed one-time prices are on the Pricing page (1–10 page sites scale with page count; custom builds start at $500). The owner confirms the final quote for your project, and hosting/domains are separate.";
  if (/how do i start|start my website|get started|begin/.test(q)) return "Start with a template direction in the Templates library, or the five-question quiz on this page. Build Studio then fills in your real business details for review before export — and scope, price and timing are confirmed with the owner per project.";
  return null;
}

export interface AssistantReply {
  ok: boolean;
  reply?: string;
  engine?: string;
  handoff?: boolean;
  error?: string;
}

async function postJson<T>(path: string, body: unknown): Promise<T & { ok: boolean; error?: string }> {
  try {
    const r = await fetch(apiUrl(path), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    const j = (await r.json().catch(() => ({}))) as T & { ok?: boolean; error?: string };
    if (!r.ok) return { ...(j as T), ok: false, error: j.error || `http-${r.status}` };
    return { ...(j as T), ok: j.ok !== false };
  } catch {
    return { ok: false, error: "offline" } as T & { ok: boolean; error?: string };
  }
}

export function askAssistant(messages: AssistantTurn[]): Promise<AssistantReply> {
  return postJson<AssistantReply>("/api/assistant/chat", { messages: messages.slice(-12) });
}

export interface AssistantLeadInput {
  name: string;
  email: string;
  phone: string;
  note: string;
  consent: boolean;
  sourcePage: string;
}

export function submitAssistantLead(input: AssistantLeadInput): Promise<{ ok: boolean; id?: string; error?: string }> {
  return postJson<{ id?: string }>("/api/assistant/lead", input);
}
