import type { Theme } from "../lib/types";

/* ── Template library, wave 5 ─────────────────────────────────────────
 * Six categories the catalog had never touched, two genuinely different
 * directions each. These are the gaps named as "what remains" in
 * docs/TEMPLATE_LIBRARY.md: dental specialties, mortgage and title,
 * wedding vendors, tutoring and music lessons, martial arts and dance
 * studios, and seasonal and mobile retail.
 *
 * Every direction declares its own layout axes, palette, type pairing,
 * conversion focus and trust markers. None of them is a recolour of a
 * sibling — `npm run audit:variety --strict` enforces that within each
 * category, and the pair in each category differs on hero, cards, nav
 * and section order.
 *
 * Photography: ten new studio images were generated for these
 * categories; the dental pair reuses the existing dental photography.
 * Copy for each lives in industryCopyExpansion5.ts and
 * vibeCopyExpansion5.ts.                                  */

export const EXPANSION5_TEMPLATES: Theme[] = [
  /* ── Dental Specialties ──────────────────────────────────────────── */
  {
    id: "dental-gentle-room",
    name: "Gentle Room",
    industry: "Dental Specialties",
    image: "/images/catalog/dental-gentle-room.jpg",
    realImage: "/images/real/dentist-with-patient.jpg",
    blurb: "A calm, appointment-first dental site for practices that win on bedside manner rather than on being the cheapest chair in town.",
    palette: {
      bg: "#f4f7f8", surface: "#ffffff", text: "#17292f", muted: "#5f7480",
      accent: "#2f7d92", onAccent: "#f2fbfd", dark: "#12242c", onDark: "#e8f2f4",
    },
    fonts: { display: "Sora", body: "Inter" },
    radius: "16px",
    mood: "Calm & clinical-clean",
    layout: {
      hero: "split", nav: "pill", cards: "stack", rhythm: "plain",
      order: ["services", "about", "faq", "team", "reviews", "gallery", "contact"],
    },
    vibe: "A waiting room that does not feel like a waiting room: what to expect, who will be in the room, and how the practice handles nervous patients.",
    useCase: "Family dentists, sedation and anxiety-friendly practices, pediatric dentistry, cosmetic dentistry",
    conversion: ["Book a first visit", "Ask about anxiety options", "Check insurance"],
    cta: "Book a visit",
    trust: ["What happens at a first visit", "Sedation options explained", "Payment plans discussed before treatment"],
    isNew: true,
  },
  {
    id: "dental-ortho-line",
    name: "Ortho Line",
    industry: "Dental Specialties",
    image: "/images/real/dentist-clinic.jpg",
    realImage: "/images/ind-dental-gentle.jpg",
    blurb: "A treatment-timeline site for orthodontics and aligners, built around the question every parent actually asks: how long, and how much.",
    palette: {
      bg: "#fdf7f2", surface: "#ffffff", text: "#2b2028", muted: "#7a6a72",
      accent: "#c2417a", onAccent: "#fff6fa", dark: "#2a1b24", onDark: "#f7ecf1",
    },
    fonts: { display: "Fraunces", body: "Manrope" },
    radius: "26px",
    mood: "Bright & reassuring",
    layout: {
      hero: "band", nav: "topline", cards: "mosaic", rhythm: "banded",
      order: ["services", "specials", "reviews", "team", "faq", "gallery", "about", "contact"],
    },
    vibe: "Timelines, milestones and photographs of real progress — the ortho conversation, laid out plainly.",
    useCase: "Orthodontists, clear-aligner providers, pediatric orthodontics, dental practices adding ortho",
    conversion: ["Book a consultation", "See treatment timelines", "Ask about payment plans"],
    cta: "Start with a consult",
    trust: ["Typical timelines, not promises", "Monthly payment options", "Progress photos at every stage"],
    isNew: true,
  },

  /* ── Mortgage & Title ────────────────────────────────────────────── */
  {
    id: "mortgage-clear-to-close",
    name: "Clear To Close",
    industry: "Mortgage & Title",
    image: "/images/ind-mortgage-office.jpg",
    realImage: "/images/ind-title-desk.jpg",
    blurb: "A process-transparent mortgage site that answers the borrower's real question — what happens next, and what do I need to send you.",
    palette: {
      bg: "#f3f5f2", surface: "#ffffff", text: "#1b2620", muted: "#5f6d63",
      accent: "#2f6b4f", onAccent: "#f1f8f3", dark: "#16211b", onDark: "#e9f1eb",
    },
    fonts: { display: "Barlow Condensed", body: "Inter" },
    radius: "8px",
    mood: "Straightforward & process-led",
    layout: {
      hero: "type", nav: "rule", cards: "ledger", rhythm: "ruled",
      order: ["services", "faq", "about", "reviews", "team", "news", "contact"],
    },
    vibe: "The loan process with the mystery removed: stages, documents, timelines, and who to call at each step.",
    useCase: "Mortgage brokers, loan officers, first-time buyer programs, refinance specialists",
    conversion: ["Start pre-approval", "See the document list", "Ask a rate question"],
    cta: "Start pre-approval",
    trust: ["Document list up front", "Stages and timelines explained", "No rate quoted until it is real"],
    isNew: true,
  },
  {
    id: "mortgage-signature-page",
    name: "Signature Page",
    industry: "Mortgage & Title",
    image: "/images/ind-title-desk.jpg",
    realImage: "/images/ind-mortgage-office.jpg",
    blurb: "A title and closing site for the last mile of a purchase, where trust is earned by being reachable and specific about what closing day looks like.",
    palette: {
      bg: "#f6f4f0", surface: "#fffdfa", text: "#26221c", muted: "#6d675d",
      accent: "#8a5a2b", onAccent: "#fdf6ee", dark: "#1f1b16", onDark: "#f2ece2",
    },
    fonts: { display: "Fraunces", body: "Karla" },
    radius: "18px",
    mood: "Careful & established",
    layout: {
      hero: "centered", nav: "bar", cards: "row", rhythm: "banded",
      order: ["services", "about", "team", "faq", "reviews", "contact"],
    },
    vibe: "Closing day without surprises: what to bring, who will be in the room, and how long it takes.",
    useCase: "Title companies, closing attorneys, escrow services, abstractors",
    conversion: ["Ask about closing day", "Order a title search", "Find your closing team"],
    cta: "Talk to the closer",
    trust: ["What to bring to closing", "A named closer, not a queue", "Liens and title search explained"],
    isNew: true,
  },

  /* ── Wedding Vendors ─────────────────────────────────────────────── */
  {
    id: "wedding-petal-and-stem",
    name: "Petal & Stem",
    industry: "Wedding Vendors",
    image: "/images/ind-wedding-florals.jpg",
    realImage: "/images/ind-wedding-reception.jpg",
    blurb: "A seasonal, palette-first florist site for wedding work, where the portfolio does the selling and the calendar does the filtering.",
    palette: {
      bg: "#faf5f3", surface: "#fffdfc", text: "#2c2226", muted: "#7b6b70",
      accent: "#a4536a", onAccent: "#fdf3f6", dark: "#26191e", onDark: "#f6eaee",
    },
    fonts: { display: "Fraunces", body: "Karla" },
    radius: "22px",
    mood: "Seasonal & romantic",
    layout: {
      hero: "fullbleed", nav: "pill", cards: "mosaic", rhythm: "plain",
      order: ["gallery", "services", "about", "reviews", "faq", "specials", "contact"],
    },
    vibe: "Palettes, seasons and stems: what is actually in bloom on your date, and what that means for the flowers you love.",
    useCase: "Wedding florists, flower farms, event florists, floral designers",
    conversion: ["Check your date", "Browse by palette", "Request a quote"],
    cta: "Check your date",
    trust: ["What is in season on your date", "Clear minimums before you enquire", "Sample palettes shown"],
    isNew: true,
  },
  {
    id: "wedding-the-reception",
    name: "The Reception",
    industry: "Wedding Vendors",
    image: "/images/ind-wedding-reception.jpg",
    realImage: "/images/ind-wedding-florals.jpg",
    blurb: "A venue-and-catering site built around capacity, timing and the floor plan — the three things a couple compares across every venue in one weekend.",
    palette: {
      bg: "#f5f3ee", surface: "#fffdf8", text: "#242118", muted: "#6b6656",
      accent: "#6b6a2f", onAccent: "#f8f8ec", dark: "#1c1a12", onDark: "#f1efe2",
    },
    fonts: { display: "Sora", body: "Inter" },
    radius: "10px",
    mood: "Grounded & practical",
    layout: {
      hero: "split", nav: "topline", cards: "grid", rhythm: "ruled",
      order: ["services", "gallery", "specials", "about", "reviews", "faq", "team", "contact"],
    },
    vibe: "Dates, capacity and the honest floor plan — the venue answering the questions every couple asks twice.",
    useCase: "Wedding venues, barn and estate venues, caterers, event halls",
    conversion: ["Check availability", "See capacity and layout", "Book a walkthrough"],
    cta: "Check your date",
    trust: ["Real capacity numbers", "Vendor and catering rules stated", "Walkthrough before you commit"],
    isNew: true,
  },

  /* ── Tutoring & Music Lessons ────────────────────────────────────── */
  {
    id: "tutoring-the-study",
    name: "The Study",
    industry: "Tutoring & Music Lessons",
    image: "/images/ind-tutoring.jpg",
    realImage: "/images/ind-music-lesson.jpg",
    blurb: "A steady, parent-facing tutoring site built around subjects, grade levels and what actually improves by the end of a term.",
    palette: {
      bg: "#f4f6f9", surface: "#ffffff", text: "#1c2432", muted: "#5c677a",
      accent: "#3457a0", onAccent: "#f2f6ff", dark: "#161d2a", onDark: "#e9eef8",
    },
    fonts: { display: "Manrope", body: "Inter" },
    radius: "14px",
    mood: "Patient & structured",
    layout: {
      hero: "band", nav: "bar", cards: "stack", rhythm: "plain",
      order: ["services", "about", "team", "reviews", "faq", "specials", "contact"],
    },
    vibe: "Subjects, grade levels and a plan for the term — tutoring explained to the parent who is paying for it.",
    useCase: "Tutoring centers, private tutors, test prep, reading and math intervention",
    conversion: ["Book an assessment", "Find your subject", "Ask about scheduling"],
    cta: "Book an assessment",
    trust: ["Assessment before a plan", "Tutor credentials listed", "Progress reported to parents"],
    isNew: true,
  },
  {
    id: "tutoring-first-position",
    name: "First Position",
    industry: "Tutoring & Music Lessons",
    image: "/images/ind-music-lesson.jpg",
    realImage: "/images/ind-tutoring.jpg",
    blurb: "A recital-forward music school site for teachers who sell the instrument, the practice habit, and the moment a kid plays something all the way through.",
    palette: {
      bg: "#f7f3f0", surface: "#fffdfb", text: "#2a2220", muted: "#756862",
      accent: "#9a5a2e", onAccent: "#fdf5ef", dark: "#221a16", onDark: "#f4ebe4",
    },
    fonts: { display: "Fraunces", body: "Manrope" },
    radius: "20px",
    mood: "Warm & encouraging",
    layout: {
      hero: "type", nav: "pill", cards: "ledger", rhythm: "banded",
      order: ["services", "team", "gallery", "about", "reviews", "faq", "news", "contact"],
    },
    vibe: "Instruments, practice and recitals: what a first term of lessons looks like, and what parents are expected to do.",
    useCase: "Music schools, private music teachers, band and orchestra programs, voice coaches",
    conversion: ["Book a trial lesson", "See instruments taught", "Ask about recitals"],
    cta: "Book a trial lesson",
    trust: ["Trial lesson before a term", "Practice expectations stated", "Recital dates published"],
    isNew: true,
  },

  /* ── Martial Arts & Dance Studios ────────────────────────────────── */
  {
    id: "studio-open-mat",
    name: "Open Mat",
    industry: "Martial Arts & Dance Studios",
    image: "/images/ind-martial-arts.jpg",
    realImage: "/images/ind-dance-studio.jpg",
    blurb: "A discipline-and-schedule martial arts site for schools that run on belts, class times and parents who want to know the etiquette before the first class.",
    palette: {
      bg: "#f2f2f0", surface: "#ffffff", text: "#20201d", muted: "#61615a",
      accent: "#8c2f2f", onAccent: "#fdf2f2", dark: "#171715", onDark: "#ecece6",
    },
    fonts: { display: "Barlow Condensed", body: "Inter" },
    radius: "6px",
    mood: "Disciplined & plain-spoken",
    layout: {
      hero: "centered", nav: "rule", cards: "row", rhythm: "ruled",
      order: ["services", "about", "team", "faq", "specials", "reviews", "contact"],
    },
    vibe: "Belts, class times and dojo etiquette — what a beginner's first month actually looks like.",
    useCase: "Karate and taekwondo schools, BJJ and judo gyms, self-defense programs, kids martial arts",
    conversion: ["Book a free class", "See the class schedule", "Ask about belts"],
    cta: "Try a class",
    trust: ["First class is free", "Belt path explained", "Etiquette and gear listed"],
    isNew: true,
  },
  {
    id: "studio-marley-floor",
    name: "Marley Floor",
    industry: "Martial Arts & Dance Studios",
    image: "/images/ind-dance-studio.jpg",
    realImage: "/images/ind-martial-arts.jpg",
    blurb: "A recital-and-registration dance studio site that handles the September signup rush and the June show without losing anybody in between.",
    palette: {
      bg: "#fbf4f6", surface: "#fffbfd", text: "#2b1f26", muted: "#7b6771",
      accent: "#b0347a", onAccent: "#fdf1f8", dark: "#241620", onDark: "#f7eaf2",
    },
    fonts: { display: "Sora", body: "Karla" },
    radius: "28px",
    mood: "Lively & welcoming",
    layout: {
      hero: "fullbleed", nav: "bar", cards: "grid", rhythm: "banded",
      order: ["services", "news", "specials", "gallery", "team", "about", "reviews", "faq", "contact"],
    },
    vibe: "Classes by age and level, registration windows, and the recital the whole year is built toward.",
    useCase: "Dance studios, ballet and tap schools, competitive dance programs, movement classes",
    conversion: ["Register for a class", "See the recital dates", "Ask about ages"],
    cta: "Register now",
    trust: ["Classes grouped by age and level", "Recital dates published", "Costume and fee schedule in writing"],
    isNew: true,
  },

  /* ── Seasonal & Mobile Retail ────────────────────────────────────── */
  {
    id: "seasonal-the-stand",
    name: "The Stand",
    industry: "Seasonal & Mobile Retail",
    image: "/images/ind-seasonal-stand.jpg",
    realImage: "/images/ind-mobile-retail.jpg",
    blurb: "A what's-in-season site for a roadside stand or farm market, built to be updated weekly and to send people to the right location on the right day.",
    palette: {
      bg: "#f8f5ec", surface: "#fffdf6", text: "#26221a", muted: "#6d6753",
      accent: "#7a7a1f", onAccent: "#fbfbe9", dark: "#1d1b12", onDark: "#f3f1e3",
    },
    fonts: { display: "Fraunces", body: "Karla" },
    radius: "12px",
    mood: "Homemade & seasonal",
    layout: {
      hero: "split", nav: "topline", cards: "ledger", rhythm: "plain",
      order: ["specials", "news", "services", "gallery", "about", "faq", "contact"],
    },
    vibe: "What is picked this week, where the stand is parked, and how long it will be there.",
    useCase: "Farm stands, seasonal pumpkin patches, farmers markets, holiday tree lots",
    conversion: ["See what's in season", "Find the stand", "Ask about hours"],
    cta: "Find the stand",
    trust: ["What is in season this week", "Location and hours kept current", "Cash and card both noted"],
    isNew: true,
  },
  {
    id: "seasonal-rolling-store",
    name: "Rolling Store",
    industry: "Seasonal & Mobile Retail",
    image: "/images/ind-mobile-retail.jpg",
    realImage: "/images/ind-seasonal-stand.jpg",
    blurb: "A route-and-schedule site for mobile retail, where the product is good and the only real question is where the truck will be on Thursday.",
    palette: {
      bg: "#f3f5f6", surface: "#ffffff", text: "#1c2427", muted: "#5e6c72",
      accent: "#c1621f", onAccent: "#fdf5ef", dark: "#141d21", onDark: "#e9f0f2",
    },
    fonts: { display: "Barlow Condensed", body: "Manrope" },
    radius: "10px",
    mood: "On-the-go & practical",
    layout: {
      hero: "band", nav: "pill", cards: "row", rhythm: "banded",
      order: ["news", "services", "specials", "about", "gallery", "reviews", "faq", "contact"],
    },
    vibe: "The weekly route, posted plainly, so a regular knows exactly where to meet the truck.",
    useCase: "Mobile boutiques, food and coffee trucks, pop-up retail, delivery routes",
    conversion: ["See this week's route", "Ask about a stop", "Check hours"],
    cta: "Find the truck",
    trust: ["Weekly route published", "Card and cash accepted", "Bookings for private stops"],
    isNew: true,
  },
];
