#!/usr/bin/env node
/* Prove the owner's mailbox is wired before waiting on a real applicant.
 *
 *   npm run notify:test
 *
 * Reads server/.env exactly like the API does, then delivers one test email
 * straight over SMTP — no API process needed, no vendor account, no bill.
 * Prints what it tried and why it failed, without ever printing the password.
 */
import { loadEnvFile, envFilePath } from "../server/envfile.mjs";
import { configureNotifier, sendTestNotification } from "../server/notify.mjs";

const loaded = loadEnvFile(process.env);
const status = configureNotifier(process.env);

console.log(`Forge Mode application mail — test`);
console.log(`  env file:      ${loaded ? envFilePath() : "(none found; using the shell environment)"}`);

if (!status.configured) {
  console.error(`\n  NOT CONFIGURED — ${status.reason}`);
  console.error(`
  Add these to server/.env (or the host's environment) and run this again:

    FM_SMTP_HOST=smtp.gmail.com
    FM_SMTP_PORT=465
    FM_SMTP_SECURE=true
    FM_SMTP_USER=your-address@gmail.com
    FM_SMTP_PASS=your-16-character-app-password
    FM_NOTIFY_FROM="Forge Mode Hiring <your-address@gmail.com>"
    FM_NOTIFY_TO=your-address@gmail.com

  Gmail recipe (free, no new service):
    1. Turn on 2-Step Verification for the Google account.
    2. Google Account → Security → App passwords → create one for "Mail".
    3. Paste the 16-character result into FM_SMTP_PASS (no spaces).
  Any other SMTP mailbox works the same way; use port 587 with
  FM_SMTP_SECURE=false to let the client upgrade with STARTTLS.
`);
  process.exit(1);
}

console.log(`  SMTP host:     ${status.host}:${status.port} (${status.secure ? "implicit TLS" : "STARTTLS or plain"})`);
console.log(`  Authenticated: ${status.authenticated ? "yes" : "no (open relay)"}`);
console.log(`  From:          ${status.from}`);
console.log(`  To:            ${status.to.join(", ")}`);
console.log(`\n  Sending…`);

const result = await sendTestNotification(`Sent by \`npm run notify:test\` at ${new Date().toISOString()}.`);

if (result.ok) {
  console.log(`  ✓ Delivered. Check the inbox for “Forge Mode hiring notifications — test message”.`);
  console.log(`    From now on every application submitted on /careers emails this address.`);
} else {
  console.error(`  ✗ Delivery failed: ${result.error}`);
  console.error(`
  What usually causes this:
    • 535 / auth failed  → the app password is wrong, or 2-Step Verification is off.
    • timeout            → the host blocks outbound 465/587 (common on cheap VPS plans).
    • certificate error  → the mail host presents a cert the server does not trust;
                           fix the hostname rather than disabling verification.
    • 550 / relay denied → FM_NOTIFY_FROM must be an address the mailbox may send as.
`);
  process.exitCode = 1;
}
