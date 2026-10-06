# The Template Library — shelving, books and the road to 1,000

This is the current shape of the catalog and the rules for growing it.
It replaces the "flat gallery" mental model in
`docs/TEMPLATE_EXPANSION.md`; that file is the release history for the
first 74, and this file carries the current counts.

## Where we are

| | |
| --- | --- |
| Templates | **120** |
| Industries (categories) | **44** |
| Departments (shelves) | **10** |
| Skeleton clones (same DOM, different name) | **0** |
| Look / card / copy clones | **0 / 0 / 0** |

Wave 3 added 24 templates in **eight new categories** — real estate,
photography and creative studios, event venues, plumbing/HVAC/
electrical, moving and storage, food trucks and pop-ups, veterinary
clinics, and breweries and taprooms — plus three new departments
(*Trades & Moving*, *Property & Land*, *Creative & Events*) and a
veterinary book on the *Care & Animals* shelf.

Wave 4 added **18 templates in six categories** — home inspection,
insurance and financial, funeral and memorial, nonprofits and charities,
mobile services, and distilleries and spirits — plus the *Community &
Causes* department.

Wave 5 adds **four original South Louisiana headliners in four new
categories**: fishing guides and charters, swamp tours and airboat guides,
Cajun music and dance halls, and generator and storm preparedness. It adds
the *Outdoor & Tourism* department. Each is a standalone direction—not a
resized sister-site clone—and is assigned one featured package size:
Stocky (3 pages), Stout (4), Big (7), or Big Dog (10). All four still
render through the same 1–10 page Builder and existing one-time pricing.

`npm run audit:variety --strict` reports **120 / 120** distinct part
sets, page skeletons, looks, gallery cards and copy sets — zero clones
library-wide, not just inside a category.

Measured — not asserted — by `npm run audit:variety`, which renders
every template from one identical brief and hashes the page skeleton,
the palette + type pairing, the gallery card and the copy set.
`--strict` exits non-zero if two templates in the same category share a
DOM shape.

## The shelf model

```
department  →  group (a "book")  →  template (a "page")
```

- **Department** — the broad shelf a customer would walk to first:
  *Care & Animals, Food & Drink, Home & Trade, Trades & Moving,
  Style & Retail, Property & Land, Outdoor & Tourism, Creative & Events,
  Community & Causes, Professional & Community.*
- **Group / book** — the category a customer actually thinks in:
  *Dog Breeders & Kennels*, *Barbershop*, *Seafood & Cajun Kitchen*.
  One cover, one spine line, many pages.
- **Template / page** — one finished website. Every page opens for real:
  the book renders the actual site with the actual renderer, and clicking
  the page gives the site the whole screen with working links.

Definitions live in `src/data/templateGroups.ts`. Groups with no curated
entry get an auto-generated cover, so adding a new `industry` string to
the catalog can never leave a category stranded outside the library.

### Why shelf it at all

A flat grid is fine at 44 and hostile at 400. The shelf keeps browsing
**two clicks deep** at any catalog size: pick a department, open a book,
flip to the page. Search sits above all of it and matches name,
category, vibe, use case, blurb, conversion focus and trust markers —
that's the escape hatch when a customer knows the word they want
("kennel", "cornrows", "sale barn") but not the category.

### Deep links

| URL | Opens |
| --- | --- |
| `/templates` | The shelves |
| `/templates?group=Barbershop` | The Barbershop book, cover open |
| `/templates?group=Barbershop&t=barber-after-hours` | That page, site live |
| `/templates?group=Dog%20Breeders%20%26%20Kennels&pages=5&blank=1` | Book, 5-page sites, blank name |
| `/headliners` | Four featured original sites with named page-size packages |
| `/start` | The five questions, full page |
| `/builder?template=…&pages=…&sample=…&intake=1` | The Builder, pre-filled |

A rep can text one link to one page of one book. That's the whole reason
the state lives in the URL.

## The five questions

`/start` and the optional homepage invitation run the intake in
`src/lib/intake.ts` + `src/components/IntakeQuiz.tsx`. The homepage leads
with sites to browse; its low-key guided-start link first explains the
five-question option, and the full-screen flow opens only after the visitor
opts in. See `docs/FIVE_QUESTIONS.md` for the question list, scoring rules,
and the "does this need AI?" answer.

## Headliners and named site sizes

`/headliners` and the home-page showcase feature four original South
Louisiana site foundations. The Big Dog (10-page), Big (7-page), Stout
(4-page), and Stocky (3-page) package presets each open the matching
`Theme` in the existing Builder at the current price for that page count.
The Builder still supports the full 1–10 page range; these four sizes are
curated starting points, not a change to base pricing. The headliner
catalog lives in `src/data/headliners.ts` and its cards use the ordinary
preview, export, and checkout flow.

These are ready-to-personalize starting points, not claims about real
businesses. Sample names, review text, hours, service details, images, and
other demo content must be replaced or verified before a customer site is
published. Live booking, ticketing, payments, hosting, or trade credentials
are not implied by the static preview.

## What counts as a new template

A new page is not finished until it differs from every sibling in its
book on all four of these:

1. **Skeleton** — hero × nav × card arrangement × section rhythm ×
   section order must produce a DOM shape no sibling produces.
2. **Look** — palette, display/body font pairing, corner radius.
3. **Card** — the gallery tile: photo, positioning line, use case,
   conversion chips, trust markers, CTA label.
4. **Copy** — taglines, services, FAQs, specials lifted from the
   industry base so the business reads like a different business.

Run `npm run audit:variety` after every batch. A clone is a build
failure, not a style opinion.

## Adding a template (the whole checklist)

1. Add a `Theme` to the current expansion file (wave 6 is
   `src/data/templatesExpansion5.ts`) with a **unique layout combination**
   and original positioning inside its category.
2. Add its voice to the matching `src/data/vibeCopyExpansion*.ts` file —
   taglines, services, FAQs, specials, about, intro, and captions.
3. If the category is new, add industry base copy to the matching
   `src/data/industryCopyExpansion*.ts` file and a curated book cover to
   `src/data/templateGroups.ts`.
4. Add a sample business name to `src/data/sampleBusinesses.ts`.
5. If it is a featured package, add its template id, page tier, and pitch
   to `src/data/headliners.ts`; never make a tier by cloning its design.
6. Add the industry key + keywords to `src/lib/intel.ts`
   (`INDUSTRY_KEYWORDS`) and `server/specSite.mjs` (`INDUSTRIES` +
   `INDUSTRY_KEYWORDS`) so pasted research and the overnight pipeline
   can find it.
7. `npx tsc --noEmit && npm run audit:variety && npm run audit:industries && npm run build`.
   Anything that touches `INDUSTRY_KEYWORDS` must also pass
   `npm run audit:industries` — detection has drifted between the two
   engines twice, and a misfiled business means the wrong template,
   wrong copy, and a wrong sample name in front of a prospect.
8. If the category is brand new, give it original photography in
   `/public/images/` rather than recycling a sibling category's cover.

## The road to 1,000

Nothing about the current architecture caps the catalog: a template is
data (a `Theme` plus a copy override), the renderer branches on layout
axes, and the shelf is derived, not hand-maintained. 1,000 templates is
a content problem, not a code problem. The plan:

- **300–400 templates by deeper coverage of the current 50 categories.**
  High-demand categories can support six to eight genuinely different
  directions; narrow specialties should stay smaller instead of padding
  the shelf with clones. `--strict` keeps that distinction measurable.
- **The next categories, in the order customers ask for them.** The
  waves so far cover real estate, photography and creative studios, event
  venues, HVAC/plumbing/electrical, moving and storage, home inspection,
  insurance and financial, funeral and memorial, veterinary clinics,
  breweries and distilleries, food trucks, mobile services, nonprofits,
  fishing charters, swamp tours, Cajun dance halls, and generator
  readiness, dental specialties, mortgage and title, wedding vendors,
  tutoring and music lessons, martial arts and dance studios, and seasonal
  and mobile retail — all of which landed in wave 6. Remaining
  opportunities are depth rather than gaps: more directions inside the
  busiest categories, and sub-shelves once a book passes ~12 pages.
- **Layout headroom is 300 combinations** (5 heroes × 4 navs × 5 card
  arrangements × 3 rhythms) before section order is even counted. Two
  templates can share a hero and still be different pages; they can't
  share all four axes *and* the order.
- **Where it breaks first:** not the renderer — the *browsing*. The
  shelf handles 1,000 (two clicks deep), but search quality and cover
  photography become the bottleneck. Watch for: categories with more
  than ~12 pages needing sub-shelves, and duplicate cover images across
  books.
- **What must stay true at 1,000:** the six-field `Theme` contract, the
  layout axes, one copy override per page, and `audit:variety` green.
  Any batch that can't pass the audit isn't 30 new templates — it's one
  template printed 30 times, which is exactly what a customer notices
  when they flip through five of them.
