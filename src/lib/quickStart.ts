import type { Brief } from "./types";

/** Shared by the customer preview and the studio handoff. */
export function quickStartBrief(params: URLSearchParams): Brief {
  const value = (key: string, max: number) => (params.get(key) || "").trim().slice(0, max);
  const vibes: Record<string, string> = {
    sharp: "Sharp, classic, no-nonsense",
    friendly: "Friendly, warm, family-run",
    bold: "Bold, modern, high-energy",
    moody: "Moody, private, appointment-only",
  };
  const city = value("city", 100);
  return {
    businessName: value("name", 120),
    phone: value("phone", 30),
    address: "",
    email: "",
    words: value("tagline", 200),
    notes: [value("about", 500), city ? `Serving ${city}.` : ""].filter(Boolean).join(" "),
    vibe: vibes[params.get("vibe") || ""] || "",
  };
}
