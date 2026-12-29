/* One command for the whole shop: API server + Vite dev server.
 *
 *   npm start
 *
 * Zero dependencies. If a port is already taken the other one still starts,
 * and Ctrl-C shuts both down. The site degrades gracefully if the API is down,
 * but running both is what the README describes.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import process from "node:process";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const isWin = process.platform === "win32";

/* Launch Vite through Node directly instead of `npm run dev`: spawning
   npm.cmd from Node >= 20.12 on Windows throws `spawn EINVAL` (the
   .cmd/.bat security restrictions), which killed `npm start` outright
   on Windows machines. Same server, same port, no shell involved. */
const viteBin = path.join(ROOT, "node_modules", "vite", "bin", "vite.js");
if (!existsSync(viteBin)) {
  process.stderr.write(
    "[site] Vite not found — run `npm install` first, then `npm start` again.\n"
  );
  process.exit(1);
}

const jobs = [
  { name: "api", color: "\x1b[38;5;208m", cmd: process.execPath, args: [path.join(ROOT, "server", "index.mjs")] },
  { name: "site", color: "\x1b[38;5;39m", cmd: process.execPath, args: [viteBin] },
];

const children = [];
let shuttingDown = false;

function prefix(job) {
  return `${job.color}[${job.name}]\x1b[0m `;
}

function pipe(job, stream) {
  let buf = "";
  stream.setEncoding("utf8");
  stream.on("data", (chunk) => {
    buf += chunk;
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) process.stdout.write(prefix(job) + line + "\n");
  });
}

for (const job of jobs) {
  const child = spawn(job.cmd, job.args, {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
    env: process.env,
  });
  pipe(job, child.stdout);
  pipe(job, child.stderr);
  child.on("exit", (code, signal) => {
    if (shuttingDown) return;
    process.stdout.write(`${prefix(job)}exited (code ${code ?? signal}) — the site keeps running without it.\n`);
    if (job.name === "site") shutdown(code ?? 1);
  });
  child.on("error", (err) => {
    process.stdout.write(`${prefix(job)}could not start: ${err.message}\n`);
    if (job.name === "site") shutdown(1);
  });
  children.push(child);
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const c of children) {
    try {
      c.kill(isWin ? undefined : "SIGTERM");
    } catch {
      /* already gone */
    }
  }
  setTimeout(() => process.exit(code), 400);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

process.stdout.write(
  "\x1b[38;5;208m Forge Mode \x1b[0m— site on http://localhost:5173, api on http://localhost:8787\n"
);
