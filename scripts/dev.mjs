/* One command for the whole shop: API server + Vite dev server.
 *
 *   npm start
 *
 * Zero dependencies. If a port is already taken the other one still starts,
 * and Ctrl-C shuts both down. The site degrades gracefully if the API is down,
 * but running both is what the README describes.
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import process from "node:process";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const isWin = process.platform === "win32";
const npm = isWin ? "npm.cmd" : "npm";

/* node_modules/ is gitignored, so a fresh clone (or a fresh workspace) has no
 * dependencies — Vite can't start and the browser gets a blank shell where
 * every button is dead. Install for the user instead of failing silently. */
const viteBin = path.join(ROOT, "node_modules", "vite");
if (!fs.existsSync(viteBin)) {
  process.stdout.write("\x1b[38;5;208m[setup]\x1b[0m no node_modules — running `npm install` first…\n");
  const install = spawnSync(npm, ["install", "--no-audit", "--no-fund"], {
    cwd: ROOT,
    stdio: "inherit",
    shell: isWin,
  });
  if (install.status !== 0 || !fs.existsSync(viteBin)) {
    process.stdout.write(
      "\x1b[31m[setup]\x1b[0m install failed. Nothing will work until it succeeds — run `npm install` by hand and read the error above.\n"
    );
    process.exit(1);
  }
  process.stdout.write("\x1b[32m[setup]\x1b[0m dependencies installed.\n");
}

const jobs = [
  { name: "api", color: "\x1b[38;5;208m", cmd: process.execPath, args: ["server/index.mjs"] },
  { name: "site", color: "\x1b[38;5;39m", cmd: npm, args: ["run", "dev"] },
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
