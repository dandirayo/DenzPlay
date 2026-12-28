import { CONFIG, getActiveTierBounds } from './config.js';
import { SpriteRenderer, gridToWorld } from './assets.js';

export class GameEngine {
  constructor(canvas, app) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.app = app;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    const initialY = -((CONFIG.GRID_SIZE * CONFIG.TILE_H) / 2) + 20;
    this.currentZoom = CONFIG.CAMERA.defaultZoom;
    this.targetZoom = CONFIG.CAMERA.defaultZoom;
    this.currentCamX = 0;
    this.targetCamX = 0;
    this.currentCamY = initialY;
    this.targetCamY = initialY;

    this.camera = {
      x: this.currentCamX,
      y: this.currentCamY,
      zoom: this.currentZoom,
    };
    this._initializedCamera = false;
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
    this.pinchWorldAnchor = null;

    this.venueBackdrops = new Map();
    this._floorCache = { key: null, canvas: null, ox: 0, oy: 0 };
    this._bgGradCache = { key: null, grad: null };
    this.cameraPreset = 'GAMEPLAY'; // OVERVIEW | GAMEPLAY | CLOSE_UP | FOLLOW_OWNER | CINEMATIC
    this.cinematicTimer = 0;
    this.lastDt = 0.016;
    this.expandPreviewTier = null; // Set to 2 or 3 only while Expand Club preview is open
    this.expandFlashTimer = 0;

    this._handleResize();
    this.fitCameraToViewport(true);
    this._initializedCamera = true;
    this._bindInputs();
  }

  _handleResize() {
    const nextW = window.innerWidth;
    const nextH = window.innerHeight;
    const nextDpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const targetCanvasW = Math.floor(nextW * nextDpr);
    const targetCanvasH = Math.floor(nextH * nextDpr);

    // Avoid redundant canvas reallocation if viewport dimensions & DPR did not change
    if (
      this.canvas.width === targetCanvasW &&
      this.canvas.height === targetCanvasH &&
      this.width === nextW &&
      this.height === nextH &&
      this.dpr === nextDpr
    ) {
      return;
    }

    this.width = nextW;
    this.height = nextH;
    this.dpr = nextDpr;
    this.canvas.width = targetCanvasW;
    this.canvas.height = targetCanvasH;
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this._bgGradCache.key = null;

    this.fitCameraToViewport(false);
    this._clampTargetCamera();
  }

  _getBackdropBounds() {
    const venue = this.app.venues ? this.app.venues.getActiveVenue() : null;
    const wb = (venue && venue.worldBackdrop) || { worldW: 2150, anchorU: 0.5, anchorV: 0.56 };
    const entry = venue ? this.venueBackdrops.get(venue.id) : null;
    const aspect =
      entry && entry.ready && entry.img.naturalWidth > 0
        ? entry.img.naturalHeight / entry.img.naturalWidth
        : 756 / 1344;
    const dw = wb.worldW;
    const dh = dw * aspect;
    const clubCenter = gridToWorld(CONFIG.GRID_SIZE / 2, CONFIG.GRID_SIZE / 2);
    const left = clubCenter.x - dw * wb.anchorU;
    const top = clubCenter.y - dh * wb.anchorV;
    return { left, right: left + dw, top, bottom: top + dh, dw, dh };
  }

  _computeActiveBoundingBox() {
    const b = getActiveTierBounds(this.app?.state?.clubTier || 1);
    const cTop = gridToWorld(b.minX, b.minY);
    const cRight = gridToWorld(b.maxX + 1, b.minY);
    const cBot = gridToWorld(b.maxX + 1, b.maxY + 1);
    const cLeft = gridToWorld(b.minX, b.maxY + 1);
    const minWorldX = cLeft.x - CONFIG.TILE_W * 1.1; // includes entrance red carpet & bollards
    const maxWorldX = cRight.x + CONFIG.TILE_W * 0.65;
    const minWorldY = cTop.y - CONFIG.WALL_HEIGHT - 28;
    const maxWorldY = cBot.y + 34;
    return {
      minX: minWorldX,
      maxX: maxWorldX,
      minY: minWorldY,
      maxY: maxWorldY,
      width: maxWorldX - minWorldX,
      height: maxWorldY - minWorldY,
      centerX: (minWorldX + maxWorldX) / 2,
      centerY: (minWorldY + maxWorldY) / 2,
    };
  }

  _computeFitZoom() {
    const hudTopEl = document.getElementById('hud-top');
    const hudBotEl = document.getElementById('hud-bottom');
    const topH = hudTopEl ? hudTopEl.getBoundingClientRect().height : 60;
    const botH = hudBotEl ? hudBotEl.getBoundingClientRect().height : 72;

    const availW = Math.max(260, this.width - 28);
    const availH = Math.max(220, this.height - topH - botH - 24);
    const box = this._computeActiveBoundingBox();

    return Math.min(availW / box.width, availH / box.height);
  }

  getMinZoom() {
    const bounds = this._getBackdropBounds();
    const coverW = this.width / bounds.dw;
    const coverH = this.height / bounds.dh;
    const fitZ = this._computeFitZoom();
    const dynamicMin =
      this.width >= this.height
        ? Math.max(0.38, coverW, coverH)
        : Math.max(fitZ, Math.min(0.62, coverH * 0.72));
    return Math.max(0.36, Math.min(CONFIG.CAMERA.maxZoom - 0.15, dynamicMin));
  }

  _syncCameraObject() {
    this.camera.x = this.currentCamX;
    this.camera.y = this.currentCamY;
    this.camera.zoom = this.currentZoom;
  }

  fitCameraToViewport(force = false) {
    if (!force && this.userZoomed) return;
    const hudTopEl = document.getElementById('hud-top');
    const hudBotEl = document.getElementById('hud-bottom');
    const topH = hudTopEl ? hudTopEl.getBoundingClientRect().height : 60;
    const botH = hudBotEl ? hudBotEl.getBoundingClientRect().height : 72;

    const targetZoom = this._computeFitZoom();
    const minZ = this.getMinZoom();
    const maxZ = this.width >= 1024 ? 1.45 : 1.32;
    const nextZoom = Math.max(minZ, Math.min(maxZ, targetZoom));

    // Vertically center the ACTIVE tier lounge inside the safe space between #hud-top and #hud-bottom
    const safeCenterOffset = (topH - botH) / 2;
    const box = this._computeActiveBoundingBox();
    const nextX = -box.centerX;
    const nextY = -box.centerY + safeCenterOffset / nextZoom;

    this.targetZoom = nextZoom;
    this.targetCamX = nextX;
    this.targetCamY = nextY;
    this._clampTargetCamera();

    if (!this._initializedCamera) {
      this.currentZoom = this.targetZoom;
      this.currentCamX = this.targetCamX;
      this.currentCamY = this.targetCamY;
      this._syncCameraObject();
    }

    if (force) {
      this.userZoomed = false;
    }
  }

  setCameraPreset(preset) {
    const valid = ['OVERVIEW', 'GAMEPLAY', 'CLOSE_UP', 'FOLLOW_OWNER', 'CINEMATIC'];
    if (!valid.includes(preset)) return false;
    this.cameraPreset = preset;
    this.cinematicTimer = 0;

    const hudTop = document.getElementById('hud-top');
    const hudBot = document.getElementById('hud-bottom');
    if (hudTop) hudTop.classList.toggle('cinematic-hidden', preset === 'CINEMATIC');
    if (hudBot) hudBot.classList.toggle('cinematic-hidden', preset === 'CINEMATIC');

    if (preset === 'OVERVIEW') {
      this.targetZoom = Math.max(this.getMinZoom(), this._computeFitZoom() * 0.88);
      this.fitCameraToViewport(true);
    } else if (preset === 'GAMEPLAY') {
      this.fitCameraToViewport(true);
    } else if (preset === 'CLOSE_UP') {
      const tier = CONFIG.CLUB_TIERS[this.app.state?.clubTier || 1] || CONFIG.CLUB_TIERS[1];
      const cx = (tier.minX + tier.maxX + 1) * 0.5;
      const cy = (tier.minY + tier.maxY + 1) * 0.5;
      const w = gridToWorld(cx, cy);
      this.targetZoom = Math.min(CONFIG.CAMERA.maxZoom, 1.38);
      this.targetCamX = -w.x;
      this.targetCamY = -w.y;
      this.userZoomed = true;
    } else if (preset === 'FOLLOW_OWNER' && this.app.crowd?.owner) {
      const o = this.app.crowd.owner;
      const w = gridToWorld(o.gx, o.gy);
      this.targetZoom = Math.min(CONFIG.CAMERA.maxZoom, 1.28);
      this.targetCamX = -w.x;
      this.targetCamY = -w.y;
      this.userZoomed = true;
    } else if (preset === 'CINEMATIC') {
      this.targetZoom = Math.min(CONFIG.CAMERA.maxZoom, 1.25);
      this.userZoomed = true;
    }
    this._clampTargetCamera();
    return true;
  }

  exitCinematicIfActive() {
    if (this.cameraPreset === 'CINEMATIC') {
      this.setCameraPreset('GAMEPLAY');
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

  zoomBy(delta, anchorX = this.width / 2, anchorY = this.height / 2) {
    this.userZoomed = true;
    const minZ = this.getMinZoom();
    const prevZoom = this.targetZoom;
    const nextZoom = Math.max(minZ, Math.min(CONFIG.CAMERA.maxZoom, prevZoom + delta));
    if (Math.abs(nextZoom - prevZoom) < 1e-5) return;

    // Keep the focal point (screen center or cursor/midpoint) stationary in world space
    const worldX = (anchorX - this.width / 2) / prevZoom - this.targetCamX;
    const worldY = (anchorY - this.height / 2) / prevZoom - this.targetCamY;
    this.targetZoom = nextZoom;
    this.targetCamX = (anchorX - this.width / 2) / nextZoom - worldX;
    this.targetCamY = (anchorY - this.height / 2) / nextZoom - worldY;
    this._clampTargetCamera();
  }

  _clampTargetCamera() {
    const minZ = this.getMinZoom();
    this.targetZoom = Math.max(minZ, Math.min(CONFIG.CAMERA.maxZoom, this.targetZoom));

    const z = this.targetZoom;
    const pad = CONFIG.CAMERA.panPadding;
    const bounds = this._getBackdropBounds();
    const halfViewW = (this.width / 2) / z;
    const halfViewH = (this.height / 2) / z;

    let minX = -pad;
    let maxX = pad;
    if (bounds.dw * z >= this.width) {
      const bMinX = -(bounds.right - halfViewW);
      const bMaxX = -(bounds.left + halfViewW);
      minX = Math.max(minX, Math.min(bMinX, bMaxX));
      maxX = Math.min(maxX, Math.max(bMinX, bMaxX));
    }
    if (minX > maxX) {
      const midX = -(bounds.left + bounds.right) / 2;
      this.targetCamX = midX;
    } else {
      this.targetCamX = Math.max(minX, Math.min(maxX, this.targetCamX));
    }

    let minY = -460;
    let maxY = 200;
    if (bounds.dh * z >= this.height) {
      const bMinY = -(bounds.bottom - halfViewH);
      const bMaxY = -(bounds.top + halfViewH);
      minY = Math.max(minY, Math.min(bMinY, bMaxY));
      maxY = Math.min(maxY, Math.max(bMinY, bMaxY));
    }
    if (minY > maxY) {
      const midY = -(bounds.top + bounds.bottom) / 2;
      this.targetCamY = midY;
    } else {
      this.targetCamY = Math.max(minY, Math.min(maxY, this.targetCamY));
    }
  }

  _clampCamera() {
    this._clampTargetCamera();
  }

  _updateCameraLerp(dt) {
    const factor = 1 - Math.exp(-12 * dt);
    const dz = this.targetZoom - this.currentZoom;
    const dx = this.targetCamX - this.currentCamX;
    const dy = this.targetCamY - this.currentCamY;

    this.currentZoom = Math.abs(dz) < 1e-4 ? this.targetZoom : this.currentZoom + dz * factor;
    this.currentCamX = Math.abs(dx) < 1e-3 ? this.targetCamX : this.currentCamX + dx * factor;
    this.currentCamY = Math.abs(dy) < 1e-3 ? this.targetCamY : this.currentCamY + dy * factor;
    this._syncCameraObject();
  }

  _bindInputs() {
    window.addEventListener('resize', () => this._handleResize());
    window.addEventListener('orientationchange', () => {
      setTimeout(() => {
        this._handleResize();
        this.fitCameraToViewport(true);
      }, 140);
    });

    // Block native browser pinch-zoom on the game canvas
    const preventPinchDefault = (e) => {
      if (e.touches && e.touches.length >= 2) {
        e.preventDefault();
      }
    };
    this.canvas.addEventListener('touchstart', preventPinchDefault, { passive: false });
    this.canvas.addEventListener('touchmove', preventPinchDefault, { passive: false });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.isPaused || this.app.inMainMenu) return;
      if (e.pointerType === 'touch') e.preventDefault();
      this.canvas.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.pointers.size === 1) {
        this.isDragging = false;
        this.hadMultiTouch = false;
        this.dragStart = { x: e.clientX, y: e.clientY };
        this.camStart = { x: this.targetCamX, y: this.targetCamY };
        this.pinchStartDist = null;
        this.pinchWorldAnchor = null;

        const build = this.app.build;
        if (build.isContinuousFloorMode() && build.tileTool !== 'PAN') {
          const g = this.screenToGrid(e.clientX, e.clientY);
          build.isPainting = true;
          build.rectStart = { tx: g.tx, ty: g.ty };
        }
      } else if (this.pointers.size === 2) {
        const pts = [...this.pointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        this.pinchStartDist = Math.max(12, dist);
        this.pinchStartZoom = this.targetZoom;
        this.pinchWorldAnchor = {
          x: (midX - this.width / 2) / this.targetZoom - this.targetCamX,
          y: (midY - this.height / 2) / this.targetZoom - this.targetCamY,
        };
        this.isDragging = true;
        this.hadMultiTouch = true;
        this.app.build.isPainting = false;
        this.app.build.rectStart = null;
        this.app.build.rectPreview = [];
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.isPaused || this.app.inMainMenu) return;
      if (this.pointers.has(e.pointerId)) {
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (this.pointers.size === 2 && this.pinchStartDist && this.pinchWorldAnchor) {
        if (e.pointerType === 'touch') e.preventDefault();
        const pts = [...this.pointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const factor = dist / this.pinchStartDist;
        const minZ = this.getMinZoom();
        const nextZoom = Math.max(minZ, Math.min(CONFIG.CAMERA.maxZoom, this.pinchStartZoom * factor));

        this.userZoomed = true;
        this.targetZoom = nextZoom;
        // Anchor zoom & simultaneous 2-finger pan directly to the pinch midpoint
        this.targetCamX = (midX - this.width / 2) / nextZoom - this.pinchWorldAnchor.x;
        this.targetCamY = (midY - this.height / 2) / nextZoom - this.pinchWorldAnchor.y;
        this._clampTargetCamera();
        return;
      }

      if (this.pointers.size === 1 && this.pointers.has(e.pointerId)) {
        const dx = e.clientX - this.dragStart.x;
        const dy = e.clientY - this.dragStart.y;
        const build = this.app.build;

        // Multi-tile brush / area drag in floor-tile placement mode
        if (build.isContinuousFloorMode() && build.tileTool !== 'PAN' && build.isPainting) {
          if (Math.hypot(dx, dy) > 6) {
            this.isDragging = true;
            const g = this.screenToGrid(e.clientX, e.clientY);
            if (build.tileTool === 'RECT' && build.rectStart) {
              build.setRectPreview(build.rectStart.tx, build.rectStart.ty, g.tx, g.ty);
            } else if (build.tileTool === 'PAINT') {
              if (build.rectStart) {
                build.addTileToQueue(build.rectStart.tx, build.rectStart.ty);
                build.rectStart = null;
              }
              build.addTileToQueue(g.tx, g.ty);
            }
          }
        } else {
          if (Math.hypot(dx, dy) > 8) {
            this.isDragging = true;
          }
          if (this.isDragging) {
            this.targetCamX = this.camStart.x + dx / this.targetZoom;
            this.targetCamY = this.camStart.y + dy / this.targetZoom;
            this._clampTargetCamera();
          }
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

      // Smooth 2-finger -> 1-finger transition: immediately re-anchor to the remaining finger
      if (this.pointers.size === 1) {
        const rem = [...this.pointers.values()][0];
        this.dragStart = { x: rem.x, y: rem.y };
        this.camStart = { x: this.targetCamX, y: this.targetCamY };
        this.pinchStartDist = null;
        this.pinchWorldAnchor = null;
      } else if (this.pointers.size < 2) {
        this.pinchStartDist = null;
        this.pinchWorldAnchor = null;
      }

      if (!isCancel && wasSingle && !moved && !this.isPaused && !this.app.inMainMenu) {
        const g = this.screenToGrid(e.clientX, e.clientY);
        this.app.gameplay.handleTap(g.tx, g.ty, g.gx, g.gy, e.clientX, e.clientY);
      }
      if (this.pointers.size === 0) {
        const build = this.app.build;
        if (build.isPainting && moved && build.tileTool === 'RECT') {
          if (!isCancel && !this.hadMultiTouch) {
            build.commitRectPreview();
          } else {
            build.rectPreview = [];
          }
        }
        build.isPainting = false;
        build.rectStart = null;
        this.isDragging = false;
        this.hadMultiTouch = false;
      }
    };

    this.canvas.addEventListener('pointerup', onPointerUp);
    this.canvas.addEventListener('pointercancel', onPointerUp);

    this.canvas.addEventListener('wheel', (e) => {
      if (this.isPaused || this.app.inMainMenu) return;
      e.preventDefault();
      this.zoomBy(e.deltaY > 0 ? -0.09 : 0.09, e.clientX, e.clientY);
    }, { passive: false });
  }

  start() {
    this.lastFrame = performance.now();
    const loop = (now) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;

      this._updateCameraLerp(rawDt);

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
    const vis = this.app.lighting ? this.app.lighting.getSettings() : {};
    const allowedSpeechUids = this.app.crowd?.conversations
      ? this.app.crowd.conversations.getAllowedSpeechUids(this.app.crowd.patrons, 3)
      : null;

    // Follow-owner or Cinematic smooth camera tracking
    if (this.cameraPreset === 'FOLLOW_OWNER' && this.app.crowd?.owner) {
      const w = gridToWorld(this.app.crowd.owner.gx, this.app.crowd.owner.gy);
      this.targetCamX = -w.x;
      this.targetCamY = -w.y;
    } else if (this.cameraPreset === 'CINEMATIC') {
      this.cinematicTimer += this.lastDt || 0.016;
      const focusIdx = Math.floor(this.cinematicTimer / 5.5) % 3;
      let fx = 3;
      let fy = 4;
      const djBooth = this.app.build?.getDjBooth?.();
      if (focusIdx === 0 && djBooth) {
        fx = djBooth.gx + 1;
        fy = djBooth.gy + 0.5;
      } else if (focusIdx === 1 && this.app.crowd?.patrons?.length) {
        const p = this.app.crowd.patrons[0];
        fx = p.gx;
        fy = p.gy;
      } else if (this.app.crowd?.owner) {
        fx = this.app.crowd.owner.gx;
        fy = this.app.crowd.owner.gy;
      }
      const w = gridToWorld(fx, fy);
      this.targetCamX = -w.x + Math.sin(this.time * 0.35) * 28;
      this.targetCamY = -w.y + Math.cos(this.time * 0.3) * 16;
    }

    const renderState = {
      time: this.time,
      dt: this.lastDt || 0.016,
      bpm: genreObj.bpm || 124,
      cameraZoom: this.camera.zoom,
      beatIntensity: vis.reducedMotion ? 0 : this.app.audio.beatIntensity,
      genreColor: genreObj.color,
      venuePalette: pal,
      venueId: venue ? venue.id : 'peron_senja',
      hypeDropActive: this.app.gameplay.isHypeDropActive(),
      isRaveRush: this.app.events.isActive('rave_rush') || this.app.events.isViralActive(),
      clubTier: this.app.state?.clubTier || 3,
      djBooth: this.app.build?.getDjBooth?.() || null,
      activeDjColor: this.app.dj?.getActiveDj?.()?.color || null,
      placedItems: this.app.state?.placedItems || [],
      allowedSpeechUids,
      selectedPatronUid: this.app.selectedPatronUid || null,
      reducedMotion: Boolean(vis.reducedMotion),
      reducedLighting: Boolean(vis.reducedLighting),
    };

    // Background gradient (cached per venue & viewport height)
    const bgKey = `${renderState.venueId}:${this.height}`;
    if (this._bgGradCache.key !== bgKey) {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
      bgGrad.addColorStop(0, pal.bgTop || CONFIG.COLORS.bgTop);
      bgGrad.addColorStop(1, pal.bgBottom || CONFIG.COLORS.bgBottom);
      this._bgGradCache = { key: bgKey, grad: bgGrad };
    }
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = this._bgGradCache.grad;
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
    this._renderExpandPreview(ctx, renderState);
    this._renderHighlights(ctx, renderState);
    this._renderEntities(ctx, renderState);
    this.app.particles.renderSpotlights(ctx, renderState);
    if (!vis.disableParticles) {
      this.app.particles.render(ctx);
    }

    ctx.restore();

    // v1.5.0 Layered Lighting & Atmosphere Overlay (8 presets, haze, disco reflections)
    if (this.app.lighting) {
      this.app.lighting.renderAtmosphereOverlay(ctx, this.width, this.height, renderState);
    }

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
      entry = { img, ready: false, bakedCanvas: null };
      img.onload = () => {
        entry.ready = true;
        // Pre-bake image + edge fade gradients once to avoid 4 gradient allocations every frame
        if (typeof document !== 'undefined' && img.naturalWidth > 0) {
          const bw = img.naturalWidth;
          const bh = img.naturalHeight;
          const off = document.createElement('canvas');
          off.width = bw;
          off.height = bh;
          const octx = off.getContext('2d');
          if (octx) {
            octx.drawImage(img, 0, 0, bw, bh);
            const wb = venue.worldBackdrop || { worldW: 2150 };
            const edge = Math.round((70 / wb.worldW) * bw);
            const fadeColor = pal.bgBottom || CONFIG.COLORS.bgBottom || '#05030a';

            const topFade = octx.createLinearGradient(0, 0, 0, edge);
            topFade.addColorStop(0, fadeColor);
            topFade.addColorStop(1, 'rgba(5, 3, 10, 0)');
            octx.fillStyle = topFade;
            octx.fillRect(0, 0, bw, edge);

            const botFade = octx.createLinearGradient(0, bh - edge, 0, bh);
            botFade.addColorStop(0, 'rgba(5, 3, 10, 0)');
            botFade.addColorStop(1, fadeColor);
            octx.fillStyle = botFade;
            octx.fillRect(0, bh - edge, bw, edge);

            const leftFade = octx.createLinearGradient(0, 0, edge, 0);
            leftFade.addColorStop(0, fadeColor);
            leftFade.addColorStop(1, 'rgba(5, 3, 10, 0)');
            octx.fillStyle = leftFade;
            octx.fillRect(0, 0, edge, bh);

            const rightFade = octx.createLinearGradient(bw - edge, 0, bw, 0);
            rightFade.addColorStop(0, 'rgba(5, 3, 10, 0)');
            rightFade.addColorStop(1, fadeColor);
            octx.fillStyle = rightFade;
            octx.fillRect(bw - edge, 0, edge, bh);

            entry.bakedCanvas = off;
          }
        }
      };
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

    ctx.drawImage(entry.bakedCanvas || img, dx, dy, dw, dh);
  }

  _renderClubExterior(ctx, state) {
    const b = getActiveTierBounds(state.clubTier || 1);
    const venueId = state.venueId || 'peron_senja';
    const pal = state.venuePalette || CONFIG.COLORS;
    const accent = pal.accent || state.genreColor || '#28E9F5';
    const beat = state.beatIntensity || 0;
    const time = state.time || 0;

    // 3D club foundation tightly framing ONLY the active tier (6x6, 8x8, or 14x14)
    const topP = gridToWorld(b.minX, b.minY);
    const rightP = gridToWorld(b.maxX + 1, b.minY);
    const botP = gridToWorld(b.maxX + 1, b.maxY + 1);
    const leftP = gridToWorld(b.minX, b.maxY + 1);
    const slabH = 14;

    ctx.save();

    // Soft ambient contact shadow beneath active lounge
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.moveTo(leftP.x - 10, leftP.y + slabH + 6);
    ctx.lineTo(botP.x, botP.y + slabH + 14);
    ctx.lineTo(rightP.x + 10, rightP.y + slabH + 6);
    ctx.lineTo(topP.x, topP.y + 6);
    ctx.closePath();
    ctx.fill();

    // Dermaga Kaca: subtle animated harbor ripple halo around active club pier
    if (venueId === 'dermaga_kaca') {
      const wOrig = gridToWorld(b.minX - 0.45, b.minY - 0.45);
      SpriteRenderer.drawIsoDiamond(
        ctx, wOrig.x, wOrig.y + slabH + 2, b.size + 0.9, b.size + 0.9,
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
    const b = getActiveTierBounds(state.clubTier || 1);
    const WH = CONFIG.WALL_HEIGHT;
    const topC = gridToWorld(b.minX, b.minY);
    const leftC = gridToWorld(b.minX, b.maxY + 1);
    const rightC = gridToWorld(b.maxX + 1, b.minY);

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
    for (let i = 2; i < b.size; i += 2) {
      const lp = gridToWorld(b.minX, b.minY + i);
      ctx.beginPath();
      ctx.moveTo(lp.x, lp.y - WH + 6);
      ctx.lineTo(lp.x, lp.y - 4);
      ctx.stroke();

      const rp = gridToWorld(b.minX + i, b.minY);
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

    // Wall of Fame / Famous Board plaque on active right-back wall (exact wallSlope alignment)
    const fCount = (this.app.state.famousBoard || []).length;
    const fbStart = Math.min(b.maxX - 1.5, b.minX + Math.max(1.2, b.size * 0.35));
    const fbEnd = Math.min(b.maxX + 0.6, fbStart + 2.8);
    const w1 = gridToWorld(fbStart, b.minY);
    const w2 = gridToWorld(fbEnd, b.minY);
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

  _getStaticFloorCanvas(venueId, pal, clubTier = 3) {
    const floorA = pal.floorA || CONFIG.COLORS.floorA;
    const floorB = pal.floorB || CONFIG.COLORS.floorB;
    const tierDef = CONFIG.CLUB_TIERS[clubTier] || CONFIG.CLUB_TIERS[3];
    const key = `${venueId}:${floorA}:${floorB}:t${tierDef.tier}`;
    if (this._floorCache.key === key && this._floorCache.canvas) {
      return this._floorCache;
    }
    if (typeof document === 'undefined') return null;

    const N = CONFIG.GRID_SIZE;
    const pad = 4;
    const w = N * CONFIG.TILE_W + pad * 2;
    const h = N * CONFIG.TILE_H + pad * 2;
    const ox = (N * CONFIG.TILE_W) / 2 + pad;
    const oy = pad;

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    if (!octx) return null;

    octx.translate(ox, oy);
    // Render ONLY active interior tiles (minX..maxX, minY..maxY): 36 for T1, 64 for T2, 196 for T3
    for (let gx = tierDef.minX; gx <= tierDef.maxX; gx++) {
      for (let gy = tierDef.minY; gy <= tierDef.maxY; gy++) {
        const p = gridToWorld(gx, gy);
        const fill = (gx + gy) % 2 === 0 ? floorA : floorB;
        SpriteRenderer.drawIsoDiamond(octx, p.x, p.y, 1, 1, fill, CONFIG.COLORS.floorGridLine, 0.85);
      }
    }
    const mat = gridToWorld(CONFIG.ENTRANCE_TILE.gx, CONFIG.ENTRANCE_TILE.gy);
    SpriteRenderer.drawIsoDiamond(octx, mat.x, mat.y, 1, 1, 'rgba(40, 233, 245, 0.14)', 'rgba(40, 233, 245, 0.55)', 1.5);

    this._floorCache = { key, canvas: off, ox, oy };
    return this._floorCache;
  }

  _renderExpandPreview(ctx, state) {
    const nextTier = this.expandPreviewTier;
    if (!nextTier) return;
    const curB = getActiveTierBounds(state.clubTier || 1);
    const nextB = getActiveTierBounds(nextTier);
    if (nextB.tier <= curB.tier) return;

    ctx.save();
    for (let gx = nextB.minX; gx <= nextB.maxX; gx++) {
      for (let gy = nextB.minY; gy <= nextB.maxY; gy++) {
        const inCur = gx >= curB.minX && gx <= curB.maxX && gy >= curB.minY && gy <= curB.maxY;
        if (inCur) continue; // Highlight ONLY the newly added tiles (+28 for T2, +132 for T3)
        const p = gridToWorld(gx, gy);
        SpriteRenderer.drawIsoDiamond(
          ctx,
          p.x,
          p.y,
          1,
          1,
          'rgba(40, 233, 245, 0.16)',
          'rgba(40, 233, 245, 0.55)',
          1.2
        );
      }
    }
    ctx.restore();
  }

  _renderFloor(ctx, state) {
    const N = CONFIG.GRID_SIZE;
    const pal = state.venuePalette || CONFIG.COLORS;
    const venueId = state.venueId || 'peron_senja';
    const clubTier = this.app.state?.clubTier || 3;
    const cachedFloor = this._getStaticFloorCanvas(venueId, pal, clubTier);
    if (cachedFloor && cachedFloor.canvas) {
      ctx.drawImage(cachedFloor.canvas, -cachedFloor.ox, -cachedFloor.oy);
    } else {
      for (let gx = 0; gx < N; gx++) {
        for (let gy = 0; gy < N; gy++) {
          const p = gridToWorld(gx, gy);
          const fill = (gx + gy) % 2 === 0 ? (pal.floorA || CONFIG.COLORS.floorA) : (pal.floorB || CONFIG.COLORS.floorB);
          SpriteRenderer.drawIsoDiamond(ctx, p.x, p.y, 1, 1, fill, CONFIG.COLORS.floorGridLine, 0.8);
        }
      }
      const mat = gridToWorld(CONFIG.ENTRANCE_TILE.gx, CONFIG.ENTRANCE_TILE.gy);
      SpriteRenderer.drawIsoDiamond(ctx, mat.x, mat.y, 1, 1, 'rgba(0, 240, 255, 0.14)', 'rgba(0, 240, 255, 0.55)', 1.5);
    }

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
      if (build.isContinuousFloorMode()) {
        const maxAff = Math.floor(this.app.state.cash / build.ghostItem.cost);
        const queuedKeys = new Set(build.tileQueue.map((t) => `${t.gx},${t.gy}`));
        const previewCells = [];

        let validIdx = 0;
        for (const t of build.tileQueue) {
          const valid = build.canPlaceFloorAt(t.gx, t.gy);
          const affordable = valid && validIdx < maxAff;
          if (valid) validIdx++;
          previewCells.push({ gx: t.gx, gy: t.gy, valid, affordable });
        }
        for (const r of build.rectPreview) {
          if (queuedKeys.has(`${r.gx},${r.gy}`)) continue;
          const affordable = r.valid && validIdx < maxAff;
          if (r.valid) validIdx++;
          previewCells.push({ gx: r.gx, gy: r.gy, valid: r.valid, affordable });
        }

        if (previewCells.length > 0) {
          for (const cell of previewCells) {
            const p = gridToWorld(cell.gx, cell.gy);
            const fill = !cell.valid
              ? 'rgba(255, 51, 85, 0.30)'
              : cell.affordable
                ? 'rgba(57, 255, 20, 0.30)'
                : 'rgba(255, 196, 46, 0.30)';
            const stroke = !cell.valid ? '#ff3355' : cell.affordable ? '#39ff14' : '#ffc42e';
            SpriteRenderer.drawIsoDiamond(ctx, p.x, p.y, 1, 1, fill, stroke, 2);
          }
          return;
        }
      }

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

    drawList.sort((a, b) => {
      if (Math.abs(a.depth - b.depth) > 0.001) return a.depth - b.depth;
      if (a.kind !== b.kind) return a.kind === 'furniture' ? -1 : 1;
      return String(a.ref?.uid || '').localeCompare(String(b.ref?.uid || ''));
    });

    for (const entry of drawList) {
      if (entry.kind === 'furniture') {
        SpriteRenderer.drawFurniture(ctx, entry.ref, state);
        if (entry.ref.id === 'dj_booth_basic' || entry.ref.isUniqueDjBooth) {
          this._renderLiveDjAtBooth(ctx, entry.ref, state);
        }
      } else {
        SpriteRenderer.drawCharacter(ctx, entry.ref, state);
      }
    }

    if (this.app.build.mode === 'PLACE' && this.app.build.ghostItem) {
      const hasMultiPreview =
        this.app.build.isContinuousFloorMode() &&
        (this.app.build.tileQueue.length > 0 || this.app.build.rectPreview.length > 0);
      if (!hasMultiPreview) {
        ctx.save();
        ctx.globalAlpha = 0.72;
        SpriteRenderer.drawFurniture(ctx, this.app.build.ghostItem, state);
        ctx.restore();
      }
    }
  }

  _renderLiveDjAtBooth(ctx, booth, state) {
    const t = state.time || 0;
    const beat = state.beatIntensity || 0;
    const activeDj = this.app.dj ? this.app.dj.getActiveDj() : null;
    const cx = booth.gx + booth.w * 0.5;
    const cy = booth.gy + booth.h * 0.5;
    const pos = gridToWorld(cx, cy);

    ctx.save();
    if (!activeDj) {
      // Gentle floating "HIRE DJ" prompt over empty auto-playlist booth
      const bob = Math.sin(t * 2.6) * 2.5;
      const py = pos.y - 54 + bob;
      ctx.fillStyle = 'rgba(15, 10, 34, 0.84)';
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.58)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(pos.x - 28, py - 10, 56, 18, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#00f0ff';
      ctx.font = '800 8.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HIRE DJ', pos.x, py + 2);
      ctx.restore();
      return;
    }

    const av = activeDj.avatar || {};
    const sig = activeDj.color || '#00f0ff';
    const headBob = Math.sin(t * 9.5) * (1.8 + beat * 2.2);
    const handL = Math.sin(t * 7.2) * 3.5;
    const handR = Math.cos(t * 7.2) * 3.5;
    const baseX = pos.x;
    const baseY = pos.y - 26;

    // Signature neon aura ring beneath DJ
    ctx.fillStyle = sig;
    ctx.globalAlpha = 0.16 + beat * 0.12;
    ctx.beginPath();
    ctx.ellipse(baseX, baseY + 12, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Torso / Jacket
    ctx.fillStyle = av.outfit || '#0284c7';
    ctx.beginPath();
    ctx.roundRect(baseX - 8, baseY - 6 + headBob * 0.35, 16, 17, 5);
    ctx.fill();
    ctx.strokeStyle = sig;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Animated DJ hands over turntables
    ctx.strokeStyle = av.skin || '#e8b99c';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(baseX - 7, baseY + 1);
    ctx.lineTo(baseX - 13, baseY + 9 + handL * 0.5);
    ctx.moveTo(baseX + 7, baseY + 1);
    ctx.lineTo(baseX + 13, baseY + 9 + handR * 0.5);
    ctx.stroke();

    // Head with beat-synced bob
    const headY = baseY - 13 + headBob;
    ctx.fillStyle = av.skin || '#e8b99c';
    ctx.beginPath();
    ctx.arc(baseX, headY, 6.8, 0, Math.PI * 2);
    ctx.fill();

    // Hair cap
    ctx.fillStyle = av.hair || '#1b141a';
    ctx.beginPath();
    ctx.arc(baseX, headY - 2, 7.1, Math.PI, Math.PI * 2);
    ctx.fill();

    // Glowing signature headphones / LED visor
    ctx.strokeStyle = sig;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(baseX, headY - 1, 7.8, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.fillStyle = sig;
    ctx.fillRect(baseX - 9, headY - 2, 2.5, 5);
    ctx.fillRect(baseX + 6.5, headY - 2, 2.5, 5);
    if (av.accessory === 'acc_shades') {
      ctx.fillStyle = sig;
      ctx.fillRect(baseX - 5, headY - 1, 10, 2.4);
    }

    // Mini equalizer bars + floating note above DJ
    const eqY = headY - 15;
    for (let b = 0; b < 5; b++) {
      const h = 3 + Math.abs(Math.sin(t * 8 + b * 1.3)) * (5 + beat * 4);
      ctx.fillStyle = b % 2 === 0 ? sig : '#ff2eb8';
      ctx.globalAlpha = 0.82;
      ctx.fillRect(baseX - 10 + b * 4.5, eqY - h, 2.8, h);
    }

    // Soft periodic musical note spawn
    if (Math.random() < 0.035 && this.app.particles) {
      this.app.particles.spawnBeatNote(cx, cy, sig);
    }

    ctx.restore();
  }
}
