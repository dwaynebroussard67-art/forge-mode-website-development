/* Offline snapshot of the 60-day training program (dossier §5), restructured from
 * docs/ASSISTANT_PLAYBOOK.md — the operator playbook — into dated
 * modules instead of one long document.
 *
 *   Days 1–7   foundation, read straight from the playbook
 *   Days 8–59  graduated field practice, one check-in module per week
 *   Day 60     capstone — gift site + the call with D
 *
 * Content is owned by D and editable at runtime from Staff Portal →
 * Training. The API remains the source of truth; this snapshot keeps the
 * training portal readable when the static site cannot reach the API.  */

import type { TrainingModule } from "../lib/portal";

export const OFFLINE_TRAINING_MODULES: TrainingModule[] = [
  {
    id: "d01",
    dayNumber: 1,
    phase: "foundation",
    order: 1,
    requiresNote: false,
    title: "The one-paragraph job",
    summary: "What you actually do all day — and who you're partnering with.",
    content: `Every morning you research privately owned, established local businesses that are invisible online. You log into Forge Mode with the key D gave you, pick a template, and throw together **2–3 quick finished websites** for the best leads — populated with that business's real name, address and vibe. Then you call them, show them a website that already looks like *theirs*, and sell it. One-time buy or membership. **If the price is right, we start tonight.**

Your day has three blocks:

- **Morning (8:00–12:00) — research.** Fill the queue with businesses that fit.
- **Midday (12:00–15:00) — build.** Spec sites for the best leads.
- **Afternoon (15:00–18:00) — call & close.** Show them their own website.

Who you're partnering with: Forge Mode Incorporated, Abbeville, Louisiana. Custom sites for real local businesses, built in 24 hours. We concentrate on what's good — the owner's own words, the town's own texture — and we never badmouth another builder. We win on work.

**Quality bar, stated once and never waived:** if you wouldn't be proud to say "we made this," keep editing.`,
  },
  {
    id: "d02",
    dayNumber: 2,
    phase: "foundation",
    order: 2,
    requiresNote: false,
    title: "The business model in one page",
    summary: "Every price, every tier — the numbers you'll say out loud on every call.",
    content: `Templates scale by page count. **Starter (1–2 pages) is $149 flat.** 3 pages $249 · 4 $329 · 5 $399 · 6 $469 · 7 $539 · 8 $609 · 9 $679 · 10 $749.

- **Custom builds** — anything the templates don't do — start at **$500 flat, no ceiling**. Quote what the job is actually worth. Never under $500; the portal won't let you log one and the owner won't honor one.
- **Forge Membership** — **$49/month**: unlimited Forge Mode editing on the live site, forever. The one-time buy includes a single edit pass.
- **They own the files.** No hostage hosting, no forever fees. Say this on every call — it's the closer.
- **Forge Sentinel** — after the build: free scan, Watch $29 / Auto-Heal $79 / Agency $199.

Your pay: **25% of every sale, plus a flat $50 monthly-plan bonus only when you sign the customer onto tier 3 or tier 4 of a monthly plan.** The $49 plan and tier 2 do not qualify. Timing does not qualify. A $149 starter pays you $37.25 base. A $399 five-pager pays $99.75 base. A $500 custom pays $125 base. When a tier 3 or tier 4 monthly plan is signed too, add $50. A custom never pays you less than $125.

Every number lives in one file — \`pricing.json\` — and the server enforces it. What you see on /pricing is what the customer pays.`,
  },
  {
    id: "d03",
    dayNumber: 3,
    phase: "foundation",
    order: 3,
    requiresNote: false,
    title: "Research: the three boxes",
    summary: "The target profile — sacred. Where to hunt and how to log.",
    content: `You are hunting businesses that check **all three boxes**:

1. **Privately owned.** Not a chain, not a franchise. Somebody's name is on the door.
2. **In business 5+ years.** Established = proven. They've survived, so they're good. A few exceptions can be bent — the default is no.
3. **Little to no web presence.** A tired Facebook page. A Google listing with a phone number and nothing else. A website from 2009 that says "under construction." Severely underserved is the sweet spot.

A lead that fails a box is a wasted call. Chains and brand-new businesses get referred out, not sold to.

**Where to look:**

- Google Maps: search an industry + nearby towns, sort by reviews, open their links. No website link = lead. Old website link = better lead.
- Facebook: business pages that post once a month and take bookings in comments.
- Local chamber of commerce / parade sponsor / fair vendor lists.
- Drive the town. The best research is a windshield and a notebook.

**Target: 6–10 qualified leads per morning.** In the portal you'll drop them into *tonight's targets* before you clock off; the overnight pipeline researches and builds them while you sleep.`,
  },
  {
    id: "d04",
    dayNumber: 4,
    phase: "foundation",
    order: 4,
    requiresNote: false,
    title: "Build: the Build Studio discipline",
    summary: "Brief → Forge → read it top to bottom → download for the call.",
    content: `For your best leads, the engine builds each one a quick finished site overnight. Your job is the brief and the judgment.

1. Pick the template that matches the business (barbershop, diner, salon, trades…).
2. Size the site: tiny operation = **1–3 pages**. Bigger operation with crews, galleries and history = **5–10 pages**. Match the business, don't upsell yet.
3. Fill the brief from your research:
   - **Name** and **physical address** exactly as they use it
   - **Their own words** — lift a sentence from their Facebook page or a review ("walk in a stranger, walk out family"). That line becomes the tagline.
   - **The vibe** they give off in photos and reviews
4. Hit **Forge my site**. The engine populates every page. **Read it top to bottom.** Fix anything that isn't true about *this* business — wrong is worse than plain.
5. Forge Mode for small fixes: swap a color, kill a section, change a price label. Then **download** the copy so you can show it on the call.

**Quality bar:** if you wouldn't be proud to say "we made this," keep editing.`,
  },
  {
    id: "d05",
    dayNumber: 5,
    phase: "foundation",
    order: 5,
    requiresNote: false,
    title: "The pitch: script + silence",
    summary: "The opener, word for word. Let the site do the selling.",
    content: `Call between 3 and 6. Never during their rush hours — you know their hours, you researched them.

**The opener (30 seconds, memorize it):**

> "Hey, is this {owner}? My name's {you} with Forge Mode out of Abbeville. I'll keep this short — we build websites for local businesses, and I already built one for {business name}. Can I text you the link? I'd rather show you than describe it."

Then walk them through **their** site on the phone: their name, their address, their words. **Let the silence work.** Do not fill it.

**The price (say it plainly):**

> "This is a {1/3/10}-page site, built from our {template} template, live inside 24 hours. One-time price is \${price} — you own the files, no hostage fees. Or it's $49 a month and you can edit anything yourself forever with Forge Mode. If the price is right, we start tonight."

**When they want something the templates don't do** — booking flow, a menu that changes daily, 200 photos, a second location — that's a **custom build**:

> "What you're describing is past our templates — that's a custom build. Those start at $500 and I'd quote this one at \${quote}. Same deal: you own every file, and if the price is right, we start tonight."

Never quote a custom job under $500.`,
  },
  {
    id: "d06",
    dayNumber: 6,
    phase: "foundation",
    order: 6,
    requiresNote: false,
    title: "Objections & the close",
    summary: "The three you'll hear every day, and how a close gets logged.",
    content: `**"I already have a Facebook page."** — "That's exactly why I called. A Facebook page is rented land. This is yours, and it's what Google reads."

**"Too expensive."** — Size down. "Then let's do the 1-pager tonight and grow it when it pays for itself." Use a discount code if the owner authorized one. (Custom jobs don't size down below $500 — offer a template instead.)

**"I need to think about it."** — "Totally fair. The site I built is yours to keep looking at either way. Can I call you Thursday?" — then call Thursday. Do not manufacture urgency: the $50 is earned only when a tier 3 or tier 4 monthly plan is actually signed.

**Closing:**

- **Won:** create their order, send the Stripe payment link, log the close in the portal. Your commission is computed on the spot — what you see is what you're paid.
- **Lost:** flag it with one line why. Lost data makes us smarter.

Every downloaded target needs an outcome — **sold** or **declined**. Log it honestly, every time, the same day.

**Target: 1 close per day. Two is a great day.**`,
  },
  {
    id: "d07",
    dayNumber: 7,
    phase: "foundation",
    order: 7,
    requiresNote: false,
    title: "Codes, money & the rules",
    summary: "How you get paid, the five rules, and your daily checklist.",
    content: `**How you get paid.** Every closed sale pays **25% of the sale**. Add a **$50 monthly-plan bonus only when the customer signs tier 3 or tier 4**. The $49 plan and tier 2 do not qualify, and the day it closes never changes the pay. The same 25% applies to paid additions on sites you sold — a $75 page pays $18.75, a $150 feature pays $37.50, custom additions pay 25% with no cap.

| Sale | 25% base | Tier 3/4 monthly plan | You make |
| ---- | -------- | --------------------- | -------- |
| $149 starter | $37.25 | — | **$37.25** |
| $399 five-pager | $99.75 | — | **$99.75** |
| $500 custom (min) | $125 | — | **$125** |
| $1,200 custom + tier 3/4 plan | $300 | +$50 | **$350** |

- Every order goes through **Stripe** — no cash deals, no side arrangements.
- Discount codes come from the owner only. Your 25% is on what the customer actually pays.
- The owner's number is on every site we sell. If a customer reaches him before you — we all eat.

**The rules:**

1. Never badmouth another business or another builder. We win on work.
2. Never promise a feature the template can't do. "Within reason" is company law.
3. The three boxes are sacred.
4. Your login is yours. Activity logs to your name.
5. Somebody answers at 3 AM. Take the note, be kind, we start tonight.

**Daily checklist:** morning research → queue tonight's targets → review the overnight builds → download packets only when you're about to call → call between 3 and 6 → log every outcome → check your commissions. Print it. Check boxes with a pen.`,
  },
  {
    id: "w02",
    dayNumber: 8,
    phase: "field",
    order: 8,
    requiresNote: true,
    title: "Field week 1 — first targets into the queue",
    summary: "Days 8–14 · research 10 real businesses and queue them for the overnight build.",
    content: `Training shifts from reading to working. This week: **research only** — no calls yet.

1. Pick your hunting ground: one industry, two or three nearby towns.
2. Find **10 businesses** that honestly check the three boxes. Privately owned, 5+ years, little or no web presence.
3. Log each into *tonight's targets* (Queue → Add targets) with everything you know — name, city, industry, any phone or owner name you can see publicly.
4. Next morning, open the queue and **read what the pipeline built**: the research card, the spec site, the pitch notes.

**Check-in when you mark this complete:** how many of your 10 actually fit the three boxes on a second look? What almost fooled you — a franchise that looked local, a "5 years" that was really 2?`,
  },
  {
    id: "w03",
    dayNumber: 15,
    phase: "field",
    order: 9,
    requiresNote: true,
    title: "Field week 2 — judge the spec sites",
    summary: "Days 15–21 · the quality bar is yours to enforce now.",
    content: `The overnight pipeline will build a site for anything you queue. **Whether it should** is your call.

This week:

1. Review every spec site in your queue with the would-I-sign-it bar.
2. Open one in the Build Studio and make it better: fix a wrong price, swap the tagline for the owner's real words, kill a section that doesn't fit.
3. Kill (decline without calling) any target where the research fell apart — wrong box, actually a chain, closed down. A declined target with a reason is good data.

**Check-in:** what did the engine get wrong most often? What did you fix by hand? That pattern is your real edit pass on every future build.`,
  },
  {
    id: "w04",
    dayNumber: 22,
    phase: "field",
    order: 10,
    requiresNote: true,
    title: "Field week 3 — first live calls",
    summary: "Days 22–28 · download 5 packets and run the script out loud.",
    content: `This week you call. Rules of the week:

1. **Download the packet only when you're about to dial.** The download is the system's proof you committed to the target — treat it that way.
2. Run the Day 5 opener **word for word** on five calls. Don't improvise yet.
3. Text the spec site link when they say yes to seeing it.
4. **Log every outcome the same day** — sold or declined. No orphans.

If you get five voicemails, that's five logged declines — that's a good week of data, not a bad week of work.

**Check-in:** where did the script feel most unnatural in your mouth? What did prospects actually say back?`,
  },
  {
    id: "w05",
    dayNumber: 29,
    phase: "field",
    order: 11,
    requiresNote: true,
    title: "Field week 4 — objection live-fire",
    summary: "Days 29–35 · hear the real objections and answer them in your own voice.",
    content: `The playbook gives you the three standard answers. The field gives you the real ones.

1. Keep calling (another 5+ packets this week).
2. Write down **every objection you actually hear**, verbatim.
3. For each, write your best answer in your own voice. Keep the playbook's logic (rented land, size down, the Thursday call) — change the words.
4. Role-play your top three with D on your check-in call.

**Check-in:** list your top three live objections and the answers you'll use from now on.`,
  },
  {
    id: "w06",
    dayNumber: 36,
    phase: "field",
    order: 12,
    requiresNote: true,
    title: "Field week 5 — pipeline discipline",
    summary: "Days 36–42 · a full week of queue → call → outcome, no gaps.",
    content: `The system only works if you work it every day. This week is about rhythm:

1. Queue tomorrow's targets **every evening before you clock off** — even Fridays.
2. Work the queue top to bottom **every day** — download, call, log, repeat.
3. A target you download and never flag rolls off tomorrow morning. That roll is private to D — it's how he sizes a realistic daily number for you, nothing else. No strikes, no penalties. But an unworked queue is a wasted overnight build.
4. End each day at zero undecided targets.

**Check-in:** what's your real daily number — targets you can genuinely research, call and log in one day? Say it plainly; D sets quotas from it.`,
  },
  {
    id: "w07",
    dayNumber: 43,
    phase: "field",
    order: 13,
    requiresNote: true,
    title: "Field week 6 — the close",
    summary: "Days 43–49 · first closable deals. Price ladder discipline.",
    content: `This week you close.

1. Every call gets a real close attempt — the price, the files-are-yours line, "if the price is right, we start tonight."
2. **Price ladder discipline:** when they flinch, size *down* the site, never the price-per-page. $149 tonight beats a $399 maybe.
3. Custom requests get quoted at what they're worth, never under $500. When in doubt, quote high and let them talk you down.
4. Log every close the same day — the commission math runs itself.

**Check-in:** how many closes did you attempt? What was the exact moment each one tipped — or died?`,
  },
  {
    id: "w08",
    dayNumber: 50,
    phase: "field",
    order: 14,
    requiresNote: true,
    title: "Field week 7 — memberships & additions",
    summary: "Days 50–56 · the $49/mo pitch and paid additions on sold sites.",
    content: `The second dollar is easier than the first. This week:

1. On every close, offer both doors once: the one-time buy **or** $49/month with unlimited Forge Mode editing. One sentence each, then let them pick.
2. On every site you've sold, watch for the follow-up ask — a new page, a booking feature, a gallery, a second location. That's an **addition request**: $75 for a page, $150 for a feature, custom work quoted by D with no cap. Your cut is the same 25%.
3. Payment collects before building starts — same as the base sale. No pay, no build.

**Check-in:** which door did your prospects pick, and what did they ask to add later? Where's your recurring money hiding?`,
  },
  {
    id: "w09",
    dayNumber: 57,
    phase: "field",
    order: 15,
    requiresNote: true,
    title: "Field week 8 — full week solo",
    summary: "Days 57–59 · the whole loop, unassisted, at rep speed.",
    content: `Three days, the entire loop, no help:

- Morning: research and queue tomorrow's targets.
- Midday: judge the overnight builds, kill the weak ones.
- Afternoon: call until every downloaded target has an outcome.
- Log the close, request the payment, log the addition.

Track your own numbers this week: targets queued, packets pulled, calls made, closes. You'll repeat them on the capstone call with D — they're the numbers your quota gets built from.

**Check-in:** your numbers for the week, honestly counted.`,
  },
  {
    id: "d60",
    dayNumber: 60,
    phase: "capstone",
    order: 16,
    requiresNote: true,
    title: "Capstone — your gift site & the call with D",
    summary: "Day 60 · finish the program, claim your site, take the call.",
    content: `You made it. Two things happen now, in this order:

**1. Your site — yours regardless of what happens next.** Finishing training earns you a real site built by the same Forge Mode engine, for any business or personal project you choose, plus full Build Studio access to change it however you want. A **$250+ value, and it's your compensation for completing the program — not a bonus, not a consolation prize.** Request it on the Schedule panel before your call so it exists to hand over live, not as a promise.

**2. The call with D.** Completing training doesn't make you a rep — the call does. On it: your numbers from field week 8, what you learned the hard way, and one live pitch delivered cold. D approves or he doesn't, and either way:

- **Approved** → you keep the site and your key opens the rep queue the same day.
- **Not approved** → you keep the site, nothing else opens. No hard feelings, stated plainly to you up front — which is exactly why the site reads as real pay instead of a parting gift.

**Check-in:** one paragraph — why you want this job in your own words. That's the last module.`,
  },
];
