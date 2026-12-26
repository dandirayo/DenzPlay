// DenzGames Studio — Portal & Company Profile Controller (Zero Dependencies)

const THEME_KEY = 'denzgames_theme_v1';
const gamesContainer = document.getElementById('games-container');
const archiveContainer = document.getElementById('archive-container');
const dialog = document.getElementById('player-dialog');
const frame = document.getElementById('player-frame');
const playerTitle = document.getElementById('player-title');
const playerNewTab = document.getElementById('player-newtab');
const playerClose = document.getElementById('player-close');
const themeBtn = document.getElementById('theme-toggle');

let catalogData = null;

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  if (themeBtn) {
    themeBtn.textContent = theme === 'dark' ? 'Mode Terang' : 'Mode Gelap';
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_KEY);
  } catch {
    // Abaikan jika storage dibatasi
  }
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  applyTheme(saved === 'dark' || saved === 'light' ? saved : prefersDark ? 'dark' : 'light');

  themeBtn?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Abaikan
    }
  });
}

function openGamePlayer(gameId) {
  const game = catalogData?.games?.find((g) => g.id === gameId) ?? catalogData?.games?.[0];
  if (!game) return;
  if (!dialog || typeof dialog.showModal !== 'function') {
    window.location.href = game.playUrl;
    return;
  }
  playerTitle.textContent = `${game.name} — v${game.version}`;
  playerNewTab.href = game.playUrl;
  frame.src = game.playUrl;
  dialog.showModal();
}

function closeGamePlayer() {
  if (dialog?.open) dialog.close();
  if (frame) frame.src = 'about:blank';
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderCatalog(data) {
  catalogData = data;
  const games = data.games ?? [];
  const archive = data.archive ?? [];

  const activeMetric = document.getElementById('metric-active');
  const archiveMetric = document.getElementById('metric-archive');
  const catalogCount = document.getElementById('catalog-count');
  const archiveCount = document.getElementById('archive-count');

  if (activeMetric) activeMetric.textContent = String(games.length);
  if (archiveMetric) archiveMetric.textContent = String(archive.length);
  if (catalogCount) catalogCount.textContent = `${games.length} game aktif`;
  if (archiveCount) archiveCount.textContent = `${archive.length} arsip`;

  if (gamesContainer) {
    if (games.length === 0) {
      gamesContainer.innerHTML = '<p class="section-sub">Belum ada game web aktif di katalog.</p>';
    } else {
      gamesContainer.innerHTML = games
        .map(
          (g) => `
          <article class="game-row">
            <div>
              <div class="spotlight-head">
                <span class="badge-live">Playable Web</span>
                <span class="mono-meta">v${escapeHtml(g.version)} · ${escapeHtml(g.lastUpdated)}</span>
              </div>
              <h3>${escapeHtml(g.name)} — ${escapeHtml(g.subtitle || g.genre)}</h3>
              <p>${escapeHtml(g.description)}</p>
              ${
                Array.isArray(g.highlights) && g.highlights.length > 0
                  ? `<ul class="highlights">${g.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>`
                  : ''
              }
            </div>
            <div class="game-row-aside">
              <span class="mono-meta">${escapeHtml(g.engine)} · ${escapeHtml(g.platform)}</span>
              <button type="button" class="btn btn-primary" data-play-game="${escapeHtml(g.id)}">
                Main di Sini
              </button>
              <a href="${escapeHtml(g.playUrl)}" class="btn btn-outline btn-sm">
                Buka Layar Penuh
              </a>
            </div>
          </article>
        `,
        )
        .join('');
    }
  }

  if (archiveContainer) {
    archiveContainer.innerHTML = archive
      .map(
        (item) => `
        <div class="archive-item">
          <div>
            <span class="archive-name">${escapeHtml(item.name)}</span>
            <span class="archive-meta">v${escapeHtml(item.version)} · ${escapeHtml(item.genre)} · ${escapeHtml(item.engine)}</span>
          </div>
          <p class="archive-summary">${escapeHtml(item.summary)}</p>
          <span class="badge-archive">Arsip ZIP</span>
        </div>
      `,
      )
      .join('');
  }
}

async function boot() {
  initTheme();

  playerClose?.addEventListener('click', closeGamePlayer);
  dialog?.addEventListener('close', () => {
    if (frame) frame.src = 'about:blank';
  });
  dialog?.addEventListener('click', (e) => {
    if (e.target === dialog) closeGamePlayer();
  });

  document.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-play-game]') : null;
    if (!btn) return;
    openGamePlayer(btn.getAttribute('data-play-game'));
  });

  try {
    const res = await fetch('manifest/games.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderCatalog(data);
  } catch (err) {
    if (gamesContainer) {
      gamesContainer.innerHTML = `<p class="section-sub">Gagal memuat katalog game (${escapeHtml(err.message)}). Buka <a href="games/Club-Mania/index.html"><strong>Club Mania langsung</strong></a>.</p>`;
    }
  }
}

boot();
