# SPRINT BOARD — CLUB MANIA

> **Target Version:** `v1.2.0` (`MINOR` bump — Rebrand CLUB MANIA, Cinematic Main Menu & Auto-Versioning)
> **Status Sprint:** ACTIVE
> **Koordinasi:** Semua agent wajib mematuhi Strict File Ownership di `agent-studio/roles/`.

---

## 1. Goal Sprint Saat Ini
Rebrand global game menjadi **CLUB MANIA**, hadirkan **Cinematic Main Menu** (background live procedural canvas + optional static image, panel kaca neon, selector braket `[ ▸ ]`, navigasi Sentuh + Keyboard `↑/↓/Enter/Esc`), serta sistem **Auto-Versioning Terpusat** (`js/version.js`) yang tersinkron di Main Menu, Settings, Patch Notes, Cache-Busting, dan Web Agent Studio.

---

## 2. Kontrak Teknis (API / DOM / Storage)
- **Single Source of Truth:** `js/version.js` mengekspor `APP_VERSION` (`v1.2.0`, `Stable Build`, `Club Mania Overhaul`) & `CHANGELOG`.
- **DOM IDs Baru (`index.html`):**
  - `#menu-bg-canvas`, `#menu-bg-img`
  - `#menu-version-top`, `#menu-version-bottom`, `#settings-version-info`
  - `#btn-menu-wardrobe`, `#btn-menu-multiplayer`, `#btn-menu-reviews`
  - `#modal-patch-notes`, `#patch-notes-body`, `#patch-notes-reviews-tab`, `#patch-notes-changelog-tab`
- **Save Compatibility:** Key `nightclub_city_web_v1` **TIDAK DIUBAH** (100% backward-compatible).

---

## 3. Checklist Eksekusi Berbasis Gelombang (Waves)

### Wave 1 — Perencanaan & Kontrak
- [x] **Agent 1 (`planner`):** Tetapkan Target Version `v1.2.0`, update aturan SemVer di `roles/`, dan tulis kontrak di `SPRINT.md`.

### Wave 2 — Implementasi Paralel
- [x] **Agent 2 (`asset`):** Live animated club backdrop di `<canvas id="menu-bg-canvas">` (LED floor, 2 disco balls, volumetric spotlights, EQ wall, crowd silhouettes, auto-stop on enter club) + support optional `assets/bg/main_menu_bg.jpg/.png`.
- [x] **Agent 3 (`gameplay`):** Buat `js/version.js`, sinkronkan version badges, keyboard navigation (`↑/↓/Enter/Esc`), Wardrobe/Multiplayer/Review & Patch Notes dari Main Menu.
- [x] **Agent 4 (`ui`):** Rebrand `index.html` (`CLUB MANIA`, `?v=1.2.0`), rombak `#main-menu-overlay` dengan neon glass frame, animated `[ ▸ ]` brackets, corner badges, dan footer bar responsif.

### Wave 3 — Integrasi, Testing & Release Guard
- [x] **Agent 5 (`qa`):** Verifikasi syntax, `baseline.mjs` & `astra_v2.mjs` 100% PASS, update `UPGRADE_STATUS.md` & `PROJECT_STATUS_AUDIT.md`, dan commit dengan tag `v1.2.0`.
