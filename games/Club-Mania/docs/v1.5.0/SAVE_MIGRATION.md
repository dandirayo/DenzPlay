# SAVE MIGRATION & DATA INTEGRITY — Club Mania v1.5.0

## Pemisahan Versi Aplikasi vs Skema Save
- **Versi Aplikasi (`js/version.js`):** `v1.5.0` (`Living Nightclub`, channel `Preview`)
- **Versi Skema Save (`js/storage.js`):** `SUPPORTED_SAVE_VERSION = 2` (dengan field aditif opsional v1.5.0: `socialGraph`, `visualSettings`).

## Kompatibilitas & Perlindungan Data
- Save lama v1 (`rotated: true/false`) otomatis dimigrasi murni menjadi v2 (`rotation: 0..3`) tanpa memutasi payload asli.
- Save v2 dari v1.2.0 / v1.3.0 tetap dimuat 100% utuh; jika `socialGraph` atau `visualSettings` belum ada, sistem otomatis menginisialisasi nilai default yang aman.
- Save dengan versi masa depan (`version > SUPPORTED_SAVE_VERSION`) atau JSON rusak ditolak dengan aman tanpa menimpa save yang sudah valid (`readOnlyFutureVersion = true`).
- Integrasi `DenzPlaySaveManager` dan isolasi akun DenzPlay vs mode Demo tetap dipertahankan penuh (`gameVersion: '1.5.0'`).
- Terverifikasi lewat `tests/baseline.mjs` (P0-1, P0-2) dan `tests/v150_regression.mjs` (Test #11).
