# NPC BEHAVIOR & UTILITY AI — Club Mania v1.5.0

## Kebutuhan NPC
Setiap tamu yang muncul di `CrowdManager` (`js/ai.js`) memiliki profil lengkap:
- `hunger`, `thirst`, `energy`, `happiness`, `socialNeed`, `entertainment`, `patience`, `comfort`, `budget`, `spent`, `mood`, `favGenre`, `personality`, dan `categoryId` (14 kategori NPC dewasa).

## Utility Scoring, Cooldown & Hysteresis
- `scoreActivities()` di `js/socialSystem.js` mengevaluasi kandidat aktivitas berdasarkan kebutuhan (35%), preferensi kepribadian (25%), kesesuaian harga (20%), kenyamanan (20%), penalti jarak (-20%), penalti antrean (-25%), ditambah bonus **hysteresis (+0.08)** untuk mencegah pergantian aktivitas berulang terlalu cepat dan penghormatan **cooldown**.
- Update pembentukan grup sosial dijadwalkan bertahap (`_socialTickTimer = 3.2s`) agar hemat CPU.
- Reservasi titik dansa (`DanceManager.reserveDanceSpot`) menjaga jarak personal minimal (`0.52` tile) agar penari tidak menumpuk di koordinat identik.
- Reaksi DJ Drop (`triggerDjDropReaction`) bersifat probabilistik: sebagian tamu mengangkat tangan/bersorak, sebagian berdansa sesuai kepribadian, dan sebagian merekam dengan ponsel.
