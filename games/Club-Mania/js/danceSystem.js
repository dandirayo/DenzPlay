// Phase 9 + v1.5.0: Classic 8 Player Moves + 12 Original Living Nightclub Dance Routines

export const DANCE_MOVES = [
  { id: 'basic_groove', name: 'Basic Groove', unlockLevel: 1, rarity: 'Default', desc: 'Rhythmic bounce & classic arm swing.' },
  { id: 'shuffle', name: 'Shuffle', unlockLevel: 3, rarity: 'Common', desc: 'Alternating footwork & smooth weight shift.' },
  { id: 'robot', name: 'Robot Dance', unlockLevel: 5, rarity: 'Rare', desc: 'Sharp mechanical elbow snaps on the beat.' },
  { id: 'disco_point', name: 'Disco Point', unlockLevel: 7, rarity: 'Rare', desc: 'Diagonal finger point & hip groove.' },
  { id: 'moon_slide', name: 'Moon Slide', unlockLevel: 10, rarity: 'Epic', desc: 'Smooth backward glide across the LED tile.' },
  { id: 'breakdance', name: 'Breakdance', unlockLevel: 15, rarity: 'Epic', desc: 'Floor drop spin and energetic pop-up.' },
  { id: 'cyber_wave', name: 'Cyber Wave', unlockLevel: 1, eventUnlock: true, rarity: 'Event', desc: 'Neon arm wave with glowing light trails.' },
  { id: 'gravity_spin', name: 'Gravity Spin', unlockLevel: 1, legendary: true, rarity: 'Legendary', desc: 'Zero-G holographic spin move.' },
];

export const V15_DANCE_ROUTINES = [
  { id: 'basic_groove', name: 'Basic Groove', unlockLevel: 1, rarity: 'Default', desc: 'Rhythmic bounce & classic arm swing.' },
  { id: 'side_step', name: 'Side Step', unlockLevel: 1, rarity: 'Common', desc: 'Crisp lateral step & coordinated shoulder groove.' },
  { id: 'disco_point', name: 'Disco Point', unlockLevel: 1, rarity: 'Rare', desc: 'Diagonal finger point & retro hip groove.' },
  { id: 'shuffle', name: 'Shuffle', unlockLevel: 2, rarity: 'Common', desc: 'Alternating footwork & smooth weight shift.' },
  { id: 'hip_swing', name: 'Hip Swing', unlockLevel: 2, rarity: 'Common', desc: 'Fluid hip sway with alternating arm flow.' },
  { id: 'body_wave', name: 'Body Wave', unlockLevel: 3, rarity: 'Rare', desc: 'Flowing torso & arm wave synced to the bass.' },
  { id: 'hands_up', name: 'Hands Up', unlockLevel: 3, rarity: 'Common', desc: 'High-energy anthem hands raised to the drop.' },
  { id: 'spin_move', name: 'Spin Move', unlockLevel: 4, rarity: 'Epic', desc: 'Full 360-degree turn with flared arms.' },
  { id: 'robot', name: 'Robot Dance', unlockLevel: 5, rarity: 'Rare', desc: 'Sharp mechanical elbow snaps on the beat.' },
  { id: 'two_step', name: 'Two-Step', unlockLevel: 1, rarity: 'Common', desc: 'Smooth club two-step & relaxed head nod.' },
  { id: 'party_jump', name: 'Party Jump', unlockLevel: 6, rarity: 'Epic', desc: 'Explosive beat-synced crowd jump.' },
  { id: 'freestyle', name: 'Freestyle', unlockLevel: 7, rarity: 'Epic', desc: 'Dynamic blend of grooves, waves & footwork.' },
];

export const PERSONALITY_DANCE_PREFS = {
  party_animal: ['party_jump', 'hands_up', 'freestyle', 'shuffle'],
  introvert: ['two_step', 'basic_groove', 'side_step'],
  influencer: ['disco_point', 'hip_swing', 'spin_move', 'body_wave'],
  food_lover: ['basic_groove', 'two_step', 'side_step'],
  big_spender: ['hip_swing', 'disco_point', 'two_step'],
  music_critic: ['body_wave', 'robot', 'shuffle'],
  social_butterfly: ['side_step', 'hands_up', 'hip_swing', 'disco_point'],
  loyal_customer: ['basic_groove', 'two_step', 'hands_up'],
  dance_master: ['freestyle', 'spin_move', 'shuffle', 'robot', 'party_jump'],
  photographer: ['side_step', 'basic_groove', 'disco_point'],
};

export function pickDanceForPersonality(personalityId) {
  const list = PERSONALITY_DANCE_PREFS[personalityId] || ['basic_groove', 'side_step', 'two_step', 'hip_swing'];
  return list[Math.floor(Math.random() * list.length)];
}

export const FOLLOW_MILESTONES = [
  { count: 3, title: 'Dance Combo', cash: 40, xp: 20 },
  { count: 5, title: 'Crowd Favorite', cash: 85, xp: 40 },
  { count: 10, title: 'Dance Leader', cash: 180, xp: 80 },
  { count: 15, title: 'Viral Dance', cash: 320, xp: 140 },
  { count: 20, title: 'Mass Synchronization', cash: 600, xp: 250 },
];

export function getDefaultDanceState() {
  return {
    equippedMove: 'basic_groove',
    unlockedMoves: ['basic_groove'],
    choreography: ['basic_groove', 'basic_groove', 'basic_groove'],
    battlesWon: 0,
  };
}

export class DanceManager {
  constructor(app) {
    this.app = app;
    this.chainActive = false;
    this.chainTimer = 0;
    this.chainCooldown = 0;
    this.chainParticipants = new Set(); // unique patron UIDs
    this.claimedMilestones = new Set(); // milestone counts already rewarded in this chain

    // Optional Dance Battle state
    this.battleActive = false;
    this.battleScore = 0;
    this.battleStep = 0;
    this.battlePattern = [];
    this.battleChallengerUid = null;

    // v1.5.0: Dance position reservations & crowd energy
    this.reservedSpots = new Map(); // patronUid -> { gx, gy }
    this.crowdEnergy = 25; // 0..100
    this.syncMomentTimer = 0;
  }

  reserveDanceSpot(patronUid, candidateTiles) {
    if (!candidateTiles || !candidateTiles.length) return null;
    const minDist = 0.52;
    const occupied = [];
    for (const [uid, spot] of this.reservedSpots.entries()) {
      if (uid !== patronUid) occupied.push(spot);
    }

    for (let attempt = 0; attempt < 12; attempt++) {
      const tile = candidateTiles[Math.floor(Math.random() * candidateTiles.length)];
      const gx = tile.gx + 0.22 + Math.random() * 0.56;
      const gy = tile.gy + 0.22 + Math.random() * 0.56;
      const tooClose = occupied.some((o) => Math.hypot(o.gx - gx, o.gy - gy) < minDist);
      if (!tooClose) {
        const spot = { gx, gy, tileGx: tile.gx, tileGy: tile.gy };
        this.reservedSpots.set(patronUid, spot);
        return spot;
      }
    }
    const fallback = candidateTiles[Math.floor(Math.random() * candidateTiles.length)];
    const spot = { gx: fallback.gx + 0.5, gy: fallback.gy + 0.5, tileGx: fallback.gx, tileGy: fallback.gy };
    this.reservedSpots.set(patronUid, spot);
    return spot;
  }

  releaseDanceSpot(patronUid) {
    this.reservedSpots.delete(patronUid);
  }

  triggerDjDropReaction(djPos) {
    if (!this.app?.crowd?.patrons) return 0;
    let reacted = 0;
    this.crowdEnergy = Math.min(100, this.crowdEnergy + 18);
    this.syncMomentTimer = 8;

    for (const p of this.app.crowd.patrons) {
      if (['LEAVING', 'ESCORTED', 'EATING', 'SICK'].includes(p.state)) continue;
      const dist = djPos ? Math.hypot(p.gx - djPos.gx, p.gy - djPos.gy) : 4;
      if (dist > 8.5) continue;

      const roll = Math.random();
      if (roll < 0.35) {
        p.state = 'DANCING';
        p.danceMove = 'hands_up';
        p.animOverride = 'CHEERING';
        p.animOverrideTimer = 3.2;
        reacted++;
      } else if (roll < 0.65) {
        p.state = 'DANCING';
        p.danceMove = pickDanceForPersonality(p.personality);
        reacted++;
      } else if (roll < 0.85) {
        p.animOverride = 'TAKING_PHOTO';
        p.animOverrideTimer = 2.8;
        reacted++;
      }
      if (djPos) {
        const dx = djPos.gx - p.gx;
        const dy = djPos.gy - p.gy;
        p.facingDir8 = dx - dy >= 0 ? 'NE' : 'NW';
      }
      p.happiness = Math.min(100, (p.happiness || 70) + 6);
    }
    return reacted;
  }

  getState() {
    if (!this.app.state.dance) this.app.state.dance = getDefaultDanceState();
    return this.app.state.dance;
  }

  isMoveUnlocked(moveId) {
    const def = DANCE_MOVES.find((m) => m.id === moveId);
    if (!def) return false;
    const st = this.getState();
    if (st.unlockedMoves.includes(moveId)) return true;
    if (!def.eventUnlock && !def.legendary && this.app.state.level >= def.unlockLevel) {
      return true;
    }
    return false;
  }

  equipMove(moveId) {
    if (!this.isMoveUnlocked(moveId)) return false;
    const st = this.getState();
    st.equippedMove = moveId;
    if (!st.unlockedMoves.includes(moveId)) st.unlockedMoves.push(moveId);
    if (this.app.crowd.owner) this.app.crowd.owner.danceMove = moveId;
    this.app.audio.sfxClick();
    this.app.storage.save(true);
    return true;
  }

  startFollowMyDance() {
    if (this.chainActive || this.chainCooldown > 0) {
      this.app.showToast(`Follow My Dance cooling down (${Math.ceil(this.chainCooldown)}s).`, 'toast-gold', 2000);
      return false;
    }
    const tiles = this.app.state.placedItems.filter((i) => i.id === 'dance_tile' || i.id === 'dance_tile_pro');
    const connected = tiles.find((t) => this.app.pathfinder.isConnectedToEntrance(t.gx, t.gy));
    if (!connected) {
      this.app.audio.sfxError();
      this.app.showToast('Place an accessible Dance Tile first to lead a Follow My Dance!', 'toast-error');
      return false;
    }

    // Move Owner to connected dance tile
    this.app.crowd.walkOwnerTo(connected.gx, connected.gy);
    this.chainActive = true;
    this.chainTimer = 14;
    this.chainCooldown = 28;
    this.chainParticipants.clear();
    this.claimedMilestones.clear();

    this.app.audio.sfxHypeDrop();
    this.app.particles.spawnBurst(connected.gx + 0.5, connected.gy + 0.5, '#00f0ff', 18, -20);
    this.app.particles.spawnFloatingText(connected.gx + 0.5, connected.gy + 0.5, 'FOLLOW MY DANCE!', '#00f0ff', -62);
    this.app.showToast('Owner is leading the floor! Nearby dancers are joining in!', 'toast-cyan', 3000);
    return true;
  }

  update(dt) {
    if (this.chainCooldown > 0) this.chainCooldown = Math.max(0, this.chainCooldown - dt);
    if (!this.chainActive) return;

    this.chainTimer -= dt;
    const owner = this.app.crowd.owner;
    if (owner) {
      owner.state = 'DJING';
      owner.danceMove = this.getState().equippedMove;
      for (const p of this.app.crowd.patrons) {
        if (this.chainParticipants.has(p.uid)) continue;
        // Never interrupt patrons who are eating, sick, escorted, or being served
        if (!['DANCING', 'ENTERING', 'RESTING'].includes(p.state)) continue;
        if (Math.hypot(p.gx - owner.gx, p.gy - owner.gy) < 4.5) {
          this.chainParticipants.add(p.uid);
          p.state = 'DANCING';
          p.danceMove = owner.danceMove;
          p.happiness = Math.min(100, p.happiness + 12);
          this._checkMilestones();
        }
      }
    }

    if (this.chainTimer <= 0) {
      this.chainActive = false;
      if (owner && owner.state === 'DJING' && !this.app.gameplay.isHypeDropActive()) {
        owner.state = 'IDLE';
      }
    }
  }

  _checkMilestones() {
    const count = this.chainParticipants.size;
    for (const m of FOLLOW_MILESTONES) {
      if (count >= m.count && !this.claimedMilestones.has(m.count)) {
        this.claimedMilestones.add(m.count);
        const mult = this.app.dj ? this.app.dj.getComboMultiplier() : 1;
        const cash = Math.round(m.cash * mult);
        this.app.addCash(cash, true);
        this.app.progression.addXp(m.xp);
        this.app.dj?.addGauge(15, 'follow_milestone');
        const o = this.app.crowd.owner || { gx: 6, gy: 6 };
        this.app.particles.spawnConfetti(o.gx, o.gy, 22);
        this.app.particles.spawnFloatingText(o.gx, o.gy, `${m.title.toUpperCase()} (${count})! +$${cash}`, '#ffd700', -68);
        this.app.showToast(`${m.title}! ${count} dancers synced (+$${cash}, +${m.xp} XP)`, 'toast-gold', 2800);
      }
    }
  }

  // Optional 4-zone Dance Battle mini-game
  startBattle(challenger = null) {
    this.battleActive = true;
    this.battleScore = 0;
    this.battleStep = 0;
    this.battleChallengerUid = challenger ? challenger.uid : null;
    this.battlePattern = Array.from({ length: 6 }, () => Math.floor(Math.random() * 4));
    return { pattern: this.battlePattern, step: 0, score: 0 };
  }

  submitBattleTap(zoneIndex) {
    if (!this.battleActive) return null;
    const expected = this.battlePattern[this.battleStep];
    const hit = zoneIndex === expected;
    if (hit) {
      this.battleScore += 20;
      this.app.audio.sfxCash();
    } else {
      this.app.audio.sfxError();
    }
    this.battleStep += 1;

    if (this.battleStep >= this.battlePattern.length) {
      const won = this.battleScore >= 80;
      this.battleActive = false;
      const reward = won ? 180 : 40;
      this.app.addCash(reward, true);
      this.app.progression.addXp(won ? 60 : 15);
      if (won) {
        const st = this.getState();
        st.battlesWon = (st.battlesWon || 0) + 1;
        if (!st.unlockedMoves.includes('cyber_wave')) {
          st.unlockedMoves.push('cyber_wave');
          this.app.showToast('DANCE BATTLE WON! Unlocked Cyber Wave move (+$180)!', 'toast-gold', 3400);
        } else {
          this.app.showToast(`DANCE BATTLE WON! Score ${this.battleScore}/120 (+$180)!`, 'toast-green', 3000);
        }
        this.app.audio.sfxLevelUp();
        this.app.storage.save(true);
      } else {
        this.app.showToast(`Good effort! Battle score ${this.battleScore}/120 (+$40).`, 'toast-cyan', 2600);
      }
      return { finished: true, won, score: this.battleScore, reward };
    }
    return { finished: false, hit, step: this.battleStep, expected: this.battlePattern[this.battleStep], score: this.battleScore };
  }
}
