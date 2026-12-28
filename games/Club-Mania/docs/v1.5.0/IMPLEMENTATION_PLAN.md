# IMPLEMENTATION PLAN — Club Mania v1.5.0 (Living Nightclub)

Dokumen ini merangkum arsitektur implementasi aktual untuk peningkatan **Club Mania v1.5.0 — Living Nightclub** di `games/Club-Mania/`.

## Struktur Modul Baru & Diperbarui

- `js/characters/`
  - `characterAppearance.js` — 16 gaya rambut, 10 warna rambut, 8 warna kulit, 20 kombinasi outfit, 8 sepatu, 12 aksesori, 8 ekspresi wajah, 4 siluet tubuh dewasa, 14 kategori NPC, generator deterministik & anti-duplikat grup.
  - `characterPoses.js` — 31 state animasi prosedural & 12+ rutinitas dansa sinkron BPM.
  - `characterAnimator.js` — State machine berbasis delta-time dengan blending eksponensial halus, kedipan acak, mikro-perilaku idle, dan orientasi 8 arah.
  - `characterExpressions.js` — Mata ekspresif, alis, blush, dan sinkronisasi gerak mulut.
  - `characterAccessories.js` — 12 aksesori & objek genggam (gelas koktail, shaker, baki, ponsel, pel, uang tunai, botol VIP).
  - `characterEffects.js` — Bayangan kontak lantai, rim light, indikator bintang tamu reguler/kembali, dan balon dialog kompak.
  - `characterRenderer.js` — Renderer berlapis 2.5D + `renderPortrait()` untuk kartu tamu.
- `js/socialSystem.js` — `SocialGraph` (6 tahap relasi, bounded storage), `ConversationGroupManager` (grup 2–4 tamu, giliran bicara, batas maks 3 balon dialog non-tumpang tindih), dan `scoreActivities()` dengan cooldown & hysteresis.
- `js/danceSystem.js` — 12 rutinitas orisinal (`V15_DANCE_ROUTINES`), preferensi dansa per kepribadian, reservasi posisi dansa (personal space), dan reaksi crowd saat DJ Drop.
- `js/lightingSystem.js` — 8 preset pencahayaan dinamis, 4 preset grafis (`LOW`, `MEDIUM`, `HIGH`, `AUTO`), haze atmosfer, refleksi disco ball, serta opsi aksesibilitas.
- `js/layoutPresets.js` — Preset tata ruang opsional untuk Tier 1–3 dengan preview, kalkulasi biaya, konfirmasi eksplisit, dan Undo.
- `js/catalog.js`, `js/assets.js`, `js/engine.js`, `js/ai.js`, `js/gameplay.js`, `js/main.js`, `js/storage.js`, `js/version.js`, `index.html`, `css/style.css`.
