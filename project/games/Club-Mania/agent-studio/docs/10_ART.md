# Fase 10 • Lingkungan, furnitur dan karakter

## Prompt implementasi

Buat satu adegan unggulan yang terbaca pada ukuran Firefox tablet. Rel layang dan skyline di balik jendela belakang, hujan di kanopi luar, pintu masuk dan antrean di kiri, DJ di belakang turntable, lantai dansa sebagai pusat, bar amber di kanan dan booth tenang di depan. Kereta datang tepat sebelum rombongan Night Shift. Pertahankan Famous Board sejajar dinding.

Gunakan proyeksi 2:1, tile referensi 68×34, palet tinta #101429, kaca #25415B, mint #5FF4D2, koral #FF697D dan amber #FFC678. Gunakan pantulan sempit pada krom, highlight tepi kaca, jahitan sofa, bayangan kontak dan genangan di luar. Pastikan muka, balon kebutuhan dan teks terbaca saat lampu aktif.

### Urutan produksi aset prosedural

1. Audit 24 furnitur lama. Pertahankan ID, footprint, harga, thumbnail dan gameplay. Uji sofa terisi, makanan, piring, panggung dan kursi dari empat rotasi.
2. Buat skyline, rel, kereta, kaca, kanopi, genangan, taksi dan papan jadwal. Pisahkan tiga lapisan latar dengan parallax halus yang bisa dimatikan.
3. Tambah meja host, pembatas antrean, stasiun cuci, rak gelas, meja racik, booth akustik, lampu rel, panel kaca, penunjuk arah, kios tiket, planter dan panggung kecil. Setiap objek interaktif wajib memiliki fungsi, biaya dan respons.
4. Tambah tampilan pelanggan tetap, DJ, cleaner dan host, serta detail gelas, nampan, porsi makanan, lap, payung, tiket, wristband dan ponsel. Periksa anchor tangan dan titik kaki.
5. Tambah ikon antrean, kebersihan, akses, uang, musik, peringatan dan ulasan. Pisahkan efek uap, riak air, lampu kereta dan flash dari sprite statis.

Setiap aset menyimpan ID, material, pivot, bounds, rotasi, anchors, cache key dan asal pembuatan. Gunakan satu jalur render untuk dunia, ghost dan thumbnail. Buat galeri developer tanpa akses save pemain. Tampilkan contact sheet dengan overlay bounding box dan pivot.

### Syarat lulus

Bandingkan sebelum dan sesudah dengan seed serta kamera sama. Uji DPR 1 dan 2, zoom minimum/normal/maksimum, mode hemat dan reduced motion. Tidak ada teks kepotong, glow menutupi wajah, karakter menembus console atau benda bergerak membeku dalam cache.
