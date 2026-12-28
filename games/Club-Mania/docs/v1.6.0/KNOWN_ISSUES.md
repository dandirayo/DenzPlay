# KNOWN ISSUES — Club Mania v1.6.0 (Business Empire)

1. **Label Portal Eksternal (`js/games-data.js:21`):** Portal DenzPlay masih mencantumkan `'v1.3.0'` karena berada di luar `games/Club-Mania/` dan sesuai aturan tidak dimodifikasi. Rincian perubahan minimum tercatat di `docs/v1.5.0/PORTAL_VERSION.md`.
2. **Playwright Visual QA:** Belum dijalankan pada Termux Android ARM64; disarankan uji visual manual di Chrome tablet/desktop sebelum mempromosikan channel `Preview` → `Stable Build`.
3. **File Arsip Tak Terlacak:** `DenzPlay - File Pendukung.zip` dan `games/Club-Mania - 28DES2026.zip` milik pengguna tetap dipertahankan dan tidak di-commit.
