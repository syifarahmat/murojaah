# Aset Lokal Murojaah — CDN Sendiri (Juz 30)

> **LOKASI AUDIO (keputusan user 2026-12-05): audio hanya ada di PC, bukan di VM.**
> 564 MP3 ayat Juz 30 (53 MB) + 2288 MP3 kata wbw Juz 30 (120 MB)
> dipindah dari VM ke `D:\Projects\NodeJS\Murojaah\public\audio\`
> (`alafasy/` dan `wbw/`) dan **dihapus dari VM** supaya VM tidak penuh
> (sync 2026-12-05, terverifikasi: 564 file ayat, total 53.714.255 byte,
> dan 2288 file wbw, total 126.172.301 byte, sama persis di kedua sisi).
> Di VM, `public/audio/alafasy/` dan `public/audio/wbw/` ada sebagai
> folder kosong — dev server di VM memakai `audio_url` /
> `audio_url_full` CDN sebagai fallback. **Download Juz 1–29 nanti
> dijalankan LANGSUNG di PC** (PowerShell, di folder proyek PC — lihat
> "Cara download" di bawah), bukan di VM. Font (kecil, 380 KB) tetap
> ada di VM dan di PC.

Semua aset yang dipakai aplikasi disimpan **lokal** di folder `public/`
(Nuxt menyajikan `public/` apa adanya di root situs, jadi
`public/audio/alafasy/114001.mp3` bisa diakses sebagai
`/audio/alafasy/114001.mp3`). Tujuannya: Murojaah tidak bergantung pada
CDN orang lain saat main, dan nanti bisa menyediakan CDN sendiri.

Saat ini yang diunduh: **Juz 30 saja** (surah 78–114). Full Quran JANGAN
diunduh di sini — lihat estimasi ukuran di bawah.

## Struktur folder

```
public/
  README.md                  # file ini
  audio/
    alafasy/                 # 564 file MP3, 1 per ayat Juz 30 — HANYA DI PC
                             # (D:\Projects\NodeJS\Murojaah\public\audio\alafasy\);
                             # di VM folder ini kosong, pakai fallback CDN.
      078001.mp3 ... 114006.mp3   # nama SSSAAA.mp3 (surah 3 digit + ayat 3 digit)
    wbw/                     # 2288 file MP3, 1 per kata Juz 30 — HANYA DI PC
                             # (D:\Projects\NodeJS\Murojaah\public\audio\wbw\);
                             # di VM folder ini kosong, pakai fallback CDN.
                             # 20 kata Juz 30 file wbw-nya 404 (tidak ada
                             # filenya) — kata itu memakai fallback potongan
                             # audio ayat Alafasy (lihat server/data/quran/README.md).
      078_001_001.mp3 ... 114_006_020.mp3  # nama SSS_AAA_PPP.mp3
  fonts/
    UthmanicHafs1Ver18.woff2  # font utama (dipakai aplikasi, Quran Foundation)
    uthmanichafsv22.ttf    # cadangan / fallback (fonts.quran.ws)
server/data/quran/
  raw/quranuthmani.txt      # teks Uthmani mentah (Tanzil) — TETAP di sini,
                             # bukan di public/ (bukan aset yang disajikan,
                             # tapi data seed; lihat server/data/quran/README.md)
```

Pola nama file audio ayat: `{surah:03d}{ayat:03d}.mp3`, contoh `114001.mp3`
= surah 114 ayat 1. Tiap ayat di JSON Juz 30 mencatatnya di
`audio_local_path` (contoh `"/audio/alafasy/114001.mp3"`), di samping
`audio_url` CDN yang tetap ada sebagai fallback.

Pola nama file audio kata: `{surah:03d}_{ayat:03d}_{kata:03d}.mp3`,
contoh `114_001_001.mp3` = surah 114 ayat 1 kata 1. Nama file diambil
apa adanya dari `audio_url` per kata di JSON — JANGAN diturunkan dari
`position` (nomor file bisa melompat). Tiap kata di JSON mencatat
`audio_url` (relatif `wbw/...`) + `audio_url_full` (CDN lengkap);
pemutar memakai file lokal dulu, fallback CDN bila tidak ada, lalu
potongan audio ayat Alafasy bila file wbw kata itu 404.

## Sumber & lisensi

| Aset | Sumber | Lisensi / keterangan |
| --- | --- | --- |
| Audio per ayat (Alafasy, 128 kbps) | Quran.com CDN, `https://audio.qurancdn.com/Alafasy/mp3/{SSSAAA}.mp3` — Mishary Rashid Alafasy (reciter 7) | **Rekaman tidak berlisensi terbuka penuh.** Kredit ke qari & sumber wajib. **Jangan dijual terpisah** dan jangan klaim sebagai milik sendiri. Dipakai di dalam aplikasi Murojaah (bukan untuk dijual ulang sebagai file audio). |
| Audio per kata (wbw Quran.com) | Quran.com CDN, `https://audio.qurancdn.com/wbw/{SSS_AAA_PPP}.mp3` — qari kata-per-kata Quran.com | **Rekaman tidak berlisensi terbuka penuh.** Kredit ke sumber wajib. **Jangan dijual terpisah.** Dipakai di dalam aplikasi Murojaah (bukan untuk dijual ulang sebagai file audio). 20 kata Juz 30 tidak ada filenya di CDN (404) — kata itu memakai fallback potongan audio ayat Alafasy. |
| Teks Arab Utsmani | Tanzil Project, tipe `uthmani` — `server/data/quran/raw/quranuthmani.txt` (6236 baris) | CC BY 3.0, kredit tanzil.net. |
| Font KFGQPC Uthmanic Script Hafs | WOFF2: Quran Foundation (resmi Quran.com), `https://verses.quran.foundation/fonts/quran/hafs/uthmanic_hafs/UthmanicHafs1Ver18.woff2` — Ver18, 87.760 byte. TTF: fonts.quran.ws, `https://fonts.quran.ws/assets/fonts/uthmanic-hafs-v22.ttf` — v22. **Catatan:** WOFF2 v22 dari fonts.quran.ws **rusak di sumber** (mengembalikan halaman HTML "Page not found" GitHub, bukan font — dicek 2026-12-05), jadi WOFF2 diambil dari Quran Foundation (keluarga font yang sama, dipakai Quran.com sendiri). | Lisensi KFGQPC: distribusi gratis **tanpa diubah**, tidak boleh dijual/dimodifikasi. Font hanya untuk tampilan, bukan sumber teks. |
| Terjemahan (Kemenag ID 33) | Quran.com API v4 | Disimpan di JSON, bukan di `public/` (lihat `server/data/quran/README.md`). |

## Cara download ulang

**Jalankan di PC** (PowerShell, dari folder proyek
`D:\Projects\NodeJS\Murojaah`) — jangan di VM, supaya file MP3 tidak
kembali memenuhi VM:

```powershell
node scripts/downloadassetsjuz30.mjs
```
Skrip ini (Node, tanpa dependensi) membaca daftar `audio_url` dari
`server/data/quran/30/*.json`, mengunduh 564 MP3 + 2 file font,
retry 2x per file, dan **skip** file yang sudah ada dengan ukuran yang
cocok (cek via HEAD `Content-Length`). Aman dijalankan ulang.
Verifikasi header MP3 (ID3 / frame sync) dan magic bytes font
(WOFF2 `wOF2`, TTF `0x00010000`) dilakukan saat download.

Ukuran Juz 30: lihat ringkasan yang dicetak skrip (total MB).
Perkiraan full Quran (6236 ayat): ~1,6 GB pada 128 kbps (set EveryAyah
~1.644 MiB untuk 6.348 file) — putuskan dulu hosting/CDN-nya sebelum
mengunduh Juz lain.

Audio per kata wbw Juz 30 diunduh dengan skrip terpisah (di VM dulu,
lalu dipindah ke PC seperti audio ayat):

```powershell
node scripts/downloadaudiowbwjuz30.mjs
```

Skrip ini membaca daftar `audio_url_full` per kata dari
`server/data/quran/30/*.json`, mengunduh 2288 MP3 (20 kata 404
dilewati), retry 3x per file, dan **skip** file yang sudah ada.
Verifikasi header MP3 dilakukan saat download. Total terverifikasi:
126.172.301 byte (rata-rata 53,9 KB/kata).

Audio wbw Juz 1–29 (70.685 file, perkiraan ~3,9 GB dari rata-rata Juz 30)
diunduh LANGSUNG di PC dengan:

```powershell
node scripts/downloadaudiowbwjuz129.mjs [surahAwal surahAkhir]
```

## JANGAN commit aset ini ke git

File MP3 dan font **besar dan berlisensi pihak ketiga** — jangan masuk
repo. `.gitignore` di root proyek sudah mengecualikan
`public/audio/alafasy/`, `public/audio/wbw/`, dan `public/fonts/`. Yang di-commit: skrip
download, JSON data, dan README ini. Audio diunduh di **PC saja**
(keputusan 2026-12-05); VM sengaja tidak menyimpan MP3 dan memakai
fallback CDN saat dev.
