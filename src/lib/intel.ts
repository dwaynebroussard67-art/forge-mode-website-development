/* ── Research intel parser — the ingest window's brain ───────────────
 * A rep (or D) has finished the site + business research and holds a
 * wall of notes about one business. The ingest window pastes it in
 * and this pulls the boxes out of it:
 *
 *   name · address · city · phone · email · owner · industry · vibe
 *   their own words · about · notes · services · hours
 *   + the three-box signals (privately owned / 5+ years / weak web)
 *
 * No AI, no server — label matching + a handful of careful regexes.
 * It only fills what it actually found; everything else is left
 * exactly as it was. Labeled lines win ("Name: Coco's"), unlabeled
 * text falls back to pattern extraction (phones, emails, street
 * addresses, years in, quoted owner words).
 *
 * Used by:
 *   Build Studio (/builder)          — fills the brief / manual boxes
 *   Tonight's targets (add-target)   — fills the entry card + 3 boxes
 *   Queue packets (downloaded cards) — "Build in Studio" composes the
 *                                      intel text via targetToIntelText */

export interface IntelService {
  name: string;
  price: string;
}

export interface IntelHours {
  days: string;
  time: string;
}

export interface IntelBoxes {
  privatelyOwned: boolean | null;
  established: boolean | null;
  weakWebPresence: boolean | null;
}

export interface IntelResult {
  businessName: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  owner: string;
  industry: string; // free text when labeled ("Barbershop", "roofing"…)
  vibe: string;
  words: string; // the owner's own words / a line from a review
  about: string;
  notes: string; // everything that didn't fit a box
  services: IntelService[];
  hours: IntelHours[];
  boxes: IntelBoxes;
  years: number | null;
  /** template id (src/data/templates.ts) when the industry was detected */
  industryKey: string | null;
}

export function emptyIntel(): IntelResult {
  return {
    businessName: "",
    address: "",
    city: "",
    phone: "",
    email: "",
    owner: "",
    industry: "",
    vibe: "",
    words: "",
    about: "",
    notes: "",
    services: [],
    hours: [],
    boxes: { privatelyOwned: null, established: null, weakWebPresence: null },
    years: null,
    industryKey: null,
  };
}

/* ── labels ─────────────────────────────────────────────────────────
 * Labeled lines: "Name: Coco's", "- phone: (337) 555-0142",
 * "**Address:** 410 N State St". Labels are normalized (lowercase,
 * letters only) so "E-Mail" and "email" are the same.              */

type FieldKey = keyof IntelResult;

const LABEL_TO_FIELD: Record<string, FieldKey> = {
  name: "businessName",
  businessname: "businessName",
  business: "businessName",
  company: "businessName",
  companyname: "businessName",
  shop: "businessName",
  address: "address",
  street: "address",
  location: "address",
  addr: "address",
  city: "city",
  town: "city",
  area: "city",
  phone: "phone",
  ph: "phone",
  tel: "phone",
  cell: "phone",
  contact: "phone",
  number: "phone",
  phonenum: "phone",
  email: "email",
  mail: "email",
  owner: "owner",
  ownername: "owner",
  ownersname: "owner",
  runby: "owner",
  runsit: "owner",
  industry: "industry",
  trade: "industry",
  businesstype: "industry",
  type: "industry",
  field: "industry",
  whattheydo: "industry",
  vibe: "vibe",
  mood: "vibe",
  feel: "vibe",
  style: "vibe",
  personality: "vibe",
  words: "words",
  tagline: "words",
  slogan: "words",
  theirwords: "words",
  theirownwords: "words",
  quote: "words",
  catchphrase: "words",
  about: "about",
  aboutthem: "about",
  story: "about",
  background: "about",
  notes: "notes",
  info: "notes",
  details: "notes",
  anythingelse: "notes",
  extra: "notes",
  comments: "notes",
  services: "services",
  service: "services",
  menu: "services",
  items: "services",
  offerings: "services",
  theyoffer: "services",
  whattheyoffer: "services",
  hours: "hours",
  open: "hours",
  opening: "hours",
  businesshours: "hours",
  whenopen: "hours",
};

export const INTEL_FIELD_LABELS: Record<string, string> = {
  businessName: "Name",
  address: "Address",
  city: "City",
  phone: "Phone",
  email: "Email",
  owner: "Owner",
  industry: "Industry",
  vibe: "Vibe",
  words: "Their words",
  about: "About",
  notes: "Notes",
  services: "Services",
  hours: "Hours",
  privatelyOwned: "Privately owned",
  established: "5+ years in",
  weakWebPresence: "Little/no web",
  template: "Template",
};

const normLabel = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

const LABEL_LINE =
  /^[\s>*\-•–—]*(?:\d{1,2}[.)]\s+)?\*{0,2}([a-z][a-z0-9 /&'.-]{0,30}?)\*{0,2}\s*[:\-–—]\s*(.+)$/i;

const cleanValue = (s: string) =>
  s
    .replace(/\*{1,2}/g, "")
    .replace(/\s{2,}/g, " ")
    .trim()
    .replace(/^[,;:\s]+|[,;:\s]+$/g, "");

/* ── pattern extraction ─────────────────────────────────────────── */

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+/;

/** US-ish phone numbers: 10+ digits, not part of a longer digit run
 *  (zip codes, dates and card numbers stay out). */
export function extractPhone(text: string): string | null {
  const re = /(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g;
  for (const m of text.matchAll(re)) {
    const s = m[0];
    const i = m.index ?? 0;
    if (s.replace(/\D/g, "").length < 10) continue;
    const before = text[i - 1] || "";
    const after = text[i + s.length] || "";
    if (/\d/.test(before) || /\d/.test(after)) continue;
    return s.trim();
  }
  return null;
}

const STREET_SUFFIX =
  /(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Dr|Drive|Ln|Lane|Ct|Court|Pl|Place|Pkwy|Parkway|Hwy|Highway|Way|Cir|Circle|Trl|Trail|Ter|Terrace|Loop|Sq|Square)\.?\b/i;

/** A line that looks like a street address: starts with a number and
 *  carries a street suffix. Returns the cleaned line + any trailing
 *  city ("… , Abbeville , LA 70510" → city "Abbeville"). */
function extractAddressLine(line: string): { address: string; city: string } | null {
  if (!/^\s*\d{1,5}\s+[A-Za-z]/.test(line)) return null;
  if (!STREET_SUFFIX.test(line)) return null;
  const clean = cleanValue(line);
  if (clean.length < 6 || clean.length > 100) return null;
  const cityMatch = clean.match(/,\s*([A-Za-z .'\-]{2,30}?)\s*,\s*[A-Z]{2}\s*(?:\d{5})?\s*$/);
  return { address: clean, city: cityMatch ? cityMatch[1].trim() : "" };
}

/** "Name (City)" on its own line — common in research dumps. */
const PAREN_CITY = /^[ \t]*([A-Z0-9][^()\n]{2,50}?)\s*\(([A-Za-z .\-]{2,30})\)[ \t]*$/m;

const FAMILY_WORDS = new Set([
  "son", "sons", "daughter", "daughters", "wife", "husband", "mom", "momma",
  "dad", "brother", "sister", "cousin", "son-in-law", "daughter-in-law",
]);

function extractOwner(text: string): string | null {
  const pats: RegExp[] = [
    /\bowner(?:'s)?\s+(?:name\s+)?(?:is|:)?\s+([A-Z][\w'.-]+(?:\s+[A-Z][\w'.-]+)?)/,
    /\b([A-Z][\w'.-]+)\s+runs?\s+(?:it|the\s+(?:shop|place|business|spot|joint))\b/,
    /\b(?:run|runs|running)\s+(?:it|the\s+(?:shop|place|business|spot|joint))\s+by\s+([A-Z][\w'.-]+(?:\s+[A-Z][\w'.-]+)?)/,
    /\b(?:Mr|Mrs|Ms|Mx)\.?\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/,
  ];
  for (const p of pats) {
    const m = text.match(p);
    if (m) {
      const name = m[1].trim().replace(/[.,;:]+$/, "");
      if (FAMILY_WORDS.has(name.toLowerCase())) continue;
      return name;
    }
  }
  return null;
}

function extractYears(text: string): number | null {
  let m = text.match(/\b(\d{1,3})\s*(?:years?|yrs?)\b/i);
  if (m) {
    const n = parseInt(m[1], 10);
    if (n >= 1 && n <= 90) return n;
  }
  m = text.match(/\b(?:since|est\.?|established|founded|started|in business since)\s+((?:19|20)\d{2})\b/i);
  if (m) {
    const n = new Date().getFullYear() - parseInt(m[1], 10);
    if (n >= 0 && n <= 120) return n;
  }
  return null;
}

const TRUE_WEB =
  /no\s+(?:website|web\s?site|site|web\s?presence|online\s+presence|web)|not\s+(?:online|on\s+the\s+web|listed\s+online)|facebook\s+(?:page\s+)?only|fb\s+page\s+only|just\s+a\s+(?:facebook|fb)\s+page|only\s+a\s+(?:facebook|fb|google\s+listing)|google\s+listing\s+(?:only|and\s+nothing)|under\s+construction|website\s+from\s+(?:19|20)\d\d|old\s+website|weak\s+(?:web|online)\s+presence/i;
const FALSE_WEB =
  /(?:real|solid|decent|good|modern|active|professional|new)\s+website|has\s+a\s+website|built\s+a\s+website|active\s+website/i;

const TRUE_OWNER =
  /privately\s+owned|private\s+owner|family[-\s]?(?:run|owned|operated)|owner[-\s]?operated|independent\s+(?:business|owner|shop|operator)|not\s+a\s+(?:chain|franchise)|somebody'?\s?s\s+name\s+is\s+on\s+the\s+door/i;
const FALSE_OWNER = /\b(?:a\s+|part\s+of\s+an?\s+)?(?:chain|franchise|franchised|corporate\s+owned|multi[-\s]?location)\b/i;

const LONG_STANDING =
  /\blong[-\s]standing\b|\been\s+(?:here|around|in\s+business|in\s+the\s+business)(?:\s+(?:for|since))?\b/i;

/* ── services / hours ───────────────────────────────────────────── */

function parseServices(val: string): IntelService[] {
  const out: IntelService[] = [];
  for (const part of val.split(/\n|;|,| • /)) {
    const p = part.replace(/^[\s\-–—•*#]+/, "").trim();
    if (!p || p.length > 80) continue;
    let name = p;
    let price = "";
    const pm = p.match(/\$\s?\d+(?:\.\d{2})?/);
    if (pm) {
      price = "$" + pm[0].replace(/^\$\s?/, "");
      name = p.slice(0, pm.index).replace(/[\s\-–—,:]+$/, "").trim();
    } else {
      const at = p.match(/^(.{2,60}?)\s+at\s+(\d+(?:\.\d{2})?)\s*$/i);
      if (at) {
        name = at[1].trim();
        price = "$" + at[2];
      }
    }
    if (!name || out.length >= 8) continue;
    out.push({ name, price });
  }
  return out;
}

const TIME_RE =
  /\d{1,2}[:.]\d{2}\s*(?:am|pm)?\s*(?:-|–|to|and)\s*\d{1,2}[:.]\d{2}\s*(?:am|pm)?|\b(?:open|closed)\b|\d{1,2}\s*(?:am|pm)\b\s*(?:-|–|to)\s*\d{1,2}(?:\s*(?:am|pm))?\b|\d{1,2}\s*[-–]\s*\d{1,2}(?:\s*(?:am|pm))?(?:\s*(?:-|–|to)\s*\d{1,2}(?:\s*(?:am|pm))?)?\b/i;

const capTime = (s: string) =>
  s
    .replace(/\b(\d{1,2})(\s*)(am|pm)\b/gi, (_a, d, sp, ap) => `${d}${sp}${ap.toUpperCase()}`)
    .replace(/^([a-z])/, (c) => c.toUpperCase());

function parseHours(val: string): IntelHours[] {
  const rows: IntelHours[] = [];
  for (const chunk of val.split(/\n|;|,| • /)) {
    const c = chunk.trim();
    if (!c) continue;
    const tm = c.match(TIME_RE);
    if (!tm) continue;
    const time = capTime(tm[0].trim());
    const days = c
      .replace(tm[0], "")
      .replace(/[:|]+/g, " ")
      .replace(/-{1,2}|—/g, "–")
      .replace(/\s{2,}/g, " ")
      .replace(/^\s*[-–—|•:,.]+\s*|\s*[-–—|•:,.]+\s*$/g, "")
      .trim();
    rows.push({ days: days || "Daily", time });
    if (rows.length >= 5) break;
  }
  return rows;
}

/* ── industry detection (mirrors server/specSite.mjs INDUSTRY_KEYWORDS)
 * First match wins; specific industries come before broad ones.  */

const INDUSTRY_KEYWORDS: [string, string[]][] = [
  /* Breeders, poultry, rescue and ranch sit in front of "pets": a kennel
   * is a breeding program, and "puppy"/"kitten" on their own would file a
   * litter of Labradors under dog grooming. */
  ["cat-breeder-quiet-house", ["cat breeder", "cattery", "kitten", "kittens", "ragdoll", "maine coon", "sphynx", "persian cat", "bengal cat"]],
  ["dog-breeder-kennel-club", ["dog breeder", "breeder", "kennel", "litter", "puppies", "puppy", "stud service", "doodle", "poodle", "retriever", "bulldog", "shepherd"]],
  ["poultry-hatch-day", ["poultry", "chicken", "chick", "hatchery", "incubator", "pullet", "rooster", " hen ", "laying", "hatching egg", "coop"]],
  ["rare-breeder-rare-air", ["exotic animal", "rare breed", "reptile", "amphibian", "venomous", "captive-bred", "terrarium", "exotic"]],
  ["rescue-second-chance", ["animal rescue", "rescue", "shelter", "animal adoption", "adopt a", "humane society", "spca", "rehom", "foster animal"]],
  ["ranch-open-range", ["ranch", "cattle", "livestock", "sale barn", "hay", "pasture", "grazing", "cow ", "calf", "herd"]],
  /* wave 3 — each sits in front of the broad category it would otherwise
   * be misfiled under: "veterinar" → pets, "brewery" → bar, "plumber" →
   * trades, "taco truck" → diner, "photo" alone proves nothing. */
  ["vet-good-visit", ["veterinar", "animal hospital", "vet clinic", "pet clinic", "equine", "large animal", "spay", "neuter", "animal wellness"]],
  /* A title company is more specific than the real-estate agency that
   * also says "escrow" — the narrow match has to come first. */
  ["mortgage-signature-page", ["title company", "title search", "escrow company", "escrow officer", "closing agent", "title insurance", "abstractor", "settlement service"]],
  ["realestate-corner-office", ["real estate", "realtor", "realty", "brokerage", " acreage", "for sale by owner", " mls ", "home listings", "land for sale", "escrow"]],
  /* Same rule for weddings: a reception hall is a wedding vendor, and
   * the broad event-venue match keeps banquet halls and lofts. */
  ["wedding-the-reception", ["wedding venue", "wedding reception", "reception venue", "reception hall", "catering hall", "barn wedding", "wedding barn"]],
  ["venue-the-barn", ["event venue", "wedding venue", "barn wedding", "banquet hall", "reception hall", "rental hall", "loft venue", "quinceanera", "quinceañera", "event space"]],
  ["photography-golden-hour", ["photograph", "photo studio", "portrait studio", "wedding photos", "videograph", "photo booth", "headshots"]],
  ["foodtruck-find-the-truck", ["food truck", "food cart", "taco truck", "bbq trailer", "mobile kitchen", "pop-up kitchen", "food trailer"]],
  ["brewery-brew-house", ["brewery", "brewhouse", "brew pub", "brewpup", "taproom", "craft beer", "brewing company", "growler"]],
  ["storm-parish-ready", ["standby generator", "generator service", "generator install", "transfer switch", "storm preparedness", "whole home generator", "home generator"]],
  ["hvac-service-call", ["hvac", "air conditioning", " heating and air", "furnace", "plumb", "electrician", "electrical", "ac repair", " ac service"]],
  ["moving-load-out", ["moving compan", "movers", "moving and storage", "self storage", "storage units", "piano mov", "relocation"]],
  /* wave 4 — inspection before real estate ("home inspect" contains
   * "real estate"-adjacent words), finance before law ("tax"), funeral,
   * nonprofits, mobile crews and distilleries before their broad
   * neighbours (auto, pets, bar). */
  ["inspect-open-report", ["home inspect", "inspection report", "pre-listing inspect", "pre-listing inspect", "thermal imaging", "sewer scope", "structural inspect", "radon test", "mold inspect"]],
  ["finance-hometown-agency", ["insurance", " insurer", "policy quote", "annuity", "medicare", " tax prepar", "tax service", "bookkeep", "payroll", " cpa", "financial advisor", "wealth manage", "retirement plan"]],
  ["funeral-quiet-service", ["funeral", "memorial service", "cremation", "mortuary", "obituar", "cemetery", "celebration of life", "pre-planning funeral"]],
  ["nonprofit-open-hands", ["nonprofit", "non-profit", "charity", "501c3", "food bank", "food pantry", "volunteer", "donate", "ministry outreach", "homeless shelter"]],
  ["mobile-at-your-door", ["mobile detail", "mobile mechanic", "mobile groom", "mobile wash", "mobile service", "we come to you", "mobile tire", "mobile notary", "come to your home"]],
  ["spirits-still-house", ["distillery", "distilled", "bourbon", "whiskey", "whisky", "rum ", "moonshine", "tasting room", " spirits", "liquor"]],
  /* wave 5 — specific Louisiana tourism and live-event businesses before broad food / venue matches. */
  ["charter-tide-table", ["fishing guide", "fishing charter", "charter fishing", "charter captain", "inshore charter", "redfish charter", "bayou charter"]],
  ["swamp-stillwater-passage", ["airboat", "swamp tour", "swamp tours", "swamp guide", "cypress tour", "swamp excursion"]],
  ["music-saturday-set", ["dance hall", "dancehall", "cajun music", "zydeco", "fais do do", "fais-do-do", "live music hall"]],
  /* wave 6 — the six new categories. Order matters: title and lending sit
   * ahead of law and the general "clinic" match, ortho ahead of general
   * dentistry, and venue/floral ahead of the broad event keywords. */
  ["mortgage-clear-to-close", ["mortgage", "loan officer", "pre-approv", "preapprov", "refinanc", "home loan", "fha loan", "va loan", "lender", "underwrit"]],
  ["dental-ortho-line", ["orthodont", "braces", "aligner", "invisalign", "retainer", "teeth straight"]],
  ["dental-gentle-room", ["dental", "dentist", "endodont", "periodont", "oral surgeon", "hygienist", "tooth", "teeth", "pediatric dentist"]],
  ["wedding-petal-and-stem", ["florist", "floral", "flowers", "bouquet", "wedding flower", "flower shop", "bloom"]],
  ["studio-marley-floor", ["dance studio", "dance academy", "ballet", "tap class", "jazz dance", "recital", "dance class"]],
  ["studio-open-mat", ["karate", "taekwondo", "tkd", "jiu jitsu", "jiu-jitsu", "bjj", "judo", "martial art", "dojo", "self defense", "self-defense", "kung fu"]],
  ["tutoring-first-position", ["music lesson", "piano lesson", "guitar lesson", "voice lesson", "music school", "violin lesson", "drum lesson"]],
  ["tutoring-the-study", ["tutor", "tutoring", "test prep", "sat prep", "act prep", "learning center", "homework help", "reading intervention", "math help"]],
  ["seasonal-rolling-store", ["mobile boutique", "pop-up shop", "pop up shop", "rolling store", "route sales"]],
  ["seasonal-the-stand", ["farm stand", "produce stand", "pumpkin patch", "christmas tree farm", "farmers market", "u-pick", "u pick", "roadside stand", "sweet corn"]],
  ["pets", [" pet ", " pets ", " dog ", " dogs ", " cat ", " cats ", "puppy", "kitten", "kennel", "boarding", "veterinar", " paw ", "poodle", "doodle", "pet groom", "dog groom", "cat groom", "aquarium"]],
  ["childcare", ["childcare", "child care", "daycare", "day care", "preschool", "pre-k", "prek", "head start", "after-school", "after school", "montessori", "learning center"]],
  ["butcher", ["butcher", "meat market", "meat", "boudin", "sausage", "cracklin", "jerky", "carniceria"]],
  ["seafood", ["seafood", "crawfish", "crab", "shrimp", "oyster", "gumbo", "etouffee", "étouffée", "cajun", "creole", "boil", "po boy", "poboy", "fish market", "alligator"]],
  ["barber", ["barber", "fade", "groom", "shave"]],
  ["tattoo", ["tattoo", "piercing", "pierc"]],
  ["trades", ["plumb", "electric", "roof", "hvac", "ac repair", "contractor", "construction", "build", "handyman", "paint", "weld", "fence", "concrete", "remodel", "carpenter", "drywall", "flooring", "siding", "gutter", "locksmith"]],
  ["auto-repair", ["auto repair", "car repair", "repair shop", "mechanic", "brake", "transmission", "muffler", "alignment", "tire", "oil change", "radiator", "suspension", "axle", "inspection sticker"]],
  ["auto", ["auto", "detail", "ceramic", "body shop", "car wash", "car detail", "used car", "car lot", "car audio", " cars ", " car ", "auto spa", "car spa", "tint shop", "tinting", "tint"]],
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
  ["boutique", ["boutique", "thrift", "consign", "gift", "shop", "store", "clothing", "apparel", "furniture", "antique", "florist", "flower"]],
];

export function detectIndustryKey(name: string, hint: string, extra: string): string | null {
  const hay = ` ${[name, hint, extra].join(" ").toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ")} `;
  for (const [id, words] of INDUSTRY_KEYWORDS) {
    if (words.some((w) => hay.includes(w))) return id;
  }
  return null;
}

/** Every key in the table above is a valid template id in
 *  src/data/templates.ts — the two lists must stay in sync. */
export function templateIdFromIntel(r: IntelResult): string | null {
  return r.industryKey;
}

/* ── the parse ──────────────────────────────────────────────────── */

export function parseIntel(raw: string): IntelResult {
  const text = (raw || "").trim();
  const out = emptyIntel();
  if (!text) return out;

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  /* pass 1 — labeled lines */
  const unassigned: string[] = [];
  for (const line of lines) {
    const m = LABEL_LINE.exec(line);
    if (m) {
      const field = LABEL_TO_FIELD[normLabel(m[1])];
      const val = cleanValue(m[2]);
      if (field && val) {
        assignLabeled(out, field, val);
        continue;
      }
    }
    unassigned.push(line);
  }

  /* pass 2 — unstructured extraction on the leftovers */
  const used = new Set<number>();

  const phoneAt = unassigned.findIndex((l) => extractPhone(l));
  if (phoneAt >= 0 && !out.phone) {
    out.phone = extractPhone(unassigned[phoneAt]) || "";
    used.add(phoneAt);
  }

  const emailAt = unassigned.findIndex((l) => EMAIL_RE.test(l));
  if (emailAt >= 0 && !out.email) {
    out.email = unassigned[emailAt].match(EMAIL_RE)![0];
    used.add(emailAt);
  }

  let addrAt = unassigned.findIndex((l) => extractAddressLine(l));
  if (addrAt < 0) {
    // "…at 410 N State St, Abbeville, LA…" mid-line
    const re =
      /\b\d{1,5}\s+[A-Za-z0-9''-]+(?:\s+[A-Za-z0-9''-]+){0,4}?\s+(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Dr|Drive|Ln|Lane|Ct|Court|Pl|Place|Pkwy|Parkway|Hwy|Highway|Way)\.?(?:\s*,?\s*[A-Za-z .'\-]{2,30})?(?:\s*,?\s*[A-Z]{2})?(?:\s*\d{5})?/;
    for (let i = 0; i < unassigned.length; i++) {
      const m = unassigned[i].match(re);
      if (m && m[0].length >= 6) {
        const addr = cleanValue(m[0]);
        if (!out.address) out.address = addr;
        const cm = addr.match(/,\s*([A-Za-z .'\-]{2,30}?)\s*,\s*[A-Z]{2}\s*(?:\d{5})?\s*$/);
        if (cm && !out.city) out.city = cm[1].trim();
        used.add(i);
        addrAt = i;
        break;
      }
    }
  } else if (!out.address) {
    const a = extractAddressLine(unassigned[addrAt])!;
    out.address = a.address;
    if (!out.city) out.city = a.city;
    used.add(addrAt);
  }

  if (!out.businessName) {
    const NAME_HINT = /^(?:research(?:ed)?\s+(?:on|for|into)|the business is|business is)\s*[:\-–—]?\s*(.+)$/i;
    for (let i = 0; i < unassigned.length; i++) {
      const m = unassigned[i].match(NAME_HINT);
      if (m && m[1].trim().length >= 3) {
        out.businessName = cleanValue(m[1]);
        used.add(i);
        break;
      }
    }
  }
  if (!out.businessName) {
    const pm = text.match(PAREN_CITY);
    if (pm) {
      out.businessName = cleanValue(pm[1]);
      if (!out.city) out.city = pm[2].trim();
    }
  }
  if (!out.businessName) {
    for (let i = 0; i < unassigned.length; i++) {
      if (used.has(i)) continue;
      const l = unassigned[i];
      if (l.length > 50 || /[.,;:\d]/.test(l) || extractPhone(l) || EMAIL_RE.test(l)) continue;
      if (STREET_SUFFIX.test(l)) continue;
      if (!/^[A-Z0-9"'“]/.test(l)) continue;
      let name = l;
      let rest = "";
      const dash = l.match(/^(.{3,50}?)\s+[—–-]{1,2}\s+(.+)$/);
      if (dash) {
        name = dash[1].trim();
        rest = dash[2].trim();
      }
      out.businessName = name.replace(/^["“’']+|["”’']+$/g, "").trim();
      if (!out.address && rest) {
        const a = extractAddressLine(rest);
        if (a) {
          out.address = a.address;
          if (!out.city) out.city = a.city;
        } else {
          const rm = rest.match(/\b\d{1,5}\s+[A-Za-z0-9''-]+(?:\s+[A-Za-z0-9''-]+){0,4}?\s+(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Dr|Drive|Ln|Lane)\.?(?:\s*,?\s*[A-Za-z .'\-]{2,30})?(?:\s*,?\s*[A-Z]{2})?(?:\s*\d{5})?/);
          if (rm) {
            out.address = cleanValue(rm[0]);
            const cm = out.address.match(/,\s*([A-Za-z .'\-]{2,30}?)\s*,\s*[A-Z]{2}\s*(?:\d{5})?\s*$/);
            if (cm && !out.city) out.city = cm[1].trim();
          }
        }
      }
      used.add(i);
      break;
    }
  }

  if (!out.owner) {
    const o = extractOwner(text);
    if (o) out.owner = o;
  }

  if (!out.words) {
    const q = text.match(/["“]([^"“”]{10,140})["”]/);
    if (q) {
      const quoted = q[1].trim();
      const wcount = quoted.split(/\s+/).length;
      if (wcount >= 4 || quoted.includes(",")) out.words = quoted;
      else if (!out.businessName && wcount >= 2) out.businessName = quoted;
    }
  }

  out.years = extractYears(text);

  out.boxes.privatelyOwned = TRUE_OWNER.test(text) ? true : FALSE_OWNER.test(text) ? false : null;
  out.boxes.established =
    out.years != null
      ? out.years >= 5
      : LONG_STANDING.test(text)
        ? true
        : null;
  out.boxes.weakWebPresence = TRUE_WEB.test(text) ? true : FALSE_WEB.test(text) ? false : null;

  /* notes = whatever didn't land in a box */
  out.notes = unassigned
    .filter((_, i) => !used.has(i))
    .join(" ")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, 500);

  out.industryKey = detectIndustryKey(
    out.businessName,
    out.industry,
    `${out.notes} ${out.words} ${out.vibe}`.slice(0, 300)
  );

  return out;
}

function assignLabeled(out: IntelResult, field: FieldKey, val: string) {
  switch (field) {
    case "businessName":
      if (!out.businessName) out.businessName = val;
      break;
    case "address":
      if (!out.address) out.address = val;
      break;
    case "city":
      if (!out.city) out.city = val;
      break;
    case "phone":
      if (val.includes("@") && !out.email) out.email = val;
      else if (!out.phone) out.phone = val;
      break;
    case "email":
      if (!out.email) out.email = val;
      break;
    case "owner":
      if (!out.owner) out.owner = val;
      break;
    case "industry":
      if (!out.industry) out.industry = val;
      break;
    case "vibe":
      if (!out.vibe) out.vibe = val;
      break;
    case "words":
      if (!out.words) out.words = val.replace(/^["“]|["”]$/g, "");
      break;
    case "about":
      if (!out.about) out.about = val;
      break;
    case "notes":
      out.notes = out.notes ? `${out.notes} ${val}` : val;
      break;
    case "services":
      out.services.push(...parseServices(val));
      out.services = out.services.slice(0, 8);
      break;
    case "hours":
      out.hours.push(...parseHours(val));
      out.hours = out.hours.slice(0, 5);
      break;
    default:
      break;
  }
}

/* ── queue → studio bridge ─────────────────────────────────────────
 * Composes the packet a rep pulled into the intel text the Build
 * Studio ingest window understands. Keep it under ~1.5 KB — it
 * travels as a ?intel= URL parameter.                               */

export function targetToIntelText(t: {
  businessName: string;
  city: string;
  industry: string;
  notes: string;
  contactInfo?: { owner: string; phone: string; email: string; address: string } | null;
  research?: {
    summary: string;
    webPresenceNotes: string;
    privatelyOwned: boolean;
    established: boolean;
    weakWebPresence: boolean;
  } | null;
}): string {
  const lines: string[] = [`Name: ${t.businessName}`];
  if (t.city) lines.push(`City: ${t.city}`);
  if (t.industry) lines.push(`Industry: ${t.industry}`);
  if (t.contactInfo?.owner) lines.push(`Owner: ${t.contactInfo.owner}`);
  if (t.contactInfo?.phone) lines.push(`Phone: ${t.contactInfo.phone}`);
  if (t.contactInfo?.email) lines.push(`Email: ${t.contactInfo.email}`);
  if (t.contactInfo?.address) lines.push(`Address: ${t.contactInfo.address}`);
  const extra = [t.research?.summary, t.research?.webPresenceNotes, t.notes].filter(Boolean).join(" ");
  if (extra) lines.push(`Notes: ${extra.slice(0, 800)}`);
  return lines.join("\n");
}

/* Placeholder shown in the window — shows the parser its language. */
export const INTEL_PLACEHOLDER = `Name: Coco's Barbershop
Address: 410 N State St, Abbeville, LA
Phone: (337) 555-0142
Owner: Coco
22 years in the same spot, Facebook page only
Vibe: sharp, classic, no-nonsense
Their words: "Walk in a stranger, walk out family."
Services: skin fade $30, classic cut $25, beard sculpt $18
Hours: Mon–Fri 8am–6pm, Sat 9am–2pm, closed Sun`;
