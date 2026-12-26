# PROJECT STATUS AUDIT — NIGHTCLUB CITY WEB

> **Diperbarui:** 2026-12-25 (Pasca-Astra V2 Fase 6.1–9 + 10-Tier DJ Booth + Pro DJ Portraits + Hourly Payroll + Day Report + Maps/Venues + Speech Bubbles + DeX UX)  
> **Direktori Proyek:** `/storage/emulated/0/AntigravityCLI/games/nightclub-city-web/`  
> **Stack:** 100% Vanilla HTML5 Canvas 2D + CSS3 + ES6 Modules (0 dependensi eksternal)  
> **Commit Terakhir Kode:** `c739ed4`

---

## 1. Struktur Folder & Daftar File

- `index.html` — DOM utama, HUD (termasuk `#stat-day`), Dock 7 tombol (`SHOP`, `BUILD/MOVE`, `DJ DECK`, `WARDROBE`, `STAFF`, `MAPS`, `GOALS`), semua Drawer & Modal (`?v=7` cache-busting).
- `start.sh` — Peluncur HTTP server lokal port `8080` (Python/Node fallback).
- `css/style.css` — Tema neon gelap, safe-area tablet, Samsung DeX scrollable modals (`flex: 1 1 auto; min-height: 0; overflow-y: auto`), Polaroid selfies, DJ portraits.
- `js/` (22 modul ES6):
  - `config.js` — Grid 14×14, tile 68×34, `STARTING_CASH: 800`, `DAY_DURATION_SEC: 180`, `PAYROLL_INTERVAL_SEC: 45`, 5 genre (`house`, `hiphop`, `techno`, `electronic`, `progressive`).
  - `catalog.js` — 24 item furnitur (harga rebalanced ~1.8×–2.5×), `DJ_BOOTH_TIERS` (10 level `2×1 → 4×2`), `FOOD_MENU`, 5 tipe staff + `hourlyWage`.
  - `transforms.js` — Single source of truth footprint, kursi dining (`facing`), pusat meja bundar & `plateAnchors`.
  - `assets.js` — `SpriteRenderer` (sofa plush, dining, 10 tingkat visual DJ Booth, karakter berlapis + speech bubbles, LRU static sprite cache 64 entri, Polaroid/DJ portrait renderer).
  - `audio.js` — `ClubAudioEngine` (16-step sequencer 5 genre, 11 SFX, pause).
  - `pathfinding.js` — A\* 14×14 (`findPathResult`: `ARRIVED|FOUND|UNREACHABLE|EXHAUSTED`, flood-fill `isConnectedToEntrance`).
  - `particles.js` — Object pool 250 partikel, floating text, viral burst, camera flash, 3 spotlights.
  - `engine.js` — `GameEngine` (DPR, pan/tap/pinch/wheel, `wallSlope` 0.5 Famous Board, floor puddles, venue palettes, rain, pause).
  - `buildMode.js` — Shop drawer, PLACE/EDIT, 4-way rotation, Single DJ Booth lock + `upgradeDjBooth()` (validasi ruang & auto-nudge), `releaseFurnitureOccupants()`, DJ Hype bonus.
  - `wardrobe.js` — `WardrobeManager`, animated 120×120 preview, 6 hair, 7 outfits + perks, 5 accessories.
  - `socialSystem.js` — 10 Personalities, 3 Regulars (`Nara`, `Bayu`, `Sela`) + memory, `scoreActivities()`, Artist Relations (6 tier), `OrderPipeline`, `IncidentManager`.
  - `djSystem.js` — 6 Pro DJs (`Raka`, `Vexa`, `Kairo`, `Luna`, `Zenith`, `Aurora`) dengan portrait avatar, `hourlyRate` (`$220–$1,100/hr`), `hypeBonus` (`+25..+160`), shift timer `180s`, 3 skill branches, Ultimate Gauge `0–100`.
  - `danceSystem.js` — 8 Dance Moves, `Follow My Dance` (5 milestone `3..20+` penari unik), & 4-Zone Rhythm `Dance Battle`.
  - `venueSystem.js` — 3 Distrik / Maps (`Peron Senja`, `Dermaga Kaca` +20% Dining/Drink, `Atap Arunika` +25% VIP/Celebrity).
  - `ai.js` — `CrowdManager` (Owner Avatar, 4 Tiers, Ultra-rare `1M+` ~3%, Dance Centering & Combos, Sick/Puddles, Overstayers, Dining/Sofa seating, Active Staff + Cleaner, Speech Bubbles).
  - `gameplay.js` — Screen-space tap hitbox (`getPatronAtScreen`), DJ Deck (Booth Upgrade + 5 Genres + Hype Drop + Pro DJ Portraits), Staff (`HIRE` + `FIRE -1` + Payroll/hr), Dance & Battle modals, Maps/Venues modal.
  - `nightMode.js` — Mode Malam "Kereta Terakhir" + `simulateNightStrategy()`.
  - `progression.js`, `missions.js` (18 misi), `events.js` (4 event + Viral Boost), `storage.js` (atomic staging, validatePayload, importLock, backup), `main.js` (Day Cycle `21:00→04:00`, Hourly Payroll, Night Report modal, Reviews/Selfies/Famous Board/Stats).
- `tests/baseline.mjs` (6 tes P0–Fase 6) & `tests/astra_v2.mjs` (5 tes Fase 6.1–9 + 10-Tier DJ Booth + Ekonomi).

---

## 2. Daftar Fitur yang SUDAH Berjalan (Terverifikasi Node 12/12 PASS)

- **Core, Build, Dining, Active Staff & Social:** Fase 0–5, P0/P1, Fase 5.1, Fase 6 (Night Mode Kereta Terakhir), Fase 6.1 (`wallSlope === 0.5`), Fase 7 (10 Personalities, Nara/Bayu/Sela, Cleaner, Incidents, OrderPipeline), Fase 8 (6 Pro DJs + Portrait + Hourly Rate + Hype Bonus + 5 Genres + Ultimates), Fase 9 (8 Dance Moves + Follow My Dance + Dance Battle).
- **Single 10-Tier DJ Booth:** Hanya 1 booth utama (tidak bisa beli duplikat / tidak bisa dijual), upgrade `Lv 1 → Lv 10` (`2×1 → 2×2 → 3×2 → 4×2`, +20 hingga +500 Hype), migrasi otomatis save lama `dj_booth_pro → Lv 4`.
- **Ekonomi Harian & Gaji Staff:** Modal awal New Club `$800`, harga furnitur rebalanced, gaji staff per jam (`Cleaner $25/hr`, `Bartender $40/hr`, `Waiter $45/hr`, `Security $55/hr`, `Promoter $65/hr`, dipotong tiap 45s) + tombol `FIRE -1`, jam klub `DAY X • 21:00→04:00`, dan modal **Night Report** saat ganti hari.
- **Maps / Venues (`MAPS` di dock bawah):** 3 distrik playable (*Peron Senja*, *Dermaga Kaca*, *Atap Arunika*) dengan palet ruangan & bonus ekonomi masing-masing.
- **UX & Sosial:** Balon percakapan NPC (`HEY! WATCH IT!`, `SECURITY!!`, `THIS BEAT IS FIRE!`, dll.), foto selfie Polaroid di `Reviews & Selfies` + `Famous Board`, dan scroll modal responsif untuk Samsung DeX + Firefox.

---

## 3. Fitur yang BELUM Dieksekusi (Rencana Lanjutan)

1. **Fase 10 Visual Eksterior Mendalam:** Siluet jendela kaca besar dengan skyline gedung & animasi rangkaian kereta melintas di luar ruangan.
2. **Fase 12 — Google Login, VPS & Cloud Save:** Butuh backend/VPS, domain, dan Google OAuth Client ID.
3. **Fase 13 — Daily Login & Weekly Exclusive Event Online:** Butuh jam server dari Fase 12.
4. **Fase 14 — Teman & Multiplayer Asinkron:** Butuh backend akun dari Fase 12.
5. **Fase 15 — Benchmark Soak Test 15 Menit & Profiling Perangkat Fisik.**

---

## 4. Schema `localStorage` (`nightclub_city_web_v1`, `version: 2`)
Menyimpan: `cash`, `totalEarned`, `level`, `xp`, `rating`, `currentGenre`, `placedItems` (`uid`, `id`, `gx`, `gy`, `rotation`, `rotated`, `upgradeLevel`), `avatar` + `unlockedWardrobe`, `staffCounts` (`bartender` max 6, `waiter` max 6, `bouncer` max 5, `promoter` max 5, `cleaner` max 4), `missionProgress`, `claimedMissions`, `stats`, `famousBoard`, `reviews`, `regularMemories`, `artistRelations`, `dj` (termasuk `shiftRemaining`), `dance`, `dayNumber`, `dayTime`, `dailyLedger`, `venues`, `nightMode`, `muted`, `timestamp`.
