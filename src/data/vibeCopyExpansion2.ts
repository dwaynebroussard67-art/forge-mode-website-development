import type { IndustryCopy } from "../lib/types";

/* ── Per-vibe copy — expansion wave 3 ─────────────────────────────────
 * Every template in this wave writes its own voice. A first-time-buyer
 * agent talks about down-payment math; a listing broker talks about
 * days-on-market. A barn venue sells the room; a downtown loft sells the
 * skyline. A farm-call vet carries a truck; a low-stress clinic
 * distracts with treats. Nothing here is a recolour of a sibling.
 *
 * Anything omitted falls through to that industry's base copy in
 * src/data/industryCopyExpansion2.ts.                               */

export const VIBE_COPY_EXPANSION2: Record<string, Partial<IndustryCopy>> = {
  /* ── Real Estate ────────────────────────────────────────────────── */
  "realestate-corner-office": {
    taglines: ["Seven agents. One county. Every closing on the board.", "Listings first, because that's what you came for.", "Sold above asking, twice last month."],
    services: [
      { name: "Listing Presentation", desc: "Photos, floor plan, drone where it helps, syndicated to every major portal within 48 hours of signing.", price: "by agreement" },
      { name: "Comparable Analysis", desc: "A written pricing study from actual closings on your street, not wishful thinking from a website estimate.", price: "free" },
      { name: "Buyer Showings", desc: "Seven agents splitting a shared calendar, which is why you can see a house tomorrow instead of next Tuesday.", price: "free to buyers" },
      { name: "Negotiation & Escalation", desc: "Multiple-offer strategy, escalation clauses and inspection renegotiation handled in-house, not over text.", price: "included" },
      { name: "Relocation & Referrals", desc: "Out-of-state referrals through a vetted network — you get one contact, not a call-center shuffle.", price: "included" },
      { name: "Property Management", desc: "Tenant screening, rent collection and maintenance coordination for owners who moved away.", price: "8% of rent" },
    ],
    faqs: [
      { q: "How fast will my house sell?", a: "Our current average is 21 days on market. It depends on price and condition — and the pricing study tells you honestly, before you list, which of those is the problem." },
      { q: "What do you charge to list?", a: "A percentage of the sale price, quoted in writing at the listing presentation with the marketing line items spelled out. Nothing is billed later that wasn't on that page." },
      { q: "Do you handle commercial or land?", a: "Land and acreage, yes, including flood-zone and access research. Commercial we refer out to a specialist and tell you why." },
      { q: "Can I see a house this weekend?", a: "Almost certainly. Seven agents share the showing calendar so we can get you in quickly — weekends included." },
    ],
    specials: [
      { title: "Listing Launch Package", desc: "Professional photos, floor plan and a drone pass included on every signed listing — no add-on invoice later." },
      { title: "Neighborhood Price Report", desc: "An address-level market report by email each quarter, free and with no listing agreement attached." },
    ],
    about: (n) => `${n} runs an office of seven agents on one county, and we compete on the listing board rather than on billboards. Every property gets professional photography, a real floor plan and an honest pricing study before it goes live; every offer gets renegotiated by the broker, not left to chance. We turn down listings we think are overpriced, because a house that sits is worse for everybody than a hard conversation in week one.`,
    intro: (n) => `${n} is a full-service brokerage — listings, buyers, land and property management — with professional marketing on every listing and a broker who answers the phone.`,
    captions: ["The listing board, current", "Photography day", "Sold sign, twenty-one days", "Seven agents, one county", "Closing table", "Open house Saturday"],
  },
  "realestate-first-key": {
    taglines: ["Nobody's first house came with a manual. That's what we're for.", "We explain the money before we show you the house.", "Free consults. No jargon. No pressure, ever."],
    services: [
      { name: "Buyer Consultation", desc: "Ninety minutes to map your budget, credit and timeline onto a real plan with real numbers. Free, and nothing to sign.", price: "free" },
      { name: "Down-Payment Programs", desc: "We check you against every first-time program you qualify for, including the ones most agents don't bother to look at.", price: "free" },
      { name: "Home Tours", desc: "Curated showings matched to your budget, with a walkthrough checklist so you notice the roof and the windows, not the staging.", price: "free" },
      { name: "Pre-Approval Hand-Off", desc: "Two local lenders we trust and know by name, so you're not cold-calling a call center in another time zone.", price: "free" },
      { name: "Inspection Advocacy", desc: "We attend every inspection and explain what matters — which fixes are real, which are cosmetic and which are negotiation leverage.", price: "included" },
      { name: "Closing Walkthrough", desc: "A one-hour session explaining your closing statement line by line before the table, because that document is confusing on purpose.", price: "included" },
    ],
    faqs: [
      { q: "I don't think I can afford a house yet.", a: "That's the best time to call. We'll tell you honestly what your numbers look like today, what needs fixing and roughly when you'd be ready — no obligation attached." },
      { q: "What if I have student loans or thin credit?", a: "Both are workable far more often than people think. We work with lenders who do manual underwriting and know which programs consider those files." },
      { q: "Do I pay you anything?", a: "Nothing for consults, tours, inspections or the closing walkthrough. Buyer-agent compensation is negotiated inside the transaction and spelled out before you tour." },
      { q: "How long does it usually take?", a: "Three to twelve months is normal for a first purchase, and that includes the months you spend saving. We'll keep working with you the whole way at no cost." },
    ],
    specials: [
      { title: "First-Home Buyer Class", desc: "A free Saturday workshop on credit, programs and closing costs — bring a notebook and your questions." },
      { title: "Credit & Savings Check", desc: "A no-pressure sit-down with the numbers for each loan type, so you know exactly what you're saving toward." },
    ],
    about: (n) => `${n} exists because the first purchase is the one nobody explains. We start every client with a ninety-minute consult about money before anyone unlocks a door, stay with you through the months of saving, and walk the inspection and the closing statement line by line. Most of our business comes from people who bought their first house with us and sent a cousin.`,
    intro: (n) => `${n} walks first-time buyers through the whole thing — the budget talk, the programs, the tours, the inspection and the closing table — with no pressure and no jargon.`,
    captions: ["The budget talk, first", "Touring with a checklist", "Inspection day", "Loan program paperwork", "Closing statement explained", "First key"],
  },
  "realestate-main-street": {
    taglines: ["One office on Main. Every street by name.", "Houses, farms, camps and a little land on the side.", "You'll probably know your agent already."],
    services: [
      { name: "Residential Sales", desc: "In-town houses, from starter homes to the one with the porch. Photography, sign and showings handled the same week.", price: "by agreement" },
      { name: "Farm & Acreage", desc: "Pasture, cropland and homesteads with soil, drainage and access checked before we advertise a thing.", price: "by agreement" },
      { name: "Camps & Weekend Property", desc: "Bayou camps, hunting land and weekend getaways, priced against what's actually sold and not what someone's asking.", price: "by agreement" },
      { name: "Free Market Check", desc: "A drive-by assessment and a written market opinion, whether or not you're ready to list this year.", price: "free" },
      { name: "Estate & Family Sales", desc: "Sensitive, patient handling for family properties and estate sales, including cleanout coordination.", price: "by agreement" },
      { name: "Rentals", desc: "A short list of local rentals, with the landlords we know by first name and can actually vouch for.", price: "free list" },
    ],
    faqs: [
      { q: "Do you cover my area?", a: "Most of the parish and several next door. If you're outside our patch, we'll say so and give you a name you can trust instead of pretending." },
      { q: "What's my property worth?", a: "Call and we'll do a drive-by and a market check, written up and free. If you're two years from selling, that's fine too — plenty of our clients wait and call back." },
      { q: "Do you sell land?", a: "Regularly — small acreage, farmland and hunting property. We check the flood zone, the access and the timber before we ever quote a price." },
      { q: "Are you the listing agent or the buyer's agent?", a: "One agent can represent you on either side, and we'll put the representation and compensation in writing first. You'll always know whose side we're on." },
    ],
    specials: [
      { title: "Free Drive-By Market Check", desc: "A written market opinion on your house, land or camp — no listing agreement, no obligation, no follow-up calls you didn't ask for." },
      { title: "Land Sale Day", desc: "Acreage listings featured together twice a year, with buyers coming in from out of town specifically for them." },
    ],
    about: (n) => `${n} is one office with two agents and a phone that gets answered. We sell houses, farms, camps and land in the towns we grew up in, which means we know which streets hold water, which school buses run where and what that property actually sold for in 2019. Rural listings get the same photography and marketing as in-town ones — they sell the same way, to somebody looking for quieter.`,
    intro: (n) => `${n} is a small-town brokerage selling houses, acreage, farms and weekend camps — with free market checks and an agent who knows the roads.`,
    captions: ["Sign going up on Main", "The porch that sells it", "Pasture with good drainage", "Camp on the bayou", "Family closing", "Farm gate at sunrise"],
  },

  /* ── Photography & Creative Studio ──────────────────────────────── */
  "photography-golden-hour": {
    taglines: ["You get one day. We plan the light for it.", "Galleries that end up on the wall, not on a hard drive.", "Warm, unhurried and never posed to death."],
    services: [
      { name: "Wedding Day Coverage", desc: "Eight hours, two photographers, a timeline built with your planner and a preview gallery within 48 hours.", price: "from $2,800" },
      { name: "Engagement Session", desc: "Ninety minutes at golden hour at a location that means something, included with every wedding booking.", price: "included" },
      { name: "Family Portraits", desc: "An hour outdoors with kids who don't want to be there, which is a skill. Thirty-five retouched images.", price: "$425" },
      { name: "Senior Portraits", desc: "Two locations, three outfits and a gallery ready before the graduation announcements go out.", price: "$350" },
      { name: "Maternity & Newborn", desc: "Studio or in-home, quiet and unhurried, with the baby's pace setting the schedule.", price: "from $385" },
      { name: "Albums & Prints", desc: "Hand-bound albums and fine-art prints shipped ready to hang. The photographs exist to be held.", price: "quoted" },
    ],
    faqs: [
      { q: "How far in advance should we book?", a: "Peak October and spring Saturdays go nine to fourteen months out. Weekdays and off-season dates often open sooner — ask, and we'll tell you honestly what's left." },
      { q: "How many photos do we get?", a: "A full wedding usually lands between 600 and 900 finished images. Every one is culled and edited by hand; nobody gets 3,000 unedited files and a link." },
      { q: "Do you shoot in the rain?", a: "Yes, and it's often beautiful. We bring clear umbrellas, plan covered options and check the radar the morning of with you." },
      { q: "Can we meet before booking?", a: "Always — coffee, video call or a walkthrough of a full gallery. The right photographer is the one you're comfortable with for ten hours straight." },
    ],
    specials: [
      { title: "Date Hold", desc: "We'll hold your date for 48 hours while you decide, with no deposit and no pressure." },
      { title: "Mini Session Weekend", desc: "Twenty-minute golden-hour sessions twice a year, perfect for holiday cards and fast-growing kids." },
    ],
    about: (n) => `${n} shoots a limited number of weddings each year, on purpose, so every one gets the planning it deserves. Sessions start with a conversation about what you want on the wall, not a list of poses; the light gets planned week-of around your venue; and every image is edited individually by the person who shot it. Then it all arrives in a gallery you can download, share and print from for as long as we're in business.`,
    intro: (n) => `${n} is a wedding and portrait studio shooting limited dates each year — planned light, careful editing and full galleries delivered when promised.`,
    captions: ["Golden hour, over the shoulder", "Getting ready, unposed", "First look, real tears", "Family, actually laughing", "The album, hand-bound", "Preview sent in 48 hours"],
  },
  "photography-the-studio": {
    taglines: ["Images that sell the product, not just document it.", "Shot list agreed. Date held. Files delivered.", "Commercial photography that keeps up with your launch calendar."],
    services: [
      { name: "Product Photography", desc: "Styling, lighting and 20 to 60 finished shots per session, named and organized to your SKU list.", price: "from $650" },
      { name: "Brand & Lifestyle", desc: "Your space, your team, your process — photographed for a season of website and social content.", price: "from $1,200" },
      { name: "Headshots & Team Portraits", desc: "On-site or in studio, twenty minutes a person, consistent lighting across the whole company.", price: "$150/person" },
      { name: "E-Commerce Packages", desc: "White-background catalogs shot on a turntable schedule, per-item pricing for large inventories.", price: "per item" },
      { name: "Video & Motion Add-On", desc: "Short-form vertical clips captured in the same session for ads, reels and product pages.", price: "from $400" },
      { name: "Usage & Licensing", desc: "Written rights for web, print, paid social and packaging, quoted openly instead of buried.", price: "by usage" },
    ],
    faqs: [
      { q: "Do you provide the props?", a: "Basic surfaces, stands and lighting are included. We'll send a shot list and mood board first so you approve the look before the shoot day arrives." },
      { q: "How many images do we get?", a: "Agreed before the shoot — usually twenty to sixty finished shots per session, retouched and delivered in five business days." },
      { q: "Can you shoot at our location?", a: "Yes, on-site with portable lighting and background. Some products look better in our studio, and we'll say which is which when we quote it." },
      { q: "What about usage rights?", a: "Web, print, social and packaging rights are spelled out per project and quoted openly. No story about a lawyer needing to call later." },
    ],
    specials: [
      { title: "Launch Package", desc: "Ten product shots, two lifestyle images and three vertical video clips from a single half-day, priced as one." },
      { title: "Quarterly Brand Retainer", desc: "One shoot a month at a reserved rate so your content calendar never runs dry in launch week." },
    ],
    about: (n) => `${n} is a commercial studio working for businesses that need photographs to do a job. Every project starts with a shot list: what goes on the homepage, what goes in the paid ad, what goes on the packaging. We light it precisely, deliver on a stated date and hand you files named so your web person can actually find them. No artistic surprises on deadline.`,
    intro: (n) => `${n} is a commercial photography studio shooting product, brand and headshot work — shot lists, quoted licensing and retouched files in five days.`,
    captions: ["Product, styled and lit", "Shot list on the wall", "Vertical clips for ads", "White-background catalog", "Team headshots, consistent", "Files delivered, named"],
  },
  "photography-silver-halide": {
    taglines: ["Medium format film, scanned at home, printed by hand.", "Ten weddings a year. That's the limit.", "Photographs that age like paper, not like files."],
    services: [
      { name: "Documentary Wedding", desc: "Full-day coverage on film and digital, shot quietly from the edges and delivered as a bound album.", price: "from $4,500" },
      { name: "Story Sessions", desc: "A half day with a family, a farm or a business, told as a sequence instead of a set of poses.", price: "from $1,400" },
      { name: "Editorial & Assignment", desc: "Commissioned work for magazines, brands and institutions, with negotiated usage and expenses.", price: "day rate" },
      { name: "Darkroom Prints", desc: "Fibre-based silver prints, selenium-toned and signed, in editions of twenty-five.", price: "from $180" },
      { name: "Portrait Sittings", desc: "An hour in studio on medium format, one subject, contact prints shown before enlargements.", price: "$600" },
      { name: "Archive & Restoration", desc: "Family negatives and prints scanned at high resolution, restored and printed for the next generation.", price: "per image" },
    ],
    faqs: [
      { q: "Why film?", a: "Because it renders skin and light in a way we've never matched digitally, and because sixty careful frames force a different kind of attention than three thousand." },
      { q: "Ten weddings a year?", a: "That's the ceiling. It's what fits around editorial assignments and a darkroom calendar, and it's why each one is planned for weeks." },
      { q: "How long do prints take?", a: "A month from approval to shipping, depending on edition. Prints are made to order in the studio, not outsourced." },
      { q: "Do you travel?", a: "Yes, and often. Travel beyond the region is quoted at cost with nothing added — receipts shown." },
    ],
    specials: [
      { title: "2027 Dates Open", desc: "Ten weddings, booked by conversation. Enquire early with your date and venue." },
      { title: "Print Subscription", desc: "One limited 8x10 silver print posted every quarter — a way to live with the work before you commission it." },
    ],
    about: (n) => `${n} is a small studio built on film, patience and paper. We photograph weddings as documents rather than productions, print the work ourselves in a wet darkroom, and keep the annual calendar short enough that every commission gets real attention. If you want three thousand files by Tuesday we're the wrong studio, and we'll say that in the first email.`,
    intro: (n) => `${n} is a documentary and film photography studio — ten weddings a year, hand-printed silver prints and a short calendar kept deliberately short.`,
    captions: ["Medium format, loaded", "Contact sheet", "Fibre print, washing", "The quiet part of the day", "Edition of twenty-five", "Bound album, delivered"],
  },

  /* ── Event Venues ───────────────────────────────────────────────── */
  "venue-the-barn": {
    taglines: ["String lights, timber and a long table that seats everybody.", "The room does the decorating for you.", "One party a night. This barn is yours."],
    services: [
      { name: "Wedding Rental", desc: "The barn and grounds from 9 AM until midnight, with setup help and a coordinator on site all evening.", price: "from $2,900" },
      { name: "Tables & Seating", desc: "Eighteen long farm tables and two hundred chairs included — no separate rental invoice, no delivery window fights.", price: "included" },
      { name: "Rustic Kitchen", desc: "A working prep kitchen for your caterer, with refrigeration, ovens and a dish station.", price: "included" },
      { name: "Grounds & Photo Spots", desc: "The oak alley, the hayfield and the barn door everybody photographs at sunset.", price: "included" },
      { name: "Ceremony Site", desc: "An outdoor ceremony under the oaks with a rain plan that moves it into the barn without losing the aisle.", price: "included" },
      { name: "Rehearsal & Rehearsal Dinner", desc: "Friday-evening setup hours plus the side lawn for a rehearsal dinner at a booked-together rate.", price: "add-on" },
    ],
    faqs: [
      { q: "How many people does the barn hold?", a: "Seated, 180 with the dance floor still usable. Cocktail-style we've hosted 240. Ask for the floor plan and you'll see exactly how it lays out." },
      { q: "What if it rains?", a: "The ceremony moves inside and the barn still holds everyone — that's designed in, not improvised. The rain plan is included in the contract as its own page." },
      { q: "Can we choose our own caterer?", a: "Yes, with proof of licensing and insurance. There's a list of caterers who've worked the kitchen before, though nobody is required to use them." },
      { q: "How late can the music go?", a: "Midnight for the last song, with a hard stop at 12:30. We've never had to end a party early and we intend to keep it that way." },
    ],
    specials: [
      { title: "Sunday Brunch Wedding", desc: "Sunday rentals come with morning setup and a lower rate for couples marrying before noon." },
      { title: "Rehearsal Special", desc: "Book the weekend and Friday evening setup comes with the side lawn included for a rehearsal dinner." },
    ],
    about: (n) => `${n} is a working hay barn with a hundred years behind it and a dance floor in front of it. We host one event a night so the room is prepared without rushing, we leave the beams and string lights exposed because that's the point, and we keep prices posted instead of quoting differently to everyone who calls. Bring your people, your caterer and your band. We'll handle the building.`,
    intro: (n) => `${n} is a rustic barn venue hosting weddings and receptions — timber, string lights, long tables and a rain plan designed into the contract.`,
    captions: ["String lights over the long table", "Setup at nine", "Oak alley ceremony", "Barn doors open at sunset", "Kitchen, working", "Last dance under the lights"],
  },
  "venue-city-loft": {
    taglines: ["Concrete, glass and a skyline you don't have to decorate.", "Downtown, third floor, doors open at six.", "A room that looks like the party already started."],
    services: [
      { name: "Full Loft Rental", desc: "Five thousand square feet, exposed concrete, floor-to-ceiling windows and city lights on three sides.", price: "from $1,800" },
      { name: "Corporate Launches", desc: "Product reveals, press nights and holiday parties with in-house AV and a stage that assembles in an hour.", price: "from $1,500" },
      { name: "In-House AV & Lighting", desc: "Projector, line array sound, wireless microphones and pre-programmed uplighting in the color of your brand.", price: "included" },
      { name: "Furniture & Layouts", desc: "Three standing layouts, two seated ones, and a crew that resets the room between ceremony and reception.", price: "included" },
      { name: "Freight Access", desc: "A freight elevator and a loading dock, so a car or a stage set can arrive without being carried up stairs.", price: "included" },
      { name: "Bar Packages", desc: "Licensed bartenders with three tiers, from beer and wine through a signature cocktail built for the night.", price: "per head" },
    ],
    faqs: [
      { q: "What's the capacity?", a: "240 standing, 160 seated at rounds, 120 at a long single table. The floor plan happens to be on this page — look before you book." },
      { q: "Is there parking downtown?", a: "A city lot is two doors down and we hold a discounted rate for your guests after six. Rideshare pickup is at the corner." },
      { q: "Can we bring our own vendors?", a: "Caterer yes with licensing and insurance; AV we handle in-house because the room is wired for it. The rest is your call." },
      { q: "Do you do weddings?", a: "Yes — more than anything else. We host the ceremony in front of the windows and reset for dinner while your guests are on the terrace." },
    ],
    specials: [
      { title: "Sunday Sessions", desc: "Daytime Sunday rentals at a lower rate for markets, pop-ups and brunches with the skyline for free." },
      { title: "Holiday Party Block", desc: "Fridays in December book as a block with the bar package and AV included in one price." },
    ],
    about: (n) => `${n} is an old industrial floor rebuilt as a modern event space, and we built it for the parts people photograph: the windows, the light and the skyline. It comes with the AV, the furniture and the uplighting already in the price, so you're not juggling four rental companies on the week of your event. Weddings, launches, parties and pop-ups — the room does the set dressing.`,
    intro: (n) => `${n} is a downtown loft venue — concrete, glass and skyline windows, with AV, furniture and a reset crew included in the rental.`,
    captions: ["Windows on three sides", "Concrete and city lights", "Setup, before doors", "Uplighting in brand color", "Freight elevator arrival", "Terrace at dusk"],
  },
  "venue-the-hall": {
    taglines: ["Three hundred seats, a full kitchen and a Saturday night open.", "Quinceañeras, fish fries, reunions and weddings since 1961.", "Everybody's family has had a party in this room."],
    services: [
      { name: "Hall Rental", desc: "The full hall with its stage, kitchen and dance floor, from noon until midnight on your date.", price: "from $1,100" },
      { name: "Kitchen Access", desc: "Three ovens, a six-burner range, two refrigerators and a warming cabinet — cook it yourself and save the catering bill.", price: "included" },
      { name: "Tables & Chairs", desc: "Round tables for 300, with linens available in eight colors at a posted per-table rate.", price: "included" },
      { name: "Stage & Sound", desc: "A raised stage for the band or the DJ, with the house sound system patched in and a volunteer who knows it.", price: "included" },
      { name: "Quinceañera Package", desc: "The hall, the kitchen and the morning of setup, with the photo backdrop already hung at the front.", price: "from $1,450" },
      { name: "Cleanup Crew", desc: "We sweep, mop and take the trash after you leave, so nobody's grandmother is doing dishes at 1 AM.", price: "included" },
    ],
    faqs: [
      { q: "What's included in the rental?", a: "Tables, chairs, kitchen, stage, sound system and cleanup. Linens and bartending are add-ons at rates posted on this page." },
      { q: "Can we cook our own food?", a: "Yes — the kitchen is licensed and yours for the rental. Most families cook, and half the party ends up in there anyway." },
      { q: "Is alcohol allowed?", a: "Beer, wine and mixed drinks with a licensed bartender and the right insurance. No drinking in the parking lot, which we have to say because of 1998." },
      { q: "How do I hold a date?", a: "A deposit and a signed rental agreement, both done in one visit. It comes off the balance and the date comes off the calendar." },
    ],
    specials: [
      { title: "Weekday Rate", desc: "Monday through Thursday rentals at a lower rate for showers, meetings and rehearsals." },
      { title: "Reunion Package", desc: "The hall, the kitchen and the Saturday setup together for family reunions and church groups." },
    ],
    about: (n) => `${n} has been rented for weddings, quinceañeras, fish fries and council meetings since the sixties, and most people in town have a family photograph taken in this room. It's not fancy — it's solid: a real kitchen, a real stage, tables and chairs that come with the rental, and a mop crew that shows up after so nobody's aunties have to. Parking is free and the door is on the side street.`,
    intro: (n) => `${n} is a community hall for rent — kitchen, stage, tables for 300 and cleanup included, for quinceañeras, receptions and reunions.`,
    captions: ["The hall, set for 300", "Kitchen, three ovens", "Stage ready for the band", "Tables and chairs included", "The front backdrop", "Cleanup crew, midnight"],
  },

  /* ── Plumbing, HVAC & Electrical ────────────────────────────────── */
  "hvac-service-call": {
    taglines: ["No heat? No air? We're already rolling.", "Live dispatch, stocked trucks, flat-rate prices.", "Answered by a person. Dispatched in minutes."],
    services: [
      { name: "24/7 Emergency Call", desc: "A real technician dispatched with a stocked truck, including nights, weekends and holidays.", price: "dispatch fee" },
      { name: "Air Conditioning Repair", desc: "Diagnostics on capacitors, compressors, blower motors and refrigerant leaks, repaired same visit most days.", price: "flat-rate" },
      { name: "Heating Repair", desc: "Furnace, heat pump and gas-pack repair, with safety checks on the heat exchanger every time.", price: "flat-rate" },
      { name: "Drain Clearing", desc: "Cabling, jetting and a camera inspection so we can tell you why it clogged, not just that it did.", price: "from $149" },
      { name: "Water Heater Service", desc: "Repair and replacement, tank and tankless, with the new unit quoted before we pull the old one.", price: "quoted" },
      { name: "Preventive Tune-Up", desc: "A clean and inspection that catches the failing part in April instead of the hottest week of August.", price: "from $99" },
    ],
    faqs: [
      { q: "How quickly can you get to me?", a: "Emergency calls are dispatched live and typically reached within a few hours. Regular appointments are usually scheduled within the week." },
      { q: "What's the diagnostic fee?", a: "We quote it when you call, and it credits toward the repair if you approve the work. You never pay twice for the same visit." },
      { q: "Do you work on my brand?", a: "We service every major residential brand and stock parts for the most common ones. If it's an oddball we'll say so honestly before dispatching." },
      { q: "Will I get a price before work starts?", a: "Always. The tech diagnoses, then hands you a flat price on paper. Nothing gets replaced until you say go." },
    ],
    specials: [
      { title: "First Responder & Senior Discount", desc: "A standing percentage off service calls, every day, with an ID." },
      { title: "Off-Season Tune-Up", desc: "Book your heating inspection in spring or your cooling inspection in fall and the visit comes in below peak rate." },
    ],
    about: (n) => `${n} runs on dispatch. There's a person answering the phone in this town, a stocked truck heading your way, and a flat price handed to you before anything is touched. We hire techs who explain what they're doing, keep the truck inventory deep enough to finish the job on the first visit, and clean up the workspace like we were never there — because nobody wants to find a screw in the carpet.`,
    intro: (n) => `${n} handles emergency HVAC and plumbing service with live dispatch, stocked trucks and flat-rate pricing given before the work starts.`,
    captions: ["Truck rolling out", "Diagnosis on the meter", "Capacitor replaced, same visit", "Panel labeled and tidy", "Flat price on paper", "A cold house by dinner"],
  },
  "hvac-comfort-club": {
    taglines: ["Two visits a year, and your system never surprises you.", "Members skip the line. That's most of the value.", "We'd rather maintain it than sell you a new one."],
    services: [
      { name: "Spring Cooling Tune-Up", desc: "Coil cleaning, refrigerant check, capacitor testing and a written report of anything trending the wrong way.", price: "included" },
      { name: "Fall Heating Tune-Up", desc: "Burner inspection, heat exchanger safety check and airflow measurement before the first cold snap.", price: "included" },
      { name: "Priority Scheduling", desc: "Club members go to the front of the dispatch board during heat waves and freezes, when it matters most.", price: "included" },
      { name: "Member Repair Pricing", desc: "A standing member rate on any repair, including parts, with the price shown before work begins.", price: "15% off" },
      { name: "Filter & Air Quality Plan", desc: "Filters sized to your system and changed on schedule, plus a duct inspection once a year.", price: "add-on" },
      { name: "System Health Report", desc: "A plain-English yearly summary: what's wearing, what's fine and what to budget for next season.", price: "included" },
    ],
    faqs: [
      { q: "What does the club cost?", a: "One monthly rate per system, quoted after we see the equipment. It covers both tune-ups, priority scheduling and the member discount." },
      { q: "Can I cancel?", a: "Anytime, with no fee and no phone call required beyond telling us. We'd rather keep you by being useful than by locking you in." },
      { q: "Does the plan cover parts?", a: "It covers labor at the member rate and the two included visits. Parts are quoted at member pricing before any work begins." },
      { q: "What if my system is old?", a: "Then the health report will tell you exactly how old, what it's costing you and what replacement would look like — once, in writing, with no repeated calls." },
    ],
    specials: [
      { title: "Two Tune-Ups a Year", desc: "Spring cooling and fall heating visits included with every club membership." },
      { title: "Members Skip the Line", desc: "Priority dispatch during the first cold snap and the hottest week of summer." },
    ],
    about: (n) => `${n} exists because most HVAC companies get paid to replace equipment, and we get paid to keep yours running. Club members get both seasonal tune-ups, priority scheduling when the weather turns and a written health report each year that tells you what's wearing out long before it fails at midnight on a holiday. If replacement is genuinely the better answer, you'll get that in writing once — not as a monthly sales call.`,
    intro: (n) => `${n} runs a maintenance club for heating and cooling systems — two tune-ups a year, priority dispatch and honest repair pricing.`,
    captions: ["Coil cleaning, spring", "Heat exchanger check", "Health report, written", "Member call, first in line", "Filter changed on schedule", "Running quietly, all year"],
  },
  "hvac-live-wire": {
    taglines: ["Panels, circuits and permits pulled properly.", "The work an inspector signs off on.", "Generators wired before the season, not during it."],
    services: [
      { name: "Panel Upgrades", desc: "100-amp to 200-amp service upgrades with the permit pulled, the utility coordinated and the inspection passed.", price: "quoted" },
      { name: "EV Charger Installation", desc: "Level 2 chargers wired on a dedicated circuit, sized properly for the car you actually drive.", price: "from $850" },
      { name: "Whole-Home Generators", desc: "Standby generator installs with automatic transfer switches, sized and permitted before storm season.", price: "quoted" },
      { name: "Troubleshooting & Repairs", desc: "Dead circuits, tripping breakers, flickering lights and the outlets that stopped working for no reason.", price: "flat-rate" },
      { name: "Recessed Lighting & Fans", desc: "Can lights, dimmers, ceiling fans and under-cabinet lighting, cut clean and patched where needed.", price: "per fixture" },
      { name: "Safety Inspections", desc: "A whole-home electrical inspection with a written report, prioritized by what's actually dangerous.", price: "$249" },
    ],
    faqs: [
      { q: "Do you pull permits?", a: "On everything that requires one, and we handle the inspection scheduling. Unpermitted electrical work becomes a problem at the worst possible time — usually a sale." },
      { q: "How long does a panel upgrade take?", a: "One day on site, plus the utility disconnect and reconnect. We'll give you the exact window and keep it." },
      { q: "Can my old house handle an EV charger?", a: "Often, yes; sometimes it needs a service upgrade first. We do a load calculation and tell you which one you're looking at before quoting." },
      { q: "Are you licensed?", a: "Master electrician on staff, fully insured, with the license number on every estimate and the truck." },
    ],
    specials: [
      { title: "Storm-Season Generator Check", desc: "Existing standby generators serviced and load-tested before hurricane season every spring." },
      { title: "Panel + EV Bundle", desc: "Book a service upgrade and an EV charger together and the charger install comes in at a bundled rate." },
    ],
    about: (n) => `${n} does the electrical work that has to survive an inspection, a sale and a storm. That means load calculations instead of guesses, permits pulled instead of skipped, and panels labeled so the next electrician can read them. We serve homes and small commercial buildings, install generators before the season gets interesting, and tell you plainly when a repair is cheaper than a replacement.`,
    intro: (n) => `${n} is a licensed electrical contractor doing panel upgrades, EV chargers, generators and troubleshooting — permitted, labeled and inspected.`,
    captions: ["Panel, labeled and dead-fronted", "EV charger on a dedicated circuit", "Generator, load tested", "Recessed lights, cut clean", "Inspection passed", "Written safety report"],
  },

  /* ── Moving & Storage ───────────────────────────────────────────── */
  "moving-load-out": {
    taglines: ["Hourly rate, stated up front, no fuel-fee nonsense.", "Everything wrapped. Nothing scratched.", "Crews who show up at the hour they said."],
    services: [
      { name: "Local Moving", desc: "Two- or three-person crews with truck, pads, straps and dollies, billed by the hour with a two-hour minimum.", price: "hourly" },
      { name: "Apartment Moves", desc: "Stairs, elevators, narrow hallways and the sleeper sofa that will not bend — we've met it before.", price: "hourly" },
      { name: "Packing", desc: "Kitchens and fragile rooms packed in a day, with boxes, paper and tape included in the price.", price: "per room" },
      { name: "Loading & Unloading", desc: "You rent the pod or truck, we load it tight and unload it, then let you return the rental on time.", price: "hourly" },
      { name: "Office Moves", desc: "Desks, filing, IT-safe packing and a weekend schedule so nobody loses a business day.", price: "quoted" },
      { name: "Junk & Donation Runs", desc: "One truck, one run to the donation center or the dump, priced by the load.", price: "from $175" },
    ],
    faqs: [
      { q: "How do you price a local move?", a: "By the hour with the rate stated before we book — truck, equipment and crew included. Materials you use are itemized. There is no fuel surcharge." },
      { q: "Do you charge for travel time?", a: "One short travel charge to reach your address and back at the end of the day. It's on the estimate, not invented on the invoice." },
      { q: "What isn't covered?", a: "Cash, jewelry, firearms, plants and anything alive. We'll happily move a sixty-year-old cedar chest; we won't move your dog." },
      { q: "Can you move a piano?", a: "Yes, with a piano board and enough people. Say so when you book so we send the right crew and enough hours." },
    ],
    specials: [
      { title: "Weekday Discount", desc: "Tuesday through Thursday moves run below weekend rates with the same crew and the same trucks." },
      { title: "Box Buyback", desc: "Unopened boxes and unused materials bought back within thirty days, no receipt hassle." },
    ],
    about: (n) => `${n} is a local crew that tells you the hourly rate before it books you and then works like the clock is paying — because it is. Furniture gets padded, wrapped and strapped, floors get runners, and the truck is loaded by somebody who has done this long enough to know how to fit a house into it. Nothing gets thrown. Nothing gets left behind on the third trip.`,
    intro: (n) => `${n} is a local moving company — hourly crews, padded trucks and honest pricing with no fuel surcharges or surprise line items.`,
    captions: ["Blankets on everything", "Truck loaded tight", "Apartment stairs, third floor", "Runners down the hall", "Boxes staged by room", "Last item off the truck"],
  },
  "moving-long-haul": {
    taglines: ["One truck, one driver, your whole house.", "A real quote, in writing, with the delivery window.", "Interstate moves without the broker-roulette."],
    services: [
      { name: "Interstate Moving", desc: "Your load stays on one truck with one driver from pickup to delivery — no cross-docked warehouses.", price: "quoted flat" },
      { name: "Corporate Relocation", desc: "Household goods, temporary storage and a single point of contact for the family and the HR department.", price: "by agreement" },
      { name: "Full-Pack Service", desc: "A packing crew a day or two before the truck arrives, so the house is boxed and labeled when the load starts.", price: "quoted" },
      { name: "Storage in Transit", desc: "Climate-controlled storage between homes when closing dates don't line up, billed monthly.", price: "from $149/mo" },
      { name: "Vehicle Transport", desc: "One car or two towed behind the load, or arranged on a carrier with insurance handled.", price: "quoted" },
      { name: "Delivery Windows", desc: "A confirmed date range in writing, plus GPS tracking and a call the day before arrival.", price: "included" },
    ],
    faqs: [
      { q: "How is a long-distance move priced?", a: "A flat quote written from an in-home or video inventory. Weight, distance and access are the variables, and all three are explained on the estimate." },
      { q: "Will my furniture change trucks?", a: "No. That's the point. Your load stays on one truck with one driver from pickup to delivery. It's on the contract in writing." },
      { q: "How long does delivery take?", a: "Depending on distance, usually two to ten days from pickup. You get the window before you sign, and a call the day before arrival." },
      { q: "What if my closing date slips?", a: "Tell us as soon as you know. Loads can be held in climate storage and the delivery window moved without losing your spot on the schedule." },
    ],
    specials: [
      { title: "One-Truck Guarantee", desc: "Your household goods load on one truck and stay on it — promised in writing, not just on the phone." },
      { title: "Date-Lock Discount", desc: "Book your delivery window a month ahead and the quote comes in at a lower rate for the same service." },
    ],
    about: (n) => `${n} has moved families across the country for long enough to know the horror stories, so we built the business to avoid them: one truck per household, one driver who calls you by name, a flat written quote, and a delivery window we hold ourselves to. No broker handing your load to a cheaper carrier. No warehouse where things go missing. Just your house, on wheels, headed somewhere.`,
    intro: (n) => `${n} handles long-distance moves with one truck, one driver, a written flat quote and a delivery window that holds.`,
    captions: ["Loaded for the long haul", "One truck, one driver", "Inventory, checked off", "Storage in transit", "Delivery day, back of the truck", "Unloaded and reassembled"],
  },
  "moving-the-annex": {
    taglines: ["Gated, lit, camera'd and climate-controlled.", "Month to month. No lock-in, no rate games.", "Store it here until you're ready to deal with it."],
    services: [
      { name: "Climate-Controlled Units", desc: "Air-conditioned buildings that protect furniture, electronics, documents and anything wood.", price: "from $119/mo" },
      { name: "Drive-Up Units", desc: "Ground-floor units you pull straight up to, for the lawn equipment and the shop tools.", price: "from $89/mo" },
      { name: "RV & Boat Parking", desc: "Wide, gated spaces with 30-amp power available and enough room to back a trailer without a crowd watching.", price: "from $75/mo" },
      { name: "Moving Supplies", desc: "Boxes, tape, covers and lock cylinders for sale in the office — including the one you forgot.", price: "retail" },
      { name: "Truck Rental", desc: "A box truck on site by the hour for the trip nobody wants to make twice.", price: "$29/hr" },
      { name: "Month-to-Month Terms", desc: "No six-month contract, no cancellation fee, no automatic rate hike after three months.", price: "included" },
    ],
    faqs: [
      { q: "What's the minimum rental?", a: "One month, and after that you pay month to month. Move out on the 20th, pay through the 20th, and we prorate the difference." },
      { q: "Do rates go up after a few months?", a: "Only once a year, announced in writing thirty days ahead, and never for a unit you've rented for under six months." },
      { q: "How secure is the property?", a: "Gated with individual codes, cameras at every entrance, lighting along the aisles and a manager on site daily." },
      { q: "Does climate control matter?", a: "In this humidity, absolutely — for anything wooden, electronic or upholstered. It's the difference between a sofa you keep and one you throw out." },
    ],
    specials: [
      { title: "First Month Discount", desc: "New tenants take the first month at a discount, with no administration fee attached." },
      { title: "Boat & RV Spaces", desc: "Wide gated spaces with 30-amp power, rented month to month like the rest of the property." },
    ],
    about: (n) => `${n} is a storage property that behaves: gated access with your own code, cameras on every drive, climate control in the main buildings and a manager who answers the phone. Units are clean, dry and easy to reach, rates are posted instead of negotiated, and nobody calls to sell you a bigger one every quarter. Month-to-month means month-to-month — lockers when you need them, gone when you don't.`,
    intro: (n) => `${n} rents climate-controlled storage, drive-up units and gated RV parking — month to month, with posted rates and on-site security.`,
    captions: ["Gated drive, code entry", "Climate building, 72°F", "Drive-up unit, open door", "RV and boat spaces", "Moving supplies in the office", "Month to month, no lock-in"],
  },

  /* ── Food Trucks & Pop-Ups ──────────────────────────────────────── */
  "foodtruck-find-the-truck": {
    taglines: ["Today's stop is posted below. Go.", "Sunday night, the week's schedule goes up.", "If we move, you get a text."],
    services: [
      { name: "Lunch Stops", desc: "Same corners on the same days, so lunch runs don't turn into a search party.", price: "from $8" },
      { name: "Thursday Night Spot", desc: "The weekly evening stop with the longest line and the best light, from four until sold out.", price: "menu priced" },
      { name: "Festival Vending", desc: "Full-service vending at local festivals with a shortened menu built for speed.", price: "menu priced" },
      { name: "Preorders Here", desc: "Call or message ahead for larger orders and skip the line entirely at pickup.", price: "same price" },
      { name: "Catering & Parties", desc: "Set menus for offices, graduations and birthdays with the minimum and the total quoted up front.", price: "from $600" },
      { name: "Text Alerts", desc: "Sign up once for schedule changes, new stops and the days we sell out early.", price: "free" },
    ],
    faqs: [
      { q: "Where's the truck today?", a: "Today's stop, address and hours are at the top of this page, updated every Sunday night and whenever weather moves us." },
      { q: "What time do you sell out?", a: "Most nights by seven. When we're down to the last few, it gets posted — so follow along if you're driving out." },
      { q: "Can I preorder for a group?", a: "Yes. Message the day before with a headcount and we'll have it bagged and ready at a set time." },
      { q: "Do you cater private events?", a: "All winter and most weeknights, with a set menu and a flat quote. Weekends in summer fill early." },
    ],
    specials: [
      { title: "Schedule Posted Sunday", desc: "Four or five stops a week, posted the night before the week starts, rain plans included." },
      { title: "Preorder Window", desc: "Skip the line — call ahead with your order and it's bagged when you reach the window." },
    ],
    about: (n) => `${n} is a truck that keeps a schedule, which sounds like a small thing until you've driven across town for food that had already moved. Stops are posted Sunday night, changes go out by text, and the special rotates weekly. Everything's prepared that morning, cooked when you order it and handed out by somebody who will tell you honestly what's best today.`,
    intro: (n) => `${n} is a food truck keeping a posted weekly schedule — today's stop, the special and catering with the minimum quoted up front.`,
    captions: ["Today's corner, 11 to 2", "The Thursday night spot", "Sold out by seven", "Preorders bagged", "Festival weekend", "Schedule up Sunday night"],
  },
  "foodtruck-slow-line": {
    taglines: ["The line is the review.", "Smashed to order, one by one, from a window the size of a door.", "We sell out. That's not a marketing line, that's a warning."],
    services: [
      { name: "The Double Smash", desc: "Two patties pressed hard on the flat top, American cheese, house sauce, griddled bun. No substitutions.", price: "$11" },
      { name: "The Single", desc: "Same burger, one patty, for people with plans afterwards.", price: "$8" },
      { name: "Fully Loaded Fries", desc: "Hand-cut, double-fried, buried in cheese, sauce, onions and whatever the kitchen decided this week.", price: "$9" },
      { name: "Veggie Stack", desc: "A griddled mushroom-and-bean patty with the same cheese and sauce, because nobody should watch their friends eat.", price: "$9" },
      { name: "Shakes & Floats", desc: "Thick enough that the straw stands up. Root beer floats when the heat is serious.", price: "$6" },
      { name: "Family Pack", desc: "Four doubles, two fries and four drinks, boxed for the car — it's how half our customers order.", price: "$42" },
    ],
    faqs: [
      { q: "Why is the line so long?", a: "Because everything is smashed to order on one griddle. We could pre-cook and move faster. We're not going to." },
      { q: "Do you run out?", a: "Every night, usually around seven. Ground beef is bought fresh that morning, and when it's gone it's gone." },
      { q: "Can I order ahead?", a: "Yes, and locals do. Message with your order before three and it'll be ready at the window, no line." },
      { q: "Do you have a bathroom?", a: "Not on the truck, no. There's a bench, a water bowl for dogs and the gas station next door knows us." },
    ],
    specials: [
      { title: "Burger of the Week", desc: "One weekly build off the board — posted Monday, gone by Wednesday if it's good." },
      { title: "Text When We Move", desc: "Sign up for the big locations and the days we're sold out early — no spam, just sauce." },
    ],
    about: (n) => `${n} is one griddle, two cooks and a menu short enough to remember. Beef gets ground fresh in the morning, patties get smashed to order, and the cheese goes on before the flip. There's no drive-through, no app and no loyalty points — just a window, a line of people who come every Thursday, and a text list for the nights we change location at the last minute.`,
    intro: (n) => `${n} is a smashburger truck with a short menu, a long line and a real sell-out time — text alerts for location changes.`,
    captions: ["Smashed hard on the flat top", "Cheese before the flip", "Hand-cut fries, double-fried", "The line at six", "Sold out at 7:04", "Family box for the car"],
  },
  "foodtruck-rolling-cart": {
    taglines: ["Book the truck. We'll feed the whole party.", "From twenty lunches to four hundred plates.", "Weddings, offices, festivals and graduations."],
    services: [
      { name: "Private Catering", desc: "A set menu cooked on site for birthdays, weddings and graduations, priced per head with the minimum stated.", price: "from $16/head" },
      { name: "Office Lunch Runs", desc: "Scheduled weekly or monthly visits to your jobsite, plant or office, with preorders collected the day before.", price: "per head" },
      { name: "Festival Vending", desc: "Full vending with a fast menu, extra hands and the permits and power handled before the gates open.", price: "by agreement" },
      { name: "Wedding & Reception Service", desc: "Late-night plates or a full dinner service, timed to your schedule and coordinated with your planner.", price: "from $1,800" },
      { name: "Custom Menus", desc: "We'll build the menu around your family's favorites — soup to dessert — for crowds over forty.", price: "quoted" },
      { name: "Staffing Add-On", desc: "Extra servers and a bartender for larger events so people aren't queuing for forty minutes.", price: "per staffer" },
    ],
    faqs: [
      { q: "What's your minimum?", a: "Forty guests for private catering, twenty for a regular office run. Both numbers are on the quote before you commit." },
      { q: "How far do you travel?", a: "About an hour out for standard pricing. That's a real hour — mileage beyond it is quoted at cost, receipts shown." },
      { q: "Do you need power and water?", a: "The truck carries its own water and a generator for most setups. For festivals we can tap in if the site provides 30-amp service." },
      { q: "How far ahead should we book?", a: "Two weeks is comfortable, four is better for spring weekends. Peak Saturdays go a couple of months out." },
    ],
    specials: [
      { title: "Office Lunch Program", desc: "A standing weekly visit at a set time with preorders in by the day before — the line never forms." },
      { title: "Party Package", desc: "Three proteins, two sides and drinks for forty or more, with setup, service and cleanup included." },
    ],
    about: (n) => `${n} is a catering-first truck, which means the calendar is full of offices, graduations and weddings rather than street corners. Menus get built around your group — what your family likes, what your crew eats, what the kids at the reception will actually finish. We handle the permits, the power and the setup, then feed everyone in the same window instead of in waves.`,
    intro: (n) => `${n} caters from a truck — office lunch programs, parties and weddings with custom menus, staffing and the minimum quoted up front.`,
    captions: ["Set up for forty", "Office lot at noon", "Custom menu board", "Service, no queue", "Festival weekend", "Plates out, all at once"],
  },

  /* ── Veterinary Clinic ──────────────────────────────────────────── */
  "vet-good-visit": {
    taglines: ["The appointment your dog doesn't hide from.", "Written estimates before treatment. Always.", "Treats, towel wraps and a slower exam table."],
    services: [
      { name: "Wellness Exam", desc: "A full nose-to-tail check with the cost in your hand before anything else happens. Thirty minutes, not seven.", price: "$59" },
      { name: "Vaccines & Titers", desc: "Core and lifestyle vaccines sized to your pet's real exposure — or titer testing if you'd rather not over-vaccinate.", price: "per vaccine" },
      { name: "Sick Visits", desc: "Same-day slots held every morning for the limping, the itching and the not-eating-anything.", price: "exam + tx" },
      { name: "Dentistry", desc: "Cleaning with full-mouth X-rays, and a straight answer about which teeth actually need to come out.", price: "quoted" },
      { name: "Surgery", desc: "Spay, neuter and soft-tissue procedures with a pre-op panel, pain plan and a photo update the same evening.", price: "quoted" },
      { name: "Behavior Consults", desc: "Hour-long visits for the barking, the spraying and the cat who has opinions, with a written training plan.", price: "$110" },
    ],
    faqs: [
      { q: "Will I know the cost beforehand?", a: "Yes. A written estimate comes before any treatment, and if the plan changes you get a call from the exam room, not a lecture at checkout." },
      { q: "My dog is terrified of the vet.", a: "That's most of what we practice. Pheromone towels, treat distraction, exams on the floor when that's better, and no scruffing. Ever." },
      { q: "Do you see cats separately?", a: "Feline patients get the first appointments of the day and their own quiet exam room away from the dogs. It changes everything for a nervous cat." },
      { q: "What if I can't afford treatment today?", a: "We'll tell you what's essential now and what can wait, then go over insurance, financing and payment options honestly. Nobody gets shamed here." },
    ],
    specials: [
      { title: "Puppy & Kitten Plan", desc: "Exams, core vaccines and deworming bundled at one package price for the first four months." },
      { title: "Feline Morning", desc: "The first hour of the day is reserved for cats only — quiet waiting room, no barking." },
    ],
    about: (n) => `${n} is a small-animal clinic built around making the visit less awful for the animal. Exams happen at the pet's pace, on the floor if that's where they're calm, with treats instead of force where it works. Costs are written before treatment, cats get their own quiet morning, and the results call comes from the person who ran the test. Careful medicine, delivered kindly.`,
    intro: (n) => `${n} is a low-stress veterinary clinic — longer exams, written estimates before treatment and a feline-only morning every day.`,
    captions: ["Exam at the pet's pace", "Treat distraction", "Feline hour, no dogs", "Estimate, written first", "Dental X-ray", "Going home calm"],
  },
  "vet-barn-call": {
    taglines: ["We come to the truck, the pen and the fence line.", "Herd health, equine work and farm calls six days a week.", "Twenty years of parish roads, mostly before sunrise."],
    services: [
      { name: "Farm Calls", desc: "On-site exams and treatment for cattle, horses, goats and everything else that won't fit in a carrier.", price: "call fee + tx" },
      { name: "Herd Health Plans", desc: "Vaccination protocols, parasite control and breeding soundness built to your operation and your calendar.", price: "per head" },
      { name: "Equine Dentistry & Care", desc: "Floating, vaccinations, lameness evaluation and prepurchase exams for horses bought and sold.", price: "quoted" },
      { name: "Emergency Care", desc: "Colic, dystocia, lacerations and down cattle — an answering service that reaches a vet, day or night.", price: "call fee" },
      { name: "Pregnancy & Ultrasound", desc: "Preg checking and ultrasound on site, with results recorded as we walk the pens.", price: "per head" },
      { name: "Certifications", desc: "Health certificates and testing for cattle, horses and show stock moving across state lines.", price: "per certificate" },
    ],
    faqs: [
      { q: "How do farm calls work?", a: "Call with the address and the problem, and we'll route you with the truck already out that way. We charge a call fee plus treatment — both quoted before we roll." },
      { q: "Do you do emergencies at night?", a: "Yes, for colic, calving trouble and lacerations. The answering service reaches a vet, not a receptionist reading a script." },
      { q: "Can you vaccine the whole herd in one visit?", a: "That's the reason to book a herd day: we set up, run the pens and process everything in one pass, which costs less than six trips." },
      { q: "Do you handle health papers for sales?", a: "Regularly, for sale barns, shows and out-of-state moves. Bring the paperwork and we'll test, sign and file it the same day." },
    ],
    specials: [
      { title: "Herd Day Rate", desc: "Book a full day and the call fee drops while we work through vaccinations, preg checks and testing in one pass." },
      { title: "Spring Equine Special", desc: "Vaccines, Coggins and a dental float in one visit for horses due for their annual work." },
    ],
    about: (n) => `${n} is a large-animal practice, which means the clinic has wheels and most of the work happens on your property. We run herd days in the spring and fall, take colic calls at two in the morning, and handle the paperwork that show and sale stock requires. Two decades of these roads means we know which gates to close behind us and which dogs are friendly.`,
    intro: (n) => `${n} is a large-animal veterinary practice making farm calls six days a week — herd health, equine care and after-hours emergency service.`,
    captions: ["Truck at the gate", "Pen work, herd day", "Preg check, on site", "Colic call, 2 AM", "Health papers signed", "Back on the road"],
  },
  "vet-night-paws": {
    taglines: ["Open when your vet isn't.", "A vet on the floor, not a phone tree.", "Wait times posted hourly. We're not hiding anything."],
    services: [
      { name: "Urgent Care Visits", desc: "Vomiting, lacerations, limping, allergic reactions and the 'something is wrong' visits, triaged on arrival.", price: "exam fee" },
      { name: "After-Hours Emergency", desc: "Open 6 PM to 6 AM every night, weekends and holidays included, with a veterinarian in the building.", price: "by treatment" },
      { name: "In-House Diagnostics", desc: "Bloodwork, ultrasound and X-ray done on site, so the answer comes in forty minutes instead of tomorrow.", price: "per test" },
      { name: "Oxygen & Critical Care", desc: "Heated oxygen cages, IV fluids, monitoring and a technician charting vitals through the night.", price: "per night" },
      { name: "Surgery & Stabilization", desc: "Emergency surgery and stabilization for bloat, obstructions and trauma, with the estimate given first.", price: "quoted" },
      { name: "Transfer Coordination", desc: "We stabilize, then call your daytime vet and send records over ourselves before you arrive.", price: "included" },
    ],
    faqs: [
      { q: "Should I come in right now?", a: "Call first so we can tell you whether to come immediately or watch for twenty minutes. If it's bloat, a car accident or a seizure, come straight in." },
      { q: "What does an ER visit cost?", a: "The exam fee is stated when you call, and a written treatment estimate comes before anything happens. Stabilization never waits on a credit card." },
      { q: "How long will we wait?", a: "Critical patients go first, always. Current wait times are posted hourly, and we'll tell you honestly when we're at three hours." },
      { q: "Will you talk to our regular vet?", a: "We call them ourselves, send records and images before you leave, and hand over the case in the morning. Nobody starts from scratch." },
    ],
    specials: [
      { title: "Wait Times Posted Hourly", desc: "Updated every hour on this page, so you know what you're walking into before you load the car." },
      { title: "Transfer Package", desc: "Records, images and a written summary sent to your daytime vet before you get there in the morning." },
    ],
    about: (n) => `${n} exists for the hours when everything happens: nights, weekends and holidays. There's always a veterinarian in the building, a technician charting vitals through the night and an in-house lab that turns results around in under an hour. Wait times get posted hourly because pretending everyone is seen immediately helps nobody at 2 AM.`,
    intro: (n) => `${n} is an after-hours emergency and urgent-care clinic — a vet on the floor from six to six, in-house imaging and wait times posted hourly.`,
    captions: ["Waiting room, 11 PM", "X-ray, in-house", "Oxygen cage, monitored", "Vitals, charted hourly", "Records sent to your vet", "Stabilized by morning"],
  },

  /* ── Brewery & Taproom ──────────────────────────────────────────── */
  "brewery-brew-house": {
    taglines: ["Twelve lines, brewed thirty feet from where you're sitting.", "Cans to go, crowlers filled fresh, growlers welcome.", "The taproom is the storefront."],
    services: [
      { name: "Taproom Pours", desc: "Twelve lines with the year-rounds and whatever the brewer felt like making this month.", price: "$6+" },
      { name: "Cans & Crowlers", desc: "Cold cans from the cooler and crowlers filled to order, dated on the bottom so you know what you've got.", price: "varies" },
      { name: "Brewhouse Tours", desc: "A walk through the brewhouse and cellar with somebody who has to hose it out afterwards.", price: "free" },
      { name: "Growler Fills", desc: "Bring your own or buy one here. Fills are sealed, dated and cold for the ride home.", price: "per fill" },
      { name: "Mug Club", desc: "A numbered mug on the wall, first pours on release days and a member night once a quarter.", price: "$120/yr" },
      { name: "Private Events", desc: "Weeknight taproom buyouts with a beer list picked for your group and a food truck out front.", price: "from $800" },
    ],
    faqs: [
      { q: "What's pouring right now?", a: "The taplist is updated as kegs blow, so what's on this page is what's on the wall. If something's low, it's marked." },
      { q: "Can we get cans for an event?", a: "Yes, with a week's notice for anything more than a couple of cases. We'll tell you what's available and what it costs." },
      { q: "Do you have food?", a: "A food truck most nights, snacks always, and outside food is welcome. Check the calendar for who's parked out front." },
      { q: "Are dogs and kids allowed?", a: "Dogs on the patio and usually inside. Kids until eight, with root beer on the menu and a corner people fight over." },
    ],
    specials: [
      { title: "Growler Sunday", desc: "Bring your own growler on Sundays and fills come in at a lower price all day." },
      { title: "Mug Club", desc: "A numbered mug on the wall, first pours on release day and a quarterly member night." },
    ],
    about: (n) => `${n} brews on a ten-barrel system you can see from the bar, which is why the tap list moves and why we keep four or five favorites on year-round. Tours are free because the brewhouse is right there; cans get dated because fresh beer deserves a date; and the patio is dog-friendly because it always was. Come for the beer, stay because the food truck smells too good to leave.`,
    intro: (n) => `${n} is a production brewery with a taproom — twelve lines, cans and crowlers to go, free tours and a dog-friendly patio.`,
    captions: ["Brewhouse, mid-boil", "Twelve lines on the wall", "Cans, dated and cold", "Growler fills Sunday", "Food truck out front", "Mug club on the wall"],
  },
  "brewery-fermentation-row": {
    taglines: ["New cans every Thursday. The line starts Wednesday.", "Hazy, loud and gone by Saturday.", "Follow the drop dates. That's the whole system."],
    services: [
      { name: "Thursday Can Drop", desc: "A new release canned that morning, four-packs to go and the taproom tapping it at noon.", price: "$18-22/4pk" },
      { name: "Taproom, 14 Lines", desc: "Fourteen taps, always with two or three things you've never seen on a menu twice.", price: "$7+" },
      { name: "Release List", desc: "A text list you get on Wednesday night with the style, the hops and the can count before anyone else.", price: "free" },
      { name: "Wholesale & Distribution", desc: "Cans in sixty-plus stores and bars around the region, with a map of where to find them.", price: "by account" },
      { name: "Pop-Ups & Taps Takeovers", desc: "Guest taps, food pop-ups and the occasional collaboration brew with somebody local.", price: "varies" },
      { name: "Merch Drops", desc: "Shirts, glassware and a hoodie that sells out every single time we print it.", price: "varies" },
    ],
    faqs: [
      { q: "How do I get cans?", a: "Join the release list and show up Thursday. Cans go to the taproom first; what's left goes out to distribution on Friday morning." },
      { q: "Do you ship?", a: "Not directly — state law, not our choice. We'll point you at the stores and bars that carry us and tell you what's landing where." },
      { q: "Is there always a line?", a: "On release Thursdays, yes, and it's part of the fun. Weeknights are calm, and the taps stay on until they blow." },
      { q: "Why so much hazy IPA?", a: "Because we drink it. There's a lager and a stout on permanently as well — but yes, hops run this building." },
    ],
    specials: [
      { title: "Thursday Drop", desc: "New cans every Thursday at noon, with the release list texted the night before." },
      { title: "Release List", desc: "Style, hops and can count texted Wednesday night. No spam, just beer you can't get Friday." },
    ],
    about: (n) => `${n} makes beer meant to be drunk fresh, which is why cans get released Thursday instead of sitting in a warehouse. We brew mostly hop-forward styles, rotate everything else, and keep the list honest: what's on tap is what's in the tank, and what's canned is dated on the bottom. The taproom is loud, the line is friendly and the release list is the fastest way in.`,
    intro: (n) => `${n} is a modern craft brewery releasing fresh cans every Thursday — fourteen taps, a release text list and distribution around the region.`,
    captions: ["Canning line, Thursday morning", "The line, 11:55", "Fourteen taps, moving", "Release list, Wednesday text", "Sold out by Saturday", "Pop-up out front"],
  },
  "brewery-old-barrel": {
    taglines: ["Cask ale, oak panels and your stool waiting.", "Ten years of the same Friday pint.", "A brewhouse that behaves like a pub."],
    services: [
      { name: "Cask Ale", desc: "Hand-pulled from the cask, served at cellar temperature, tapped and settled properly before it's poured.", price: "$6" },
      { name: "Year-Round Session Beers", desc: "Bitter, brown, stout and a mild on permanently — the beers you can have two of.", price: "$5-7" },
      { name: "Weekly Specials Board", desc: "One seasonal brew a week, chalked on the board behind the bar, gone when it's gone.", price: "varies" },
      { name: "Growler Fills", desc: "Filled to the brim from the tap, sealed and dated, with a glass deposit refunded when you bring it back.", price: "per fill" },
      { name: "Pub Nights", desc: "Trivia on Wednesdays, darts in the back room and a four-piece band the last Saturday of the month.", price: "free" },
      { name: "Bar Snacks & Bites", desc: "Scotch eggs, sausage rolls, cheese boards and chips — the kind of food a pub should serve.", price: "$6-14" },
    ],
    faqs: [
      { q: "What's cask ale?", a: "Beer fermented and conditioned in the cask, served naturally carbonated at cellar temperature. Softer than Keg, and if you've only had it cold you haven't had it right." },
      { q: "Can we reserve a table?", a: "The snug and the back room, yes, for groups of six or more. The bar itself is first come and always will be." },
      { q: "Do you serve anything besides beer?", a: "Wine, cider, a couple of spirits and soft drinks — nobody gets left out. The bar snacks are worth the trip on their own." },
      { q: "Is it a family place?", a: "Kids until eight in the dining side, with a decent menu for them. After that it's a pub, which it has been since 2011." },
    ],
    specials: [
      { title: "Trivia Wednesdays", desc: "Six rounds, teams of six, first pint for the winners and the same questions nobody ever gets right." },
      { title: "Cask Festival", desc: "Twice a year we tap twelve casks at once, including the ones the brewer will not make again." },
    ],
    about: (n) => `${n} is a brewhouse that behaves like a pub: a permanent core of session beers, one chalked special a week, and cask ale pulled properly at cellar temperature. The fire gets lit when it's cold, the trivia is on Wednesdays and the bar itself is still first come, first served. Regulars have been on the same stools since we opened, which is the highest compliment a room like this can get.`,
    intro: (n) => `${n} is a traditional brewhouse and pub — hand-pulled cask ale, permanent session beers, bar snacks and a snug that's been booked out since 2011.`,
    captions: ["Hand-pulled, properly", "The taps, worn smooth", "Fire lit when it's cold", "Trivia Wednesday, six rounds", "Bar snacks, all day", "Regulars' stools, unchanged"],
  },
};
