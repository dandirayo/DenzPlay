# TEST REPORT — Club Mania v1.5.0

**Tanggal Pengujian:** 2026-12-28  
**Lingkungan:** Termux Android ARM64, Node.js v26.15.0, Python 3.14.11

## 1. Hasil Automated Test Suites (**27/27 PASS**)

| Suite | Perintah | Hasil | Cakupan |
|---|---|---|---|
| Syntax Check | `node --check js/*.js js/characters/*.js` | **PASS (0 error)** | Seluruh 33 modul ES |
| Baseline Core Suite | `node tests/baseline.mjs` | **6/6 PASS** | Save/load, korupsi & future-version guard, A* pathfinding, releaseFurnitureOccupants, rotasi meja makan, Night Shift sim |
| Astra V2 Suite | `node tests/astra_v2.mjs` | **5/5 PASS** | Famous Board wallSlope, 10 kepribadian + 3 reguler, 6 Pro DJ + 10-tier DJ Booth, 8 gerakan dansa + Follow My Dance + Battle |
| v1.5.0 Living Nightclub Suite | `node tests/v150_regression.mjs` | **16/16 PASS** | Variasi karakter, determinisme, 31 animasi, 8 arah, renderer 12-layer, 12+ dansa + reservasi + DJ drop, Social Graph 6 tahap + grup maks 3 balon, Utility AI + OrderPipeline, 15+ dekorasi, 8 lighting + 4 graphics presets, Layout Presets + Undo, True Tier Bounds (36/64/196 petak), Tempo 600s (5m=00:30, 10m=04:00, jeda 60s=0), migrasi `90/180 -> 300/600` idempoten, benchmark 300 frame, simulasi ekonomi multi-malam |

## 2. Hasil Simulasi Ekonomi Tempo Santai (600s/Malam, Seed 42)

| Profil Pemain | Total Dilayani (10 Malam) | Walkouts | Malam Pertama Mampu Tier 2 ($1.500) | Malam Pertama Mampu Tier 3 ($4.500) | Saldo Akhir |
|---|---|---|---|---|---|
| **Pasif** | 123 | 245 | Malam 2 | Malam 8 | $2.735 |
| **Aktif Serve** | 397 | 57 | Malam 1 | Malam 4 | $16.997 |
| **Sewa Staf (1 Bartender)** | 395 | 40 | Malam 1 | Malam 5 | $9.555 |

## 3. Verifikasi & Keterbatasan Visual Browser
- **HTTP Smoke Test:** `http://127.0.0.1:8085/games/Club-Mania/` dan `http://127.0.0.1:8080/` keduanya merespons `200 OK`.
- **Belum Diuji Otomatis:** Pengambilan screenshot Playwright lintas 10 resolusi (360×800 s/d 1920×1080) & video belum dijalankan karena biner Chromium/Playwright tidak tersedia secara native di Termux ARM64. Channel versi tetap **`Preview`** sampai uji visual browser selesai dilakukan.
