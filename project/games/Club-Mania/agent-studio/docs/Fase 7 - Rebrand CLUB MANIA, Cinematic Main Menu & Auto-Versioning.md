# MASTER SPECIFICATION — REBRAND "CLUB MANIA", CINEMATIC MAIN MENU & AUTO-VERSIONING SYSTEM
**Target Proyek:** `nightclub-city-web` → Rebrand menjadi **`CLUB MANIA`**
**Direktori Kerja:** `/storage/emulated/0/AntigravityCLI/games/nightclub-city-web/`
**Target Agent:** Agent 1 (Planner), Agent 2 (Asset/Canvas BG), Agent 3 (Core/Version), Agent 4 (UI/UX Main Menu), Agent 5 (QA & Version Guard)

---

## 0. ATURAN WAJIB (JAGA DESAIN CORE!)
- Pertahankan 100% seluruh mekanik gameplay, save data `localStorage` (`nightclub_city_web_v1` — **JANGAN ubah key penyimpanan** agar progres lama pemain tidak hilang!), dan seluruh unit test (`tests/baseline.mjs` & `tests/astra_v2.mjs`).
- Tetap **100% Vanilla HTML5, CSS3, dan ES6 Modules** (0 dependensi eksternal).
- Pastikan tampilan Main Menu **super responsif** di HP Portrait, HP Landscape, Tablet, hingga Samsung DeX/Desktop, serta mendukung **Sentuh (Tap)** maupun **Keyboard (`↑`/`↓` Navigate, `Enter` Select, `Esc` Back)**.

---

## 1. REBRANDING GLOBAL KE "CLUB MANIA"
Ubah seluruh identitas judul game di kode menjadi **`CLUB MANIA`**:
1. `index.html`:
   - `<title>CLUB MANIA — Nightclub Tycoon & DJ Simulator</title>`
   - Judul Main Menu (`#main-menu-title`) → **`CLUB MANIA`** dengan sub-judul **`NIGHTCLUB TYCOON & DJ SIMULATOR`**.
   - Judul Pause Menu (`#pause-title`) → menampilkan nama venue aktif atau `CLUB MANIA`.
2. `start.sh` & `agent-studio/web/index.html`:
   - Perbarui banner terminal dan header dashboard agar menampilkan **`CLUB MANIA`**.

---

## 2. SISTEM VERSIONING TERPUSAT (`js/version.js`)
Buat **Single Source of Truth** untuk versi game agar setiap kali ada update, cukup ubah di 1 tempat dan semua layar + cache-busting + dokumen ikut sinkron.

### A. Buat `js/version.js`:
```js
export const APP_VERSION = {
  major: 1,
  minor: 2,
  patch: 0,
  channel: 'Stable Build', // 'Alpha' | 'Beta' | 'Stable Build' | 'Live Build'
  codename: 'Club Mania Overhaul',
  updatedAt: '2026-12-25',
  get full() {
    return `v${this.major}.${this.minor}.${this.patch}`;
  },
  get badge() {
    return `VERSION ${this.full} • ${this.channel}`;
  },
};
```
- Ekspor juga daftar singkat `CHANGELOG` (3–5 entri versi terbaru) di dalam `js/version.js` agar bisa dibaca di modal **Review / Patch Notes** langsung dari Main Menu.

### B. Tampilkan Versi Secara Otomatis di UI:
- **Pojok Kanan Atas Main Menu (`#menu-version-top`):** `VERSION v1.2.0` + titik hijau menyala (`LIVE BUILD`).
- **Pojok Kanan Bawah Main Menu (`#menu-version-bottom`):** `Version v1.2.0 • Stable Build`.
- **Pojok Kiri Bawah Main Menu:** `© 2026 Club Mania Studios`.
- **Modal Settings (`#modal-settings`):** Tampilkan `Build: v1.2.0 (Club Mania Overhaul)` di bagian bawah modal.
- **Cache-Busting Otomatis:** Pastikan `index.html` memakai query string `?v=1.2.0` pada `css/style.css` dan `js/main.js`.

---

## 3. DESAIN MAIN MENU SINEMATIK "CLUB MANIA"
Rombak `#main-menu-overlay` di `index.html`, `css/style.css`, dan `js/main.js` mengikuti referensi visual **HUD kaca neon + selector braket `[ ▸ ITEM ]` + background klub malam hidup**:

### A. Background Main Menu (Hybrid: Live Procedural Canvas + Optional PNG)
Buat sistem background berlapis di belakang `#main-menu-overlay`:
1. **Optional Static/AI Background (`assets/bg/main_menu_bg.jpg` atau `.png`):**
   - Jika file `assets/bg/main_menu_bg.jpg` (atau `.png`) tersedia, tampilkan sebagai latar belakang dengan efek *subtle Ken Burns zoom* + *dark vignette* agar teks selalu kontras.
2. **Default Live Animated Club Backdrop (Canvas):**
   - Jika belum ada gambar eksternal, render **background klub malam sinematik secara prosedural** langsung di `<canvas id="menu-bg-canvas">` (60 FPS, berhenti otomatis saat masuk gameplay agar hemat baterai):
     - Lantai dansa LED perspektif menyala berganti warna (cyan, magenta, ungu, emas).
     - 2 bola disko berputar di atas dengan pantulan titik cahaya (*bokeh*).
     - Berkas lampu sorot volumetrik (*sweeping spotlights*) menyapu panggung.
     - Gelombang *audio equalizer* neon di dinding belakang & siluet kerumunan klub yang memantul pelan.
     - Efek kabut tipis (*club haze*) dan *radial vignette* gelap di tengah agar panel menu terbaca tajam.

### B. Struktur Menu & Item Interaktif (Disesuaikan dengan Fitur Game!)
Ganti layout tombol lama menjadi panel tengah bergaya **translucent neon glass frame** dengan **animated selection bracket** (`[ ▸ ... ]` dengan aksen neon cyan/gold di kiri-kanan item yang sedang aktif/di-hover/dipilih keyboard):

1. **Logo Header:**
   - Teks neon **`CLUB`** (magenta glow + ikon headphone/wave kecil) dan **`MANIA`** (cyan-gold gradient glow).
   - Sub-judul: `NIGHTCLUB TYCOON & DJ SIMULATOR`.
2. **Daftar Item Menu (Vertikal, Centered, Navigasi Sentuh & Keyboard):**
   - **`▸ CONTINUE GAME`** *(otomatis muncul jika ada save di `localStorage`; menampilkan sub-teks dinamis seperti `LV 12 • $14,500 • Peron Senja`)*
   - **`NEW GAME`** *(jika sudah ada save, minta konfirmasi 2-tap `CONFIRM NEW CLUB?` agar tidak terhapus tidak sengaja)*
   - **`NIGHT SHIFT: KERETA TERAKHIR`** *(langsung masuk ke Night Mode Prep)*
   - **`WARDROBE & CUSTOMIZE`** *(buka modal Wardrobe langsung dari Main Menu untuk dandan sebelum buka klub)*
   - **`MULTIPLAYER`** *(tampilkan badge kecil `SOON` — saat diklik memunculkan toast info: `"Multiplayer & Async Friends coming in v2.0!"`)*
   - **`OPTIONS`** *(membuka modal Settings: Audio, FPS, Export/Import Save, Reset)*
   - **`REVIEW & PATCH NOTES`** *(membuka modal berisi Club Reviews/Famous Board jika ada save + Changelog versi dari `js/version.js`)*
3. **Footer Bar Navigasi (Seperti Referensi):**
   - Di bagian bawah layar Main Menu (khusus layar lebar/DeX/keyboard, otomatis ringkas di HP):
     `[Enter] Select` • `[Esc] Back` • `[↑ / ↓] Navigate`
   - Implementasikan **Keyboard Navigation penuh** di `js/main.js` saat `inMainMenu === true`:
     - `ArrowUp` / `ArrowDown` memindahkan selector braket `[ ▸ ]` ke item yang terlihat (melewati item `.hidden`) + memutar `audio.sfxClick()`.
     - `Enter` / `Space` mengeksekusi item yang sedang disorot.
     - `Escape` menutup modal yang sedang terbuka dari Main Menu.
     - Hover mouse / tap sentuh pada item menu otomatis memindahkan highlight braket `[ ▸ ]` ke item tersebut.

---

## 4. UPDATE ATURAN AGENT UNTUK VERSIONING & DOKUMEN `.md`
Perbarui file role di `agent-studio/roles/` agar sistem versioning berjalan otomatis di setiap sprint masa depan:

1. **Update `agent-studio/roles/01_PLANNER.md`:**
   - Tambahkan aturan wajib di bagian *Sprint Planning*:
     - Setiap kali merencanakan fitur baru atau perubahan di `agent-studio/SPRINT.md`, Agent 1 WAJIB menentukan **Target Version Bump** mengikuti SemVer:
       - `PATCH` (`+0.0.1`): Bug fix, perbaikan visual kecil, rebalance angka.
       - `MINOR` (`+0.1.0`): Fitur baru, map baru, item/karakter baru, overhaul UI.
       - `MAJOR` (`+1.0.0`): Perubahan arsitektur besar (misal Multiplayer / Backend Cloud).
     - Cantumkan baris `Target Version: vX.Y.Z` di bagian atas `agent-studio/SPRINT.md`.
2. **Update `agent-studio/roles/05_QA_INTEGRATOR.md`:**
   - Tambahkan aturan wajib di bagian *Release & Integration Guard*:
     - Sebelum menutup sprint dan melakukan `git commit`, Agent 5 WAJIB:
       1. Memperbarui angka versi & entri `CHANGELOG` di `js/version.js` sesuai `Target Version` di `agent-studio/SPRINT.md`.
       2. Menyamakan query string cache-busting `?v=X.Y.Z` di `index.html`.
       3. Mencatat versi terbaru & ringkasan perubahan di `agent-studio/docs/UPGRADE_STATUS.md` dan `agent-studio/docs/PROJECT_STATUS_AUDIT.md`.
       4. Menyertakan tag versi di pesan commit Git (contoh: `git commit -m "v1.2.0: Club Mania Main Menu & Auto-Versioning"`).
3. **Update `agent-studio/monitor-server.mjs` & `agent-studio/web/index.html`:**
   - Tampilkan versi game aktif (dibaca dari `js/version.js`) di header Web Visual Agent Studio (`http://localhost:8090`) agar kamu selalu tahu build versi berapa yang sedang dikerjakan oleh para agent.

---

## 5. VERIFIKASI AKHIR & CHECKLIST QA
1. Cek syntax ES6 semua file (`js/*.js` dan `agent-studio/*.mjs`).
2. Jalankan `node tests/baseline.mjs` dan `node tests/astra_v2.mjs` — pastikan **100% PASS**.
3. Pastikan di browser tablet (`http://localhost:8080`):
   - Main Menu tampil dengan judul neon **CLUB MANIA**, background klub animasi, selector braket `[ ▸ ]`, dan badge **`VERSION v1.2.0`**.
   - Navigasi sentuh maupun keyboard (`↑`/`↓`/`Enter`/`Esc`) bekerja mulus.
   - `CONTINUE GAME` memuat save lama tanpa kehilangan data.
   - Animasi canvas background Main Menu berhenti otomatis setelah masuk ke dalam klub (tetap 60 FPS).