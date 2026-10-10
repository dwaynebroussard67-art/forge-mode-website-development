#!/usr/bin/env node
/* Application-notification regressions — a real SMTP conversation, no vendor.
 *
 *   npm run test:api-notify
 *
 * Boots the API against a local fake SMTP server, submits applications the way
 * the worldwide careers page does, and asserts:
 *   • the owner gets an email, and it names the applicant's market and language
 *   • non-Latin applicant names survive (RFC 2047 subject + base64 UTF-8 body)
 *   • the email says the application is pending — never pre-approved
 *   • a mail server that is down cannot cost us an application
 *   • the status endpoint is owner-only and never exposes the SMTP password
 * Every data file it touches is backed up and restored.
 */
import assert from "node:assert/strict";
import crypto from "node:crypto";
import net from "node:net";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "server/data");
const dataNames = ["applications.json", "staff.json", "codes.json", "targets.json"];
const backups = new Map(dataNames.map((name) => {
  const file = path.join(dataDir, name);
  return [file, fs.existsSync(file) ? fs.readFileSync(file) : null];
}));

async function freePort() {
  const socket = net.createServer();
  await new Promise((resolve, reject) => socket.listen(0, "127.0.0.1", (error) => (error ? reject(error) : resolve())));
  const { port } = socket.address();
  await new Promise((resolve) => socket.close(resolve));
  return port;
}

/* ── fake SMTP server: enough of RFC 5321 to prove the client works ── */
const received = [];
const credentials = { user: "", pass: "" };
let smtpSocket = null;

function startFakeSmtp(port) {
  const server = net.createServer((socket) => {
    smtpSocket = socket;
    let buffer = "";
    let stage = "command";
    let current = null;
    socket.setEncoding("utf8");
    socket.write("220 fake-smtp ESMTP ready\r\n");
    const handle = (line) => {
      if (stage === "data") {
        if (line === ".") {
          stage = "command";
          received.push(current);
          current = null;
          socket.write("250 2.0.0 Ok: queued\r\n");
        } else current.data += `${line}\r\n`;
        return;
      }
      const upper = line.toUpperCase();
      if (upper.startsWith("EHLO")) {
        socket.write("250-fake-smtp\r\n250-AUTH LOGIN PLAIN\r\n250-8BITMIME\r\n250 HELP\r\n");
        return;
      }
      if (upper.startsWith("HELO")) return void socket.write("250 fake-smtp\r\n");
      if (upper === "AUTH LOGIN") {
        stage = "auth-user";
        return void socket.write(`334 ${Buffer.from("Username:").toString("base64")}\r\n`);
      }
      if (upper.startsWith("AUTH PLAIN")) {
        const decoded = Buffer.from(line.slice(11).trim(), "base64").toString("utf8").split("\0");
        credentials.user = decoded[1] || "";
        credentials.pass = decoded[2] || "";
        return void socket.write("235 2.7.0 Accepted\r\n");
      }
      if (stage === "auth-user") {
        credentials.user = Buffer.from(line, "base64").toString("utf8");
        stage = "auth-pass";
        return void socket.write(`334 ${Buffer.from("Password:").toString("base64")}\r\n`);
      }
      if (stage === "auth-pass") {
        credentials.pass = Buffer.from(line, "base64").toString("utf8");
        stage = "command";
        return void socket.write("235 2.7.0 Accepted\r\n");
      }
      if (upper.startsWith("MAIL FROM:")) {
        current = { from: line.slice(10).trim(), rcpt: "", data: "" };
        return void socket.write("250 2.1.0 Ok\r\n");
      }
      if (upper.startsWith("RCPT TO:")) {
        if (current) current.rcpt = line.slice(8).trim();
        return void socket.write("250 2.1.5 Ok\r\n");
      }
      if (upper === "DATA") {
        stage = "data";
        return void socket.write("354 End data with <CR><LF>.<CR><LF>\r\n");
      }
      if (upper === "QUIT") {
        socket.write("221 Bye\r\n");
        socket.end();
        return;
      }
      socket.write("250 Ok\r\n");
    };
    socket.on("data", (chunk) => {
      buffer += chunk;
      let index;
      while ((index = buffer.indexOf("\r\n")) >= 0) {
        const line = buffer.slice(0, index);
        buffer = buffer.slice(index + 2);
        handle(line);
      }
    });
    socket.on("error", () => {});
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

/** Decode a captured message into the headers and text an inbox would show. */
function decodeMessage(message) {
  const [rawHead, rawBody] = message.data.split("\r\n\r\n");
  const headers = {};
  for (const line of rawHead.split("\r\n")) {
    const index = line.indexOf(":");
    if (index > 0) headers[line.slice(0, index).toLowerCase()] = line.slice(index + 1).trim();
  }
  let subject = headers.subject || "";
  const encoded = subject.match(/^=\?UTF-8\?B\?([^?]+)\?=$/);
  if (encoded) subject = Buffer.from(encoded[1], "base64").toString("utf8");
  const body = Buffer.from((rawBody || "").replace(/\r\n/g, ""), "base64").toString("utf8");
  return { headers, subject, body, encoding: headers["content-transfer-encoding"] || "" };
}

const smtpPort = await freePort();
const apiPort = await freePort();
const base = `http://127.0.0.1:${apiPort}`;
const smtpServer = await startFakeSmtp(smtpPort);

const ownerPassword = crypto.randomBytes(24).toString("base64url");
const repPassword = crypto.randomBytes(24).toString("base64url");
const smtpPassword = crypto.randomBytes(18).toString("base64url");
const fixtureAccount = (user, role, password) => {
  const salt = crypto.randomBytes(16).toString("hex");
  return {
    user, name: user === "owner" ? "Test Owner" : "Test Rep", role, salt,
    hash: crypto.pbkdf2Sync(password, salt, 50000, 64, "sha512").toString("hex"),
    tokenVersion: 0, passwordChangedAt: new Date().toISOString(),
  };
};
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, "applications.json"), "[]");
fs.writeFileSync(path.join(dataDir, "staff.json"), JSON.stringify({ accounts: [
  fixtureAccount("owner", "owner", ownerPassword),
  fixtureAccount("rep", "rep", repPassword),
] }, null, 2), { mode: 0o600 });

const env = {
  ...process.env,
  NODE_ENV: "test",
  PORT: String(apiPort),
  FM_SERVER_SECRET: "api-notify-test-secret-32-characters-minimum",
  FM_SKIP_DEMO_SEEDS: "true",
  FM_TRUST_PROXY: "false",
  FM_SMTP_HOST: "127.0.0.1",
  FM_SMTP_PORT: String(smtpPort),
  FM_SMTP_SECURE: "false",
  FM_SMTP_STARTTLS: "false",
  FM_SMTP_USER: "hiring@forge-mode.test",
  FM_SMTP_PASS: smtpPassword,
  FM_NOTIFY_FROM: "Forge Mode Hiring <hiring@forge-mode.test>",
  FM_NOTIFY_TO: "owner@forge-mode.test, second@forge-mode.test",
  FM_SMTP_TIMEOUT_MS: "4000",
};
for (const key of ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "FM_MODEL_URL"]) delete env[key];

const child = spawn(process.execPath, [path.join(root, "server/index.mjs")], { cwd: root, env, stdio: ["ignore", "pipe", "pipe"] });
let logs = "";
child.stdout.setEncoding("utf8").on("data", (chunk) => { logs = (logs + chunk).slice(-8000); });
child.stderr.setEncoding("utf8").on("data", (chunk) => { logs = (logs + chunk).slice(-8000); });

async function waitForApi() {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`API exited during startup:\n${logs}`);
    try {
      const res = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(500) });
      if (res.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`API did not start:\n${logs}`);
}

async function request(route, { method = "GET", token, body } = {}) {
  const response = await fetch(`${base}${route}`, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(20_000),
  });
  const text = await response.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  return { response, json };
}

async function login(user, pass) {
  const { json } = await request("/api/login", { method: "POST", body: { user, pass } });
  assert.equal(json.ok, true, `login ${user}: ${JSON.stringify(json)}`);
  return json.token;
}

const waitForMail = async (count, ms = 12_000) => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    if (received.length >= count) return true;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return false;
};
const recordCheck = (label) => console.log(`  ✓ ${label}`);

try {
  await waitForApi();
  console.log("Application notification regressions:");

  const health = await request("/api/health");
  assert.equal(health.json.notify, true, "health must report that application mail is armed");
  recordCheck("health reports the notifier as armed");

  const ownerToken = await login("owner", ownerPassword);
  const repToken = await login("rep", repPassword);

  /* ── 1. a Brazilian applicant emails the owner ── */
  const brazil = await request("/api/applications", {
    method: "POST",
    body: {
      name: "Ana Souza", email: "ana.souza@example.test", phone: "+55 81 99999-0000",
      market: "brazil", location: "Recife, Pernambuco", language: "pt-BR",
      salesExperience: "Experienced", availability: "Immediately",
      why: "I sell websites to salons and restaurants in Recife and I want an offer I can hand someone.",
      workAuthorization: true, source: "forge-mode-careers",
    },
  });
  assert.equal(brazil.response.status, 200, JSON.stringify(brazil.json));
  assert.match(brazil.json.code, /^FM-APP-[A-F0-9]{32}$/);
  assert.ok(await waitForMail(1), `no mail arrived. logs:\n${logs}`);

  const first = decodeMessage(received[0]);
  assert.equal(credentials.user, "hiring@forge-mode.test", "the client must authenticate to the mail server");
  assert.equal(credentials.pass, smtpPassword, "the SMTP password must reach the server");
  assert.equal(first.headers.from, "Forge Mode Hiring <hiring@forge-mode.test>");
  assert.ok(first.headers.to.includes("owner@forge-mode.test") && first.headers.to.includes("second@forge-mode.test"));
  assert.equal(first.encoding.toLowerCase(), "base64");
  assert.ok(first.subject.includes("Ana Souza"), first.subject);
  assert.ok(first.subject.includes("Brazil"), first.subject);
  assert.ok(first.body.includes("Market:            Brazil (brazil)"), first.body);
  assert.ok(first.body.includes("Contact them in:   Portuguese (Brazil) (pt-BR)"), first.body);
  assert.ok(first.body.includes("ana.souza@example.test"), "the owner needs the applicant's address to reply");
  assert.ok(first.body.includes("Recife, Pernambuco"));
  assert.ok(first.body.includes("Work eligibility confirmed by applicant: yes"));
  assert.ok(first.body.includes(brazil.json.code), "the email carries the application stamp");
  assert.ok(first.body.includes("pending — nothing in this system approves an applicant automatically"));
  assert.ok(first.body.includes("salons and restaurants in Recife"), "the applicant's own words reach the owner");
  assert.ok(!first.body.includes(smtpPassword), "credentials must never appear in the message");
  recordCheck("a Brazilian application emails the owner with market, language, stamp, and pending status");

  /* ── 2. a Chinese applicant's name survives the header and body ── */
  const china = await request("/api/applications", {
    method: "POST",
    body: { name: "李明", email: "li.ming@example.test", market: "china", location: "广州", language: "zh-CN", workAuthorization: true, source: "forge-mode-careers" },
  });
  assert.equal(china.response.status, 200, JSON.stringify(china.json));
  assert.ok(await waitForMail(2), `second mail did not arrive. logs:\n${logs}`);
  const second = decodeMessage(received[1]);
  assert.match(second.headers.subject, /^=\?UTF-8\?B\?[^?]+\?=$/, "a non-ASCII subject must use RFC 2047 encoding");
  assert.ok(second.subject.includes("李明"), second.subject);
  assert.ok(second.body.includes("李明") && second.body.includes("广州"), "the UTF-8 body must decode cleanly");
  assert.ok(second.body.includes("Market:            China (china)"));
  assert.ok(second.body.includes("Contact them in:   Chinese (Simplified) (zh-CN)"));
  recordCheck("a Chinese applicant's name and city survive encoding");

  /* ── 3. the test message works from the owner's own button ── */
  const testSend = await request("/api/notifications/test", { method: "POST", token: ownerToken });
  assert.equal(testSend.response.status, 200, JSON.stringify(testSend.json));
  assert.ok(await waitForMail(3), `test mail did not arrive. logs:\n${logs}`);
  const third = decodeMessage(received[2]);
  assert.ok(third.subject.includes("test message"), third.subject);
  assert.ok(third.body.includes("application notifications are working"));
  recordCheck("the owner can send themselves a test email");

  /* ── 4. notification plumbing is owner-only and leaks no secret ── */
  const anonymousStatus = await request("/api/notifications/status");
  assert.equal(anonymousStatus.response.status, 401);
  const repStatus = await request("/api/notifications/status", { token: repToken });
  assert.equal(repStatus.response.status, 403);
  assert.equal(repStatus.json.error, "owner-only");
  const repTest = await request("/api/notifications/test", { method: "POST", token: repToken });
  assert.equal(repTest.response.status, 403);
  const ownerStatus = await request("/api/notifications/status", { token: ownerToken });
  assert.equal(ownerStatus.response.status, 200);
  assert.equal(ownerStatus.json.configured, true);
  assert.equal(ownerStatus.json.delivered, 3);
  assert.deepEqual(ownerStatus.json.to, ["owner@forge-mode.test", "second@forge-mode.test"]);
  assert.equal(ownerStatus.json.host, "127.0.0.1");
  assert.equal("pass" in ownerStatus.json, false, "the SMTP password must never leave the server");
  assert.equal("password" in ownerStatus.json, false);
  assert.ok(!JSON.stringify(ownerStatus.json).includes(smtpPassword), "no secret in the status payload");
  assert.equal(ownerStatus.json.history.length, 3);
  assert.ok(ownerStatus.json.history.every((entry) => entry.ok === true));
  recordCheck("notification status and test are owner-only and expose no credential");

  /* ── 5. a dead mail server must not cost us an application ── */
  await new Promise((resolve) => { smtpServer.close(resolve); });
  if (smtpSocket && !smtpSocket.destroyed) smtpSocket.destroy();
  const norway = await request("/api/applications", {
    method: "POST",
    body: { name: "Ingrid Hansen", email: "ingrid.hansen@example.test", market: "scandinavia", language: "nb", workAuthorization: true, source: "forge-mode-careers" },
  });
  assert.equal(norway.response.status, 200, "the applicant must still get their stamp when mail is down");
  assert.match(norway.json.code, /^FM-APP-[A-F0-9]{32}$/);
  assert.equal(norway.json.application.status, "pending");

  const stored = JSON.parse(fs.readFileSync(path.join(dataDir, "applications.json"), "utf8"));
  assert.ok(stored.some((entry) => entry.code === norway.json.code), "the application is saved even though mail failed");

  const deadline = Date.now() + 20_000;
  let failedStatus = null;
  while (Date.now() < deadline) {
    const status = await request("/api/notifications/status", { token: ownerToken });
    if (status.json.failed >= 1) { failedStatus = status.json; break; }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  assert.ok(failedStatus, `the failure was never recorded. logs:\n${logs}`);
  assert.equal(failedStatus.failed, 1);
  assert.equal(failedStatus.history[0].ok, false);
  assert.ok(failedStatus.history[0].error, "the owner is told why delivery failed");
  assert.ok(!failedStatus.history[0].error.includes(smtpPassword), "the failure text must not contain the password");
  recordCheck("a mail outage is recorded, not swallowed — and never blocks an application");

  /* ── 6. an unconfigured server still accepts applications ── */
  const unconfigured = await request("/api/applications", {
    method: "POST",
    body: { name: "Quiet Queue", email: "quiet-queue@example.test", market: "us-canada", language: "en", workAuthorization: true },
  });
  assert.equal(unconfigured.response.status, 200);
  recordCheck("applications keep flowing while mail is unavailable");

  console.log("Application notification suite passed.");
} catch (error) {
  console.error(`Application notification suite failed: ${error.stack || error}`);
  console.error(logs);
  process.exitCode = 1;
} finally {
  child.kill("SIGTERM");
  smtpServer.close();
  await Promise.race([
    new Promise((resolve) => child.once("exit", resolve)),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]);
  for (const [file, contents] of backups) {
    if (contents === null) fs.rmSync(file, { force: true });
    else fs.writeFileSync(file, contents);
  }
}
