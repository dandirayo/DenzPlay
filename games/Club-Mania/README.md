# CLUB MANIA — Nightclub Tycoon & DJ Simulator

**Versi:** `v1.7.0` (`Preview` — *Celebrity Lifestyle*)  
**Engine:** HTML5 Canvas 2D + Web Audio API (100% web, tanpa instalasi)  
**Platform:** HP, Tablet, Samsung DeX & Desktop

## Ringkasan

**Club Mania** adalah game simulasi & tycoon klub malam isometrik 2:1 di browser. Bangun lantai dansa dari nol, rekrut staf aktif, tingkatkan DJ booth hingga 10 tier, jalankan malam penuh event & dance battle, lalu ekspansi ke tiga distrik kota.

## Fitur Utama

- **Cinematic Main Menu & Auto-Versioning**: Latar klub animasi live, navigasi sentuh & keyboard, modal *Patch Notes*, dan versi terpusat di `js/version.js`.
- **Dunia Isometrik 2:1 (60 FPS)**: Grid klub 14×14, eksterior kota ortografis 2:1, mode bangun (*Build Mode*), furnitur, dan tombol *fit camera* (`⌖`).
- **3 Distrik / Venue**:
  - **Atap Arunika** (`assets/venues/atap_arunika.jpg`) — rooftop skyline lounge.
  - **Dermaga Kaca** (`assets/venues/dermaga_kaca.jpg`) — paviliun kaca tepi air berkapasitas VIP.
  - **Peron Senja** (`assets/venues/peron_senja.jpg`) — mega club bergaya industrial transit-hall.
- **Sistem DJ & Musik**: 10 tier DJ Booth 2×1 dengan efek CO2/laser/cosmic, 6 Pro DJ dengan tarif per jam, 5 genre musik, *Ultimate Gauge*, dan Web Audio synthesizer.
- **Crowd AI & Kehidupan Sosial**: A* pathfinding, 10 kepribadian tamu, 3 pelanggan tetap dengan memori persisten (*Nara*, *Bayu*, *Sela*), 8 *Dance Moves* + *Rhythm Battle*, serta insiden klub & staf kebersihan.
- **Siklus Malam, Ekonomi & Progresi**: Siklus `21:00–04:00`, *Night Report*, payroll staf per jam, misi harian, *Kitchen & Dining*, *Owner Wardrobe*, mode *Night Shift: Kereta Terakhir*, dan auto-save (`localStorage`).

## Menjalankan Secara Lokal

### Lewat Portal DenzPlay (Direkomendasikan)

Dari root repository `DenzPlay`:

```bash
node server.mjs
```

Buka `http://127.0.0.1:8085` lalu klik **Play Club Mania**.

### Standalone (Langsung Folder Game)

Dari folder `games/Club-Mania`:

```bash
bash start.sh
```

Buka `http://localhost:8080` di browser.

## Menjalankan Pengujian

```bash
node games/Club-Mania/scripts/sync-version.mjs --check
node tests/baseline.mjs
node tests/astra_v2.mjs
node tests/v150_regression.mjs
node tests/v160_business_empire.mjs
node tests/v170_celebrity_lifestyle.mjs
```

## Paket Arsip & Dokumentasi v1.7.0

- Dokumentasi lengkap tersedia di `docs/v1.7.0/`, `docs/v1.6.0/`, dan `docs/v1.5.0/`.
- **Paket Update Portal + Game (Direkomendasikan untuk DenzPlay):** `dist/DenzPlay-Club-Mania-v1.7.0-Update.zip` (mengganti folder game saja tidak memperbarui template `/profile` portal).
- **Paket Game Mandiri:** `dist/Club-Mania-v1.7.0.zip` dan `dist/Club-Mania-v1.7.0.html`.

## Riwayat Versi

- **v1.7.0** (*2026-12-28*) — *Celebrity Lifestyle*: perbaikan P0 sinkronisasi versi DenzPlay (`/profile`, katalog, manifest, bridge), Fame 0–100, 8 artis fiktif orisinal, 3 acara khusus (`Lounge Sessions`, `Guest DJ Night`, `Spotlight Dinner`), dan Famous Board 3 tab (`Artis`, `Agenda`, `Kenangan`).
- **v1.6.0** (*2026-12-28*) — *Business Empire*: `EconomyEngine` ledger tunggal, persediaan rata-rata tertimbang (minuman & makanan), strategi harga 85/100/120%, promo malam Tier 2+, jalur pemulihan kas $0, dan Panel Bisnis 3-tab (Ringkasan, Kelola, Riwayat) dengan grafik 7 malam & rekomendasi data.
- **v1.5.0** (*2026-12-28*) — *Living Nightclub*: arsitektur karakter berlapis (`js/characters/*`), 31 state animasi prosedural, 12+ rutinitas dansa BPM, True 6×6/8×8/14×14 renderer, tempo santai 600s, gerbang Buka Klub, kontrol kecepatan `1×/1.5×`, Social Graph 6 tahap, 15+ dekorasi, 8 lighting presets & kartu interaksi tamu.
- **v1.3.0** (*2026-12-26*) — Progressive Club Expansion (Tier 1–3), Live DJ on Deck, 4-zone spotlights & Demo Mode gate.
- **v1.2.0** (*2026-12-25*) — Rebrand **CLUB MANIA**, Cinematic Main Menu, auto-versioning (`js/version.js`), dan modal Patch Notes.
- **v1.1.0** (*2026-12-25*) — Visual polish, DJ Booth 10-tier kompak 2×1, UI responsif multi-breakpoint, dan peta eksterior isometrik 2:1.
- **v1.0.5** (*2026-12-25*) — Astra V2 Social Life, 6 Pro DJ, Dance Battles, siklus malam `21:00–04:00`, dan 3 distrik.
- **v1.0.0** (*2026-12-25*) — Engine isometrik inti, Web Audio synth, A* pathfinding, Dining, Wardrobe, dan Night Shift Mode.
