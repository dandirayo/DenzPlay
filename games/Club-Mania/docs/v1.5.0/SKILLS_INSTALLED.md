# SKILLS INSTALLED — Club Mania v1.5.0 (Living Nightclub)

**Tanggal Audit:** 2026-12-28  
**Lingkungan:** Android 13 ARM64 (`aarch64`) via Termux (`/data/data/com.termux/files/usr/bin/bash`)  
**Runtime:** Node.js `v26.15.0`, npm `12.2.3`, Python `3.14.11`  
**Agen CLI:** Antigravity CLI (mendukung global skills di `~/.gemini/config/skills/` dan project-local skills di `.skills/`)

---

## 1. Skill yang Sudah Terpasang & Aktif

| Nama Skill | Sumber | Versi / Lokasi | Tujuan | Verifikasi |
|---|---|---|---|---|
| `web-dev-workflow` | Lokal (`~/agy-skills/`) | `~/.gemini/config/skills/web-dev-workflow/SKILL.md` | Alur pengembangan web statis/ES module, responsivitas & cek sintaks | Terverifikasi & dibaca |
| `debug-and-verify` | Lokal (`~/agy-skills/`) | `~/.gemini/config/skills/debug-and-verify/SKILL.md` | Verifikasi diff, `node --check`, test suite & smoke test server | Terverifikasi & dibaca |
| `git-auto-commit` | Lokal (`~/agy-skills/`) | `~/.gemini/config/skills/git-auto-commit/SKILL.md` | Kontrol versi Git aman, Conventional Commit, tanpa push otomatis | Terverifikasi & dibaca |
| `termux-android-env` | Lokal (`~/agy-skills/`) | `~/.gemini/config/skills/termux-android-env/SKILL.md` | Adaptasi Termux Android ARM64 (`$TMPDIR`, ringan, tanpa binary desktop berat) | Terverifikasi & dibaca |
| `anti-slop-design` | Lokal (`~/agy-skills/`) | `~/.gemini/config/skills/anti-slop-design/SKILL.md` | Standar UI/UX, kontras WCAG AA+, hierarki tipografi | Terverifikasi |
| `modern-web-guidance` | Builtin Plugin | `~/.gemini/config/plugins/modern-web-guidance-plugin/skills/modern-web-guidance/SKILL.md` | Praktik terbaik HTML/CSS/DOM modern | Terverifikasi |

## 2. Skill Lokal Proyek yang Dibuat (Project-Scoped)

Karena ekosistem eksternal (seperti OpenAI Codex Skills / Anthropic Skills / Vercel Labs Skills CLI) tidak memiliki registry installer biner terpasang di lingkungan Termux ARM64 ini, dibuat dua skill lokal khusus proyek yang aman, bebas skrip tak terpercaya, dan tidak menimpa konfigurasi pengguna:

| Nama Skill | Sumber | Lokasi Instalasi | Tujuan | Verifikasi |
|---|---|---|---|---|
| `club-mania-isometric-engine` | Project-local (`SKILL.md`) | `games/Club-Mania/.skills/isometric-character-engine/SKILL.md` | Standar engine isometrik 2:1, rig karakter berlapis, animasi prosedural, depth sorting, dan performa mobile/tablet | Terverifikasi |
| `club-mania-utility-social-ai` | Project-local (`SKILL.md`) | `games/Club-Mania/.skills/utility-social-ai/SKILL.md` | Standar Utility AI, kebutuhan NPC, relasi sosial, grup percakapan, animasi staf aktif, dan integritas save | Terverifikasi |

## 3. Kapabilitas Tidak Tersedia & Alternatifnya

| Kapabilitas | Status di Lingkungan Ini | Alternatif yang Digunakan |
|---|---|---|
| Playwright / Headless Chromium | Tidak terpasang (`chromium`/`playwright` tidak tersedia secara native di Termux Android ARM64 tanpa container proot berat) | Pengujian otomatis menyeluruh menggunakan Node.js ES Module harness (`tests/baseline.mjs`, `tests/astra_v2.mjs`, `tests/v150_regression.mjs`) dengan mock DOM/Canvas 2D deterministik yang menguji seluruh 40 skenario wajib, plus verifikasi HTTP smoke test & benchmark performa simulasi nyata. Keterbatasan tangkapan layar browser asli didokumentasikan secara transparan di `TEST_REPORT.md` & `KNOWN_ISSUES.md`. |
| External Skills Registry CLI | Tidak tersedia secara native | Menggunakan skill global Antigravity yang sudah terverifikasi + skill lokal proyek (`games/Club-Mania/.skills/`). |
