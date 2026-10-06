import type { Brief, IndustryCopy, ManualBrief, SiteContent, Theme } from "./types";
import { VIBE_COPY } from "../data/vibeCopy";
import { INDUSTRY_COPY_EXPANSION } from "../data/industryCopyExpansion";
import { INDUSTRY_COPY_EXPANSION2 } from "../data/industryCopyExpansion2";
import { INDUSTRY_COPY_EXPANSION3 } from "../data/industryCopyExpansion3";
import { INDUSTRY_COPY_EXPANSION4 } from "../data/industryCopyExpansion4";
import { INDUSTRY_COPY_EXPANSION5 } from "../data/industryCopyExpansion5";

/* The population engine. In production the builder calls the local
 * model first (server /api/generate). If no model is reachable, this
 * deterministic engine fills the template so the flow never blocks.
 *
 * Copy resolves in two layers: the industry copy below is the base,
 * and a template can override any slice of it per vibe (see
 * src/data/vibeCopy.ts) so expansion directions read like genuinely
 * different businesses rather than color swaps.                      */

/** Industry copy with the template's own vibe overrides merged in. */
function copyFor(theme: Theme): IndustryCopy {
  const base = COPY[theme.industry] ?? GENERIC;
  const override = VIBE_COPY[theme.id];
  return override ? { ...base, ...override } : base;
}

const BASE_COPY: Record<string, IndustryCopy> = {
  Barbershop: {
    taglines: ["Walk in a stranger. Walk out family.", "Sharp lines. Clean fades. No appointments needed.", "The chair you can trust."],
    services: [
      { name: "Classic Cut", desc: "Scissor-and-clipper cut, hot-lather neckline and a style you can recreate at home.", price: "$25" },
      { name: "Skin Fade", desc: "Tight, blended fade finished with a straight razor and cold towel.", price: "$30" },
      { name: "Beard Sculpt", desc: "Line-up, shape and hot-towel finish with beard oil rubbed in.", price: "$18" },
      { name: "Cut + Beard Combo", desc: "The full service. Cut, beard sculpt, hot towel and a drink on us.", price: "$40" },
      { name: "Kids Cut (12 & under)", desc: "Patient, careful cuts for the young ones. Lollipop included.", price: "$20" },
      { name: "The Straight-Razor Shave", desc: "Old-school ritual — hot towels, lather, razor and cold finish.", price: "$35" },
    ],
    faqs: [
      { q: "Do I need an appointment?", a: "Walk-ins are always welcome. If the chairs are busy, grab a number and a cold drink — we move fast." },
      { q: "Do you cut kids' hair?", a: "Yes — ages 12 and under get a discounted cut and a lot of patience." },
      { q: "Cash or card?", a: "Both, plus every major mobile wallet. Tips go straight to your barber." },
      { q: "How late are you open?", a: "We keep evening and Saturday hours for the working folks. Check the hours block below or call ahead." },
    ],
    specials: [
      { title: "Tuesday Fade Special", desc: "Any fade with a beard line-up, Tuesdays only.", price: "$26" },
      { title: "First Chair Discount", desc: "First visit? Mention the website and take $5 off any service." },
      { title: "Father & Son Saturday", desc: "Book back-to-back cuts on Saturday and the second cut is half price." },
    ],
    about: (n) => `${n} is a neighborhood barbershop in the old-school sense: good music, honest conversation and cuts done right the first time. We're privately owned, locally rooted and built on repeat customers — most of the chairs have clients who've followed them for years. Come through once and you'll see why nobody leaves.`,
    intro: (n) => `Clean fades, classic cuts and straight-razor shaves — done right, every time. ${n} keeps the standards high and the chairs busy.`,
    team: [
      { name: "The Owner", role: "Master Barber & Founder" },
      { name: "Chair Two", role: "Fade Specialist" },
      { name: "Chair Three", role: "Beard & Razor Work" },
    ],
    news: [
      { title: "Now booking Saturday morning regulars", excerpt: "Saturday slots fill fast — claim your standing appointment and never wait again." },
      { title: "New hot-towel station installed", excerpt: "Every shave and beard sculpt now ends with our upgraded hot-and-cold towel ritual." },
    ],
    captions: ["Fresh skin fade, hot towel finish", "The chair-side view", "Straight-razor line work", "Saturday morning regulars", "Beard sculpt, week six", "Walk-ins welcome, always"],
  },
  "Restaurant & Diner": {
    taglines: ["Cooked like we mean it.", "Your table's waiting.", "Real food, real early, real good."],
    services: [
      { name: "Breakfast All Day", desc: "Eggs, biscuits, grits and griddle favorites from open to close." },
      { name: "Plate Lunches", desc: "Two sides, cornbread and a drink. On the table in ten minutes." },
      { name: "Sunday Specials", desc: "Slow-cooked family plates that sell out by 1 PM. Come early." },
      { name: "Pies & Desserts", desc: "Baked in-house every morning. Whole pies to-go for the holidays." },
      { name: "Catering & Family Trays", desc: "Feed the crew, the church or the ball team. 24-hour notice." },
      { name: "Coffee That's Actually Hot", desc: "Bottomless cups, free refills, no complaints." },
    ],
    faqs: [
      { q: "Do you take orders to-go?", a: "Call it in and it'll be hot and bagged when you pull up. Big orders appreciate an hour of notice." },
      { q: "Can you feed a crowd?", a: "Family trays and full catering menus — call a day ahead and we'll sort portions together." },
      { q: "Are you open Sundays?", a: "Yes, with the Sunday special menu. It sells out, so come early." },
      { q: "Is there parking?", a: "Plenty, right out front — and the lot is lit for the early shift." },
    ],
    specials: [
      { title: "Early Bird Plate", desc: "Two eggs, meat, grits, biscuit and coffee before 8 AM.", price: "$7.99" },
      { title: "Blue-Plate Wednesday", desc: "A rotating classic with two sides and tea.", price: "$9.99" },
      { title: "Pie of the Week", desc: "Ask your server — whole pies available to-go." },
    ],
    about: (n) => `${n} is a family-owned kitchen that never learned to cut corners. We buy local when we can, bake every morning, and cook the recipes our regulars grew up on. If it's not good enough for our own table, it doesn't leave the pass.`,
    intro: (n) => `Hot plates, bottomless coffee and a welcome that means it. ${n} is the kind of place that remembers your order.`,
    team: [
      { name: "The Family", role: "Owners & Head Cooks" },
      { name: "Front of House", role: "Servers & Hosts" },
      { name: "The Bakery Corner", role: "Pies & Biscuits" },
    ],
    news: [
      { title: "Sunday special menu just dropped", excerpt: "Pot roast, baked chicken and the mac that made us famous — back on the board." },
      { title: "Holiday pie pre-orders open", excerpt: "Pecan, sweet potato and lemon icebox. Reserve whole pies before they're gone." },
    ],
    captions: ["The morning spread", "Sunday special, plated", "Biscuits out the oven", "The counter at 7 AM", "Pie case, fully loaded", "Family tray, ready to go"],
  },
  "Salon & Beauty": {
    taglines: ["Leave looking like the plan.", "Booked, blessed & blow-dried.", "Your best-hair day, on purpose."],
    services: [
      { name: "Cut & Style", desc: "Consultation, precision cut and a finish you can recreate at home.", price: "$55+" },
      { name: "Color & Gloss", desc: "Dimensional color, root melt or gloss with a bond-building treatment.", price: "$95+" },
      { name: "Highlights / Balayage", desc: "Hand-painted or foiled, toned and finished with a style.", price: "$140+" },
      { name: "Blowout Bar", desc: "Wash, blowout and hot-tool finish. In and out in 45 minutes.", price: "$45" },
      { name: "Bridal & Event Updos", desc: "Trial included. We come early, you stay calm.", price: "$120+" },
      { name: "Deep Conditioning Ritual", desc: "Scalp massage, mask and steam for hair that behaves.", price: "$40" },
    ],
    faqs: [
      { q: "How do I book?", a: "Call or text the shop line and we'll match you with the right stylist for your hair and your budget." },
      { q: "Do you take walk-ins?", a: "When a chair is open, yes — but appointments always come first." },
      { q: "What products do you use?", a: "Professional lines only, and we'll tell you honestly what your hair needs (and doesn't)." },
      { q: "What's your cancellation policy?", a: "Life happens — we just ask for 24 hours' notice so another guest can take the chair." },
    ],
    specials: [
      { title: "New Guest Offer", desc: "First visit? $15 off any cut & style service." },
      { title: "Tuesday Blowout Bar", desc: "Wash + blowout, Tuesdays only.", price: "$35" },
      { title: "Bridal Party Package", desc: "Trial plus day-of styling for parties of four or more — ask for the quote." },
    ],
    about: (n) => `${n} is a small, deliberate salon: a handful of chairs, stylists who keep educating, and a booking book that stays full because the work speaks. We don't rush hair, and we don't upsell — we just do the version of you that gets photographed.`,
    intro: (n) => `Precision cuts, dimensional color and blowouts that survive the week. ${n} books up for a reason.`,
    team: [
      { name: "Lead Stylist", role: "Owner & Color Specialist" },
      { name: "Second Chair", role: "Balayage & Texture" },
      { name: "The Blowout Bar", role: "Styles & Events" },
    ],
    news: [
      { title: "Booking opened for holiday season", excerpt: "December chairs go fast — grab your color appointment now." },
      { title: "New bond-building treatments in", excerpt: "Ask about adding the repair ritual to any color service." },
    ],
    captions: ["Fresh balayage, toned & styled", "The chair-side consult", "Gloss day shine", "Bridal trial, final look", "Blowout bar in full swing", "Color correction, week one"],
  },
  "Contractors & Trades": {
    taglines: ["Done right. On time. In writing.", "The crew your neighbors recommend.", "Licensed, insured, and proud of it."],
    services: [
      { name: "Free On-Site Estimate", desc: "We walk the job, measure twice and put a straight number in your hand." },
      { name: "Full Replacements", desc: "Tear-off to final walkthrough, with the site cleaner than we found it." },
      { name: "Repairs & Leak Calls", desc: "Fast response for the stuff that can't wait until next month." },
      { name: "Maintenance Plans", desc: "Seasonal checkups that catch small problems before they're invoices." },
      { name: "Insurance & Storm Work", desc: "We document everything and meet your adjuster on-site." },
      { name: "Financing Available", desc: "Approved credit can start with $0 down. Ask for the details." },
    ],
    faqs: [
      { q: "Are you licensed and insured?", a: "Fully — and we'll hand you the paperwork before you sign anything. Verify us, we insist." },
      { q: "Do you give written estimates?", a: "Always. The number we quote is the number in writing, with the scope attached." },
      { q: "How fast can you start?", a: "Repairs often same-week. Larger projects get a start date in the contract — and we keep it." },
      { q: "Do you clean up after the job?", a: "Magnets in the grass, brooms in the garage. You shouldn't be able to tell we were there — except for the work." },
    ],
    specials: [
      { title: "Off-Season Rate", desc: "Book your project in the slow months and lock this year's pricing." },
      { title: "Neighbor Discount", desc: "Two homes on one street, one crew mobilization — both save." },
      { title: "Free Storm Inspection", desc: "We'll climb, photograph and document for your insurance file at no charge." },
    ],
    about: (n) => `${n} is a privately owned, local crew — not a franchise, not a storm-chaser with a PO box. We've built this company on referrals, which means every job site is an advertisement. Licensed, insured, and accountable to a phone number that answers.`,
    intro: (n) => `Straight quotes, clean job sites and work that passes inspection the first time. ${n} shows up when we say we will.`,
    team: [
      { name: "The Owner", role: "Licensed Contractor" },
      { name: "Field Crew", role: "Installation & Repair" },
      { name: "Office", role: "Scheduling & Paperwork" },
    ],
    news: [
      { title: "Now booking next season's projects", excerpt: "Early bookings lock current pricing and first pick of start dates." },
      { title: "Storm season prep checklist published", excerpt: "Five photos to take of your property now that save headaches later." },
    ],
    captions: ["Tear-off day, crew on site", "Final walkthrough, clean site", "The before shot", "The after shot", "Materials staged, morning start", "Passed inspection, first visit"],
  },
  "Auto Detail": {
    taglines: ["Showroom shine, driveway prices.", "Your paint, protected.", "Driven daily. Detailed like a show car."],
    services: [
      { name: "Express Wash & Shine", desc: "Hand wash, wheels, windows and a spray sealant.", price: "$45" },
      { name: "Full Interior Detail", desc: "Steam, extraction, leather condition — the kids' mistakes disappear.", price: "$150" },
      { name: "Paint Correction", desc: "Multi-stage polish that pulls the swirl out and puts the gloss back.", price: "$350+" },
      { name: "Ceramic Coating", desc: "Years of protection, washes that take ten minutes.", price: "$600+" },
      { name: "Headlight Restoration", desc: "Clear lenses, better nights, ten years younger.", price: "$80" },
      { name: "Engine Bay Detail", desc: "Degrease, dress and photograph-worthy.", price: "$90" },
    ],
    faqs: [
      { q: "How long does a detail take?", a: "Express is about an hour. Full details run half a day; corrections and coatings can take a full day. Worth it." },
      { q: "Do you come to me?", a: "Mobile service is available for washes and interior details — we need water and power access." },
      { q: "Is ceramic coating worth it?", a: "If you wash your own car, you'll feel the difference the first rinse. We'll show you test panels before you decide." },
      { q: "Do you work on weekends?", a: "Saturdays, yes. Sundays the shop rests — the cars understand." },
    ],
    specials: [
      { title: "First-Time Detail", desc: "10% off any full interior or exterior package, first visit." },
      { title: "Fleet & Dealer Rates", desc: "Multiple vehicles? Ask about standing weekly rates." },
      { title: "Coating Season Special", desc: "Book a ceramic coating this month, headlight restoration included." },
    ],
    about: (n) => `${n} started with one bay, one polisher and an obsession with paint. Now we're the shop other detailers send their own trucks to. Privately owned, appointment-based, and serious about the metal.`,
    intro: (n) => `Correction, coating and details that hold up past the parking lot. ${n} treats daily drivers like show cars.`,
    team: [
      { name: "Lead Detailer", role: "Owner & Paint Correction" },
      { name: "Interior Crew", role: "Steam & Extraction" },
      { name: "Coating Bay", role: "Ceramic & PPF Prep" },
    ],
    news: [
      { title: "Coating bay upgraded", excerpt: "New infrared cure lamps cut coating cure time in half." },
      { title: "Fleet slots open for next month", excerpt: "Dealerships and delivery fleets — two weekly slots just opened." },
    ],
    captions: ["Paint correction, stage two", "Ceramic coating, curing", "Interior, steam-extracted", "The gloss shot", "Headlights before", "Headlights after"],
  },
  "Dental & Medical": {
    taglines: ["Dentistry that listens first.", "Gentle care, modern tools, honest plans.", "New patients welcome — nervous patients especially."],
    services: [
      { name: "Cleanings & Exams", desc: "Thorough hygiene visits with digital x-rays and straight answers." },
      { name: "Fillings & Restorations", desc: "Tooth-colored, conservative, and built to last." },
      { name: "Crowns & Bridges", desc: "Same-visit digital impressions where possible — no goopy molds." },
      { name: "Whitening", desc: "In-office brightening with take-home trays to keep it." },
      { name: "Emergency Visits", desc: "Chipped, cracked or keeping you up at night? Call first thing." },
      { name: "Kids' Dentistry", desc: "Patient first visits that make the next ten years easier." },
    ],
    faqs: [
      { q: "Are you accepting new patients?", a: "Yes — call the front desk and we'll find you a slot this week in most cases." },
      { q: "Do you take my insurance?", a: "We work with most PPO plans and will verify your benefits before treatment, in writing." },
      { q: "What if I don't have insurance?", a: "Our in-house membership covers cleanings and x-rays for a flat monthly rate, plus discounts on treatment." },
      { q: "I'm nervous about the dentist.", a: "You're in the majority, and we're good at it. Tell us — we go at your pace." },
    ],
    specials: [
      { title: "New Patient Special", desc: "Exam, x-rays and cleaning for new patients without insurance.", price: "$89" },
      { title: "In-House Membership", desc: "Flat monthly rate covering two cleanings a year plus discounts." },
      { title: "Whitening Take-Home Kit", desc: "Professional trays and gel, custom-fit.", price: "$199" },
    ],
    about: (n) => `${n} is a privately owned practice — no corporate quota machine. We explain everything before we do anything, we respect your time and your budget, and we treat the families of this community the way we treat our own.`,
    intro: (n) => `Modern, gentle dentistry with straight answers and no surprise bills. ${n} is accepting new patients now.`,
    team: [
      { name: "Your Doctor", role: "Dentist & Practice Owner" },
      { name: "Hygiene Team", role: "Cleanings & Prevention" },
      { name: "Front Desk", role: "Scheduling & Benefits" },
    ],
    news: [
      { title: "Extended evening hours added", excerpt: "Two late nights a month for the nine-to-five crowd — book ahead." },
      { title: "New patient openings this month", excerpt: "Exam, x-rays and cleaning special for patients without insurance." },
    ],
    captions: ["The welcome desk", "Modern operatories", "Digital x-ray, low dose", "Kids' corner", "The hygiene team", "Smile check, six months later"],
  },
  "Law Office": {
    taglines: ["Counsel you can call directly.", "Steady hands for hard seasons.", "Your case, your call, our counsel."],
    services: [
      { name: "Free Initial Consultation", desc: "Thirty minutes, straight answers, no obligation." },
      { name: "Family Law", desc: "Custody, support and divorce handled with discretion and spine." },
      { name: "Wills & Estates", desc: "Protect the people you love with documents that actually hold." },
      { name: "Business & Contracts", desc: "Formation, agreements and disputes for local businesses." },
      { name: "Real Estate Closings", desc: "Clear titles, clean paperwork, on-time closings." },
      { name: "Injury & Claims", desc: "We evaluate honestly — including telling you when you don't need a lawyer." },
    ],
    faqs: [
      { q: "How much does a consultation cost?", a: "The first one is free. After that, fees are discussed and agreed in writing before work begins." },
      { q: "Will I work directly with the attorney?", a: "Yes. You hire a lawyer, not a call tree. Your calls are returned the same business day." },
      { q: "Do you handle cases outside the area?", a: "Often, yes — ask about your situation in the consultation." },
      { q: "What should I bring to the first meeting?", a: "Any papers you've received, a written timeline, and your questions. All of them." },
    ],
    specials: [
      { title: "Estate Planning Flat Fee", desc: "Will, powers of attorney and living will as a bundled flat fee — ask for the current rate." },
      { title: "Small Business Formation", desc: "Entity, operating agreement and first-year registered agent, bundled." },
    ],
    about: (n) => `${n} is a local, independently owned practice. We believe good counsel is plain-spoken, fees should never be a surprise, and every client deserves their lawyer's direct line. That's how we've practiced for years, and how we'll keep practicing.`,
    intro: (n) => `Plain-spoken counsel and steady representation from a firm that answers its own phone. ${n} — consultations are free.`,
    team: [
      { name: "Managing Attorney", role: "Founder" },
      { name: "Associate Counsel", role: "Family & Estates" },
      { name: "Paralegal Team", role: "Filings & Closings" },
    ],
    news: [
      { title: "Estate planning workshops this fall", excerpt: "Free community sessions on wills and powers of attorney — seats are limited." },
      { title: "Now scheduling evening consultations", excerpt: "Twice a month we hold evening slots for working clients." },
    ],
    captions: ["The conference room", "Signed, sealed, delivered", "The library wall", "Consultation, first meeting", "Courthouse steps", "Closing day"],
  },
  "Gym & Fitness": {
    taglines: ["Show up. We'll handle the rest.", "No mirrors-and-ego. Just work.", "Strong is a decision."],
    services: [
      { name: "All-Access Membership", desc: "Open gym, all equipment, all hours that matter.", price: "$45/mo" },
      { name: "Coached Classes", desc: "Small-group sessions programmed in blocks — no guesswork.", price: "$120/mo" },
      { name: "1-on-1 Coaching", desc: "Personal programming, nutrition targets and accountability.", price: "$60/session" },
      { name: "On-Ramp Foundations", desc: "Four sessions that teach you every movement before you join a class." },
      { name: "Open Gym Day Pass", desc: "In town for a week? Come sweat with us.", price: "$15" },
      { name: "6 AM Club", desc: "The early crew. Coffee after, accountability always." },
    ],
    faqs: [
      { q: "I've never trained before. Is this for me?", a: "Especially for you. Everyone starts with foundations and every workout scales." },
      { q: "Are there contracts?", a: "Month to month. We keep members with results, not paperwork." },
      { q: "Do you have childcare or family rates?", a: "Ask about the family plan — two adults in one household get the second membership discounted." },
      { q: "Can I try before joining?", a: "First class is free. Bring shoes and water; we've got the rest." },
    ],
    specials: [
      { title: "First Class Free", desc: "Any coached class, no strings. Feel the floor before you decide." },
      { title: "Bring a Friend Month", desc: "Current members: your friend's first month is free when they join." },
      { title: "No-Enrollment-Fee Window", desc: "Join this month and the startup fee is waived." },
    ],
    about: (n) => `${n} is a locally owned gym built by coaches who got tired of watching people quit confusing programs. We keep classes small, coaching real and the culture honest. Nobody films themselves in your way. Everybody spots you.`,
    intro: (n) => `Coached classes, real programming and a floor culture that shows up for each other. ${n} — first class free.`,
    team: [
      { name: "Head Coach", role: "Owner & Programming" },
      { name: "Coaching Staff", role: "Classes & Foundations" },
      { name: "The 6 AM Crew", role: "Unofficial Morale Officers" },
    ],
    news: [
      { title: "New block programming starts Monday", excerpt: "Eight weeks, one goal: a stronger baseline. On-ramp intake open now." },
      { title: "Saturday team WODs are back", excerpt: "Partners assigned at the whiteboard. Losers buy coffee." },
    ],
    captions: ["The floor at 6 AM", "Whiteboard day", "New PR, whole gym cheered", "Foundations class, week one", "The barbell corner", "Saturday team workout"],
  },
  "Bakery & Café": {
    taglines: ["Out of the oven at 6 AM.", "Butter is a food group.", "Mornings, handled."],
    services: [
      { name: "Morning Case", desc: "Croissants, kolaches, cinnamon knots and the loaf that sells out by nine." },
      { name: "Espresso & Drip", desc: "Local roaster, honest pours, bottomless for regulars." },
      { name: "Custom Cakes", desc: "Birthdays, weddings and apologies. 72-hour notice, designs that deliver." },
      { name: "Sourdough Loaves", desc: "Naturally leavened, baked dark, gone by noon." },
      { name: "Catering Trays", desc: "Office mornings, church hours, shower spreads." },
      { name: "Saturday Cinnamon Roll", desc: "The one people set alarms for." },
    ],
    faqs: [
      { q: "What time do you open?", a: "Early. The case is full at open and the sourdough lands mid-morning." },
      { q: "Can you save me something?", a: "Call ahead and we'll hold what we can. The cinnamon rolls go first — you've been warned." },
      { q: "Do you do custom cakes?", a: "Yes — send the idea and the date, we'll quote it straight and bake it proud." },
      { q: "Gluten-free or vegan options?", a: "A rotating few, always labeled. Ask the counter what's on today." },
    ],
    specials: [
      { title: "Early Bird Combo", desc: "Drip coffee + any morning pastry before 7:30 AM.", price: "$6" },
      { title: "Dozen Day", desc: "A dozen of any one pastry, one day a week — ask which." },
      { title: "Cake Tasting Box", desc: "Four flavors for wedding planners.", price: "$18" },
    ],
    about: (n) => `${n} is a small family bakery with flour on the floor and a line out the door on Saturdays. Everything is mixed before sunrise and baked through the morning — when it's gone, it's gone, and that's the point.`,
    intro: (n) => `Naturally leavened bread, laminated mornings and coffee that respects you. ${n} bakes at dawn, daily.`,
    team: [
      { name: "The Bakers", role: "Ovens & Lamination" },
      { name: "The Counter", role: "Coffee & Regulars" },
      { name: "The Cake Bench", role: "Custom Orders" },
    ],
    news: [
      { title: "Holiday pre-order book is open", excerpt: "Whole pies, stollen and the famous cinnamon knots — reserve now." },
      { title: "New roaster partnership", excerpt: "Our espresso now pulls from a roaster twenty minutes down the road." },
    ],
    captions: ["The case at 6:05 AM", "Lamination day", "Sourdough, baked dark", "Cake bench, final piping", "The Saturday line", "Coffee, honest pour"],
  },
  "Lawn & Landscaping": {
    taglines: ["The yard the neighborhood notices.", "Mowed, edged, mulched, done.", "Curb appeal, on a schedule."],
    services: [
      { name: "Weekly Mowing", desc: "Mow, edge and blow-off on a standing schedule. Stripes on request." },
      { name: "Seasonal Cleanups", desc: "Spring and fall — beds, leaves, pruning and haul-away." },
      { name: "Mulch & Bed Refresh", desc: "Clean edges, fresh mulch, weed pre-treat. The whole transformation." },
      { name: "Shrub & Hedge Pruning", desc: "Shaped by hand, not by haste." },
      { name: "Sod & Seeding", desc: "Patch repair to full installs, with a watering plan in writing." },
      { name: "Tree & Brush Clearing", desc: "Small trees, big brush, clean haul-away." },
    ],
    faqs: [
      { q: "Do I need to be home?", a: "No — most customers aren't. We text before and after with photos." },
      { q: "How does billing work?", a: "Monthly, card on file, no contracts. Skip a week, skip the charge." },
      { q: "Can you match a competitor's quote?", a: "Bring it over. We'll beat it or tell you honestly why we won't." },
      { q: "What about rain delays?", a: "We make them up within 48 hours — the schedule flexes, the standard doesn't." },
    ],
    specials: [
      { title: "First Mow Special", desc: "New customers: first cut at a flat intro rate — see the work first." },
      { title: "Mulch Month", desc: "Book a bed refresh this month, edging included." },
      { title: "Neighbor Bundle", desc: "Three or more homes on one street share a mobilization discount." },
    ],
    about: (n) => `${n} is a local crew that treats every yard like a billboard for the next one. We show up on schedule, stripe the grass, edge the walks and leave the driveway cleaner than the lawn. Privately owned and proud of it.`,
    intro: (n) => `Standing mow schedules, bed refreshes and cleanups that actually happen when promised. ${n} keeps the block looking right.`,
    team: [
      { name: "Crew Lead", role: "Owner & Quality Checks" },
      { name: "Mow Crew", role: "Weekly Routes" },
      { name: "Bed & Mulch Team", role: "Transformations" },
    ],
    news: [
      { title: "Fall cleanup slots open now", excerpt: "Leaves wait for no one — reserve your cleanup window early." },
      { title: "New trailer, faster routes", excerpt: "We added equipment and cut response times across the route." },
    ],
    captions: ["Fresh stripes, Tuesday route", "Mulch day transformation", "The before", "The after", "Edges you could eat off of", "Fall cleanup, hauled away"],
  },
  "Church & Ministry": {
    taglines: ["Come as you are. Leave better.", "A church that knows your name.", " Sundays are better together."],
    services: [
      { name: "Sunday Worship", desc: "Two services, real music, and a welcome that means it." },
      { name: "Kids & Youth", desc: "Safe, fun, Bible-taught environments from nursery to students." },
      { name: "Midweek Service", desc: "Teaching, prayer and family night midweek." },
      { name: "Small Groups", desc: "Tables, not audiences — find your people during the week." },
      { name: "Community Outreach", desc: "Food pantry, school supplies and the helping-hand fund." },
      { name: "Baptisms & Membership", desc: "Next steps class every quarter — we'd love to meet you." },
    ],
    faqs: [
      { q: "What should I wear?", a: "Anything from Sunday best to jeans — nobody checks, everybody welcomes." },
      { q: "Is there something for my kids?", a: "Nursery through students, all checked-in, all safe, all fun. Arrive ten minutes early your first visit." },
      { q: "How long is service?", a: "About 75 minutes, and coffee is ready before and after." },
      { q: "I'm new to the area — where do I start?", a: "Start at the welcome desk. One conversation and you'll know where to plug in." },
    ],
    specials: [
      { title: "First Sunday?", desc: "Stop by the welcome desk — there's a small gift and a lot of helpful answers." },
      { title: "Volunteer Sunday", desc: "Once a month we serve the town together. Join the crew." },
    ],
    about: (n) => `${n} is a local church that has walked with this community for generations. We preach hope, practice hospitality and show up for our town on Tuesdays as much as Sundays. However you arrive, you're welcome here.`,
    intro: (n) => `Worship, family and a community that shows up for this town. ${n} — come as you are.`,
    team: [
      { name: "Lead Pastor", role: "Preaching & Vision" },
      { name: "Worship Team", role: "Music & Production" },
      { name: "Kids & Students", role: "Next Generation" },
    ],
    news: [
      { title: "Fall festival announced", excerpt: "Trunk-or-treat, food and games for the whole town — invite everybody." },
      { title: "Food pantry hours extended", excerpt: "Now open two mornings a week for neighbors in need." },
    ],
    captions: ["Sunday morning, doors open", "The worship team", "Kids' wing, first day", "Coffee hour on the lawn", "Baptism Sunday", "Community serve day"],
  },
  "Boutique & Retail": {
    taglines: ["The good stuff, close to home.", "Curated, not crowded.", "Shop local, look expensive."],
    services: [
      { name: "New Drops Weekly", desc: "Fresh arrivals every week — follow along so you don't miss your size." },
      { name: "Personal Styling", desc: "Book a free 30-minute styling session, in store or by video." },
      { name: "Gift Curation", desc: "Tell us the person and the budget; we'll build the box." },
      { name: "Holds & Layaway", desc: "48-hour holds and easy two-payment layaway on full-price items." },
      { name: "Local Makers Shelf", desc: "A rotating shelf of makers from right here in the area." },
      { name: "After-Hours Shopping", desc: "Private parties for birthdays, teams and brides — ask about the perk." },
    ],
    faqs: [
      { q: "When do new items arrive?", a: "Weekly. We post drops the moment they're steamed and tagged." },
      { q: "What's your return policy?", a: "Full-price items with tags, 14 days, store credit or exchange. Final sale is marked clearly." },
      { q: "Can you order my size?", a: "Often, yes — if a vendor carries it, we'll chase it down for you." },
      { q: "Do you ship?", a: "We ship anywhere in the U.S. — message us the item and we'll invoice you a flat rate." },
    ],
    specials: [
      { title: "First-Visit Perk", desc: "Join the list at the counter and take 10% off today's bag." },
      { title: "Birthday Bag", desc: "Your birthday month, a gift waits at the register." },
      { title: "After-Hours Party", desc: "Book the store for your crew — sips, music and a private discount." },
    ],
    about: (n) => `${n} is an independently owned boutique with a point of view. We buy what we'd wear, stock what we'd gift, and know our customers by name. Shopping local should feel like a treat, not a chore.`,
    intro: (n) => `Weekly drops, honest styling help and a rack curated with taste. ${n} is your local secret.`,
    team: [
      { name: "The Owner", role: "Buyer & Curator" },
      { name: "Floor Team", role: "Styling & Gift Wrapping" },
      { name: "The Makers Shelf", role: "Local Artists" },
    ],
    news: [
      { title: "Fall drop lands this week", excerpt: "Sweaters, denim and the candles that sell out — first come, first served." },
      { title: "Holiday gift guides are here", excerpt: "Three budgets, zero stress. Ask the counter for the printed guide." },
    ],
    captions: ["This week's drop", "The makers shelf", "Styled three ways", "Gift bar, wrapped", "New denim wall", "After-hours party night"],
  },
  "Auto Repair": {
    taglines: ["Fixed right. Priced straight.", "We show you the part before we quote it.", "The shop that tells you the truth."],
    services: [
      { name: "Diagnostics & Check-Engine", desc: "We read the codes, verify by hand, and explain it in plain words before a wrench turns.", price: "$45" },
      { name: "Brakes", desc: "Pads, rotors and calipers — brands you've heard of, bedded in right.", price: "from $129" },
      { name: "Oil Change & Maintenance", desc: "Full-synthetic options, filters, fluids topped and a 21-point look-over.", price: "from $49" },
      { name: "Tires & Alignment", desc: "Mount, balance, rotate and a laser alignment that drives straight.", price: "from $89" },
      { name: "A/C & Heating", desc: "Cold air by Friday. Leak-tested, recharged, and blowing hard.", price: "quote" },
      { name: "Transmission & Major Repair", desc: "The big jobs, done in-house with a written warranty you can hold.", price: "quote" },
    ],
    faqs: [
      { q: "Can you give me a straight answer on what's wrong?", a: "That's the whole business model. We show you the part, explain the fix, and you decide." },
      { q: "Do I need an appointment?", a: "Drop-ins work for most services. Bigger jobs book out a few days — call and we'll slot you." },
      { q: "Do you warranty the work?", a: "Yes — parts and labor, in writing, honored without a fight." },
      { q: "Can I wait while you work?", a: "Most services, yes. Coffee's on, the waiting room's clean, and we'll text photo updates." },
    ],
    specials: [
      { title: "Free Brake Inspection", desc: "We'll pull the wheels, measure everything, and show you the numbers." },
      { title: "Oil Change + Tire Rotation", desc: "Full-synthetic change with rotation and the 21-point check.", price: "$69" },
      { title: "Referral Reward", desc: "Send a neighbor — you both get $20 off the next visit." },
    ],
    about: (n) => `${n} is a locally owned repair shop where the owner's name is on the invoice and the warranty. No commission games, no mystery fees — just diagnosis, honest options and work that passes inspection the first time.`,
    intro: (n) => `Honest diagnostics, straight quotes and repairs that hold. ${n} treats your daily driver like the shop truck.`,
    team: [
      { name: "Lead Technician", role: "Owner & Diagnostics" },
      { name: "Service Writer", role: "Quotes & Updates" },
      { name: "The Bay Crew", role: "Maintenance & Tires" },
    ],
    news: [
      { title: "Free brake-check month is here", excerpt: "Pull in any weekday — we'll measure everything and show you the numbers, free." },
      { title: "Now offering Saturday drop-offs", excerpt: "Leave the keys Friday, pick up a fixed car Monday. The night box is by the door." },
    ],
    captions: ["On the lift, mid-diagnosis", "The old part, in your hand", "Brake job, torqued to spec", "Alignment rack, laser-straight", "The bay at 7 AM", "Passed inspection, first visit"],
  },
  "Meat Market & Butchery": {
    taglines: ["Cut thick. Wrapped white.", "Fresh, never frozen — cut while you watch.", "The case is full by 8 AM."],
    services: [
      { name: "Fresh Cuts Daily", desc: "Ribeyes, T-bones, roasts and round — cut this morning, never frozen." },
      { name: "Smoked Sausage & Boudin", desc: "Our own recipe, stuffed and smoked in-house. By the link or the party tray." },
      { name: "Specialty & Seasoned Meats", desc: "Stuffed chickens, deboned roasters, marinated fajitas — ready for the pit." },
      { name: "Bulk & Freezer Orders", desc: "Quarters, halves and whole cases, cut and wrapped to your spec.", price: "call for price" },
      { name: "Party Trays & Cracklins", desc: "Hot cracklins on the weekends. Trays for the ball game, the boucherie, the wedding." },
      { name: "Custom Cutting", desc: "Bring your deer or hog — we'll process it clean, label it clear, and freeze it right.", price: "in season" },
    ],
    faqs: [
      { q: "Is the meat really fresh, not frozen?", a: "Cut in-store every morning. What's in the case today was a side yesterday." },
      { q: "Can you cut it the way I like?", a: "Thick, thin, butterflied, cubed — tell the counter and watch it happen." },
      { q: "Do you take large or party orders?", a: "Yes — call a day ahead for trays, sacks of cracklins, or whole-case pricing." },
      { q: "Do you process deer?", a: "In season, yes. Clean, labeled, and frozen flat so it stacks." },
    ],
    specials: [
      { title: "Weekend Cracklin Batch", desc: "Hot out the pot Saturday mornings till it's gone." },
      { title: "Family Pack Friday", desc: "A week's worth of cuts bundled at one flat price.", price: "$49" },
      { title: "Boudin by the Party Tray", desc: "Feeds the whole tailgate.", price: "$35" },
    ],
    about: (n) => `${n} is a family-run meat market that still believes in the white paper wrap. We cut fresh every morning, smoke our own sausage, and know most customers by name and usual order. If it isn't good enough for our own pit, it doesn't go in the case.`,
    intro: (n) => `Fresh-cut beef and pork, house-smoked sausage, and boudin worth driving for. ${n} cuts it like family eats it.`,
    team: [
      { name: "Head Butcher", role: "Owner & Head Cutter" },
      { name: "The Counter", role: "Cutting & Wrapping" },
      { name: "Smokehouse", role: "Sausage & Boudin" },
    ],
    news: [
      { title: "Deer processing opens this season", excerpt: "Tags in hand? Bring the whole animal — we'll handle the rest, labeled and frozen flat." },
      { title: "New smokehouse batch every Friday", excerpt: "Fresh sausage and tasso hit the case Friday mornings. It does not last the weekend." },
    ],
    captions: ["The case at 8 AM", "Cut while you watch", "House sausage, fresh-linked", "Saturday cracklin pot", "Wrapped white, tied tight", "The pit master's pick"],
  },
  "Tattoo & Piercing": {
    taglines: ["Booked. Inked. No regrets.", "Good tattoos aren't cheap. Cheap tattoos aren't good.", "Your skin deserves the steady hand."],
    services: [
      { name: "Custom Tattoo Work", desc: "Your idea, our drawing board. Consult first, ink when it's right.", price: "quote" },
      { name: "Flash & Walk-Ins", desc: "The wall is full. Small pieces, fair prices, same-day when the books allow.", price: "from $80" },
      { name: "Cover-Ups & Reworks", desc: "Old ink, old decisions. We'll design over it or breathe life back into it.", price: "quote" },
      { name: "Fine-Line & Blackwork", desc: "Delicate lines, bold blacks, healed photos to prove it." },
      { name: "Piercings", desc: "Single-use needles, implant-grade jewelry, aftercare explained twice.", price: "from $40" },
      { name: "Jewelry Upgrades", desc: "Titanium and gold ends that make the old stud look tired.", price: "from $25" },
    ],
    faqs: [
      { q: "How do I book?", a: "Message the shop with your idea, size, and placement. We'll quote it straight and set the consult." },
      { q: "Do you take walk-ins?", a: "For flash and small pieces when an artist is open — booked clients come first." },
      { q: "Is it clean?", a: "Hospital habits: single-use everything, sealed in front of you, aftercare in writing." },
      { q: "What's the age rule?", a: "18+ with ID for tattoos, no exceptions. Piercings vary — minors need a parent and papers." },
    ],
    specials: [
      { title: "Flash Friday", desc: "Pick off the wall, discounted, first come first served." },
      { title: "Referral Ink", desc: "Bring a friend who books — you both get aftercare kits free." },
      { title: "Healed Photo Discount", desc: "$20 off your next piece when you send healed photos we can show." },
    ],
    about: (n) => `${n} is an artist-owned shop built on steady hands and honest quotes. We draw custom, we price before the needle, and we turn down work we can't do well. The books stay full because the healed work speaks.`,
    intro: (n) => `Custom tattoos, clean piercings and healed work we're proud to photograph. ${n} books up for a reason.`,
    team: [
      { name: "The Owner", role: "Founder & Resident Artist" },
      { name: "Second Chair", role: "Fine-Line & Blackwork" },
      { name: "The Piercer", role: "Piercings & Jewelry" },
    ],
    news: [
      { title: "Guest artist weekend announced", excerpt: "A friend of the shop takes the third chair for one weekend only — books open Monday." },
      { title: "New flash wall just dropped", excerpt: "Forty new designs, priced to move. Walk-ins welcome while the wall is fresh." },
    ],
    captions: ["Fresh linework, day one", "The flash wall", "Healed six months later", "Cover-up, before and after", "Piercing station, sterile setup", "Consult day sketches"],
  },
  "Pet Care & Grooming": {
    taglines: ["They'll drag you back here.", "Bath day, minus the drama.", "Treated like ours. Returned fluffy."],
    services: [
      { name: "Full Groom", desc: "Bath, cut, nails, ears — breed-standard or teddy-bear, your call.", price: "from $55" },
      { name: "Bath & Brush", desc: "The in-between refresh: bath, blowout, nails and a bow if they'll allow it.", price: "from $35" },
      { name: "De-Shedding Treatment", desc: "Undercoat out, vacuum mercy in. Your couch says thanks.", price: "from $45" },
      { name: "Nail Trims & Touch-Ups", desc: "Walk in, ten minutes, out the door.", price: "$15" },
      { name: "Boarding", desc: "Climate-controlled suites, potty breaks on schedule, photo updates daily.", price: "$40/night" },
      { name: "Daycare Days", desc: "Supervised play groups by size and temperament. Pickup: one tired dog.", price: "$25/day" },
    ],
    faqs: [
      { q: "How long does a groom take?", a: "Two to three hours for most dogs. We text you the moment they're on the finishing table." },
      { q: "Do you take anxious or senior pets?", a: "All the time. Tell us their quirks — we go slow, take breaks, and never rush a nervous pet." },
      { q: "What shots do boarders need?", a: "Rabies, distemper, and bordetella, current on paper. No exceptions — it protects every guest." },
      { q: "Can I tour before boarding?", a: "Please do. Come see the suites and meet the hands your pet will know." },
    ],
    specials: [
      { title: "First Groom Discount", desc: "New clients: $10 off the first full groom." },
      { title: "Boarding Bundle", desc: "Book five nights, the bath before pickup is on us." },
      { title: "Puppy's First Visit", desc: "Under six months? A gentle intro groom at half price." },
    ],
    about: (n) => `${n} is a locally owned pet care shop run by people who chose animals over office jobs. Small caseloads, honest handling, and photo updates that make your day. Your pet isn't a number here — they're the reason the door's open.`,
    intro: (n) => `Grooming, boarding and daycare from people who love the hard cases. ${n} sends your pet home happy and your phone full of photos.`,
    team: [
      { name: "Lead Groomer", role: "Owner & Styling" },
      { name: "Bath Crew", role: "Baths & Brush-Outs" },
      { name: "Boarding Team", role: "Nights & Play Groups" },
    ],
    news: [
      { title: "Holiday boarding books early", excerpt: "Thanksgiving and Christmas suites go first — reserve now, send shot records later." },
      { title: "New self-wash station open", excerpt: "You wash, we clean up. Warm water, good dryers, treats at the counter." },
    ],
    captions: ["Fresh cut, fresh attitude", "Bath day bliss", "Boarding suite tour", "Daycare play group", "Nail trim, ten minutes", "Pickup: one tired pup"],
  },
  "Seafood & Cajun Kitchen": {
    taglines: ["Boiled right. Seasoned louder.", "From the boat to the pot.", "If the line's long, it's worth it."],
    services: [
      { name: "Hot Boiled Seafood", desc: "Crawfish, shrimp and crabs by the pound, boiled to order with corn and potatoes.", price: "market" },
      { name: "Live & Fresh Sacks", desc: "Live crawfish by the sack, fresh shrimp by the pound. Call for today's boat price.", price: "market" },
      { name: "Fried Baskets", desc: "Catfish, shrimp and oyster baskets with fries that stay crispy.", price: "from $11" },
      { name: "Gumbo & Étouffée", desc: "Dark-roux gumbo and crawfish étouffée, made the slow way every morning." },
      { name: "Plate Lunches", desc: "Cajun plates with two sides. On the table in ten minutes.", price: "from $10" },
      { name: "Boil Catering", desc: "Graduations, weddings, tailgates — we bring the pots and the propane.", price: "quote" },
    ],
    faqs: [
      { q: "Is the seafood local?", a: "When the boats run, yes — and we'll tell you straight where today's catch came from." },
      { q: "How spicy is the boil?", a: "Louisiana medium by default. Say the word for mild or extra — we season to your table." },
      { q: "Can you handle a party?", a: "From a 30-pound sack to a full catered boil — call ahead and we'll size it with you." },
      { q: "Do you sell live crawfish to-go?", a: "In season, by the sack. Bring the ice chest; we'll load it." },
    ],
    specials: [
      { title: "Boil Night Special", desc: "Three pounds with corn and potatoes, one flat price.", price: "$24" },
      { title: "Sack Price Sundays", desc: "Live sacks at the week's lowest price — first come." },
      { title: "Fish Fry Friday", desc: "Catfish baskets all day Friday.", price: "$9.99" },
    ],
    about: (n) => `${n} is a family-run seafood spot built on boat prices and boil pots. We buy from boats we know, season like we mean it, and serve it the way our families eat it. When it's gone, it's gone — that's how fresh works.`,
    intro: (n) => `Hot boils, fresh sacks and Cajun plates from a kitchen that never learned shortcuts. ${n} is where the town eats seafood.`,
    team: [
      { name: "The Boil Master", role: "Owner & Head Cook" },
      { name: "The Counter", role: "Orders & Regulars" },
      { name: "The Dock", role: "Fresh & Live Sales" },
    ],
    news: [
      { title: "Crawfish season opening day set", excerpt: "First boil of the season lands this week — sacks available while the boats run." },
      { title: "Now catering full-site boils", excerpt: "We bring pots, propane and crew to your event. You bring the crowd." },
    ],
    captions: ["The pot at full boil", "Dumped fresh on the table", "Live sacks, today's price", "Gumbo, dark roux", "Fried basket Friday", "The line at noon"],
  },
  "Bar & Grill": {
    taglines: ["Cold beer. Hot plates. Loud games.", "Your stool's still warm.", "Where the town ends its day."],
    services: [
      { name: "Full Bar", desc: "Ice-cold drafts, real pours, and the daiquiri machine that never sleeps." },
      { name: "Grill & Fried Favorites", desc: "Burgers, wings and baskets that beat the drive-through cold.", price: "from $9" },
      { name: "Game-Day Spreads", desc: "Every screen, every game, sound up for the big ones." },
      { name: "Live Music Nights", desc: "Local bands, no cover most nights. The dance floor fills itself." },
      { name: "Pool, Darts & Jukebox", desc: "Two tables, steel-tip boards, and a jukebox with opinions." },
      { name: "Private Parties", desc: "Birthdays, benefits and ball teams — reserve the back room.", price: "quote" },
    ],
    faqs: [
      { q: "Is there food or just drinks?", a: "Full grill till late — burgers, wings and baskets, not afterthoughts." },
      { q: "Can we watch the game here?", a: "That's the whole point. Every screen, sound up for the Saints, LSU and the local boys." },
      { q: "Do you do private parties?", a: "Back room holds forty. Tell us the date and the headcount." },
      { q: "Is it kid-friendly?", a: "Till 8 PM with food on the table — after that it's grown folks' time." },
    ],
    specials: [
      { title: "Happy Hour", desc: "Weekdays 4–6: drafts and well drinks at the friend price." },
      { title: "Wing Night Wednesday", desc: "A dozen wings, one flat price.", price: "$10" },
      { title: "Sunday Funday", desc: "Game-day buckets and basket combos all afternoon." },
    ],
    about: (n) => `${n} is a locally owned bar and grill where the regulars have stools and the newcomers get welcomed by round two. Cold beer, a real grill, every game on, and owners who actually work the room. Come thirsty, leave family.`,
    intro: (n) => `Ice-cold beer, a grill that means it, and the game on every screen. ${n} is the town's living room after five.`,
    team: [
      { name: "Behind the Bar", role: "Owners & Bartenders" },
      { name: "The Grill", role: "Burgers & Baskets" },
      { name: "Door & Sound", role: "Nights & Music" },
    ],
    news: [
      { title: "Live music lineup for next month", excerpt: "Four Saturdays, four local bands, no cover. The back room fills fast." },
      { title: "New tap handles just landed", excerpt: "Two local brews join the wall this week — first pint's on us if you guess the hops." },
    ],
    captions: ["First pour of the night", "Wing night, full house", "Game day, sound up", "The back room party", "Live band Saturday", "Last call regulars"],
  },
  "Cleaning Services": {
    taglines: ["You'd never know we were there. Except everything shines.", "Corners included.", "Come home to done."],
    services: [
      { name: "Recurring Home Cleaning", desc: "Weekly or biweekly whole-home cleans on a standing schedule.", price: "from $129" },
      { name: "Deep Cleans", desc: "Baseboards, fans, blinds, grout — the stuff that hasn't been touched in years.", price: "from $249" },
      { name: "Move-In / Move-Out", desc: "Empty-home details that get deposits back.", price: "quote" },
      { name: "Rental Turnovers", desc: "Same-day flips for hosts and landlords. Photos when we're done.", price: "from $149" },
      { name: "Office & Commercial", desc: "Nightly or weekly janitorial with a checklist you approve.", price: "quote" },
      { name: "Laundry Add-On", desc: "Washed, folded, put away. Ask about the bundle.", price: "from $35" },
    ],
    faqs: [
      { q: "Do I need to be home?", a: "No — most clients aren't. Lockbox or garage code, and we text before and after with photos." },
      { q: "Do you bring supplies?", a: "Everything, including the vacuum. Eco-friendly products on request, no upcharge." },
      { q: "Same cleaner every time?", a: "Yes. You'll know who walks in, and they'll know how you like it." },
      { q: "What if something's missed?", a: "Tell us within 48 hours and we come back and make it right, free." },
    ],
    specials: [
      { title: "First Clean Special", desc: "New clients: 20% off the first deep clean." },
      { title: "Referral Credit", desc: "Send a neighbor on schedule — you both get $25 off." },
      { title: "Turnover Partner Rate", desc: "Hosts with 4+ turnovers a month get standing pricing." },
    ],
    about: (n) => `${n} is a locally owned cleaning crew that works off a checklist, not a clock. Background-checked, insured, and trained on the details — baseboards, blinds, grout lines. We show up on schedule and leave photo proof.`,
    intro: (n) => `Recurring home cleans, deep details and rental turnovers done to a checklist. ${n} leaves photo proof, every visit.`,
    team: [
      { name: "Crew Lead", role: "Owner & Quality Checks" },
      { name: "Clean Team A", role: "Homes & Deep Cleans" },
      { name: "Turn Team", role: "Rentals & Offices" },
    ],
    news: [
      { title: "Now booking holiday deep cleans", excerpt: "The calendar fills by Thanksgiving — grab your slot before the in-laws announce." },
      { title: "Rental turnover slots open", excerpt: "Two new same-day flip windows for hosts. Photos delivered before check-in." },
    ],
    captions: ["Kitchen, post-deep-clean", "The checklist, checked", "Bathroom reset", "Turnover, same-day flip", "Baseboards don't lie", "Photo proof, every visit"],
  },
  "Childcare & Daycare": {
    taglines: ["They'll run in happy.", "Loved like family. Taught like school.", "The hugs are free. The learning isn't."],
    services: [
      { name: "Infant Care (6 wks–12 mo)", desc: "Rockers, written nap logs, and your baby's own crib.", price: "$185/wk" },
      { name: "Toddler Program", desc: "First words, first friends, first masterpieces on the fridge.", price: "$175/wk" },
      { name: "Pre-K & Preschool", desc: "Letters, numbers and manners — kindergarten-ready, guaranteed effort.", price: "$165/wk" },
      { name: "After-School Care", desc: "Pickup from local schools, homework help, snack and play till six.", price: "$95/wk" },
      { name: "Summer Camp Weeks", desc: "Themed weeks, water days and field trips all summer.", price: "$150/wk" },
      { name: "Drop-In Days", desc: "Approved families can grab a day when life happens.", price: "$45/day" },
    ],
    faqs: [
      { q: "What are your hours?", a: "6:30 AM to 5:30 PM, Monday through Friday. After-school runs till 6." },
      { q: "Are your teachers certified?", a: "Background-checked, CPR-certified, and trained beyond the state minimum. Ask to see the wall." },
      { q: "Can I tour first?", a: "Anytime we're open. Unannounced tours welcome — we have nothing to stage." },
      { q: "How do I know how my child's day went?", a: "Daily sheets for infants, app updates with photos for everyone else." },
    ],
    specials: [
      { title: "Sibling Discount", desc: "Second child enrolled: 10% off the lower tuition." },
      { title: "Referral Credit", desc: "Enrolled families: $100 credit for every family you send who stays 90 days." },
      { title: "Free Registration Month", desc: "Join this month and the registration fee is waived." },
    ],
    about: (n) => `${n} is a locally owned childcare center where the director knows every child's name, allergy and favorite dinosaur. Small ratios, real curriculum, hot meals, and teachers who stay for years. Tour unannounced — we insist.`,
    intro: (n) => `Infants to after-school, taught with curriculum and loved like family. ${n} is the drop-off your kids won't fuss about.`,
    team: [
      { name: "The Director", role: "Owner & Administration" },
      { name: "Lead Teachers", role: "Pre-K & Toddlers" },
      { name: "The Kitchen", role: "Hot Meals & Snacks" },
    ],
    news: [
      { title: "Fall enrollment now open", excerpt: "Twos and Pre-K fill first every year — tour this week to hold your spot." },
      { title: "Summer camp themes announced", excerpt: "Eight weeks, eight themes, one very tired (happy) kid every Friday." },
    ],
    captions: ["Circle time, 9 AM", "Art wall, this week", "Playground, 10 AM", "Nap room, lights low", "Pre-K graduation", "Water day Fridays"],
  },
};

/* ── The working table ────────────────────────────────────────────────
 * Base industries, the animal-category expansion (breeders, catteries,
 * poultry, rare/exotic stock, rescue and ranch) from
 * src/data/industryCopyExpansion.ts, and the wave-3 expansion (real
 * estate, photography, venues, trades, moving, food trucks, veterinary
 * and breweries) from src/data/industryCopyExpansion2.ts, wave 4
 * (inspection, insurance and financial, funeral and memorial, nonprofits,
 * mobile services and distilleries) from src/data/industryCopyExpansion3.ts,
 * and wave 5's four South Louisiana headliners from
 * src/data/industryCopyExpansion4.ts. A template whose industry is here
 * gets copy that sounds like that business; anything unknown falls to
 * GENERIC below.                                                      */
const COPY: Record<string, IndustryCopy> = {
  ...BASE_COPY,
  ...INDUSTRY_COPY_EXPANSION,
  ...INDUSTRY_COPY_EXPANSION2,
  ...INDUSTRY_COPY_EXPANSION3,
  ...INDUSTRY_COPY_EXPANSION4,
  ...INDUSTRY_COPY_EXPANSION5,
};

/* Back-compat: the old combined label still resolves to Auto Detail. */
COPY["Auto Detail & Repair"] = COPY["Auto Detail"];

const GENERIC: IndustryCopy = {
  taglines: ["Local. Trusted. Ready.", "Done right the first time.", "The team your neighbors already use."],
  services: [
    { name: "Free Consultation", desc: "Tell us what you need — we'll give you a straight answer and a straight price." },
    { name: "Core Service", desc: "The work we're known for, delivered on time and done properly." },
    { name: "Premium Service", desc: "The full treatment for when you want it all handled." },
    { name: "Maintenance", desc: "Keep it running right with scheduled care." },
    { name: "Rush / Emergency", desc: "When it can't wait, call — we'll tell you honestly what we can do." },
    { name: "Group & Repeat Rates", desc: "Coming back or bringing friends? Ask about standing rates." },
  ],
  faqs: [
    { q: "How do I get started?", a: "Call or use the contact form — we reply fast and quote straight." },
    { q: "Are you locally owned?", a: "Yes — privately owned, no chain, no call center. You talk to us." },
    { q: "Do you offer estimates?", a: "Free and in writing, before any work begins." },
    { q: "What are your hours?", a: "See the hours below — and if it's urgent, call anyway." },
  ],
  specials: [
    { title: "New Customer Offer", desc: "First time? Mention the website for a welcome discount." },
    { title: "Referral Reward", desc: "Send a friend — you both benefit." },
  ],
  about: (n) => `${n} is a privately owned local business built on repeat customers and word of mouth. We keep our promises, we answer our phone, and we do the work the way we'd want it done at our own house.`,
  intro: (n) => `Straight answers, fair prices and work we're proud to sign. ${n} is ready when you are.`,
  team: [
    { name: "The Owner", role: "Founder" },
    { name: "The Team", role: "The people who answer the phone" },
  ],
  news: [
    { title: "Now booking ahead", excerpt: "Reserve your spot early — the schedule fills faster every month." },
    { title: "Ask about standing rates", excerpt: "Repeat customers and referrals get the best numbers we offer." },
  ],
  captions: ["The work, up close", "Behind the scenes", "Ready for you", "The team at it", "Details done right", "Another happy regular"],
};

function pick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length];
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/* ── Manual fill (NO AI) ────────────────────────────────────────────
 * Every typed field maps 1:1 into the template. Sections the form
 * doesn't cover (gallery, reviews, FAQs…) keep the template's own
 * sample copy, which the customer can rewrite word-for-word in
 * Forge Mode. Nothing is generated, guessed or reworded.          */
export function buildManualContent(theme: Theme, manual: ManualBrief): SiteContent {
  const copy = copyFor(theme);
  const name = manual.businessName.trim() || `${theme.industry} Co.`;
  const typedServices = manual.services.filter((s) => s.name.trim() || s.desc.trim());
  const typedHours = manual.hours.filter((h) => h.days.trim() || h.time.trim());

  return {
    businessName: name,
    industry: theme.industry,
    tagline: manual.tagline.trim() || copy.taglines[0],
    intro: manual.intro.trim() || copy.intro(name),
    about: manual.about.trim() || copy.about(name),
    address: manual.address.trim() || "123 Main Street, Your Town, LA 70510",
    phone: manual.phone.trim() || "(337) 555-0142",
    email: manual.email.trim() || `hello@${name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.com`,
    hours: typedHours.length > 0 ? typedHours : [
      { days: "Monday – Friday", time: "8:00 AM – 6:00 PM" },
      { days: "Saturday", time: "8:00 AM – 2:00 PM" },
      { days: "Sunday", time: "Closed" },
    ],
    services: typedServices.length > 0
      ? typedServices.map((s) => ({
          name: s.name.trim() || "Service",
          desc: s.desc.trim() || "Call for details.",
          price: (s.price || "").trim() || undefined,
        }))
      : copy.services,
    gallery: copy.captions.map((caption, i) => ({
      caption,
      src: i % 2 === 0 ? theme.image : (theme.realImage ?? theme.image),
    })),
    testimonials: [
      { name: "D. Broussard", text: `Been coming to ${name} for years. They do what they say, when they say it. That's rare anymore.`, stars: 5 },
      { name: "K. Landry", text: "Found them through a neighbor. Fair price, no games, and the result was better than I pictured.", stars: 5 },
      { name: "M. Thibodeaux", text: "You can tell it's family-run. They treat you like you matter, because to them you do.", stars: 5 },
    ],
    faqs: copy.faqs,
    specials: copy.specials,
    team: copy.team,
    news: copy.news.map((n2, i) => ({
      ...n2,
      date: i === 0 ? "This month" : "Last month",
    })),
    vibe: theme.mood,
  };
}

export function generateContent(theme: Theme, brief: Brief): SiteContent {
  const copy = copyFor(theme);
  const seed = hash(brief.businessName || theme.name);
  const name = brief.businessName.trim() || `${theme.industry} Co.`;
  const words = brief.words.trim();
  const vibe = brief.vibe.trim();

  const tagline = words
    ? words.split(/\n|\.|—/)[0].trim() || pick(copy.taglines, seed)
    : pick(copy.taglines, seed);

  return {
    businessName: name,
    industry: theme.industry,
    tagline,
    intro: words ? `${words} — ${copy.intro(name)}` : copy.intro(name),
    about: copy.about(name) + (brief.notes.trim() ? ` ${brief.notes.trim()}` : ""),
    address: brief.address.trim() || "123 Main Street, Your Town, LA 70510",
    phone: brief.phone.trim() || "(337) 555-0142",
    email: brief.email.trim() || `hello@${name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.com`,
    hours: [
      { days: "Monday – Friday", time: "8:00 AM – 6:00 PM" },
      { days: "Saturday", time: "8:00 AM – 2:00 PM" },
      { days: "Sunday", time: "Closed" },
    ],
    services: copy.services,
    gallery: copy.captions.map((caption, i) => ({
      caption,
      src: i % 2 === 0 ? theme.image : (theme.realImage ?? theme.image),
    })),
    testimonials: [
      { name: "D. Broussard", text: `Been coming to ${name} for years. They do what they say, when they say it. That's rare anymore.`, stars: 5 },
      { name: "K. Landry", text: "Found them through a neighbor. Fair price, no games, and the result was better than I pictured.", stars: 5 },
      { name: "M. Thibodeaux", text: "You can tell it's family-run. They treat you like you matter, because to them you do.", stars: 5 },
    ],
    faqs: copy.faqs,
    specials: copy.specials,
    team: copy.team,
    news: copy.news.map((n2, i) => ({
      ...n2,
      date: i === 0 ? "This month" : "Last month",
    })),
    vibe: vibe || theme.mood,
  };
}

/**
 * Treat local-model JSON as untrusted input. Keep the renderer's collection
 * and string invariants intact, bound the amount of content we accept, and
 * use the deterministic engine's output whenever the model omits a field.
 */
export function normalizeGeneratedContent(candidate: unknown, fallback: SiteContent): SiteContent {
  const source = candidate && typeof candidate === "object" && !Array.isArray(candidate)
    ? candidate as Record<string, unknown>
    : {};

  const text = (value: unknown, defaultValue: string, limit = 1200): string => {
    if (typeof value !== "string") return defaultValue;
    const clean = value.trim().slice(0, limit);
    return clean || defaultValue;
  };
  const record = (value: unknown): value is Record<string, unknown> =>
    !!value && typeof value === "object" && !Array.isArray(value);
  const rows = <T>(
    value: unknown,
    defaults: T[],
    limit: number,
    map: (row: Record<string, unknown>, index: number) => T | null,
  ): T[] => {
    if (!Array.isArray(value) || value.length === 0) return defaults;
    const valid = value.slice(0, limit).flatMap((item, index) => {
      if (!record(item)) return [];
      const result = map(item, index);
      return result === null ? [] : [result];
    });
    return valid.length ? valid : defaults;
  };

  return {
    businessName: text(source.businessName, fallback.businessName, 160),
    industry: text(source.industry, fallback.industry, 100),
    tagline: text(source.tagline, fallback.tagline, 500),
    intro: text(source.intro, fallback.intro, 3000),
    about: text(source.about, fallback.about, 5000),
    address: text(source.address, fallback.address, 300),
    phone: text(source.phone, fallback.phone, 80),
    email: text(source.email, fallback.email, 200),
    vibe: text(source.vibe, fallback.vibe, 500),
    hours: rows(source.hours, fallback.hours, 14, (row, i) => ({
      days: text(row.days, fallback.hours[i]?.days || "Hours", 80),
      time: text(row.time, fallback.hours[i]?.time || "Call for hours", 80),
    })),
    services: rows(source.services, fallback.services, 20, (row, i) => ({
      name: text(row.name, fallback.services[i]?.name || "Service", 120),
      desc: text(row.desc, fallback.services[i]?.desc || "Call for details.", 800),
      price: typeof row.price === "string" ? row.price.trim().slice(0, 80) || undefined : fallback.services[i]?.price,
    })),
    gallery: rows(source.gallery, fallback.gallery, 20, (row, i) => ({
      src: text(row.src, fallback.gallery[i]?.src || "/images/brand-studio.jpg", 2048),
      caption: text(row.caption, fallback.gallery[i]?.caption || "Photo", 200),
    })),
    testimonials: rows(source.testimonials, fallback.testimonials, 12, (row, i) => {
      const rawStars = Number(row.stars);
      return {
        name: text(row.name, fallback.testimonials[i]?.name || "Customer", 120),
        text: text(row.text, fallback.testimonials[i]?.text || "A kind word from a customer.", 1000),
        stars: Number.isFinite(rawStars) ? Math.max(1, Math.min(5, Math.round(rawStars))) : (fallback.testimonials[i]?.stars || 5),
      };
    }),
    faqs: rows(source.faqs, fallback.faqs, 20, (row, i) => ({
      q: text(row.q, fallback.faqs[i]?.q || "Have a question?", 240),
      a: text(row.a, fallback.faqs[i]?.a || "Call us and we will be glad to help.", 1200),
    })),
    specials: rows(source.specials, fallback.specials, 20, (row, i) => ({
      title: text(row.title, fallback.specials[i]?.title || "Ask about this month's special", 160),
      desc: text(row.desc, fallback.specials[i]?.desc || "Call for details.", 800),
      price: typeof row.price === "string" ? row.price.trim().slice(0, 80) || undefined : fallback.specials[i]?.price,
    })),
    team: rows(source.team, fallback.team, 20, (row, i) => ({
      name: text(row.name, fallback.team[i]?.name || "Our team", 120),
      role: text(row.role, fallback.team[i]?.role || "Here to help", 160),
    })),
    news: rows(source.news, fallback.news, 20, (row, i) => ({
      title: text(row.title, fallback.news[i]?.title || "A note from the team", 200),
      date: text(row.date, fallback.news[i]?.date || "Latest", 80),
      excerpt: text(row.excerpt, fallback.news[i]?.excerpt || "More news soon.", 1000),
    })),
  };
}
