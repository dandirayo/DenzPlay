# TEST REPORT & PROJECT STATUS — Club Mania v1.7.0 (Celebrity Lifestyle)

**Tanggal:** 2026-12-28  
**Branch:** `feat/club-mania-v1.7.0`  
**Versi:** `v1.7.0 Preview · Celebrity Lifestyle`

## 1. Lulus (42/42 Automated Tests + Anti-Hardcode Test)
- `node games/Club-Mania/scripts/sync-version.mjs --check`: **PASS** (`v1.7.0` sinkron di `manifest/games.json` & `index.html`).
- **Tes Anti-Hardcode (`1.7.1-test.1` → pulih `1.7.0`):** **PASS** (seluruh label aktif mengikuti otomatis tanpa edit manual).
- `node tests/baseline.mjs`: **6/6 PASS**
- `node tests/astra_v2.mjs`: **5/5 PASS**
- `node tests/v150_regression.mjs`: **16/16 PASS**
- `node tests/v160_business_empire.mjs`: **9/9 PASS**
- `node tests/v170_celebrity_lifestyle.mjs`: **6/6 PASS** (Single Source of Truth, 8 artis orisinal, Fame 0–100 clamp `-3..+6`, contoh kas `$851 - $100 + $160 + $25 = $936` & batal refund penuh `$851`, konflik 1 slot acara vs promo v1.6, privasi foto & cooldown, simulasi 20-seed × 10 malam dengan & tanpa acara = `$0` selisih kas).
- **HTTP Smoke Test:** `200 OK` pada `http://127.0.0.1:8085/profile`, `js/main.js`, `js/games-data.js`, `manifest/games.json`, dan `games/Club-Mania/js/celebritySystem.js`.

## 2. Gagal
- **0 tes gagal.**

## 3. Belum Diuji Otomatis
- Tangkapan layar Playwright lintas viewport (`360×800` s/d `1920×1080`, termasuk `1536×864`) pada Chromium/Firefox fisik belum dapat dijalankan di lingkungan Termux ARM64 ini. Channel versi tetap dipertahankan di **`Preview`**.
