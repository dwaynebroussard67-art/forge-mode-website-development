/* Training program logic (dossier §5, §5a).
 *
 * The gate — completing training does NOT auto-promote. All modules
 * complete (or the first verified sale, or day 60 — whichever comes
 * first, the dossier's stated default) flips the account to
 * training_complete, which unlocks exactly one thing: the scheduled
 * call with D. The role only flips to rep when D clicks Approve on
 * that call.                                                            */
import { readJson, writeJson, users, saveUsers, findUser } from "./db.mjs";
import { SEED_MODULES } from "./seed/trainingModules.mjs";

/** Days after approval when the calendar alone opens the gate. */
export const TRAINING_DAYS = 60;

export function modules() {
  const rows = readJson("training_modules.json", []);
  if (!Array.isArray(rows) || rows.length === 0) {
    writeJson("training_modules.json", SEED_MODULES);
    return [...SEED_MODULES];
  }

  // Existing installs may have the original, incorrect same-day wording in
  // their JSON snapshot. Refresh only those untouched policy modules; custom
  // modules and normal staff edits remain intact.
  const seeded = new Map(SEED_MODULES.map((m) => [m.id, m]));
  let changed = false;
  const migrated = rows.map((row) => {
    const source = seeded.get(row.id);
    const oldPolicy = /same-day bonus|walking away costs you the same-day/i.test(String(row.content || ""));
    if (!source || !oldPolicy) return row;
    changed = true;
    return { ...row, content: source.content, summary: source.summary, title: source.title };
  });
  if (changed) writeJson("training_modules.json", migrated);
  return migrated;
}

export function sortedModules() {
  return modules().sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.dayNumber ?? 0) - (b.dayNumber ?? 0));
}

export function progressFor(userId) {
  const rows = readJson("training_progress.json", []);
  return (Array.isArray(rows) ? rows : []).filter((r) => r.userId === userId);
}

export function setProgress(userId, moduleId, note) {
  const rows = readJson("training_progress.json", []);
  const list = Array.isArray(rows) ? rows : [];
  const i = list.findIndex((r) => r.userId === userId && r.moduleId === moduleId);
  const row = {
    userId,
    moduleId,
    completedAt: new Date().toISOString(),
    note: String(note || "").trim().slice(0, 2000),
  };
  if (i >= 0) list[i] = row;
  else list.push(row);
  writeJson("training_progress.json", list);
  return row;
}

export function clearProgress(userId, moduleId) {
  const rows = readJson("training_progress.json", []);
  const list = Array.isArray(rows) ? rows : [];
  const next = list.filter((r) => !(r.userId === userId && r.moduleId === moduleId));
  writeJson("training_progress.json", next);
  return next.length !== list.length;
}

export function gifts() {
  const rows = readJson("gifts.json", []);
  return Array.isArray(rows) ? rows : [];
}
export function giftFor(userId) {
  return gifts().find((g) => g.userId === userId) || null;
}
export function saveGift(gift) {
  const rows = gifts();
  const i = rows.findIndex((g) => g.id === gift.id || g.userId === gift.userId);
  if (i >= 0) rows[i] = gift;
  else rows.push(gift);
  writeJson("gifts.json", rows);
  return gift;
}

/* A sale counts as verified when D marks it paid (money landed). */
function hasVerifiedSale(userId) {
  const sales = readJson("sales.json", []);
  return (Array.isArray(sales) ? sales : []).some((s) => s.repId === userId && s.paidAt);
}

/**
 * The gate check. Runs after any progress change, any paid sale, and on
 * training-state reads (for the day-60 calendar trigger). Only ever
 * SETS trainingCompletedAt, never clears it. Returns the account.
 */
export function checkTrainingGate(user) {
  const acct = typeof user === "string" ? findUser(user) : user;
  if (!acct || acct.role !== "trainee" || acct.trainingCompletedAt) return acct;

  const mods = sortedModules();
  const done = new Set(progressFor(acct.user).map((r) => r.moduleId));
  const allComplete = mods.length > 0 && mods.every((m) => done.has(m.id));
  const day60 =
    acct.approvedAt &&
    Date.now() - new Date(acct.approvedAt).getTime() >= TRAINING_DAYS * 24 * 60 * 60 * 1000;

  if (allComplete || day60 || hasVerifiedSale(acct.user)) {
    const accounts = users();
    const hit = accounts.find((a) => a.user === acct.user);
    if (hit && !hit.trainingCompletedAt) {
      hit.trainingCompletedAt = new Date().toISOString();
      saveUsers(accounts);
      return hit;
    }
    return hit || acct;
  }
  return acct;
}
