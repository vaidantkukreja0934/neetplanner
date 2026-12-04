#!/usr/bin/env node
// Creates the first user account. Refuses to run once any user exists —
// registration is intentionally not exposed over the network.
// Usage: node scripts/create-user.js   (interactive, or piped as
//        username / display name / password / password on four lines)
"use strict";

const fs = require("fs");
const path = require("path");
const readline = require("readline");
const crypto = require("crypto");
const Database = require("better-sqlite3");

const ROOT = path.resolve(__dirname, "..", "..");
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, "data");
const DB_FILE = path.join(DATA_DIR, "neet-planner.db");

if (!fs.existsSync(DB_FILE)) {
  console.error("Database not found at " + DB_FILE);
  console.error("Start the server once (npm start) so it can initialize the schema, then run this script.");
  process.exit(1);
}

const db = new Database(DB_FILE);
const existing = db.prepare("SELECT id FROM auth_users LIMIT 1").get();
if (existing) {
  console.error("A user already exists. Account creation is only allowed before the first login.");
  process.exit(1);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return { salt: salt.toString("hex"), hash: hash.toString("hex") };
}

function createUser(username, displayName, password, confirm) {
  if (!username || !password) throw new Error("Username and password are required.");
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(username)) {
    throw new Error("Username must be 1-64 characters using letters, numbers, dot, underscore or hyphen.");
  }
  if (displayName.length > 80) throw new Error("Display name must be 80 characters or fewer.");
  if (password.length < 6) throw new Error("Password must be at least 6 characters.");
  if (password.length > 256) throw new Error("Password must be 256 characters or fewer.");
  if (password !== confirm) throw new Error("Passwords do not match.");
  const { salt, hash } = hashPassword(password);
  db.prepare(
    "INSERT INTO auth_users(username, display_name, password_salt, password_hash) VALUES(?,?,?,?)"
  ).run(username, displayName, salt, hash);
  console.log("User created. You can now log in at your NeetPlanner instance.");
}

if (!process.stdin.isTTY) {
  // Piped mode (used by tests and scripts): exactly four lines.
  const lines = fs.readFileSync(0, "utf8").split(/\r?\n/);
  if (lines.length < 4 || lines.slice(0, 4).some((l) => l === undefined)) {
    console.error("Piped input must provide 4 lines: username, display name, password, password.");
    process.exit(1);
  }
  try {
    createUser(lines[0].trim(), lines[1].trim(), lines[2], lines[3]);
  } catch (err) {
    console.error("Error: " + err.message);
    process.exit(1);
  }
  process.exit(0);
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((resolve) => rl.question(q, resolve));

(async () => {
  try {
    const username = (await ask("Username: ")).trim();
    const displayName = (await ask("Display name (optional): ")).trim();
    const password = await ask("Password (min 6 characters): ");
    const confirm = await ask("Confirm password: ");
    createUser(username, displayName, password, confirm);
  } catch (err) {
    console.error("Error: " + err.message);
    process.exit(1);
  } finally {
    rl.close();
  }
})();
