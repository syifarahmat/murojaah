# Murojaah

Aplikasi belajar menghafal Al-Quran Juz 30 dengan cara bermain — susun ayat,
susun arti, kumpulkan bintang dan nyawa. Dibangun mengikuti pola LayarMasjid:
satu repo Nuxt fullstack (`app/` = frontend, `server/api/` = backend Nitro).

> Status: scaffold awal. Hub Juz 30 dan halaman detail surah sudah jalan.
> Auth, arena game (Susun Ayat / Susun Arti), toko, dan Iqro' belum dibuat.

## Menjalankan

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm build
pnpm preview
```

> Package manager: pnpm (sejak 2026-12-05; sebelumnya npm, diganti karena `npm install` butuh `--legacy-peer-deps` akibat bug arborist npm 10.9.4). Lockfile: `pnpm-lock.yaml`. pnpm di VM: 10.34.9 (`~/.npm-global/bin/pnpm`).

## Database (SQLite + Drizzle)

Skema awal ada di `server/database/schema.ts` (tabel `surahs`, `ayahs`, `words`).
Belum ada migrasi maupun seed — itu tahap berikutnya.

```bash
pnpm db:generate   # drizzle-kit generate
pnpm db:push       # drizzle-kit push
pnpm db:seed       # tsx server/database/seed.ts (file seed belum dibuat)
```

## Struktur folder

```
app/
  app.vue                # UApp + NuxtLayout + NuxtPage
  app.config.ts          # Warna UI (primary emerald)
  assets/css/main.css    # Tailwind v4 + Nuxt UI + font Uthmanic Hafs lokal
  layouts/default.vue    # Header: logo, bintang/nyawa/streak, toggle tema
  pages/index.vue        # Hub Juz 30: kartu 37 surah
  pages/juz/30.vue       # Detail surah: daftar ayat + arti per kata
server/
  api/quran/juz30.get.ts       # GET /api/quran/juz30 — ringkasan 37 surah
  api/quran/surah/[n].get.ts   # GET /api/quran/surah/{78..114} — 1 surah lengkap
  utils/qurandata.ts          # Baca + petakan JSON Juz 30 ke bentuk API
  utils/database.ts            # Koneksi Drizzle + better-sqlite3 (WAL)
  database/schema.ts           # Skema Drizzle (surahs, ayahs, words)
  data/quran/01/ ... 30/      # 114 JSON per surah, satu folder per juz (sumber data, bukan dari DB)
  data/quran/raw/              # Teks Uthmani mentah (Tanzil)
scripts/
  buildquranjuz30.mjs        # Bangun ulang JSON dari Tanzil + Quran.com
  seedquranjuz30.mjs         # Validator JSON (node scripts/seedquranjuz30.mjs)
  downloadassetsjuz30.mjs    # Unduh audio + font lokal (Juz 30)
public/
  audio/alafasy/               # 564 MP3 per ayat (diunduh terpisah, tidak di-commit)
  fonts/                       # Font KFGQPC Uthmanic Hafs v22 (diunduh terpisah)
```

## Dari mana data Quran berasal

| Data | Sumber |
| --- | --- |
| Teks Arab Utsmani | Tanzil Project, tipe `uthmani` (CC BY 3.0, kredit tanzil.net) |
| Kata, arti, audio | Quran.com API v4 (gratis, tanpa auth) |
| Terjemahan per ayat | Quran.com ID 33 — Indonesian Islamic Affairs Ministry (Kemenag) |
| Audio per ayat | Mishary Rashid Alafasy (Quran.com reciter 7), 128 kbps |
| Audio per kata | Potongan audio ayat Alafasy via `segments` (bukan file wbw) |
| Font Arab | KFGQPC Uthmanic Script Hafs — `UthmanicHafs1Ver18.woff2` (Quran Foundation) + `uthmanichafsv22.ttf` fallback (fonts.quran.ws, lisensi KFGQPC) |

Detail lengkap: `server/data/quran/README.md` dan `public/README.md`.
