import type { IndustryCopy } from "../lib/types";

/* ── Per-vibe copy — the animal categories ────────────────────────────
 * Each template below reads like a different business, not a different
 * colour on the same paragraph. A champion kennel talks about titles and
 * clearances; a family litter talks about the couch. A hatchery sells by
 * hatch date; a heritage flock sells hatching eggs by the dozen.
 *
 * Anything omitted here falls through to that industry's base copy in
 * src/data/industryCopyExpansion.ts.                                   */

export const VIBE_COPY_EXPANSION: Record<string, Partial<IndustryCopy>> = {
  /* ── Dog Breeders & Kennels ── */
  "dog-breeder-kennel-club": {
    taglines: ["Four generations of the same line, still under one roof.", "Health-tested parents. Papers you can read.", "We kept the dogs, not the pedigree book."],
    services: [
      { name: "Litter Reservation", desc: "Deposit holds your place in the picking order for the next planned litter. Comes off the final price.", price: "$400" },
      { name: "Registry Paperwork", desc: "Registration, pedigree and health clearances organized in a folder and handed to you at pickup.", price: "included" },
      { name: "Temperament Evaluation", desc: "Volhard-style testing at seven weeks with written notes, so the quiet pup goes to the quiet house.", price: "included" },
      { name: "Grow-Out Placement", desc: "Kept to twelve weeks for families who want a slightly more settled dog and an easier first month.", price: "+$250" },
      { name: "Stud Contract", desc: "Proven stud, chilled or fresh, with a written contract and the same clearances we require of ourselves.", price: "by contract" },
      { name: "Owner Mentoring", desc: "Food, training and vet questions answered for the life of the dog, by the person who bred it.", price: "included" },
    ],
    faqs: [
      { q: "Which clearances do the parents carry?", a: "Hips and elbows through OFA, eyes through the breed club, cardiac by echo. Written copies travel with every puppy." },
      { q: "How long is the waitlist?", a: "Typically six to fourteen months depending on the breeding plan. We won't rush a breeding to shorten it." },
      { q: "Do you place outside the state?", a: "Yes, with a flight nanny or a long drive we've approved. No puppy flies in cargo. Ever." },
      { q: "What if I can't keep the dog?", a: "It comes back to us — for its whole life. That's in the contract, not in the fine print." },
    ],
    specials: [
      { title: "Companion Placement", desc: "Limited registrations for pet homes, spay/neuter agreement included, full health folder included." },
      { title: "Litter Deposit", desc: "Reserve on the current litter and follow weekly growth photos until pickup day." },
    ],
    about: (n) => `${n} has bred the same family of dogs since the 1990s, with the titles on the wall and the health clearances in the folder to prove it. We run one or two litters a year, raise them in the house, and match each puppy to a home by temperament rather than by who called first. Every dog we've produced is welcome back at any age — that's the standard we sell.`,
    intro: (n) => `${n} is an established kennel breeding health-tested, titled lines. Small litters, honest evaluations and paperwork that stands up to any question.`,
    captions: ["The founding line, 30 years on", "Health clearances, on paper", "Whelping box, week three", "Temperament testing day", "Pickup morning", "Titles behind every breeding"],
  },
  "dog-breeder-family-litter": {
    taglines: ["Raised in the living room, not a kennel run.", "Two litters a year. Every one underfoot.", "Our dogs sleep where we sleep."],
    services: [
      { name: "Puppy Reservation", desc: "A deposit holds your puppy and comes off the final price. No picking order games.", price: "$250" },
      { name: "Raised Underfoot", desc: "Whelped in the house, handled daily, exposed to kids, floors, vacuums, and the doorbell.", price: "included" },
      { name: "Vet Checked", desc: "First shots, deworming, microchip and a wellness exam before pickup — records go home with you.", price: "included" },
      { name: "Puppy Pack", desc: "Food they were raised on, a litter-scented blanket, and a written two-week schedule that actually works.", price: "$40" },
      { name: "Weekly Updates", desc: "Photos and short videos every week from birth to pickup. You'll know your pup before you hold it.", price: "included" },
      { name: "First-Year Advice", desc: "Text or call us about food, crates, chewing, shedding and vet questions for the first year.", price: "free" },
    ],
    faqs: [
      { q: "Can we visit the puppies?", a: "Absolutely. Visits start around week five and we schedule them so you get real time, not a two-minute peek." },
      { q: "Are the parents on site?", a: "Mama lives in the house with the litter, and you'll meet her. If you want to meet the sire, most of ours are local too." },
      { q: "What do you feed?", a: "A name-brand puppy food, and we send you home with enough to transition slowly. No mystery kibble." },
      { q: "Do you take deposits back?", a: "If something happens to the litter, yes, or we move it to the next one — your choice. Life happens." },
    ],
    specials: [
      { title: "Waitlist Open", desc: "Join for the next home-raised litter. No fee to join the list — deposit comes when the pups are born." },
      { title: "Puppy Pack", desc: "Food, blanket and a two-week routine written for your house. Small thing, huge first week." },
    ],
    about: (n) => `${n} is our family first and a breeder second. We raise one litter a year, usually two, in the house with the kids, the noise and the mess — and it shows in the pups. They're bold, they're handled, and they've already heard a vacuum cleaner a hundred times. Come see the house, meet the mother, and ask us anything.`,
    intro: (n) => `${n} raises a litter or two a year right in the house. Handled daily, vet-checked and matched to families who'll keep in touch.`,
    captions: ["Living room whelping box", "Week one pile", "First visit to the yard", "Kids and puppies", "Blanket going home", "Mama keeping watch"],
  },
  "dog-breeder-show-line": {
    taglines: ["Titled lines. Proven stock. Honest contracts.", "Bred to the standard, raised to the standard.", "Titles are paper. Health is the point."],
    services: [
      { name: "Show Prospect", desc: "Structurally assessed puppies for conformation homes, with the breeding behind them to make it make sense.", price: "by inquiry" },
      { name: "Full Clearance Panel", desc: "Hips, elbows, eyes, cardiac and DNA panel on both sire and dam. Results published, not promised.", price: "included" },
      { name: "Stud Service", desc: "Champion-titled stud available fresh or chilled, contract-first, with prior-progeny records shown.", price: "by contract" },
      { name: "Handler Placement", desc: "Co-ownership and handler arrangements for owner-handlers and professional campaigns.", price: "by contract" },
      { name: "Mentorship", desc: "We help new exhibitors learn the ring, the entries and the grooming — this sport is brutal without help.", price: "included" },
      { name: "Retired Champion Placement", desc: "Finished champions placed as couch dogs in homes that will love them at the end of the road.", price: "by arrangement" },
    ],
    faqs: [
      { q: "Do you sell with breeding rights?", a: "To established programs with a defined plan, yes. Everyone else gets a limited registration and a spay/neuter agreement." },
      { q: "What titles does the line carry?", a: "Conformation championships on both sides, plus working titles in some lines. The pedigree and win records are provided." },
      { q: "Can I meet the dogs?", a: "At shows, at cluster events, or at our place by appointment. Watching them move is the best sales pitch there is." },
      { q: "How are puppies placed?", a: "Structurally evaluated at eight weeks, then placed by show or companion suitability. We'll tell you honestly which one is which." },
    ],
    specials: [
      { title: "Show Prospect List", desc: "Reservations open for conformation-quality puppies from the current breeding plan." },
      { title: "Co-Ownership Program", desc: "Campaign a dog with us — handling, entries and titles spelled out in a written agreement." },
    ],
    about: (n) => `${n} has spent three decades in the ring, and everything we sell has the clearances, titles and prior-progeny records to justify its price. We breed rarely and evaluate brutally, which is why most of what we produce finishes. New exhibitors are welcome — we'd rather mentor you than sell you a dog you can't win with.`,
    intro: (n) => `${n} breeds conformation-titled lines with published health clearances. Show prospects and companion placements, evaluated honestly by structure and temperament.`,
    captions: ["Best of Breed, twice over", "Stacked at eight weeks", "Clearances on the record", "Down and back", "The current campaign", "Champions, asleep on the couch"],
  },

  /* ── Cat Breeders & Catteries ── */
  "cat-breeder-quiet-house": {
    taglines: ["A quiet house makes a confident cat.", "Screened, social, and raised in the middle of everything.", "Health first. Personality always."],
    services: [
      { name: "Kitten Reservation", desc: "Reserve by deposit, then choose by personality once the kittens are old enough to show one.", price: "$250" },
      { name: "Genetic Screening", desc: "HCM, PKD and FeLV/FIV screening on every breeding cat, with negative results shared openly.", price: "included" },
      { name: "Underfoot Socializing", desc: "Handled from day three, raised underfoot with dogs, kids, a vacuum and a doorbell that rings too much.", price: "included" },
      { name: "Spay/Neuter & Recheck", desc: "Altered before placement where age allows, with a vet recheck and full records handed over.", price: "included" },
      { name: "Retired Adult Placement", desc: "Retired queens placed in quiet pet homes — calm, social and already used to being adored.", price: "reduced fee" },
      { name: "Cattery Visit", desc: "Come sit in the room, meet the cats and see exactly where your kitten was raised.", price: "free" },
    ],
    faqs: [
      { q: "Why a closed cattery?", a: "Screening and biosecurity. Strangers walking through can carry in what we spent years keeping out, and the cats can't consent to it." },
      { q: "How old at pickup?", a: "Twelve weeks, vetted and already past the delicate early weeks. Occasionally a touch longer if a kitten needs it." },
      { q: "Do you place adults?", a: "Yes — retired breeders go to quiet pet homes at a reduced fee. They're wonderful, settled cats." },
      { q: "Do you deliver?", a: "We'll meet you halfway or arrange a flight nanny. Ask and we'll find something kinder than a cargo hold." },
    ],
    specials: [
      { title: "Pair Placement", desc: "Taking two from the same litter? The second kitten is reduced — cats do better in pairs." },
      { title: "Retired Queens", desc: "Two settled adults looking for a quiet couch, spayed and fully screened." },
    ],
    about: (n) => `${n} is a closed cattery run out of a quiet house where the cats live in our rooms, not in cages. Our litters are small and we screen every breeding cat before it's ever bred. That means fewer kittens, longer waits and a better shot at a cat that lives a long, easy life. Come sit in the cattery and you'll see it.`,
    intro: (n) => `${n} raises a handful of screened, social cats a year in a quiet home cattery. Small litters, honest health records, and visits welcome.`,
    captions: ["The sun room at nine", "Screened, not guessed", "Kitten room, week four", "Queens at ease", "Twelve weeks, ready", "Adults looking for couches"],
  },
  "cat-breeder-velvet-room": {
    taglines: ["Rare coats, gentle temperaments, by appointment.", "Lamplight, long hair, and healthy lines.", "You'll never simply buy a cat from us. You'll be introduced."],
    services: [
      { name: "Private Cattery Consultation", desc: "One-on-one time in the room with the cats, with honest talk about breed temperament, grooming and cost.", price: "free" },
      { name: "Show-Quality Placement", desc: "Champion-background kittens placed to homes that want beauty with a health guarantee attached.", price: "by inquiry" },
      { name: "Grooming Instruction", desc: "Two hours of hands-on handling, brushing and coat care so a long-haired cat stays a joy, not a chore.", price: "$120" },
      { name: "Genetic & Cardiac Screening", desc: "DNA panel plus echocardiogram on all breeding cats, records shared with every buyer.", price: "included" },
      { name: "Concierge Delivery", desc: "Hand-carried by a flight nanny to select airports, or a private meet within the region.", price: "at cost" },
      { name: "Lifetime Line Access", desc: "Contact the breeder for the life of the cat — coat, diet, behavior, illness. No charge, no limit.", price: "included" },
    ],
    faqs: [
      { q: "Why is the cattery appointment-only?", a: "Because these cats are family. We schedule visits so the room stays quiet, the cats stay relaxed, and you get real time with them." },
      { q: "Are long-haired cats a lot of work?", a: "More than a short coat, less than most people fear. We teach the brush routine and show you exactly what daily care looks like." },
      { q: "What does the health guarantee cover?", a: "Genetic conditions for two years, with screening results of both parents provided up front. It's in writing." },
      { q: "Can you ship?", a: "We prefer to hand-carry or meet you. If the distance demands it, we'll only send a cat with a person, never in cargo." },
    ],
    specials: [
      { title: "Consultation First", desc: "Every placement starts with time in the room. Bring your questions and a lint roller." },
      { title: "Coat Care Session", desc: "Hands-on grooming instruction before you take your kitten home — included with every placement." },
    ],
    about: (n) => `${n} keeps a small, carefully screened cattery with an emphasis on coat, type and temperament. We only breed when the genetic picture is right, we raise kittens in a quiet room with lots of handling, and we'd rather place fewer cats in perfect homes than more cats in uncertain ones. Come by lamplight and meet them.`,
    intro: (n) => `${n} is a private cattery placing a small number of champion-background, health-screened cats a year — by appointment, with grooming instruction included.`,
    captions: ["Long coats under lamplight", "The Velvet Room", "Hand-carried home", "Champion background", "Brushed daily, gladly", "Quiet room, calm cats"],
  },
  "cat-breeder-pedigree-page": {
    taglines: ["Every cat, documented.", "Sire, dam, screening, registration. In that order.", "Records first. Kittens second."],
    services: [
      { name: "Kitten Registration", desc: "Registered kittens from documented lines, paperwork pulled and copied before you collect.", price: "included" },
      { name: "Screening Records", desc: "HCM, PKD, FeLV/FIV and genetic panel results printed for both parents and the cattery history.", price: "included" },
      { name: "Stud Book Access", desc: "Buyers can view the cattery's breeding records — sires, dams, litters, outcomes — before committing.", price: "free" },
      { name: "Pet-Home Placement", desc: "Limited-registration kittens for pet homes, with an alteration agreement and follow-up at six months.", price: "reduced fee" },
      { name: "Cattery Audit", desc: "Independent veterinary audit of the cattery each year, posted with the animal count and results.", price: "included" },
      { name: "Buyer Education", desc: "A written care pack with feeding, enrichment and veterinary schedules specific to the breed.", price: "included" },
    ],
    faqs: [
      { q: "Can I see the registration papers?", a: "Before you pay a deposit, yes. We send pedigree and screening documentation on request, not after the fact." },
      { q: "Are the kittens registered?", a: "Every kitten is registered and transferred into your name. Pet-home kittens are transferred with an alteration agreement." },
      { q: "What screening do you run?", a: "HCM echocardiograms, PKD DNA, FeLV/FIV and a full breed panel. Results are posted annually, not summarised." },
      { q: "Do you allow visits?", a: "By appointment, after a documented screening review — biosecurity for the cats, transparency for you." },
    ],
    specials: [
      { title: "Available List", desc: "Current kittens, ages, registrations and screening records posted as one sheet." },
      { title: "Records on Request", desc: "Ask for the pedigree and screening pack before you place a deposit. We'll send it the same day." },
    ],
    about: (n) => `${n} is a registered cattery built around records. Every breeding cat is screened, every litter is registered, and every year an independent veterinarian audits the cattery — the results go on the website, good or bad. We don't believe a buyer should have to take anything on faith. Read the paperwork, then come meet the cats.`,
    intro: (n) => `${n} keeps a registered, audited cattery with screening records and pedigrees published up front. Registered kittens placed in documented homes.`,
    captions: ["Registration papers", "Sire and dam records", "Annual vet audit", "Kitten litters, documented", "Pet-home placements", "Records before kittens"],
  },

  /* ── Poultry & Chicken Breeders ── */
  "poultry-hatch-day": {
    taglines: ["Chick days, posted every week.", "Hatched Tuesday. Out the door Thursday.", "Reserve now, hatch day fills fast."],
    services: [
      { name: "Day-Old Chicks", desc: "Straight-run or sexed from our own pens, Marek's vaccinated before they leave the building.", price: "$4–$9" },
      { name: "Reserve by Hatch Date", desc: "Pick your hatch date on the calendar and pay a deposit. Your box is packed that morning.", price: "$20 deposit" },
      { name: "Shipped Live", desc: "Overnight shipping in ventilated, heated boxes with a live-arrival guarantee in the lower 48.", price: "at cost" },
      { name: "Started Pullets", desc: "Sixteen-week birds ready to lay soon, local pickup, no brooder required.", price: "$22" },
      { name: "Hatch Calendar", desc: "Posted hatch dates by breed so you know exactly when your birds come off the incubator.", price: "free" },
      { name: "Chick Starter Kit", desc: "Brooder lamp, starter feed, vitamin pack and a one-page checklist. Everything you forget the first time.", price: "$65" },
    ],
    faqs: [
      { q: "How does shipping work?", a: "Chicks ship overnight Monday through Wednesday to avoid weekend sorting. Most boxes arrive before dinner the next day." },
      { q: "What if chicks arrive dead?", a: "Call the same day and we replace or refund. That's the live-arrival guarantee, and we honor it without an argument." },
      { q: "Are they vaccinated?", a: "Marek's vaccinated at the hatchery, and we'll tell you plainly which breeds we recommend vaccinating further." },
      { q: "Can I pick them up?", a: "Yes, and we'd love it — pickup day is the best part of the week. Bring a box and a warm car." },
    ],
    specials: [
      { title: "Chick Day Discount", desc: "Twenty-five chicks or more at once, on any single hatch date." },
      { title: "Starter Kit", desc: "Everything you need for the first three weeks, packed and ready when you pick up your chicks." },
    ],
    about: (n) => `${n} is a working hatchery — incubators running, pens full, hatch dates on the calendar. We sell day-olds from our own breeding stock instead of reselling boxes from a national hatchery, so we can tell you exactly which birds laid the eggs and how the line produces. Come on a hatch day. It's chaos, and it's wonderful.`,
    intro: (n) => `${n} hatches from our own pens every week and posts the dates. Day-old chicks, started pullets and a live-arrival guarantee.`,
    captions: ["Pipping, hour 20", "Fresh out of the incubator", "Chick day traffic", "Heated shipping boxes", "Sixteen-week pullets", "The calendar says Tuesday"],
  },
  "poultry-backyard-flock": {
    taglines: ["Four hens. More eggs than you can eat.", "Start your flock the easy way.", "We'll tell you what actually works in a backyard."],
    services: [
      { name: "Starter Flock of Six", desc: "Six young hens, all the same age, already used to a coop and a person with a feed bucket.", price: "$110" },
      { name: "Coop Sizing Help", desc: "We'll look at your yard, your fence and your shade and tell you honestly how many birds it supports.", price: "free" },
      { name: "Feed & Nutrition Plan", desc: "A simple feeding plan by season, with what to supplement and what to skip entirely.", price: "free" },
      { name: "First-Time Chicken Class", desc: "Two hours on a Saturday: coops, heat, predators, eggs, and everything nobody tells you.", price: "$25" },
      { name: "Predator Check", desc: "We walk your coop line with you and point out every gap a raccoon has already noticed.", price: "$40" },
      { name: "Starter Hatch Eggs", desc: "Fertile eggs from our pens if you'd rather run the incubator yourself. Full instructions included.", price: "$30 / dozen" },
    ],
    faqs: [
      { q: "How many hens should I start with?", a: "Three to six for a family. More than that and you're giving eggs away — unless that's the plan." },
      { q: "Do I need a rooster?", a: "No. Hens lay without one, and most towns don't allow roosters anyway. We'll tell you what your town says." },
      { q: "What about heat and cold?", a: "Shade, ventilation and unfrozen water matter far more than heat lamps. We'll show you the cheap setup that works." },
      { q: "Will they stop laying in winter?", a: "They slow down with the light, not the cold. A little supplemental light in the coop keeps eggs coming through December." },
    ],
    specials: [
      { title: "Starter Flock Bundle", desc: "Six hens, a bag of layer feed and our coop checklist at one price." },
      { title: "Saturday Chicken Class", desc: "Two hours, all the basics, no judgment about the coop you already built." },
    ],
    about: (n) => `${n} started because we answered the same questions over and over at the feed store, so we built a business out of answering them properly. We sell small starter flocks, help you size a coop to your actual yard, and stock the breeds that handle Louisiana heat without drama. If chickens aren't right for your place, we'll tell you that too.`,
    intro: (n) => `${n} helps families start a small backyard flock — healthy hens, honest coop advice and breeds that handle the heat.`,
    captions: ["Six hens, one coop", "First egg day", "Shade matters most", "The layer yard", "Kids and chickens", "Winter light setup"],
  },
  "poultry-heritage-flock": {
    taglines: ["Rare breeds, kept the old way.", "Heritage varieties, breeding records, hatching eggs.", "We keep what the hatcheries dropped."],
    services: [
      { name: "Hatching Eggs", desc: "Fertile eggs from heritage pens, collected within three days and packed for shipping.", price: "$36 / dozen" },
      { name: "Breeding Trios", desc: "One rooster, two hens from the same variety, unrelated and recorded in the breeding book.", price: "$120" },
      { name: "Rare Variety List", desc: "What we keep, how many, and what's available this season. Updated every hatch.", price: "free" },
      { name: "Preservation Partnership", desc: "We work with keepers rebuilding a breed's numbers, sharing eggs and genetics at cost.", price: "by arrangement" },
      { name: "Breed Standards Help", desc: "Show preparation, culling, and honest assessment against the standard for your variety.", price: "$50" },
      { name: "Breeding Records", desc: "Egg production, fertility, vigor and hatch rates logged per pen — you see the performance, not just the bird.", price: "included" },
    ],
    faqs: [
      { q: "What makes a heritage breed?", a: "Standard-bred birds from a breed recognized before the mid-20th century, naturally mating, long-lived and productive for years." },
      { q: "Why do your eggs cost more?", a: "Because the pens are small, the records are real, and a rare variety's fertility rate matters more than volume. The price reflects that." },
      { q: "Which varieties do you keep?", a: "Mostly the ones the commercial hatcheries abandoned. Ask for the current list — it changes with every season." },
      { q: "Can I visit the pens?", a: "Yes, by appointment. Wear boots you don't mind losing to the mud and we'll walk the whole place." },
    ],
    specials: [
      { title: "Preservation Pair", desc: "Unrelated breeding pair from a rare variety, with the performance records for the pen." },
      { title: "Seasonal Egg List", desc: "Hatching eggs by variety, posted with fertility and hatch rates for the previous season." },
    ],
    about: (n) => `${n} keeps heritage and rare poultry on a small farm with a written breeding book — production, fertility, vigor and longevity recorded for every pen. We sell hatching eggs, trios and stock to keepers who care about the standard, and we share genetics with other programs working to keep these varieties alive. The records are open to anyone who asks.`,
    intro: (n) => `${n} preserves heritage and rare poultry varieties with real breeding records. Hatching eggs, breeding trios and stock sold to serious keepers.`,
    captions: ["The rare pen", "Hatching eggs, packed", "Breeding book, current", "Standard-bred birds", "Fertility logged", "Keeping them alive"],
  },

  /* ── Rare & Exotic Animal Breeders ── */
  "rare-breeder-rare-air": {
    taglines: ["Species nobody else keeps. Kept properly.", "Captive-bred. Documented. Not for everyone.", "If you have to ask the price, you're not ready for the animal."],
    services: [
      { name: "Rare Species Placement", desc: "Captive-bred stock placed only to approved keepers, after a husbandry and housing conversation.", price: "by inquiry" },
      { name: "Habitat Engineering", desc: "Temperature, humidity, UV and drainage built to the species — designed, installed and tested.", price: "by quote" },
      { name: "Permit Guidance", desc: "Federal and state licensing walked through with you, including the paperwork we're required to file.", price: "included" },
      { name: "Husbandry Consult", desc: "An hour of direct talk about whether the animal you want fits the life you have.", price: "$75" },
      { name: "Breeding Program Access", desc: "Lines made available to accredited programs, with provenance records attached to every animal.", price: "by contract" },
      { name: "Lifetime Keeper Support", desc: "Direct contact with us for veterinary referrals, emergencies and husbandry questions. Forever.", price: "included" },
    ],
    faqs: [
      { q: "Why can't I just buy online?", a: "Because rare animals die in unprepared homes. Every placement starts with a conversation about housing, licensing and vet access." },
      { q: "What permits are required?", a: "It depends entirely on species and state. We hold our permits, walk you through yours, and copy you on every document." },
      { q: "Do you ship animals?", a: "Captive-bred stock sometimes ships with a licensed transporter. Stress-sensitive species are in-person only, full stop." },
      { q: "What if I'm new to keeping?", a: "Start with a consult. We'll point you at a beginner-appropriate species and a habitat plan before you spend a dollar." },
    ],
    specials: [
      { title: "Husbandry Consult", desc: "One hour, honest answers, and a species list that fits your actual setup." },
      { title: "Habitat Build", desc: "Species-correct enclosure designed and installed, with the heating and lighting dialed in and tested." },
    ],
    about: (n) => `${n} is a licensed facility working with species most people will never see outside a zoo, and a large share of what we produce goes to accredited breeding programs. What stays in private hands goes only to keepers we've vetted, with habitat built to the species and support that lasts for the animal's whole life. We will absolutely talk you out of the wrong animal.`,
    intro: (n) => `${n} keeps, breeds and places rare, captive-bred species under full permit — technical husbandry, documented provenance and approved homes only.`,
    captions: ["Species-correct habitat", "Provenance on every animal", "Permits displayed", "Feeding night", "Rare lines, real records", "Approved keepers only"],
  },
  "rare-breeder-sanctuary-line": {
    taglines: ["Bred for the species, not the market.", "Conservation first. Everything else follows.", "Welfare is the product."],
    services: [
      { name: "Conservation Breeding", desc: "Managed breeding programs built for genetic diversity, in partnership with accredited groups.", price: "by program" },
      { name: "Sanctuary Placement", desc: "Permanent, non-breeding homes for animals that can't be placed or released.", price: "sponsored" },
      { name: "Program Partnership", desc: "We co-manage breeding with other facilities, sharing genetics, records and veterinary protocols.", price: "by arrangement" },
      { name: "Education Visits", desc: "School and community visits where the animals stay the priority and the message is conservation.", price: "free / donation" },
      { name: "Welfare Audit", desc: "Annual independent welfare review of our housing, nutrition and handling, published in full.", price: "included" },
      { name: "Keeper Training", desc: "Hands-on husbandry training for keepers working with rare species for the first time.", price: "$200 / day" },
    ],
    faqs: [
      { q: "Do you sell animals?", a: "Rarely, and never simply for money. Placements go to conservation partners and vetted keepers who meet the housing standard." },
      { q: "Can we visit?", a: "Education visits are scheduled in small groups. The animals' routine comes first and visits never disrupt feeding or rest." },
      { q: "Where does the money go?", a: "Housing, veterinary care, nutrition and the breeding program. Our annual welfare audit and finances are published." },
      { q: "How can we help?", a: "Sponsor an animal, donate supplies, or fund a habitat upgrade. Every sponsorship goes to a specific animal's care." },
    ],
    specials: [
      { title: "Sponsor an Animal", desc: "Cover a month of food, housing and veterinary care for one animal. Your name goes on the enclosure." },
      { title: "Habitat Upgrade Fund", desc: "Help fund the next enclosure expansion — the plans and the costs are published in full." },
    ],
    about: (n) => `${n} exists for the animals, which sounds obvious until you look at how this industry usually works. We run a managed conservation breeding program, take in animals nobody else will house, publish an independent annual welfare audit, and put every sponsorship dollar into a specific animal's care. Come see how they live before you decide whether to help.`,
    intro: (n) => `${n} is a conservation-focused breeding and sanctuary program — managed genetics, permanent homes and published welfare audits.`,
    captions: ["Managed breeding program", "Habitat expansion underway", "Sanctuary residents", "Annual welfare audit", "Education visit day", "Every dollar to their care"],
  },
  "rare-breeder-permit-first": {
    taglines: ["Permits handled before the animal moves.", "Paperwork first. Every time.", "We make compliance the easy part."],
    services: [
      { name: "Placement Process", desc: "A written, step-by-step path from inquiry to pickup: permits, housing review, veterinary sign-off.", price: "documented" },
      { name: "Permit Checklist", desc: "State and federal requirements for the species you're considering, pulled together in one sheet.", price: "free" },
      { name: "Licensing Support", desc: "Help preparing and filing your applications, with our own filings shown as the reference model.", price: "included" },
      { name: "Housing Verification", desc: "A documented review of your enclosure, temperature and security before any animal is placed.", price: "included" },
      { name: "Veterinary Coordination", desc: "We connect you with an exotics vet and hand over the full medical and husbandry history.", price: "included" },
      { name: "Interstate Transport Records", desc: "Health certificates, transport permits and chain-of-custody documentation prepared and filed.", price: "at cost" },
    ],
    faqs: [
      { q: "What's the first step?", a: "Request the checklist. It lists exactly what your state and the federal rules require for the species in question." },
      { q: "Do you place animals without permits?", a: "Never. If the paperwork isn't complete on both sides, the animal doesn't move, no matter how good the home is." },
      { q: "Can you help with existing violations?", a: "We're not attorneys, but we'll help you organize and understand the requirements and get current." },
      { q: "How long does placement take?", a: "Often six to ten weeks, almost entirely paperwork and housing verification. We don't shorten it, and we won't be asked to." },
    ],
    specials: [
      { title: "Permit Checklist", desc: "Species-specific requirements for your state, in one printable sheet, free on request." },
      { title: "Placement Walkthrough", desc: "A guided, documented path from deposit to pickup with every requirement listed in advance." },
    ],
    about: (n) => `${n} runs the most documented placement process we know of: permits checked, housing verified, veterinary history transferred, transport logged. It isn't glamorous and it takes longer than a phone sale, but every animal that leaves here is legal, healthy and housed correctly — and you can prove it to anyone who asks.`,
    intro: (n) => `${n} places rare and exotic animals with the permits, housing verification and records finished before the animal moves.`,
    captions: ["Permits, filed", "Housing verification", "Vet history transferred", "Transport documented", "Compliance first", "Paperwork before pickup"],
  },

  /* ── Animal Rescue & Shelter ── */
  "rescue-second-chance": {
    taglines: ["Somebody's someday is waiting in a kennel right now.", "Adopt. Foster. Or just come walk a dog.", "Every animal here has a name, not a number."],
    services: [
      { name: "Adoption", desc: "Meet, match, and take home a vaccinated, altered, microchipped companion — same day if it's a fit.", price: "$75–$150" },
      { name: "Foster Program", desc: "We supply food, crate, vet care and supplies. You supply a bed and a few weeks.", price: "free" },
      { name: "Low-Cost Spay/Neuter", desc: "Monthly clinic open to the public, plus vaccine and microchip packages.", price: "from $45" },
      { name: "Community Cat Help", desc: "Trap-neuter-return support, traps to lend, and food for neighborhood colonies.", price: "free" },
      { name: "Pet Food Pantry", desc: "Free food and supplies for families in a hard stretch. No forms, no judgment, no questions.", price: "free" },
      { name: "Rehoming Support", desc: "Thinking about surrendering? Call first — we may be able to keep the animal in its home.", price: "free" },
    ],
    faqs: [
      { q: "What does the adoption fee include?", a: "Spay or neuter, all age-appropriate vaccines, microchip, deworming and a health check. It costs us more than we charge." },
      { q: "Can I meet before adopting?", a: "Always. Walk-ins during adoption hours, or book a private meet with a specific animal and a counselor." },
      { q: "Do you have puppies or kittens?", a: "Sometimes, but they go fast. Adults stay longer, need homes more, and are usually already house-trained. Ask about them." },
      { q: "How do I volunteer?", a: "Come to a Saturday orientation. Dog walkers, kennel cleaners, bottle feeders and transporters — all of it helps." },
    ],
    specials: [
      { title: "Empty the Shelter", desc: "Adult adoption fees reduced across the board until every kennel is empty. Twice a year." },
      { title: "Sponsor a Kennel", desc: "Cover one animal's food and vet care for a month. Your name goes on the door until they're adopted." },
    ],
    about: (n) => `${n} takes animals nobody else has room for — the seniors, the heartworm-positive, the ones with a bite history and a story. We run a foster network instead of long-term kennels, a low-cost clinic that keeps community animals healthy, and a food pantry that has kept more pets in their homes than any adoption event we've ever run.`,
    intro: (n) => `${n} is a volunteer rescue finding homes for animals that ran out of options. Adoption, fostering, a low-cost clinic and a pet-food pantry.`,
    captions: ["Adopted — on the way home", "Foster room, day one", "First walk outside", "Clinic Saturday", "Empty the shelter", "Somebody's someday"],
  },
  "rescue-open-gate": {
    taglines: ["There's a dog here who'd like to meet you.", "Come walk one on Saturday. That's the whole ask.", "A community that shows up for its animals."],
    services: [
      { name: "Adoption", desc: "Come in, spend time, and take home a friend. Counselors help you pick the right fit, not the fastest one.", price: "fee applies" },
      { name: "Volunteer Shifts", desc: "Dog walking, cat socializing, laundry, transport, or front desk. Two hours a week changes everything.", price: "free" },
      { name: "Supply Donations", desc: "Food, towels, blankets, crates and cleaning supplies — drop them any day we're open.", price: "donation" },
      { name: "Community Clinic", desc: "Vaccine and microchip days open to the whole parish, no appointment needed.", price: "low-cost" },
      { name: "Senior-to-Senior Program", desc: "Older animals placed with older adopters, fees waived and vet care sponsored.", price: "fees waived" },
      { name: "Kids' Reading Hour", desc: "Kids read to shy cats on Sunday afternoons. It helps the cats and the kids, in that order.", price: "free" },
    ],
    faqs: [
      { q: "What are your hours?", a: "Open six days a week, with evening hours on Tuesday and Thursday so people can come after work." },
      { q: "Can I volunteer without experience?", a: "Yes. Orientation is a Saturday morning and it's mostly about how to read a nervous dog properly." },
      { q: "Do you take owner surrenders?", a: "When we have space, and after a conversation. If we can help you keep your pet instead, we will." },
      { q: "Are donations tax-deductible?", a: "We're a registered nonprofit and we'll send a receipt for anything you give, cash or supplies." },
    ],
    specials: [
      { title: "Senior-to-Senior", desc: "Adoption fees waived for adopters 65 and up taking home an animal 7 and up. Vet care sponsored for a year." },
      { title: "Saturday Walk Hour", desc: "Come walk a dog, no application, no commitment. Bring closed-toe shoes." },
    ],
    about: (n) => `${n} runs on volunteers and neighbors who show up — walking dogs on Saturdays, reading to shy cats on Sundays, folding laundry nobody wants to touch. Animals come in from the street, from shelters that ran out of room and from owners who did everything right and still needed help. Our doors stay open because people keep them open.`,
    intro: (n) => `${n} is a community shelter run by volunteers, finding homes, feeding pets and running a clinic for anyone who needs one.`,
    captions: ["Saturday walk hour", "Reading to shy cats", "Volunteer orientation", "Supply drop day", "Senior-to-senior adoption", "Open six days a week"],
  },
  "rescue-foster-line": {
    taglines: ["We can't save them without a spare room.", "Foster a bed. Save a life. Repeat.", "Urgent list updated nightly."],
    services: [
      { name: "Foster Application", desc: "One form, one short orientation, and you're on the list for the next animal that needs a room.", price: "free" },
      { name: "Supplies & Vet Care", desc: "Food, crates, medication and every vet visit covered — foster homes never pay out of pocket.", price: "covered" },
      { name: "Transport Network", desc: "Drivers move animals from overcrowded shelters to foster homes across the region, weekly.", price: "free" },
      { name: "Urgent Intake List", desc: "A running list of animals needing placement within 48 hours, posted publicly every night.", price: "free" },
      { name: "Adoption Events", desc: "Foster families bring their animals to weekend events where they meet adopters directly.", price: "free" },
      { name: "Bottle-Baby Program", desc: "Round-the-clock kitten and puppy feeding protocols, supplies and vet support — training provided.", price: "free" },
    ],
    faqs: [
      { q: "How long is a foster stay?", a: "Anywhere from two weeks to three months depending on the animal. We work around your schedule and travel." },
      { q: "What if the animal gets sick?", a: "We cover the vet, no questions. Fosters never pay for medical care, including emergencies." },
      { q: "Can I foster if I have pets?", a: "Usually yes, with proper separation and a slow introduction. We'll be honest about which animals fit your house." },
      { q: "What if I fall in love?", a: "Then you've foster-failed, which is our favorite outcome. Fosters get first priority on adoption." },
    ],
    specials: [
      { title: "Foster to Adopt", desc: "Take an animal home as a foster and decide later. First priority if you choose to adopt." },
      { title: "Transport Slots Open", desc: "Drivers needed for the weekend run. A few hours in the car moves a dozen animals out of a full shelter." },
    ],
    about: (n) => `${n} doesn't have a building worth bragging about — we have foster homes. When a shelter fills up, our phone rings and volunteers open their spare rooms. Every animal we pull goes straight into a house, gets healthy, and gets adopted from a couch instead of a kennel. It's harder to run and better for the animals.`,
    intro: (n) => `${n} is a foster-based rescue. Spare rooms, covered vet care and a transport network moving animals out of full shelters.`,
    captions: ["Foster room, week one", "Transport Sunday", "Urgent list, tonight", "Bottle-baby feeding", "Adoption event", "Foster-fail (best kind)"],
  },

  /* ── Livestock & Ranch ── */
  "ranch-open-range": {
    taglines: ["Raised on grass, sold on the scale.", "Good cattle. Honest weights. Straight answers.", "Three generations on this ground."],
    services: [
      { name: "Replacement Heifers", desc: "Bred and open heifers out of cows that calve easy and raise a calf every year on grass.", price: "by the head" },
      { name: "Yearling Steers", desc: "Uniform groups, full vaccination program, weighed on certified scales the morning you load.", price: "by the head" },
      { name: "Hay & Baling", desc: "Round and square bales out of the field, and custom baling for your own cutting.", price: "per bale" },
      { name: "Hauling", desc: "Local and regional cattle hauling in our own inspected trailer, loaded quiet and unhurried.", price: "per mile" },
      { name: "Custom Grazing", desc: "Run your cows on our grass or ours on yours, with stocking rates we'll actually stand behind.", price: "per head / month" },
      { name: "Herd Consulting", desc: "Preg-check scheduling, bull selection and culling decisions based on your actual records.", price: "free" },
    ],
    faqs: [
      { q: "Are the cattle vaccinated?", a: "Full program, with records. Anything we wouldn't keep as a replacement female doesn't get sold as one." },
      { q: "Can I look before I buy?", a: "Come out. Walk the pens, pull up the records and look at the cows. Nobody buys cattle off a website. Ours just tells you where to turn in." },
      { q: "Do you deliver?", a: "Yes, and the freight is quoted by mile before you commit. No surprise charges at loading." },
      { q: "Do you buy cattle?", a: "We buy and trade. Send weights, pictures and vaccination history and you'll get a straight number back." },
    ],
    specials: [
      { title: "Bred Heifer Offering", desc: "Vet-checked, fetal-aged and selling by the head or in load lots. Records available on the day." },
      { title: "Hay by the Load", desc: "Out of the field and stored dry. Hauling quoted separately or included within the parish." },
    ],
    about: (n) => `${n} runs cows on the same ground the family has worked for three generations — grass-fed, low-stress handled and bred to handle Gulf humidity without falling apart. We sell replacement females, yearlings, hay and grazing, and we haul for neighbors who'd rather not. Come see the herd. That's the only sales pitch that matters.`,
    intro: (n) => `${n} raises and sells cattle, hay and replacement stock on family ground. Grass-fed, vet-checked and honest on the scale.`,
    captions: ["Herds at first light", "Certified scales", "Grass, not grain", "Working pens", "First cutting", "Three generations here"],
  },
  "ranch-head-count": {
    taglines: ["Counts, weights, prices. No fluff.", "Load lots and honest tickets.", "The sale list posts every Thursday."],
    services: [
      { name: "Weekly Sale", desc: "Cattle and calves sold by the load lot every week, in the ring and online simultaneously.", price: "commission" },
      { name: "Consignments", desc: "Bring your cattle Thursday, sell Friday. Commission is posted, not negotiated per pen.", price: "3% commission" },
      { name: "Order Buying", desc: "We buy to your spec — weight, class, frame and health — and ship when it's right.", price: "per head" },
      { name: "Certified Weighing", desc: "Certified scales, printed tickets and full lot records on every animal that walks in.", price: "included" },
      { name: "Hauling & Yardage", desc: "Regional hauling and yardage quoted up front by the mile and the day.", price: "per mile" },
      { name: "Buyer Registration", desc: "Get a buyer number, bid in the ring or online, settle same-day with no surprises.", price: "free" },
    ],
    faqs: [
      { q: "When is the sale?", a: "Cattle sell every Friday at noon, with the list posted Thursday afternoon. Online bidding opens the night before." },
      { q: "What's the commission?", a: "Posted flat, by class. No hidden yardage surprises, no adding charges after the fact. Ask and we'll send the sheet." },
      { q: "Can I bid online?", a: "Yes — register for a buyer number and bid live from the app. Settlement works the same as being in the seats." },
      { q: "Do you sell anything besides cattle?", a: "Equipment consignment runs quarterly, and goat and sheep sales run monthly on posted dates." },
    ],
    specials: [
      { title: "Friday Feeder Sale", desc: "Feeder cattle and calves by the load. List posted Thursday, online bidding from Thursday night." },
      { title: "Equipment Consignment", desc: "Quarterly equipment auction. Consignments accepted up to two weeks ahead with posted fees." },
    ],
    about: (n) => `${n} is a working sale barn. Cattle in on Thursday, sold on Friday, settled the same day — on certified scales with printed tickets and a posted commission sheet. We're not the biggest barn in the state and we're not trying to be. We're the one where the number on the ticket is the number you get paid.`,
    intro: (n) => `${n} is a working sale barn with weekly cattle sales, order buying and certified weighing. Posted commissions, printed tickets, no surprises.`,
    captions: ["Sale day in the ring", "Certified weigh ticket", "Load lot on the ramp", "Gate and scale", "Online bidding open", "Settled same day"],
  },
  "ranch-sale-barn": {
    taglines: ["Sale day. Bring a truck and a number.", "Every lot numbered, every animal weighed.", "The ring's louder than the website."],
    services: [
      { name: "Live & Online Auction", desc: "Bid from the seats or from your kitchen, at the same time, on the same lot numbers.", price: "buyer number" },
      { name: "Consignments", desc: "Cattle, equipment and poultry lots accepted on posted cut-off dates with fees listed up front.", price: "posted fees" },
      { name: "Sale Calendar", desc: "Every sale date, class and cut-off posted months ahead so you can plan your haul.", price: "free" },
      { name: "Ring & Bidding Tutorial", desc: "Never bought at auction? We'll show you the bidding, the fees and the settlement before you raise a hand.", price: "free" },
      { name: "Hauling & Yardage", desc: "Hauling quoted by mile, yardage by the day, and both written on the ticket before the sale.", price: "per mile / day" },
      { name: "Settlement Desk", desc: "Same-day settlement, printed tickets, and direct deposit on request. No waiting a week on a check.", price: "included" },
    ],
    faqs: [
      { q: "How do I get a buyer number?", a: "Register at the desk or online. Bring a photo ID and a bank reference for anything over the posted threshold." },
      { q: "Do you charge buyers a fee?", a: "A posted buyer's premium on some classes, always listed in the catalog and announced before the lot opens. No mystery charges." },
      { q: "Can I see the list before the sale?", a: "The catalog posts the night before with lot numbers, classes and weights received to that point." },
      { q: "What if I can't make the sale?", a: "Bid online, or leave an absentee bid with the desk. We'll call you if the bidding reaches your number." },
    ],
    specials: [
      { title: "Annual Bred Heifer Sale", desc: "Two hundred bred heifers, vet-checked and cataloged, selling in numbered lots with online bidding open." },
      { title: "Equipment Consignment Day", desc: "Quarterly equipment auction. Consignments accepted with a posted fee schedule, no hidden commissions." },
    ],
    about: (n) => `${n} runs loud Friday sales with numbered lots, certified scales and same-day settlement, and we'll teach a first-time buyer how the ring works before they ever raise a hand. Big barn energy, small-town books: every fee is posted and every ticket is printed.`,
    intro: (n) => `${n} is a sale barn with live and online bidding, posted fees and same-day settlement. Come for the sale, stay for the food.`,
    captions: ["Sale day, full seats", "Lot 47 on the block", "Online bidding live", "Certified scale house", "Settlement desk", "Catalog posted Thursday"],
  },
};
