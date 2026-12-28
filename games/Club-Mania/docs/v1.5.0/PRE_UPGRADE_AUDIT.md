# PRE-UPGRADE AUDIT — Club Mania menuju v1.5.0 (Living Nightclub)

**Tanggal Audit:** 2026-12-28  
**Branch Kerja Terisolasi:** `feat/club-mania-v1.5.0` (bercabang dari `main` @ `211be43`)  
**Target Direktori:** `games/Club-Mania/` (portal DenzPlay dan game lain tidak disentuh)

---

## 1. Versi Aktual vs Ekspektasi

- **Versi aktual di kode (`js/version.js`):** `v1.3.0` (`Stable Build` — *Club Expansion & Live DJ*, 2026-12-26).
- **Catatan ketidakcocokan:** Prompt memperkirakan `v1.4.0 — Night Goals`, namun repo saat ini berada di `v1.3.0` (dan `README.md` masih mencantumkan `v1.2.0`, sedangkan `index.html` masih memuat `css/style.css?v=1.2.0`). Modul `js/nightGoals.js` dan `js/bridge.js` belum ada di `games/Club-Mania/js/`; integrasi DenzPlay menggunakan `../../../shared/denzplay-bridge.js`.
- **File tak terlacak yang dipertahankan:** `DenzPlay - File Pendukung.zip` dan `games/Club-Mania - 28DES2026.zip` tidak disentuh dan tidak di-commit.

## 2. Inventaris Sumber Kode Saat Ini

- **HTML/CSS:** `index.html` (610 baris), `css/style.css` (50 KB, sudah responsif multi-breakpoint).
- **Modul JS (24 file):**
  - Core & Rendering: `config.js`, `engine.js`, `assets.js`, `particles.js`, `transforms.js`, `menuBackdrop.js`, `version.js`
  - AI & Gameplay: `ai.js`, `pathfinding.js`, `gameplay.js`, `buildMode.js`, `catalog.js`, `socialSystem.js`, `djSystem.js`, `danceSystem.js`, `events.js`, `missions.js`, `progression.js`, `nightMode.js`, `wardrobe.js`, `venueSystem.js`
  - Persistence & Audio: `storage.js` (Schema `SUPPORTED_SAVE_VERSION = 2`), `audio.js`
  - Entrypoint: `main.js`
- **Tes Baseline:**
  - `node tests/baseline.mjs` → **6/6 PASS**
  - `node tests/astra_v2.mjs` → **5/5 PASS**

## 3. Analisis Fitur: Sudah Ada, Belum Lengkap, Duplikat, dan Perlu Ditingkatkan

| Area | Status Saat Ini (v1.3.0) | Celah / Kekurangan untuk v1.5.0 |
|---|---|---|
| **Karakter & Rig** | `assets.js` menggambar karakter prosedural sederhana dengan `drawCharacter()` (bouncing vertikal, 6 skin tone, 8 warna rambut, gaya rambut terbatas) | Belum ada modul `js/characters/*` berlapis (sepatu/kaki/pinggul/torso/lengan/leher/kepala/ekspresi/objek genggam), belum ada 16 gaya rambut, 20 outfit, 12 aksesori, 4 siluet tubuh, 8 arah hadap, atau penampilan deterministik persisten |
| **Animasi Prosedural** | Gerak jalan & dansa sederhana, belum ada state machine animasi penuh | Perlu 31 state animasi (`IDLE`, `WALKING`, `TALKING`, `DRINKING`, `EATING`, `DJ_PERFORMING`, `CLEANING`, `SERVING`, dll.) berbasis delta-time dengan blending halus tanpa snapping |
| **Sistem Dansa** | 8 gerakan dansa di `danceSystem.js`, Follow My Dance & Dance Battle | Perlu diperluas menjadi 12+ rutinitas dansa orisinal dengan pola gerak tangan/kaki/pinggul/torso/kepala sinkron BPM, reservasi posisi dansa (personal space), dansa pasangan/grup, dan reaksi crowd terhadap DJ |
| **Utility AI & Kebutuhan NPC** | 10 kepribadian + 3 tamu reguler (`Nara`, `Bayu`, `Sela`), `scoreActivities()` dasar | Perlu kebutuhan lengkap (`hunger`, `thirst`, `energy`, `happiness`, `social`, `entertainment`, `patience`, `budget`, `comfort`, `mood`), 14 kategori NPC, cooldown & hysteresis, serta anti-loop |
| **Kehidupan Sosial** | Relasi artis & memori 3 reguler | Perlu graf relasi antar-tamu (`STRANGER` → `CLOSE_FRIEND` / `REGULAR_GROUP` / `RIVAL`), grup percakapan 2–4 tamu dengan reservasi posisi, maksimal 3 balon dialog serentak tanpa tumpang tindih, dan indikator tamu kembali |
| **Staf Aktif** | Bartender, Waiter, Bouncer, Promoter, Cleaner, DJ, Owner ada secara dasar | Perlu animasi tugas yang terlihat jelas (mixing/shaking, membawa baki, menyapu/mengepel, mengawal, menyambut, DJ hands/headphones) yang terikat langsung ke event gameplay tanpa transaksi ganda |
| **Interior & Furnitur** | Tier 1 (6×6), Tier 2 (8×8), Tier 3 (14×14) sudah ada di `config.js` | Area luar tier 1/2 masih tampak gelap kosong; perlu batas arsitektural rapi, 15 item dekorasi baru (tanaman, neon sign, disco ball, photo booth, velvet rope, dll.), serta preset layout opsional dengan preview/konfirmasi/undo |
| **Pencahayaan & Kamera** | 4-zone soft spotlight dasar, zoom lerp & tombol fit `⌖` | Perlu 8 preset pencahayaan (`Neon Pulse` s/d `Crystal Ice`), pengaturan `reducedMotion` / `reducedLighting` / `disableParticles` / `lowPower`, preset kamera (`OVERVIEW`, `GAMEPLAY`, `CLOSE-UP`, `FOLLOW OWNER`, `CINEMATIC`), dan perbaikan depth sorting |
| **UI Interaksi Tamu** | Tap tamu langsung memicu aksi khusus (serve/escort) | Perlu kartu info tamu kompak saat tamu diketuk (potret, kebutuhan, relasi, riwayat kunjungan, aksi: Greet, Chat, Offer Drink, Invite to Dance, Send to VIP, Take Photo) dengan efek gameplay & cooldown nyata |
| **Performa & Save** | Floor caching dasar & save schema v2 | Perlu preset grafis (`LOW`, `MEDIUM`, `HIGH`, `AUTO`), particle/object pooling, staggered AI updates, save schema v3 (tetap kompatibel mundur dengan v1/v2 & akun DenzPlay) |

## 4. Prinsip Perlindungan

1. Tidak mengubah satu pun file di luar `games/Club-Mania/`.
2. Mempertahankan seluruh sistem kerja existing: `DenzPlayAuth`, `DenzPlaySaveManager`, `OrderPipeline`, `NightModeManager`, `VenueManager`, `WardrobeManager`, `DJManager`, `MissionManager`, `EventManager`.
3. Menjaga semua 11 tes baseline (`baseline.mjs` + `astra_v2.mjs`) tetap 100% lulus sepanjang pengembangan.
