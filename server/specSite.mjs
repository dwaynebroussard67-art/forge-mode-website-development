/* Forge Mode spec-site engine (server side).
 *
 * One generator, two doors (dossier §4 + §5a):
 *   - the overnight target pipeline builds a spec site per queued target
 *   - the end-of-training gift site for a trainee
 * Both render a single self-contained HTML file into
 * server/data/spec-sites/, served publicly at /specs/<file> so a rep
 * can text the link straight to the business owner.
 *
 * Population: the local model (FM_MODEL_URL) when configured, the
 * deterministic offline engine otherwise — same contract as the Build
 * Studio: the flow never blocks.                                       */
import fs from "node:fs";
import path from "node:path";
import { SPEC_SITES_DIR } from "./db.mjs";

/* ── industry themes (mirrors src/data/templates.ts) ──────────────── */
const INDUSTRIES = {
  barber: {
    name: "Barbershop", image: "/images/ind-barber.jpg",
    palette: { bg: "#101012", surface: "#1a1a1e", text: "#f4f1ea", muted: "#9a958a", accent: "#d8a24a", onAccent: "#141210", dark: "#0a0a0b", onDark: "#f4f1ea" },
    fonts: ["Oswald", "Work Sans"],
  },
  diner: {
    name: "Restaurant & Diner", image: "/images/ind-diner.jpg",
    palette: { bg: "#fdf8f0", surface: "#ffffff", text: "#2b2118", muted: "#7a6a58", accent: "#c2451e", onAccent: "#fff8f0", dark: "#241a12", onDark: "#f8ead8" },
    fonts: ["Alfa Slab One", "Nunito Sans"],
  },
  salon: {
    name: "Salon & Beauty", image: "/images/ind-salon.jpg",
    palette: { bg: "#faf6f2", surface: "#ffffff", text: "#332622", muted: "#8d7a72", accent: "#b76e79", onAccent: "#fff7f5", dark: "#241a18", onDark: "#f6ece8" },
    fonts: ["Cormorant Garamond", "Jost"],
  },
  trades: {
    name: "Contractors & Trades", image: "/images/ind-trades.jpg",
    palette: { bg: "#f4f4f2", surface: "#ffffff", text: "#1c2026", muted: "#5c6470", accent: "#e8730c", onAccent: "#16130d", dark: "#161a20", onDark: "#eef1f5" },
    fonts: ["Barlow Condensed", "Barlow"],
  },
  auto: {
    name: "Auto Detail", image: "/images/ind-auto.jpg",
    palette: { bg: "#0d0f12", surface: "#161a20", text: "#eef1f5", muted: "#8b94a1", accent: "#3aa6ff", onAccent: "#081018", dark: "#08090b", onDark: "#eef1f5" },
    fonts: ["Rajdhani", "Inter"],
  },
  "auto-repair": {
    name: "Auto Repair", image: "/images/ind-autorepair.jpg",
    palette: { bg: "#121315", surface: "#1c1f23", text: "#f2f0eb", muted: "#9aa0a6", accent: "#ff4a1f", onAccent: "#ffffff", dark: "#0b0c0d", onDark: "#f2f0eb" },
    fonts: ["Chakra Petch", "Inter"],
  },
  butcher: {
    name: "Meat Market & Butchery", image: "/images/ind-butcher.jpg",
    palette: { bg: "#faf5ec", surface: "#ffffff", text: "#2e1d12", muted: "#7d6a5c", accent: "#8f1d1d", onAccent: "#fdf3ea", dark: "#221310", onDark: "#f5e6d4" },
    fonts: ["Bitter", "Karla"],
  },
  dental: {
    name: "Dental & Medical", image: "/images/real/dentist-clinic.jpg",
    palette: { bg: "#f6fafc", surface: "#ffffff", text: "#16303c", muted: "#5d7684", accent: "#0f8ba0", onAccent: "#f2fbfd", dark: "#0d2530", onDark: "#e6f4f8" },
    fonts: ["Manrope", "Manrope"],
  },
  law: {
    name: "Law Office", image: "/images/brand-craft.jpg",
    palette: { bg: "#f7f4ee", surface: "#fffdf8", text: "#22201a", muted: "#6d675a", accent: "#7a5c2e", onAccent: "#fbf7ee", dark: "#191712", onDark: "#efe9dc" },
    fonts: ["Playfair Display", "Source Sans 3"],
  },
  fitness: {
    name: "Gym & Fitness", image: "/images/brand-studio.jpg",
    palette: { bg: "#0e0e10", surface: "#18181c", text: "#f2f2f0", muted: "#96968f", accent: "#c8f31d", onAccent: "#151802", dark: "#09090a", onDark: "#f2f2f0" },
    fonts: ["Anton", "Inter"],
  },
  bakery: {
    name: "Bakery & Café", image: "/images/real/owners-at-counter.jpg",
    palette: { bg: "#fbf5ec", surface: "#fffcf6", text: "#3c2a1a", muted: "#8a7360", accent: "#b3552e", onAccent: "#fff6ec", dark: "#2a1c10", onDark: "#f8ecd9" },
    fonts: ["Fraunces", "Karla"],
  },
  landscape: {
    name: "Lawn & Landscaping", image: "/images/brand-ember.jpg",
    palette: { bg: "#f4f7f0", surface: "#ffffff", text: "#1d2a1a", muted: "#5e6e58", accent: "#3e7d35", onAccent: "#f4faf0", dark: "#15200f", onDark: "#e9f2e2" },
    fonts: ["Bitter", "Karla"],
  },
  church: {
    name: "Church & Ministry", image: "/images/brand-editor.jpg",
    palette: { bg: "#f8f6f1", surface: "#ffffff", text: "#2a2620", muted: "#776f60", accent: "#8a6d3b", onAccent: "#faf6ec", dark: "#1e1a14", onDark: "#efe9dc" },
    fonts: ["Cormorant Garamond", "Karla"],
  },
  boutique: {
    name: "Boutique & Retail", image: "/images/brand-studio.jpg",
    palette: { bg: "#f9f6f4", surface: "#ffffff", text: "#26221f", muted: "#7c736c", accent: "#a04a3a", onAccent: "#fdf5f2", dark: "#1c1815", onDark: "#f2eae4" },
    fonts: ["DM Serif Display", "Karla"],
  },
  tattoo: {
    name: "Tattoo & Piercing", image: "/images/ind-tattoo.jpg",
    palette: { bg: "#0c0c0e", surface: "#161619", text: "#ece8e1", muted: "#8f8b84", accent: "#e8c15a", onAccent: "#171204", dark: "#060607", onDark: "#ece8e1" },
    fonts: ["Bebas Neue", "Inter"],
  },
  pets: {
    name: "Pet Care & Grooming", image: "/images/ind-pets.jpg",
    palette: { bg: "#fdf9f0", surface: "#ffffff", text: "#2f2a24", muted: "#7a7266", accent: "#d1495b", onAccent: "#fff6f4", dark: "#22302a", onDark: "#eaf6ef" },
    fonts: ["Baloo 2", "Nunito Sans"],
  },
  seafood: {
    name: "Seafood & Cajun Kitchen", image: "/images/ind-seafood.jpg",
    palette: { bg: "#fff8ec", surface: "#ffffff", text: "#331d0e", muted: "#8a6a4d", accent: "#a31621", onAccent: "#fff3e8", dark: "#2a1206", onDark: "#f7e8d2" },
    fonts: ["Titan One", "Karla"],
  },
  bar: {
    name: "Bar & Grill", image: "/images/ind-bar.jpg",
    palette: { bg: "#0f0d14", surface: "#1a1622", text: "#efe9dc", muted: "#8d86a0", accent: "#ff2e88", onAccent: "#26060f", dark: "#08060c", onDark: "#efe9dc" },
    fonts: ["Monoton", "Jost"],
  },
  cleaning: {
    name: "Cleaning Services", image: "/images/ind-cleaning.jpg",
    palette: { bg: "#f7fbfd", surface: "#ffffff", text: "#1e2a32", muted: "#647c8a", accent: "#2563eb", onAccent: "#f0f7ff", dark: "#10233a", onDark: "#e3eefb" },
    fonts: ["Quicksand", "Inter"],
  },
  childcare: {
    name: "Childcare & Daycare", image: "/images/ind-childcare.jpg",
    palette: { bg: "#fffaf2", surface: "#ffffff", text: "#33302a", muted: "#837868", accent: "#e8833a", onAccent: "#2a1608", dark: "#33231a", onDark: "#f7ecdd" },
    fonts: ["Fredoka", "Karla"],
  },
  generic: {
    name: "Local Business", image: "/images/brand-craft.jpg",
    palette: { bg: "#f7f5f1", surface: "#ffffff", text: "#0b0b0d", muted: "#4f4c47", accent: "#c2410c", onAccent: "#fff8f0", dark: "#0b0b0d", onDark: "#f7f5f1" },
    fonts: ["Sora", "Inter"],
  },
};

const INDUSTRY_KEYWORDS = [
  ["pets", ["pet", "dog", "cat", "puppy", "kitten", "kennel", "boarding", "veterinar", "paw", "poodle", "doodle", "pet groom", "dog groom", "cat groom", "aquarium"]],
  ["childcare", ["childcare", "child care", "daycare", "day care", "preschool", "pre-k", "prek", "head start", "after-school", "after school", "montessori", "learning center"]],
  ["butcher", ["butcher", "meat market", "meat", "boudin", "sausage", "cracklin", "jerky", "carniceria"]],
  ["seafood", ["seafood", "crawfish", "crab", "shrimp", "oyster", "gumbo", "etouffee", "étouffée", "cajun", "creole", "boil", "po boy", "poboy", "fish market", "alligator"]],
  ["barber", ["barber", "fade", "groom", "shave"]],
  ["tattoo", ["tattoo", "piercing", "pierc"]],
  ["trades", ["plumb", "electric", "roof", "hvac", "ac repair", "contractor", "construction", "build", "handyman", "paint", "weld", "fence", "concrete", "remodel", "carpenter", "drywall", "flooring", "siding", "gutter", "locksmith"]],
  ["auto-repair", ["auto repair", "car repair", "repair shop", "mechanic", "brake", "transmission", "muffler", "alignment", "tire", "oil change", "radiator", "suspension", "axle", "inspection sticker"]],
  ["auto", ["auto", "detail", "ceramic", "body shop", "car wash", "car detail", "used car", "car lot", "car audio", " cars ", " car ", "auto spa", "car spa", "tint shop", "tinting"]],
  ["salon", ["salon", "hair", "nail", "beauty", "lash", "stylist", "spa", "barber beauty", "wax", "braids"]],
  ["bar", [" bar ", "cocktail", "daiquiri", "tavern", "saloon", "brewery", "taproom", "nightclub", "lounge", " pub ", "beer", "margarita"]],
  ["diner", ["diner", "restaurant", "cafe", "café", "grill", "kitchen", "food", "plate", "bbq", "barbecue", "smokehouse", "sandwich", "pizza", "taco"]],
  ["bakery", ["bakery", "bake", "donut", "doughnut", "cake", "pastry", "coffee", "brew", "creamery", "sno ball", "snoball"]],
  ["landscape", ["lawn", "landscap", "mow", "tree", "garden", "nursery", "yard", "sod", "sprinkler", "outdoor", "pressure wash", "stump", "mulch"]],
  ["cleaning", ["cleaning", "maid", "janitorial", "housekeep", "house clean", "office clean"]],
  ["dental", ["dental", "dentist", "orthodont", "tooth", "teeth", "chiropract", "clinic", "medical", "physician", "family medicine", "pediatric", "optometr", "eyecare", "eye care", "vision center"]],
  ["law", ["law", "attorney", "legal", "notary", "counsel", "justice", "paralegal"]],
  ["fitness", ["gym", "fitness", "crossfit", "yoga", "pilates", "martial", "boxing", "training", "strength"]],
  ["church", ["church", "ministry", "chapel", "faith", "baptist", "catholic", "assembly", "gospel", "temple"]],
  ["auto", ["tint"]],
  ["boutique", ["boutique", "thrift", "consign", "gift", "shop", "store", "clothing", "apparel", "furniture", "antique", "florist", "flower"]],
];

export function detectIndustry(businessName, hint) {
  const hay = ` ${businessName || ""} ${hint || ""} `.toLowerCase();
  for (const [id, words] of INDUSTRY_KEYWORDS) {
    if (words.some((w) => hay.includes(w))) return id;
  }
  const named = Object.keys(INDUSTRIES).find((k) => hint && k === hint.toLowerCase().trim());
  return named || "generic";
}

/* First match wins, so specific industries come before the broad ones
 * (pets before barber over "groom", childcare before auto over "car",
 * butcher/seafood/bar before diner, landscape before cleaning over
 * "clean", boutique last as the catch-all). Short words are padded
 * (" bar ", " car ") so "barn" and "lawn care" don't false-match.   */

/* ── offline copy library (same voice as src/lib/contentEngine.ts) ── */
const HOURS = [
  { days: "Monday – Friday", time: "8:00 AM – 6:00 PM" },
  { days: "Saturday", time: "8:00 AM – 2:00 PM" },
  { days: "Sunday", time: "Closed" },
];

const COPY = {
  barber: {
    taglines: ["Walk in a stranger. Walk out family.", "Sharp lines. Clean fades. No appointments needed.", "The chair you can trust."],
    services: [
      { name: "Classic Cut", desc: "Scissor-and-clipper cut, hot-lather neckline and a style you can recreate at home.", price: "$25" },
      { name: "Skin Fade", desc: "Tight, blended fade finished with a straight razor and cold towel.", price: "$30" },
      { name: "Beard Sculpt", desc: "Line-up, shape and hot-towel finish with beard oil rubbed in.", price: "$18" },
      { name: "Cut + Beard Combo", desc: "The full service — cut, beard sculpt, hot towel and a drink on us.", price: "$40" },
      { name: "Kids Cut (12 & under)", desc: "Patient, careful cuts for the young ones.", price: "$20" },
    ],
    faqs: [
      { q: "Do I need an appointment?", a: "Walk-ins are always welcome. If the chairs are busy, grab a number — we move fast." },
      { q: "Do you cut kids' hair?", a: "Yes — ages 12 and under get a discounted cut and a lot of patience." },
      { q: "Cash or card?", a: "Both, plus every major mobile wallet. Tips go straight to your barber." },
    ],
    testimonials: [
      { name: "Marcus T.", text: "Same cut for twelve years. They know my head better than I do.", stars: 5 },
      { name: "Dwayne L.", text: "Brought my son for his first real cut. They took their time and made it a moment.", stars: 5 },
    ],
    about: (n) => `${n} is a neighborhood barbershop in the old-school sense: good music, honest conversation and cuts done right the first time. Privately owned, locally rooted and built on repeat customers — most of the chairs have clients who've followed them for years.`,
  },
  diner: {
    taglines: ["Cooked like we mean it.", "Your table's waiting.", "Real food, real early, real good."],
    services: [
      { name: "Breakfast All Day", desc: "Eggs, biscuits, grits and griddle favorites from open to close." },
      { name: "Plate Lunches", desc: "Two sides, cornbread and a drink. On the table in ten minutes.", price: "from $9" },
      { name: "Sunday Specials", desc: "Slow-cooked family plates that sell out by 1 PM. Come early." },
      { name: "Pies & Desserts", desc: "Baked in-house every morning. Whole pies to-go for the holidays." },
      { name: "Catering & Family Trays", desc: "Feed the crew, the church or the ball team. 24-hour notice." },
    ],
    faqs: [
      { q: "Do you take orders to-go?", a: "Call it in and it'll be hot and bagged when you pull up." },
      { q: "Can you feed a crowd?", a: "Family trays and full catering menus — call a day ahead and we'll sort portions together." },
      { q: "Is there parking?", a: "Plenty, right out front — and the lot is lit for the early shift." },
    ],
    testimonials: [
      { name: "Rhonda P.", text: "The plate lunch tastes like Sunday at grandma's, every single day.", stars: 5 },
      { name: "Carl J.", text: "Coffee's hot, biscuits are taller than the cup, and they remember your order.", stars: 5 },
    ],
    about: (n) => `${n} is a family-owned kitchen that never learned to cut corners. We buy local when we can, bake every morning, and cook the recipes our regulars grew up on. If it's not good enough for our own table, it doesn't leave the pass.`,
  },
  salon: {
    taglines: ["Leave looking like the plan.", "Booked, blessed & blow-dried.", "Your best-hair day, on purpose."],
    services: [
      { name: "Cut & Style", desc: "Consultation, precision cut and a finish you can recreate at home.", price: "$55+" },
      { name: "Color & Gloss", desc: "Dimensional color, root melt or gloss with a bond-building treatment.", price: "$95+" },
      { name: "Highlights / Balayage", desc: "Hand-painted or foiled, toned and finished with a style.", price: "$140+" },
      { name: "Blowout Bar", desc: "Wash, blowout and hot-tool finish. In and out in 45 minutes.", price: "$45" },
      { name: "Bridal & Event Updos", desc: "Trial included. We come early, you stay calm.", price: "$120+" },
    ],
    faqs: [
      { q: "How do I book?", a: "Call or text the shop line and we'll match you with the right stylist for your hair and your budget." },
      { q: "Do you take walk-ins?", a: "When a chair is open, yes — but appointments always come first." },
      { q: "What products do you use?", a: "Professional lines only, and we'll tell you honestly what your hair needs (and doesn't)." },
    ],
    testimonials: [
      { name: "Amber S.", text: "First color in years that I didn't 'fix' when I got home. They listen.", stars: 5 },
      { name: "Kim R.", text: "The blowout survived a full week of Louisiana humidity. Sorcery.", stars: 5 },
    ],
    about: (n) => `${n} is a small, deliberate salon: a handful of chairs, stylists who keep educating, and a booking book that stays full because the work speaks. We don't rush hair, and we don't upsell — we just do the version of you that gets photographed.`,
  },
  trades: {
    taglines: ["Done right. On time. In writing.", "The crew your neighbors recommend.", "Licensed, insured, and proud of it."],
    services: [
      { name: "Free On-Site Estimate", desc: "We walk the job, measure twice and put a straight number in your hand." },
      { name: "Full Replacements", desc: "Tear-off to final walkthrough, with the site cleaner than we found it." },
      { name: "Repairs & Leak Calls", desc: "Fast response for the stuff that can't wait until next month." },
      { name: "Maintenance Plans", desc: "Seasonal checkups that catch small problems before they're invoices." },
      { name: "Insurance & Storm Work", desc: "We document everything and meet your adjuster on-site." },
    ],
    faqs: [
      { q: "Are you licensed and insured?", a: "Fully — and we'll hand you the paperwork before you sign anything. Verify us, we insist." },
      { q: "Do you give written estimates?", a: "Always. The number we quote is the number in writing, with the scope attached." },
      { q: "Do you clean up after the job?", a: "Magnets in the grass, brooms in the garage. You shouldn't be able to tell we were there — except for the work." },
    ],
    testimonials: [
      { name: "Troy B.", text: "Quoted it Tuesday, done Thursday, and the yard was cleaner than when they pulled in.", stars: 5 },
      { name: "Ms. Eleanor", text: "They climbed up, photographed everything, and sat with me through the insurance call. Class.", stars: 5 },
    ],
    about: (n) => `${n} is a privately owned, local crew — not a franchise, not a storm-chaser with a PO box. We've built this company on referrals, which means every job site is an advertisement. Licensed, insured, and accountable to a phone number that answers.`,
  },
  auto: {
    taglines: ["Showroom shine, driveway prices.", "Your paint, protected.", "Driven daily. Detailed like a show car."],
    services: [
      { name: "Express Wash & Shine", desc: "Hand wash, wheels, windows and a spray sealant.", price: "$45" },
      { name: "Full Interior Detail", desc: "Steam, extraction, leather condition — the kids' mistakes disappear.", price: "$150" },
      { name: "Paint Correction", desc: "Multi-stage polish that pulls the swirl out and puts the gloss back.", price: "$350+" },
      { name: "Ceramic Coating", desc: "Years of protection, washes that take ten minutes.", price: "$600+" },
      { name: "Headlight Restoration", desc: "Clear lenses, better nights, ten years younger.", price: "$80" },
    ],
    faqs: [
      { q: "How long does a detail take?", a: "Express is about an hour. Full details run half a day; corrections and coatings can take a full day. Worth it." },
      { q: "Do you come to me?", a: "Mobile service is available for washes and interior details — we need water and power access." },
      { q: "Is ceramic coating worth it?", a: "If you wash your own car, you'll feel the difference the first rinse. We'll show you test panels before you decide." },
    ],
    testimonials: [
      { name: "Angela M.", text: "My 10-year-old truck looks new inside. I keep opening the door just to look.", stars: 5 },
      { name: "Marcus B.", text: "The swirls are gone and the water just sheets off. Should have coated it years ago.", stars: 5 },
    ],
    about: (n) => `${n} started with one bay, one polisher and an obsession with paint. Now we're the shop other detailers send their own trucks to. Privately owned, appointment-based, and serious about the metal.`,
  },
  "auto-repair": {
    taglines: ["Fixed right. Priced straight.", "Your car, better than you left it.", "The shop that tells you the truth."],
    services: [
      { name: "Diagnostics", desc: "Check-engine light on? We read it, explain it, and quote it in plain words.", price: "$45" },
      { name: "Brakes & Tires", desc: "Pads, rotors, mount and balance — brands you've actually heard of.", price: "from $129" },
      { name: "Oil Change & Service", desc: "Full-synthetic options, fluid top-off and a 21-point look-over.", price: "from $49" },
      { name: "A/C & Heating", desc: "Cold air by Friday. Leak-tested, recharged, and blowing hard.", price: "quote" },
      { name: "Transmission & Major Repair", desc: "The big jobs, done in-house with a written warranty you can hold.", price: "quote" },
    ],
    faqs: [
      { q: "Can you give me a straight answer on what's wrong?", a: "That's the whole business model. We show you the part, explain the fix, and you decide." },
      { q: "Do I need an appointment?", a: "Drop-ins work for most services. Bigger jobs book out a few days — call and we'll slot you." },
      { q: "Do you warranty the work?", a: "Yes — parts and labor, in writing, and we honor it without a fight." },
    ],
    testimonials: [
      { name: "Derrick W.", text: "They could have sold me a full brake job. They showed me the 40% pads left instead. Customer for life.", stars: 5 },
      { name: "Sharon P.", text: "Quoted me $180 when the dealer said $900. Same repair. I laughed all the way home.", stars: 5 },
    ],
    about: (n) => `${n} is a locally owned repair shop where the owner's name is on the invoice and the warranty. No commission games, no mystery fees — just diagnosis, honest options and work that passes inspection the first time.`,
  },
  butcher: {
    taglines: ["Cut thick. Wrapped white.", "Fresh, never frozen — cut while you watch.", "The case is full by 8 AM."],
    services: [
      { name: "Fresh Cuts Daily", desc: "Ribeyes, T-bones, roasts and round — cut this morning, never frozen." },
      { name: "Smoked Sausage & Boudin", desc: "Our own recipe, stuffed and smoked in-house. By the link or the party tray." },
      { name: "Specialty & Seasoned Meats", desc: "Stuffed chickens, deboned roasters, marinated fajitas — ready for the pit." },
      { name: "Bulk & Freezer Orders", desc: "Quarters, halves and whole cases, cut and wrapped to your spec.", price: "call for price" },
      { name: "Custom Cutting", desc: "Bring your deer or hog — processed clean, labeled clear, frozen right.", price: "in season" },
    ],
    faqs: [
      { q: "Is the meat really fresh, not frozen?", a: "Cut in-store every morning. What's in the case today was a side yesterday." },
      { q: "Can you cut it the way I like?", a: "Thick, thin, butterflied, cubed — tell the counter and watch it happen." },
      { q: "Do you process deer?", a: "In season, yes. Clean, labeled, and frozen flat so it stacks." },
    ],
    testimonials: [
      { name: "Coach R.", text: "Their sausage won our whole tailgate. Three grills going and everybody asked where it came from.", stars: 5 },
      { name: "Ms. Gail", text: "They cut my ribeyes an inch thick, wrapped them white, and threw in the marrow bones for my soup.", stars: 5 },
    ],
    about: (n) => `${n} is a family-run meat market that still believes in the white paper wrap. Fresh cuts every morning, house-smoked sausage, and a counter crew that knows your usual. If it isn't good enough for our own pit, it doesn't go in the case.`,
  },
  dental: {
    taglines: ["Gentle. Honest. On time.", "New patients always welcome.", "The calm chair in town."],
    services: [
      { name: "Cleanings & Exams", desc: "Thorough, unhurried, and scheduled so you're seen on time.", price: "from $99" },
      { name: "Fillings & Restorations", desc: "Tooth-colored work that matches — you'll forget which tooth it was." },
      { name: "Whitening", desc: "Professional-strength brightening, supervised, sensitivity-safe.", price: "from $250" },
      { name: "Crowns & Bridges", desc: "Digital scans where possible — less goop, better fit." },
      { name: "Emergency Visits", desc: "In pain today? Call before noon and we'll work you in." },
    ],
    faqs: [
      { q: "Are you taking new patients?", a: "Yes — families especially. First visits run long on purpose: we look at everything, together." },
      { q: "Do you take my insurance?", a: "We work with most major plans and file for you. No insurance? Ask about the in-house plan." },
      { q: "What if I'm nervous?", a: "Say so. We go slower, explain more, and never judge a gap in care." },
    ],
    testimonials: [
      { name: "Patricia G.", text: "First dental visit in nine years. No lecture, no shame — just a plan and a clean bill.", stars: 5 },
      { name: "Jordan F.", text: "In and out for a crown in one visit. The front desk even fought my insurance for me.", stars: 5 },
    ],
    about: (n) => `${n} is an independent, patient-first practice — the kind where the dentist remembers your kids' names and the front desk explains costs before anything happens. Modern equipment, old-fashioned bedside manner.`,
  },
  law: {
    taglines: ["Counsel you can spell out loud.", "Straight answers, billed fairly.", "The handshake still means something."],
    services: [
      { name: "Consultations", desc: "A real conversation about your situation — you'll leave knowing your options.", price: "free / 30 min" },
      { name: "Estate Planning", desc: "Wills, powers of attorney and successions, drafted in plain English." },
      { name: "Family Law", desc: "Divorce, custody and support handled with discretion and steadiness." },
      { name: "Property & Contracts", desc: "Closings, leases and agreements read line-by-line before you sign." },
      { name: "Small Business Counsel", desc: "Local businesses get a lawyer who answers the phone." },
    ],
    faqs: [
      { q: "What does a first meeting cost?", a: "The first thirty minutes are on us. You'll know exactly what representation would cost before you commit." },
      { q: "Will I talk to the attorney or a case manager?", a: "The attorney. That's why the office is sized the way it is." },
      { q: "How do you bill?", a: "Flat fees where the work is predictable, clear hourly rates where it isn't — always in writing, no surprises." },
    ],
    testimonials: [
      { name: "R. Thibodeaux", text: "Explained my succession in ten minutes what two other offices couldn't in an hour.", stars: 5 },
      { name: "Client of 15 years", text: "He's drafted every contract my business has ever signed. Picks up on the second ring.", stars: 5 },
    ],
    about: (n) => `${n} is an independent law office built on referrals and repeat clients. Straight talk, careful paperwork, and the conviction that a client who understands their options makes the best decisions.`,
  },
  fitness: {
    taglines: ["Show up. We'll handle the rest.", "Strong is a habit.", "No mirrors-for-show. Just work."],
    services: [
      { name: "Monthly Membership", desc: "Full gym access, open 5 AM – 10 PM, no long-term contract.", price: "$35/mo" },
      { name: "Personal Training", desc: "One-on-one programming that actually fits your schedule.", price: "$40/session" },
      { name: "Group Classes", desc: "Strength, conditioning and mobility — capped so everyone gets coached.", price: "incl." },
      { name: "Student / Senior Rates", desc: "The same iron, friendlier math.", price: "$25/mo" },
      { name: "Day Pass", desc: "In town for work? Come lift.", price: "$10" },
    ],
    faqs: [
      { q: "I've never lifted before — is this for me?", a: "Especially. Every membership starts with a walkthrough so you're never guessing at a rack." },
      { q: "Is it crowded at 5 PM?", a: "It moves. And we cap classes so coaching stays coaching." },
      { q: "Can I freeze my membership?", a: "Yes — hunting season, surgery, deployments. Tell us, we'll hold it." },
    ],
    testimonials: [
      { name: "Blake D.", text: "Down 40 pounds and finally deadlifting my bodyweight. The 5 AM crew keeps you honest.", stars: 5 },
      { name: "Susan H.", text: "62 and stronger than I was at 40. The coaches adapt everything to my knees.", stars: 5 },
    ],
    about: (n) => `${n} is a locally owned gym where the owner trains beside you. Real equipment, coaches who correct your form, and a membership that shows up for each other — inside the gym and out.`,
  },
  bakery: {
    taglines: ["Baked this morning. Gone by noon.", "Butter first.", "The early line knows."],
    services: [
      { name: "Daily Breads", desc: "Sandwich loaves, French bread and rolls — out of the oven at 6 AM." },
      { name: "Dozen Sweet", desc: "Glazed, cake, filled and the maple bacon ones that sell out first.", price: "$12/doz" },
      { name: "Custom Cakes", desc: "Birthdays, weddings, graduations — order a week ahead, bring a photo.", price: "from $35" },
      { name: "King Cakes", desc: "Season-worked dough, hand-braided, baby baked in (or boxed, your call)." },
      { name: "Coffee & Café", desc: "Fresh pots all morning plus the good milk for the kids.", price: "$2" },
    ],
    faqs: [
      { q: "What time do you sell out?", a: "Weekends by 11, weekdays by noon-ish. The early line knows what it knows." },
      { q: "Do you take special orders?", a: "Yes — cakes, trays, and large bread orders with a few days' notice." },
      { q: "Anything for the gluten-free?", a: "A rotating shelf, honestly labeled. Ask what came out today." },
    ],
    testimonials: [
      { name: "Maw-maw Dot", text: "Their king cake is the one my family fights over every January.", stars: 5 },
      { name: "Pastor Bill", text: "I order two dozen glazed every Sunday at 5:30 AM. They've never once missed.", stars: 5 },
    ],
    about: (n) => `${n} is a from-scratch bakery where the ovens start before the streetlights go off. Family recipes, real butter, and whatever the season demands — all sold the same day it's baked, because tomorrow there's more.`,
  },
  landscape: {
    taglines: ["Yards people slow down for.", "Cut clean. Hauled off. Done.", "Your lawn, on a schedule you can set your watch to."],
    services: [
      { name: "Weekly Mowing", desc: "Cut, string-trim, blow, gone — same day every week.", price: "from $45/cut" },
      { name: "Landscaping & Beds", desc: "Design, install and mulch that makes the front door proud." },
      { name: "Tree & Shrub Work", desc: "Trimming, shaping and removals — insured and done right." },
      { name: "Sod & Drainage", desc: "Bare spots and standing water, fixed at the root cause." },
      { name: "Pressure Washing", desc: "Driveways, walks and siding back to their original color." },
    ],
    faqs: [
      { q: "Do I need to be home?", a: "Nope. Gate unlocked, pets in, and we text a photo when we're done." },
      { q: "What if it rains on my day?", a: "We slide you to the next dry day and tell you — you're never guessing." },
      { q: "Can you do one-time cleanups?", a: "Yes — overgrown lots, move-outs, storm debris. Quote first, work after." },
    ],
    testimonials: [
      { name: "Nathan C.", text: "Same crew, same day, every week for three years. My yard's the best on the street because of it.", stars: 5 },
      { name: "The Broussards", text: "They re-did our beds and it looks like a magazine. Neighbors keep asking who did it.", stars: 5 },
    ],
    about: (n) => `${n} is a locally owned crew that treats every yard like it's the one across from the shop. Scheduled, insured, and careful with your gates, pets and flower beds — and gone before you get home from work.`,
  },
  church: {
    taglines: ["Come as you are. Leave a little lighter.", "Small church. Loud hearts.", "Everybody's pew is here somewhere."],
    services: [
      { name: "Sunday Service", desc: "Every Sunday — coffee early, worship at the top, the Word after." },
      { name: "Wednesday Bible Study", desc: "Smaller circle, deeper questions, nobody's rushing out." },
      { name: "Youth & Children", desc: "Nursery through teens — background-checked, loved-on, safe." },
      { name: "Community Meals", desc: "First Friday of the month. Free, open, seconds encouraged." },
      { name: "Prayer & Care", desc: "Sick, grieving, or just heavy? Call the office — that's what it's for." },
    ],
    faqs: [
      { q: "What should I wear?", a: "Whatever's clean. Seriously — jeans are the median around here." },
      { q: "Will I be singled out as a visitor?", a: "You'll be welcomed, not spotlighted. No standing, no roll call." },
      { q: "Is the building accessible?", a: "Yes — ramp entrance, accessible restrooms, and up-front seating for walkers and wheelchairs." },
    ],
    testimonials: [
      { name: "A member", text: "We came for a funeral and stayed for everything else. This place carried us.", stars: 5 },
      { name: "Young family", text: "Our kids run to the children's wing. That says more than any review could.", stars: 5 },
    ],
    about: (n) => `${n} is a congregation that leads with the welcome and follows with the work — meals, visits, and help that doesn't ask for a membership card first. Come once; you'll know by the parking lot whether it's home.`,
  },
  boutique: {
    taglines: ["Found it here first.", "Small shop, sharp eye.", "The gift that looks like you thought longer."],
    services: [
      { name: "Curated Apparel", desc: "A rack, not a warehouse — every piece earned its hanger." },
      { name: "Gifts & Home", desc: "Cards, candles and the kind of things people ask about at your house." },
      { name: "Special Orders", desc: "Looking for a size, a monogram, a color? We'll hunt it down." },
      { name: "Layaway", desc: "Hold it with a deposit, take it home paid-off. No fees, no fuss." },
      { name: "Local Makers Wall", desc: "Stocked by neighbors — soaps, jellies, jewelry, woodwork." },
    ],
    faqs: [
      { q: "What are your hours?", a: "Weekdays till 5, Saturdays till 2 — and we open the door early if you knock and we're there." },
      { q: "Do you gift-wrap?", a: "Free, and we're actually good at it." },
      { q: "Can I return it?", a: "14 days with tags, cash-back or exchange, your choice." },
    ],
    testimonials: [
      { name: "Lynn D.", text: "I've bought four birthday gifts here this year and every one got a 'where did you FIND this.'", stars: 5 },
      { name: "Amy T.", text: "They special-ordered my daughter's homecoming dress in three days. Three.", stars: 5 },
    ],
    about: (n) => `${n} is an independent shop run by someone who genuinely loves the merchandise. Carefully bought, kindly priced, and wrapped like it matters — because it does.`,
  },
  tattoo: {
    taglines: ["Booked. Inked. No regrets.", "Good tattoos aren't cheap. Cheap tattoos aren't good.", "Your skin deserves the steady hand."],
    services: [
      { name: "Custom Tattoo Work", desc: "Your idea, our drawing board. Consult first, ink when it's right.", price: "quote" },
      { name: "Flash & Walk-Ins", desc: "The wall is full. Small pieces, fair prices, same-day when the books allow.", price: "from $80" },
      { name: "Cover-Ups & Reworks", desc: "Old ink, old decisions. We'll design over it or breathe life back into it.", price: "quote" },
      { name: "Piercings", desc: "Single-use needles, implant-grade jewelry, aftercare explained twice.", price: "from $40" },
      { name: "Jewelry Upgrades", desc: "Titanium and gold ends that make the old stud look tired.", price: "from $25" },
    ],
    faqs: [
      { q: "How do I book?", a: "Message the shop with your idea, size, and placement. We'll quote it straight and set the consult." },
      { q: "Do you take walk-ins?", a: "For flash and small pieces when an artist is open — booked clients come first." },
      { q: "Is it clean?", a: "Hospital habits: single-use everything, sealed in front of you, aftercare in writing." },
    ],
    testimonials: [
      { name: "Jess L.", text: "They talked me OUT of the bigger piece and into the right one. That's how you know it's a real shop.", stars: 5 },
      { name: "Tyler D.", text: "Healed better than my last two shops' work. The aftercare sheet alone was worth framing.", stars: 5 },
    ],
    about: (n) => `${n} is an artist-owned shop built on steady hands and honest quotes. We draw custom, we price before the needle, and we turn down work we can't do well. The books stay full because the healed work speaks.`,
  },
  pets: {
    taglines: ["They'll drag you back here.", "Bath day, minus the drama.", "Treated like ours. Returned fluffy."],
    services: [
      { name: "Full Groom", desc: "Bath, cut, nails, ears — breed-standard or teddy-bear, your call.", price: "from $55" },
      { name: "Bath & Brush", desc: "The in-between refresh: bath, blowout, nails and a bow if they'll allow it.", price: "from $35" },
      { name: "De-Shedding Treatment", desc: "Undercoat out, vacuum mercy in. Your couch says thanks.", price: "from $45" },
      { name: "Boarding", desc: "Climate-controlled suites, potty breaks on schedule, photo updates daily.", price: "$40/night" },
      { name: "Daycare Days", desc: "Supervised play groups by size and temperament. Pickup: one tired dog.", price: "$25/day" },
    ],
    faqs: [
      { q: "How long does a groom take?", a: "Two to three hours for most dogs. We text you the moment they're on the finishing table." },
      { q: "Do you take anxious or senior pets?", a: "All the time. Tell us their quirks — we go slow, take breaks, and never rush a nervous pet." },
      { q: "What shots do boarders need?", a: "Rabies, distemper, and bordetella, current on paper. No exceptions — it protects every guest." },
    ],
    testimonials: [
      { name: "Biscuit's mom", text: "Photo updates every day of boarding. I boarding-shopped for years — this is the one.", stars: 5 },
      { name: "Ronnie K.", text: "My rescue won't go to anyone else now. They earned a scared dog's trust in one visit.", stars: 5 },
    ],
    about: (n) => `${n} is a locally owned pet care shop run by people who chose animals over office jobs. Small caseloads, honest handling, and photo updates that make your day. Your pet isn't a number here — they're the reason the door's open.`,
  },
  seafood: {
    taglines: ["Boiled right. Seasoned louder.", "From the boat to the pot.", "If the line's long, it's worth it."],
    services: [
      { name: "Hot Boiled Seafood", desc: "Crawfish, shrimp and crabs by the pound, boiled to order with corn and potatoes.", price: "market" },
      { name: "Live & Fresh Sacks", desc: "Live crawfish by the sack, fresh shrimp by the pound. Call for today's boat price.", price: "market" },
      { name: "Fried Baskets", desc: "Catfish, shrimp and oyster baskets with fries that stay crispy.", price: "from $11" },
      { name: "Gumbo & Étouffée", desc: "Dark-roux gumbo and crawfish étouffée, made the slow way every morning." },
      { name: "Boil Catering", desc: "Graduations, weddings, tailgates — we bring the pots and the propane.", price: "quote" },
    ],
    faqs: [
      { q: "Is the seafood local?", a: "When the boats run, yes — and we'll tell you straight where today's catch came from." },
      { q: "How spicy is the boil?", a: "Louisiana medium by default. Say the word for mild or extra — we season to your table." },
      { q: "Do you sell live crawfish to-go?", a: "In season, by the sack. Bring the ice chest; we'll load it." },
    ],
    testimonials: [
      { name: "The Guidrys", text: "Three generations at one table, forty pounds gone in an hour. This is our Friday now.", stars: 5 },
      { name: "Coach Mike", text: "They catered the team boil — pots, propane, crew, all of it. Zero leftovers.", stars: 5 },
    ],
    about: (n) => `${n} is a family-run seafood spot built on boat prices and boil pots. We buy from boats we know, season like we mean it, and serve it the way our families eat it. When it's gone, it's gone — that's how fresh works.`,
  },
  bar: {
    taglines: ["Cold beer. Hot plates. Loud games.", "Your stool's still warm.", "Where the town ends its day."],
    services: [
      { name: "Full Bar", desc: "Ice-cold drafts, real pours, and the daiquiri machine that never sleeps." },
      { name: "Grill & Fried Favorites", desc: "Burgers, wings and baskets that beat the drive-through cold.", price: "from $9" },
      { name: "Game-Day Spreads", desc: "Every screen, every game, sound up for the big ones." },
      { name: "Live Music Nights", desc: "Local bands, no cover most nights. The dance floor fills itself." },
      { name: "Private Parties", desc: "Birthdays, benefits and ball teams — reserve the back room.", price: "quote" },
    ],
    faqs: [
      { q: "Is there food or just drinks?", a: "Full grill till late — burgers, wings and baskets, not afterthoughts." },
      { q: "Can we watch the game here?", a: "That's the whole point. Every screen, sound up for the Saints, LSU and the local boys." },
      { q: "Do you do private parties?", a: "Back room holds forty. Tell us the date and the headcount." },
    ],
    testimonials: [
      { name: "Regular since '09", text: "They knew my order before I sat down. Seventeen years, same stool, same pour.", stars: 5 },
      { name: "Ashley T.", text: "Wing night is a contact sport and I mean that lovingly. Best baskets in the parish.", stars: 5 },
    ],
    about: (n) => `${n} is a locally owned bar and grill where the regulars have stools and the newcomers get welcomed by round two. Cold beer, a real grill, every game on, and owners who actually work the room. Come thirsty, leave family.`,
  },
  cleaning: {
    taglines: ["Come home to done.", "Corners included.", "You'd never know we were there. Except everything shines."],
    services: [
      { name: "Recurring Home Cleaning", desc: "Weekly or biweekly whole-home cleans on a standing schedule.", price: "from $129" },
      { name: "Deep Cleans", desc: "Baseboards, fans, blinds, grout — the stuff that hasn't been touched in years.", price: "from $249" },
      { name: "Move-In / Move-Out", desc: "Empty-home details that get deposits back.", price: "quote" },
      { name: "Rental Turnovers", desc: "Same-day flips for hosts and landlords. Photos when we're done.", price: "from $149" },
      { name: "Office & Commercial", desc: "Nightly or weekly janitorial with a checklist you approve.", price: "quote" },
    ],
    faqs: [
      { q: "Do I need to be home?", a: "No — most clients aren't. Lockbox or garage code, and we text before and after with photos." },
      { q: "Do you bring supplies?", a: "Everything, including the vacuum. Eco-friendly products on request, no upcharge." },
      { q: "What if something's missed?", a: "Tell us within 48 hours and we come back and make it right, free." },
    ],
    testimonials: [
      { name: "Landlord, 6 doors", text: "Same-day turnovers with photos before check-in. My vacancy gap basically vanished.", stars: 5 },
      { name: "Mom of twins", text: "I cried a little opening the front door. Baseboards I forgot existed are white again.", stars: 5 },
    ],
    about: (n) => `${n} is a locally owned cleaning crew that works off a checklist, not a clock. Background-checked, insured, and trained on the details — baseboards, blinds, grout lines. We show up on schedule and leave photo proof.`,
  },
  childcare: {
    taglines: ["They'll run in happy.", "Loved like family. Taught like school.", "Tour unannounced — we insist."],
    services: [
      { name: "Infant Care", desc: "Rockers, written nap logs, and your baby's own crib.", price: "$185/wk" },
      { name: "Toddler Program", desc: "First words, first friends, first masterpieces on the fridge.", price: "$175/wk" },
      { name: "Pre-K & Preschool", desc: "Letters, numbers and manners — kindergarten-ready, guaranteed effort.", price: "$165/wk" },
      { name: "After-School Care", desc: "Pickup from local schools, homework help, snack and play till six.", price: "$95/wk" },
      { name: "Summer Camp Weeks", desc: "Themed weeks, water days and field trips all summer.", price: "$150/wk" },
    ],
    faqs: [
      { q: "What are your hours?", a: "6:30 AM to 5:30 PM, Monday through Friday. After-school runs till 6." },
      { q: "Are your teachers certified?", a: "Background-checked, CPR-certified, and trained beyond the state minimum. Ask to see the wall." },
      { q: "Can I tour first?", a: "Anytime we're open. Unannounced tours welcome — we have nothing to stage." },
    ],
    testimonials: [
      { name: "Mom of three", text: "All three went through here. The director still asks about my oldest by name.", stars: 5 },
      { name: "The Fontenots", text: "We toured four centers unannounced. This was the only one that didn't flinch.", stars: 5 },
    ],
    about: (n) => `${n} is a locally owned childcare center where the director knows every child's name, allergy and favorite dinosaur. Small ratios, real curriculum, hot meals, and teachers who stay for years. Tour unannounced — we insist.`,
  },
  generic: {
    taglines: ["Local. Owned. Good at it.", "The number to call first.", "Where the town goes."],
    services: [
      { name: "What We Do Best", desc: "The thing regulars drive past three competitors for." },
      { name: "Consultations", desc: "Sit down with us first — the work is better when the plan is shared." },
      { name: "Local Delivery", desc: "If you're inside the parish line, ask — we probably can." },
      { name: "Group & Event Rates", desc: "Churches, teams and family reunions get honest math." },
      { name: "Gift Cards", desc: "The easiest yes in town." },
    ],
    faqs: [
      { q: "What are your hours?", a: "Weekdays 8–6, Saturdays 8–2. Special hours around the holidays — call ahead." },
      { q: "Do you take cards?", a: "All major cards, mobile wallets, and checks from locals with ID." },
      { q: "Can I get a quote first?", a: "Always — and it's the number you'll actually pay." },
    ],
    testimonials: [
      { name: "A regular", text: "I keep coming back because they answer the phone, show up, and stand behind it.", stars: 5 },
      { name: "New in town", text: "Asked a neighbor who to use. They said this place before I finished the question.", stars: 5 },
    ],
    about: (n) => `${n} is privately owned and proud of it — the kind of business where the person who answers the phone can actually make a decision. Honest work, fair prices, and a stake in the town it serves.`,
  },
};

/* ── population ───────────────────────────────────────────────────── */
function offlineContent(input) {
  const key = detectIndustry(input.businessName, input.industry);
  const copy = COPY[key] || COPY.generic;
  const name = input.businessName;
  const city = (input.city || "").trim();
  const pick = (arr, i) => arr[i % arr.length];
  const seed = name.length + key.length;
  const about = copy.about(name);
  const words = (input.words || "").trim();
  return {
    businessName: name,
    industry: (INDUSTRIES[key] || INDUSTRIES.generic).name,
    industryKey: key,
    tagline: words ? words.slice(0, 80) : pick(copy.taglines, seed),
    intro: words ? `${words}` : `${pick(copy.taglines, seed + 1).replace(/\.$/, "")} — that's ${name}${city ? `, ${city}` : ""}.`,
    about: `${about} ${city ? `You'll find us in ${city} — walk in, call, or text; somebody answers.` : "Walk in, call, or text — somebody answers."}`.trim(),
    address: input.address || "",
    phone: input.phone || "",
    email: input.email || "",
    hours: HOURS,
    services: copy.services.slice(0, 5),
    testimonials: copy.testimonials,
    faqs: copy.faqs,
    city,
    vibe: input.notes || "",
    engine: "offline",
  };
}

async function populateWithModel(prompt) {
  const url = process.env.FM_MODEL_URL;
  if (!url) return null;
  const model = process.env.FM_MODEL_NAME || "local";
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], temperature: 0.8 }),
      signal: AbortSignal.timeout(45000),
    });
    if (!r.ok) return null;
    const j = await r.json();
    const text = j?.choices?.[0]?.message?.content || "";
    return JSON.parse(text.replace(/```json|```/g, "").trim());
  } catch {
    return null;
  }
}

/** Build the populated content for a site. Model first, offline always. */
export async function buildContent(input) {
  const base = offlineContent(input);
  if (!process.env.FM_MODEL_URL) return base;
  const brief = {
    businessName: input.businessName,
    city: input.city,
    industry: base.industry,
    address: input.address,
    phone: input.phone,
    email: input.email,
    ownerWords: input.words || "",
    notes: input.notes || "",
  };
  const prompt = `You are the copy engine inside Forge Mode, a website builder for small local businesses.
Given a short brief, return ONLY valid JSON matching this exact shape (no markdown, no commentary):
{"businessName":"","tagline":"","intro":"","about":"","hours":[{"days":"","time":""}],"services":[{"name":"","desc":"","price":""}],"testimonials":[{"name":"","text":"","stars":5}],"faqs":[{"q":"","a":""}]}
Rules: use the brief's own words wherever given; keep the voice human, local and warm — never corporate; 5 services, 2 testimonials, 3 faqs; never invent a specific year founded, award, or license number; prices optional, "quote" is a fine price.
BRIEF: ${JSON.stringify(brief)}`;
  const enriched = await populateWithModel(prompt);
  if (!enriched || !enriched.businessName) return base;
  return {
    ...base,
    businessName: String(enriched.businessName).slice(0, 80) || base.businessName,
    tagline: String(enriched.tagline || base.tagline).slice(0, 120),
    intro: String(enriched.intro || base.intro).slice(0, 400),
    about: String(enriched.about || base.about).slice(0, 1200),
    hours: Array.isArray(enriched.hours) && enriched.hours.length ? enriched.hours.slice(0, 5) : base.hours,
    services: Array.isArray(enriched.services) && enriched.services.length
      ? enriched.services.slice(0, 6).map((s) => ({ name: String(s.name || "").slice(0, 60), desc: String(s.desc || "").slice(0, 240), price: s.price ? String(s.price).slice(0, 20) : "" }))
      : base.services,
    testimonials: Array.isArray(enriched.testimonials) && enriched.testimonials.length
      ? enriched.testimonials.slice(0, 3).map((t) => ({ name: String(t.name || "A local customer").slice(0, 60), text: String(t.text || "").slice(0, 400), stars: Number(t.stars) || 5 }))
      : base.testimonials,
    faqs: Array.isArray(enriched.faqs) && enriched.faqs.length
      ? enriched.faqs.slice(0, 4).map((f) => ({ q: String(f.q || "").slice(0, 160), a: String(f.a || "").slice(0, 500) }))
      : base.faqs,
    engine: `local-model:${process.env.FM_MODEL_NAME || "local"}`,
  };
}

/* ── the single-file spec site ────────────────────────────────────── */
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function renderSpecSite(content, industryKey) {
  const theme = INDUSTRIES[industryKey] || INDUSTRIES.generic;
  const p = theme.palette;
  const [displayFont, bodyFont] = theme.fonts;
  const stars = (n) => "★".repeat(Math.max(1, Math.min(5, Number(n) || 5)));
  const services = content.services.map(
    (s) => `<article class="card">
      <h3>${esc(s.name)}</h3>
      <p>${esc(s.desc)}</p>
      ${s.price ? `<p class="price">${esc(s.price)}</p>` : ""}
    </article>`
  ).join("\n");
  const faqs = content.faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n");
  const quotes = content.testimonials.map(
    (t) => `<figure class="quote"><blockquote>“${esc(t.text)}”</blockquote><figcaption>${stars(t.stars)} — ${esc(t.name)}</figcaption></figure>`
  ).join("\n");
  const hours = (content.hours || []).map((h) => `<tr><td>${esc(h.days)}</td><td>${esc(h.time)}</td></tr>`).join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(content.businessName)} — ${esc(content.industry)}${content.city ? ` in ${esc(content.city)}` : ""}</title>
<meta name="description" content="${esc(content.tagline)}">
<meta property="og:title" content="${esc(content.businessName)}">
<meta property="og:description" content="${esc(content.tagline)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(displayFont).replace(/%20/g, "+")}:wght@500;700;900&family=${encodeURIComponent(bodyFont).replace(/%20/g, "+")}:wght@400;600&display=swap" rel="stylesheet">
<style>
:root{--bg:${p.bg};--surface:${p.surface};--text:${p.text};--muted:${p.muted};--accent:${p.accent};--on-accent:${p.onAccent};--dark:${p.dark};--on-dark:${p.onDark}}
*{margin:0;box-sizing:border-box}
html{scroll-behavior:smooth}
body{background:var(--bg);color:var(--text);font-family:"${bodyFont}",system-ui,sans-serif;line-height:1.6;-webkit-font-smoothing:antialiased}
h1,h2,h3{font-family:"${displayFont}",Georgia,serif;line-height:1.1}
a{color:var(--accent)}
.wrap{max-width:1080px;margin:0 auto;padding:0 24px}
header{position:sticky;top:0;z-index:10;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid color-mix(in srgb,var(--muted) 30%,transparent)}
header .wrap{display:flex;align-items:center;justify-content:space-between;padding-top:14px;padding-bottom:14px}
.brand{font-family:"${displayFont}",serif;font-weight:900;font-size:1.25rem;letter-spacing:.02em;text-decoration:none;color:var(--text)}
.brand span{color:var(--accent)}
nav{display:flex;gap:22px}
nav a{font-size:.85rem;text-decoration:none;color:var(--muted);font-weight:600}
nav a:hover{color:var(--accent)}
.hero{background:linear-gradient(160deg,var(--dark),color-mix(in srgb,var(--dark) 55%,var(--accent)) 190%);color:var(--on-dark);padding:96px 0 88px;text-align:center}
.hero .kicker{font-size:.75rem;letter-spacing:.28em;text-transform:uppercase;color:color-mix(in srgb,var(--on-dark) 65%,var(--accent));font-weight:700}
.hero h1{font-size:clamp(2.4rem,6vw,4.2rem);margin:18px 0 14px;max-width:18ch;margin-inline:auto}
.hero p{max-width:52ch;margin:0 auto;color:color-mix(in srgb,var(--on-dark) 80%,transparent)}
.hero .cta{display:inline-block;margin-top:30px;background:var(--accent);color:var(--on-accent);padding:14px 30px;border-radius:999px;font-weight:700;text-decoration:none;font-size:.95rem}
section{padding:72px 0}
section.alt{background:var(--surface)}
.kicker{font-size:.72rem;letter-spacing:.26em;text-transform:uppercase;color:var(--accent);font-weight:700;margin-bottom:10px}
h2{font-size:clamp(1.6rem,3.5vw,2.4rem);margin-bottom:28px}
.grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}
.card{background:var(--surface);border:1px solid color-mix(in srgb,var(--muted) 25%,transparent);border-radius:14px;padding:26px}
.alt .card{background:var(--bg)}
.card h3{font-size:1.15rem;margin-bottom:8px}
.card p{color:var(--muted);font-size:.95rem}
.card .price{color:var(--accent);font-weight:700;margin-top:10px}
.about-copy{columns:2 340px;gap:40px;color:var(--muted);font-size:1.02rem}
.quotes{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}
.quote blockquote{font-family:"${displayFont}",serif;font-size:1.15rem;font-style:italic;margin-bottom:10px}
.quote figcaption{color:var(--accent);font-size:.85rem;font-weight:600}
details{border-bottom:1px solid color-mix(in srgb,var(--muted) 25%,transparent);padding:16px 0}
details summary{cursor:pointer;font-weight:700;font-size:1rem}
details p{color:var(--muted);margin-top:8px;padding-left:2px}
.split{display:grid;gap:36px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}
table{width:100%;border-collapse:collapse}
td{padding:10px 0;border-bottom:1px solid color-mix(in srgb,var(--muted) 20%,transparent)}
td:last-child{text-align:right;color:var(--muted)}
.contact-box{background:var(--surface);border:1px solid color-mix(in srgb,var(--muted) 25%,transparent);border-radius:18px;padding:32px}
.contact-box p{margin:6px 0;color:var(--muted)}
.contact-box .big{color:var(--text);font-family:"${displayFont}",serif;font-size:1.3rem;font-weight:700}
footer{background:var(--dark);color:var(--on-dark);padding:44px 0;text-align:center}
footer p{opacity:.75;font-size:.9rem}
footer .credit{opacity:.55;font-size:.75rem;margin-top:14px}
@media(max-width:640px){nav{display:none}section{padding:52px 0}}
</style>
</head>
<body>
<header><div class="wrap">
  <a class="brand" href="#top">${esc(content.businessName.split(" ")[0])}<span> ${esc(content.businessName.split(" ").slice(1).join(" "))}</span></a>
  <nav><a href="#services">Services</a><a href="#about">About</a><a href="#hours">Hours</a><a href="#contact">Contact</a></nav>
</div></header>

<section class="hero" id="top"><div class="wrap">
  <p class="kicker">${esc(content.industry)}${content.city ? ` · ${esc(content.city)}` : ""}</p>
  <h1>${esc(content.businessName)}</h1>
  <p>${esc(content.tagline)}</p>
  ${content.phone ? `<a class="cta" href="tel:${esc(content.phone.replace(/[^0-9+]/g, ""))}">Call ${esc(content.phone)}</a>` : `<a class="cta" href="#contact">Get in touch</a>`}
</div></section>

<section id="services"><div class="wrap">
  <p class="kicker">What we do</p>
  <h2>Services</h2>
  <div class="grid">${services}</div>
</div></section>

<section class="alt" id="about"><div class="wrap">
  <p class="kicker">Who we are</p>
  <h2>About ${esc(content.businessName)}</h2>
  <p class="about-copy">${esc(content.intro)} ${esc(content.about)}</p>
</div></section>

<section id="reviews"><div class="wrap">
  <p class="kicker">Word of mouth</p>
  <h2>What folks say</h2>
  <div class="quotes">${quotes}</div>
</div></section>

<section class="alt" id="hours"><div class="wrap">
  <p class="kicker">Good to know</p>
  <h2>Hours & questions</h2>
  <div class="split">
    <div><table>${hours}</table></div>
    <div>${faqs}</div>
  </div>
</div></section>

<section id="contact"><div class="wrap">
  <div class="contact-box">
    <p class="kicker">Come see us</p>
    <p class="big">${esc(content.businessName)}</p>
    ${content.address ? `<p>${esc(content.address)}</p>` : ""}
    ${content.phone ? `<p><a href="tel:${esc(content.phone.replace(/[^0-9+]/g, ""))}">${esc(content.phone)}</a></p>` : ""}
    ${content.email ? `<p><a href="mailto:${esc(content.email)}">${esc(content.email)}</a></p>` : ""}
    <p style="margin-top:14px">Walk-ins welcome. If we're with a customer, leave your name and number — we call back the same day.</p>
  </div>
</div></section>

<footer><div class="wrap">
  <p>${esc(content.businessName)}${content.city ? ` · ${esc(content.city)}, Louisiana` : ""}</p>
  <p class="credit">Site by <strong>Forge Mode Incorporated</strong> — custom sites for local businesses, built in 24 hours. (337) 296-4793</p>
</div></footer>
</body>
</html>`;
}

export function saveSpecSite(id, html) {
  const file = `${id}.html`;
  fs.writeFileSync(path.join(SPEC_SITES_DIR, file), html);
  return `/specs/${file}`;
}

/** Full build: input → populated content → rendered file → public URL. */
export async function buildSpecSite(input) {
  const industryKey = detectIndustry(input.businessName, input.industry);
  const content = await buildContent(input);
  const html = renderSpecSite(content, industryKey);
  const url = saveSpecSite(input.id, html);
  return { url, industryKey, content, engine: content.engine };
}

/* ── pitch notes (dossier §4 step 3) ────────────────────────────────
 * Built on the operator playbook's script structure, personalized to
 * the target. Model-enhanced angles when configured, deterministic
 * otherwise.                                                          */
export async function buildPitchNotes(t) {
  const owner = t.contactInfo?.owner || "the owner";
  const name = t.businessName;
  const city = t.city || "your area";
  const research = t.research || {};
  const boxes = [
    research.privatelyOwned ? "privately owned ✓" : "privately owned — confirm on the call",
    research.established ? "established (5+ years) ✓" : "established — confirm on the call",
    research.weakWebPresence ? "weak/no web presence ✓" : "web presence — confirm on the call",
  ].join(" · ");

  let angle = "";
  if (process.env.FM_MODEL_URL) {
    angle = await populateWithModel(
      `You write call-prep notes for Forge Mode sales reps. Given a business profile, return ONLY a plain-text paragraph (max 60 words) with the single best opening angle for this specific business — something concrete from their situation, not generic praise. No greeting, no signature.\nBUSINESS: ${JSON.stringify({ name: t.businessName, city: t.city, industry: t.industry, notes: t.notes, research: t.research })}`
    );
  }

  return `## Pitch notes — ${name}

**Research:** ${research.summary || t.notes || "Queued by you — run the three-box check yourself before dialing."}
**Three boxes:** ${boxes}
**Source:** ${t.source === "self_sourced" ? "self-sourced (you know them)" : "auto-researched overnight"}

${angle ? `**Your angle:** ${String(angle).trim()}\n` : ""}
### The opener (say it word for word)

> "Hey, is this ${owner === "the owner" ? "the owner" : owner}? My name's {you} with Forge Mode out of Abbeville. I'll keep this short — we build websites for local businesses, and I already built one for ${name}. Can I text you the link? I'd rather show you than describe it."

### Walkthrough (their site, their words)

1. Text the spec site link, stay on the phone while they open it.
2. Point at **their name, their address, their words** — let the silence work. Don't fill it.
3. ${research.webPresenceNotes ? `Their web presence: ${research.webPresenceNotes} — if they mention it, that's your opening.` : "If they say 'I have a Facebook page' — rented land. This one's theirs, and it's what Google reads."}

### The price (plain, no rush)

> "This is a 3-page site, built from our template, live inside 24 hours. One-time price is ${t.recommendedPrice ? `$${t.recommendedPrice}` : "$149–$749 by size"} — you own the files, no hostage fees. Or it's $49 a month and you can edit anything yourself forever with Forge Mode. If the price is right, we start tonight."

- Too expensive → size **down** the site, never the price-per-page: "Then let's do the 1-pager tonight and grow it when it pays for itself."
- Past the templates (booking, daily menu, 200 photos, second location) → **custom build, $500 minimum, no cap.** Quote what it's worth.
- "Need to think about it" → "The site's yours to keep looking at either way. Can I call you Thursday?" — then call Thursday.

### Close & log

- Won → take payment through Stripe, log the sale against this target (it flips to **sold** automatically).
- Lost → flag this target **declined** with one line why. Every downloaded target needs an outcome today.`;
}
