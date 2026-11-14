#!/usr/bin/env node
/* ── Generate src/data/imageLibrary.ts ────────────────────────────────
 * Merges the authored descriptions below with the usage actually found in
 * the templates, so `usedIn` can never drift from what the catalog ships.
 *
 *   node scripts/build-library.mjs          # write the file
 *   node scripts/build-library.mjs --check  # fail if it is out of date
 *
 * The authored half is deliberately in this script, not the output, so
 * there is exactly one place to edit a description. Run `--check` in CI
 * (audit:library) to catch a template that starts using an image nobody
 * described, or a description left behind by a deleted image.
 */

import fs from "node:fs";
import path from "node:path";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/* Templates are TypeScript, so bundle-and-import rather than adding a
 * loader — the same way scripts/audit-industries.mjs loads src/lib/intel.ts. */
const dir = mkdtempSync(path.join(tmpdir(), "fm-library-"));
const entry = path.join(dir, "entry.ts");
fs.writeFileSync(entry, `export { templates } from ${JSON.stringify(path.join(ROOT, "src/data/templates.ts"))};`);
const bundle = path.join(dir, "bundle.mjs");
await build({ entryPoints: [entry], bundle: true, format: "esm", platform: "node", outfile: bundle, absWorkingDir: ROOT, logLevel: "silent" });
const { templates } = await import(pathToFileURL(bundle).href);
const OUT = path.join(ROOT, "src", "data", "imageLibrary.ts");
const check = process.argv.includes("--check");

/* ── authored: what is in the frame, and can it travel? ─────────────
 * literal: true  → the subject names its trade. Only offered there.
 * literal: false → industry-neutral. The customer names it.
 * When in doubt, false: refusing a photo the customer wanted is a
 * smaller failure than handing a law firm a grooming tub. */
const A = (alt, tags, literal) => ({ alt, tags, literal });

const AUTHORED = {
  "/images/brand-craft.jpg": A("Hands shaping material at a workbench", ["brand", "hands", "craft", "workshop"], false),
  "/images/brand-editor.jpg": A("A designer editing a layout on screen", ["brand", "screen", "design", "laptop"], false),
  "/images/brand-ember.jpg": A("Warm ember-toned texture in low light", ["brand", "texture", "warm", "abstract"], false),
  "/images/brand-studio.jpg": A("A studio desk with a keyboard and notes", ["brand", "desk", "studio", "workspace"], false),

  "/images/headliners/fishing-charters.jpg": A("A charter boat running across open water", ["fishing", "boat", "water", "charter"], true),
  "/images/headliners/fishing-detail.jpg": A("Fishing tackle laid out on a boat deck", ["fishing", "tackle", "gear", "deck"], true),
  "/images/headliners/generator-detail.jpg": A("A standby generator beside a house", ["generator", "power", "equipment", "home"], true),
  "/images/headliners/generator-service.jpg": A("A technician servicing a home generator", ["generator", "technician", "service", "repair"], true),
  "/images/headliners/live-music-hall.jpg": A("A band playing on a dance-hall stage", ["music", "stage", "band", "dance hall"], true),
  "/images/headliners/music-detail.jpg": A("Instruments waiting on a stage before a set", ["music", "instrument", "stage", "detail"], true),
  "/images/headliners/swamp-detail.jpg": A("Cypress trees standing in still swamp water", ["swamp", "cypress", "water", "nature"], true),
  "/images/headliners/swamp-tours.jpg": A("An airboat carrying passengers through a cypress swamp", ["swamp", "airboat", "tour", "cypress"], true),

  "/images/ind-animal-rescue.jpg": A("A volunteer holding a rescued dog", ["rescue", "dog", "volunteer", "shelter"], true),
  "/images/ind-auto.jpg": A("A car being polished in a detailing bay", ["car", "detailing", "polish", "shop"], true),
  "/images/ind-autorepair.jpg": A("A vehicle raised on a shop lift", ["car", "repair", "lift", "garage"], true),
  "/images/ind-bar.jpg": A("A bar counter with bottles shelved behind it", ["bar", "drinks", "counter", "evening"], true),
  "/images/ind-barber-night.jpg": A("A barbershop chair under warm evening light", ["barber", "chair", "shop", "evening"], true),
  "/images/ind-barber.jpg": A("A barber trimming a client's hair", ["barber", "haircut", "clippers", "chair"], true),
  "/images/ind-boutique.jpg": A("Clothing on racks in a small shop", ["shop", "clothing", "racks", "retail"], true),
  "/images/ind-brewery.jpg": A("Fermentation tanks in a brewhouse", ["brewery", "tanks", "beer", "equipment"], true),
  "/images/ind-butcher-counter.jpg": A("A glass meat counter with cuts on display", ["butcher", "meat", "counter", "display"], true),
  "/images/ind-butcher.jpg": A("A butcher working at a cutting block", ["butcher", "meat", "cutting", "apron"], true),
  "/images/ind-cat-cattery.jpg": A("A cat resting in a quiet room", ["cat", "cattery", "quiet", "home"], true),
  "/images/ind-childcare.jpg": A("Children working at a table in a classroom", ["children", "classroom", "learning", "table"], true),
  "/images/ind-chrome-diner.jpg": A("A chrome diner counter with stools", ["diner", "counter", "stools", "retro"], true),
  "/images/ind-cleaning.jpg": A("A cleaner working in a bright room", ["cleaning", "supplies", "home", "work"], true),
  "/images/ind-coffee.jpg": A("A cup of coffee on a café counter", ["coffee", "cafe", "cup", "counter"], true),
  "/images/ind-common-thread.jpg": A("Folded garments stacked on a shop shelf", ["shop", "clothing", "shelf", "retail"], true),
  "/images/ind-dance-studio.jpg": A("Dancers at a studio barre", ["dance", "studio", "barre", "class"], true),
  "/images/ind-dental-gentle.jpg": A("A calm, bright dental treatment room", ["dental", "clinic", "treatment", "room"], true),
  "/images/ind-detail-black.jpg": A("A dark car with water beading on the paint", ["car", "detailing", "paint", "shine"], true),
  "/images/ind-diner.jpg": A("A diner table set for service", ["diner", "table", "restaurant", "place setting"], true),
  "/images/ind-distillery.jpg": A("A copper still in a distillery", ["distillery", "still", "copper", "spirits"], true),
  "/images/ind-dog-kennel.jpg": A("Dogs in clean kennel runs", ["dog", "kennel", "boarding", "runs"], true),
  "/images/ind-exotic-breeder.jpg": A("A terrarium with a reptile inside", ["reptile", "terrarium", "exotic", "breeder"], true),
  "/images/ind-financial.jpg": A("An advisor and a client reviewing paperwork together", ["advice", "paperwork", "desk", "meeting"], false),
  "/images/ind-foodtruck.jpg": A("A food truck with its service window open", ["food truck", "street food", "window", "mobile"], true),
  "/images/ind-funeral.jpg": A("A quiet chapel arranged with flowers", ["funeral", "chapel", "flowers", "quiet"], true),
  "/images/ind-gym-heavy.jpg": A("Weight plates loaded on a bar", ["gym", "weights", "training", "strength"], true),
  "/images/ind-home-inspection.jpg": A("An inspector examining the outside of a home", ["inspection", "home", "check", "exterior"], true),
  "/images/ind-landscape-garden.jpg": A("A manicured lawn and garden at dusk", ["lawn", "garden", "landscaping", "yard"], true),
  "/images/ind-law-metro.jpg": A("A law office lined with bookshelves", ["law", "office", "books", "desk"], true),
  "/images/ind-livestock-ranch.jpg": A("Cattle grazing in an open pasture", ["ranch", "cattle", "pasture", "farm"], true),
  "/images/ind-martial-arts.jpg": A("Students lined up on a dojo mat", ["martial arts", "dojo", "mat", "class"], true),
  "/images/ind-mobile-retail.jpg": A("A mobile shop with its door open to the street", ["mobile", "shop", "van", "retail"], true),
  "/images/ind-mobile-service.jpg": A("A service van parked at a customer's home", ["mobile", "van", "service", "driveway"], true),
  "/images/ind-mortgage-office.jpg": A("A desk with loan paperwork and a calculator", ["paperwork", "desk", "numbers", "office"], false),
  "/images/ind-moving.jpg": A("Movers carrying boxes toward a truck", ["moving", "boxes", "truck", "carry"], true),
  "/images/ind-music-lesson.jpg": A("A teacher and student at a piano keyboard", ["piano", "lesson", "music", "student"], true),
  "/images/ind-nonprofit.jpg": A("Volunteers sorting donated goods", ["volunteers", "donations", "charity", "sorting"], true),
  "/images/ind-patisserie.jpg": A("Pastries arranged in a display case", ["pastry", "bakery", "display", "cake"], true),
  "/images/ind-pets.jpg": A("A dog in a grooming tub", ["dog", "grooming", "tub", "salon"], true),
  "/images/ind-photostudio.jpg": A("A camera on a tripod in a studio", ["camera", "studio", "photography", "tripod"], true),
  "/images/ind-plumbing-hvac.jpg": A("A technician working on a heating system", ["plumbing", "hvac", "technician", "repair"], true),
  "/images/ind-poultry.jpg": A("Chickens in a farmyard", ["chickens", "farm", "poultry", "coop"], true),
  "/images/ind-realestate.jpg": A("A house with a for-sale sign in front", ["house", "listing", "sign", "real estate"], true),
  "/images/ind-red-sauce.jpg": A("A pot of red sauce simmering", ["sauce", "cooking", "kitchen", "simmer"], true),
  "/images/ind-repair-friendly.jpg": A("A mechanic working at an open engine bay", ["repair", "mechanic", "engine", "garage"], true),
  "/images/ind-salon.jpg": A("A stylist finishing a client's hair", ["salon", "hair", "stylist", "chair"], true),
  "/images/ind-seafood.jpg": A("A seafood boil spread across a table", ["seafood", "boil", "crawfish", "table"], true),
  "/images/ind-seasonal-stand.jpg": A("A roadside produce stand", ["stand", "produce", "roadside", "market"], true),
  "/images/ind-skin-clinic.jpg": A("A skincare treatment room with products on a shelf", ["skincare", "treatment", "studio", "products"], true),
  "/images/ind-smokehouse.jpg": A("Meat smoking inside a smokehouse", ["smokehouse", "meat", "smoker", "bbq"], true),
  "/images/ind-tattoo.jpg": A("A tattoo artist working on a client", ["tattoo", "artist", "studio", "needle"], true),
  "/images/ind-title-desk.jpg": A("A desk set for a signing, with a folder and keys", ["paperwork", "signing", "desk", "keys"], false),
  "/images/ind-trades.jpg": A("A tradesperson holding the tools of the job", ["trades", "tools", "worker", "hands"], true),
  "/images/ind-tutoring.jpg": A("A tutor and a student working through a lesson together", ["tutoring", "lesson", "study", "table"], false),
  "/images/ind-venue.jpg": A("An event hall set for a reception", ["venue", "tables", "reception", "event"], true),
  "/images/ind-vet.jpg": A("A veterinarian examining a pet", ["vet", "pet", "exam", "clinic"], true),
  "/images/ind-wedding-florals.jpg": A("A florist arranging a bouquet", ["flowers", "florist", "bouquet", "arranging"], false),
  "/images/ind-wedding-reception.jpg": A("A barn reception set with tables and lights", ["wedding", "barn", "reception", "lights"], true),

  /* ── catalog series ────────────────────────────────────────────────
   * Purpose-shot covers for templates that used to share a sibling's
   * photograph. Every entry here exists so that no two cards in the
   * library show a visitor the same picture. Each one is authored to
   * that template's own vibe, and each is literal: the subject names
   * the trade, so it is offered only inside its own industry. */
  "/images/catalog/cat-breeder-pedigree-page.jpg": A("A cat beside a binder of pedigree and health records", ["cat", "cattery", "pedigree", "records"], true),
  "/images/catalog/cat-breeder-velvet-room.jpg": A("A long-haired cat on a velvet cushion in a panelled room", ["cat", "cattery", "luxe", "velvet"], true),
  "/images/catalog/church-open-table.jpg": A("A congregation passing dishes at a long fellowship table", ["church", "fellowship", "meal", "community"], true),
  "/images/catalog/cleaning-bright-side.jpg": A("A cleaner wiping down a sunlit residential kitchen counter", ["cleaning", "home", "kitchen", "bright"], true),
  "/images/catalog/cleaning-night-shift.jpg": A("A worker buffing the floor of an empty office at night", ["cleaning", "commercial", "office", "night"], true),
  "/images/catalog/dog-breeder-family-litter.jpg": A("Puppies clustered in a whelping box in a family living room", ["dog", "puppies", "litter", "home"], true),
  "/images/catalog/dog-breeder-show-line.jpg": A("A handler stacking a brushed dog for show judging", ["dog", "show", "handler", "breeder"], true),
  "/images/catalog/pets-good-dog.jpg": A("A groomer brushing a happy golden retriever on a grooming table", ["dog", "grooming", "brush", "table"], true),
  "/images/catalog/pets-wet-nose.jpg": A("Dogs playing together on the floor of a daycare room", ["dog", "daycare", "play", "boarding"], true),
  "/images/catalog/poultry-backyard-flock.jpg": A("Hens in a backyard coop run while eggs are collected", ["chickens", "coop", "backyard", "eggs"], true),
  "/images/catalog/poultry-heritage-flock.jpg": A("Rare-breed chickens in ordered pens on a heritage farm", ["chickens", "heritage", "breeder", "pens"], true),
  "/images/catalog/ranch-head-count.jpg": A("Cattle moving through a working chute as they are counted", ["cattle", "ranch", "chute", "working"], true),
  "/images/catalog/ranch-open-range.jpg": A("Open prairie pasture with a distant herd and a lone live oak", ["ranch", "pasture", "open range", "cattle"], true),
  "/images/catalog/rescue-foster-line.jpg": A("A foster volunteer bottle-feeding an orphaned puppy", ["rescue", "foster", "puppy", "care"], true),
  "/images/catalog/rescue-open-gate.jpg": A("Volunteers greeting a family at an open shelter gate", ["rescue", "shelter", "volunteers", "adoption"], true),
  "/images/catalog/rescue-second-chance.jpg": A("A volunteer fitting a new collar on a rescued terrier", ["rescue", "dog", "volunteer", "shelter"], true),
  "/images/catalog/seafood-bayou-table.jpg": A("A family passing plates at a long Cajun porch table", ["cajun", "family", "gumbo", "table"], true),
  "/images/catalog/seafood-boil-house.jpg": A("A steaming crawfish boil spread across a picnic table", ["seafood", "boil", "crawfish", "picnic"], true),
  "/images/catalog/tattoo-blackwork.jpg": A("Bold blackwork being tattooed under hard directional light", ["tattoo", "blackwork", "artist", "needle"], true),
  "/images/catalog/tattoo-clean-line.jpg": A("Fine-line tattoo being worked in a bright white studio", ["tattoo", "fine line", "studio", "precise"], true),

  "/images/catalog/bar-back-bar.jpg": A("A bartender stirring a cocktail behind a backlit back bar", ["bar", "cocktail", "bartender", "evening"], true),
  "/images/catalog/bar-corner-booth.jpg": A("A worn corner booth with drinks under a low lamp", ["bar", "booth", "neighborhood", "seating"], true),
  "/images/catalog/boutique-rack-and-rail.jpg": A("A shop owner wheeling a fresh delivery on a packed rail", ["shop", "clothing", "rail", "delivery"], true),
  "/images/catalog/childcare-nap-time.jpg": A("Toddlers asleep on cots during a quiet nap time", ["childcare", "nap", "cots", "quiet"], true),
  "/images/catalog/childcare-sunroom.jpg": A("Children making a nature craft in a bright sunroom", ["childcare", "sunroom", "craft", "children"], true),
  "/images/catalog/gym-iron-hours.jpg": A("A lifter pulling a loaded barbell in a warehouse gym", ["gym", "barbell", "strength", "warehouse"], true),
  "/images/catalog/law-community-desk.jpg": A("A lawyer at a plain desk meeting a client by a storefront window", ["law", "office", "client", "local"], true),
  "/images/catalog/ranch-sale-barn.jpg": A("Cattle in sawdust pens under an auction-day sale barn", ["ranch", "auction", "barn", "cattle"], true),
  "/images/catalog/realestate-first-key.jpg": A("First-time buyers handed a house key among moving boxes", ["real estate", "first home", "keys", "buyers"], true),
  "/images/catalog/salon-braid-bar.jpg": A("A stylist braiding a client's hair in a bright studio", ["salon", "braids", "stylist", "chair"], true),

  "/images/catalog/dental-gentle-room.jpg": A("A calm specialist dental room with a surgical microscope", ["dental", "specialist", "treatment", "room"], true),
  "/images/catalog/hvac-comfort-club.jpg": A("A technician replacing a home air filter on a service plan", ["hvac", "maintenance", "filter", "service"], true),
  "/images/catalog/hvac-live-wire.jpg": A("An electrician working in an open breaker panel", ["electrical", "panel", "wiring", "code"], true),
  "/images/catalog/moving-long-haul.jpg": A("Furniture strapped down inside a long-distance moving trailer", ["moving", "trailer", "long distance", "loading"], true),
  "/images/catalog/moving-the-annex.jpg": A("An immaculate climate-controlled storage corridor", ["storage", "units", "secure", "clean"], true),
  "/images/catalog/photography-silver-halide.jpg": A("Hands loading film beside contact sheets in a darkroom", ["photography", "film", "darkroom", "analog"], true),
  "/images/catalog/photography-the-studio.jpg": A("A tethered camera and lights on a commercial studio set", ["photography", "studio", "commercial", "lighting"], true),
  "/images/catalog/realestate-main-street.jpg": A("Agents outside a small-town main-street realty office", ["real estate", "main street", "local", "office"], true),
  "/images/catalog/venue-city-loft.jpg": A("An industrial brick loft set for an urban event", ["venue", "loft", "urban", "reception"], true),
  "/images/catalog/venue-the-hall.jpg": A("A civic hall mid-celebration with guests dancing", ["venue", "hall", "celebration", "dance"], true),

  "/images/catalog/brewery-fermentation-row.jpg": A("A brewer pulling a fresh sample from a fermenter", ["brewery", "fermenter", "brewer", "release"], true),
  "/images/catalog/brewery-old-barrel.jpg": A("A hand-pulled pint on an old oak taproom bar", ["brewery", "taproom", "pub", "pint"], true),
  "/images/catalog/finance-ledger-and-tax.jpg": A("A tax preparer working through organized folders", ["tax", "ledger", "preparer", "deadline"], true),
  "/images/catalog/finance-wealth-steward.jpg": A("An advisor reviewing a long-range plan with a couple", ["financial", "advisor", "planning", "long term"], true),
  "/images/catalog/foodtruck-rolling-cart.jpg": A("A vendor serving a customer at a sunny park food cart", ["food truck", "cart", "vendor", "park"], true),
  "/images/catalog/foodtruck-slow-line.jpg": A("A long line of customers queuing at a food truck at dusk", ["food truck", "line", "crowd", "evening"], true),
  "/images/catalog/inspect-before-you-buy.jpg": A("An inspector walking a first-time buyer through a home", ["inspection", "buyer", "walkthrough", "home"], true),
  "/images/catalog/inspect-foundation-first.jpg": A("An inspector examining a foundation in a crawlspace", ["inspection", "foundation", "structural", "crawlspace"], true),
  "/images/catalog/vet-barn-call.jpg": A("A rural veterinarian examining a calf in a barn stall", ["vet", "livestock", "barn", "rural"], true),
  "/images/catalog/vet-night-paws.jpg": A("An emergency vet stabilizing a dog at night", ["vet", "emergency", "night", "clinic"], true),

  "/images/catalog/funeral-legacy-house.jpg": A("A panelled family funeral parlor with a single floral arrangement", ["funeral", "parlor", "heritage", "family"], true),
  "/images/catalog/funeral-simple-farewell.jpg": A("A plain bright chapel room set for a simple service", ["funeral", "chapel", "simple", "service"], true),
  "/images/catalog/mobile-fleet-route.jpg": A("Identical service vans lined up at a warehouse loading bay", ["mobile", "fleet", "route", "commercial"], true),
  "/images/catalog/mobile-the-van.jpg": A("A technician arriving at a home in a compact service van", ["mobile", "van", "technician", "neighborhood"], true),
  "/images/catalog/nonprofit-hands-on.jpg": A("Volunteers packing food boxes into a pickup truck", ["volunteers", "donations", "packing", "outdoors"], true),
  "/images/catalog/nonprofit-the-mission.jpg": A("A program director speaking with a small community group", ["nonprofit", "program", "community", "story"], true),
  "/images/catalog/spirits-barrel-proof.jpg": A("A single cask-strength bottle beside a glass and barrel staves", ["distillery", "barrel proof", "whiskey", "release"], true),
  "/images/catalog/spirits-cane-field.jpg": A("Sugarcane standing in a bright field at harvest", ["distillery", "sugarcane", "field", "harvest"], true),

  "/images/owners-at-counter.jpg": A("Two owners standing together behind their shop counter", ["owners", "counter", "shop", "storefront"], false),

  "/images/real/barber-at-work.jpg": A("A barber cutting a client's hair", ["barber", "haircut", "shop", "chair"], true),
  "/images/real/barber-shop-floor.jpg": A("A barbershop interior with chairs along the wall", ["barber", "shop", "chairs", "interior"], true),
  "/images/real/contractor-site.jpg": A("A home under construction, framed and open", ["construction", "framing", "site", "build"], true),
  "/images/real/crew-helmets.jpg": A("Workers in hardhats on a job site", ["workers", "hardhats", "site", "crew"], true),
  "/images/real/dentist-clinic.jpg": A("A dental clinic treatment room", ["dental", "clinic", "chair", "room"], true),
  "/images/real/dentist-with-patient.jpg": A("A dentist working with a patient", ["dental", "dentist", "patient", "care"], true),
  "/images/real/owners-at-counter.jpg": A("Two shop owners standing behind their counter", ["owners", "counter", "shop", "storefront"], false),
  "/images/real/stylist-at-work.jpg": A("A stylist working on a client's hair", ["stylist", "hair", "salon", "work"], true),
  "/images/real/stylist-detail.jpg": A("Close work in progress, hands and detail", ["hands", "detail", "work", "close"], false),
  "/images/real/team-collab.jpg": A("Three colleagues planning at a whiteboard", ["team", "planning", "whiteboard", "meeting"], false),
  "/images/real/team-meeting.jpg": A("A team meeting around a table", ["team", "meeting", "table", "business"], false),
};

/* ── usage, straight from the catalog ─────────────────────────────── */
const usage = new Map();
for (const t of templates) {
  for (const [key, label] of [["image", "cover"], ["realImage", "inline"]]) {
    const src = t[key];
    if (!src) continue;
    if (!usage.has(src)) usage.set(src, { industries: new Set(), usedAs: new Set() });
    const e = usage.get(src);
    e.industries.add(t.industry);
    e.usedAs.add(label);
  }
}

const missing = [...usage.keys()].filter((s) => !AUTHORED[s]);
const orphaned = Object.keys(AUTHORED).filter((s) => !usage.has(s));
if (missing.length || orphaned.length) {
  process.stdout.write("The library is out of step with the catalog.\n");
  if (missing.length) process.stdout.write(`  no description written for:\n${missing.map((s) => `    ${s}`).join("\n")}\n`);
  if (orphaned.length) process.stdout.write(`  described but unused (delete or re-use):\n${orphaned.map((s) => `    ${s}`).join("\n")}\n`);
  process.exit(1);
}

const entries = [...usage.entries()]
  .map(([src, u]) => ({
    src,
    alt: AUTHORED[src].alt,
    tags: AUTHORED[src].tags,
    literal: AUTHORED[src].literal,
    usedIn: [...u.industries].sort(),
    usedAs: [...u.usedAs].sort(),
  }))
  .sort((a, b) => Number(b.literal) - Number(a.literal) || a.src.localeCompare(b.src));

/* literal entries first, because those are the ones a customer browsing
 * "what fits my trade" wants to see before the generic ones. */

const body = entries
  .map((e) => {
    const tags = e.tags.map((t) => JSON.stringify(t)).join(", ");
    const used = e.usedIn.map((i) => JSON.stringify(i)).join(", ");
    const as = e.usedAs.map((i) => JSON.stringify(i)).join(", ");
    return `  {\n    src: ${JSON.stringify(e.src)},\n    alt: ${JSON.stringify(e.alt)},\n    tags: [${tags}],\n    literal: ${e.literal},\n    usedIn: [${used}],\n    usedAs: [${as}],\n  },`;
  })
  .join("\n");

const header = fs
  .readFileSync(OUT, "utf8")
  .split("export const IMAGE_LIBRARY")[0];

const next = `${header}export const IMAGE_LIBRARY: ImageEntry[] = [\n${body}\n];\n`;

if (check) {
  const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
  if (current !== next) {
    process.stdout.write("src/data/imageLibrary.ts is out of date — run: node scripts/build-library.mjs\n");
    process.exit(1);
  }
  process.stdout.write(`Image library is current: ${entries.length} photographs (${entries.filter((e) => !e.literal).length} travel between industries).\n`);
  process.exit(0);
}

fs.writeFileSync(OUT, next);
process.stdout.write(
  `Wrote ${entries.length} photographs — ${entries.filter((e) => e.literal).length} literal, ${entries.filter((e) => !e.literal).length} that travel between industries.\n`
);
