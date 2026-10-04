import type { IndustryCopy } from "../lib/types";

/* ── Industry copy — expansion wave 3 ─────────────────────────────────
 * Base copy for the eight categories the catalog had never touched:
 * real estate, photography and creative studios, event venues, plumbing /
 * HVAC / electrical, moving and storage, food trucks, veterinary clinics
 * and breweries. Each is written so the page reads like the business it
 * sells — a brokerage talks in days-on-market, a food truck talks about
 * where it is parked tonight, a large-animal vet talks about farm calls.
 *
 * Per-template overrides live beside this file in
 * src/data/vibeCopyExpansion2.ts. A template with no override inherits
 * the copy here verbatim.                                           */

export const INDUSTRY_COPY_EXPANSION2: Record<string, IndustryCopy> = {
  /* ── Real Estate ────────────────────────────────────────────────── */
  "Real Estate": {
    taglines: [
      "Listings, land and straight answers about both.",
      "Local market knowledge, in plain English.",
      "We'll tell you what your house is worth — and why.",
    ],
    services: [
      { name: "Buyer Representation", desc: "We filter the market down to what actually fits your budget, then walk every one of them with you.", price: "free to buyers" },
      { name: "Listing & Marketing", desc: "Photos, floor plan, MLS syndication and open houses, priced from a written market analysis.", price: "by agreement" },
      { name: "Home Valuation", desc: "A comparative market analysis from real closings on your street, delivered in two business days.", price: "free" },
      { name: "Land & Acreage", desc: "Survey lines, access rights, flood zones and soil — checked before you make an offer.", price: "by agreement" },
      { name: "Rentals & Leases", desc: "Tenant screening, lease paperwork and deposit handling for landlords who'd rather not.", price: "8% of rent" },
      { name: "Closing Coordination", desc: "Inspections, appraisals, lender paperwork and the title company, chased by somebody whose job it is.", price: "included" },
    ],
    faqs: [
      { q: "How much do I need for a down payment?", a: "It depends on the loan — FHA, VA, USDA and conventional products all land in different places, and some go as low as nothing down. We'll walk through the math with a lender before you tour anything." },
      { q: "What does a buyer's agent cost me?", a: "Nothing out of pocket in the usual case — buyer-agent compensation is negotiated in the transaction. You get the same representation either way, and you can cancel our agreement in writing." },
      { q: "How long does the process take?", a: "Most financed purchases close in 30 to 45 days once you're under contract. Cash and land deals move faster. We'll give you a written timeline at the offer stage." },
      { q: "Do you handle rentals?", a: "Yes — some of our agents manage rentals and tenant screening alongside sales. Ask, and we'll tell you honestly which side we're better at." },
    ],
    specials: [
      { title: "Free Market Analysis", desc: "A written comparative market analysis from recent closings on your street, no obligation and no listing agreement." },
      { title: "First-Time Buyer Workshop", desc: "A monthly Saturday session on credit, down-payment programs and what a closing statement actually says. Free, coffee provided." },
    ],
    about: (n) => `${n} sells and sells only the area we live in, which means we know which streets flood, which subdivisions have build problems and what the house three doors down really closed for. The volume stays modest on purpose: you get an agent who answers the phone at eight on a Saturday, a written plan, and no pressure to sign anything before you're ready.`,
    intro: (n) => `${n} is a local brokerage handling listings, buyers, land and rentals — with a written market analysis and an agent who picks up the phone.`,
    team: [
      { name: "The Broker", role: "Owner & Listing Agent" },
      { name: "Buyer's Agent", role: "Showings & Negotiation" },
      { name: "Office Manager", role: "Contracts & Closing" },
    ],
    news: [
      { title: "New listings this week", excerpt: "Fresh inventory hit the market — ask for the rundown or schedule a showing before the weekend." },
      { title: "Market update", excerpt: "Days on market and median sale price moved again this month. We'll email you a one-page update for your neighborhood." },
    ],
    captions: ["The house at dusk", "Under contract in nine days", "Keys handed over", "Acreage with good access", "Market analysis, in writing", "Sign goes up on a Tuesday"],
  },

  /* ── Photography & Creative Studio ──────────────────────────────── */
  "Photography & Creative Studio": {
    taglines: [
      "Photographs you'll still be hanging in twenty years.",
      "Real moments, properly lit.",
      "We shoot the day, not the poses.",
    ],
    services: [
      { name: "Portrait Session", desc: "One hour, one location, outfit guidance beforehand and a retouched gallery delivered in two weeks.", price: "from $350" },
      { name: "Wedding Coverage", desc: "Eight hours with a second shooter, a timeline built with your planner, and a full gallery of every part of the day.", price: "from $2,800" },
      { name: "Commercial & Product", desc: "Shot list agreed before the shoot, styled and lit in studio, with usage rights spelled out in writing.", price: "from $600/half day" },
      { name: "Headshots", desc: "Twenty minutes, two looks, retouched selects back within three business days — on-site for teams.", price: "$150/person" },
      { name: "Brand & Content Days", desc: "A half or full day capturing your space, your team and your product for a season of posts.", price: "from $900" },
      { name: "Print & Albums", desc: "Fine-art prints and hand-bound albums, made to order and delivered ready to hang or gift.", price: "quoted" },
    ],
    faqs: [
      { q: "When do we get our photos?", a: "A sneak peek within 48 hours, the full retouched gallery within three weeks for weddings and two weeks for everything else. That's written into the agreement, not aspirational." },
      { q: "What if it rains?", a: "We plan a rain call the morning of, and we move to a covered option, your venue's interior, or a rescheduled date. Nobody has ever had to pay twice for weather." },
      { q: "Do you travel?", a: "Yes — locally included within an hour, and travel beyond that is quoted honestly: mileage, lodging if needed, nothing padded." },
      { q: "Can we see a full gallery, not just the highlights?", a: "Absolutely, and you should ask. We'll send complete galleries from real weddings and sessions so you know what a whole day looks like." },
    ],
    specials: [
      { title: "Season Dates Open", desc: "A limited number of each year's dates are taken. Dates are held for 48 hours while you decide." },
      { title: "Mini Sessions", desc: "Twenty-minute sessions a few times a year — quick, affordable and perfect for holiday cards or a growing family." },
    ],
    about: (n) => `${n} shoots a limited number of dates each year so the work stays careful instead of conveyor-belt. Sessions start with a conversation about what you actually want on the wall, not with a shot list we hand you. Images are edited one at a time by the person who took them, and delivered in a gallery you can download, share and print from for as long as we're in business.`,
    intro: (n) => `${n} is a photography studio shooting portraits, weddings and commercial work — small date counts, careful editing and galleries you can actually print from.`,
    team: [
      { name: "The Photographer", role: "Owner & Lead Shooter" },
      { name: "Second Shooter", role: "Weddings & Events" },
      { name: "Studio Manager", role: "Booking & Delivery" },
    ],
    news: [
      { title: "New work posted", excerpt: "Recent sessions and wedding galleries are up — take a look before you book." },
      { title: "Dates filling for this season", excerpt: "Peak weekends go first. Reach out with your date and we'll tell you honestly what's left." },
    ],
    captions: ["Golden hour, thirty minutes in", "Getting ready, no posing", "The first look", "Product shot, lit in studio", "Gallery delivered", "Prints ready to hang"],
  },

  /* ── Event Venues ───────────────────────────────────────────────── */
  "Event Venues": {
    taglines: [
      "One date. One room. Yours for the night.",
      "Bring the people. We'll handle the room.",
      "The photos will be good because the space is.",
    ],
    services: [
      { name: "Wedding & Reception Rental", desc: "The room from morning setup to last call, with tables, chairs and a walkthrough beforehand.", price: "from $2,200" },
      { name: "Corporate Events", desc: "Meetings, launches and holiday parties with AV, Wi-Fi and a floor plan that fits the headcount.", price: "from $1,200" },
      { name: "Showers & Celebrations", desc: "Bridal showers, birthdays, graduations and reunions — smaller rooms at smaller rates.", price: "from $450" },
      { name: "Kitchen & Catering Access", desc: "A working kitchen with ovens, refrigeration and prep space, or bring in a licensed caterer.", price: "add-on" },
      { name: "Tables, Chairs & Linens", desc: "Round and long tables, folding chairs, linens and basic decor — included or added at posted rates.", price: "included/varies" },
      { name: "Setup & Day-Of Help", desc: "A venue staffer on site for the whole event, plus help setting the room and breaking it down.", price: "included" },
    ],
    faqs: [
      { q: "How do I hold a date?", a: "A signed agreement and a deposit hold the date exclusively. We'll send the paperwork the same day and it comes off the balance." },
      { q: "Can we bring our own caterer?", a: "Yes, with proof of licensing and insurance — or use one of the caterers who work here regularly. We're happy either way." },
      { q: "Is alcohol allowed?", a: "With a licensed bartender and the right coverage, yes. We'll walk you through the requirements before your date so nothing is a surprise that week." },
      { q: "What time can we get in?", a: "Most rentals include the morning of for setup. If you need the day before, ask — we'll tell you honestly whether the calendar allows it." },
    ],
    specials: [
      { title: "Off-Season Rates", desc: "January through March dates come in hundreds lower, with the same room and the same staff." },
      { title: "Weekday Small-Room Rate", desc: "Monday through Thursday evenings in the side room for showers, meetings and rehearsals." },
    ],
    about: (n) => `${n} is a rental venue run by people who have worked a hundred of these nights. You get a real walkthrough before you book, a floor plan drawn to your guest count, posted prices with no surprise fees, and a staff member who is on site from the moment the first truck pulls up until the last table is stacked. Every date is exclusive — no shared hall, no other party in the other room.`,
    intro: (n) => `${n} rents one beautiful room at a time — weddings, parties, meetings — with the tables, kitchen and day-of help included.`,
    team: [
      { name: "Venue Manager", role: "Bookings & Walkthroughs" },
      { name: "Event Staff", role: "Setup & Day-Of" },
      { name: "Facilities", role: "Grounds & Maintenance" },
    ],
    news: [
      { title: "New dates released", excerpt: "Next season's calendar is open for booking. Popular Saturdays go within a few weeks." },
      { title: "Open house for couples", excerpt: "Come walk the room, meet the staff and see the lights on. No appointment needed." },
    ],
    captions: ["Long table under the lights", "Setup morning", "The room before guests", "Kitchen ready to work", "Last dance", "Cleanup, done together"],
  },

  /* ── Plumbing, HVAC & Electrical ────────────────────────────────── */
  "Plumbing, HVAC & Electrical": {
    taglines: [
      "Licensed techs, flat rates, no mystery invoices.",
      "Comfort by dinner. Power by tonight.",
      "We show up when we say, and we price it before we start.",
    ],
    services: [
      { name: "Emergency Service Call", desc: "No heat, no air, no water or no power — a tech dispatched with a stocked truck, day or night.", price: "diagnostic fee" },
      { name: "Repairs & Replacements", desc: "Blower motors, compressors, water heaters, faucets, outlets, breakers and panel work, all from stocked trucks.", price: "flat-rate" },
      { name: "System Installation", desc: "New HVAC systems, tankless water heaters, generators and EV chargers, permitted and inspected.", price: "quoted" },
      { name: "Maintenance & Tune-Ups", desc: "Seasonal service that catches the failing capacitor in April instead of the 100-degree Tuesday in August.", price: "from $99" },
      { name: "Drain & Sewer Service", desc: "Clog clearing, camera inspection and honest advice about whether that pipe needs replacing.", price: "from $149" },
      { name: "Panel & Electrical Upgrades", desc: "Service upgrades, dedicated circuits, smoke detectors and whole-home surge protection.", price: "quoted" },
    ],
    faqs: [
      { q: "Do you charge a diagnostic fee?", a: "Yes, and we tell you what it is before we dispatch. If you approve the repair, it credits toward the work — you are never paying twice for the same visit." },
      { q: "How fast can you get here?", a: "Emergencies get priority and we keep evening and weekend slots open for no-heat and no-cool calls. Regular appointments are usually within the week." },
      { q: "Are you licensed and insured?", a: "Fully licensed in the state, insured, and happy to send the certificate before we start. Permits get pulled on anything that needs one." },
      { q: "Do you offer financing on replacements?", a: "Yes, on full system replacements — with the terms written out and the payment shown before you sign anything." },
    ],
    specials: [
      { title: "Seasonal Tune-Up", desc: "A full inspection and clean of your heating or cooling system, with the findings written down for you." },
      { title: "Senior & Veteran Discount", desc: "A standing percentage off all service work, every day of the year." },
    ],
    about: (n) => `${n} is a licensed service company built around the two things people actually complain about: nobody calls back, and nobody explains the bill. Our techs arrive in stocked trucks, diagnose with meters instead of guesses, hand you a flat price before they touch anything, and leave the workspace cleaner than they found it. The people answering the phone work here, not at a call center three states away.`,
    intro: (n) => `${n} services heating, cooling, plumbing and electrical systems with licensed techs, flat-rate pricing and same-day emergency dispatch.`,
    team: [
      { name: "Master Technician", role: "HVAC Systems" },
      { name: "Service Plumber", role: "Drains & Water Heaters" },
      { name: "Office", role: "Dispatch & Scheduling" },
    ],
    news: [
      { title: "Storm season checkup", excerpt: "Book a pre-season inspection before the first hard freeze or heat wave — the calendar fills fast." },
      { title: "New trucks on the road", excerpt: "Two more stocked service trucks joined the fleet, so same-day appointments just got easier." },
    ],
    captions: ["Stocked truck, ready to roll", "Panel work, permitted", "New condenser set", "Flat-rate price, in writing", "Gauges on a live system", "Clean workspace, every time"],
  },

  /* ── Moving & Storage ───────────────────────────────────────────── */
  "Moving & Storage": {
    taglines: [
      "Everything padded. Nothing broken.",
      "Crews who lift with their legs and show up on time.",
      "You pack the memories. We'll move the sofa.",
    ],
    services: [
      { name: "Local Moving", desc: "Hourly crews with truck, blankets, straps and dollies — everything needed to protect furniture.", price: "hourly" },
      { name: "Long-Distance Moves", desc: "Interstate loads that stay on one truck with one driver and a delivery window in writing.", price: "quoted" },
      { name: "Packing & Unpacking", desc: "Boxes, tape, paper and people who know how to wrap a lamp. Whole home or just the kitchen.", price: "per room" },
      { name: "Loading & Unloading Help", desc: "You rent the truck or pod, we supply the muscle and the stacking know-how.", price: "hourly" },
      { name: "Storage", desc: "Clean, gated, climate-controlled units billed month to month with no long-term contract.", price: "from $89/mo" },
      { name: "Specialty Items", desc: "Pianos, safes, gun safes, hot tubs and antiques, moved with the equipment they actually require.", price: "quoted" },
    ],
    faqs: [
      { q: "How is my move priced?", a: "Local moves are hourly with the rate stated up front, plus any packing materials you use. Long-distance moves are quoted flat from a written inventory. No fuel surcharge surprises." },
      { q: "Are my things covered?", a: "Every move includes basic valuation coverage, and full-value protection is available. We'll show you both numbers before the truck is loaded." },
      { q: "Do you bring boxes?", a: "Yes — boxes, tape, paper and wardrobe cartons delivered a week before, with a buyback on anything unused and unopened." },
      { q: "What if my closing date moves?", a: "Tell us as soon as you know. We hold dates and shift crews constantly; the earlier we know, the easier it is to keep your window." },
    ],
    specials: [
      { title: "Weekday Move Discount", desc: "Tuesday through Thursday moves come in below weekend rates with the same crew size." },
      { title: "Box Buyback", desc: "Unused, unopened boxes and materials bought back at full price within thirty days." },
    ],
    about: (n) => `${n} has moved a few thousand households and learned that the job is really about two things: hiring people who treat your furniture like their own, and telling the truth about the price. Crews are trained, background-checked and paid by the hour, not by the load — which is why nothing gets thrown onto the truck. Every job is blanket-wrapped, strapped and inventoried before it rolls.`,
    intro: (n) => `${n} moves homes and businesses locally and long-distance, with hourly crews, honest quotes and storage when the timing slips.`,
    team: [
      { name: "Moving Crew Lead", role: "Local & Long-Distance" },
      { name: "Packing Team", role: "Whole-Home Packing" },
      { name: "Dispatch", role: "Scheduling & Quotes" },
    ],
    news: [
      { title: "Long-distance slots opening", excerpt: "Late-season interstate loads have room — ask about pricing your move this week." },
      { title: "Summer booking notice", excerpt: "End-of-month weekends fill six weeks out. Reserve your date early if you're moving this summer." },
    ],
    captions: ["Padded, wrapped and strapped", "Truck loaded tight", "Boxes staged by room", "Gated storage rows", "Delivery window confirmed", "Last box off the truck"],
  },

  /* ── Food Trucks & Pop-Ups ──────────────────────────────────────── */
  "Food Trucks & Pop-Ups": {
    taglines: [
      "Chasing the truck is half the fun.",
      "Cooked to order in a window the size of a door.",
      "Find us. Follow us. Eat with us.",
    ],
    services: [
      { name: "Signature Plates", desc: "The thing people line up for, cooked to order in a kitchen the size of a closet.", price: "from $9" },
      { name: "Daily Stop Service", desc: "Lunch runs at the same corners on the same days — posted the night before so nobody drives out for nothing.", price: "menu priced" },
      { name: "Private Catering", desc: "Birthdays, weddings, office parties and festivals, with a set menu and a headcount minimum.", price: "from $600" },
      { name: "Office & Crew Lunches", desc: "Pre-order windows for shifts, jobsites and offices wanting to feed twenty people at once.", price: "per head" },
      { name: "Festival & Event Vending", desc: "Full-service vending with power, permits and a menu sized to move crowds quickly.", price: "by agreement" },
      { name: "Weekly Special", desc: "A rotating special that changes weekly and usually sells out before the last hour.", price: "varies" },
    ],
    faqs: [
      { q: "Where are you today?", a: "Today's stop and the whole week are posted below and updated every Sunday night. Text alerts go out if weather moves us." },
      { q: "Do you take cards?", a: "Cards, cash and the usual payment apps. The line moves faster if you order the special before you reach the window." },
      { q: "Can you cater our event?", a: "Yes — private catering with a set menu, a headcount minimum and a flat quote. Send the date and the number of guests and we'll price it honestly." },
      { q: "What if you sell out?", a: "We usually do, and we post when we're down to the last dozen. Follow the page to catch tomorrow's stop." },
    ],
    specials: [
      { title: "Today's Stop", desc: "Posted the night before with the address, the hours and the special — check before you drive out." },
      { title: "Catering Quote", desc: "Set menus for parties and offices, priced per head with the minimum stated up front." },
    ],
    about: (n) => `${n} is a family-run kitchen on wheels. Everything is prepped that morning, cooked when you order it and handed out the window by somebody who will tell you honestly which item is best today. We post where we'll be every Sunday night, we don't pack up early without saying so, and if we've sold out we say that too.`,
    intro: (n) => `${n} is a food truck and pop-up kitchen — a posted weekly schedule, a rotating special and catering for parties and offices.`,
    team: [
      { name: "The Cook", role: "Truck Owner & Menu" },
      { name: "The Window", role: "Orders & Service" },
      { name: "Catering", role: "Parties & Events" },
    ],
    news: [
      { title: "This week's schedule posted", excerpt: "Four stops this week, including the Thursday night spot and a Saturday festival. Check the address before you head out." },
      { title: "New special landed", excerpt: "The rotating special changed this week, and it's been selling out before the last hour." },
    ],
    captions: ["Window open, line forming", "Cooked to order", "Sold out by seven", "The Thursday corner", "Catering setup", "Followed the truck and worth it"],
  },

  /* ── Veterinary Clinic ──────────────────────────────────────────── */
  "Veterinary Clinic": {
    taglines: [
      "Careful medicine, calm rooms, honest estimates.",
      "Your pet's vet should feel like the good appointment.",
      "We treat the animal in front of us, not the chart.",
    ],
    services: [
      { name: "Wellness Exams", desc: "A full nose-to-tail exam, vaccinations and a written plan for the year — with the cost in your hand first.", price: "$59+" },
      { name: "Sick & Urgent Visits", desc: "Same-day slots held daily for the limping, the vomiting and the rash that just showed up.", price: "exam fee" },
      { name: "Vaccines & Prevention", desc: "Core and lifestyle vaccines, heartworm and flea prevention sized to your pet's actual risk.", price: "per vaccine" },
      { name: "Dental Care", desc: "Cleanings with digital dental X-rays, extractions when needed, and honest talk about what's cosmetic.", price: "quoted" },
      { name: "Surgery & Anesthesia", desc: "Spay, neuter and soft-tissue surgery with monitoring and a pre-op blood panel included.", price: "quoted" },
      { name: "In-House Diagnostics", desc: "Bloodwork, X-ray and ultrasound on site, so you get answers in minutes instead of days.", price: "per test" },
    ],
    faqs: [
      { q: "How much will this cost?", a: "You get a written estimate before we start, and we call you from the treatment room if anything changes. No client should learn the number at the checkout desk." },
      { q: "Do you take payment plans?", a: "We accept all major cards and most pet insurance, and we work with third-party financing on larger treatment plans. Ask at the front desk." },
      { q: "Can I stay with my pet?", a: "For most exams and procedures, yes. For surgery we keep the room sterile, but you'll get a call the moment your pet is awake." },
      { q: "What about after-hours emergencies?", a: "We answer our own phone during open hours and keep an urgent slot open every day. After hours we'll point you to the nearest emergency hospital and send your records over ourselves." },
    ],
    specials: [
      { title: "New Puppy & Kitten Package", desc: "First exams, the core series of vaccines and deworming bundled at one package price." },
      { title: "Senior Wellness Screening", desc: "Bloodwork, urinalysis and a full exam for pets over seven, because problems are cheaper found early." },
    ],
    about: (n) => `${n} is a veterinary practice built around the part of the visit everybody dreads: the cost conversation and the scared animal on the table. Exams happen at the pet's pace, with treat distraction instead of restraint where it works, and every treatment plan arrives as a written estimate first. Our team calls with results the day they come in, because waiting a week to hear news about your dog is its own kind of cruelty.`,
    intro: (n) => `${n} is a full-service veterinary clinic offering wellness care, sick visits, dentistry and surgery with written estimates before treatment.`,
    team: [
      { name: "Veterinarian", role: "Owner & Primary Care" },
      { name: "Veterinary Technician", role: "Treatment & Diagnostics" },
      { name: "Client Care", role: "Scheduling & Estimates" },
    ],
    news: [
      { title: "Reminder: heartworm season", excerpt: "Prevention should have started last month. Call us and we'll get your pet covered for the year." },
      { title: "Extended Saturday hours", excerpt: "The clinic is now open Saturday mornings for wellness visits and vaccine appointments." },
    ],
    captions: ["A calm exam", "Digital X-ray in minutes", "Treat distraction, not restraint", "Dental cleaning day", "Recovery, monitored", "Going home wagging"],
  },

  /* ── Brewery & Taproom ──────────────────────────────────────────── */
  "Brewery & Taproom": {
    taglines: [
      "Brewed here. Poured here. Picked up here.",
      "Fresh beer tastes different. Come find out how much.",
      "A taproom that smells like grain and sounds like Thursday.",
    ],
    services: [
      { name: "Taproom Pours", desc: "Twelve rotating lines, plus a couple of one-off kegs that never see a menu twice.", price: "$6+" },
      { name: "Cans & Crowlers", desc: "Cans to go from the cooler, crowlers filled while you wait, and growlers if you brought your own.", price: "varies" },
      { name: "Brewery Tours", desc: "A short walkthrough of the brewhouse and cellar with the brewer, usually with a taster in hand.", price: "free" },
      { name: "Private Events", desc: "Taproom buyouts for birthdays, rehearsals and company nights, with a beer list chosen in advance.", price: "from $800" },
      { name: "Growler Fills", desc: "Fresh fills of whatever's on tap, sealed cold and dated so you know how long you've got.", price: "per fill" },
      { name: "Merch & Memberships", desc: "Glassware, shirts and a mug club with first pours on release days.", price: "varies" },
    ],
    faqs: [
      { q: "What's on tap right now?", a: "The taplist is updated as kegs turn, so what you see below is real — including what's running low. A beer goes off and the next one kicks on within the hour." },
      { q: "Can I bring my dog?", a: "Yes, on the patio and often inside, depending on the day. Water bowls by the door and a couple of regulars who think they own the place." },
      { q: "Do you serve food?", a: "We keep it simple — food trucks, snacks and pint-night pop-ups. Check the calendar for who's parked outside this week." },
      { q: "Can we book the taproom?", a: "Yes, on weeknights and Sunday afternoons. We'll build a beer list around your group and tell you honestly what it costs." },
    ],
    specials: [
      { title: "Pint Night", desc: "A rotating weekly pint special with the food truck parked out front — check the calendar for who's coming." },
      { title: "Growler Sunday", desc: "Bring your own growler on Sundays and fills come in at a lower price all day." },
    ],
    about: (n) => `${n} brews small batches on a system you can see from the bar, which is why the tap list changes and why the beer you loved last month might come back different. We keep our own favorite styles on year-round, rotate the rest, and pour everything fresh — no long shipping, no dusty kegs. The taproom is a working room: grain, stainless, noise, and usually somebody's dog.`,
    intro: (n) => `${n} is a working brewery and taproom with rotating taps, cans to go and a taproom that fills up on Thursday nights.`,
    team: [
      { name: "Head Brewer", role: "Recipes & Production" },
      { name: "Taproom Lead", role: "Pours & Events" },
      { name: "Cellar", role: "Packaging & Cans" },
    ],
    news: [
      { title: "New release this week", excerpt: "Fresh cans are conditioned and the taproom gets first pour. Limited to the first keg and a couple hundred cans." },
      { title: "Food truck lineup", excerpt: "This week's trucks are posted. Come for the beer, stay because the smell out front is too good to leave." },
    ],
    captions: ["The brewhouse, mid-boil", "Fresh cans, dated", "Twelve lines, always moving", "Trivia night, full tables", "Growler fills on Sunday", "Taproom, Thursday at six"],
  },
};
