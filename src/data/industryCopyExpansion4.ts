import type { IndustryCopy } from "../lib/types";

/* ── Industry copy — South Louisiana headliner wave ───────────────────
 * These are editable demo foundations, not claims about a real operator.
 * Keep prices and operating promises out until the customer confirms them;
 * replace every sample detail, review, address, and schedule before launch. */

export const INDUSTRY_COPY_EXPANSION4: Record<string, IndustryCopy> = {
  "Fishing Guides & Charters": {
    taglines: [
      "A better day on the water starts with a clear plan.",
      "Know the trip before you meet at the launch.",
      "Local water. Straight answers. Your kind of day.",
    ],
    services: [
      { name: "Inshore Charter", desc: "A guided day planned around the season, the conditions, and the experience your group wants." },
      { name: "Nearshore Trip", desc: "Ask about distance, target species, departure timing, and the conditions that shape the run." },
      { name: "Family or First-Timer Day", desc: "A slower-paced trip with the meeting point, expected time on the water, and what to bring explained ahead." },
      { name: "Private Group Charter", desc: "One boat, one group, and a trip plan tailored to your party size and comfort on the water." },
      { name: "Gear & Launch Briefing", desc: "Get the launch location, clothing notes, equipment plan, and any required documents before departure." },
      { name: "Gift a Day on the Water", desc: "Ask about a gift certificate and how the recipient can choose a date that works." },
    ],
    faqs: [
      { q: "What should we bring?", a: "Your guide will confirm the current gear, clothing, food, and document list when the trip is booked. Do not rely on a sample checklist until it is confirmed for your trip." },
      { q: "What happens if the weather turns?", a: "Ask the operator to explain the weather decision, rescheduling, and refund terms before you reserve a date." },
      { q: "Do you provide fishing licenses or equipment?", a: "Availability and license requirements vary. Confirm what is supplied and what each guest must bring before the trip." },
      { q: "Where do we meet?", a: "The launch point depends on the trip and conditions. Your confirmed meeting location should be sent directly by the guide." },
    ],
    specials: [
      { title: "Seasonal Trip Plan", desc: "Ask which trips, target species, and launch areas fit the current season." },
      { title: "A Day for the Whole Crew", desc: "Share your group size and experience level so the guide can recommend the right trip format." },
    ],
    about: (name) => `${name} is a sample charter-guide website built around the questions guests should be able to answer before they book: where the trip starts, how the day is paced, what equipment is available, and how weather decisions are handled. Replace this overview with the guide's real experience, operating area, licenses, and policies before publishing.`,
    intro: (name) => `${name} helps guests plan a South Louisiana day on the water with clear trip options, launch information, and a direct conversation with the guide. Confirm the actual routes and services before launch.`,
    team: [
      { name: "The Captain", role: "Guide & Trip Planning" },
      { name: "Guest Contact", role: "Dates & Launch Details" },
      { name: "On the Water", role: "Equipment & Safety Briefing" },
    ],
    news: [
      { title: "What to ask before a charter", excerpt: "Trip length, launch point, equipment, required licenses, and weather terms belong in the confirmation—not guesswork." },
      { title: "A simple first-trip checklist", excerpt: "Share your group's experience level and ask the guide what to bring for the specific date and conditions." },
    ],
    captions: ["The launch before first light", "Gear laid out for the day", "A quiet run through the marsh", "The guide's view from the stern", "A pause between fishing spots", "Water, weather, and a clear plan"],
  },

  "Swamp Tours & Airboat Guides": {
    taglines: [
      "Take the long way through the quiet water.",
      "A closer look at the swamp, at its own pace.",
      "Cypress shade. Open water. Good local stories.",
    ],
    services: [
      { name: "Swamp & Cypress Tour", desc: "A guided route through local waterways with time to notice the landscape, not just pass through it." },
      { name: "Airboat Excursion", desc: "Ask about route length, group size, noise protection, and the conditions that affect the ride." },
      { name: "Small-Group Wildlife Tour", desc: "A nature-focused outing built around observation and respectful distance from wildlife." },
      { name: "Private Group Ride", desc: "Plan a group outing with a confirmed departure time, meeting point, and capacity." },
      { name: "School & Community Visit", desc: "Discuss age range, group needs, learning goals, and any accessibility requirements before booking." },
      { name: "Photo-Friendly Departure", desc: "Ask the guide about light, route timing, safe camera use, and how the boat is arranged for photos." },
    ],
    faqs: [
      { q: "How long is the tour?", a: "Tour length depends on the route and operator. Confirm the expected time on the water when choosing a departure." },
      { q: "What should we wear?", a: "Dress for changing weather and possible spray. The operator should confirm footwear, sun protection, and any supplied safety equipment." },
      { q: "Can children ride?", a: "Age, height, and safety requirements differ by boat and operator. Confirm the rules for your specific group before reserving." },
      { q: "Will we see wildlife?", a: "Wildlife is wild and sightings are never guaranteed. The guide can explain the habitat and help guests observe without disturbing it." },
    ],
    specials: [
      { title: "Choose Your Pace", desc: "Compare scenic, wildlife-focused, and higher-energy routes with the operator before selecting a trip." },
      { title: "Group Departure", desc: "Share your group size and preferred date to confirm availability and the right boat." },
    ],
    about: (name) => `${name} is a sample Louisiana swamp-tour site for visitors who want to know what a trip actually involves. The route, group size, duration, accessibility, and safety briefing should all be confirmed by the operator. Replace this text with the guide's real routes and policies before publishing.`,
    intro: (name) => `${name} offers a starting point for exploring Louisiana's cypress waterways with a local guide. Choose a tour only after confirming its route, pace, duration, and safety requirements.`,
    team: [
      { name: "The Guide", role: "Route & Wildlife Notes" },
      { name: "The Boat Crew", role: "Departure & Safety Briefing" },
      { name: "Guest Desk", role: "Groups & Reservations" },
    ],
    news: [
      { title: "Leave the habitat as you found it", excerpt: "Quiet observation, safe distances, and following the guide's instructions make the outing better for guests and wildlife." },
      { title: "Before you choose a departure", excerpt: "Check the route, expected duration, clothing notes, meeting point, and weather policy for your chosen tour." },
    ],
    captions: ["Cypress knees along the channel", "A guided turn through still water", "Spanish moss in the morning light", "A boat built for the route", "Wildlife watched from a distance", "The quiet side of the basin"],
  },

  "Cajun Music & Dance Halls": {
    taglines: [
      "Find the band. Clear the floor. See you Saturday.",
      "Local music, a room to dance, and a calendar that stays current.",
      "The next good night starts with the date.",
    ],
    services: [
      { name: "Live Music Nights", desc: "A clear event listing for the band, door time, ticket details, and any age or entry requirements." },
      { name: "Dance Lessons", desc: "Beginner-friendly class information with the style, level, schedule, and what to wear confirmed by the host." },
      { name: "Dance-Hall Calendar", desc: "Upcoming dances and special events presented in one easy-to-scan schedule." },
      { name: "Private Room Rental", desc: "Ask about room capacity, available dates, setup, cleanup, and what is included in a rental." },
      { name: "Band & Event Booking", desc: "A contact path for musicians, community organizers, and private event inquiries." },
      { name: "First Visit Details", desc: "Parking, entry, accessibility, and house policies collected in one practical place." },
    ],
    faqs: [
      { q: "Do I need to know how to dance?", a: "Check the event listing for a lesson or beginner set. A sample listing is not a promise that instruction is offered every night." },
      { q: "Are tickets sold at the door?", a: "Ticket and door policies vary by event. Confirm the details on the specific date before traveling." },
      { q: "Can we reserve a table or bring a group?", a: "Ask the venue about seating, group reservations, and any minimums before you arrive." },
      { q: "Where can I find the next band?", a: "Use the event calendar for the current lineup and verify last-minute changes with the venue." },
    ],
    specials: [
      { title: "Next Dance on the Calendar", desc: "Feature a confirmed date, band, door time, and ticket link here." },
      { title: "Start with a Lesson", desc: "Highlight a beginner class after the host confirms the schedule and level." },
    ],
    about: (name) => `${name} is a sample dance-hall site designed around the live calendar: the band, the date, and the information guests need before they make the drive. Replace the sample event language with confirmed artists, ticket terms, capacity, and accessibility details before publishing.`,
    intro: (name) => `${name} brings the music calendar, dance lessons, and practical venue details together so guests can plan a good night out. Confirm every event and venue detail before launch.`,
    team: [
      { name: "The Booking Desk", role: "Bands & Event Calendar" },
      { name: "The Dance Floor", role: "Lessons & House Details" },
      { name: "The Hall Crew", role: "Doors & Guest Questions" },
    ],
    news: [
      { title: "This week's band and door time", excerpt: "Replace this sample card with the confirmed performer, date, entry details, and ticket link." },
      { title: "New dancers welcome", excerpt: "Post the next confirmed beginner lesson, instructor, level, and registration details here." },
    ],
    captions: ["A Saturday set on the bandstand", "Accordion between dances", "Room made for a two-step", "The floor before doors open", "Friends meet by the bandstand", "A local night, well spent"],
  },

  "Generator & Storm Preparedness": {
    taglines: [
      "Make the plan before the forecast changes.",
      "Standby power starts with the right site assessment.",
      "Clear equipment choices. A calmer next step.",
    ],
    services: [
      { name: "Site & Load Assessment", desc: "Document the home's essential circuits, equipment location, fuel options, and questions for a qualified installer." },
      { name: "Standby Generator Planning", desc: "Compare system sizes and installation requirements after an on-site evaluation." },
      { name: "Transfer Equipment", desc: "Discuss the transfer-switch or interlock options suitable for the property's electrical service." },
      { name: "Pre-Season Service", desc: "Ask the provider what inspection, testing, and maintenance are available for your specific unit." },
      { name: "Storm Readiness Review", desc: "Review equipment access, operating instructions, and a safe household plan before storm season." },
      { name: "Installation Coordination", desc: "Get a written scope that identifies equipment, permits, licensed trades, exclusions, and expected timing." },
    ],
    faqs: [
      { q: "What size generator do I need?", a: "Sizing depends on the home's loads and equipment. A qualified professional should assess the property and provide a written recommendation." },
      { q: "Can a generator power my whole house?", a: "That depends on the system and selected loads. Ask for a written load plan; never assume every circuit is covered." },
      { q: "Who handles permits and electrical work?", a: "Confirm which licensed contractor performs each part of the work and who is responsible for permits and inspections." },
      { q: "How often does equipment need service?", a: "Follow the manufacturer and installer guidance for the exact model. Replace this sample answer with the customer's approved maintenance plan." },
    ],
    specials: [
      { title: "Pre-Season Site Review", desc: "Offer an assessment only after the operator confirms its scope, service area, and terms." },
      { title: "Written Equipment Comparison", desc: "Show customers what each option powers, what it costs, and what is not included." },
    ],
    about: (name) => `${name} is a sample storm-readiness website built to make generator and transfer-equipment decisions easier to discuss. Final recommendations depend on the property, equipment, code requirements, permits, and qualified licensed trades. Replace this text with verified credentials, service coverage, and approved terms before publishing.`,
    intro: (name) => `${name} gives homeowners a clear place to start: outline the loads, compare equipment, and request a site assessment. Confirm contractor credentials, permits, and all installation details before work begins.`,
    team: [
      { name: "Project Lead", role: "Assessment & Written Scope" },
      { name: "Licensed Trade Partner", role: "Credentials to Confirm" },
      { name: "Service Desk", role: "Scheduling & Maintenance" },
    ],
    news: [
      { title: "Before storm season", excerpt: "Review the manufacturer's instructions, service interval, fuel arrangements, and safe operating plan for your specific equipment." },
      { title: "Compare a written scope", excerpt: "Equipment model, load coverage, permits, exclusions, and installation responsibility belong in the quote." },
    ],
    captions: ["A site review starts outside", "Transfer equipment, clearly labeled", "A written scope before installation", "Service access kept clear", "Questions answered before work", "A plan made ahead of the forecast"],
  },
};
