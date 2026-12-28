# TEST REPORT — Club Mania v1.6.0 (Business Empire)

**Tanggal:** 2026-12-28

## 1. Lulus (36/36 Automated Tests)
- `node --check js/*.js js/characters/*.js` — **0 syntax errors** (34 modul ES).
- `node tests/baseline.mjs` — **6/6 PASS**.
- `node tests/astra_v2.mjs` — **5/5 PASS**.
- `node tests/v150_regression.mjs` — **16/16 PASS** (termasuk True 36/64/196 Tier Bounds & Tempo 600s).
- `node tests/v160_business_empire.mjs` — **9/9 PASS** (termasuk uji angka wajib `$800 → $705`, remainder weighted-average, idempotency & refund cap, pricing 85/100/120%, pemulihan kas $0, auto-restock 1×/malam & promo Tier 2+, migrasi save lama `partialHistory`, simulasi 20-seed × 4 strategi, dan benchmark 8/14/24 tamu).
- HTTP Smoke Test (`http://127.0.0.1:8085/games/Club-Mania/` & `http://127.0.0.1:8080/`): **`200 OK`**.

## 2. Gagal
- **0 tes gagal.**

## 3. Belum Diuji di Lingkungan Ini
- Uji visual Playwright lintas 7 resolusi (`360×800` s/d `1920×1080`) dan tangkapan layar browser fisik karena biner Chromium/Playwright tidak tersedia secara native di Termux ARM64. Karena itu versi tetap pada channel **`Preview`** (`v1.6.0 Preview · Business Empire`).
