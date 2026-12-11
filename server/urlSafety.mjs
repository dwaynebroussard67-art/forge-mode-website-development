/* SSRF-safe outbound fetch for Sentinel and the Sentinel public scan.
 *
 * Everything in this module treats the remote host as hostile:
 *   - only http/https, no credentials in the URL, standard ports only
 *   - DNS answers are pinned for the connection (no re-resolution between
 *     validation and use), and every answer must be a public address
 *   - private, reserved, documentation, loopback, link-local, CGNAT and
 *     IPv6-tunnelling ranges are refused
 *   - redirects are re-validated up to a cap; response bodies are size-capped
 *   - POSTs for webhooks/deploy hooks never follow redirects
 *
 * FM_SENTINEL_ALLOW_ORIGINS is an operator-only escape hatch for monitoring a
 * self-hosted site (or exercising the service in tests). It is read from the
 * environment at module load and can never be extended by a request body, so
 * it does not reopen the SSRF hole the public scan endpoint closes.
 *
 * Extracted from index.mjs so the boundary can be unit-tested on its own
 * (scripts/test-url-safety.mjs). */
import http from "node:http";
import https from "node:https";
import { lookup as dnsLookup } from "node:dns/promises";
import { isIP } from "node:net";
import { requestError } from "./requestError.mjs";

const MAX_REMOTE_HTML_BYTES = 2 * 1024 * 1024;
const REMOTE_FETCH_TIMEOUT_MS = 8_000;

function publicIPv4(address) {
  const parts = address.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && ((b === 0 && (c === 0 || c === 2)) || b === 168)) return false;
  if (a === 192 && b === 88 && c === 99) return false;
  if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  return true;
}

function expandedIPv6(address) {
  let value = address.toLowerCase().split("%")[0];
  if (value.includes(".")) {
    const splitAt = value.lastIndexOf(":");
    const v4 = value.slice(splitAt + 1);
    if (isIP(v4) !== 4) return null;
    const [a, b, c, d] = v4.split(".").map(Number);
    value = `${value.slice(0, splitAt)}:${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const halves = value.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const fill = 8 - left.length - right.length;
  if (fill < 0 || (halves.length === 1 && fill !== 0)) return null;
  const groups = [...left, ...Array(fill).fill("0"), ...right].map((part) => Number.parseInt(part || "0", 16));
  return groups.length === 8 && groups.every((n) => Number.isInteger(n) && n >= 0 && n <= 0xffff) ? groups : null;
}

function publicAddress(address) {
  const family = isIP(address);
  if (family === 4) return publicIPv4(address);
  if (family !== 6) return false;
  const groups = expandedIPv6(address);
  if (!groups) return false;
  const [first, second] = groups;
  // Allow only global-unicast 2000::/3; exclude documentation, Teredo and 6to4.
  if (first < 0x2000 || first > 0x3fff) return false;
  if ((first === 0x2001 && (second === 0 || second === 0x0db8)) || first === 0x2002) return false;
  return true;
}

function remoteUrl(input) {
  if (typeof input !== "string" || input.length > 2048) throw requestError(400, "invalid-url");
  let url;
  try { url = new URL(input); } catch { throw requestError(400, "invalid-url"); }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw requestError(400, "unsupported-url");
  if ((url.protocol === "http:" && url.port && url.port !== "80") || (url.protocol === "https:" && url.port && url.port !== "443")) throw requestError(400, "unsupported-port");
  url.hash = "";
  return url;
}

async function lookupPublicHost(host, deadline) {
  const normalized = host.replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();
  if (!normalized || normalized === "localhost" || normalized.endsWith(".localhost") || normalized.endsWith(".local") || normalized.endsWith(".internal")) {
    throw requestError(400, "private-host-blocked");
  }
  const family = isIP(normalized);
  let answers;
  if (family) answers = [{ address: normalized, family }];
  else {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw requestError(504, "fetch-timeout");
    let timer;
    try {
      answers = await Promise.race([
        dnsLookup(normalized, { all: true, verbatim: true }),
        new Promise((_, reject) => { timer = setTimeout(() => reject(requestError(504, "fetch-timeout")), remaining); }),
      ]);
    } finally { clearTimeout(timer); }
  }
  if (!Array.isArray(answers) || answers.length === 0 || answers.some((answer) => !publicAddress(answer.address))) {
    throw requestError(400, "private-address-blocked");
  }
  return { host: normalized, address: answers[0].address, family: answers[0].family };
}

function requestRemoteHtml(url, pinned, deadline) {
  return new Promise((resolve, reject) => {
    const transport = url.protocol === "https:" ? https : http;
    const remaining = deadline - Date.now();
    if (remaining <= 0) return reject(requestError(504, "fetch-timeout"));
    const isLiteral = isIP(pinned.host) !== 0;
    const req = transport.request({
      protocol: url.protocol,
      hostname: pinned.host,
      port: url.port || (url.protocol === "https:" ? 443 : 80),
      path: `${url.pathname || "/"}${url.search}`,
      method: "GET",
      headers: { accept: "text/html,application/xhtml+xml,text/plain;q=0.8", "user-agent": "ForgeMode-Sentinel/1.0" },
      lookup: (_hostname, _options, callback) => callback(null, pinned.address, pinned.family),
      ...(url.protocol === "https:" && !isLiteral ? { servername: pinned.host } : {}),
    }, (response) => {
      const status = Number(response.statusCode || 0);
      const location = response.headers.location;
      if ([301, 302, 303, 307, 308].includes(status) && location) {
        response.resume();
        return resolve({ redirect: location });
      }
      if (status < 200 || status >= 300) {
        response.resume();
        return reject(requestError(502, "remote-site-unavailable"));
      }
      const contentType = String(response.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
      if (!["text/html", "application/xhtml+xml", "text/plain"].includes(contentType)) {
        response.destroy();
        return reject(requestError(415, "remote-content-not-html"));
      }
      const length = Number(response.headers["content-length"] || 0);
      if (length > MAX_REMOTE_HTML_BYTES) {
        response.destroy();
        return reject(requestError(413, "remote-content-too-large"));
      }
      const chunks = [];
      let size = 0;
      response.on("data", (chunk) => {
        size += chunk.length;
        if (size > MAX_REMOTE_HTML_BYTES) {
          response.destroy(requestError(413, "remote-content-too-large"));
          req.destroy();
        } else chunks.push(chunk);
      });
      response.on("end", () => resolve({ html: Buffer.concat(chunks, size).toString("utf8") }));
      response.on("error", reject);
    });
    const timer = setTimeout(() => req.destroy(requestError(504, "fetch-timeout")), remaining);
    req.on("error", (err) => { clearTimeout(timer); reject(err?.statusCode ? err : requestError(502, "remote-site-unavailable")); });
    req.on("close", () => clearTimeout(timer));
    req.end();
  });
}

async function fetchPublicHtml(input) {
  const deadline = Date.now() + REMOTE_FETCH_TIMEOUT_MS;
  let current = remoteUrl(input);
  for (let redirects = 0; redirects <= 3; redirects++) {
    const pinned = await lookupPublicHost(current.hostname, deadline);
    const result = await requestRemoteHtml(current, pinned, deadline);
    if (result.html !== undefined) return result.html;
    if (redirects === 3) throw requestError(400, "too-many-redirects");
    try { current = remoteUrl(new URL(result.redirect, current).href); }
    catch (err) { if (err?.statusCode) throw err; throw requestError(400, "invalid-redirect"); }
  }
  throw requestError(400, "too-many-redirects");
}

/* ── outbound requests for Sentinel monitoring ──────────────────────
 * Scans and verification reuse fetchPublicHtml (redirect-aware, DNS-pinned,
 * private/reserved ranges rejected). Deploy hooks and alert webhooks need
 * POST, so the same pinned-lookup approach is repeated here for JSON.
 *
 * FM_SENTINEL_ALLOW_ORIGINS is an operator-only escape hatch for monitoring a
 * self-hosted site (or exercising the service in tests). It is read from the
 * environment at boot and can never be extended by a request body, so it does
 * not reopen the SSRF hole the public scan endpoint closes. */
const SENTINEL_ALLOW_ORIGINS = new Set(
  String(process.env.FM_SENTINEL_ALLOW_ORIGINS || "")
    .split(",").map((entry) => entry.trim()).filter(Boolean)
    .map((entry) => { try { return new URL(entry).origin; } catch { return ""; } })
    .filter(Boolean)
);
const sentinelOriginAllowed = (value) => {
  try { return SENTINEL_ALLOW_ORIGINS.has(new URL(value).origin); } catch { return false; }
};

async function fetchSentinelText(input) {
  if (sentinelOriginAllowed(input)) {
    const response = await fetch(input, {
      redirect: "follow",
      headers: { accept: "text/html,application/xhtml+xml,text/plain;q=0.8" },
      signal: AbortSignal.timeout(REMOTE_FETCH_TIMEOUT_MS),
    });
    if (!response.ok) throw requestError(502, "remote-site-unavailable");
    const text = await response.text();
    if (Buffer.byteLength(text, "utf8") > MAX_REMOTE_HTML_BYTES) throw requestError(413, "remote-content-too-large");
    return text;
  }
  return fetchPublicHtml(input);
}

function remoteJsonUrl(input) {
  const url = new URL(input);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw requestError(400, "invalid-webhook-url");
  return url;
}

async function postSentinelJson(input, body, headers = {}) {
  const url = remoteJsonUrl(input);
  if (sentinelOriginAllowed(url.href)) {
    const response = await fetch(url.href, {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": "ForgeMode-Sentinel/1.0", ...headers },
      body,
      signal: AbortSignal.timeout(REMOTE_FETCH_TIMEOUT_MS),
    });
    const text = await response.text().catch(() => "");
    return { ok: response.ok, status: response.status, error: response.ok ? null : `http-${response.status}`, body: text.slice(0, 2000) };
  }
  const deadline = Date.now() + REMOTE_FETCH_TIMEOUT_MS;
  /* POSTs do not follow redirects: a deploy hook is the endpoint the customer
   * configured, and following a 307 would let a compromised host aim our
   * payload somewhere else. */
  const current = url;
  {
    const pinned = await lookupPublicHost(current.hostname, deadline);
    const result = await new Promise((resolve, reject) => {
      const remaining = deadline - Date.now();
      if (remaining <= 0) return reject(requestError(504, "fetch-timeout"));
      const transport = current.protocol === "https:" ? https : http;
      const payload = Buffer.from(body, "utf8");
      const req = transport.request({
        protocol: current.protocol,
        hostname: pinned.host,
        port: current.port || (current.protocol === "https:" ? 443 : 80),
        path: `${current.pathname || "/"}${current.search}`,
        method: "POST",
        headers: {
          "content-type": "application/json",
          "content-length": String(payload.length),
          "user-agent": "ForgeMode-Sentinel/1.0",
          ...headers,
        },
        lookup: (_hostname, _options, callback) => callback(null, pinned.address, pinned.family),
        ...(current.protocol === "https:" && isIP(pinned.host) === 0 ? { servername: pinned.host } : {}),
      }, (response) => {
        const status = Number(response.statusCode || 0);
        response.resume();
        resolve({ ok: status >= 200 && status < 300, status, error: status >= 200 && status < 300 ? null : `http-${status}` });
      });
      const timer = setTimeout(() => req.destroy(requestError(504, "fetch-timeout")), remaining);
      req.on("error", (error) => { clearTimeout(timer); reject(error?.statusCode ? error : requestError(502, "webhook-unreachable")); });
      req.on("close", () => clearTimeout(timer));
      req.end(payload);
    });
    return result;
  }
}

export {
  MAX_REMOTE_HTML_BYTES,
  REMOTE_FETCH_TIMEOUT_MS,
  publicIPv4,
  expandedIPv6,
  publicAddress,
  remoteUrl,
  lookupPublicHost,
  requestRemoteHtml,
  fetchPublicHtml,
  sentinelOriginAllowed,
  fetchSentinelText,
  remoteJsonUrl,
  postSentinelJson,
};
