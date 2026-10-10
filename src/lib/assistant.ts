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
