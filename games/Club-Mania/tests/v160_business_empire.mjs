// Club Mania v1.6.0 — Business Empire: Mandatory Accounting, 20-Seed Economy Sim & Performance Benchmark
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';

import { EconomyEngine, PRICING_STRATEGIES, NIGHT_PROMOS } from '../js/economySystem.js';
import { CONFIG } from '../js/config.js';
import { APP_VERSION } from '../js/version.js';
import { SaveManager } from '../js/storage.js';
import { characterRenderer } from '../js/characters/characterRenderer.js';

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

test('01. Version Check: APP_VERSION is v1.6.0 Preview · Business Empire', () => {
  assert.strictEqual(APP_VERSION.full, 'v1.6.0');
  assert.strictEqual(APP_VERSION.channel, 'Preview');
  assert.strictEqual(APP_VERSION.codename, 'Business Empire');
});

test('02. Mandatory Reconciliation Test ($800 -> $705 cash, 6 units @ $60 stock, $160 sales, $90 operating profit)', () => {
  const eco = new EconomyEngine(800, { starterFreeDrinks: 0, starterFreeFood: 0 });
  // Buy 10 units for $100
  const buyRes = eco.buyStock('drinks', 10, 100, 'buy_1');
  assert.strictEqual(buyRes.ok, true);
  assert.strictEqual(eco.cash, 700);
  // Sell 4 units @ $40 each
  for (let i = 1; i <= 4; i++) {
    const s = eco.completeServiceSale({ kind: 'drinks', qty: 1, unitPrice: 40, actionKey: `sale_${i}` });
    assert.strictEqual(s.ok, true);
  }
  // Pay wages $30
  const payRes = eco.payPayroll(30, 'wages', 'pay_1');
  assert.strictEqual(payRes.paid, 30);
  // Receive bonus $75 (must NOT count as operating sales)
  const bonRes = eco.recordTransaction({ category: 'bonus', amount: 75, source: 'night1_goal', actionKey: 'bon_1' });
  assert.strictEqual(bonRes.ok, true);
  // Buy sofa $200 (asset_buy, must NOT reduce operating profit)
  const sofaRes = eco.recordTransaction({ category: 'asset_buy', amount: -200, source: 'sofa_lounge', actionKey: 'sofa_1' });
  assert.strictEqual(sofaRes.ok, true);

  const rep = eco.getFinancialReport(1500);
  assert.strictEqual(rep.endingCash, 705);
  assert.strictEqual(rep.cashDiscrepancy, 0);
  assert.strictEqual(rep.drinksUnits, 6);
  assert.strictEqual(rep.drinksValue, 60);
  assert.strictEqual(rep.netSales, 160);
  assert.strictEqual(rep.cogs, 40);
  assert.strictEqual(rep.operatingProfit, 90);
  assert.strictEqual(rep.bonus, 75);
  assert.strictEqual(rep.assetBuy, 200);
});

test('03. Weighted-Average Remainder Preservation (3 units @ $100 -> final unit zeroes exact value)', () => {
  const eco = new EconomyEngine(500, { starterFreeDrinks: 0 });
  eco.buyStock('drinks', 3, 100);
  let totalCogs = 0;
  for (let i = 0; i < 3; i++) {
    const c = eco.consumeStock('drinks', 1);
    assert.strictEqual(c.ok, true);
    totalCogs += c.cogs;
  }
  assert.strictEqual(totalCogs, 100);
  assert.strictEqual(eco.inventory.drinks.units, 0);
  assert.strictEqual(eco.inventory.drinks.totalValue, 0);
});

test('04. Idempotency Guard (Duplicate actionKey blocked; distinct same-price orders allowed) & Refund Cap', () => {
  const eco = new EconomyEngine(500, { starterFreeDrinks: 10 });
  const r1 = eco.completeServiceSale({ kind: 'drinks', qty: 1, unitPrice: 35, actionKey: 'ord_A' });
  const r1Dup = eco.completeServiceSale({ kind: 'drinks', qty: 1, unitPrice: 35, actionKey: 'ord_A' });
  const r2 = eco.completeServiceSale({ kind: 'drinks', qty: 1, unitPrice: 35, actionKey: 'ord_B' });
  assert.strictEqual(r1.ok, true);
  assert.strictEqual(r1Dup.ok, false);
  assert.strictEqual(r1Dup.duplicate, true);
  assert.strictEqual(r2.ok, true);

  // Refund cap: cannot refund more than original $35 sale
  const ref1 = eco.refundTransaction(r1.tx.txId, 50, 'ref_1');
  assert.strictEqual(ref1.ok, true);
  assert.strictEqual(ref1.tx.amount, -35);
  const ref2 = eco.refundTransaction(r1.tx.txId, 10, 'ref_2');
  assert.strictEqual(ref2.ok, false);
});

test('05. Pricing Strategies (85%/100%/120%), Stockout Handling & $0 Cash Owner Recovery Cap', () => {
  const eco = new EconomyEngine(0, { starterFreeDrinks: 0 });
  eco.setPricingStrategy('premium');
  const rej = eco.evaluateGuestPriceAcceptance({ basePrice: 35, budget: 120, rating: 1.0, queueLen: 3 });
  assert.strictEqual(rej.accepted, false);
  const stockFail = eco.completeServiceSale({ kind: 'drinks', qty: 1, unitPrice: 35 });
  assert.strictEqual(stockFail.stockout, true);

  // $0 cash recovery works up to 5 times per night
  for (let i = 0; i < 5; i++) {
    assert.strictEqual(eco.performOwnerBasicRecovery().ok, true);
  }
  assert.strictEqual(eco.performOwnerBasicRecovery().ok, false);
  assert.strictEqual(eco.cash, 75);
});

test('06. Optional 1x/Night Auto-Restock & Tier 2+ Nightly Promo Gating', () => {
  const eco = new EconomyEngine(1000, { starterFreeDrinks: 2 });
  assert.strictEqual(eco.activatePromo('happy_hour', 1).ok, false); // Blocked on Tier 1
  assert.strictEqual(eco.activatePromo('happy_hour', 2).ok, true);
  assert.strictEqual(eco.activatePromo('community_promo', 2).ok, false); // Already confirmed this night

  eco.autoRestock.enabled = true;
  const ar1 = eco.runOpeningAutoRestock(false);
  const ar2 = eco.runOpeningAutoRestock(false);
  assert.strictEqual(ar1.ran, true);
  assert.ok(ar1.spent > 0);
  assert.strictEqual(ar2.ran, false); // Max 1x per night opening
});

test('07. Legacy Save Migration (v1.3/v1.4/v1.5) -> partialHistory=true, Zero Fabricated Transactions', () => {
  const sm = new SaveManager({});
  const legacy = { version: 1, cash: 1340, level: 3, xp: 80, rating: 2.4, dayTime: 90, placedItems: [] };
  const mig = sm.migratePayload(legacy);
  assert.strictEqual(mig.data.dayTime, 300);
  assert.strictEqual(mig.data.dayDurationBasis, 600);

  const eco = new EconomyEngine(800);
  eco.hydrate(null, mig.data.cash, 3);
  assert.strictEqual(eco.cash, 1340);
  assert.strictEqual(eco.partialHistory, true);
  assert.strictEqual(eco.transactions.length, 0);

  // DenzPlaySaveManager logged-in save entry overwrites `version` with app semver string ("1.3.0" / "1.6.0")
  const denzPlayEntry = { version: '1.6.0', cash: 2250, level: 4, xp: 50, rating: 3.1, placedItems: [] };
  const migDp = sm.migratePayload(denzPlayEntry);
  assert.strictEqual(migDp.futureVersion, false);
  assert.strictEqual(sm.validatePayload(migDp.data).ok, true);
});

test('08. 20-Seed × 10-Night Deterministic Economy Simulation (4 Strategies via Production EconomyEngine)', () => {
  const strategies = ['owner_active', 'relaxed_staff', 'hemat_85', 'premium_120'];
  const summary = {};

  for (const strat of strategies) {
    const t2Nights = [];
    const t3Nights = [];
    let deadlocks = 0;

    for (let seed = 1; seed <= 20; seed++) {
      const eco = new EconomyEngine(CONFIG.STARTING_CASH, { starterFreeDrinks: 12 });
      let rng = seed * 7919;
      const rand = () => { rng = (rng * 1664525 + 1013904223) >>> 0; return rng / 4294967296; };

      let tier = 1;
      let t2Afford = null;
      let t3Afford = null;

      for (let night = 1; night <= 10; night++) {
        if (night >= 2) {
          if (strat === 'hemat_85') eco.setPricingStrategy('hemat');
          else if (strat === 'premium_120') eco.setPricingStrategy('premium');
          else eco.setPricingStrategy('standar');
        }

        // Restock before opening if low
        if (eco.inventory.drinks.units < 15 && eco.cash >= 100) {
          eco.buyStock('drinks', 10, null, `restock_n${night}`);
        }

        const spawnAvg = tier === 1 ? 24 : tier === 2 ? 17 : 12;
        const arrivals = Math.floor(CONFIG.DAY_DURATION_SEC / spawnAvg);
        const serveProb = strat === 'owner_active' ? 0.85 : strat === 'relaxed_staff' ? 0.88 : strat === 'hemat_85' ? 0.90 : 0.72;
        const rating = tier === 1 ? 2.2 : tier === 2 ? 3.0 : 3.8;

        for (let g = 0; g < arrivals; g++) {
          eco.recordTransaction({ category: 'sales', amount: 12, source: 'ticket', salesBucket: 'tickets' });
          if (rand() < serveProb) {
            const acc = eco.evaluateGuestPriceAcceptance({ basePrice: 36, budget: 140, rating, queueLen: strat === 'hemat_85' ? 2 : 1 });
            if (acc.accepted) {
              if (eco.inventory.drinks.units === 0 && eco.cash >= 100) eco.buyStock('drinks', 10);
              if (eco.inventory.drinks.units > 0) {
                eco.completeServiceSale({ kind: 'drinks', qty: 1, unitPrice: acc.finalPrice, actionKey: `n${night}_g${g}` });
              } else {
                eco.currentNight.guestsWalkedOut += 1;
              }
            }
          } else {
            eco.currentNight.guestsWalkedOut += 1;
          }
        }

        // Night 1 4-drink goal bonus
        if (night === 1 && eco.currentNight.guestsServed >= 4) {
          eco.recordTransaction({ category: 'bonus', amount: 75, source: 'night1_goal', actionKey: 'n1_goal' });
        }

        // Staff payroll (4 ticks)
        if (strat === 'relaxed_staff') {
          for (let tick = 1; tick <= 4; tick++) {
            eco.payPayroll(40, 'bartender_payroll', `pay_n${night}_t${tick}`);
          }
        }

        const rep = eco.getFinancialReport(tier === 1 ? 1500 : 4500);
        assert.strictEqual(rep.cashDiscrepancy, 0, `Cash discrepancy on ${strat} seed=${seed} night=${night}`);

        if (!t2Afford && eco.cash >= 1500) {
          t2Afford = night;
          eco.recordTransaction({ category: 'expansion', amount: -1500, source: 'expand_t2', actionKey: `exp2_${seed}` });
          tier = 2;
        } else if (tier === 2 && !t3Afford && eco.cash >= 4500) {
          t3Afford = night;
          eco.recordTransaction({ category: 'expansion', amount: -4500, source: 'expand_t3', actionKey: `exp3_${seed}` });
          tier = 3;
        }

        eco.closeNightAndAdvance();
      }

      if (t2Afford) t2Nights.push(t2Afford);
      if (t3Afford) t3Nights.push(t3Afford);
      if (eco.cash <= 0 && eco.inventory.drinks.units === 0) deadlocks++;
    }

    const median = (arr) => {
      if (!arr.length) return null;
      const s = [...arr].sort((a, b) => a - b);
      return s[Math.floor(s.length / 2)];
    };
    summary[strat] = {
      seeds: 20,
      t2MedianNight: median(t2Nights),
      t2Range: t2Nights.length ? [Math.min(...t2Nights), Math.max(...t2Nights)] : null,
      t3MedianNight: median(t3Nights),
      t3Range: t3Nights.length ? [Math.min(...t3Nights), Math.max(...t3Nights)] : null,
      deadlocks,
    };
    assert.strictEqual(deadlocks, 0, `Deadlock detected in ${strat}`);
    assert.ok(summary[strat].t2MedianNight !== null && summary[strat].t2MedianNight <= 4);
  }
  console.log('  [20-Seed Economy Sim]', JSON.stringify(summary));
});

test('09. Performance Benchmark: 8, 14 & 24 Guests (Median & p95 Frame Time)', () => {
  const noop = () => {};
  const ctx = {
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop, transform: noop, setTransform: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, quadraticCurveTo: noop,
    arc: noop, ellipse: noop, rect: noop, roundRect: noop, fill: noop, stroke: noop,
    fillRect: noop, strokeRect: noop, clearRect: noop, fillText: noop,
    measureText: (t) => ({ width: String(t || '').length * 5 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
  };

  const results = {};
  for (const count of [8, 14, 24]) {
    const ents = Array.from({ length: count }, (_, i) => ({
      uid: `perf_${count}_${i}`, name: `G${i}`, gx: 1 + (i % 6), gy: 2 + Math.floor(i / 6),
      state: i % 2 === 0 ? 'DANCING' : 'TALKING', isMoving: i % 3 === 0, seed: i * 1.1,
    }));
    const times = [];
    for (let f = 0; f < 120; f++) {
      const t0 = performance.now();
      const st = { time: f * 0.016, dt: 0.016, bpm: 124, beatIntensity: 0.4, cameraZoom: 1 };
      for (const e of ents) characterRenderer.draw(ctx, e, e.gx * 34, e.gy * 17, st);
      times.push(performance.now() - t0);
    }
    times.sort((a, b) => a - b);
    const med = times[Math.floor(times.length * 0.5)];
    const p95 = times[Math.floor(times.length * 0.95)];
    results[`guests_${count}`] = { medianMs: Number(med.toFixed(3)), p95Ms: Number(p95.toFixed(3)) };
    assert.ok(p95 < 16.6, `p95 frame time exceeded for ${count} guests: ${p95}ms`);
  }
  console.log('  [Guest Perf Benchmark]', JSON.stringify(results));
});

console.log(`\nv1.6.0 Business Empire Summary: ${passed}/${passed + failed} passed.`);
if (failed > 0) process.exit(1);
