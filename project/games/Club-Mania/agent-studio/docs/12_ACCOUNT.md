# Fase 12 • Google Login, VPS dan cloud save

## Prompt implementasi

Pertahankan Guest Mode dan permainan lokal. Tambahkan tombol masuk dengan Google, profil dengan Player ID stabil, avatar, level, achievement, koleksi, status sinkronisasi dan logout. Gunakan backend terpisah di VPS milik pemilik game, PostgreSQL untuk data akun, dan storage VPS jika ada media yang perlu disimpan. Tidak ada kebutuhan Supabase.

### Tahapan integrasi

1. Petakan alur guest, login pertama, akun lama, pindah perangkat, offline dan logout. Buat adapter penyimpanan lokal dan remote dengan format snapshot berversi. Jangan hapus guest save setelah login.
2. Periksa dokumentasi resmi Google Identity Services dan konfigurasi origin sebelum implementasi. Gunakan pustaka terawat untuk validasi ID token di server, termasuk signature, issuer, audience dan expiry. Kaitkan akun ke identitas provider dan sub. Pisahkan kredensial privat dari client. Gunakan sesi server dengan cookie aman yang sesuai lingkungan, proteksi CSRF, batas permintaan dan pemeriksaan otorisasi per resource.
3. Pisahkan player, identity, venue, snapshot revision, inventory, wallet ledger, event progress, reward claims dan relasi sosial. Tambahkan constraint unik untuk ID transaksi, kepemilikan dan klaim. Gunakan migrasi additive dan backup yang bisa diuji pemulihannya. Jangan menyimpan token dalam save atau log.
4. Siapkan kontrak API untuk login, logout, profil, daftar save, ambil revision, commit dengan expectedRevision dan resolusi konflik. Dua perangkat yang berbeda revision harus memunculkan pilihan dengan preview level, kas, waktu dan venue. Simpan salinan kedua versi sebelum memilih. Jangan menjumlahkan dua saldo atau menggandakan koleksi.
5. Untuk akun kompetitif, server menghitung dan mengesahkan reward, kepemilikan event dan skor. Pisahkan progres guest yang diimpor dari peringkat terverifikasi. Saat offline, tampilkan status pending dan simpan antrean aksi yang dapat divalidasi. Jangan menganggap timestamp lokal sebagai bukti kehadiran event.

### Syarat lulus

Uji guest → Google baru, Google lama dengan save lokal berbeda, dua perangkat, jaringan putus setelah server commit, retry ID sama, akun A logout lalu akun B login, token kedaluwarsa, denied login dan rollback migrasi. Tanpa akses Google/VPS, jalankan tes adapter dan database lokal terisolasi. Laporkan prasyarat yang tersisa tanpa menandai login produksi selesai.
