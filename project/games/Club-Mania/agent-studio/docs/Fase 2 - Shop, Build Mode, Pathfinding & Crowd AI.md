# MASTER PROMPT — FASE 2 DARI 3: SHOP, BUILD MODE, A* PATHFINDING & CROWD AI
**Target Proyek:** Nightclub City Web (Lanjutan dari Fase 1)
**Direktori Kerja:** `antigravityCli/Games/nightclub-city-web/`

---

## 0. FILE BARU YANG HARUS DIBUAT & DIINTEGRASIKAN
Tambahkan 5 modul baru berikut di dalam `js/` dan hubungkan ke `engine.js` serta `main.js`:
```text
antigravityCli/Games/nightclub-city-web/js/
├── catalog.js      (Database 20 item furnitur & 3 jenis staff)
├── buildMode.js    (Mode bangun, pindah, jual, validasi tabrakan, hitung hype)
├── pathfinding.js  (A* Grid Pathfinder ringan 14x14)
├── ai.js           (FSM Pengunjung, VIP, Troublemaker & Staff)
└── gameplay.js     (Interaksi tap, DJ Deck, Hype Drop, Ekonomi)
```

---

## 1. SPESIFIKASI `js/catalog.js`
Ekspor `CATALOG_ITEMS` berisi minimal **20 item** dalam 5 kategori (`dance`, `bars`, `seating`, `decor`, `vip`). Format tiap item:
`{ id, name, category, cost, sellValue, unlockLevel, w, h, isFloor, hype, capacityBonus, incomeBonus, description, spriteKey }`.

Daftar minimal:
- **Dance (`dance`)**:
  1. `dance_tile` — LED Dance Tile ($80, 1x1, `isFloor: true`, +4 Hype, Lv 1)
  2. `dance_tile_pro` — Prism Holo Tile ($220, 1x1, `isFloor: true`, +12 Hype, Lv 3)
  3. `dj_booth_basic` — Starter DJ Booth ($300, 2x1, +20 Hype, Lv 1)
  4. `dj_booth_pro` — Cyber Pro DJ Rig ($1,200, 2x2, +65 Hype, Lv 4)
- **Bars (`bars`)**:
  5. `bar_classic` — Classic Neon Bar ($350, 2x1, +15 Hype, `incomeBonus: 20`, Lv 1)
  6. `bar_tiki` — Tropical Glow Bar ($750, 2x1, +30 Hype, `incomeBonus: 35`, Lv 2)
  7. `bar_neon` — Cyber Mixology Bar ($1,600, 3x1, +60 Hype, `incomeBonus: 55`, Lv 5)
  8. `champagne_tower` — Champagne Fountain ($900, 1x1, +40 Hype, `incomeBonus: 40`, Lv 4)
- **Seating (`seating`)**:
  9. `sofa_lounge` — Velvet Lounge Sofa ($200, 2x1, +10 Hype, `capacityBonus: 2`, Lv 1)
  10. `table_cocktail` — High-Top Cocktail Table ($150, 1x1, +8 Hype, `capacityBonus: 1`, Lv 1)
  11. `sofa_cyber` — LED Sectional Booth ($600, 2x2, +28 Hype, `capacityBonus: 4`, Lv 3)
- **Decor (`decor`)**:
  12. `speaker_stack` — Bass Speaker Stack ($180, 1x1, +12 Hype, Lv 1)
  13. `palm_neon` — Neon Palm Tree ($120, 1x1, +8 Hype, Lv 1)
  14. `velvet_rope` — Velvet Queue Rope ($60, 1x1, +5 Hype, Lv 1)
  15. `neon_sign` — "PARTY" Neon Pillar ($260, 1x1, +18 Hype, Lv 2)
  16. `disco_ball` — Ceiling Disco Rig ($500, 1x1, +35 Hype, Lv 3)
  17. `arcade_machine` — Retro Synth Arcade ($450, 1x1, +25 Hype, Lv 2)
- **VIP (`vip`)**:
  18. `vip_booth` — Gold VIP Lounge ($1,400, 2x2, +75 Hype, `capacityBonus: 3`, Lv 3)
  19. `vip_bar` — Private Bottle Service ($2,200, 2x1, +110 Hype, `incomeBonus: 90`, Lv 6)
  20. `vip_stage` — Spotlight Star Stage ($3,500, 2x2, +180 Hype, Lv 7)

Ekspor juga `STAFF_CATALOG`:
- `bartender`: Otomatis melayani minuman di bar (biaya dasar `$400`, maks 3).
- `bouncer`: Otomatis mengusir Troublemaker (biaya dasar `$500`, maks 2).
- `promoter`: Mempercepat kedatangan pengunjung +35% & tambah tiket masuk +$5 (biaya dasar `$600`, maks 2).

---

## 2. SPESIFIKASI `js/buildMode.js`
Implementasikan `BuildManager`:
- **Drawer Toko (`#drawer-shop`)**: Tampilkan kartu item berdasarkan tab kategori, lengkap dengan harga, bonus Hype, dan ikon gembok jika `level < unlockLevel`.
- **Mode Penempatan (`PLACE`)**:
  - Memilih item menampilkan bayangan transparan (*ghost preview*) di grid.
  - Tampilkan bar konfirmasi melayang ramah tablet: `[✓ PLACE]`, `[↻ ROTATE]`, `[✕ CANCEL]`.
  - Validasi batas grid dan tabrakan (item solid tidak boleh menumpuk item solid lain atau menutup `ENTRANCE_TILE`; item lantai seperti `dance_tile` boleh di bawah item lain).
- **Mode Edit (`EDIT`)**:
  - Tap furnitur yang sudah terpasang untuk menampilkan menu `[MOVE]`, `[SELL (+50% $)]`, `[CANCEL]`.
- **Hitung Hype & Kapasitas**: Jumlahkan semua bonus item + bonus variasi +15% jika klub memiliki minimal 1 DJ Booth, 1 Bar, 1 Sofa, dan 4 Dance Tiles.

---

## 3. SPESIFIKASI `js/pathfinding.js`
Buat **A* Grid Pathfinder** ringan di grid `14x14`:
- Item lantai (`isFloor: true`) tetap bisa dilewati (`0`), item solid memblokir grid (`1`).
- Gerakan 4 arah (Utara, Selatan, Timur, Barat) dengan heuristik jarak Manhattan.
- Jika target adalah objek solid (seperti Bar/Sofa), otomatis cari ubin kosong terdekat di sebelahnya (`getAdjacentWalkableTile`).
- Batasi iterasi maksimal 200 agar tidak pernah membuat lag di tablet.

---

## 4. SPESIFIKASI `js/ai.js`
Implementasikan `CrowdManager` dan entitas `Clubber` + `Staff`:
- **Spawning**: Pengunjung masuk dari `ENTRANCE_TILE` dan membayar tiket masuk (`$10 + Math.floor(hype / 10)`). Peluang muncul: VIP (8% jika ada `vip_booth` & Hype >= 40), Troublemaker (6% jika pengunjung >= 5), sisanya Pengunjung Biasa.
- **State Machine Pengunjung**:
  1. `ENTERING` -> masuk ke dalam ruangan.
  2. `DANCING` -> menari di Dance Tile selama 8-16 detik. Jika genre cocok dengan seleranya, kadang menjatuhkan tip `$5-$15` + XP.
  3. `SEEKING_DRINK` -> muncul ikon koktail, berjalan ke Bar -> `WAITING_BAR` (bisa di-tap pemain untuk layanan instan +50% tip, atau dilayani otomatis oleh Bartender).
  4. `SEEKING_SEAT` -> `RESTING` -> istirahat di Sofa/Meja, memulihkan kebahagiaan.
  5. `VIP_LOUNGING` -> duduk di VIP Booth dengan ikon Bintang Emas (tap untuk Bottle Service `+$150` & `+50 XP`).
  6. `TROUBLEMAKER` -> mengganggu pengunjung sekitar. Tap (atau biarkan Bouncer mendekat) untuk mengusirnya (`+$40` & `+30 XP`).
  7. `LEAVING` -> berjalan kembali ke pintu keluar lalu hilang.

---

## 5. SPESIFIKASI `js/gameplay.js`
- **Prioritas Tap Layar** (saat tidak di mode Build/Edit):
  1. Usir Troublemaker.
  2. Layani VIP (Bintang Emas).
  3. Layani Pengunjung Haus (ikon koktail).
  4. Tap DJ Booth -> buka `#modal-dj`.
- **DJ Deck (`#modal-dj`)**: Tombol ganti genre (`Electro House`, `Club Hip-Hop`, `Neon Techno`) dan tombol **`HYPE DROP!`** (cooldown 45 detik, efek 15 detik: menari 2x lebih cepat & tip 2x lipat).
- **Staff Modal (`#modal-staff`)**: Rekrut Bartender, Bouncer, Promoter dan tampilkan karakternya bekerja di dalam klub.

---

## 6. CARA TES LOKAL FASE 2
Refresh `http://localhost:8080` di browser tablet. Pastikan:
- Bisa buka SHOP, beli & pasang furnitur, pindah, dan jual kembali.
- Pengunjung datang, menari di lantai dansa, minta minum di bar, dan menghasilkan uang saat di-tap.
- DJ Deck bisa mengganti musik dan memicu Hype Drop.