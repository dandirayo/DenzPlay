// Live Procedural Nightclub Backdrop for CLUB MANIA Main Menu (60 FPS, auto-pauses in-game)

export class MenuBackdropRenderer {
  constructor(canvasId = 'menu-bg-canvas', photoId = 'menu-bg-photo') {
    this.canvas = document.getElementById(canvasId);
    this.photoEl = document.getElementById(photoId);
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.running = false;
    this.rafId = null;
    this.time = 0;
    this.lastTs = 0;
    this.usingPhoto = false;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.bokeh = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 0.137 + 0.05) % 1,
      y: (i * 0.293 + 0.08) % 0.72,
      r: 2 + (i % 5) * 1.4,
      speed: 0.25 + (i % 4) * 0.12,
      color: ['#00f0ff', '#ff2eb8', '#ffd700', '#a855f7'][i % 4],
    }));

    this._onResize = () => this._resize();
    window.addEventListener('resize', this._onResize);
    this._resize();
    this._probeOptionalBg();
  }

  _probeOptionalBg() {
    if (!this.photoEl || typeof Image === 'undefined') return;
    const candidates = ['assets/bg/main_menu_bg.jpg', 'assets/bg/main_menu_bg.png'];
    const tryNext = (idx) => {
      if (idx >= candidates.length) return;
      const img = new Image();
      img.onload = () => {
        if (img.naturalWidth > 0) {
          this.usingPhoto = true;
          this.photoEl.style.backgroundImage = `url('${candidates[idx]}')`;
          this.photoEl.classList.remove('hidden');
          if (this.canvas) this.canvas.classList.add('hidden');
          this.stop();
        }
      };
      img.onerror = () => tryNext(idx + 1);
      img.src = candidates[idx];
    };
    tryNext(0);
  }

  _resize() {
    if (!this.canvas || !this.ctx) return;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  start() {
    if (this.usingPhoto || this.running || !this.ctx) return;
    this.running = true;
    this.lastTs = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.time += dt;
      this._render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const t = this.time;
    const beat = 0.5 + 0.5 * Math.pow(Math.abs(Math.sin(t * 2.65)), 3);

    // Deep nightclub atmospheric gradient
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0a051a');
    bg.addColorStop(0.52, '#170a30');
    bg.addColorStop(1, '#05030b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Sweeping volumetric spotlights from ceiling
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const beams = [
      { ox: w * 0.16, color: 'rgba(0, 240, 255, 0.14)', phase: 0 },
      { ox: w * 0.84, color: 'rgba(255, 46, 184, 0.14)', phase: 2.1 },
      { ox: w * 0.38, color: 'rgba(168, 85, 247, 0.11)', phase: 4.0 },
      { ox: w * 0.62, color: 'rgba(255, 215, 0, 0.09)', phase: 1.2 },
    ];
    for (const b of beams) {
      const targetX = b.ox + Math.sin(t * 0.75 + b.phase) * (w * 0.28);
      const grad = ctx.createLinearGradient(b.ox, 0, targetX, h * 0.88);
      grad.addColorStop(0, b.color);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(b.ox - 10, -10);
      ctx.lineTo(b.ox + 10, -10);
      ctx.lineTo(targetX + w * 0.14, h * 0.92);
      ctx.lineTo(targetX - w * 0.14, h * 0.92);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Back-wall neon audio equalizer bars
    const eqY = h * 0.58;
    const bars = Math.max(18, Math.min(36, Math.floor(w / 34)));
    const barW = (w * 0.86) / bars;
    const startX = w * 0.07;
    ctx.save();
    for (let i = 0; i < bars; i++) {
      const sym = Math.abs(i - (bars - 1) / 2);
      const bh = 16 + Math.abs(Math.sin(t * 3.8 + sym * 0.55)) * (h * 0.16) * (0.55 + beat * 0.55);
      const col = i % 3 === 0 ? 'rgba(0, 240, 255, 0.28)' : i % 3 === 1 ? 'rgba(255, 46, 184, 0.28)' : 'rgba(168, 85, 247, 0.26)';
      ctx.fillStyle = col;
      ctx.fillRect(startX + i * barW + 2, eqY - bh, Math.max(4, barW - 5), bh);
    }
    ctx.restore();

    // Perspective LED Dancefloor at bottom
    const horizonY = h * 0.62;
    const floorH = h - horizonY;
    const cols = 12;
    const rows = 6;
    const palette = ['#00f0ff', '#ff2eb8', '#a855f7', '#ffd700'];

    ctx.save();
    for (let r = 0; r < rows; r++) {
      const p0 = Math.pow(r / rows, 1.55);
      const p1 = Math.pow((r + 1) / rows, 1.55);
      const y0 = horizonY + p0 * floorH;
      const y1 = horizonY + p1 * floorH;
      const span0 = w * (0.42 + p0 * 0.95);
      const span1 = w * (0.42 + p1 * 0.95);
      const x0Start = (w - span0) / 2;
      const x1Start = (w - span1) / 2;

      for (let c = 0; c < cols; c++) {
        const idx = Math.abs(Math.floor(c + r + t * 1.9)) % palette.length;
        const alpha = 0.08 + (r / rows) * 0.16 + beat * 0.06;
        ctx.fillStyle = palette[idx];
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(x0Start + (c / cols) * span0, y0);
        ctx.lineTo(x0Start + ((c + 1) / cols) * span0, y0);
        ctx.lineTo(x1Start + ((c + 1) / cols) * span1, y1);
        ctx.lineTo(x1Start + (c / cols) * span1, y1);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    ctx.restore();

    // 2 Rotating Mirrored Disco Balls at top left/right
    const balls = [
      { x: w * 0.19, y: Math.max(58, h * 0.14), r: Math.min(26, Math.max(16, w * 0.022)) },
      { x: w * 0.81, y: Math.max(58, h * 0.14), r: Math.min(26, Math.max(16, w * 0.022)) },
    ];
    for (const db of balls) {
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(db.x, 0);
      ctx.lineTo(db.x, db.y - db.r);
      ctx.stroke();

      const g = ctx.createRadialGradient(db.x - db.r * 0.3, db.y - db.r * 0.3, 2, db.x, db.y, db.r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, '#c4b5fd');
      g.addColorStop(1, '#312e81');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(db.x, db.y, db.r, 0, Math.PI * 2);
      ctx.fill();

      // Rotating mirror glints
      for (let i = 0; i < 6; i++) {
        const ang = t * 1.6 + i * (Math.PI / 3);
        const gx = db.x + Math.cos(ang) * (db.r * 0.65);
        const gy = db.y + Math.sin(ang) * (db.r * 0.5);
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#00f0ff';
        ctx.fillRect(gx - 2, gy - 2, 4, 4);
      }
    }

    // Floating disco bokeh flecks
    ctx.save();
    for (const p of this.bokeh) {
      const bx = ((p.x + Math.sin(t * p.speed + p.r) * 0.04 + 1) % 1) * w;
      const by = ((p.y + Math.cos(t * p.speed * 0.8 + p.x * 6) * 0.03 + 1) % 0.78) * h;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.22 + 0.22 * Math.sin(t * 2.2 + p.r * 3);
      ctx.beginPath();
      ctx.arc(bx, by, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Subtle bouncing club crowd silhouettes along the lower edges
    const crowdCount = Math.max(10, Math.floor(w / 62));
    ctx.save();
    ctx.fillStyle = 'rgba(7, 4, 16, 0.78)';
    for (let i = 0; i < crowdCount; i++) {
      const cx = (i + 0.5) * (w / crowdCount);
      const bounce = Math.abs(Math.sin(t * 4.2 + i * 1.1)) * 7 * (0.5 + beat * 0.5);
      const baseY = h - 8 - (i % 2) * 10 - bounce;
      ctx.beginPath();
      ctx.arc(cx, baseY - 34, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 6, 20, 24, 0, Math.PI, 0);
      ctx.fill();
    }
    ctx.restore();
  }
}
