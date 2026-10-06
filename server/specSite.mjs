/* Forge Mode spec-site engine (server side).
 *
 * One generator, two doors (dossier §4 + §5a):
 *   - the overnight target pipeline builds a spec site per queued target
 *   - the end-of-training gift site for a trainee
 * Both render a single self-contained HTML file into
 * server/data/spec-sites/, served publicly at /specs/<file> so a rep
 * can text the link straight to the business owner.
 *
 * Prospect and training-gift pages use neutral placeholders only; they
 * do not publish generated business claims or operator notes. Pitch-note
 * drafts may use an optional local model with no web access.             */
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
  /* ── expansion categories (mirrors src/data/templatesExpansion.ts) ── */
  "dog-breeder-kennel-club": {
    name: "Dog Breeders & Kennels", image: "/images/ind-dog-kennel.jpg",
    palette: { bg: "#f6f4ee", surface: "#fffdf8", text: "#1e2a22", muted: "#63705f", accent: "#1f5c3f", onAccent: "#f3fbf5", dark: "#132018", onDark: "#e8f0e6" },
    fonts: ["Libre Baskerville", "Karla"],
  },
  "cat-breeder-quiet-house": {
    name: "Cat Breeders & Catteries", image: "/images/ind-cat-cattery.jpg",
    palette: { bg: "#f7f6f2", surface: "#ffffff", text: "#2f3730", muted: "#6f7a70", accent: "#6b7f63", onAccent: "#f6faf4", dark: "#232b24", onDark: "#e9efe7" },
    fonts: ["Fraunces", "Karla"],
  },
  "poultry-hatch-day": {
    name: "Poultry & Chicken Breeders", image: "/images/ind-poultry.jpg",
    palette: { bg: "#fffdf4", surface: "#ffffff", text: "#3a3220", muted: "#857a5f", accent: "#d99a1f", onAccent: "#2c2207", dark: "#2f2717", onDark: "#fbf3dc" },
    fonts: ["Baloo 2", "Nunito Sans"],
  },
  "rare-breeder-rare-air": {
    name: "Rare & Exotic Animal Breeders", image: "/images/ind-exotic-breeder.jpg",
    palette: { bg: "#0b0f12", surface: "#141b20", text: "#ecf2f5", muted: "#8b9aa3", accent: "#48c2c9", onAccent: "#06161a", dark: "#070a0c", onDark: "#ecf2f5" },
    fonts: ["Chakra Petch", "Inter"],
  },
  "rescue-second-chance": {
    name: "Animal Rescue & Shelter", image: "/images/ind-animal-rescue.jpg",
    palette: { bg: "#fdf8f4", surface: "#ffffff", text: "#33291f", muted: "#83735f", accent: "#d4552f", onAccent: "#fff6f1", dark: "#241812", onDark: "#f8ebe0" },
    fonts: ["Archivo Black", "Inter"],
  },
  "ranch-open-range": {
    name: "Livestock & Ranch", image: "/images/ind-livestock-ranch.jpg",
    palette: { bg: "#f8f4e9", surface: "#fffdf6", text: "#2e2a1c", muted: "#776f57", accent: "#8a6a1f", onAccent: "#fdf6e4", dark: "#222014", onDark: "#f2ecd8" },
    fonts: ["Anton", "Zilla Slab"],
  },
  /* ── wave 3 categories (mirrors src/data/templatesExpansion2.ts) ── */
  "realestate-corner-office": {
    name: "Real Estate", image: "/images/ind-realestate.jpg",
    palette: { bg: "#f6f3ee", surface: "#ffffff", text: "#1b2229", muted: "#5f6a73", accent: "#123a5e", onAccent: "#f2f7fb", dark: "#10171d", onDark: "#eceff1" },
    fonts: ["Spectral", "Libre Franklin"],
  },
  "photography-golden-hour": {
    name: "Photography & Creative Studio", image: "/images/ind-photostudio.jpg",
    palette: { bg: "#fdf8f0", surface: "#fffdf9", text: "#2f2a22", muted: "#7d7364", accent: "#c98a2e", onAccent: "#2b1e07", dark: "#1d1a15", onDark: "#f7efe2" },
    fonts: ["Cormorant Garamond", "Jost"],
  },
  "venue-the-barn": {
    name: "Event Venues", image: "/images/ind-venue.jpg",
    palette: { bg: "#f8f2e6", surface: "#fffdf7", text: "#33281c", muted: "#7f6f5b", accent: "#8c5a2b", onAccent: "#fdf5ea", dark: "#2a1e12", onDark: "#f6ecda" },
    fonts: ["Marcellus", "Alegreya Sans"],
  },
  "hvac-service-call": {
    name: "Plumbing, HVAC & Electrical", image: "/images/ind-plumbing-hvac.jpg",
    palette: { bg: "#f4f6f8", surface: "#ffffff", text: "#1a2029", muted: "#5c6672", accent: "#e2621b", onAccent: "#fff6ef", dark: "#101a24", onDark: "#e9eff5" },
    fonts: ["Barlow Condensed", "Barlow"],
  },
  "moving-load-out": {
    name: "Moving & Storage", image: "/images/ind-moving.jpg",
    palette: { bg: "#f6f5f2", surface: "#ffffff", text: "#22242a", muted: "#5f636b", accent: "#d2601a", onAccent: "#fff6ef", dark: "#191c22", onDark: "#eceef2" },
    fonts: ["Rubik", "Public Sans"],
  },
  "foodtruck-find-the-truck": {
    name: "Food Trucks & Pop-Ups", image: "/images/ind-foodtruck.jpg",
    palette: { bg: "#fffdf5", surface: "#ffffff", text: "#22201c", muted: "#6b655c", accent: "#d13b26", onAccent: "#fff4f0", dark: "#20160f", onDark: "#fdf3e3" },
    fonts: ["Rubik Mono One", "Inter"],
  },
  "vet-good-visit": {
    name: "Veterinary Clinic", image: "/images/ind-vet.jpg",
    palette: { bg: "#f4f8f7", surface: "#ffffff", text: "#1e2b2a", muted: "#5c6b69", accent: "#2a7d6f", onAccent: "#f0fbf8", dark: "#132220", onDark: "#e6f2ef" },
    fonts: ["Figtree", "Source Sans 3"],
  },
  "brewery-brew-house": {
    name: "Brewery & Taproom", image: "/images/ind-brewery.jpg",
    palette: { bg: "#f7f4ed", surface: "#fffdf8", text: "#26211a", muted: "#6f6759", accent: "#a8621c", onAccent: "#fdf5ea", dark: "#1c1710", onDark: "#f2e9d8" },
    fonts: ["Libre Franklin", "Work Sans"],
  },
  /* ── wave 4 categories (mirrors src/data/templatesExpansion3.ts) ── */
  "inspect-open-report": {
    name: "Home Inspection", image: "/images/ind-home-inspection.jpg",
    palette: { bg: "#f5f7f9", surface: "#ffffff", text: "#19222b", muted: "#5d6a76", accent: "#1f5f8b", onAccent: "#f1f8fd", dark: "#101820", onDark: "#e8eff5" },
    fonts: ["Archivo", "Inter"],
  },
  "finance-hometown-agency": {
    name: "Insurance & Financial", image: "/images/ind-financial.jpg",
    palette: { bg: "#f7f5f0", surface: "#fffdf9", text: "#1e2530", muted: "#5d6673", accent: "#9c7b1f", onAccent: "#fdf9ec", dark: "#141b26", onDark: "#eaecf1" },
    fonts: ["Playfair Display", "Source Sans 3"],
  },
  "funeral-quiet-service": {
    name: "Funeral & Memorial", image: "/images/ind-funeral.jpg",
    palette: { bg: "#f8f7f4", surface: "#ffffff", text: "#26292e", muted: "#666b73", accent: "#5b6f8a", onAccent: "#f3f7fb", dark: "#1b1f25", onDark: "#eaedf1" },
    fonts: ["Cormorant Garamond", "Alegreya Sans"],
  },
  "nonprofit-open-hands": {
    name: "Nonprofits & Charities", image: "/images/ind-nonprofit.jpg",
    palette: { bg: "#fdf6f2", surface: "#fffdfb", text: "#33241f", muted: "#7d675e", accent: "#b5342a", onAccent: "#fff3f1", dark: "#2a1512", onDark: "#f8e6e2" },
    fonts: ["Archivo Black", "Inter"],
  },
  "mobile-at-your-door": {
    name: "Mobile Services", image: "/images/ind-mobile-service.jpg",
    palette: { bg: "#f5f8fa", surface: "#ffffff", text: "#1c2530", muted: "#5c6874", accent: "#1f6fd0", onAccent: "#f1f8ff", dark: "#131c27", onDark: "#e8eff7" },
    fonts: ["Rubik", "Public Sans"],
  },
  "spirits-still-house": {
    name: "Distillery & Spirits", image: "/images/ind-distillery.jpg",
    palette: { bg: "#f7f2e8", surface: "#fffdf7", text: "#2b2018", muted: "#75675a", accent: "#a8621c", onAccent: "#fdf5ea", dark: "#1f160e", onDark: "#f2e8d8" },
    fonts: ["Marcellus", "Alegreya Sans"],
  },
  /* ── wave 5 South Louisiana headliners (mirrors templatesExpansion4.ts) ── */
  "charter-tide-table": {
    name: "Fishing Guides & Charters", image: "/images/headliners/fishing-charters.jpg",
    palette: { bg: "#f2f6f7", surface: "#ffffff", text: "#16303b", muted: "#617780", accent: "#bd6938", onAccent: "#fff8f1", dark: "#102631", onDark: "#edf3f2" },
    fonts: ["Barlow Condensed", "Manrope"],
  },
  "swamp-stillwater-passage": {
    name: "Swamp Tours & Airboat Guides", image: "/images/headliners/swamp-tours.jpg",
    palette: { bg: "#f3f3e9", surface: "#fcfcf5", text: "#263126", muted: "#6e7867", accent: "#ba6d36", onAccent: "#fff8ef", dark: "#202a20", onDark: "#f1f1e5" },
    fonts: ["Fraunces", "Karla"],
  },
  "music-saturday-set": {
    name: "Cajun Music & Dance Halls", image: "/images/headliners/live-music-hall.jpg",
    palette: { bg: "#f7f0e4", surface: "#fffaf0", text: "#29221b", muted: "#756758", accent: "#a7462a", onAccent: "#fff5eb", dark: "#211912", onDark: "#f7ebd8" },
    fonts: ["Rye", "Source Sans 3"],
  },
  "storm-parish-ready": {
    name: "Generator & Storm Preparedness", image: "/images/headliners/generator-service.jpg",
    palette: { bg: "#f4f6f5", surface: "#ffffff", text: "#1d2b31", muted: "#5d6d71", accent: "#b57818", onAccent: "#fffaf0", dark: "#18272c", onDark: "#eef3ef" },
    fonts: ["Space Grotesk", "Inter"],
  },
  generic: {
    name: "Local Business", image: "/images/brand-craft.jpg",
    palette: { bg: "#f7f5f1", surface: "#ffffff", text: "#0b0b0d", muted: "#4f4c47", accent: "#c2410c", onAccent: "#fff8f0", dark: "#0b0b0d", onDark: "#f7f5f1" },
    fonts: ["Sora", "Inter"],
  },
  /* ── Wave 5 ── */
  "dental-gentle-room": {
    name: "Dental Specialties", image: "/images/ind-dental-gentle.jpg",
    palette: { bg: "#f4f7f8", surface: "#ffffff", text: "#17292f", muted: "#5f7480", accent: "#2f7d92", onAccent: "#f2fbfd", dark: "#12242c", onDark: "#e8f2f4" },
    fonts: ["Sora", "Inter"],
  },
  "dental-ortho-line": {
    name: "Dental Specialties", image: "/images/real/dentist-clinic.jpg",
    palette: { bg: "#fdf7f2", surface: "#ffffff", text: "#2b2028", muted: "#7a6a72", accent: "#c2417a", onAccent: "#fff6fa", dark: "#2a1b24", onDark: "#f7ecf1" },
    fonts: ["Fraunces", "Manrope"],
  },
  "mortgage-clear-to-close": {
    name: "Mortgage & Title", image: "/images/ind-mortgage-office.jpg",
    palette: { bg: "#f3f5f2", surface: "#ffffff", text: "#1b2620", muted: "#5f6d63", accent: "#2f6b4f", onAccent: "#f1f8f3", dark: "#16211b", onDark: "#e9f1eb" },
    fonts: ["Barlow Condensed", "Inter"],
  },
  "mortgage-signature-page": {
    name: "Mortgage & Title", image: "/images/ind-title-desk.jpg",
    palette: { bg: "#f6f4f0", surface: "#fffdfa", text: "#26221c", muted: "#6d675d", accent: "#8a5a2b", onAccent: "#fdf6ee", dark: "#1f1b16", onDark: "#f2ece2" },
    fonts: ["Fraunces", "Karla"],
  },
  "wedding-petal-and-stem": {
    name: "Wedding Vendors", image: "/images/ind-wedding-florals.jpg",
    palette: { bg: "#faf5f3", surface: "#fffdfc", text: "#2c2226", muted: "#7b6b70", accent: "#a4536a", onAccent: "#fdf3f6", dark: "#26191e", onDark: "#f6eaee" },
    fonts: ["Fraunces", "Karla"],
  },
  "wedding-the-reception": {
    name: "Wedding Vendors", image: "/images/ind-wedding-reception.jpg",
    palette: { bg: "#f5f3ee", surface: "#fffdf8", text: "#242118", muted: "#6b6656", accent: "#6b6a2f", onAccent: "#f8f8ec", dark: "#1c1a12", onDark: "#f1efe2" },
    fonts: ["Sora", "Inter"],
  },
  "tutoring-the-study": {
    name: "Tutoring & Music Lessons", image: "/images/ind-tutoring.jpg",
    palette: { bg: "#f4f6f9", surface: "#ffffff", text: "#1c2432", muted: "#5c677a", accent: "#3457a0", onAccent: "#f2f6ff", dark: "#161d2a", onDark: "#e9eef8" },
    fonts: ["Manrope", "Inter"],
  },
  "tutoring-first-position": {
    name: "Tutoring & Music Lessons", image: "/images/ind-music-lesson.jpg",
    palette: { bg: "#f7f3f0", surface: "#fffdfb", text: "#2a2220", muted: "#756862", accent: "#9a5a2e", onAccent: "#fdf5ef", dark: "#221a16", onDark: "#f4ebe4" },
    fonts: ["Fraunces", "Manrope"],
  },
  "studio-open-mat": {
    name: "Martial Arts & Dance Studios", image: "/images/ind-martial-arts.jpg",
    palette: { bg: "#f2f2f0", surface: "#ffffff", text: "#20201d", muted: "#61615a", accent: "#8c2f2f", onAccent: "#fdf2f2", dark: "#171715", onDark: "#ecece6" },
    fonts: ["Barlow Condensed", "Inter"],
  },
  "studio-marley-floor": {
    name: "Martial Arts & Dance Studios", image: "/images/ind-dance-studio.jpg",
    palette: { bg: "#fbf4f6", surface: "#fffbfd", text: "#2b1f26", muted: "#7b6771", accent: "#b0347a", onAccent: "#fdf1f8", dark: "#241620", onDark: "#f7eaf2" },
    fonts: ["Sora", "Karla"],
  },
  "seasonal-the-stand": {
    name: "Seasonal & Mobile Retail", image: "/images/ind-seasonal-stand.jpg",
    palette: { bg: "#f8f5ec", surface: "#fffdf6", text: "#26221a", muted: "#6d6753", accent: "#7a7a1f", onAccent: "#fbfbe9", dark: "#1d1b12", onDark: "#f3f1e3" },
    fonts: ["Fraunces", "Karla"],
  },
  "seasonal-rolling-store": {
    name: "Seasonal & Mobile Retail", image: "/images/ind-mobile-retail.jpg",
    palette: { bg: "#f3f5f6", surface: "#ffffff", text: "#1c2427", muted: "#5e6c72", accent: "#c1621f", onAccent: "#fdf5ef", dark: "#141d21", onDark: "#e9f0f2" },
    fonts: ["Barlow Condensed", "Manrope"],
  },
};

const INDUSTRY_KEYWORDS = [
  /* breeders, poultry, rescues and ranches come before "pets" — a kennel
   * is a breeding program, and "puppy"/"kitten" alone would misfile it. */
  ["cat-breeder-quiet-house", ["cat breeder", "cattery", "kitten", "kittens", "ragdoll", "maine coon", "sphynx", "persian cat", "bengal cat"]],
  ["dog-breeder-kennel-club", ["dog breeder", "breeder", "kennel", "litter", "puppies", "puppy", "stud service", "doodle", "poodle", "retriever", "bulldog", "shepherd"]],
  ["poultry-hatch-day", ["poultry", "chicken", "chick", "hatchery", "incubator", "pullet", "rooster", " hen ", "laying", "hatching egg", "coop"]],
  ["rare-breeder-rare-air", ["exotic animal", "rare breed", "reptile", "amphibian", "venomous", "captive-bred", "terrarium", "exotic"]],
  ["rescue-second-chance", ["animal rescue", "rescue", "shelter", "animal adoption", "adopt a", "humane society", "spca", "rehom", "foster animal"]],
  ["ranch-open-range", ["ranch", "cattle", "livestock", "sale barn", "hay", "pasture", "grazing", "cow ", "calf", "herd"]],
  /* wave 3 — each sits in front of the broad category it would otherwise
   * be misfiled under (mirrors src/lib/intel.ts). */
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
  /* wave 4 — same order as src/lib/intel.ts. */
  ["inspect-open-report", ["home inspect", "inspection report", "pre-listing inspect", "thermal imaging", "sewer scope", "structural inspect", "radon test", "mold inspect"]],
  ["finance-hometown-agency", ["insurance", " insurer", "policy quote", "annuity", "medicare", " tax prepar", "tax service", "bookkeep", "payroll", " cpa", "financial advisor", "wealth manage", "retirement plan"]],
  ["funeral-quiet-service", ["funeral", "memorial service", "cremation", "mortuary", "obituar", "cemetery", "celebration of life", "pre-planning funeral"]],
  ["nonprofit-open-hands", ["nonprofit", "non-profit", "charity", "501c3", "food bank", "food pantry", "volunteer", "donate", "ministry outreach", "homeless shelter"]],
  ["mobile-at-your-door", ["mobile detail", "mobile mechanic", "mobile groom", "mobile wash", "mobile service", "we come to you", "mobile tire", "mobile notary", "come to your home"]],
  ["spirits-still-house", ["distillery", "distilled", "bourbon", "whiskey", "whisky", "rum ", "moonshine", "tasting room", " spirits", "liquor"]],
  /* wave 5 — local outdoor tourism and event concepts before broad categories. */
  ["charter-tide-table", ["fishing guide", "fishing charter", "charter fishing", "charter captain", "inshore charter", "redfish charter", "bayou charter"]],
  ["swamp-stillwater-passage", ["airboat", "swamp tour", "swamp tours", "swamp guide", "cypress tour", "swamp excursion"]],
  ["music-saturday-set", ["dance hall", "dancehall", "cajun music", "zydeco", "fais do do", "fais-do-do", "live music hall"]],
  /* wave 6 — the six new categories. Title and lending before law and
   * "clinic", ortho and dental specialties before the general dental
   * bucket, memorial/venue keywords before the broad event matches. */
  ["mortgage-clear-to-close", ["mortgage", "loan officer", "pre-approv", "preapprov", "refinanc", "home loan", "fha loan", "va loan", "lender", "underwrit"]],
  ["dental-ortho-line", ["orthodont", "braces", "aligner", "invisalign", "retainer", "teeth straight"]],
  ["dental-gentle-room", ["dental", "dentist", "endodont", "periodont", "oral surgeon", "hygienist", "tooth", "teeth", "pediatric dentist"]],
  ["wedding-petal-and-stem", ["florist", "floral", "flowers", "bouquet", "wedding flower", "flower shop", "bloom"]],
  ["studio-marley-floor", ["dance studio", "dance academy", "ballet", "tap class", "jazz dance", "recital", "dance class"]],
  ["studio-open-mat", ["karate", "taekwondo", "tkd", "jiu jitsu", "jiu-jitsu", "bjj", "judo", "martial art", "dojo", "self defense", "self-defense", "kung fu"]],
  ["tutoring-first-position", ["music lesson", "piano lesson", "guitar lesson", "voice lesson", "music school", "violin lesson", "drum lesson"]],
  ["tutoring-the-study", ["tutor", "tutoring", "test prep", "sat prep", "act prep", "learning center", "homework help", "reading intervention", "math help"]],
  ["seasonal-rolling-store", ["food truck", "coffee truck", "mobile boutique", "pop-up shop", "pop up shop", "taco truck", "rolling store", "route sales"]],
  ["seasonal-the-stand", ["farm stand", "produce stand", "pumpkin patch", "christmas tree farm", "farmers market", "u-pick", "u pick", "roadside stand", "sweet corn"]],
  ["pets", [" pet ", " pets ", " dog ", " dogs ", " cat ", " cats ", "puppy", "kitten", "kennel", "boarding", "veterinar", " paw ", "poodle", "doodle", "pet groom", "dog groom", "cat groom", "aquarium"]],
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

/* Industry-specific marketing copy was removed from prospect previews.
 * The former defaults invented prices, services, hours, credentials,
 * affiliations, and testimonials for real businesses. */


/* ── population ───────────────────────────────────────────────────── */
function offlineContent(input) {
  const key = detectIndustry(input.businessName, input.industry);
  const name = String(input.businessName || "Business").trim().slice(0, 160);
  const city = String(input.city || "").trim().slice(0, 100);
  return {
    businessName: name,
    industry: (INDUSTRIES[key] || INDUSTRIES.generic).name,
    industryKey: key,
    tagline: "Website concept draft",
    intro: "This is an unofficial visual concept. Business details have not been verified.",
    about: "Add a business-approved description after reviewing the facts and obtaining permission.",
    // Never surface operator notes or contact fields as verified copy.
    address: "",
    phone: "",
    email: "",
    hours: [],
    services: [],
    testimonials: [],
    faqs: [],
    city,
    vibe: "",
    engine: "neutral-placeholder",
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

/** Prospect and gift pages use neutral placeholders only. Business copy is
 * deliberately not generated from unverified operator notes or model output. */
export async function buildContent(input) {
  return offlineContent(input);
}

/* ── the single-file spec site ────────────────────────────────────── */
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function renderSpecSite(content, industryKey) {
  const theme = INDUSTRIES[industryKey] || INDUSTRIES.generic;
  const p = theme.palette;
  const [displayFont, bodyFont] = theme.fonts;
  const serviceRows = Array.isArray(content.services) ? content.services : [];
  const faqRows = Array.isArray(content.faqs) ? content.faqs : [];
  const hourRows = Array.isArray(content.hours) ? content.hours : [];
  const services = serviceRows.length
    ? serviceRows.map((s) => `<article class="card"><h3>${esc(s.name)}</h3><p>${esc(s.desc)}</p>${s.price ? `<p class="price">${esc(s.price)}</p>` : ""}</article>`).join("\n")
    : `<p class="draft-placeholder">Add only services and prices the business has reviewed and approved.</p>`;
  const faqs = faqRows.length
    ? faqRows.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n")
    : `<p class="draft-placeholder">Add business-approved questions and answers after review.</p>`;
  const quotes = `<p class="draft-placeholder">No testimonials are included. Add only customer feedback supplied and approved for publication.</p>`;
  const hours = hourRows.map((h) => `<tr><td>${esc(h.days)}</td><td>${esc(h.time)}</td></tr>`).join("\n");
  const hoursView = hours ? `<table>${hours}</table>` : `<p class="draft-placeholder">Business hours have not been supplied or approved.</p>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta name="forge-spec-revision" content="2">
<title>Unofficial concept — ${esc(content.businessName)}</title>
<meta name="description" content="${esc(content.tagline)}">
<meta property="og:title" content="${esc(content.businessName)}">
<meta property="og:description" content="${esc(content.tagline)}">

<style>
:root{--bg:${p.bg};--surface:${p.surface};--text:${p.text};--muted:${p.muted};--accent:${p.accent};--on-accent:${p.onAccent};--dark:${p.dark};--on-dark:${p.onDark}}
*{margin:0;box-sizing:border-box}
html{scroll-behavior:smooth}
body{background:var(--bg);color:var(--text);font-family:"${bodyFont}",system-ui,sans-serif;line-height:1.6;-webkit-font-smoothing:antialiased}
.spec-notice{padding:12px 20px;background:#fff4d6;color:#3f2600;border-bottom:3px solid #b45309;text-align:center;font:700 .82rem/1.45 system-ui,sans-serif}
.draft-placeholder{padding:18px;border:1px dashed var(--muted);border-radius:12px;color:var(--muted);font-size:.92rem}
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
<div class="spec-notice" role="note">UNOFFICIAL CONCEPT by Forge Mode Development — not the business’s official website and not approved by the business. Names, locations, classifications, and all content are supplied or generated drafts and may be inaccurate. No services, prices, hours, or customer reviews are verified here. This page is publicly accessible; noindex is not access control. Do not include sensitive information, rely on this page, or submit inquiries through it.</div>
<header><div class="wrap">
  <a class="brand" href="#top">${esc(content.businessName.split(" ")[0])}<span> ${esc(content.businessName.split(" ").slice(1).join(" "))}</span></a>
  <nav><a href="#services">Services</a><a href="#about">About</a><a href="#hours">Hours</a><a href="#contact">Contact</a></nav>
</div></header>

<section class="hero" id="top"><div class="wrap">
  <p class="kicker">${esc(content.industry)}${content.city ? ` · ${esc(content.city)}` : ""}</p>
  <h1>${esc(content.businessName)}</h1>
  <p>${esc(content.tagline)}</p>
  <span class="cta" aria-label="Preview only; no contact action">Preview only</span>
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
  <p class="kicker">Customer feedback</p>
  <h2>Reviews</h2>
  <div class="quotes">${quotes}</div>
</div></section>

<section class="alt" id="hours"><div class="wrap">
  <p class="kicker">Good to know</p>
  <h2>Hours & questions</h2>
  <div class="split">
    <div>${hoursView}</div>
    <div>${faqs}</div>
  </div>
</div></section>

<section id="contact"><div class="wrap">
  <div class="contact-box">
    <p class="kicker">Draft content</p>
    <p class="big">Contact details to confirm</p>
    <p style="margin-top:14px">Do not add an address, phone number, email, booking link, or inquiry form until the business has supplied and approved it.</p>
  </div>
</div></section>

<footer><div class="wrap">
  <p>${esc(content.businessName)}${content.city ? ` · ${esc(content.city)}` : ""}</p>
  <p class="credit">Unofficial website concept by <strong>Forge Mode Development</strong> · Not approved or published by the business · Project timing is confirmed individually</p>
</div></footer>
</body>
</html>`;
}

export function saveSpecSite(id, html) {
  const safeId = String(id ?? "").trim();
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(safeId)) throw new Error("invalid-spec-site-id");
  if (typeof html !== "string" || Buffer.byteLength(html, "utf8") > 2 * 1024 * 1024) throw new Error("invalid-spec-site-html");
  const file = `${safeId}.html`;
  const root = path.resolve(SPEC_SITES_DIR);
  const target = path.resolve(root, file);
  if (path.dirname(target) !== root) throw new Error("invalid-spec-site-path");
  fs.writeFileSync(target, html, { mode: 0o600 });
  try { fs.chmodSync(target, 0o600); } catch {}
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

/* ── draft pitch notes (dossier §4 step 3) ──────────────────────────
 * Summaries and site concepts are generated from operator input. This
 * server performs no independent web research or fact verification. */
export async function buildPitchNotes(t) {
  const name = t.businessName;
  const research = t.research || {};
  const sourceNote = t.source === "demo"
    ? "Local-development demo seed; fictional/illustrative and not researched. Do not contact or log a sale."
    : `Operator-supplied notes${t.source === "self_sourced" ? " (self-sourced)" : ""}${process.env.FM_MODEL_URL ? " plus optional local-model drafting" : ""}. The pipeline does not search the web or independently verify any facts.`;
  const boxes = [
    research.privatelyOwned ? "rep marked yes — not independently verified" : "not confirmed",
    research.established ? "rep marked 5+ years — not independently verified" : "not confirmed",
    research.weakWebPresence ? "rep marked weak/no web presence — not independently verified" : "not confirmed",
  ].join(" · ");

  let angle = "";
  if (process.env.FM_MODEL_URL) {
    angle = await populateWithModel(
      `Draft call-prep notes using ONLY the operator-supplied details below. You have no web access and cannot verify facts. Do not invent ownership, age, services, contact details, website status, customer needs, or praise. Return one neutral question or a short restatement; if the notes are insufficient, say so. Max 60 words.\nOPERATOR-SUPPLIED DETAILS: ${JSON.stringify({ name: t.businessName, city: t.city, industry: t.industry, notes: t.notes, research: t.research })}`
    );
  }

  return `## Draft pitch notes — ${name}

**Source:** ${sourceNote}
**Draft summary (unverified):** ${research.summary || t.notes || "No research notes supplied."}
**Qualification boxes (rep assertions, not verification):** ${boxes}
**Before outreach:** Confirm the business, owner, contact method, all claims, and whether outreach is appropriate. Honor opt-outs and applicable contact rules.

${angle ? `**Draft opener angle (verify first):** ${String(angle).trim()}\n` : ""}
### Ask permission before sending the concept

> "Hi, I'm {you} with Forge Mode Development in Abbeville. I put together an unofficial concept page for ${name}. It is not the business's official site, has not been approved, and may contain inaccurate example copy. Would you like me to send you the link?"

### If they want to review it

1. Make clear that the page is an unofficial visual concept, not a website commissioned or approved by the business.
2. Invite corrections; do not present generated prices, hours, reviews, credentials, or contact details as verified.
3. Ask before following up. Honor any request not to be contacted.

### Pricing — confirm scope and timing

> "Template builds are priced by page count from $149 to $749. Custom builds start at $500. We confirm scope and expected delivery timing before work begins. You receive the exported site files; hosting and domain services are separate."

- For a smaller budget, discuss a smaller page count; do not promise a delivery date before confirming scope.
- Forge Membership is listed at $49/month, but recurring checkout is paused by default. Do not offer it until the owner verifies production payment, fulfillment, renewal, and cancellation handling; Sentinel monitoring is separate and not included.
- For work outside the templates, quote a custom build from $500 after reviewing the requested scope.
- If they want time to decide, ask whether they want any follow-up; do not assume permission to call again.

### Close & log

- Record a sale only after the customer agrees to the scope and price and payment is confirmed.
- If they decline or request no further contact, record the outcome accurately and honor that request.`;
}
