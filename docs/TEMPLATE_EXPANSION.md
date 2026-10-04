# Forge Mode — Template Expansion Roadmap

> **Status update:** Release 2 shipped, the animal wave (30 templates)
> followed, and **wave 3** has now landed — 24 more templates in eight
> categories the catalog had never touched: **real estate, photography
> and creative studios, event venues, plumbing/HVAC/electrical, moving
> and storage, food trucks and pop-ups, veterinary clinics, and
> breweries and taprooms.**
>
> The catalog is now **98 templates across 34 categories**, shelved as
> departments → books → pages and browsed with a flip-through reader.
> Wave-3 themes live in `src/data/templatesExpansion2.ts`, their copy in
> `src/data/industryCopyExpansion2.ts` + `src/data/vibeCopyExpansion2.ts`.
> **Wave 4 has since shipped as well** — 18 more templates in six more
> categories (home inspection, insurance and financial, funeral and
> memorial, nonprofits and charities, mobile services, distilleries),
> taking the catalog to **116 templates across 40 categories**, with
> wave-4 themes in `src/data/templatesExpansion3.ts`.
> For the current shape, the rules for adding a template, and the plan to
> 1,000, read **`docs/TEMPLATE_LIBRARY.md`** — this file remains the
> release history for the first two waves. The count tables below are the
> original 20-category plan and are kept for that record.

The gallery keeps its 20 categories and gains depth inside them: three
distinct one-page templates per category, 60 total, treated as separate
visual directions — never color swaps. Every template stays recognizable
as Forge Mode:

- Single-page, conversion-first; expands later into services, menu,
  gallery, booking, location and contact pages (the renderer already
  plans 1–10 pages per theme).
- A vibe name, short emotional descriptor, and plain-language use case
  (fields `vibe` and `useCase` on every `Theme`).
- Large, image-led hero with an industry-specific mood.
- Black/charcoal, cream, white and burnt orange as the core family,
  with one category-appropriate supporting color per template.
- Mobile-first CTAs: **Call now, Book now, Get a quote, Order online,
  Schedule service** (field `cta`, wired into the rendered hero).
- Trust blocks per trade (field `trust`, rendered as the intro chips).

## Shared one-page structure

Every template renders the same underlying section plan, flexed by
category personality (per-vibe copy lives in `src/data/vibeCopy.ts`):

1. Hero — single hard CTA + one proof point (phone).
2. Welcome strip — 3–4 credibility markers (trust chips).
3. Services / menu / packages / programs.
4. Image-led proof — work, food, results, space, staff, portfolio.
5. Reviews, certifications, process.
6. Contact / booking — hours, map area, final CTA.

Category flex examples: a tattoo studio leads with artist work; a
dentist leads with reassurance and booking; a lawn company leads with
transformations and a quote form; a restaurant gets food, menu,
ordering and location high on the page.

## Release 1 — shipped (24)

The launch selection spans the full marketplace and gives every
category it touches a noticeably different flavor from its base
template: premium vs. approachable, traditional vs. modern, dark vs.
light, service-led vs. portfolio-led.

| Category | Template | Vibe / positioning | One-page conversion focus |
| --- | --- | --- | --- |
| Barbershop | After Hours | Moody, black-and-brass, appointment-only | Book a chair; stylist roster; service menu |
| Barbershop | Neighborhood Cut | Friendly, sun-faded, family-shop classic | Walk-ins; hours; loyalty and kids' cuts |
| Restaurant & Diner | Sunday Gravy | Red-sauce comfort, family recipes, bustling tables | Menu; reservations; catering |
| Restaurant & Diner | Counter Seat | Chrome, tile, coffee steam, all-day breakfast | Hours; online ordering; daily specials |
| Salon & Beauty | The Edit | Editorial, minimal, fashion-led | Book services; stylist work; pricing |
| Salon & Beauty | Glow Theory | Clean, clinical-luxe esthetics | Consultations; treatment menu; results |
| Contractors & Trades | Built True | Rugged, disciplined, commercial-grade | Estimate request; credentials; project gallery |
| Contractors & Trades | Iron & Oak | Artisan craftsmanship, wood and metal | Specialty builds; craftsmanship story; consultation |
| Auto Detail | Black Label Detail | Dark, premium, paint-correction focused | Package booking; transformations; add-ons |
| Auto Repair | Road Ready | Family-safe maintenance and tire care | Schedule service; coupons; seasonal checklist |
| Meat Market & Butchery | Smokehouse Row | Dark wood, fire, smoked meats | Order pickup; weekly specials; catering |
| Meat Market & Butchery | The Block | Modern butcher counter, chef-forward | Cuts guide; online ordering; subscription box |
| Dental & Medical | Gentle Care | Warm, patient-first family practice | New-patient booking; insurance; care team |
| Law Office | The Brief | Editorial, metropolitan, razor-sharp | Case evaluation; attorney profile; practice areas |
| Gym & Fitness | Hard Reset | Industrial, high-energy strength training | Trial booking; class schedule; memberships |
| Bakery & Café | First Pour | Coffee-first, city morning ritual | Order ahead; hours; featured drinks |
| Bakery & Café | Butter & Crumb | French-inspired, soft, handmade pastries | Daily bake list; preorder; cake inquiry |
| Lawn & Landscaping | Rooted | Organic, premium landscape design | Design consultation; portfolio; process |
| Church & Ministry | Open Table | Warm, welcoming, family-centered | Plan a visit; service times; ministries |
| Boutique & Retail | Common Thread | Curated apparel, earthy and editorial | Shop collection; visit store; new arrivals |
| Tattoo & Piercing | Blackwork | High-contrast, art-first, dramatic | Artist portfolio; consultation request; policies |
| Pet Care & Grooming | The Good Dog | Cheerful, trustworthy, family-friendly | Book grooming; services; vaccination requirements |
| Seafood & Cajun Kitchen | Boil House | Loud, fun, messy-in-the-best-way | Order now; boil menu; group trays |
| Cleaning Services | Bright Side | Light, polished, residential trust | Instant quote; checklist; recurring plans |

## Release 2 — queued (36)

The remaining two directions per category complete the 60. Each row is
a distinct direction from its Release 1 siblings and its base template.

| Category | Template | Vibe / positioning | One-page conversion focus |
| --- | --- | --- | --- |
| Barbershop | Lineup | Bold, graphic, youth-forward fades and designs | Gallery; booking; social proof |
| Restaurant & Diner | Back Porch | Southern, woodsmoke, hospitality-forward | Menu; live music; private events |
| Salon & Beauty | Blush Room | Soft, feminine, elevated self-care | Appointments; packages; memberships |
| Contractors & Trades | House Line | Clean residential renovation and remodel | Before-and-after work; financing; quote form |
| Auto Detail | Clean Machine | Bright, energetic, everyday vehicle care | Price menu; same-day availability; service areas |
| Auto Detail | Mirror Finish | High-end ceramic coating and protection | Quote request; coating tiers; warranty info |
| Auto Repair | The Garage | Honest neighborhood mechanic | Call/book repair; services; customer reviews |
| Auto Repair | Wrench Works | Technical, diagnostic, transparent | Inspection booking; certifications; repair process |
| Meat Market & Butchery | Saturday Market | Family, local farms, neighborhood tradition | Weekly cuts; hours; farm partners |
| Dental & Medical | Clear Path | Contemporary clinic, confident and clean | Online appointment; services; patient portal |
| Dental & Medical | Root & Remedy | Holistic, earthy, wellness-oriented practice | Consultations; approach; testimonials |
| Law Office | Hometown Counsel | Trustworthy local advocate | Call consultation; community proof; case types |
| Law Office | Northstar Legal | Calm, premium, high-stakes guidance | Confidential inquiry; credentials; process |
| Gym & Fitness | Local Form | Clean, welcoming, coach-led training | Free intro; programs; trainer bios |
| Gym & Fitness | The Yard | Outdoor/functional fitness, community-driven | Drop-in class; events; transformation stories |
| Bakery & Café | Front Porch Coffee | Small-town, warm, communal | Events; loyalty program; location/hours |
| Lawn & Landscaping | Green Line | Crisp, modern curb-appeal service | Quote request; services; service-area map |
| Lawn & Landscaping | Yard Work | Straight-shooting recurring maintenance | Instant estimate; packages; seasonal schedule |
| Church & Ministry | The Way Home | Modern, reflective, story-led | Watch sermon; visit; prayer request |
| Church & Ministry | Sunday House | Contemporary, energetic, next-generation | New here; groups; giving |
| Boutique & Retail | The Good Find | Playful vintage, giftable, neighborhood retail | Browse goods; events; loyalty signup |
| Boutique & Retail | Mercantile No. 8 | Heritage general-store style | Featured products; store hours; shipping |
| Tattoo & Piercing | Flash House | Colorful, energetic, walk-in friendly | Flash gallery; walk-in info; booking |
| Tattoo & Piercing | True Needle | Clean, professional, safety-forward | Book appointment; artists; aftercare |
| Pet Care & Grooming | Paws & Polish | Boutique luxury grooming | Package booking; gallery; recurring appointments |
| Pet Care & Grooming | Trail & Tail | Outdoor dog boarding/daycare | Evaluation request; daycare calendar; care standards |
| Seafood & Cajun Kitchen | Dockside | Gulf-coast, weathered, fresh catch | Menu; daily catch; reservations |
| Seafood & Cajun Kitchen | Red Pot | Cajun comfort, spice and family recipes | Online ordering; heat levels; catering |
| Bar & Grill | The Taproom | Craft beer, exposed brick, game-day | Menu; events; live sports schedule |
| Bar & Grill | The Local | Neighborly, family-friendly pub food | Specials; community events; order online |
| Cleaning Services | Turnkey Clean | Property-ready, move-in/out specialists | Quote form; turnaround promise; service area |
| Cleaning Services | White Glove Crew | Premium, precise, executive-home focus | Consultation; packages; satisfaction promise |
| Childcare & Daycare | Little Sprouts | Gentle, nurturing, nature-inspired | Tour request; curriculum; enrollment |
| Childcare & Daycare | The Playroom | Bright, active, parent-friendly | Schedule visit; daily routine; availability |
| Childcare & Daycare | Growing Room | Educational, structured, preschool-led | Enrollment interest; learning programs; parent resources |

## Category coverage

The 20 existing categories already cover the major local-service and
storefront needs: personal care, food, professional services, home and
trade services, vehicle services, health, fitness, faith, retail,
pets and family care. No new category until these have more depth.

Future categories to consider — not a priority — when expanding beyond
the present catalog: **real estate**, **photography/creative**,
**event venues**, **HVAC/plumbing/electrical as dedicated trade
verticals**, and **moving/storage**. Each is distinct enough to deserve
its own conversion pattern, but none is needed before the existing 20
have stronger variety.

## Engineering notes

- New theme fields live in `src/lib/types.ts` (`vibe`, `useCase`,
  `conversion`, `cta`, `trust`, `isNew`); all optional, so the
  original 20 themes render exactly as before.
- Per-vibe copy: `src/data/vibeCopy.ts` merges over the industry copy
  in `src/lib/contentEngine.ts` (`copyFor(theme)`), so each direction
  writes its own taglines, services/menu, FAQs, specials, story,
  captions and team while inheriting the industry's news and fallbacks.
- The renderer (`src/lib/renderSite.ts`) puts each template's CTA
  language on the hero button and its trust markers in the intro chips.
- Gallery samples: every template id has a believable sample business
  name in `src/pages/Templates.tsx` (SAMPLES).
- Server parity: when Release 2 templates go live, mirror their themes
  and copy into `server/specSite.mjs` (INDUSTRIES + COPY) so the
  overnight pipeline and gift sites stay in sync. Release 1 templates
  inherit the server's industry themes until then.
