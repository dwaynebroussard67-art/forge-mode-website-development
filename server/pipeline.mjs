/* The overnight target pipeline (dossier §4).
 *
 * Every night (FM_PIPELINE_TIME, default 01:00) for each queued target:
 *   1. organize rep-supplied notes and checkboxes; optional local-model
 *      text is a draft, not independent web research or verification
 *   2. build an unofficial concept site with the Forge Mode engine
 *   3. generate draft call-prep notes from the supplied information
 *   4. flip the row to ready with specSiteUrl + pitchNotes attached
 *
 * The soft mark: any target that hit ready and never got an outcome by
 * the next morning's run rolls to no_contact — a private capacity
 * signal for D, never a rep-facing strike. Default window 24h from
 * readyAt; FM_TARGET_TTL_HOURS changes it (48 = the dossier's alternate).
 * A packet a rep has downloaded is not on that clock. It rolls only after
 * FM_DOWNLOAD_TTL_DAYS (default 7) from downloadedAt, so a rep can still
 * log the sale.
 *
 * Self-sourced targets skip the research step; same build pipeline.   */
import { readJson, writeJson, uid } from "./db.mjs";
import { buildSpecSite, buildPitchNotes, detectIndustry } from "./specSite.mjs";

export const PIPELINE_TIME = () => {
  const m = String(process.env.FM_PIPELINE_TIME || "01:00").match(/^(\d{1,2}):(\d{2})$/);
  const h = m ? Math.min(23, parseInt(m[1], 10)) : 1;
  const min = m ? Math.min(59, parseInt(m[2], 10)) : 0;
  return { h, min };
};
export const TARGET_TTL_MS = () => Math.max(1, Number(process.env.FM_TARGET_TTL_HOURS) || 24) * 60 * 60 * 1000;

/* ── organize operator-supplied notes (step 1) ──────────────────────
 * The pipeline performs no external search. If a local model is
 * configured, it can draft a summary from the rep's notes; otherwise
 * it uses those notes directly. The rep's three checkboxes are
 * assertions, not verified findings. Contact information is copied
 * only from submitted fields; generated text is not a source.       */
async function draftTargetNotes(t) {
  const boxes = {
    privatelyOwned: !!t.privatelyOwned,
    established: !!t.established,
    weakWebPresence: !!t.weakWebPresence,
  };
  let summary = t.notes
    ? `${t.businessName}${t.city ? ` (${t.city})` : ""} — ${t.notes}`
    : `${t.businessName}${t.city ? ` (${t.city})` : ""} — queued by rep; notes and qualification boxes are unverified.`;
  let webPresenceNotes = "";
  if (process.env.FM_MODEL_URL && t.source === "auto") {
    try {
      const r = await fetch(process.env.FM_MODEL_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: process.env.FM_MODEL_NAME || "local",
          messages: [{
            role: "user",
            content: `You are a drafting assistant, not a researcher. You have no web search or independent sources. Use ONLY the operator-supplied notes below; do not infer ownership, age, contact details, current website, customer needs, or any other facts. Return ONLY valid JSON: {"summary":"brief restatement of the supplied notes; say 'not verified' when evidence is absent","webPresenceNotes":"copy an explicit web-presence detail from the supplied notes or write 'Not verified by this tool'"}. Do not invent phone numbers, owner names, dates, prices, reviews, or claims.\nOPERATOR-SUPPLIED TARGET: ${JSON.stringify({ name: t.businessName, city: t.city, industry: t.industry, notes: t.notes })}`,
          }],
          temperature: 0.6,
        }),
        signal: AbortSignal.timeout(30000),
      });
      if (r.ok) {
        const j = await r.json();
        const parsed = JSON.parse((j?.choices?.[0]?.message?.content || "").replace(/```json|```/g, "").trim());
        if (parsed.summary) summary = String(parsed.summary).slice(0, 500);
        if (parsed.webPresenceNotes) webPresenceNotes = String(parsed.webPresenceNotes).slice(0, 300);
      }
    } catch {
      /* offline engine already has it covered */
    }
  }
  return { summary, webPresenceNotes, ...boxes };
}

/** Build one target end-to-end (operator-note draft → concept site → pitch notes). */
export async function buildTarget(t, { useModel = true } = {}) {
  const prevModel = process.env.FM_MODEL_URL;
  if (!useModel) delete process.env.FM_MODEL_URL; // seeds stay deterministic
  try {
    const research = t.source === "self_sourced"
      ? {
          summary: t.notes || "Self-sourced — the rep knows this business.",
          webPresenceNotes: "",
          privatelyOwned: t.privatelyOwned !== false,
          established: t.established !== false,
          weakWebPresence: t.weakWebPresence !== false,
        }
      : await draftTargetNotes(t);
    const built = await buildSpecSite({
      id: t.id,
      businessName: t.businessName,
      city: t.city,
      industry: t.industry || detectIndustry(t.businessName, ""),
      notes: t.notes,
      words: "",
      address: t.address,
      phone: t.phone,
      email: t.email,
    });
    const pitchNotes = await buildPitchNotes({
      ...t,
      research,
    });
    return { research, specSiteUrl: built.url, pitchNotes };
  } finally {
    if (!useModel && prevModel) process.env.FM_MODEL_URL = prevModel;
  }
}

/* ── the nightly run ──────────────────────────────────────────────── */
/** Downloaded packets get a longer window: a rep may still be working them. */
export const DOWNLOAD_TTL_MS = () => Math.max(1, Number(process.env.FM_DOWNLOAD_TTL_DAYS) || 7) * 24 * 60 * 60 * 1000;

/** The soft mark. Pure: mutates `list` and returns how many rows rolled.
 *  - `ready` with no outcome after the ready window rolls to no_contact.
 *  - `downloaded` (a packet a rep pulled) rolls only after the download
 *    window, measured from downloadedAt. Rolling it after 24h would hide a
 *    lead the rep is still working and block their sale.                  */
export function rollStaleTargets(list, now, { readyTtlMs = TARGET_TTL_MS(), downloadTtlMs = DOWNLOAD_TTL_MS() } = {}) {
  let rolled = 0;
  for (const t of list) {
    if (t.status === "ready" && t.readyAt && now - new Date(t.readyAt).getTime() > readyTtlMs) {
      t.status = "no_contact";
      t.rolledAt = new Date(now).toISOString();
      rolled++;
    } else if (t.status === "downloaded" && (t.downloadedAt || t.readyAt) && now - new Date(t.downloadedAt || t.readyAt).getTime() > downloadTtlMs) {
      t.status = "no_contact";
      t.rolledAt = new Date(now).toISOString();
      rolled++;
    }
  }
  return rolled;
}

/** Apply finished builds to a freshly read list. Only rows still `queued`
 *  take a result. Anything a rep or the owner changed during the run wins.
 *  Returns how many rows became ready.                                     */
export function applyBuildPatches(list, patches) {
  let ready = 0;
  for (const [id, fields] of patches) {
    const row = list.find((x) => x.id === id);
    if (!row || row.status !== "queued") continue;
    Object.assign(row, fields);
    if (fields.status === "ready") ready++;
  }
  return ready;
}

export async function runPipeline({ trigger = "scheduled" } = {}) {
  const now = Date.now();
  // Snapshot only to pick work. Builds take real time, so the API can write
  // during them. Results are merged into a fresh read, never this snapshot.
  const snapshot = readJson("targets.json", []);
  const work = (Array.isArray(snapshot) ? snapshot : []).filter((t) => t.status === "queued");
  const patches = new Map();

  for (const t of work) {
    try {
      const out = await buildTarget(t);
      patches.set(t.id, {
        research: out.research,
        specSiteUrl: out.specSiteUrl,
        pitchNotes: out.pitchNotes,
        contactInfo: {
          owner: t.owner || "",
          phone: t.phone || "",
          email: t.email || "",
          address: t.address || "",
          // Presence of operator-supplied contact details is not verification.
          verified: false,
        },
        builtAt: new Date(now).toISOString(),
        readyAt: new Date(now).toISOString(),
        status: "ready",
      });
    } catch (e) {
      // never leave a rep staring at a half-built row; retry on the next run
      patches.set(t.id, { status: "queued", lastBuildError: String(e?.message || e).slice(0, 300) });
    }
  }

  // Read, change, and write with no await in between. The API cannot
  // interleave with this block, so nothing it wrote is lost.
  const fresh = readJson("targets.json", []);
  const list = Array.isArray(fresh) ? fresh : [];
  const built = applyBuildPatches(list, patches);
  const rolled = rollStaleTargets(list, now);
  writeJson("targets.json", list);

  const run = {
    at: new Date(now).toISOString(),
    trigger,
    built,
    rolled,
    recovered: 0,
  };
  const runs = readJson("pipeline_runs.json", []);
  const runList = Array.isArray(runs) ? runs : [];
  runList.unshift(run);
  writeJson("pipeline_runs.json", runList.slice(0, 100));
  return run;
}

/** The public-safe shape of a target — what a rep's queue may see.
 * Contact info + pitch notes only leave the server inside the packet. */
export function queueView(t, { admin = false } = {}) {
  const contactInfo = t.contactInfo
    ? { ...t.contactInfo, verified: false }
    : null; // No automated contact-verification flow exists.
  const base = {
    id: t.id,
    repId: t.repId,
    businessName: t.businessName,
    city: t.city || "",
    industry: t.industry || "",
    notes: t.notes || "",
    source: t.source,
    status: t.status,
    specSiteUrl: t.specSiteUrl || "",
    requestedAt: t.requestedAt,
    builtAt: t.builtAt || null,
    readyAt: t.readyAt || null,
    downloadedAt: t.downloadedAt || null,
    outcomeLoggedAt: t.outcomeLoggedAt || null,
  };
  if (!admin) {
    // dossier §4: queued/building never show, no_contact is private to D
    if (["queued", "building", "no_contact"].includes(t.status)) return null;
    // ready targets show only the business name + spec site — no contact details
    if (t.status === "ready") return base;
    // downloaded + outcomes carry the packet the rep already committed to
    return { ...base, contactInfo, pitchNotes: t.pitchNotes || "" };
  }
  return {
    ...base,
    contactInfo,
    research: t.research || null,
    pitchNotes: t.pitchNotes || "",
    rolledAt: t.rolledAt || null,
    outcomeNote: t.outcomeNote || "",
    lastBuildError: t.lastBuildError || null,
  };
}

/* ── scheduler: once per day, after PIPELINE_TIME ─────────────────── */
export function nextRunAt(from = new Date()) {
  const { h, min } = PIPELINE_TIME();
  const next = new Date(from);
  next.setHours(h, min, 0, 0);
  if (next.getTime() <= from.getTime()) next.setDate(next.getDate() + 1);
  return next;
}

export function startPipelineScheduler() {
  const tickMs = 60 * 1000;
  const runKey = () => {
    const { h, min } = PIPELINE_TIME();
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}-${h}:${min}`;
  };
  let lastKey = null;
  console.log(`[pipeline] overnight run scheduled daily at ${String(PIPELINE_TIME().h).padStart(2, "0")}:${String(PIPELINE_TIME().min).padStart(2, "0")} (FM_PIPELINE_TIME) · target TTL ${TARGET_TTL_MS() / 3600000}h (FM_TARGET_TTL_HOURS)`);
  setInterval(async () => {
    const now = new Date();
    const { h, min } = PIPELINE_TIME();
    const past = now.getHours() > h || (now.getHours() === h && now.getMinutes() >= min);
    const key = runKey();
    if (past && lastKey !== key) {
      lastKey = key;
      try {
        const run = await runPipeline({ trigger: "scheduled" });
        console.log(`[pipeline] nightly run: built ${run.built}, rolled ${run.rolled}, recovered ${run.recovered}`);
      } catch (e) {
        console.error("[pipeline] nightly run failed", e);
      }
    }
  }, tickMs);
}

export function pipelineStatus() {
  const runs = readJson("pipeline_runs.json", []);
  const runList = Array.isArray(runs) ? runs : [];
  const targets = readJson("targets.json", []);
  const list = Array.isArray(targets) ? targets : [];
  return {
    nextRunAt: nextRunAt().toISOString(),
    lastRunAt: runList[0]?.at || null,
    lastRun: runList[0] || null,
    queued: list.filter((t) => t.status === "queued" || t.status === "building").length,
  };
}

/** New target row from a rep's entry (dossier §4 trigger + self-sourced). */
export function newTarget(repId, entry, source) {
  const now = new Date().toISOString();
  return {
    id: uid("T"),
    repId,
    businessName: String(entry.businessName || "").trim().slice(0, 160),
    city: String(entry.city || "").trim().slice(0, 80),
    industry: String(entry.industry || "").trim().slice(0, 80),
    notes: String(entry.notes || "").trim().slice(0, 1000),
    owner: String(entry.owner || "").trim().slice(0, 80),
    phone: String(entry.phone || "").trim().slice(0, 40),
    email: String(entry.email || "").trim().slice(0, 120),
    address: String(entry.address || "").trim().slice(0, 200),
    privatelyOwned: entry.privatelyOwned === true,
    established: entry.established === true,
    weakWebPresence: entry.weakWebPresence === true,
    research: null,
    contactInfo: null,
    specSiteUrl: "",
    pitchNotes: "",
    source: source === "self_sourced" ? "self_sourced" : source === "demo" ? "demo" : "auto",
    status: "queued",
    requestedAt: now,
    builtAt: null,
    readyAt: null,
    downloadedAt: null,
    outcomeLoggedAt: null,
    outcomeNote: "",
  };
}
