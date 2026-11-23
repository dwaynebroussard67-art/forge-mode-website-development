#!/usr/bin/env node
/* Deterministic secret scan over TRACKED files.
 *
 * Why this exists: docs/SECRET_HYGIENE_REPORT.md requires a maintained
 * scanner in normal CI rather than a one-off audit. This is deliberately a
 * high-confidence pattern scan — it has no entropy heuristics, so it should
 * not produce false-positive floods — and it never prints the matched
 * secret, only the file, line and detector class. It complements (not
 * replaces) a full history scan, which is documented in the same report.
 *
 * Exits 1 when any pattern matches. Run locally with: npm run secret:scan
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const MAX_FILE_BYTES = 2 * 1024 * 1024;

/* pattern -> detector name. Keep this list to credentials whose leak is
 * unambiguous; generic words like "secret" or "token" belong to humans. */
const PATTERNS = [
  [/sk_live_[0-9A-Za-z]{10,}/, "stripe-live-secret-key"],
  [/sk_test_[0-9A-Za-z]{16,}/, "stripe-test-secret-key"],
  [/rk_live_[0-9A-Za-z]{10,}/, "stripe-live-restricted-key"],
  [/whsec_[0-9A-Za-z]{10,}/, "stripe-webhook-signing-secret"],
  [/ghp_[0-9A-Za-z]{20,}/, "github-personal-access-token"],
  [/gho_[0-9A-Za-z]{20,}/, "github-oauth-token"],
  [/ghu_[0-9A-Za-z]{20,}/, "github-user-token"],
  [/ghs_[0-9A-Za-z]{20,}/, "github-server-token"],
  [/ghr_[0-9A-Za-z]{20,}/, "github-refresh-token"],
  [/github_pat_[0-9A-Za-z_]{20,}/, "github-fine-grained-token"],
  [/xox[baprs]-[0-9A-Za-z-]{10,}/, "slack-token"],
  [/AKIA[0-9A-Z]{16}/, "aws-access-key-id"],
  [/ASIA[0-9A-Z]{16}/, "aws-temporary-access-key-id"],
  [/AIza[0-9A-Za-z_-]{30,}/, "google-api-key"],
  [/-----BEGIN (RSA |EC |OPENSSH |PGP |DSA )?PRIVATE KEY-----/, "private-key-block"],
];

/* Files that legitimately contain credential-shaped fixture strings in this
 * repository. Everything else is in scope. */
const ALLOWLIST = new Set([
  "scripts/secret-scan.mjs", // this file lists the patterns themselves
]);

const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  .split("\0")
  .filter(Boolean);

const findings = [];
for (const file of tracked) {
  if (ALLOWLIST.has(file)) continue;
  let stat;
  try { stat = fs.statSync(file); } catch { continue; }
  if (!stat.isFile() || stat.size > MAX_FILE_BYTES) continue;
  let buf;
  try { buf = fs.readFileSync(file); } catch { continue; }
  /* binary sniff: a NUL byte in the first 8 KiB means not text */
  if (buf.subarray(0, 8192).includes(0)) continue;
  const text = buf.toString("utf8");
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    for (const [pattern, detector] of PATTERNS) {
      if (pattern.test(lines[i])) {
        findings.push({ file, line: i + 1, detector });
      }
    }
  }
}

if (findings.length) {
  console.error(`secret-scan: ${findings.length} finding(s) in tracked files:`);
  for (const f of findings) {
    console.error(`  ${f.file}:${f.line}\t${f.detector}`);
  }
  console.error("Do NOT commit credentials. Rotate any real credential, then purge it from history.");
  process.exit(1);
}
console.log(`secret-scan: no high-confidence secrets in ${tracked.length} tracked files.`);
