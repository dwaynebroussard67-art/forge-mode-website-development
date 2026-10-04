import type { IndustryCopy } from "../lib/types";

/* ── Per-vibe copy — expansion wave 4 ─────────────────────────────────
 * Eighteen voices for wave 4. An inspector who writes for buyers reads
 * nothing like one who climbs under slabs; a food bank counting pounds
 * reads nothing like a mentoring charity telling a story; a hype
 * distillery with an allocation list reads nothing like the farm that
 * grows its own cane.
 *
 * Anything omitted falls through to that industry's base copy in
 * src/data/industryCopyExpansion3.ts.                               */

export const VIBE_COPY_EXPANSION3: Record<string, Partial<IndustryCopy>> = {
  /* ── Home Inspection ────────────────────────────────────────────── */
  "inspect-open-report": {
    taglines: ["Photos of everything. Jargon in none of it.", "The report lands tonight, not next week.", "Findings first. Sales pitch never."],
    services: [
      { name: "Full Home Inspection", desc: "Three hours on site — roof, attic, crawlspace, systems and the safety items — with a photo of every finding.", price: "$425" },
      { name: "Same-Day Report", desc: "A room-by-room report with photos, in your inbox by nine the same evening, prioritized by what matters first.", price: "included" },
      { name: "Thermal Imaging Pass", desc: "An infrared look at insulation gaps, hidden moisture and warm breakers that visual inspection misses.", price: "add-on $95" },
      { name: "Sewer Scope", desc: "A camera run down the lateral to catch roots and bellies while you can still negotiate over them.", price: "add-on $150" },
      { name: "Repair Cost Notes", desc: "Ballpark numbers for the big findings — not a contractor quote, just a reality check on scale.", price: "included" },
      { name: "Walk-Along Q&A", desc: "Two hours of you following us around with a flashlight and as many questions as you want to ask.", price: "included" },
    ],
    faqs: [
      { q: "When exactly do I get the report?", a: "By nine the same night, every time. Photos are laid out room by room and the summary at the top tells you what to fix now, what to fix this year and what to watch." },
      { q: "How do you write it?", a: "Like a person talking to a person. If a sentence needs a dictionary, we rewrite it — the buyer is the audience, not the realtor." },
      { q: "Are you affiliated with a repair company?", a: "No, and we never will be. We don't sell repairs, we don't take contractor referrals and we don't get paid by anyone but you." },
      { q: "What if the house is in rough shape?", a: "Then the report is longer and the summary matters more. We'll tell you plainly which problems are deal-breakers and which are just Monday." },
    ],
    specials: [
      { title: "Report Preview", desc: "Ask for a sample report before you book and see exactly what lands in your inbox." },
      { title: "Buyer Bundle", desc: "Full inspection, thermal imaging and sewer scope booked together at one bundled price." },
    ],
    about: (n) => `${n} inspects houses for buyers who are about to make the largest purchase of their lives and deserves a report they can actually read. Photos for every finding, plain English throughout, a priority list at the front and the whole thing in the inbox by nine o'clock. No repair side-business, no contractor referrals, no reason to find problems that don't exist.`,
    intro: (n) => `${n} inspects homes roof to foundation and delivers a photo-documented report, in plain English, the same evening.`,
    captions: ["Every finding, photographed", "Roof, up close", "Report in your inbox by nine", "Thermal view of a wet wall", "Walk-along with questions", "Plain English, all of it"],
  },
  "inspect-foundation-first": {
    taglines: ["Kitchens are pretty. Foundations are expensive.", "We look under the house first.", "Slab, piers, drainage, gutters. Then the rest."],
    services: [
      { name: "Structural Inspection", desc: "Slab, piers, beams, sill plates and the door frames that stopped closing — photographed and measured.", price: "from $475" },
      { name: "Drainage & Grading Review", desc: "Where the water goes when it rains, why the corner of the house smells like that, and what to do about it.", price: "add-on $150" },
      { name: "Thermal Imaging", desc: "Moisture, insulation failures and electrical hot spots, read through the walls with an infrared camera.", price: "included" },
      { name: "Pier & Beam Crawlspace", desc: "Crawling it, photographing it and telling you honestly whether the shims are holding or whether this is a repour.", price: "included" },
      { name: "Repair Reality Check", desc: "Real numbers for the big-ticket repairs, so you can negotiate with a figure instead of a feeling.", price: "included" },
      { name: "Pre-Offer Walkthrough", desc: "A quick structural read before you write the offer, so you know what you're walking into.", price: "$250" },
    ],
    faqs: [
      { q: "Do you specialize in older houses?", a: "That's most of our work — pier-and-beam, slab-on-grade and everything that got added to a house in 1974 without telling the county." },
      { q: "What does thermal imaging show?", a: "Things the eye can't: water sitting behind a wall, insulation someone swore went in, and breakers warming up under load. It's included, not an upsell." },
      { q: "Will you tell me if it's a money pit?", a: "Honestly and early. We'll rank the findings by cost and urgency, and you can decide whether the number still works for you." },
      { q: "Do you recommend repair companies?", a: "We can name a couple of licensed engineers and foundation contractors we've seen do honest work, and we make clear we have no financial relationship with any of them." },
    ],
    specials: [
      { title: "Thermal Imaging Included", desc: "Every inspection carries an infrared pass at no extra cost, because the expensive leaks are the ones you can't see." },
      { title: "Pre-Offer Walkthrough", desc: "A short structural read before you write the offer, so the offer accounts for what's actually there." },
    ],
    about: (n) => `${n} climbs under houses for a living, which is why the first thing we look at is never the kitchen. Slab, piers, drainage and the things that cost five figures get measured, photographed and explained before anything cosmetic comes up. We carry a thermal camera on every job, we know the difference between a hairline and a problem, and we'll tell you when a crack is nothing more than the paint.`,
    intro: (n) => `${n} is a structural and drainage-focused home inspector — thermal imaging on every job and honest numbers on the expensive repairs.`,
    captions: ["Under the house, first", "Piers, photographed", "Drainage, traced", "Thermal pass, included", "Cracks, measured", "Real repair numbers"],
  },
  "inspect-before-you-buy": {
    taglines: ["You can ask anything. That's the whole point.", "First house? We'll walk it with you.", "No question is too basic. We answer all of them anyway."],
    services: [
      { name: "Walk-Along Inspection", desc: "Two and a half hours with you in the house, explaining each system as we reach it — nothing happens behind a closed door.", price: "$395" },
      { name: "First-Time Buyer Briefing", desc: "A fifteen-minute call before the inspection about what we check, what we don't, and what the report will look like.", price: "free" },
      { name: "Question List Support", desc: "We'll help you build the list of things to ask the seller about afterward — permits, repairs, warranties.", price: "included" },
      { name: "Pre-Offer Walkthrough", desc: "A quick read before you write the offer, for houses you're serious about and weekends that are almost gone.", price: "$225" },
      { name: "Thermal & Moisture Pass", desc: "An infrared check for hidden water and insulation gaps, because new buyers get surprised by old leaks.", price: "add-on $85" },
      { name: "Post-Inspection Call", desc: "A phone call after you've read the report, to go through anything you didn't understand the first time.", price: "included" },
    ],
    faqs: [
      { q: "Can my parents come too?", a: "Absolutely — plenty of first-time buyers bring a parent, and four eyes on the crawlspace hatch never hurts. The more people who understand the house, the better." },
      { q: "What if I don't understand the report?", a: "Call us. We walk through it line by line on the phone, and there is no charge and no limit on how many questions you get to ask." },
      { q: "Should I be worried about every little thing?", a: "No. Every house has a list. Part of our job is sorting the list into fix-now, fix-later and normal-for-this-age." },
      { q: "Do you work for my realtor?", a: "No — you hire us, we work for you, and we don't accept referrals from agents who expect a soft report in return. We'll say that to their face." },
    ],
    specials: [
      { title: "First-Time Buyer Briefing", desc: "A free call before the inspection to explain what we look at and what the report means." },
      { title: "Questions Welcome", desc: "No charge for callbacks about your report — ask until it all makes sense." },
    ],
    about: (n) => `${n} inspects houses for people who've never bought one before, which is a different job than inspecting for an investor. You walk along the whole time, ask every question as it comes up, and get the report explained again on the phone afterwards without anyone acting like it's a bother. The point isn't to scare you out of the house — it's to send you in with your eyes open.`,
    intro: (n) => `${n} walks first-time buyers through the whole inspection, answering everything on site and again afterwards — no question charged twice.`,
    captions: ["Walk along, ask everything", "Systems, explained on site", "First house nerves", "Thermal pass, optional", "Report, walked through", "Phone call, no rush"],
  },

  /* ── Insurance & Financial ──────────────────────────────────────── */
  "finance-hometown-agency": {
    taglines: ["You call, we answer. That's the product.", "Quotes from several carriers, one honest comparison.", "The office on the corner, not the 800 number."],
    services: [
      { name: "Auto Insurance", desc: "Quoted across carriers with the deductibles and exclusions read out loud, not skimmed past.", price: "free quote" },
      { name: "Home & Flood", desc: "Homeowners, flood and wind policies for the weather this parish actually gets.", price: "free quote" },
      { name: "Life Insurance", desc: "Term and whole-life options sized to your mortgage, your kids and your income — not to a commission chart.", price: "by quote" },
      { name: "Farm & Equipment", desc: "Barns, tractors, livestock and liability, written by somebody who's walked a cane field.", price: "by quote" },
      { name: "Claims Help", desc: "You file with us in the office and we chase the adjuster ourselves until the check clears.", price: "included" },
      { name: "Annual Coverage Review", desc: "Once a year we re-check the policies against your life and re-shop if the market moved.", price: "free" },
    ],
    faqs: [
      { q: "Can I still bundle and save?", a: "Usually yes — auto, home and life quoted together and compared side by side. If your current bundle is genuinely better, we'll say so." },
      { q: "What happens on a claim?", a: "You call the office during business hours or the emergency line after, and we file it together. We don't hand you an 800 number and wish you luck." },
      { q: "Do you write flood policies?", a: "Yes, including the ones people buy right before a storm and the ones they should have bought two years ago. We'll quote the real number." },
      { q: "Can you look at what I already have?", a: "Bring the declarations pages in and we'll review them for free — coverage, deductibles and price against the current market." },
    ],
    specials: [
      { title: "Free Policy Review", desc: "Bring your declarations pages and we'll check coverage and pricing against the market at no charge." },
      { title: "Multi-Policy Discount", desc: "Auto, home and life written together get the carriers' bundling discounts plus our own office discount." },
    ],
    about: (n) => `${n} has been the office on the corner since 1978, and the reason people walk in is that somebody here picks up the phone when their kitchen is under water. We quote several carriers, explain the exclusions before you need them and handle the claim as a participant rather than a forwarding address. If a policy in your hand is better than anything we can write, we'll tell you — and you'll come back when it isn't.`,
    intro: (n) => `${n} is an independent insurance agency quoting auto, home, farm and life coverage from multiple carriers — and answering the phone at claim time.`,
    captions: ["Declarations, read aloud", "Quotes, side by side", "Farm and equipment covered", "Claim filed together", "Office on the corner", "Annual review, free"],
  },
  "finance-wealth-steward": {
    taglines: ["Fees in writing. Plans in decades.", "No commissions, no products, no surprises.", "The fee is published on this page."],
    services: [
      { name: "Retirement Planning", desc: "A written plan projecting income, taxes and health costs through retirement, stress-tested for a bad decade.", price: "flat fee" },
      { name: "Fee-Only Portfolio Management", desc: "A portfolio built for your timeline and managed for an asset-based fee published on this page.", price: "0.75%/yr" },
      { name: "Rollover & Consolidation", desc: "Old 401(k)s gathered, analyzed for fees and moved deliberately — not sold into an annuity.", price: "flat fee" },
      { name: "Tax-Aware Withdrawals", desc: "Which account to draw from in which order, planned with your CPA instead of discovered in April.", price: "included" },
      { name: "Estate Coordination", desc: "Beneficiaries, titling and documents, coordinated with your attorney so the plan actually works when it's needed.", price: "included" },
      { name: "Annual Review", desc: "One long meeting a year and short calls whenever something changes — a job, an inheritance, a diagnosis.", price: "included" },
    ],
    faqs: [
      { q: "How are you paid?", a: "Two ways only: a flat fee for planning work and a published asset-based fee for managing money. No commissions, no product sales, no referral kickbacks." },
      { q: "What's the minimum?", a: "Assets under management has a floor, but planning-only engagements are available without one. If we're not the right fit, we'll say so in the first call." },
      { q: "Are you a fiduciary?", a: "Yes, in writing, all the time — not just when a rule requires it. It's in the engagement letter you sign." },
      { q: "Do you sell annuities or insurance?", a: "No. If you need insurance, we'll refer you to an independent agent and take nothing from the transaction." },
    ],
    specials: [
      { title: "Introductory Call", desc: "Thirty minutes at no cost to see whether we're a fit — and an honest answer either way." },
      { title: "Fee Schedule", desc: "Published on the site, not quoted privately. You'll know the cost before a plan is started." },
    ],
    about: (n) => `${n} does fee-only planning work for people who want to understand what they own and why. The engagement starts with a published fee schedule and a written plan, not a product pitch; the portfolio is built for the timeline you actually have; and the withdrawal strategy gets built with your CPA instead of sprung on you in April. Nobody here is paid by the sale of anything.`,
    intro: (n) => `${n} is a fee-only fiduciary advising on retirement, investments and estate coordination — with the fee published and no commissions anywhere.`,
    captions: ["The plan, in writing", "Fees published, not quoted", "Rollover, analyzed first", "Withdrawal order, planned", "Annual review, unhurried", "Fiduciary, all the time"],
  },
  "finance-ledger-and-tax": {
    taglines: ["Books closed by the tenth. Taxes filed without panic.", "Flat monthly bookkeeping. No surprise invoices.", "Small business only — we know your problems."],
    services: [
      { name: "Monthly Bookkeeping", desc: "Reconciled accounts, categorized transactions and a monthly packet you can hand to a lender.", price: "from $325/mo" },
      { name: "Payroll & Filings", desc: "Payroll runs, direct deposit, quarterly filings and W-2s, handled on schedule without you chasing it.", price: "from $85/mo" },
      { name: "Business Tax Returns", desc: "Partnership, S-corp and sole-prop returns prepared and filed, with the extension decision made early.", price: "from $750" },
      { name: "Personal Tax Returns", desc: "Individual returns with the schedules that come from owning a business, done right the first time.", price: "from $295" },
      { name: "Quarterly Estimates", desc: "Estimated payments calculated so April isn't a crisis and penalties aren't a line item.", price: "included" },
      { name: "Cleanup & Catch-Up", desc: "Behind by a year or three? We reconcile it, file it and get you current without judgment.", price: "quoted" },
    ],
    faqs: [
      { q: "What does the monthly fee cover?", a: "Reconciliation, categorization, financial statements and a short call every month. Payroll and quarterly taxes are separate and priced on this page." },
      { q: "Do I need to bring a shoebox?", a: "No — we work out of your bank feeds and receipts app. If you're on paper, we'll get you set up in the first month." },
      { q: "Can you fix previous years?", a: "Yes. Catch-up work is common and quoted before we start. We've seen worse than yours, and we don't lecture." },
      { q: "Will you file an extension?", a: "If the numbers aren't ready, we'll extend rather than guess — and tell you the estimated payment so penalties stay small." },
    ],
    specials: [
      { title: "Year-End Cleanup", desc: "December cleanup for business owners who'd rather not repeat last April — quoted up front, done before January." },
      { title: "New Business Setup", desc: "Entity choice, EIN, accounting setup and a first-year tax map for people starting a business this year." },
    ],
    about: (n) => `${n} keeps books and files taxes for small business owners, which means we've seen every version of a year gone sideways and none of it shocks us. Monthly work closes by the tenth, payroll never misses a filing, estimates get calculated so April is boring, and catch-up jobs get quoted before they start instead of billed by the hour afterward.`,
    intro: (n) => `${n} handles bookkeeping, payroll and tax returns for small businesses — flat monthly fees, deadlines tracked and catch-up work quoted honestly.`,
    captions: ["Books closed by the tenth", "Payroll filed on time", "Quarterly estimate, calculated", "Cleanup, no judgment", "Return filed without panic", "The packet, lender-ready"],
  },

  /* ── Funeral & Memorial ─────────────────────────────────────────── */
  "funeral-quiet-service": {
    taglines: ["Call anytime. We mean the anytime part.", "Everything itemized before you choose anything.", "You shouldn't have to comparison-shop while grieving."],
    services: [
      { name: "Arrangement Conference", desc: "A sit-down with the director — no sales pressure, a printed price list and as much time as the family needs.", price: "no charge" },
      { name: "Traditional Funeral Service", desc: "Visitation, service and graveside coordination with the church, the cemetery and the florist.", price: "from $6,400" },
      { name: "Cremation with Service", desc: "Cremation arranged around a service before or after, with the urn options shown plainly.", price: "from $2,450" },
      { name: "Direct Cremation", desc: "A simple, dignified cremation with straightforward paperwork and no ceremony attached unless you want one.", price: "$1,895" },
      { name: "Pre-Planning", desc: "Write down instructions and fund them at today's prices, reviewable and transferable if you move.", price: "free consult" },
      { name: "Aftercare Paperwork", desc: "Death certificates, insurance claims, Social Security and veterans' benefits handled by us after the service.", price: "included" },
    ],
    faqs: [
      { q: "Can we call at three in the morning?", a: "Yes, and we answer. Someone will guide the next steps and tell you honestly what can wait until daylight, because most of it can." },
      { q: "How do we know the price?", a: "You're handed a printed, itemized list before any decisions are made. Nothing gets added afterward that wasn't on that page." },
      { q: "Do you offer payment plans?", a: "Yes, and we'll also help you find insurance policies and benefits you may not know exist. Nobody is turned away over timing." },
      { q: "Can we do a service without embalming?", a: "Often yes, depending on timing and the service chosen. We'll explain the requirements honestly rather than selling around them." },
    ],
    specials: [
      { title: "Itemized Price List", desc: "Published and handed over at the arrangement conference — the same list for every family." },
      { title: "Pre-Planning Consultation", desc: "Record your wishes and fund them ahead, at today's prices, with nothing due to discuss it." },
    ],
    about: (n) => `${n} exists to make one of the worst weeks of a family's life a little less administrative. Arrangements start with a printed price list and a director who stays quiet while you think. Everything after — the certificates, the insurance calls, the benefits nobody tells you about — is handled by us while the family is busy being a family. Someone answers the phone at any hour.`,
    intro: (n) => `${n} is a family funeral home with transparent, itemized pricing and someone available at any hour — arrangements without pressure.`,
    captions: ["The chapel, prepared", "Price list, in hand", "Arrangements, unhurried", "Answered at any hour", "Aftercare, handled", "Family, left to grieve"],
  },
  "funeral-legacy-house": {
    taglines: ["Serving this town since 1946.", "Three generations of the same family, in the same rooms.", "The guest books go back seventy years."],
    services: [
      { name: "Traditional Funeral", desc: "Full visitation and service in our chapel or your church, with our family standing beside yours throughout.", price: "from $6,900" },
      { name: "Chapel & Visitation Rooms", desc: "Two visitation rooms and a chapel that seats 220, available without renting anywhere else.", price: "included" },
      { name: "Monument & Cemetery Coordination", desc: "Headstones, markers, vaults and cemetery arrangements handled with the families who run them.", price: "by arrangement" },
      { name: "Cremation & Memorial", desc: "Cremation with a memorial service in the chapel or a graveside gathering, whichever fits your family.", price: "from $2,650" },
      { name: "Pre-Planning", desc: "Third-generation pre-planning: lock in today's prices and leave instructions your children will actually find.", price: "free consult" },
      { name: "Legacy & Memorial Video", desc: "Photographs gathered into a tribute film, and a memorial book scanned and bound for the family.", price: "from $295" },
    ],
    faqs: [
      { q: "How long have you been here?", a: "Since 1946 — the same family, the same building, three generations of directors. The guest books in the hall go back to the first service." },
      { q: "Can we hold a service at our church?", a: "Of course. We coordinate with every church in the parish, handle the logistics and bring the same staff you'd have here." },
      { q: "Do you handle monuments?", a: "Yes, including placement and inscriptions, coordinated with the cemetery directly so the family makes one set of phone calls, not five." },
      { q: "Will you help with veterans' benefits?", a: "Every time. Honor guard, the flag, the marker and the paperwork — there is no charge, and it's some of the most important work we do." },
    ],
    specials: [
      { title: "Pre-Planning 70 Years In", desc: "Lock in today's prices with the same family who has been here since 1946, transferable if you ever move." },
      { title: "Memorial Film & Book", desc: "Gather the photographs and we'll build a tribute film and a bound memorial book the family keeps." },
    ],
    about: (n) => `${n} has served this town since 1946 — same family, same building, same phone number, across three generations of directors. Most of the families who call have been in these rooms before, and the guest books in the hall go back decades. We coordinate with the churches, the cemetery and the monument companies, handle the veterans' honors at no charge, and stay available for the paperwork long after the service.`,
    intro: (n) => `${n} is a third-generation funeral home serving the parish since 1946 — chapel, visitation rooms, monuments and veterans' honors.`,
    captions: ["The chapel since 1946", "Guest books, decades deep", "Visitation room, ready", "Monuments coordinated", "Veterans' honors", "Three generations, same family"],
  },
  "funeral-simple-farewell": {
    taglines: ["One page. Every price. No salespeople.", "Cremation arranged with dignity and without the upsell.", "Available 24 hours. Priced before you call."],
    services: [
      { name: "Direct Cremation", desc: "Transfer into our care, the required permits and the cremation itself — the cremated remains returned in a simple urn.", price: "$1,495" },
      { name: "Cremation with Gathering", desc: "The direct cremation plus a memorial gathering at our chapel or yours, with us handling the setup.", price: "$2,195" },
      { name: "Simple Burial", desc: "Basic casket, transfer, documentation and graveside coordination without the showroom upsell.", price: "$3,450" },
      { name: "Immediate Transfer", desc: "Answered any hour, day or night, with the transfer into our care included in every price above.", price: "included" },
      { name: "Documentation & Copies", desc: "Death certificates ordered, permits filed and copies delivered to whoever needs them.", price: "included" },
      { name: "Veterans", desc: "Veterans' honors, flags and markers arranged through the VA at no additional charge to the family.", price: "included" },
    ],
    faqs: [
      { q: "Is this really the whole price?", a: "The prices above are the prices. State and local filing fees are itemized separately because they're not ours to set, and nothing else gets added." },
      { q: "Do I need to come in?", a: "For cremation arrangements, most of it can be completed by phone and email with signatures done electronically. If you'd rather come in, we're here." },
      { q: "Can we still have a service later?", a: "Yes, and families often do — a memorial dinner or graveside gathering weeks later. We'll help plan it whenever you're ready." },
      { q: "What about payment assistance?", a: "We'll help you find any benefits, insurance and assistance that applies before you pay anything. Payment schedules are available, quietly." },
    ],
    specials: [
      { title: "Published Pricing", desc: "Every service on one page at the top of this website — the same page you'll be handed in person." },
      { title: "Pre-Paid Plans", desc: "Lock in today's price and fund a simple plan in monthly installments, reviewable at any time." },
    ],
    about: (n) => `${n} arranges cremation and simple burial with the prices published on one page and no commissioned salespeople in the building. The transfer, the permits, the documentation and the veterans' benefits are all included in the number you see. Families who want a gathering can add one later, at a posted price, whenever they're ready instead of while they're standing in a showroom.`,
    intro: (n) => `${n} provides direct cremation and simple burial with every price published on one page — available 24 hours, no commissioned sales.`,
    captions: ["One page, every price", "Transfer, any hour", "Documents, filed for you", "A simple urn", "Veterans' honors, arranged", "Gathering later, when ready"],
  },

  /* ── Nonprofits & Charities ─────────────────────────────────────── */
  "nonprofit-open-hands": {
    taglines: ["Hunger doesn't take a month off.", "Pounds in, pounds out, posted every month.", "Nobody gets turned away. Not once."],
    services: [
      { name: "Weekly Food Distribution", desc: "Fresh produce, shelf-stable staples and protein handed out weekly at three sites, no appointment needed.", price: "free" },
      { name: "Emergency Food Boxes", desc: "A same-day box for a family who ran out before the next distribution — call and come.", price: "free" },
      { name: "Delivery to Homebound", desc: "Volunteer drivers bringing boxes to elderly and disabled neighbors every Thursday.", price: "free" },
      { name: "Mobile Pantry Stops", desc: "The trailer parks at rural sites twice a month so distance stops being the reason anyone goes hungry.", price: "free" },
      { name: "Backpack Program", desc: "Weekend food sent home with school kids who eat breakfast and lunch on campus during the week.", price: "free" },
      { name: "Donation Pickup", desc: "Food drives, restaurant surplus and garden overflow collected on a scheduled weekly route.", price: "free" },
    ],
    faqs: [
      { q: "What do I need to bring?", a: "An ID if you have one — and if you don't, come anyway. Nobody is turned away at the door for missing paperwork." },
      { q: "Where does my donation go?", a: "Food, fuel and the trailer. Overhead stays under ten percent and the monthly numbers are posted: pounds purchased, pounds distributed, families served." },
      { q: "Can I volunteer?", a: "Every week, including Saturday shifts that are fine for kids over eight. Sign up for a slot or just show up at seven on sorting mornings." },
      { q: "Do you take restaurant surplus?", a: "Yes, if it's been kept at temperature and can be picked up the same day. We'll set up a route with you." },
    ],
    specials: [
      { title: "Fill-a-Truck Saturday", desc: "First Saturday of the month — bring a bag of groceries, help sort for an hour, or organize a team." },
      { title: "Monthly Giving", desc: "Recurring gifts keep the pantry stocked through the slow months, and donors get the monthly spending report." },
    ],
    about: (n) => `${n} is a food bank that measures itself in pounds. Produce, staples and protein move through three weekly sites, a mobile route that hits the rural stops twice a month, and a backpack program that goes home with kids on Fridays. Nobody has to prove how bad it is to get help, and the numbers — collected, distributed, families served — get posted for every donor to read.`,
    intro: (n) => `${n} is a food bank running weekly distributions, a mobile pantry, emergency boxes and a school backpack program — with the numbers posted monthly.`,
    captions: ["Pounds in, pounds out", "Distribution, 9 AM", "Mobile pantry stop", "Boxes to the homebound", "Backpacks for Friday", "Numbers posted monthly"],
  },
  "nonprofit-the-mission": {
    taglines: ["Understand the problem, then decide what to do about it.", "Stories first. Numbers second. Both are published.", "Monthly giving is what makes the work possible."],
    services: [
      { name: "Youth Mentoring", desc: "One adult, one kid, one hour a week for a school year — with training and background checks on every mentor.", price: "free to join" },
      { name: "After-School Program", desc: "Homework help, meals and a safe room between three and six, every school day.", price: "free" },
      { name: "Family Support", desc: "Utility assistance, supplies and referrals to housing and medical programs when a family is one bill from trouble.", price: "free" },
      { name: "Scholarships", desc: "A fund that sends local students to technical school and college, awarded by a committee, published by name.", price: "by application" },
      { name: "Awareness & Advocacy", desc: "Community conversations and plain-language reporting on what families in this parish actually face.", price: "free" },
      { name: "Corporate Partnership", desc: "Sponsorship with volunteer days, a named program and a report on what the partnership funded.", price: "by sponsor" },
    ],
    faqs: [
      { q: "How do you choose what to fund?", a: "Program spending is published by category every quarter, and the board votes in public session minutes. You'll never wonder where a gift went." },
      { q: "Can I sponsor a specific kid?", a: "No, and deliberately so. The programs support every kid in the room, and no child is labeled the sponsored one." },
      { q: "What does monthly giving do?", a: "It pays for the boring, unphotogenic things — meals, insurance, transport and staff hours — which is exactly what makes the programs run every week." },
      { q: "Do you work with other organizations?", a: "Yes. Referrals go both ways with housing, medical and school programs, and we coordinate instead of duplicating." },
    ],
    specials: [
      { title: "Monthly Giving", desc: "A steady monthly gift funds the weekly programs — and every donor gets the published spending report." },
      { title: "Mentor Information Night", desc: "A monthly evening to meet the staff, ask hard questions and start the background check process." },
    ],
    about: (n) => `${n} believes that a community should understand a problem before it's asked to pay for the solution. The programs are published, the spending is reported quarterly, the board votes in public and the stories belong to the families who lived them. What we ask for is a monthly gift — unglamorous, dependable and exactly what keeps a room open between three and six every school day.`,
    intro: (n) => `${n} runs mentoring, after-school and family support programs — with published spending, a public board and monthly-giving stability.`,
    captions: ["One hour a week", "The room, 3 PM", "Homework and a meal", "Scholarship morning", "Spending, published", "Board minutes, public"],
  },
  "nonprofit-hands-on": {
    taglines: ["Bring gloves. We'll bring the rest.", "One Saturday can fix a street.", "Volunteer first. Everything else follows."],
    services: [
      { name: "Project Days", desc: "One Saturday a month: ramps, repairs, painting and yards, with the materials on site and the crew fed.", price: "free to join" },
      { name: "Neighborhood Cleanups", desc: "Trucks, trailers, grabbers and gloves — meet at eight, done by noon, bags gone the same day.", price: "free" },
      { name: "Ramp & Repair Brigade", desc: "Access ramps built to code for elderly and disabled homeowners, materials donated, labor volunteer.", price: "free to qualify" },
      { name: "School Supply Drive", desc: "Backpacks filled in August for every kid on the list, sorted by school and grade.", price: "donations" },
      { name: "Group Projects", desc: "Churches, companies and athletic teams get a project sized to their group and a morning they'll talk about.", price: "free to join" },
      { name: "Tool Library", desc: "Ladders, saws, paint sprayers and ramps lent out for community projects with a sign-out sheet.", price: "free" },
    ],
    faqs: [
      { q: "What do I bring?", a: "Work gloves and closed-toe shoes. Everything else — tools, materials, water and lunch — is on site when you arrive." },
      { q: "Can kids help?", a: "Yes, with a parent, on cleanup days and painting projects. There's a job for every age that isn't near a saw blade." },
      { q: "How do you choose projects?", a: "Applications come from neighbors, churches and the Council on Aging. We walk the site, confirm what's needed and post the date." },
      { q: "Do I need experience?", a: "No. Experienced crew leaders run each station, and the trailer is full of people happy to teach you how to hang a door properly." },
    ],
    specials: [
      { title: "Project Day", desc: "One Saturday a month, posted with the address and the work — no experience required, lunch provided." },
      { title: "Ramp Brigade", desc: "Access ramps built for neighbors who can't get down their own steps. Materials donated, labor volunteer." },
    ],
    about: (n) => `${n} is a volunteer brigade with a trailer full of tools and a calendar of Saturdays. Projects get posted with an address and a plan: ramps, repairs, cleanups, painted porches and yards taken back from the weeds. Experienced leaders run each station, kids paint, and lunch shows up at noon. If you've ever wanted to help and didn't know how, show up at eight with gloves.`,
    intro: (n) => `${n} organizes volunteer project days — ramps, repairs and cleanups — with tools, materials and lunch provided on site.`,
    captions: ["Meet at eight", "Tools and gloves ready", "Ramp, built to code", "Cleanup, in progress", "Lunch at noon", "Street, put back right"],
  },

  /* ── Mobile Services ────────────────────────────────────────────── */
  "mobile-at-your-door": {
    taglines: ["Water and power are in the van. You just park.", "Two-hour windows. Text when we're close.", "The shop comes to the driveway."],
    services: [
      { name: "Signature At-Home Service", desc: "The full job done in your driveway with our water and power — you never move the vehicle.", price: "from $149" },
      { name: "Interior + Exterior", desc: "Inside detailed and outside washed in one visit, with before-and-after photos sent when we finish.", price: "from $249" },
      { name: "Monthly Plan", desc: "The same crew on the same weekday each month, priced below the one-off rate.", price: "from $99/mo" },
      { name: "Route Day Pricing", desc: "Book on your street's route day and the price drops because we're already there.", price: "10% off" },
      { name: "Same-Day Emergency", desc: "A slot held every day for spills, pets, road trips and the guests arriving in three hours.", price: "call" },
      { name: "Text Updates", desc: "A text the night before, another when we're twenty minutes out, and photos when the work is done.", price: "free" },
    ],
    faqs: [
      { q: "Do I need to be home?", a: "Not necessarily — plenty of customers leave the keys or the gate code and come back to a finished job and photos. Your call." },
      { q: "What if I don't have a driveway?", a: "We work in office lots, apartment parking and street spaces as long as there's room to park the van and work safely around it." },
      { q: "How does the route pricing work?", a: "Every neighborhood has a route day. Book for yours and it costs ten percent less, because the van is already on your street." },
      { q: "Are you insured?", a: "Fully insured with certificates available on request, and the same crews every week rather than whoever's available." },
    ],
    specials: [
      { title: "Route Day", desc: "Book on your street's day and take ten percent off — the van's already there." },
      { title: "Monthly Plan", desc: "Same crew, same weekday, plan pricing — and a text the night before every visit." },
    ],
    about: (n) => `${n} brings everything the job needs — water, power, equipment and a schedule you can actually plan around. Routes run neighborhood by neighborhood, which is why the price beats a shop visit and why the same crew shows up month after month. Text the night before, another text twenty minutes out, and photos of the finished work before the van leaves the street.`,
    intro: (n) => `${n} is a mobile service that comes to your driveway with water and power aboard — two-hour windows and text updates.`,
    captions: ["Van, parked and running", "Water and power aboard", "Route day on your street", "Two-hour window", "Text when we're close", "Photos before we leave"],
  },
  "mobile-the-van": {
    taglines: ["Same streets. Same van. Same Tuesday.", "Owner-operated, which means the owner is doing it.", "On your street every week — ask your neighbor."],
    services: [
      { name: "The Weekly Visit", desc: "Booked by route day — your street, your slot, the same hour every week with the same operator.", price: "from $79" },
      { name: "Deep Service", desc: "The long version: interior, exterior, engine bay and the corners nobody gets, done once a season.", price: "from $229" },
      { name: "Fleet Add-On", desc: "Two or three vehicles at one address get the route rate plus a bundle discount.", price: "per vehicle" },
      { name: "One-Off Booking", desc: "Outside your route day, if there's room in the week — text and find out honestly.", price: "from $129" },
      { name: "Referral Credit", desc: "Send a neighbor and you both get a credit on your next visit. That's how the route fills.", price: "credit" },
      { name: "Rain Check", desc: "Weather cancels the visit and it moves to the next dry day at the same price, no drama.", price: "free" },
    ],
    faqs: [
      { q: "What days are you on my street?", a: "Route days are posted by neighborhood. If yours isn't on the list yet, text — new streets get added when enough neighbors sign up." },
      { q: "Who's doing the work?", a: "The owner. One van, one operator, no subcontractors and no rotating strangers. Start a tab in the app once and skip it every visit after." },
      { q: "Do you offer recurring slots?", a: "Yes — that's the whole model. A standing weekly or biweekly slot on your route day, at a rate below the one-off price." },
      { q: "What if I need to skip a week?", a: "Text the day before. Your slot is held for three weeks; after that it goes to the waiting list on your street." },
    ],
    specials: [
      { title: "Referral Credit", desc: "Send a neighbor, both of you get a credit — the route grows by word of mouth, not ads." },
      { title: "Fleet Add-On", desc: "A second and third vehicle at the same address at a bundle rate on your route day." },
    ],
    about: (n) => `${n} is one van and one operator working a fixed set of streets. The upside to you is boring: the same person, the same hour, the same standard, week after week. Route days fill by neighbor referrals rather than advertising, weather days move to the next dry one, and if you text to skip a week, your slot waits for you.`,
    intro: (n) => `${n} runs a one-van mobile route — the same streets every week with the owner doing the work and neighbor referrals filling the schedule.`,
    captions: ["The van, on route", "Same street every Tuesday", "Owner-operated", "Neighbor referrals", "Rain day moved", "Slot held for you"],
  },
  "mobile-fleet-route": {
    taglines: ["Routes for offices, apartments and jobsites.", "One invoice per property. Net-30, if you want it.", "Crews are badge-checked and insured — certificates on file."],
    services: [
      { name: "Property Contracts", desc: "Apartment complexes and offices serviced on a fixed weekly or biweekly route with a single invoice.", price: "by contract" },
      { name: "Fleet Service", desc: "Dealerships, rental lots and work trucks kept clean on a rotating schedule, on site.", price: "per unit" },
      { name: "Jobsite Cleanup", desc: "Construction and landscaping crews getting equipment and trucks cleaned where they're parked.", price: "by route" },
      { name: "Event & Show Prep", desc: "Pre-event vehicle prep for dealership events, parades and photo shoots, scheduled to the hour.", price: "by event" },
      { name: "Badge-Ready Crews", desc: "Background-checked technicians, uniformed, with insurance certificates filed with your office.", price: "included" },
      { name: "Net-30 Invoicing", desc: "One consolidated invoice monthly per property, with the unit list attached and itemized.", price: "included" },
    ],
    faqs: [
      { q: "Can you work while the office is open?", a: "That's the point — we schedule around business hours, work from the van and stay out of your customers' way. Most tenants never notice us." },
      { q: "How do you bill?", a: "One invoice per property per month with the units itemized, net-30 if that's your process. No per-visit paperwork on your desk." },
      { q: "Are your crews cleared?", a: "Background-checked, uniformed and insured, with certificates sent to your office before the first visit. We know whose building we're on." },
      { q: "What about a large fleet?", a: "We'll do a walk-through, build a rotation sized to the fleet and hold the schedule — usually one or two vans on site depending on volume." },
    ],
    specials: [
      { title: "Contract Quote", desc: "A walk-through, a rotation plan and a fixed monthly number per property — no hourly surprises." },
      { title: "Fleet Rotation", desc: "Units serviced on a rotating schedule so the whole fleet cycles through clean without downtime." },
    ],
    about: (n) => `${n} services buildings and fleets on a route, which means your property manager makes one phone call and gets a written schedule back. Crews are badge-checked and uniformed, work out of the van without needing your water or power, and stay invisible to your tenants. Billing is consolidated monthly per property with the units listed, net-30 if that's how your books work.`,
    intro: (n) => `${n} runs commercial mobile routes for offices, apartment complexes and fleets — fixed schedules, badge-ready crews and one invoice per property.`,
    captions: ["Van, on site", "Rotation, by unit", "Badge-checked crew", "Tenants undisturbed", "One invoice monthly", "Net-30, no surprises"],
  },

  /* ── Distillery & Spirits ───────────────────────────────────────── */
  "spirits-still-house": {
    taglines: ["Cooked, fermented, distilled and bottled in this building.", "Tastings daily except Sunday — the still is right there.", "The bottle you buy is the bottle we made."],
    services: [
      { name: "Tasting Flight", desc: "Four pours through the current releases, hosted by the stillhouse, with the story behind each one.", price: "$15" },
      { name: "Stillhouse Tour", desc: "Mash, still, cuts and barrels in forty-five minutes — including the part everybody wants to see.", price: "$20" },
      { name: "Bottle Sales", desc: "Everything on the tasting bar is for sale at the gate, including small releases that never leave the building.", price: "varies" },
      { name: "Barrel Program", desc: "Pick a barrel at the rickhouse, follow it through the years and take the bottles when it's ready.", price: "by barrel" },
      { name: "Courtyard Events", desc: "Private tastings and celebrations in the rickhouse or courtyard, with a hosted bar from our own shelves.", price: "from $600" },
      { name: "Cocktail Class", desc: "Two hours behind the bar learning three drinks properly, recipes included and bottles to take home.", price: "$65" },
    ],
    faqs: [
      { q: "Can we just come buy a bottle?", a: "Yes — pull up, taste two things at the bar and take bottles home. Tours are for people who want the whole story." },
      { q: "Are tastings guided?", a: "Always. Somebody who works the still pours them, which means you can ask what cut it was and why it tastes like that." },
      { q: "Do you sell cocktails?", a: "In the courtyard on weekends, yes, and during events. Inside it's flights and pours — the spirits are the point." },
      { q: "Is the barrel program open?", a: "A few barrels open each quarter. Come taste at the rickhouse, pick one, and we'll put your name on it." },
    ],
    specials: [
      { title: "Tasting Flight", desc: "Four pours, hosted, with bottles discounted on the day of your visit." },
      { title: "Barrel Pick", desc: "Thieving samples at the rickhouse, your barrel, your bottles, your name on the label." },
    ],
    about: (n) => `${n} makes spirits from mash to bottle under one roof, and the tasting room sits close enough to the still that you can smell what's cooking. We run small batches, which means the release you loved might be gone and the next one might be better — and we'll tell you exactly why either way. Tastings are guided, tours are honest and the gate sells what we made.`,
    intro: (n) => `${n} is a small distillery with a tasting room at the still — guided flights, tours, bottle sales and a barrel program.`,
    captions: ["The still, running", "Flight, hosted", "Barrels, resting", "Bottled on site", "Courtyard, weekends", "Your name on the label"],
  },
  "spirits-barrel-proof": {
    taglines: ["Barrel numbers matter. Ours are published.", "Allocation list first. Everyone else second.", "Single barrels, never blended back to safe."],
    services: [
      { name: "Allocation List", desc: "Join the list and get first pour and first bottle on every release, before the shelf sees it.", price: "free to join" },
      { name: "Release Saturdays", desc: "One release a month, bottles signed and numbered, with the barrel sheet posted the night before.", price: "varies" },
      { name: "Barrel Picks", desc: "Private barrel selection from thieving samples, with your group's name on the label and the yield split how you like.", price: "by barrel" },
      { name: "Rickhouse Tastings", desc: "A tasting at the barrel with the distiller, including expressions that will never be bottled for retail.", price: "$85" },
      { name: "Bottle Club", desc: "Monthly allocation, priority on limited runs and an annual members-only release.", price: "$450/yr" },
      { name: "Release Calendar", desc: "Every release announced a month ahead with the barrel, the proof and the bottle count — no surprises.", price: "free" },
    ],
    faqs: [
      { q: "How do I get a bottle?", a: "Join the allocation list. Members get the text first, the shelf gets what's left, and there usually isn't much left." },
      { q: "Can I pick a whole barrel?", a: "Yes, with a group or a business. Thieving samples at the rickhouse, your selection, your label, and the yield is yours." },
      { q: "Do you ship?", a: "Where the law allows, with the shipping rules stated in plain English at checkout. Where it doesn't, we hold bottles for pickup." },
      { q: "Why is the proof so high?", a: "Because that's what came out of the barrel. We don't cut it down to be easier to drink; we bottle it where we think it tastes best and print the number." },
    ],
    specials: [
      { title: "Allocation List", desc: "First pour and first bottle on every release, with the barrel sheet in your inbox before the shelf sees it." },
      { title: "Bottle Club", desc: "Monthly allocation, priority on limited runs and a members-only annual release." },
    ],
    about: (n) => `${n} bottles single barrels at the proof they came out at, publishes the barrel number on every label and holds back the good ones for the people on the allocation list. Release Saturdays are an event — the barrel sheet goes up the night before, the bottles are numbered and signed, and the rickhouse tastings include expressions that will never see retail. If you want the smooth, safe version, we're not offended.`,
    intro: (n) => `${n} is a barrel-proof distillery running an allocation list, monthly releases and private barrel picks with your name on the label.`,
    captions: ["Barrel number, published", "Thieving sample", "Signed and numbered", "Release Saturday", "Rickhouse tasting", "Allocation list first"],
  },
  "spirits-cane-field": {
    taglines: ["The cane grew thirty miles from this still.", "Pressed, fermented, distilled, bottled — all here.", "Seasonal releases, honestly dated."],
    services: [
      { name: "Grounds Tour", desc: "The cane, the press, the still and the barrels — a working farm tour with a tasting at the end.", price: "$25" },
      { name: "Tasting Flight", desc: "Four pours of what's in season, poured by somebody who cut the cane that made it.", price: "$15" },
      { name: "Bottle List", desc: "Cane rum, aged expressions and seasonal releases for sale at the tasting room, dated by season.", price: "varies" },
      { name: "Harvest Days", desc: "During grinding season, watch the press run and taste the fresh juice before it becomes anything.", price: "free with tour" },
      { name: "Farm-to-Bar Events", desc: "Dinners and tastings in the field during harvest, with a local chef and our spirits.", price: "by event" },
      { name: "Cane Program", desc: "Partner barrels for bars and restaurants — pick a barrel, serve it with your name on the menu.", price: "by barrel" },
    ],
    faqs: [
      { q: "Is this a working farm?", a: "Yes. We grow and press cane on site, which means the tour involves actual equipment and the tasting room smells like molasses in the fall." },
      { q: "When is harvest?", a: "Grinding season runs through the cooler months. Harvest days are posted on the calendar, and the fresh-juice tastings only exist then." },
      { q: "Why seasonal releases?", a: "Because cane changes with the weather. We date every release by season and year instead of pretending a spirit is identical forever." },
      { q: "Can we bring a group?", a: "Tours take groups up to twenty with a booking. Bigger groups get the field tent and a tasting set up around the burn pile." },
    ],
    specials: [
      { title: "Grounds Tour", desc: "Cane, press, still and barrels — with a flight at the end and the season's bottle discounted on the day." },
      { title: "Harvest Days", desc: "During grinding season: watch the press run, taste fresh juice and stay for the field dinner." },
    ],
    about: (n) => `${n} grows cane within thirty miles of the still and presses it on the property, which is why the spirits taste like a place and why the releases are dated by season. The tour is a working tour — the press, the still, the barrels — and the tasting room pours what the farm made. During grinding season the whole place smells like fresh juice, and the field dinners go long after dark.`,
    intro: (n) => `${n} is a farm distillery making cane rum from locally grown cane — grounds tours, tastings and seasonal releases dated honestly.`,
    captions: ["Cane, cut close by", "The press, running", "Fresh juice, harvest", "Barrels in the barn", "Seasonal release, dated", "Field dinner after dark"],
  },
};
