/* Client for the public website assistant (server/salesBots.mjs).
 * No login: visitors can ask questions. Leads need explicit consent, which the
 * widget collects and the server records. */
import pricing from "../config/pricing.json";
import { SITE } from "../config/site";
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
      "Welcome to Forge Mode — here's what makes us different from everybody else:\n\n• Built around your actual business — your name, services, hours and town, in a design that fits what you do.\n• Clear listed pricing for 1–10 page sites, with scope, price and timing confirmed per project before work begins.\n• You keep the exported files and choose your own hosting. No lock-in.\n• Real facts only, verified — and Sentinel's free manual audit can check a site and preview fixes.\n\nAsk me anything, or tap a question below.",
  },
];

/* Tappable starter questions under the welcome. Each one is also a real
 * question the assistant (server rules or model) can answer; when the API
 * is unreachable the same answers are served locally — see localAnswerFor. */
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

/* ── local answers ────────────────────────────────────────────────────
 * The chat posts to /api/assistant/chat (server/salesBots.mjs). When that
 * route is not served — the deployed site is the static Vite build and has
 * no api/ or functions/ directory, so Vercel answers the route with its own
 * 404 — the same questions used to fall through to "The assistant is
 * unavailable right now." Only the four starter questions had a canned
 * answer and the price one never quoted a real number.
 *
 * These rules answer typed questions in the browser from the same price
 * list the site charges from (src/config/pricing.json), so a three-page
 * question gets the actual listed price. Wording follows the server's
 * rules engine (server/salesBots.mjs, answerWithRules) so the assistant
 * makes the same claims either way: no dates, no rankings, no invented
 * capabilities, and the owner confirms every quote.
 *
 * This is a fallback for one endpoint. It does not make /api/health,
 * /api/applications, /api/orders/lookup or /api/sentinel/scan work: those
 * need a running API, and the lead form still needs one to store a lead.
 */

const money = (n: number) => `$${Number(n).toLocaleString("en-US")}`;
const pagePricing = pricing.pagePricing as Record<string, number>;
const priceLine = () =>
  Object.entries(pagePricing)
    .map(([pages, price]) => `${pages} page${pages === "1" ? "" : "s"} ${money(price)}`)
    .join(", ");

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
};

/** "3 page", "3-page", "three pages" → 3 */
function pageCountIn(q: string): number | null {
  const digits = q.match(/\b([1-9]|10)[\s-]*pages?\b/);
  if (digits) return Number(digits[1]);
  const words = q.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten)[\s-]*pages?\b/);
  if (words) return NUMBER_WORDS[words[1]];
  return null;
}

export interface LocalAnswer {
  reply: string;
  handoff?: boolean;
}

/** Answers a typed question with no network. Returns null only when the
 *  question is outside what the site can state. */
export function localAnswerFor(text: string): LocalAnswer | null {
  const q = String(text || "").toLowerCase();
  const has = (re: RegExp) => re.test(q);

  if (has(/\b(human|a person|someone real|representative|salesperson|sales rep|the owner|manager|call me|talk to|speak (to|with))\b/)) {
    return {
      reply:
        "I can pass this to a person. Leave your name and how to reach you below and tick the consent box — nobody will contact you without that consent. If the form can't send from this page, email " +
        `${SITE.email} and it reaches the owner directly.`,
      handoff: true,
    };
  }

  if (has(/different|stand out|why forge|compare|better than|other (designers|companies|agencies)|unique/)) {
    return { reply: DIFFERENT_ANSWER };
  }

  if (has(/price|pricing|cost|how much|quote|fee|\$|budget/)) {
    const pages = pageCountIn(q);
    const listed = pages ? pagePricing[String(pages)] : undefined;
    if (pages && listed) {
      return {
        reply:
          `A ${pages}-page site is listed at ${money(listed)} one-time. For reference, the whole list is ${priceLine()}. ` +
          `The owner confirms the final quote for your project, and hosting and domains are separate.`,
      };
    }
    return {
      reply:
        `Listed one-time prices: ${priceLine()}. Custom builds start at ${money(pricing.customBuildMinimum)}. ` +
        "The owner confirms the final quote for your project, and hosting and domains are separate.",
    };
  }

  if (has(/online store|web ?store|store\b|shop|e-?commerce|checkout|cart|sell (products|online)/)) {
    return {
      reply:
        "The listed offer is a custom website for your business: one to ten pages, built around your real services, hours and contact details, with the exported files yours to host where you like. " +
        "I can't quote an online store with checkout, and I won't promise one — tell the owner what you'd sell and they'll say whether it's something they can scope. Nothing is agreed until they confirm it.",
    };
  }

  if (has(/how long|timeline|deadline|when will|turnaround|ready by|\bdays\b|\bweeks\b/)) {
    return { reply: "I can't give a delivery date. The owner sets expected timing for each project when they approve scope and price." };
  }

  if (has(/host|domain/)) {
    return { reply: "Hosting and domain registration are separate from the build unless a signed project scope says otherwise." };
  }

  if (has(/after (my site launches|launch|it launches)|once .*live|happens after|keep it updated|maintain/)) {
    return { reply: AFTER_LAUNCH_ANSWER };
  }

  if (has(/template|design|look|theme|edit|style|builder|studio/)) {
    return {
      reply:
        "Start from a template in the Templates library, or take the five-question quiz on the home page. Build Studio then lets you fill in your details and edit text and style before export.",
    };
  }

  if (has(/sentinel|monitor|uptime|alert/)) {
    return { reply: "Sentinel is a manual audit beta: you can scan a page and preview safe fixes. Scheduled monitoring and alerts aren't available to buy yet." };
  }

  if (has(/\bhiring\b|\bjobs?\b|\bcareers?\b|commission|\bapply\b/)) {
    return { reply: "For sales rep openings, see the Careers page, which lists the commission terms. A person reviews every application." };
  }

  if (has(/membership|subscription|monthly|per month|\/month/)) {
    return {
      reply:
        `The ${money(pricing.membershipPrice)}/month membership is listed as a reference price, but it isn't available to join right now, so I can't sell it to you. ` +
        "One-time website builds are the current offer.",
    };
  }

  if (has(/how do i start|start my website|get started|begin|sign up|next step/)) {
    return {
      reply:
        "Start with a template direction in the Templates library, or the five-question quiz on this page. Build Studio then fills in your real business details for review before export — and scope, price and timing are confirmed with the owner per project.",
    };
  }

  if (has(/contact|email|phone|address|where are you|located/)) {
    return { reply: `Email ${SITE.email} and it reaches the owner directly. The contact page has the same address.` };
  }

  return null;
}

export interface AssistantReply {
  ok: boolean;
  reply?: string;
  engine?: string;
  handoff?: boolean;
  error?: string;
}

async function postJson<T>(path: string, body: unknown, timeoutMs = 30000): Promise<T & { ok: boolean; error?: string }> {
  try {
    const r = await fetch(apiUrl(path), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
        ? AbortSignal.timeout(timeoutMs)
        : undefined,
    });
    const j = (await r.json().catch(() => ({}))) as T & { ok?: boolean; error?: string };
    if (!r.ok) return { ...(j as T), ok: false, error: j.error || `http-${r.status}` };
    return { ...(j as T), ok: j.ok !== false };
  } catch {
    return { ok: false, error: "offline" } as T & { ok: boolean; error?: string };
  }
}

export function askAssistant(messages: AssistantTurn[]): Promise<AssistantReply> {
  /* 8s, not 30s: when the route is not served the local answer must not be
   * stuck behind a long timeout on a host that accepts but never replies. */
  return postJson<AssistantReply>("/api/assistant/chat", { messages: messages.slice(-12) }, 8000);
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
