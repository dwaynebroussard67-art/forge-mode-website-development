import type { IndustryCopy } from "../lib/types";

/* ── Industry copy — expansion wave 4 ─────────────────────────────────
 * Base copy for wave 4's six categories: home inspection, insurance and
 * financial services, funeral and memorial care, nonprofits and
 * charities, mobile services and distilleries. The tone changes on
 * purpose — an inspector sells a report, a funeral home sells
 * gentleness, a food bank sells numbers and a distillery sells the
 * bottle in your hand.
 *
 * Per-template overrides live beside this file in
 * src/data/vibeCopyExpansion3.ts. A template with no override inherits
 * the copy here verbatim.                                           */

export const INDUSTRY_COPY_EXPANSION3: Record<string, IndustryCopy> = {
  /* ── Home Inspection ────────────────────────────────────────────── */
  "Home Inspection": {
    taglines: [
      "The report you'd want if it were your money.",
      "We look at the house the way a repair bill does.",
      "Findings first. Advice only if you ask.",
    ],
    services: [
      { name: "Full Home Inspection", desc: "Roof to foundation — structure, systems, safety and the things that quietly cost money.", price: "from $375" },
      { name: "Pre-Listing Inspection", desc: "Find the problems before a buyer's inspector does, so you can fix, price or disclose on your own terms.", price: "from $350" },
      { name: "Thermal Imaging", desc: "An infrared pass on insulation, moisture and electrical hot spots that the eye can't see.", price: "add-on $95" },
      { name: "Foundation & Drainage", desc: "A careful look at slab, piers, grading and gutters — where the expensive surprises live.", price: "add-on $125" },
      { name: "Sewer Scope", desc: "A camera down the lateral line to find roots, bellies and breaks before they back up into your new house.", price: "add-on $150" },
      { name: "Report & Walkthrough", desc: "Photos, plain-English notes and a phone call the same day to go through anything that needs explaining.", price: "included" },
    ],
    faqs: [
      { q: "How soon do I get the report?", a: "The same evening, every time — photos, room-by-room notes and a priority list of what actually needs attention first. If it's urgent, you'll get a call before that." },
      { q: "Can I walk along?", a: "Please do. You'll learn more in two hours beside an inspector than in a month of videos, and you can ask about anything that worries you on the spot." },
      { q: "Do you tell me whether to buy it?", a: "No — that's your call, and a good inspector doesn't pretend otherwise. We tell you what we found, what it costs to fix and how urgent it is." },
      { q: "What's not included?", a: "Anything concealed, anything we can't safely access and cosmetic issues that aren't defects. The report says plainly what wasn't inspected and why." },
    ],
    specials: [
      { title: "Pre-Listing Inspection", desc: "Inspect before you list and take the surprises out of the negotiation instead of absorbing them at the closing table." },
      { title: "Full Package", desc: "Home inspection, thermal imaging and sewer scope booked together at a bundled rate." },
    ],
    about: (n) => `${n} inspects homes for people who are about to spend more money than they ever have on anything. That means the report reads like English, the photos show exactly where the problem is, and the priority list separates "fix this before you move in" from "budget for this in a year." We don't sell repairs and we don't get referrals from contractors, so there's nothing to gain by finding problems that aren't there.`,
    intro: (n) => `${n} inspects homes roof to foundation with photos, plain English and the report in your inbox the same evening.`,
    team: [
      { name: "Lead Inspector", role: "Structure & Systems" },
      { name: "Inspector", role: "Roof, Attic & Crawlspace" },
      { name: "Office", role: "Scheduling & Reports" },
    ],
    news: [
      { title: "What buyers miss most", excerpt: "Gutters, grading and the drainage that runs toward the house — three cheap fixes that turn into five-figure repairs." },
      { title: "Pre-listing season open", excerpt: "Sellers listing this spring can inspect first and keep the negotiation on their own terms." },
    ],
    captions: ["Roof, checked up close", "The panel, dead-front off", "Thermal view of a wet wall", "Foundation, photographed", "Crawlspace, honestly described", "Report in your inbox tonight"],
  },

  /* ── Insurance & Financial ──────────────────────────────────────── */
  "Insurance & Financial": {
    taglines: [
      "Coverage that's explained before it's sold.",
      "The paperwork nobody reads, handled by somebody who does.",
      "You should know what you own and what it costs.",
    ],
    services: [
      { name: "Auto & Home Coverage", desc: "Policies compared across carriers, with the deductibles and exclusions read out loud before you sign.", price: "free quote" },
      { name: "Life & Disability", desc: "Term, whole life and disability coverage sized to your actual obligations, not a sales script.", price: "by quote" },
      { name: "Business & Farm Policies", desc: "Liability, property, workers' comp and farm packages matched to what you actually own and do.", price: "by quote" },
      { name: "Claims Help", desc: "We file the claim with you, follow it and argue with the adjuster when the number comes back wrong.", price: "included" },
      { name: "Retirement Planning", desc: "IRAs, rollovers and simple strategies explained without jargon, with the fee stated in writing.", price: "fee-based" },
      { name: "Annual Review", desc: "Once a year we sit down and check the coverage still fits your life — houses change, so do policies.", price: "free" },
    ],
    faqs: [
      { q: "Do you cost more than going direct?", a: "Often less, sometimes more — it depends which carrier fits your file. We quote several and show you the comparison, including the one we'd pick for ourselves." },
      { q: "What happens when I file a claim?", a: "You call us, not a hotline. We file it with you, follow the adjuster and stay on it until the check clears. That's the entire reason to have an agent." },
      { q: "How do advisors get paid?", a: "Insurance is commission-paid by the carrier, disclosed in writing. Planning work is a flat fee or a percentage you approve before anything starts." },
      { q: "Can you review policies I already have?", a: "Yes, and it's free. Plenty of people are paying for coverage they don't need and missing coverage they do. We'll tell you which is which." },
    ],
    specials: [
      { title: "Free Policy Review", desc: "Bring your current declarations pages and we'll check the coverage, the deductibles and the price against the market." },
      { title: "Bundle Check", desc: "Auto, home and life reviewed together — bundling discounts found, or an honest note that you're already better off." },
    ],
    about: (n) => `${n} is a local agency that reads the policies it sells and answers its own phone. We quote across carriers instead of pushing one, explain exclusions before you need them, and handle claims as a participant rather than a forwarding address. The annual review exists because life changes faster than renewals do, and a policy that fit five years ago rarely still does.`,
    intro: (n) => `${n} handles insurance and financial planning for local families and businesses — real quotes, plain explanations and help when you file a claim.`,
    team: [
      { name: "The Agent", role: "Owner & Licensed Agent" },
      { name: "Account Manager", role: "Policies & Renewals" },
      { name: "Claims", role: "Filing & Follow-Up" },
    ],
    news: [
      { title: "Rate changes coming", excerpt: "Carriers have filed new rates for the season. Let us re-shop your coverage before the renewal does it for you." },
      { title: "Storm season checklist", excerpt: "Photos of your roof, receipts for big purchases and an updated inventory — three things that make a claim ten times easier." },
    ],
    captions: ["Declarations page, read aloud", "Quotes side by side", "Farm and equipment coverage", "Claim filed together", "Annual review, booked", "The paperwork, explained"],
  },

  /* ── Funeral & Memorial ─────────────────────────────────────────── */
  "Funeral & Memorial": {
    taglines: [
      "Whatever you need, whenever you call.",
      "Every price in writing. Every question welcome.",
      "We handle the arrangements so your family can be a family.",
    ],
    services: [
      { name: "Traditional Funeral", desc: "Visitation, service, casket and coordination with the church, the cemetery and the florist.", price: "from $6,400" },
      { name: "Cremation Services", desc: "Simple or with a service before or after, and the price on one page with nothing added later.", price: "from $1,895" },
      { name: "Memorial Gathering", desc: "A celebration of life at the chapel, a hall or the family home, with us coordinating the logistics.", price: "from $2,200" },
      { name: "Pre-Planning", desc: "Plan and fund arrangements ahead so decisions are made calmly instead of all at once.", price: "free consult" },
      { name: "Veterans & Honor Services", desc: "Military honors coordinated with the honor guard, the flag and the markers the family is entitled to.", price: "included" },
      { name: "Aftercare Support", desc: "Death certificates, benefit claims, notary and grief resources — the paperwork nobody warns you about.", price: "included" },
    ],
    faqs: [
      { q: "What do we do first?", a: "Call us at any hour. We'll guide the next step — the transfer, the doctor's certification, the documents — and tell you what can wait until tomorrow, because most of it can." },
      { q: "How much will this cost?", a: "We publish itemized prices and go through them with you before any decision. Nothing is added afterward that wasn't on the page you signed." },
      { q: "Can we have a service at home or church?", a: "Yes. We coordinate with churches, halls and family homes, handle the logistics and stay available through the service." },
      { q: "Do you help with paperwork?", a: "We file the death certificates, order the copies, coordinate with insurance and Social Security, and help with veterans' benefits. It's included, not an upsell." },
    ],
    specials: [
      { title: "Pre-Planning Consultation", desc: "Decide and fund arrangements ahead of time at today's prices, with the plan reviewable and transferable." },
      { title: "Veterans Honors", desc: "Honor guard coordination, flag presentation and marker arrangements at no additional cost." },
    ],
    about: (n) => `${n} has been called at every hour and in every season, and the work has never really been about the service — it's about the family standing in front of us on the worst week of their lives. Every price is in writing before a decision is made, every question is welcome, and the aftercare continues long after the last guest has gone home. We answer at two in the morning, because funerals don't keep office hours.`,
    intro: (n) => `${n} is a family-owned funeral home offering traditional services, cremation, memorials and pre-planning — with prices in writing and someone available around the clock.`,
    team: [
      { name: "Funeral Director", role: "Arrangements & Services" },
      { name: "Licensed Embalmer", role: "Preparation & Care" },
      { name: "Family Services", role: "Aftercare & Paperwork" },
    ],
    news: [
      { title: "Pre-planning for veterans", excerpt: "Military honors, markers and benefits can be arranged ahead of time. Ask us before you need to." },
      { title: "Paying for a funeral", excerpt: "Insurance assignments, state benefits and payment schedules explained plainly — with no obligation to choose us." },
    ],
    captions: ["The chapel, quiet", "Arrangements made together", "It's in writing", "Military honors", "Aftercare paperwork, handled", "Family, looked after"],
  },

  /* ── Nonprofits & Charities ─────────────────────────────────────── */
  "Nonprofits & Charities": {
    taglines: [
      "Small money, big work, no waste.",
      "Every dollar does something you can watch.",
      "Show up, give, or both — the need is right here.",
    ],
    services: [
      { name: "Direct Assistance", desc: "Food, supplies and emergency help delivered to the people who need it, without a maze to walk through.", price: "free" },
      { name: "Weekly Distribution", desc: "Set hours and set locations every week, because hunger doesn't respect a monthly calendar.", price: "free" },
      { name: "Volunteer Program", desc: "Shifts every week, including family-friendly Saturdays and group projects for teams.", price: "free" },
      { name: "Donation Pickup", desc: "Food, clothing and household goods collected from homes and businesses on a scheduled route.", price: "free" },
      { name: "Partner Referrals", desc: "We connect people to housing, medical and utility assistance programs in the same building or on the same call.", price: "free" },
      { name: "Corporate Sponsorship", desc: "Business partnerships with fill-a-truck events, sponsorship tiers and a report on what the money did.", price: "by sponsor" },
    ],
    faqs: [
      { q: "How do I get help?", a: "Come to a distribution site during posted hours — bring an ID if you have one, but come either way. Nobody is turned away for paperwork." },
      { q: "Where does the money go?", a: "Program spending is posted monthly: food purchased, pounds distributed, families served. Overhead stays deliberately small." },
      { q: "Can I volunteer with my kids or my team?", a: "Yes. Saturday shifts are family-friendly, and we host group projects for companies, churches and schools regularly." },
      { q: "Do you take food donations?", a: "We do, and we'll pick up. Shelf-stable, fresh produce and restaurant surplus are all useful — call and we'll schedule a route." },
    ],
    specials: [
      { title: "Fill-a-Truck", desc: "Running the first Saturday of every month — bring a bag, help sort, or organize a team for the morning." },
      { title: "Monthly Giving", desc: "A small monthly gift sustains the pantry through the slow months. Every recurring donor gets the spending report." },
    ],
    about: (n) => `${n} works on the theory that nobody should have to explain their worst week to a stranger in order to eat. Distribution runs on set hours, the numbers get published monthly, and volunteers do the work shoulder to shoulder with the people they're helping. We take the food, we take the help, and we report exactly what happened to it.`,
    intro: (n) => `${n} is a community nonprofit running weekly distributions, volunteer shifts and donation pickups — with the numbers published monthly.`,
    team: [
      { name: "Executive Director", role: "Programs & Partners" },
      { name: "Pantry Coordinator", role: "Distribution & Inventory" },
      { name: "Volunteer Lead", role: "Shifts & Group Projects" },
    ],
    news: [
      { title: "This month's distribution", excerpt: "Weekly hours and sites are posted — new families are welcome, and no appointment is needed." },
      { title: "Fill-a-Truck morning", excerpt: "The first Saturday of the month needs drivers, sorters and strong backs. Bring the kids; there's a job for everybody." },
    ],
    captions: ["Boxes packed and ready", "Distribution morning", "Sorted and counted", "Volunteers, first shift", "The numbers, posted monthly", "Delivered to the door"],
  },

  /* ── Mobile Services ────────────────────────────────────────────── */
  "Mobile Services": {
    taglines: [
      "We bring the shop to your driveway.",
      "Your car never moves. The work still gets done.",
      "Booked in hours. Done in your driveway.",
    ],
    services: [
      { name: "At-Home Service", desc: "We arrive with water, power and equipment, work in your driveway or lot, and leave it cleaner than we found it.", price: "from $149" },
      { name: "Monthly Maintenance Plans", desc: "The same crew on the same day each month, at a rate below the one-off price.", price: "from $99/mo" },
      { name: "Fleet & Property Contracts", desc: "Offices, apartments and jobsites serviced on a fixed route with a single invoice per property.", price: "by contract" },
      { name: "Interior & Exterior Packages", desc: "Inside and out in one visit, with the before-and-after photos sent before we pull out.", price: "from $249" },
      { name: "Emergency Same-Day", desc: "A slot held every day for the spill, the smell or the weekend guests arriving in three hours.", price: "call" },
      { name: "Commercial Accounts", desc: "Badge-checked crews, insurance certificates on file and scheduling that respects your business hours.", price: "net-30" },
    ],
    faqs: [
      { q: "Do you need water or power from me?", a: "No. The van carries its own water, power and equipment, which is why we can work anywhere with enough space to park." },
      { q: "How big a window should I plan for?", a: "Two hours. The night before, you get a text with the arrival window, and another one when we're twenty minutes out." },
      { q: "What if it rains?", a: "Light rain is usually fine; heavy weather gets rescheduled the same week at no charge. You'll get the call, not the other way around." },
      { q: "Do you do commercial properties?", a: "Yes — apartments, offices, dealerships and jobsites on a route. Contracts come with insurance certificates and net-30 invoicing." },
    ],
    specials: [
      { title: "Neighborhood Route Days", desc: "Book for your street's route day and the visit comes in at a lower rate than a one-off call." },
      { title: "Monthly Plan", desc: "Same crew, same day each month, at a plan rate — and you never think about it again." },
    ],
    about: (n) => `${n} is a mobile crew that brings everything with it: water, power, equipment and enough of a schedule to arrive when the text said. Routes run by neighborhood so we can get to more houses in a day, which is why the pricing beats a shop visit. What doesn't change is the work — the same people, the same checklist and photos before we leave.`,
    intro: (n) => `${n} brings the shop to you — at-home service with water, power and equipment aboard, booked in two-hour windows.`,
    team: [
      { name: "Owner-Operator", role: "Route & Service" },
      { name: "Service Tech", role: "Interior & Exterior" },
      { name: "Scheduling", role: "Routes & Contracts" },
    ],
    news: [
      { title: "New route days added", excerpt: "Two more neighborhoods are on the route this month — check your street's day and grab a slot." },
      { title: "Commercial accounts open", excerpt: "Fleet and property schedules for the season are being set now, with net-30 terms available." },
    ],
    captions: ["Van, doors open", "Everything we need aboard", "Booked in a two-hour window", "Text when we're close", "Before and after, sent", "Route day on your street"],
  },

  /* ── Distillery & Spirits ───────────────────────────────────────── */
  "Distillery & Spirits": {
    taglines: [
      "Grain, cane, copper and time. Nothing else.",
      "Bottled where you're standing.",
      "Small batches, real barrels, no shortcuts.",
    ],
    services: [
      { name: "Tastings", desc: "A guided flight through the current releases with somebody who actually made them.", price: "$15" },
      { name: "Distillery Tours", desc: "The still, the mash, the barrels and the math behind a bottle, walked through in forty-five minutes.", price: "$20" },
      { name: "Bottle Sales", desc: "Everything in the tasting room is for sale at the gate, including the releases that never leave the building.", price: "varies" },
      { name: "Barrel Program", desc: "Pick a barrel, follow it and take the bottles when it's ready — or split it with friends.", price: "by barrel" },
      { name: "Private Events", desc: "Tastings and celebrations in the rickhouse or the courtyard, with a hosted bar built from our own shelves.", price: "from $600" },
      { name: "Cocktail Classes", desc: "Two hours behind the bar learning three drinks properly, with the recipes and the bottles to take home.", price: "$65" },
    ],
    faqs: [
      { q: "Do you ship bottles?", a: "Where state law allows, yes — otherwise we can hold bottles for pickup or point you at the stores that carry us. We'll be honest about your state's rules." },
      { q: "Can we bring kids?", a: "Yes, with a parent — the tour is a factory tour and they get bottled soda at the counter. The tasting is strictly twenty-one and up with ID." },
      { q: "What's the barrel program?", a: "You select a barrel after tasting at the rickhouse, we store and tend it, and when it's ready you get your bottles labeled with your name." },
      { q: "Do you do private events?", a: "The rickhouse and courtyard both book for parties and company nights, with a hosted bar and a tour if you want one." },
    ],
    specials: [
      { title: "Tasting Flight", desc: "Four pours through the current releases, hosted by the stillhouse, with bottles discounted on the day." },
      { title: "Barrel Pick", desc: "Taste from thieving samples, pick your barrel and take the yield when it's ready — labeled with your name." },
    ],
    about: (n) => `${n} distills on copper you can see from the tasting room counter, using grain and cane from around here and barrels that get honest time rather than help. Small batches mean variation, and variation is the point: the barrel we picked last year is not the one you'll taste this year, and we'll tell you exactly why. The gate sells bottles, the tasting room explains them, and the still does neither.`,
    intro: (n) => `${n} is a small craft distillery — tastings, tours and bottle sales at the gate, plus a barrel program and private events.`,
    team: [
      { name: "Head Distiller", role: "Mash & Cuts" },
      { name: "Tasting Room Lead", role: "Tastings & Tours" },
      { name: "Barrel Master", role: "The Rickhouse" },
    ],
    news: [
      { title: "New release available", excerpt: "The latest small batch is bottled and on the shelf at the gate — limited barrels, so it won't last the season." },
      { title: "Barrel program intake", excerpt: "A few barrels are available to reserve this quarter. Come taste at the rickhouse before they're spoken for." },
    ],
    captions: ["The copper pot still", "Thieving sample, straight from the barrel", "Barrels, resting", "Bottled at the gate", "Tasting flight, hosted", "Rickhouse private night"],
  },
};
