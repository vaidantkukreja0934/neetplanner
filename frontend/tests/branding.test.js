import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..", "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
const official = "assets/branding/neet-planner-logo.svg";

function pngSize(rel) {
  const file = path.join(root, rel);
  assert.ok(existsSync(file), `${rel} exists`);
  const bytes = readFileSync(file);
  assert.equal(bytes.subarray(1, 4).toString(), "PNG");
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

test("official SVG has the exact target-and-arrow geometry and colours", () => {
  const svg = read(official);
  assert.match(svg, /viewBox="0 0 100 100"/);
  assert.match(svg, /<rect width="100" height="100" rx="20" fill="#000000"\/>/);
  assert.match(svg, /M 85 50 A 35 35 0 1 1 50 15/);
  assert.match(svg, /M 71 50 A 21 21 0 1 1 50 29/);
  assert.match(svg, /<circle cx="50" cy="50" r="6" fill="#FFFFFF" \/>/);
  assert.match(svg, /x1="50" y1="50" x2="86" y2="14"/);
  assert.match(svg, /M 72 28 L 72 13 L 81 19 L 87 28 L 72 28 Z/);
  assert.ok(!/currentColor/.test(svg), "currentColor resolved explicitly");
  assert.ok(!/#[0-9a-f]{6}/i.test(svg.replace(/#000000|#FFFFFF/g, "")), "no extra colours");
});

test("no cube or old compass artwork remains in branding", () => {
  const svg = read(official);
  assert.ok(!/M50 21 L79 36/.test(svg));
  assert.ok(!/#111111/.test(svg));
  assert.ok(!/#a96de8/i.test(svg));
  const appLogo = read("frontend/public/neet-planner-logo.svg");
  const favicon = read("frontend/public/favicon.svg");
  assert.equal(appLogo, svg);
  assert.equal(favicon, svg);
});

test("PWA manifest uses black theme colours and resolvable icons", () => {
  const manifest = JSON.parse(read("frontend/public/manifest.webmanifest"));
  assert.equal(manifest.theme_color, "#000000");
  assert.equal(manifest.background_color, "#000000");
  assert.equal(manifest.icons.length, 3);
  for (const icon of manifest.icons) {
    assert.ok(existsSync(path.join(root, "frontend/public", icon.src.replace(/^\//, ""))), icon.src);
  }
  const html = read("frontend/index.html");
  assert.match(html, /name="theme-color" content="#000000"/);
  assert.match(html, /href="\/favicon\.svg"/);
  assert.match(html, /href="\/manifest\.webmanifest"/);
  assert.ok(!/fonts\.googleapis\.com/.test(html));
});

test("generated icon assets have the required dimensions", () => {
  const sizes = {
    "frontend/public/icon-192.png": [192, 192],
    "frontend/public/icon-512.png": [512, 512],
    "frontend/public/maskable-512.png": [512, 512],
    "frontend/public/apple-touch-icon.png": [180, 180],
    "assets/branding/neet-planner-icon-128.png": [128, 128],
    "assets/branding/neet-planner-logo-192.png": [192, 192],
    "assets/branding/neet-planner-logo-256.png": [256, 256],
    "assets/branding/neet-planner-logo-512.png": [512, 512],
  };
  for (const [rel, [width, height]] of Object.entries(sizes)) {
    assert.deepEqual(pngSize(rel), { width, height }, rel);
    assert.ok(statSync(path.join(root, rel)).size > 100, `${rel} is not empty`);
  }
});

test("README uses the official SVG and correct branding", () => {
  const readme = read("README.md");
  assert.match(readme, /assets\/branding\/neet-planner-logo\.svg/);
  assert.ok(!/cube/i.test(readme));
});

test("production build copies the corrected branding assets", () => {
  const distRoot = path.join(root, "frontend/dist");
  if (!existsSync(distRoot)) return;
  for (const rel of ["favicon.svg", "neet-planner-logo.svg", "icon-192.png", "icon-512.png", "maskable-512.png", "apple-touch-icon.png"]) {
    assert.ok(existsSync(path.join(distRoot, rel)), `dist/${rel} exists`);
  }
  assert.equal(readFileSync(path.join(distRoot, "favicon.svg"), "utf8"), read("frontend/public/favicon.svg"));
});
