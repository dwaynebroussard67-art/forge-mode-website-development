/* Hiring notifications over plain SMTP — zero dependencies, zero monthly bill.
 *
 * Why this exists: worldwide hiring means applications arrive at 3 a.m. local
 * time from somebody in São Paulo or Guangzhou. If the owner only sees them by
 * opening Admin → intake, the good ones go cold. This module emails the owner
 * the moment an application lands.
 *
 * Why hand-rolled SMTP instead of a service: every transactional-email API is
 * a subscription, and the owner's standing instruction is to avoid future
 * bills. Any ordinary SMTP mailbox works — including the Gmail account the
 * business already pays nothing for (see docs/GLOBAL_HIRING_ROLLOUT.md for the
 * app-password setup). Nothing here phones home and no vendor key is required.
 *
 * Rules this module obeys:
 *   • Configuration comes only from environment variables. A request body can
 *     never redirect mail to an attacker's inbox or point us at a new host.
 *   • Delivery never blocks or fails an application. The applicant gets their
 *     stamp first; mail is best-effort afterwards, and failures are recorded.
 *   • One delivery at a time, one retry, then it is logged and dropped. A mail
 *     server that is down must not become a pile of stuck sockets.
 *   • Passwords are never logged, never returned by the status endpoint, and
 *     never appear in error text.
 */
import net from "node:net";
import tls from "node:tls";
import crypto from "node:crypto";

const HISTORY_LIMIT = 20;

let config = null;
let configReason = "not configured";
const counters = { delivered: 0, failed: 0, skipped: 0 };
const history = [];
let chain = Promise.resolve();

const base64 = (value) => Buffer.from(String(value), "utf8").toString("base64");
const addressOf = (value) => {
  const match = String(value || "").match(/<([^>]+)>/);
  const address = (match ? match[1] : String(value || "")).trim();
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(address) ? address : "";
};

/**
 * Read the mail settings. Called once at boot and again by the test scripts.
 * Returns whether delivery is armed; a missing setting is not an error, it
 * just means the queue is silent and the status endpoint says why.
 */
export function configureNotifier(env = process.env) {
  const host = String(env.FM_SMTP_HOST || "").trim();
  const toList = String(env.FM_NOTIFY_TO || "")
    .split(",")
    .map((entry) => addressOf(entry))
    .filter(Boolean);
  const user = String(env.FM_SMTP_USER || "").trim();
  /* Keep the operator's display name ("Forge Mode Hiring <hire@…>") for the
   * header, but validate and use the bare address for the SMTP envelope. */
  const rawFrom = String(env.FM_NOTIFY_FROM || user || "").trim();
  const from = addressOf(rawFrom);
  const fromHeader = from ? (/[<][^>]+[>]/.test(rawFrom) ? rawFrom : from) : "";
  const secure = /^(1|true|yes)$/i.test(String(env.FM_SMTP_SECURE || ""));
  const port = Number(env.FM_SMTP_PORT || (secure ? 465 : 587));

  if (!host) {
    config = null;
    configReason = "FM_SMTP_HOST is not set";
  } else if (!toList.length) {
    config = null;
    configReason = "FM_NOTIFY_TO has no valid recipient address";
  } else if (!from) {
    config = null;
    configReason = "FM_NOTIFY_FROM (or FM_SMTP_USER) is not a valid sender address";
  } else if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    config = null;
    configReason = "FM_SMTP_PORT is not a valid port";
  } else {
    config = {
      host,
      port,
      secure,
      user,
      pass: String(env.FM_SMTP_PASS || ""),
      from,
      fromHeader,
      to: toList,
      timeoutMs: Math.min(Math.max(Number(env.FM_SMTP_TIMEOUT_MS || 15000), 2000), 60000),
      starttls: !/^(0|false|no)$/i.test(String(env.FM_SMTP_STARTTLS ?? "true")),
      rejectTls: !/^(1|true|yes)$/i.test(String(env.FM_SMTP_ALLOW_INSECURE_TLS || "")),
    };
    configReason = "ready";
  }
  return notifierStatus();
}

export function notifierConfigured() {
  return Boolean(config);
}

/** Owner-facing status. Note what is deliberately absent: the password. */
export function notifierStatus() {
  return {
    configured: Boolean(config),
    reason: configReason,
    host: config?.host || null,
    port: config?.port || null,
    secure: Boolean(config?.secure),
    from: config?.fromHeader || config?.from || null,
    to: config ? [...config.to] : [],
    authenticated: Boolean(config?.user),
    delivered: counters.delivered,
    failed: counters.failed,
    skipped: counters.skipped,
    history: history.slice(0, HISTORY_LIMIT),
  };
}

/* ── the SMTP conversation ───────────────────────────────────────────── */

function openSocket(cfg) {
  return new Promise((resolve, reject) => {
    const socket = cfg.secure
      ? tls.connect({ host: cfg.host, port: cfg.port, servername: cfg.host, rejectUnauthorized: cfg.rejectTls })
      : net.connect({ host: cfg.host, port: cfg.port });
    let settled = false;
    const done = (error) => {
      if (settled) return;
      settled = true;
      if (error) {
        socket.destroy();
        reject(error);
      } else resolve(socket);
    };
    socket.setTimeout(cfg.timeoutMs);
    socket.once("connect", () => done(null));
    socket.once("secureConnect", () => done(null));
    socket.once("timeout", () => done(new Error("smtp-timeout-connecting")));
    socket.once("error", (error) => done(new Error(`smtp-connection-failed: ${error.code || error.message}`)));
  });
}

/** Buffer socket data into complete SMTP replies, including multi-line ones. */
function createReplyReader(socket) {
  let buffer = "";
  let lines = [];
  const waiters = [];
  const ready = [];
  let closedError = null;

  const deliver = (reply) => {
    const waiter = waiters.shift();
    if (waiter) waiter.resolve(reply);
    else ready.push(reply);
  };
  socket.setEncoding("utf8");
  socket.on("data", (chunk) => {
    buffer += chunk;
    let index;
    while ((index = buffer.indexOf("\r\n")) >= 0) {
      const line = buffer.slice(0, index);
      buffer = buffer.slice(index + 2);
      lines.push(line);
      /* "250-..." means more lines follow; "250 ..." ends the reply. */
      if (/^\d{3} /.test(line) || /^\d{3}$/.test(line)) {
        const reply = lines;
        lines = [];
        deliver(reply);
      }
    }
  });
  const onClose = () => {
    closedError = closedError || new Error("smtp-connection-closed");
    while (waiters.length) waiters.shift().reject(closedError);
  };
  socket.once("close", onClose);
  socket.once("end", onClose);
  socket.once("error", (error) => {
    closedError = new Error(`smtp-connection-failed: ${error.code || error.message}`);
    while (waiters.length) waiters.shift().reject(closedError);
  });

  return {
    next(timeoutMs) {
      const queued = ready.shift();
      if (queued) return Promise.resolve(queued);
      if (closedError) return Promise.reject(closedError);
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          const index = waiters.findIndex((entry) => entry.resolve === resolve);
          if (index >= 0) waiters.splice(index, 1);
          reject(new Error("smtp-timeout-waiting-for-reply"));
        }, timeoutMs);
        waiters.push({
          resolve: (reply) => { clearTimeout(timer); resolve(reply); },
          reject: (error) => { clearTimeout(timer); reject(error); },
        });
      });
    },
    detach() {
      socket.removeAllListeners("close");
      socket.removeAllListeners("end");
    },
  };
}

const replyCode = (reply) => Number(String(reply[reply.length - 1] || "").slice(0, 3));
const replyText = (reply) => reply.join(" | ").replace(/\s+/g, " ").slice(0, 300);

async function expectCode(reader, cfg, codes, what) {
  const reply = await reader.next(cfg.timeoutMs);
  if (!codes.includes(replyCode(reply))) {
    throw new Error(`smtp-${what}-rejected (${replyCode(reply)}): ${replyText(reply)}`);
  }
  return reply;
}

async function say(socket, reader, cfg, line, codes, what) {
  socket.write(`${line}\r\n`);
  return expectCode(reader, cfg, codes, what);
}

function buildMessage({ from, to, subject, text }) {
  /* RFC 2047 for non-ASCII subjects — applicant names arrive in Chinese,
   * Arabic, Hindi, and accented Latin, and a raw UTF-8 header is invalid. */
  const ascii = /^[\x20-\x7e]*$/.test(subject);
  const encodedSubject = ascii ? subject : `=?UTF-8?B?${base64(subject)}?=`;
  /* Base64 body: it is pure ASCII, needs no dot-stuffing, and survives any
   * 8-bit-un-clean hop on the way to the owner's inbox. */
  const body = (base64(text).match(/.{1,76}/g) || []).join("\r\n");
  const headers = [
    `From: ${from}`,
    `To: ${to.join(", ")}`,
    `Subject: ${encodedSubject}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomBytes(12).toString("hex")}@forge-mode.local>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
    "Auto-Submitted: auto-generated",
  ];
  return `${headers.join("\r\n")}\r\n\r\n${body}\r\n`;
}

async function deliverOnce(cfg, message, envelopeFrom, envelopeTo) {
  let socket = await openSocket(cfg);
  let reader = createReplyReader(socket);
  try {
    await expectCode(reader, cfg, [220], "greeting");
    const hostname = `forge-mode-${crypto.randomBytes(3).toString("hex")}.local`;
    let ehlo = await say(socket, reader, cfg, `EHLO ${hostname}`, [250], "ehlo");

    const extensions = ehlo.map((line) => line.slice(4).trim().toUpperCase());
    const wantsStarttls = !cfg.secure && cfg.starttls && extensions.some((line) => line.startsWith("STARTTLS"));
    if (wantsStarttls) {
      await say(socket, reader, cfg, "STARTTLS", [220], "starttls");
      reader.detach();
      socket = await new Promise((resolve, reject) => {
        const secureSocket = tls.connect({ socket, servername: cfg.host, rejectUnauthorized: cfg.rejectTls });
        secureSocket.setTimeout(cfg.timeoutMs);
        secureSocket.once("secureConnect", () => resolve(secureSocket));
        secureSocket.once("error", (error) => reject(new Error(`smtp-starttls-failed: ${error.code || error.message}`)));
        secureSocket.once("timeout", () => reject(new Error("smtp-timeout-starttls")));
      });
      reader = createReplyReader(socket);
      ehlo = await say(socket, reader, cfg, `EHLO ${hostname}`, [250], "ehlo-after-starttls");
    }

    if (cfg.user && cfg.pass) {
      const advertised = ehlo.map((line) => line.slice(4).trim().toUpperCase());
      if (advertised.some((line) => line.startsWith("AUTH") && line.includes("PLAIN"))) {
        await say(socket, reader, cfg, `AUTH PLAIN ${base64(`\u0000${cfg.user}\u0000${cfg.pass}`)}`, [235], "auth");
      } else {
        await say(socket, reader, cfg, "AUTH LOGIN", [334], "auth-login");
        await say(socket, reader, cfg, base64(cfg.user), [334], "auth-username");
        await say(socket, reader, cfg, base64(cfg.pass), [235], "auth-password");
      }
    }

    await say(socket, reader, cfg, `MAIL FROM:<${envelopeFrom}>`, [250], "mail-from");
    for (const recipient of envelopeTo) {
      await say(socket, reader, cfg, `RCPT TO:<${recipient}>`, [250, 251], "rcpt-to");
    }
    await say(socket, reader, cfg, "DATA", [354], "data");
    socket.write(`${message}\r\n.\r\n`);
    await expectCode(reader, cfg, [250], "message-accepted");
    socket.write("QUIT\r\n");
    await reader.next(2000).catch(() => null);
  } finally {
    try { socket.destroy(); } catch { /* already gone */ }
  }
}

/**
 * Send one message. Serialized through `chain` so a burst of applications
 * cannot open a dozen simultaneous sessions against one mailbox, and retried
 * once because a cold TLS handshake or a transient 4xx is not a real failure.
 */
function enqueue(subject, text, kind, recipients) {
  const task = chain.then(async () => {
    if (!config) {
      counters.skipped += 1;
      record(false, subject, kind, configReason);
      return { ok: false, error: configReason };
    }
    /* Recipients are either the operator's configured mailbox (applications,
     * digests) or an explicit list built from stored, verified records — a
     * customer's own Sentinel contact address. Never from a raw request. */
    const requested = Array.isArray(recipients)
      ? recipients.map((entry) => addressOf(entry)).filter(Boolean)
      : [];
    const to = [...new Set([...config.to, ...requested])].slice(0, 5);
    if (!to.length) {
      counters.skipped += 1;
      record(false, subject, kind, "no-valid-recipient");
      return { ok: false, error: "no-valid-recipient" };
    }
    const message = buildMessage({ from: config.fromHeader, to, subject, text });
    let lastError = "";
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        await deliverOnce(config, message, addressOf(config.from), to);
        counters.delivered += 1;
        record(true, subject, kind, "");
        return { ok: true };
      } catch (error) {
        lastError = String(error?.message || error).slice(0, 300);
        if (attempt === 1) await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }
    counters.failed += 1;
    record(false, subject, kind, lastError);
    return { ok: false, error: lastError };
  });
  /* keep the chain alive even when a delivery fails */
  chain = task.then(() => undefined, () => undefined);
  return task;
}

function record(ok, subject, kind, error) {
  history.unshift({
    at: new Date().toISOString(),
    ok,
    kind,
    subject: String(subject).slice(0, 160),
    error: ok ? undefined : String(error).slice(0, 300),
  });
  if (history.length > HISTORY_LIMIT) history.length = HISTORY_LIMIT;
}

/* ── the hiring email itself ─────────────────────────────────────────── */

const label = (value, fallback = "—") => (String(value ?? "").trim() || fallback);
const wrap = (value, width = 78) => {
  const text = String(value || "").trim();
  if (!text) return ["—"];
  const words = text.split(/\s+/);
  const out = [];
  let line = "";
  for (const word of words) {
    if (!line.length) line = word;
    else if (line.length + 1 + word.length <= width) line += ` ${word}`;
    else { out.push(line); line = word; }
  }
  if (line) out.push(line);
  return out;
};

/**
 * Tell the owner a person just applied — who, where, in which language, and
 * that nothing has been approved. Fire-and-forget: it is called after the
 * applicant's response has already been sent.
 */
export function notifyApplication(application, context = {}) {
  const { marketLabel, languageLabel, origin = "" } = context;
  const name = label(application?.name);
  const market = marketLabel ? `${marketLabel} (${label(application?.market)})` : label(application?.market, "Market not stated");
  const language = languageLabel ? `${languageLabel} (${label(application?.language)})` : label(application?.language, "Language not stated");
  const subject = `New sales rep application — ${name} — ${marketLabel || label(application?.market, "worldwide")}`;
  const code = label(application?.code);
  const lines = [
    "A sales representative application just arrived on the Forge Mode careers page.",
    "",
    `Name:              ${name}`,
    `Email:             ${label(application?.email)}`,
    `Phone:             ${label(application?.phone)}`,
    `Market:            ${market}`,
    `City / country:    ${label(application?.location)}`,
    `Contact them in:   ${language}`,
    `Sales experience:  ${label(application?.salesExperience)}`,
    `Available:         ${label(application?.availability)}`,
    `Source:            ${label(application?.source)}`,
    `Received:          ${label(application?.createdAt)}`,
    "",
    `Work eligibility confirmed by applicant: ${application?.workAuthorization ? "yes" : "NOT CONFIRMED — ask before proceeding"}`,
    "",
    "Why they are interested:",
    ...wrap(application?.why).map((entry) => `  ${entry}`),
    "",
    `Application code:  ${code}`,
    "Status:            pending — nothing in this system approves an applicant automatically.",
    "",
  ];
  if (origin) {
    lines.push(`Review the queue:   ${origin}/admin  (intake tab)`);
    lines.push(`This applicant:     ${origin}/intake?code=${encodeURIComponent(code)}`);
  } else {
    lines.push("Review the queue:   open Admin → intake on the Forge Mode site.");
  }
  lines.push(
    "",
    "Reply to the applicant yourself; this mailbox only forwards the news.",
    "Decisions to make before an offer: territory, employment or contractor",
    "arrangement, schedule, base pay, expenses, and how commission is paid in",
    "their country. See docs/GLOBAL_HIRING_ROLLOUT.md.",
    ""
  );
  return enqueue(subject, lines.join("\r\n"), "application");
}

/** Used by `npm run notify:test` so the owner can verify settings without waiting for an applicant. */
export function sendTestNotification(detail = "") {
  const subject = "Forge Mode hiring notifications — test message";
  const lines = [
    "If you can read this, application notifications are working.",
    "",
    `Sent at:   ${new Date().toISOString()}`,
    `Delivering to: ${config ? config.to.join(", ") : "(not configured)"}`,
    `SMTP host: ${config ? `${config.host}:${config.port} (${config.secure ? "implicit TLS" : "STARTTLS/plain"})` : "(not configured)"}`,
    "",
    "From now on, every application submitted on /careers or the jobs site",
    "sends an email like this one, with the applicant's market, city, and",
    "preferred language.",
    detail ? `\n${detail}` : "",
    "",
  ];
  return enqueue(subject, lines.join("\r\n"), "test");
}

/**
 * Owner digest after an automatic pipeline run. It reports what was built and
 * what needs attention. It never reports contact, outreach, or payment: those
 * stay manual by design, and the email says so.
 */
export function notifyPipelineRun(run, gaveUp = []) {
  const built = Number(run?.built) || 0;
  const failed = Number(run?.failed) || 0;
  const stuck = gaveUp.length;
  const subject = `Forge Mode pipeline — ${built} ready for review${stuck ? `, ${stuck} need attention` : ""}`;
  const lines = [
    `Pipeline run (${label(run?.trigger, "scheduled")}) finished at ${label(run?.at)}.`,
    "",
    `Concept sites built and ready for rep review: ${built}`,
    `Build attempts that failed (will retry):       ${failed}`,
    `Targets parked after exhausting retries:       ${stuck}`,
    `Ready targets rolled off without an outcome:   ${label(run?.rolled, "0")}`,
    "",
  ];
  if (stuck) {
    lines.push("Needs attention (build_failed):");
    for (const t of gaveUp.slice(0, 20)) {
      lines.push(`  • ${label(t.businessName)}${t.city ? ` (${t.city})` : ""} — ${label(t.error, "no error recorded")}`);
    }
    lines.push("");
  }
  lines.push(
    "Nothing in this run contacted a prospect, sent an offer, paid anyone, or",
    "promoted anyone. Outreach, payouts, and promotions stay manual.",
    ""
  );
  return enqueue(subject, lines.join("\r\n"), "pipeline");
}

/**
 * Owner email for a website-assistant lead. The visitor ticked a consent box
 * that is recorded on the lead. Nothing was sent to the visitor, and the
 * assistant made no promise about a sale, price, or timing.
 */
export function notifyAssistantLead(lead) {
  const subject = `Website assistant lead — ${label(lead?.name)} — consent recorded`;
  const lines = [
    "A visitor asked the website assistant to be contacted and ticked the consent box.",
    "",
    `Name:       ${label(lead?.name)}`,
    `Email:      ${label(lead?.email)}`,
    `Phone:      ${label(lead?.phone)}`,
    `Page:       ${label(lead?.sourcePage)}`,
    `Consent:    ${label(lead?.consent?.version)} given at ${label(lead?.consent?.at)}`,
    `Received:   ${label(lead?.createdAt)}`,
    "",
    "What they asked:",
    ...wrap(lead?.note).map((entry) => `  ${entry}`),
    "",
    "Status: new. The assistant made no promise of a sale, price, or timing.",
    "Contact them once, only in the way they asked, and honor any request to stop.",
    "Nothing in this system contacted them automatically.",
    "",
  ];
  return enqueue(subject, lines.join("\r\n"), "assistant-lead");
}

/**
 * Sentinel alert. Sent to the operator mailbox and to the site's verified
 * contact address, because a site owner needs to know their page broke even
 * when the operator is asleep. Recipients are limited to addresses stored on
 * the site record; a scan result cannot redirect mail anywhere else.
 *
 * Delivery failure never changes a scan result: the alert is still stored in
 * the Sentinel log with the delivery outcome attached.
 */
export function notifySentinelAlert({ site, alert, body } = {}) {
  const label = String(site?.label || site?.url || "A monitored site").slice(0, 120);
  const level = String(alert?.level || "warning").toUpperCase();
  const subject = String(alert?.title || `[Sentinel] ${label} — ${level}`).slice(0, 180);
  const lines = [
    body || `${label} (${site?.url || ""}) scanned ${level.toLowerCase()}.`,
    "",
    `Monitor: ${site?.id || "—"}`,
    `Contact: ${site?.contactEmail || "—"}`,
    "",
    "Reply to this message only if you are the site owner and want monitoring",
    "changed. Sentinel does not deploy a repair without an explicit approval.",
    "",
  ];
  return enqueue(subject, lines.join("\r\n"), "sentinel-alert", [site?.contactEmail]);
}

/** Whether the mailer would deliver at all — used by tests and status pages. */
export function sentinelMailReady() {
  return Boolean(config);
}
