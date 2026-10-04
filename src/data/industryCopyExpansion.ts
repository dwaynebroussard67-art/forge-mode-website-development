import type { IndustryCopy } from "../lib/types";

/* ── Industry copy — expansion categories ─────────────────────────────
 * The content engine (src/lib/contentEngine.ts) fills any theme from its
 * industry's base copy. These are the categories the catalog had never
 * touched: breeders, catteries, poultry, rare/exotic stock, rescue and
 * ranch life. Every one is a real local business type that buys a
 * website, and each reads nothing like the pet-grooming base it used to
 * be lumped in with.
 *
 * Per-template overrides live beside this file in vibeCopyExpansion.ts.
 * A template with no override inherits the copy here verbatim.          */

export const INDUSTRY_COPY_EXPANSION: Record<string, IndustryCopy> = {
  /* ── Dog Breeders & Kennels ─────────────────────────────────────── */
  "Dog Breeders & Kennels": {
    taglines: [
      "Health-tested lines. Honest answers. Puppies raised underfoot.",
      "We raise the dog we'd want to keep.",
      "Sound temperaments, clear pedigrees, no guesswork.",
    ],
    services: [
      { name: "Puppy Reservation", desc: "Reserve a spot on the current or upcoming litter with a deposit that comes off the final price.", price: "$300 deposit" },
      { name: "Health Testing", desc: "Hips, elbows, eyes and cardiac clearances on both parents — paperwork handed over with the pup.", price: "included" },
      { name: "Puppy Culture Raising", desc: "Early neurological stimulation, crate games, sound desensitizing and potty routines started before eight weeks.", price: "included" },
      { name: "Temperament Matching", desc: "We match the pup to your house, your kids and your schedule — not to whoever calls first.", price: "included" },
      { name: "Stud Service", desc: "Proven stud with frozen and fresh options, contract and paperwork handled up front.", price: "by contract" },
      { name: "Lifetime Breeder Support", desc: "Call us at two weeks or ten years. Questions about food, training or vet care come with the dog.", price: "included" },
    ],
    faqs: [
      { q: "How does the waitlist work?", a: "A deposit holds your place in line for the next litter. You pick your puppy by order of deposit, and the deposit comes off the final price." },
      { q: "Can I visit before pickup?", a: "Yes — scheduled visits from week five, and we send weekly photos and video updates until then. You'll know your puppy before you ever carry it home." },
      { q: "What health testing do the parents have?", a: "Both parents are cleared for hips, elbows, eyes and cardiac through the breed's recommended registries. Copies go home with the puppy." },
      { q: "Do you sell breeding rights?", a: "Only to approved programs with a written contract. Companion homes get a spay/neuter agreement, which is most of our litters." },
    ],
    specials: [
      { title: "Litter Deposit", desc: "Reserve your place on the current litter. Deposit applies to the final price and is transferable to the next litter." },
      { title: "Puppy Starter Kit", desc: "Food the pup was raised on, a blanket that smells like the litter, and a written schedule for the first two weeks." },
    ],
    about: (n) => `${n} is a small program, not a production line — one or two litters a year, raised in the house with the family underfoot. Every placement is matched by temperament and followed up for life, and every parent is health-tested before a breeding is ever planned. We'd rather talk you out of the wrong puppy than sell you the wrong dog.`,
    intro: (n) => `${n} raises health-tested puppies in the house, matched to the home that actually fits them. Clear pedigrees, honest answers and support that doesn't end at pickup.`,
    team: [
      { name: "The Breeder", role: "Program Owner & Placement" },
      { name: "Kennel Help", role: "Whelping & Puppy Care" },
      { name: "Vet Partner", role: "Health Testing & Clearances" },
    ],
    news: [
      { title: "Next litter: reservations open", excerpt: "Deposits are being taken for the upcoming litter. Reach out for the pedigree and health paperwork before you commit." },
      { title: "New temperament notes posted", excerpt: "Updated puppy evaluations are in — ask for the notes on the pup you've got your eye on." },
    ],
    captions: ["Both parents, health-tested", "Whelping box, week two", "First time outside", "Stacked and stacked up", "Pickup day", "Home-raised, underfoot"],
  },

  /* ── Cat Breeders & Catteries ───────────────────────────────────── */
  "Cat Breeders & Catteries": {
    taglines: [
      "Quiet, healthy, home-raised cats.",
      "Tested lines. Calm kittens. A house you're welcome in.",
      "Bred for health first, looks second.",
    ],
    services: [
      { name: "Kitten Reservation", desc: "Reserve by deposit, choose by personality, take home at twelve weeks with full records.", price: "$250 deposit" },
      { name: "Genetic Screening", desc: "HCM, PKD and FeLV/FIV screening on the cattery — negative results on paper for both parents.", price: "included" },
      { name: "Socialization Program", desc: "Handled daily from day three, raised underfoot with dogs, kids and vacuum cleaners.", price: "included" },
      { name: "Retired Adult Placement", desc: "Retired queens and studs placed in pet homes at a reduced fee. Wonderful cats, lower energy.", price: "by arrangement" },
      { name: "Stud Service", desc: "Approved stud with genetic paperwork, contract and live-breeding or shipped options.", price: "by contract" },
      { name: "Cattery Visit", desc: "Come meet the cats before you commit. By appointment, shoes off at the door.", price: "free" },
    ],
    faqs: [
      { q: "Are your cats tested for HCM?", a: "Yes — every breeding cat is genetically screened and echocardiogram-checked on the breed's recommended schedule. Results are shared with buyers." },
      { q: "Kitten or retired adult?", a: "Kittens go home at twelve weeks, fully vetted and litter-trained. Retired adults are calmer, already social, and placed at a lower fee." },
      { q: "Do you ship?", a: "We prefer in-person pickup or a flight nanny over a cargo hold. Ask and we'll work out what's kindest for the cat." },
      { q: "Can I visit the cattery?", a: "By appointment, yes. We keep the cattery closed to walk-in traffic for the cats' health, but our door opens for serious buyers." },
    ],
    specials: [
      { title: "Pair Discount", desc: "Taking two kittens from the same litter? The second is reduced — cats do better in pairs." },
      { title: "Retired Adult Program", desc: "Spayed, vaccinated and vet-checked adults looking for a quiet couch of their own." },
    ],
    about: (n) => `${n} is a closed cattery run out of a quiet house, where the cats live in the rooms we do. Litters are small and planned years apart, breeding cats are screened before they're ever bred, and buyers are welcome to visit the cats that produced their kitten. Health first, temperament second, and appearance a very close third.`,
    intro: (n) => `${n} raises screened, social cats in a quiet home cattery. Small litters, honest health records and kittens raised in the middle of the family.`,
    team: [
      { name: "The Cattery Owner", role: "Breeder & Genetics" },
      { name: "Kitten Room", role: "Socialization & Care" },
      { name: "Vet Partner", role: "Screening & Wellness" },
    ],
    news: [
      { title: "Kitten season has started", excerpt: "The current litter is socializing and taking reservations. Full screening paperwork available on request." },
      { title: "Two retired adults looking for couches", excerpt: "Both spayed, vaccinated and mellow. Ideal for a quiet home that wants company without chaos." },
    ],
    captions: ["Queens in the sun room", "Twelve weeks, ready to go", "Screened, not guessed", "Kittens underfoot daily", "Napping where the light is", "Home-raised, calm lines"],
  },

  /* ── Poultry & Chicken Breeders ─────────────────────────────────── */
  "Poultry & Chicken Breeders": {
    taglines: [
      "Hatched here. Healthy from day one.",
      "Heritage breeds, honest eggs, no hatchery middleman.",
      "Chick days, laying hens and stock you can trust.",
    ],
    services: [
      { name: "Day-Old Chicks", desc: "Straight-run or sexed chicks from our own breeding pens, vaccinated and shipped warm.", price: "$4–$9 each" },
      { name: "Started Pullets", desc: "Fourteen-to-eighteen-week pullets ready to lay within weeks. No brooder, no guesswork.", price: "$22 each" },
      { name: "Hatching Eggs", desc: "Fertile eggs from proven pens, collected within three days and packed for shipping.", price: "$30 / dozen" },
      { name: "Breeding Pairs & Trios", desc: "Show- and flock-quality pairs and trios for people starting their own line.", price: "by pair" },
      { name: "Custom Hatch", desc: "Bring your own eggs or order a custom hatch date — incubator space books fast in spring.", price: "$1.50 / egg" },
      { name: "Flock Consulting", desc: "Coop sizing, feed plans, predator control and a realistic laying schedule for your land.", price: "free consult" },
    ],
    faqs: [
      { q: "Are the chicks vaccinated?", a: "Chicks are Marek's vaccinated at the hatchery before they leave us. Paperwork rides in the box with them." },
      { q: "Do you ship live birds?", a: "Chicks ship overnight in a heated box with a live-arrival guarantee. Started birds are local pickup only — they don't travel as well." },
      { q: "When do hens start laying?", a: "Pullets start between eighteen and twenty-four weeks depending on breed. Our started birds are already close when they leave." },
      { q: "Can I hatch my own?", a: "Yes — fertile eggs ship, and if you'd rather we run the incubator, custom hatches are booked by hatch date in the spring." },
    ],
    specials: [
      { title: "Spring Chick Days", desc: "Reserve chicks by hatch date — the popular breeds are gone by March." },
      { title: "Flock Starter Bundle", desc: "Six pullets, a bag of starter feed and our coop checklist in one price." },
    ],
    about: (n) => `${n} has been hatching on this land for years, and every bird we sell comes out of our own pens. We keep heritage breeds that lay hard, thrive in the heat and taste like something, and we'd sooner tell you a breed won't fit your yard than sell you birds that suffer through the summer. Bring your questions, and bring the kids.`,
    intro: (n) => `${n} hatches heritage-breed chicks, raises started pullets and sells hatching eggs from proven pens. Healthy birds, honest advice and a real person answering the phone.`,
    team: [
      { name: "The Hatchery Owner", role: "Breeding & Incubation" },
      { name: "Flock Hand", role: "Pens & Brooders" },
      { name: "Feed Advisor", role: "Nutrition & Flock Planning" },
    ],
    news: [
      { title: "Hatch dates posted for spring", excerpt: "The incubation schedule is up. Reserve early — the dual-purpose breeds sell out first every year." },
      { title: "Started pullets available now", excerpt: "Eighteen-week birds ready to lay within weeks. Limited count, local pickup." },
    ],
    captions: ["Chicks under the lamp", "Heritage breed pens", "Fresh from the incubator", "Eggs, collected daily", "Started pullets, ready soon", "Flock check at sunrise"],
  },

  /* ── Rare & Exotic Animal Breeders ──────────────────────────────── */
  "Rare & Exotic Animal Breeders": {
    taglines: [
      "Rare lines. Real documentation. Responsible placement.",
      "We keep what nobody else will.",
      "Permitted, tested and by appointment only.",
    ],
    services: [
      { name: "Rare Breed Placement", desc: "Responsibly sourced and captive-bred stock placed to approved, prepared homes only.", price: "by inquiry" },
      { name: "Species Consultation", desc: "Habitat, husbandry, licensing and long-term care — we talk you out of the wrong animal for free.", price: "free" },
      { name: "Permit & Paperwork Support", desc: "Federal and state permitting guidance for species that require it, with records handed over.", price: "included" },
      { name: "Breeding Program Partnership", desc: "Cooperative breeding with accredited programs working to protect a species' genetic diversity.", price: "by contract" },
      { name: "Habitat Build", desc: "Enclosure design and build for the species you keep — heat, humidity, UV and drainage done correctly.", price: "by quote" },
      { name: "Boarding & Vet Coordination", desc: "Short-term boarding for existing clients with a licensed exotics veterinarian on call.", price: "per night" },
    ],
    faqs: [
      { q: "Do you sell to anyone?", a: "No. Every placement starts with a conversation about housing, licensing and long-term vet care. If the setup isn't right, we don't place the animal." },
      { q: "Is everything legal and permitted?", a: "Every species we keep is held under the required federal and state permits, and copies travel with the animal. We won't touch anything a buyer can't legally keep." },
      { q: "Do you ship?", a: "Some species can ship through licensed animal transport. Others are in-person pickup only, precisely because handling stress is the biggest risk." },
      { q: "Can I visit?", a: "By appointment and by approval. This is a working facility, not a petting zoo, and the animals' welfare sets the rules." },
    ],
    specials: [
      { title: "Approved-Home Program", desc: "Complete a husbandry consultation and an enclosure review to join the placement list for rare stock." },
      { title: "Habitat Build Package", desc: "Enclosure, heating and lighting designed for your species and your house, built and installed." },
    ],
    about: (n) => `${n} keeps and breeds species that most people never see in person — and does it under the paperwork, licensing and veterinary care that rare animals require. A large share of what we produce goes into accredited breeding programs rather than private homes. What stays local goes only to keepers we've vetted, with habitat and husbandry support that lasts as long as the animal does.`,
    intro: (n) => `${n} is a permitted rare-animal program — captive-bred stock, complete documentation and placements made only to prepared, approved homes.`,
    team: [
      { name: "The Owner", role: "Permitted Keeper & Breeder" },
      { name: "Husbandry Lead", role: "Habitat & Nutrition" },
      { name: "Exotics Vet", role: "Health Program" },
    ],
    news: [
      { title: "Permit renewals complete", excerpt: "All federal and state permits are renewed and current. Documentation is available to approved buyers on request." },
      { title: "Two placements available", excerpt: "Captive-bred, fully documented and looking for approved keepers. Inquiries start with a husbandry conversation." },
    ],
    captions: ["Captive-bred, documented", "Habitat, built to species", "Permits displayed", "Morning welfare check", "Rare lines, long-term care", "Approved homes only"],
  },

  /* ── Animal Rescue & Shelter ────────────────────────────────────── */
  "Animal Rescue & Shelter": {
    taglines: [
      "Second chances, one animal at a time.",
      "Every animal here is someone's someday.",
      "Foster a bed. Change a life.",
    ],
    services: [
      { name: "Adoption", desc: "Meet the animals, match with a counselor and take home a vaccinated, spayed-or-neutered, microchipped companion.", price: "fee applies" },
      { name: "Foster Program", desc: "We provide food, vet care and supplies. You provide the couch and the belly rubs.", price: "free" },
      { name: "Spay & Neuter Clinic", desc: "Low-cost spay/neuter and vaccines open to the community, by appointment.", price: "low-cost" },
      { name: "Community Cat Program", desc: "Trap-neuter-return support, cat food, and colony management help for neighborhood cats.", price: "free" },
      { name: "Pet Food Pantry", desc: "Free food and supplies for families going through a hard stretch — keeping pets in homes where they belong.", price: "free" },
      { name: "Surrender Support", desc: "Before you surrender: call us. We may be able to help with food, vet bills or rehoming directly.", price: "free" },
    ],
    faqs: [
      { q: "What does the adoption fee cover?", a: "Spay or neuter, all age-appropriate vaccines, microchip, deworming and a health check. It costs us more than the fee — the rest is donated." },
      { q: "Can I meet an animal first?", a: "Always. Adoption hours run six days a week, or book a private meet with a specific animal and a counselor." },
      { q: "How do I become a foster?", a: "Fill out the foster form and attend one short orientation. We supply everything; you supply the space and the patience." },
      { q: "I found a litter of kittens — what now?", a: "Call the shelter line before moving them if you can. We'll walk you through whether mama is coming back and what to do next." },
    ],
    specials: [
      { title: "Empty the Shelter Weekend", desc: "Reduced adoption fees on every adult animal, twice a year, until every kennel is empty." },
      { title: "Sponsor a Kennel", desc: "Cover one animal's full vet care and food for a month. Your name goes on the door." },
    ],
    about: (n) => `${n} is a volunteer-powered rescue. Animals come in from the street, from overwhelmed owners and from shelters that ran out of room, and they leave through the front door with a family. We run a foster network instead of long-term kennels, a low-cost clinic for the community, and a food pantry for the people who'd rather eat rice than give up their dog.`,
    intro: (n) => `${n} saves animals and keeps them out of shelters — through adoption, a foster network, low-cost vet care and a pet-food pantry that helps families stay together.`,
    team: [
      { name: "Shelter Director", role: "Operations" },
      { name: "Vet Technician", role: "Clinic & Intake" },
      { name: "Foster Coordinator", role: "Foster Network" },
    ],
    news: [
      { title: "Foster homes urgently needed", excerpt: "A large intake is arriving this week. If you have a spare room and a few weeks, we'll cover everything else." },
      { title: "Low-cost clinic dates announced", excerpt: "Walk-in spay/neuter and vaccine slots are open. Appointment lines open Monday morning." },
    ],
    captions: ["Adopted — finally home", "First day out of the kennel", "Foster room, week one", "Clinic morning", "Volunteers at work", "Every one of them somebody's someday"],
  },

  /* ── Livestock & Ranch ─────────────────────────────────────────── */
  "Livestock & Ranch": {
    taglines: [
      "Good grass. Good stock. Straight dealing.",
      "Raised on this land, sold with a handshake.",
      "Cattle, hay and honest weight tickets.",
    ],
    services: [
      { name: "Replacement Heifers", desc: "Sound, bred and open heifers out of proven cows — raised on grass, not pushed on grain.", price: "by the head" },
      { name: "Yearling Steers", desc: "Uniform groups, current vaccinations and weight tickets on the day you load.", price: "by the head" },
      { name: "Hay & Pasture", desc: "Round and square bales out of the field, custom baling, and pasture lease arrangements.", price: "per bale" },
      { name: "Cattle Hauling", desc: "Local and regional hauling with a clean, inspected trailer and no shortcuts on loading.", price: "per mile" },
      { name: "Bull Service", desc: "Registered herd bull with the EPDs and papers to show for it.", price: "by contract" },
      { name: "Custom Grazing", desc: "We run your cows on our grass or ours on yours. Flexible leases, audited stocking rates.", price: "per head / month" },
    ],
    faqs: [
      { q: "Do you sell at the barn or off the trailer?", a: "Both. We sell load-lot off the trailer here and run groups through the sale barn on posted dates. Come look at what you're buying." },
      { q: "Are the cattle vaccinated?", a: "Full vaccination and deworming program, with records. Anything we wouldn't put in our own herd doesn't get sold as a replacement female." },
      { q: "Can you deliver?", a: "Yes — we haul locally and regionally with our own trailer. Freight is quoted by mile, and we'll tell you what the haul will cost before you commit." },
      { q: "Do you buy cattle?", a: "We buy and we trade. Send pictures, weights and vaccination history and we'll give you a straight number." },
    ],
    specials: [
      { title: "Bred Heifer Sale", desc: "A hundred head of bred heifers, vet-checked and fetal-aged, selling on a posted date at the barn." },
      { title: "Hay by the Load", desc: "Fresh-cut round bales out of the field. Hauling quoted separately or free within the parish." },
    ],
    about: (n) => `${n} runs cattle on the same ground the family has worked for decades — grass-fed, low-stress handling and a herd built for Louisiana heat and humidity. We sell replacement females, yearlings and hay, haul for neighbors, and give an honest weight ticket every time. Bring your truck and your questions.`,
    intro: (n) => `${n} raises and sells cattle, hay and replacement stock out of this parish. Grass-fed, vet-checked and sold with an honest ticket and a straight answer.`,
    team: [
      { name: "The Rancher", role: "Owner & Herd Manager" },
      { name: "Cowboy", role: "Pen & Pasture" },
      { name: "Office", role: "Sales & Hauling" },
    ],
    news: [
      { title: "Sale date posted", excerpt: "The next barn sale is set. Bred heifers and yearlings on the block — come look a day early." },
      { title: "Hay is coming out of the field", excerpt: "First cutting is baled and stored dry. Reserve by the load while it lasts." },
    ],
    captions: ["Herds at first light", "Weight ticket every load", "Grass, not grain", "Working pens", "Hay out of the field", "Raised on this land"],
  },
};
