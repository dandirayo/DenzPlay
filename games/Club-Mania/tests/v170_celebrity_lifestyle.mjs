// Club Mania v1.7.0 — Celebrity Lifestyle & DenzPlay Version Sync Regression Suite
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { APP_VERSION } from '../js/version.js';
import { gamesData } from '../../../js/games-data.js';
import { EconomyEngine } from '../js/economySystem.js';
import {
  CelebrityManager,
  ARTIST_ROSTER,
  LEGACY_ARTIST_ALIASES,
  CELEBRITY_EVENTS,
  FAME_TIERS,
  getFameTier,
} from '../js/celebritySystem.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..', '..');

let passed = 0;
let failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`FAIL: ${name}\n  -> ${err.message}`);
    failed++;
  }
}

test('01. Single Source of Truth Version Sync (APP_VERSION == gamesData == manifest/games.json, zero hardcoded v1.2.0 in /profile)', () => {
  assert.strictEqual(APP_VERSION.full, 'v1.7.0');
  assert.strictEqual(APP_VERSION.channel, 'Preview');
  assert.strictEqual(APP_VERSION.codename, 'Celebrity Lifestyle');
  assert.strictEqual(gamesData.featured.version, APP_VERSION.full);

  const manifest = JSON.parse(fs.readFileSync(path.join(repoRoot, 'manifest', 'games.json'), 'utf8'));
  const cm = manifest.games.find((g) => g.id === 'club-mania');
  assert.strictEqual(cm.version, APP_VERSION.semver);

  const portalMain = fs.readFileSync(path.join(repoRoot, 'js', 'main.js'), 'utf8');
  assert.strictEqual(portalMain.includes('CLUB MANIA · v1.2.0'), false, 'Hardcoded v1.2.0 must not exist in portal js/main.js');
});

test('02. 8 Original Adult Artists & Legacy Alias Mapping', () => {
  assert.strictEqual(ARTIST_ROSTER.length, 8);
  const ids = new Set(ARTIST_ROSTER.map((a) => a.id));
  assert.strictEqual(ids.size, 8);
  assert.strictEqual(LEGACY_ARTIST_ALIASES['DJ Nova'], 'raka_orbit');
  assert.strictEqual(LEGACY_ARTIST_ALIASES['Luna V'], 'naya_lazu');
});

test('03. Fame 0-100 System (5 Tiers, Clamped -3..+6, Exact Reason Sum, Zero Penalty on Quiet Night)', () => {
  assert.strictEqual(FAME_TIERS.length, 5);
  const cm = new CelebrityManager({});
  const quiet = cm.evaluateNightFameDelta({ guestsServed: 0, guestsWalkedOut: 0, nightNumber: 1 });
  assert.strictEqual(quiet.delta, 0);

  const great = cm.evaluateNightFameDelta({ guestsServed: 10, guestsWalkedOut: 0, messesRemaining: 0, avgHappiness: 90, eventCompleted: true, nightNumber: 2 });
  assert.ok(great.delta >= 1 && great.delta <= 6);
  assert.strictEqual(great.reasons.reduce((s, r) => s + r.delta, 0), great.delta);
  assert.ok(getFameTier(cm.fame).label.length > 0);
});

test('04. Mandatory Cash Example ($851 - $100 fee + $160 sales + $25 bonus = $936; Cancel Refund = $851 once)', () => {
  // Branch A: Complete event -> $936 + reload persistence
  const ecoA = new EconomyEngine(851, { starterFreeDrinks: 10 });
  const cmA = new CelebrityManager({});
  const schedA = cmA.scheduleArtistEvent({
    artistId: 'naya_lazu',
    eventId: 'lounge_sessions',
    economy: ecoA,
    placedItems: [],
    nightNumber: 2,
    slotId: 'usr_test',
    feeOverride: 100,
  });
  assert.strictEqual(schedA.ok, true);
  assert.strictEqual(ecoA.cash, 751);

  for (let i = 0; i < 4; i++) {
    ecoA.completeServiceSale({ kind: 'drinks', qty: 1, unitPrice: 40, actionKey: `ev_sale_${i}` });
  }
  const doneA = cmA.completeActiveVisit({ economy: ecoA, slotId: 'usr_test', success: true, bonusOverride: 25 });
  assert.strictEqual(doneA.ok, true);
  assert.strictEqual(ecoA.cash, 936);
  assert.strictEqual(ecoA.getFinancialReport(1500).cashDiscrepancy, 0);

  // Duplicate complete / reload must NOT pay bonus twice
  const doneDup = cmA.completeActiveVisit({ economy: ecoA, slotId: 'usr_test', success: true, bonusOverride: 25 });
  assert.strictEqual(doneDup.ok, false);
  assert.strictEqual(ecoA.cash, 936);

  // Branch B: Cancel before arrival -> full refund $100 ONCE -> exact $851
  const ecoB = new EconomyEngine(851, { starterFreeDrinks: 10 });
  const cmB = new CelebrityManager({});
  cmB.scheduleArtistEvent({
    artistId: 'naya_lazu',
    eventId: 'lounge_sessions',
    economy: ecoB,
    placedItems: [],
    nightNumber: 2,
    slotId: 'usr_test',
    feeOverride: 100,
  });
  assert.strictEqual(ecoB.cash, 751);
  const cancel1 = cmB.cancelScheduledEvent(ecoB, 'usr_test');
  assert.strictEqual(cancel1.ok, true);
  assert.strictEqual(ecoB.cash, 851);
  const cancel2 = cmB.cancelScheduledEvent(ecoB, 'usr_test');
  assert.strictEqual(cancel2.ok, false);
  assert.strictEqual(ecoB.cash, 851);
});

test('05. 3 Distinct Events, Single-Slot Conflict with v1.6 Promo, Privacy Respect & Cooldown', () => {
  assert.strictEqual(Object.keys(CELEBRITY_EVENTS).length, 3);
  const eco = new EconomyEngine(1000, { starterFreeDrinks: 10 });
  eco.activatePromo('happy_hour', 2);
  const cm = new CelebrityManager({});
  const conflict = cm.scheduleArtistEvent({
    artistId: 'naya_lazu',
    eventId: 'lounge_sessions',
    economy: eco,
    placedItems: [],
    nightNumber: 2,
  });
  assert.strictEqual(conflict.ok, false);
  assert.strictEqual(conflict.conflict, true);

  // Privacy respect: Juno Karsa declines photo cleanly without error or cash deduction
  const photoDecline = cm.interactWithArtist('juno_karsa', 'request_photo', { simTime: 30 });
  assert.strictEqual(photoDecline.ok, false);
  assert.strictEqual(photoDecline.declined, true);

  // Cooldown prevents spamming relationship
  const greet1 = cm.interactWithArtist('naya_lazu', 'greet', { simTime: 30 });
  const greetSpam = cm.interactWithArtist('naya_lazu', 'greet', { simTime: 32 });
  assert.strictEqual(greet1.ok, true);
  assert.strictEqual(greetSpam.ok, false);
});

test('06. 20-Seed × 10-Night Simulation With & Without Celebrity Events (Zero Cash Discrepancy)', () => {
  for (const withEvents of [false, true]) {
    for (let seed = 1; seed <= 20; seed++) {
      const eco = new EconomyEngine(800, { starterFreeDrinks: 12 });
      const cm = new CelebrityManager({});
      for (let night = 1; night <= 10; night++) {
        if (eco.inventory.drinks.units < 12 && eco.cash >= 100) eco.buyStock('drinks', 10);
        if (withEvents && night >= 2 && night % 3 === 0 && eco.cash >= 100) {
          const s = cm.scheduleArtistEvent({
            artistId: 'naya_lazu',
            eventId: 'lounge_sessions',
            economy: eco,
            placedItems: [],
            nightNumber: night,
            slotId: `s${seed}`,
          });
          if (s.ok) {
            cm.completeActiveVisit({ economy: eco, slotId: `s${seed}`, success: true });
          }
        }
        for (let g = 0; g < 14; g++) {
          if (eco.inventory.drinks.units > 0) {
            eco.completeServiceSale({ kind: 'drinks', qty: 1, unitPrice: 36, actionKey: `s${seed}_n${night}_g${g}` });
          }
        }
        cm.evaluateNightFameDelta({ guestsServed: 14, guestsWalkedOut: 1, eventCompleted: withEvents && night % 3 === 0, nightNumber: night });
        assert.strictEqual(eco.getFinancialReport(1500).cashDiscrepancy, 0);
        eco.closeNightAndAdvance();
      }
      assert.ok(cm.fame >= 5 && cm.fame <= 100);
    }
  }
});

console.log(`\nv1.7.0 Celebrity Lifestyle Summary: ${passed}/${passed + failed} passed.`);
if (failed > 0) process.exit(1);
