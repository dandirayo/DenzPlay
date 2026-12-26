# Club Mania v1.3 & DenzPlay — Plan & Master Prompt (Ekspansi Bangunan, Karakter DJ Unik, Soft Spotlight & Demo Gate)

Dokumen ini berisi **Rencana Desain (Plan)** sekaligus **Master Prompt siap eksekusi** untuk meng-upgrade **Club Mania** dan website **DenzPlay** sesuai 4 ide utama: ekspansi ukuran bangunan bertahap, karakter DJ aktif yang unik saat disewa, pencahayaan spotlight lebih *soft* dengan titik penempatan ideal, serta mode Demo berbatas sebelum Login/Register di DenzPlay.

---

## BAGIAN 1 — RENCANA DESAIN (BLUEPRINT)

### 1. Ekspansi Bangunan Bertahap (Kecil → Ukuran Sekarang)
Pemain memulai dari ruang club yang mungil dan intim agar progres terasa memuaskan, lalu bisa meng-upgrade ukuran ruangan secara bertahap hingga mencapai ukuran penuh saat ini.

| Tier | Nama Ruangan | Ukuran Grid Isometric | Kapasitas Tamu | Syarat & Biaya Upgrade | Efek Visual & Gameplay |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tier 1 (Starter)** | *Mini Lounge* | `6 × 6` tile | 8 tamu | Gratis (awal main) | Area kompak: 1 pintu masuk, 1 mini DJ booth, 1 mini bar, lantai dansa kecil |
| **Tier 2** | *Urban Club* | `8 × 8` tile | 14 tamu | LV 2 + `$1,500` | Dinding & lantai meluas mulus, terbuka area VIP sofa & tambahan slot dekorasi |
| **Tier 3 (Max / Ukuran Sekarang)** | *Grand Nightclub* | `10 × 10` / ukuran penuh sekarang | 24 tamu | LV 4 + `$4,500` | Ukuran penuh saat ini terbuka, panggung DJ lebih megah, slot lampu & VIP penuh |

- **Mekanik Upgrade:** Tambahkan tombol/tab **`Expand Club`** di menu `BUILD / MOVE` (atau ikon kecil di sebelah nama club `PERON SENJA`). Saat upgrade dibeli, mainkan animasi singkat (*expand pulse* + partikel neon) tanpa menghapus furnitur yang sudah dipasang (posisi furnitur otomatis ter-recenter/tetap valid di grid baru).
- **Save Sync:** Simpan `clubTier` (1, 2, atau 3) di `DenzPlaySaveManager` agar ukuran ruangan langsung sesuai saat game dibuka kembali.

---

### 2. Karakter DJ Aktif di Meja DJ & Showcase Unik Saat Sewa
DJ bukan sekadar status angka—ketika disewa, karakter DJ benar-benar hadir dan beraksi di balik meja DJ, serta tampil menonjol saat pemain memilih siapa yang mau disewa.

#### A. Kehadiran & Animasi di Meja DJ
- **Saat DJ Aktif:** Karakter DJ muncul berdiri tepat di belakang `DJ DECK` (menghadap lantai dansa), dengan animasi ringan berbasis beat:
  - Kepala mengangguk mengikuti tempo (*head-bob*), tangan kanan/kiri bergerak di atas turntable/mixer.
  - Aksesori bercahaya sesuai karakter (headphone neon / visor / aura tipis di bawah kaki).
  - Partikel not musik (`♪`, `♫`) atau mini *equalizer* lembut melayang di atas meja DJ.
- **Saat Belum Sewa / Kontrak Habis:** Meja DJ kosong (mode *Auto-Playlist* dengan hype standar) dan muncul indikator lembut di atas booth *"Hire DJ"* agar pemain terdorong menyewa.

#### B. UI Pemilihan / Sewa DJ (Menonjolkan Keunikan Tiap Karakter)
Di modal `DJ DECK` / `Hire DJ`, tampilkan kartu karakter yang visual dan mudah dibandingkan (preview sprite/avatar unik + aura warna + skill pasif):

| Nama DJ | Tampilan & Ciri Unik | Genre / Vibe | Skill Pasif Unik | Tarif Sewa |
| :--- | :--- | :--- | :--- | :--- |
| **DJ Kairo** | Hoodie ungu, headphone cyan menyala | *Synthwave* | **+15% Guest Happiness** (tamu lebih betah) | `$250 / shift` |
| **DJ Nova** | Rambut neon pink, kacamata visor LED | *Electro House* | **+20% Tip & Cash Flow** dari minuman/dansa | `$450 / shift` |
| **DJ Raka** | Jaket bomber gelap, topi cap terbalik, aura amber | *Afro / Funk* | **+25% XP Gain** saat lagu diputar | `$600 / shift` |
| **DJ Vex** | Masker cyber LED ekspresif, sarung tangan neon | *Cyber Techno* | **VIP Magnet** (peluang tamu VIP & bintang naik) | `$950 / shift` |

- **Interaksi Hover Kartu DJ:** Saat kartu diarahkan/dipilih, sprite preview DJ sedikit bergoyang mengikuti beat, border menyala sesuai warna signature DJ, dan tampil perbandingan singkat (*Current DJ vs Selected DJ*).

---

### 3. Pencahayaan Moving Spotlight Lebih Soft & Titik Penempatan Terbaik
Agar atmosfer club makin hidup tapi tetap nyaman di mata (tidak silau, tidak menutupi karakter, dan tetap 60fps di HP):

#### A. Teknik Visual "Soft Spotlight" (Ringan GPU)
- Hindari bentuk kerucut/lingkaran solid tajam. Gunakan **gradient radial/conic bertingkat dengan tepi sangat halus (*feathered alpha*)**:
  - Inti cahaya: `opacity 0.16 – 0.22`
  - Tengah: `opacity 0.07 – 0.10`
  - Tepi luar: `opacity 0.0` (menyatu mulus ke lantai)
- Gunakan `globalCompositeOperation = 'screen'` atau `'lighter'` dengan alpha rendah.
- Gerakan ayunan lambat & organik menggunakan `Math.sin(time * speed + phase)` (bukan gerakan patah-patah), dengan transisi warna lembut (magenta ↔ cyan ↔ ungu lembut / amber hangat).

#### B. Rekomendasi 4 Titik Penempatan Lampu Paling Enak di Layout Isometric
| Zona Penempatan | Jumlah & Arah Lampu | Karakter Cahaya | Skala per Tier |
| :--- | :--- | :--- | :--- |
| **1. Area Dance Floor (Pusat)** | 2–3 *moving beam* menyilang dari sisi dinding kiri-atas & kanan-atas menuju lantai dansa | Ayunan lambat menyilang, warna cyan & magenta lembut | Tier 1: 1 beam → Tier 2: 2 beam → Tier 3: 3 beam |
| **2. Belakang DJ Booth (Backlight)** | 1 *ambient wash* halus di dinding belakang meja DJ + *rim glow* tipis | Berdenyut pelan mengikuti tempo lagu DJ aktif | Aktif di semua Tier (makin lebar saat Tier naik) |
| **3. Pintu Masuk (`CLUB` Door)** | 1 *welcome downlight* lembut menyorot keset/pintu masuk | Statis/bernapas pelan, warna cyan-putih lembut | Aktif di semua Tier |
| **4. Area Bar & VIP Lounge** | 1–2 *pool light* aksen sangat tipis di atas meja bar & sofa VIP | Hangat (amber/violet, opacity ≤ `0.12`) agar terasa cozy | Terbuka saat Tier 2 & Tier 3 |

---

### 4. Sistem Demo Mode di Web DenzPlay → Gate Login / Register
Visitor yang baru mampir ke web **DenzPlay** bisa langsung mencicipi **Club Mania** tanpa hambatan login, lalu diarahkan mendaftar/login saat batas demo habis tanpa kehilangan progres.

- **Masuk Instan (Visitor Demo):**
  - Jika user belum login di DenzPlay, tombol main tampil sebagai **`Play Free Demo`** (atau masuk otomatis sebagai *Demo Visitor*).
  - Di pojok HUD atas Club Mania tampil pill ramping: **`DEMO · 04:15`** (atau indikator progres mis. **`DEMO · Day 1`**).
- **Batas Demo yang Pas (Disarankan Kombinasi Ringan):**
  - Demo berakhir saat **salah satu tercapai lebih dulu**: waktu main **5 menit** ATAU selesai **Day 1** / mencapai **Level 2**.
- **Alur Saat Demo Habis (Smooth Gate):**
  1. Game otomatis **pause** secara halus dan menyimpan progres demo sementara ke `denzplay_demo_temp_save`.
  2. Muncul modal neon elegan di tengah layar: **"Waktu Demo Selesai! 🎉"** dengan ringkasan pencapaian singkat (Cash, Level, Club Name) + pesan *"Login atau buat akun gratis DenzPlay untuk menyimpan progres ini dan lanjut main tanpa batas."*
  3. Dua tombol utama: **`Login`** dan **`Register Gratis`** (langsung memicu modal Auth DenzPlay—baik dari mode iframe via `postMessage` maupun dari Full Screen Tab).
  4. Begitu login/register berhasil: progres demo otomatis **dimigrasi ke save akun permanen**, badge `DEMO` hilang, dan game langsung dilanjutkan dari titik terakhir tanpa restart.

---

## BAGIAN 2 — MASTER PROMPT SIAP PAKAI (COPY-PASTE KE ANTIGRAVITY CLI)

```markdown
Implementasikan upgrade **Club Mania v1.3** dan integrasi **Demo Gate di DenzPlay** berikut ini secara modular, ringan (60fps di desktop & mobile), dan tetap mempertahankan tampilan visual, animasi, serta sistem save/auth yang sudah ada:

### 1. Progressive Club Expansion (Bangunan Kecil -> Besar)
- Ubah ukuran awal ruangan Club Mania menjadi **Tier 1 (Mini Lounge, 6x6 tile, maks 8 tamu)**.
- Tambahkan sistem upgrade ruangan bertahap hingga ukuran penuh saat ini:
  - **Tier 1 (Starter):** 6x6 tile, maks 8 tamu.
  - **Tier 2 (Urban Club):** 8x8 tile, maks 14 tamu (syarat: LV 2 & $1,500).
  - **Tier 3 (Grand Nightclub / ukuran penuh sekarang):** ukuran grid penuh saat ini, maks 24 tamu (syarat: LV 4 & $4,500).
- Tambahkan tombol **Expand Club** yang manis di menu `BUILD / MOVE` (dengan preview ukuran baru, syarat level, biaya, dan tombol upgrade).
- Pastikan saat ruangan membesar, semua furnitur/item yang sudah terpasang tetap aman di posisinya (tidak terhapus), lantai & dinding meluas dengan animasi transisi halus, dan `clubTier` ikut tersimpan di sistem save.

### 2. Live DJ Character di Meja DJ & UI Sewa DJ Unik
- Hadirkan **karakter DJ visual yang aktif berdiri dan mengoperasikan meja DJ** setiap kali pemain menyewa DJ:
  - Tambahkan animasi ringan sesuai beat (head-bob, gerakan tangan di turntable, headphone/visor menyala, dan partikel not musik lembut di atas DJ booth).
  - Jika belum ada DJ yang disewa, meja DJ kosong dan tampilkan indikator halus *"Hire DJ"*.
- Perbarui UI pemilihan/sewa DJ di menu `DJ DECK` agar menonjolkan keunikan tiap karakter:
  - Buat minimal **4 karakter DJ unik** (*DJ Kairo - Synthwave*, *DJ Nova - Electro House*, *DJ Raka - Afro/Funk*, *DJ Vex - Cyber Techno*).
  - Tiap kartu DJ menampilkan: preview karakter unik (warna rambut/outfit/aksesoris khas), warna aura signature, genre, **buff pasif unik** (mis. +Happiness, +Tip/Cash, +XP, VIP Magnet), tarif sewa, serta efek hover interaktif (karakter preview bergoyang halus saat kartu di-hover/dipilih).
- Simpan `activeDJ` (ID karakter & sisa durasi shift) ke dalam sistem save.

### 3. Soft Moving Spotlights & Penempatan Lampu Ideal
- Perhalus seluruh efek lampu bergerak (*moving spotlights*) agar terasa lebih **soft, atmosferik, dan tidak silau**:
  - Gunakan gradient radial/conic bertingkat dengan tepi sangat halus (*feathered alpha*), opacity rendah (`0.12 - 0.24`), blend mode `screen`/`lighter`, dan gerakan ayunan sinus lambat yang organik (`Math.sin`).
- Atur penempatan lampu di 4 zona optimal pada layout isometric:
  1. **Dance Floor:** 1–3 *moving beam* menyilang lembut dari sisi dinding atas ke tengah lantai dansa (jumlah beam bertambah otomatis sesuai `clubTier`).
  2. **DJ Booth Backlight:** *ambient wash* lembut di belakang meja DJ yang berdenyut halus mengikuti tempo.
  3. **Pintu Masuk (`CLUB`):** 1 *welcome downlight* lembut di area pintu.
  4. **Bar & VIP Lounge:** 1–2 *accent pool light* hangat tipis (opacity <= `0.12`) yang aktif saat Tier 2 & 3.
- Pastikan rendering lampu tetap super ringan (tanpa blur berat per-frame di mobile).

### 4. Demo Mode di Website DenzPlay -> Gate Login / Register
- Jika pengunjung **belum login** di website DenzPlay, izinkan mereka langsung bermain **Club Mania dalam Mode Demo**:
  - Tampilkan pill status kecil di HUD atas Club Mania (mis. `DEMO · 05:00` countdown atau batas `LV 2 / akhir Day 1`, mana yang tercapai lebih dulu).
  - Saat batas demo habis: pause game secara halus, simpan sementara progres demo ke `localStorage` (`denzplay_demo_temp_save`), dan tampilkan modal neon menarik berisi ringkasan progres demo + ajakan **Login** atau **Register Gratis** agar progres tersimpan dan bisa lanjut main tanpa batas.
  - Dukung alur ini baik saat game dibuka di **modal iframe** (kirim `postMessage` ke DenzPlay untuk membuka modal Auth) maupun saat dibuka di **Full Screen Tab** (arahkan/buka Auth DenzPlay lalu kembali ke game).
  - Setelah user berhasil Login/Register, **otomatis migrasikan progres demo** ke save permanen akun tersebut, hilangkan status Demo, dan lanjutkan game tanpa kehilangan data.

### 5. Checklist Verifikasi
- [ ] New game mulai dari bangunan Tier 1 (kecil), lalu bisa di-upgrade mulus ke Tier 2 dan Tier 3 (ukuran penuh sekarang) tanpa merusak item terpasang.
- [ ] Saat menyewa DJ, UI menampilkan keunikan visual + skill tiap DJ, dan karakter DJ yang dipilih langsung tampil beraksi di meja DJ.
- [ ] Lampu spotlight bergerak lembut, ditempatkan proporsional di Dance Floor, DJ Booth, Pintu Masuk, dan Bar/VIP, serta tetap 60fps di HP.
- [ ] Visitor tanpa login masuk mode Demo -> saat demo habis muncul gate Login/Register -> setelah login/register progres demo otomatis terbawa dan game terbuka penuh.
```
