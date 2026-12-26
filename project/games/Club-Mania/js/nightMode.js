// Phase 6: Night Mode — Scenario 1 "Kereta Terakhir" (Kota Pendar)
// Deterministic seeded PRNG + full night shift loop + headless acceptance simulator

export function createSeededRng(seed = 1337) {
  let s = (Number(seed) >>> 0) || 1337;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

// Pure deterministic acceptance simulator (Phase 6 acceptance test: Accept All vs Two Waves)
export function simulateNightStrategy({ seed = 42, strategy = 'two_waves', bartenders = 1, capacity = 14, hasLounge = false }) {
  const rng = createSeededRng(seed);
  const barThroughputPerMin = Math.max(1, bartenders) * 2.2; // drinks/min served by staff
  const serviceTime = 60 / barThroughputPerMin; // seconds per drink
  const patienceBase = 24;

  // Generate 6 train commuters + 6 regular night guests
  const arrivals = [
    { t: 12, tier: 'regular', budget: 45 },
    { t: 28, tier: 'regular', budget: 50 },
    { t: 195, tier: 'regular', budget: 55 },
    { t: 225, tier: 'rich', budget: 110 },
    { t: 255, tier: 'regular', budget: 48 },
    { t: 275, tier: 'regular', budget: 52 },
  ];

  // Train group of 6 at t=70s
  for (let i = 0; i < 6; i++) {
    let arrivalT = 70 + i * 1.5;
    let patience = patienceBase + rng() * 6;
    if (strategy === 'two_waves' && i >= 3) {
      arrivalT = 132 + (i - 3) * 2.5;
    } else if (strategy === 'lounge_split' && i >= 3 && hasLounge) {
      arrivalT = 105 + (i - 3) * 3;
      patience += 14;
    }
    arrivals.push({ t: arrivalT, tier: i === 5 ? 'rich' : 'regular', budget: i === 5 ? 95 : 42, patience });
  }

  arrivals.sort((a, b) => a.t - b.t);

  let barFreeAt = 0;
  let served = 0;
  let walkouts = 0;
  let revenue = 0;
  const waitTimes = [];

  for (const g of arrivals) {
    if (served + walkouts >= capacity + 4) {
      walkouts++;
      continue;
    }
    const patience = g.patience || (patienceBase + rng() * 6);
    const ticket = g.tier === 'rich' ? 24 : 14;
    revenue += ticket;

    const startService = Math.max(g.t, barFreeAt);
    const wait = startService - g.t;
    waitTimes.push(wait);

    if (wait > patience) {
      walkouts++;
    } else {
      barFreeAt = startService + serviceTime;
      const drinkPrice = g.tier === 'rich' ? 60 : 28;
      const tip = wait < 10 ? 14 : wait < 18 ? 7 : 2;
      revenue += drinkPrice + tip;
      served++;
    }
  }

  return {
    strategy,
    seed,
    served,
    walkouts,
    medianWaitSec: Math.round(median(waitTimes) * 10) / 10,
    maxWaitSec: Math.round(Math.max(0, ...waitTimes) * 10) / 10,
    profit: Math.round(revenue),
  };
}

export class NightModeManager {
  constructor(app) {
    this.app = app;
    this.active = false;
    this.phase = 'IDLE'; // 'IDLE' | 'PREP' | 'RUNNING' | 'DECISION' | 'DRAINING' | 'RECAP'
    this.sessionId = null;
    this.nightNumber = 1;
    this.simTime = 0; // 0..360s
    this.decisionTimeout = 0;
    this.chosenStrategy = null;
    this.secondWavePending = false;
    this.secondWaveTime = 0;
    this.djPromptShown = false;
    this.tutorialSpawned = false;
    this.startCash = 0;
    this.servedCount = 0;
    this.walkoutCount = 0;
    this.waitTimes = [];
    this.recapClaimed = false;

    this._bindUI();
  }

  isActive() {
    return this.active;
  }

  isRaining() {
    return this.active && (this.phase === 'RUNNING' || this.phase === 'DECISION' || this.phase === 'DRAINING');
  }

  _bindUI() {
    if (typeof document === 'undefined') return;
    document.getElementById('btn-night-open')?.addEventListener('click', () => this.beginShift());
    document.getElementById('btn-night-cancel')?.addEventListener('click', () => this.exitToSandbox());

    document.getElementById('btn-choice-all')?.addEventListener('click', () => this.applyTrainChoice('accept_all'));
    document.getElementById('btn-choice-waves')?.addEventListener('click', () => this.applyTrainChoice('two_waves'));
    document.getElementById('btn-choice-lounge')?.addEventListener('click', () => this.applyTrainChoice('lounge_split'));

    document.getElementById('btn-recap-next')?.addEventListener('click', () => {
      this.nightNumber += 1;
      this.openPrep();
    });
    document.getElementById('btn-recap-sandbox')?.addEventListener('click', () => this.exitToSandbox());
  }

  openPrep() {
    this.active = true;
    this.phase = 'PREP';
    this.simTime = 0;
    this.chosenStrategy = null;
    this.secondWavePending = false;
    this.djPromptShown = false;
    this.tutorialSpawned = false;
    this.servedCount = 0;
    this.walkoutCount = 0;
    this.waitTimes = [];
    this.recapClaimed = false;
    this.app.crowd.setSpawningEnabled(false);

    const hasLounge = this.app.state.placedItems.some((i) => i.category === 'seating' || i.isDining);
    const bartenders = this.app.state.staffCounts.bartender || 0;
    const summaryEl = document.getElementById('night-prep-summary');
    if (summaryEl) {
      summaryEl.innerHTML = `
        <strong>Night ${this.nightNumber} — Kereta Terakhir (Rainy Evening)</strong><br>
        Capacity: ${this.app.build.totalCapacity} &bull; Bartenders: ${bartenders} &bull; Lounge Seating: ${hasLounge ? 'Available' : 'None'}<br>
        Forecast: 6 commuters arrive by train around 01:10. Prepare your floor and DJ genre before opening!
      `;
    }
    this.app.closeAllOverlays();
    document.getElementById('modal-night-prep')?.classList.remove('hidden');
    this._syncStateToSave();
  }

  beginShift() {
    this.sessionId = `night_${this.nightNumber}_${Date.now().toString(36)}`;
    this.phase = 'RUNNING';
    this.simTime = 0;
    this.startCash = this.app.state.cash;
    this.app.crowd.setSpawningEnabled(true);
    document.getElementById('modal-night-prep')?.classList.add('hidden');
    this.app.audio.init();
    this.app.audio.setPaused(false);
    this.app.audio.sfxHypeDrop();
    this.app.showToast(`Night ${this.nightNumber} Open! Serve early guests before the last train arrives.`, 'toast-cyan', 3400);
    this._syncStateToSave();
  }

  recordService(patron, payout, kind) {
    this.servedCount += 1;
    if (typeof patron.waitTime === 'number' && patron.waitTime > 0) {
      this.waitTimes.push(patron.waitTime);
    }
    this._syncStateToSave();
  }

  recordWalkout(patron) {
    this.walkoutCount += 1;
    if (typeof patron.waitTime === 'number' && patron.waitTime > 0) {
      this.waitTimes.push(patron.waitTime);
    }
    this._syncStateToSave();
  }

  _openTrainDecision() {
    this.phase = 'DECISION';
    this.decisionTimeout = 20;
    const hasLounge = this.app.state.placedItems.some((i) => i.category === 'seating' || i.isDining);
    const loungeBtn = document.getElementById('btn-choice-lounge');
    if (loungeBtn) {
      loungeBtn.disabled = !hasLounge;
      loungeBtn.textContent = hasLounge
        ? 'SPLIT TO LOUNGE (3 Bar + 3 Lounge)'
        : 'SPLIT TO LOUNGE (Requires Sofa/Dining)';
    }
    const metaEl = document.getElementById('night-decision-meta');
    if (metaEl) {
      const bartenders = this.app.state.staffCounts.bartender || 0;
      metaEl.textContent = `6 commuters just stepped off the Last Train! Active Bartenders: ${bartenders}. Auto-picks Two Waves in 20s.`;
    }
    document.getElementById('modal-night-decision')?.classList.remove('hidden');
    this._syncStateToSave();
  }

  applyTrainChoice(choice) {
    if (this.chosenStrategy) return; // Applies once only
    this.chosenStrategy = choice;
    this.phase = 'RUNNING';
    document.getElementById('modal-night-decision')?.classList.add('hidden');

    if (choice === 'accept_all') {
      this.app.crowd.spawnGroup(6, 'regular');
      this.app.showToast('All 6 train commuters rushed in at once! Watch the bar queue!', 'toast-gold', 3200);
    } else if (choice === 'lounge_split') {
      const group = this.app.crowd.spawnGroup(6, 'regular');
      group.slice(3).forEach((p) => { p.happiness = Math.min(100, p.happiness + 15); });
      this.app.showToast('3 guests headed to the bar, 3 relaxed in the lounge!', 'toast-green', 3200);
    } else {
      // two_waves (default)
      this.app.crowd.spawnGroup(3, 'regular');
      this.secondWavePending = true;
      this.secondWaveTime = this.simTime + 45;
      this.app.showToast('Wave 1 (3 guests) entered. Wave 2 arrives in 45s.', 'toast-cyan', 3000);
    }
    this._syncStateToSave();
  }

  _finishNight() {
    if (this.phase === 'RECAP') return;
    this.phase = 'RECAP';
    this.app.crowd.setSpawningEnabled(false);
    const profit = Math.round(this.app.state.cash - this.startCash);
    const medWait = Math.round(median(this.waitTimes) * 10) / 10;

    let review;
    let tip;
    if (this.walkoutCount === 0 && this.servedCount >= 4) {
      review = `"Smooth service even during the rain! Median wait was only ${medWait}s." — Nara`;
      tip = 'Consider adding a Kitchen Bar & Dining Table next to raise per-guest profit.';
    } else if (this.walkoutCount >= 2) {
      review = `"I waited ${Math.max(medWait, 18)}s at the bar and left early. Need faster service!" — Bayu`;
      tip = 'Hire an extra Bartender or pick Two Waves when the Last Train arrives.';
    } else {
      review = `"Cozy atmosphere out of the rain. Served ${this.servedCount} orders tonight." — Sela`;
      tip = 'Trigger DJ Hype Drop around minute 3 to double tips when the floor peaks.';
    }

    const bodyEl = document.getElementById('night-recap-body');
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="recap-grid">
          <div class="recap-stat"><span>Net Profit</span><strong>$${profit.toLocaleString()}</strong></div>
          <div class="recap-stat"><span>Served</span><strong>${this.servedCount}</strong></div>
          <div class="recap-stat"><span>Walkouts</span><strong>${this.walkoutCount}</strong></div>
          <div class="recap-stat"><span>Median Wait</span><strong>${medWait}s</strong></div>
        </div>
        <p class="recap-quote">${review}</p>
        <p class="modal-hint"><strong>Next Step:</strong> ${tip}</p>
      `;
    }
    document.getElementById('modal-night-recap')?.classList.remove('hidden');
    this.recapClaimed = true;
    this._syncStateToSave();
  }

  exitToSandbox() {
    this.active = false;
    this.phase = 'IDLE';
    this.app.crowd.setSpawningEnabled(true);
    document.getElementById('modal-night-prep')?.classList.add('hidden');
    document.getElementById('modal-night-decision')?.classList.add('hidden');
    document.getElementById('modal-night-recap')?.classList.add('hidden');
    document.getElementById('night-hud-pill')?.classList.add('hidden');
    this.app.state.nightMode = null;
    this.app.storage.save(true);
  }

  _syncStateToSave() {
    this.app.state.nightMode = this.active ? {
      active: this.active,
      phase: this.phase,
      sessionId: this.sessionId,
      nightNumber: this.nightNumber,
      simTime: Math.round(this.simTime * 10) / 10,
      chosenStrategy: this.chosenStrategy,
      startCash: this.startCash,
      servedCount: this.servedCount,
      walkoutCount: this.walkoutCount,
      recapClaimed: this.recapClaimed,
    } : null;
    this.app.storage.save(true);
  }

  restoreFromSave(savedNight) {
    if (!savedNight || !savedNight.active) return;
    this.active = true;
    this.phase = savedNight.phase || 'PREP';
    this.sessionId = savedNight.sessionId || null;
    this.nightNumber = savedNight.nightNumber || 1;
    this.simTime = savedNight.simTime || 0;
    this.chosenStrategy = savedNight.chosenStrategy || null;
    this.startCash = typeof savedNight.startCash === 'number' ? savedNight.startCash : this.app.state.cash;
    this.servedCount = savedNight.servedCount || 0;
    this.walkoutCount = savedNight.walkoutCount || 0;
    this.recapClaimed = Boolean(savedNight.recapClaimed);

    if (this.phase === 'PREP') this.openPrep();
    else if (this.phase === 'DECISION' && !this.chosenStrategy) this._openTrainDecision();
    else if (this.phase === 'RECAP') this._finishNight();
  }

  update(dt) {
    if (!this.active) return;
    const pill = document.getElementById('night-hud-pill');
    if (pill) {
      pill.classList.remove('hidden');
      const mins = Math.floor(this.simTime / 60);
      const secs = Math.floor(this.simTime % 60).toString().padStart(2, '0');
      pill.textContent = `NIGHT ${this.nightNumber} • ${mins}:${secs} / 6:00`;
    }

    if (this.phase === 'DECISION') {
      this.decisionTimeout -= dt;
      if (this.decisionTimeout <= 0) {
        this.applyTrainChoice('two_waves');
      }
      return;
    }

    if (this.phase !== 'RUNNING' && this.phase !== 'DRAINING') return;

    this.simTime += dt;

    // 0-60s: 2 early tutorial guests
    if (!this.tutorialSpawned && this.simTime >= 4) {
      this.tutorialSpawned = true;
      this.app.crowd.spawnGroup(2, 'regular');
    }

    // 60-180s: Last Train arrives at 65s
    if (!this.chosenStrategy && this.simTime >= 65) {
      this._openTrainDecision();
      return;
    }

    // Second wave if Two Waves chosen
    if (this.secondWavePending && this.simTime >= this.secondWaveTime) {
      this.secondWavePending = false;
      this.app.crowd.spawnGroup(3, 'regular');
      this.app.showToast('Last Train Wave 2 (3 guests) has arrived!', 'toast-cyan', 2600);
    }

    // 180-300s: DJ prompt + regular guest
    if (!this.djPromptShown && this.simTime >= 185) {
      this.djPromptShown = true;
      this.app.showToast('Peak hour! Tap DJ Deck to trigger Hype Drop for 2x tips!', 'toast-magenta', 3200);
    }

    // 300-360s: Stop arrivals and drain guests
    if (this.phase === 'RUNNING' && this.simTime >= 300) {
      this.phase = 'DRAINING';
      this.app.crowd.setSpawningEnabled(false);
      this.app.crowd.orderAllToLeave();
      this.app.showToast('Last call! Finishing remaining orders before closing...', 'toast-gold', 3000);
    }

    if (this.phase === 'DRAINING' && (this.simTime >= 360 || this.app.crowd.patrons.length === 0)) {
      this._finishNight();
    }
  }
}
