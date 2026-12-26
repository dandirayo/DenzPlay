import { gridToWorld } from './assets.js';

const MAX_PARTICLES = 250;

export class ParticleSystem {
  constructor() {
    this.pool = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      kind: 'dot', // 'dot' | 'text' | 'note' | 'confetti'
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 4,
      color: '#ffffff',
      text: '',
      rot: 0,
      vrot: 0,
    }));
    this.cursor = 0;
    this.flashAlpha = 0;
  }

  clear() {
    this.flashAlpha = 0;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.pool[i].active = false;
    }
  }

  triggerCameraFlash() {
    this.flashAlpha = 0.65;
  }

  spawnViralBurst(gx, gy) {
    const pos = gridToWorld(gx, gy);
    const glyphs = ['♥', '★', '🔥', '♥', '★'];
    const colors = ['#ff2eb8', '#ffd700', '#ff6b35', '#00f0ff'];
    for (let i = 0; i < 16; i++) {
      this._spawn({
        kind: 'note',
        x: pos.x + (Math.random() - 0.5) * 44,
        y: pos.y - 30 - Math.random() * 20,
        vx: (Math.random() - 0.5) * 55,
        vy: -45 - Math.random() * 55,
        life: 1.1 + Math.random() * 0.5,
        size: 14 + Math.random() * 4,
        color: colors[i % colors.length],
        text: glyphs[i % glyphs.length],
      });
    }
  }

  _spawn(props) {
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % MAX_PARTICLES;
    p.active = true;
    p.kind = props.kind || 'dot';
    p.x = props.x;
    p.y = props.y;
    p.vx = props.vx || 0;
    p.vy = props.vy || 0;
    p.life = props.life || 1;
    p.maxLife = p.life;
    p.size = props.size || 4;
    p.color = props.color || '#ffffff';
    p.text = props.text || '';
    p.rot = props.rot || 0;
    p.vrot = props.vrot || 0;
  }

  spawnFloatingText(gx, gy, text, color = '#39ff14', yOffset = -44) {
    const pos = gridToWorld(gx, gy);
    this._spawn({
      kind: 'text',
      x: pos.x + (Math.random() - 0.5) * 14,
      y: pos.y + yOffset,
      vx: (Math.random() - 0.5) * 8,
      vy: -38,
      life: 1.25,
      size: 13,
      color,
      text,
    });
  }

  spawnBurst(gx, gy, color = '#39ff14', count = 14, yOffset = -20) {
    const pos = gridToWorld(gx, gy);
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 25 + Math.random() * 65;
      this._spawn({
        kind: 'dot',
        x: pos.x,
        y: pos.y + yOffset,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        life: 0.45 + Math.random() * 0.35,
        size: 3 + Math.random() * 3,
        color,
      });
    }
  }

  spawnConfetti(gx = 6.5, gy = 6.5, count = 42) {
    const pos = gridToWorld(gx, gy);
    const colors = ['#00f0ff', '#ff2eb8', '#ffd700', '#39ff14', '#a855f7', '#ffffff'];
    for (let i = 0; i < count; i++) {
      this._spawn({
        kind: 'confetti',
        x: pos.x + (Math.random() - 0.5) * 90,
        y: pos.y - 120 + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 140,
        vy: -60 - Math.random() * 110,
        life: 1.4 + Math.random() * 0.9,
        size: 5 + Math.random() * 4,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 10,
      });
    }
  }

  spawnBeatNote(gx, gy, color = '#00f0ff') {
    const pos = gridToWorld(gx, gy);
    this._spawn({
      kind: 'note',
      x: pos.x + (Math.random() - 0.5) * 18,
      y: pos.y - 42,
      vx: (Math.random() - 0.5) * 18,
      vy: -32 - Math.random() * 20,
      life: 0.95 + Math.random() * 0.3,
      size: 14,
      color,
      text: Math.random() < 0.5 ? '♪' : '♫',
    });
  }

  update(dt) {
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.4);
    }
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'confetti') {
        p.vy += 180 * dt;
        p.rot += p.vrot * dt;
      } else if (p.kind === 'dot') {
        p.vy += 90 * dt;
      }
    }
  }

  renderSpotlights(ctx, state) {
    const t = state.time || 0;
    const speed = state.hypeDropActive || state.isRaveRush ? 2.1 : 0.7;
    const genreColor = state.genreColor || '#00f0ff';
    const colors = state.isRaveRush
      ? ['#ff2eb8', '#00f0ff', '#ffd700']
      : [genreColor, '#ff2eb8', '#ffd700'];

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const origins = [
      { x: -240, y: 120 },
      { x: 0, y: 20 },
      { x: 240, y: 120 },
    ];
    for (let i = 0; i < 3; i++) {
      const o = origins[i];
      const swing = Math.sin(t * speed + i * 2.1) * 145;
      const targetX = swing;
      const targetY = 260 + Math.cos(t * speed * 0.7 + i) * 70;
      const grad = ctx.createLinearGradient(o.x, o.y, targetX, targetY);
      const alpha = state.hypeDropActive ? 0.2 : 0.11;
      grad.addColorStop(0, this._hexAlpha(colors[i], alpha));
      grad.addColorStop(1, this._hexAlpha(colors[i], 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(targetX - 65, targetY);
      ctx.lineTo(targetX + 65, targetY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  render(ctx) {
    ctx.save();
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;

      if (p.kind === 'dot') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'confetti') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      } else if (p.kind === 'text' || p.kind === 'note') {
        ctx.font = `800 ${p.size}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillText(p.text, p.x + 1, p.y + 1);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      }
    }
    ctx.restore();
  }

  _hexAlpha(hex, alpha) {
    if (!hex || hex[0] !== '#') return `rgba(255,255,255,${alpha})`;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
}
