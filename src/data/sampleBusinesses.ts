import type { Theme } from "../lib/types";

/* ── Sample businesses ────────────────────────────────────────────────
 * One believable name per template so a preview is a real website with
 * real words in it, not a wireframe. The gallery, the book reader and
 * the intake quiz all read from here; the Builder overrides it the
 * moment a customer types their own name.                             */

export const SAMPLES: Record<string, string> = {
  /* Barbershop */
  barber: "Coco's Barbershop",
  "barber-after-hours": "Bellamy Street Barber Club",
  "barber-neighborhood-cut": "Riverside Family Barbershop",
  /* Restaurant & Diner */
  diner: "Mable's Plate Lunch",
  "diner-sunday-gravy": "Mama Rosa's Kitchen",
  "diner-counter-seat": "The Star-Lite Diner",
  /* Salon & Beauty */
  salon: "Gloss & Grace Salon",
  "salon-the-edit": "Studio Marlowe",
  "salon-glow-theory": "Clearlight Aesthetics",
  "salon-braid-bar": "The Braid Bar",
  /* Contractors & Trades */
  trades: "Fontenot Roofing Co.",
  "trades-built-true": "Boudreaux Bros. Construction",
  "trades-iron-oak": "Thibodeaux Iron & Oak",
  /* Auto Detail / Repair */
  auto: "Parish Auto Spa",
  "auto-black-label": "Obsidian Detail Lounge",
  "auto-repair": "LeBlanc Auto Repair",
  "auto-repair-road-ready": "Carey's Tire & Auto",
  /* Meat Market & Butchery */
  butcher: "Dugas' Meat Market",
  "butcher-smokehouse-row": "Hickory Row Smokehouse",
  "butcher-the-block": "Halstead & Co. Butchers",
  /* Dental & Medical */
  dental: "Bayou Family Dental",
  "dental-gentle-care": "Willow Bend Family Dental",
  /* Law Office */
  law: "Landry & Associates",
  "law-the-brief": "Whitmore & Gray LLP",
  "law-community-desk": "The Community Desk",
  /* Gym & Fitness */
  fitness: "Iron Parish Gym",
  "fitness-hard-reset": "Foundry Strength Club",
  "gym-iron-hours": "Iron Hours Gym",
  /* Bakery & Café */
  bakery: "First Light Bakery",
  "bakery-first-pour": "Morning Bell Coffee Bar",
  "bakery-butter-crumb": "Rosewood Pâtisserie",
  /* Lawn & Landscaping */
  landscape: "Green Blade Lawn Co.",
  "landscape-rooted": "Old Mill Landscape Studio",
  /* Church & Ministry */
  church: "Open Door Chapel",
  "church-open-table": "Grace Commons Church",
  /* Boutique & Retail */
  boutique: "Magnolia & Main",
  "boutique-common-thread": "Juniper & Jane",
  "boutique-rack-and-rail": "Rack & Rail",
  /* Tattoo & Piercing */
  tattoo: "Black Bayou Tattoo",
  "tattoo-blackwork": "Iron Quill Tattoo",
  "tattoo-clean-line": "Clean Line Tattoo",
  /* Pet Care & Grooming */
  pets: "Wags & Whiskers",
  "pets-good-dog": "Sunny Paws Grooming",
  "pets-wet-nose": "Wet Nose Daycare",
  /* Seafood & Cajun Kitchen */
  seafood: "The Boil Pot",
  "seafood-boil-house": "Big Sack Boil Co.",
  "seafood-bayou-table": "Bayou Table",
  /* Bar & Grill */
  bar: "Sharky's Sports Bar",
  "bar-corner-booth": "The Corner Booth",
  "bar-back-bar": "The Back Bar",
  /* Cleaning Services */
  cleaning: "Shine Time Cleaning",
  "cleaning-bright-side": "Clearview Home Cleaning",
  "cleaning-night-shift": "Night Shift Janitorial",
  /* Childcare & Daycare */
  childcare: "Little Magnolias Daycare",
  "childcare-nap-time": "Nap Time Learning House",
  "childcare-sunroom": "Sunroom Nature School",
  /* Dog Breeders & Kennels */
  "dog-breeder-kennel-club": "Cypress Bend Kennels",
  "dog-breeder-family-litter": "Guidry Family Litters",
  "dog-breeder-show-line": "Windsong Show Dogs",
  /* Cat Breeders & Catteries */
  "cat-breeder-quiet-house": "Quiet House Cattery",
  "cat-breeder-velvet-room": "Vermilion Velvet Cattery",
  "cat-breeder-pedigree-page": "Lacombe Registered Cattery",
  /* Poultry & Chicken Breeders */
  "poultry-hatch-day": "Sunrise Hatchery",
  "poultry-backyard-flock": "Four Hen Farm",
  "poultry-heritage-flock": "Old Parish Poultry",
  /* Rare & Exotic Animal Breeders */
  "rare-breeder-rare-air": "Atchafalaya Rare Species",
  "rare-breeder-sanctuary-line": "Cypress Marsh Conservation",
  "rare-breeder-permit-first": "Gulf Coast Exotics",
  /* Animal Rescue & Shelter */
  "rescue-second-chance": "Second Chance Animal Rescue",
  "rescue-open-gate": "Open Gate Shelter",
  "rescue-foster-line": "Foster Line Rescue",
  /* Livestock & Ranch */
  "ranch-open-range": "Broussard Cattle Co.",
  "ranch-head-count": "Prairie Sale Barn",
  "ranch-sale-barn": "Vermilion Livestock Auction",
  /* Real Estate */
  "realestate-corner-office": "Hebert & Sons Realty",
  "realestate-first-key": "First Key Home Advisors",
  "realestate-main-street": "Main Street Realty",
  /* Photography & Creative Studio */
  "photography-golden-hour": "Amber Lane Photography",
  "photography-the-studio": "Northline Studio",
  "photography-silver-halide": "Silver & Halide",
  /* Event Venues */
  "venue-the-barn": "Cypress Bend Barn",
  "venue-city-loft": "The Ledger Loft",
  "venue-the-hall": "St. Anne's Hall",
  /* Plumbing, HVAC & Electrical */
  "hvac-service-call": "Delta Comfort Services",
  "hvac-comfort-club": "Comfort Club Heating & Air",
  "hvac-live-wire": "Live Wire Electric",
  /* Moving & Storage */
  "moving-load-out": "Broussard Moving Co.",
  "moving-long-haul": "Long Haul Lines",
  "moving-the-annex": "The Annex Storage",
  /* Food Trucks & Pop-Ups */
  "foodtruck-find-the-truck": "The Rollin' Kitchen",
  "foodtruck-slow-line": "Slow Line Burgers",
  "foodtruck-rolling-cart": "Rolling Cart Catering",
  /* Veterinary Clinic */
  "vet-good-visit": "Bayou Calm Veterinary Clinic",
  "vet-barn-call": "Prairie Mobile Veterinary",
  "vet-night-paws": "Night Paws Urgent Care",
  /* Brewery & Taproom */
  "brewery-brew-house": "Cypress Brewhouse",
  "brewery-fermentation-row": "Fermentation Row Brewing",
  "brewery-old-barrel": "Old Barrel Brewhouse",
  /* Home Inspection */
  "inspect-open-report": "Cornerstone Home Inspections",
  "inspect-foundation-first": "Ground Truth Inspections",
  "inspect-before-you-buy": "First Look Home Inspections",
  /* Insurance & Financial */
  "finance-hometown-agency": "Broussard Insurance Agency",
  "finance-wealth-steward": "Steward & Co. Wealth Advisors",
  "finance-ledger-and-tax": "Ledger & Tax Bookkeeping",
  /* Funeral & Memorial */
  "funeral-quiet-service": "Bellhaven Funeral Home",
  "funeral-legacy-house": "Thibodeaux & Sons Funeral Home",
  "funeral-simple-farewell": "Simple Farewell Cremation",
  /* Nonprofits & Charities */
  "nonprofit-open-hands": "Open Hands Food Bank",
  "nonprofit-the-mission": "The Mission of Acadiana",
  "nonprofit-hands-on": "Hands On Community Projects",
  /* Mobile Services */
  "mobile-at-your-door": "At Your Door Mobile Service",
  "mobile-the-van": "The Van Mobile Detail",
  "mobile-fleet-route": "Fleet Route Services",
  /* Distillery & Spirits */
  "spirits-still-house": "Cypress Still Distillery",
  "spirits-barrel-proof": "Barrel Proof Distilling",
  "spirits-cane-field": "Cane Field Rum Co.",
  /* South Louisiana headliners */
  "charter-tide-table": "Vermilion Line Guide Service",
  "swamp-stillwater-passage": "Stillwater Basin Tours",
  "music-saturday-set": "Saturday Set Dance Hall",
  "storm-parish-ready": "Parish Ready Power",
  /* Wave 5 — dental, mortgage & title, weddings, lessons, studios, seasonal retail */
  "dental-gentle-room": "Bayou Teche Family Dental",
  "dental-ortho-line": "Pelican Orthodontics",
  "mortgage-clear-to-close": "Cajun Country Mortgage",
  "mortgage-signature-page": "Acadiana Title & Closing",
  "wedding-petal-and-stem": "Magnolia & Moss Floral",
  "wedding-the-reception": "The Cypress Barn",
  "tutoring-the-study": "Bayou Learning Studio",
  "tutoring-first-position": "Second Line Music School",
  "studio-open-mat": "Vermilion Shotokan",
  "studio-marley-floor": "Riverside Dance Academy",
  "seasonal-the-stand": "Thibodeaux Family Farm Stand",
  "seasonal-rolling-store": "The Rolling Pantry",
};

/** The name a preview uses for a template — always something readable. */
export function sampleFor(theme: Theme): string {
  return SAMPLES[theme.id] ?? `${theme.name} ${theme.industry.split(" ")[0]}`;
}

/** What a "blank" preview shows before the customer's own name exists.
 *  Blank is not an empty page — it's a full site wearing a placeholder. */
export const BLANK_NAME = "Your Business Name";
