# SKILLS INSTALLED — Club Mania v1.6.0 (Business Empire)

**Tanggal:** 2026-12-28  
**Lingkungan:** Android 13 ARM64 (`aarch64`) via Termux, Node.js `v26.15.0`, npm `12.2.3`, Python `3.14.11`  
**Agen CLI:** Antigravity CLI

## 1. Skill Aktif (Global & Project-Local)

| Nama Skill | Kategori | Lokasi | Status |
|---|---|---|---|
| `web-dev-workflow` | Skill Global Aktif | `~/.gemini/config/skills/web-dev-workflow/SKILL.md` | Aktif & terverifikasi |
| `debug-and-verify` | Skill Global Aktif | `~/.gemini/config/skills/debug-and-verify/SKILL.md` | Aktif & terverifikasi |
| `git-auto-commit` | Skill Global Aktif | `~/.gemini/config/skills/git-auto-commit/SKILL.md` | Aktif & terverifikasi |
| `termux-android-env` | Skill Global Aktif | `~/.gemini/config/skills/termux-android-env/SKILL.md` | Aktif & terverifikasi |
| `anti-slop-design` | Skill Global Aktif | `~/.gemini/config/skills/anti-slop-design/SKILL.md` | Aktif & terverifikasi |
| `club-mania-isometric-engine` | Panduan Lokal Proyek (v1.5.0) | `games/Club-Mania/.skills/isometric-character-engine/SKILL.md` | Aktif |
| `club-mania-utility-social-ai` | Panduan Lokal Proyek (v1.5.0) | `games/Club-Mania/.skills/utility-social-ai/SKILL.md` | Aktif |
| `club-mania-economy-ledger` | Panduan Lokal Proyek (v1.6.0) | `games/Club-Mania/.skills/game-economy-ledger/SKILL.md` | Baru & terverifikasi |

## 2. Dependensi Pengujian & Keterbatasan
- **Tersedia:** Node.js ES Modules (`node:assert/strict`, `node:perf_hooks`), Python `http.server`, `zipfile`, `curl`.
- **Tidak Tersedia:** Playwright / Headless Chromium native di Termux Android ARM64. Pengujian regresi ekonomi, 20-seed simulasi 10 malam, dan benchmark CPU dijalankan langsung menggunakan `EconomyEngine` produksi di `tests/v160_business_empire.mjs`.
