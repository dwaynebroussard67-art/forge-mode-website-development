/* Regression: a reader must never see a half-written JSON table.
 *
 * The CI failure this guards against (run 52279949603, step "Run npm run
 * test:hiring"):
 *
 *   SyntaxError: Expected double-quoted property name in JSON at position
 *   395 (line 14 column 5)   at JSON.parse
 *   (scripts/test-hiring-journey.mjs:122:31)
 *
 * The hiring test reads server/data/applications.json right after the API
 * answers the application POST. writeJson used to be a plain
 * fs.writeFileSync(file, json): the file is truncated first and filled
 * second, so any reader that lands in that window sees a partial document.
 * Two processes are enough to show it.
 *
 * npm run test:db-atomic
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const self = fileURLToPath(import.meta.url);
const TABLE = 'stress.json';
const RECORDS = 400;

function payload(round) {
  return Array.from({ length: RECORDS }, (_, i) => ({
    id: `A-${String(i).padStart(4, '0')}`,
    round,
    name: `Synthetic applicant ${i}`,
    email: `applicant-${i}@example.invalid`,
    note: 'x'.repeat(120),
  }));
}

/* ── writer child: hammer the table with writes ─────────────────────── */
async function runWriter(dir) {
  process.env.FM_DATA_DIR = dir;
  const { writeJson } = await import('../server/db.mjs');
  for (let round = 0; round < 250; round++) writeJson(TABLE, payload(round));
  fs.writeFileSync(path.join(dir, 'done.marker'), 'ok');
  process.stdout.write('writer-done\n');
}

if (process.argv[2] === '--writer') {
  await runWriter(process.argv[3]);
  process.exit(0);
}

/* ── parent: read continuously while the child writes ───────────────── */
const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'forge-atomic-'));
const file = path.join(dir, TABLE);
process.on('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} });

// seed the table so the first read has something to read
process.env.FM_DATA_DIR = dir;
const { writeJson } = await import('../server/db.mjs');
writeJson(TABLE, payload(-1));

const child = spawn(process.execPath, [self, '--writer', dir], { stdio: ['ignore', 'pipe', 'pipe'] });
let childLog = '';
child.stdout.on('data', (b) => { childLog += b; });
child.stderr.on('data', (b) => { childLog += b; });

let reads = 0;
let parseFailures = 0;
let shortReads = 0;
let firstFailure = '';
const done = new Promise((resolve, reject) => {
  child.once('exit', (code) => (code === 0 ? resolve() : reject(new Error(`writer exited ${code}: ${childLog}`))));
});

// The reader loop is synchronous on purpose: it must sample the file as
// often as it can. It stops on the writer's marker file, so the child's
// exit event can still be handled afterwards.
const marker = path.join(dir, 'done.marker');
const deadline = Date.now() + 20000;
while (!fs.existsSync(marker) && Date.now() < deadline) {
  let text = '';
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    continue; // a rename can leave a moment with no path; that is not a torn read
  }
  reads++;
  try {
    const rows = JSON.parse(text);
    if (!Array.isArray(rows) || rows.length !== RECORDS) shortReads++;
  } catch (error) {
    parseFailures++;
    if (!firstFailure) {
      firstFailure = `${error.message} — file was ${text.length} bytes, ends with ${JSON.stringify(text.slice(-40))}`;
    }
  }
}
await done;

console.log(`reads=${reads} parseFailures=${parseFailures} shortReads=${shortReads}`);
if (parseFailures) console.log(`first failure: ${firstFailure}`);
assert.ok(reads > 50, `only ${reads} reads happened — the check did not run`);
assert.equal(parseFailures, 0, `a reader saw a half-written table ${parseFailures} time(s)`);
assert.equal(shortReads, 0, `a reader saw a table with the wrong record count ${shortReads} time(s)`);
assert.match(childLog, /writer-done/, 'the writer child did not finish');
console.log('PASS atomic table writes: no reader saw a partial or short file');
