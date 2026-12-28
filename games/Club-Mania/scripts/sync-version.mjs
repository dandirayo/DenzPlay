#!/usr/bin/env node
// Single-Source Version Sync & Check Script for Club Mania + DenzPlay Portal
// Usage:
//   node games/Club-Mania/scripts/sync-version.mjs --sync
//   node games/Club-Mania/scripts/sync-version.mjs --check

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const gameRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(gameRoot, '..', '..');

const mode = process.argv.includes('--sync') ? 'sync' : 'check';

const versionMod = await import(`${pathToFileURL(path.join(gameRoot, 'js', 'version.js')).href}?t=${Date.now()}`);
const ver = versionMod.APP_VERSION;
const semver = ver.semver;
const full = ver.full;
const channel = ver.channel;
const codename = ver.codename;

const drift = [];

function checkOrWrite(filePath, transformFn, label) {
  const before = fs.readFileSync(filePath, 'utf8');
  const after = transformFn(before);
  if (before !== after) {
    if (mode === 'sync') {
      fs.writeFileSync(filePath, after, 'utf8');
      console.log(`SYNCED: ${label} -> ${full}`);
    } else {
      drift.push(label);
    }
  } else {
    console.log(`OK: ${label} (${full})`);
  }
}

// 1. manifest/games.json
const manifestPath = path.join(repoRoot, 'manifest', 'games.json');
if (fs.existsSync(manifestPath)) {
  checkOrWrite(manifestPath, (raw) => {
    const data = JSON.parse(raw);
    const entry = (data.games || []).find((g) => g.id === 'club-mania');
    if (entry) {
      entry.version = semver;
      entry.lastUpdated = ver.updatedAt;
    }
    return `${JSON.stringify(data, null, 2)}\n`;
  }, 'manifest/games.json');
}

// 2. games/Club-Mania/index.html (cache-busting & fallback badges)
const indexPath = path.join(gameRoot, 'index.html');
checkOrWrite(indexPath, (html) => {
  return html
    .replace(/css\/style\.css\?v=[^"]+/g, `css/style.css?v=${semver}`)
    .replace(/js\/main\.js\?v=[^"]+/g, `js/main.js?v=${semver}`)
    .replace(/(<p id="settings-version-info"[^>]*>)[^<]*(<\/p>)/g, `$1Build: ${full} (${codename})$2`)
    .replace(/(<span id="menu-version-top-text">)[^<]*(<\/span>)/g, `$1VERSION ${full} &bull; ${channel.toUpperCase()}$2`)
    .replace(/(<span id="menu-version-bottom"[^>]*>)[^<]*(<\/span>)/g, `$1Version ${full} &bull; ${channel}$2`)
    .replace(/(<span id="patch-notes-ver-pill"[^>]*>)[^<]*(<\/span>)/g, `$1${full}$2`);
}, 'games/Club-Mania/index.html');

if (mode === 'check' && drift.length > 0) {
  console.error(`VERSION DRIFT DETECTED in: ${drift.join(', ')}`);
  process.exit(1);
}
console.log(`Version ${mode.toUpperCase()} complete for ${full} (${channel} · ${codename}).`);
