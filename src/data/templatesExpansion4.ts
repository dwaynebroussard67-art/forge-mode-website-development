import type { Theme } from "../lib/types";

/* ── Original South Louisiana headliners ─────────────────────────────
 * Four standalone directions, each assigned one featured site size:
 * 10 (Big Dog), 7 (Big), 4 (Stout), and 3 (Stocky) pages. These are not
 * resized sister-site clones: each belongs to a different local-business
 * category and has its own layout, visual language, photography, and copy.
 *
 * The ready-to-personalize shelf lives in `headliners.ts`; all four still
 * use the same live renderer, Builder, export flow, and current pricing. */

export const EXPANSION4_TEMPLATES: Theme[] = [
  {
    id: "charter-tide-table",
    name: "Tide Table",
    industry: "Fishing Guides & Charters",
    image: "/images/headliners/fishing-charters.jpg",
    realImage: "/images/headliners/fishing-detail.jpg",
    blurb: "A chart-room-inspired charter site for guides who plan around the water, explain the trip, and set honest expectations before launch.",
    palette: {
      bg: "#f2f6f7", surface: "#ffffff", text: "#16303b", muted: "#617780",
      accent: "#bd6938", onAccent: "#fff8f1", dark: "#102631", onDark: "#edf3f2",
    },
    fonts: { display: "Barlow Condensed", body: "Manrope" },
    radius: "8px",
    mood: "Tide-minded & capable",
    layout: {
      hero: "split", nav: "topline", cards: "ledger", rhythm: "ruled",
      order: ["services", "gallery", "team", "about", "reviews", "news", "faq", "specials", "contact"],
    },
    vibe: "A working guide's chart table: trip options, launch details, seasonal notes, and the call to plan a day on the water.",
    useCase: "Inshore fishing guides, charter captains, fly-fishing trips, and coastal launch services",
    conversion: ["Plan a charter", "Compare trip types", "Ask about dates"],
    cta: "Plan a trip",
    trust: ["Trip details before booking", "Launch and gear notes", "Weather plan explained"],
    popular: true,
    isNew: true,
  },
  {
    id: "swamp-stillwater-passage",
    name: "Stillwater Passage",
    industry: "Swamp Tours & Airboat Guides",
    image: "/images/headliners/swamp-tours.jpg",
    realImage: "/images/headliners/swamp-detail.jpg",
    blurb: "A photo-led field guide for small-group swamp tours, with routes, timing, wildlife etiquette, and practical visitor details up front.",
    palette: {
      bg: "#f3f3e9", surface: "#fcfcf5", text: "#263126", muted: "#6e7867",
      accent: "#ba6d36", onAccent: "#fff8ef", dark: "#202a20", onDark: "#f1f1e5",
    },
    fonts: { display: "Fraunces", body: "Karla" },
    radius: "18px",
    mood: "Wild & unhurried",
    layout: {
      hero: "fullbleed", nav: "pill", cards: "mosaic", rhythm: "banded",
      order: ["services", "gallery", "about", "team", "reviews", "faq", "news", "specials", "contact"],
    },
    vibe: "Cypress shade, reflected sky, and a clear field guide to choosing a swamp tour.",
    useCase: "Airboat operators, swamp tours, nature guides, and Louisiana eco-tourism",
    conversion: ["Choose a route", "Plan a group ride", "Check tour details"],
    cta: "Choose a tour",
    trust: ["Route and duration details", "Wildlife-respectful visits", "What to bring, clearly listed"],
    popular: true,
    isNew: true,
  },
  {
    id: "music-saturday-set",
    name: "Saturday Set",
    industry: "Cajun Music & Dance Halls",
    image: "/images/headliners/live-music-hall.jpg",
    realImage: "/images/headliners/music-detail.jpg",
    blurb: "A no-nonsense dance-hall site led by the calendar: who's playing, when the doors open, where to park, and how to get on the floor.",
    palette: {
      bg: "#f7f0e4", surface: "#fffaf0", text: "#29221b", muted: "#756758",
      accent: "#a7462a", onAccent: "#fff5eb", dark: "#211912", onDark: "#f7ebd8",
    },
    fonts: { display: "Rye", body: "Source Sans 3" },
    radius: "3px",
    mood: "Lively & local",
    layout: {
      hero: "type", nav: "rule", cards: "row", rhythm: "plain",
      order: ["news", "services", "specials", "gallery", "about", "faq", "contact"],
    },
    vibe: "A dance-floor handbill translated into a working website: dates first, music close behind, practical details easy to find.",
    useCase: "Cajun and zydeco dance halls, live-music rooms, dance lessons, and local band calendars",
    conversion: ["See the music calendar", "Plan a dance night", "Ask about lessons"],
    cta: "See what's playing",
    trust: ["Event details in one place", "Lesson and door information", "Local music, up front"],
    popular: true,
    isNew: true,
  },
  {
    id: "storm-parish-ready",
    name: "Before the Rain",
    industry: "Generator & Storm Preparedness",
    image: "/images/headliners/generator-service.jpg",
    realImage: "/images/headliners/generator-detail.jpg",
    blurb: "A compact, service-first site for standby power and storm-readiness contractors: request an assessment, review the service list, and know what to ask.",
    palette: {
      bg: "#f4f6f5", surface: "#ffffff", text: "#1d2b31", muted: "#5d6d71",
      accent: "#b57818", onAccent: "#fffaf0", dark: "#18272c", onDark: "#eef3ef",
    },
    fonts: { display: "Space Grotesk", body: "Inter" },
    radius: "10px",
    mood: "Prepared & plainspoken",
    layout: {
      hero: "band", nav: "bar", cards: "stack", rhythm: "ruled",
      order: ["services", "faq", "about", "gallery", "reviews", "contact"],
    },
    vibe: "Preparedness without panic: clear equipment options, a sensible site assessment, and a straightforward next step.",
    useCase: "Standby generator installers, transfer-switch electricians, and storm-readiness service teams",
    conversion: ["Request a site assessment", "Compare service options", "Plan before storm season"],
    cta: "Request an assessment",
    trust: ["Scope confirmed before work", "Equipment choices explained", "Credential details to verify"],
    popular: true,
    isNew: true,
  },
];
