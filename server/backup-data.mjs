#!/usr/bin/env node
/* One command that copies every JSON data table into a dated folder and
 * keeps the newest 14. Run on the API host as the service account:
 *
 *     npm run backup:data
 *
 * Environment:
 *     FM_DATA_DIR   — where the live tables live (default: server/data)
 *     FM_BACKUP_DIR — where backups go (default: ./backups, next to the repo)
 *
 * What this protects against: a bad deploy, a corrupt table, a mistaken edit.
 * What it does NOT protect against: losing the machine/volume itself (backups
 * live on the same disk by default — copy the newest folder somewhere else),
 * and unexplained data loss from outside the data directory. Contains salted
 * password hashes — treat the backup folder like a vault (docs/RECOVERY_DRILL.md). */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const KEEP = 14;
const dataDir = process.env.FM_DATA_DIR
  ? path.resolve(process.env.FM_DATA_DIR)
  : path.join(process.cwd(), "server", "data");
const backupRoot = process.env.FM_BACKUP_DIR
  ? path.resolve(process.env.FM_BACKUP_DIR)
  : path.join(process.cwd(), "backups");

if (!fs.existsSync(dataDir)) {
  console.error(`[backup] no data directory at ${dataDir} — nothing backed up.`);
  process.exit(1);
}

const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 19);
let dest = path.join(backupRoot, `backup-${stamp}`);
for (let suffix = 1; fs.existsSync(dest); suffix += 1) {
  dest = path.join(backupRoot, `backup-${stamp}-${suffix}`);
}
fs.mkdirSync(dest, { recursive: true, mode: 0o700 });

let copied = 0;
for (const entry of fs.readdirSync(dataDir)) {
  if (!entry.endsWith(".json")) continue;
  if (/\.(bak|corrupt-|tmp-)/.test(entry)) continue; // crash artifacts, not tables
  fs.copyFileSync(path.join(dataDir, entry), path.join(dest, entry));
  copied += 1;
}
const specSites = path.join(dataDir, "spec-sites");
if (fs.existsSync(specSites)) {
  fs.cpSync(specSites, path.join(dest, "spec-sites"), { recursive: true });
}

const folders = fs.readdirSync(backupRoot, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name.startsWith("backup-"))
  .map((d) => d.name)
  .sort();
while (folders.length > KEEP) {
  const oldest = folders.shift();
  fs.rmSync(path.join(backupRoot, oldest), { recursive: true, force: true });
  console.log(`[backup] pruned ${oldest} (keeping newest ${KEEP})`);
}

console.log(`[backup] ${copied} table(s) copied to ${dest}`);
console.log("[backup] reminder: copy the newest folder somewhere off this disk; a backup on the same disk only guards against a bad file.");
