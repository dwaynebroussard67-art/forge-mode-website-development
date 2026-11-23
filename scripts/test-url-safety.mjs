#!/usr/bin/env node
/* Unit tests for server/urlSafety.mjs — the SSRF boundary.
 *
 * Offline and deterministic: no DNS lookups are performed (literal IPs and
 * non-resolving blocked hostnames only) and no sockets are opened except for
 * the negative-path assertions against 127.0.0.1, which must be refused
 * before any connection is attempted.
 */
import assert from "node:assert/strict";
import process from "node:process";

/* The Sentinel allow-list is read at module load; set it before importing. */
process.env.FM_SENTINEL_ALLOW_ORIGINS = "https://self-hosted.example.internal, not-a-url";
const urlSafety = await import("../server/urlSafety.mjs");
const {
  publicIPv4,
  publicAddress,
  remoteUrl,
  lookupPublicHost,
  fetchPublicHtml,
  sentinelOriginAllowed,
  remoteJsonUrl,
  MAX_REMOTE_HTML_BYTES,
} = urlSafety;

let passed = 0;
const ok = (name) => { passed += 1; console.log(`  ✓ ${name}`); };

/* ── IPv4 ranges ── */
const rejectedV4 = [
  "0.0.0.0", "10.0.0.5", "10.255.255.255", "127.0.0.1", "127.53.0.9",
  "100.64.0.1", "100.127.255.254", "169.254.169.254", "172.16.0.1",
  "172.31.255.255", "192.168.0.1", "192.168.255.255", "192.0.0.1",
  "192.0.2.10", "192.88.99.1", "198.18.0.1", "198.19.0.1", "198.51.100.7",
  "203.0.113.7", "224.0.0.1", "255.255.255.255",
];
for (const ip of rejectedV4) assert.equal(publicIPv4(ip), false, `should reject ${ip}`);
ok(`rejects ${rejectedV4.length} private/reserved IPv4 addresses (loopback, RFC1918, CGNAT, link-local, metadata 169.254.169.254, documentation ranges, multicast)`);

assert.equal(publicIPv4("8.8.8.8"), true);
assert.equal(publicIPv4("1.1.1.1"), true);
assert.equal(publicIPv4("93.184.216.34"), true);
ok("accepts ordinary public IPv4 addresses");

assert.equal(publicIPv4("10.0.0.256"), false);
assert.equal(publicIPv4("not-an-ip"), false);
ok("rejects malformed IPv4 input");

/* ── IPv6 ranges ── */
const rejectedV6 = ["::1", "::", "::ffff:127.0.0.1", "::ffff:10.1.2.3", "fc00::1", "fd12:3456::1", "fe80::1", "ff02::1", "2001:db8::1", "2001:0::1"];
for (const ip of rejectedV6) assert.equal(publicAddress(ip), false, `should reject ${ip}`);
ok(`rejects ${rejectedV6.length} non-public IPv6 addresses (loopback, mapped v4, unique-local, link-local, multicast, documentation)`);

assert.equal(publicAddress("2606:4700:4700::1111"), true);
ok("accepts global-unicast IPv6");

/* ── remoteUrl ── */
assert.throws(() => remoteUrl("ftp://example.com/"), /unsupported-url/);
assert.throws(() => remoteUrl("https://user:pass@example.com/"), /unsupported-url/);
assert.throws(() => remoteUrl("http://example.com:8080/"), /unsupported-port/);
assert.throws(() => remoteUrl("https://example.com:8443/"), /unsupported-port/);
assert.throws(() => remoteUrl("not a url"), /invalid-url/);
assert.throws(() => remoteUrl(`https://example.com/${"a".repeat(2100)}`), /invalid-url/);
const cleaned = remoteUrl("https://example.com/path#fragment");
assert.equal(cleaned.hash, "");
ok("remoteUrl refuses non-http(s), credentials, non-standard ports, oversize input; strips fragments");

assert.equal(remoteUrl("http://example.com/").protocol, "http:");
assert.equal(remoteUrl("https://example.com:443/").port, "");
ok("remoteUrl accepts ordinary http/https URLs and normalizes default ports");

/* ── lookupPublicHost: blocked before any network I/O ── */
for (const host of ["localhost", "app.localhost", "printer.local", "db.internal", "", "127.0.0.1", "[::1]"]) {
  await assert.rejects(() => lookupPublicHost(host, Date.now() + 1000), /private-host-blocked|private-address-blocked/);
}
ok("lookupPublicHost refuses localhost/.localhost/.local/.internal and literal loopback before touching the network");

await assert.rejects(() => lookupPublicHost("192.168.1.1", Date.now() + 1000), /private-address-blocked/);
ok("lookupPublicHost refuses literal RFC1918 addresses");

/* ── fetchPublicHtml: private targets never connect ── */
await assert.rejects(() => fetchPublicHtml("http://127.0.0.1/"), /private-address-blocked|invalid-url/);
await assert.rejects(() => fetchPublicHtml("http://169.254.169.254/latest/meta-data/"), /private-address-blocked|invalid-url/);
await assert.rejects(() => fetchPublicHtml("http://[::1]/"), /private-address-blocked|invalid-url/);
ok("fetchPublicHtml refuses loopback, cloud-metadata and IPv6 loopback before any socket opens");

/* ── Sentinel allow-list: exact origins only, never path-based ── */
assert.equal(sentinelOriginAllowed("https://self-hosted.example.internal/some/page"), true);
assert.equal(sentinelOriginAllowed("https://self-hosted.example.internal.evil.com/"), false);
assert.equal(sentinelOriginAllowed("https://unlisted.example.com/"), false);
assert.equal(sentinelOriginAllowed("not-a-url"), false);
ok("FM_SENTINEL_ALLOW_ORIGINS matches exact origins only; suffix lookalikes are not allow-listed");

/* ── webhook/deploy-hook URL validation ── */
assert.throws(() => remoteJsonUrl("https://user:pass@hooks.example.com/deploy"), /invalid-webhook-url/);
assert.throws(() => remoteJsonUrl("ftp://hooks.example.com/deploy"), /invalid-webhook-url/);
assert.equal(remoteJsonUrl("https://hooks.example.com/deploy").hostname, "hooks.example.com");
ok("remoteJsonUrl refuses credential-bearing and non-http(s) webhook URLs");

assert.equal(MAX_REMOTE_HTML_BYTES, 2 * 1024 * 1024);
ok("response size cap is 2 MiB");

console.log(`\nURL-safety boundary: all ${passed} checks passed.`);
