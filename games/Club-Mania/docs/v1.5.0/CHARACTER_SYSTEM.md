# CHARACTER SYSTEM — Club Mania v1.5.0

Sistem karakter dibangun ulang menjadi arsitektur berlapis di `js/characters/` dan dihubungkan melalui `SpriteRenderer.drawCharacter()` di `js/assets.js`.

## Urutan Layer Render (Back-to-Front)
1. Bayangan kontak lantai (`drawCharacterGroundEffects`) & cincin status (Owner, Celebrity, VIP, Troublemaker, Staff, Selected).
2. Rambut belakang (`ponytail`, `twintails`, `wavy`, `braids`, `dreads`, `bob`, `afro`).
3. Kaki & sepatu independen (`leftLeg`, `rightLeg`, `footwearColor` + sol kontras).
4. Lengan belakang & tangan.
5. Pinggul & torso/pakaian sesuai siluet tubuh (`slim`, `athletic`, `curvy`, `broad`) + aksen kerah/vest staf.
6. Leher & kepala (proporsi miniatur sedikit lebih besar agar ekspresi terbaca di layar mobile).
7. Ekspresi wajah (`characterExpressions.js` — 8 ekspresi + kedipan + lip-sync mulut).
8. Rambut depan + kilau spekular.
9. Aksesori (`characterAccessories.js` — 12 jenis).
10. Lengan depan & objek genggam (`cocktail`, `shaker`, `tray`, `phone`, `mop`, `fork`, `cash`, `vip_bottle`).
11. Efek overlay (indikator bintang tamu kembali, badge staf, balon prioritas & dialog).

## Variasi & Determinisme
- **16 gaya rambut**, **10 warna rambut**, **8 warna kulit**, **20 kombinasi outfit**, **8 gaya sepatu**, **12 aksesori**, **8 ekspresi**, **4 siluet dewasa**, **14 kategori NPC**.
- Generator `generateCharacterAppearance(seedOrId)` berbasis FNV-1a hash memastikan NPC reguler (`Nara`, `Bayu`, `Sela`, dll.) selalu mempertahankan tampilan yang identik di setiap kunjungan.
- `ensureDistinctAppearance()` mencegah tamu yang datang berdekatan memiliki kombinasi rambut & outfit yang sama persis.
