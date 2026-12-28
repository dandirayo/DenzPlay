# ECONOMY SIMULATION & PERFORMANCE — Club Mania v1.6.0

**Tanggal Pengukuran:** 2026-12-28  
**Lingkungan:** Android 13 ARM64 (Termux), Node.js `v26.15.0`  
**Engine Uji:** `EconomyEngine` produksi (`js/economySystem.js`) melalui `node tests/v160_business_empire.mjs`

## 1. Uji Angka Wajib (Rekonsiliasi Akuntansi)
- Kas awal `$800`, stok awal `0`, beli `10` porsi `$100`, jual `4` porsi @ `$40`, upah `$30`, bonus `$75`, beli sofa `$200`:
  - **Kas akhir:** `$705` (Selisih kas = **`$0`**)
  - **Sisa stok:** `6` porsi senilai **`$60`**
  - **Penjualan bersih:** **`$160`**
  - **Laba operasional:** **`$90`** (`$160 - $40 COGS - $30 upah`)

## 2. Simulasi Deterministik 20 Seed × 10 Malam (800 Malam Total)

| Strategi | Jumlah Seed | Median Malam Mampu Tier 2 ($1.500) | Rentang T2 | Median Malam Mampu Tier 3 ($4.500) | Rentang T3 | Sesi Buntu (Deadlock) | Selisih Kas |
|---|---|---|---|---|---|---|---|
| `owner_active` | 20 | Malam 1 | 1–1 | Malam 5 | 5–5 | 0 | $0 |
| `relaxed_staff` (1 Bartender) | 20 | Malam 1 | 1–1 | Malam 6 | 5–6 | 0 | $0 |
| `hemat_85` (85%) | 20 | Malam 1 | 1–1 | Malam 5 | 5–6 | 0 | $0 |
| `premium_120` (120%) | 20 | Malam 1 | 1–1 | Malam 5 | 5–5 | 0 | $0 |

## 3. Benchmark Performa Render Karakter (8, 14, 24 Tamu — 120 Frame)

| Jumlah Tamu | Median Frame Time (CPU/Canvas) | p95 Frame Time | Status Target (< 16.6ms) |
|---|---|---|---|
| **8 Tamu (Tier 1)** | `0.134 ms` | `0.378 ms` | Lulus |
| **14 Tamu (Tier 2)** | `0.097 ms` | `0.204 ms` | Lulus |
| **24 Tamu (Tier 3)** | `0.057 ms` | `0.146 ms` | Lulus |

> **Catatan:** Angka di atas adalah benchmark CPU/Canvas-call headless di Node.js pada perangkat Android ARM64, bukan pengukuran rasterisasi GPU browser fisik.
