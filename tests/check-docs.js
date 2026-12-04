#!/usr/bin/env node
/**
 * Documentation consistency checker.
 *
 * Verifies:
 *  - every relative Markdown link and image path resolves to an existing file
 *  - no `<repository-url>` style placeholders remain
 *  - no private strings (names, IPs, paths, tools) leak into docs/assets
 *  - the eight required screenshots exist and are JPEGs
 *
 * Usage: node tests/check-docs.js   (from the repository root)
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
// Placeholder URL left in docs.
const PLACEHOLDER = /<repository-url>/i;
// Private infrastructure / personal names (the public GitHub owner name is
// intentionally not in this list).
const PRIVATE = /tailscale|192\.168\.|10\.0\.|172\.(1[6-9]|2\d|3[01])\.|homelab|vaidant\b/i;
// Ollama is only allowed in statements that explicitly deny its use.
const OLLAMA_DENIAL = /not\s+use|\bno\b|without|never|unused|removed|has no ai|no ai|\?\s*$/i;
function hasForbiddenOllama(text) {
  return /\bollama\b/i.test(text) && !OLLAMA_DENIAL.test(text);
}
const SCREENSHOTS = [
  'today-dashboard.jpg', 'weekly-planner.jpg', 'chapters.jpg', 'revision.jpg',
  'tests.jpg', 'progress.jpg', 'study-tools.jpg', 'settings.jpg',
];

let errors = 0;
const fail = (msg) => { errors += 1; console.error(`FAIL: ${msg}`); };

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist' || entry.name === '.backups') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}


function safeDecode(s) { try { return decodeURIComponent(s); } catch { return s; } }

function slug(text) {
  return String(text)
    .replace(/[\u2000-\u206f\u2e00-\u2e7f'"!?,;:.@#$%^&*()+=[\]{}<>\\|`~/]/g, '')
    .trim().toLowerCase().replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
}

const slugCache = new Map();
function headingSlugs(file) {
  if (slugCache.has(file)) return slugCache.get(file);
  const slugs = new Set();
  let inCode = false;
  try {
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
      if (line.trim().startsWith('```')) { inCode = !inCode; continue; }
      if (inCode) continue;
      const hm = /^(#{1,6})\s+(.*)$/.exec(line);
      if (hm) slugs.add(slug(hm[2].replace(/[*_`]/g, '').trim()));
    }
  } catch { /* ignore */ }
  slugCache.set(file, slugs);
  return slugs;
}
function hasAnchor(file, anchor) { return headingSlugs(file).has(slug(safeDecode(anchor))); }

function checkMarkdown(file) {
  const text = fs.readFileSync(file, 'utf8');
  const base = path.dirname(file);
  const lines = text.split('\n');
  lines.forEach((line, idx) => {
    const lineno = idx + 1;
    // The verification guide intentionally documents the secret-scan command itself.
    if (line.includes('grep -RInE')) return;
    if (PRIVATE.test(line) || PLACEHOLDER.test(line) || hasForbiddenOllama(line)) {
      fail(`${path.relative(ROOT, file)}:${lineno} contains a private/placeholder string`);
    }
    // [text](target) — inline links and images; verify paths AND #anchors.
    const re = /!?\[[^\]]*\]\(([^)]+)\)/g;
    let m;
    while ((m = re.exec(line)) !== null) {
      const target = m[1].trim();
      if (/^(https?:|mailto:)/.test(target)) continue;
      // same-file anchor: [x](#section)
      if (target.startsWith('#')) {
        const anchor = safeDecode(target.slice(1));
        if (anchor && !hasAnchor(file, anchor)) {
          fail(`${path.relative(ROOT, file)}:${lineno} broken anchor -> ${target}`);
        }
        continue;
      }
      const hash = target.indexOf('#');
      const rawPath = hash >= 0 ? target.slice(0, hash) : target;
      const anchor = hash >= 0 ? safeDecode(target.slice(hash + 1)) : '';
      const clean = rawPath.split('?')[0];
      if (!clean) { if (anchor && !hasAnchor(file, anchor)) fail(`${path.relative(ROOT, file)}:${lineno} broken anchor -> ${target}`); continue; }
      const resolved = path.resolve(base, clean);
      if (!fs.existsSync(resolved)) {
        fail(`${path.relative(ROOT, file)}:${lineno} broken link -> ${target}`);
        continue;
      }
      if (anchor && resolved.endsWith('.md') && !hasAnchor(resolved, anchor)) {
        fail(`${path.relative(ROOT, file)}:${lineno} broken anchor -> ${target}`);
      }
    }
  });
}

// --- screenshots -------------------------------------------------------------
for (const shot of SCREENSHOTS) {
  const p = path.join(ROOT, 'docs', 'screenshots', shot);
  if (!fs.existsSync(p)) { fail(`missing screenshot docs/screenshots/${shot}`); continue; }
  const buf = fs.readFileSync(p);
  if (buf[0] !== 0xff || buf[1] !== 0xd8) fail(`screenshots/${shot} is not a JPEG`);
}

// --- walk all markdown --------------------------------------------------------
for (const file of walk(ROOT)) checkMarkdown(file);

// --- placeholder/private scan across the whole tree ---------------------------
function scanTree(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist' || entry.name === '.backups') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { scanTree(full); continue; }
    if (/\.(jpg|png|jpeg|webp|gif)$/i.test(entry.name)) continue;
    if (entry.name === 'package-lock.json') continue;
    if (full === __filename) continue; // the checker itself contains the scan patterns
    if (entry.name.endsWith('.md')) continue; // already line-checked in checkMarkdown
    let content;
    try { content = fs.readFileSync(full, 'utf8'); } catch { continue; }
    if (PRIVATE.test(content) || PLACEHOLDER.test(content) || hasForbiddenOllama(content)) {
      fail(`${path.relative(ROOT, full)} contains a private/placeholder string`);
    }
  }
}
scanTree(ROOT);

if (errors) {
  console.error(`\ncheck-docs: ${errors} problem(s) found`);
  process.exit(1);
}
console.log('check-docs: OK — links resolve, screenshots present, no private/placeholder strings.');
