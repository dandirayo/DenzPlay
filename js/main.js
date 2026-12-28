import { gamesData } from './games-data.js';
import {
  DenzPlayAuth,
  DenzPlaySaveManager,
  DenzPlayNewsState,
  STORAGE_KEYS,
  launchMicroConfetti,
  formatRelativeTime,
} from '../shared/denzplay-bridge.js';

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

function showStatusToast(message, duration = 3000) {
  const toast = document.getElementById('easter-toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showStatusToast._t);
  showStatusToast._t = setTimeout(() => toast.classList.remove('show'), duration);
}

// ======================================================
// 2. AMBIENT PARTICLES CANVAS (60fps, pauses when tab hidden)
// ======================================================
function initAmbientParticles() {
  const canvas = document.getElementById('ambient-canvas');
  if (!canvas || reducedMotion) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isMobile = window.matchMedia('(max-width: 860px), (pointer: coarse)').matches;
  const particleCount = isMobile ? 10 : 24;
  const colors = ['#FF2E93', '#00F0FF', '#FFA62B'];
  let w = 0;
  let h = 0;
  let rafId = 0;
  const particles = Array.from({ length: particleCount }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.2 + Math.random() * 2.2,
    vy: -0.00025 - Math.random() * 0.00045,
    vx: (Math.random() - 0.5) * 0.00025,
    color: colors[Math.floor(Math.random() * colors.length)],
    alpha: 0.22 + Math.random() * 0.45,
  }));

  function resize(force = false) {
    const nextW = window.innerWidth;
    const nextH = window.innerHeight;
    // Skip tiny height-only updates caused by mobile browser address bar collapsing
    if (!force && nextW === w && Math.abs(nextH - h) < 120) return;
    w = canvas.width = nextW;
    h = canvas.height = nextH;
  }
  resize(true);
  window.addEventListener('resize', () => resize(false), { passive: true });

  function tick() {
    if (document.hidden) {
      rafId = 0;
      return;
    }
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
    rafId = requestAnimationFrame(tick);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !rafId) {
      rafId = requestAnimationFrame(tick);
    }
  });

  rafId = requestAnimationFrame(tick);
}

// ======================================================
// 3. SPA PAGE ROUTER WITH ANIMATED TRANSITIONS
// ======================================================
const VALID_PAGES = new Set(['home', 'games', 'news', 'about', 'profile']);
const PAGE_ALIASES = {
  'arcade-floor': 'games',
  'player-progress': 'profile',
  roadmap: 'about',
  contact: 'about',
};

let currentPage = 'home';
let isTransitioning = false;

const USE_CLEAN_PATHS = window.location.protocol === 'http:' || window.location.protocol === 'https:';

function pageToUrl(pageId) {
  if (!USE_CLEAN_PATHS) return `#${pageId}`;
  return pageId === 'home' ? '/' : `/${pageId}`;
}

function resolvePageFromLocation() {
  const pathSeg = (window.location.pathname || '/').replace(/^\/+|\/+$/g, '').toLowerCase();
  if (pathSeg === 'login' || pathSeg === 'register') return 'home';
  if (VALID_PAGES.has(pathSeg)) return pathSeg;
  if (PAGE_ALIASES[pathSeg]) return PAGE_ALIASES[pathSeg];
  return resolvePageFromHash(window.location.hash);
}

function resolvePageFromHash(rawHash) {
  const clean = String(rawHash || '').replace(/^#/, '').trim().toLowerCase();
  if (VALID_PAGES.has(clean)) return clean;
  if (PAGE_ALIASES[clean]) return PAGE_ALIASES[clean];
  return 'home';
}

function updateNavActiveState(pageId) {
  document.querySelectorAll('.nav-links a[data-nav-page]').forEach((link) => {
    const isAct = link.getAttribute('data-nav-page') === pageId;
    if (isAct) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function triggerSweepBar() {
  const bar = document.getElementById('page-transition-bar');
  if (!bar || reducedMotion) return;
  bar.classList.remove('is-running');
  void bar.offsetWidth;
  bar.classList.add('is-running');
}

function navigateToPage(targetId, { updateHash = true, skipAnim = false } = {}) {
  const nextId = VALID_PAGES.has(targetId) ? targetId : (PAGE_ALIASES[targetId] || 'home');
  const nextEl = document.querySelector(`.page-view[data-page="${nextId}"]`);
  if (!nextEl) return;

  if (nextId === 'profile') {
    renderPlayerProgressHub();
  }

  updateNavActiveState(nextId);

  if (updateHash) {
    const targetUrl = pageToUrl(nextId);
    const currentUrl = USE_CLEAN_PATHS ? window.location.pathname : window.location.hash;
    if (currentUrl !== targetUrl) {
      history.pushState({ page: nextId }, '', targetUrl);
    }
  }

  if (nextId === currentPage && nextEl.classList.contains('is-active')) {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    return;
  }

  const prevEl = document.querySelector(`.page-view[data-page="${currentPage}"]`);
  currentPage = nextId;

  const activateNext = () => {
    document.querySelectorAll('.page-view').forEach((el) => {
      if (el !== nextEl) {
        el.classList.remove('is-active', 'is-leaving');
        el.hidden = true;
      }
    });
    nextEl.hidden = false;
    nextEl.classList.remove('is-leaving');
    void nextEl.offsetWidth;
    nextEl.classList.add('is-active');
    window.scrollTo({ top: 0, behavior: 'auto' });
    isTransitioning = false;
  };

  if (skipAnim || reducedMotion || !prevEl || prevEl === nextEl) {
    activateNext();
    return;
  }

  if (isTransitioning) {
    activateNext();
    return;
  }

  isTransitioning = true;
  triggerSweepBar();
  playTone(540, 0.06, 'sine', 0.035);
  prevEl.classList.remove('is-active');
  prevEl.classList.add('is-leaving');
  setTimeout(activateNext, 145);
}

function initRouter() {
  document.addEventListener('click', (e) => {
    const trigger = e.target instanceof Element ? e.target.closest('[data-nav-page]') : null;
    if (!trigger) return;
    const pageId = trigger.getAttribute('data-nav-page');
    if (!pageId) return;
    e.preventDefault();
    navigateToPage(pageId);
  });

  window.addEventListener('popstate', () => {
    const pathSeg = (window.location.pathname || '/').replace(/^\/+|\/+$/g, '').toLowerCase();
    if (pathSeg === 'login' || pathSeg === 'register') {
      openAuthDialog(pathSeg);
      return;
    }
    navigateToPage(resolvePageFromLocation(), { updateHash: false });
  });

  window.addEventListener('hashchange', () => {
    navigateToPage(resolvePageFromHash(window.location.hash), { updateHash: false });
  });

  const initial = resolvePageFromLocation();
  navigateToPage(initial, { updateHash: false, skipAnim: true });

  const pathSeg = (window.location.pathname || '/').replace(/^\/+|\/+$/g, '').toLowerCase();
  const rawHash = window.location.hash.replace(/^#/, '').toLowerCase();
  if (pathSeg === 'login' || rawHash === 'auth-login') {
    openAuthDialog('login');
  } else if (pathSeg === 'register' || rawHash === 'auth-register') {
    openAuthDialog('register');
  }
}

// ======================================================
// 4. HERO PORTAL INTERACTION & MOUSE PARALLAX
// ======================================================
function initPortal() {
  const hero = document.querySelector('#home .portal-hero');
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
    const delay = reducedMotion ? 50 : 540;
    setTimeout(() => {
      navigateToPage('games');
      setTimeout(() => hero?.classList.remove('is-entering'), 300);
    }, delay);
  });
}

// ======================================================
// 4. HELPERS & GAMES SHOWCASE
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
            <button type="button" class="btn btn-neon denz-interactive" data-play-featured>Play / Launch</button>
            <a href="${escapeHtml(f.playUrl)}" class="btn btn-cyan denz-interactive">Full Screen</a>
            <a href="${escapeHtml(f.githubUrl)}" target="_blank" rel="noreferrer" class="btn btn-ghost denz-interactive">View on GitHub</a>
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
// 5. AUTH, EMAIL VERIFY OTP & PLAYER PROGRESS HUB
// ======================================================
let resendTimerId = null;

function showInboxToast(email, code) {
  const toast = document.getElementById('inbox-toast');
  const emailEl = document.getElementById('inbox-toast-email');
  const codeEl = document.getElementById('inbox-toast-code');
  if (!toast || !codeEl) return;
  if (emailEl) emailEl.textContent = `Untuk: ${email} (berlaku 10 menit)`;
  codeEl.textContent = code;
  toast.classList.remove('hidden');
}

function hideInboxToast() {
  document.getElementById('inbox-toast')?.classList.add('hidden');
}

function renderAuthNavbar() {
  const slot = document.getElementById('auth-nav-slot');
  if (!slot) return;
  const user = DenzPlayAuth.getCurrentUser();

  if (!user) {
    slot.innerHTML = `
      <button type="button" id="auth-open-btn" class="btn btn-cyan btn-sm denz-interactive">
        Login / Join
      </button>
    `;
    document.getElementById('auth-open-btn')?.addEventListener('click', () => {
      playTone(540, 0.06, 'sine', 0.04);
      openAuthDialog('login');
    });
    return;
  }

  const initial = user.username.slice(0, 1).toUpperCase();
  const badgeHtml = user.emailVerified
    ? `<span class="verified-badge" title="Email terverifikasi">✓ Verified</span>`
    : `<span class="unverified-badge" title="Klik untuk verifikasi email">Verify</span>`;

  slot.innerHTML = `
    <button type="button" id="player-pill-btn" class="player-pill" aria-haspopup="menu" aria-expanded="false">
      <span class="player-avatar" style="background:${escapeHtml(user.avatarColor)}">${escapeHtml(initial)}</span>
      <span>${escapeHtml(user.username)}</span>
      ${badgeHtml}
    </button>
    <div id="auth-dropdown" class="auth-dropdown hidden" role="menu">
      <button type="button" class="auth-dropdown-btn" data-menu-action="progress" role="menuitem">My Progress</button>
      ${
        user.emailVerified
          ? ''
          : `<button type="button" class="auth-dropdown-btn" data-menu-action="verify" role="menuitem">Verify Email</button>`
      }
      <button type="button" class="auth-dropdown-btn" data-menu-action="switch" role="menuitem">Switch Account</button>
      <button type="button" class="auth-dropdown-btn danger" data-menu-action="logout" role="menuitem">Logout</button>
    </div>
  `;

  const pill = document.getElementById('player-pill-btn');
  const dropdown = document.getElementById('auth-dropdown');
  pill?.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = dropdown?.classList.toggle('hidden') === false;
    pill.setAttribute('aria-expanded', String(open));
    playTone(500, 0.05, 'triangle', 0.03);
  });

  dropdown?.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-menu-action]') : null;
    if (!btn) return;
    dropdown.classList.add('hidden');
    pill?.setAttribute('aria-expanded', 'false');
    const action = btn.getAttribute('data-menu-action');
    if (action === 'progress') {
      navigateToPage('profile');
    } else if (action === 'verify') {
      openVerifyDialog(true);
    } else if (action === 'switch') {
      openAuthDialog('login');
    } else if (action === 'logout') {
      DenzPlayAuth.logout();
      refreshAccountUI();
      showStatusToast('Logout berhasil. Bermain dalam mode Guest.');
    }
  });
}

document.addEventListener('click', () => {
  const dropdown = document.getElementById('auth-dropdown');
  const pill = document.getElementById('player-pill-btn');
  if (dropdown && !dropdown.classList.contains('hidden')) {
    dropdown.classList.add('hidden');
    pill?.setAttribute('aria-expanded', 'false');
  }
});

function renderPlayerProgressHub() {
  const slot = document.getElementById('player-progress-slot');
  if (!slot) return;

  const user = DenzPlayAuth.getCurrentUser();
  const summary = DenzPlaySaveManager.getSummary('club-mania');
  const hasSave = Boolean(summary);

  const displayName = user ? user.username : 'Guest Player';
  const avatarInitial = user ? user.username.slice(0, 1).toUpperCase() : 'G';
  const avatarBg = user ? user.avatarColor : '#A855F7';
  const badgeHtml = user
    ? user.emailVerified
      ? `<span class="verified-badge">Verified Email ✓</span>`
      : `<button type="button" class="unverified-badge" id="hub-verify-now" style="cursor:pointer">Verify Now</button>`
    : `<span class="unverified-badge">Guest Mode</span>`;

  const lastSavedText = hasSave ? `Last saved: ${formatRelativeTime(summary.updatedAt)}` : 'Belum ada save — mulai main sekarang!';

  const clubName = summary?.clubName || 'PERON SENJA';
  const rating = typeof summary?.rating === 'number' ? summary.rating.toFixed(1) : '1.0';
  const level = summary?.level ?? 1;
  const xp = Math.floor(summary?.xp ?? 0);
  const xpMax = Math.max(1, Math.floor(summary?.xpMax ?? (level * 120)));
  const xpPct = Math.min(100, Math.round((xp / xpMax) * 100));
  const cash = typeof summary?.cash === 'number' ? `$${Math.floor(summary.cash).toLocaleString()}` : '$800';
  const dayLabel = summary ? `Day ${summary.day ?? 1} · ${summary.clock || '21:00'}` : 'Day 1 · 21:00';
  const maxGuestsVal = summary?.maxGuests ?? (summary?.clubTier === 3 ? 24 : summary?.clubTier === 2 ? 14 : 8);
  const guestsLabel = summary ? `${summary.guests ?? 0} / ${maxGuestsVal ?? '—'}` : '0 / 8';
  const goalsLabel = summary ? `${summary.goalsCompleted ?? 0} / ${summary.goalsTotal ?? '—'}` : '0 / 8';

  const releaseVer = gamesData?.featured?.version || '';
  const cardKicker = releaseVer ? `CLUB MANIA · ${releaseVer}` : 'CLUB MANIA';
  const saveWriterVer = summary?.gameVersion ? `v${String(summary.gameVersion).replace(/^v/i, '')}` : null;
  const saveMetaNote = hasSave
    ? (saveWriterVer && releaseVer && saveWriterVer !== releaseVer
      ? `Save tersinkronisasi (riwayat save: ${saveWriterVer})`
      : 'Save tersinkronisasi otomatis')
    : 'Siap membuka pintu klub';
  const fameChip = typeof summary?.fame === 'number'
    ? `<div class="metric-chip"><span>Fame</span><strong>${Math.round(summary.fame)} / 100 · ${summary.artistVisits ?? 0} Artis</strong></div>`
    : '';

  slot.innerHTML = `
    <div class="progress-hub-card">
      <div class="progress-profile-bar">
        <div class="progress-user-info">
          <span class="player-avatar player-avatar-lg" style="background:${escapeHtml(avatarBg)}">${escapeHtml(avatarInitial)}</span>
          <div>
            <h3 class="progress-user-name">
              ${escapeHtml(displayName)}
              ${badgeHtml}
            </h3>
            <p class="progress-user-meta">${escapeHtml(lastSavedText)}</p>
          </div>
        </div>
        <div class="progress-profile-actions">
          ${
            !user
              ? `<button type="button" id="hub-upgrade-guest" class="btn btn-cyan btn-sm denz-interactive">Upgrade Guest ke Akun</button>`
              : !user.emailVerified
                ? `<button type="button" id="hub-verify-cta" class="btn btn-cyan btn-sm denz-interactive">Verify Email</button>`
                : ''
          }
          <button type="button" class="btn btn-neon btn-sm denz-interactive" data-play-featured>
            ${hasSave ? 'Continue Playing' : 'Start Club Mania'}
          </button>
        </div>
      </div>

      <div class="progress-games-grid">
        <article class="progress-game-card">
          <div class="progress-game-top">
            <div>
              <p class="section-kicker" style="margin:0;font-size:0.7rem">${escapeHtml(cardKicker)}</p>
              <h4 class="progress-club-name">${escapeHtml(clubName)}</h4>
            </div>
            <span class="progress-rating-pill">★ ${escapeHtml(rating)}</span>
          </div>

          <div class="xp-hub-wrap">
            <div class="xp-hub-labels">
              <span>LV ${level}</span>
              <span>${xp} / ${xpMax} XP</span>
            </div>
            <div class="xp-hub-track" role="progressbar" aria-valuenow="${xpPct}" aria-valuemin="0" aria-valuemax="100">
              <div class="xp-hub-fill" style="width:${xpPct}%"></div>
            </div>
          </div>

          <div class="progress-metrics">
            <div class="metric-chip"><span>Cash</span><strong>${escapeHtml(cash)}</strong></div>
            <div class="metric-chip"><span>Day</span><strong>${escapeHtml(dayLabel)}</strong></div>
            <div class="metric-chip"><span>Guests</span><strong>${escapeHtml(guestsLabel)}</strong></div>
            <div class="metric-chip"><span>Goals</span><strong>${escapeHtml(goalsLabel)}</strong></div>
            ${fameChip}
          </div>

          <div class="progress-card-foot">
            <span class="progress-user-meta">${escapeHtml(saveMetaNote)}</span>
            <button type="button" class="btn btn-neon btn-sm denz-interactive" data-play-featured>
              ${hasSave ? 'Continue Playing →' : 'Play Now →'}
            </button>
          </div>
        </article>

        <article class="progress-game-card locked-slot">
          <span class="badge-locked">LOCKED SLOT</span>
          <h4 class="cabinet-title" style="margin:0">Next DenzPlay Title — Coming Soon</h4>
          <p class="cabinet-teaser" style="margin:0">
            Slot progres otomatis untuk Cabinet #02. Semua pencapaian game DenzPlay berikutnya akan langsung tersinkronisasi ke profil ini.
          </p>
          <button type="button" class="btn btn-ghost btn-sm denz-interactive" data-nav-page="about">Lihat Roadmap Studio</button>
        </article>
      </div>
    </div>
  `;

  document.getElementById('hub-upgrade-guest')?.addEventListener('click', () => openAuthDialog('register'));
  document.getElementById('hub-verify-now')?.addEventListener('click', () => openVerifyDialog(true));
  document.getElementById('hub-verify-cta')?.addEventListener('click', () => openVerifyDialog(true));
}

function refreshAccountUI() {
  renderAuthNavbar();
  renderPlayerProgressHub();
  const isLoggedIn = Boolean(DenzPlayAuth.getCurrentUser());
  document.querySelectorAll('[data-play-featured]').forEach((btn) => {
    if (btn.closest('.progress-hub-card')) return;
    btn.textContent = isLoggedIn ? 'Play Club Mania' : 'Play Free Demo';
  });
}

function notifyPlayerFrameAuthUnlocked(user) {
  try {
    const frame = document.getElementById('player-frame');
    if (frame?.contentWindow) {
      frame.contentWindow.postMessage({ type: 'DENZPLAY_AUTH_UNLOCKED', user }, '*');
    }
  } catch { /* ignore */ }
}

function setAuthTab(mode) {
  const loginForm = document.getElementById('form-login');
  const regForm = document.getElementById('form-register');
  const tabLogin = document.getElementById('tab-login');
  const tabReg = document.getElementById('tab-register');
  const errEl = document.getElementById('auth-error');

  errEl?.classList.add('hidden');
  const isReg = mode === 'register';
  loginForm?.classList.toggle('hidden', isReg);
  regForm?.classList.toggle('hidden', !isReg);
  tabLogin?.classList.toggle('active', !isReg);
  tabLogin?.setAttribute('aria-selected', String(!isReg));
  tabReg?.classList.toggle('active', isReg);
  tabReg?.setAttribute('aria-selected', String(isReg));

  const migrateBanner = document.getElementById('guest-migrate-banner');
  if (migrateBanner) {
    migrateBanner.classList.toggle('hidden', !(isReg && DenzPlaySaveManager.hasGuestSave('club-mania')));
  }
}

function renderQuickAccounts() {
  const wrap = document.getElementById('auth-quick-wrap');
  const list = document.getElementById('auth-quick-list');
  if (!wrap || !list) return;
  const accounts = DenzPlayAuth.getQuickAccounts();
  if (!accounts.length) {
    wrap.classList.add('hidden');
    return;
  }
  wrap.classList.remove('hidden');
  list.innerHTML = accounts
    .map(
      (u) => `
      <button type="button" class="quick-chip" data-quick-uid="${escapeHtml(u.id)}">
        <span class="player-avatar" style="background:${escapeHtml(u.avatarColor)};width:20px;height:20px;font-size:0.68rem">${escapeHtml(u.username.slice(0, 1).toUpperCase())}</span>
        <span>${escapeHtml(u.username)}</span>
        ${u.emailVerified ? '<span style="color:#00F0FF">✓</span>' : ''}
      </button>
    `,
    )
    .join('');
}

function openAuthDialog(initialTab = 'login') {
  const dialog = document.getElementById('auth-dialog');
  if (!dialog) return;
  renderQuickAccounts();
  setAuthTab(initialTab);
  if (!dialog.open) dialog.showModal();
}

function startResendCooldown(cooldownUntil) {
  const btn = document.getElementById('btn-verify-resend');
  if (!btn) return;
  clearInterval(resendTimerId);

  function tick() {
    const left = Math.ceil((cooldownUntil - Date.now()) / 1000);
    if (left <= 0) {
      clearInterval(resendTimerId);
      btn.disabled = false;
      btn.textContent = 'Resend Code';
    } else {
      btn.disabled = true;
      btn.textContent = `Resend (${left}s)`;
    }
  }
  tick();
  resendTimerId = setInterval(tick, 500);
}

async function openVerifyDialog(autoRequest = false, existingOtp = null) {
  const user = DenzPlayAuth.getCurrentUser();
  const dialog = document.getElementById('verify-dialog');
  if (!user || !dialog) return;
  if (user.emailVerified) {
    showStatusToast('Email kamu sudah terverifikasi!');
    return;
  }

  const emailTarget = document.getElementById('verify-email-target');
  const errEl = document.getElementById('verify-error');
  if (emailTarget) emailTarget.textContent = user.email;
  errEl?.classList.add('hidden');

  const boxes = Array.from(document.querySelectorAll('#otp-inputs .otp-box'));
  boxes.forEach((b) => { b.value = ''; });

  let otpResult = existingOtp;
  if (autoRequest && !otpResult) {
    otpResult = await DenzPlayAuth.requestEmailVerification(user.id, false);
  }
  if (otpResult?.code) {
    showInboxToast(user.email, otpResult.code);
  }
  if (otpResult?.cooldownUntil) {
    startResendCooldown(otpResult.cooldownUntil);
  }

  if (!dialog.open) dialog.showModal();
  boxes[0]?.focus();
}

function initAuthModals() {
  const authDialog = document.getElementById('auth-dialog');
  const verifyDialog = document.getElementById('verify-dialog');
  const authError = document.getElementById('auth-error');
  const verifyError = document.getElementById('verify-error');

  // Close buttons & backdrop clicks for all denz-modal dialogs
  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-close-dialog');
      document.getElementById(id)?.close();
    });
  });
  [authDialog, verifyDialog, document.getElementById('news-dialog')].forEach((dlg) => {
    dlg?.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
  });

  // Tabs
  document.querySelectorAll('[data-auth-tab]').forEach((tab) => {
    tab.addEventListener('click', () => setAuthTab(tab.getAttribute('data-auth-tab')));
  });

  // Quick switch chips
  document.getElementById('auth-quick-list')?.addEventListener('click', (e) => {
    const chip = e.target instanceof Element ? e.target.closest('[data-quick-uid]') : null;
    if (!chip) return;
    const res = DenzPlayAuth.quickLogin(chip.getAttribute('data-quick-uid'));
    if (res.ok) {
      authDialog?.close();
      refreshAccountUI();
      notifyPlayerFrameAuthUnlocked(res.user);
      playTone(680, 0.08, 'sine', 0.05);
      showStatusToast(`Welcome back, ${res.user.username}!`);
    }
  });

  // Continue as guest
  document.getElementById('btn-continue-guest')?.addEventListener('click', () => {
    DenzPlayAuth.continueAsGuest();
    authDialog?.close();
    refreshAccountUI();
    showStatusToast('Melanjutkan sebagai Guest.');
  });

  // Login submit
  document.getElementById('form-login')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const identifier = document.getElementById('login-identifier')?.value || '';
    const password = document.getElementById('login-password')?.value || '';
    const rememberMe = Boolean(document.getElementById('login-remember')?.checked);
    const res = await DenzPlayAuth.login({ identifier, password, rememberMe });
    if (!res.ok) {
      if (authError) {
        authError.textContent = res.error;
        authError.classList.remove('hidden');
      }
      return;
    }
    authDialog?.close();
    refreshAccountUI();
    notifyPlayerFrameAuthUnlocked(res.user);
    playTone(720, 0.09, 'sine', 0.05);
    showStatusToast(
      res.migratedDemo
        ? `Login berhasil! Progres Demo disimpan ke akun ${res.user.username}.`
        : `Login berhasil! Selamat datang, ${res.user.username}.`,
    );
  });

  // Register submit
  document.getElementById('form-register')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('reg-username')?.value || '';
    const email = document.getElementById('reg-email')?.value || '';
    const password = document.getElementById('reg-password')?.value || '';
    const res = await DenzPlayAuth.register({ username, email, password, rememberMe: true, migrateGuest: true });
    if (!res.ok) {
      if (authError) {
        authError.textContent = res.error;
        authError.classList.remove('hidden');
      }
      return;
    }
    authDialog?.close();
    refreshAccountUI();
    notifyPlayerFrameAuthUnlocked(res.user);
    launchMicroConfetti({ count: 28 });
    playPortalChime();
    showStatusToast(
      res.migrated
        ? `Akun ${res.user.username} dibuat & progress Demo/Guest dipindahkan!`
        : `Akun ${res.user.username} berhasil dibuat!`,
    );
    openVerifyDialog(false, res.otp);
  });

  // Interactive 6-box OTP
  const otpBoxes = Array.from(document.querySelectorAll('#otp-inputs .otp-box'));
  otpBoxes.forEach((box, idx) => {
    box.addEventListener('input', () => {
      box.value = box.value.replace(/\D/g, '').slice(0, 1);
      if (box.value && idx < otpBoxes.length - 1) {
        otpBoxes[idx + 1].focus();
      }
    });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !box.value && idx > 0) {
        otpBoxes[idx - 1].focus();
      } else if (e.key === 'Enter') {
        document.getElementById('btn-verify-submit')?.click();
      }
    });
    box.addEventListener('paste', (e) => {
      const pasted = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6);
      if (!pasted) return;
      e.preventDefault();
      pasted.split('').forEach((ch, i) => {
        if (otpBoxes[i]) otpBoxes[i].value = ch;
      });
      otpBoxes[Math.min(pasted.length, otpBoxes.length - 1)]?.focus();
    });
  });

  // Verify submit
  document.getElementById('btn-verify-submit')?.addEventListener('click', () => {
    const user = DenzPlayAuth.getCurrentUser();
    if (!user) return;
    const code = otpBoxes.map((b) => b.value).join('');
    const res = DenzPlayAuth.verifyEmailCode(user.id, code);
    if (!res.ok) {
      if (verifyError) {
        verifyError.textContent = res.error;
        verifyError.classList.remove('hidden');
      }
      return;
    }
    verifyDialog?.close();
    hideInboxToast();
    refreshAccountUI();
    launchMicroConfetti({ count: 34 });
    playEasterFanfare();
    showStatusToast('Email berhasil diverifikasi! Badge Verified aktif.', 3600);
  });

  // Resend OTP
  document.getElementById('btn-verify-resend')?.addEventListener('click', async () => {
    const user = DenzPlayAuth.getCurrentUser();
    if (!user) return;
    const res = await DenzPlayAuth.requestEmailVerification(user.id, false);
    if (!res.ok) {
      if (verifyError) {
        verifyError.textContent = res.error;
        verifyError.classList.remove('hidden');
      }
      if (res.cooldownUntil) startResendCooldown(res.cooldownUntil);
      return;
    }
    verifyError?.classList.add('hidden');
    if (res.code) showInboxToast(user.email, res.code);
    if (res.cooldownUntil) startResendCooldown(res.cooldownUntil);
  });

  // Simulated inbox toast controls
  document.getElementById('inbox-toast-close')?.addEventListener('click', hideInboxToast);
  document.getElementById('inbox-toast-fill')?.addEventListener('click', () => {
    const code = document.getElementById('inbox-toast-code')?.textContent?.trim() || '';
    code.split('').forEach((ch, i) => {
      if (otpBoxes[i]) otpBoxes[i].value = ch;
    });
    otpBoxes[otpBoxes.length - 1]?.focus();
  });
}

// ======================================================
// 6. NEWS & STUDIO UPDATES SECTION
// ======================================================
function initNewsSection() {
  const grid = document.getElementById('news-grid-slot');
  const filterBar = document.getElementById('news-filters');
  const newsDialog = document.getElementById('news-dialog');
  if (!grid) return;

  let activeCategory = 'All';

  function renderGrid() {
    const items = (gamesData.news || []).filter(
      (item) => activeCategory === 'All' || item.category === activeCategory,
    );
    grid.innerHTML = items
      .map((item) => {
        const unread = !DenzPlayNewsState.isRead(item.id);
        return `
          <button type="button" class="news-card" data-news-id="${escapeHtml(item.id)}">
            <div class="news-thumb-wrap">
              <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" />
              ${unread ? '<span class="news-new-dot">NEW</span>' : ''}
            </div>
            <div class="news-body">
              <div class="news-meta">
                <span class="news-badge ${escapeHtml(item.badgeTone || 'cyan')}">${escapeHtml(item.badge)}</span>
                <span class="news-date">${escapeHtml(item.date)}</span>
              </div>
              <h3 class="news-title">${escapeHtml(item.title)}</h3>
              <p class="news-excerpt">${escapeHtml(item.excerpt)}</p>
              <span class="news-read-more">Baca Selengkapnya <span class="news-read-arrow" aria-hidden="true">→</span></span>
            </div>
          </button>
        `;
      })
      .join('');
  }

  function openNewsArticle(newsId) {
    const item = (gamesData.news || []).find((n) => n.id === newsId);
    if (!item || !newsDialog) return;

    const badgeEl = document.getElementById('news-dialog-badge');
    const dateEl = document.getElementById('news-dialog-date');
    const imgEl = document.getElementById('news-dialog-img');
    const titleEl = document.getElementById('news-dialog-title');
    const bodyEl = document.getElementById('news-dialog-body');
    const listEl = document.getElementById('news-dialog-highlights');

    if (badgeEl) {
      badgeEl.textContent = item.badge;
      badgeEl.className = `news-badge ${item.badgeTone || 'cyan'}`;
    }
    if (dateEl) dateEl.textContent = item.date;
    if (imgEl) {
      imgEl.src = item.image;
      imgEl.alt = item.title;
    }
    if (titleEl) titleEl.textContent = item.title;
    if (bodyEl) {
      bodyEl.innerHTML = (item.body || []).map((p) => `<p>${escapeHtml(p)}</p>`).join('');
    }
    if (listEl) {
      listEl.innerHTML = (item.highlights || []).map((h) => `<li>${escapeHtml(h)}</li>`).join('');
    }

    DenzPlayNewsState.markRead(item.id);
    renderGrid();
    playTone(580, 0.06, 'sine', 0.04);
    newsDialog.showModal();
  }

  filterBar?.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-news-filter]') : null;
    if (!btn) return;
    activeCategory = btn.getAttribute('data-news-filter') || 'All';
    filterBar.querySelectorAll('.filter-pill').forEach((p) => {
      const isAct = p === btn;
      p.classList.toggle('active', isAct);
      p.setAttribute('aria-selected', String(isAct));
    });
    playTone(500, 0.05, 'triangle', 0.03);
    renderGrid();
  });

  grid.addEventListener('click', (e) => {
    const card = e.target instanceof Element ? e.target.closest('[data-news-id]') : null;
    if (!card) return;
    openNewsArticle(card.getAttribute('data-news-id'));
  });

  renderGrid();
}

// ======================================================
// 7. INTERACTIVE ROADMAP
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
// 8. LIVE GAME PLAYER MODAL + CROSS-CONTEXT SYNC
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
    document.getElementById('news-dialog')?.close();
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
    renderPlayerProgressHub();
  }

  closeBtn?.addEventListener('click', closeModal);
  dialog?.addEventListener('close', () => {
    if (frame) frame.src = 'about:blank';
    renderPlayerProgressHub();
  });
  dialog?.addEventListener('click', (e) => {
    if (e.target === dialog) closeModal();
  });

  document.addEventListener('click', (e) => {
    const trigger = e.target instanceof Element ? e.target.closest('[data-play-featured]') : null;
    if (!trigger) return;
    openFeatured();
  });

  // Real-time sync from iframe (Club Mania save & Exit button)
  window.addEventListener('message', (e) => {
    const msg = e.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'DENZPLAY_PROGRESS_SYNC') {
      renderPlayerProgressHub();
    } else if (msg.type === 'DENZPLAY_DEMO_GATE_AUTH') {
      openAuthDialog(msg.mode === 'register' ? 'register' : 'login');
    } else if (msg.type === 'DENZPLAY_EXIT_GAME') {
      closeModal();
      navigateToPage('profile');
      showStatusToast('Welcome back! Progress Club Mania tersimpan.', 3200);
    }
  });

  // Real-time sync from Full Screen Tab via storage event
  window.addEventListener('storage', (e) => {
    if (
      e.key === STORAGE_KEYS.SAVES ||
      e.key === STORAGE_KEYS.SESSION ||
      e.key === STORAGE_KEYS.USERS
    ) {
      refreshAccountUI();
    }
  });
}

// ======================================================
// 9. EASTER EGG: KONAMI CODE + 5x LOGO CLICK
// ======================================================
function triggerEasterEgg() {
  playEasterFanfare();
  document.body.classList.toggle('retro-mode');
  showStatusToast(
    document.body.classList.contains('retro-mode')
      ? 'ARCADE OVERDRIVE UNLOCKED!'
      : 'STANDARD NEON MODE RESTORED',
    2800,
  );
  launchMicroConfetti({ count: 38 });
}

function initEasterEggs() {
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
      navigateToPage('home');
    }
  });

  const seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let pos = 0;
  window.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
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
// 10. SFX TOGGLE & BOOT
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
refreshAccountUI();
initAuthModals();
initNewsSection();
renderRoadmap();
initPlayerModal();
initSfxToggle();
initEasterEggs();
initRouter();
