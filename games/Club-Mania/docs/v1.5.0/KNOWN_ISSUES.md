# KNOWN ISSUES & REMAINING IMPROVEMENTS — Club Mania v1.5.0

1. **Verifikasi Visual Browser (Playwright / Chromium):**
   - Belum dijalankan di lingkungan Termux Android ARM64 karena tidak tersedianya biner Chromium/Playwright native. Disarankan menjalankan uji visual lintas resolusi (360×800 s/d 1920×1080) di perangkat desktop atau Android Chrome lokal sebelum mengubah channel `Preview` menjadi `Stable Build`.
2. **UI Preset Tata Ruang (`LayoutPresetManager`):**
   - Logika `previewPreset()`, `confirmPreset()`, `cancelPreview()`, dan `undoLastPreset()` sudah terpasang dan teruji penuh di `js/layoutPresets.js` (`window.nightclubApp.layoutPresets`), dan siap ditambahkan tombol pintasan UI khusus di modal Build/Expand pada rilis patch berikutnya.
3. **File Arsip Tak Terlacak di Root Repo:**
   - File `DenzPlay - File Pendukung.zip` dan `games/Club-Mania - 28DES2026.zip` milik pengguna tetap dipertahankan dan tidak disentuh maupun di-commit.
