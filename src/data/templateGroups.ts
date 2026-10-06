import { templates } from "./templates";
import type { Theme } from "../lib/types";

/* ── The library ──────────────────────────────────────────────────────
 * At 44 templates a flat grid works. At 1,000 it's a wall. So the
 * catalog is shelved the way a bookstore is:
 *
 *   department → group (a "book") → template (a "page")
 *
 * A department is the broad shelf ("Care & Animals", "Food & Drink").
 * A group is the category a customer actually thinks in ("Dog Breeders
 * & Kennels") — one cover, one spine, many pages. A template is one page
 * in that book, and every page opens as a real, clickable website.
 *
 * Adding a category means adding one entry here; it does NOT mean
 * editing the gallery. Groups with no curated entry fall back to a
 * generated cover, so a new `industry` string in templates.ts still
 * appears in the library immediately (see groupList below).            */

export interface TemplateGroup {
  /** industry string — the join key into the catalog (never a display name) */
  id: string;
  /** department this group is shelved under */
  department: string;
  /** the cover line: what this book is about, in five or six words */
  spine: string;
  /** one sentence a customer can decide on */
  blurb: string;
  /** cover photo; falls back to the first template's image */
  cover?: string;
  /** preferred page order inside the book; missing templates append */
  order?: string[];
}

export const DEPARTMENTS = [
  "Care & Animals",
  "Food & Drink",
  "Home & Trade",
  "Trades & Moving",
  "Style & Retail",
  "Property & Land",
  "Outdoor & Tourism",
  "Creative & Events",
  "Community & Causes",
  "Professional & Community",
] as const;

export type Department = (typeof DEPARTMENTS)[number];

export const TEMPLATE_GROUPS: TemplateGroup[] = [
  /* ── Care & Animals ── */
  {
    id: "Dog Breeders & Kennels",
    department: "Care & Animals",
    spine: "Litters, lines and health clearances",
    blurb: "Programs that sell a waitlist, a pedigree and a temperament match — not a puppy in a photo.",
    order: ["dog-breeder-kennel-club", "dog-breeder-family-litter", "dog-breeder-show-line"],
  },
  {
    id: "Cat Breeders & Catteries",
    department: "Care & Animals",
    spine: "Quiet rooms and screened lines",
    blurb: "Home catteries and registered programs where health paperwork is the first thing a buyer asks for.",
    order: ["cat-breeder-quiet-house", "cat-breeder-velvet-room", "cat-breeder-pedigree-page"],
  },
  {
    id: "Poultry & Chicken Breeders",
    department: "Care & Animals",
    spine: "Hatch dates, pullets and heritage pens",
    blurb: "Chick days, hatching eggs, started pullets and rare varieties — sold by the box and the dozen.",
    order: ["poultry-hatch-day", "poultry-backyard-flock", "poultry-heritage-flock"],
  },
  {
    id: "Rare & Exotic Animal Breeders",
    department: "Care & Animals",
    spine: "Permitted, documented, approved homes only",
    blurb: "The most regulated corner of the animal trade: species lists, permits and habitats built to spec.",
    order: ["rare-breeder-rare-air", "rare-breeder-sanctuary-line", "rare-breeder-permit-first"],
  },
  {
    id: "Animal Rescue & Shelter",
    department: "Care & Animals",
    spine: "Adopt, foster, donate, repeat",
    blurb: "Shelters and rescues whose whole job is moving animals out the front door into homes.",
    order: ["rescue-second-chance", "rescue-open-gate", "rescue-foster-line"],
  },
  {
    id: "Livestock & Ranch",
    department: "Care & Animals",
    spine: "Counts, weights and honest tickets",
    blurb: "Cattle, hay, grazing and sale barns — agriculture that buys websites like it buys trucks.",
    order: ["ranch-open-range", "ranch-head-count", "ranch-sale-barn"],
  },
  {
    id: "Pet Care & Grooming",
    department: "Care & Animals",
    spine: "Grooming, daycare and boarding",
    blurb: "Everything a pet owner books on a phone: a groom slot, a daycare day, a boarding stay.",
  },
  {
    id: "Childcare & Daycare",
    department: "Care & Animals",
    spine: "Tours, ratios and enrollment",
    blurb: "Parents decide in four screens: ratios, routine, safety and whether the place feels kind.",
  },
  {
    id: "Dental & Medical",
    department: "Care & Animals",
    spine: "New patients and calm reassurance",
    blurb: "Practices that compete on trust, insurance clarity and how quickly a nervous person feels safe.",
  },
  {
    id: "Veterinary Clinic",
    department: "Care & Animals",
    spine: "Calm rooms and honest estimates",
    blurb: "Small-animal clinics, farm-call practices and after-hours urgent care — where the visit shouldn't scare anybody.",
    order: ["vet-good-visit", "vet-barn-call", "vet-night-paws"],
    cover: "/images/ind-vet.jpg",
  },

  /* ── Food & Drink ── */
  {
    id: "Restaurant & Diner",
    department: "Food & Drink",
    spine: "Tables, plates and daily specials",
    blurb: "Menus, hours and reservations — the three things a hungry customer looks for in ten seconds.",
  },
  {
    id: "Bakery & Café",
    department: "Food & Drink",
    spine: "Morning rush and preorders",
    blurb: "Bakeries, coffee bars and pastry counters selling the 7 AM decision and the birthday cake order.",
  },
  {
    id: "Seafood & Cajun Kitchen",
    department: "Food & Drink",
    spine: "Boils, trays and heat levels",
    blurb: "Market-price boils, family trays and the kind of place that gets louder as the night goes.",
  },
  {
    id: "Bar & Grill",
    department: "Food & Drink",
    spine: "Cold pours and the regulars' seats",
    blurb: "Neighborhood bars, taprooms and cocktail rooms — hours, specials and what tonight looks like.",
  },
  {
    id: "Meat Market & Butchery",
    department: "Food & Drink",
    spine: "Cuts, smoke and weekly specials",
    blurb: "Counters where the cut list, the smoke schedule and the pickup window do the selling.",
  },
  {
    id: "Food Trucks & Pop-Ups",
    department: "Food & Drink",
    spine: "Where the truck is parked today",
    blurb: "Weekly schedules, rotating specials and catering — built around the only question that matters: where are you today?",
    order: ["foodtruck-find-the-truck", "foodtruck-slow-line", "foodtruck-rolling-cart"],
    cover: "/images/ind-foodtruck.jpg",
  },
  {
    id: "Brewery & Taproom",
    department: "Food & Drink",
    spine: "Taplists, can drops and the taproom",
    blurb: "Working brewhouses selling pours, cans, tours and a room that fills up on Thursday nights.",
    order: ["brewery-brew-house", "brewery-fermentation-row", "brewery-old-barrel"],
    cover: "/images/ind-brewery.jpg",
  },
  {
    id: "Distillery & Spirits",
    department: "Food & Drink",
    spine: "Tastings, barrels and bottles at the gate",
    blurb: "Craft distilleries selling the flight, the tour, the barrel pick and the bottle in your hand.",
    order: ["spirits-still-house", "spirits-barrel-proof", "spirits-cane-field"],
    cover: "/images/ind-distillery.jpg",
  },

  /* ── Home & Trade ── */
  {
    id: "Contractors & Trades",
    department: "Home & Trade",
    spine: "Bids, licenses and finished jobs",
    blurb: "The highest-value local searches there are: quote requests, credentials and proof of work.",
  },
  {
    id: "Lawn & Landscaping",
    department: "Home & Trade",
    spine: "Curb appeal and recurring routes",
    blurb: "Mowing routes, design builds and seasonal contracts — quote form first, portfolio second.",
  },
  {
    id: "Cleaning Services",
    department: "Home & Trade",
    spine: "Quotes, checklists and trust",
    blurb: "Residential crews and commercial janitorial, where the sell is access to somebody's building.",
  },
  {
    id: "Auto Repair",
    department: "Home & Trade",
    spine: "Diagnostics and straight answers",
    blurb: "Repair shops that win on honesty, wait times and being reachable when the car won't start.",
  },
  {
    id: "Auto Detail",
    department: "Home & Trade",
    spine: "Paint correction and packages",
    blurb: "Detailing, tint and ceramic coating — sold on before-and-after photos and package tiers.",
  },
  {
    id: "Generator & Storm Preparedness",
    department: "Home & Trade",
    spine: "Plan power before the forecast",
    blurb: "Standby power, site assessments, transfer equipment, and storm-season readiness explained before a quote.",
    order: ["storm-parish-ready"],
    cover: "/images/headliners/generator-service.jpg",
  },

  /* ── Trades & Moving ── */
  {
    id: "Plumbing, HVAC & Electrical",
    department: "Trades & Moving",
    spine: "Service calls, panels and tune-ups",
    blurb: "The trades the house actually needs at 9 PM: dispatch, flat rates, maintenance plans and permits pulled properly.",
    order: ["hvac-service-call", "hvac-comfort-club", "hvac-live-wire"],
    cover: "/images/ind-plumbing-hvac.jpg",
  },
  {
    id: "Moving & Storage",
    department: "Trades & Moving",
    spine: "Crews, trucks and gated units",
    blurb: "Local crews, one-truck long-distance moves and month-to-month storage with the rates posted up front.",
    order: ["moving-load-out", "moving-long-haul", "moving-the-annex"],
    cover: "/images/ind-moving.jpg",
  },
  {
    id: "Mobile Services",
    department: "Trades & Moving",
    spine: "The shop, parked in your driveway",
    blurb: "Mobile crews that bring water, power and equipment — route days, monthly plans and fleet contracts.",
    order: ["mobile-at-your-door", "mobile-the-van", "mobile-fleet-route"],
    cover: "/images/ind-mobile-service.jpg",
  },

  /* ── Style & Retail ── */
  {
    id: "Barbershop",
    department: "Style & Retail",
    spine: "Chairs, fades and walk-ins",
    blurb: "The most competitive local category there is. Vibe is the differentiator, not the service list.",
  },
  {
    id: "Salon & Beauty",
    department: "Style & Retail",
    spine: "Books, work and pricing",
    blurb: "Salons, braid bars and treatment rooms selling a stylist's portfolio and an open appointment.",
  },
  {
    id: "Tattoo & Piercing",
    department: "Style & Retail",
    spine: "Artists, flash and hygiene",
    blurb: "Portfolio-led, appointment-driven and judged on linework, aftercare and how clean the shop is.",
  },
  {
    id: "Boutique & Retail",
    department: "Style & Retail",
    spine: "New arrivals and store hours",
    blurb: "Boutiques, resale and gifts — the site has to make somebody drive across town this weekend.",
  },

  /* ── Property & Land ── */
  {
    id: "Home Inspection",
    department: "Property & Land",
    spine: "Findings first, in plain English",
    blurb: "Inspectors and structural specialists — the report is the product, and the photos are the proof.",
    order: ["inspect-open-report", "inspect-foundation-first", "inspect-before-you-buy"],
    cover: "/images/ind-home-inspection.jpg",
  },
  {
    id: "Real Estate",
    department: "Property & Land",
    spine: "Listings, land and closing tables",
    blurb: "Brokerages selling houses, acreage and first keys — where the market analysis is the sales pitch.",
    order: ["realestate-corner-office", "realestate-first-key", "realestate-main-street"],
    cover: "/images/ind-realestate.jpg",
  },

  /* ── Outdoor & Tourism ── */
  {
    id: "Fishing Guides & Charters",
    department: "Outdoor & Tourism",
    spine: "Tides, launch points and trip plans",
    blurb: "Charter guides making the route, equipment, weather terms, and meeting details clear before booking.",
    order: ["charter-tide-table"],
    cover: "/images/headliners/fishing-charters.jpg",
  },
  {
    id: "Swamp Tours & Airboat Guides",
    department: "Outdoor & Tourism",
    spine: "Cypress water, local guides",
    blurb: "Airboat and nature tours with the route, pace, group requirements, and habitat guidance up front.",
    order: ["swamp-stillwater-passage"],
    cover: "/images/headliners/swamp-tours.jpg",
  },

  /* ── Creative & Events ── */
  {
    id: "Cajun Music & Dance Halls",
    department: "Creative & Events",
    spine: "Bands, dates and a dance floor",
    blurb: "Local dance halls putting the next band, event details, lesson dates, and guest information in one place.",
    order: ["music-saturday-set"],
    cover: "/images/headliners/live-music-hall.jpg",
  },
  {
    id: "Photography & Creative Studio",
    department: "Creative & Events",
    spine: "Galleries, dates and light",
    blurb: "Wedding, portrait and commercial photographers — the work has to be seen big, and the dates have to be answerable.",
    order: ["photography-golden-hour", "photography-the-studio", "photography-silver-halide"],
    cover: "/images/ind-photostudio.jpg",
  },
  {
    id: "Event Venues",
    department: "Creative & Events",
    spine: "One room, one night, yours",
    blurb: "Barns, lofts and halls renting the room — capacity, dates and what's included are the entire sale.",
    order: ["venue-the-barn", "venue-city-loft", "venue-the-hall"],
    cover: "/images/ind-venue.jpg",
  },

  /* ── Community & Causes ── */
  {
    id: "Nonprofits & Charities",
    department: "Community & Causes",
    spine: "Give, volunteer, or get help",
    blurb: "Food banks, missions and volunteer brigades — where the numbers, the stories and the signup sheet do the asking.",
    order: ["nonprofit-open-hands", "nonprofit-the-mission", "nonprofit-hands-on"],
    cover: "/images/ind-nonprofit.jpg",
  },

  /* ── Professional & Community ── */
  {
    id: "Insurance & Financial",
    department: "Professional & Community",
    spine: "Quotes, claims and long horizons",
    blurb: "Agencies, advisors and bookkeepers — where the sell is a straight answer and a fee written down.",
    order: ["finance-hometown-agency", "finance-wealth-steward", "finance-ledger-and-tax"],
    cover: "/images/ind-financial.jpg",
  },
  {
    id: "Funeral & Memorial",
    department: "Professional & Community",
    spine: "Gentle help, prices in writing",
    blurb: "Funeral homes, cremation providers and memorial chapels — dignity, transparency and someone answering at 2 AM.",
    order: ["funeral-quiet-service", "funeral-legacy-house", "funeral-simple-farewell"],
    cover: "/images/ind-funeral.jpg",
  },
  {
    id: "Law Office",
    department: "Professional & Community",
    spine: "Practice areas and consults",
    blurb: "Firms selling judgment, discretion and a first conversation that doesn't feel like a trap.",
  },
  {
    id: "Church & Ministry",
    department: "Professional & Community",
    spine: "Service times and a place to land",
    blurb: "Congregations answering one question first: what happens if I show up on Sunday?",
  },
  {
    id: "Gym & Fitness",
    department: "Professional & Community",
    spine: "Trials, classes and memberships",
    blurb: "Gyms and studios selling a free week, a class schedule and a room you'd actually walk into.",
  },
  /* ── Wave 5 ── */
  {
    id: "Dental Specialties",
    department: "Professional & Community",
    spine: "Chair-side manner, timelines and treatment plans",
    blurb: "Practices that win on explanation and calm instead of on being the cheapest chair in town.",
    cover: "/images/ind-dental-gentle.jpg",
    order: ["dental-gentle-room", "dental-ortho-line"],
  },
  {
    id: "Mortgage & Title",
    department: "Professional & Community",
    spine: "The paperwork part, explained early",
    blurb: "Lenders, brokers, title companies and closers — built for borrowers who want to know what happens next.",
    cover: "/images/ind-mortgage-office.jpg",
    order: ["mortgage-clear-to-close", "mortgage-signature-page"],
  },
  {
    id: "Wedding Vendors",
    department: "Creative & Events",
    spine: "Dates, palettes and floor plans",
    blurb: "Florists, venues and caterers answering the three questions every couple compares: availability, inclusions, cost.",
    cover: "/images/ind-wedding-reception.jpg",
    order: ["wedding-petal-and-stem", "wedding-the-reception"],
  },
  {
    id: "Tutoring & Music Lessons",
    department: "Professional & Community",
    spine: "A plan for the term, not just a weekly hour",
    blurb: "Tutors and teachers who assess first, report progress, and state the practice expectations up front.",
    cover: "/images/ind-tutoring.jpg",
    order: ["tutoring-the-study", "tutoring-first-position"],
  },
  {
    id: "Martial Arts & Dance Studios",
    department: "Style & Retail",
    spine: "Belts, levels and recital dates",
    blurb: "Schools that run on a schedule — class times, level paths and fees published instead of discovered.",
    cover: "/images/ind-martial-arts.jpg",
    order: ["studio-open-mat", "studio-marley-floor"],
  },
  {
    id: "Seasonal & Mobile Retail",
    department: "Style & Retail",
    spine: "What is ready now, and where we are today",
    blurb: "Stands and trucks whose whole job is two live answers: this week's stock and this week's location.",
    cover: "/images/ind-seasonal-stand.jpg",
    order: ["seasonal-the-stand", "seasonal-rolling-store"],
  },
];

const BY_ID = new Map(TEMPLATE_GROUPS.map((g) => [g.id, g]));

/** Every group the catalog actually has, in department order, with
 *  templates attached. A category with no curated cover still gets one
 *  (auto-generated), so nothing can fall out of the library. */
export interface ResolvedGroup extends TemplateGroup {
  templates: Theme[];
  cover: string;
  count: number;
  /** how many genuinely distinct layouts the book holds */
  layouts: number;
}

function autoGroup(id: string): TemplateGroup {
  return {
    id,
    department: "Professional & Community",
    spine: `${id} directions`,
    blurb: `Templates built for ${id.toLowerCase()} businesses.`,
  };
}

export function groupList(): ResolvedGroup[] {
  const ids: string[] = [];
  for (const t of templates) if (!ids.includes(t.industry)) ids.push(t.industry);

  const resolved = ids.map((id) => {
    const meta = BY_ID.get(id) ?? autoGroup(id);
    const inCatalog = templates.filter((t) => t.industry === id);
    const preferred = meta.order ?? [];
    const ordered = [
      ...preferred.flatMap((tid) => inCatalog.filter((t) => t.id === tid)),
      ...inCatalog.filter((t) => !preferred.includes(t.id)),
    ];
    const layouts = new Set(
      ordered.map((t) => (t.layout ? `${t.layout.hero}|${t.layout.nav}|${t.layout.cards}|${t.layout.rhythm}` : "default")),
    );
    return {
      ...meta,
      templates: ordered,
      cover: meta.cover ?? ordered[0]?.image ?? "/images/brand-studio.jpg",
      count: ordered.length,
      layouts: layouts.size,
    };
  });

  const rank = (d: string) => {
    const i = (DEPARTMENTS as readonly string[]).indexOf(d);
    return i === -1 ? DEPARTMENTS.length : i;
  };
  return resolved.sort((a, b) => rank(a.department) - rank(b.department));
}

export function departmentList(): { name: string; groups: ResolvedGroup[] }[] {
  const all = groupList();
  const names = [...DEPARTMENTS, ...new Set(all.map((g) => g.department))].filter(
    (d, i, arr) => arr.indexOf(d) === i,
  );
  return names
    .map((name) => ({ name, groups: all.filter((g) => g.department === name) }))
    .filter((d) => d.groups.length > 0);
}

export function getGroup(id: string | null | undefined): ResolvedGroup | null {
  if (!id) return null;
  return groupList().find((g) => g.id === id) ?? null;
}
