# MASTER PROMPT — FASE 1 DARI 3: CORE ENGINE, ISOMETRIC WORLD & WEB AUDIO
**Target Proyek:** Nightclub City Web (Clone berbasis HTML5 Canvas + ES6)
**Direktori Kerja:** `antigravityCli/Games/nightclub-city-web/`
**Lingkungan Uji:** Browser Tablet via Termux Local Server (`http://localhost:8080`)

---

## 0. ATURAN TEKNIS WAJIB
- Gunakan **100% Vanilla HTML5, CSS3, dan ES6 JavaScript Modules** (`type="module"`).
- **TANPA dependensi eksternal** (tanpa React, Phaser, CDN, atau URL gambar/MP3 eksternal yang rawan *broken* saat offline di Termux).
- Semua grafis digambar secara prosedural di HTML5 Canvas 2D (gaya isometrik tajam, gradasi, dan efek *neon glow*).
- Semua musik latar dan efek suara (SFX) disintesis secara *real-time* menggunakan **Web Audio API**.
- Tulis kode lengkap dan siap jalan untuk setiap file. **DILARANG** meninggalkan komentar placeholder seperti `// TODO` atau `// tambahkan sisanya di sini`.
- Optimalkan untuk 60 FPS di GPU tablet kelas menengah menggunakan scaling `devicePixelRatio`.

---

## 1. STRUKTUR FOLDER YANG HARUS DIBUAT
Buat struktur folder dan file persis di dalam `antigravityCli/Games/nightclub-city-web/`:
```text
antigravityCli/Games/nightclub-city-web/
├── index.html
├── css/
│   └── style.css
└── js/
    ├── config.js
    ├── engine.js
    ├── assets.js
    ├── audio.js
    └── main.js
```

---

## 2. SPESIFIKASI `index.html` & `css/style.css`
Buat tampilan *full-viewport*, tanpa *scroll*, dan ramah sentuhan tablet (`width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no`).

### Elemen DOM & ID Wajib:
1. **Viewport Game**:
   - `<canvas id="game-canvas"></canvas>` mengisi `100vw x 100vh`.
2. **Top HUD Bar (`#hud-top`)**:
   - Badge Nama Klub & Rating Bintang (`#club-rating`, contoh: `★ 1.0`).
   - Counter Uang (`#stat-cash`, format `$1,500`) dengan warna neon hijau.
   - Badge Level (`#stat-level`, contoh: `LV 1`) + progress bar XP (`#xp-bar-fill`, `#xp-text`).
   - Skor Hype (`#stat-hype`, ikon petir magenta).
   - Jumlah Pengunjung (`#stat-patrons`, contoh: `0 / 15`).
   - Tombol kontrol kanan atas: Mute/Unmute (`#btn-mute`), Zoom In (`#btn-zoom-in`), Zoom Out (`#btn-zoom-out`), Settings (`#btn-settings`).
3. **Bottom Action Dock (`#hud-bottom`)**:
   - Tombol besar ramah jari tablet (minimal `48px x 48px`):
     - `SHOP` (`#btn-shop`)
     - `BUILD / MOVE` (`#btn-edit`)
     - `DJ DECK` (`#btn-dj`)
     - `STAFF` (`#btn-staff`)
     - `GOALS` (`#btn-goals`) + titik notifikasi (`#goals-badge`)
4. **Container Overlay (tersembunyi secara default dengan class `.hidden`)**:
   - `#drawer-shop`: Drawer geser dari bawah untuk katalog toko.
   - `#modal-dj`: Modal ringkas untuk ganti genre musik & tombol Hype Drop.
   - `#modal-staff`: Modal rekrut Bartender, Bouncer, dan Promoter.
   - `#modal-goals`: Panel daftar misi.
   - `#modal-settings`: Modal Save/Reset/Export JSON/FPS toggle.
   - `#toast-container`: Notifikasi mengambang di atas tengah layar.
   - `#start-overlay`: Layar pembuka `"TAP TO OPEN CLUB"` (wajib untuk membuka kunci Web Audio API di browser mobile).

### Tema Visual CSS (`css/style.css`):
- Palet klub malam gelap:
  - Background: `#090714`
  - Panel HUD kaca: `rgba(18, 14, 36, 0.85)` dengan `backdrop-filter: blur(10px)` dan `1px solid rgba(180, 90, 255, 0.35)`
  - Neon Cyan: `#00f0ff` | Neon Magenta: `#ff00aa` | Neon Gold: `#ffd700` | Neon Green: `#39ff14` | Alert Red: `#ff3355`
- Wajib terapkan `touch-action: none; user-select: none; -webkit-user-select: none; overflow: hidden;` pada `html, body, canvas`.

---

## 3. SPESIFIKASI `js/config.js`
Ekspor objek `CONFIG` berisi:
- `GRID_SIZE: 14` (lantai 14x14 ubin, indeks `0` sampai `13`).
- `TILE_W: 68`, `TILE_H: 34` (rasio isometrik 2:1).
- `WALL_HEIGHT: 95`.
- `ENTRANCE_TILE: { gx: 0, gy: 6 }` (pintu masuk di dinding kiri belakang).
- `STARTING_CASH: 1500`, `STARTING_LEVEL: 1`, `BASE_CAPACITY: 12`.
- `CAMERA`: `{ minZoom: 0.55, maxZoom: 1.8, defaultZoom: 1.0, panPadding: 300 }`.
- `COLORS`: Palet warna lantai, dinding, trim neon, 6 warna kulit karakter, 8 warna rambut, dan 10 warna baju pesta.
- `GENRES`:
  - `house`: `{ id: 'house', name: 'Electro House', bpm: 124, color: '#00f0ff', bassFreq: 55 }`
  - `hiphop`: `{ id: 'hiphop', name: 'Club Hip-Hop', bpm: 96, color: '#ffd700', bassFreq: 49 }`
  - `techno`: `{ id: 'techno', name: 'Neon Techno', bpm: 134, color: '#ff00aa', bassFreq: 65.4 }`

---

## 4. SPESIFIKASI `js/engine.js`
Implementasikan class `GameEngine` untuk mengatur canvas, kamera, input sentuh, dan render loop 60 FPS:

### Rumus Koordinat Isometrik:
- `gridToScreen(gx, gy)`:
  ```js
  const worldX = (gx - gy) * (CONFIG.TILE_W / 2);
  const worldY = (gx + gy) * (CONFIG.TILE_H / 2);
  return {
    x: (worldX + this.camera.x) * this.camera.zoom + this.width / 2,
    y: (worldY + this.camera.y) * this.camera.zoom + this.height / 2
  };
  ```
- `screenToGrid(sx, sy)`: Kebalikan dari `gridToScreen`, mengembalikan `{ gx, gy, tx: Math.floor(gx), ty: Math.floor(gy) }`.

### Kontrol Sentuh Tablet & Mouse:
- **Drag 1 Jari / Mouse**: Jika bergeser > 8px, geser kamera (`camera.x`, `camera.y`) dengan batas ruang.
- **Tap 1 Jari / Klik**: Jika bergeser <= 8px saat dilepas, panggil `onTileTap(tx, ty, worldX, worldY)`.
- **Pinch-to-Zoom (2 Jari)** & **Mouse Wheel**: Ubah `camera.zoom` mulus antara `minZoom` dan `maxZoom`.

### Urutan Layer Render:
1. Bersihkan layar dengan gradasi gelap klub (`#140c29` ke `#05030a`).
2. Terapkan transformasi kamera.
3. **Layer 1 (Dinding Belakang)**: Gambar dinding kiri-belakang dan kanan-belakang dengan panel gelap, garis LED neon yang berkedip mengikuti `audio.beatIntensity`, dan pintu masuk berpapan neon `"CLUB"` di `ENTRANCE_TILE`.
4. **Layer 2 (Lantai Grid)**: Gambar ubin papan catur glossy `14x14` (`#1b1630` dan `#221c3b`), lalu gambar item lantai datar (seperti LED Dance Tile) di atasnya.
5. **Layer 3 (Highlight Ubin)**: Gambar garis berlian isometrik hijau/merah/cyan saat ubin dipilih atau di-hover.
6. **Layer 4 (Entitas 3D Tersortir)**: Gabungkan semua furnitur 3D dan karakter, urutkan berdasarkan kedalaman `(gx + gy + (depthOffset || 0))`, lalu gambar agar karakter bisa berjalan rapi di depan maupun di belakang bar/sofa.
7. **Layer 5 (Hook Partikel & Spotlight)**: Siapkan pemanggilan fungsi render partikel/lampu sorot untuk Fase 3.

---

## 5. SPESIFIKASI `js/assets.js`
Buat modul `SpriteRenderer` berisi helper gambar isometrik (`drawIsoBox`, `drawIsoDiamond`, `drawGlow`) dan fungsi gambar untuk:
- **Furnitur**: `dance_tile` (LED berubah warna sesuai beat), `dj_booth_basic`, `dj_booth_pro`, `bar_classic`, `bar_tiki`, `bar_neon`, `sofa_lounge`, `vip_booth`, `speaker_stack` (woofer bergetar saat bass berbunyi), `palm_neon`, `disco_ball`, `neon_sign`, `velvet_rope`, `table_cocktail`, `arcade_machine`, `champagne_tower`.
- **Karakter (`drawCharacter`)**: Bayangan elips, proporsi chibi (kaki bergerak saat jalan, tangan naik saat menari), warna kulit/rambut/baju acak, aura emas untuk VIP, cincin merah untuk Troublemaker, seragam Staff, dan *thought bubble* ikon kebutuhan di atas kepala.

---

## 6. SPESIFIKASI `js/audio.js`
Buat class `ClubAudioEngine` memakai Web Audio API:
- **Step Sequencer 16-step** dengan *lookahead scheduling* (`currentTime + 0.1s`) agar tempo stabil di tablet.
- Ekspos `this.beatPhase` (`0.0 - 1.0`) dan `this.beatIntensity` (`1.0` meluruh ke `0.0` tiap ketukan) untuk sinkronisasi lampu dan speaker.
- **Instrumen Sintesis**: Kick, Snare, Hi-Hat (closed/open), Bassline, dan Chord Stab untuk 3 genre (`house`, `hiphop`, `techno`).
- **8 SFX Sintesis**: `sfxCash()`, `sfxPlace()`, `sfxClick()`, `sfxError()`, `sfxLevelUp()`, `sfxHypeDrop()`, `sfxVipArrive()`, `sfxKickOut()`.

---

## 7. SPESIFIKASI `js/main.js` & CARA TES LOKAL FASE 1
Inisialisasi engine, audio, dan layout awal klub (1 Basic DJ Booth, 1 Classic Bar, 4 LED Dance Tiles, 2 Speaker Stacks, 1 Lounge Sofa).

### Cara Tes Lokal di Termux setelah Fase 1 selesai:
```bash
cd ~/antigravityCli/Games/nightclub-city-web
python -m http.server 8080
```
Buka browser tablet ke `http://localhost:8080`. Pastikan:
- Tap "TAP TO OPEN CLUB" menyalakan musik klub.
- Ruangan isometrik, lampu neon, dan furnitur awal tampil tajam.
- Geser layar (pan), pinch zoom, dan tap ubin berfungsi tanpa error di console.