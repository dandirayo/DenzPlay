# CHANGELOG — Club Mania v1.5.0 (Living Nightclub)

**Tanggal:** 2026-12-28  
**Channel:** `Preview`

## Perubahan Utama

- **Arsitektur Karakter Berlapis (`js/characters/*`):**
  - 16 gaya rambut, 10 warna rambut, 8 warna kulit, 20 kombinasi outfit, 8 sepatu, 12 aksesori, 8 ekspresi wajah, 4 siluet dewasa, 14 kategori NPC.
  - Generator penampilan deterministik + anti-duplikat grup.
- **Animasi Prosedural 31 State & 12+ Dansa BPM:**
  - State machine delta-time dengan blending halus tanpa snapping, orientasi 8 arah (front/side/back), dan mikro-perilaku idle.
  - 12 rutinitas dansa orisinal dengan reservasi posisi (personal space) serta reaksi kerumunan probabilistik saat DJ Hype Drop.
- **Kecerdasan Sosial & Kartu Interaksi Tamu:**
  - Kebutuhan NPC lengkap (`hunger`, `thirst`, `energy`, `happiness`, `socialNeed`, `entertainment`, `patience`, `budget`, `comfort`, `mood`).
  - `SocialGraph` 6 tahap (`STRANGER` → `REGULAR_GROUP` / `RIVAL`), grup percakapan 2–4 tamu, batas maks 3 balon dialog serentak tanpa tumpang tindih.
  - Kartu info tamu kompak (`#guest-info-card`) dengan 6 aksi interaksi ber-cooldown.
- **Interior, Dekorasi, Pencahayaan & Kamera:**
  - 14 item dekorasi baru (total 15+ dekorasi) termasuk item lantai walkable.
  - Batas arsitektural Tier 1 & Tier 2 yang rapi dengan lencana ekspansi.
  - 8 Preset Pencahayaan Dinamis, 5 Mode Kamera (termasuk `CINEMATIC` Tour), 4 Preset Grafis (`LOW`, `MEDIUM`, `HIGH`, `AUTO`), dan toggle aksesibilitas (`Reduced Motion`, `Reduced Lighting`, `Disable Particles`, `Low Power`).
  - Preset tata ruang opsional (`js/layoutPresets.js`) dengan preview, kalkulasi biaya, konfirmasi, dan Undo.
