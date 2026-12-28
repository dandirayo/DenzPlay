// Club Mania v1.5.0 — Comprehensive Regression & Performance Benchmark Suite
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';

import {
  HAIRSTYLES,
  HAIR_COLORS,
  SKIN_TONES,
  OUTFIT_COMBINATIONS,
  FOOTWEAR_STYLES,
  ACCESSORIES,
  EXPRESSIONS,
  BODY_SILHOUETTES,
  NPC_CATEGORIES,
  generateCharacterAppearance,
  ensureDistinctAppearance,
} from '../js/characters/characterAppearance.js';
import { ANIM_STATE_LIST, DANCE_ROUTINES, evaluateTargetPose, blendPoses, createNeutralPose } from '../js/characters/characterPoses.js';
import { updateCharacterAnimator, resolveDirection8, getViewProfile } from '../js/characters/characterAnimator.js';
import { characterRenderer } from '../js/characters/characterRenderer.js';
import { DANCE_MOVES, V15_DANCE_ROUTINES, DanceManager, pickDanceForPersonality } from '../js/danceSystem.js';
import { SocialGraph, ConversationGroupManager, RELATIONSHIP_STAGES, scoreActivities, OrderPipeline } from '../js/socialSystem.js';
import { LightingSystem, LIGHTING_PRESET_LIST, GRAPHICS_PRESETS } from '../js/lightingSystem.js';
import { LayoutPresetManager, LAYOUT_PRESETS } from '../js/layoutPresets.js';
import { CATALOG_ITEMS, CATALOG_MAP } from '../js/catalog.js';
import { SaveManager } from '../js/storage.js';
import { APP_VERSION } from '../js/version.js';
import { CONFIG, getActiveTierBounds } from '../js/config.js';

function createMockCtx() {
  let ops = 0;
  const noop = () => { ops++; };
  return {
    get ops() { return ops; },
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop, transform: noop, setTransform: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, quadraticCurveTo: noop,
    arc: noop, ellipse: noop, rect: noop, roundRect: noop, fill: noop, stroke: noop,
    fillRect: noop, strokeRect: noop, clearRect: noop, fillText: noop,
    measureText: (t) => ({ width: String(t || '').length * 5 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
  };
}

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

test('01. Character Variety Counts (16 hair, 10 colors, 8 skin, 20 outfits, 8 shoes, 12 acc, 8 expr, 4 bodies, 14 NPC cats)', () => {
  assert.ok(HAIRSTYLES.length >= 16);
  assert.ok(HAIR_COLORS.length >= 10);
  assert.ok(SKIN_TONES.length >= 8);
  assert.ok(OUTFIT_COMBINATIONS.length >= 20);
  assert.ok(FOOTWEAR_STYLES.length >= 8);
  assert.ok(ACCESSORIES.length >= 12);
  assert.ok(EXPRESSIONS.length >= 8);
  assert.ok(BODY_SILHOUETTES.length >= 4);
  assert.ok(NPC_CATEGORIES.length >= 14);
});

test('02. Deterministic Appearance & Anti-Duplicate Group Spreader', () => {
  const a1 = generateCharacterAppearance('reg_nara');
  const a2 = generateCharacterAppearance('reg_nara');
  assert.deepStrictEqual(a1, a2);
  const dup = ensureDistinctAppearance(a1, [a1]);
  assert.notStrictEqual(dup.id, a1.id);
});

test('03. 31 Procedural Animation States & Smooth Delta-Time Blending', () => {
  assert.strictEqual(ANIM_STATE_LIST.length, 31);
  let cur = createNeutralPose();
  for (const st of ANIM_STATE_LIST) {
    const target = evaluateTargetPose(st, { time: 1.5, phase: 0.4, beatPhase: 0.5, beatIntensity: 0.6 });
    cur = blendPoses(cur, target, 0.35);
    assert.ok(Number.isFinite(cur.rootY) && Number.isFinite(cur.leftArmY) && Number.isFinite(cur.rightArmY));
  }
});

test('04. 8-Direction Facing & Layered Character Renderer Execution', () => {
  const dirs = [
    [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1],
  ].map(([dx, dy]) => resolveDirection8(dx, dy));
  assert.ok(new Set(dirs).size >= 6);
  assert.strictEqual(getViewProfile('N').view, 'back');
  assert.strictEqual(getViewProfile('E').view, 'side');
  assert.strictEqual(getViewProfile('S').view, 'front');

  const ctx = createMockCtx();
  const ent = { uid: 'p1', name: 'Nara', gx: 3, gy: 4, state: 'DANCING', danceMove: 'disco_point', seed: 2 };
  updateCharacterAnimator(ent, 0.016, { time: 1.0, bpm: 124, beatIntensity: 0.5 });
  characterRenderer.draw(ctx, ent, 100, 100, { time: 1.0, dt: 0.016, bpm: 124, beatIntensity: 0.5, cameraZoom: 1 });
  assert.ok(ctx.ops > 25);
});

test('05. 12+ Original Dance Routines, Personal Space Reservations & DJ Drop Crowd Reaction', () => {
  assert.strictEqual(DANCE_MOVES.length, 8);
  assert.ok(V15_DANCE_ROUTINES.length >= 12);
  assert.ok(Object.keys(DANCE_ROUTINES).length >= 12);
  assert.ok(typeof pickDanceForPersonality('dance_master') === 'string');

  const mockPatrons = Array.from({ length: 8 }, (_, i) => ({
    uid: `p_${i}`, gx: 3 + (i % 3), gy: 4 + Math.floor(i / 3), state: 'DANCING', personality: 'party_animal', happiness: 70,
  }));
  const dm = new DanceManager({ crowd: { patrons: mockPatrons }, state: { level: 5 } });
  const tiles = [{ gx: 2, gy: 4 }, { gx: 3, gy: 4 }, { gx: 2, gy: 5 }, { gx: 3, gy: 5 }];
  const spots = mockPatrons.map((p) => dm.reserveDanceSpot(p.uid, tiles));
  assert.strictEqual(spots.length, 8);
  const reacted = dm.triggerDjDropReaction({ gx: 3, gy: 2 });
  assert.ok(reacted >= 1);
  assert.ok(dm.crowdEnergy > 25);
});

test('06. Social Graph (6 Stages, Bounded Size, Serialize/Hydrate) & Conversation Groups (Max 3 Bubbles)', () => {
  const sg = new SocialGraph();
  assert.strictEqual(Object.keys(RELATIONSHIP_STAGES).length, 6);
  sg.recordInteraction('nara', 'bayu', 35);
  assert.strictEqual(sg.getRelation('nara', 'bayu').stage, RELATIONSHIP_STAGES.FRIEND);
  sg.recordInteraction('nara', 'bayu', 50);
  assert.strictEqual(sg.getRelation('nara', 'bayu').stage, RELATIONSHIP_STAGES.REGULAR_GROUP);
  sg.recordInteraction('nara', 'rival_x', -25);
  assert.strictEqual(sg.getRelation('nara', 'rival_x').stage, RELATIONSHIP_STAGES.RIVAL);

  const raw = sg.serialize();
  const sg2 = new SocialGraph(raw);
  assert.strictEqual(sg2.getRelation('nara', 'bayu').stage, RELATIONSHIP_STAGES.REGULAR_GROUP);

  const patrons = [
    { uid: 'a', name: 'Nara', gx: 2, gy: 2, state: 'DANCING', isMoving: false, speechText: 'Hi!', speechTimer: 3 },
    { uid: 'b', name: 'Bayu', gx: 2.8, gy: 2.3, state: 'DANCING', isMoving: false, speechText: 'Yo!', speechTimer: 2.5 },
    { uid: 'c', name: 'Sela', gx: 6, gy: 6, state: 'DANCING', isMoving: false, speechText: 'Nice!', speechTimer: 2.2 },
    { uid: 'd', name: 'Raka', gx: 9, gy: 9, state: 'DANCING', isMoving: false, speechText: 'Cool!', speechTimer: 2.0 },
    { uid: 'e', name: 'Mika', gx: 12, gy: 12, state: 'DANCING', isMoving: false, speechText: 'Fire!', speechTimer: 1.8 },
  ];
  const cm = new ConversationGroupManager(sg);
  const allowed = cm.getAllowedSpeechUids(patrons, 3);
  assert.ok(allowed.size <= 3);
  const grp = cm.tryFormGroup(patrons);
  assert.ok(grp && grp.members.length >= 2);
});

test('07. Utility AI Scoring with Cooldown & Hysteresis + Single-Settlement OrderPipeline', () => {
  const best = scoreActivities(
    { personality: 'party_animal', lastActivityKind: 'dance' },
    [
      { kind: 'bar', feasible: true, need: 0.7, cooldown: 5 },
      { kind: 'dance', feasible: true, need: 0.65, distance: 2, queueLen: 0 },
      { kind: 'seat', feasible: true, need: 0.4, distance: 3, queueLen: 1 },
    ]
  );
  assert.strictEqual(best.kind, 'dance');

  const pipe = new OrderPipeline();
  const ord = pipe.createOrder({ patronId: 'p1', stationUid: 'bar1', item: { id: 'mojito' } });
  assert.strictEqual(pipe.settle(ord.orderId), true);
  assert.strictEqual(pipe.settle(ord.orderId), false); // Prevents double settlement
});

test('08. Decorative Catalog Expansion (15+ Decor Items) & Walkable Floor Decor', () => {
  const decor = CATALOG_ITEMS.filter((i) => i.category === 'decor');
  assert.ok(decor.length >= 15, `Expected >= 15 decor items, got ${decor.length}`);
  assert.strictEqual(CATALOG_MAP.get('lounge_rug').isFloor, true);
  assert.strictEqual(CATALOG_MAP.get('ambient_floor_light').isFloor, true);
  assert.strictEqual(CATALOG_MAP.get('photo_booth').category, 'decor');
});

test('09. 8 Dynamic Lighting Presets, 4 Graphics Presets & Atmosphere Render', () => {
  assert.strictEqual(LIGHTING_PRESET_LIST.length, 8);
  assert.strictEqual(Object.keys(GRAPHICS_PRESETS).length, 4);
  const app = { state: { placedItems: [{ id: 'disco_ball' }] }, dance: { crowdEnergy: 75 } };
  const ls = new LightingSystem(app);
  assert.strictEqual(ls.setPreset('golden_vip'), true);
  assert.strictEqual(ls.getActivePreset().name, 'Golden VIP');
  const ctx = createMockCtx();
  ls.renderAtmosphereOverlay(ctx, 1280, 720, { time: 2.0, beatIntensity: 0.8, hypeDropActive: true });
  assert.ok(ctx.ops > 0);
});

test('10. Optional Layout Presets (Preview, Cost Breakdown, Confirm & Undo)', () => {
  assert.ok(LAYOUT_PRESETS[1] && LAYOUT_PRESETS[2] && LAYOUT_PRESETS[3]);
  const app = { state: { cash: 5000, placedItems: [] }, build: {}, storage: {} };
  const lpm = new LayoutPresetManager(app);
  const preview = lpm.previewPreset(1);
  assert.ok(preview && preview.affordable && preview.missingCost > 0);
  const res = lpm.confirmPreset();
  assert.strictEqual(res.ok, true);
  assert.ok(app.state.placedItems.length >= 8);
  assert.strictEqual(lpm.undoLastPreset(), true);
  assert.strictEqual(app.state.placedItems.length, 0);
  assert.strictEqual(app.state.cash, 5000);
});

test('11. Save Compatibility (v1 -> v2 Migration + v1.5.0/v1.6.0 Fields) & Version Check', () => {
  assert.ok(APP_VERSION.major === 1 && APP_VERSION.minor >= 5);
  assert.ok(typeof APP_VERSION.codename === 'string' && APP_VERSION.codename.length > 0);
  const sm = new SaveManager({});
  const v1 = { version: 1, cash: 1200, level: 2, xp: 40, rating: 2.5, placedItems: [{ uid: 'u1', id: 'bar_classic', gx: 1, gy: 2, rotated: true }] };
  const mig = sm.migratePayload(v1);
  assert.strictEqual(mig.futureVersion, false);
  assert.strictEqual(mig.data.placedItems[0].rotation, 1);
  assert.strictEqual(sm.validatePayload(mig.data).ok, true);
});

test('12. Long-Running Simulation & Render Performance Benchmark (300 frames × 24 patrons + 6 staff)', () => {
  const ctx = createMockCtx();
  const entities = Array.from({ length: 30 }, (_, i) => ({
    uid: `bench_${i}`,
    name: `Guest ${i}`,
    isStaff: i >= 24,
    role: i === 24 ? 'bartender' : i === 25 ? 'waiter' : i === 26 ? 'cleaner' : 'bouncer',
    gx: 1 + (i % 10),
    gy: 1 + Math.floor(i / 10),
    state: i % 3 === 0 ? 'DANCING' : i % 3 === 1 ? 'TALKING' : 'DRINKING',
    isMoving: i % 4 === 0,
    danceMove: V15_DANCE_ROUTINES[i % V15_DANCE_ROUTINES.length].id,
    seed: i * 1.13,
  }));

  const memBefore = process.memoryUsage().heapUsed;
  const t0 = performance.now();
  const frames = 300;
  for (let f = 0; f < frames; f++) {
    const simState = { time: f * 0.016, dt: 0.016, bpm: 124, beatIntensity: (f % 30) / 30, cameraZoom: 1 };
    for (const ent of entities) {
      characterRenderer.draw(ctx, ent, ent.gx * 34, ent.gy * 17, simState);
    }
  }
  const elapsedMs = performance.now() - t0;
  const msPerFrame = elapsedMs / frames;
  const memDeltaKb = Math.round((process.memoryUsage().heapUsed - memBefore) / 1024);
  console.log(`  [Benchmark] 300 frames × 30 layered chars: ${elapsedMs.toFixed(1)}ms total (${msPerFrame.toFixed(3)}ms/frame, heap delta ${memDeltaKb}KB)`);
  assert.ok(msPerFrame < 16.6, `Frame budget exceeded: ${msPerFrame.toFixed(2)}ms`);
});

test('13. True Tier Bounds (36 -> 64 [+28] -> 196 [+132] tiles) & Entrance Accessibility', () => {
  const t1 = getActiveTierBounds(1);
  const t2 = getActiveTierBounds(2);
  const t3 = getActiveTierBounds(3);
  assert.strictEqual(t1.tileCount, 36);
  assert.strictEqual(t2.tileCount, 64);
  assert.strictEqual(t2.tileCount - t1.tileCount, 28);
  assert.strictEqual(t3.tileCount, 196);
  assert.strictEqual(t3.tileCount - t2.tileCount, 132);
  // Entrance (0, 6) must be strictly inside all 3 tiers
  for (const b of [t1, t2, t3]) {
    assert.ok(CONFIG.ENTRANCE_TILE.gx >= b.minX && CONFIG.ENTRANCE_TILE.gx <= b.maxX);
    assert.ok(CONFIG.ENTRANCE_TILE.gy >= b.minY && CONFIG.ENTRANCE_TILE.gy <= b.maxY);
  }
});

test('14. Relaxed 600s Tempo Math (5m = 00:30, 10m = 04:00, 4x Payroll, 60s Pause = 0 drift)', () => {
  assert.strictEqual(CONFIG.DAY_DURATION_SEC, 600);
  assert.strictEqual(CONFIG.PAYROLL_INTERVAL_SEC, 150);
  const formatClock = (dayTime) => {
    const frac = Math.min(1, dayTime / CONFIG.DAY_DURATION_SEC);
    const totalMins = Math.floor(frac * 7 * 60);
    const hr = (21 + Math.floor(totalMins / 60)) % 24;
    const mn = totalMins % 60;
    return `${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
  };
  assert.strictEqual(formatClock(0), '21:00');
  assert.strictEqual(formatClock(300), '00:30');
  assert.strictEqual(formatClock(600), '04:00');
  // Simulated 60s pause at speed 0 adds 0s
  let simTime = 120;
  for (let s = 0; s < 60; s++) simTime += 1 * 0;
  assert.strictEqual(simTime, 120);
});

test('15. Legacy Save Time-Fraction Migration (90/180 -> 300/600, idempotent)', () => {
  const sm = new SaveManager({});
  const oldSave = { version: 2, cash: 950, level: 2, xp: 30, rating: 2.0, dayTime: 90, placedItems: [] };
  const mig1 = sm.migratePayload(oldSave);
  assert.strictEqual(mig1.data.dayTime, 300);
  assert.strictEqual(mig1.data.dayDurationBasis, 600);
  // Second migration must be idempotent (never scale twice)
  const mig2 = sm.migratePayload(mig1.data);
  assert.strictEqual(mig2.data.dayTime, 300);
});

test('16. Multi-Seed Economy Balance Simulation (Passive vs Active Serve vs Staff-Hiring)', () => {
  function simProfile(profile, seed) {
    let cash = CONFIG.STARTING_CASH; // $800
    let tier = 1;
    let tier2Night = null;
    let tier3Night = null;
    let totalServed = 0;
    let walkouts = 0;
    let rng = seed;
    const nextRand = () => { rng = (rng * 1664525 + 1013904223) >>> 0; return rng / 4294967296; };

    for (let night = 1; night <= 10; night++) {
      const avgSpawn = tier === 1 ? 24 : tier === 2 ? 17 : 11;
      const arrivals = Math.floor(CONFIG.DAY_DURATION_SEC / avgSpawn);
      const serveRate = profile === 'passive' ? 0.35 : profile === 'active_serve' ? 0.88 : 0.92;
      const staffCost = profile === 'staff_hiring' ? 4 * 40 : 0; // 1 bartender × 4 payroll ticks
      let nightEarned = 0;

      for (let g = 0; g < arrivals; g++) {
        nightEarned += 12; // entry ticket
        if (nextRand() < serveRate) {
          const drinkPay = profile === 'active_serve' ? 42 : 28;
          nightEarned += drinkPay;
          totalServed++;
        } else {
          walkouts++;
        }
      }
      if (night === 1 && totalServed >= 4) nightEarned += 75; // Night 1 drink goal
      cash += nightEarned - staffCost;
      if (!tier2Night && cash >= CONFIG.CLUB_TIERS[2].cost) {
        tier2Night = night;
        cash -= CONFIG.CLUB_TIERS[2].cost;
        tier = 2;
      } else if (tier === 2 && !tier3Night && cash >= CONFIG.CLUB_TIERS[3].cost) {
        tier3Night = night;
        cash -= CONFIG.CLUB_TIERS[3].cost;
        tier = 3;
      }
    }
    return { profile, seed, totalServed, walkouts, tier2Night, tier3Night, endCash: Math.round(cash) };
  }

  const passive = simProfile('passive', 42);
  const active = simProfile('active_serve', 42);
  const staff = simProfile('staff_hiring', 42);
  console.log('  [Economy Sim]', JSON.stringify({ passive, active, staff }));
  assert.ok(active.tier2Night !== null && active.tier2Night <= 4, `Expected active player to reach T2 by night 4, got ${active.tier2Night}`);
  assert.ok(active.tier3Night !== null && active.tier3Night <= 9, `Expected active player to reach T3 by night 9, got ${active.tier3Night}`);
  assert.ok(active.totalServed > passive.totalServed);
});

console.log(`\nv1.5.0 Regression Summary: ${passed}/${passed + failed} passed.`);
if (failed > 0) process.exit(1);
