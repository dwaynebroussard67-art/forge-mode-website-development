# The Five Questions — and why they don't need AI

## The short answer

**Yes, five questions can build the site with no AI at all — and that is
the better design, not a compromise.**

The questions aren't a chat prompt. They're a form that feeds a rule
engine, and rules are the right tool because website structure is not a
creative problem — it's a matching problem. "What kind of business" picks
the book. "What should people do" picks the conversion pattern. "What
should it feel like" picks the palette and the type. Their own words
become the headline. The page count sets the price.

A language model would only be guessing at the same decision with a
worse audit trail.

## The five questions

| # | Question | What it decides | Where the rule lives |
| --- | --- | --- | --- |
| 1 | **What kind of business is this?** | The book (industry) — every candidate template comes from it | `resolveIntake` filters the catalog to `theme.industry === kind` |
| 2 | **What's the name on the sign?** | The business name everywhere: header, footer, title, phone block | `Brief.businessName` → `generateContent` |
| 3 | **What should the site make people do?** | The conversion pattern: which CTA sits in the hero, which proof block leads | `GOALS[].match` scored against each template's `conversion` + `cta` |
| 4 | **What should it feel like?** | Palette, type pairing, corner radius, hero and card treatment | `vibeScore` reads background lightness, accent hue, display font (serif or not) and radius |
| 5 | **Say it in your own words** (+ site size) | The headline; the 1–10 page plan and its price | `Brief.words` → tagline; `pages` → `planPages` + `priceFor` |

Every question has a skip. "Not sure yet" on question one means the whole
catalog is ranked against the other four answers instead of one book —
which is how a landscaper with a clean, modern, order-online vibe can
still get a sensible page.

## How the match is scored

`src/lib/intake.ts`, `resolveIntake()` — pure function, no I/O:

```
score = 120 (category match, when a category was picked)
      + 28 × hits   (goal keywords found in the template's conversion + CTA + use case)
      + vibeScore   (0–100: lightness, accent hue, serif, radius, mood words)
      + jitter      (0–6, derived from a hash of the answers)
```

The jitter is **deterministic** — it's a hash of the customer's own
answers, not a random number. Same five answers, same website, every
time, on any machine. Tie-break honesty matters: a customer who runs the
quiz twice must not get two different shops.

The result screen also shows the next four ranked templates as
"other looks in this book", so the customer keeps the decision.

## What AI is for (and where it's allowed)

| Stage | Tool | Why |
| --- | --- | --- |
| Structure, template, page plan, price | **Rules** (`intake.ts`, `renderSite.ts`) | Deterministic, auditable, offline, instant, free |
| Supporting copy (services, FAQs, about) | Rules first (`contentEngine.ts`), optional local model after (`/api/generate`) | The engine already produces a full site; a model only rewrites wording |
| Which words to keep | The customer, in Forge Mode + the fact-review gate | The Builder refuses to drop the "review every detail" notice until a human attests it |

The model is never in the critical path:

- If no model is reachable, `generateContent` fills the site and the
  customer never sees an error.
- The model is handed the brief and may rewrite the copy, but
  `normalizeGeneratedContent` keeps the invariants, and the Builder
  re-applies the customer's own name, address, phone and email over
  anything the model returns. A model cannot rename a business or invent
  a phone number into a preview.
- The template, the page count and the price are fixed before the model
  is ever called. It can change the words, never the shop.

## Why this matters for the business

- **No per-build cost and no rate limits.** A rep can run 40 intakes in
  a day on a phone with no signal.
- **The same answers give the same site.** A customer can be shown their
  page, leave, come back in a week, and find exactly what they saw.
- **Every decision is inspectable.** If a dog breeder gets a cat cattery,
  the bug is a line in a scoring function, not a mood.
- **It still looks alive.** The copy engine varies taglines, services,
  specials and captions per template and per vibe, and the deterministic
  seed is derived from the customer's own name — so two barbershops with
  different names get visibly different pages.

## Where the answers go

```
IntakeAnswers ─┬─→ resolveIntake()  → Theme + pages + Brief
               │                       └─→ buildPreviewHtml() → the live site in the quiz
               ├─→ localStorage "fm_intake"  → the Builder arrives pre-filled
               └─→ copy override (vibeCopy) → the words that make it sound like them
```

The homepage leads with ready-to-personalize sites and template browsing.
A low-key **Prefer a guided start?** link opens an invitation that explains
the optional five-question route; the quiz itself begins only after the
visitor chooses **Yes, guide me**. `/start` remains the direct, shareable
entry point for visitors who intentionally choose the guided flow. They can
close the quiz at any time or browse sites instead.
