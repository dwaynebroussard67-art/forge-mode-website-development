import type { IndustryCopy } from "../lib/types";

/* ── Original voices for the wave-5 templates ─────────────────────────
 * Twelve directions, twelve voices. This is the file that stops the pair
 * in each category from reading like the same site in two colours: each
 * entry replaces the tagline, service list, about copy, intro, specials
 * and gallery captions the industry block would otherwise supply.
 *
 * Demo material until a customer supplies and approves real details.  */

export const VIBE_COPY_EXPANSION5: Record<string, Partial<IndustryCopy>> = {
  /* ── Dental Specialties ─────────────────────────────────────────── */
  "dental-gentle-room": {
    taglines: [
      "Nothing happens in the chair until you understand it.",
      "The calm room, and the plan in writing.",
      "For people who have been putting this off.",
    ],
    services: [
      { name: "First Visit, Unhurried", desc: "An exam, imaging, and a conversation about your history. You leave with a written plan, not a same-day procedure." },
      { name: "Nervous Patients", desc: "Longer appointments, sedation options discussed in advance, and a signal you can use to stop at any time." },
      { name: "Hygiene & Prevention", desc: "Routine cleanings with the findings shown to you on screen while you are still in the room." },
      { name: "Restorative Care", desc: "Fillings, crowns and repairs, quoted before they are scheduled, with the alternatives included." },
      { name: "Second Opinion", desc: "Bring the treatment plan you were given elsewhere. We will go through it line by line with you." },
      { name: "Something Hurts", desc: "Call and describe it. Same-day slots are held for pain, breakages and lost crowns." },
    ],
    about: (name) => `${name} is designed for the patient who has been avoiding the dentist and knows it. Everything here is aimed at lowering the temperature of that first appointment: what happens, in what order, what it costs, and how to make it stop if it is too much. Replace this with the practice's real providers, sedation policy and insurance participation.`,
    intro: (name) => `${name} takes the dread out of the first appointment by explaining all of it in advance — the exam, the plan, the cost, and the options for patients who find the chair difficult.`,
    specials: [
      { title: "The First Visit", desc: "A full exam with time built in for questions, and a written plan you can take home and think about." },
      { title: "Bring Your Old Estimate", desc: "Second opinions on existing treatment plans, gone through line by line." },
    ],
    captions: ["The room, before you arrive", "Sterilised and laid out", "Reviewing the image together", "The chair you can stop at any time", "The quiet waiting room", "The plan, in writing"],
  },
  "dental-ortho-line": {
    taglines: [
      "How long, how much, and what it looks like at the end.",
      "Straight teeth, on a timeline you can see.",
      "The ortho conversation, laid out plainly.",
    ],
    services: [
      { name: "Consultation & Imaging", desc: "A first appointment where the timeline, the monthly figure and the finished result are all discussed before anything is fitted." },
      { name: "Clear Aligners", desc: "For patients whose case suits removable trays — with the limits of the approach stated honestly alongside the benefits." },
      { name: "Braces", desc: "Traditional treatment, with the adjustment schedule, the foods to avoid, and the emergency contact all supplied up front." },
      { name: "Early Treatment", desc: "For children whose growth stage matters. Some cases are worth watching; not every one is worth starting." },
      { name: "Retainers", desc: "The part nobody talks about. What happens after the braces come off, and why it is not optional." },
      { name: "Monthly Payment Plan", desc: "Ask for the total, the down payment and the monthly figure as three separate numbers." },
    ],
    about: (name) => `${name} is built around the three questions every parent and adult patient asks in the same order: how long will this take, how much will it cost, and what will it look like when it is done. Replace this with the practice's real treatment options, typical timelines and payment terms.`,
    intro: (name) => `${name} shows the timeline, the monthly cost and the stages of treatment before you commit to any of it — so the decision is made with numbers rather than a photograph.`,
    specials: [
      { title: "Progress Photos at Every Visit", desc: "See the movement between appointments instead of waiting for the finished result." },
      { title: "Three Numbers, Up Front", desc: "Total, down payment, monthly. Ask for all three at the consultation." },
    ],
    captions: ["Day one, records made", "First adjustment", "Six months in", "The finish line", "Retainer check", "The before and after wall"],
  },

  /* ── Mortgage & Title ───────────────────────────────────────────── */
  "mortgage-clear-to-close": {
    taglines: [
      "Know the next step before it happens.",
      "Ten stages, one conversation at a time.",
      "The loan process with the mystery removed.",
    ],
    services: [
      { name: "Stage One: Pre-Approval", desc: "An honest conversation about what you can borrow, what the payment looks like, and what would change it." },
      { name: "Stage Two: Documentation", desc: "The complete list, sent at the start, so you gather documents once instead of three times." },
      { name: "Stage Three: Underwriting", desc: "What the underwriter is looking for, and what a request for more information actually means." },
      { name: "Stage Four: Appraisal & Title", desc: "Who orders what, when it is scheduled, and what happens if the valuation comes in low." },
      { name: "Stage Five: Clear to Close", desc: "The phrase everyone waits for, explained — what it means and what still happens afterwards." },
      { name: "Refinance Review", desc: "A break-even calculation that includes the costs. If it does not save you money, we will say so." },
    ],
    about: (name) => `${name} is a mortgage site built for borrowers who want to know what happens next without having to ask. Every stage is named, every document is listed before it is needed, and no rate is quoted until it is based on your actual numbers. Replace this with the company's real licensing, programs and disclosures.`,
    intro: (name) => `${name} walks the loan process in named stages, with the documents, the timing and the person to call at each one — so nothing arrives as a surprise.`,
    specials: [
      { title: "The Document Checklist", desc: "The full list, first conversation, in one place. Gathering it once is the whole trick." },
      { title: "Refinance Break-Even", desc: "The costs against the saving, as one calculation, before you decide anything." },
    ],
    captions: ["The first conversation", "Documents in, once", "The rate estimate, in writing", "Underwriting in progress", "Clear to close", "Keys"],
  },
  "mortgage-signature-page": {
    taglines: [
      "Closing day, without the surprises.",
      "A named closer and a real phone number.",
      "The last mile, handled carefully.",
    ],
    services: [
      { name: "Title Search", desc: "The recorded history of the property, with liens, easements and encumbrances translated into plain language." },
      { name: "Title Insurance", desc: "What an owner's policy actually protects against, and what it does not — explained before you are asked to buy it." },
      { name: "Escrow & Settlement", desc: "Where the money sits, who can move it, and what the disbursement schedule looks like." },
      { name: "Closing Day", desc: "What to bring, who will be in the room, how long it takes, and what to do about a wire you are unsure of." },
      { name: "For Sale By Owner", desc: "Closings where there is no agent on either side, with the extra steps explained in advance." },
      { name: "After Closing", desc: "Recording, final documents, and where your copies go. The file does not close when the door does." },
    ],
    about: (name) => `${name} is a title and closing site built on the belief that the last mile of a purchase should not be the confusing part. What to bring, who signs what, what the wire instructions are, and who to call if any of it feels wrong. Replace this with the company's real services, licensing and security procedures.`,
    intro: (name) => `${name} handles the closing with a named contact, a published document list, and a stated process for verifying wires — because that is where trust is actually earned.`,
    specials: [
      { title: "What to Bring to Closing", desc: "The list, published early, so nobody drives back across town for identification." },
      { title: "Wire Fraud Awareness", desc: "Our verification procedure, in writing. Call a number you looked up yourself before sending anything." },
    ],
    captions: ["The table, set up", "Signature page", "Keys and final documents", "The search file", "Recording completed", "After the signing"],
  },

  /* ── Wedding Vendors ────────────────────────────────────────────── */
  "wedding-petal-and-stem": {
    taglines: [
      "Tell us the date. The rest follows the season.",
      "Flowers that are actually in bloom on your day.",
      "Palette first, Pinterest second.",
    ],
    services: [
      { name: "Ceremony Florals", desc: "Bouquets, boutonnieres and arrangements designed around what is genuinely available on your date." },
      { name: "Reception Tables", desc: "Centerpieces at a stated scale and price band, so a table plan can be costed before it is dreamed about." },
      { name: "Palette Design", desc: "Bring photographs and a mood. We will tell you which parts are achievable in your month and which are not." },
      { name: "Installations", desc: "Arches, hanging pieces and backdrops, quoted with the structure, the setup time and the crew that installs them." },
      { name: "Sample Consultation", desc: "A sit-down with real stems, not swatch photographs, so the decision is made against the actual thing." },
      { name: "Delivery & Breakdown", desc: "Who arrives when, what gets set up, and who takes it all down at the end of the night." },
    ],
    about: (name) => `${name} is a wedding florist's site built around seasonality and honesty. What is in bloom on your date is a real constraint, and pretending otherwise is how couples end up disappointed with flowers they approved from a photograph. Replace this with the real portfolio, minimums and service area.`,
    intro: (name) => `${name} starts every wedding conversation with the date and the palette, because those two things decide what the flowers can honestly be.`,
    specials: [
      { title: "Seasonal Palette Guide", desc: "What is available in your month, with photographs of real arrangements from that season." },
      { title: "Off-Season Consultation", desc: "Winter and early-spring dates come with more choice and a lower minimum. Ask what changes." },
    ],
    captions: ["The bouquet, finished", "Stems on brown paper", "Table arrangements", "The arch, installed", "Boutonnieres, boxed", "The empty room, ready"],
  },
  "wedding-the-reception": {
    taglines: [
      "Capacity, timing, floor plan. In that order.",
      "A venue that answers the second question too.",
      "One Saturday, fully accounted for.",
    ],
    services: [
      { name: "Ceremony & Reception", desc: "Both on one site, with the transition time, the guest flow and the backup plan for weather written down." },
      { name: "Capacity & Layout", desc: "Real numbers for seated dinners, standing receptions and the dance floor — not a single headline figure." },
      { name: "Catering & Bar", desc: "What is included, what is preferred-vendor only, and what a corkage or service fee actually costs." },
      { name: "Walkthrough", desc: "A scheduled visit with the floor plan in hand, before any deposit is discussed." },
      { name: "Getting Ready Rooms", desc: "Where the parties dress, how early they can arrive, and what is in the room." },
      { name: "Day-Of Coordination", desc: "Who runs the timeline on the day, and what the venue handles versus what your vendors handle." },
    ],
    about: (name) => `${name} is a venue site built around the comparison every couple makes in one exhausting weekend: capacity, inclusions, and cost. The floor plan is published, the vendor rules are stated, and a walkthrough comes before a deposit. Replace this with the real capacity, rates and policies.`,
    intro: (name) => `${name} publishes the floor plan, the real capacity and the vendor rules before you visit — so the walkthrough is about the room, not about discovering the constraints.`,
    specials: [
      { title: "Off-Season Dates", desc: "Ask what changes in price and availability outside peak season." },
      { title: "Friday & Sunday", desc: "Usually the same room at different money. Ask for both sets of numbers." },
    ],
    captions: ["The room, before setup", "Long tables in daylight", "The dance floor", "Getting-ready suite", "Golden hour outside", "The last table standing"],
  },

  /* ── Tutoring & Music Lessons ───────────────────────────────────── */
  "tutoring-the-study": {
    taglines: [
      "Find the gap first. Then teach.",
      "A plan for the term, and a report at the end of it.",
      "The hour is the easy part. The plan is the work.",
    ],
    services: [
      { name: "Assessment", desc: "A diagnostic session to find what is actually missing — which is often two grades below where the homework is." },
      { name: "Math Tutoring", desc: "Number sense through algebra, targeting the specific step where the student stopped following." },
      { name: "Reading & Writing", desc: "Comprehension, fluency and written expression, worked on with the student's own school material." },
      { name: "Science", desc: "Coursework support with an emphasis on the vocabulary and the method, not on memorising answers." },
      { name: "Test Preparation", desc: "Working to a fixed date, with practice scores tracked so progress is measured rather than felt." },
      { name: "Parent Reports", desc: "A written update every few weeks naming what improved, what did not, and what changes next." },
    ],
    about: (name) => `${name} is a tutoring site built around the parent's real questions: what is actually missing, who will be teaching, how will I know it is working, and what happens if we miss a week. Replace this with the center's real staff, subjects and policies.`,
    intro: (name) => `${name} assesses before it teaches, matches the student to a specific teacher, and reports progress back to the family in writing.`,
    specials: [
      { title: "Assessment First", desc: "The plan comes out of the assessment, not out of the last report card." },
      { title: "Two Students, One Trip", desc: "Sibling scheduling that lines up, so the week does not gain another drive." },
    ],
    captions: ["Assessment day", "Working it through", "The whiteboard", "Books at the table", "Notes after the session", "Report to parents"],
  },
  "tutoring-first-position": {
    taglines: [
      "A first term of lessons, and what parents actually do.",
      "The instrument, the habit, and the recital.",
      "Practice is the lesson. The rest is playing.",
    ],
    services: [
      { name: "Trial Lesson", desc: "One session with the actual teacher on the actual instrument, before you commit to a term." },
      { name: "Piano & Keyboard", desc: "The most common starting instrument, with a practice plan sized for a family's real week." },
      { name: "Guitar & Bass", desc: "Chords first for the students who want to play songs, notation for those who want the theory." },
      { name: "Voice & Choir Prep", desc: "Breath, pitch and repertoire, with audition preparation for school programs." },
      { name: "Band Instruments", desc: "School band support — the instrument the student was assigned, and the music they were given." },
      { name: "Recitals", desc: "Two performance dates a year, with the piece chosen early enough to actually be ready for it." },
    ],
    about: (name) => `${name} is a music school site for teachers who know the instrument is the easy sell and the practice habit is the hard part. Lesson expectations, parent responsibilities and recital dates are all stated up front. Replace this with the real teachers, instruments and policies.`,
    intro: (name) => `${name} explains what a first term of lessons looks like for the student and for the parent — including the practice, which is where it is actually learned.`,
    specials: [
      { title: "Trial Lesson", desc: "Meet the teacher and the instrument before committing to a term." },
      { title: "Recital Dates", desc: "Published early, so the piece has something to aim at." },
    ],
    captions: ["Hands on the keys", "The practice room", "Sheet music, marked up", "The guitar, waiting", "Rehearsal before the recital", "After the performance"],
  },

  /* ── Martial Arts & Dance Studios ───────────────────────────────── */
  "studio-open-mat": {
    taglines: [
      "Show up, bow in, do the work.",
      "Belts are earned in class, not bought.",
      "A schedule, a level path, and no mystery fees.",
    ],
    services: [
      { name: "Beginner Class", desc: "The first class assumes nothing. Bow in, follow along, and learn the etiquette by doing it beside everyone else." },
      { name: "Kids Program", desc: "Age-graded classes with clear expectations for students and parents, including behaviour and practice at home." },
      { name: "Adults Program", desc: "For adults returning to movement, with lower-impact options and no expectation of prior training." },
      { name: "Belt Path", desc: "What each level requires, how long it typically takes, and exactly what a testing fee covers." },
      { name: "Self-Defense", desc: "Practical sessions focused on awareness, distance and escape rather than competition technique." },
      { name: "Private Lessons", desc: "One-on-one time for a specific skill, competition preparation, or catching up after time away." },
    ],
    about: (name) => `${name} is a martial arts school site built on clarity: what the first class is like, what each belt requires, what the monthly and testing fees total, and what the instructor expects from students and parents. Replace this with the real instructors, schedule, fees and affiliations.`,
    intro: (name) => `${name} publishes the class schedule, the level path and the fee structure up front, so nobody joins a school without knowing what it asks of them.`,
    specials: [
      { title: "First Class Free", desc: "Come to a beginner class and see whether it suits you before paying anything." },
      { title: "Family Enrollment", desc: "Ask about sibling and family rates before enrolling one at a time." },
    ],
    captions: ["The mat, before class", "Bowing in", "First form, learned slowly", "Kids class, in line", "Testing day", "The wall of belts"],
  },
  "studio-marley-floor": {
    taglines: [
      "Classes by age, registration by date.",
      "The year builds to the recital.",
      "A studio that runs on a calendar.",
    ],
    services: [
      { name: "Creative Movement", desc: "The youngest classes, built around listening, rhythm and following along rather than technique." },
      { name: "Ballet & Pointe", desc: "Graded technique with the strength requirements for pointe stated honestly, and no rushing a student onto them." },
      { name: "Tap & Jazz", desc: "Rhythm and performance work, with shoe requirements and rehearsal schedule supplied at registration." },
      { name: "Competitive Team", desc: "Audition information, the competition calendar, and the extra fee and travel expectations in writing." },
      { name: "Adult Classes", desc: "Open classes for adults who danced years ago and would like to move again without a recital attached." },
      { name: "Recital", desc: "One show a year, with the costume costs, the rehearsal dates and the ticket details published months ahead." },
    ],
    about: (name) => `${name} is a dance studio site organised the way the studio year actually runs: registration opens, classes run by age and level, and everything builds toward the recital in June. Costs and dates are published rather than handed out piecemeal. Replace this with the real schedule, recital dates and fee schedule.`,
    intro: (name) => `${name} handles the registration rush and the recital season with the same page: classes by age and level, published dates, and a fee schedule that is stated rather than discovered.`,
    specials: [
      { title: "Registration Window", desc: "Opening and closing dates, with the classes that fill first listed at the top." },
      { title: "Multi-Class Discount", desc: "Ask what changes when a dancer takes more than one discipline." },
    ],
    captions: ["At the barre", "Rehearsal mid-count", "Costumes, fitted", "The studio, empty", "Wings, opening night", "The curtain call"],
  },

  /* ── Seasonal & Mobile Retail ───────────────────────────────────── */
  "seasonal-the-stand": {
    taglines: [
      "Picked this week, and we will tell you where.",
      "The season is short. The stand moves.",
      "Know what is ready before you drive out.",
    ],
    services: [
      { name: "This Week's Pick", desc: "What came in this week, listed at the top and updated as it changes, because last week's list is no use to anybody." },
      { name: "Where We Are Parked", desc: "The location, the days and the hours for the current week, with weather changes posted here first." },
      { name: "Boxes & Bulk", desc: "Larger quantities for canning, freezing or a family gathering. Ask ahead so it can be set aside." },
      { name: "Pre-Orders", desc: "Reserve a quantity for pickup, and ask how late a hold can be released." },
      { name: "Cash & Card", desc: "Both accepted on site. It is written here so nobody makes the drive and finds out otherwise." },
      { name: "Season Dates", desc: "When the stand opens and when it closes, so regulars know how many weeks are left." },
    ],
    about: (name) => `${name} is a seasonal stand site whose entire job is two answers: what is ready right now, and where the stand is today. Everything else sits underneath. Replace this with the real location schedule, products and season dates.`,
    intro: (name) => `${name} keeps the two things that change most — this week's pick and today's location — at the very top of the page, because that is what a regular actually comes to check.`,
    specials: [
      { title: "This Week", desc: "Whatever is at its peak, which is the reason to come back weekly rather than once a season." },
      { title: "Bulk Boxes", desc: "Ask about larger quantities for canning, freezing or an event." },
    ],
    captions: ["Set up in the morning", "The week's pick", "From the road", "Boxes, ready to go", "The stand at golden hour", "Closing up"],
  },
  "seasonal-rolling-store": {
    taglines: [
      "The truck moves. The schedule does not.",
      "Find us Thursday. Same corner, same time.",
      "A shop that comes to the block.",
    ],
    services: [
      { name: "This Week's Route", desc: "The days, the corners and the times for the current week, published every Sunday and kept as the top section of the page." },
      { name: "What's On Board", desc: "What is stocked this week. Seasonal and small-batch, so the list genuinely changes." },
      { name: "Private Stops", desc: "Book the truck for a party, a workplace, a school or a neighborhood. Ask about the minimum." },
      { name: "Regulars' Holds", desc: "Standing holds for customers who meet the truck on the same day each week." },
      { name: "Payment", desc: "Card and cash accepted on board, so nobody walks up with the wrong thing in a pocket." },
      { name: "Weather Policy", desc: "Where a cancelled stop gets announced, and whether it is made up later in the week." },
    ],
    about: (name) => `${name} is a mobile retail site built on one promise: if the route is published, a regular can plan their week around it. The schedule sits at the top, the stock list sits under it, and the booking information is easy to find. Replace this with the real route, products and booking terms.`,
    intro: (name) => `${name} posts the week's route on Sunday and keeps it at the top of the page, so finding the truck never depends on a social media scroll.`,
    specials: [
      { title: "Standing Hold", desc: "Meet the truck on the same day each week and ask about reserving your usual." },
      { title: "Private Stop", desc: "Bring the truck to your event. Ask about the minimum and how far out bookings are taken." },
    ],
    captions: ["Open for business", "The counter, stocked", "On the corner at noon", "Regulars at the window", "Loading up before the run", "Last stop of the day"],
  },
};
