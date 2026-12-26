const MISSION_DEFS = [
  {
    id: 'm1_open',
    title: 'Open for Business',
    desc: 'Serve 5 drinks to thirsty patrons.',
    target: 5,
    rewardCash: 200,
    rewardXp: 80,
    metric: (app) => app.state.stats.drinksServed,
  },
  {
    id: 'm2_floor',
    title: 'Light Up the Floor',
    desc: 'Own 6 Dance Tiles in your club.',
    target: 6,
    rewardCash: 250,
    rewardXp: 100,
    metric: (app) => app.state.placedItems.filter((i) => i.id === 'dance_tile' || i.id === 'dance_tile_pro').length,
  },
  {
    id: 'm3_bass',
    title: 'Pump the Bass',
    desc: 'Own 3 Speaker Stacks.',
    target: 3,
    rewardCash: 300,
    rewardXp: 120,
    metric: (app) => app.state.placedItems.filter((i) => i.id === 'speaker_stack').length,
  },
  {
    id: 'm4_drop',
    title: 'Drop the Beat',
    desc: 'Trigger DJ Hype Drop 1 time.',
    target: 1,
    rewardCash: 350,
    rewardXp: 150,
    metric: (app) => app.state.stats.hypeDropsUsed,
  },
  {
    id: 'm5_crowd',
    title: 'Crowd Pleaser',
    desc: 'Reach 10 patrons inside at once.',
    target: 10,
    rewardCash: 400,
    rewardXp: 180,
    metric: (app) => app.state.stats.peakPatrons,
  },
  {
    id: 'm6_bartender',
    title: "Bartender's Best Friend",
    desc: 'Serve 25 drinks in total.',
    target: 25,
    rewardCash: 500,
    rewardXp: 220,
    metric: (app) => app.state.stats.drinksServed,
  },
  {
    id: 'm7_peace',
    title: 'Keep the Peace',
    desc: 'Eject 3 Troublemakers.',
    target: 3,
    rewardCash: 450,
    rewardXp: 200,
    metric: (app) => app.state.stats.troublemakersEjected,
  },
  {
    id: 'm8_staff',
    title: 'Hire Help',
    desc: 'Hire your first staff member.',
    target: 1,
    rewardCash: 500,
    rewardXp: 250,
    metric: (app) => Object.values(app.state.staffCounts).reduce((a, b) => a + b, 0),
  },
  {
    id: 'm9_hotspot',
    title: 'Hotspot',
    desc: 'Reach 150 total Club Hype.',
    target: 150,
    rewardCash: 750,
    rewardXp: 350,
    metric: (app) => app.build.totalHype,
  },
  {
    id: 'm10_vip',
    title: 'VIP Treatment',
    desc: 'Serve 3 VIP guests.',
    target: 3,
    rewardCash: 1000,
    rewardXp: 450,
    metric: (app) => app.state.stats.vipsServed,
  },
  {
    id: 'm11_rising',
    title: 'Rising Star',
    desc: 'Reach a 3.0 Star Rating.',
    target: 3.0,
    rewardCash: 1200,
    rewardXp: 500,
    metric: (app) => app.state.rating,
  },
  {
    id: 'm12_genre',
    title: 'Genre Master',
    desc: 'Switch the DJ genre 3 times.',
    target: 3,
    rewardCash: 400,
    rewardXp: 200,
    metric: (app) => app.state.stats.genreSwitches,
  },
  {
    id: 'm13_mega',
    title: 'Mega Club',
    desc: 'Reach Club Level 5.',
    target: 5,
    rewardCash: 1500,
    rewardXp: 600,
    metric: (app) => app.state.level,
  },
  {
    id: 'm14_cash',
    title: 'Cash Machine',
    desc: 'Earn $5,000 total revenue.',
    target: 5000,
    rewardCash: 2000,
    rewardXp: 800,
    metric: (app) => app.state.totalEarned,
  },
  {
    id: 'm15_legend',
    title: 'Nightclub Legend',
    desc: 'Reach 4.5 Stars AND 500 Hype.',
    target: 2,
    rewardCash: 5000,
    rewardXp: 1500,
    metric: (app) => (app.state.rating >= 4.5 ? 1 : 0) + (app.build.totalHype >= 500 ? 1 : 0),
  },
  {
    id: 'm16_chef',
    title: 'Midnight Kitchen',
    desc: 'Serve 10 meals at dining tables (place Kitchen Bar + Dining Table).',
    target: 10,
    rewardCash: 900,
    rewardXp: 350,
    metric: (app) => app.state.stats.mealsServed || 0,
  },
  {
    id: 'm17_celeb',
    title: 'Star Host',
    desc: 'Serve 2 Celebrity guests.',
    target: 2,
    rewardCash: 1400,
    rewardXp: 500,
    metric: (app) => app.state.stats.celebritiesServed || 0,
  },
  {
    id: 'm18_viral',
    title: 'Trending Tonight',
    desc: 'Trigger 1 Celebrity Viral Boost.',
    target: 1,
    rewardCash: 1200,
    rewardXp: 450,
    metric: (app) => app.state.stats.viralCount || 0,
  },
];

export class MissionManager {
  constructor(app) {
    this.app = app;
    this.listEl = document.getElementById('goals-list');
    this.badgeEl = document.getElementById('goals-badge');
    this.progressLabelEl = document.getElementById('goals-progress-label');
  }

  getActiveMissions() {
    const claimed = new Set(this.app.state.claimedMissions);
    return MISSION_DEFS.filter((m) => !claimed.has(m.id)).slice(0, 3);
  }

  checkAll() {
    const active = this.getActiveMissions();
    let anyReady = false;
    for (const m of active) {
      const val = m.metric(this.app);
      this.app.state.missionProgress[m.id] = val;
      if (val >= m.target) anyReady = true;
    }
    this.badgeEl.classList.toggle('hidden', !anyReady);
    this.progressLabelEl.textContent = `${this.app.state.claimedMissions.length} / ${MISSION_DEFS.length}`;

    if (!document.getElementById('modal-goals').classList.contains('hidden')) {
      this.render();
    }
  }

  claim(missionId) {
    const m = MISSION_DEFS.find((d) => d.id === missionId);
    if (!m) return;
    if (this.app.state.claimedMissions.includes(missionId)) return;
    const val = m.metric(this.app);
    if (val < m.target) return;

    this.app.state.claimedMissions.push(missionId);
    this.app.addCash(m.rewardCash, true);
    this.app.audio.sfxLevelUp();
    this.app.particles.spawnConfetti(6.5, 6.5, 28);
    this.app.showToast(`Mission Complete: ${m.title} (+$${m.rewardCash}, +${m.rewardXp} XP)`, 'toast-green');
    this.app.progression.addXp(m.rewardXp);
    this.checkAll();
    this.render();
    this.app.storage.save();
  }

  render() {
    const active = this.getActiveMissions();
    this.progressLabelEl.textContent = `${this.app.state.claimedMissions.length} / ${MISSION_DEFS.length}`;
    this.listEl.innerHTML = '';

    // Phase 5.1 §4: Consistent cumulative stats strip
    const st = this.app.state.stats || {};
    const statsStrip = document.createElement('div');
    statsStrip.className = 'stats-strip';
    statsStrip.innerHTML = `
      <span>Meals: <strong>${st.mealsServed || 0}</strong></span>
      <span>Celebrities: <strong>${st.celebritiesServed || 0}</strong></span>
      <span>Viral Boosts: <strong>${st.viralCount || 0}</strong></span>
      <span>Drinks: <strong>${st.drinksServed || 0}</strong></span>
    `;
    this.listEl.appendChild(statsStrip);

    if (active.length === 0) {
      const done = document.createElement('div');
      done.className = 'list-card ready';
      done.innerHTML = `
        <div class="list-card-info">
          <div class="list-card-title">All ${MISSION_DEFS.length} Goals Complete!</div>
          <div class="list-card-sub">You are officially a Nightclub City Legend.</div>
        </div>
      `;
      this.listEl.appendChild(done);
      return;
    }

    for (const m of active) {
      const val = Math.min(m.target, m.metric(this.app));
      const pct = Math.min(100, Math.round((val / m.target) * 100));
      const ready = val >= m.target;
      const displayVal = Number.isInteger(m.target) ? Math.floor(val) : val.toFixed(1);

      const card = document.createElement('div');
      card.className = `list-card${ready ? ' ready' : ''}`;

      const info = document.createElement('div');
      info.className = 'list-card-info';
      info.innerHTML = `
        <div class="list-card-title">${m.title}</div>
        <div class="list-card-sub">${m.desc} (${displayVal} / ${m.target})</div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div class="list-card-rewards">Reward: $${m.rewardCash.toLocaleString()} &bull; ${m.rewardXp} XP</div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = ready ? 'btn btn-green' : 'btn btn-ghost';
      btn.textContent = ready ? 'CLAIM' : `${pct}%`;
      btn.disabled = !ready;
      btn.addEventListener('click', () => this.claim(m.id));

      card.appendChild(info);
      card.appendChild(btn);
      this.listEl.appendChild(card);
    }
  }
}
