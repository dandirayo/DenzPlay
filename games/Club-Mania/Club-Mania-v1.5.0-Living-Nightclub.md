# Club Mania v1.5.0 — Living Nightclub
## Master prompt untuk coding agent di CLI

Kerjakan langsung di repository yang sedang dibuka. Bertindak sebagai pengembang game Canvas 2D, animator, perancang simulasi, dan penguji. Jalankan audit, implementasi, pengujian visual, perbaikan, dan pengemasan hingga selesai. Gunakan Bahasa Indonesia untuk laporan. Pertahankan bahasa UI yang sudah ada.

**Prioritas pemain** — Begitu menekan New Game, pemain melihat lounge kecil yang sudah berfungsi. Ia punya waktu untuk belajar, melayani tamu, menabung, lalu memutuskan sendiri kapan memperluas klub. Selama pemain mengamati, pengunjung tetap punya aktivitas yang masuk akal.

Urutan kerja wajib dimulai dari ukuran ruangan, versi yang benar-benar terbuka, dan tempo. Selesaikan serta buktikan ketiganya sebelum menambah dekorasi. Jangan berhenti setelah menulis rencana.

## 0. Siapkan skill dan lindungi pekerjaan lama

1. Deteksi CLI, OS, shell, Git, package manager, petunjuk AGENTS.md, dan mekanisme skill yang benar-benar didukung. Inventarisasi skill aktif.
2. Cari dan instal skill kompatibel yang belum tersedia untuk pengembangan web game Canvas, animasi karakter 2D, desain isometrik, AI dan pathfinding, UI responsif, Playwright, pengukuran performa, debugging serta pengujian regresi. Pilih paket yang mencakup beberapa kebutuhan jika tersedia. Prioritaskan registry resmi CLI dan repositori penerbit asli. Periksa sumber, lisensi, izin, kode instalasi, versi atau commit. Gunakan instalasi lokal proyek jika didukung. Jangan mengarang nama paket, menjalankan skrip asing tanpa ditinjau, menghapus konfigurasi, atau mengakses kredensial.
3. Verifikasi tiap skill dapat ditemukan dan digunakan. Bila perlu restart, catat perintah yang terverifikasi. Untuk kemampuan yang tidak tersedia, buat panduan lokal SKILL.md sesuai format CLI dan lanjutkan dengan tool yang ada. Bedakan skill terpasang, panduan lokal, dan dependensi pengujian. Simpan hasil di docs/v1.5.0/SKILLS_INSTALLED.md.
4. Temukan games/Club-Mania/ atau root game mandiri. Ubah hanya Club Mania. DenzPlay adalah portal company profile. Baca integrasinya bila tersedia. Jangan mengubah portal, game lain, Git remote atau server. Jangan push, deploy, reset, clean, atau menimpa perubahan pengguna. Rekam status Git, buat checkpoint reversibel, dan gunakan profil browser uji terisolasi.
5. Jalankan tes bawaan dan buka build awal. Rekam menu, New Game, HUD, area lantai, versi, dan satu sesi singkat. Catat masalah awal terpisah dari regresi. Jika basis masih v1.3.0, cari sumber v1.4.0 di workspace, bandingkan dan pertahankan perubahan lokal. Bila tidak ada, implementasikan kompatibilitas fitur v1.4.0 yang hilang dari basis tersedia. Jangan sekadar mengganti label versi.

## 1. Pastikan build yang dimainkan benar

Pada bahan referensi, js/version.js game berisi v1.4.0 Preview, sedangkan js/games-data.js milik portal menampilkan v1.3.0. Pemain melaporkan melihat V 1.3.0. Verifikasi lagi di checkout aktual.

- Telusuri URL yang dibuka, iframe, judul dialog induk, entry point, file HTML mandiri, modul JS yang dimuat, cache browser dan service worker bila ada. Bandingkan versi di respons jaringan, menu, Options, catatan rilis, dan katalog portal. Catat lokasi persis label lama. Jangan menganggap cache sebagai satu-satunya penyebab.
- Jadikan APP_VERSION sumber versi game. Target akhir **v1.5.0 Preview · Living Nightclub**. Sinkronkan badge, pengaturan, changelog, package, metadata save, build HTML dan aset yang di-cache. Pertahankan riwayat versi lama di changelog dan pengenal migrasi. Pisahkan versi aplikasi dari angka skema save.
- Bila label lama berada di luar game, buat docs/v1.5.0/PORTAL_VERSION.md berisi path, field, nilai sekarang dan usulan perubahan minimum untuk entri Club Mania. Jangan menyentuh portal atau menyatakan label portal sudah berubah.
- Uji sesi dengan cache lama dan profil bersih. Jangan menghapus localStorage pemain. Sertakan URL atau nama file yang harus dibuka untuk memeriksa build baru.

## 2. New Game harus benar-benar kecil

Gunakan tier terkecil yang sudah didefinisikan di game. Pertahankan koordinat lama agar furnitur dan save tetap kompatibel.

| Tahap | Ruangan | Batas inklusif | Kapasitas dasar | Syarat awal untuk diuji |
|---|---|---|---|---|
| 1 · Mini Lounge | 6×6, 36 petak | x 0–5, y 2–7 | 8 tamu | Lv 1, saldo $800 |
| 2 · Urban Club | 8×8, 64 petak | x 0–7, y 1–8 | 14 tamu | Lv 2 dan $1.500 |
| 3 · Grand Nightclub | 14×14, 196 petak | x 0–13, y 0–13 | 24 tamu | Lv 4 dan $4.500 |

Angka di atas mengikuti konfigurasi referensi. Jika checkout berbeda, dokumentasikan selisihnya dan jaga progres lama. Bedakan luas lantai, petak yang dapat dilalui, dan kapasitas tamu.

### Perbaikan inti renderer

Pada versi referensi, _getStaticFloorCanvas() di js/engine.js mengulang seluruh CONFIG.GRID_SIZE dan memberi warna gelap pada petak di luar tier. Akibatnya lounge terlihat berdiri di tengah lantai raksasa. Audit juga penggambaran dinding, fondasi, latar venue, lampu dan garis tepi yang memakai ukuran maksimum.

1. Pertahankan grid logis 14×14 untuk kompatibilitas. Buat satu fungsi untuk mendapatkan batas tier aktif dari CONFIG.CLUB_TIERS. Gunakan batas yang sama untuk render, kamera, klik, build, spawn, reservasi, collision, AI, dan pathfinding.
2. Render interior hanya dari minX sampai maxX dan minY sampai maxY. Jangan menggambar lantai gelap, garis grid, fondasi kosong, neon perimeter, atau dinding 14×14 di luar ruangan awal. Periksa apakah gambar latar venue sudah memuat bidang kosong. Tutup atau adaptasikan bagian itu secara konsisten dengan jalan, atap atau fasad eksterior.
3. Pindahkan kedua dinding belakang, dekorasi dinding, pintu, papan klub, sudut, dan bayangan ke batas fisik ruang aktif. Pertahankan pintu yang dapat dilalui di (0,6) bila koordinat referensi masih berlaku. Bagian yang belum dibeli hanya terlihat sebagai pratinjau ketika panel Expand dibuka.
4. Gunakan proyeksi isometrik 2:1. Hitung bounding box dari empat sudut luar petak termasuk maxX+1 dan maxY+1, tinggi dinding, objek tertinggi, HUD serta safe area. Saat masuk game, tampilkan seluruh lounge tanpa memotong pintu atau meja DJ. Jangan menyelesaikan masalah dengan zoom saja. Uji ulang setelah rotasi layar, ganti venue dan ekspansi.
5. New Game selalu mulai tier 1 setelah konfirmasi jika ada save. Continue memulihkan tier yang tersimpan. Untuk save lama tanpa tier, cari tier terkecil yang memuat seluruh footprint objek sesuai rotasi, dengan memperhatikan bukti progres ekspansi lama. Jangan mengecilkan klub yang sudah dibeli, memindahkan barang, atau menghapus objek diam-diam.
6. Siapkan lounge awal dengan booth DJ, dua speaker, bar kecil, lantai dansa 2×2, lampu dinding dan sirkulasi. Gunakan detail dinding agar ruang jalan tetap lega. Validasi pintu → bar → area dansa → keluar. Pastikan owner, staf dan tamu muncul di petak legal yang terhubung. Bila tempat interaksi penuh, antre atau pilih aktivitas lain.

### Ekspansi atas keputusan pemain

- Tombol Expand terlihat dan dapat dijangkau tanpa menebak lokasi geser pada HP. Tampilkan ukuran kini dan berikutnya, tambahan luas, kapasitas, level, harga, saldo sesudah pembelian, dan kekurangan syarat.
- Preview hanya menyorot tambahan 28 lalu 132 petak. Cancel tidak mengubah apa pun. Level naik hanya membuka kesempatan membeli. Jangan memperluas ruangan otomatis.
- Saat konfirmasi, validasi ulang saldo, tier dan level. Cegah ketukan ganda, potong uang satu kali, pertahankan semua furnitur, buka batas baru, bangun ulang navigasi dan cache lantai, perbarui kamera dan simpan secara konsisten. Jika penyimpanan gagal, kembalikan transaksi dan beri pesan yang jelas.
- Tampilkan animasi singkat dinding bergeser, cahaya menyala dan kamera menyesuaikan. Hormati reduced motion. Tier akhir menampilkan MAX. Uji pembelian, pembatalan, saldo kurang, klik berulang dan reload pada setiap tahap.

## 3. Tempo santai sejak detik pertama

Terapkan angka berikut sebagai parameter awal yang dapat disetel di satu konfigurasi. Ukur hasil bermain sebelum menetapkan keseimbangan akhir.

| Komponen | Target mode Santai bawaan |
|---|---|
| Satu malam 21.00–04.00 | 600 detik permainan aktif, sebelumnya 180 |
| Awal permainan | Waktu berhenti sampai pemain memilih Buka Klub. Panduan dapat dilewati |
| Kedatangan pertama | 5–8 detik setelah buka |
| Kedatangan berikutnya | Acak 18–30 detik pada tier 1, bertahap lebih ramai pada tier lanjut |
| Antrean bar | 35–50 detik toleransi di tier 1, indikator mendesak hanya menjelang habis |
| Insiden negatif | Tidak muncul selama 3 menit aktif pertama malam pertama |
| Penggajian | Pertahankan total beban dasar per malam. Bila awalnya empat kali, jadwalkan pada 25%, 50%, 75%, 100% |
| Ekspansi pertama | Target terjangkau setelah sekitar 2–3 malam bermain wajar |
| Ekspansi terakhir | Target sekitar malam ke-6 sampai ke-9, tanpa pembelian otomatis |

- Pertahankan target malam pertama melayani empat minuman dan bonus $75 satu kali bila memakai v1.4.0. Buat panduan singkat untuk Serve, Staff, Goals dan Expand. Pastikan pengunjung benar-benar memesan cukup minuman.
- Sediakan kontrol Jeda, Santai 1× dan Normal 1,5×. Simpan preferensi. Mode default sudah santai pada 1×. Jangan mengalikan delta waktu dua kali.
- Pisahkan jam simulasi, waktu animasi dan waktu audio. Jam bisnis mengatur kebutuhan, antrean, pendapatan pasif, spawn, cooldown, insiden dan gaji. Gerak kaki, respons tombol, kamera, musik dan tarian tetap natural. Hindari gerakan lambat yang terasa patah.
- Hentikan simulasi saat panduan, pembangunan, pemindahan barang, pratinjau ekspansi, konfirmasi, laporan malam, atau tab tersembunyi. Pulihkan keadaan jeda sebelumnya saat panel ditutup. Jangan mengejar waktu yang hilang ketika tab aktif lagi. Pastikan alat build tetap merespons sentuhan saat simulasi dijeda.
- Audit seluruh konstanta tersebar di config, main, AI, gameplay, events, progression, missions, nightGoals dan nightMode. Jangan menaikkan durasi malam sambil membiarkan pemasukan pasif, XP atau gaji berlipat tanpa pengukuran. Pisahkan mode cerita Kereta Terakhir dari sandbox.
- Simpan fraksi malam lama saat migrasi, misalnya 90/180 menjadi 300/600. Tandai basis durasi agar konversi hanya terjadi sekali. Pertahankan status gaji, hadiah, misi dan laporan yang sudah diproses.
- Pertahankan aturan demo DenzPlay yang ada. Jika batasnya 5 menit, jelaskan kepada pemain sebelum mulai bahwa satu malam santai lebih panjang dari demo. Simpan posisi waktu saat login dan lanjutkan tanpa menimpa progres akun lama. Uji pengalaman penuh di versi mandiri dan akun uji.
- Jalankan simulasi beberapa seed untuk pemain pasif, pemain yang rutin menekan Serve, dan pemain yang menyewa staf. Catat pemasukan, pengeluaran, XP, tamu pergi, malam pertama saat kedua ekspansi mampu dibeli, dan penyesuaian yang dilakukan. Jangan menambahkan penguncian malam paksa hanya untuk memenuhi target.

## 4. Living Nightclub — karakter dan kehidupan sosial

Perluas sistem yang ada di ai.js, assets.js, socialSystem.js, danceSystem.js dan djSystem.js. Hindari dua loop AI atau dua sistem pembayaran paralel.

### Karakter

- Buat renderer berlapis dengan bayangan kontak, kaki dan sepatu terpisah, pinggul, badan, dua lengan, tangan, kepala, rambut, alis, mata, mulut, aksesori dan benda yang dipegang. Gunakan proporsi mini bergaya ilustratif dan siluet terbaca pada HP.
- Variasikan tampilan tamu dewasa dengan target 16 gaya rambut, 10 warna rambut, 8 warna kulit, 20 kombinasi busana, 8 sepatu, 12 aksesori, 8 ekspresi dan 4 bentuk tubuh. Gunakan seed persisten untuk langganan. Sediakan orientasi delapan arah bila sesuai renderer.
- Terapkan transisi pose untuk bernapas, berkedip, menoleh, berjalan, berlari, masuk, mengantre, melambai, berbicara, mendengar, tertawa, duduk, berdiri, memesan, membayar, makan, minum, memotret, melihat ponsel, bertepuk tangan, menari, bersorak, kecewa, lelah, marah dan keluar. Variasikan fase per karakter. Hindari semua NPC memantul serempak.
- Saat berjalan, langkah kaki bergantian dan ayunan tangan berlawanan. Saat minum, tangan mengangkat gelas ke mulut. Saat duduk, pinggul mengikuti titik duduk dan kaki menghadap meja. Pastikan posisi tangan, nampan, gelas dan kursi mengikuti arah tubuh.

### Interaksi dan kecerdasan tamu

- Perluas Utility AI dengan rasa lapar, haus, energi, kesenangan, kebutuhan sosial, kesabaran, anggaran, selera musik, kebersihan, kenyamanan dan suasana hati. Beri bobot berbeda untuk penari, tamu pendiam, pencinta makanan, influencer, VIP, selebritas, rombongan, langganan dan pembuat masalah.
- Beri jeda berpikir, durasi minimum aktivitas dan cooldown agar pilihan stabil. Tamu dapat mengamati ruangan, memesan, menari, istirahat, mengobrol, berfoto, menonton DJ, bergabung dengan teman, menulis ulasan lalu pulang. Variasikan urutannya.
- Bentuk percakapan 2–4 orang hanya jika ada tempat. Atur arah tatap, jarak, pergantian pembicara dan respons pendengar. Tambahkan tos, salam, swafoto, perayaan, perselisihan dan rekonsiliasi. Batasi maksimal tiga balon dialog biasa sekaligus. Hindari tumpang tindih dengan HUD dan indikator tugas.
- Simpan hubungan dari orang asing hingga teman dekat atau rival. Batasi ukuran riwayat. Langganan mengingat kunjungan, DJ, minuman, kursi favorit, kepuasan, teman dan interaksi owner. Tampilkan kartu tamu dengan kebutuhan, aktivitas, anggaran, riwayat serta aksi menyapa, mengobrol, menawarkan minum, mengajak menari, foto dan undangan VIP. Terapkan efek, biaya dan cooldown nyata.
- Reservasikan kursi, posisi percakapan, titik layanan dan tempat menari. Lepas reservasi ketika tujuan berubah, furnitur dipindah, tamu keluar atau jalur gagal. Gunakan pemulihan untuk karakter tersangkut. Jangan menumpuk karakter pada satu titik.

### DJ, tarian dan staf

- Buat 12 rutinitas asli dengan perbedaan lengan, kaki, pinggul dan badan, termasuk groove, side step, disco point, shuffle, hip swing, body wave, hands up, spin, robot, two-step, party jump dan freestyle. Sinkronkan dengan BPM sistem audio yang ada. Dukung solo, pasangan, grup, lingkaran, Follow the DJ dan battle sesuai kapasitas ruangan.
- Saat drop, sebagian menoleh, mengangkat tangan, bersorak atau merekam. Pertahankan variasi respons. DJ memakai headphone, memutar deck, mengatur mixer dan berinteraksi dengan penonton.
- Bartender mengambil gelas, meracik dan menyajikan. Pelayan mencatat pesanan, membawa nampan dan membersihkan meja. Cleaner mendatangi noda dan mengepel. Bouncer menjaga pintu serta mengantar tamu bermasalah keluar. Promoter menyambut tamu. Owner bisa menyapa, membantu layanan dan menari.
- Hubungkan animasi ke transaksi yang sama dengan tombol Serve. Uji saat staf dan pemain melayani tamu yang sama secara bersamaan. Hanya satu pembayaran, satu penambahan XP dan satu pencatatan misi.

## 5. Interior, pencahayaan dan kamera

- Buat identitas asli dengan perspektif 2:1, biru gelap, ungu, sedikit cyan, magenta serta aksen emas hangat. Gunakan aset proyek dan aset asli. Pertahankan audio proyek.
- Tier 1 terasa intim dan selesai. Tier 2 memberi ruang sofa, meja dan area staf. Tier 3 mendukung panggung, ruang VIP, beberapa bar dan area makan. Pertahankan kendali pemain atas tata letak dan sediakan preset opsional dengan preview, biaya, validasi, konfirmasi, cancel dan undo.
- Rapikan detail booth, LED, mixer, speaker, rak gelas, meja, kursi, sofa, piring, lampu, karpet, tanaman, panel akustik, neon dinding, partisi kaca, velvet rope, photo booth dan disco ball. Sesuaikan footprint, rotasi, collision, titik interaksi, harga dan efek dengan skema katalog. Dekorasi kecil di dinding tidak menghalangi rute.
- Urutkan kedalaman secara stabil. Pisahkan bagian depan dan belakang bar, booth dan meja agar badan terlihat benar. Redupkan penghalang saat pemain tertutup.
- Buat lapisan ambient, lampu lantai, cahaya furnitur, lampu panggung, sorot lembut dan pantulan. Sediakan preset Neon Pulse, Sunset Lounge, Midnight Blue, Cyber Purple, Tropical Party, Golden VIP, Underground Red dan Crystal Ice. Hindari kedipan agresif. Sediakan reduced motion, pengurangan lampu dan opsi mematikan partikel serta guncangan kamera.
- Dukung overview, gameplay, close-up, follow owner dan cinematic yang berhenti saat disentuh. Pertahankan pinch, drag, wheel dan recenter. Prioritaskan keterbacaan cash, level, kapasitas, waktu, target malam, antrean, Expand dan status save. Uji kontrol sentuh di HP, tablet, DeX dan desktop.

## 6. Integritas data dan performa

- Pertahankan Canvas 2D dan JavaScript. Gunakan cache lantai per venue dan tier, cache tampilan karakter, pooling partikel, culling, tingkat detail animasi, evaluasi AI bertahap dan anggaran pathfinding. Hindari pembaruan DOM setiap frame bila nilai tidak berubah.
- Sediakan Auto, Low, Medium dan High. Ukur waktu frame median dan p95, penggunaan memori serta jumlah NPC untuk 8, 14 dan 24 tamu. Target desktop 60 FPS, tablet 45–60 dan HP terbatas 30. Nyatakan perangkat dan batas simulasi. Jangan menyimpulkan performa perangkat fisik dari emulasi viewport.
- Pertahankan uang, XP, level, tier, posisi objek, DJ, staf, pakaian, venue, misi, challenge, night shift, pengaturan dan slot akun. Validasi sebelum menulis, lindungi save versi lebih baru dan sediakan ekspor cadangan. Uji data rusak, penyimpanan penuh, pergantian akun, migrasi demo dan reload. Jangan menghapus save lama untuk mengatasi masalah tampilan.

## 7. Bukti penerimaan dan penyerahan

Jalankan tes yang sudah ada dan tambahkan regresi otomatis. Gunakan Playwright atau browser setara pada 360×800, 390×844, 412×915, 800×360, 844×390, 768×1024, 800×1280, 1280×800, 1366×768 dan 1920×1080. Gunakan clock simulasi untuk tes panjang dan ukur juga satu sesi 10 menit pada kecepatan nyata bila memungkinkan.

| Skenario | Bukti kelulusan |
|---|---|
| New Game | Tepat 36 petak interior, batas dinding mengikuti 6×6, tanpa bidang gelap 14×14. Pintu, owner dan bar dapat dijangkau |
| Expand | Preview dan cancel aman. Sesudah bayar luas berubah ke 64 lalu 196 petak. Reload mempertahankan ukuran, posisi barang dan saldo |
| Tempo | Saat menit aktif ke-5 pada 1×, jam klub sekitar 00.30. Menit ke-10 mencapai 04.00. Jeda 60 detik tidak menambah waktu, gaji atau antrean |
| Versi | Menu, Options dan HTML baru menunjukkan v1.5.0 Preview. Sumber label portal eksternal dicatat terpisah |
| Progres | Save lama berhasil dimuat, proporsi waktu terjaga, bonus serta gaji tidak berulang dan slot pengguna tidak tercampur |
| Kehidupan klub | Rekaman menunjukkan percakapan dua arah, tarian berbeda, layanan dengan benda di tangan, duduk yang benar, dan tamu keluar tanpa tersangkut |
| Regresi | Shop, build, rotate, move, sell, venue, wardrobe, DJ, battle, misi, night shift, laporan, audio, kamera, export/import dan login diuji |
| Ketahanan | Simulasi beberapa malam, revisi layout saat ramai, jalur terputus dan ganti orientasi tidak menyebabkan crash atau reservasi permanen |

Periksa screenshot secara visual. Ambil perbandingan sebelum dan sesudah pada zoom bawaan termasuk ketiga tier, bar aktif, obrolan dan tampilan HP. Jika tes gagal, perbaiki lalu ulangi. Pisahkan lulus, gagal, dan belum diuji.

Hasil akhir yang harus dibuat oleh CLI di dalam proyek game:

- Kode sumber terbarui, tes regresi dan README.
- Club-Mania-v1.5.0.zip yang hanya berisi game dan Club-Mania-v1.5.0.html mandiri yang telah diuji tanpa server. Jangan sertakan node_modules, rahasia, akun, data save pengguna atau file portal.
- docs/v1.5.0/ berisi audit awal, daftar skill, keputusan desain, migrasi, hasil uji, pengukuran tempo dan performa, screenshot, changelog, kendala tersisa dan PROJECT_STATUS.md. Sertakan video singkat bila didukung.
- Ringkasan akhir dalam Bahasa Indonesia yang menyebut versi terdeteksi, lokasi build, hasil tes, perubahan tempo, waktu ekspansi terukur dan batasan yang masih ada.

Kerjakan berurutan. Simpan checkpoint dan perbarui PROJECT_STATUS.md setiap tahap. Jika sesi terputus, tulis tugas berikutnya beserta berkas dan tes terkait agar sesi berikutnya bisa langsung melanjutkan. Jangan menyebut build stabil bila masih ada masalah kritis.

Mulai sekarang dengan audit CLI, instalasi skill relevan, lalu reproduksi New Game pada versi yang benar-benar dimuat.
