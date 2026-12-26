export function xpNeededForLevel(lvl) {
  return Math.floor(120 * Math.pow(Math.max(1, lvl), 1.45));
}

export class ProgressionManager {
  constructor(app) {
    this.app = app;
    this.ratingTimer = 0;
  }

  addXp(amount) {
    const mult = this.app.events.getXpMultiplier();
    const gained = Math.max(1, Math.round(amount * mult));
    this.app.state.xp += gained;

    let leveled = false;
    while (this.app.state.xp >= xpNeededForLevel(this.app.state.level)) {
      this.app.state.xp -= xpNeededForLevel(this.app.state.level);
      this.app.state.level += 1;
      const bonus = this.app.state.level * 250;
      this.app.addCash(bonus, false);
      this.app.audio.sfxLevelUp();
      this.app.particles.spawnConfetti(6.5, 6.5, 56);
      this.app.particles.spawnFloatingText(6.5, 6.5, `LEVEL ${this.app.state.level}!`, '#ffd700', -68);
      this.app.showToast(`LEVEL UP! Level ${this.app.state.level} (+$${bonus.toLocaleString()} & new items unlocked!)`, 'toast-gold', 4200);
      leveled = true;
    }

    if (leveled) {
      this.app.build.renderShop();
      this.app.missions.checkAll();
      this.app.storage.save();
    }
    this.app.updateHud();
    return gained;
  }

  update(dt) {
    this.ratingTimer += dt;
    if (this.ratingTimer >= 3.0) {
      this.ratingTimer = 0;
      this.recalculateRating();
    }
  }

  recalculateRating() {
    const s = this.app.state;
    const hype = this.app.build.totalHype;
    const hypeScore = Math.min(1, hype / 400);

    const patrons = this.app.crowd.patrons;
    const avgHappiness = patrons.length
      ? patrons.reduce((sum, p) => sum + p.happiness, 0) / patrons.length / 100
      : 0.65;

    const uniqueCats = new Set(s.placedItems.map((i) => i.category));
    const hasVip = s.placedItems.some((i) => i.category === 'vip');
    const varietyScore = Math.min(1, (uniqueCats.size / 5) * 0.7 + (hasVip ? 0.3 : 0));

    const totalStaff = Object.values(s.staffCounts).reduce((a, b) => a + b, 0);
    const matchingGenreCount = patrons.filter((p) => p.favGenre === s.currentGenre).length;
    const genreMatchRatio = patrons.length ? matchingGenreCount / patrons.length : 0.4;
    const staffAndGenreScore = Math.min(1, (totalStaff / 4) * 0.6 + genreMatchRatio * 0.4);

    const weighted =
      hypeScore * 0.4 +
      avgHappiness * 0.3 +
      varietyScore * 0.2 +
      staffAndGenreScore * 0.1;

    const rating = Math.max(1.0, Math.min(5.0, 1.0 + weighted * 4.0));
    s.rating = Math.round(rating * 10) / 10;
    this.app.updateHud();
  }
}
