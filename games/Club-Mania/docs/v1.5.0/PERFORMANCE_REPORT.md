# PERFORMANCE REPORT — Club Mania v1.5.0

## Optimasi yang Diterapkan
1. **Static Floor & Background Gradient Caching:** lantai isometrik statis per tier/venue dan gradien latar di-cache ke offscreen canvas (`_floorCache`, `_bgGradCache`).
2. **Staggered Social AI Updates:** pembentukan grup percakapan dijalankan bertahap setiap `3.2s` alih-alih tiap frame.
3. **Bounded Data Structures:** `SocialGraph` dibatasi maks 160 edge & 80 profil tamu; `reviews` maks 25; `famousBoard` maks 20.
4. **Delta-Time Clamping & Graphics Presets:** `dt` dibatasi `<= 0.1s`; tersedia preset grafis `LOW`, `MEDIUM`, `HIGH`, `AUTO` serta toggle `reducedMotion`, `reducedLighting`, `disableParticles`, dan `lowPower`.

## Hasil Benchmark Terukur (Termux Android ARM64, Node.js v26.15.0)
Diukur melalui `node tests/v150_regression.mjs` (Test #12):
- **Beban Uji:** 300 frame simulasi + render karakter berlapis untuk **30 entitas serentak** (24 tamu + 6 staf dengan rig 12-layer penuh).
- **Total Waktu:** `109.9 ms`
- **Rata-rata per Frame (CPU JS + Canvas call overhead):** `0.366 ms/frame` (jauh di bawah anggaran `16.6 ms` untuk target 60 FPS).
- **Delta Memori Heap:** `+961 KB` (stabil, tanpa kebocoran tak terbatas).

> **Catatan Jujur:** Pengukuran di atas adalah benchmark CPU/Canvas-call headless di Node.js pada perangkat Android ARM64. Pengukuran GPU rasterization browser asli (FPS nyata di Chrome/Playwright pada 10 resolusi) belum dapat dijalankan di lingkungan Termux ini karena ketiadaan biner Chromium/Playwright.
