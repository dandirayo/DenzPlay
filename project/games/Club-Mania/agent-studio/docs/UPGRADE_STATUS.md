# UPGRADE STATUS — NIGHTCLUB CITY WEB (ASTRA V2)

> **Diperbarui:** 2026-12-25  
> **Root Proyek:** `/storage/emulated/0/AntigravityCLI/games/nightclub-city-web/`  
> **Snapshot Rollback Pra-Astra-V2:** `/data/data/com.termux/files/home/.gemini/antigravity-cli/brain/cf3ae8b2-5adf-435a-9fda-5dc178345527/scratch/snapshot-pre-astra-v2/`  
> **Commit Kode Terbaru:** `c739ed4`

---

## Ringkasan Checkpoint

| Tahap | Status | Bukti |
|---|---|---|
| **P0 & P1 + Fase 5.1 + Fase 6 (Kereta Terakhir)** | **TERBUKTI LULUS** | `node tests/baseline.mjs` (6/6 PASS), commit `8ce3a80` |
| **Playtest Fixes & Social Life (VIP hitbox, Dining/Sofa, Dance Combos, Sick/Overstayer, Ultra-rare 1M+, Polaroid Selfies)** | **TERBUKTI LULUS** | `d92736d`, `444bc33` |
| **Astra V2 Fase 6.1–9 (Famous Board `wallSlope 0.5`, 10 Personalities, Nara/Bayu/Sela, Cleaner, Incidents, 6 Pro DJs, 5 Genres, 8 Dance Moves & Battle)** | **TERBUKTI LULUS** | `node tests/astra_v2.mjs` (5/5 PASS), commit `b8c6990` |
| **Single 10-Tier DJ Booth + Pro DJ Portraits/Hourly + Day Cycle Night Report + Rebalanced Economy + Hourly Staff Payroll (`FIRE -1`)** | **TERBUKTI LULUS** | `node tests/astra_v2.mjs` PASS, commit `44fca54` |
| **UX DeX/Firefox Scroll Fix + DJ Deck Guard + Maps/Venues Dock (3 Distrik) + NPC Speech Bubbles** | **TERBUKTI LULUS** | `c739ed4`, 0 missing DOM targets, 24/24 syntax OK |
| **Fase Visual Polish: Pintu 3D & Wall Panels + Compact `2×1` 10-Tier DJ Booth + Live Preview + HD Sprites & Hybrid PNG Loader + Super Responsive UI & Adaptive Camera (`⌖`)** | **TERBUKTI LULUS** | `node tests/baseline.mjs` (6/6), `node tests/astra_v2.mjs` (5/5), `?v=8` |
| **Multi-Agent Studio + Exterior District Backdrops (3 Maps: Peron Senja, Dermaga Kaca, Atap Arunika via Nano Banana + Parallax & Venue Preview)** | **TERBUKTI LULUS** | `baseline.mjs` (6/6), `astra_v2.mjs` (5/5), HTTP 200 3/3 JPG, `?v=9` |
| **Fase 7 (`v1.2.0`): Rebrand `CLUB MANIA`, Cinematic Main Menu (Live Club Canvas, `[ ▸ ]` Brackets, Touch+Keyboard Nav, Patch Notes) & Auto-Versioning (`js/version.js`)** | **TERBUKTI LULUS** | `baseline.mjs` (6/6), `astra_v2.mjs` (5/5), 0 missing DOM IDs, `?v=1.2.0` |

## Belum Dieksekusi
- Visual eksterior jendela kaca + animasi kereta melintas (Fase 10 art pass).
- Backend online: Fase 12 (Google Login/VPS/Cloud Save), Fase 13 (Daily/Weekly Online Events), Fase 14 (Async Friends), dan Fase 15 (15-min physical soak benchmark).

## Cara Rollback
- `git reset --hard b8c6990` (sebelum rebalance ekonomi & venues) atau `git reset --hard e85fee9` (sebelum Astra V2).
