# MASTER UPGRADE SPECIFICATION — VISUAL POLISH, COMPACT PRO DJ BOOTH, HYBRID ASSETS & SUPER RESPONSIVE UI
**Target Codebase:** `nightclub-city-web` (Astra V2, commit `c739ed4`)
**Direktori Kerja:** `/storage/emulated/0/AntigravityCLI/games/nightclub-city-web/`

---

## 0. ATURAN WAJIB (JAGA DESAIN CORE!)
- Pertahankan 100% seluruh mekanik core yang sudah jalan (10 Personalities, 3 Regulars, 6 Pro DJs, 5 Genres, Dance Battle, Night Mode Kereta Terakhir, 3 Maps/Venues, Dining/Staff/Cleaner, Day Cycle, Payroll, LocalStorage v1).
- Tetap **100% Vanilla HTML5 Canvas 2D + CSS3 + ES6 Modules** (0 dependensi eksternal).
- **Backward-Compatible Save:** Save lama di `localStorage` WAJIB tetap bisa dimuat tanpa error. Jika save lama punya DJ Booth berukuran `2x2`, `3x2`, atau `4x2`, normalisasi otomatis menjadi `2x1` (atau `1x2` jika `rotation % 2 === 1`) saat load agar ruang lantai kembali lega.
- Setelah semua perubahan selesai, jalankan `node tests/baseline.mjs` dan `node tests/astra_v2.mjs` dan pastikan 100% PASS.

---

## 1. PERBAIKAN TOTAL PINTU & ARSITEKTUR DINDING (`js/engine.js`)
Perbaiki `_renderWalls(ctx, state)` di `js/engine.js`:

1. **Presisi Pintu Masuk di Tile `ENTRANCE_TILE (0, 6)`:**
   - Ganti rentang pintu dari `ey .. ey + 1.3` menjadi **`ey + 0.06` sampai `ey + 0.94`** agar 100% sejajar dengan tile `(0, 6)` dan karpet masuk di depannya.
   - Hitung kemiringan dinding kiri persis: `const leftSlope = (d2.y - d1.y) / (d2.x - d1.x);` (nilai eksak `-0.5`).
   - Gambar **pintu klub 3D recessed** yang rapi:
     - Kusen luar metalik gelap (*gunmetal trim*) + rongga kusen dalam (*recessed jamb thickness*) agar pintu tampak menjorok masuk ke dinding, bukan stiker datar.
     - Daun pintu ganda (*double glass-and-steel club doors*) dengan garis pembatas tengah, handle krom/neon, dan kilau diagonal kaca.
     - Cahaya luar hangat/neon (*exterior glow*) dari celah atas/kaca pintu + trapezium *light spill* lembut yang jatuh tepat ke karpet merah-neon di tile `(0, 6)`.
2. **Papan Neon `CLUB` Sejajar Dinding (Tidak Miring/Tabrakan):**
   - Gambar papan neon di atas pintu menggunakan **`ctx.transform(1, leftSlope, 0, 1, 0, 0)`** (sama presisinya seperti *Famous Board* di dinding kanan).
   - Beri bingkai metalik tipis, border neon menyala yang bereaksi halus terhadap `state.beatIntensity`, dan teks `CLUB` (atau sub-label sesuai venue aktif) yang tajam dan 100% sejajar sudut dinding kiri.
3. **Detail Arsitektur Dinding (Halus & Elegan):**
   - Tambahkan garis panel akustik vertikal tipis setiap 2 tile di dinding kiri dan kanan (mengikuti grid isometrik) + cornice/lis atas dinding + bias lampu *wall-washer* lembut di bagian bawah dinding yang mengikuti palet venue aktif.

---

## 2. MEJA DJ 10 TIER: COMPACT `2×1`, MAKIN UPGRADE MAKIN KEREN!
Ubah `js/catalog.js`, `js/buildMode.js`, `js/storage.js`, `js/main.js`, `js/gameplay.js`, `js/assets.js`, dan `tests/astra_v2.mjs`:

### A. Kunci Footprint Ramping `2×1` di Seluruh 10 Level (`js/catalog.js`)
- Ubah semua entri di `DJ_BOOTH_TIERS` (Level 1 sampai Level 10) agar **tetap berukuran `w: 2, h: 1`** (tidak lagi membesar jadi `2×2`, `3×2`, atau `4×2`).
- Pertahankan progresi `hype` (`20 → 500`) dan `upgradeCost` (`0 → 18000`) yang ketat naik tiap level, perbarui `desc` tiap level agar mendeskripsikan peningkatan desain/teknologi visualnya.
- Update `js/buildMode.js` (`upgradeDjBooth()`): karena ukuran tetap `2×1`, upgrade selalu berhasil di posisi saat ini tanpa error kekurangan ruang; update juga toast & `gameplay.js` (`_renderDjBoothUpgrade()`) agar menampilkan preview visual tier saat ini + info upgrade visual level berikutnya.
- Tambahkan **Live Mini Canvas Preview (`140×90`)** di dalam `#dj-booth-upgrade-box` pada modal DJ Deck (`gameplay.js`) yang merender visual meja DJ level saat ini secara langsung (dan langsung berubah saat klik Upgrade).
- Update `js/main.js` & `js/storage.js`: saat memuat save lama yang punya `dj_booth_basic` dengan `w > 2` atau `h > 2`, otomatis rapikan ke `w: 2, h: 1` (atau `1, 2` jika `rotation % 2 === 1`).
- Update assertion dimensi DJ booth di `tests/astra_v2.mjs` agar menguji footprint compact `2×1` pada semua 10 tier.

### B. Evolusi Visual 10 Tier DJ Booth yang Super Keren (`js/assets.js`)
Rombak total `case 'dj_booth_basic' / 'dj_booth_pro'` di `js/assets.js` (mendukung penuh rotasi 4 arah `rot = 0..3`, tetap proporsional dalam `2×1`):
- **Lv 1 (Starter DJ Deck):** Meja obsidian matte dengan bevel krom atas, 2 vinyl turntable berputar lengkap dengan tonearm & titik strobe, mixer 2-channel di tengah dengan fader menyala, dan panel kaca depan dengan 6-bar LED EQ.
- **Lv 2 (Neon Club Booth):** Tambah strip neon underglow di dasar meja, sudut krom brushed, dan 2 monitor speaker miring di sisi kiri-kanan atas meja.
- **Lv 3 (Bassline Console):** Panel depan *smoked acrylic* melengkung dengan 8-bar mirrored spectrum analyzer + twin mini LED console lamp.
- **Lv 4 (Cyber Pro Rig):** Chassis titanium bersudut futuristik, dual CDJ jog wheel layar menyala berputar, laptop visualizer kecil di tengah, dan **rangka arch truss ramping** menempel rapi di sisi belakang meja.
- **Lv 5 (Holo Deck Station):** Tambah **pita gelombang suara holografis 3D (animated sine ribbon)** melayang tipis di depan kaca meja + dual cryo-cyan side speaker pod.
- **Lv 6 (Laser Truss Stage):** Dua tiang truss aluminium presisi di sudut belakang + **2 berkas laser volumetrik** tipis yang menyapu ke atas sinkron dengan BPM + moving-head mini spotlight.
- **Lv 7 (Synthwave Command):** Dinding **LED Matrix Backdrop** ramping di belakang DJ (grid synthwave + bar spektrum animasi) + 2 tabung plasma menyala di pinggir.
- **Lv 8 (Apex Mega Stage):** Alas **magnetic floating riser** tipis dengan cahaya neon di bawah meja (tetap dalam `2×1`) + **ring LED halo berputar** di atas DJ dengan titik cahaya mengorbit.
- **Lv 9 (Starlight Arena Rig):** Chassis obsidian & brushed gold mewah, 12-bar full-spectrum glass facade, 4 laser tersinkronisasi, dan efek semburan **CO2 cryo mist** lembut saat beat keras (`beat > 0.72`).
- **Lv 10 (Legend Cosmic Stage):** Flagship mahakarya — konsol sculpted obsidian-gold, **kristal/orb holografis kosmik berputar** di puncak arch belakang, 4 laser multi-warna, cincin aura emas, backdrop prisma EQ, dan partikel bintang halus.

---

## 3. UPGRADE ASET FURNITUR HD + HYBRID EXTERNAL SPRITE LOADER (`js/assets.js`)
1. **Hybrid PNG Sprite Loader (Siap Pakai Aset AI / Plugin):**
   - Buat folder `assets/sprites/` dan file `assets/sprites/manifest.json` (berisi daftar sprite opsional, default `{ "sprites": {} }`).
   - Tambahkan `ExternalSpriteLoader` di `js/assets.js`:
     - Memuat PNG secara non-blocking saat startup jika terdaftar di `manifest.json`.
     - Di `drawFurniture()`, jika PNG untuk `spriteKey` (dan rotasinya, atau auto-flip dari `r0`) sudah ter-load, render PNG tersebut tepat pada anchor isometrik tile-nya; jika tidak ada, gunakan HD procedural renderer.
     - Otomatis refresh `thumbnailCache` jika ada sprite eksternal yang baru selesai dimuat.
2. **Polish Visual HD pada Furnitur Lainnya di `js/assets.js`:**
   - **Bars (`bar_classic`, `bar_tiki`, `bar_neon`, `vip_bar`):** Tambah pijakan kaki logam (*brass/chrome footrail*), strip LED bawah counter (*under-counter glow*), permukaan meja mengilap (*specular highlight*), rak botol bertingkat warna-warni, cocktail shaker, dan gelas rapi.
   - **Kitchen Bar:** Tambah rangka kaca *sneeze guard* transparan dengan garis refleksi, lampu pemanas kuning hangat di atas piring tapas/sushi, dan panel depan stainless steel.
   - **Speaker Stack:** Tambah bingkai woofer miring sesuai wajah isometrik, grille mesh halus, port bass, dan cincin LED reaktif beat.
   - **Arcade Machine, Neon Sign, Champagne Tower, VIP Stage, Palm Neon, Disco Ball:** Tambah shading gradien 3-tone, bevel tepi, kilau kaca/logam, dan pantulan cahaya lantai yang lebih bersih.
   - Pastikan semua pembaruan tetap ter-cache di `staticSpriteCache` dan otomatis menghasilkan thumbnail Shop 100% seragam di `generateShopThumbnails()`.

---

## 4. SUPER RESPONSIVE UI & KAMERA ADAPTIF (`css/style.css`, `js/engine.js`, `js/main.js`)
Jadikan tampilan nyaman, lega, dan anti-tumpuk di SEMUA layar (HP Portrait, HP Landscape, Tablet Portrait/Landscape, Samsung DeX, hingga Desktop Ultrawide):

1. **Dynamic Responsive Camera Fit (`js/engine.js`):**
   - Tambahkan metode `fitCameraToViewport(force = false)` yang menghitung zoom ideal berdasarkan `Math.min(width, height)` dan area aman antara `#hud-top` dan `#hud-bottom`, lalu panggil saat initial load, `orientationchange`, dan saat jendela di-resize (dengan batas aman agar tidak mengganggu zoom manual pemain secara agresif).
   - Tambahkan tombol kecil **`⌖` (Center/Fit View)** di `.hud-controls` agar pemain di layar apa pun bisa langsung mereset kamera ke tengah klub dengan 1 ketukan.
2. **Multi-Breakpoint CSS Grid & Fluid Typography (`css/style.css`):**
   - Gunakan `clamp()` untuk ukuran font, padding, dan ukuran tombol agar mulus di semua resolusi.
   - **Desktop / Samsung DeX (`>= 1024px`):** Top HUD satu baris ramping, bottom dock melayang (*floating glass pill dock*) di tengah bawah dengan max-width proporsional, modal terpusat dengan lebar optimal (`min(720px, 92vw)`).
   - **Tablet (`641px – 1023px`):** Top HUD kompak, bottom dock full-width terbagi rata dengan target sentuh nyaman `>= 48px`.
   - **HP Portrait (`<= 640px` & `<= 420px`):**
     - `.hud-stats` menjadi **horizontal scrollable strip** satu baris (`flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none;`) agar HUD atas TIDAK membengkak menjadi 3 baris dan menutupi klub.
     - Tombol kontrol kanan atas tetap fixed & mudah dijangkau; bottom dock rapi dengan ikon + label ringkas (`min-width: 56px`).
     - Modal & Shop drawer otomatis menjadi **bottom sheet penuh** (`width: 100%; max-height: 82dvh; border-radius: 20px 20px 0 0;`) agar sangat enak dioperasikan dengan satu ibu jari.
   - **HP Landscape / Layar Pendek (`@media (max-height: 520px)`):**
     - Rampingkan `--hud-top-h` (`44px`) dan `--hud-bot-h` (`52px`), sembunyikan sub-teks sekunder di pill HUD, kecilkan padding dock & floating bar (`placement-bar`, `edit-bar`), dan batasi tinggi modal ke `90dvh` dengan body scrollable agar tidak terpotong.
   - Pastikan `env(safe-area-inset-*)` bekerja rapi di semua sisi (notch, camera punch-hole, gesture bar Android/iOS).

---

## 5. VERIFIKASI AKHIR
1. Jalankan pengecekan syntax ES6 di semua file `js/*.js`.
2. Jalankan `node tests/baseline.mjs` dan `node tests/astra_v2.mjs` — pastikan seluruh tes PASS.
3. Update cache-busting query string di `index.html` (`?v=8`) dan catat ringkasan perubahan di `docs/UPGRADE_STATUS.md`.