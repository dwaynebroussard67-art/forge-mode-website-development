import type { Brief, ManualBrief, SiteContent, Theme } from "./types";

/* The population engine. In production the builder calls the local
 * model first (server /api/generate). If no model is reachable, this
 * deterministic engine fills the template so the flow never blocks.   */

interface IndustryCopy {
  taglines: string[];
  services: { name: string; desc: string; price?: string }[];
  faqs: { q: string; a: string }[];
  specials: { title: string; desc: string; price?: string }[];
  about: (name: string) => string;
  intro: (name: string) => string;
  team: { name: string; role: string }[];
  news: { title: string; excerpt: string }[];
  captions: string[];
}

const COPY: Record<string, IndustryCopy> = {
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
  "Auto Detailing": {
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
  "Auto Repair": {
    taglines: ["Fixed right. Priced straight.", "The shop that tells you the truth.", "Your car, back on the road — no runaround."],
    services: [
      { name: "Oil Change & Service", desc: "Full-synthetic options, fluid top-off and a 21-point look-over.", price: "from $49" },
      { name: "Diagnostics", desc: "Check-engine light on? We read it, explain it, and quote it in plain words.", price: "$40" },
      { name: "Brakes & Tires", desc: "Pads, rotors, mount and balance — brands you've actually heard of." },
      { name: "Suspension & Steering", desc: "Shocks, struts, ball joints — the parts that keep it planted." },
      { name: "A/C & Electrical", desc: "Cold air that stays cold, batteries and starters that actually start." },
      { name: "State Inspection", desc: "Licensed inspection while you wait. No appointment needed." },
    ],
    faqs: [
      { q: "Do I need an appointment?", a: "Drop-ins welcome for oil changes and inspections. Bigger jobs — call ahead and we'll hold a bay." },
      { q: "Can you give me a straight answer on what's wrong?", a: "That's the whole business model. We show you the part, explain the fix, and you decide." },
      { q: "Do you warranty the work?", a: "Yes — in writing, and we honor it without a fight." },
      { q: "Will you pass inspection?", a: "If it passes, it passes. If it doesn't, we tell you exactly what it needs and what it can wait on." },
    ],
    specials: [
      { title: "First Visit Oil Change", desc: "Mention the website and take $5 off your first full-synthetic change." },
      { title: "Brake Special", desc: "Pads and rotors on one axle, labor included — price quoted before we touch a wrench." },
      { title: "Fleet Accounts", desc: "Three or more vehicles? Standing rates and net billing for local fleets." },
    ],
    about: (n) => `${n} is a locally owned shop where the owner's name is on the invoice and the warranty. No commission games, no mystery fees — just diagnosis, honest options and work that passes inspection the first time.`,
    intro: (n) => `Diagnostics, repairs and inspections done straight. ${n} fixes it right the first time — and tells you when it can wait.`,
    team: [
      { name: "The Owner", role: "Master Technician" },
      { name: "Bay Two", role: "Brakes, Suspension & Tires" },
      { name: "Service Desk", role: "Scheduling & Estimates" },
    ],
    news: [
      { title: "Saturday hours extended", excerpt: "Open until 2 PM Saturdays through the summer — inspections while you wait." },
      { title: "New alignment rack installed", excerpt: "In-house alignments now — no more third-party waits after tire work." },
    ],
    captions: ["On the lift", "Straight diagnostic, plain words", "New pads, rotor resurface", "Inspection sticker same day", "The tools wall", "Back on the road"],
  },
  "Meat Market & Butchery": {
    taglines: ["Cut fresh every morning.", "From the block to your table.", "Meat the way it used to be sold."],
    services: [
      { name: "Custom Cuts", desc: "Tell us how you cook it and we'll cut it that way — steaks, roasts, chops, all to order.", price: "market price" },
      { name: "House Sausage", desc: "Ground, seasoned and linked in-house. Cajun, mild and hot — ask for a sample.", price: "$6.99/lb" },
      { name: "Boudin & Smoked Meats", desc: "Boudin, smoked sausage, bacon and tasso made the old way." },
      { name: "Ground Beef & Burger Packs", desc: "Ground fresh daily. Bulk packs for the freezer and the grill." },
      { name: "Holiday & Boucherie Orders", desc: "Whole hogs, ribeye loins and party trays — order ahead for the season." },
    ],
    faqs: [
      { q: "Do you grind your meat in-house?", a: "Every morning, right behind the counter. What you buy was whole muscle an hour before." },
      { q: "Can you special-order a cut?", a: "That's what the block is for. Call a day ahead for anything unusual and we'll cut it for you." },
      { q: "Do you take holiday orders?", a: "Yes — whole hogs, smoked trays and gift boxes. The book fills up fast around Christmas and boucherie season." },
      { q: "Where does the meat come from?", a: "Local processors and suppliers we've bought from for years. We'll tell you the source of anything in the case." },
    ],
    specials: [
      { title: "Wednesday Special", desc: "Fresh ground beef, five-pound pack — priced for the freezer." },
      { title: "Sausage Sampler", desc: "A pound each of Cajun, mild and hot — try them before you commit." },
      { title: "Holiday Pre-Order", desc: "Reserve your smoked trays and holiday roasts — down payment holds your slot." },
    ],
    about: (n) => `${n} is a real meat market — a glass case, a sharp knife and a butcher who knows every cut. We grind, link and smoke in the back, sell it fresh out front, and still wrap it in paper the right way. Family owned, counter service, and happy to cut it however you cook it.`,
    intro: (n) => `Custom cuts, house-made sausage and honest weight. ${n} is the counter your granddad shopped at — still cutting daily.`,
    team: [
      { name: "The Butcher", role: "Owner & Head Cutter" },
      { name: "The Block", role: "Custom Cuts & Grinding" },
      { name: "Smokehouse", role: "Sausage, Boudin & Smoked Meats" },
    ],
    news: [
      { title: "Boucherie season pre-orders open", excerpt: "Whole hogs, smoked trays and ribeye loins — the holiday book is open now." },
      { title: "New summer sausage", excerpt: "Smokehouse batch of deer-and-pork summer sausage hits the case this Friday." },
    ],
    captions: ["Fresh off the block", "House sausage, linked daily", "The morning grind", "Wrapped in paper, weighed honest", "Smokehouse pulls", "The case at 7 AM"],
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
  "Home & Office Cleaning": {
    taglines: ["We clean it so you don't have to.", "Recurring clean, one flat rate.", "That just-cleaned feeling — every week."],
    services: [
      { name: "Recurring Home Cleaning", desc: "Weekly, biweekly or monthly — the same crew, the same checklist, every visit.", price: "from $120" },
      { name: "Deep Clean", desc: "Baseboards, cabinets, inside appliances — the spring-clean version, any season.", price: "from $250" },
      { name: "Move-In / Move-Out", desc: "Empty-home cleans that get the deposit back and the keys handed over." },
      { name: "Office & Retail Cleaning", desc: "After-hours service, locked up and alarmed — desks, restrooms, break rooms." },
      { name: "Post-Renovation Cleanup", desc: "Drywall dust, paint splatter and staples — we make the contractor's mess ours." },
      { name: "Add-Ons", desc: "Inside fridge, inside oven, interior windows — stack them onto any visit." },
    ],
    faqs: [
      { q: "Do I need to be home?", a: "Nope. Lock up, leave the key or the code, and come back to a clean house. Most regulars do exactly that." },
      { q: "Do you bring your own supplies?", a: "Always — pro-grade products and equipment included. Prefer your own products? Say so and we'll use yours." },
      { q: "Is it the same crew every time?", a: "Yes — same faces, same checklist, so nothing gets missed and nobody has to relearn your house." },
      { q: "What if I'm not happy?", a: "Call within 24 hours and we come back and redo it. That's the whole guarantee." },
    ],
    specials: [
      { title: "First Clean Discount", desc: "20% off your first recurring or deep clean — try us once at the trial price." },
      { title: "Refer a Neighbor", desc: "They book, you both get $25 off your next visit." },
      { title: "Move-Out Special", desc: "Full empty-home clean with the appliance interiors included." },
    ],
    about: (n) => `${n} is a locally owned cleaning crew — no franchise fees, no call center, no rotating strangers. We show up on schedule with our own supplies, work from a checklist you can read, and treat your house the way we'd want ours treated. Insured, background-checked and referral-built.`,
    intro: (n) => `Recurring, deep and office cleans done by a crew you'll actually recognize. ${n} shows up on schedule and gets it right.`,
    team: [
      { name: "The Owner", role: "Scheduling & Quality" },
      { name: "Residential Crew", role: "Homes & Deep Cleans" },
      { name: "Commercial Crew", role: "Office & Retail" },
    ],
    news: [
      { title: "Summer deep-clean slots open", excerpt: "Book a deep clean before vacation season fills the calendar." },
      { title: "Office contracts signing now", excerpt: "After-hours commercial contracts for the new quarter — free walkthrough and quote." },
    ],
    captions: ["The before shot", "The after shot", "Checklist, signed off", "Crew day", "Detail work", "Fresh linens finish"],
  },
  "Pet Grooming & Boarding": {
    taglines: ["Spoiled rotten, picked up clean.", "They come home happy — and handsome.", "Grooming, boarding and daycare they run to."],
    services: [
      { name: "Full Groom", desc: "Bath, haircut, nails, ears and a bandana — breed-specific cuts, no kennel cuts.", price: "from $55" },
      { name: "Bath & Tidy", desc: "Nails, ears, sanitary trim and a blowout between full grooms.", price: "from $35" },
      { name: "Daycare", desc: "Supervised play all day — small dog room and big dog room, separated." },
      { name: "Overnight Boarding", desc: "Private suites, bedtime potty run and a photo update every evening.", price: "$40/night" },
      { name: "Nail Trim & Touch-Ups", desc: "Walk-in nail trims and face feet fannies between appointments." },
    ],
    faqs: [
      { q: "Do you groom all breeds?", a: "Yes — from toy poodles to giant schnauzers. First visits include a meet-and-groom so we learn your dog together." },
      { q: "What shots do you need for boarding?", a: "Rabies, DHPP and bordetella, current records — email them ahead or bring the folder on drop-off day." },
      { q: "Will you send pictures?", a: "Every boarding guest gets an evening photo and note. Grooming pics go out at pickup — free, every time." },
      { q: "My dog hates the dryer / clippers?", a: "Tell us upfront. We go slow, take breaks and use cage-free drying where possible. No dog gets rushed here." },
    ],
    specials: [
      { title: "First Groom Intro", desc: "20% off the first full groom — meet the table, meet the groomer, no rush." },
      { title: "Groom Every 4 Weeks", desc: "Join the standing schedule and the fifth groom is half price." },
      { title: "Board 5 Nights, Play Free", desc: "Book five nights and daycare the pickup day is on us." },
    ],
    about: (n) => `${n} is a small, cage-free shop where the dogs actually like coming back. Groomers are certified, the daycare is supervised every minute, and boarding guests get a suite — not a row of cages. Family owned, tuned in to anxious dogs and first-timers, and obsessed with pickup-day tail wags.`,
    intro: (n) => `Grooming, daycare and boarding with photo updates and no cage cuts. ${n} treats them like family — because they are.`,
    team: [
      { name: "The Owner", role: "Founder & Groomer" },
      { name: "Grooming Table", role: "Certified Stylist" },
      { name: "Daycare Floor", role: "Supervisor & Play Crew" },
    ],
    news: [
      { title: "Summer boarding book is open", excerpt: "Fourth of July week fills first — reserve the suite now." },
      { title: "Puppy's first groom package", excerpt: "Three short table visits to start — builds a dog who loves the groomer for life." },
    ],
    captions: ["Fresh off the table", "The nail-trim station", "Daycare play yard", "Boarding suite turndown", "Puppy's first groom", "Pickup-day smile"],
  },
};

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
  const copy = COPY[theme.industry] ?? GENERIC;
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
  const copy = COPY[theme.industry] ?? GENERIC;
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
