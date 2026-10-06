import type { IndustryCopy } from "../lib/types";

/* ── Original voices for the four South Louisiana headliners ──────────
 * Each design gets its own positioning and page copy. This remains demo
 * material until a customer supplies and approves their actual details. */

export const VIBE_COPY_EXPANSION4: Record<string, Partial<IndustryCopy>> = {
  "charter-tide-table": {
    taglines: ["Let the tide set the pace.", "A clear plan for a day outside the pass.", "Good water. Good company. No guesswork about the details."],
    services: [
      { name: "Marsh & Bayou Run", desc: "A guided inshore day shaped around current conditions, the route, and the crew aboard." },
      { name: "Nearshore Plan", desc: "Talk through distance, departure window, expected time, and what changes with the forecast." },
      { name: "First-Timer Charter", desc: "A practical briefing for guests who want to know what happens from meeting point to return." },
      { name: "Small-Crew Day", desc: "Keep the group together with a trip plan sized for the people coming aboard." },
      { name: "Before-You-Launch Notes", desc: "Get the packing list, license reminder, meeting point, and weather terms in writing." },
      { name: "Gift Charter", desc: "Give someone a trip to plan with the guide around the season and the dates available." },
    ],
    about: (name) => `${name} is designed like a captain's chart table: practical questions up front, an honest trip plan, and no promise that the water can make. Replace this copy with the guide's real area, credentials, boat details, and cancellation policy.`,
    intro: (name) => `${name} makes the planning part of a charter easy to understand: trip types, launch details, equipment, and a direct way to ask the guide about dates.`,
    specials: [
      { title: "Build a Trip Around the Season", desc: "Ask which routes and target species the guide recommends for the dates you have in mind." },
      { title: "The First Charter", desc: "A straightforward briefing for guests who want to know what the day looks like before they commit." },
    ],
    captions: ["First light at the launch", "Rods ready for a marsh run", "The quiet stretch between spots", "The guide's chart for the day", "A clean deck and a clear plan", "Back at the dock before dusk"],
  },
  "swamp-stillwater-passage": {
    taglines: ["The basin is better when you take your time.", "A good guide knows when to let the swamp speak.", "Take the channel. Leave the hurry behind."],
    services: [
      { name: "Cypress Channel Tour", desc: "A slow look at the water, trees, and wildlife that make this landscape its own place." },
      { name: "Airboat Run", desc: "Get the route, ride duration, group limit, and safety briefing before picking a departure." },
      { name: "Nature-Watching Trip", desc: "A guide-led outing centered on observation, habitat, and leaving wildlife undisturbed." },
      { name: "Private Basin Visit", desc: "A group plan with a meeting point and pace confirmed for your party." },
      { name: "School-Day Outing", desc: "Discuss age range, learning goals, accessibility, and the route before organizing a class visit." },
      { name: "Golden-Hour Route", desc: "Ask about light, safe photography, and the seasonal conditions around a late-day departure." },
    ],
    about: (name) => `${name} is a field guide to a Louisiana swamp visit: what route you might take, what the ride feels like, and how to follow the guide around a living habitat. Confirm the operator's actual routes, safety standards, and access details before publishing.`,
    intro: (name) => `${name} helps visitors choose a swamp outing with the route, pace, group details, and practical preparation all in view.`,
    specials: [
      { title: "The Slow Channel", desc: "Feature a confirmed nature-focused outing with its actual duration, route, and guest requirements." },
      { title: "Bring the Whole Group", desc: "Ask the operator which boat, departure, and booking terms fit your group's size." },
    ],
    captions: ["Cypress shadow on still water", "Spanish moss over the channel", "An airboat in its element", "The bend beyond the cypress knees", "A small group, a wide basin", "Wildlife watched without crowding"],
  },
  "music-saturday-set": {
    taglines: ["Put the date on the calendar. We'll meet you on the floor.", "Accordion up. Work boots on. Saturday handled.", "The band is the plan."],
    services: [
      { name: "Saturday Dance", desc: "A date-led listing with confirmed band, doors, ticket details, and entry requirements." },
      { name: "Learn the Two-Step", desc: "Share the next confirmed lesson, instructor, dance style, and level." },
      { name: "Live-Music Calendar", desc: "Find upcoming bands and community dances without digging through old posts." },
      { name: "Rent the Hall", desc: "Ask about available dates, capacity, setup, cleanup, and included equipment." },
      { name: "Book a Band", desc: "A direct line for musicians and organizers to discuss dates and event details." },
      { name: "First-Night Details", desc: "Find parking, door policies, accessibility notes, and the best way to get in touch." },
    ],
    about: (name) => `${name} is a sample calendar-first website for a local dance hall. The design puts the night itself ahead of generic venue copy: who is playing, when the doors open, and what guests need to know. Replace all event and access information with details confirmed by the venue.`,
    intro: (name) => `${name} keeps local music dates, dance lessons, and hall details together so a good Saturday is easy to plan.`,
    specials: [
      { title: "This Saturday's Set", desc: "Add the confirmed band's name, door time, ticket link, and any age or entry rules here." },
      { title: "First-Timer Lesson", desc: "Promote a beginner lesson only after the instructor and next class date are confirmed." },
    ],
    captions: ["Saturday on the floor", "Accordion waiting for the next set", "The room before the band starts", "Boots, boards, and a bright night", "Fiddle between dance sets", "A hall full of local music"],
  },
  "storm-parish-ready": {
    taglines: ["Decide what stays on before the weather arrives.", "A standby plan is a conversation, not a guess.", "Know the scope. Know the next step."],
    services: [
      { name: "Home Load Walkthrough", desc: "List essential circuits, the equipment location, and the questions to settle before choosing a unit." },
      { name: "Generator Options", desc: "Compare systems only after a qualified professional checks the property's actual loads." },
      { name: "Transfer-Switch Discussion", desc: "Review suitable equipment, installation roles, permits, and inspection requirements." },
      { name: "Service & Maintenance", desc: "Confirm the unit-specific maintenance schedule with the manufacturer or qualified installer." },
      { name: "Storm-Season Review", desc: "Walk through safe operation, access, fuel arrangements, and the household's outage plan." },
      { name: "Written Installation Scope", desc: "Document equipment, who performs each trade, permit responsibility, exclusions, and expected timing." },
    ],
    about: (name) => `${name} is built to turn storm preparation into a clear project conversation. A real recommendation depends on the home, load calculations, local code, permits, and qualified contractors; this sample is not an installation quote or an electrical instruction.`,
    intro: (name) => `${name} helps homeowners compare a standby-power project by starting with the property's actual loads and a written scope from qualified trades.`,
    specials: [
      { title: "Plan Before the Forecast", desc: "Invite homeowners to request a site assessment after the operator confirms its service area and terms." },
      { title: "Equipment, Compared Clearly", desc: "Show verified model options, what each system supports, and the exclusions in writing." },
    ],
    captions: ["Equipment placed for service access", "A careful site review", "Transfer options explained", "The written scope comes first", "Testing by a qualified technician", "A plan made before storm season"],
  },
};
