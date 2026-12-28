# Club Mania v1.7.0 — Celebrity Lifestyle
## Master prompt CLI · Sinkronisasi DenzPlay, reputasi dan kunjungan artis

Jalankan dari root DenzPlay yang berisi portal dan games/Club-Mania/. Kerjakan langsung di repository, uji di browser, perbaiki regresi, lalu kemas hasil. Tulis laporan dalam Bahasa Indonesia. Pertahankan bahasa dan gaya UI yang sudah dipakai.

**Prioritas pertama adalah bug di halaman Profile & Game Progress.** Pemain masih melihat CLUB MANIA · V1.2.0 di http://127.0.0.1:8085/profile. Selesaikan sinkronisasi versi dan data progres sebelum menambah fitur. Jangan berhenti setelah membuat proposal.

## 1. Cakupan baru dan persiapan

Instruksi ini menggantikan pembatasan pada prompt v1.5 dan v1.6 yang hanya mengizinkan perubahan di folder game. Sekarang perbaiki juga kode portal, katalog, manifest, bridge, proses build, cache dan dokumentasi yang terkait langsung dengan Club Mania. Jangan sekadar menulis usulan perubahan portal. Pertahankan desain company profile, akun, verifikasi, game lain dan seluruh progres. Jangan push, deploy, mengubah server produksi, menghapus data atau mengatur ulang browser pemain.

1. Periksa AGENTS.md, status Git, perubahan lokal, CLI, OS, shell dan package manager. Buat checkpoint reversibel tanpa menimpa pekerjaan pengguna. Pakai profil browser uji terisolasi.
2. Temukan cara instalasi skill resmi CLI. Periksa skill yang sudah aktif lalu instal yang relevan dan belum tersedia untuk game Canvas 2D, JavaScript, animasi karakter, simulasi NPC, keseimbangan ekonomi, integrasi frontend, Playwright, pengujian regresi dan debugging. Verifikasi sumber penerbit, lisensi, izin, perintah, versi dan pemuatan. Utamakan scope proyek. Jangan mengarang skill, menjalankan skrip tanpa pemeriksaan, mengakses kredensial atau mengganti konfigurasi pribadi. Jika tidak tersedia, lanjutkan memakai alat yang ada. Catat hasil aktual dan alternatif di docs/v1.7.0/SKILLS_INSTALLED.md.
3. Telusuri proses yang melayani port 8085 bila tersedia. Identifikasi root yang benar, index HTML, modul, iframe, hasil build dan URL aktual dari respons jaringan. Jangan menghentikan proses lain. Bila port terpakai oleh proyek lain, jalankan salinan uji di port alternatif dan catat perbedaannya.
4. Jika hanya folder game tersedia, cari parent DenzPlay dan arsip pendukung di workspace proyek. Ekstrak arsip referensi ke lokasi kerja terpisah. Jangan menimpa checkout terkini dengan arsip lama. Bila portal aktif tidak tersedia, siapkan patch teruji terhadap salinan referensi jika ada, lanjutkan pekerjaan game, dan nyatakan bahwa penerapan ke portal aktif belum terverifikasi.
5. Baca status implementasi, tes serta prompt v1.5 dan v1.6 yang tersedia. Bedakan spesifikasi dari kode yang sudah berjalan. Catat baseline screenshot, versi dan tes. Jangan menandai rilis sebagai v1.7.0 hanya dengan mengganti tulisan. Jika fondasi belum lengkap, implementasikan bagian yang diperlukan dan laporkan kekurangan aktual.

## 2. P0 — Reproduksi dan perbaiki sumber versi lama

Temuan berikut berasal dari salinan pendukung. Nomor baris bisa berubah. Cari simbol dan literal lagi pada checkout aktif.

| Lokasi | Temuan referensi | Tindakan |
|---|---|---|
| js/main.js portal, sekitar baris 579 | renderPlayerProgressHub() menanam CLUB MANIA · v1.2.0 dalam template | Ambil versi rilis game yang terpasang secara dinamis |
| js/main.js sekitar 541–546 | fallback XP 120, kapasitas 12 dan total misi 8 | Pakai ringkasan tervalidasi dan aturan game yang sama |
| js/games-data.js | gamesData.featured.version berisi v1.3.0 | Hubungkan ke metadata rilis yang sama |
| manifest/games.json | entri club-mania masih 1.2.0 | Hasilkan dari sumber rilis saat build dan periksa konsistensinya |
| shared/denzplay-bridge.js | default saveGameEntry memakai 1.2.0, demo memakai versi lain, getSummary bisa memakai entry.version | Pisahkan versi aplikasi, versi save historis dan skema numerik |
| games/Club-Mania/js/ | version.js, storage.js, main.js dan kemungkinan bridge.js lokal | Audit seluruh pembaca dan penulis, termasuk demo, ekspor dan impor |
| index.html, server.mjs, cache, dist dan HTML mandiri | Bisa memuat entry point atau bundle lama | Periksa respons aktual serta rujukan aset hasil build |

Cari juga angka versi di Home, Games, News aktif, About, Profile, dialog pemutar, tombol Continue, tautan tab baru, halaman game langsung, menu, Options, patch notes, metadata paket, README, judul halaman dan kartu berbagi bila ada. Bedakan versi portal, versi game lain dan versi Club Mania. Jangan mengganti angka secara global. Pertahankan changelog historis, fixture migrasi, berita bertanggal dan nama arsip lama.

### Satu sumber versi yang dapat diuji

- Gunakan APP_VERSION di modul ringan tanpa efek samping sebagai sumber tunggal. Bila modul saat ini tergantung DOM, ekstrak metadata murni dan ekspor ulang untuk kompatibilitas. Pisahkan nilai semver mentah, label tampilan dengan satu awalan v, channel Preview, codename Celebrity Lifestyle dan build ID bila tersedia.
- Portal dan game memakai sumber yang sama. Pastikan path relatif benar dari root portal dan game. HTML mandiri menyematkan nilai yang dihasilkan saat build tanpa bergantung pada server. Sediakan satu perintah sinkronisasi dan satu perintah pemeriksaan tanpa menulis. Dokumentasikan dan jalankan keduanya. Build harus gagal jika data rilis hasil generasi berbeda.
- Versi pada judul kartu menunjukkan rilis yang tersedia di portal. Versi terakhir yang menulis save boleh ditampilkan terpisah sebagai informasi historis. Membuka profil tidak boleh mengubah save, waktu Last saved, progres atau slot akun. Jangan memakai versi save sebagai pengganti label rilis.
- Bila game dalam iframe melaporkan versi berbeda dari katalog, tampilkan pemberitahuan pembaruan dan pilihan muat ulang setelah progres aman. Jangan menutupi ketidakcocokan dengan memaksa label. Periksa event.origin, event.source, gameId dan bentuk payload. Gunakan targetOrigin spesifik dan jangan mengirim kredensial.
- Jika metadata gagal dimuat, gunakan label netral seperti Club Mania dan catat masalah. Jangan menebak nomor rilis. Pastikan kegagalan satu metadata tidak mematikan seluruh portal.
- Periksa HTTP cache, cache service worker bila memang ada, impor transitif, URL iframe dan output lama. Gunakan fingerprint build atau mekanisme invalidasi yang konsisten. Jangan meminta pemain menghapus localStorage, akun, cookies atau seluruh data situs. Jangan memaksa reload di tengah permainan.
- **Tes anti-hardcode** — Di build uji sementara, ubah hanya sumber versi ke 1.7.1-test.1. Bangun ulang. Semua label rilis aktif harus mengikuti otomatis. Pulihkan target 1.7.0 Preview, buat ulang artefak dan pastikan versi uji tidak tertinggal.

## 3. P0 — Benahi kartu progres dan lindungi data

Gunakan contoh sintetis dari screenshot. Venue Peron Senja, rating 2,6, level 1, XP 0, kas $851, Day 1 pukul 21.17, nol tamu dan nol misi selesai. Buat save uji berlabel lama. Jangan memakai akun asli atau memasukkan contoh ini ke data produksi.

- Buat kontrak ringkasan bersama untuk gameId, slot, venue, tier, cash, rating, day, waktu simulasi, level, XP, XP berikutnya, tamu, kapasitas efektif, misi aktif, misi selesai, timestamp, versi penulis save dan skema. Hitung dari state serta fungsi aturan asli, bukan teks DOM atau angka contoh.
- Kartu menunjukkan 0/12 pada screenshot. Angka 12 juga muncul sebagai fallback di source. Periksa kapasitas aktual sebelum mengubahnya. Gunakan kapasitas efektif setelah semua bonus yang sah. Untuk tier 1 tanpa bonus harapkan 0/8. Bila save yang sah berkapasitas 12, pertahankan 12. Jika data tidak cukup, tampilkan tanda em dash hingga ringkasan bisa dihitung. Jangan menyimpulkan tier dari level saja.
- Pertahankan angka nol dengan pemeriksaan nullish. Jangan mengubah kas nol menjadi saldo awal. Ambil XP berikutnya dari progression dan penyebut Goals dari daftar misi yang sesuai. Bedakan jumlah tamu pada save terakhir dari angka live. Render nama klub dan data impor sebagai teks aman.
- Perbarui kartu setelah save, exit, navigasi SPA, fokus ulang, pergantian akun, storage event tab lain dan Continue dari iframe. Jangan menambah listener berulang. Abaikan pesan terlambat milik slot yang sebelumnya aktif.
- Pertahankan version numerik untuk format save bila itu kontrak lama. Simpan gameVersion sebagai string semver terpisah. Tangani entri lama yang version-nya tertimpa string rilis menggunakan migrasi tervalidasi. Kenali skema dari struktur yang terbukti. Jika tidak dikenali atau berasal dari versi masa depan, buka read-only dengan opsi ekspor. Jangan diam-diam mereset data.
- Migrasi harus idempoten dan aman bila storage penuh. Jangan menimpa save akun dengan demo tamu. Verifikasi backup, impor, ekspor, pergantian akun, login dari demo dan dua tab. Saat hanya membaca profil lama, pertahankan byte save asli.
- Uji langsung /profile sebelum game dibuka, setelah Continue, setelah keluar, setelah refresh biasa dengan cache lama dan pada browser bersih. Setelah build v1.7.0 siap, kartu harus menunjukkan **CLUB MANIA · V1.7.0** sekalipun save lama dibuat pada v1.2.0. Semua nilai progres yang sah harus tetap sama.

## 4. Fondasi yang harus tetap berfungsi

| Fitur | Kriteria |
|---|---|
| New Game | Mini Lounge 6×6, 36 petak, Lv 1, $800, kapasitas dasar 8. Tidak ada lantai hitam atau dinding 14×14 mengelilinginya |
| Expand | Urban Club 8×8, kapasitas dasar 14, Lv 2 dan $1.500. Grand Nightclub 14×14, kapasitas dasar 24, Lv 4 dan $4.500. Preview, konfirmasi, batal dan pemotongan sekali |
| Waktu | 21.00–04.00 dalam 600 detik aktif pada 1×. Jeda dan 1,5×. Waktu dimulai saat Buka Klub. Dialog keputusan, build, laporan dan tab tersembunyi menghentikan simulasi |
| Malam pertama | Empat minuman memberi bonus $75 sekali. Tidak ada insiden negatif pada tiga menit aktif pertama. Jangan menambah tutorial bertumpuk |
| Ekonomi | Pertahankan harga, stok, upah prorata, promo, kas, ledger, laporan, bonus, pembelian dan refund. Jangan menggandakan transaksi lama |
| Dunia | Pertahankan animasi, properti, interaksi sosial, DJ, battle, furnitur, jalur, relasi langganan, venue, mode cerita, akses mandiri dan demo portal |

Jangan mempercepat permainan demi menghadirkan selebritas. Setiap aktivitas baru bersifat opsional. Klub tetap dapat berkembang lewat layanan reguler.

## 5. v1.7.0 — Celebrity Lifestyle

**Tujuan permainan** — Pemain bisa membangun reputasi lewat layanan yang baik, mengenal artis yang datang, lalu mengundang mereka kembali untuk malam khusus. Klub kecil tetap menarik bagi artis yang menyukai suasana intim.

### 5.1 Gunakan sistem lama

Audit js/socialSystem.js, js/ai.js, js/main.js, events, DJ, missions, venue, storage dan ledger. Cari artistRelations, famousBoard, _rollCelebrityProfile(), _createPatron(), serveVip() dan pemicu kedatangan yang ada. Bangun di atas sistem ini. Jangan membuat NPC, penghargaan, pemasukan atau loop AI kedua untuk kunjungan yang sama.

Buat minimal delapan karakter dewasa fiktif orisinal. Contoh awal berikut bisa disesuaikan dengan roster yang sudah ada.

| Artis | Karakter | Keinginan saat berkunjung | Interaksi khas |
|---|---|---|---|
| Naya Lazu | Penyanyi indie | Suasana santai dan tempat duduk | Mengobrol dengan owner |
| Raka Orbit | DJ elektronik | Transisi musik sesuai selera | Bertukar gestur dengan DJ |
| Mira Sora | Penari | Ruang dansa yang lega | Mengajak kelompok menari |
| Juno Karsa | Fotografer | Area dengan cahaya lembut | Mengambil foto interior |
| Vela Arum | Kreator kuliner | Hidangan tepat waktu | Mengulas pelayanan meja |
| Bima Senja | Produser musik | Kualitas booth dan antrean tertib | Mengamati penampilan DJ |
| Keira Nala | Desainer | Dekorasi konsisten | Memuji sudut favorit |
| Arga Rona | Pembawa acara | Interaksi penonton | Memimpin tepuk tangan |

Gunakan ID stabil, tampilan persisten, warna aksen, gaya rambut, pakaian, gestur, selera, toleransi antrean dan preferensi privasi. Pertahankan karakter lama dengan tabel alias saat migrasi nama. Gunakan aset proyek atau karya orisinal. Jangan meniru figur publik, karakter berlisensi atau musik terkenal.

### 5.2 Reputasi yang bisa dipahami

Bedakan rating layanan bintang, hype sesaat, popularitas jangka panjang dan relasi individu. Tampilkan satu indikator ringkas Fame 0–100 dengan penjelasan faktor perubahannya. Contoh awal untuk diuji:

- 0–19 dikenal di lingkungan sekitar, 20–39 mulai dibicarakan, 40–59 populer di kota, 60–79 tujuan utama, 80–100 klub ikonik.
- Beri pengaruh pada layanan sukses, waktu tunggu, kebersihan, kepuasan tamu reguler dan acara selesai. Normalisasi terhadap jumlah tamu agar klub kecil tetap bersaing. Hindari perhitungan keliru ketika tidak ada pengunjung.
- Batasi perubahan normal per malam, misalnya −3 hingga +6. Jangan menghukum malam tanpa acara atau hari ketika pemain tidak membuka aplikasi. Cegah spam interaksi dan pengulangan hadiah saat reload.
- Tampilkan alasan konkret di laporan, misalnya “+2 karena pesanan terselesaikan tepat waktu”. Tampilkan angka sesuai hasil perhitungan aktual. Simpan rincian yang jumlahnya sama dengan perubahan setelah pembatasan.
- Relasi berkembang dari belum kenal → kenal → akrab → langganan → mitra. Hormati level sebelumnya. Kenaikan mengikuti kualitas kunjungan berbeda, preferensi dan interaksi dua arah. Jangan membuat spam tombol menjadi cara tercepat menaikkan relasi.

### 5.3 Kunjungan organik dan undangan

1. Malam pertama tetap fokus pada belajar. Mulai malam kedua, beri peluang perkenalan gratis dengan artis yang cocok dengan fasilitas aktif. Bila belum ada kesempatan sampai malam ketiga, tawarkan perkenalan opsional yang tidak memerlukan VIP booth. Pemain boleh menolak tanpa penalti.
2. Gunakan alur ditawarkan → disetujui → dijadwalkan → tiba → beraktivitas → memberi kesan → pulang → selesai. Tangani cabang ditolak, dibatalkan, fasilitas hilang, klub penuh dan acara berakhir. Simpan visitId, status dan waktu simulasi. Gunakan seed agar reload tidak mengundi lagi.
3. Gunakan satu slot acara utama per malam, termasuk promo v1.6 bila memakai slot yang sama. Perlihatkan konflik sebelum pembayaran. Tamu artis dan rombongan dihitung dalam kapasitas. Beri pilihan menunggu atau menjadwalkan ulang jika penuh. Jangan mengusir pengunjung biasa untuk memberi ruang.
4. Saat datang, artis masuk lewat pintu, melihat sekitar, menyapa lalu melakukan aktivitas sesuai kepribadian. Sebagian pengunjung melambaikan tangan, berfoto jika diizinkan atau ikut menari. Sebagian lain meneruskan kegiatan biasa. Batasi kerumunan dan hindari menutup pintu, bar serta jalur staf.
5. Sediakan aksi menyapa, menawarkan tempat duduk, melayani pesanan, mengundang ke panggung, meminta foto dan memberi ruang pribadi. Beri cooldown, syarat, biaya dan respons yang sesuai. Penolakan foto harus dihormati. Jangan memaksa interaksi atau memotong uang untuk aksi yang gagal.
6. Akhiri kunjungan dengan ulasan singkat berdasarkan hal yang benar-benar dialami. Lepaskan reservasi, update relasi, tulis hasil ke laporan dan Famous Board sekali. Bila fasilitas dipindahkan saat dipakai, cari alternatif legal atau batalkan tujuan dengan aman.

### 5.4 Acara dan keputusan bisnis

Implementasikan tiga acara yang berbeda. Setiap acara memiliki persiapan, tindakan pemain, tanda keberhasilan, konsekuensi parsial dan jalur batal.

| Acara | Cocok untuk | Sasaran |
|---|---|---|
| Lounge Sessions | Mini Lounge, tanpa pembelian ekstra wajib | Sambut tamu dan selesaikan dua layanan tepat waktu |
| Guest DJ Night | Booth aktif dan ruang dansa | Cocokkan genre dan buat pengunjung ikut menari |
| Spotlight Dinner | Dapur dan kursi yang dapat dijangkau | Antar pesanan artis tanpa membiarkan layanan reguler terabaikan |

Sesuaikan sasaran dengan kapasitas, fasilitas dan waktu tersisa. Tampilkan perkiraan biaya, fee artis, syarat, hadiah, durasi dan risiko sebelum pemain setuju. Jangan menjanjikan profit pasti. Bila fasilitas belum ada, beri jalur untuk membuka syaratnya. Gunakan sistem DJ, makanan dan animasi yang tersedia.

- Lewatkan biaya, tiket, layanan, bonus dan refund melalui transaksi v1.6. Pisahkan kunjungan organik dari kontrak berbayar. Jangan memungut tiket pada artis undangan jika kontrak membebaskannya. Jangan menagih dua kali lewat jalur spawn dan event.
- Gunakan kunci stabil per slot, malam, visitId dan jenis aksi. Tombol ganda, reload atau pergantian tab tidak boleh menciptakan fee, hadiah, foto atau XP ganda. Jangan mengambil uang bila penyimpanan transaksi gagal.
- Contoh uji terisolasi dengan kas awal $851, fee $100, penjualan $160 dan bonus $25 tanpa transaksi lain menghasilkan $936. Reload harus tetap $936. Pada cabang terpisah, pembatalan dengan refund penuh sebelum mulai mengembalikan kas menjadi $851 sekali.
- Pertahankan ekspansi pertama sekitar malam 2–3 dan ekspansi akhir sekitar malam 6–9 untuk strategi wajar sebagai target evaluasi. Jangan mengunci ekspansi di balik Fame, mempercepat waktu, memberi uang tersembunyi atau menjadikan artis wajib.

### 5.5 Antarmuka dan presentasi

- Tempatkan satu akses ke Famous Board dari menu yang relevan. Gunakan tiga tab Artis, Agenda dan Kenangan. Pertahankan akses cepat ke Serve, Expand, jam, target dan laporan bisnis.
- Kartu artis menampilkan potret, nama, preferensi yang telah diketahui, relasi, kunjungan sebelumnya dan alasan undangan tersedia atau terkunci. Agenda menampilkan satu tindakan utama. Kenangan memakai potret dan detail acara tersimpan, bukan gambar palsu atau screenshot base64 besar dalam localStorage.
- Tambahkan feed lokal fiktif berisi ulasan yang timbul dari event nyata dalam game. Jangan mengirim data atau menerbitkan posting ke platform eksternal. Batasi riwayat, simpan ID untuk mencegah duplikasi.
- Saat artis datang, tampilkan notifikasi kecil tanpa mengambil alih kamera. Gerakan tubuh, tatapan, gestur tangan, ponsel, mikrofon dan alat DJ harus sesuai aktivitas. Batasi balon dialog. Hormati reduced motion. Tidak ada strobe agresif.
- Pada profil DenzPlay, tampilkan Fame dan jumlah kunjungan artis hanya jika ringkasan valid tersedia dan ruang cukup. Jangan mengganti informasi utama, memuat seluruh game di profil atau menampilkan statistik rekaan untuk save lama.

## 6. Validasi dan syarat rilis

Gunakan suite yang ada, tes tambahan dan browser nyata melalui Playwright atau alat setara. Kerjakan ulang kegagalan sebelum menutup tahap.

| Uji | Hasil wajib |
|---|---|
| Profil lama | Muat /profile sebelum membuka game. Label mengikuti build baru, timestamp dan saldo $851 tetap. Versi lama tetap dapat dibaca sebagai riwayat |
| Portal lengkap | Home, Games, Profile, player, Continue, tab baru, menu, Options, manifest dan standalone menampilkan versi rilis yang sama |
| Uji versi sementara | Perubahan satu sumber memutakhirkan semua label aktif tanpa edit manual. Build akhir kembali ke 1.7.0 |
| Cache campuran | Portal baru dan iframe lama terdeteksi. Reload normal setelah update tidak menghilangkan progres |
| Kapasitas | Tier 1 polos 8, tier 2 polos 14, tier 3 polos 24. Kapasitas efektif dengan bonus sama dengan HUD. Nol dan data tidak diketahui dibedakan |
| Save lama | Uji v1.2 sampai v1.6 sesuai fixture yang ada. Bedakan fixture sintetis dari save nyata. Uji impor salah, skema masa depan, storage penuh, demo dan dua akun |
| Gameplay | 36 → 64 → 196 petak. Uang dipotong sekali. Tidak ada petak terkunci terlihat sebagai lantai aktif. 300 detik di 1× menunjukkan 00.30, 600 detik menunjukkan 04.00 |
| Kunjungan | Uji klub penuh, kursi hilang, pengunjung pergi, privasi, jadwal konflik, pembatalan, staf dan pemain melayani bersamaan, serta reload di setiap tahap |
| Ekonomi | Kedua contoh kas, upah, stok, bonus, refund, perubahan Fame dan rekonsiliasi laporan konsisten. Simulasikan minimal 20 seed selama 10 malam dengan dan tanpa acara |
| Regresi | Toko, penempatan, jual, rotasi, jalur, venue, pakaian, night goals, shift, DJ, dance battle, audio, bisnis, Pause dan Continue tetap berfungsi |

Uji viewport 360×800, 390×844, 844×390, 800×1280, 1280×800, **1536×864 sesuai screenshot**, dan 1920×1080. Periksa visual screenshot sebelum dan sesudah di /profile, menu, lounge awal dan acara. Uji Firefox dan Chromium bila tersedia. Catat perbedaan emulasi dan perangkat fisik. Ukur frame time p95 pada 8, 14 dan 24 tamu. Jangan menyatakan lulus jika belum dijalankan.

## 7. Penyerahan oleh CLI

Buat checkpoint setelah audit, perbaikan portal, migrasi, fitur artis, balancing dan pengemasan. Simpan docs/v1.7.0/PROJECT_STATUS.md agar sesi berikutnya dapat melanjutkan. Bereskan pekerjaan yang bisa dilakukan tanpa menunggu persetujuan rutin.

Hasil implementasi CLI harus mencakup:

1. Source game dan perubahan minimal portal yang teruji. Buat daftar semua file yang berubah dan alasan masing-masing.
2. **DenzPlay-Club-Mania-v1.7.0-Update.zip** dengan struktur relatif root DenzPlay, berisi seluruh file portal dan game yang diperlukan untuk pembaruan, termasuk dependensi metadata baru. Sertakan daftar file, prosedur backup, pemasangan, perintah build, restart lokal bila diperlukan, pengecekan profil dan rollback. Uji pemasangan di salinan bersih. Jangan menyertakan data pemain, rahasia, repositori Git, node_modules atau game lain.
3. Club-Mania-v1.7.0.zip khusus game serta Club-Mania-v1.7.0.html mandiri. Jelaskan bahwa **mengganti folder game saja tidak memperbarui template /profile milik portal**.
4. Dokumentasi sumber versi, perintah sinkronisasi, tes anti-hardcode, migrasi, hasil simulasi, perbandingan screenshot dan kendala nyata. Pisahkan lulus, gagal dan belum diuji.
5. Ringkasan untuk pemain yang menyebut lokasi label lama, root yang sedang dilayani, versi portal dan game yang benar-benar teramati, cara memasang paket yang tepat, serta hal yang belum dapat diverifikasi.

Jangan menyatakan masalah selesai bila profil masih menampilkan v1.2.0 atau katalog aktif masih mengiklankan v1.3.0. Mulai sekarang dari root DenzPlay dan reproduksi /profile menggunakan akun uji.
