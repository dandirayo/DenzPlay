# PROJECT STATUS — Club Mania v1.5.0 (Living Nightclub)

**Branch:** `feat/club-mania-v1.5.0`  
**Versi:** `v1.5.0` — *Living Nightclub* (`Preview`)  
**Terakhir Diperbarui:** 2026-12-28

---

## Ringkasan Progres

| Area | Status | Bukti / Catatan |
|---|---|---|
| **0. Audit & Skill Lokal** | **SELESAI** | `SKILLS_INSTALLED.md`, `PRE_UPGRADE_AUDIT.md`, `PORTAL_VERSION.md` (`js/games-data.js:21` dicatat tanpa disentuh) |
| **1. True 6×6 / 8×8 / 14×14 Renderer & Kamera** | **SELESAI** | Lantai, dinding belakang, fondasi, Famous Board, dan framing kamera mengikuti batas aktif (`36 → 64 → 196` petak); preview ekspansi hanya muncul saat modal Expand dibuka |
| **2. Tempo Santai 600s & Gerbang Buka Klub** | **SELESAI** | Durasi malam 600s (5m = `00:30`, 10m = `04:00`), banner "Buka Klub" sebelum mulai, kontrol `⏸ / 1× / 1.5×`, jeda otomatis saat modal/build/tab tersembunyi, payroll 4× (150s), grace insiden 3 menit Malam 1, target 4 minuman (+$75), migrasi `90/180 → 300/600` idempoten |
| **3. Karakter Berlapis & 31 Animasi** | **SELESAI** | `js/characters/*`, 16 hair, 20 outfit, 12 acc, 8 expr, 4 siluet, 8 arah, 12+ dansa BPM |
| **4. Sosial, Utility AI & Staf Aktif** | **SELESAI** | `SocialGraph` 6 tahap, grup obrolan 2–4 tamu (maks 3 balon), `#guest-info-card` 6 aksi |
| **5. Interior, Dekorasi & Pencahayaan** | **SELESAI** | 15+ dekorasi, 8 lighting presets, 5 kamera preset (termasuk Cinematic), 4 grafis preset |
| **6. Testing & Packaging** | **SELESAI** | **27/27 PASS**, `dist/Club-Mania-v1.5.0.zip` & `dist/Club-Mania-v1.5.0.html` terbaru |
