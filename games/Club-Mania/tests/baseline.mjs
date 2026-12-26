import assert from 'node:assert/strict';
import { Pathfinder } from '../js/pathfinding.js';
import { SaveManager, STORAGE_KEY } from '../js/storage.js';
import { getDiningLayout, getEffectiveFootprint } from '../js/transforms.js';
import { getCatalogItem } from '../js/catalog.js';
import { CrowdManager } from '../js/ai.js';
import { simulateNightStrategy } from '../js/nightMode.js';

function installMemoryStorage() {
  const store = new Map();
  globalThis.localStorage = {
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(k, String(v)); },
    removeItem(k) { store.delete(k); },
    clear() { store.clear(); },
  };
  return store;
}

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (err) {
    results.push({ name, ok: false, error: err.message });
  }
}

// P0-1: Empty placedItems save must stay empty (cash=9876, level=8, placedItems=[]) + cash=0 safe
test('P0-1: Save with cash=9876, level=8, placedItems=[] and cash=0 both validate and load cleanly', () => {
  const store = installMemoryStorage();
  const payload = {
    version: 2,
    cash: 9876,
    totalEarned: 12000,
    level: 8,
    xp: 50,
    rating: 2.5,
    currentGenre: 'house',
    placedItems: [],
    staffCounts: { bartender: 0, waiter: 0, bouncer: 0, promoter: 0 },
    missionProgress: {},
    claimedMissions: [],
    stats: {},
    muted: false,
    timestamp: Date.now(),
  };
  store.set(STORAGE_KEY, JSON.stringify(payload));
  const sm = new SaveManager({ state: {}, audio: { muted: false }, showToast() {} });
  const loaded = sm.load();
  assert.ok(loaded);
  assert.equal(loaded.cash, 9876);
  assert.equal(loaded.level, 8);
  assert.deepEqual(loaded.placedItems, []);

  // Also check cash=0 is accepted and never replaced by truthy fallback
  const zeroCheck = sm.validatePayload({ ...payload, cash: 0 });
  assert.equal(zeroCheck.ok, true);
});

// P0-2: Corrupt / invalid / future-version imports rejected BEFORE mutating existing save
test('P0-2: Corrupt & future-version imports rejected without mutating existing save', () => {
  const store = installMemoryStorage();
  const original = JSON.stringify({
    version: 2,
    cash: 5000,
    level: 3,
    placedItems: [{ uid: 'i1', id: 'dance_tile', gx: 5, gy: 5, rotation: 0 }],
  });
  store.set(STORAGE_KEY, original);

  const sm = new SaveManager({ state: {}, audio: { muted: false }, showToast() {} });
  const badInputs = [
    '{"cash":12,"placedItems":[null]}',
    '{"version":999,"cash":100,"placedItems":[]}',
    '{"version":2,"cash":100,"rating":"five","placedItems":[]}',
    '{"version":2,"cash":100,"placedItems":[{"uid":"x","id":"unknown_item","gx":1,"gy":1}]}',
    '{"version":2,"cash":-50,"placedItems":[]}',
    'not json',
  ];

  for (const bad of badInputs) {
    let threw = false;
    try { sm.importJson(bad); } catch { threw = true; }
    assert.equal(threw, true, `Should reject: ${bad}`);
    assert.equal(store.get(STORAGE_KEY), original, 'Existing save must remain byte-for-byte identical');
  }

  // Valid import locks autosave during reload window
  sm.importJson('{"version":2,"cash":0,"level":2,"placedItems":[]}');
  assert.equal(sm.importLock, true, 'importLock must block autosave during reload delay');
  assert.equal(sm.save(true), false, 'save() must be blocked while importLock is active');
});

// P0-3: Pathfinding distinguishes ARRIVED, FOUND, UNREACHABLE, EXHAUSTED
test('P0-3: Pathfinder distinguishes ARRIVED, FOUND, UNREACHABLE, and EXHAUSTED', () => {
  const pf = new Pathfinder(14);
  const wall = [];
  for (let y = 0; y < 14; y++) {
    wall.push({ gx: 4, gy: y, w: 1, h: 1, isFloor: false });
  }
  pf.rebuildGrid(wall);

  const blocked = pf.findPathResult(1, 6, 8, 6);
  assert.equal(blocked.status, 'UNREACHABLE');
  assert.deepEqual(blocked.path, []);

  const arrived = pf.findPathResult(1, 6, 1, 6);
  assert.equal(arrived.status, 'ARRIVED');
  assert.deepEqual(arrived.path, []);

  const found = pf.findPathResult(1, 6, 3, 6);
  assert.equal(found.status, 'FOUND');
  assert.ok(found.path.length > 0);

  const exhausted = pf.findPathResult(1, 6, 3, 12, 2);
  assert.equal(exhausted.status, 'EXHAUSTED');
});

// P0-4 & Phase 5.1 §1: Dining table sell/move/rotate releases seat, clears waiter & prevents double-pay
test('P0-4 / 5.1: releaseFurnitureOccupants frees seated patron, waiter tray, and prevents double-pay', () => {
  const pf = new Pathfinder(14);
  const table = { uid: 'T1', id: 'dining_set_classic', gx: 6, gy: 6, w: 2, h: 1, rotation: 0, isDining: true, servedItems: [{ patronUid: 'p1', type: 'food', color: '#ea580c' }] };
  const mockApp = {
    state: {
      cash: 1000,
      placedItems: [table],
      staffCounts: { waiter: 1, bartender: 0, bouncer: 0, promoter: 0 },
      stats: { drinksServed: 0, mealsServed: 0, peakPatrons: 0 },
      avatar: { skin: '#e8b99c', hairStyle: 'short', hairColor: '#000', outfit: 'outfit_casual', accessory: 'acc_none', unlockedWardrobe: [] },
    },
    pathfinder: pf,
    build: { totalCapacity: 12, totalHype: 50 },
    events: { getDrinkCashMultiplier: () => 1, getTipMultiplier: () => 1, getSpawnRateMultiplier: () => 1, getThirstRateMultiplier: () => 1, isViralActive: () => false },
    gameplay: { isHypeDropActive: () => false },
    wardrobe: { getTipBonusMultiplier: () => 1, getVipChanceBonus: () => 0 },
    audio: { sfxFoodServe() {}, sfxCash() {} },
    particles: { spawnBurst() {}, spawnFloatingText() {} },
    progression: { addXp() {} },
    missions: { checkAll() {} },
    addCash(amt) { mockApp.state.cash += amt; },
    updateHud() {},
  };

  pf.rebuildGrid([table]);
  const crowd = new CrowdManager(mockApp);
  const patron = {
    uid: 'p1', tier: 'regular', gx: 6.3, gy: 6.5, state: 'SITTING_ORDERING',
    diningTableUid: 'T1', seatKey: 'T1:0', seatPos: { x: 6.3, y: 6.5 },
    orderItem: { name: 'Club Burger', price: 50, type: 'food', color: '#ea580c' },
    path: [], isMoving: false, happiness: 80,
  };
  const waiter = {
    uid: 'w1', isStaff: true, staffType: 'waiter', gx: 5, gy: 6,
    staffState: 'DELIVERING', targetPatronUid: 'p1', carrying: { type: 'food', color: '#ea580c' }, path: [],
  };
  crowd.patrons.push(patron);
  crowd.staff.push(waiter);

  // Serve once (pays) then try serving again (must NOT double-pay)
  const cashBefore = mockApp.state.cash;
  crowd.serveDiningOrder(patron, true);
  const cashAfterFirst = mockApp.state.cash;
  assert.ok(cashAfterFirst > cashBefore, 'First serve must award cash');
  crowd.serveDiningOrder(patron, false);
  assert.equal(mockApp.state.cash, cashAfterFirst, 'Second serve on already-eating patron must NOT double-pay');

  // Now simulate selling table T1
  mockApp.state.placedItems = [];
  pf.rebuildGrid([]);
  crowd.releaseFurnitureOccupants('T1');

  assert.equal(patron.diningTableUid, null, 'diningTableUid must be cleared');
  assert.equal(patron.seatKey, null, 'seatKey must be cleared');
  assert.equal(waiter.targetPatronUid, null, 'waiter target must be cleared');
  assert.equal(waiter.carrying, null, 'waiter tray must be cleared');
  assert.equal(waiter.staffState, 'IDLE', 'waiter must return to IDLE');
  assert.equal(pf.isWalkable(Math.round(patron.gx), Math.round(patron.gy)), true, 'patron relocated to open tile');
});

// Phase 5.1 §2: 3 dining tables × 4 rotations = 12 layout matrices verified
test('Phase 5.1 §2: All 3 dining tables × 4 rotations produce valid seats, facing & plateAnchors', () => {
  const ids = ['dining_set_classic', 'dining_booth_luxe', 'dining_vip_table'];
  for (const id of ids) {
    const def = getCatalogItem(id);
    assert.ok(def, `Catalog item ${id} must exist`);
    for (let rot = 0; rot < 4; rot++) {
      const fp = getEffectiveFootprint(def, rot);
      const item = { uid: `${id}_${rot}`, id, gx: 5, gy: 5, w: fp.w, h: fp.h, rotation: rot };
      const layout = getDiningLayout(item);
      assert.equal(layout.seats.length, def.seats, `${id} rot ${rot} seat count`);
      assert.ok(layout.plateAnchors.length >= 2, `${id} rot ${rot} plate anchors`);
      for (const s of layout.seats) {
        assert.ok(['N', 'S', 'E', 'W'].includes(s.facing), `Valid facing for ${s.seatId}`);
        assert.ok(s.gx >= item.gx && s.gx <= item.gx + item.w, `Seat X in bounds for ${s.seatId}`);
        assert.ok(s.gy >= item.gy && s.gy <= item.gy + item.h, `Seat Y in bounds for ${s.seatId}`);
      }
    }
  }
});

// Phase 6 acceptance test: Accept All vs Two Waves on same seed with slow bar (1 bartender)
test('Phase 6 Acceptance: Two Waves outperforms Accept All on slow bar (same seed)', () => {
  const allRes = simulateNightStrategy({ seed: 42, strategy: 'accept_all', bartenders: 1, capacity: 14 });
  const waveRes = simulateNightStrategy({ seed: 42, strategy: 'two_waves', bartenders: 1, capacity: 14 });

  console.log('  [Night Sim seed=42] accept_all:', JSON.stringify(allRes));
  console.log('  [Night Sim seed=42] two_waves :', JSON.stringify(waveRes));

  assert.ok(waveRes.walkouts <= allRes.walkouts, 'Two Waves should have fewer or equal walkouts');
  assert.ok(waveRes.served >= allRes.served, 'Two Waves should serve at least as many guests');
  assert.ok(waveRes.medianWaitSec <= allRes.medianWaitSec, 'Two Waves should reduce median wait time');
  assert.ok(waveRes.profit >= allRes.profit, 'Two Waves should earn higher or equal profit');
});

let failed = 0;
for (const r of results) {
  if (r.ok) {
    console.log(`PASS: ${r.name}`);
  } else {
    failed++;
    console.log(`FAIL: ${r.name}\n  -> ${r.error}`);
  }
}
console.log(`\nSummary: ${results.length - failed}/${results.length} passed.`);
if (failed > 0) process.exit(1);
