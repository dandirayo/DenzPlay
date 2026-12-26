import { gamesData } from './games-data.js';

const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

// ======================================================
// 1. WEB AUDIO API MICRO-SFX (Muted by default)
// ======================================================
let sfxEnabled = false;
let audioCtx = null;

function ensureAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx?.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

function playTone(freq, duration = 0.08, type = 'triangle', gainVal = 0.05) {
  if (!sfxEnabled) return;
  ensureAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(gainVal, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

function playPortalChime() {
  if (!sfxEnabled) return;
  [330, 440, 659, 880].forEach((f, idx) => {
    setTimeout(() => playTone(f, 0.16, 'sine', 0.06), idx * 70);
  });
}

function playEasterFanfare() {
  if (!sfxEnabled) return;
  [523, 659, 784, 1046, 1318].forEach((f, idx) => {
    setTimeout(() => playTone(f, 0.14, 'square', 0.045), idx * 65);
  });
}

// ======================================================
// 2. AMBIENT PARTICLES CANVAS (60fps, reduced-motion safe)
// ======================================================
function initAmbientParticles() {
  const canvas = document.getElementById('ambient-canvas');
  if (!canvas || reducedMotion) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const colors = ['#FF2E93', '#00F0FF', '#FFA62B'];
  let w = 0;
  let h = 0;
  const particles = Array.from({ length: 38 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.2 + Math.random() * 2.2,
    vy: -0.00025 - Math.random() * 0.00045,
    vx: (Math.random() - 0.5) * 0.00025,
    color: colors[Math.floor(Math.random() * colors.length)],
    alpha: 0.22 + Math.random() * 0.45,
  }));

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  function tick() {
    ctx.clearRect(0, 0, w, h);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -0.02) {
        p.y = 1.02;
        p.x = Math.random();
      }
      if (p.x < -0.02) p.x = 1.02;
      if (p.x > 1.02) p.x = -0.02;
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

// ======================================================
// 3. HERO PORTAL INTERACTION & MOUSE PARALLAX
// ======================================================
function initPortal() {
  const hero = document.getElementById('home');
  const stage = document.getElementById('portal-stage');
  const doorsBtn = document.getElementById('portal-doors');

  if (hero && stage && !reducedMotion) {
    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 14;
      const ny = (e.clientY / window.innerHeight - 0.5) * 10;
      stage.style.setProperty('--px', `${nx.toFixed(1)}px`);
      stage.style.setProperty('--py', `${ny.toFixed(1)}px`);
    });
  }

  doorsBtn?.addEventListener('mouseenter', () => playTone(520, 0.06, 'sine', 0.035));

  doorsBtn?.addEventListener('click', () => {
    playPortalChime();
    hero?.classList.add('is-entering');
    const delay = reducedMotion ? 50 : 620;
    setTimeout(() => {
      document.getElementById('arcade-floor')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      setTimeout(() => hero?.classList.remove('is-entering'), 500);
    }, delay);
  });
}

// ======================================================
// 4. GAMES SHOWCASE & INTERACTIVE CAROUSEL
// ======================================================
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderGames() {
  const featuredSlot = document.getElementById('featured-game-slot');
  const upcomingSlot = document.getElementById('upcoming-games-slot');
  const f = gamesData.featured;

  if (featuredSlot && f) {
    let slideIdx = 0;
    featuredSlot.innerHTML = `
      <article class="featured-card">
        <div class="carousel">
          <img id="carousel-img" src="${escapeHtml(f.screenshots[0].src)}" alt="${escapeHtml(f.screenshots[0].label)}" />
          <div class="carousel-overlay">
            <div>
              <div id="carousel-label" class="carousel-label">${escapeHtml(f.screenshots[0].label)}</div>
              <p id="carousel-caption" class="carousel-caption">${escapeHtml(f.screenshots[0].caption)}</p>
            </div>
            <div class="carousel-nav">
              <button type="button" id="carousel-prev" class="carousel-btn" aria-label="Previous screenshot">‹</button>
              <button type="button" id="carousel-next" class="carousel-btn" aria-label="Next screenshot">›</button>
            </div>
          </div>
        </div>

        <div>
          <div class="featured-meta">
            <span class="badge-available"><span class="badge-dot" aria-hidden="true"></span>${escapeHtml(f.status)}</span>
            <span class="version-pill">${escapeHtml(f.version)} · ${escapeHtml(f.engine)}</span>
          </div>
          <h3 class="featured-title">${escapeHtml(f.title)}</h3>
          <p class="featured-subtitle">${escapeHtml(f.subtitle)}</p>
          <p class="featured-pitch">${escapeHtml(f.pitch)}</p>
          <div class="tag-row">
            ${f.genres.map((g) => `<span class="tag-chip">${escapeHtml(g)}</span>`).join('')}
          </div>
          <div class="featured-actions">
            <button type="button" class="btn btn-neon" data-play-featured>Play / Launch</button>
            <a href="${escapeHtml(f.playUrl)}" class="btn btn-cyan">Full Screen</a>
            <a href="${escapeHtml(f.githubUrl)}" target="_blank" rel="noreferrer" class="btn btn-ghost">View on GitHub</a>
          </div>
        </div>
      </article>
    `;

    const imgEl = document.getElementById('carousel-img');
    const lblEl = document.getElementById('carousel-label');
    const capEl = document.getElementById('carousel-caption');

    function showSlide(nextIdx) {
      slideIdx = (nextIdx + f.screenshots.length) % f.screenshots.length;
      const item = f.screenshots[slideIdx];
      if (imgEl) {
        imgEl.src = item.src;
        imgEl.alt = item.label;
      }
      if (lblEl) lblEl.textContent = item.label;
      if (capEl) capEl.textContent = item.caption;
      playTone(620, 0.05, 'triangle', 0.03);
    }

    document.getElementById('carousel-prev')?.addEventListener('click', () => showSlide(slideIdx - 1));
    document.getElementById('carousel-next')?.addEventListener('click', () => showSlide(slideIdx + 1));
  }

  if (upcomingSlot) {
    upcomingSlot.innerHTML = gamesData.upcoming
      .map(
        (u) => `
        <article class="cabinet-card">
          <div>
            <div class="cabinet-top">
              <span class="cabinet-code">${escapeHtml(u.code)}</span>
              <span class="badge-locked">${escapeHtml(u.status)}</span>
            </div>
            <h4 class="cabinet-title">${escapeHtml(u.title)}</h4>
            <p class="cabinet-genre">${escapeHtml(u.genre)}</p>
            <p class="cabinet-teaser">${escapeHtml(u.teaser)}</p>
          </div>
          <div class="cabinet-progress">
            <div class="progress-row">
              <span>Build Progress</span>
              <span>${u.progress}% · ${escapeHtml(u.eta)}</span>
            </div>
            <div class="progress-track" role="progressbar" aria-valuenow="${u.progress}" aria-valuemin="0" aria-valuemax="100">
              <div class="progress-fill" style="width: ${u.progress}%"></div>
            </div>
          </div>
        </article>
      `,
      )
      .join('');
  }
}

// ======================================================
// 5. INTERACTIVE ROADMAP
// ======================================================
function renderRoadmap() {
  const slot = document.getElementById('roadmap');
  if (!slot) return;
  let activeId = gamesData.roadmap[0]?.id ?? '';

  function draw() {
    slot.innerHTML = gamesData.roadmap
      .map((r) => {
        const expanded = r.id === activeId;
        const badgeCls = r.badge === 'LIVE' ? 'live' : r.badge === 'NEXT' ? 'next' : '';
        return `
          <button type="button" class="roadmap-item" data-roadmap-id="${escapeHtml(r.id)}" aria-expanded="${expanded}">
            <div class="roadmap-head">
              <span class="roadmap-phase">${escapeHtml(r.phase)}</span>
              <span class="roadmap-badge ${badgeCls}">${escapeHtml(r.badge)}</span>
            </div>
            <h3 class="roadmap-title">${escapeHtml(r.title)}</h3>
            ${
              expanded
                ? `<div class="roadmap-body">
                    <p style="margin:0">${escapeHtml(r.summary)}</p>
                    <ul>${r.items.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}</ul>
                  </div>`
                : ''
            }
          </button>
        `;
      })
      .join('');
  }

  slot.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-roadmap-id]') : null;
    if (!btn) return;
    activeId = btn.getAttribute('data-roadmap-id') || activeId;
    playTone(480, 0.05, 'triangle', 0.03);
    draw();
  });

  draw();
}

// ======================================================
// 6. LIVE GAME PLAYER MODAL (<dialog>)
// ======================================================
function initPlayerModal() {
  const dialog = document.getElementById('player-dialog');
  const frame = document.getElementById('player-frame');
  const titleEl = document.getElementById('player-title');
  const fullTabEl = document.getElementById('player-fulltab');
  const closeBtn = document.getElementById('player-close');

  function openFeatured() {
    const f = gamesData.featured;
    playTone(720, 0.09, 'sine', 0.05);
    if (!dialog || typeof dialog.showModal !== 'function') {
      window.location.href = f.playUrl;
      return;
    }
    if (titleEl) titleEl.textContent = `${f.title.toUpperCase()} · ${f.version}`;
    if (fullTabEl) fullTabEl.href = f.playUrl;
    if (frame) frame.src = f.playUrl;
    dialog.showModal();
  }

  function closeModal() {
    if (dialog?.open) dialog.close();
    if (frame) frame.src = 'about:blank';
  }

  closeBtn?.addEventListener('click', closeModal);
  dialog?.addEventListener('close', () => {
    if (frame) frame.src = 'about:blank';
  });
  dialog?.addEventListener('click', (e) => {
    if (e.target === dialog) closeModal();
  });

  document.addEventListener('click', (e) => {
    const trigger = e.target instanceof Element ? e.target.closest('[data-play-featured]') : null;
    if (!trigger) return;
    openFeatured();
  });
}

// ======================================================
// 7. EASTER EGG: KONAMI CODE + 5x LOGO CLICK
// ======================================================
function triggerEasterEgg() {
  playEasterFanfare();
  document.body.classList.toggle('retro-mode');
  const toast = document.getElementById('easter-toast');
  if (toast) {
    toast.textContent = document.body.classList.contains('retro-mode')
      ? 'ARCADE OVERDRIVE UNLOCKED!'
      : 'STANDARD NEON MODE RESTORED';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2800);
  }

  if (reducedMotion) return;
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = (canvas.width = window.innerWidth);
  const h = (canvas.height = window.innerHeight);
  const colors = ['#FF2E93', '#00F0FF', '#FFA62B', '#F8F9FA'];
  const pieces = Array.from({ length: 90 }, () => ({
    x: w / 2 + (Math.random() - 0.5) * 160,
    y: h * 0.25,
    vx: (Math.random() - 0.5) * 14,
    vy: -6 - Math.random() * 9,
    size: 5 + Math.random() * 6,
    rot: Math.random() * Math.PI,
    vrot: (Math.random() - 0.5) * 0.3,
    color: colors[Math.floor(Math.random() * colors.length)],
    life: 1,
  }));

  function step() {
    ctx.clearRect(0, 0, w, h);
    let alive = false;
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.35;
      p.rot += p.vrot;
      p.life -= 0.012;
      if (p.life <= 0) continue;
      alive = true;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    }
    if (alive) requestAnimationFrame(step);
    else ctx.clearRect(0, 0, w, h);
  }
  requestAnimationFrame(step);
}

function initEasterEggs() {
  // 5x Logo click
  const logoBtn = document.getElementById('logo-easter-btn');
  let clicks = 0;
  let resetTimer = null;
  logoBtn?.addEventListener('click', () => {
    clicks += 1;
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      clicks = 0;
    }, 1500);
    if (clicks >= 5) {
      clicks = 0;
      triggerEasterEgg();
    } else {
      document.getElementById('home')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  });

  // Konami Code: ↑ ↑ ↓ ↓ ← → ← → B A
  const seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let pos = 0;
  window.addEventListener('keydown', (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === seq[pos]) {
      pos += 1;
      if (pos === seq.length) {
        pos = 0;
        triggerEasterEgg();
      }
    } else {
      pos = key === seq[0] ? 1 : 0;
    }
  });
}

// ======================================================
// 8. SFX TOGGLE & BOOT
// ======================================================
function initSfxToggle() {
  const btn = document.getElementById('sfx-toggle');
  const icon = document.getElementById('sfx-icon');
  const label = btn?.querySelector('.sfx-label');
  btn?.addEventListener('click', () => {
    sfxEnabled = !sfxEnabled;
    btn.setAttribute('aria-pressed', String(sfxEnabled));
    if (icon) icon.textContent = sfxEnabled ? '🔊' : '🔇';
    if (label) label.textContent = sfxEnabled ? 'SFX On' : 'SFX Off';
    if (sfxEnabled) playTone(660, 0.08, 'sine', 0.05);
  });
}

initAmbientParticles();
initPortal();
renderGames();
renderRoadmap();
initPlayerModal();
initSfxToggle();
initEasterEggs();
