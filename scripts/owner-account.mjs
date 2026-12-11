#!/usr/bin/env node
/* Interactive owner bootstrap/recovery. Password input is masked and is never
 * written to source, shell history, logs, or the credential store in plaintext.
 * Run on the API host as the service account: npm run account:owner. */
import crypto from "node:crypto";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { hashPasswordStrong, saveUsers, users } from "../server/db.mjs";

if (!stdin.isTTY || !stdout.isTTY || typeof stdin.setRawMode !== "function") {
  console.error("Run this command in an interactive terminal so the password can be entered without echo.");
  process.exit(1);
}

async function askLine(prompt) {
  const rl = readline.createInterface({ input: stdin, output: stdout });
  try {
    return (await rl.question(prompt)).trim();
  } finally {
    rl.close();
  }
}

function askSecret(prompt) {
  return new Promise((resolve, reject) => {
    const wasRaw = stdin.isRaw;
    let value = "";
    stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    const onData = (chunk) => {
      for (const char of String(chunk)) {
        if (char === "\u0003") {
          stdin.removeListener("data", onData);
          stdin.setRawMode(wasRaw === true);
          stdout.write("\n");
          reject(new Error("Cancelled."));
          return;
        }
        if (char === "\r" || char === "\n") {
          stdin.removeListener("data", onData);
          stdin.setRawMode(wasRaw === true);
          stdout.write("\n");
          resolve(value);
          return;
        }
        if (char === "\u007f" || char === "\b") {
          if (value.length) {
            value = value.slice(0, -1);
            stdout.write("\b \b");
          }
          continue;
        }
        if (char >= " " && char !== "\u007f") {
          value += char;
          stdout.write("*");
        }
      }
    };
    stdin.on("data", onData);
  });
}

function normalizeUsername(value) {
  return String(value || "").trim().toLowerCase();
}

try {
  const accounts = users();
  const owner = accounts.find((account) => account.role === "owner") || null;
  const suggested = process.env.FM_OWNER_USER || (owner?.user && owner.user !== "owner" ? owner.user : "ironscribe");
  const enteredUser = await askLine(`Owner username [${suggested}]: `);
  const username = normalizeUsername(enteredUser || suggested);
  if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
    throw new Error("Username must be 3–40 characters: lowercase letters, numbers, dot, underscore, or hyphen.");
  }
  const collision = accounts.find((account) => account.user === username && account !== owner);
  if (collision) throw new Error("That username already belongs to another account.");

  const password = await askSecret("New owner password (12–256 characters): ");
  if (password.length < 12 || password.length > 256) throw new Error("Password must be 12–256 characters.");
  const confirmation = await askSecret("Confirm new owner password: ");
  if (password !== confirmation) throw new Error("Passwords do not match.");

  const now = new Date().toISOString();
  const salt = crypto.randomBytes(16).toString("hex");
  const account = owner || {
    name: "Forge Mode Owner",
    role: "owner",
    createdAt: now,
    approvedAt: now,
  };
  account.user = username;
  account.name = account.name || "Forge Mode Owner";
  account.role = "owner";
  account.salt = salt;
  account.hash = await hashPasswordStrong(password, salt);
  account.tokenVersion = (Number(account.tokenVersion) || 0) + 1;
  account.mustChangePassword = false;
  account.passwordChangedAt = now;
  account.passwordResetAt = now;
  account.isPrimaryOwner = true;
  if (!owner) accounts.push(account);
  saveUsers(accounts);

  console.log(`Owner account saved for “${username}”. The password was not displayed or stored in plaintext.`);
  console.log("All existing sessions for this owner were revoked. Keep the password in a private password manager.");
} catch (error) {
  console.error(error instanceof Error ? error.message : "Owner account was not changed.");
  process.exitCode = 1;
}
