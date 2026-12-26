# MASTER PROMPT — FASE 3 DARI 3: PROGRESSION, MISSIONS, EVENTS, PARTICLES & SAVE
**Target Proyek:** Nightclub City Web (Penyelesaian Final)
**Direktori Kerja:** `antigravityCli/Games/nightclub-city-web/`

---

## 0. FILE BARU YANG HARUS DIBUAT & DIINTEGRASIKAN
Tambahkan 5 modul terakhir berikut di `js/` dan finalisasi `engine.js`, `gameplay.js`, `main.js`, serta `css/style.css`:
```text
antigravityCli/Games/nightclub-city-web/js/
├── progression.js  (Kurva XP, Level-Up, Rating Bintang 1.0 - 5.0)
├── missions.js     (15 Misi/Goals dengan klaim hadiah & badge)
├── events.js       (Event acak 30 detik: Happy Hour, Rave Rush, dll.)
├── particles.js    (Object-pooled particles, teks melayang, lampu sorot)
└── storage.js      (Auto-save localStorage, Export/Import JSON, Reset)
```

---

## 1. SPESIFIKASI `js/progression.js`
- **Rumus XP**: `xpNeededForLevel(lvl) = Math.floor(120 * Math.pow(lvl, 1.45))`.
- **Level-Up**: Saat XP penuh, naikkan level, beri bonus uang `level * 250`, putar `sfxLevelUp()`, ledakkan konfeti, dan tampilkan Toast `"LEVEL UP! Level X (+$Y & Item Baru Terbuka!)"`.
- **Rating Bintang Klub (`1.0` sampai `5.0`)**: Dihitung tiap 3 detik dari Hype (40%), rata-rata kebahagiaan pengunjung (30%), variasi furnitur & VIP (20%), serta Staff & kecocokan genre (10%).

---

## 2. SPESIFIKASI `js/missions.js`
Buat 15 misi berjenjang (tampilkan 3 misi aktif sekaligus di `#modal-goals` dengan progress bar dan tombol `[CLAIM]`):
1. "Open for Business": Layani 5 Minuman -> `$200`, `80 XP`.
2. "Light Up the Floor": Miliki 6 Dance Tiles -> `$250`, `100 XP`.
3. "Pump the Bass": Miliki 3 Speaker Stacks -> `$300`, `120 XP`.
4. "Drop the Beat": Gunakan DJ Hype Drop 1x -> `$350`, `150 XP`.
5. "Crowd Pleaser": Capai 10 Pengunjung bersamaan -> `$400`, `180 XP`.
6. "Bartender's Best Friend": Layani 25 Minuman -> `$500`, `220 XP`.
7. "Keep the Peace": Usir 3 Troublemaker -> `$450`, `200 XP`.
8. "Hire Help": Rekrut 1 Staff pertama -> `$500`, `250 XP`.
9. "Hotspot": Capai 150 Hype -> `$750`, `350 XP`.
10. "VIP Treatment": Layani 3 VIP -> `$1,000`, `450 XP`.
11. "Rising Star": Capai Rating 3.0 Bintang -> `$1,200`, `500 XP`.
12. "Genre Master": Ganti Genre DJ 3x -> `$400`, `200 XP`.
13. "Mega Club": Capai Level 5 -> `$1,500`, `600 XP`.
14. "Cash Machine": Kumpulkan total pendapatan $5,000 -> `$2,000`, `800 XP`.
15. "Nightclub Legend": Capai Rating 4.5 Bintang & 500 Hype -> `$5,000`, `1500 XP`.

Nyalakan titik notifikasi (`#goals-badge`) di tombol `GOALS` setiap ada misi yang siap diklaim.

---

## 3. SPESIFIKASI `js/events.js`
Picu **Club Event** berdurasi 30 detik setiap 90–120 detik (tampilkan banner hitung mundur di bawah HUD atas):
1. **HAPPY HOUR**: Penjualan minuman `2x Cash`, pengunjung haus 50% lebih cepat.
2. **RAVE RUSH**: Kecepatan pengunjung masuk 2x lipat, lantai berkedip pelangi, `+50% XP`.
3. **CELEBRITY NIGHT**: 2 VIP datang beruntun dengan tip `1.5x`.
4. **GENRE CRAZE**: Semua pengunjung menyukai 1 genre tertentu—sesuaikan DJ Deck untuk `2x` tip.

---

## 4. SPESIFIKASI `js/particles.js`
Buat `ParticleSystem` berbasis *object pool* (maks 250 partikel agar tetap 60 FPS di tablet):
- **Floating Text**: Melayang naik lalu pudar (`+$25`, `+12 XP`, `HYPE DROP!`, `EJECTED!`, `VIP!`).
- **Beat Particles**: Not musik neon (`♪`, `♫`) melayang dari DJ Booth & Speaker mengikuti ketukan musik.
- **Interaction Bursts**: Percikan hijau saat layani minuman, bintang emas saat layani VIP, asap merah saat usir Troublemaker, dan konfeti warna-warni saat Level Up.
- **Lampu Sorot (Spotlights)**: 3 berkas cahaya kerucut transparan (`globalCompositeOperation = 'lighter'`) menyapu lantai dansa, berubah warna mengikuti genre DJ dan bergerak lebih cepat saat `HYPE DROP` atau `RAVE RUSH`.

---

## 5. SPESIFIKASI `js/storage.js`
Implementasikan `SaveManager` dengan `localStorage` key `nightclub_city_web_v1`:
- Simpan: `cash`, `totalEarned`, `level`, `xp`, `rating`, `currentGenre`, `placedItems`, `staffCounts`, `missionProgress`, `claimedMissions`, `stats`, `muted`, dan `timestamp`.
- **Auto-Save**: Otomatis simpan tiap 15 detik DAN setiap kali memasang/menjual barang, merekrut staff, naik level, atau klaim misi.
- **Settings Modal (`#modal-settings`)**: Tombol `[SAVE NOW]`, `[EXPORT SAVE]` (salin JSON), `[IMPORT SAVE]` (tempel JSON), `[TOGGLE FPS COUNTER]`, dan `[RESET CLUB]` (dengan konfirmasi 2 langkah).

---

## 6. VERIFIKASI FINAL & CARA JALANKAN DI TERMUX
Audit seluruh kode untuk memastikan tidak ada error import, layout responsif di tablet (landscape & portrait), dan data tersimpan rapi setelah refresh.

Jalankan game final di Termux:
```bash
cd ~/antigravityCli/Games/nightclub-city-web
python -m http.server 8080
```
Buka **`http://localhost:8080`** di browser tablet dan selamat bermain!