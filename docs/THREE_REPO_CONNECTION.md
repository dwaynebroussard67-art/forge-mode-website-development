# The three repos, and what actually connects them

**Date:** 2026-10-06
**Repos:** `forge-mode-website-development` (this one) · `Forge-mode-research` · `forge-mode-jobs`

Owner's instruction: *"they're supposed to connect with each other and work with each other; if they don't, that needs to be fixed."*

Here is what is connected, what is not, and what each gap costs.

---

## 0. The map

```
   forge-mode-jobs                 this repo                    Forge-mode-research
   (static, 3 HTML files)      (React app + Node API)            (packets + portal/)

   applicant fills form  ──▶  POST /api/applications        ┌── feed.json
                              mint FM-APP-XXXXXX  ──────────┘   intel/*.json
                                     │
                                     ▼                        (20 candidates,
                              /intake?code=FM-APP-…            gate-checked)
                                     │                              │
                                     ▼                              ▼
                              training bundle            GET /api/research/feed
                                                                   │
                                                                   ▼
                                                        rep console (queued work)
```

Three sockets exist in the design. **One is now built, one is prepared but not
deployed, and one is undefined.**

---

## 1. Research → this repo — **BUILT THIS SESSION**

`socket 1` of `INTEGRATION_HANDOFF.md`. Previously graded "EXPORT READY, NOT
FETCHABLE": 20 validated intel envelopes with no consumer.

Now:

| Route | Purpose |
|---|---|
| `GET /api/research/status` | what is wired |
| `GET /api/research/feed[?refresh=1]` | candidate index, ETag-aware |
| `GET /api/research/intel/<slug>` | one `forge-mode-intel/1` envelope |
| `POST /api/research/requests` | a rep asks for new research |

**To switch it on**, server env only (`server/.env`, gitignored):

```
FM_RESEARCH_PORTAL_BASE=https://<where portal/ is deployed>
FM_RESEARCH_PORTAL_TOKEN=        # only if the portal is behind a bearer gate
```

**Still blocked on the owner:** the research portal has never been deployed.
`INTEGRATION_STATUS.md` §5 lists it first, and it is still the first thing:

> **Deploy the portal behind auth** and tell both sides the base URL.
> *Nothing in socket 1 can be tested until this exists.*

Note that the portal has **no auth of its own** today. Deployed as-is it would
publish 20 businesses' contact details and pitches to anyone with the URL. If
it is deployed on Vercel, turn on Deployment Protection; if Cloudflare,
Cloudflare Access. Our side already supports a bearer token
(`FM_RESEARCH_PORTAL_TOKEN`) and only ever sends it from the server.

---

## 2. This repo → Research — **BUILT THIS SESSION, needs a token**

`socket 2`. A rep clicks to request research; the request lands as a GitHub
issue labelled `research-queue` in the research repo.

**To switch it on:**

```
GITHUB_TOKEN=<fine-grained token, Issues read+write on Forge-mode-research>
FM_RESEARCH_REPO=dwaynebroussard67-art/Forge-mode-research
```

With no token the request is still recorded in `server/data/research-requests.json`
and marked `filed: false`, so a rep's work is never lost — but the factory will
not see it.

**Still undefined (owner decision):** *who runs the loop when an issue lands?*
Today it is a human starting an Arena session. If that stays true, tell reps a
request takes N days rather than promising instant candidates.

---

## 3. Jobs → this repo — **A FIX EXISTS HERE AND WAS NEVER DEPLOYED**

This is the one that matters most today, because it is **broken in production**.

### What the live jobs site does

`forge-mode-jobs/index.html` posts the application form to
`https://formsubmit.co/forgemodeincorporated@gmail.com` — a third-party
form-to-email service. The repo's own README says it has been failing:

> Up to 2026-09-29 that was **FormSubmit** (`formsubmit.co`), which has been
> down/flaky for weeks; every submit came back `504 Gateway Timeout` from
> *their* server and the applicant never reached `thanks.html`.

`fm-key.js` line 125 still carries that endpoint, and `FORM_ACCESS_KEY` is
still `""`, so the Web3Forms fallback is also unarmed. **Both paths are down.**
The applicant is not stranded — the code still forwards them to `thanks.html`
and shows a "please email us" box — but **you are not receiving applications
by email**, and the only copy is the one the applicant was asked to send you.

### The deeper gap

The jobs repo **never calls the API at all.** `FORGE_API` appears nowhere in
its HTML or JS. So:

- applications never reach `server/data/applications.json`
- the server-minted stamp flow (`POST /api/applications`) is unused
- the whole connection between jobs and this site is **one hardcoded link**:
  `https://forge-mode-website-development.vercel.app/intake?code=…`

That link works, and auto-approval works. But everything upstream of it — the
record of who applied, the stamp registry, the dedupe, the download log — does
nothing, because the form never talks to our server.

### The fix is already written

`docs/jobs-patch/` in **this** repo contains corrected `index.html`,
`thanks.html` and `partnering.html`. They:

- replace `action="https://formsubmit.co/…"` with `action="#"`
- `fetch(FORGE_API + "/api/applications")` instead of a form-to-email service
- handle the server-minted stamp and its failure modes
- point at `https://api.forgemodedevelopment.com`

**They were never applied to `forge-mode-jobs`.** That repo's three files are
277 / 354 / 302 lines different from the patched versions.

### To finish it (three steps, in order)

1. **Apply the patch.** Copy `docs/jobs-patch/*.html` over the three files in
   `forge-mode-jobs` and push. This alone kills the 504: there is no
   third-party form service left to time out.
2. **Deploy the API** at `https://api.forgemodedevelopment.com` (see
   `docs/API_HOSTING.md`). The patched form posts there and only there.
3. **Allow the jobs origin through CORS.** In `server/.env`:
   ```
   FM_CORS_ORIGINS=https://<wherever the jobs pages are served>
   ```
   Production CORS is an explicit allow-list — there is no wildcard — so a
   jobs page on an unlisted origin gets blocked by the browser, not by us.
   Fail-closed by design; the flip side is that forgetting this step looks
   exactly like a broken form.

Until step 2 is done, patching the jobs site first would make it **worse** —
the form would post to a host that does not exist yet — so the order matters:
deploy the API, then apply the patch.

---

## 4. What is genuinely proven, and what is not

**Proven:**

- `npm run test:research-bridge` — 44 checks. Feed, intel, ETag caching,
  auth boundaries, path-traversal refusal, contract-violation handling, the
  GitHub filing path, and every unconfigured/unreachable path.
- The research contract is enforced at the boundary: a drifted factory is
  reported with its specific violations, never rendered.
- Both engines in this repo agree on industry classification, asserted by
  `npm run audit:industries` (29 cases).

**Not proven, do not claim otherwise:**

- No live external payload has crossed yet. Every bridge test uses a mock
  portal. The first real crossing needs `FM_RESEARCH_PORTAL_BASE` and a
  deployed portal.
- The jobs patch has not been applied, so no application has ever reached
  `POST /api/applications` from the live jobs site.
- No research request has ever been filed against the real GitHub repo.

---

## 5. The three things only the owner can do

1. **Deploy the research portal behind auth** and set `FM_RESEARCH_PORTAL_BASE`.
2. **Deploy the API** at `api.forgemodedevelopment.com`, then apply
   `docs/jobs-patch/` to `forge-mode-jobs`.
3. **Decide who runs the research loop** when a request lands — and say so to
   reps, so nobody waits on a promise nobody made.
