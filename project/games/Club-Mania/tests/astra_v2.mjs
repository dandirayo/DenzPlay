import assert from 'node:assert/strict';
import { gridToWorld } from '../js/assets.js';
import { PERSONALITIES, REGULAR_GUESTS, scoreActivities, recordRegularMemory, advanceArtistRelation, OrderPipeline } from '../js/socialSystem.js';
import { PRO_DJS, DJManager, getDefaultDjState } from '../js/djSystem.js';
import { DANCE_MOVES, FOLLOW_MILESTONES, DanceManager, getDefaultDanceState } from '../js/danceSystem.js';
import { CONFIG } from '../js/config.js';
import { STAFF_CATALOG, DJ_BOOTH_TIERS, getDjBoothTier } from '../js/catalog.js';
import { Pathfinder } from '../js/pathfinding.js';

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (err) {
    results.push({ name, ok: false, error: err.message });
  }
}

// Fase 6.1: Famous Board exact isometric wallSlope === 0.5 on 68x34 tile
test('Phase 6.1: Famous Board wallSlope on right-back wall is exact 0.5', () => {
  const w1 = gridToWorld(5, 0);
  const w2 = gridToWorld(8.2, 0);
  const slope = (w2.y - w1.y) / (w2.x - w1.x);
  assert.ok(Math.abs(slope - 0.5) < 1e-9, `Expected slope 0.5, got ${slope}`);
});

// Fase 7: 10 Personalities, 3 Regulars with memory, Utility Scoring, Artist Relations, OrderPipeline & Cleaner
test('Phase 7: 10 personalities, 3 regulars with memory, utility scoring, order pipeline, cleaner staff', () => {
  assert.equal(PERSONALITIES.length, 10);
  assert.deepEqual(Object.keys(REGULAR_GUESTS).sort(), ['bayu', 'nara', 'sela']);
  assert.ok(STAFF_CATALOG.some((s) => s.id === 'cleaner'), 'Cleaner staff must exist');

  const state = { regularMemories: {}, artistRelations: {} };
  const mem = recordRegularMemory(state, 'sela', { cause: 'food_wait', value: 42 });
  assert.ok(mem.lastQuote.includes('42s'), 'Sela quote must reflect real measured wait time');

  const rel1 = advanceArtistRelation(state, 'DJ Nova');
  const rel2 = advanceArtistRelation(state, 'DJ Nova');
  assert.equal(rel1.visits, 2);
  assert.equal(rel2.level, 'Friend');

  const picked = scoreActivities({ personality: 'food_lover' }, [
    { kind: 'dance', feasible: true, need: 0.4, priceFit: 1, comfort: 0.6, distance: 3, queueLen: 0 },
    { kind: 'dining', feasible: true, need: 0.9, priceFit: 0.9, comfort: 0.9, distance: 4, queueLen: 0 },
  ]);
  assert.equal(picked.kind, 'dining');
  assert.ok(picked.reason.includes('Food Lover'));

  // Single-settlement OrderPipeline prevents double-pay
  const pipe = new OrderPipeline();
  const ord = pipe.createOrder({ patronId: 'p1', stationUid: 'bar1', item: 'Mojito' });
  assert.equal(pipe.settle(ord.orderId), true);
  assert.equal(pipe.settle(ord.orderId), false, 'Second settle on same orderId must return false');
});

// Fase 8: 6 Pro DJs, 5 Genres, Skill Upgrades & Signature Ultimate
test('Phase 8: 6 Pro DJs, 5 genres, skill upgrades, and Ultimate gauge 0..100', () => {
  assert.equal(PRO_DJS.length, 6);
  assert.equal(Object.keys(CONFIG.GENRES).length, 5);

  const mockApp = {
    state: { cash: 3000, currentGenre: 'house', dj: getDefaultDjState(), placedItems: [{ id: 'dj_booth_basic' }] },
    audio: { setGenre() {}, sfxCash() {}, sfxError() {}, sfxLevelUp() {}, sfxHypeDrop() {} },
    particles: { spawnConfetti() {}, spawnFloatingText() {} },
    crowd: { patrons: [{ happiness: 60 }], spawnGroup() {} },
    storage: { save() {} },
    showToast() {},
    updateHud() {},
  };

  const djm = new DJManager(mockApp);
  assert.equal(djm.hireForHour('luna'), true);
  assert.equal(mockApp.state.cash, 3000 - 620);
  assert.equal(mockApp.state.currentGenre, 'electronic');
  assert.equal(djm.getHypeBonus(), 80, 'Active DJ Luna must add +80 Hype');
  assert.ok(PRO_DJS.every((d) => d.hourlyRate > 0 && d.hypeBonus > 0 && d.avatar), 'All 6 DJs must have hourlyRate, hypeBonus & avatar');

  djm.addGauge(100, 'combo');
  assert.equal(djm.triggerUltimate(), true);
  assert.equal(djm.isUltimateActive(), true);
  assert.equal(djm.triggerUltimate(), false, 'Cannot trigger second ultimate while active');

  // Shift expiry removes active DJ hype cleanly
  djm.update(181);
  assert.equal(djm.getActiveDj(), null);
  assert.equal(djm.getHypeBonus(), 0);
});

// Single Upgradeable Compact 2x1 DJ Booth (10 Tiers) + Rebalanced Prices + Hourly Staff Wages
test('DJ Booth 10 Compact 2x1 Tiers, Rebalanced Economy & Hourly Staff Wages', () => {
  assert.equal(DJ_BOOTH_TIERS.length, 10);
  for (let lv = 1; lv <= 10; lv++) {
    const tier = getDjBoothTier(lv);
    assert.equal(tier.w, 2, `Tier ${lv} must stay compact w=2`);
    assert.equal(tier.h, 1, `Tier ${lv} must stay compact h=1`);
  }
  assert.equal(getDjBoothTier(10).hype, 500);

  for (let lv = 2; lv <= 10; lv++) {
    assert.ok(getDjBoothTier(lv).hype > getDjBoothTier(lv - 1).hype, `Hype must strictly increase at Lv ${lv}`);
    assert.ok(getDjBoothTier(lv).upgradeCost > getDjBoothTier(lv - 1).upgradeCost, `Cost must strictly increase at Lv ${lv}`);
  }

  assert.equal(CONFIG.STARTING_CASH, 800, 'Starting cash rebalanced to $800');
  assert.ok(STAFF_CATALOG.every((s) => typeof s.hourlyWage === 'number' && s.hourlyWage > 0), 'Every staff type must have an hourlyWage');
});

// Fase 9: 8 Dance Moves, Follow My Dance milestones (no double-pay) & Dance Battle
test('Phase 9: 8 dance moves, Follow My Dance unique participants & Dance Battle', () => {
  assert.equal(DANCE_MOVES.length, 8);
  assert.equal(FOLLOW_MILESTONES.length, 5);

  const pf = new Pathfinder(14);
  pf.rebuildGrid([]);
  let totalCash = 0;
  const mockApp = {
    state: {
      level: 5,
      cash: 500,
      dance: getDefaultDanceState(),
      placedItems: [{ id: 'dance_tile', gx: 5, gy: 5, w: 1, h: 1, isFloor: true }],
    },
    pathfinder: pf,
    crowd: {
      owner: { gx: 5, gy: 5, state: 'IDLE' },
      patrons: [
        { uid: 'p1', gx: 5, gy: 5, state: 'DANCING', happiness: 70 },
        { uid: 'p2', gx: 6, gy: 5, state: 'DANCING', happiness: 70 },
        { uid: 'p3', gx: 5, gy: 6, state: 'DANCING', happiness: 70 },
      ],
      walkOwnerTo() { return true; },
    },
    dj: { getComboMultiplier: () => 1, addGauge() {} },
    gameplay: { isHypeDropActive: () => false },
    audio: { sfxClick() {}, sfxError() {}, sfxHypeDrop() {}, sfxCash() {}, sfxLevelUp() {} },
    particles: { spawnBurst() {}, spawnFloatingText() {}, spawnConfetti() {} },
    progression: { addXp() {} },
    storage: { save() {} },
    showToast() {},
    addCash(amt) { totalCash += amt; },
  };

  const dm = new DanceManager(mockApp);
  assert.equal(dm.isMoveUnlocked('robot'), true, 'Level 5 unlocks Robot Dance');
  assert.equal(dm.equipMove('robot'), true);
  assert.equal(dm.startFollowMyDance(), true);
  dm.update(0.1);
  assert.equal(dm.chainParticipants.size, 3);
  assert.equal(totalCash, 40, '3-dancer milestone awards $40 exactly once');
  dm.update(0.1);
  assert.equal(totalCash, 40, 'Same milestone must NOT double-pay on next tick');

  // Dance Battle win unlocks Cyber Wave
  const b = dm.startBattle();
  let last;
  for (const expected of b.pattern) {
    last = dm.submitBattleTap(expected);
  }
  assert.equal(last.finished, true);
  assert.equal(last.won, true);
  assert.equal(dm.isMoveUnlocked('cyber_wave'), true);
});

let failed = 0;
for (const r of results) {
  if (r.ok) console.log(`PASS: ${r.name}`);
  else {
    failed++;
    console.log(`FAIL: ${r.name}\n  -> ${r.error}`);
  }
}
console.log(`\nAstra V2 Summary: ${results.length - failed}/${results.length} passed.`);
if (failed > 0) process.exit(1);
