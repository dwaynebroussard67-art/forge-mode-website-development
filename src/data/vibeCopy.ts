import type { IndustryCopy } from "../lib/types";
import { VIBE_COPY_EXPANSION } from "./vibeCopyExpansion";
import { VIBE_COPY_EXPANSION2 } from "./vibeCopyExpansion2";
import { VIBE_COPY_EXPANSION3 } from "./vibeCopyExpansion3";
import { VIBE_COPY_EXPANSION4 } from "./vibeCopyExpansion4";
import { VIBE_COPY_EXPANSION5 } from "./vibeCopyExpansion5";
import { VIBE_COPY_FILL } from "./vibeCopyFill";

/* ── Per-vibe copy overrides ──────────────────────────────────────────
 * The content engine fills any theme from its industry copy (COPY in
 * src/lib/contentEngine.ts). Expansion templates need to read like
 * different businesses, not color swaps — so each launch template can
 * override any slice of its industry's copy here, keyed by theme id.
 * Whatever is omitted falls through to the industry copy.
 *
 * The imported maps extend it: VIBE_COPY_FILL adds a third voice to
 * categories the base catalog already had, VIBE_COPY_EXPANSION writes
 * the animal-category voices, VIBE_COPY_EXPANSION2 writes wave 3 (real
 * estate, photography, venues, trades, moving, food trucks, veterinary
 * and breweries), VIBE_COPY_EXPANSION3 writes wave 4 (inspection,
 * insurance and financial, funeral and memorial, nonprofits, mobile
 * services and distilleries), and VIBE_COPY_EXPANSION4 writes the four
 * South Louisiana headliners. Imported entries win on conflict, so a
 * template id is owned by exactly one file.                            */

const VIBE_COPY_BASE: Record<string, Partial<IndustryCopy>> = {
  /* ── Barbershop ── */
  "barber-after-hours": {
    taglines: ["One chair. One hour. All yours.", "By appointment. By razor. By reputation.", "The city sleeps. The chair doesn't."],
    services: [
      { name: "The Full Ritual", desc: "Consult, cut, hot-lather neckline, straight-razor finish and a pour of something cold. Ninety minutes, uninterrupted.", price: "$85" },
      { name: "Signature Cut", desc: "Scissor-led cut tailored to how you actually dress, finished with product and a pressed collar.", price: "$65" },
      { name: "Straight-Razor Shave", desc: "Hot towels, thick lather, one pass, cold finish. The old ritual done properly.", price: "$55" },
      { name: "Grey Blend", desc: "Subtle camouflage color that takes years off without anyone knowing why.", price: "$45" },
      { name: "Beard Architecture", desc: "Sculpted to your jaw, conditioned, oiled and finished with a heated razor.", price: "$40" },
      { name: "Chair Reservation", desc: "A standing monthly appointment — same day, same hour, same chair.", price: "$220/mo" },
    ],
    faqs: [
      { q: "Do you take walk-ins?", a: "No — After Hours is appointment-only by design. One client per chair per hour means nobody is rushed and nobody waits." },
      { q: "What's included in the ritual?", a: "Everything. Consultation, cut, shave or beard work, hot towels, a drink and zero interruptions. You leave finished." },
      { q: "How far out are you booked?", a: "Evenings go first — usually a week out. Mornings open up early in the week. First-timers can join the waitlist below." },
      { q: "Can I book the whole shop?", a: "Yes. Grooming parties and wedding parties can reserve all three chairs. Call and we'll build the morning around you." },
    ],
    specials: [
      { title: "The Gentlemen's Hour", desc: "Weekday mornings before 10 AM — the full ritual at the weekday rate.", price: "$70" },
      { title: "Grooming Party", desc: "Reserve every chair for your wedding party. Five or more rituals, one bill.", price: "by quote" },
    ],
    about: (n) => `${n} runs on a simple idea: a haircut deserves an hour, not twelve minutes. We keep the lights low, the music quiet and the book short — three chairs, by appointment only, each finished with a straight razor and a cold towel. No lobby full of waiting. No rushed line-ups. The men who sit here once tend to hold their slot for years.`,
    intro: (n) => `${n} is an appointment-only barber club — one client per chair per hour, finished by straight razor. When the door locks behind you, the hour is yours.`,
    team: [
      { name: "The Proprietor", role: "Master Barber — Straight Razor" },
      { name: "Chair Two", role: "Classic Cutting & Grey Blend" },
      { name: "Chair Three", role: "Beard Architecture" },
    ],
    captions: ["The chair, set for the hour", "Hot towels before the blade", "A cut finished under low light", "Brass, leather and walnut", "The straight-razor pass", "Locked door, poured drink"],
  },

  "barber-neighborhood-cut": {
    taglines: ["Walk-ins welcome. Regulars expected.", "Good cuts, fair prices, straight talk.", "Where the neighborhood gets trimmed."],
    services: [
      { name: "Adult Cut", desc: "Whatever you came in for — tapers, crews, scissor cuts — done right and done quick.", price: "$22" },
      { name: "Kids Cut (12 & under)", desc: "Patient hands for wiggly customers. Lollipop on the way out, pride on the way home.", price: "$16" },
      { name: "Senior Cut (65+)", desc: "Tuesday and Wednesday mornings, coffee included.", price: "$16" },
      { name: "Beard Trim", desc: "Line it up, thin it out, send you home with some oil.", price: "$12" },
      { name: "Cut + Beard", desc: "The full once-over. Most of the regulars never order anything else.", price: "$30" },
      { name: "Loyalty Card", desc: "Six cuts, seventh one free. The card lives on the pegboard — just ask for yours.", price: "free" },
    ],
    faqs: [
      { q: "Do I need an appointment?", a: "Nope. Walk in, take a seat, the pot of coffee's on. Saturdays bump — come before 10 if you hate waiting." },
      { q: "What are your hours?", a: "Tuesday through Friday 9–6, Saturday 8–2. Closed Sunday and Monday — that's when the dominoes get played." },
      { q: "Do you cut kids' hair?", a: "All day long. First-haircut certificate, lollipop, and we go at the kid's pace, not ours." },
      { q: "How much is a cut these days?", a: "Adults $22, kids and seniors $16. Cash or card, and the loyalty card punches every visit." },
    ],
    specials: [
      { title: "Father & Son Saturdays", desc: "Back-to-back cuts on Saturday, the kid's cut is half off." },
      { title: "Loyalty Punch", desc: "Every sixth cut free — ask for your card at the register." },
    ],
    about: (n) => `${n} has been on the same corner long enough to cut two generations of the same families. Nothing fancy happens here: walk in, take a number, catch up on the block, walk out looking right. We keep prices fair so nobody's kid goes ungroomed, and the loyalty card so the regulars know they're regulars.`,
    intro: (n) => `${n} is the corner barbershop — walk-ins all week, kids' cuts every day, and a loyalty card that actually gets you a free cut.`,
    team: [
      { name: "The Owner", role: "Barber since '94" },
      { name: "Chair Two", role: "Kids & Fades" },
      { name: "The Front Chair", role: "Classic Cuts & Stories" },
    ],
    captions: ["Saturday morning lineup", "First haircut, certificate earned", "The coffee's always on", "Two generations, same chair", "Fresh taper, out the door", "The pegboard of loyalty cards"],
  },

  /* ── Restaurant & Diner ── */
  "diner-sunday-gravy": {
    taglines: ["The gravy starts at dawn. You should too.", "Everybody's family here. Some of us are related.", "Come hungry. Leave related."],
    services: [
      { name: "Sunday Gravy Plate", desc: "The one that made us famous — pork, sausage, meatballs and braciole over pasta, simmered since morning.", price: "$19" },
      { name: "Chicken Parmigiana", desc: "Breaded thin, fried crisp, buried in sauce and mozz. Requires a fork and a plan.", price: "$17" },
      { name: "Homemade Pasta Night", desc: "Fridays: rigatoni, cavatelli and gnocchi rolled by hand that morning.", price: "$16" },
      { name: "The Garlic Bread", desc: "Half a loaf, butter, parmesan, broiler. Fighting over it is traditional.", price: "$6" },
      { name: "Family Table Catering", desc: "Trays of red, trays of pasta, trays of everything. Feeds ten, travels well.", price: "from $65/tray" },
      { name: "Tiramisu & Cannoli", desc: "Made in-house. The cannoli shells are filled to order or they soften — we don't do that here.", price: "$7" },
    ],
    faqs: [
      { q: "Do you take reservations?", a: "Yes, for parties of four or more. Sunday afternoons book out a week ahead — call early." },
      { q: "What is Sunday gravy, exactly?", a: "A slow meat sauce — pork neck, sausage, meatballs, braciole — that simmers all morning. It's not a topping, it's the point." },
      { q: "Can you cater my event?", a: "Family trays feed ten to twelve with 48 hours' notice. Full catering with chafers available for bigger rooms." },
      { q: "Is there a kids' menu?", a: "Kids get smaller versions of the real menu, and the garlic bread arrives first so nobody starves waiting." },
    ],
    specials: [
      { title: "Meatball Monday", desc: "A gravy plate with extra meatballs, all day Monday.", price: "$15" },
      { title: "Date Night Due for Two", desc: "Two chicken parms, garlic bread, shared tiramisu. Wednesdays after 5.", price: "$39" },
      { title: "The Whole Bird Thursday", desc: "Chicken cacciatore, polenta, family-style greens.", price: "$18" },
    ],
    about: (n) => `${n} cooks the way somebody's grandmother insisted: gravy on the stove by 7 AM, sauce that never sees a jar, pasta rolled on Fridays and every plate built to be fought over. The recipes came through three generations without a written word — you learn them by standing next to the pot. Bring the whole table. Bring two tables.`,
    intro: (n) => `${n} is a red-sauce kitchen in the old sense — gravy simmering since dawn, garlic bread before the menu, and a dining room that sounds like a family reunion.`,
    team: [
      { name: "Nonna's Kitchen", role: "Sauce & Recipes" },
      { name: "The Dining Room", role: "Hosts & Servers" },
      { name: "The Tray Station", role: "Catering & Family Packs" },
    ],
    captions: ["Sunday gravy, hour four", "Hand-rolled for Friday", "The parma, properly buried", "Cannoli filled to order", "Family trays ready to travel", "A table mid-argument over the last meatball"],
  },

  "diner-counter-seat": {
    taglines: ["Hot griddle. Cold coffee pot. Always.", "Breakfast at 6. Breakfast at 6 PM. Your call.", "Sit at the counter. That's where the action is."],
    services: [
      { name: "All-Day Breakfast", desc: "Two eggs any style, hash browns or grits, toast, and coffee that never hits empty.", price: "$8.49" },
      { name: "The Counter Stack", desc: "Three buttermilk pancakes taller than the syrup bottle. Butter patiently on top.", price: "$8.99" },
      { name: "Blue-Plate Lunch", desc: "A rotating hot plate with two sides and a roll — chalked on the board every morning.", price: "$10.49" },
      { name: "Patty Melt on Rye", desc: "Griddled onions, Swiss, marble rye, crisp fries. The counter's bestseller since the tile was new.", price: "$11.99" },
      { name: "Bottomless Coffee", desc: "The cup fills itself. That's the deal.", price: "$2.29" },
      { name: "Pie by the Slice", desc: "Coconut cream, apple, lemon meringue — baked at 4 AM daily.", price: "$4.99" },
    ],
    faqs: [
      { q: "What are your hours?", a: "6 AM to 8 PM, seven days. The griddle doesn't close for holidays — Christmas has shortened hours, that's it." },
      { q: "Can I order online?", a: "Yes — order from this site and it's bagged and waiting at the register. Big orders, call ahead." },
      { q: "Is breakfast really all day?", a: "All day, every day. Pancakes at 7 PM are between you and your conscience." },
      { q: "What's the blue plate today?", a: "It changes every morning — the board by the register is the truth. Today's usually gone by 1:30." },
    ],
    specials: [
      { title: "Early Bird", desc: "Any breakfast with bottomless coffee before 7 AM.", price: "$6.99" },
      { title: "Blue-Plate Wednesday", desc: "Wednesday's hot plate with a side of pie. Yes, really.", price: "$12.99" },
      { title: "Kids Eat Sunday", desc: "One kids' meal free per adult breakfast, all Sunday." },
    ],
    about: (n) => `${n} is a proper counter diner: chrome stools, tile floor that announces every arrival, and a griddle that hasn't been off since the Carter administration. Breakfast all day, blue plates at lunch, pie that sells out, and coffee refilled before you ask. Order online if you must — but the counter seat is where the stories are.`,
    intro: (n) => `${n} opens at 6 sharp and keeps the griddle hot all day — all-day breakfast, a chalkboard blue plate, and bottomless coffee on every stool.`,
    team: [
      { name: "The Griddle", role: "Flat-Top Commander" },
      { name: "The Counter", role: "Coffee & Order of Ops" },
      { name: "The Pie Case", role: "Baked at 4 AM" },
    ],
    captions: ["First pour of the day", "The stack, pre-syrup", "Blue plate, chalked at dawn", "Counter stools, mid-morning lull", "Pie case, full", "The griddle never sleeps"],
  },

  /* ── Salon & Beauty ── */
  "salon-the-edit": {
    taglines: ["Cut like a cover line: short, exact, deliberate.", "Your hair, art-directed.", "Precision is the luxury."],
    services: [
      { name: "The Signature Cut", desc: "A 60-minute consultation-and-cut built to your bone structure and how you actually style it.", price: "from $95" },
      { name: "Editorial Color", desc: "Lived-in blondes, glass brunettes and copper worked in foils and freehand.", price: "from $180" },
      { name: "The Restyle", desc: "For the brave. Full reinvention — consult, cut, color and styling lesson included.", price: "from $260" },
      { name: "Blowout School", desc: "Every appointment ends with ten minutes of teaching you to recreate it. Bring your arms.", price: "included" },
      { name: "Keratin & Gloss", desc: "Smoothing and shine treatments scheduled to your events calendar.", price: "from $140" },
      { name: "Bridal & Editorial", desc: "On-location styling for weddings, shoots and premieres. Portfolio on request.", price: "by quote" },
    ],
    faqs: [
      { q: "How do I book?", a: "Online, any time. New color clients book a complimentary 15-minute consult first — we don't guess with hair." },
      { q: "Who's on the roster?", a: "Three senior stylists and one color director, each with a portfolio on this page. Pick your person, not just a slot." },
      { q: "What does it cost?", a: "Pricing is published, right on this page. No surprise line items — the quoted price is the price." },
      { q: "Do you take product to-go?", a: "Yes — everything we use is at the front desk, and your stylist will send you home with the exact routine." },
    ],
    specials: [
      { title: "First Editorship", desc: "First visit: signature cut and style at the associate rate.", price: "$75" },
      { title: "The Standing Chair", desc: "Pre-book a six-visit season, hold your slot, save 10%." },
    ],
    about: (n) => `${n} is a small salon with an editorial standard: few chairs, long appointments, and work photographed like campaigns. We cut to the shape of your life — if you own one good blazer and zero free mornings, we build the cut that survives that. The pricing is on the wall, the portfolio is on this page, and the booking takes ninety seconds.`,
    intro: (n) => `${n} is an editorial studio salon — precision cuts, lived-in color and a published price list. Book the chair, bring the inspiration, leave with the cut.`,
    team: [
      { name: "The Director", role: "Cutting & Editorial" },
      { name: "The Colorist", role: "Blondes & Copper" },
      { name: "The Stylist", role: "Styling & Events" },
    ],
    captions: ["The restyle, before", "The restyle, after", "Glass brunette, daylight", "A cut with a point of view", "Copper, worked freehand", "Backstage, thirty minutes out"],
  },

  "salon-glow-theory": {
    taglines: ["Skin data, not skin guesses.", "Results you can measure. Care you can feel.", "Consultation first. Always."],
    services: [
      { name: "Skin Consultation", desc: "45 minutes, imaging included. You leave with a treatment plan and a product shortlist — no obligation.", price: "$75" },
      { name: "Signature Glow Facial", desc: "Deep cleanse, gentle enzymes, lymphatic work and LED. The monthly maintenance everyone re-books.", price: "$135" },
      { name: "Chemical Peel Series", desc: "Progressive peels paced over six weeks for tone, texture and scarring.", price: "from $160/session" },
      { name: "Microneedling", desc: "Collagen-induction therapy with medical-grade depth settings and real numbing.", price: "$295/session" },
      { name: "Dermaplaning + Peel", desc: "The smooth-skin double act. Zero downtime, maximum reflection.", price: "$150" },
      { name: "The Results Plan", desc: "A 90-day protocol with progress imaging at each visit. This is how skin actually changes.", price: "from $390" },
    ],
    faqs: [
      { q: "Do I need a consultation first?", a: "Yes — always. Every treatment plan starts with a 45-minute consult and skin imaging. We treat what we've actually seen." },
      { q: "Who performs the treatments?", a: "Licensed estheticians only, with medical oversight for advanced treatments. Credentials are on the care team section." },
      { q: "Is there downtime?", a: "Most visits: none. Peels and microneedling have short, predictable windows — your plan includes a day-by-day." },
      { q: "What results should I expect?", a: "Realistic ones, on a schedule. We image your skin at every step so progress is visible, not vibes." },
    ],
    specials: [
      { title: "The Reset Series", desc: "Three signature facials on a monthly plan.", price: "$110/mo" },
      { title: "Consult Credit", desc: "Your $75 consultation fee becomes credit toward any treatment plan." },
    ],
    about: (n) => `${n} is a clinical-luxe skin studio: calm rooms, medical-grade tools and a stubborn insistence on consultations before treatments. We image, we measure, we pace. Facials here feel like a spa visit and work like a protocol — because both are true, and you deserve both.`,
    intro: (n) => `${n} pairs clinical results with a calm, unhurried room — every plan starts with imaging and a real consultation, never a sales pitch.`,
    team: [
      { name: "Lead Esthetician", role: "Treatment Protocols" },
      { name: "Skin Specialist", role: "Peels & Needling" },
      { name: "Client Care", role: "Plans & Scheduling" },
    ],
    captions: ["Imaging day, baseline", "LED, week six", "The treatment room", "Peel series, progress three", "Protocol planning", "The glow, documented"],
  },

  /* ── Contractors & Trades ── */
  "trades-built-true": {
    taglines: ["Bid right. Build true. Hand over the keys.", "Commercial discipline. Residential respect.", "On schedule is a promise, not a goal."],
    services: [
      { name: "Commercial Build-Outs", desc: "Tie-ins, offices and retail build-outs delivered against a written schedule.", price: "by bid" },
      { name: "Structural Concrete", desc: "Foundations, slabs and panels — formed, poured, finished and inspected.", price: "by bid" },
      { name: "Design-Build", desc: "One contract, one crew, one accountable party from drawings to doors.", price: "by bid" },
      { name: "Renovation & Retrofit", desc: "Occupied-space renovations phased so your business stays open.", price: "by bid" },
      { name: "Pre-Construction Estimating", desc: "Real numbers before you commit — quantities, leads and a schedule you can bank.", price: "free on awarded jobs" },
      { name: "Project Rescue", desc: "Inherited a stalled job? We audit, re-sequence and finish it.", price: "by bid" },
    ],
    faqs: [
      { q: "How do I get an estimate?", a: "Submit the form on this page with plans or a scope description. Sitework estimates go out within five business days." },
      { q: "Are you licensed and bonded?", a: "Fully licensed, bonded and insured to commercial limits. Certificate of insurance and references ship with every bid." },
      { q: "What size jobs do you take?", a: "From $50K renovations to full commercial builds. Small residential work only when it's attached to a bigger story." },
      { q: "Can we see past work?", a: "The project gallery on this page is a sample. Full reference list — with the owners' phone numbers — on request." },
    ],
    specials: [
      { title: "Plan-Review Estimate", desc: "Send plans, get a line-item estimate and constructability notes inside a week." },
      { title: "Winter Booking", desc: "Q1 build slots reserved now at pre-season rates." },
    ],
    about: (n) => `${n} is a commercial-grade crew that treats a handshake like a contract. Licensed, bonded and insured, we bid with line-item honesty and build against a written schedule — then hand the owner a binder, not excuses. Most of our work comes from developers and owners who've been burned before and decided to never be burned again.`,
    intro: (n) => `${n} builds commercial and structural work with discipline you can audit — written schedules, line-item bids, references with phone numbers.`,
    team: [
      { name: "The Superintendent", role: "Field Operations" },
      { name: "The Estimator", role: "Bids & Pre-Construction" },
      { name: "The Safety Lead", role: "Compliance & Site Safety" },
    ],
    captions: ["Steel set, day forty", "Pour morning, 5 AM", "The punch list, nearly clear", "Formwork, plumb to the line", "Handover binder, ready", "The crew, end of pour"],
  },

  "trades-iron-oak": {
    taglines: ["Wood, steel and no shortcuts.", "One crew. One build. Your name on it.", "Made once, made right."],
    services: [
      { name: "Custom Staircases", desc: "Floating, spiral or traditional — engineered, milled and installed by the same hands that drew it.", price: "by consult" },
      { name: "Hand-Forged Rails", desc: "Iron railings and balusters forged at our shop, fitted to your landings to the Sixteenth of an inch.", price: "by consult" },
      { name: "Timber Frames", desc: "Barns, pavilions and great-room frames in oak and southern pine, joined the old way.", price: "by consult" },
      { name: "Mantels & Millwork", desc: "Fireplace surrounds, door casings and built-ins — one piece or a whole room.", price: "from $2,400" },
      { name: "Restoration Work", desc: "We bring century-old stairs, rails and frames back to duty without erasing their age.", price: "by consult" },
      { name: "The Workshop Consult", desc: "Ninety minutes at the bench with drawings, wood samples and a straight answer on budget.", price: "$150, credited to the build" },
    ],
    faqs: [
      { q: "What does a consult look like?", a: "You visit the workshop. We sketch, show material samples and talk budget honestly. The fee is credited to your build." },
      { q: "How long does a custom build take?", a: "Stairs run six to ten weeks, frames a season. You'll have a written schedule before we mill anything." },
      { q: "Do you work with our contractor?", a: "Gladly — or we handle the whole install ourselves. One crew, one build is how we keep quality ownable." },
      { q: "Where does your material come from?", a: "Regional sawmills and salvage yards we've used for decades. Every board is picked at the yard, not shipped blind." },
    ],
    specials: [
      { title: "The Bench Note", desc: "Quarterly workshop letter: current builds, open slots and salvage finds." },
      { title: "Consult Credit", desc: "Your $150 workshop consult is credited to any commissioned build." },
    ],
    about: (n) => `${n} is a two-craft workshop — carpentry and blacksmithing under one roof. We take a handful of commissions a season: staircases, rails, timber frames and restorations, each drawn, milled and forged here. No subcontracted steps, no veneer pretending to be oak. If it leaves this shop, our name is on it in more ways than one.`,
    intro: (n) => `${n} builds custom stairs, forged rails and timber frames — one crew, a short queue, and material picked board by board.`,
    team: [
      { name: "The Carpenter", role: "Millwork & Frames" },
      { name: "The Smith", role: "Forged Ironwork" },
      { name: "The Finisher", role: "Oils, Wax & Patina" },
    ],
    captions: ["Mortise, chiseled by hand", "Forging day at the shop", "Oak stair, mid-oiling", "The forge, end of shift", "Salvage pick, good bones", "Rail fitted, sixteenth by sixteenth"],
  },

  /* ── Auto Detail ── */
  "auto-black-label": {
    taglines: ["Paint correction is a craft. We brought the lab.", "One bay. One car. Perfection has a queue.", "Your car, better than the day it was delivered."],
    services: [
      { name: "Stage One Correction", desc: "Single-stage machine polish lifting swirls and wash marring. The gloss reset.", price: "$450" },
      { name: "Stage Two Correction", desc: "Compound-and-polish duo for neglected paint. Measured with a paint gauge, documented with photos.", price: "$750" },
      { name: "Ceramic Coating — 5 Year", desc: "Two-layer professional coating over full correction. Warranty paperwork included.", price: "$1,500" },
      { name: "Ceramic Coating — 8 Year", desc: "The flagship: multi-layer coating, annual inspections, transferable warranty.", price: "$2,200" },
      { name: "Interior Atelier", desc: "Steam, extraction, leather feeding and textile guard — a cabin reset to delivery day.", price: "$350" },
      { name: "Collection Care Plan", desc: "Monthly studio time for your rotation. Coatings maintained, cars exercised, battery tended.", price: "by retainer" },
    ],
    faqs: [
      { q: "Why by appointment only?", a: "One car in the bay at a time, under controlled light, with no scheduling compromises. Corrections take what they take." },
      { q: "What's the difference between the coating tiers?", a: "Layers, hardness and warranty length. The consult includes a paint-depth reading so we recommend from data." },
      { q: "How long does a correction take?", a: "One to three days depending on paint condition. You get photo documentation before, during and after." },
      { q: "Do you offer pickup?", a: "Enclosed transport within the metro, insured door to door. Most clients never touch the logistics." },
    ],
    specials: [
      { title: "The Black Label Consult", desc: "Paint-depth readings, swirl mapping and a written correction plan. Credited to any package." },
      { title: "Coating + Interior", desc: "Book any ceramic tier with the Interior Atelier and save 15%." },
    ],
    about: (n) => `${n} is a one-bay, appointment-only studio for people who read paint like typography. Every correction starts with depth readings and ends with photographic documentation; every coating is applied under lights by a certified installer. We're not the fastest and we're not the cheapest — we're the last detail your car will need this year.`,
    intro: (n) => `${n} is a private-detail studio — measured paint correction, warranted ceramic coatings and one car in the bay at a time.`,
    team: [
      { name: "The Installer", role: "Certified Coating Specialist" },
      { name: "The Correctionist", role: "Machine Polishing" },
      { name: "Client Concierge", role: "Booking & Transport" },
    ],
    captions: ["Paint depth, mapped", "Correction under the light wall", "Wet-look after stage two", "Coating, level three", "Interior, re-stitched and fed", "Delivery morning"],
  },

  /* ── Auto Repair ── */
  "auto-repair-road-ready": {
    taglines: ["Safe car. Fair price. Done today.", "We fix what it needs. Not what we feel like.", "The family car, kept family-safe."],
    services: [
      { name: "Free Multi-Point Inspection", desc: "Tires, brakes, fluids, battery and suspension checked and photographed. You get the report either way.", price: "free" },
      { name: "Oil & Filter Service", desc: "The right oil for your engine, a new filter and a checklist once-over.", price: "from $49" },
      { name: "Brake Service", desc: "Pads, rotors and fluid — measured in front of you, quoted before we touch a wrench.", price: "from $180/axle" },
      { name: "Tires & Alignment", desc: "Major brands in stock, mounted, balanced and aligned the same day.", price: "from $89/tire" },
      { name: "Battery & Charging", desc: "Free testing, honest answer — replace only when it's actually due.", price: "from $139 installed" },
      { name: "Seasonal Safety Check", desc: "Before summer trips and first frost: coolant, wipers, tires, lights and a road test.", price: "$29" },
    ],
    faqs: [
      { q: "Can I get same-day service?", a: "Most maintenance — oil, brakes, batteries, tires — is same-day if you're in before 2 PM. Book online to skip the line." },
      { q: "Do you have coupons?", a: "Yes — current offers live on this page: oil specials, brake specials and alignment discounts. Mention the site when you book." },
      { q: "Will you show me what's worn?", a: "Every time. We photograph what we find and keep the old parts in the trunk liner for you to see." },
      { q: "What warranty do I get?", a: "Parts carry a nationwide warranty, labor is guaranteed for 24 months. Paperwork rides in your glovebox." },
    ],
    specials: [
      { title: "Oil Change Special", desc: "Full-synthetic oil and filter with the free inspection.", price: "$49" },
      { title: "Brake Pair Deal", desc: "Front or rear pads and rotors, per axle, installed.", price: "from $180" },
      { title: "Alignment Check", desc: "Free alignment check with any four-tire purchase." },
    ],
    about: (n) => `${n} is the shop families bring the minivan to and end up bringing everything else. Free inspections with photos, quotes before work starts, coupons that apply without a fight, and a waiting room with actual good coffee. ASE-certified techs, nationwide parts warranty, and a standing rule: nothing gets replaced that isn't due.`,
    intro: (n) => `${n} keeps the family car safe and the bill boring — free inspections, photographed findings, same-day maintenance and honest timing.`,
    team: [
      { name: "The Shop Lead", role: "ASE Master Technician" },
      { name: "Service Writer", role: "Quotes & Scheduling" },
      { name: "The Tire Bay", role: "Mounting & Alignment" },
    ],
    captions: ["Brake measurement, before", "The inspection report", "Fresh rubber, balanced", "Same-day bay", "Battery test, honest verdict", "Road test, back by lunch"],
  },

  /* ── Meat Market & Butchery ── */
  "butcher-smokehouse-row": {
    taglines: ["Smoked overnight. Gone by noon.", "Low fire, dark wood, no rush.", "Real smoke. Real time. Real bark."],
    services: [
      { name: "Brisket by the Pound", desc: "Sixteen hours of post oak, bark on, sliced against the grain. Sell-out risk is real.", price: "$22/lb" },
      { name: "Smoked Sausage", desc: "Coarse-ground, black-pepper forward, snapped in natural casing. By the link or five-pound rope.", price: "$9/lb" },
      { name: "St. Louis Ribs", desc: "Dry-rubbed, smoked, then finished over the fire pit. Half or full rack.", price: "$16/half rack" },
      { name: "Pit Beans & Slaw", desc: "The sides that earn their spot — beans that slept under the brisket, slaw cut every morning.", price: "$5 each" },
      { name: "The Whole Pack", desc: "Brisket, two ropes of sausage, ribs and all the sides. Feeds eight, travels well.", price: "$145" },
      { name: "Catering Pits", desc: "We bring the pit to you. Weddings, birthdays and the company picnic that needs saving.", price: "by quote" },
    ],
    faqs: [
      { q: "When should I order pickup?", a: "Order by Wednesday for weekend pickup — the pit runs to a schedule and weekends sell out by eleven." },
      { q: "What wood do you burn?", a: "Post oak, and nothing else. It's what the brisket wants." },
      { q: "Do you sell raw cuts too?", a: "Yes — the counter case carries fresh cuts, house sausage and smoked links daily." },
      { q: "Can you feed a crowd?", a: "Group trays by the dozen, or full pit catering where we smoke on-site. Book two weeks out." },
    ],
    specials: [
      { title: "Tray Tuesday", desc: "Two-meat tray with two sides and a link, Tuesdays only.", price: "$18" },
      { title: "Family Pack Friday", desc: "The Whole Pack at a weekend-surviving price when ordered by Thursday.", price: "$125" },
    ],
    about: (n) => `${n} keeps a fire going the way our grandfathers did — post oak, patience and a thermometer we mostly ignore in favor of instinct. Brisket goes on at midnight and comes off when it's done, sausage is ground and stuffed in-house, and when the counter sells out, that's the day's honest ending. Order early or take your chances like everyone used to.`,
    intro: (n) => `${n} is a butcher-smokehouse — brisket slept sixteen hours in post oak, sausage made at the block, and a counter that sells out by noon.`,
    team: [
      { name: "The Pitmaster", role: "Fires & Overnight Shift" },
      { name: "The Butcher", role: "The Block & The Case" },
      { name: "The Counter", role: "Orders & Sacks" },
    ],
    captions: ["Midnight fire", "Bark, sixteen hours in", "Sausage ropes, fresh-stuffed", "The 11 AM line", "Sliced against the grain", "Pit beans under the brisket"],
  },

  "butcher-the-block": {
    taglines: ["Know your cuts. Know your farmer.", "Whole animals. Zero waste. Better meat.", "A counter that talks back."],
    services: [
      { name: "The Cut Sheet", desc: "Our full cuts guide with cooking notes — what to buy, how to prep, what to ask for next time.", price: "free" },
      { name: "Dry-Aged Selection", desc: "Ribeyes and strips aged 28 to 60 days, cut to your thickness.", price: "from $38/lb" },
      { name: "Chef's Odd Cuts", desc: "Face bacon, marrow bones, oxtail and glands for the cooks who know. Rotates with the animal.", price: "market" },
      { name: "The Box", desc: "Monthly subscription: a curated box of prime cuts, day-rate specials and recipe cards.", price: "$85/mo" },
      { name: "Party Trays", desc: "Carne asada trays, burger blends ground to spec, skewer kits. Order 48 hours out.", price: "from $70" },
      { name: "Butchery Classes", desc: "Sunday break-downs at the block — watch a whole animal become a case, ask everything.", price: "$60" },
    ],
    faqs: [
      { q: "Can I order online?", a: "Yes — order from this page before 8 PM for next-day pickup. Subscriptions ship or pick up monthly." },
      { q: "What does whole-animal mean?", a: "We buy whole carcasses from named farms, break them here, and use everything. It's better meat, fairly priced, less waste." },
      { q: "Which farms do you work with?", a: "Four, all named on this page, all within the region. Ask the counter who's on the rail this week." },
      { q: "Will you cut to order?", a: "That's the whole point. Bring a recipe or a plan and we'll cut the right thickness and weight for it." },
    ],
    specials: [
      { title: "Burger Blend Friday", desc: "Fresh-ground blend, ground to spec while you watch.", price: "$11/lb" },
      { title: "First Box Half Off", desc: "New subscribers take 50% off their first monthly box." },
    ],
    about: (n) => `${n} is a modern butcher counter built around whole animals and straight answers. We buy from four regional farms by name, break every carcass at the block, and publish a cuts guide so you order like a chef even if you've never held a knife. Subscriptions, party trays, dry-aging and a Sunday class for the curious — this is butchery with nothing to hide.`,
    intro: (n) => `${n} is a chef-forward butcher counter — whole animals from named farms, cuts to order, and a monthly box worth planning weekends around.`,
    team: [
      { name: "Head Butcher", role: "The Block" },
      { name: "The Sausage Cook", role: "Grind & Charcuterie" },
      { name: "Counter Crew", role: "Orders & Advice" },
    ],
    captions: ["The break-down, Sunday", "Dry-aging, day 40", "The cuts guide", "Grind to spec", "Farms on the rail this week", "The box, packed"],
  },

  /* ── Dental & Medical ── */
  "dental-gentle-care": {
    taglines: ["Dentistry at the speed of trust.", "Nervous patients are our specialty. Really.", "No lectures. No surprises. Just care."],
    services: [
      { name: "New Patient Visit", desc: "A full exam, gentle cleaning and a conversation — not a scolding. Ninety unhurried minutes.", price: "from $149" },
      { name: "Gentle Cleanings", desc: "Twice-yearly hygiene with numbing rinse available for sensitive mouths.", price: "from $110" },
      { name: "Anxiety-Friendly Options", desc: "Nitrous, noise-canceling headphones, hand signals you control. You set the pace.", price: "varies" },
      { name: "Kids' First Visits", desc: "Tell-show-do for little ones, treasure chest at the end. No rushed first impressions.", price: "from $89" },
      { name: "Restorative Care", desc: "Fillings, crowns and root canals explained in plain language with photos before we begin.", price: "quoted upfront" },
      { name: "Insurance Navigation", desc: "We verify your benefits before your visit and file everything for you.", price: "we handle it" },
    ],
    faqs: [
      { q: "I'm scared of the dentist. Now what?", a: "You're who we built this practice for. Book a meet-and-greet first — no chair, no instruments, just a conversation about what works for you." },
      { q: "Do you take my insurance?", a: "Most plans, and we verify benefits before your visit so there's never a surprise. Uninsured? Ask about the membership plan." },
      { q: "Can I bring my kids?", a: "Please do. We schedule families together and keep first visits short, sweet and treasure-chest-certified." },
      { q: "How do I book?", a: "Right on this page — pick a time or call. New patients are usually seen within the week." },
    ],
    specials: [
      { title: "Meet & Greet", desc: "A free 20-minute intro visit for nervous patients. No chair, no pressure." },
      { title: "Membership Plan", desc: "Two cleanings, exams and X-rays yearly for uninsured patients.", price: "$29/mo" },
    ],
    about: (n) => `${n} was built around a simple observation: most people don't fear dentistry, they fear being rushed, lectured or surprised. So we do the opposite. Longer appointments, photos before any work, benefits verified before you arrive, and a team that treats nervous patients as our core craft — not an inconvenience. Kids run in. Adults come back.`,
    intro: (n) => `${n} is a family practice built for people who'd rather be anywhere else — gentle cleanings, plain-language care plans and benefits verified before you arrive.`,
    team: [
      { name: "Dr. First Name", role: "Lead Dentist" },
      { name: "The Hygiene Team", role: "Gentle Cleanings" },
      { name: "Front Desk", role: "Insurance & Scheduling" },
    ],
    captions: ["The consult, no chair required", "A first visit, treasure chest earned", "Plain-language care plan", "Kids' corner", "The gentle room", "Photos before any work"],
  },

  /* ── Law Office ── */
  "law-the-brief": {
    taglines: ["The strongest argument wins. We write it.", "Counsel that reads like it was written for the verdict.", "Sharper questions. Better outcomes."],
    services: [
      { name: "Case Evaluation", desc: "A structured 45-minute review of facts, posture and options — you leave with a written assessment.", price: "$350, credited to representation" },
      { name: "Civil Litigation", desc: "Breach of contract, business disputes and serious injury — pleaded, deposed and tried.", price: "by engagement" },
      { name: "Business Counsel", desc: "Formation, contracts, partner disputes and deals that need a lawyer who reads the whole document.", price: "flat-fee or retainer" },
      { name: "Family Law", desc: "Divorce, custody and support handled with discretion and a trial record that encourages settlements.", price: "by engagement" },
      { name: "Estate & Probate", desc: "Wills, trusts and probate administration — planned in calm, executed in storms.", price: "flat-fee planning" },
      { name: "Second Opinions", desc: "Already represented? We review your file and tell you plainly if we'd do it differently.", price: "$500" },
    ],
    faqs: [
      { q: "How does a case evaluation work?", a: "You bring documents and a timeline; we bring forty-five minutes of undivided attention. You leave with a written assessment of posture, options and cost ranges." },
      { q: "Who will actually handle my case?", a: "The attorney you meet. Meetings, hearings and trials — no hand-offs to a roster of associates you've never seen." },
      { q: "What are your fees?", a: "Evaluations are flat-fee and credited toward representation. Litigation is hourly with written budgets; many business matters are flat-fee." },
      { q: "Is my inquiry confidential?", a: "Yes — from the first message. Consultations are privileged whether or not we take the case." },
    ],
    specials: [
      { title: "The Written Assessment", desc: "Every evaluation ends with your position on paper — posture, options, costs." },
      { title: "Small-Business Starter", desc: "Formation plus your first contract review at a flat fee." },
    ],
    about: (n) => `${n} is a litigation-first firm with an editorial temperament: we read everything, assume nothing and write like the other side will. Clients come for trials and stay for counsel — the same rigor applied to a contract review as to a closing argument. Every case starts with a structured evaluation and ends with a recommendation we'd follow ourselves.`,
    intro: (n) => `${n} is a metropolitan litigation firm — structured case evaluations, direct attorney access and written assessments you can act on.`,
    team: [
      { name: "Name Partner", role: "Trial Practice" },
      { name: "Name Partner", role: "Business Counsel" },
      { name: "Of Counsel", role: "Estates & Probate" },
    ],
    captions: ["Moot court, night before", "The file, annotated", "Closing argument materials", "Conference room, 6 AM", "The brief, third draft", "Verdict day"],
  },

  /* ── Gym & Fitness ── */
  "fitness-hard-reset": {
    taglines: ["Chalk up. Log it. Come back tomorrow.", "Strong is a skill. We teach reps.", "The bar doesn't care how you feel. Show up anyway."],
    services: [
      { name: "Free Trial Week", desc: "Seven days, all classes, coached every rep. No card required to start.", price: "free" },
      { name: "Strength Essentials", desc: "Small-group barbell coaching — squat, press, deadlift — capped at eight people.", price: "$139/mo" },
      { name: "Conditioning Classes", desc: "Forty-five minutes of programmed work that respects your knees and your calendar.", price: "$119/mo" },
      { name: "Open Gym", desc: "Full platform access, logged programming, coaches on the floor.", price: "$89/mo" },
      { name: "Personal Programming", desc: "A written block built around your numbers, reviewed every four weeks.", price: "$99 + gym" },
      { name: "Barbell Club", desc: "For total-over-500 lifters: competition prep and heavy Fridays.", price: "$159/mo" },
    ],
    faqs: [
      { q: "I've never lifted. Is this for me?", a: "Especially you. Every class is coached rep by rep, and the trial week exists so you can find out before paying anything." },
      { q: "What's the class schedule?", a: "Coach-led sessions 5:30 AM through 7 PM weekdays, 8 AM Saturdays. The live schedule is on this page." },
      { q: "How do memberships work?", a: "Month to month, no contracts, no initiation fee. Change tiers or pause anytime from your phone." },
      { q: "What should I bring?", a: "Flat shoes, water and the willingness to be a beginner. Chalk and coaching are on us." },
    ],
    specials: [
      { title: "First Week Free", desc: "Seven days, every class, zero commitment." },
      { title: "Founding Rate", desc: "Lock in Strength Essentials at $99/mo for your first year." },
    ],
    about: (n) => `${n} is a strength gym in the old, honest sense: platforms, chalk, programmed progression and a coach watching every rep. No mirrors-first machines, no twelve-month contracts — just barbell skills taught properly to people who've never touched one and competitors chasing their next total. The trial week is free because we'd rather show you than tell you.`,
    intro: (n) => `${n} is a coached strength gym — small-group barbell work, programmed conditioning and a free trial week to find your footing.`,
    team: [
      { name: "Head Coach", role: "Programming & Barbell Club" },
      { name: "Strength Coach", role: "Essentials Classes" },
      { name: "Conditioning Coach", role: "Metabolic Classes" },
    ],
    captions: ["Five-thirty AM platform", "Coach's eye, mid-set", "Heavy Friday", "Chalk bucket economics", "PR board updates", "The 6 PM class, mid-engine"],
  },

  /* ── Bakery & Café ── */
  "bakery-first-pour": {
    taglines: ["The city's first pour since 6 AM.", "Order ahead. The line moves fast anyway.", "Serious coffee. Unserious parking lot conversations."],
    services: [
      { name: "House Espresso", desc: "Our seasonal blend pulled short and syrupy — the default order of everyone who works nearby.", price: "$3.25" },
      { name: "Single-Origin Pour-Over", desc: "Rotating roasts brewed to order on the bar. Ask what's on today.", price: "$4.75" },
      { name: "Cold Brew on Tap", desc: "Steeped eighteen hours, poured over the ice you approve of.", price: "$4.25" },
      { name: "Morning Pastry Case", desc: "Croissants, morning buns and scones baked in-house before the doors open.", price: "from $3.50" },
      { name: "Order Ahead", desc: "Order from this site, skip the line, walk to the counter. Your name's already on the cup.", price: "no fee" },
      { name: "Beans by the Bag", desc: "This week's roast, bagged and dated. Subscriptions available.", price: "from $16" },
    ],
    faqs: [
      { q: "What are your hours?", a: "6 AM to 4 PM weekdays, 7 to 3 weekends. The espresso machine gets its nap at 4." },
      { q: "How does order-ahead work?", a: "Order on this page, and your drinks are on the pickup shelf with your name when you arrive. Usually under four minutes." },
      { q: "Where does the coffee come from?", a: "Roasted across town by a crew we've worked with for years. Bags are dated the day they're roasted." },
      { q: "Do you have milk alternatives?", a: "Oat, almond and whole — no upcharge. We think coffee shouldn't nickel-and-dime anybody." },
    ],
    specials: [
      { title: "First Pour Club", desc: "Tenth drink free — the card lives behind the counter, we keep track." },
      { title: "Roast of the Week", desc: "Featured single-origin at pour-over price all week." },
    ],
    about: (n) => `${n} opens at 6 because the city does. The bar is fast, the roast is local, the pastries are baked in-house before dawn, and the regulars' orders start getting pulled when their keys hit the door. Order ahead from this site to skip the rush — or take the counter seat and let the morning arrive on its own.`,
    intro: (n) => `${n} is the neighborhood's first pour — serious espresso, rotating pour-overs and a pastry case that's restocked before most alarms go off.`,
    team: [
      { name: "The Bar", role: "Espresso & Pour-Overs" },
      { name: "The Kitchen", role: "Pastry & Bakes" },
      { name: "The Register", role: "Order-Ahead & Regulars" },
    ],
    captions: ["First pull, 6:02 AM", "Pour-over, rotating roast", "The pastry case, full", "Order-ahead shelf, mid-rush", "This week's bags", "The counter regulars"],
  },

  "bakery-butter-crumb": {
    taglines: ["Laminated at dawn. Gone by two.", "Real butter. Real time. Real crumbs.", "Patisserie the slow way."],
    services: [
      { name: "The Daily Bake", desc: "Croissants, pain au chocolat and kouign-amann — laminated over three days, baked each morning. The bake list posts here at 5 AM.", price: "from $4" },
      { name: "Celebration Cakes", desc: "Layer cakes for birthdays, weddings and Tuesdays. Consult, taste and book through the cake inquiry form.", price: "from $65" },
      { name: "Tart of the Day", desc: "Seasonal fruit, proper crème pâtissière, a shell that shatters audibly.", price: "$6.50/slice" },
      { name: "Preorders", desc: "Reserve tomorrow's bake from this page — guaranteed, boxed, waiting at the counter.", price: "no fee" },
      { name: "Galette & Go", desc: "Rustic galettes with whatever the market had this morning.", price: "$5.50" },
      { name: "Whole Loaves", desc: "Country sourdough and brioche, shaped by hand, limited daily.", price: "from $9" },
    ],
    faqs: [
      { q: "When should I preorder?", a: "The bake list posts at 5 AM daily and preorders close at 2 PM for next-day pickup. Weekend preorders go fast." },
      { q: "How far ahead do cakes need?", a: "Two weeks minimum for custom cakes, three for wedding tiers. Start with the cake inquiry form on this page." },
      { q: "Is everything really made with butter?", a: "European-style, 82% fat, in every laminated dough. There is no shortening in this building." },
      { q: "What sells out first?", a: "Kouign-amann, without fail. Second place goes to the pain au chocolat by 10 AM." },
    ],
    specials: [
      { title: "Bake List Alert", desc: "Join the list — the day's bake hits your inbox at 5 AM sharp." },
      { title: "Cake Tasting", desc: "Complimentary tasting box when you book a wedding consult." },
    ],
    about: (n) => `${n} is a French-patisserie heart in a neighborhood bakery's schedule. Lamination takes three days, crème pâtissière is made each morning, and the bake list is published at 5 AM because hiding the good stuff is against our religion. Cakes are consulted, tasted and built to order; croissants are first-come, every day, until they're gone.`,
    intro: (n) => `${n} bakes the French way and sells out the honest way — laminated pastry, seasonal tarts and celebration cakes, with the day's list posted at 5 AM.`,
    team: [
      { name: "Head Baker", role: "Lamination & Viennoiserie" },
      { name: "The Cake Studio", role: "Celebrations & Tiers" },
      { name: "The Counter", role: "Preorders & Boxes" },
    ],
    captions: ["Three-day lamination", "Kouign-amann, caramelizing", "The bake list, 5 AM", "Tart shells, blind-baked", "A tier in progress", "The case at 7 AM"],
  },

  /* ── Lawn & Landscaping ── */
  "landscape-rooted": {
    taglines: ["Gardens designed to outlive trends.", "We don't mow lawns. We compose landscapes.", "Native plants, patient design, lasting rooms."],
    services: [
      { name: "Design Consultation", desc: "Ninety minutes on-site: sun mapping, soil read and a candid budget conversation. Credited to any design.", price: "$200" },
      { name: "Garden Master Plan", desc: "A full planting and hardscape plan drawn to scale — phases, botanicals and maintenance reality included.", price: "from $1,800" },
      { name: "Native Plant Installation", desc: "Regionally native palettes installed in soil we've actually amended. Watered-in, warranted, established.", price: "by project" },
      { name: "Outdoor Rooms", desc: "Patios, paths, fire features and shade — hardscape designed like interiors.", price: "by project" },
      { name: "Meadow & Lawn Conversion", desc: "Turf you never mow, replaced with meadow that feeds pollinators and your weekends.", price: "by project" },
      { name: "Season-Long Care", desc: "A five-year establishment plan with seasonal visits by the crew that planted it.", price: "from $240/visit" },
    ],
    faqs: [
      { q: "How does a design consult work?", a: "We walk your property for ninety minutes — sun, soil, drainage and how you actually live outside. The fee is credited toward any design commission." },
      { q: "What's the timeline for a full install?", a: "Designs take four to eight weeks; installs are scheduled by season. Fall planting is our favorite — roots grow while the garden sleeps." },
      { q: "Why native plants?", a: "They belong here — less water, no chemical dependency and the pollinators your neighborhood used to have. And they're beautiful if you design honestly." },
      { q: "Do you maintain what you plant?", a: "Yes — a five-year care plan comes with every installation. Gardens establish; they don't just get installed." },
    ],
    specials: [
      { title: "Fall Planting Window", desc: "Book the autumn install season now — it fills first." },
      { title: "Consult Credit", desc: "The $200 consultation is credited to any master plan." },
    ],
    about: (n) => `${n} is a landscape design studio, not a mow crew. Every project starts with sun, soil and how you want to live outside — then a scaled master plan, native-first planting and hardscape built like it's part of the house. We install what we design and care for what we plant, which is why our gardens look better in year five than they did on day one.`,
    intro: (n) => `${n} designs and installs gardens that mature into rooms — native-first planting, hardscape with intention, and a five-year care plan on everything.`,
    team: [
      { name: "Design Lead", role: "Master Plans" },
      { name: "Installation Crew", role: "Builds & Planting" },
      { name: "Garden Steward", role: "Establishment & Care" },
    ],
    captions: ["Sun mapping, on-site", "The master plan, in ink", "Meadow, year two", "The outdoor room at dusk", "Planting day", "Five years on"],
  },

  /* ── Church & Ministry ── */
  "church-open-table": {
    taglines: ["Come as you are. Really.", "A table long enough for the whole neighborhood.", "Faith, family and folding chairs that hold everybody."],
    services: [
      { name: "Sunday Worship", desc: "Two services, 9 and 11, with coffee that starts earlier than the music. Come in the side door, nobody stares.", price: "" },
      { name: "Plan Your First Visit", desc: "Tell us you're coming and we'll have a name tag, a parking spot and a human waiting for you.", price: "" },
      { name: "Kids' Ministry", desc: "Nursery through fifth grade every service — secure check-in, background-checked team, kids who drag their parents back.", price: "" },
      { name: "Open Table Groups", desc: "Midweek dinners in homes across town. Food first, faith second, same order every week.", price: "" },
      { name: "Student Ministry", desc: "Middle and high school, Wednesday nights — loud games, honest questions, safe answers.", price: "" },
      { name: "Care & Prayer", desc: "Meals after hard news, rides to appointments, and a prayer team that actually follows up.", price: "" },
    ],
    faqs: [
      { q: "What are service times?", a: "Sundays at 9:00 and 11:00, about seventy-five minutes each. Come early for coffee or late for the same grace." },
      { q: "What should I wear?", a: "Whatever you own. Jeans, work boots, Sunday best — the seating chart doesn't care." },
      { q: "What do you have for my kids?", a: "Secure check-in nursery through fifth grade every service, students on Wednesdays. Your kids will ask to come back — fair warning." },
      { q: "Do I need to believe everything first?", a: "No. Bring your doubts, they're regulars here too. The table's open before, during and after you've made up your mind." },
    ],
    specials: [
      { title: "First Sunday Lunch", desc: "New? Stay after the 11:00 service — lunch is on us and the pastor does dishes." },
      { title: "Community Meal", desc: "Open dinner, second Wednesday monthly. No agenda, no offering plate." },
    ],
    about: (n) => `${n} is a family congregation that believes church should feel like a full table, not a performance. Two Sunday services, a kids' ministry your children will beg to attend, midweek dinners in real homes, and a prayer team that answers when life gets heavy. Come once as a visitor; the second Sunday tends to take care of itself.`,
    intro: (n) => `${n} keeps a long table — Sunday worship at 9 and 11, kids' ministry every service, and a seat that's genuinely saved for you.`,
    team: [
      { name: "Pastor", role: "Teaching & Care" },
      { name: "Kids' Director", role: "Children's Ministry" },
      { name: "Groups Coordinator", role: "Open Table Dinners" },
    ],
    captions: ["First Sunday, side door", "Check-in, sticker earned", "The table, mid-dinner", "Wednesday nights, loud", "Coffee before the music", "The prayer team, on it"],
  },

  /* ── Boutique & Retail ── */
  "boutique-common-thread": {
    taglines: ["Fewer things. Better things. Yours.", "Curated like a friend with taste.", "The collection changes. The standard doesn't."],
    services: [
      { name: "The Collection", desc: "Twenty-five makers, one edit — apparel, leather, ceramics and small-batch everything, restocked in drops.", price: "from $28" },
      { name: "New Arrivals", desc: "Every Thursday at 10 AM, both online and on the rack. The good sizes move fast.", price: "" },
      { name: "In-Store Styling", desc: "An hour with a stylist who'd rather send you home with two right things than ten wrong ones.", price: "free with purchase" },
      { name: "The Visit", desc: "Come sit. The fitting room has real light, real mirrors and an honest second opinion.", price: "" },
      { name: "Gift Concierge", desc: "Tell us who and the budget; we'll build the box, wrap it and write the card.", price: "complimentary" },
      { name: "Makers' Nights", desc: "Quarterly evenings with the people who make what we sell — demos, drinks, first dibs.", price: "free" },
    ],
    faqs: [
      { q: "When do new arrivals land?", a: "Thursdays at 10 AM, in-store and online together. Join the list for a 24-hour early look." },
      { q: "Can I shop online?", a: "Yes — the current collection is on this page, and store pickup is same-day. Shipping nationwide in two days." },
      { q: "Who makes your goods?", a: "Twenty-five small makers, each named on their product page. We visit most of their workshops." },
      { q: "What's the return policy?", a: "Fourteen days, no fuss, store credit or refund. Gifts come with an exchange-safe receipt, never a price." },
    ],
    specials: [
      { title: "Thursday Drop", desc: "New arrivals every week, 10 AM sharp. Early list gets first look." },
      { title: "Styling Hour", desc: "Book a private hour with a stylist — free with any purchase." },
    ],
    about: (n) => `${n} is a small shop with a long memory for what you liked. We carry a tight edit from twenty-five makers — natural fabrics, honest construction, nothing you'll regret in a month — and we'd rather restock your favorite jacket than chase a trend. Shop the collection here, visit for the fitting-room honesty, and join the Thursday list before your size is gone.`,
    intro: (n) => `${n} is a curated apparel shop — small-batch makers, natural fabrics and a Thursday drop that rewards the early list.`,
    team: [
      { name: "The Buyer", role: "The Edit" },
      { name: "The Stylist", role: "Fitting Rooms & Advice" },
      { name: "The Makers", role: "Twenty-Five Strong" },
    ],
    captions: ["The rack, Thursday 10 AM", "Natural linen, mid-morning light", "Maker visit, the workshop", "Wrapped and carded", "The fitting room, honest light", "Makers' night"],
  },

  /* ── Tattoo & Piercing ── */
  "tattoo-blackwork": {
    taglines: ["The work is the website.", "Black ink, high contrast, zero compromise.", "Portfolio first. Everything else second."],
    services: [
      { name: "Custom Blackwork", desc: "Bold, illustrative and built for the placement — consult, sketch, one sitting or several.", price: "from $180/hr" },
      { name: "Fine Line", desc: "Single-needle detail work that heals crisp. Small doesn't mean careless.", price: "from $150" },
      { name: "Large Scale & Body Flow", desc: "Back pieces, sleeves and body-suit planning drawn to your anatomy, not a stock sheet.", price: "day rate" },
      { name: "Consultations", desc: "Thirty minutes with your artist — placement, sizing, references and an honest yes or no.", price: "free" },
      { name: "Piercing", desc: "Implant-grade titanium only, anatomically placed, aftercare in writing.", price: "from $60" },
      { name: "Touch-Ups", desc: "Our work, healed imperfectly? Touched up free within a year. That's what confidence looks like.", price: "free, one year" },
    ],
    faqs: [
      { q: "How do I book?", a: "Consultation first, always — the form on this page starts it. Bring references; leave with a plan and a deposit slot." },
      { q: "Can I see the artists' work?", a: "That's most of this website. Each artist's portfolio is theirs alone — pick the hand, not just the shop." },
      { q: "What are your safety practices?", a: "Single-use everything, hospital-grade sterilization, and an autoclave log you're welcome to see. Standards aren't a section, they're the floor." },
      { q: "What's the aftercare?", a: "Written instructions, a follow-up at two weeks, and free touch-ups on our work for a year. Healed work is the real portfolio." },
    ],
    specials: [
      { title: "Guest Artist Drops", desc: "Visiting artists announced on this page — slots go the day they post." },
      { title: "First Session", desc: "New clients: consultation plus a design pass included." },
    ],
    about: (n) => `${n} is a custom-only studio that leads with the work — bold blackwork, fine line and large-scale projects planned to your anatomy. Every appointment starts with a consultation and a sketch, every artist keeps a portfolio that speaks for itself, and every piece gets a free touch-up window because healed work is the only work that counts.`,
    intro: (n) => `${n} is an art-first tattoo studio — custom blackwork and fine line, consultation always, portfolios that do the talking.`,
    team: [
      { name: "Owner / Artist", role: "Blackwork & Large Scale" },
      { name: "Resident Artist", role: "Fine Line" },
      { name: "Studio Piercer", role: "Implant-Grade Only" },
    ],
    captions: ["Line work, fresh", "Healed at one year", "The consult sketch", "Placement study", "The station, prepped sterile", "Guest artist week"],
  },

  /* ── Pet Care & Grooming ── */
  "pets-good-dog": {
    taglines: ["Good dogs live here.", "Treats earned. Tails honest. Photos sent home.", "Your dog leaves looking like a good idea."],
    services: [
      { name: "Full Groom", desc: "Bath, blowout, cut, nails, ears and the bandana of their choosing.", price: "from $55" },
      { name: "Bath & Brush", desc: "The in-between refresh — wash, dry, brush-out and a nail trim.", price: "from $35" },
      { name: "Puppy's First Groom", desc: "Short, sweet and treat-heavy. We build the association before we build the style.", price: "$30" },
      { name: "Doodle & Double-Coat Cuts", desc: "Breed-specific work by groomers who've done hundreds. De-matting done kindly.", price: "from $70" },
      { name: "Nail Trim Walk-In", desc: "No appointment, no drama, ten minutes. Yes, really.", price: "$15" },
      { name: "Recurring Groom Plan", desc: "Every four, six or eight weeks — same groomer, standing slot, one less thing to remember.", price: "save 10%" },
    ],
    faqs: [
      { q: "What vaccines does my dog need?", a: "Rabies, DHPP and bordetella, current and on file. Upload records when you book or bring the paper — we keep it simple." },
      { q: "Can I stay with my dog?", a: "Nervous pups can have a parent in sight for the first visit. Most dogs settle faster without the audience — we'll tell you honestly which yours is." },
      { q: "How long does a groom take?", a: "Two to three hours for a full groom. We text photo updates at bath, cut and done — check your phone, not the clock." },
      { q: "Do you handle anxious dogs?", a: "Yes — fear-free handling, slower appointments on request and treats at every step. Tell us at booking so we schedule the time." },
    ],
    specials: [
      { title: "First Groom", desc: "New clients: $10 off a full groom, vaccine records on file." },
      { title: "Recurring Plan", desc: "Standing appointments every 4–8 weeks save 10% — and your dog's spot." },
    ],
    about: (n) => `${n} is the groomer families find once and stay with for a decade. Vaccines verified, handling fear-free, photo updates home at every stage, and nail trims that don't require a wrestling medal. First grooms are short and sweet, doodles leave actual doodles, and the recurring plan means your dog's slot is always waiting.`,
    intro: (n) => `${n} is the cheerful, trustworthy groomer down the street — full grooms, first-puppy visits and photos home at every stage.`,
    team: [
      { name: "Lead Groomer", role: "Doodles & Doubles" },
      { name: "Groomer", role: "Baths & First Grooms" },
      { name: "The Front Desk", role: "Vaccines & Booking" },
    ],
    captions: ["Before and after, floof division", "Puppy's first groom", "The bath, bubbles included", "Nail trim, no drama", "Photo update, mid-groom", "Bandana selection ceremony"],
  },

  /* ── Seafood & Cajun Kitchen ── */
  "seafood-boil-house": {
    taglines: ["Bibs on. Phones down. Sleeves up.", "The mess is the memory.", "Boiled loud or not at all."],
    services: [
      { name: "The House Boil", desc: "Crawfish, shrimp, corn, potatoes, mushrooms and sausage in a bag of our seasoning. Dumped on the table, period.", price: "$28/person" },
      { name: "Build-Your-Boil", desc: "Pick your catch — crawfish, snow crab, shrimp, lobster — pick your heat, we do the rest.", price: "market" },
      { name: "Heat Ladder", desc: "Mild, Medium, Hot, and 'Why' — our house spice levels, in ascending order of regret and glory.", price: "free advice" },
      { name: "Group Trays", desc: "Boil by the foot for the table, the team or the reunion. Twenty-four hour notice.", price: "from $89/tray" },
      { name: "Fried Baskets", desc: "Catfish, shrimp and oysters with fries, hushpuppies and comeback sauce.", price: "from $14" },
      { name: "To-Go Sacks", desc: "Everything by the pound, bagged hot, boiled to order. Call it in on the way.", price: "by the lb" },
    ],
    faqs: [
      { q: "Do you take reservations?", a: "For six or more, yes. Under six it's first come — the turnover's fast and the bar's comfortable." },
      { q: "How spicy is 'Why'?", a: "It's the level we invented because somebody kept asking. You'll know. We'll photograph your face." },
      { q: "Are crawfish in season?", a: "March through July is peak, but our suppliers keep them coming most of the year. Call ahead in winter months." },
      { q: "Can you handle a big group?", a: "Group trays feed eight to ten each, and the back room seats forty. Book it on this page." },
    ],
    specials: [
      { title: "Two-for Tuesday", desc: "Two house boils, one long table, zero leftovers.", price: "$50" },
      { title: "Sack Hour", desc: "To-go sacks at happy-hour pricing, 3–5 PM weekdays." },
    ],
    about: (n) => `${n} is a boil house in the truest sense: paper-covered tables, sacks dumped straight onto the wood, spice levels that escalate from Mild to Why, and a hose out back for the aftermath. Groups get long tables and group trays; regulars get their heat level remembered. Bring people you like. Bring people who don't mind getting their hands loud.`,
    intro: (n) => `${n} dumps it on the table — build-your-boil by the pound, a heat ladder that ends in legend, and group trays for the whole crew.`,
    team: [
      { name: "The Boil Boss", role: "Seasoning & Heat Ladder" },
      { name: "The Fry Line", role: "Baskets & Hushpuppies" },
      { name: "The Long Table", role: "Groups & Trays" },
    ],
    captions: ["Sack day, peak season", "The dump, mid-table", "Heat level: Why", "Group tray, feet long", "Comeback sauce economics", "The hose out back"],
  },

  /* ── Cleaning Services ── */
  "cleaning-bright-side": {
    taglines: ["Come home to the bright side.", "Checklist-guaranteed. Keys you'd trust.", "We clean like we're moving in."],
    services: [
      { name: "Standard Clean", desc: "Kitchens, baths, floors, dust, surfaces and the details most crews skip — per our published checklist.", price: "from $120" },
      { name: "Deep Clean", desc: "Baseboards, inside appliances, grout, vents and the corners your last crew called 'good.'", price: "from $220" },
      { name: "Recurring Plans", desc: "Weekly, biweekly or monthly — same crew, same day, and the rate drops with every visit.", price: "from $95/visit" },
      { name: "Move-In / Move-Out", desc: "Empty-house detail that passes landlord inspection — oven, cabinets, blinds and all.", price: "from $250" },
      { name: "Instant Quote", desc: "Answer five questions on this page, see your price before anyone knocks.", price: "free" },
      { name: "Satisfaction Pass", desc: "Anything missed on the checklist is re-cleaned within 48 hours. No debate, no forms.", price: "guaranteed" },
    ],
    faqs: [
      { q: "How does the instant quote work?", a: "Five questions — size, beds, baths, pets, frequency — and the price appears. It's the same price the invoice uses." },
      { q: "Who's coming into my home?", a: "Background-checked, insured, consistent crews. You'll have the same team and the same day every visit." },
      { q: "What's on the checklist?", a: "Room by room, printed and left on the counter — initialed by your lead. If it's on the list, it's done or it's re-done free." },
      { q: "Do I need to be home?", a: "Most clients aren't. Lockbox, code or neighbor handoff — whatever keeps your day normal." },
    ],
    specials: [
      { title: "First Clean", desc: "New clients take $30 off an initial deep clean." },
      { title: "Recurring Reward", desc: "Biweekly plans drop to $95/visit after the third clean." },
    ],
    about: (n) => `${n} is a residential crew built on the radical idea that you should know the price before you book and see the checklist after we leave. Background-cleaned teams, published rates, a satisfaction re-clean within 48 hours and recurring plans that get cheaper as we learn your home. Your keys are safe — our clients hand them over for years.`,
    intro: (n) => `${n} keeps homes bright on a checklist you can audit — instant quotes up front, consistent crews, and a 48-hour satisfaction pass.`,
    team: [
      { name: "Team One Lead", role: "Recurring Routes" },
      { name: "Deep Clean Crew", role: "First & Move-Out Cleans" },
      { name: "Client Care", role: "Quotes & Scheduling" },
    ],
    captions: ["The checklist, initialed", "Kitchen, before", "Kitchen, after", "The caddy, stocked", "Move-out detail", "Keys, handled with care"],
  },
};

export const VIBE_COPY: Record<string, Partial<IndustryCopy>> = {
  ...VIBE_COPY_BASE,
  ...VIBE_COPY_FILL,
  ...VIBE_COPY_EXPANSION,
  ...VIBE_COPY_EXPANSION2,
  ...VIBE_COPY_EXPANSION3,
  ...VIBE_COPY_EXPANSION4,
  ...VIBE_COPY_EXPANSION5,
};
