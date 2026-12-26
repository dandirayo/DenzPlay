# DenzPlay & Club Mania v1.2.0 — Ultimate Interactive Upgrade Specification & Master Prompt

Gunakan dokumen ini sebagai **Master Prompt / Blueprint** untuk meng-upgrade website company profile **DenzPlay** dan game **Club Mania v1.2.0** tanpa merusak tampilan, animasi, atau layout yang sudah ada—dibuat tetap **super ringan (60fps)**, **lebih meriah**, dan dilengkapi sistem akun, verifikasi email, save otomatis, progress dashboard, news, tombol exit balik ke DenzPlay, serta navigasi dan efek hover yang manis di semua elemen.

---

## 1. Peran, Tujuan & Aturan Emas (Golden Rules)

> **Prompt Instruction:** Bertindaklah sebagai Senior Creative Frontend Engineer & Game UI/UX Specialist. Upgrade repo **DenzPlay** (website company profile & arcade hub) bersama game utamanya **Club Mania v1.2.0** berdasarkan seluruh spesifikasi di bawah ini.

### Prinsip Wajib
1. **Zero Regression:** Jangan menghapus, merusak, atau mengubah struktur visual utama, tema neon cyberpunk-arcade, aset isometric, dan animasi yang sudah berjalan dengan baik.
2. **Ultra-Lightweight Performance (60fps):**
   - Semua animasi hover, shimmer, dan efek meriah wajib memakai properti **GPU-accelerated** (`transform`, `opacity`, `filter` ringan)—hindari animasi `width`, `height`, `top`, `left`, atau `box-shadow` berat pada container raksasa.
   - Tidak perlu library berat tambahan; gunakan Vanilla JS / ES Modules / CSS modern (atau stack yang sudah ada di repo).
   - Gunakan `debounce` / `throttle` untuk auto-save dan hormati `@media (prefers-reduced-motion: reduce)`.
3. **Lebih Meriah & Interaktif:** Hidupkan seluruh tombol, kartu, badge HUD, dan navigasi baik di **website DenzPlay** maupun di dalam **Club Mania** dengan micro-interactions yang responsif, glow neon halus, dan feedback visual instan.
4. **Siap Berkembang (Scalable):** Struktur data akun, save game, progress, dan news harus modular agar mudah menambahkan game DenzPlay berikutnya atau dihubungkan ke backend (Firebase / Supabase) di masa depan.

---

## 2. Sistem Akun Ringan: Register, Simple Login & Verify Email

### 2.1 UX Login yang Super Simpel
- **Navbar Auth Control:**
  - Saat belum login: tampilkan tombol neon ramping **`Login / Join`** di pojok kanan navbar DenzPlay.
  - Saat sudah login: ubah menjadi **Player Pill** (Avatar inisial/ikon neon + Username + badge **Verified ✓** atau indikator **Verify** jika belum verifikasi) dengan dropdown menu: `My Progress`, `Verify Email` (jika belum), `Switch Account`, dan `Logout`.
- **Modal Auth (Tabbed: Login | Register):**
  - **Login dibuat sangat simpel:**
    - Bisa login pakai **Email atau Username** + **Password**.
    - Checkbox **Remember Me** aktif secara default agar tidak perlu login ulang tiap buka web.
    - **Quick Switch / Saved Accounts:** Tampilkan chip akun yang pernah login di perangkat tersebut (cukup 1 klik untuk mengisi akun atau langsung masuk jika sesi tersimpan).
    - **Continue as Guest:** Pemain tetap bisa langsung main **Club Mania** tanpa login, dengan opsi **"Upgrade Guest ke Akun"** kapan saja tanpa kehilangan save progress.
  - **Register cepat (3 field saja):**
    - `Username` (unik, 3–16 karakter)
    - `Email` (validasi format email)
    - `Password` (minimal 6 karakter, di-hash ringan di client menggunakan Web Crypto API `SHA-256` dengan fallback aman agar tidak tersimpan plaintext).
    - Setelah klik **Create Account**, user langsung login otomatis dan diarahkan ke langkah **Verify Email** (non-blocking—tetap bisa main sambil verifikasi).

### 2.2 Alur Verify Email (Ringan & Siap Backend)
- Saat user selesai register (atau klik badge *Unverified*):
  1. Sistem membuat **kode verifikasi 6 digit** (masa berlaku 10 menit) dan membuka modal **Verify Your Email**.
  2. Untuk mode lokal/static web (tanpa SMTP server), tampilkan **Simulated Inbox Notification Toast** di pojok layar yang berisi kode 6 digit agar user langsung bisa uji verifikasi secara real-time, sekaligus sediakan hook fungsi `sendVerificationEmail(email, code)` yang rapi untuk disambungkan ke EmailJS / Supabase / backend nanti.
  3. Input kode menggunakan **6 kotak OTP interaktif** (auto-focus ke kotak berikutnya, mendukung paste 6 digit langsung).
  4. Sediakan tombol **Resend Code** dengan cooldown 30 detik.
  5. Saat kode benar:
     - Status akun berubah menjadi `emailVerified: true`.
     - Munculkan efek **neon micro-confetti** singkat + toast *"Email berhasil diverifikasi! Badge Verified aktif."*
     - Badge **Verified ✓** (ikon centang cyan/emas bercahaya) langsung tampil di navbar dan kartu Player Progress.

### 2.3 Skema Penyimpanan (`localStorage`)

| Storage Key | Fungsi | Struktur Data Utama |
| :--- | :--- | :--- |
| `denzplay_users_v1` | Daftar akun lokal | `{ [userId]: { id, username, email, passwordHash, avatarColor, emailVerified, createdAt, lastLoginAt } }` |
| `denzplay_session_v1` | Sesi aktif & remember me | `{ activeUserId, isGuest, rememberMe, quickAccounts: [userId, ...] }` |
| `denzplay_saves_v1` | Save data game per akun | `{ [userIdOrGuest]: { "club-mania": { ...gameState, updatedAt, version } } }` |
| `denzplay_news_state_v1` | Status berita terbaca | `{ readIds: ["news-1", ...], lastCheckedAt }` |

---

## 3. Sistem Save Per-Akun & Sinkronisasi Real-Time

### 3.1 Modul `DenzPlaySaveManager` (Dipakai Bersama Website & Game)
Buat satu helper ringan (mis. `shared/denzplay-bridge.js`) yang di-load oleh **DenzPlay** dan **Club Mania**:
- **Per-Account Isolation:** Setiap akun memiliki slot save terpisah (`userId`). Jika Guest melakukan register/login, tawarkan migrasi save Guest ke akun barunya secara otomatis.
- **Auto-Save Cerdas & Ringan:**
  - Auto-save berkala setiap **15–20 detik** (hanya menulis jika ada perubahan state / *dirty flag*).
  - Auto-save instan pada momen penting: pembelian di `SHOP`, perubahan layout `BUILD / MOVE`, ganti `WARDROBE` / `STAFF` / `MAPS`, klaim `GOALS`, naik level, ganti hari, dan saat klik **Exit to DenzPlay** atau `visibilitychange` / `beforeunload`.
- **Manual Save & Indikator HUD:**
  - Tambahkan tombol kecil **Save** (ikon disk/cloud) di HUD atas Club Mania yang memicu simpan instan dan menampilkan badge mikro **`Saved ✓`** (fade in/out halus selama 2 detik).
  - Opsional di menu Settings Club Mania: tombol **Export Save (JSON)**, **Import Save**, dan **Reset Save** (dengan konfirmasi 2 langkah).

### 3.2 Data Club Mania yang Wajib Tersimpan
Pastikan seluruh state penting Club Mania v1.2.0 ikut tersimpan dan ter-restore mulus saat game dibuka ulang:
- Identitas & reputasi club: `clubName` (mis. `PERON SENJA`), `rating` (mis. `3.0`).
- Ekonomi & progres: `cash`, `level`, `xp`, `xpMax`, `energy`, `guests`, `maxGuests`.
- Waktu in-game: `day`, `clock` (mis. `DAY 1 · 23:12`).
- Progres dunia: item terpasang (`placedItems`), inventaris (`inventory`), track `djDeck`, tampilan `wardrobe`, daftar `staff`, `unlockedMaps`, dan progres `goals`.
- Metadata: `playTimeSeconds`, `updatedAt`, `gameVersion: "1.2.0"`.

### 3.3 Sinkronisasi Iframe & Full Screen Tab
- **Mode Modal (`<iframe>`):** Club Mania mengirim `window.parent.postMessage({ type: 'DENZPLAY_PROGRESS_SYNC', gameId: 'club-mania', summary }, '*')` setiap kali save berhasil agar widget Player Progress di DenzPlay langsung ter-update tanpa refresh halaman.
- **Mode Full Screen Tab:** Website DenzPlay mendengarkan `window.addEventListener('storage', ...)` sehingga saat pemain kembali ke tab DenzPlay, angka Level, XP, Cash, dan Day langsung sinkron otomatis.

---

## 4. Tombol Exit di Dalam Club Mania -> Kembali ke Web DenzPlay

- **Penempatan Strategis:**
  1. Di **Top HUD bar kanan** Club Mania (berdampingan rapi dengan tombol kontrol Sound, Zoom, Center, Settings, Pause) sebagai tombol pill aksen magenta/merah lembut: **`← DenzPlay`** atau **`Exit`** dengan tooltip *"Save & Kembali ke DenzPlay"*.
  2. Di dalam **Pause Menu** Club Mania sebagai tombol jelas **`Save & Exit to DenzPlay`**.
- **Alur Saat Tombol Exit Diklik:**
  1. Jalankan `DenzPlaySaveManager.saveNow()` secara sinkron agar progres 100% aman.
  2. Tampilkan micro-feedback singkat (`Saving... → Returning to DenzPlay`).
  3. Deteksi konteks tampilan secara otomatis:
     - **Jika sedang di dalam modal/iframe (`window.self !== window.top`):** Kirim pesan `window.parent.postMessage({ type: 'DENZPLAY_EXIT_GAME', gameId: 'club-mania' }, '*')`. Parent DenzPlay menutup modal game dengan animasi fade-out halus, me-refresh tampilan **Player Progress**, dan memunculkan toast *"Welcome back! Progress Club Mania tersimpan."*
     - **Jika sedang di Full Screen Tab (`window.self === window.top`):** Arahkan kembali ke halaman utama DenzPlay (`../index.html#arcade-floor` atau path root DenzPlay yang dikonfigurasi) dengan transisi mulus.

---

## 5. Fitur Progress Dashboard & News di Website DenzPlay

### 5.1 Player Progress Hub (Section / Widget Interaktif)
Tambahkan blok **Player Progress** yang menyatu dengan gaya dark neon glassmorphism DenzPlay (di dekat `#arcade-floor` atau sebagai panel profil pemain):
- **Header Profil:** Avatar neon, Username, Badge **Verified Email ✓** (atau tombol cepat *"Verify Now"*), dan timestamp `Last saved: 2m ago`.
- **Kartu Progres Club Mania:**
  - Nama Club & Rating (`PERON SENJA ★ 3.0`)
  - **Level & Animated XP Progress Bar** (`LV 1 · 76 / 120 XP` dengan efek kilau berjalan halus)
  - Ringkasan metrik cepat: `Cash`, `Day`, `Guests`, dan `Goals Completed`
  - Tombol CTA langsung: **`Continue Playing`** (membuka Club Mania langsung dari save terakhir).
- **Slot Game Berikutnya:** Tampilkan slot progres terkunci (*"Next DenzPlay Title — Coming Soon"*) agar terasa seperti launcher/studio hub sungguhan.

### 5.2 News & Studio Updates Section
Tambahkan section **News & Patch Notes** (dan link `News` di navbar DenzPlay):
- **Layout:** Grid 3 kartu glassmorphic gelap dengan garis tepi neon, gambar/ilustrasi header bergaya arcade, badge kategori warna-warni (`PATCH v1.2.0`, `STUDIO NEWS`, `UPCOMING`), tanggal, dan titik indikator **NEW** untuk berita yang belum dibaca.
- **Interaksi:**
  - Filter kategori ringan (`All`, `Club Mania`, `Studio`, `Upcoming`).
  - Klik kartu membuka **News Reader Modal** yang rapi dan nyaman dibaca (memuat detail update *Club Mania v1.2.0*, fitur sistem akun & save baru, serta teaser proyek DenzPlay berikutnya).
  - Menutup modal otomatis menandai berita sebagai terbaca di `denzplay_news_state_v1`.

---

## 6. Upgrade Navigasi Club Mania ("Bikin Lebih Manis")

Perhalus navigasi di dalam **Club Mania v1.2.0** tanpa mengubah fungsi tombol yang sudah ada:

### 6.1 Bottom Dock (`SHOP`, `BUILD / MOVE`, `DJ DECK`, `WARDROBE`, `STAFF`, `MAPS`, `GOALS`)
- **Wadah Floating Glass Dock:**
  - Bungkus deretan tombol dalam satu dock mengambang melengkung (`border-radius: 22px`), latar gelap semi-transparan (`rgba(15, 10, 34, 0.78)`), `backdrop-filter: blur(12px)`, dan border tipis gradasi neon (`rgba(0, 240, 255, 0.25)` ke `rgba(255, 46, 147, 0.25)`).
- **Tampilan Tiap Menu Lebih Manis:**
  - Beri warna aksen mikro berbeda yang harmonis untuk tiap ikon saat aktif/hover (mis. `SHOP` cyan, `BUILD / MOVE` ungu-biru, `DJ DECK` magenta, `WARDROBE` pink-amber, `STAFF` teal, `MAPS` sky-blue, `GOALS` gold).
  - **Active State:** Latar pill menyala lembut + garis neon tipis (*active indicator bar*) di bagian bawah tombol aktif.
  - **Hover State:** Tombol terangkat lembut (`translateY(-5px) scale(1.04)`), ikon melakukan *micro-bounce* ringan, dan efek kilau (*shimmer sweep*) melintas di permukaan tombol.
  - **Notifikasi Badge:** Sediakan dukungan badge titik merah/emas berdenyut halus pada tab (mis. saat ada `GOALS` yang siap diklaim atau item baru di `SHOP`).

### 6.2 Top HUD Bar Club Mania
- Rapikan grup kiri (Club Name & Rating, Cash, Level/XP Bar, Energy, Guests, Day/Clock) menjadi pill glassmorphic seragam yang punya efek hover halus (sedikit membesar + tooltip informatif saat diarahkan kursor).
- Rapikan grup kanan (Sound, Zoom `+`, Zoom `-`, Center, Settings, Pause, **`Save`**, dan **`Exit to DenzPlay`**) dalam satu cluster rapi dengan jarak konsisten dan tooltip di bawah ikon.

---

## 7. Sistem Hover & Efek Meriah (Website DenzPlay + Game Club Mania)

Pastikan **seluruh elemen interaktif** memiliki respon hover yang memanjakan mata namun tetap enteng di GPU:

| Elemen | Lokasi | Efek Hover & Micro-Interaction |
| :--- | :--- | :--- |
| **Navbar Links** | Website DenzPlay | Underline neon gradasi cyan-magenta yang melebar dari tengah + text glow lembut |
| **Pintu Hero ("Click to Enter")** | Website DenzPlay | Pendar cahaya amber membesar, neon marquee berkedip halus, tombol cursor memantul lembut |
| **Kartu Game (`Club Mania` & `Coming Soon`)** | Website DenzPlay | Angkat 3D ringan (`translateY(-6px)`), border neon menyala, shimmer sweep diagonal, glitch ringan khusus kartu *Coming Soon* |
| **Kartu News & Progress** | Website DenzPlay | Scale `1.02`, border accent terang, ikon panah bergeser `translateX(4px)` |
| **Tombol CTA Utama (`Play`, `Login`, `Save`)** | Website & Game | Efek kilau cahaya (*glass sheen*) melintas cepat, outer glow lembut, dan efek tekan *tactile* (`scale(0.96)` saat `:active`) |
| **Bottom Navigation Dock** | Game Club Mania | Springy upward lift (`-5px`), icon bounce, neon halo sesuai warna tab, active glow underline |
| **Top HUD Pills & Icon Controls** | Game Club Mania | Subtle lift (`-2px`), border neon menyala, ikon settings berputar `45deg`, ikon pause/zoom membesar halus + tooltip |
| **Item Shop / Wardrobe / Goals** | Game Club Mania | Card pop lembut, highlight border emas/cyan, efek burst partikel kecil saat pembelian/klaim berhasil |

### Sentuhan "Lebih Meriah" yang Tetap Ringan
- **Ambient Neon Particles:** Gunakan 15–25 partikel cahaya melayang lembut berbasis CSS keyframe (atau 1 canvas ringan dengan FPS cap) di latar DenzPlay—otomatis pause saat tab tidak aktif (`document.hidden`).
- **Micro-Confetti Burst:** Fungsi ringan (< 40 baris JS, 20–30 partikel neon) yang muncul hanya saat momen selebrasi: **Register berhasil**, **Verify Email sukses**, **Level Up di Club Mania**, dan **Klaim Goal**.
- **Optional UI Sound FX (Muted by Default):** Gunakan Web Audio API (oscillator ringan, 0 file MP3 eksternal) untuk bunyi klik/hover arcade halus yang bisa di-toggle dari navbar DenzPlay maupun tombol Sound di Club Mania.

---

## 8. Referensi Snippet CSS Ringan (GPU-Accelerated)

```css
/* Efek Hover Shimmer & Lift Ringan untuk Tombol & Kartu */
.denz-interactive {
  position: relative;
  overflow: hidden;
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
              border-color 0.22s ease,
              box-shadow 0.22s ease;
  will-change: transform;
}

.denz-interactive::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(
    115deg,
    transparent 20%,
    rgba(255, 255, 255, 0.16) 50%,
    transparent 80%
  );
  transform: translateX(-130%);
  transition: transform 0.55s ease;
  pointer-events: none;
}

.denz-interactive:hover {
  transform: translateY(-4px) scale(1.02);
  box-shadow: 0 0 18px rgba(0, 240, 255, 0.28), 0 8px 20px rgba(0, 0, 0, 0.35);
}

.denz-interactive:hover::after {
  transform: translateX(130%);
}

.denz-interactive:active {
  transform: translateY(-1px) scale(0.97);
}

/* Club Mania Sweet Bottom Dock Button */
.cm-dock-btn {
  transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1),
              background-color 0.2s ease,
              box-shadow 0.2s ease;
}

.cm-dock-btn:hover {
  transform: translateY(-5px) scale(1.05);
}

.cm-dock-btn:hover .cm-dock-icon {
  transform: scale(1.15) rotate(-4deg);
}

@media (prefers-reduced-motion: reduce) {
  .denz-interactive,
  .cm-dock-btn,
  .denz-interactive::after {
    transition: none !important;
    animation: none !important;
  }
}
```

---

## 9. Urutan Implementasi & Checklist Pengujian

### Urutan Pengerjaan Disarankan
1. **Shared Layer (`denzplay-bridge.js`):** Implementasikan Auth Manager, Email OTP Verifier, dan `DenzPlaySaveManager` (termasuk `postMessage` & `storage` sync).
2. **Website DenzPlay:** Pasang Navbar Auth + Modal Login/Register/Verify Email, Player Progress Dashboard, News & Patch Notes section, dan perkuat efek hover + partikel ringan.
3. **Game Club Mania v1.2.0:** Hubungkan Load/Auto-Save/Manual Save ke `DenzPlaySaveManager`, tambahkan tombol **Exit to DenzPlay** (HUD + Pause Menu), percantik Bottom Navigation Dock & Top HUD, dan aktifkan semua hover micro-interactions.
4. **QA & Optimasi Performa:** Pastikan tidak ada error console dan FPS tetap stabil.

### Checklist Verifikasi Akhir
- [ ] Register akun baru -> otomatis login -> kode 6 digit muncul -> Verify Email berhasil -> badge **Verified ✓** aktif + confetti tampil.
- [ ] Logout -> Login ulang menggunakan **Simple Login** (1-klik Quick Account / email + password) -> data akun & progress tetap utuh.
- [ ] Main **Club Mania** -> ubah cash/XP/layout -> klik **Manual Save** atau tunggu Auto-Save -> reload halaman -> semua progres kembali persis seperti terakhir dimainkan.
- [ ] Klik **Exit to DenzPlay** dari mode **Modal** -> otomatis save & modal menutup mulus kembali ke `#arcade-floor` dengan widget Progress langsung ter-update.
- [ ] Klik **Exit to DenzPlay** dari mode **Full Screen Tab** -> otomatis save & kembali ke halaman utama DenzPlay.
- [ ] Section **News** dapat difilter, dibuka dalam modal, dan status badge `NEW` hilang setelah dibaca.
- [ ] Navigasi bawah Club Mania terasa manis, responsif di layar desktop/tablet/mobile, dan seluruh elemen hover di website & game berjalan halus di 60fps.
