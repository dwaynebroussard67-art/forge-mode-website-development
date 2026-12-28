# Bundled research snapshot — `research-data/`

Evidence-backed research packets, vendored into this repo so the Sales
Console works with **no second deployment**.

- `feed.json` — `forge-mode-feed/1` index (48 candidates, generated 2026-12-28)
- `intel/<slug>.json` — one `forge-mode-intel/1` envelope per candidate,
  each carrying the full packet markdown as its `markdown` fallback

Provenance: `Forge-mode-research-main.zip` on PR #47
(`dwaynebroussard67-art-patch-2`), originally produced by the research
factory in `dwaynebroussard67-art/Forge-mode-research`
(`portal/feed.json` + `portal/intel/*.json` there).

## How the console reads this

`server/research.mjs` serves this snapshot **server-side only** (behind the
console's rep-or-sales-key gate) whenever `FM_RESEARCH_PORTAL_BASE` is not
set. Contact details in these envelopes are therefore never shipped as
public static files — do not copy this directory into `public/`.

When `FM_RESEARCH_PORTAL_BASE` *is* set, the live portal wins and this
snapshot is ignored, so a deployed research factory can feed the console
without a code change. If the live base is set but unreachable, the server
fails loud (`research-unreachable`) instead of silently serving stale
bundled data.

## Refreshing the snapshot

Regenerate the factory output in the research repo, then copy the portal
files over:

```bash
# in Forge-mode-research: python3 tools/validate.py && python3 tools/build_portal.py
cp portal/feed.json        research-data/feed.json
cp portal/intel/*.json     research-data/intel/
rm -f research-data/intel/<removed-slugs>.json   # keep the two in step
```

`npm run test:sales-console` fails if feed and intel files drift apart.
