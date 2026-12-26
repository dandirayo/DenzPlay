import { CONFIG } from './config.js';
import { SpriteRenderer, gridToWorld } from './assets.js';

export class GameEngine {
  constructor(canvas, app) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.app = app;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.camera = {
      x: 0,
      y: -((CONFIG.GRID_SIZE * CONFIG.TILE_H) / 2) + 20,
      zoom: CONFIG.CAMERA.defaultZoom,
    };
    this.userZoomed = false;

    this.isPaused = false;
    this.hoverTile = null;
    this.time = 0;
    this.lastFrame = 0;
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.fpsEl = document.getElementById('fps-counter');
    this.showFps = false;

    this.pointers = new Map();
    this.isDragging = false;
    this.hadMultiTouch = false;
    this.dragStart = { x: 0, y: 0 };
    this.camStart = { x: 0, y: 0 };
    this.pinchStartDist = null;
    this.pinchStartZoom = 1;

    this.venueBackdrops = new Map();

    this._handleResize();
    this.fitCameraToViewport(true);
    this._bindInputs();
  }

  _handleResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.fitCameraToViewport(false);
  }

  fitCameraToViewport(force = false) {
    if (!force && this.userZoomed) return;
    const hudTopEl = document.getElementById('hud-top');
    const hudBotEl = document.getElementById('hud-bottom');
    const topH = hudTopEl ? hudTopEl.getBoundingClientRect().height : 60;
    const botH = hudBotEl ? hudBotEl.getBoundingClientRect().height : 72;

    const availW = Math.max(260, this.width - 28);
    const availH = Math.max(220, this.height - topH - botH - 24);

    // Isometric club diamond + exterior apron + wall height bounding dimensions
    const clubW = (CONFIG.GRID_SIZE + 3.2) * CONFIG.TILE_W;
    const clubH = (CONFIG.GRID_SIZE + 3.2) * CONFIG.TILE_H + CONFIG.WALL_HEIGHT + 30;

    const fitW = availW / clubW;
    const fitH = availH / clubH;
    const targetZoom = Math.min(fitW, fitH);

    const minZ = Math.min(CONFIG.CAMERA.minZoom, 0.36);
    const maxZ = this.width >= 1024 ? 1.05 : 0.98;
    this.camera.zoom = Math.max(minZ, Math.min(maxZ, targetZoom));

    // Vertically center the club inside the safe space between #hud-top and #hud-bottom
    const safeCenterOffset = (topH - botH) / 2;
    const isoCenterY = (CONFIG.GRID_SIZE * CONFIG.TILE_H - CONFIG.WALL_HEIGHT * 0.45) / 2;
    this.camera.x = 0;
    this.camera.y = -isoCenterY + safeCenterOffset / this.camera.zoom;

    if (force) {
      this.userZoomed = false;
    }
  }

  gridToScreen(gx, gy) {
    const worldX = (gx - gy) * (CONFIG.TILE_W / 2);
    const worldY = (gx + gy) * (CONFIG.TILE_H / 2);
    return {
      x: (worldX + this.camera.x) * this.camera.zoom + this.width / 2,
      y: (worldY + this.camera.y) * this.camera.zoom + this.height / 2,
    };
  }

  screenToGrid(sx, sy) {
    const worldX = (sx - this.width / 2) / this.camera.zoom - this.camera.x;
    const worldY = (sy - this.height / 2) / this.camera.zoom - this.camera.y;
    const gx = (worldX / (CONFIG.TILE_W / 2) + worldY / (CONFIG.TILE_H / 2)) / 2;
    const gy = (worldY / (CONFIG.TILE_H / 2) - worldX / (CONFIG.TILE_W / 2)) / 2;
    return { gx, gy, tx: Math.floor(gx), ty: Math.floor(gy) };
  }

  zoomBy(delta) {
    this.userZoomed = true;
    this.camera.zoom = Math.max(
      Math.min(CONFIG.CAMERA.minZoom, 0.36),
      Math.min(CONFIG.CAMERA.maxZoom, this.camera.zoom + delta)
    );
  }

  _clampCamera() {
    const pad = CONFIG.CAMERA.panPadding;
    this.camera.x = Math.max(-pad, Math.min(pad, this.camera.x));
    this.camera.y = Math.max(-460, Math.min(200, this.camera.y));
  }

  _bindInputs() {
    window.addEventListener('resize', () => this._handleResize());
    window.addEventListener('orientationchange', () => {
      setTimeout(() => {
        this._handleResize();
        this.fitCameraToViewport(true);
      }, 140);
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.isPaused || this.app.inMainMenu) return;
      this.canvas.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.pointers.size === 1) {
        this.isDragging = false;
        this.hadMultiTouch = false;
        this.dragStart = { x: e.clientX, y: e.clientY };
        this.camStart = { x: this.camera.x, y: this.camera.y };
        this.pinchStartDist = null;
      } else if (this.pointers.size === 2) {
        const pts = [...this.pointers.values()];
        this.pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.pinchStartZoom = this.camera.zoom;
        this.isDragging = true;
        this.hadMultiTouch = true;
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.isPaused || this.app.inMainMenu) return;
      if (this.pointers.has(e.pointerId)) {
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (this.pointers.size === 2 && this.pinchStartDist) {
        const pts = [...this.pointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const factor = dist / this.pinchStartDist;
        this.userZoomed = true;
        this.camera.zoom = Math.max(
          Math.min(CONFIG.CAMERA.minZoom, 0.36),
          Math.min(CONFIG.CAMERA.maxZoom, this.pinchStartZoom * factor)
        );
        return;
      }

      if (this.pointers.size === 1 && this.pointers.has(e.pointerId)) {
        const dx = e.clientX - this.dragStart.x;
        const dy = e.clientY - this.dragStart.y;
        if (Math.hypot(dx, dy) > 8) {
          this.isDragging = true;
        }
        if (this.isDragging) {
          this.camera.x = this.camStart.x + dx / this.camera.zoom;
          this.camera.y = this.camStart.y + dy / this.camera.zoom;
          this._clampCamera();
        }
      }

      const g = this.screenToGrid(e.clientX, e.clientY);
      if (g.tx >= 0 && g.tx < CONFIG.GRID_SIZE && g.ty >= 0 && g.ty < CONFIG.GRID_SIZE) {
        this.hoverTile = { tx: g.tx, ty: g.ty };
      } else {
        this.hoverTile = null;
      }
    });

    const onPointerUp = (e) => {
      const wasSingle = this.pointers.size === 1;
      const moved = this.isDragging || this.hadMultiTouch;
      const isCancel = e.type === 'pointercancel';
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) {
        this.pinchStartDist = null;
      }

      if (!isCancel && wasSingle && !moved && !this.isPaused && !this.app.inMainMenu) {
        const g = this.screenToGrid(e.clientX, e.clientY);
        this.app.gameplay.handleTap(g.tx, g.ty, g.gx, g.gy, e.clientX, e.clientY);
      }
      if (this.pointers.size === 0) {
        this.isDragging = false;
        this.hadMultiTouch = false;
      }
    };

    this.canvas.addEventListener('pointerup', onPointerUp);
    this.canvas.addEventListener('pointercancel', onPointerUp);

    this.canvas.addEventListener('wheel', (e) => {
      if (this.isPaused || this.app.inMainMenu) return;
      e.preventDefault();
      this.zoomBy(e.deltaY > 0 ? -0.09 : 0.09);
    }, { passive: false });
  }

  start() {
    this.lastFrame = performance.now();
    const loop = (now) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;

      if (!this.isPaused) {
        this.time += rawDt;
        this.app.update(rawDt);
      }

      this.render();

      if (this.showFps) {
        this.fpsAccum += rawDt;
        this.fpsFrames++;
        if (this.fpsAccum >= 0.4) {
          const fps = Math.round(this.fpsFrames / this.fpsAccum);
          this.fpsEl.textContent = `${fps} FPS`;
          this.fpsAccum = 0;
          this.fpsFrames = 0;
        }
      }

      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  render() {
    const ctx = this.ctx;
    const genreObj = CONFIG.GENRES[this.app.state.currentGenre] || CONFIG.GENRES.house;
    const venue = this.app.venues ? this.app.venues.getActiveVenue() : null;
    const pal = venue ? venue.palette : CONFIG.COLORS;
    const renderState = {
      time: this.time,
      beatIntensity: this.app.audio.beatIntensity,
      genreColor: genreObj.color,
      venuePalette: pal,
      venueId: venue ? venue.id : 'peron_senja',
      hypeDropActive: this.app.gameplay.isHypeDropActive(),
      isRaveRush: this.app.events.isActive('rave_rush') || this.app.events.isViralActive(),
    };

    // Background gradient (base sky/void behind world-space district art)
    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
    bgGrad.addColorStop(0, pal.bgTop || CONFIG.COLORS.bgTop);
    bgGrad.addColorStop(1, pal.bgBottom || CONFIG.COLORS.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.translate(this.width / 2, this.height / 2);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(this.camera.x, this.camera.y);

    // Exterior District Backdrop locked in WORLD SPACE (full-bleed, zero black bars!)
    this._renderWorldBackdrop(ctx, venue, pal);
    this._renderClubExterior(ctx, renderState);
    this._renderWalls(ctx, renderState);
    this._renderFloor(ctx, renderState);
    this._renderHighlights(ctx, renderState);
    this._renderEntities(ctx, renderState);
    this.app.particles.renderSpotlights(ctx, renderState);
    this.app.particles.render(ctx);

    ctx.restore();

    // Rain overlay during Night Mode ("Kereta Terakhir")
    if (this.app.nightMode && this.app.nightMode.isRaining()) {
      ctx.save();
      ctx.strokeStyle = 'rgba(160, 215, 255, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 42; i++) {
        const rx = ((i * 97 + this.time * 160) % (this.width + 80)) - 40;
        const ry = ((i * 61 + this.time * 420) % (this.height + 60)) - 30;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 7, ry + 18);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Camera flash effect (Viral Celebrity Post)
    if (this.app.particles.flashAlpha > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 255, 255, ${this.app.particles.flashAlpha})`;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }
  }

  _renderWorldBackdrop(ctx, venue, pal) {
    if (!venue || !venue.backdropUrl || typeof Image === 'undefined') return;
    let entry = this.venueBackdrops.get(venue.id);
    if (!entry) {
      const img = new Image();
      entry = { img, ready: false };
      img.onload = () => { entry.ready = true; };
      img.src = venue.backdropUrl;
      this.venueBackdrops.set(venue.id, entry);
    }
    if (!entry.ready || entry.img.naturalWidth <= 0) return;

    const img = entry.img;
    const wb = venue.worldBackdrop || { worldW: 2150, anchorU: 0.5, anchorV: 0.57 };
    const aspect = img.naturalHeight / img.naturalWidth;

    // Fixed world-space scale so the isometric club stays 100% locked to the generated isometric lot at all zooms
    const dw = wb.worldW;
    const dh = dw * aspect;

    // Anchor to exact center of the 14x14 isometric club floor
    const clubCenter = gridToWorld(CONFIG.GRID_SIZE / 2, CONFIG.GRID_SIZE / 2);
    const dx = clubCenter.x - dw * wb.anchorU;
    const dy = clubCenter.y - dh * wb.anchorV;

    ctx.save();
    ctx.drawImage(img, dx, dy, dw, dh);

    // Soft edge fade into sky/void only at the outermost image borders (when zoomed far out)
    const fadeColor = pal.bgBottom || CONFIG.COLORS.bgBottom || '#05030a';
    const edge = 70;
    const topFade = ctx.createLinearGradient(0, dy, 0, dy + edge);
    topFade.addColorStop(0, fadeColor);
    topFade.addColorStop(1, 'rgba(5, 3, 10, 0)');
    ctx.fillStyle = topFade;
    ctx.fillRect(dx - 2, dy - 2, dw + 4, edge + 2);

    const botFade = ctx.createLinearGradient(0, dy + dh - edge, 0, dy + dh);
    botFade.addColorStop(0, 'rgba(5, 3, 10, 0)');
    botFade.addColorStop(1, fadeColor);
    ctx.fillStyle = botFade;
    ctx.fillRect(dx - 2, dy + dh - edge, dw + 4, edge + 2);

    const leftFade = ctx.createLinearGradient(dx, 0, dx + edge, 0);
    leftFade.addColorStop(0, fadeColor);
    leftFade.addColorStop(1, 'rgba(5, 3, 10, 0)');
    ctx.fillStyle = leftFade;
    ctx.fillRect(dx - 2, dy - 2, edge + 2, dh + 4);

    const rightFade = ctx.createLinearGradient(dx + dw - edge, 0, dx + dw, 0);
    rightFade.addColorStop(0, 'rgba(5, 3, 10, 0)');
    rightFade.addColorStop(1, fadeColor);
    ctx.fillStyle = rightFade;
    ctx.fillRect(dx + dw - edge, dy - 2, edge + 2, dh + 4);
    ctx.restore();
  }

  _renderClubExterior(ctx, state) {
    const N = CONFIG.GRID_SIZE;
    const venueId = state.venueId || 'peron_senja';
    const pal = state.venuePalette || CONFIG.COLORS;
    const accent = pal.accent || state.genreColor || '#00f0ff';
    const beat = state.beatIntensity || 0;
    const time = state.time || 0;

    // Sleek 3D club foundation tightly framing the 14x14 club so surrounding generated isometric streets/piers stay fully visible
    const topP = gridToWorld(0, 0);
    const rightP = gridToWorld(N, 0);
    const botP = gridToWorld(N, N);
    const leftP = gridToWorld(0, N);
    const slabH = 14;

    ctx.save();

    // Soft ambient contact shadow beneath the 14x14 club
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.moveTo(leftP.x - 10, leftP.y + slabH + 6);
    ctx.lineTo(botP.x, botP.y + slabH + 14);
    ctx.lineTo(rightP.x + 10, rightP.y + slabH + 6);
    ctx.lineTo(topP.x, topP.y + 6);
    ctx.closePath();
    ctx.fill();

    // Dermaga Kaca: subtle animated harbor ripple halo around club pier
    if (venueId === 'dermaga_kaca') {
      const wOrig = gridToWorld(-0.45, -0.45);
      SpriteRenderer.drawIsoDiamond(
        ctx, wOrig.x, wOrig.y + slabH + 2, N + 0.9, N + 0.9,
        `rgba(14, 72, 96, ${0.26 + Math.sin(time * 2) * 0.05})`,
        'rgba(95, 244, 210, 0.35)', 1.4
      );
    }

    // 3D Foundation Slab Sides (Left-front & Right-front)
    const sideL = venueId === 'dermaga_kaca' ? '#123247' : venueId === 'atap_arunika' ? '#361a3d' : '#1b1530';
    const sideR = venueId === 'dermaga_kaca' ? '#0b2130' : venueId === 'atap_arunika' ? '#240f29' : '#110d21';
    ctx.beginPath();
    ctx.moveTo(leftP.x, leftP.y);
    ctx.lineTo(botP.x, botP.y);
    ctx.lineTo(botP.x, botP.y + slabH);
    ctx.lineTo(leftP.x, leftP.y + slabH);
    ctx.closePath();
    ctx.fillStyle = sideL;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(botP.x, botP.y);
    ctx.lineTo(rightP.x, rightP.y);
    ctx.lineTo(rightP.x, rightP.y + slabH);
    ctx.lineTo(botP.x, botP.y + slabH);
    ctx.closePath();
    ctx.fillStyle = sideR;
    ctx.fill();

    // Entrance Red Carpet & Twin Gold Bollards directly outside CLUB door (0, 6)
    const ey = CONFIG.ENTRANCE_TILE.gy;
    const carpetOrig = gridToWorld(-1.05, ey + 0.08);
    SpriteRenderer.drawIsoDiamond(
      ctx, carpetOrig.x, carpetOrig.y, 1.05, 0.84,
      venueId === 'dermaga_kaca' ? 'rgba(95, 244, 210, 0.3)' : 'rgba(225, 29, 72, 0.72)',
      '#ffd700', 1.4
    );

    for (const by of [ey - 0.08, ey + 1.08]) {
      const bp = gridToWorld(-0.92, by);
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(bp.x, bp.y); ctx.lineTo(bp.x, bp.y - 13); ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.arc(bp.x, bp.y - 14, 2.3, 0, Math.PI * 2); ctx.fill();
    }

    // Crisp neon trim along outer floor rim
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.55 + beat * 0.32;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftP.x, leftP.y + 1);
    ctx.lineTo(botP.x, botP.y + 1);
    ctx.lineTo(rightP.x, rightP.y + 1);
    ctx.stroke();

    ctx.restore();
  }

  _renderWalls(ctx, state) {
    const N = CONFIG.GRID_SIZE;
    const WH = CONFIG.WALL_HEIGHT;
    const topC = gridToWorld(0, 0);
    const leftC = gridToWorld(0, N);
    const rightC = gridToWorld(N, 0);

    const pal = state.venuePalette || CONFIG.COLORS;
    const lGrad = ctx.createLinearGradient(0, topC.y - WH, 0, leftC.y);
    lGrad.addColorStop(0, pal.wallLeftTop || CONFIG.COLORS.wallLeftTop);
    lGrad.addColorStop(1, pal.wallLeftBot || CONFIG.COLORS.wallLeftBot);
    ctx.beginPath();
    ctx.moveTo(topC.x, topC.y - WH);
    ctx.lineTo(leftC.x, leftC.y - WH);
    ctx.lineTo(leftC.x, leftC.y);
    ctx.lineTo(topC.x, topC.y);
    ctx.closePath();
    ctx.fillStyle = lGrad;
    ctx.fill();
    ctx.strokeStyle = CONFIG.COLORS.wallPanelLine;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const rGrad = ctx.createLinearGradient(0, topC.y - WH, 0, rightC.y);
    rGrad.addColorStop(0, pal.wallRightTop || CONFIG.COLORS.wallRightTop);
    rGrad.addColorStop(1, pal.wallRightBot || CONFIG.COLORS.wallRightBot);
    ctx.beginPath();
    ctx.moveTo(topC.x, topC.y - WH);
    ctx.lineTo(rightC.x, rightC.y - WH);
    ctx.lineTo(rightC.x, rightC.y);
    ctx.lineTo(topC.x, topC.y);
    ctx.closePath();
    ctx.fillStyle = rGrad;
    ctx.fill();
    ctx.strokeStyle = CONFIG.COLORS.wallPanelLine;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Subtle vertical acoustic wall panels every 2 tiles (left & right walls)
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let i = 2; i < N; i += 2) {
      const lp = gridToWorld(0, i);
      ctx.beginPath();
      ctx.moveTo(lp.x, lp.y - WH + 6);
      ctx.lineTo(lp.x, lp.y - 4);
      ctx.stroke();

      const rp = gridToWorld(i, 0);
      ctx.beginPath();
      ctx.moveTo(rp.x, rp.y - WH + 6);
      ctx.lineTo(rp.x, rp.y - 4);
      ctx.stroke();
    }

    // Architectural top cornice molding
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(leftC.x, leftC.y - WH + 2);
    ctx.lineTo(topC.x, topC.y - WH + 2);
    ctx.lineTo(rightC.x, rightC.y - WH + 2);
    ctx.stroke();

    // Lower wall-washer ambient glow band
    ctx.strokeStyle = state.genreColor;
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.09 + state.beatIntensity * 0.08;
    ctx.beginPath();
    ctx.moveTo(leftC.x, leftC.y - 6);
    ctx.lineTo(topC.x, topC.y - 6);
    ctx.lineTo(rightC.x, rightC.y - 6);
    ctx.stroke();

    // Upper & lower neon accent strips
    ctx.strokeStyle = state.genreColor;
    ctx.lineWidth = 2.5 + state.beatIntensity * 2.5;
    ctx.globalAlpha = 0.55 + state.beatIntensity * 0.45;
    ctx.beginPath();
    ctx.moveTo(leftC.x, leftC.y - WH + 14);
    ctx.lineTo(topC.x, topC.y - WH + 14);
    ctx.lineTo(rightC.x, rightC.y - WH + 14);
    ctx.stroke();

    ctx.strokeStyle = '#ff2eb8';
    ctx.lineWidth = 1.5 + state.beatIntensity * 1.5;
    ctx.beginPath();
    ctx.moveTo(leftC.x, leftC.y - 12);
    ctx.lineTo(topC.x, topC.y - 12);
    ctx.lineTo(rightC.x, rightC.y - 12);
    ctx.stroke();
    ctx.restore();

    // Recessed 3D Double Glass & Steel Club Door strictly aligned to ENTRANCE_TILE (0, 6)
    const ex = CONFIG.ENTRANCE_TILE.gx;
    const ey = CONFIG.ENTRANCE_TILE.gy;
    const d1 = gridToWorld(ex, ey + 0.06);
    const d2 = gridToWorld(ex, ey + 0.94);
    const doorH = 60;
    const leftSlope = (d2.y - d1.y) / (d2.x - d1.x); // exact -0.5

    // Exterior warm/neon light spill trapezoid onto welcome mat
    const spill1 = gridToWorld(ex + 0.72, ey + 0.04);
    const spill2 = gridToWorld(ex + 0.72, ey + 0.96);
    const spillGrad = ctx.createLinearGradient(d1.x, d1.y, spill1.x, spill1.y);
    spillGrad.addColorStop(0, 'rgba(0, 240, 255, 0.24)');
    spillGrad.addColorStop(0.55, 'rgba(255, 46, 184, 0.10)');
    spillGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    ctx.fillStyle = spillGrad;
    ctx.beginPath();
    ctx.moveTo(d1.x, d1.y);
    ctx.lineTo(d2.x, d2.y);
    ctx.lineTo(spill2.x, spill2.y);
    ctx.lineTo(spill1.x, spill1.y);
    ctx.closePath();
    ctx.fill();

    // Gunmetal steel outer doorframe
    ctx.beginPath();
    ctx.moveTo(d1.x, d1.y - doorH);
    ctx.lineTo(d2.x, d2.y - doorH);
    ctx.lineTo(d2.x, d2.y);
    ctx.lineTo(d1.x, d1.y);
    ctx.closePath();
    ctx.fillStyle = '#18142b';
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner recessed door jamb depth (dark bevel)
    const in1 = gridToWorld(ex, ey + 0.14);
    const in2 = gridToWorld(ex, ey + 0.86);
    const jambGrad = ctx.createLinearGradient(in1.x, in1.y - doorH + 5, in2.x, in2.y);
    jambGrad.addColorStop(0, '#090614');
    jambGrad.addColorStop(0.5, '#121833');
    jambGrad.addColorStop(1, '#070510');
    ctx.beginPath();
    ctx.moveTo(in1.x, in1.y - doorH + 5);
    ctx.lineTo(in2.x, in2.y - doorH + 5);
    ctx.lineTo(in2.x, in2.y - 2);
    ctx.lineTo(in1.x, in1.y - 2);
    ctx.closePath();
    ctx.fillStyle = jambGrad;
    ctx.fill();
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Subtle diagonal glass specular reflection on double doors
    const midDoor = gridToWorld(ex, ey + 0.5);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(in1.x - 3, in1.y - doorH + 14);
    ctx.lineTo(midDoor.x + 2, midDoor.y - 16);
    ctx.moveTo(midDoor.x - 2, midDoor.y - doorH + 18);
    ctx.lineTo(in2.x + 3, in2.y - 14);
    ctx.stroke();

    // Center double-door seam
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(midDoor.x, midDoor.y - doorH + 5);
    ctx.lineTo(midDoor.x, midDoor.y - 2);
    ctx.stroke();

    // Dual chrome push handles
    const hLeft = gridToWorld(ex, ey + 0.42);
    const hRight = gridToWorld(ex, ey + 0.58);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hLeft.x, hLeft.y - 31);
    ctx.lineTo(hLeft.x, hLeft.y - 21);
    ctx.moveTo(hRight.x, hRight.y - 31);
    ctx.lineTo(hRight.x, hRight.y - 21);
    ctx.stroke();
    ctx.restore();

    // Isometric Neon "CLUB" Sign strictly aligned with left-back wall slope (-0.5)
    const signX = (d1.x + d2.x) / 2;
    const signY = (d1.y + d2.y) / 2 - doorH - 13;
    ctx.save();
    ctx.translate(signX, signY);
    ctx.transform(1, leftSlope, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(14, 8, 28, 0.94)';
    ctx.strokeStyle = '#ff2eb8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-24, -10, 48, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-21, -7.5, 42, 15, 2.5);
    ctx.stroke();
    ctx.fillStyle = '#ffd700';
    ctx.font = '900 10.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CLUB', 0, 0.5);
    ctx.restore();

    // Wall of Fame / Famous Board plaque on right-back wall (Phase 6.1 exact wallSlope alignment)
    const fCount = (this.app.state.famousBoard || []).length;
    const w1 = gridToWorld(5, 0);
    const w2 = gridToWorld(8.2, 0);
    const fMidX = (w1.x + w2.x) / 2;
    const fMidY = (w1.y + w2.y) / 2 - 52;
    const wallSlope = (w2.y - w1.y) / (w2.x - w1.x);
    ctx.save();
    ctx.translate(fMidX, fMidY);
    ctx.transform(1, wallSlope, 0, 1, 0, 0);
    const labelText = fCount > 0 ? `${fCount} STAR${fCount > 1 ? 'S' : ''} VISITED` : 'NO STARS YET';
    ctx.font = '700 8px system-ui, sans-serif';
    const plateW = Math.max(72, Math.ceil(ctx.measureText(labelText).width) + 16);
    ctx.fillStyle = 'rgba(16, 12, 34, 0.9)';
    ctx.strokeStyle = fCount > 0 ? '#ffd700' : 'rgba(180, 90, 255, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-plateW / 2, -15, plateW, 30, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd700';
    ctx.font = '800 8px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ FAMOUS BOARD', 0, -4);
    ctx.fillStyle = fCount > 0 ? '#00f0ff' : '#9a8fc2';
    ctx.font = '700 8px system-ui, sans-serif';
    ctx.fillText(labelText, 0, 7);
    ctx.restore();
  }

  _renderFloor(ctx, state) {
    const N = CONFIG.GRID_SIZE;
    const pal = state.venuePalette || CONFIG.COLORS;
    for (let gx = 0; gx < N; gx++) {
      for (let gy = 0; gy < N; gy++) {
        const p = gridToWorld(gx, gy);
        const fill = (gx + gy) % 2 === 0 ? (pal.floorA || CONFIG.COLORS.floorA) : (pal.floorB || CONFIG.COLORS.floorB);
        SpriteRenderer.drawIsoDiamond(ctx, p.x, p.y, 1, 1, fill, CONFIG.COLORS.floorGridLine, 0.8);
      }
    }

    const mat = gridToWorld(CONFIG.ENTRANCE_TILE.gx, CONFIG.ENTRANCE_TILE.gy);
    SpriteRenderer.drawIsoDiamond(ctx, mat.x, mat.y, 1, 1, 'rgba(0, 240, 255, 0.14)', 'rgba(0, 240, 255, 0.55)', 1.5);

    for (const item of this.app.state.placedItems) {
      if (item.isFloor) {
        SpriteRenderer.drawFurniture(ctx, item, state);
      }
    }

    // Draw sick puddles / messes on floor (tappable to clean)
    for (const mess of this.app.crowd.messes) {
      const mp = gridToWorld(mess.gx, mess.gy);
      ctx.save();
      ctx.fillStyle = 'rgba(132, 204, 22, 0.62)';
      ctx.beginPath(); ctx.ellipse(mp.x, mp.y, 14, 7.5, 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(190, 242, 100, 0.75)';
      ctx.beginPath(); ctx.ellipse(mp.x - 4, mp.y - 1.5, 5, 2.6, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(mp.x + 6, mp.y + 2, 4, 2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.9)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(mp.x, mp.y, 14, 7.5, 0.1, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  _renderHighlights(ctx) {
    const build = this.app.build;

    if (build.mode === 'PLACE' && build.ghostItem) {
      const g = build.ghostItem;
      const valid = build.isValidPlacement(g);
      const p = gridToWorld(g.gx, g.gy);
      SpriteRenderer.drawIsoDiamond(
        ctx,
        p.x,
        p.y,
        g.w,
        g.h,
        valid ? 'rgba(57, 255, 20, 0.25)' : 'rgba(255, 51, 85, 0.3)',
        valid ? '#39ff14' : '#ff3355',
        2.5
      );
      return;
    }

    if (build.mode === 'EDIT' && build.selectedUid) {
      const item = this.app.state.placedItems.find((i) => i.uid === build.selectedUid);
      if (item) {
        const p = gridToWorld(item.gx, item.gy);
        SpriteRenderer.drawIsoDiamond(ctx, p.x, p.y, item.w, item.h, 'rgba(0, 240, 255, 0.2)', '#00f0ff', 2.5);
      }
    }

    if (this.hoverTile && !this.isPaused && !this.app.inMainMenu) {
      const p = gridToWorld(this.hoverTile.tx, this.hoverTile.ty);
      SpriteRenderer.drawIsoDiamond(ctx, p.x, p.y, 1, 1, 'rgba(0, 240, 255, 0.08)', 'rgba(0, 240, 255, 0.45)', 1.5);
    }
  }

  _renderEntities(ctx, state) {
    const drawList = [];

    for (const item of this.app.state.placedItems) {
      if (item.isFloor) continue;
      if (this.app.build.ghostItem && this.app.build.ghostItem.movingUid === item.uid) continue;
      drawList.push({
        depth: item.gx + item.gy + (item.w + item.h - 2) * 0.5,
        kind: 'furniture',
        ref: item,
      });
    }

    if (this.app.crowd.owner) {
      drawList.push({
        depth: this.app.crowd.owner.gx + this.app.crowd.owner.gy + 0.3,
        kind: 'character',
        ref: this.app.crowd.owner,
      });
    }

    for (const p of this.app.crowd.patrons) {
      drawList.push({
        depth: p.gx + p.gy + (p.depthOffset || 0.25),
        kind: 'character',
        ref: p,
      });
    }

    for (const s of this.app.crowd.staff) {
      drawList.push({
        depth: s.gx + s.gy + (s.depthOffset || 0.2),
        kind: 'character',
        ref: s,
      });
    }

    drawList.sort((a, b) => a.depth - b.depth);

    for (const entry of drawList) {
      if (entry.kind === 'furniture') {
        SpriteRenderer.drawFurniture(ctx, entry.ref, state);
      } else {
        SpriteRenderer.drawCharacter(ctx, entry.ref, state);
      }
    }

    if (this.app.build.mode === 'PLACE' && this.app.build.ghostItem) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      SpriteRenderer.drawFurniture(ctx, this.app.build.ghostItem, state);
      ctx.restore();
    }
  }
}
