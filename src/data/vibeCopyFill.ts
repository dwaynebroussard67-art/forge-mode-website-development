import type { IndustryCopy } from "../lib/types";

/* ── Per-vibe copy — depth in the existing categories ─────────────────
 * One more genuinely different direction each for bar & grill, childcare,
 * tattoo, pet care, law, fitness, seafood, cleaning, boutique and salon.
 * These industries already had one or two voices; these entries add a
 * third that argues with both of them.                                   */

export const VIBE_COPY_FILL: Record<string, Partial<IndustryCopy>> = {
  /* ── Bar & Grill ── */
  "bar-corner-booth": {
    taglines: ["Your booth's still here.", "Cold beer, hot plates, no hurry.", "The regulars get here early. So does the cornbread."],
    services: [
      { name: "Plate Lunch", desc: "One meat, two sides and bread, out of the kitchen in ten minutes flat.", price: "$12" },
      { name: "Friday Steak Night", desc: "Ribeye, baked potato and a salad bar that's actually good, Fridays from five.", price: "$24" },
      { name: "Wings & Fries", desc: "Fried to order, six sauces, and a ranch that regulars ask to buy by the pint.", price: "$14" },
      { name: "Burger Basket", desc: "Half-pound, smashed on the flat top, dressed the way you say it.", price: "$13" },
      { name: "Local Drafts", desc: "Six taps, two of them from breweries within an hour of this building.", price: "$6" },
      { name: "Family Table", desc: "Long table by the window, kids' menu, high chairs, no side-eye from the bar.", price: "reservations" },
    ],
    faqs: [
      { q: "Do you take reservations?", a: "For the family table and parties of eight or more, yes. Everything else is walk-in — grab a booth, we'll find you." },
      { q: "What time does the kitchen close?", a: "Ten on weeknights, midnight on Friday and Saturday. The bar runs later than the fryer." },
      { q: "Is it loud in there?", a: "Depends on the night. Game nights are loud, Tuesday afternoons are quiet enough for a plate lunch meeting." },
      { q: "Do you do to-go?", a: "Yes — call ahead and it's boxed, bagged and on the counter when you walk in. Plate lunches go out fast at noon." },
    ],
    specials: [
      { title: "Daily Plate Lunch", desc: "Meat and two, Monday through Friday, 11 to 2. Different every day, posted on the board." },
      { title: "Friday Steak Night", desc: "Ribeye and a loaded potato, Fridays from five until the steaks run out." },
    ],
    about: (n) => `${n} is a booth-and-a-beer kind of place. The kitchen runs plate lunches at noon, steaks on Friday night and wings until the fryer gets tired. Regulars have their seats, kids get high chairs, and the ranch dressing has its own fan club. Nothing here is trying to be a concept — it's trying to be the place you go back to.`,
    intro: (n) => `${n} is the neighborhood grill: plate lunches, Friday steaks, local drafts and a booth with your name on it.`,
    captions: ["Plate lunch, 11:30", "Friday steak night", "Six taps, two local", "The family table", "Regulars' corner", "Booth number four"],
  },
  "bar-back-bar": {
    taglines: ["Twelve stools. One short list. All of it considered.", "Reservations for four, no more.", "The door's easy to miss. That's on purpose."],
    services: [
      { name: "House Cocktails", desc: "Twelve drinks, rotated seasonally, built on syrups and infusions made back here every week.", price: "$14" },
      { name: "Amari & Digestifs", desc: "Twenty bottles of bittersweet, poured neat or over one rock, with someone who can explain them.", price: "$12" },
      { name: "Bar Seating", desc: "Twelve stools, first come first served. The best seat in the house is at the bar at six.", price: "walk-in" },
      { name: "Table Reservations", desc: "Four tops and a booth, reserved in two-hour seatings so the room stays unhurried.", price: "reserved" },
      { name: "Small Plates", desc: "Six things, done properly — a short menu that fits on a postcard and changes with the season.", price: "$9–$18" },
      { name: "Private Room", desc: "Twelve seats behind the curtain, with a set list and a bartender who stays in the room.", price: "by quote" },
    ],
    faqs: [
      { q: "Do you take walk-ins?", a: "The bar is walk-in only, and it's the best place to sit. Tables are reserved — book ahead for a weekend." },
      { q: "Is there a dress code?", a: "No code, no doorman. Just keep it civil and keep your phone off speaker." },
      { q: "Can you make a classic I don't see on the list?", a: "If we have the bottle, yes. If we don't, we'll tell you straight instead of improvising something sad." },
      { q: "How many people can the private room hold?", a: "Twelve comfortably, fourteen if they like each other. Set list and pricing quoted before you commit." },
    ],
    specials: [
      { title: "Sunday Amaro Hour", desc: "Five to seven, half price on every amaro and bitter on the back shelf." },
      { title: "Private Room", desc: "Twelve seats, a set list built for your group, and the room to yourselves for three hours." },
    ],
    about: (n) => `${n} is twelve stools, a short list and a room that gets quiet enough to talk. No televisions, no frozen anything, no drinks invented to go viral — just a bar built around the classics and a handful of house drinks that took years to get right. It's small on purpose. Reservations exist for people who like to plan; the bar exists for everyone else.`,
    intro: (n) => `${n} is a twelve-stool cocktail room with house-made syrups, a short considered list and a private room behind the curtain.`,
    captions: ["Twelve stools at six", "Syrups made out back", "The back shelf", "Private room, lit low", "Last seating, 10:30", "The door you walked past"],
  },

  /* ── Childcare & Daycare ── */
  "childcare-nap-time": {
    taglines: ["Small groups. Real routine. Happy kids.", "Four babies, two teachers, zero chaos.", "We nap. You work. Everybody wins."],
    services: [
      { name: "Infant Care (6 weeks–12 months)", desc: "Four infants per room with two caregivers, feeding and nap schedules kept to your baby's rhythm.", price: "weekly rate" },
      { name: "Toddler Room (1–3 years)", desc: "Structured play, language work, and a nap block that actually happens every afternoon.", price: "weekly rate" },
      { name: "Preschool (3–5 years)", desc: "Pre-reading, numbers, manners and getting along — the skills kindergarten teachers notice first.", price: "weekly rate" },
      { name: "Daily Reports", desc: "What they ate, when they slept, what they did and what mood they were in. Sent before pickup every day.", price: "included" },
      { name: "After-School Care", desc: "Pickup from the local school, snack, homework help and quiet play until you're off work.", price: "weekly rate" },
      { name: "Part-Time Schedule", desc: "Two and three-day options for families who only need a few days a week.", price: "by schedule" },
    ],
    faqs: [
      { q: "What are your ratios?", a: "Four infants to two caregivers in the baby room, and one to eight with our older groups. Lower than the state requires." },
      { q: "How do you handle sick days?", a: "Fever or vomiting means pickup, and we'll call you early rather than late. It keeps every other family's week intact." },
      { q: "What's the nap routine?", a: "Same time, same cot, same lullaby record, every single day. Lying down at twelve and up by two." },
      { q: "Can I visit during the day?", a: "You can, and plenty of parents do. Call first so we can meet you at the door instead of interrupting the room." },
    ],
    specials: [
      { title: "Part-Time Openings", desc: "Two and three-day spots open in the toddler room, ideal for families who work a short week." },
      { title: "Sibling Rate", desc: "Second child enrolled, ten percent off the second tuition. Every month, not just the first." },
    ],
    about: (n) => `${n} runs small rooms with real routines: same nap time, same songs, same faces every day. Our ratios are lower than the state requires because the difference between a calm room and a chaotic one is usually one more adult. Parents get a written report every afternoon, and infants set their own schedule until they're ready for ours.`,
    intro: (n) => `${n} is a small licensed daycare with low ratios, real routines and daily reports home. Infants, toddlers and preschool.`,
    captions: ["Nap room at noon", "Small groups, real attention", "Daily report home", "Toddler table", "Preschool corner", "Same faces every day"],
  },
  "childcare-sunroom": {
    taglines: ["Less screen time, more mud.", "Garden classroom, real weather, real play.", "We go outside. Every day. Bring boots."],
    services: [
      { name: "Outdoor Classroom", desc: "Mornings outside in every season — garden beds, mud kitchen, water table and a digging patch.", price: "included" },
      { name: "Nature Preschool", desc: "Reading, counting and observation taught on the trail, in the garden and around the fire pit.", price: "weekly rate" },
      { name: "Garden Program", desc: "Kids plant it, water it, pick it and eat it. They try vegetables here they won't touch at home.", price: "included" },
      { name: "Full-Day Care", desc: "7 AM to 5:30 PM with breakfast, lunch and two snacks, all cooked in our kitchen.", price: "weekly rate" },
      { name: "Summer Camp", desc: "Eight weeks of creeks, forts, garden harvests and water days for ages four through eight.", price: "by week" },
      { name: "Meals & Snacks", desc: "Hot lunch daily, produce from the garden in season, no corn syrup and no mystery meat.", price: "included" },
    ],
    faqs: [
      { q: "Do they really go outside in the cold?", a: "In all but the worst weather, yes — that's the whole point. Send a coat and boots, we keep spares for the kids who forget." },
      { q: "How much screen time?", a: "None. There is one screen in this building and it's at the front desk for the checkout system." },
      { q: "What about allergies?", a: "Nut-free building, and we work any allergy into the meal plan with documentation from your pediatrician." },
      { q: "Is the curriculum play-based or academic?", a: "Play-based, with real literacy and math embedded in it. They go to kindergarten able to read their own name and count a garden row." },
    ],
    specials: [
      { title: "Summer Camp", desc: "Weekly sessions with garden harvests, creek days and a Thursday cookout. Sells out by April." },
      { title: "Garden Share", desc: "Families take home produce from the garden bed their child planted and watered all summer." },
    ],
    about: (n) => `${n} teaches in the yard. Kids spend their mornings in the garden, on the trail or in the mud kitchen, and the reading, counting and problem-solving grow out of what they're doing out there. Meals are cooked in our kitchen with produce the kids helped grow. If your child comes home filthy, that's a good day, not a bad one.`,
    intro: (n) => `${n} is a nature-first daycare with an outdoor classroom, a working garden and real meals — no screens, all weather, every day.`,
    captions: ["Outdoor classroom", "Garden harvest day", "Mud kitchen, Tuesday", "Trail walk in October", "Lunch from the garden", "Coming home muddy"],
  },

  /* ── Tattoo & Piercing ── */
  "tattoo-clean-line": {
    taglines: ["Healed work is the only portfolio that counts.", "Fine lines, single needle, no blowouts.", "Clean shop. Clean lines. Clean heal."],
    services: [
      { name: "Fine-Line Tattoo", desc: "Single-needle detail work by the hour, sized honestly so it still looks crisp in five years.", price: "$180/hour" },
      { name: "Micro & Lettering", desc: "Small pieces done at a size that will heal legibly. If it's too small, we'll say so.", price: "from $120" },
      { name: "Consultation", desc: "Thirty minutes, in person or by video, to size, place and plan the piece before you book it.", price: "free" },
      { name: "Cover-Up Assessment", desc: "An honest opinion on what can be covered and what needs laser first. No wishful thinking.", price: "$40" },
      { name: "Healed Touch-Up", desc: "One free touch-up within six months if anything fades, done under the same hygiene standard.", price: "free" },
      { name: "Aftercare Kit", desc: "Second-skin, soap, balm and a printed healing schedule with a photo of your finished piece.", price: "$25" },
    ],
    faqs: [
      { q: "What's your hygiene standard?", a: "Single-use needles, cartridges and ink caps, barrier film everywhere, autoclave-sterilized tubes. Ask to see the log — it's on the wall." },
      { q: "Do you tattoo over scars?", a: "Sometimes, with a consultation first. Certain scars heal unpredictably and we'd rather tell you no than do it badly." },
      { q: "How far out are you booked?", a: "Typically three to five weeks for a full session. Consultations are usually available the same week." },
      { q: "What about pain?", a: "It's a tattoo, it hurts. We work in shorter sessions with breaks and we'll tell you honestly how a placement compares." },
    ],
    specials: [
      { title: "Free Consultation", desc: "Thirty minutes to plan size, placement and pricing before you commit to anything." },
      { title: "Touch-Up Policy", desc: "One free touch-up within six months on any piece done here, no questions asked." },
    ],
    about: (n) => `${n} is built around linework that survives. We tattoo at sizes that heal cleanly, we turn down projects that will blur into a smudge, and every piece in our gallery is healed rather than fresh. Hygiene is documented and posted, not implied. Come in for a consultation and ask the uncomfortable questions — we'd rather answer them now than fix it later.`,
    intro: (n) => `${n} is a fine-line studio with single-needle precision, documented hygiene and a healed-only gallery. Consultations are free.`,
    captions: ["Healed, eight months on", "Single-needle detail", "Sterile log on the wall", "Fresh before the wrap", "Consult day", "Lines that held"],
  },

  /* ── Pet Care & Grooming ── */
  "pets-wet-nose": {
    taglines: ["They play all day. You get the report card.", "Temperament-tested groups and webcams you can check.", "Drop them off. They'll be tired and happy."],
    services: [
      { name: "Dog Daycare", desc: "Small, temperament-matched play groups with two handlers in the room at all times.", price: "$32/day" },
      { name: "Boarding", desc: "Private suites, three play sessions a day and a staff member on-site overnight.", price: "$52/night" },
      { name: "Temperament Test", desc: "A ninety-minute evaluation before your dog joins a group. Not every dog wants a party.", price: "free" },
      { name: "Webcam Access", desc: "Log in from work and see exactly what your dog is doing. Usually that's napping.", price: "included" },
      { name: "Grooming Add-On", desc: "Bath, nails and a brush-out while they're already here. Booked with the stay, not separately.", price: "$35" },
      { name: "Report Card", desc: "Photos, play buddies, appetite and bathroom notes sent to your phone before pickup.", price: "included" },
    ],
    faqs: [
      { q: "Do you need vaccinations?", a: "Current rabies, bordetella and DHPP, plus a negative fecal within the year. Records once, then we'll remind you." },
      { q: "What if my dog isn't good with others?", a: "Then daycare isn't the service. We offer solo play and boarding with individual time instead — same camera access." },
      { q: "How many dogs per group?", a: "Ten or fewer, sorted by size and play style, with two handlers in the room. Always." },
      { q: "Can I check on them?", a: "Webcam access is included with every stay, and the report card lands before you pull in the parking lot." },
    ],
    specials: [
      { title: "New Dog Evaluation", desc: "Free ninety-minute temperament test — no obligation to book anything after." },
      { title: "Daycare Punch Card", desc: "Ten days prepaid, one day free. Never expires, works for boarding too." },
    ],
    about: (n) => `${n} is a play-all-day kind of place. Dogs are sorted into small, temperament-matched groups with two handlers on the floor, and every stay ends with a report card showing what they actually did. Some dogs want a party, some want a quiet suite and a person to sit with them — we figure out which one yours is during the free evaluation.`,
    intro: (n) => `${n} runs small-group dog daycare and boarding with webcam access, temperament matching and a report card before pickup.`,
    captions: ["Play group, 9 AM", "Nap pile at noon", "Solo suite", "Report card, sent", "Webcam check-in", "Tired and happy"],
  },

  /* ── Law Office ── */
  "law-community-desk": {
    taglines: ["Plain answers. Flat fees. No runaround.", "Wills, successions, closings — explained once, clearly.", "You don't need a retainer to ask a question."],
    services: [
      { name: "Simple Will & Estate", desc: "Will, durable power of attorney and advance directive prepared together as one flat-fee package.", price: "$450 flat" },
      { name: "Successions & Probate", desc: "Property transfer and succession filings handled from the first document to the final court date.", price: "flat fee" },
      { name: "Real Estate Closings", desc: "Title review, closing documents and representation for buyers, sellers and private sales.", price: "quoted" },
      { name: "Business Formation", desc: "Entity choice, filing, and the operating agreement, with plain talk about what each one actually protects.", price: "$600 flat" },
      { name: "First Consultation", desc: "Thirty minutes to figure out whether you need a lawyer, which kind, and what it will cost.", price: "free" },
      { name: "Document Review", desc: "Bring a contract, lease or letter you've been meaning to sign and get it read properly.", price: "$150" },
    ],
    faqs: [
      { q: "What does the first consultation cost?", a: "Nothing. Thirty minutes, no obligation, and we'll tell you honestly whether you need an attorney at all." },
      { q: "Are your fees really flat?", a: "For wills, successions, formations and document review, yes — quoted in writing before we start." },
      { q: "Do you handle anything outside the parish?", a: "Successions and closings statewide, and we'll refer you to someone local when that's the better answer." },
      { q: "How long does a succession take?", a: "Simple successions run six to twelve weeks depending on the court's docket. You'll get a written timeline, not a shrug." },
    ],
    specials: [
      { title: "Will Package", desc: "Will, power of attorney and advance directive as one flat fee — the documents everyone keeps meaning to do." },
      { title: "Free First Consult", desc: "Thirty minutes to understand your situation and the cost of fixing it, with no obligation afterward." },
    ],
    about: (n) => `${n} is a general practice built for working people: wills, successions, closings, small business filings and the occasional document nobody else would read with them. Most of what we do is quoted flat, and the first conversation is free because people deserve to know whether they need a lawyer before they hire one. Plain language, written timelines, and an office that answers the phone.`,
    intro: (n) => `${n} is a general practice with flat fees, a free first consultation and plain-language advice on wills, successions, closings and small business.`,
    captions: ["Documents, explained once", "Flat-fee package", "Succession filed", "Small business hours", "The office, open", "Answers before fees"],
  },

  /* ── Gym & Fitness ── */
  "gym-iron-hours": {
    taglines: ["Open at 3 AM because sometimes you're here at 3 AM.", "Keycard access. Chalk allowed. No contracts.", "Racks, plates and nobody judging your max."],
    services: [
      { name: "24/7 Keycard Membership", desc: "Your card, your hours. No front desk, no closing time, no contracts to argue with.", price: "$39/month" },
      { name: "Day Pass", desc: "Walk in, train, leave. Full access to racks, platforms, dumbbells and cardio.", price: "$10" },
      { name: "Powerlifting Platforms", desc: "Four competition-grade platforms, calibrated plates, chalk allowed and a deadlift bar you can actually bend.", price: "included" },
      { name: "Strongman Corner", desc: "Yokes, farmer's handles, atlas stones, logs and a sandbag alley with room to fail.", price: "included" },
      { name: "Coaching Add-On", desc: "Programming and technique sessions with a coach who competes, billed monthly, cancel anytime.", price: "$120/month" },
      { name: "Meet Prep Block", desc: "Twelve weeks of programmed prep for your first or fifteenth meet, with a handler on the day.", price: "$400" },
    ],
    faqs: [
      { q: "Is there really no contract?", a: "Month to month, cancel any time by text or at the terminal. No cancellation fee, no 'submit in writing ninety days out' nonsense." },
      { q: "Can I drop the weights?", a: "On the platforms, yes, that's what they're for. Bumper plates and platforms in every deadlift station." },
      { q: "Do you have cardio?", a: "Enough — a row, a couple of bikes, a treadmill. This is a strength gym that pretends to be balanced." },
      { q: "What if I've never lifted?", a: "Book the intro session. A coach walks you through the racks, the etiquette and a starter program." },
    ],
    specials: [
      { title: "Intro Week", desc: "Seven days, full access, and one technique session with a coach — ten dollars total." },
      { title: "Student & Shift Worker Rate", desc: "Reduced monthly rate for students, nurses and anyone working nights. Because we know." },
    ],
    about: (n) => `${n} is a warehouse gym open around the clock with a keycard system and no contracts. Four platforms, calibrated plates, chalk, stones, logs and a corner where you can fail a lift without anyone rushing over to fix you. Coaches here compete, so the advice comes from people with calluses. Come train whenever you want.`,
    intro: (n) => `${n} is a 24-hour keycard gym with competition platforms, strongman equipment, chalk allowed and no contracts.`,
    captions: ["Platform, 4 AM", "Yoke walk day", "Calibrated plates", "Chalk allowed", "Meet prep block", "Card in, lights on"],
  },

  /* ── Seafood & Cajun Kitchen ── */
  "seafood-bayou-table": {
    taglines: ["Paper on the table. Everybody reach in.", "Boiled to order, seasoned to your number.", "One table, one pile, one good mess."],
    services: [
      { name: "Family Boil Tray", desc: "Crawfish or shrimp, corn, potatoes and sausage, dumped on paper for the whole table.", price: "market" },
      { name: "Heat Levels 1–5", desc: "Pick your number. One is mild enough for the kids, five requires a commitment and a glass of milk.", price: "included" },
      { name: "Fried Seafood Platter", desc: "Shrimp, catfish, oysters and hushpuppies, fried to order so it lands crisp at the table.", price: "$24" },
      { name: "Gumbo & Étouffée", desc: "Dark roux made in this kitchen every week, chicken and sausage or shrimp and crawfish.", price: "$16" },
      { name: "Group Tables (8–20)", desc: "Long tables reserved for parties with trays dropped in relays, so nobody eats cold.", price: "reserve" },
      { name: "Trays To Go", desc: "Boiled and packed in insulated trays for pickup. Feeds ten, travels well, no cleanup.", price: "by tray" },
    ],
    faqs: [
      { q: "How does the heat scale work?", a: "One to five, and the kitchen takes it literally. Five is genuinely hot — regulars order four and brag about it." },
      { q: "Is there anything for people who don't eat seafood?", a: "Grilled chicken, sausage, red beans and rice, and a burger the kids fight over. Nobody leaves hungry." },
      { q: "Do you take big groups?", a: "Yes — reserve the long table. Trays arrive in relays so the far end isn't waiting on the near end." },
      { q: "Can we get it to go?", a: "Boiled and packed in insulated trays, ready at your time. Feeds ten for about the price of three dine-in plates." },
    ],
    specials: [
      { title: "Tuesday Boil Night", desc: "Family tray pricing all night, kids eat free with two adults. Bring the mess home with you." },
      { title: "Game Day Trays", desc: "Preorder by Friday for pickup Saturday morning. Shrimp, sausage and fixings in insulated trays." },
    ],
    about: (n) => `${n} boils in the parking lot and serves on butcher paper. Everything comes out in a pile, and the whole table reaches in — that's how it's supposed to work. Roux gets made here weekly, seafood gets fried to order, and the heat scale runs from kid-friendly to genuinely dangerous. Bring everybody, wear something you don't love.`,
    intro: (n) => `${n} is a family-style Cajun kitchen: boils dumped on paper, gumbo with a dark roux and a heat scale from one to five.`,
    captions: ["Tray on paper", "Heat level five", "Roux, made weekly", "Fried to order", "Long table party", "Trays out the door"],
  },

  /* ── Cleaning Services ── */
  "cleaning-night-shift": {
    taglines: ["We clean while you're closed.", "Janitorial crews, keyed buildings, written scopes.", "Your office at 7 AM looks like nobody worked here."],
    services: [
      { name: "Nightly Janitorial", desc: "Crewed cleaning after hours: trash, restrooms, floors, break rooms and touchpoint disinfection.", price: "per visit" },
      { name: "Hard Floor Care", desc: "Strip, wax and burnish on a schedule that keeps commercial floors from turning gray.", price: "by square foot" },
      { name: "Carpet Extraction", desc: "Hot-water extraction on a rotating schedule, with spot treatment logged between visits.", price: "by room" },
      { name: "Medical & Dental", desc: "Protocol-driven cleaning for clinics with regulated disinfection, logbooks and audit-ready records.", price: "by contract" },
      { name: "Post-Construction", desc: "Dust, tape, sticker and debris removal after a build-out, before the first tenant walks in.", price: "by quote" },
      { name: "Window & Entry", desc: "Glass, entry doors, vestibules and lobby floors — the first thirty seconds a customer sees.", price: "per visit" },
    ],
    faqs: [
      { q: "How do you handle keys and alarms?", a: "Supervisors carry keyed access, alarm codes stay with two people, and every entry is logged with a time stamp." },
      { q: "Are crews background-checked?", a: "Every employee is background-checked and bonded before they set foot in a client building. Documentation on request." },
      { q: "What if something's missed?", a: "Call or text the supervisor line and it's corrected within one business day. That number goes in every contract." },
      { q: "Do you supply the equipment?", a: "All supplies, equipment and paper products included. You provide electricity, water and a closet we can lock." },
    ],
    specials: [
      { title: "Site Walk", desc: "Free walkthrough with a supervisor, producing a written scope and a per-visit price before you decide." },
      { title: "Floor Restoration", desc: "Strip and wax included at cost with any new nightly janitorial contract." },
    ],
    about: (n) => `${n} cleans commercial buildings after hours — offices, clinics, churches and shop floors — with bonded, background-checked crews and a supervisor on every site. Every contract starts with a written scope and a walkthrough, because 'clean the office' means twelve different things. When 7 AM comes, your building looks like nobody worked here at all.`,
    intro: (n) => `${n} provides overnight commercial janitorial services with written scopes, supervised crews and locked-door key policies.`,
    captions: ["Crew in at 9 PM", "Hard floor, restored", "Clinic protocol log", "Post-construction clean", "Supervisor walk", "Ready by 7 AM"],
  },

  /* ── Boutique & Retail ── */
  "boutique-rack-and-rail": {
    taglines: ["New arrivals weekly, sizes labeled honestly.", "Consign it. We'll sell it. You get paid.", "Vintage, resale and the good kind of secondhand."],
    services: [
      { name: "New Arrivals Rail", desc: "Fresh stock every Thursday, photographed, sized and priced before it hits the floor.", price: "shop" },
      { name: "Consignment", desc: "Bring in clean, current pieces. We price, display and sell them, and you're paid monthly.", price: "50/50 split" },
      { name: "Vintage & Deadstock", desc: "A curated vintage rack with real decades on it, checked for condition and mended where needed.", price: "shop" },
      { name: "Styling Appointment", desc: "An hour with a stylist who pulls from the whole shop around what you actually wear.", price: "$40" },
      { name: "Hold & Layaway", desc: "See something? We'll hold it 48 hours, or start a two-payment layaway on anything over fifty.", price: "free" },
      { name: "Payout Day", desc: "Consignment payouts land on the first of the month, itemized. No chasing us for your money.", price: "monthly" },
    ],
    faqs: [
      { q: "What do you take on consignment?", a: "Clean, current, in-season pieces, brand-name and vintage. We'll look at your bag while you shop and hand back what we can't sell." },
      { q: "When do sellers get paid?", a: "The first of every month, itemized by item, by check or transfer. If it sold, you get paid — there's no waiting for a threshold." },
      { q: "Do you buy outright?", a: "For vintage and higher-end labels, yes, if we have cash and room. Everything else sells on consignment." },
      { q: "Is there new merchandise?", a: "New arrivals land every Thursday, plus local maker pieces on the front table. It's a mix, and that's the point." },
    ],
    specials: [
      { title: "Thursday Drop", desc: "New arrivals hit the floor at ten. Regulars know to come early — the good denim never lasts the day." },
      { title: "Consignor Bonus", desc: "Ten or more accepted pieces in one visit bumps your split up for that month." },
    ],
    about: (n) => `${n} is a resale and consignment shop that turns inventory over fast — new drops every Thursday, vintage on the back rack and local makers up front. Sizes and conditions are labeled honestly, consignment pays out on the first of every month, and if a piece doesn't sell we'll tell you why before you leave it with us.`,
    intro: (n) => `${n} is a resale and consignment shop with weekly drops, vintage rails and monthly payouts to consignors.`,
    captions: ["Thursday drop", "Vintage rack", "Sizes labeled true", "Consignment intake", "Styling hour", "Payout day"],
  },

  /* ── Salon & Beauty ── */
  "salon-braid-bar": {
    taglines: ["Knotless, locs and cornrows — with real chair times.", "Bring your hair. We'll bring the hands.", "Six hours in a chair is a plan, not a surprise."],
    services: [
      { name: "Knotless Braids", desc: "Small, medium or large, hair included, with a chair time quoted before you book and kept on the day.", price: "from $180" },
      { name: "Cornrows & Feed-Ins", desc: "Straight-backs, custom patterns and feed-ins with clean parts and edges that hold.", price: "from $65" },
      { name: "Locs: Retwist & Start", desc: "Retwists, palm rolling, loc starts and repairs done by a stylist who works with locs daily.", price: "from $85" },
      { name: "Kids' Chairs", desc: "Saturday morning slots for kids, with a booster, a tablet stand and a stylist who's patient about it.", price: "from $45" },
      { name: "Scalp & Treatment", desc: "Wash, deep condition and scalp treatment before the style, because tension starts with an unhealthy scalp.", price: "$35" },
      { name: "Take-Down Service", desc: "Careful removal with detangling, so your hair survives the style it's been in for two months.", price: "from $50" },
    ],
    faqs: [
      { q: "Is hair included?", a: "Included on most styles — ask when you book. If you're bringing your own bundles, we'll tell you how many and what length." },
      { q: "How long will I be in the chair?", a: "Quoted at booking and kept to the hour where we can. Knotless braids run four to seven hours depending on size and length." },
      { q: "Do you work with all hair types?", a: "Yes — natural, relaxed, transitioning and locs. Bring your hair as it is, washed or not; we'll handle the rest." },
      { q: "Do you do kids?", a: "Saturday mornings only, ages five and up, with a booster seat and a screen if they want one." },
    ],
    specials: [
      { title: "Weekday Morning Rate", desc: "Book before eleven Monday through Wednesday and take twenty off any style over a hundred and fifty." },
      { title: "Kids' Saturdays", desc: "Half-day Saturday slots for kids five and up, with booster seats and a tablet stand." },
    ],
    about: (n) => `${n} is a braid bar, which means the whole business runs on chair time. We quote it when you book, we keep it where we can, and we tell you honestly when a style is going to take six hours. Hair is included on most services, we work with natural hair, relaxed hair and locs, and Saturday mornings belong to the kids.`,
    intro: (n) => `${n} is a protective-style studio for knotless braids, cornrows and locs — hair included, chair times quoted up front.`,
    captions: ["Knotless, medium", "Clean parts every time", "Retwist day", "Kids' Saturday chairs", "Take-down and detangle", "Six hours, worth it"],
  },
};
