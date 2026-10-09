/* The server/.env loader, shared by the API and the small operator scripts
 * (`npm run notify:test`) so both read settings exactly the same way.
 * Real environment variables always win — a deploy platform's value is never
 * shadowed by a stale line in a local file.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export function envFilePath() {
  return path.join(here, ".env");
}

export function loadEnvFile(target = process.env) {
  try {
    const file = envFilePath();
    if (!fs.existsSync(file)) return false;
    for (const line of fs.readFileSync(file, "utf8").split("\n")) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
      if (match && !target[match[1]]) target[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
    return true;
  } catch {
    return false;
  }
}
