# Forge Sentinel — IP hold notes (not a filing)

**Status: HOLD. Do not file. Do not mark the site Patent Pending.**

This is an internal note for counsel later — not a provisional, not a claim chart,
not legal advice. Ship Sentinel as a product. Leave any filing decision to an
attorney, bundled with the re-anchor work as a second matter if that ever
happens.

---

## Decision (2026-09-14)

Overnight draft suggested filing a $75 micro-entity provisional the same night
on three “independent claims.” Prior-art read says all three sit on occupied
ground. Useful product ≠ patentable invention. Rushing a solo filing burns a
priority date on claims that likely will not hold.

**Product: ship. Patent talk: shelved until an attorney says otherwise.**

## What the three claims actually were

1. **Hash-chained content ledger embedded in the page** — hash each section,
   chain the hashes, and embed the manifest in the HTML (`<script
   id="forge-proof-manifest">`, `data-fp-*`, comment, meta). The current
   implementation is unsigned and uses non-cryptographic hashes.
2. **Semantic intent drift** — fingerprint business name / tagline / vibe /
   service count at build, compare live DOM later. Not pixel diff.
3. **Deterministic auto-heal** — regex rewrites (`javascript:` → `#`, `http` →
   `https`, `rel=noopener`, alt, extra H1 → H2, missing viewport/title/desc)
   then re-chain.

## Why they look occupied (search read, not a legal opinion)

A real prior-art clearance still needs an attorney. This is enough to stop a
same-night filing:

- **Claim 1** is one of the most covered ideas in the space. Granted patents
  going back to 2007 / 2012 / 2016 / 2021 hash content, chain the hashes, and
  embed the signed record in the document. C2PA / Content Authenticity
  Initiative is already an industry standard for media provenance. Combining
  “git-style hash chain” with “metadata in an HTML tag” is the pattern patent
  offices reject a lot.
- **Claim 2** is a crowded commercial category: tools already sell “watch a
  site, catch meaningful content / SEO drift, tell you when something real
  changed.” Checking whether some words still show up, dressed as an “intent
  fingerprint,” is thin.
- **Claim 3** has real granted art for automatically rewriting HTML/CSS to fix
  accessibility (e.g. US20140180846A1) plus published research (BikiniProxy)
  doing automatic HTML/JS repair the same way.

None of this makes the scanner, healer, or $29 / $79 / $199 tiers a bad
business. It makes them a **product**, not a filing.

## What we will not do

- File a provisional off this draft.
- Put “Patent Pending” on the site, footer, Sentinel page, or pricing.
- Treat “nobody combined X and Y quite like this” as enough.
- Spend the active patent clock / filing budget here before counsel weighs in.

## What we will do

- Ship Sentinel: scan, score, heal, Watch / Auto-Heal / Agency pricing, Stripe
  path that already exists.
- Keep the manifest as an **informational build record** and the heal history
  as an audit aid—not as proof of authorship, a digital signature, or tamper protection.
- If/when an attorney reviews the re-anchor engine, hand them this note as a
  second matter and let them say if anything here is worth a filing.

## Code (product, not claims)

`src/lib/provenance.ts`, `src/lib/sentinel.ts`, `src/lib/healer.ts`,
`server/index.mjs` sentinel endpoints.

---

*Not legal advice. Not a filing. Hold.*
