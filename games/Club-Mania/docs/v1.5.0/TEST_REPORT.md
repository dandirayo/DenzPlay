# TEST REPORT — Club Mania v1.5.0

**Tanggal Pengujian:** 2026-12-28  
**Lingkungan:** Termux Android ARM64, Node.js v26.15.0, Python 3.14.11

## 1. Hasil Automated Test Suites (100% Lulus)

| Suite | Perintah | Hasil | Cakupan |
|---|---|---|---|
| Syntax Check (seluruh JS) | `node --check js/*.js js/characters/*.js` | **PASS (0 error)** | Seluruh 33 modul ES |
| Baseline Core Suite | `node tests/baseline.mjs` | **6/6 PASS** | Save/load, korupsi & future-version guard, A* pathfinding, releaseFurnitureOccupants, rotasi meja makan, Night Shift sim |
| Astra V2 Suite | `node tests/astra_v2.mjs` | **5/5 PASS** | Famous Board wallSlope, 10 kepribadian + 3 reguler, 6 Pro DJ + 10-tier DJ Booth, 8 gerakan dansa + Follow My Dance + Battle |
| v1.5.0 Living Nightclub Suite | `node tests/v150_regression.mjs` | **12/12 PASS** | Variasi karakter (16 hair/20 outfit/14 NPC), determinisme, 31 animasi, 8 arah, renderer 12-layer, 12+ dansa + reservasi + reaksi DJ, Social Graph 6 tahap + grup obrolan maks 3 balon, Utility AI hysteresis + OrderPipeline, 15+ dekorasi, 8 lighting presets + 4 graphics presets, Layout Presets + Undo, migrasi save, benchmark 300 frame |

**Total Automated Assertions:** **23/23 PASS**

## 2. Keterbatasan QA Visual Browser (Playwright)
- Lingkungan Termux Android ARM64 ini tidak memiliki biner `chromium`/`playwright` terpasang, sehingga pengambilan screenshot otomatis 10 resolusi & rekaman video browser belum dilakukan di sesi ini.
- Karena alasan tersebut, channel versi di `js/version.js` secara sadar dipertahankan di **`Preview`** sampai uji visual browser asli selesai diverifikasi.
