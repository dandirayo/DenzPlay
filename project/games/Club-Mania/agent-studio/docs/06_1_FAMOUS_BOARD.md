# Fase 6.1 • Famous Board dan keselarasan visual

**Status awal.** Versi game dengan patch sudah menghitung slope sebesar 0,5. Source sebelum patch memakai 0,25. Enam tes Node lulus dan pengukuran transform pada konteks tiruan menghasilkan 0,5. Pemeriksaan visual Firefox Samsung masih terbuka.

## Prompt implementasi

Buka GameEngine._renderWalls di js/engine.js. Temukan w1 dan w2 dari gridToWorld pada dinding kanan. Bila kode sudah setara, pertahankan. Bila masih memakai nilai tetap, gunakan transform di bawah setelah ctx.save() dan ctx.translate(fMidX, fMidY).

```js
const wallSlope = (w2.y - w1.y) / (w2.x - w1.x);
ctx.transform(1, wallSlope, 0, 1, 0, 0);
```

Gunakan satu transform untuk bingkai, latar, judul dan jumlah kunjungan. Pertahankan ctx.restore(). Pada tile 68×34, papan selebar 72 unit harus turun 36 unit dari kiri ke kanan. Tepi vertikal tetap tegak. Jangan memutar seluruh kamera. Periksa posisi papan terhadap lampu, banner Viral dan DJ booth. Ukur lebar teks dengan measureText jika label panjang. Sesuaikan font atau lebar pelat hanya bila diperlukan.

## Syarat lulus

- Uji 0, 1, 5 dan 100 kunjungan, pan serta tiga tingkat zoom.
- Pastikan tepi atas dan bawah sejajar dengan strip tembok di portrait dan landscape. Ambil screenshot dengan banner aktif dan nonaktif.
- Pastikan menu NEON PULSE membuka Reviews & Selfies, Famous Board dan Stats & Boosts. Data lama tidak berubah.
