import type { IndustryCopy } from "../lib/types";

/* ── Industry copy — wave 5 ───────────────────────────────────────────
 * Six categories the catalog had never covered. Every line here is
 * demo foundation copy, not a claim about a real business: no prices,
 * no credentials, no years in business, no awards. Replace with the
 * customer's confirmed details before publishing.                     */

export const INDUSTRY_COPY_EXPANSION5: Record<string, IndustryCopy> = {
  /* ── Dental Specialties ─────────────────────────────────────────── */
  "Dental Specialties": {
    taglines: [
      "Careful hands, and a plan you understand first.",
      "Know what happens before you sit in the chair.",
      "A dentist's office that explains itself.",
    ],
    services: [
      { name: "New Patient Visit", desc: "An exam, a conversation about what you have been avoiding, and a written plan before anything is scheduled." },
      { name: "Cleanings & Prevention", desc: "Routine hygiene with the findings shown to you — not summarised at the front desk on the way out." },
      { name: "Restorative Work", desc: "Fillings, crowns and repairs, with the options and the costs laid out before you choose." },
      { name: "Nervous Patient Options", desc: "Ask about sedation, longer appointments, and what the practice does for people who have stayed away for years." },
      { name: "Cosmetic Consultation", desc: "A conversation about what you want to change, what it involves, and what it realistically costs." },
      { name: "Emergency Appointment", desc: "Same-day slots for pain, a broken tooth, or a crown that came off. Call and describe it." },
    ],
    faqs: [
      { q: "What happens at a first visit?", a: "An exam and imaging, a conversation about your history, and a written treatment plan. Nothing is started the same day unless you are in pain and ask for it." },
      { q: "I have not been to a dentist in years. Is that a problem?", a: "No. Tell the practice that when you book so they can schedule the extra time. The first visit is information gathering, not a lecture." },
      { q: "Do you take my insurance?", a: "Insurance participation changes, so confirm your specific plan when you book rather than relying on this page. Ask what the visit costs if the plan does not cover it." },
      { q: "Can I bring my child?", a: "Ask about family appointments and whether the practice sees children or refers to a pediatric specialist." },
    ],
    specials: [
      { title: "New Patient Exam", desc: "Ask what the first visit includes and what it costs before you book it." },
      { title: "Family Block Booking", desc: "Book the household together and ask whether the practice offers family scheduling." },
    ],
    about: (name) => `${name} is a sample dental website built around the questions patients actually have: what the first visit involves, what it will cost, and how the practice treats people who are nervous. Replace this with the practice's real providers, technology, insurance participation and office policies.`,
    intro: (name) => `${name} makes the dental visit predictable: what happens, who is in the room, what it costs, and how to be seen quickly if something hurts.`,
    team: [
      { name: "The Dentist", role: "Exams & Treatment Planning" },
      { name: "The Hygienist", role: "Cleanings & Prevention" },
      { name: "Front Desk", role: "Insurance & Scheduling" },
    ],
    news: [
      { title: "Accepted insurance plans", excerpt: "List the plans currently accepted, and note that participation changes — ask patients to confirm their specific plan when booking." },
      { title: "New patient paperwork", excerpt: "Link the forms so the first appointment starts with a conversation instead of a clipboard." },
    ],
    captions: [
      "The treatment room",
      "Instruments, sterilised and laid out",
      "The waiting room, actually comfortable",
      "Reviewing an X-ray together",
      "A hygienist at work",
      "The front desk",
    ],
  },

  /* ── Mortgage & Title ───────────────────────────────────────────── */
  "Mortgage & Title": {
    taglines: [
      "The paperwork part, explained before it arrives.",
      "Know the next step, and who to call about it.",
      "No surprises on closing day.",
    ],
    services: [
      { name: "Pre-Approval", desc: "Start with an honest conversation about what you can borrow and what the payment looks like at today's numbers." },
      { name: "Purchase Loans", desc: "First home or next home — the stages, the documents, and the timing, laid out before you start looking." },
      { name: "Refinance Review", desc: "Ask whether a refinance actually saves you anything after costs. Sometimes the answer is no, and that is worth hearing." },
      { name: "Title Search", desc: "A search of the property's recorded history, with any liens or encumbrances explained in plain language." },
      { name: "Closing Coordination", desc: "Scheduling, documents, and who is in the room — with a named contact rather than a general queue." },
      { name: "First-Time Buyer Guidance", desc: "Programs, down payment realities, and the documents you will be asked for, explained before you are asked." },
    ],
    faqs: [
      { q: "How long does it take?", a: "Timelines depend on the loan type, the property and how quickly documents come back. Ask for the typical range for your situation and what tends to cause delays." },
      { q: "What documents do I need?", a: "Expect income, asset and identification documents. Ask for the full list at the start — a list you get at the beginning is a list you can actually complete." },
      { q: "Do you quote rates on the website?", a: "No. A rate quoted without your circumstances is a guess. Ask for a written estimate based on your actual numbers." },
      { q: "What happens on closing day?", a: "You sign, funds move, and the property records. Ask who will be there, what to bring, and roughly how long it takes." },
    ],
    specials: [
      { title: "Document Checklist", desc: "Ask for the complete list of what to gather before your first conversation." },
      { title: "Refinance Review", desc: "A break-even calculation on your existing loan, including costs." },
    ],
    about: (name) => `${name} is a sample mortgage and title website built around the two things borrowers ask for: what happens next, and what they need to send. Replace this with the company's real licensing, loan programs, service area and disclosures.`,
    intro: (name) => `${name} takes the mystery out of the loan process — the stages, the documents, the timelines, and a named person to call at each step.`,
    team: [
      { name: "Loan Officer", role: "Pre-approval & Programs" },
      { name: "Processor", role: "Documents & Timelines" },
      { name: "Closer", role: "Title & Closing Day" },
    ],
    news: [
      { title: "What changed in lending this quarter", excerpt: "Summarise program and rate-environment changes in plain language — no predictions, just what actually changed and what it means for buyers." },
      { title: "Closing day checklist", excerpt: "A short list of what to bring and what to expect, published so nobody arrives underprepared." },
    ],
    captions: [
      "The closing table set up",
      "Keys, at last",
      "Reviewing the estimate together",
      "The search and title file",
      "A signing, completed",
      "The office, mid-afternoon",
    ],
  },

  /* ── Wedding Vendors ────────────────────────────────────────────── */
  "Wedding Vendors": {
    taglines: [
      "Your date, your palette, your budget — in that order.",
      "The details you will actually have to decide.",
      "Weddings, planned without the mystery.",
    ],
    services: [
      { name: "Full Wedding Package", desc: "Design, delivery and setup, with a written scope so you know exactly what is included and what is quoted separately." },
      { name: "Ceremony Flowers", desc: "Bouquets, boutonnieres and arrangements, chosen against what is genuinely in season on your date." },
      { name: "Reception & Venue", desc: "Layout, capacity, catering rules and setup times — the venue answering the questions every couple asks twice." },
      { name: "Date Check", desc: "Tell us the date first. Availability is the one thing that cannot be negotiated later." },
      { name: "Sample Consultation", desc: "A sit-down with palettes and photographs, so you are choosing from real options rather than adjectives." },
      { name: "Delivery & Setup", desc: "Who arrives, when, and who breaks everything down at the end of the night." },
    ],
    faqs: [
      { q: "How far in advance should we book?", a: "Popular dates book first — ask about your specific date rather than a general rule. Peak season fills much earlier than the rest of the year." },
      { q: "Do you travel?", a: "Ask about the service radius and any travel fee before you get attached to a date. That is a cost worth knowing early." },
      { q: "What is included?", a: "Ask for a written scope listing exactly what is delivered, set up and removed, and what is quoted separately." },
      { q: "Can we see a sample?", a: "Ask whether a sample or mock-up is available, and whether it is included or charged." },
    ],
    specials: [
      { title: "Date Check", desc: "Send the date before anything else — availability answers most questions." },
      { title: "Off-Season Weddings", desc: "Ask what changes in cost and selection outside peak season." },
    ],
    about: (name) => `${name} is a sample wedding-vendor website built around the three things couples actually compare: availability, what is included, and what it costs. Replace this with the real portfolio, service area, minimums and policies.`,
    intro: (name) => `${name} answers the wedding questions that matter first — your date, your palette, your budget — and keeps the planning honest from there.`,
    team: [
      { name: "Lead Designer", role: "Palette & Design" },
      { name: "Coordinator", role: "Timeline & Vendors" },
      { name: "Setup Crew", role: "Delivery & Breakdown" },
    ],
    news: [
      { title: "Dates opening up", excerpt: "Post released dates as they come free — it is the most-asked question and the easiest one to keep current." },
      { title: "In season right now", excerpt: "A short monthly note on what is blooming, which is useful to couples and keeps the page fresh." },
    ],
    captions: [
      "The bouquet, finished",
      "The room before guests arrive",
      "Table settings in daylight",
      "The first look",
      "Setup, in progress",
      "The last dance",
    ],
  },

  /* ── Tutoring & Music Lessons ───────────────────────────────────── */
  "Tutoring & Music Lessons": {
    taglines: [
      "A plan for the term, not just a weekly hour.",
      "Progress you can actually see.",
      "The right teacher, matched to the student.",
    ],
    services: [
      { name: "Assessment First", desc: "An assessment before any plan, so the work targets what is actually missing instead of repeating a grade level." },
      { name: "Subject Tutoring", desc: "Math, reading, science and writing, matched to the student's grade level and current teacher's expectations." },
      { name: "Test Preparation", desc: "Working toward a specific date, with practice results tracked so progress is measurable rather than felt." },
      { name: "Music Lessons", desc: "Instrument or voice, one student at a time, with practice expectations the family agrees to up front." },
      { name: "Scheduling That Fits", desc: "After-school and weekend slots, with a clear policy on cancellations and make-up lessons." },
      { name: "Parent Progress Reports", desc: "A regular written update, so the person paying for this knows what changed." },
    ],
    faqs: [
      { q: "How do you decide what my child needs?", a: "An assessment first. The plan comes from what it shows, not from the grade on the last report card." },
      { q: "How long until we see improvement?", a: "Ask what a realistic timeline looks like for your specific goal, and how progress will be reported along the way." },
      { q: "What are your credentials?", a: "Ask for the qualifications of the specific teacher you will be working with, not the school's in general." },
      { q: "What is the cancellation policy?", a: "Ask about missed lessons and make-up slots before you commit to a term — and get it in writing." },
    ],
    specials: [
      { title: "First Assessment", desc: "Ask what the assessment covers and what you receive afterwards." },
      { title: "Sibling Scheduling", desc: "Ask about booking more than one student and whether the schedule can be aligned." },
    ],
    about: (name) => `${name} is a sample tutoring and music-lesson website built around the questions parents ask: what is actually missing, who is teaching, how progress is reported, and what happens when a lesson is missed. Replace this with the real staff, subjects, and policies.`,
    intro: (name) => `${name} starts with an assessment, matches the student to the right teacher, and reports progress back to the family rather than asking them to take it on faith.`,
    team: [
      { name: "Lead Instructor", role: "Assessment & Planning" },
      { name: "Subject Tutor", role: "Weekly Sessions" },
      { name: "Studio Coordinator", role: "Scheduling & Reports" },
    ],
    news: [
      { title: "Term dates and enrollment", excerpt: "Publish the term calendar and when enrollment opens — families plan around school terms, not around your booking system." },
      { title: "Recital and results dates", excerpt: "If there is a recital or a test date, post it early so practice has a deadline to aim at." },
    ],
    captions: [
      "One on one at the table",
      "Working through a problem",
      "Hands on the keys",
      "The practice room",
      "Notes after a session",
      "Before the recital",
    ],
  },

  /* ── Martial Arts & Dance Studios ───────────────────────────────── */
  "Martial Arts & Dance Studios": {
    taglines: [
      "Show up. The rest is repetition.",
      "Belts, classes and recitals, explained first.",
      "A studio that runs on schedule and discipline.",
    ],
    services: [
      { name: "Beginner Classes", desc: "A first class that assumes you know nothing, with the etiquette, the gear and the pace explained before you walk in." },
      { name: "Kids & Teens", desc: "Age-graded classes with clear expectations for students and for parents, including what practice at home looks like." },
      { name: "Belt & Level Path", desc: "What each level requires, how long it usually takes, and what a testing fee does and does not include." },
      { name: "Adults & Fitness", desc: "For adults returning to movement: lower-impact options, conditioning, and no expectation of prior training." },
      { name: "Private Lessons", desc: "One-on-one time for competition preparation, a specific skill, or catching up after time away." },
      { name: "Recitals & Shows", desc: "Performance dates published early, with costume, ticket and rehearsal details in writing." },
    ],
    faqs: [
      { q: "What should we wear to the first class?", a: "Comfortable clothing to start; ask about the uniform, gear and whether the studio supplies loaner equipment." },
      { q: "How much does it cost?", a: "Ask for the monthly fee, the registration fee and any testing or costume charges together, so the total is not a surprise later." },
      { q: "Do we have to sign a contract?", a: "Ask about contract length, cancellation terms and whether there is a trial period before you commit." },
      { q: "Is there a recital or testing requirement?", a: "Ask whether performance and testing are optional or expected, and what each one costs." },
    ],
    specials: [
      { title: "First Class Free", desc: "Ask how the trial class works and what to bring to it." },
      { title: "Family Enrollment", desc: "Ask about sibling and family rates if more than one person is joining." },
    ],
    about: (name) => `${name} is a sample studio website built around the things parents and adult beginners ask: what the first class is like, what the belt or level path costs, and what the schedule actually is. Replace this with the real instructors, schedule and fees.`,
    intro: (name) => `${name} lays out the class schedule, the level path and the etiquette up front, so the first class is about learning instead of figuring out the rules.`,
    team: [
      { name: "Head Instructor", role: "Classes & Testing" },
      { name: "Assistant Instructor", role: "Beginners & Kids" },
      { name: "Studio Manager", role: "Schedule & Fees" },
    ],
    news: [
      { title: "Class schedule", excerpt: "Keep the current week's schedule at the top of this section — a wrong class time is the fastest way to lose a new student." },
      { title: "Testing and recital dates", excerpt: "Publish dates early, with the fees and the rehearsal requirements attached." },
    ],
    captions: [
      "The mat, before class",
      "Students at attention",
      "At the barre",
      "Learning the first form",
      "Rehearsal mid-count",
      "After testing",
    ],
  },

  /* ── Seasonal & Mobile Retail ───────────────────────────────────── */
  "Seasonal & Mobile Retail": {
    taglines: [
      "Find us this week. Everything else is seasonal.",
      "Good product, honest hours, a moving address.",
      "Know where the stand is before you drive out.",
    ],
    services: [
      { name: "This Week's Location", desc: "Where the stand or truck is parked, which days, and how long it stays — updated so a regular can plan a trip." },
      { name: "What's Ready Now", desc: "What was picked or stocked this week, because a seasonal list from three weeks ago is worse than no list." },
      { name: "Pre-Orders & Holds", desc: "Ask about holding a quantity for pickup, and how late you can cancel one." },
      { name: "Private Stops", desc: "Book the stand or truck for a party, an event, a school or a neighborhood." },
      { name: "Payment Options", desc: "What is accepted on site — cash, card, or both — so nobody drives out and finds out." },
      { name: "Weather & Closure Policy", desc: "What happens in bad weather, and where closures get posted first." },
    ],
    faqs: [
      { q: "Where are you today?", a: "The weekly location and hours are posted at the top of this page. When weather moves things, that is where the change is announced first." },
      { q: "Do you take cards?", a: "Ask before you drive out. Payment options are listed with the location details and change with the setup." },
      { q: "Can you hold something for me?", a: "Ask about holds and pre-orders. During peak weeks they may be limited." },
      { q: "Will you come to our event?", a: "Ask about private stops, minimums and how far out bookings are taken." },
    ],
    specials: [
      { title: "This Week Only", desc: "Whatever is at its peak right now — the reason a seasonal customer comes back weekly." },
      { title: "Private Stop Booking", desc: "Ask about bringing the stand or truck to an event." },
    ],
    about: (name) => `${name} is a sample seasonal and mobile-retail website. The whole job is answering two questions fast: what is available now, and where can I find you today. Replace this with the real products, locations and season dates.`,
    intro: (name) => `${name} keeps the two things that matter current — what is ready this week and where to find it — and puts everything else underneath.`,
    team: [
      { name: "Owner", role: "Sourcing & Season Plan" },
      { name: "Stand Lead", role: "Daily Location & Stock" },
      { name: "Bookings", role: "Private Stops & Pre-Orders" },
    ],
    news: [
      { title: "This week's location", excerpt: "The most-visited section on the page. Keep the current week at the top and move the last one down, so a regular never reads a stale address." },
      { title: "Season start and end", excerpt: "Post opening and closing dates as soon as they are known, so customers know how long they have." },
    ],
    captions: [
      "Set up for the morning",
      "The week's pick, boxed",
      "The stand from the road",
      "Stocking the shelves",
      "The truck, open for business",
      "End of a good day",
    ],
  },
};
