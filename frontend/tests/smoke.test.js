import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const main = fs.readFileSync(path.join(root, "src/main.jsx"), "utf8");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

test("app defines every major section", () => {
  for (const page of ["today", "week", "chapters", "revision", "tests", "progress", "tools", "settings"]) {
    assert.match(main, new RegExp(`${page}:<`));
  }
});

test("app uses same-origin API and safe links", () => {
  assert.match(main, /const API="\/api"/);
  assert.match(main, /const safeLink=/);
  assert.match(main, /const openUrl=safeLink\(/);
  assert.doesNotMatch(main, /href=\{t\.pdf_path\}/);
});

test("login explains first-account setup", () => {
  assert.match(main, /npm run create-user/);
});

test("HTML shell has expected title and metadata", () => {
  assert.match(html, /<title>NEET Planner<\/title>/);
  assert.match(html, /manifest\.webmanifest/);
  assert.match(html, /favicon\.svg/);
});
