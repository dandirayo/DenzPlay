# MASTER PROMPT — FASE 0: PERSIAPAN ENVIRONMENT (TERMUX / ANTI-GRAVITY CLI)
**Target Proyek:** Nightclub City Web (HTML5 Canvas + ES6)
**Direktori Kerja:** `antigravityCli/Games/nightclub-city-web/`
**Tujuan:** Menginstal seluruh paket yang dibutuhkan di Termux, membuat struktur folder proyek, dan menyiapkan skrip *local server* untuk uji coba di browser tablet sebelum menjalankan Fase 1.

---

## 1. INSTRUKSI UNTUK AGENT / SHELL
Jalankan perintah-perintah berikut secara berurutan di Termux (atau melalui Anti-Gravity CLI). Pastikan tidak ada error pada setiap langkah sebelum lanjut ke langkah berikutnya.

### Langkah 1: Update Repositori & Install Paket Dasar
Install `python` (untuk local HTTP server yang ringan), `nodejs` (opsional untuk tooling/npx serve), dan `git` (untuk manajemen versi/backup kode):

```bash
pkg update && pkg upgrade -y
pkg install python nodejs git -y
```

### Langkah 2: Verifikasi Instalasi
Pastikan versi Python, Node.js, dan Git terbaca dengan benar:

```bash
python --version
node -v
git --version
```

### Langkah 3: Buat Struktur Direktori Proyek
Buat folder proyek utama di dalam `antigravityCli/Games/` beserta subfolder yang dibutuhkan untuk Fase 1 sampai Fase 3:

```bash
mkdir -p ~/antigravityCli/Games/nightclub-city-web/css
mkdir -p ~/antigravityCli/Games/nightclub-city-web/js
cd ~/antigravityCli/Games/nightclub-city-web
```

### Langkah 4: Inisialisasi Git Lokal (Opsional tapi Disarankan)
Agar kamu mudah *rollback* jika ada perubahan kode yang error antar fase:

```bash
git init
```

### Langkah 5: Buat Skrip Peluncur Server Lokal (`start.sh`)
Buat file `start.sh` di dalam `~/antigravityCli/Games/nightclub-city-web/start.sh` agar kamu cukup mengetik `./start.sh` setiap kali ingin mengetes game di browser tablet:

```bash
cat << 'EOF' > ~/antigravityCli/Games/nightclub-city-web/start.sh
#!/data/data/com.termux/files/usr/bin/bash
echo "============================================"
echo "  NIGHTCLUB CITY WEB - LOCAL TEST SERVER"
echo "  Buka di Browser Tablet: http://localhost:8080"
echo "  Tekan CTRL+C untuk menghentikan server"
echo "============================================"
python -m http.server 8080
EOF
chmod +x ~/antigravityCli/Games/nightclub-city-web/start.sh
```

---

## 2. CHECKLIST VERIFIKASI SEBELUM MASUK FASE 1
Pastikan seluruh kondisi berikut sudah terpenuhi:
- [ ] `python --version` menampilkan Python 3.x.
- [ ] Folder `~/antigravityCli/Games/nightclub-city-web/` sudah berisi subfolder `css/` dan `js/`.
- [ ] File `start.sh` sudah ada dan memiliki izin eksekusi (`chmod +x`).
- [ ] Jika sudah siap, lanjutkan dengan membaca dan mengeksekusi **`FASE_1_CORE_ENGINE.md`**.