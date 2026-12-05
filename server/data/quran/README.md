# Data Quran — Juz 30 & Juz 1–29 (Seed Murojaah)

Seed data Juz 30 (surah 78 An-Naba s.d. 114 An-Nas, 564 ayat, 2308 kata)
dan Juz 1–29 (surah 1 Al-Fatihah s.d. 77 Al-Mursalat, 5672 ayat,
75121 kata) untuk game murojaah Murojaah. **Jangan scrape Artimaedu** —
semua data di sini berasal dari sumber terbuka di bawah ini.

## Sumber & lisensi

| Data | Sumber | Lisensi / keterangan |
| --- | --- | --- |
| Teks Arab kanonik (Utsmani) | Tanzil Project, tipe `uthmani` — file mentah `raw/quranuthmani.txt` (6236 baris ayat, format `surah\|ayah\|teks`) | CC BY 3.0, kredit tanzil.net. Diunduh via form `https://tanzil.net/pub/download/index.php` (POST `quranType=uthmani&outType=txt-2&agree=true`). Endpoint lama `download.php` sudah 404. |
| Kata per ayat, audio, terjemahan | Quran.com API v4 legacy, `https://api.quran.com/api/v4` (gratis, tanpa auth) | `verses/by_chapter/{n}?words=true&word_fields=text_uthmani,translation,audio_url&translations=33&fields=text_uthmani&audio=7&language=id&per_page=300` |
| Terjemahan per ayat | Quran.com translation **ID 33**, "Indonesian Islamic Affairs Ministry" (Kemenag), bahasa Indonesian | Disimpan apa adanya di `ayahs[].translation_id`; sumber dicatat per ayat di `ayahs[].translation_source = "quran.com:33 Kemenag"`. |
| Terjemahan per kata | Quran.com `words[].translation.text` dengan `language=id` | **Kontekstual per kata di ayat itu**, kadang 2–4 kata Indonesia per kata Arab (mis. "kelak mereka akan mengetahui"). Disimpan apa adanya di `words[].translation_id`, jangan disingkat. |
| Audio per ayat | Mishary Rashid Alafasy, Quran.com reciter 7 | URL mentah `Alafasy/mp3/{SSSSSAAA}.mp3`, lengkap `https://audio.qurancdn.com/Alafasy/mp3/...`. **Salinan lokal** di `public/audio/alafasy/{SSSAAA}.mp3` — **HANYA DI PC** (keputusan user 2026-12-05, sync 2026-12-05; di VM folder itu kosong dan dev server memakai fallback CDN; lihat `public/README.md` + `scripts/downloadassetsjuz30.mjs`); tiap ayat mencatatnya di `audio_local_path` (contoh `"/audio/alafasy/114001.mp3"`), CDN tetap jadi fallback. |
| Audio per kata | **File wbw/ Quran.com per kata** (qari kata-per-kata) — sumber UTAMA (keputusan D18, PRD.md) | Tiap kata: `audio_url` (relatif `wbw/SSS_AAA_PPP.mp3`, diambil apa adanya dari API — JANGAN diturunkan dari `position`, nomor file bisa melompat) + `audio_url_full` (CDN lengkap `https://audio.qurancdn.com/wbw/...`). **Salinan lokal** di `public/audio/wbw/{SSS_AAA_PPP}.mp3` — **HANYA DI PC** (di VM folder itu kosong dan dev server memakai fallback CDN; lihat `public/README.md` + `scripts/downloadaudiowbwjuz30.mjs`); CDN tetap jadi fallback. **Kata yang file wbw-nya 404** (dicek via HEAD saat build) ditandai `wbw_missing: true` dan memakai fallback **potongan audio ayat Alafasy** via `verse.audio.segments`: `audio_source` (= `audio_url` ayat) + `audio_from_ms` + `audio_to_ms` — timing ini tetap disimpan dan divalidasi untuk SEMUA kata. |
| Segments (timing kata) | Quran.com `verse.audio.segments` | Format `[index_0_based, position_1_based, from_ms, to_ms]`, mencakup semua kata — untuk highlight kata saat audio jalan DAN untuk memotong audio per kata sebagai fallback bila file wbw 404/gagal. |
| Nama surah Indonesia | Quran.com `/chapters?language=id` → `translated_name.name` | Disimpan di `meaning_id`. |
| Font | KFGQPC Uthmanic Script Hafs **hanya font tampilan, bukan sumber teks**. Diunduh lokal ke `public/fonts/uthmanichafsv22.ttf` dari fonts.quran.ws — lihat `public/README.md`. | Lisensi KFGQPC: distribusi gratis tanpa diubah, tidak boleh dijual/dimodifikasi. |

## Struktur file

```
server/data/quran/
  raw/quranuthmani.txt      # file mentah Tanzil, JANGAN diedit (pembanding)
  01/001-al-fatihah.json     # satu file per surah, folder = juz tempat surah dimulai
  01/002-al-baqarah.json     # (surah 2 dimulai di juz 1; folder 02 dan 05 kosong,
  ...                        # tidak ada surah yang dimulai di juz 2 atau 5)
  30/078-an-naba.json        # Juz 30: surah 78-114 (37 file)
  ...
  30/114-an-nas.json
  validationjuz30.json      # laporan validasi build terakhir (Juz 30)
  validationjuz129.json    # laporan validasi build terakhir (Juz 1-29)
  README.md                  # file ini
scripts/
  buildquranjuz30.mjs      # bangun ulang JSON dari API + Tanzil
  seedquranjuz30.mjs       # validasi JSON (tidak menulis ke SQLite)
  buildquranjuz129.mjs    # bangun ulang JSON Juz 1-29 (pola sama, surah 1-77)
  seedquranjuz129.mjs     # validasi JSON Juz 1-29 (tidak menulis ke SQLite)
  downloadassetsjuz30.mjs  # unduh audio + font lokal (Juz 30)
  downloadaudiowbwjuz30.mjs   # unduh audio wbw lokal (Juz 30, 2288 file)
  downloadaudiowbwjuz129.mjs # unduh audio wbw lokal (Juz 1-29, di PC saja)
  addaudiolocalpath.mjs   # tambal audio_local_path ke JSON yang ada
public/
  audio/alafasy/             # 564 MP3 lokal (Juz 30), nama SSSAAA.mp3
  audio/wbw/                 # 2288 MP3 lokal (Juz 30), nama SSS_AAA_PPP.mp3 — HANYA DI PC
  fonts/                     # KFGQPC Uthmanic Hafs v22 (woff2 + ttf)
  README.md                  # README aset lokal / CDN sendiri
```

Format tiap file (contoh `114-an-nas.json`):

```json
{
  "surah": 114, "name_latin": "An-Nas", "name_arabic": "الناس",
  "meaning_id": "Umat Manusia", "ayah_count": 6, "word_count": 20,
  "juz": 30, "page_start": 604,
  "audio_reciter": "Mishary Rashid Alafasy (Quran.com reciter 7)",
  "ayahs": [
    {
      "number": 1,
      "text_uthmani": "<gabungan kata-kata, kanonik untuk game>",
      "text_uthmani_verse": "<teks per-ayat Quran.com, untuk audit>",
      "translation_id": "<terjemahan Kemenag ID 33>",
      "translation_source": "quran.com:33 Kemenag",
      "page": 604,
      "words": [
        { "position": 1, "text_uthmani": "<kata>",
          "audio_url": "wbw/114_001_001.mp3",
          "audio_url_full": "https://audio.qurancdn.com/wbw/114_001_001.mp3",
          "audio_source": "https://audio.qurancdn.com/Alafasy/mp3/114001.mp3",
          "audio_from_ms": 30, "audio_to_ms": 330,
          "translation_id": "katakanlah", "transliteration": "qul" }
      ],
      "arti_chunks": ["Katakanlah,", "Aku berlindung kepada", "Tuhannya manusia,"],
      "audio_url": "https://audio.qurancdn.com/Alafasy/mp3/114001.mp3",
      "audio_url_raw": "Alafasy/mp3/114001.mp3",
      "audio_local_path": "/audio/alafasy/114001.mp3",
      "segments": [[0, 1, 30, 330], [1, 2, 340, 1150]]
    }
  ]
}
```

Catatan format:

- `text_uthmani` per ayat = **gabungan kata-kata** (`words[].text_uthmani`
  digabung spasi). Ini invarian utama game: papan mushaf harus sama persis
  dengan chip kata. Teks per-ayat asli Quran.com disimpan terpisah di
  `text_uthmani_verse`.
- Audio per kata = **file wbw/ Quran.com** (sumber utama): putar
  `words[].audio_url` — lokal dulu (`/audio/wbw/...`), fallback CDN
  `words[].audio_url_full` bila file lokal gagal/tidak ada. Kata yang
  file wbw-nya 404 ditandai `wbw_missing: true` dan memakai fallback
  **potongan audio ayat Alafasy**: putar `words[].audio_source`
  (sama dengan `audio_url` ayat) dari `audio_from_ms` s.d. `audio_to_ms`.
  Di aplikasi: set `currentTime = from_ms/1000`, putar, lalu pause
  saat mencapai `to_ms/1000` (timer + pengaman `timeupdate` +0,25 dtk).
  `audio_url` per kata diambil **apa adanya dari API** — JANGAN
  diturunkan dari `position` (nomor file bisa melompat, mis. 19:6
  posisi 6 -> `wbw/019_006_007.mp3`).
- Item `char_type_name = "end"` (angka ayat, `audio_url: null`) dari API
  **disaring** — bukan kata, tidak disimpan.
- Tanda waqf (mis. ۖ) menempel pada kata, tidak dipisah.
- `arti_chunks` dipotong **dari terjemahan per ayat (ID 33)**, bukan dari
  gabungan terjemahan per kata (nuansanya beda). Aturan: buang tanda kutip,
  kelompokkan maksimal 3 kata, potong lebih awal di `,` `;` `:`. Aturan ini
  sederhana dan **butuh review manual** — lihat "Yang masih perlu review".

## Cara seed / validasi

```bash
node scripts/buildquranjuz30.mjs   # bangun ulang JSON dari API + Tanzil
node scripts/seedquranjuz30.mjs    # validasi JSON (exit 1 kalau ada error)
node scripts/buildquranjuz129.mjs # bangun ulang JSON Juz 1-29
node scripts/seedquranjuz129.mjs  # validasi JSON Juz 1-29 (exit 1 kalau ada error)
```

`seedquranjuz30.mjs` / `seedquranjuz129.mjs` tidak menulis ke
SQLite — fokus ke JSON yang benar dulu. Import ke SQLite (Drizzle)
adalah langkah berikutnya.

Catatan field `juz` di tiap file JSON: **juz tempat surah dimulai**
(`juz_number` ayat pertama surah dari Quran.com). Surah panjang bisa
merentang beberapa juz (mis. Al-Baqarah juz 1–3, At-Taubah mulai juz
10); field ini BUKAN daftar juz surah. Di Juz 30 semua surah bernilai
30, jadi perbedaan ini tidak terlihat di sana.

## Cara revisi

- **Edit data 1 surah:** edit file `NN/NNN-nama.json` yang bersangkutan
  (folder `NN` = juz tempat surah dimulai, mis. `30/114-an-nas.json`),
  lalu jalankan validator yang sesuai
  (`node scripts/seedquranjuz30.mjs` /
  `node scripts/seedquranjuz129.mjs`) untuk memvalidasi.
- **PERHATIAN:** `buildquranjuz30.mjs` / `buildquranjuz129.mjs`
  membangun ulang SEMUA file dari API, jadi edit manual di
  `01/` sampai `30/*.json` akan tertimpa kalau build dijalankan
  ulang. Koreksi manual yang permanen (mis. perbaikan `arti_chunks`
  hasil review) sebaiknya dicatat dulu di luar file JSON sampai ada
  mekanisme `overrides/` — jangan andalkan edit langsung kalau build
  akan diulang.
- **File mentah Tanzil** (`raw/`) jangan pernah diedit; itu pembanding.

## Hasil validasi terakhir

### Juz 30

- 37 surah, 564 ayat, 2308 kata — semua kata punya timing audio Alafasy
  (2308/2308, 0 tanpa timing), semua ayat punya audio + segments yang
  mencakup semua kata. Audio per kata kembali memakai file wbw/ Quran.com
  (keputusan D18, PRD.md): **2288/2308 kata ber-audio wbw**, 20 kata
  file wbw-nya 404 (terverifikasi via HEAD, daftar di
  `validationjuz30.json` sebagai issue `WBW_404`) dan memakai fallback
  potongan audio ayat Alafasy. Validator (`seedquranjuz30.mjs`) exit 0,
  0 error, 20 peringatan (20 kata wbw 404).
- An-Nas: 20 kata; Al-Ikhlas: 15 kata (sesuai hitungan yang dikenal).
- Terjemahan kata: 1124 dari 2308 kata terjemahannya lebih dari 1 kata
  Indonesia (disimpan apa adanya).
- `arti_chunks`: gabungan kembali chunks == terjemahan ayat (tanpa kutip)
  di semua 564 ayat (0 kehilangan kata).
- Audio: semua 564 audio per ayat Alafasy + 2288 file audio wbw per kata
  (126.172.301 byte, rata-rata 53,9 KB/kata, 0 file 0 byte, sampel header
  MP3 OK) — keduanya HANYA DI PC (lihat `public/README.md`). Validator
  mengecek tiap kata punya `audio_url`/`audio_url_full` wbw yang
  konsisten, kata `wbw_missing` dicatat sebagai peringatan (bukan error),
  dan tiap kata punya `audio_from_ms < audio_to_ms` yang cocok dengan
  `segments` ayat (fallback segmen).
- Normalisasi perbandingan (hanya untuk validasi, data tersimpan tidak
  diubah): NFC + hapus tatweel (U+0640), penanda tajwid small-meem
  (U+06ED, U+06E2), dan simbol jeda/sajdah/rub (U+06DA, U+06D6, U+06DC,
  U+06DE, U+06E9, U+06D7, U+06DB). Tanpa normalisasi ini, Quran.com
  (teks kata vs teks ayat) dan Tanzil (tatweel vs superscript-alef) akan
  tampak berbeda padahal kata-katanya identik.

### Juz 1–29 (baru, 2026-12-05)

- 77 surah, 5672 ayat, 75121 kata, 52986 `arti_chunks` — validator
  `node scripts/seedquranjuz129.mjs` **exit 0, 0 error, 4449 peringatan**
  (4436 kata wbw 404 + 9 varian upstream Tanzil + 4 selisih jumlah kata,
  lihat di bawah).
- Semua 75121 kata punya timing audio Alafasy (75121/75121, 0 tanpa
  timing), semua 5672 ayat punya audio. Audio per kata: **70685/75121
  kata ber-audio wbw**, 4436 kata file wbw-nya 404 (terverifikasi via
  HEAD, daftar di `validationjuz129.json` sebagai issue `WBW_404`) dan
  memakai fallback potongan audio ayat Alafasy; 1 kata di antaranya
  (36:52 posisi 7, هَـٰذَا) bahkan tidak punya `audio_url` dari API
  (issue `WBW_URL_MISSING`). `audio_local_path` tertulis mengikuti pola
  Juz 30 (`/audio/alafasy/SSSAAA.mp3`) — **file MP3 Juz 1–29 belum
  diunduh** (audio ayat diunduh langsung di PC oleh agent lain, ~1,6 GB;
  audio wbw 70.685 file, perkiraan ~3,9 GB dari rata-rata Juz 30
  53,9 KB/kata, diunduh di PC dengan
  `scripts/downloadaudiowbwjuz129.mjs`); CDN tetap jadi fallback
  sampai file lokal ada.
- Timing kata: 75060 kata memakai segment upstream apa adanya; **40 kata
  tanpa segment** (timing diinterpolasi dari celah antar segment, lihat
  "Timing kata Juz 1–29" di bawah), **21 kata segment degenerate**
  (diperbaiki: tukar bila terbalik, +10 ms bila nol), **3 kata** memakai
  segment ekstra yang digabung (posisi segment melebihi jumlah kata).
  Validator menghitung ulang semua timing dari field `segments` yang
  tersimpan dan membandingkannya persis dengan tiap kata — jadi edit
  timing diam-diam akan ketahuan.
- `arti_chunks`: gabungan kembali chunks == terjemahan ayat (tanpa kutip)
  di semua 5672 ayat (0 kehilangan kata).
- Normalisasi perbandingan Juz 1–29 = set Juz 30 **ditambah U+06D8 dan
  U+06D9** (tanda waqf "ۘ" dan "ۙ" yang dipakai Quran.com di teks
  per-ayat tapi tidak ada di Tanzil — tanpa keduanya ada 95 selisih
  Tanzil palsu; sesudah ditambah tinggal 9 varian asli).

### Tajwid (baru, 2026-12-05)

- Sumber: Quran.com API v4 `quran/verses/uthmani_tajweed` (markup per
  ayat, tag `<tajweed class=...>`), diambil per surah (114 surah, 6236
  ayat) lalu dipetakan ke tiap kata lewat `scripts/tajweedmapping.mjs`
  (parser berbasis stack — ada tag bersarang; alignment DP per ayat,
  1 kata boleh dipetakan ke 1–3 token, kata yang tidak cocok fallback
  polos, tidak pernah menyimpan data salah). Enrichment lewat
  `scripts/addtajweedtoquran.mjs` (standalone, menulis
  `validationtajweed.json`) dan otomatis dijalankan ulang oleh kedua
  script build (`buildquranjuz30.mjs`, `buildquranjuz129.mjs`)
  supaya build ulang mereproduksi tajwid.
- Skema: tiap kata yang punya ≥1 segmen berwarna mendapat field
  `tajweed: [{text, tajweed_class}]` (urut sesuai kata, `tajweed_class`
  null = huruf polos). Gabungan `text` semua segmen harus **sama
  persis** dengan `text_uthmani` kata itu — validator
  (`seedquranjuz30.mjs`, `seedquranjuz129.mjs`) mengecek ini
  sebagai error keras, juga class yang tidak dikenal. Kata yang
  terpetakan tapi tidak punya segmen berwarna tidak mendapat field
  (tampil polos, normal — ~36% kata).
- Cakupan: **77424/77429 kata terpetakan (99,99%), 49790 kata berwarna
  (64,3%)** — Juz 30: 1359/2308 berwarna (58,88%), 948 terpetakan
  polos, 1 fallback; Juz 1–29: 48431/75121 berwarna (64,47%), 26686
  terpetakan polos, 4 fallback. Detail per surah + per kelas di
  `validationtajweed.json`.
- 5 kata fallback polos (varian upstream yang tidak bisa diselesaikan
  aturan kanonik tanpa merusak kata lain — dicatat di
  `validationtajweed.json` sebagai `fallbackAyahs`, validator hanya
  memberi peringatan untuk 5 kata ini): 5:3 posisi 57 `لِّإِثْمٍۢ`
  (markup menduplikasi kasratan), 11:13 posisi 3 `ٱفْتَرَاهُ`
  (ambiguitas dotless-beh + superscript-alef), 18:63 posisi 11
  `أَنسَىٰنِيهُ` (teks tersimpan menghilangkan sukun setelah nun),
  43:58 posisi 2 `ءَأَـٰلِهَتُنَا` (madda ditulis tatweel+superscript
  di satu endpoint, superscript-varian di endpoint lain), 80:25 posisi
  1 `اَنَّا` (varian alef polos vs alef-hamzah-bawah).
- Warna: mengikuti palet klasik Quran.com, biru gelapnya diterangkan
  supaya terbaca di arena gelap. Tabel class → arti hukum → warna:

  | class | Arti hukum | Warna klasik | Warna arena |
  |---|---|---|---|
  | `ham_wasl` | Hamzah washal | #AAAAAA | #AAAAAA |
  | `laam_shamsiyah` | Lam syamsiyah | #AAAAAA | #AAAAAA |
  | `slnt` | Huruf diam (tidak dibaca) | #AAAAAA | #AAAAAA |
  | `madda_normal` | Mad thabi'i (2 harakat) | #537FFF | #537FFF |
  | `madda_permissible` | Mad jaiz munfashil | #4050FF | #7A86FF |
  | `madda_obligatory` | Mad wajib muttashil | #2144C1 | #6B7CFF |
  | `madda_necessary` | Mad lazim (6 harakat) | #000EBC | #8B95FF |
  | `qalaqah` | Qalqalah | #DD0008 | #FF5252 |
  | `ikhafa` | Ikhfa | #9400A8 | #CE93D8 |
  | `ikhafa_shafawi` | Ikhfa syafawi | #D500B7 | #E040FB |
  | `idgham_ghunnah` | Idgham bighunnah | #169200 | #66BB6A |
  | `idgham_wo_ghunnah` | Idgham bilaghunnah | #169200 | #66BB6A |
  | `idgham_shafawi` | Idgham syafawi | #58B800 | #7ED321 |
  | `idgham_mutajanisayn` | Idgham mutajanisayn | (hijau idgham) | #66BB6A |
  | `idgham_mutaqaribayn` | Idgham mutaqaribayn | (hijau idgham) | #66BB6A |
  | `iqlab` | Iqlab | #26BFFD | #26BFFD |
  | `ghunnah` | Ghunnah (dengung) | #FF7E1E | #FF7E1E |

  Jumlah segmen per kelas (seluruh Quran): ham_wasl 13251,
  laam_shamsiyah 2608, madda_normal 9025, madda_permissible 4547,
  madda_necessary 129, idgham_wo_ghunnah 2308, slnt 4159, ghunnah
  4923, qalaqah 3834, ikhafa 9045, madda_obligatory 5167,
  idgham_ghunnah 8816, ikhafa_shafawi 992, idgham_shafawi 1664, iqlab
  1192, idgham_mutajanisayn 58, idgham_mutaqaribayn 13.

### Timing kata Juz 1–29 — segment upstream tidak sempurna

Quran.com `verse.audio.segments` untuk surah 1–77 punya 3 cacat
(61 kata dari 75121, 0,08%). Build script menanganinya dengan aturan
deterministik di `deriveWordTimings` (ada di `buildquranjuz129.mjs`
dan disalin ke `seedquranjuz129.mjs` untuk validasi ulang); tiap
kata yang terkena dicatat satu per satu di `validationjuz129.json`
dengan tipe `SEGMENT_INTERPOLATED`, `SEGMENT_TIMING_REPAIRED`, atau
`SEGMENT_MERGED` — tidak ada yang disembunyikan:

1. **Kata tanpa segment (40 kata, 28 ayat).** Alignment Quran.com
   melewatkan kata itu; celah antara segment sebelum dan sesudahnya
   selalu tepat 10 ms (jeda antar kata yang biasa). Timing kata dibagi
   rata dari celah itu (minimal 1 ms per kata). Contoh ekstrem: 11:21,
   7 kata (posisi 2–8) berbagi celah 10 ms → masing-masing 1 ms; segment
   kata 9 di ayat itu merentang 3390–16562 ms, jadi alignment ayat ini
   memang kasar di upstream. Satu kasus di ujung ayat: 50:34 kata 4–5
   (tidak ada segment sesudahnya) memakai 10 ms per kata setelah
   segment terakhir (10380–10390, 10390–10400 ms). Potongan audio kata
   ini praktis nyaris senyap — keterbatasan upstream yang terdokumentasi,
   bukan data karangan: tidak ada durasi yang ditebak di luar celah
   segment yang benar-benar ada.
2. **Segment degenerate (21 kata).** `to_ms <= from_ms` di upstream,
   selisih 10 ms: bila terbalik, ditukar (mis. 2:164 kata 22:
   20770–20760 → 20760–20770 ms); bila sama, `to = from + 10`
   (mis. 27:20 kata 6: 4080–4080 → 4080–4090 ms). Nilai hasil
   perbaikan selalu dalam 10 ms dari nilai upstream.
3. **Segment ekstra (3 ayat).** Segment dengan posisi melebihi jumlah
   kata digabung ke kata sebelumnya (min `from`, max `to`): 10:1
   (segment posisi 6 → kata 5), 13:1 (posisi 16 → kata 15,
   27500–30380 ms), 37:130 (posisi 4 → kata 3, 3090–6290 ms). Ini
   terjadi karena qari menyanyikan satu kata tertulis dalam dua bagian
   (mis. 37:130 "إِلْ يَاسِينَ" — Tanzil sendiri menulisnya 2 kata).

Daftar lengkap 40 + 21 + 3 kata ada di `validationjuz129.json`
(`issues`, beserta timing sebelum/sesudah). Kalau Quran.com
memperbaiki alignment suatu hari, jalankan ulang build dan daftar
ini akan menyusut sendiri.

## Perbedaan yang diketahui (jangan "diperbaiki" membabi buta)

1. **80:25 — varian upstream Quran.com.** Kata 1 di data kata tertulis
   `اَنَّا` (alif polos U+0627), sedangkan teks per-ayat tertulis `أَنَّا`
   (alif ber-hamzah U+0623). Kata yang sama, ejaan API berbeda antara
   level kata dan level ayat. JSON menyimpan bentuk kata (papan == chip).
   Nuansa alif 80:25 ini **tidak muncul lagi di Juz 1–29**.
2. **Basmalah Tanzil di surah 95 & 97** ditempel dengan syaddah ekstra pada
   huruf ba (`بِّسْمِ`). Build script sudah menangani kedua varian saat
   membandingkan dengan Tanzil.
3. **Tanzil menempelkan basmalah** di depan ayat 1 tiap surah (kecuali 1
   dan 9). Saat membandingkan, basmalah itu dibuang dulu — ayat 1 di JSON
   tidak mengandung basmalah (sesuai Quran.com).
4. **Varian urutan tanda baca (Juz 1–29, 9 ayat).** Pada kata `ٱلْـٰٔنَ`
   dan `طَيِّبَـٰٔتِ`, Tanzil menulis fatha + superscript-alef (U+0670)
   + hamzah-di-atas (U+0654), sedangkan Quran.com menulis fatha +
   U+0654 + U+0670. Kedua urutan stabil di NFC (kelas gabung sama,
   230), jadi normalisasi tidak menyatukannya — kata-katanya identik.
   Ayat yang terkena: 2:71, 2:187, 4:18, 7:161, 8:66, 10:51, 10:91,
   12:51, 71:25. JSON menyimpan bentuk Quran.com apa adanya.
5. **Quran.com menggabung kata, Tanzil memisah (Juz 1–29, 4 ayat).**
   Quran.com menyimpan `بَعْدَ مَا` sebagai SATU token kata, Tanzil
   dua kata (2:181, 8:6, 13:37 — jumlah kata Quran.com 1 lebih sedikit);
   37:130 `إِلْ يَاسِينَ` satu token di Quran.com, dua kata di Tanzil.
   JSON mengikuti tokenisasi kata Quran.com (papan == chip), dan
   validator mencatat selisihnya sebagai peringatan, bukan error.
6. **JOIN_MISMATCH Juz 1–29 (3 ayat, varian upstream kata vs ayat).**
   - 5:52 — token kata ke-12 Quran.com tertulis `دَآئِرَ ةٌۭ ۚ`
     (spasi DI DALAM teks kata), sedangkan teks per-ayat `دَآئِرَةٌ`.
     Jumlah kata sama (28 = 28); JSON menyimpan token kata apa adanya.
   - 11:13 — kata tertulis `ٱفْتَرَاهُ`, teks per-ayat `ٱفْتَرَىٰهُ`
     (superscript-alef hanya ada di level ayat).
   - 27:26 — kata terakhir mengandung U+200F (Right-to-Left Mark,
     tak terlihat) yang tidak ada di teks per-ayat. Satu-satunya kata
     dengan karakter itu di Juz 1–29 (Juz 30: 0). Disimpan apa adanya;
     papan == chip tetap terjaga karena teks ayat dibangun dari kata.

## Yang masih perlu review manual

- **`arti_chunks` (1824 frasa Juz 30 + 52986 frasa Juz 1–29):** hasil
  potongan otomatis dari terjemahan ayat (maks. 3 kata/frasa). Belum
  ditinjau manusia satu per satu — baca dan betulkan frasa yang janggal
  sebelum dipakai di mode Susun Arti.
- **Audio per kata/ayat:** pemutaran nyata (apakah potongan kata dari
  audio ayat terasa pas, apakah segments sinkron dengan audio) belum
  diuji di browser/aplikasi — wajib diuji sebelum final, karena timing
  `segments` berasal dari rekaman Alafasy, bukan potongan manual.
  Khusus Juz 1–29: 61 kata timing-nya interpolasi/perbaikan dari
  segment upstream yang cacat (lihat "Timing kata Juz 1–29" di atas) —
  uji dengar ayat-ayat itu dulu (11:21, 50:34, 13:1, 37:130).
- **Tampilan teks Utsmani** dengan font KFGQPC di Nuxt UI belum diuji.
