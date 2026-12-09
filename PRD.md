# PRD Murojaah — v0.1

> **Status dokumen:** v0.1, 2026-12-05
> **Produk:** Murojaah — game susun kata Al-Quran untuk anak (Gen Alpha)
> **Referensi:** Artimaedu Qur'an Play — https://quran.artimaedu.web.id/
> **Prinsip utama (instruksi user, 2026-12-05):** semua fitur referensi harus sama persis, jangan ada yang dibuang.
> **Aturan penulisan dokumen ini:** angka, harga, dan aturan yang tertulis di sini hanya yang terverifikasi dari studi browser referensi (2026-12-05, 00:37–00:44 WIB) atau dari pekerjaan yang sudah selesai di proyek ini. Yang belum diketahui ditulis eksplisit sebagai "belum diketahui / keputusan terbuka", bukan ditebak.

---

## 1. Ringkasan & tujuan

### 1.1. Apa itu Murojaah

Murojaah adalah aplikasi web belajar menghafal Al-Quran dengan cara bermain. Anak mengetuk kata-kata ayat secara berurutan (mode Susun Ayat) atau menyusun potongan terjemahan (mode Susun Arti), mengumpulkan combo, poin, bintang, dan nyawa, dengan pendamping bot yang bisa dikustomisasi.

### 1.2. Tujuan v0.1

Membangun ulang **seluruh fitur** Artimaedu Qur'an Play sebagai produk sendiri bernama **Murojaah**, dengan data Quran, audio, dan font yang disimpan lokal (CDN sendiri), dimulai dari Juz 30 yang gratis, dengan fondasi teknis yang memungkinkan:

- Semua juz terbuka dimainkan di mode pengembangan (D39, D44); mekanisme unlock token donasi diputuskan setelah aplikasi jadi,
- aplikasi mobile belakangan memakai API yang sama,
- distribusi Android / Windows / Linux / macOS belakangan.

### 1.3. Yang bukan tujuan v0.1

- Bukan aplikasi mobile (deferred — lihat §3.3).
- Bukan konten di luar Juz 30 + Iqro' untuk konten gratis di referensi (Juz 1–29 berbayar di referensi; di Murojaah semua juz terbuka di mode pengembangan, lihat D39, D44).
- Bukan meniru bug referensi — lihat §8.

---

## 2. Keputusan yang sudah dikunci

| # | Keputusan | Nilai | Tanggal | Keterangan |
| --- | --- | --- | --- | --- |
| D1 | Nama produk | **Murojaah** (bukan "Murojaah Play") | 2026-12-05 00:49 WIB | User mengonfirmasi dua kali |
| D2 | Backend | **NodeJS + Nuxt fullstack** (satu repo, `pages/` = frontend, `server/api/` = backend Nitro) | 2026-12-05 00:52 WIB | Menggantikan proposal awal Flutter + Laravel |
| D3 | Frontend | **Vue 3 + Nuxt UI v4 + Tailwind v4** | 2026-12-05 01:26 WIB | Pola yang sama dengan LayarMasjid |
| D4 | Database | **SQLite + Drizzle ORM + better-sqlite3, mode WAL (MVP)** | 2026-12-05 00:54 WIB | Pindah ke PostgreSQL nanti hanya ganti driver, bukan remodel (skema Drizzle) |
| D5 | Sumber teks Arab | **Tanzil Project, tipe `uthmani`** | 2026-12-05 00:55 WIB | Jangan scrape Artimaedu |
| D6 | Sumber kata / terjemahan / audio | **Quran.com API v4** (gratis, tanpa auth) | 2026-12-05 00:55 WIB | Diunduh sekali saat seed, disimpan lokal; gameplay tidak memanggil API online |
| D7 | Terjemahan per ayat | **Kemenag — Quran.com translation ID 33** ("Indonesian Islamic Affairs Ministry") | 2026-12-05 | Terverifikasi dari daftar resource API |
| D8 | Audio per ayat | **Mishary Rashid Alafasy saja** (Quran.com reciter 7), 128 kbps | 2026-12-05 | Sama seperti referensi |
| D9 | Audio per kata | **Potongan audio ayat Alafasy via `segments`** (`audio_from_ms` / `audio_to_ms`) — BUKAN file `wbw/` | 2026-12-05 01:18 WIB | File `wbw/` Quran.com adalah reciter word-by-word lain, bukan Alafasy; suaranya beda dengan audio ayat |
| D10 | Font tampilan Arab | **KFGQPC Uthmanic Script Hafs**, disimpan lokal di `public/fonts/` | 2026-12-05 | Font hanya untuk tampilan, bukan sumber teks |
| D11 | Aset lokal / CDN sendiri | Audio, teks, dan font diunduh ke folder terpisah di proyek | 2026-12-05 01:24 WIB | Supaya Murojaah bisa menyediakan CDN sendiri nanti |
| D12 | Penyimpanan data seed | **JSON per surah** sebagai source of truth, di `server/data/quran/01/` … `30/` (satu folder per juz) | 2026-12-05 00:58 WIB | Revisi = edit satu file JSON surah, lalu re-seed; aplikasi jalan membaca SQLite, bukan JSON |
| D13 | Data Juz 30 selesai | 37 surah, 564 ayat, 2308 kata — validator 0 error | 2026-12-05 01:15 WIB | Lihat §6 |
| D14 | Revisi audio per kata selesai | 2308/2308 kata punya timing Alafasy, 0 string `wbw` di JSON | 2026-12-05 01:20 WIB | Lihat §6 |
| D15 | Aset lokal Juz 30 selesai | 564 MP3 (53 MB), font WOFF2 + TTF | 2026-12-05 01:31 WIB | Lihat §6 |
| D16 | Scaffold Nuxt selesai | Dev server HTTP 200, Hub 37 surah tampil | 2026-12-05 01:33 WIB | Lihat §7 |
| D17 | Data Juz 1–29 selesai (seed) | 77 surah, 5672 ayat, 75121 kata — validator 0 error | 2026-12-05 | Lihat §6; audio Juz 1–29 sedang diunduh di PC |
| D18 | Audio per kata kembali ke wbw | **File `wbw/` Quran.com per kata** (`audio_url` relatif + `audio_url_full` CDN), potongan segmen Alafasy tetap sebagai fallback untuk kata yang file wbw-nya 404 (ditandai `wbw_missing: true`) | 2026-12-05 | Membalikkan D9 (dan D14): potongan segmen tetap terasa aneh di tengah ayat; timer slice tetap ada sebagai fallback. Juz 30: 2288/2308 kata ber-audio wbw, 20 kata 404 |
| D19 | Skor 10 flat per kata | **10 poin FLAT per kata/frasa benar, tanpa bonus combo.** Combo tetap dihitung untuk statistik (combo maks di layar hasil), hanya tidak menambah poin. An-Nas sempurna = 200 poin di Murojaah (20 kata × 10), bukan 374 seperti di referensi | 2026-12-05 07:06 WIB | Keputusan user; selisih dari referensi disadari, bukan bug |
| D20 | Api ayat sempurna + nyawa per ayat sempurna | **Api 🔥 = total ayat sempurna dalam sesi (mulai 0, tidak reset). Nyawa +1 per ayat sempurna, maksimal 5.** Ayat sempurna = selesai tanpa satu pun ketukan salah; ayat dengan kesalahan tidak menambah api dan tidak me-reset api. Berlaku di Susun Ayat dan Susun Arti | 2026-12-05 07:09 WIB | Keputusan user |
| D21 | Warna tajwid di arena | **Kata yang sudah terpasang di papan dan chip jawaban menampilkan warna tajwid per huruf/segmen** (Susun Ayat + Susun Arti). Sumber: Quran.com API v4 `quran/verses/uthmani_tajweed`, dipetakan ke tiap kata saat build (`scripts/tajweedmapping.mjs`, `scripts/addtajweedtoquran.mjs`), disimpan per kata sebagai `tajweed: [{text, tajweed_class}]` bila ada ≥1 segmen berwarna. **Tombol toggle "Tajwid" di header arena, default MENYALA; saat dimatikan semua kata kembali polos putih.** **Kata ghost (belum dimainkan) tetap ghost transparan, tidak diwarnai.** Warna mengikuti palet klasik Quran.com, biru gelapnya diterangkan supaya terbaca di arena gelap (tabel lengkap di `server/data/quran/README.md`). Cakupan: 77424/77429 kata terpetakan (99,99%), 49790 berwarna (64,3%), 5 kata fallback polos (varian upstream) | 2026-12-05 07:19 WIB | Keputusan user; tidak mengubah logika game, skor, api, nyawa, animasi, atau perilaku chip |
| D22 | Banner nama surah di papan Mushaf dihapus | **Strip hijau `.arena-board-banner` di atas papan Mushaf (nomor + nama Latin surah di kiri, nama Arab di kanan) DIHAPUS di arena Susun Ayat dan Susun Arti; papan langsung dimulai dari basmalah / kata ayat pertama.** Nama surah tetap tampil di judul header arena ("Ash-Shams · Surat 91"). Banner yang sama di halaman Uji Hafalan (`/tahfiz/`) TIDAK dihapus (bukan arena). Class CSS `.arena-board-banner` dipertahankan karena masih dipakai Tahfiz | 2026-12-05 08:48 WIB | Keputusan user (dari screenshot) |
| D23 | Semua bar alert feedback di arena dihapus (revisi) | **Seluruh bar notifikasi feedback di arena Susun Ayat dan Susun Arti DIHAPUS** — "Benar, lanjutkan" (D23 awal), bar hijau "Ayat selesai — Lanjut ke ayat berikutnya", "Kata belum tepat" / "Frasa belum tepat", dan "Bantuan mengisi kata/frasa berikutnya". Komponen UAlert feedback beserta state `feedbackMessage` / `feedbackMessageTone` dan semua assignment-nya dihapus dari kedua arena (tidak ada kode mati tersisa). **Sinyal jawaban salah kini hanya goyang merah kotak emas** (kotak target goyang 0,5 detik + merah 2 detik). Nyawa tetap berkurang saat salah, combo tetap di-reset, Bantuan tetap menaruh kata, transisi antar ayat tetap 1,5 detik tanpa notifikasi. Yang TIDAK dihapus: layar gagal/selesai sesi, dan UAlert status muat ("Surah gagal dimuat") + pemberitahuan mode | 2026-12-05 08:55 WIB | Keputusan user ("semua alert hapus deh"); menggantikan D23 awal dan catatan "Ayat selesai" |
| D24 | Animasi skor "+10" hijau terbang | **Tiap ketukan benar menampilkan teks "+10" hijau (teks saja, tanpa kotak) yang terbang dari slot kata/frasa yang baru terpasang menuju chip skor ★ di header** (~500ms ease-out, pola FLIP yang sama seperti animasi terbang kata; tiap ketukan membuat clone sendiri). Chip skor berdenyut kecil saat teks tiba. Bantuan yang menaruh kata TIDAK memicu animasi ini (skor +10-nya tetap masuk). Berlaku di Susun Ayat (dari slot emas) dan Susun Arti (dari slot frasa kosong pertama, atau badge "Ayat N" bila tidak ada slot) | 2026-12-05 08:51 WIB | Keputusan user; skor tetap +10 flat (D19), animasi tidak mengubah logika skor |
| D25 | Animasi api 🔥 terbang ke chip 🔥 | **Saat satu ayat selesai sempurna (tanpa ketukan salah, momen `perfectFireCount` naik), ikon 🔥 (teks saja, tanpa kotak) terbang dari badge nomor ayat "Ayat N" di translation bar menuju chip 🔥 ayat sempurna di header** (~500ms ease-out, pola FLIP yang sama). Chip 🔥 berdenyut kecil saat ikon tiba. Bila badge "Ayat N" sedang tidak tampil (tombol Arti dimatikan sehingga translation bar hilang), titik awal memakai kata terakhir ayat itu di papan (Susun Ayat) atau span ayat berjalan (Susun Arti). Ayat yang tidak sempurna: tidak ada animasi api | 2026-12-05 08:54 WIB | Keputusan user (tujuan dipilih: "Ke chip 🔥 ayat sempurna"); api, nyawa, dan logika game tidak berubah (D20) |
| D26 | Judul header arena rata kiri | **Judul header arena (nama surah "Ash-Shams · Surat 91" + subjudul mode/level "Susun Ayat · Level 2") RATA KIRI di arena Susun Ayat dan Susun Arti** (sebelumnya rata tengah). Tombol tutup × tetap di kiri, tombol aksi (Qari/Arti/Tajwid/speaker) tetap di kanan; hanya perataan blok teks judul yang berubah | 2026-12-05 09:08 WIB | Keputusan user |
| D27 | Layout mobile arena opsi 1, rapat satu baris | **Di bawah 640px, header arena tetap satu baris dengan tombol aksi IKON SAJA** (label Qari/Arti/Tajwid/Dengarkan disembunyikan — class `hidden sm:inline` di template plus aturan CSS `@media (max-width: 639px)` yang menyembunyikan span label; padding tombol 6px, gap header 8px, tinggi sentuh tetap 44px). **Judul truncate satu baris dengan ellipsis** bila tidak muat; subjudul tetap rata kiri. **Kotak "Panduan Awal" vertikal** (teks di atas, tombol "Lewati panduan" / "Lanjut" di bawah berbagi lebar). **Baris stats satu baris tanpa overflow** (hati dan ikon skor/api mengecil di bawah 640px, progress `min-width: 0` sehingga bisa menyusut). Translation bar dan baris instruksi menyesuaikan (teks bisa menyusut). Semua perubahan hanya di bawah 640px; tampilan desktop tidak berubah | 2026-12-05 09:12 WIB | Keputusan user (opsi 1 dari dua saran: "Rapat satu baris, tombol jadi ikon saja"); tampilan mobile sebelumnya rusak di ~360px (judul patah baris, panduan jadi kolom sempit) |
| D28 | Tombol Bantuan icon-only + badge sisa | **Tombol "Bantuan (N)" di arena Susun Ayat dan Susun Arti diubah menjadi IKON SAJA** (ikon lampu, tanpa teks "Bantuan"), dengan **badge bulat kecil di sudut kanan atas tombol yang menampilkan sisa Bantuan** (angka; putih dengan border gelap di atas tombol kuning). Perilaku tetap: klik memakai satu Bantuan (+10, menaruh kata/frasa berikutnya), badge berkurang mengikuti sisa (3 → 2 → 1 → 0), sisa 0 tombol nonaktif seperti sebelumnya, tinggi sentuh tetap 44px, warna kuning tetap. Aksesibilitas: `aria-label` "Bantuan, sisa N". Berlaku di semua ukuran layar, bukan hanya mobile | 2026-12-05 09:14 WIB | Keputusan user |
| D29 | Header arena auto-hide saat scroll | **HANYA bar header (`.arena-header-bar`: tombol × + judul + tombol aksi Qari/Arti/Tajwid/speaker) yang otomatis HIDE saat papan Mushaf di-scroll ke atas (konten naik) melewati ambang 10px, dan MUNCUL lagi saat di-scroll ke bawah sedikit saja; di posisi paling atas (`scrollTop` 0) header SELALU tampil. Baris stats (`.arena-stats-row`: hati, progress bar, chip ★ skor, chip 🔥) SELALU tampil, tidak pernah ikut hide.** Hide memakai collapse halus pada bar header (transisi `max-height` + `opacity` ~250ms), bukan hilang instan; stats row naik dengan halus ke posisi header. Area bawah (translation bar + instruksi/Bantuan) tetap terlihat, kotak panduan (di dalam `.arena-middle`) tidak ikut hide. **Auto-scroll programatik ke kata/ayat target TIDAK membuat header berkedip**: tiap `scrollIntoView` mengatur jendela abaikan 700ms (`PROGRAMMATIC_SCROLL_IGNORE_DURATION_MILLISECONDS`) yang dilewati handler scroll, dan posisi `scrollTop` terakhir tetap diperbarui selama jendela itu. **Hanya berlaku di tampilan mobile (di bawah 640px); di desktop header selalu tampil** — handler scroll mengabaikan hide di lebar 640px ke atas (`MOBILE_VIEWPORT_MAXIMUM_WIDTH_PIXELS`), listener resize membersihkan class hide saat viewport membesar, dan aturan CSS `@media (min-width: 640px)` memaksa header tampil walau class hide masih menempel. Berlaku di Susun Ayat dan Susun Arti | 2026-12-05 09:16 WIB | Keputusan user (revisi 09:22–09:23 WIB: hanya bar header yang hide, stats row selalu tampil; hanya mobile) |
| D30 | Panduan Awal otomatis hilang setelah 1 ayat selesai | **Kotak "Panduan Awal: Langkah 1 dari 3" otomatis HILANG begitu ayat pertama sesi selesai (tanpa perlu menekan "Lewati panduan" atau "Lanjut"); bila sudah ditutup manual sebelumnya, tetap tertutup. Saat panduan hilang otomatis, papan langsung di-scroll ke kata/ayat target lewat jalur yang sama seperti penutupan manual (penjaga auto-scroll: scroll hanya jalan setelah panduan tidak tampil). Sesi baru (surah baru) menampilkan panduan lagi seperti sebelumnya.** Langkah panduan (1–3), tombol "Lewati panduan"/"Lanjut", dan seluruh logika game tidak berubah. Berlaku di Susun Ayat dan Susun Arti | 2026-12-05 09:22 WIB | Keputusan user |
| D31 | Teks chip jawaban dibesarkan, ukuran tombol tetap | **Teks Arab di chip jawaban Susun Ayat dibesarkan dari 24px (`text-2xl`) menjadi 30px (1,25x), supaya teks hampir menyentuh tepi atas-bawah chip ("mepet"). Ukuran tombol TIDAK berubah** (padding chip 5px 6px, min-height 44px, lebar chip, gap grid tetap) — caranya: `line-height` teks chip diturunkan dari 2,2 menjadi 1,76 (tinggi tinta KFGQPC), sehingga kotak baris tetap 52,8px (24 × 2,2 = 30 × 1,76) dan tinggi tombol sama persis. Class baru `.arena-word-chip-text` (di `main.css`); teks animasi terbang (`.arena-chip-fly-clone`) ikut dibesarkan ke 30px supaya sama. **Chip frasa Indonesia di Susun Arti TIDAK diubah** (tetap `text-lg`): frasa multi-kata berbahasa Latin yang membungkus dua baris akan overflow bila dibesarkan di tombol yang sama besar. Ellipsis hanya pengaman terakhir untuk kata Arab yang sangat panjang. Berlaku di Susun Ayat saja (teks chip + clone terbang); chip frasa Indonesia Susun Arti tidak berubah | 2026-12-05 09:25 WIB | Keputusan user |
| D32 | Panel atas rounded bawah, panel bawah rounded atas | **Area ATAS arena (`.arena-top`: baris header judul + baris stats hati/progres/skor) diberi background permukaan gelap `#182230` (warna yang sama dengan kotak panduan) dengan sudut melengkung HANYA DI BAWAH (`border-radius: 0 0 16px 16px`, sudut atas tetap siku); area BAWAH arena (`.arena-bottom`: translation bar + baris instruksi/Bantuan + grid chip jawaban) diberi background yang sama dengan sudut melengkung HANYA DI ATAS (`border-radius: 16px 16px 0 0`, sudut bawah tetap siku).** Panel atas dan bawah masing-masing mendapat padding dalam 12px horizontal supaya isi tidak menempel ke tepi panel; area tengah (`.arena-middle`, papan Mushaf) tetap tanpa background dan tetap scroll di antara kedua panel. Berlaku di Susun Ayat dan Susun Arti (hanya CSS di `main.css`, tanpa perubahan template). Header auto-hide (D29), panduan, dan perilaku chip tidak berubah | 2026-12-05 09:28 WIB | Keputusan user (dari screenshot) |
| D33 | Panel arena diperlebar di layar desktop (revisi: bukan full width) | **KHUSUS di layar lebar/desktop (dari lebar 1024px ke atas), panel atas (`.arena-top`) dan panel bawah (`.arena-bottom`) DIPERLEBAR ke lebar 1280px, rata tengah, BUKAN full width** — shell arena (`main` di `arena.vue`) melebar dari 1040px ke 1280px (`lg:max-w-[1280px]`), panel mengisi lebar shell itu, dan padding horizontal shell menjaga jarak aman dari tepi layar. **Isi di dalam panel TIDAK ikut meregang**: padding kiri-kanan panel membesar mengikuti lebar panel (`max(16px, calc((100% - 1040px) / 2 + 16px))`) sehingga header, stats, translation bar, dan chip tetap pada kolom 1040px yang sama dengan papan, rata tengah. **Papan tengah (`.arena-middle`) TIDAK ikut diperlebar** (dibatasi `max-width: 1040px` + rata tengah) supaya baris teks Mushaf dan grid chip tidak terlalu lebar. **Sudut melengkung tetap dipertahankan** (atas rounded bawah 16px, bawah rounded atas 16px) — kini masuk akal lagi karena panel tidak lagi menyentuh tepi layar. Di layar mobile (<640px) dan tablet tidak berubah: panel tetap selebar container seperti sebelumnya. Berlaku di Susun Ayat dan Susun Arti (CSS di `main.css` + satu class lebar di `arena.vue`) | 2026-12-05 09:40 WIB, direvisi 2026-12-05 09:57 WIB | Keputusan user; revisi atas "bukan full width brow" — `width: 100vw` + margin negatif full-bleed dihapus |
| D34 | Switch tema di header arena + tema terang arena | **Tombol switch tema di bar header KEDUA arena (Susun Ayat dan Susun Arti), di samping tombol speaker (paling kanan deretan tombol aksi): ikon matahari saat tema gelap (klik → terang), ikon bulan saat tema terang (klik → gelap).** Tombol icon-only di semua ukuran layar (sama seperti tombol speaker), tinggi sentuh 44px tetap, memakai class `.arena-header-button` yang sama. **Arena kini punya tema TERANG** (sebelumnya hanya gelap): memakai mekanisme color mode yang sama dengan toggle global (preferensi `useColorMode`, tersimpan persisten sehingga masuk arena dari Hub tidak balik gelap lagi); tema terang: kanvas mint `#ebf7f2`, panel atas/bawah putih, papan Mushaf krem `#fffdf5`, teks Arab gelap `#102a22`, chip jawaban pastel terang dengan border berwarna, warna tajwid memakai palet klasik Quran.com (sudah ada), dan semua permukaan arena (translation bar, guide box, tombol header, lingkaran nomor ayat, slot ghost) punya varian terang yang tetap terbaca. Tema gelap arena tidak berubah | 2026-12-05 09:42 WIB | Keputusan user (memilih opsi header arena) |
| D35 | Efek transisi tema seperti KoperTrack | **Pergantian tema (dark ↔ light) di arena memakai efek View Transitions ala KoperTrack, di-port secara identik dari `useTheme.ts` KoperTrack**: tema baru mengembang sebagai lingkaran (circle reveal) **700ms** `ease-in-out` dari posisi pointerdown terakhir (posisi klik tombol), dihitung sampai menutupi seluruh viewport (`Math.hypot` dari titik asal). **Fallback instan** bila browser tidak mendukung View Transitions API atau bila user memakai `prefers-reduced-motion`. **Jendela transisi warna 300ms** (class `.theme-color-animating`) dipakai pada jalur fallback instan supaya pergantian tetap memudar halus. Efek yang sama dipakai juga oleh toggle tema global di layout default (sebelumnya instan). Implementasi di `app/composables/useThemeTransition.ts` + CSS `::view-transition-old/new` dan `.theme-color-animating` di `main.css`. Penyesuaian dari aslinya: KoperTrack memakai VueUse `useDark` + penyimpanan `kopertrack~theme`, Murojaah memakai Nuxt `useColorMode` (preferensi yang sama dengan toggle global); KoperTrack memakai jendela 300ms hanya untuk ganti warna primer/netral (tidak ada di Murojaah), di Murojaah jendela itu dipakai pada jalur fallback instan | 2026-12-05 09:42 WIB | Keputusan user |
| D35a | Perbaikan urutan transisi tema | **Port awal melewatkan aturan `animation: none` + `mix-blend-mode: normal` KoperTrack pada `::view-transition-old/new(root)`**, sehingga cross-fade bawaan browser mengubah warna seluruh halaman dulu sebelum circle reveal 700ms berjalan (gejala yang dilaporkan user 2026-12-05 10:00 WIB). Aturan itu ditambahkan ke `main.css`. Selain itu class `dark` kini juga dibalik secara sinkron di dalam callback `startViewTransition`, karena preferensi `useColorMode` sendiri baru membalik class itu lewat dua watcher Vue async — tanpa pembalikan sinkron, snapshot baru berisiko masih bertema lama. Jendela warna 300ms (`.theme-color-animating`) terbukti hanya aktif di jalur fallback instan, bukan penyebab gejala ini | 2026-12-05 10:00 WIB | Perbaikan atas laporan user |
| D36 | Nama file/folder berbahasa Inggris, tanpa hyphen | **Semua nama file dan folder proyek memakai Bahasa Inggris, tanpa pemisah hyphen (`-`)** — nama yang panjang digabung jadi satu kata (atau diringkas jadi satu kata bila memungkinkan). Yang diganti: `app/pages/pengingat/` → `app/pages/reminders/` (rute `/pengingat` → `/reminders`); `app/pages/play/susun-arti.vue` → `app/pages/play/arrangemeaning.vue` (rute `/play/susun-arti` → `/play/arrangemeaning`). **Yang DIPERTAHANKAN:** `juz`, `iqro`, dan `tahfiz` adalah istilah Arab/nama proper yang dipakai juga dalam Bahasa Inggris (seperti "Quran" itu sendiri — rute referensi pun `/juz/` dan `/tahfiz/`), jadi bukan "bahasa Indonesia" dan tidak diganti. Sisa dari pass ini (nama script ber-hyphen, nilai query mode, nama file JSON surah, nama font) diganti seluruhnya pada 2026-12-05 10:05 WIB atas instruksi user (lihat D38) | 2026-12-05 09:56 WIB, dikoreksi 09:58 WIB | Keputusan user (dari screenshot VS Code) |
| D37 | Data Quran satu folder per juz (`01`–`30`) | **Struktur `server/data/quran/` diubah dari folder `juz1-29/` + `juz30/` menjadi satu folder per juz bernomor dua digit (`01/` … `30/`); tiap folder berisi file JSON surah yang DIMULAI di juz itu** (nama file JSON surah tidak berubah, hanya pindah folder). Aturan penempatan: folder = nilai field `juz` di JSON (= juz tempat surah dimulai, `juz_number` ayat pertama dari Quran.com) — mis. surah 2 di `01/`, surah 3 di `03/`, surah 5 di `06/`, surah 78–114 di `30/`. **Folder `02/` dan `05/` kosong** (tidak ada surah yang dimulai di juz 2 atau 5) dan tetap dibuat supaya struktur `01`–`30` lengkap. Folder `raw/` tetap di tempatnya. Isi data (teks, kata, timing, tajwid) tidak berubah — hanya pindah file; loader (`server/utils/qurandata.ts`), validator, build, tajwid, dan script download audio diperbarui membaca folder per juz; validator Juz 1–29 kini juga memeriksa `juz` file sama dengan nomor foldernya | 2026-12-05 09:56 WIB | Keputusan user (dari screenshot VS Code) |
| D38 | Ganti semua sisa nama Indonesia + hyphen | **Atas instruksi user 2026-12-05 10:05 WIB ("ganti semua toh"), semua sisa dari D36 diganti:** nilai query mode `mode=susun_ayat` → `mode=arrangeayah` dan `mode=susun_arti` → `mode=arrangemeaning` (konsisten dengan file `arrangemeaning.vue`; URL mode lama sudah tidak berlaku); 12 file `scripts/*.mjs` digabung jadi satu kata tanpa hyphen (`addaudiolocalpath.mjs`, `addtajweedtoquran.mjs`, `buildquranjuz129.mjs`, `buildquranjuz30.mjs`, `buildsurahsmeta.mjs`, `downloadassetsjuz129.mjs`, `downloadassetsjuz30.mjs`, `downloadaudiowbwjuz129.mjs`, `downloadaudiowbwjuz30.mjs`, `seedquranjuz129.mjs`, `seedquranjuz30.mjs`, `tajweedmapping.mjs`); `app/utils/juz-metadata.ts` → `juzmetadata.ts`; `server/utils/quran-data.ts` → `qurandata.ts`; `raw/quran-uthmani.txt` → `quranuthmani.txt`; `surahs-meta.json` → `surahsmeta.json`; `validation-juz1-29.json` → `validationquran.json`, `validation-juz30.json` → `validationquran.json`, `validation-tajweed.json` → `validationtajweed.json`; 114 file JSON surah `NNN-nama-surah.json` → `NNNnamasurah.json` (mis. `001alfatihah.json`) — slug build diubah tanpa hyphen, isi data tidak berubah; font `fredoka-latin.woff2` → `fredokalatin.woff2`, `nunito-latin.woff2` → `nunitolatin.woff2`, `uthmanic-hafs-v22.ttf` → `uthmanichafsv22.ttf` (URL upstream fonts.quran.ws tidak diubah). **Yang DIPERTAHANKAN:** `juz`, `iqro`, `tahfiz`, teks UI Indonesia, dan kunci localStorage `'murojaah.pengingat.waktu'` (menggantinya akan menghapus pengaturan pengingat yang sudah tersimpan di perangkat pemain). Endpoint `/api/quran/juz30` + `server/api/quran/juz30.get.ts` saat itu dipertahankan, kemudian diganti D43 menjadi endpoint dinamis `/api/quran/juz/[n]` | 2026-12-05 10:05 WIB | Keputusan user |
| D39 | Semua juz dibuka di development + rencana token unlock donasi | **Selama mode pengembangan, SEMUA juz dan surah terbuka dimainkan (114 surah, 30 juz)** — flag `DEVELOPMENT_UNLOCK_ALL = true` di `app/utils/developmentunlock.ts`, dipakai `HubContent.vue`, `JuzCardGrid.vue`, `juz/index.vue`; dialog upsell tidak muncul; komponen `JuzUpsellModal` tetap ada untuk nanti. **Rencana token (BELUM diimplementasikan, diputuskan setelah aplikasi jadi): Murojaah TIDAK dijual, melainkan DONASI; akses dibuka lewat TOKEN UNLOCK. Rencana awal "1 user = 1 token" DICORET dan DIREVISI oleh D44 (2026-12-05 10:50 WIB): 1 user bisa punya BANYAK token, akses efektif = gabungan (union) semua token aktifnya. Rancangan lengkap di §11.** Harga katalog referensi (§4.12: Rp49.000/Rp50.000/Rp79.000/Rp15.000) berstatus DITUNDA, bukan harga final | 2026-12-05 10:12 WIB, direvisi 10:50 WIB | Keputusan user |
| D40 | Semua tombol diperkecil sedikit, kecuali tombol jawaban | **Semua tombol diperkecil sedikit (~10%): `.arena-tactile-button` dari `min-height: 44px` + padding `9px 18px` menjadi `min-height: 40px` + padding `7px 16px`; tombol header arena dan tombol Bantuan sudah 40px sebelumnya. KECUALI tombol jawaban (`.arena-word-chip`): tetap `min-height: 44px`, teks Arab 30px, tinggi 52,8px** | 2026-12-05 10:13 WIB | Keputusan user |
| D41 | Padding kotak panduan ditambah sedikit | **Kotak panduan (`.arena-guide-box`) dari padding `7px 8px` menjadi `10px 12px`** (naik sedikit setelah perampingan sebelumnya) | 2026-12-05 10:14 WIB | Keputusan user (dari screenshot) |
| D42 | Gaya 3D taktil konsisten ke semua komponen | **Semua kartu, tombol, dan kolom search memakai gaya 3D taktil yang sama** (contoh gambar tombol emas referensi): definisi sekali di `main.css` — `.arena-tactile-button` + varian (emerald/gold/secondary) untuk semua tombol, `.arena-tactile-card` untuk semua kartu (UCard + class), `.arena-tactile-input` untuk kolom search; bayangan memakai token bersama `--reference-shadow-card`, tanpa nilai bayangan berbeda-beda; varian `.arena-tactile-card-featured` (border amber, kartu unggulan toko) dan `.arena-tactile-card-selected` (border emerald, kartu terpilih); hover kartu memakai border emerald. **Yang TIDAK diubah:** chip jawaban arena (`.arena-word-chip`, sudah taktil sendiri), tombol header arena (`.arena-header-button`), tombol rekam mikrofon Tahfiz (`.tahfiz-microphone-button`, tombol bulat besar khas), dan tab pill Hub (segmented control). Aturan ini dicatat di AGENTS.md §21.1 dan menggantikan larangan bayangan lama untuk komponen-komponen ini | 2026-12-05 10:17 WIB | Keputusan user ("konsisten ya") |
| D43 | Endpoint Juz dinamis `/api/quran/juz/[n]` | **Endpoint Juz kini dinamis seperti endpoint Surah**: `GET /api/quran/juz/{n}` (1–30) mengembalikan array `SurahSummary` yang sama seperti endpoint lama; loader digeneralisasi menjadi `loadJuzSummaries(juzNumber)` dengan cache per juz; `loadJuz30Summaries()` dan file lama `server/api/quran/juz30.get.ts` DIHAPUS (tidak ada endpoint ganda); satu-satunya pemakai (Tahfiz) pindah ke `/api/quran/juz/30`; nomor di luar 1–30 mengembalikan 404 mengikuti pola endpoint Surah. **Catatan struktur data: file JSON surah disimpan per folder juz TEMPAT SURAH DIMULAI (field `juz` tiap surah), jadi juz 2 dan 5 tidak punya surah yang dimulai di sana (folder `02/` dan `05/` kosong) — endpoint dinamis untuk juz 2/5 mengembalikan array kosong. Itu konsekuensi struktur data yang ada, bukan bug endpoint; bila nanti mau daftar surah per juz berdasarkan isi juz (bukan awal surah), itu pekerjaan data terpisah** | 2026-12-05 10:43 WIB | Pertanyaan user ("kok juz30.get.ts gak bisa dinamis seperti surah/[n].get?") |
| D44 | Token unlock: 1 user BANYAK token, akses = union (merevisi D39) | **MEREVISI D39: 1 user bisa punya BANYAK token (bukan "1 user = 1 token"); akses efektif user = GABUNGAN (union) semua token AKTIF miliknya.** `full=true` di SATU token saja sudah membuka semua (114 surah, 30 juz, 6 jilid Iqro'); `surah=[*]` di satu token membuka semua surah; token yang tidak aktif tidak dihitung. Contoh skenario user: donasi Rp50.000 → token membuka 20 juz; donasi lagi → token `full=true` → semua kebuka. Rancangan lengkap (model token, alur terbit/tukar/cek, prasyarat auth, pertanyaan terbuka) di §11. Sistem token BELUM diimplementasikan; implementasi diputuskan setelah aplikasi jadi | 2026-12-05 10:50 WIB | Keputusan user (koreksi atas D39) |
| D45 | Hiasan kotak rounded melayang di header/footer arena ala HardSoftly | **Panel atas (`.arena-top`) dan panel bawah (`.arena-bottom`) arena mendapat hiasan kotak rounded translucent yang melayang pelan, diadaptasi dari pola `StoreDecorShapes` varian `slim` HardSoftly (kotak rounded dirotasi + keyframes drift, gerak rotate + translate kecil, `prefers-reduced-motion` mematikan animasi) — BUKAN salinan mentah kode HardSoftly.** Komponen bersama `app/components/ArenaPanelDecor.vue` dipakai di kedua arena (Susun Ayat dan Susun Arti), 3 bentuk per panel (2 kotak rounded + 1 lingkaran glow lembut), jarak/durasi/delay/rotasi acak saat mount (dibangun di `onMounted` agar tidak merusak hydration SSR), opacity sangat rendah, posisi absolut di dalam panel dengan panel `overflow: hidden` (bentuk tidak keluar dari sudut rounded panel), `pointer-events: none`, dan di belakang konten panel (konten `z-index: 1`). Warna bentuk disesuaikan dua tema arena: tema gelap (panel `#182230`, bentuk putih/emerald translucent) dan tema terang (panel putih, bentuk emerald/ink translucent). Bentuk tidak boleh mengganggu gameplay atau keterbacaan | 2026-12-05 11:05 WIB | Permintaan user ("header dan footer kasih animasi kotak rounded seperti HardSoftly") |
| D46 | Tab Hub, strip resume, dan pencarian satu sistem taktil | **Baris tab Hub, strip resume "Mulai hafalan pertama", dan kolom pencarian memakai satu sistem taktil yang sama (D42): container tab `.arena-tactile-tabbar` (border 2px token yang sama, radius 20px, bayangan keras `--reference-shadow-card`, latar `--reference-surface` — bukan lagi pil penuh `rounded-full` + `ring-1` tipis tanpa bayangan); tombol tab `.arena-tactile-tab` radius dalam 14px (sama seperti input pencarian), tab aktif tetap solid emerald, tab nonaktif tetap ghost; strip resume memakai `.arena-tactile-card` + varian emerald `.arena-tactile-card-emerald` (radius 20px, border 2px, bayangan keras, tint emerald dipertahankan).** Kolom pencarian sendiri tidak diubah (sudah `.arena-tactile-input`). Tab Juz dan Iqro' tidak punya kolom pencarian, jadi tidak ada yang disamakan di sana. Perilaku tidak berubah: sinkronisasi tab lewat query `?tab=`, pencarian tetap memfilter nama Latin/Arab/arti/nomor surah, tombol Mulai tetap ke arena An-Nas | 2026-12-05 11:16 WIB | Permintaan user ("Tabs dan Pencarian masih kurang pas/konsisten") |
| D47 | Panel arena ber-border + bayangan, animasi decor lebih terlihat di tema terang | **Panel atas (`.arena-top`) dan bawah (`.arena-bottom`) arena kini punya `border: 2px solid var(--reference-border-subtle)` dan `box-shadow: var(--reference-shadow-card)` (token yang sama dengan kartu taktil, berlaku di kedua tema lewat token) — di tema terang panel putih kini terbaca jelas sebagai lempeng di atas kanvas mint `#ebf7f2`, yang sebelumnya tanpa border/bayangan sehingga tidak kebaca sebagai panel; di tema gelap tokennya `#334155` + bayangan gelap sehingga tampilannya tetap kalem seperti sebelumnya. Radius sudut yang sudah ada (16px, hanya di satu sisi) dipertahankan. Animasi decor dibuat lebih terlihat: jarak drift ±12px → ±32px, durasi 12–20 detik → 8–14 detik, goyangan rotasi ±5° → ±8°; opacity bentuk di TEMA TERANG saja dinaikkan (emerald 0.08 → 0.16, slate 0.06 → 0.12, glow 0.12 → 0.20), nilai tema gelap TIDAK diubah. Bentuk tetap di belakang konten panel, `overflow: hidden` dan `pointer-events: none` dipertahankan, `prefers-reduced-motion` tetap mematikan animasi** | 2026-12-05 11:18 WIB | Permintaan user ("saat di mode dark header & footer sudah pas warnanya tapi saat light dia gak keliatan, trus kotak-kotak rounded didalamnya kok seperti gak ada animasinya ya") |
| D48 | Border pencarian satu border rapi; tab setinggi pencarian, radius 14px, teks rata tengah | **Border pencarian kini hanya SATU border 2px yang rapi (radius 14px): `UInput` pencarian memakai `variant="none"` sehingga ring 1px bawaan Nuxt UI (`ring ring-inset ring-accented` pada input di dalam, radius `rounded-md` 6px yang tidak selaras dengan radius 14px wrapper) tidak lagi berlapis di atas border taktil — dibuktikan dari HTML SSR sebelum perbaikan (ring menempel pada elemen input di dalam, bukan pada root); class `.arena-tactile-input` juga mendapat `overflow: hidden` supaya sudut input di dalam tidak menonjol keluar dari radius wrapper. Sinyal fokus tetap ada lewat border emerald pada `:focus-within`. Tombol tab Hub naik dari `size="sm"` ke `size="lg"` (sama seperti kolom pencarian, tinggi tombol 36px setara tinggi dalam kotak pencarian), radius container tabbar 20px → 14px (sama seperti pencarian, bukan lagi seperti pil), radius tombol tab tetap 14px, dan label tab kini rata tengah (`justify-content: center` pada `.arena-tactile-tab` — sebelumnya `UButton` tanpa perataan membuat label bergeser ke kiri di dalam pil). Keempat tab tetap satu baris lebar sama (`flex-1`), tab aktif tetap solid emerald, nonaktif tetap ghost, sinkronisasi `?tab=` tidak berubah. Catatan jujur: total tinggi baris tab (~48px, tombol 36px + padding 4px + border 2px di tiap sisi) sedikit lebih tinggi dari kotak pencarian (~40px) karena padding dan border container tabbar — yang disamakan adalah tinggi tombol dengan tinggi dalam kotak pencarian, bukan total wadahnya** | 2026-12-05 11:49 WIB | Permintaan user (screenshot: "border roundednya perbaiki ya..." + "tabs nya ini juga dibikin lebih tinggi dikit dengan rounded seukuran Search" + "Text Rata Tengah") |
| D49 | Header halaman utama memakai kartu taktil | **Blok hero header halaman utama (judul "Selamat Belajar" + catatan mode + tombol "Buka 30 Juz") kini dibungkus kartu taktil `.arena-tactile-card` (border 2px, radius 20px, bayangan keras, token yang sama seperti banner Tahfiz), padding `p-4` dan margin bawah `mb-4` yang sama seperti banner Tahfiz. Isi di dalam kartu tetap sama persis: judul, catatan mode (kedua varian `v-if`/`v-else`), tombol "Buka 30 Juz" tetap hanya muncul bila `!DEVELOPMENT_UNLOCK_ALL` dan tetap membuka dialog upsell; tata letak di dalam kartu tetap seperti sebelumnya (judul + catatan di kiri, tombol di kanan, `flex-wrap` supaya di layar kecil tombol turun ke bawah dengan rapi). Teks, warna teks, dan perilaku tidak berubah — hanya latar kartu yang ditambahkan** | 2026-12-05 11:51 WIB | Permintaan user ("nah halaman utama juga tambahkan background card heder") | Permintaan user (screenshot: "border roundednya perbaiki ya..." + "tabs nya ini juga dibikin lebih tinggi dikit dengan rounded seukuran Search" + "Text Rata Tengah") |
| D50 | Nama juz punya teks Arab; judul kartu Juz nama saja | **Kartu Juz di tab Juz Hub dan halaman daftar Juz (`/juz/`, keduanya memakai komponen bersama `JuzCardGrid.vue`) kini menampilkan teks Arab nama juz di bawah judul Latin (font Quran `font-quran`, `dir="rtl" lang="ar"`, warna emerald seperti nama Arab di kartu surah; di kartu terkunci mengikuti warna muted kartu). Teks Arab ditambahkan sebagai kolom baru `nameArabic` di `JuzSummary` (`app/utils/juzmetadata.ts`), diambil dari kata-kata awal ayat awal tiap juz di data JSON Quran (`text_uthmani`) dan diverifikasi secara programatis 30/30 sama persis dengan JSON — termasuk dua koreksi dari tebakan awal: Juz 6 'La Yuhibbullah' butuh 3 kata (لَّا يُحِبُّ ٱللَّهُ) dan Juz 28 'Qad Sami\'allah' butuh 3 kata (قَدْ سَمِعَ ٱللَّهُ); penanda awal juz ۞ (U+06DE) yang menempel di kata pertama JSON dibuang. Nama Latin mengikuti konvensi yang sudah ada di data (kata-kata awal juz, mis. Juz 4 'Kullu at-Ta\'am', bukan nama populer 'Lan Tanalu') — konvensi penamaan tidak diganti. Judul kartu Juz kini HANYA nama juz (Latin), mis. "Alif Lam Mim", "Sayaqulu", "Amma" — awalan "Juz N ~" dihapus (revisi user 11:56 WIB atas rencana awal "Juz 01"); nomor juz tetap terlihat lewat lencana nomor yang sudah ada di kartu** | 2026-12-05 11:54 WIB, direvisi 11:56 WIB | Keputusan user (screenshot kartu Juz: "data juz ini ada text arabnya gak? kalau ada tampilkan, trus judul nya ganti jadi Juz 01 -" lalu revisi "judul kartu Juz TIDAK jadi Juz 01, langsung nama juznya saja") |
| D51 | Semua kartu konten miring acak + zoom sedikit saat hover | **Class bersama `.arena-card-hover` di `app/assets/css/main.css`, dipakai semua kartu konten di samping `.arena-tactile-card`: kartu surah (tab Surat Hub), kartu juz (`JuzCardGrid.vue`, terbuka dan terkunci), kartu Iqro' (tab Iqro' Hub dan halaman `/iqro/`), kartu halaman Iqro' (`/iqro/[jilid]`), dan kartu ayat halaman detail surah (`/juz/30`). Saat hover kartu miring dengan sudut acak deterministik (-2° sampai +2°, lima varian `nth-child` sehingga kartu bersebelahan miring berbeda arah, stabil antara server render dan hydration, tanpa `Math.random()` saat render) DAN membesar 1.03x, transisi halus 180ms. Hanya `transform`, jadi tata letak tidak bergeser dan bayangan keras kartu ikut bergerak bersama kartu; border emerald saat hover (`.arena-tactile-card:hover`) tetap jalan bersamaan. `prefers-reduced-motion` mematikan miring dan zoom. TIDAK diterapkan ke kartu header "Selamat Belajar", banner Tahfiz, strip resume, panel baca Iqro', dialog/modal, dan tombol** | 2026-12-05 11:59 WIB | Permintaan user (screenshot kartu Al-Fatihah: "semua card baik surat, juz, iqra, detail, iqra, detail detail iqra, saat dihover kasih effect miring random dan zoom sedikit") |
| D52 | Ikon gembok terbuka di atas bintang pada kartu surah gratis | **Kartu surah gratis di tab Surat Hub kini menampilkan ikon gembok terbuka `i-lucide-lock-open` (terverifikasi ada di set Lucide terpasang `@iconify-json/lucide@1.2.163`; `i-lucide-unlock` TIDAK ada di set itu) di atas baris 3 bintang — kolom kanan bawah kartu jadi tumpukan vertikal (gembok di atas, bintang di bawah), ukuran `size-3.5` selaras dengan bintang, warna emerald mengikuti status gratis seperti nama Arab di kartu yang sama. Kartu surah terkunci TIDAK ditambah ikon kedua — gembok tertutup `i-lucide-lock` di kanan atas kartu sudah cukup; duplikasi gembok di dua tempat hanya mengulang informasi yang sama. Logika kunci tidak berubah (tetap `isSurahFree`: flag `DEVELOPMENT_UNLOCK_ALL` + Al-Fatihah/Juz 30 gratis); ikon hanya penanda visual, klik kartu tetap seperti sekarang (gratis → buka setup game, terkunci → buka dialog upsell). Kartu Juz tidak diubah — sudah punya penanda "Terbuka"/gembok sendiri** | 2026-12-05 12:08 WIB | Permintaan user (screenshot kartu Al-Fatihah: "diatas bintang tambah ikon gembog lock/unlock") |
| D53 | Kartu Juz direstruktur mengikuti kartu surah (Arab di atas, badge "Terbuka" diganti ikon gembok di atas bintang) | **Kartu Juz TERBUKA (`JuzCardGrid.vue`) kini tersusun seperti kartu surah: baris atas = lencana nomor (kiri) + teks Arab `nameArabic` (kanan, font Quran `font-quran`, warna emerald seperti nama Arab kartu surah) — badge "Terbuka" DIHAPUS; tengah = nama Latin + "Surat X sampai Y" saja (teks Arab tidak lagi di tengah); bawah = "N ayat" (kiri) + kolom kanan berisi ikon gembok TERBUKA `i-lucide-lock-open` DI ATAS baris 3 bintang (tumpukan vertikal, sejajar kanan, ukuran `size-3.5` selaras dengan bintang, warna emerald seperti pada kartu surah D52). Kartu Juz TERKUNCI tidak berubah: baris atas tetap lencana nomor + ikon gembok tertutup `i-lucide-lock` (seperti kartu surah terkunci, tanpa teks Arab di atas), tengah tetap nama Latin + teks Arab + "Surat X sampai Y · N ayat", pil bawah "Buka Seluruh 30 Juz" tetap sebagai CTA upsell. Logika kunci tidak berubah (`juz === FREE_JUZ_NUMBER || DEVELOPMENT_UNLOCK_ALL` untuk terbuka; klik kartu terkunci tetap membuka dialog upsell). Menggantikan sebagian D52 yang menyatakan "Kartu Juz tidak diubah"** | 2026-12-05 12:09 WIB | Keputusan user (screenshot kartu Juz "Alif Lam Mim": "restruktur samakan dengan surah, arab diatas, Terbuka pindah diatas rating ganti icon gembok lock/unlock") |
| D54 | Kartu Iqro' direstruktur mengikuti kartu surah (gembok terbuka di kanan bawah) | **Kartu Iqro' di tab Iqro' Hub kini tersusun seperti kartu surah: baris atas = lencana nomor (kiri) + ikon buku `i-lucide-book-open` (kanan, di posisi nama Arab — Iqro' tidak punya nama Arab); tengah = "Iqro N" + "N halaman"; bawah = badge "Gratis" (kiri) + ikon gembok TERBUKA `i-lucide-lock-open` (kanan, `size-3.5`, emerald seperti pada kartu surah D52 — Iqro' tidak punya bintang, jadi gembok berdiri sendiri di kanan bawah). Kartu volume di halaman `/iqro/` disamakan strukturnya (lencana nomor + ikon buku di atas, "Jilid N" + halaman di tengah, "Gratis" kiri + gembok terbuka kanan di bawah); baris CTA "Buka Jilid N" dihapus karena seluruh kartu sudah berupa tautan ke jilid itu. Logika tidak berubah: semua jilid gratis, klik kartu tetap ke jilidnya** | 2026-12-05 12:10 WIB | Keputusan user (screenshot kartu "Iqro 1, 31 halaman, Gratis": "ini juga atur agar mirip") |
| D55 | Klik kartu Juz memfilter tab Surat ke surah-surah juz itu | **Kartu Juz terbuka (`JuzCardGrid.vue`) kini menautkan ke `/?tab=surat&juz=N` (bukan lagi `/?tab=surat` polos); kartu Juz terkunci tidak berubah (tetap membuka dialog upsell). Tab Surat di Hub (`HubContent.vue`) membaca query `juz` dan memfilter `filteredSurahList` ke surah dengan nomor di antara `surahStart` sampai `surahEnd` juz tersebut (dari `JUZ_SUMMARY_LIST`); filter juz BERGABUNG dengan pencarian yang sudah ada (kata kunci tetap memfilter di dalam surah-surah juz itu). Nilai `juz` yang tidak valid (bukan angka bulat 1–30, atau bukan satu string) diabaikan — tampilkan semua surah seperti sekarang. Saat filter aktif, tampil chip "Juz N · NamaJuz" dengan tombol hapus (X) di atas daftar surah plus hitungan "N surah"; menghapus filter menghapus query `juz` tapi mempertahankan `tab=surat` dan kata kunci pencarian (kata kunci adalah state komponen, bukan query URL). Pindah tab lalu kembali ke tab Surat mengikuti query URL apa adanya (tidak ada state tersembunyi di luar URL); judul halaman dan struktur tab tidak berubah** | 2026-12-05 12:23 WIB | Permintaan user (screenshot kartu Juz 2 "Sayaqulu": "seharusnya saat juz di klik, maka hanya menampilkan surah yg ada di juz tersebut dong") |
| D56 | Header layout default memakai gaya background panel arena | **Header global di `app/layouts/default.vue` kini memakai gaya background yang SAMA dengan panel atas arena (`.arena-top` di `/play/`): class baru `.site-header-panel` di `main.css` memakai token yang sama — background permukaan `var(--reference-surface)` (putih di tema terang, `#182230` di tema gelap seperti `.arena-top`), border 2px `var(--reference-border-subtle)`, bayangan keras `var(--reference-shadow-card)`, sudut BAWAH membulat 16px (`border-radius: 0 0 16px 16px`), `position: relative; overflow: hidden` — plus komponen `ArenaPanelDecor` yang sama sebagai anak pertama header, sehingga animasi kotak rounded yang melayang pelan ikut jalan di header (bentuk di belakang konten lewat `z-index: 1` pada konten, `prefers-reduced-motion` tetap mematikan animasi). ISI header TIDAK BERUBAH SAMA SEKALI: nav, logo "Murojaah", statistik pemain (streak/bintang/nyawa placeholder), dan tombol ganti tema — markup, ukuran, dan perilaku tetap seperti sebelumnya. Konsekuensi yang dicatat: header ini dipakai SEMUA halaman ber-layout default (Hub, Juz, Iqro', Shop, dan lain-lain), jadi background baru ini ikut tampil di semua halaman itu — bukan hanya halaman utama; bila nanti ternyata maunya hanya di halaman utama, itu pekerjaan lanjutan yang berbeda** | 2026-12-05 12:26 WIB | Permintaan user ("di halaman utama, mana header yg sama minta harus ada background nya seperti di /play/ bacground style nya saja ya, untuk isinya sama, tetap pakai animasi kotak rounded") |
| D57 | Chip filter juz dihapus dari tab Surat, filter juz tetap jalan lewat URL | **Chip filter juz di tab Surat DIHAPUS seluruhnya — chip "Juz N · NamaJuz", tombol hapus (X), dan hitungan "N surah" tidak lagi tampil di atas daftar surah. Filter juz-nya SENDIRI tetap berlaku seperti D55: klik kartu Juz tetap membuka `/?tab=surat&juz=N` dan daftar surah tetap hanya menampilkan surah-surah juz itu (rentang `surahStart`–`surahEnd`, digabung dengan pencarian); nilai `juz` tidak valid tetap diabaikan. Karena chip hapus hilang, jalan kembali ke semua surah adalah klik tab: handler `switchHubTab` kini selalu membuang query `juz` dari URL saat pindah tab — klik tab APA PUN (Surat, Juz, Iqro', Marka) menghapus `juz`, jadi `?tab=surat&juz=2` lalu klik tab Juz menjadi `?tab=juz` dan klik tab Surat menjadi `?tab=surat`; pindah ke tab lain lalu kembali ke Surat juga membersihkan filter. Filter juz hanya hidup lewat link kartu Juz (`/?tab=surat&juz=N`), tidak pernah lewat link tab. Fungsi `clearJuzFilter()` yang hanya dipakai chip dihapus karena tidak terpakai lagi; `activeJuzFilter` tetap dipakai untuk memfilter daftar. Merevisi D55 pada bagian chip** | 2026-12-05 12:29 WIB | Permintaan user ("tanpa chip lah [Juz 2 · Sayaqulu]") |
| D58 | Dua baris catatan dihapus dari Hub dan halaman Juz | **Dua kalimat catatan dihapus dari tampilan: (1) "Semua 30 juz terbuka dimainkan di mode pengembangan." dihapus dari tab Juz Hub (paragraf `v-if` pengembangan di atas `JuzCardGrid` dihapus; paragraf `v-else` "Juz 30 gratis dimainkan..." TETAP) dan dari halaman daftar Juz `/juz/` (paragraf deskripsi di bawah judul "Daftar 30 Juz" dihapus; deskripsi SEO `useSeoMeta` disederhanakan ke teks non-pengembangan saja, cabang dev dan import flag yang tidak terpakai dihapus); (2) "Iqro 1 sampai 6 ~ 181 halaman ~ Gratis untuk semua." dihapus dari tab Iqro' Hub (paragraf pengantar di atas grid kartu Iqro' dihapus). TIDAK dihapus: kalimat hero "Mode pengembangan: semua 114 surat dan 30 juz terbuka." — user tidak memintanya dan kalimatnya berbeda** | 2026-12-05 12:30 WIB | Permintaan user ("Semua 30 juz terbuka dimainkan di mode pengembangan. hapus saja" dan "Iqro 1 sampai 6 ~ 181 halaman ~ Gratis untuk semua. hapus") |
| D59 | Semua tombol hover zoom + miring acak | **Semua tombol mendapat efek hover yang sama seperti kartu (D51): miring acak deterministik -2° sampai +2° (variasi `nth-child`, tanpa `Math.random()` saat render, aman SSR) dan membesar 1.03x, transisi transform 180ms. Berlaku untuk tombol taktil `.arena-tactile-button` (semua varian warna, semua halaman), tombol header arena `.arena-header-button`, chip jawaban Susun Ayat `.arena-word-chip` (tombol kata Arab) dan chip frasa Susun Arti (memakai class yang sama), tombol tab `.arena-tactile-tab`, tombol rekam mikrofon Tahfiz `.tahfiz-microphone-button`, serta tombol tanpa class bersama lewat class opt-in `.arena-button-hover` (pemilih warna dan penutup kepala Profil, tombol ganti tema di header). Tombol `disabled` TIDAK ikut efek (`:not(:disabled)`); umpan balik tekan (`:active` translateY) tetap menang saat tombol ditahan (aturan hover melewatkan `:active`); `prefers-reduced-motion` mematikan efek. YANG TIDAK ikut: kata yang sudah terpasang di papan Mushaf (bukan tombol), kartu (sudah punya `.arena-card-hover` sendiri), slot chip kosong `.arena-word-chip-empty` (`div` placeholder, bukan tombol), dan baris daftar ayat Tahfiz `.tahfiz-ayah-row` (selebar baris penuh — miring/zoom akan terpotong tepi wadah). Definisi sekali di `main.css` (aturan §21.1). Satu catatan: transisi transform tombol mikrofon Tahfiz tetap 0.1s karena aturan `transition` scoped di `tahfiz/index.vue` menang atas aturan global untuk properti itu — efek miring/zoom-nya tetap jalan** | 2026-12-05 12:42 WIB | Keputusan user ("semua tombol juga sama, saat di hover kasih animasi zoom dikit dan miring dikit random, termasuk tombol jawaban lafal/text arab") |
| D60 | Lebar background header home sama seperti /play/ | **Background header di layout default (`<header class="site-header-panel">` di `default.vue`) kini slab terpusat dengan lebar maksimum 1280px, sama seperti panel arena di `/play/`: `mx-auto w-full lg:max-w-[1280px]` mengikuti shell arena (`arena.vue`, `main` dengan `max-w-[1040px]` di bawah `lg` dan `lg:max-w-[1280px]`). Di bawah breakpoint `lg` header tetap selebar layar; nav 1040px di dalam header TIDAK berubah; sudut bawah membulat 16px dan animasi decor tetap seperti D56. Karena header dipakai bersama, lebar baru ini berlaku di semua halaman ber-layout default** | 2026-12-05 12:44 WIB | Keputusan user ("di home, background header nya perlakuanya lebarnya sama dong dg yg di /play/") |
| D61 | Semua scrollbar sama persis seperti KoperTrack | **Seluruh area scroll di aplikasi memakai gaya scrollbar KoperTrack persis, didefinisikan sekali secara global di `main.css` (port dari `D:\Projects\Php\KoperTrack\resources\css\application.css` baris 70–195 dan DESIGN.md §5.3): lebar 6px di Chromium/Safari (`::-webkit-scrollbar` global), semua tombol panah dihilangkan (`::-webkit-scrollbar-button` semua varian, `display: none`), track transparan, thumb memakai variabel `--sb-thumb` — transparan saat idle, muncul saat konten di-hover (`rgba(100, 116, 139, 0.38)` terang / `rgba(255, 255, 255, 0.25)` gelap; hover langsung di thumb 0.65 / 0.45; aktif warna primer `var(--ui-primary, #10b981)`), radius 9999px, transisi warna thumb 0.15s, sudut transparan, plus utilitas `.scrollbar-none`. Berlaku untuk halaman utama, isi tab Hub, dialog/modal, daftar, dan arena (`.arena-middle` masuk daftar wadah bersama `html`, `body`, dan class overflow Tailwind). Aturan `.arena-middle` lama yang menduplikasi dihapus. Nilai KoperTrack dipakai di mana ada; Firefox tidak punya aturan di KoperTrack, jadi Firefox tetap memakai blok `@-moz-document url-prefix()` yang sudah ada (`scrollbar-width: thin`, `scrollbar-color` transparan idle / `#475569` saat hover) — kedua engine tetap terpisah karena `scrollbar-color` non-`auto` membuat Chromium mengabaikan `::-webkit-scrollbar`. Yang TIDAK diport: class khusus KoperTrack (`.dashboard-content-sheet` dan aturan `scrollbar-gutter`-nya, `.sidebar-primary`) karena tidak ada di Murojaah; `scrollbar-gutter: stable` tetap hanya di `.arena-middle`** | 2026-12-05 12:45 WIB | Keputusan user ("jangan lupa semua scroll stylenya sama ya seperti scrol di kopertrack (otomatis hide, muncul saat konten di hover dan tanpa arrow, periksa kopertrack samakan persis)") |
| D62 | Bar terjemahan Susun Arti: badge menempel atas, padding ditambah | **KHUSUS mode Susun Arti, bar terjemahan (`arrangemeaning.vue`) kini memakai class modifier `arena-translation-bar-arti` di samping class bersama: `align-items: flex-start` sehingga badge "Ayat N" menempel ke ATAS bar (bukan lagi terpusat vertikal saat teks petunjuk membungkus 2 baris), dan padding konten bar ditambah dari 3px 4px menjadi 8px 10px. Badge tetap `flex-shrink: 0` dan tidak terpotong; animasi terbang yang memakai badge sebagai titik awal tetap jalan karena hanya memakai posisi elemen. Class bersama `.arena-translation-bar` dan arena Susun Ayat (`play/index.vue`) TIDAK berubah** | 2026-12-05 12:50 WIB | Permintaan user (screenshot arena Susun Arti: "di mode arrangemeaning, text (Ayat 3 itu pepetkan atas/alignt top) nah kontent didalamnya kasih padding sedikit") |
| D63 | Tombol footer dialog setup game rata kanan dengan lebar sama | **Kedua tombol footer dialog setup game (`HubContent.vue`, slot `#footer` di `UModal` `isGameSetupOpen`) kini rata kanan dan lebarnya sama: keduanya dibungkus `div` `flex w-full justify-end gap-2` di dalam slot footer (pembungkus bawaan slot footer Modal Nuxt UI v4 hanya `flex items-center gap-1.5` tanpa `justify-end`, jadi tombol sebelumnya rata kiri), dan masing-masing tombol memakai lebar tetap `w-28` (112px — cukup untuk "Mulai" + ikon play dengan padding taktil 7px 16px, dan untuk "Batal"). Perilaku tidak berubah: "Batal" tetap menutup dialog, "Mulai" tetap ke `playLink`; efek hover tombol (D59) tetap jalan. Hanya dialog setup game ini — footer dialog lain (misal dialog upsell) tidak diubah** | 2026-12-07 10:45 WIB | Permintaan user (screenshot dialog An-Nur: "Tombolnya jadikan rata kanan, lebarnya jadikan sama jadi biar gak besar kecil") |
| D64 | Jenis surah Makkiyah/Madaniyah di dialog dan kartu surah | **Jenis surah ditampilkan dari `revelationPlace` yang sudah tersimpan di `surahsmeta.json` (`"makkah"` 86 surah / `"madinah"` 28 surah, dikirim apa adanya oleh `GET /api/quran/surahs`) lewat satu sumber pemetaan di `HubContent.vue` (`REVELATION_PLACE_LABEL_LATIN` / `REVELATION_PLACE_LABEL_ARABIC` + fungsi `revelationPlaceLabelLatin` / `revelationPlaceLabelArabic`): `"makkah"` → Latin `"Makkiyah"`, Arab `"مكية"`; `"madinah"` → Latin `"Madaniyah"`, Arab `"مدنية"` (tanpa harakat). Dialog setup game: label Latin ditambahkan ke baris subtitle di bawah nama Latin (`Juz N · X ayat · Arti · Madaniyah`, `text-sm` — lebih kecil dari judul modal); label Arab kecil (`font-quran text-sm`, `pt-2.5` untuk perataan optik dengan huruf besar) diletakkan di samping KIRI nama Arab besar (`text-3xl`), keduanya rata atas. Kartu surah: sisi kanan baris atas menjadi tumpukan vertikal rata kanan — nama Arab (`text-xl`) di atas, label Arab kecil (`font-quran text-xs`) di bawahnya. Hanya kartu gratis yang menampilkan nama Arab mendapat label; kartu terkunci (ikon gembok, tanpa nama Arab) tidak mendapat label** | 2026-12-07 10:50 WIB | Permintaan user ("tampilkan di di dialog, dibawah nama surat latin => latin lebih kecil dari judul; di samping kiri judul arab => arab jadikan lebih kecil; tampilkan di card, di bawah judul arab => arab jadikan lebih kecil") |
| D65 | Label Latin Makkiyah/Madaniyah pindah ke samping judul dialog | **Merevisi D64: label Latin jenis surah TIDAK lagi ditempel di baris subtitle dialog — subtitle kembali seperti semula (`Juz N · X ayat · Arti` saja). Label Latin kini berada DI SAMPING judul dialog: prop `:title` UModal diganti slot `#title` (slot resmi UModal v4 Nuxt UI, dirender di dalam `DialogTitle` bertema `text-highlighted font-semibold`), berisi baris horizontal nama Latin surah + label Latin kecil di sebelahnya (`text-sm font-semibold text-muted`, rata baseline dengan judul); label hanya tampil bila surah terpilih, fallback tanpa surah tetap teks `'Pilih Permainan'` tanpa label. Tombol tutup (X) dan perilaku dialog tidak berubah. Label Arab kecil di kiri nama Arab dialog dan label Arab di kartu surah TIDAK berubah** | 2026-12-07 11:05 WIB | Koreksi user ("di bawah title dialog", lalu "disampingnya title saja ya", lalu "disamping title dialog") |
| D66 | Judul Arab dan label Makkiyah/Madaniyah di kartu surah dirapatkan tanpa jarak | **Nama Arab (`text-xl`) dan label Arab kecil (`text-xs`, مكية/مدنية) di tumpukan vertikal rata kanan kartu surah kini memakai class `.surah-card-arabic-tight` (`line-height: 1.25`) di `main.css`, menggantikan `line-height: 2.2` dari `.font-quran`; wadah tumpukan (`flex flex-col items-end`) sudah tanpa `gap`. Penyebab jarak terbukti dari data font: metrik KFGQPC (ascender 2400 / descender -1200, upm 2048) membuat `line-height: 2.2` memberi jarak visual ~22px antara tinta nama dan tinta label; diukur dari bounding box glyph asli font, `line-height: 1.25` memberi jarak visual terburuk +0,6px di seluruh 114 surah (nama berhuruf ح bertemu label مكية) tanpa tumpang tindih, sedangkan 1.0 akan menumpuk tinta -3,4px. Class Tailwind `leading-tight` TIDAK dipakai karena utility berlapis kalah dari `.font-quran` yang tidak berlapis (§21.1). TIDAK berubah: isi/teks label, warna, ukuran font, label Arab di dialog, label Latin di samping judul dialog, kartu terkunci** | 2026-12-07 11:23 WIB | Permintaan user (diteruskan dari chat Remotion: "di kartu surah, judul Arab dan label Makkiyah/Madaniyah dipepetkan rapat tanpa padding di antaranya") |
| D67 | Nama Level 1/2/3 diganti Pemula / Menengah / Mahir | **Nama level diganti dari nama referensi menjadi nama tingkat kesulitan: Level 1 "Bayangan Tipis" → "Pemula", Level 2 "Tanpa Bayangan" → "Menengah", Level 3 "Buta Hafalan" → "Mahir". Yang diganti: `levelChoiceList` di `HubContent.vue` (hanya `name`, deskripsi mekanik tiap level TIDAK berubah), peta `arenaLevelNameByLevel` + fallback `selectedLevelName` di `arrangemeaning.vue` (subtitle header arena Susun Arti), dan pesan arena Susun Ayat `play/index.vue` "Terjemahan disembunyikan pada Level Hafalan" → "Terjemahan disembunyikan pada Level Mahir" (header arena Susun Ayat hanya menampilkan nomor level, jadi tidak ada nama di sana). Tabel level di PRD §5 diperbarui ke nama baru (kolom "Nama (referensi)" menjadi "Nama", karena nama ini bukan lagi nama referensi); aturan tampilan tiap level tidak berubah. Parameter `level` di URL arena juga diganti dari angka menjadi kata Inggris: `beginner` (Level 1 / Pemula), `intermediate` (Level 2 / Menengah), `advanced` (Level 3 / Mahir) — ejaan dikoreksi dari contoh user ("beginer" → "beginner", "advances" → "advanced"); pemetaan dan parsing dipusatkan di `app/utils/level.ts` (`LEVEL_WORD_BY_NUMBER` / `LEVEL_NUMBER_BY_WORD` / `parseLevelQuery`); tautan `playLink` di `HubContent.vue` dan tautan strip resume membangun URL dengan kata; kedua arena menerima kata sebagai sumber utama dan sempat menerima angka `1/2/3` sebagai fallback supaya tautan lama tidak rusak. **Revisi 2026-12-07 13:36 WIB: fallback angka `1/2/3` dihapus atas permintaan user — masih mode pengembangan, tautan lama tidak perlu dipertahankan; `parseLevelQuery()` kini hanya menerima kata `beginner` / `intermediate` / `advanced`, nilai lain kembali ke Level 1.** | 2026-12-07 13:24 WIB | Keputusan user (memilih opsi "Pemula / Menengah / Mahir" atas "Level 1,2,3 ganti beginer"; tambahan "jangan lupa urlnya juga ya") |
| D68 | Rancangan sub-sesi (Bagian): 100 ayat per Bagian, bintang per surah bila semua Bagian selesai | **Rancangan saja, BELUM diterapkan. Mengikuti Artimaedu (dicek langsung 2026-12-07): satu surah dipecah per 100 ayat — Al-Baqarah Bagian 1 ayat 1–100, Bagian 2 ayat 101–200, Bagian 3 ayat 201–286 (Bagian 4 kosong, 0 ayat). Bintang dicatat per surah (0–3, satu nilai per surah — Marka & Progres Artimaedu: "2. Al-Baqarah, 0 bintang", tanpa entri per Bagian; beranda: "Kumpulkan 1 sampai 3 bintang per surat"), dan user memutuskan bintang surah baru didapat bila SEMUA Bagiannya selesai. Artimaedu TIDAK punya halaman detail surah (kartu surah langsung ke arena), jadi halaman detail Murojaah tetap keputusan terbuka. Aturan 100 ayat/Bagian TIDAK ada di JSON data Murojaah (dicek: tidak ada field sub-sesi di surahsmeta.json maupun JSON tiap surah) — bila diterapkan, aturannya di kode** | 2026-12-07 13:52 WIB | Keputusan user ("harusnya ya iya seperti itu" atas bintang per surah bila semua Bagian selesai) |
| D69 | Tampilan 3 bintang diganti ke komponen UInputRating | **Semua baris tampilan 3 bintang yang sebelumnya dirender manual (`UIcon v-for="starIndex in 3" name="i-lucide-star"`) kini memakai komponen Nuxt UI `UInputRating` (@nuxt/ui 4.12.0, sudah terpasang): kartu surah (`HubContent.vue`), kartu juz (`JuzCardGrid.vue`), dan layar hasil sesi di kedua arena (`play/index.vue`, `play/arrangemeaning.vue`). Komponen dipakai `readonly` (tampilan, bukan input) dengan `:length="3"` (default komponen 5) dan `color="warning"` (kuning). Kartu: `:model-value="0"` (nilai dipertahankan 0 karena belum ada sistem progres, tidak ada data yang dikarang), `size="sm"` (16px, paling dekat dengan ikon lama `size-3.5` 14px; varian `xs` 12px sama jauhnya, dipilih `sm` agar lebih terbaca anak), ikon terisi `fill-amber-500 text-amber-500` lewat `ui.icon` (warna isi yang sudah ada di codebase), bintang kosong memakai `text-muted` bawaan tema. Arena hasil: `:model-value="earnedStars"` (computed yang sudah ada, 1–3), ukuran dipertahankan setara bintang lama `text-5xl` (48px) lewat `ui` (`item`/`icon` `size-12`, `gap-1`), bintang kosong mempertahankan warna lama arena (`text-[#b7d2c6] dark:text-[#475569]`) lewat `ui.emptyIcon`. TIDAK diubah: chip skor header "★ N" (angka live, bukan rating), ikon bintang tunggal di toko/kartu hadiah/header, dan ikon bintang di data toko/kartu. Layout, posisi, dan perilaku kartu tidak berubah** | 2026-12-07 14:11 WIB | Keputusan user ("oke berarti pakai <UInputRating ini saja") |
| D70 | UInputRating dibungkus ClientOnly karena hydration mismatch | **Keempat pemakaian `UInputRating` (D69) dibungkus `<ClientOnly>` dengan slot `#fallback` yang merender tampilan yang sama persis: kartu surah (`HubContent.vue`) dan kartu juz (`JuzCardGrid.vue`) 3 ikon `UIcon` muted; layar hasil kedua arena (`play/index.vue`, `play/arrangemeaning.vue`) 3 ikon `UIcon` `size-12`, terisi amber sesuai `earnedStars` dan kosong warna arena. Ikon fallback kartu memakai `size-4` (16px) agar sama persis dengan `size="sm"` rating — bukan `size-3.5` pra-D69 (14px) — supaya tidak ada lompatan 2px saat hydration. Nilai rating tidak berubah (0 di kartu, `earnedStars` di arena). Penyebab yang terbukti dari kode: `UInputRating` dibangun di atas primitif reka-ui `RatingRoot` → `RadioGroupRoot` → `RovingFocusGroup`/`RovingFocusItem` + `RadioGroupItem`/`Radio` + `Presence` yang interaktif client-side — `RovingFocusGroup` memakai `focusableItemsCount = ref(0)` yang hanya bertambah lewat `onMounted` di `RovingFocusItem` (di server selalu 0, `tabindex` root -1, berubah setelah mount di client), dan tiap `RovingFocusItem` memanggil reka-ui `useId()` untuk identitas tab-stop (342 kali di halaman `/`: 3 per rating × 114 kartu; dokumentasi reka-ui sendiri memperingatkan sumber id SSR vs client di Nuxt bisa berbeda). SSR terbukti merender struktur rating lengkap (342 item/indicator/ikon, dicek lewat curl), jadi server tidak kekurangan simpul — divergensi terjadi saat hydration: log menunjukkan client vdom mengharapkan comment/fragment (`v-cmt`/`v-fgt`) di posisi server merender `<button data-slot="indicator">` dan `<label data-slot="item">`, plus selisih jumlah child di kedua slot itu, lalu kaskade ke tombol kartu dan `<main>`. Perbaikan akar di dalam library tidak tersedia (komponen milik @nuxt/ui/reka-ui, bukan kode proyek), jadi komponen dikeluarkan dari SSR. Verifikasi: typecheck 0 error; `/`, `/?tab=juz`, `/juz/` 200; SSR `/` tidak lagi mengandung markup rating (`data-slot="root"` tersisa 1 = search input; `item`/`indicator`/`icon`/`emptyIcon` = 0) dan mengandung fallback 114× `aria-label` + 342 ikon bintang** | 2026-12-07 14:31 WIB | Perbaikan atas laporan user (error console hydration mismatch di `/` setelah D69) |
| D71 | Background gambar global diam, siluet masjid senja | **Semua halaman mendapat background gambar yang sama di level `body`: `public/images/mosquedusk.jpg` (siluet masjid + kubah + menara di sepertiga bawah, langit gradasi amber hangat ke teal gelap, bulan sabit + bintang, 198 KB JPG) lewat `main.css` — `background-size: cover`, `background-position: center bottom`, `background-attachment: fixed` (gambar DIAM, tidak ikut scroll, sesuai permintaan user), `background-repeat: no-repeat`, dengan `background-color: var(--reference-canvas)` sebagai fallback. Kanvas halaman dibuat TRANSLUSEN supaya gambar terlihat samar: `.page-canvas` (layout default) dan `.arena-canvas` (layout arena) memakai `rgba(235, 247, 242, 0.88)` di tema terang (scrim kuat, halaman tetap terasa terang, siluet hanya samar), `rgba(12, 31, 24, 0.7)` di tema gelap (scrim lebih ringan, gambar lebih terlihat tapi tetap tenang), dan arena gelap `rgba(17, 24, 39, 0.7)` (mempertahankan warna kanvas gelap arena `#111827`). Utility background solid di kedua layout dihapus dan diganti class kanvas di atas (aturan `main.css` yang tidak berlapis menang atas utility Tailwind, §21.1). Panel dan kartu (`.arena-top`, `.arena-bottom`, `.site-header-panel`, `.arena-tactile-card`, dll) TETAP SOLID — keterbacaan konten tidak berubah. Logika game, warna teks/chip, dan perilaku theme toggle TIDAK berubah** | 2026-12-07 15:56 WIB | Permintaan user ("nah seluruh page kasih bacground gambar diam diam, yg bagus dan menraik dong", memilih "Siluet masjid senja") |
| D72 | Nomor ayat menempel setelah ayat, papan rata tengah, ayat nyambung ala mushaf | **Papan mushaf kedua arena diubah dari satu container flex (`flex flex-wrap`, `gap-x-3 gap-y-4`) menjadi aliran teks inline kontinu (block biasa, `text-align: center`, `dir="rtl"` tetap): kata-kata dan lingkaran nomor mengalir seperti teks mushaf, tiap baris rata tengah, antar-ayat tidak ada jarak blok lagi — hanya lingkaran nomor sebagai pemisah. Kata terakhir tiap ayat diikat ke lingkarannya dalam `<span class="arena-ayah-number-group">` (`display: inline-block`, `white-space: nowrap`, `vertical-align: middle`) sehingga lingkaran tidak pernah membungkus sendirian; kalau tidak muat, kata terakhir ikut turun bersama lingkarannya. Lingkaran nomor tetap `inline-flex` + `vertical-align: middle` supaya duduk rapi di garis teks. `.arena-board-word` (Susun Ayat) mendapat `margin: 8px 6px` sebagai pengganti gap flex lama (12px antar kata, 16px antar baris). Susun Arti kini merender kata per kata di kedua cabang (Tajwid aktif/nonaktif) — gabungan kata dengan satu spasi terbukti sama persis dengan teks ayat untuk 6236/6236 ayat — dengan spasi `{{ ' ' }}` antar ayat. Class keadaan kata (ghost/next/placed), warna tajwid, animasi terbang, auto-scroll, dan logika game TIDAK berubah** | 2026-12-08 15:46 WIB | Permintaan user ("kok gak (nomer ayat) diletakkan setelah ayat", "dan rata tengah", "dan terus dibikin nyambung gitu ayat (nomer) ayat") |
| D73 | Pemain per perangkat (interim O1) | **Sesi lewat cookie `murojaah_player` (httpOnly, 1 tahun) yang menunjuk satu baris `players` per akun, lihat D78. Bintang, nyawa, streak, bot, pengaturan, dan pengingat disimpan di server dan dibaca dari satu endpoint `GET /api/player` oleh header, toko, arena, dan profil (bug B4 dan B5 tertutup).** Progres mengikuti akun di semua perangkat | 2026-12-09 | Default sementara agar aplikasi bisa selesai; bukan keputusan akhir O1 |
| D74 | Skor, bintang, nyawa dihitung server | **Arena mengirim catatan ketukan (`c` benar, `w` salah, `h` bantuan) ke `POST /api/sessions`; server memutar ulang catatan itu terhadap struktur surah asli, menolak urutan mustahil, lalu menyimpan sesi, bintang, nyawa, streak, dan kartu dalam satu transaksi.** Skor 10 poin flat (D19), nyawa +1 per ayat sempurna (D20) dan +1 saat sesi selesai, bintang 3 bila tanpa salah, 2 bila sisa nyawa ≥ 3, selainnya 1 (aturan prototipe, ambang O6 belum final) | 2026-12-09 | Riwayat sesi insert only, mencatat nama surah saat dimainkan (bug B1 tertutup) |
| D75 | Bintang hanya selisih dari hasil terbaik surah | **Saldo bintang bertambah sebesar selisih bintang sesi dengan bintang terbaik surah itu sebelumnya (maks 3 per surah), jadi mengulang surah tidak bisa menggandakan bintang.** Kartu Bintang 5 memakai total bintang yang pernah diperoleh, bukan saldo setelah belanja | 2026-12-09 | Mengikuti aturan bintang per surah maks 3 (§5.2) |
| D76 | Aturan interim streak, kartu, dan nyawa harian | **Streak naik bila minimal satu sesi selesai per hari (zona Asia/Jakarta); satu Bekukan Istiqomah menutup tepat satu hari terlewat. Tiap kartu hanya terbuka oleh syaratnya sendiri: Langkah Pertama = surah apa pun tuntas, Hafalan Tanpa Salah = sesi tuntas tanpa ketukan salah, tiga kartu Tuntas Surah = surah itu tuntas, Bintang 5 = 5 bintang kumulatif (bug B2 dan B3 tertutup). Pemain yang nyawanya 0 mendapat 1 nyawa sekali per hari agar tidak terkunci selamanya.** Ketiganya jawaban sementara untuk O4, O7, O12 | 2026-12-09 | Perlu dikonfirmasi user; mengubahnya cukup di `server/utils/playerstate.ts` dan `rewardcards.ts` |
| D77 | Penukaran bintang hidup di server | **`POST /api/shop/exchange` memeriksa saldo, menerapkan efek (nyawa penuh, bekukan streak, +5 petunjuk, Peci Emas, Kacamata Keren), dan mencatat transaksi dalam satu transaksi database; harga hanya dari katalog server.** Paket berbayar QRIS tetap Segera Hadir (O2, D39) | 2026-12-09 | Riwayat Transaksi membaca `shop_transactions` |
| D78 | Login email dan password tanpa verifikasi (jawab O1) | **Atas instruksi user 2026-12-09: pemain bisa daftar dan masuk dengan email dan password, tanpa verifikasi email. Wajib login: tanpa sesi, semua halaman selain `/login` dialihkan ke `/login` dan semua endpoint pemain mengembalikan 401, tidak ada mode tamu. Aplikasi berjalan sebagai SPA (`ssr: false`). Password di-hash scrypt, token sesi dirotasi tiap masuk, tidak ada data aplikasi di localStorage.** Menggantikan bagian "Tanpa login" di D73 | 2026-12-09 | Keputusan user |
| D79 | Primary key UUID versi 7 | **Atas instruksi user 2026-12-09: semua kolom `id` dan foreign key bertipe teks UUID v7 (`randomUUIDv7` bawaan `node:crypto`), bukan integer auto increment. Urut menurut waktu, jadi riwayat tetap bisa diurutkan dengan `id`.** | 2026-12-09 | Keputusan user |
| D80 | Data Quran tidak disalin ke database | **Atas persetujuan user 2026-12-09: tabel `surahs`, `ayahs`, dan `words` dihapus dan seeder dihilangkan. Server membaca JSON di `server/data/quran/` langsung (sumber yang memang sudah dipakai game); database hanya berisi data pemain.** Pencarian ayat nanti dibuat di memori, atau tabel `ayahs` dengan FTS5 bila perlu | 2026-12-09 | Keputusan user |
| D81 | Sesi arena dilanjutkan otomatis | **Atas instruksi user 2026-12-09: kemajuan sesi apa pun tersimpan di server (tabel `session_progress`, satu baris per pemain, surah, mode, dan level, berisi catatan ketukan) dan otomatis dilanjutkan saat surah dibuka lagi, lengkap dengan nyawa, bantuan, skor, dan combo yang dihitung ulang server. Lives dan jatah bantuan awal sesi dikunci di baris itu. Baris dihapus saat sesi selesai atau gagal. Notifikasi "Sesi dilanjutkan" punya tombol Mulai Ulang.** | 2026-12-09 | Keputusan user |
| D82 | Bintang per surat, mode, dan level | **Plafon hadiah bintang kini per kombinasi surat, mode, dan level, bukan per surat. Setiap kombinasi (2 mode kali 3 level, maksimal 3 bintang, jadi 18 bintang per surat) hanya memberi selisih dari hasil terbaiknya sendiri; mengulang kombinasi yang sama tidak menambah saldo. `GET /api/player` mengirim `starRecords` (surat, mode, level, bintang terbaik) menggantikan `bestStarsBySurah`. Tampilan: dialog Mulai menampilkan bintang terbaik per level untuk mode yang dipilih; kartu surat menampilkan rata-rata enam kombinasi (kombinasi belum dimainkan dihitung 0); kartu juz menampilkan rata-rata dari rata-rata surat.** | 2026-12-09 | Keputusan user ("iya gaaasss... pakai A") |
| D83 | Akun administrator awal lewat seed | **Kolom `players.is_administrator` (boolean, default false) menandai administrator; tidak ada rute registrasi yang bisa mengisinya. Seed `server/database/seed.ts` (`pnpm db:seed`) membuat dua akun administrator, `root@syifarahmat.click` dan `syifarahmat.id@gmail.com`. Kata sandi dibaca dari environment `ADMIN_SEED_PASSWORD`, bukan ditulis di kode atau repo; akun yang sudah ada hanya dinaikkan jadi administrator tanpa mengubah kata sandinya. `GET /api/player` mengirim `isAdministrator`. Belum ada fitur khusus administrator; baru penanda di data.** | 2026-12-09 | Permintaan user |
| D84 | Waktu bermain tercatat server | **Kolom `play_duration` (detik) di `game_sessions` dan `session_progress`. Server yang mengukurnya, bukan klien: tiap simpan progres menambah selisih waktu sejak simpan sebelumnya, dibatasi `ACTIVE_PLAY_GAP_LIMIT_SECONDS` (30 detik) supaya pemain yang pergi tidak menggelembungkan waktu; simpan akhir menambah selisih terakhir lalu menyalin total ke `game_sessions`. Dasbor menampilkan total Waktu Bermain dan durasi tiap sesi terbaru. Skema lewat satu migrasi awal yang dibuat ulang (clean), tanpa `ALTER`.** | 2026-12-09 | Permintaan user |

---

## 3. Persona & ruang lingkup

### 3.1. Persona

| Persona | Deskripsi |
| --- | --- |
| **Anak (pemain utama, Gen Alpha)** | Mengetuk kata ayat secara berurutan, mengejar combo dan bintang, mengoleksi kartu hadiah, mengustomisasi bot. Butuh umpan balik instan (benar/salah), tanpa timer yang menekan. |
| **Orang tua / pendamping** | Melihat progres (streak, bintang, surah yang tuntas), mengatur pengingat, membeli paket di toko. |
| **Pemilik (user)** | Mengelola konten, harga toko, dan distribusi; butuh data progres yang benar (bukan yang salah catat seperti referensi — lihat §8). |

### 3.2. Ruang lingkup v0.1 — web dulu

- Platform pertama: **web** (Nuxt, dibuka di browser desktop/mobile).
- Semua fitur §4 harus ada di web.
- Login / akun: **belum diputuskan** (lihat §9) — progres di v0.1 awal bersifat lokal per perangkat sampai auth diputuskan; sinkronisasi antar-perangkat mengikuti keputusan auth.

### 3.3. Mobile — nanti, tanpa tulis ulang backend

Mobile ditunda atas keputusan user ("untuk mobile-nya nanti belakangan"). Saat dibangun, aplikasi mobile **memanggil API Nuxt yang sama** (`/api/quran/...` dan API progres/toko yang akan dibuat). Karena itu semua logika game, skor, nyawa, dan toko harus hidup di server/API, bukan hanya di frontend web.

---

## 4. Inventaris fitur 1:1

Seluruh modul di bawah ini berasal dari studi browser referensi 2026-12-05 dan **wajib ada** di Murojaah. Rute yang dicantumkan adalah rute referensi (target); pemetaan ke rute Murojaah yang sudah ada dicatat di §7.3.

### 4.1. Header global (tampil di semua halaman)

| Elemen | Aturan (referensi) |
| --- | --- |
| Streak (istiqomah) | Tampil di header; dihitung dari hari aktif berturut-turut (lihat §4.6). |
| Bintang | Total bintang yang dikumpulkan pemain; tampil di header. |
| Nyawa | **Mulai dari 5.** Tampil di header (format `n/5`). |
| Menu | 11 item (lihat §4.1.1). |
| Dark mode | Saklar mode Terang / Malam di header. |
| Efek suara (SFX) | Saklar SFX di header. |

#### 4.1.1. Menu (11 item)

1. Murojaah 30 Juz (`/hub/`)
2. Uji Hafalan (`/tahfiz/`)
3. Toko & Power-ups (`/shop/`)
4. Iqro'
5. Marka & Progres
6. Peringkat & Statistik (`/ranking/`)
7. Pengingat
8. Koleksi Kartu Hadiah (`/cards/`)
9. Riwayat Transaksi (`/transactions/`)
10. Profil & Pengaturan (`/profile/`)
11. Juz 30 Tersimpan Offline (status)

### 4.2. Hub — 4 tab (`/hub/`)

| Tab | Isi (referensi) |
| --- | --- |
| Surat | 114 surah. |
| Juz | 30 juz. |
| Iqro' | 6 jilid, **181 halaman total**: Jilid 1 = 31 halaman, Jilid 2–6 = 30 halaman tiap jilid. |
| Marka & Progres | Progres per surah/juz yang sudah ditandai. |

### 4.3. Daftar Juz 30 (halaman daftar surah Juz 30)

- **37 surah** (78 An-Naba' s.d. 114 An-Nas), **564 ayat total**.
- Pemilih mode: **Susun Ayat** / **Susun Arti**.
- Pemilih level (1 / 2 / 3, lihat §4.4).
- Pencarian surah.
- Kartu per surah dengan **3 bintang kosong** (belum diperoleh) sebagai indikator progres; bintang terisi sesuai hasil arena.

### 4.4. Arena (`/play/arrangeayah/?surah={n}&level=beginner|intermediate|advanced` dan `/play/arrangemeaning/?surah={n}&level=...`)

Arena adalah inti game. Satu sesi = satu surah, satu `sub_session`.

#### 4.4.1. Level

| Level | Nama | Aturan tampilan |
| --- | --- | --- |
| 1 | Pemula | Kata bayangan (ghost words) terlihat di papan sebagai petunjuk. |
| 2 | Menengah | Kotak kosong, tanpa bayangan kata; **terjemahan masih terlihat**. |
| 3 | Mahir | **Terjemahan disembunyikan.** |

#### 4.4.2. Mode Susun Ayat

- Papan menampilkan ayat dalam bentuk kata-kata yang harus diketuk **secara berurutan**.
- Chip kata yang tersedia adalah kata-kata ayat itu (teks Utsmani).
- Audio per kata tersedia (potongan Alafasy, lihat §6.4); audio per ayat tersedia sebagai contoh.

#### 4.4.3. Mode Susun Arti

- Papan menampilkan **ayat Arab utuh**.
- Chip yang disusun adalah **potongan frasa terjemahan** (bukan kata per kata), contoh: "Katakanlah," / "Aku berlindung" / "kepada Tuhannya" / "manusia,".
- Sumber chip: `arti_chunks` dari terjemahan per ayat Kemenag (lihat §6.3).

#### 4.4.4. Yang tidak ada di arena (sesuai referensi)

- **Tidak ada timer.**
- **Tidak ada pilihan qari di arena** (qari tunggal: Mishary Rashid Alafasy).

### 4.5. Aturan main di arena (detail di §5)

- Combo naik per ketukan benar; ketukan salah: pesan "Kata belum tepat", nyawa −1, combo reset, poin tidak berubah.
- Bantuan: 3x per sesi; tiap bantuan mengisi kata benar berikutnya dan +10 poin.
- Nyawa yang hilang **terbawa antar sesi** (level akun, bukan per sesi).
- Contoh hasil terverifikasi (An-Nas, Susun Ayat, Level 1, 20 kata, sempurna): **374 poin, combo maks x20, +3 bintang, +1 nyawa, akurasi 100%.**

### 4.6. Bot & Profil (`/profile/`)

- **Bot yang bisa dikustomisasi** (nama bot di video referensi: "Jaki"; nama default di Murojaah belum diputuskan — lihat §9).
- **8 warna bot:** Zamrud, Biru Langit, Merah Muda, Kuning Cerah, Ungu Muda, Toska, Merah Delima, Oranye.
- **7 penutup kepala:** Tanpa, Peci Putih, Kopyah, Hijab, Topi Cap, Koboi, Bucket.
- **Nickname bot terkunci** di balik "Buka Kunci" (cara membukanya belum diketahui dari referensi — lihat §9).
- **Mode tampilan:** "Mode Terang (Taman Cahaya)" / "Mode Malam (Tenang di Mata)".
- Pengaturan: checkbox SFX, checkbox audio per kata (butuh internet — di Murojaah: audio sudah lokal, lihat §6.4).
- Tombol "Sinkron Sekarang" dan "Kelola Unduhan Offline" (perilaku keduanya belum teruji di referensi — lihat §9).

### 4.7. Peringkat & Statistik (`/ranking/`)

- Menampilkan **statistik pribadi** pemain (riwayat sesi, poin, combo).
- **Tidak terlihat** adanya papan peringkat global di referensi — jangan klaim ada leaderboard global sampai diverifikasi.
- Streak dengan **kalender 7 hari**.
- Riwayat sesi tercatat per sesi (surah, poin, combo) — dan **harus mencatat surah yang benar** (lihat §8, bug #1).

### 4.8. Pengingat (reminder)

- Dialog pengingat menawarkan 4 waktu: **Ba'da Subuh 05:30, Ba'da Dzuhur 12:30, Ba'da Ashar 15:30, Ba'da Maghrib 18:30**.
- Di referensi, Ba'da Maghrib 18:30 dalam keadaan aktif.
- Perilaku tombol "Simpan Pengingat" belum teruji di referensi.

### 4.9. Koleksi Kartu Hadiah (`/cards/`)

6 target kartu:

1. Langkah Pertama
2. Hafalan Tanpa Salah
3. Tuntas Surah Al-Ikhlas
4. Tuntas Surah Al-Falaq
5. Tuntas Surah An-Nas
6. Bintang 5

- Kartu yang sudah terkumpul berstatus terkumpul; kartu yang belum berstatus terkunci/belum tercapai.
- Syarat persis tiap kartu mengikuti nama targetnya; kondisi tepi (misalnya apakah "Hafalan Tanpa Salah" mensyaratkan satu sesi tanpa salah di surah mana pun) belum diketahui dari referensi — tulis sebagai aturan di fase implementasi kartu, jangan ditebak di sini.

### 4.10. Riwayat Transaksi (`/transactions/`)

- Daftar transaksi toko pemain (pembelian paket dan penukaran bintang).
- Detail kolom/tampilan mengikuti implementasi toko (§4.12); belum ada contoh transaksi terverifikasi dari referensi karena checkout tidak diuji.

### 4.11. Uji Hafalan (`/tahfiz/`)

- **Berbasis suara:** pemain melafalkan hafalan, dinilai oleh model tartil.
- Model tartil **diunduh sekali dan diproses on-device**, bisa bekerja offline.
- **"Juz Amma Bebas Nyawa"** — Uji Hafalan Juz 30 tidak memakan nyawa.
- **+1 nyawa per surah Juz 30 yang selesai** di Uji Hafalan.
- Mode Tikrar (pengulangan): **3x / 5x / 10x / Loop**.
- Kecepatan: **0.85x / 1.0x**.
- Qari referensi: **Mishary (Rashid Alafasy)**.
- Tombol **"Intip 3 Detik"** dan tombol rekam mikrofon besar.
- Perilaku perekaman suara **belum teruji** di referensi (tombol tidak ditekan saat studi); model tartil yang dipakai dan ukurannya belum diketahui — lihat §9.

### 4.12. Toko & Power-ups (`/shop/`)

Semua pembayaran di referensi memakai **QRIS, sekali bayar** (bukan langganan), kecuali dinyatakan lain. Harga di bawah ini adalah harga referensi, dalam Rupiah. **Status di Murojaah: DITUNDA — model jualan diganti rencana token unlock donasi (lihat D39); harga-harga ini bukan harga final dan belum diberlakukan.**

#### 4.12.1. Paket berbayar (sekali bayar)

| Paket | Harga | Isi (referensi) |
| --- | --- | --- |
| Hafidz Pro VIP | **Rp49.000** | Lifetime, nyawa unlimited |
| Buka Seluruh 30 Juz | **Rp50.000** | Membuka Juz 1–29 |
| Paket Komplit | **Rp79.000** | Paket gabungan (rincian isi gabungan belum diketahui dari referensi — lihat §9) |
| Kantong 300 Bintang | **Rp15.000** | 300 bintang |

#### 4.12.2. Isi ulang nyawa instan

- Isi ulang **5 nyawa via QRIS** tersedia di toko; harga Rupiah-nya **tidak tampil di referensi** (belum diketahui).

#### 4.12.3. Penukaran bintang (tanpa uang)

| Penukaran | Harga |
| --- | --- |
| Isi Penuh Nyawa | 150 bintang |
| Bekukan Istiqomah (Streak Freeze) | 250 bintang |
| Paket 5x Petunjuk Kata | 80 bintang |
| Peci Emas | 100 bintang |
| Kacamata Keren | 120 bintang |

#### 4.12.4. Gratis vs berbayar

| Gratis | Berbayar |
| --- | --- |
| Iqro' 1–6 | Juz 1–29 |
| Seluruh Juz 30 | (dibuka via "Buka Seluruh 30 Juz" Rp50.000 atau "Paket Komplit" Rp79.000 — DITUNDA, lihat D39) |
| Kedua mode (Susun Ayat & Susun Arti) | |
| Semua 3 level | |
| Uji Hafalan Juz 30 | |
| Kartu hadiah | |
| Pengingat | |
| Sinkronisasi | |

### 4.13. Iqro'

- 6 jilid, 181 halaman (Jilid 1 = 31 halaman, Jilid 2–6 = 30 halaman tiap jilid).
- Tombol "Tandai Selesai" per halaman (perilakunya belum teruji di referensi).
- Gratis, termasuk dalam konten gratis (§4.12.4).

### 4.14. Offline & sinkronisasi

- **Juz 30 tersimpan offline** (status tampil di menu).
- Audio per kata di referensi membutuhkan internet; di Murojaah audio sudah lokal (§6.4), sehingga Juz 30 sepenuhnya bisa offline.
- Sinkronisasi progres antar-perangkat mengikuti keputusan auth (§9); tombol "Sinkron Sekarang" ada di profil (§4.6).

### 4.15. Distribusi (target, bukan janji v0.1)

Referensi menyediakan unduhan:

| Platform | Ukuran file (referensi) |
| --- | --- |
| Android APK (Universal ARM64) | 26 MB |
| Windows .exe | 46 MB |
| Linux AppImage | (ukuran tidak tercatat dari referensi) |
| macOS .dmg | 28 MB |

Ini dicatat sebagai **target distribusi** Murojaah. v0.1 adalah web; build native/desktop adalah fase tersendiri (§10) dan ukurannya akan berbeda.

---

## 5. Aturan game & ekonomi

### 5.1. Nyawa

| Aturan | Nilai / status |
| --- | --- |
| Nyawa awal | **5** |
| Nyawa hilang per ketukan salah | **−1** |
| Nyawa hilang terbawa antar sesi | Ya (level akun) |
| Nyawa bertambah saat sesi arena selesai (contoh An-Nas sempurna) | **+1** |
| Nyawa bertambah saat surah Juz 30 selesai di Uji Hafalan | **+1 per surah** |
| **Nyawa bertambah per ayat sempurna di arena (keputusan user 2026-12-05 07:09 WIB, D20)** | **+1 per ayat yang diselesaikan tanpa satu pun ketukan salah, maksimal 5 nyawa** — berlaku di Susun Ayat dan Susun Arti |
| Nyawa di Uji Hafalan Juz 30 | Tidak berkurang ("Juz Amma Bebas Nyawa") |
| Nyawa unlimited | Hanya dengan Hafidz Pro VIP Rp49.000 (lifetime) |
| Isi ulang instan | 5 nyawa via QRIS (harga belum diketahui — §4.12.2) |
| Isi Penuh Nyawa (tukar bintang) | 150 bintang |
| **Regenerasi nyawa** (misalnya +1 per X menit) | **Belum diketahui dari referensi — keputusan terbuka (§9). Jangan ditebak.** |

### 5.2. Bintang

| Aturan | Nilai / status |
| --- | --- |
| Bintang per surah (maks) | **3** (kartu surah menampilkan 3 bintang) |
| Bintang dari sesi An-Nas L1 sempurna | **+3** |
| Bintang dipakai untuk | Penukaran di toko (§4.12.3) dan target kartu hadiah "Bintang 5" |
| Bintang dibeli | Kantong 300 Bintang Rp15.000 |
| Rumus persis perolehan bintang (misalnya ambang 1/2/3 bintang) | **Belum diketahui dari referensi — keputusan terbuka.** Hanya contoh sempurna = 3 bintang yang terverifikasi. |

### 5.3. Combo & skor

| Aturan | Nilai / status |
| --- | --- |
| Combo | Naik per ketukan benar; reset ke 0 saat ketukan salah; combo maks tetap dicatat untuk statistik layar hasil |
| Combo maks (contoh An-Nas L1 sempurna, 20 kata) | **x20** |
| Skor (contoh An-Nas L1 sempurna, 20 kata, di referensi) | **374 poin, akurasi 100%** |
| Poin ketukan salah | **Tidak berubah** (tidak berkurang, tidak bertambah) |
| Pesan ketukan salah | **"Kata belum tepat"** |
| Bantuan (maks 3x per sesi) | Mengisi kata benar berikutnya, **+10 poin** per pemakaian |
| **Rumus skor per ketukan (keputusan user 2026-12-05 07:06 WIB, D19)** | **10 poin FLAT per kata/frasa benar, tanpa bonus combo.** Tiap ketukan benar selalu +10, tidak peduli combo. An-Nas sempurna (20 kata) = 200 poin di Murojaah, bukan 374 poin seperti di referensi — selisih ini keputusan yang disadari, bukan bug. |
| **Api 🔥 (keputusan user 2026-12-05 07:09 WIB, D20)** | **Total ayat sempurna dalam satu sesi, mulai dari 0, TIDAK pernah di-reset selama sesi.** Satu ayat dihitung sempurna bila diselesaikan tanpa satu pun ketukan salah; ayat dengan kesalahan tidak menambah api dan tidak me-reset api. Tampil di header arena sebagai chip kuning 🔥 xN dan di layar hasil sebagai "Ayat Sempurna". |

### 5.4. Streak (istiqomah)

- Streak tampil di header dan di halaman Peringkat & Statistik dengan kalender 7 hari.
- "Bekukan Istiqomah" (Streak Freeze) tersedia seharga 250 bintang (§4.12.3).
- Aturan persis kapan streak bertambah (misalnya minimal satu sesi per hari) **belum diketahui dari referensi — keputusan terbuka.**

### 5.5. Ekonomi toko — ringkasan

Harga tercantum lengkap di §4.12. Yang belum diketahui: harga isi ulang 5 nyawa, rincian isi "Paket Komplit" Rp79.000, dan provider QRIS (lihat §9). **Model jualan ini DITUNDA dan diganti rencana token unlock donasi (D39).**

---

## 6. Data & aset

### 6.1. Ringkasan data yang sudah jadi

| Data | Jumlah / status |
| --- | --- |
| Surah Juz 30 | **37** (78 An-Naba s.d. 114 An-Nas) |
| Ayat Juz 30 | **564** |
| Kata Juz 30 | **2308** |
| An-Nas | 20 kata; Al-Ikhlas 15 kata (sesuai hitungan yang dikenal) |
| `arti_chunks` | **1824 frasa** (potongan otomatis — perlu review manusia, lihat §6.3) |
| Validator seed (`node scripts/seedquranjuz30.mjs`) | **0 error, 20 peringatan** (terakhir — 20 kata wbw 404, fallback segmen) |
| Audio per kata wbw (Juz 30) | **2288/2308 kata** ber-audio wbw; 20 kata 404 fallback segmen Alafasy |
| Audio per kata wbw (Juz 1–29) | **70685/75121 kata** ber-audio wbw; 4436 kata 404 fallback segmen (1 kata tanpa `audio_url` dari API: 36:52 posisi 7) |
| File JSON per surah | `server/data/quran/30/078-an-naba.json` … `114-an-nas.json` |

### 6.2. Sumber & lisensi

| Data | Sumber | Lisensi / keterangan |
| --- | --- | --- |
| Teks Arab Utsmani | Tanzil Project, tipe `uthmani`; file mentah `server/data/quran/raw/quranuthmani.txt` (6236 baris) | CC BY 3.0, kredit tanzil.net. Diunduh via POST `https://tanzil.net/pub/download/index.php`; endpoint lama `download.php` sudah 404. |
| Kata, arti, audio, segments | Quran.com API v4 legacy (`api.quran.com/api/v4`, gratis, tanpa auth) | Panggilan: `verses/by_chapter/{n}?words=true&word_fields=text_uthmani,translation&translations=33&fields=text_uthmani&audio=7&language=id&per_page=300` |
| Terjemahan per ayat | Quran.com translation ID 33 — Indonesian Islamic Affairs Ministry (Kemenag) | Disimpan di `ayahs[].translation_id`; sumber dicatat per ayat: `translation_source = "quran.com:33 Kemenag"`. |
| Terjemahan per kata | Quran.com `words[].translation.text` (`language=id`) | **Kontekstual per kata di ayat itu** — kadang 2–4 kata Indonesia per kata Arab (contoh: "kelak mereka akan mengetahui"). Disimpan apa adanya, jangan disingkat. |
| Audio per ayat | Mishary Rashid Alafasy (Quran.com reciter 7), 128 kbps | Rekaman **tidak berlisensi terbuka penuh**; kredit ke qari & sumber wajib; jangan dijual terpisah. |
| Font | KFGQPC Uthmanic Script Hafs | Lisensi KFGQPC: distribusi gratis tanpa diubah, tidak boleh dijual/dimodifikasi. Font hanya untuk tampilan, bukan sumber teks. |

**Jangan scrape Artimaedu.** Semua data berasal dari sumber terbuka di atas.

### 6.3. Struktur JSON per surah

Satu file per surah, format (contoh: `114-an-nas.json` — nilai teks Arab di sini diganti placeholder, bukan teks lengkap):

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

Aturan-aturan yang harus dijaga:

- `text_uthmani` per ayat = **gabungan `words[].text_uthmani`** (dipisah spasi). Invarian utama game: papan mushaf harus sama persis dengan chip kata. Teks per-ayat asli Quran.com disimpan terpisah di `text_uthmani_verse`.
- Item `char_type_name = "end"` (angka ayat, `audio_url: null`) **disaring** — bukan kata.
- Tanda waqf menempel pada kata, tidak dipisah.
- `audio_url` per kata diambil **apa adanya dari API** — JANGAN diturunkan dari `position` (nomor file bisa melompat, mis. 19:6 posisi 6 -> `wbw/019_006_007.mp3`). Kata yang file wbw-nya 404 ditandai `wbw_missing: true` dan memakai fallback potongan audio ayat Alafasy (`audio_source` dari `audio_from_ms` s.d. `audio_to_ms`). Verifikasi 404 memakai HEAD via HTTP/2 saat build (lihat `scripts/buildquranjuz30.mjs`).
- `arti_chunks` dipotong **dari terjemahan per ayat (ID 33)**, bukan dari gabungan terjemahan per kata (nuansanya beda). Aturan potong saat ini: buang tanda kutip, kelompokkan maksimal 3 kata, potong lebih awal di `,` `;` `:`. Gabungan kembali chunks == terjemahan ayat di semua 564 ayat (0 kehilangan kata).
- **`arti_chunks` masih perlu review manusia** (1824 frasa, potongan otomatis). Koreksi hasil review jangan diedit langsung di JSON tanpa mekanisme `overrides/` — `buildquranjuz30.mjs` membangun ulang semua file dari API dan akan menimpa edit manual (lihat `server/data/quran/README.md`).
- File mentah Tanzil (`raw/`) jangan pernah diedit; itu pembanding.

#### Perbedaan data yang diketahui (bukan bug Murojaah — jangan "diperbaiki" membabi buta)

1. **80:25 — varian upstream Quran.com.** Kata 1 di data kata tertulis dengan alif polos, sedangkan teks per-ayat tertulis dengan alif ber-hamzah. JSON menyimpan bentuk kata (papan == chip).
2. **Basmalah Tanzil di surah 95 & 97** ditempel dengan syaddah ekstra pada huruf ba. Build script menangani kedua varian.
3. **Tanzil menempelkan basmalah** di depan ayat 1 tiap surah (kecuali surah 1 dan 9). Saat membandingkan, basmalah dibuang dulu — ayat 1 di JSON tidak mengandung basmalah.

### 6.4. Audio

| Aset | Detail |
| --- | --- |
| Audio per ayat | 564 MP3 Alafasy 128 kbps, lokal di `public/audio/alafasy/` (**53 MB** total Juz 30), nama file `SSSAAA.mp3` (contoh `114001.mp3` = surah 114 ayat 1). Tiap ayat mencatat `audio_local_path` (contoh `"/audio/alafasy/114001.mp3"`); `audio_url` CDN tetap ada sebagai fallback. 0 file berukuran 0 byte (terverifikasi). |
| Audio per kata | **File `wbw/` Quran.com per kata** (qari kata-per-kata), lokal di `public/audio/wbw/` (**2288 file Juz 30**, 126.172.301 byte, nama `SSS_AAA_PPP.mp3`), tiap kata mencatat `audio_url` (relatif) + `audio_url_full` (CDN); CDN tetap jadi fallback bila file lokal tidak ada. **20 kata Juz 30 file wbw-nya 404** (ditandai `wbw_missing: true`) — kata itu diputar sebagai potongan audio ayat: putar `words[].audio_source` (= `audio_url` ayat) dari `audio_from_ms` s.d. `audio_to_ms`. Semua 2308 kata punya timing fallback (2308/2308). Juz 1–29: 70685/75121 kata ber-audio wbw, 4436 kata 404 (unduh di PC, lihat `scripts/downloadaudiowbwjuz129.mjs`). |
| `segments` | Quran.com `verse.audio.segments`, format `[index_0_based, position_1_based, from_ms, to_ms]`, mencakup semua kata. Dipakai untuk highlight kata saat audio jalan DAN untuk memotong audio per kata. |
| Pemutaran di aplikasi | Ketuk kata benar → putar file wbw kata itu (lokal `/audio/wbw/...` dulu, fallback CDN `audio_url_full` bila gagal, lalu potongan audio ayat bila keduanya gagal). Potongan: set `currentTime = from_ms/1000`, putar, pause saat mencapai `to_ms/1000` (timer + pengaman `timeupdate` +0,25 dtk). Tombol Qari tetap memutar audio ayat penuh Alafasy. **Pemutaran nyata wajib diuji di browser sebelum final** — di VM file wbw lokal tidak ada, jadi dev memakai fallback CDN. |
| Full Quran | Perkiraan **~1,6 GB** pada 128 kbps (set EveryAyah ~1.644 MiB untuk 6.348 file). **Belum diunduh** — putuskan hosting/CDN dulu (§9). |

### 6.5. Font

| File | Detail |
| --- | --- |
| `public/fonts/UthmanicHafs1Ver18.woff2` | 86 KB (87.760 byte), dari Quran Foundation (resmi Quran.com), Ver18 — font utama yang dipakai aplikasi. |
| `public/fonts/uthmanichafsv22.ttf` | 291 KB (297.688 byte), dari fonts.quran.ws — fallback. |
| Catatan | URL WOFF2 v22 dari fonts.quran.ws **rusak di sumber** (mengembalikan halaman HTML "Page not found", dicek 2026-12-05), sehingga WOFF2 diambil dari Quran Foundation (keluarga font yang sama). |

### 6.6. CDN sendiri

- `public/` disajikan Nuxt apa adanya di root situs, jadi `public/audio/alafasy/114001.mp3` bisa diakses sebagai `/audio/alafasy/114001.mp3`.
- Aset diunduh ulang di tiap lingkungan (dev/CI/server) dengan `node scripts/downloadassetsjuz30.mjs` (idempotent, retry 2x, skip file yang sudah ada dengan ukuran cocok, verifikasi header MP3 dan magic bytes font).
- **MP3 dan font jangan di-commit ke git** (besar + lisensi pihak ketiga). `.gitignore` sudah mengecualikan `public/audio/alafasy/`, `public/audio/wbw/`, dan `public/fonts/`. Yang di-commit: skrip download, JSON data, dan README aset.
- Skrip terkait: `scripts/buildquranjuz30.mjs` (bangun JSON), `scripts/seedquranjuz30.mjs` (validator), `scripts/downloadassetsjuz30.mjs` (unduh aset), `scripts/downloadaudiowbwjuz30.mjs` (unduh audio wbw), `scripts/downloadaudiowbwjuz129.mjs` (unduh audio wbw Juz 1–29, di PC saja), `scripts/addaudiolocalpath.mjs` (tambah `audio_local_path`).

---

## 7. Arsitektur teknis

### 7.1. Stack (terpasang)

| Komponen | Versi |
| --- | --- |
| Nuxt | 4.6.4 |
| Vue | 3.5.44 |
| @nuxt/ui | 4.12.0 |
| Tailwind CSS | 4.3.5 |
| drizzle-orm | 0.45.4 |
| better-sqlite3 | 13.1.1 |
| drizzle-kit | 0.31.11 |
| TypeScript | 6.0.3 |

Catatan instalasi (diperbarui 2026-12-05): package manager **pnpm** — `pnpm install` lalu `pnpm dev`. Sebelumnya npm, diganti karena `npm install` perlu `--legacy-peer-deps` akibat bug arborist npm 10.9.4 (`Cannot read properties of null (reading 'edgesOut')` saat resolusi peer dep Nuxt). pnpm di VM: 10.34.9; lockfile `pnpm-lock.yaml` (disalin dari PC, lalu `pnpm install --frozen-lockfile`).

### 7.2. Struktur repo (scaffold, sudah jadi)

```
app/
  app.vue, app.config.ts     # UApp, lang="id", primary emerald
  assets/css/main.css        # Tailwind v4 + Nuxt UI + @font-face UthmanicHafs lokal
  layouts/default.vue        # Header: logo, bintang/nyawa/streak (placeholder 0), toggle tema
  pages/index.vue            # Hub Juz 30: kartu 37 surah
  pages/juz/30.vue           # Detail surah: daftar ayat + arti per kata
server/
  api/quran/juz/[n].get.ts   # GET /api/quran/juz/{n} — ringkasan surah per juz (D43)
  api/quran/surah/[n].get.ts # GET /api/quran/surah/{78..114} — 1 surah lengkap; 404 di luar Juz 30
  utils/qurandata.ts        # Baca + petakan JSON Juz 30 (dengan cache)
  utils/database.ts          # Koneksi Drizzle + better-sqlite3 WAL (server/data/murojaah.db)
  database/schema.ts         # Tabel surahs, ayahs, words (termasuk audio_local_path + timing per kata)
  data/quran/                # JSON seed (bukan dari DB — lihat §6)
drizzle.config.ts, nuxt.config.ts, package.json
```

Status terverifikasi (2026-12-05 01:33 WIB): dev server `http://localhost:3000/` HTTP 200, Hub menampilkan 37 surah Juz 30, `/api/quran/juz30` mengembalikan 37 surah, `/api/quran/surah/114` lengkap (words + timing + `arti_chunks` + `audio_local_path`), `/api/quran/surah/50` = 404, font dan audio lokal HTTP 200.

### 7.3. Pemetaan rute

| Rute referensi (target, §4) | Status di Murojaah saat ini |
| --- | --- |
| `/hub/` | Belum ada — Hub Juz 30 saat ini di `/` (`app/pages/index.vue`) |
| `/play/arrangeayah/?surah=N&level=...` dan `/play/arrangemeaning/?surah=N&level=...` | Sudah dibuat (fase arena, §10) |
| `/tahfiz/`, `/shop/`, `/cards/`, `/transactions/`, `/profile/`, `/ranking/` | Belum dibuat (fase masing-masing, §10) |
| `/juz/30?surah=N` | Sudah ada sebagai `app/pages/juz/30.vue` (detail surah) |
| `/api/quran/juz/{n}`, `/api/quran/surah/{n}` | Sudah ada dan terverifikasi (endpoint Juz dinamis, D43) |

Keputusan penamaan rute final (apakah mengikuti persis rute referensi atau pola Nuxt Murojaah) diambil saat fase arena; yang wajib sama adalah **fitur dan perilakunya**, bukan harus karakter-per-karakter URL-nya — kecuali user memutuskan lain.

### 7.4. Database

- SQLite + Drizzle, file `server/data/murojaah.db` (WAL).
- Skema awal sudah ada (`server/database/schema.ts`): tabel `surahs`, `ayahs`, `words` mengikuti JSON (§6.3).
- **Belum dibuat:** migrasi dan `server/database/seed.ts` (`pnpm db:seed` mengarah ke file yang belum ada). Import JSON → SQLite adalah langkah berikutnya setelah PRD ini.
- `pnpm build` penuh **belum dijalankan** (baru dev yang terverifikasi).

### 7.5. Prinsip arsitektur

- Satu repo Nuxt; logika game/skor/nyawa/toko hidup di server/API agar bisa dipakai ulang oleh mobile nanti (§3.3).
- Gameplay Juz 30 tidak bergantung internet (data + audio + font lokal); API online hanya dipakai saat seed/build, bukan saat main.

---

## 8. Yang TIDAK ditiru dari referensi (bug — harus benar di Murojaah)

Bug-bug ini diamati langsung saat studi browser referensi 2026-12-05 dan **wajib tidak terjadi** di Murojaah. Setiap bug di bawah ini menjadi kriteria penerimaan (acceptance test) di fasenya.

| # | Bug referensi | Yang harus benar di Murojaah |
| --- | --- | --- |
| B1 | Sesi An-Nas tercatat sebagai **Al-Ikhlas** di riwayat ranking (374 poin, combo 20x), dan total kata tertulis **25 padahal 20**. | Riwayat sesi mencatat **surah yang benar** (id + nama) dan jumlah kata **sesuai data seed** (An-Nas = 20 kata). Test: mainkan An-Nas sampai selesai, cek riwayat menampilkan An-Nas, 20 kata. |
| B2 | Kartu hadiah **Al-Ikhlas dan Al-Falaq ikut terbuka** bersamaan dengan An-Nas (padahal hanya An-Nas yang dimainkan). | Kartu hadiah hanya terbuka saat **syarat kartu itu sendiri** terpenuhi. Test: mainkan hanya An-Nas, kartu Al-Ikhlas dan Al-Falaq tetap terkunci. |
| B3 | Kartu Al-Ikhlas berubah menjadi "Murojaah Ulang" sementara kartu An-Nas **tidak** (tidak konsisten). | Status kartu konsisten: surah yang sudah tuntas menampilkan status yang sama ("Murojaah Ulang" / selesai) untuk semua surah yang tuntas. |
| B4 | Nyawa di header **4/5** sementara hero toko menampilkan **5/5** di saat yang sama. | Nyawa adalah **satu sumber kebenaran** (single source of truth): header, toko, dan arena membaca nilai yang sama di saat yang sama. |
| B5 | Preview bot di beranda menampilkan **Peci Putih** aktif, sementara profil menampilkan **Tanpa** aktif. | Pilihan bot (warna + penutup kepala) konsisten di semua tempat yang menampilkannya (beranda, profil, arena). |

---

## 9. Keputusan yang MASIH TERBUKA

Daftar ini adalah pertanyaan yang harus dijawab user sebelum / selama implementasi. Tidak ada satu pun yang boleh ditebak diam-diam.

| # | Pertanyaan | Konteks / opsi yang diketahui |
| --- | --- | --- |
| O1 | **Auth — bagaimana pemain masuk?** | Apakah perlu akun/login sama sekali, atau progres lokal per perangkat dulu? Kalau ada akun: email, Google, atau tanpa password? Ini menentukan sinkronisasi, nyawa antar-perangkat, dan toko. **Prasyarat sistem token unlock (§11, D44): token terikat ke akun, jadi tanpa auth token tidak bisa dibedakan antar user — token tidak bisa dibangun sebelum O1 diputuskan.** |
| O2 | **Provider QRIS untuk toko** | Pembayaran referensi memakai QRIS sekali bayar. Provider mana (misalnya Midtrans, Xendit, atau lainnya)? Belum ada provider yang dipilih; harga isi ulang 5 nyawa juga belum diketahui (tidak tampil di referensi). **DITUNDA — model jualan diganti rencana token unlock donasi (D39); provider QRIS diputuskan nanti bila masih dibutuhkan.** |
| O3 | **Cara unlock nickname bot** | Nickname bot terkunci di balik "Buka Kunci" di referensi; syarat membukanya belum diketahui (berbayar? bintang? level?). |
| O4 | **Aturan regenerasi nyawa** | Referensi tidak menyatakan apakah nyawa pulih sendiri seiring waktu. Opsi: tidak ada regenerasi (hanya +1 dari sesi/tukar bintang/isi ulang), atau regenerasi berkala — perlu diputuskan. |
| O5 | **Nama / domain / package yang membedakan** | "Murojaah" adalah kata generik yang ramai dipakai. Perlu diputuskan nama domain, nama paket aplikasi (Android/iOS), dan pembeda merek agar tidak tertukar dengan produk lain. (Pengecekan indeks pencarian bukan jaminan merek/paket.) |
| O6 | **Rumus skor & ambang bintang** | **Rumus skor SUDAH diputuskan (D19, 2026-12-05 07:06 WIB): 10 poin flat per kata/frasa benar, tanpa bonus combo.** Ambang 1/2/3 bintang masih belum diketahui — perlu diputuskan. Hanya contoh total akhir referensi yang terverifikasi (An-Nas L1 sempurna = 374 poin, combo x20, +3 bintang). |
| O7 | **Aturan streak** | Kapan streak bertambah (minimal satu sesi per hari? surah tuntas?) belum diketahui dari referensi. |
| O8 | **Rincian "Paket Komplit" Rp79.000** | Isi gabungan paket ini tidak diketahui dari referensi. **DITUNDA (D39) — model jualan diganti rencana token unlock donasi.** |
| O9 | **Model tartil Uji Hafalan** | Model suara apa, seberapa besar unduhannya, dan bagaimana penilaiannya — belum diketahui dari referensi (perekaman tidak teruji). Perlu riset/pemilihan model sebelum fase Uji Hafalan. |
| O10 | **Hosting / CDN untuk Juz 1–29** | Full Quran ~1,6 GB audio. Opsi belum dipilih: object storage (misalnya R2/S3 + CDN), file statis di VPS yang sama dengan Nuxt, atau tetap memakai CDN Quran.com sebagai fallback permanen. Putuskan sebelum mengunduh Juz 1–29. |
| O11 | **Nama default bot** | Referensi menamai bot "Jaki" di video. Nama default bot Murojaah belum diputuskan. |
| O12 | **Syarat persis kartu hadiah** | Kondisi tepi tiap kartu (misalnya "Hafalan Tanpa Salah": satu sesi tanpa salah di surah mana pun?) belum diketahui dari referensi. |
| O13 | **Perilaku tombol yang belum teruji di referensi** | "Simpan Pengaturan", "Sinkron Sekarang", "Kelola Unduhan Offline", "Tandai Selesai" (Iqro'), "Simpan Pengingat", FAQ 3–6, halaman Privacy/Terms/WhatsApp, dan perilaku saat belum login — semuanya belum teruji karena tidak ditekan / tidak bisa diuji saat studi. Perilakunya perlu diputuskan saat implementasi, bukan diasumsikan sama dengan referensi. |
| O14 | **Pencabutan token** | Apakah token bisa dicabut/dinonaktifkan setelah diberikan? Kolom `is_active` sudah disiapkan di rancangan (§11.2) sebagai saklarnya, tapi kebijakannya belum diputuskan. |
| O15 | **Masa berlaku token** | Apakah token punya tanggal kedaluwarsa? |
| O16 | **Token di banyak perangkat** | Apakah satu token (yang terikat satu akun) berlaku di semua perangkat milik user yang sama, atau per perangkat? Mengikuti desain auth/sinkronisasi O1. |

---

## 10. Roadmap v0.1

### Fase 0 — Data ✓ SELESAI

- Seed Juz 30 (37 surah, 564 ayat, 2308 kata), validator 0 error.
- Revisi audio per kata jadi Alafasy saja (potongan via segments).
- Aset lokal: 564 MP3 + font KFGQPC.
- **Kriteria selesai:** validator `node scripts/seedquranjuz30.mjs` exit 0; 0 string `wbw` di JSON; 564 file audio lokal, 0 file kosong. ✓ Terpenuhi 2026-12-05.

### Fase 1 — Scaffold ✓ SELESAI

- Nuxt 4 + Vue 3 + Nuxt UI v4 + Tailwind v4, Hub Juz 30, detail surah, API Quran, skema Drizzle.
- **Kriteria selesai:** dev server HTTP 200; Hub menampilkan 37 surah; `/api/quran/juz30` dan `/api/quran/surah/114` benar; font + audio lokal HTTP 200. ✓ Terpenuhi 2026-12-05 01:33 WIB.
- Sisa dari fase ini: `pnpm build` penuh (belum dijalankan).

### Fase 2 — Import seed ke SQLite ✓ SELESAI sebagian (2026-12-09)

> Seed 114 surah ke `surahs`/`ayahs`/`words` lewat `pnpm db:reset` (satu migrasi awal). API Quran masih membaca JSON karena tabel belum menyimpan tajwid dan `arti_chunks`; memindahkannya ke DB menunggu kolom tambahan.

- Buat `server/database/seed.ts`; import 37 JSON ke tabel `surahs` / `ayahs` / `words`; migrasi via `drizzle-kit push`.
- **Kriteria selesai:** isi DB sama dengan JSON (37/564/2308); API membaca dari DB (bukan JSON langsung) dan hasilnya identik.

### Fase 3 — Arena playable (Susun Ayat & Susun Arti)

- Arena `/play/` dengan mode Susun Ayat / Susun Arti, level 1–3, combo, skor, nyawa, bantuan 3x, pesan "Kata belum tepat", audio per kata (potongan Alafasy) + highlight kata via `segments`.
- **Kriteria selesai:** satu sesi An-Nas L1 sempurna menghasilkan 3 bintang dan tercatat sebagai An-Nas (bukan Al-Ikhlas — bug B1); ketukan salah mengurangi nyawa 1 dan mereset combo; Bantuan 3x per sesi, +10 poin per pemakaian; pemutaran potongan kata teruji di browser dan terasa pas.

### Fase 4 — Auth & progres (bergantung O1) ✓ progres per perangkat selesai 2026-12-09, auth belum (D73)

- Auth (sesuai keputusan O1), penyimpanan progres: bintang per surah, nyawa, streak + kalender 7 hari, Marka & Progres, riwayat sesi.
- Sistem token unlock (§11) bergantung pada auth ini — token terikat ke akun; implementasi token menyusul setelah aplikasi jadi, bukan bagian v0.1.
- **Kriteria selesai:** nyawa konsisten di semua tempat (bug B4 tidak terjadi); kartu hadiah hanya terbuka saat syaratnya terpenuhi (bug B2); status kartu konsisten (bug B3); bot konsisten di semua tempat (bug B5).

### Fase 5 — Toko & kartu hadiah ✓ penukaran bintang dan kartu selesai 2026-12-09, QRIS belum (D77)

- Toko + penukaran bintang + Riwayat Transaksi; provider QRIS sesuai O2; harga sesuai §4.12.
- Kartu hadiah 6 target (§4.9) dengan syarat sesuai O12.
- **Kriteria selesai:** pembelian paket dan penukaran bintang tercatat di Riwayat Transaksi; harga sama dengan §4.12.

### Fase 6 — Uji Hafalan

- Uji Hafalan suara (model tartil on-device, Tikrar, kecepatan, "Intip 3 Detik", "Juz Amma Bebas Nyawa", +1 nyawa per surah Juz 30 selesai).
- **Kriteria selesai:** bergantung keputusan O9 (pemilihan model); penilaian suara berfungsi untuk minimal satu surah Juz 30.

### Fase 7 — Iqro' & pengingat

- Iqro' 6 jilid / 181 halaman; pengingat 4 waktu (§4.8).
- **Kriteria selesai:** semua halaman Iqro' bisa dibuka dan ditandai selesai; pengingat tersimpan dan aktif di waktu yang dipilih.

### Fase 8 — Distribusi

- `pnpm build` penuh + preview produksi; putuskan hosting/CDN (O10); target unduhan Android / Windows / Linux / macOS (§4.15).
- **Kriteria selesai:** build produksi lolos; aplikasi bisa dibuka dari URL produksi; Juz 30 bisa dimainkan offline penuh (data + audio + font lokal).

---

## 11. Rancangan sistem token unlock (donasi) — DESAIN SAJA, belum diimplementasikan

> Status: dokumen rancangan. TIDAK ADA kode sistem token yang ditulis; implementasi diputuskan setelah aplikasi jadi. Keputusan: D44 (1 user banyak token, akses = union) yang MEREVISI D39. Selama mode pengembangan, flag `DEVELOPMENT_UNLOCK_ALL = true` tetap berlaku dan semua konten terbuka tanpa token (D39).

### 11.1. Prinsip

- Murojaah TIDAK dijual. Akses ke konten terkunci dibuka lewat DONASI — donatur (atau penerima gratis dari pemilik) mendapat TOKEN UNLOCK.
- Token adalah voucher berisi "apa yang dibuka": daftar surah, daftar juz, daftar jilid Iqro', atau `full=true` (semua).
- 1 user bisa punya BANYAK token (D44). Akses efektif user = gabungan (union) semua token AKTIF miliknya.
- Baseline gratis tanpa token (mengikuti §4.12.4): Iqro' 1–6, seluruh Juz 30 (surah 78–114), kedua mode, semua 3 level, Uji Hafalan Juz 30, kartu hadiah, pengingat, sinkronisasi. Token hanya membuka sisanya (Juz 1–29, yaitu surah 1–77).

### 11.2. Model token

Tabel baru `unlock_tokens` (SQLite + Drizzle, `server/database/schema.ts`, dibuat saat implementasi):

| Kolom | Tipe (Drizzle / SQLite) | Isi |
| --- | --- | --- |
| `id` | integer PK | ID internal token |
| `code` | text unique, not null | Kode yang dimasukkan user, format `MRJ-XXXX-XXXX` (lihat bawah) |
| `surah` | text JSON (array) | Nomor surah yang dibuka, mis. `[1, 2, 36]`; `["*"]` = semua 114 surah |
| `juz` | text JSON (array) | Nomor juz yang dibuka, mis. `[30, 20]` |
| `iqro` | text JSON (array) | Nomor jilid Iqro' yang dibuka, mis. `[1, 2, 3]` |
| `full` | integer 0/1 | `1` = unlock semua (114 surah, 30 juz, 6 jilid Iqro') |
| `is_active` | integer 0/1 | `1` = aktif (dihitung); `0` = nonaktif (tidak dihitung — saklar pencabutan, lihat O14) |
| `note` | text | Catatan pemilik, mis. "Donasi Rp50.000, 2026-12-05" atau "Gratis dari pemilik" |
| `created_at` | integer (unix ms) | Waktu token dibuat |

Tabel ikatan `user_unlock_tokens` (banyak-ke-banyak user ↔ token):

| Kolom | Tipe | Isi |
| --- | --- | --- |
| `id` | integer PK | ID ikatan |
| `user_id` | integer, FK ke `users.id` | Pemilik token (prasyarat: tabel `users` dari O1 Auth) |
| `token_id` | integer, FK ke `unlock_tokens.id` | Token yang ditukarkan |
| `redeemed_at` | integer (unix ms) | Waktu penukaran |
| Unik (`user_id`, `token_id`) | — | Satu user tidak bisa menukarkan token yang sama dua kali |

Format kode: `MRJ-XXXX-XXXX` — 8 karakter acak dari alfabet 32 karakter (huruf A–Z tanpa I dan O, angka 2–9; huruf/angka yang mudah tertukar — `I`, `O`, `0`, `1`, `L` — dikeluarkan supaya kode tidak salah baca saat diketik dari chat). 32^8 ≈ 1,1 triliun kombinasi, cukup untuk tidak bertabrakan; kode dibuat server-side dan dicek unik saat pembuatan (kolom `code` unique). Contoh: `MRJ-7K2Q-9X4P`.

Keputusan penyimpanan — kolom JSON, BUKAN tabel relasi: `surah` / `juz` / `iqro` disimpan sebagai kolom JSON (Drizzle `text` mode `json`), bukan tabel relasi per unsur. Alasan: (1) isi unlock itu kecil (maksimal 114 / 30 / 6 angka) dan selalu dibaca utuh saat akses dicek; (2) satu token adalah satu snapshot pemberian yang diterbitkan sekaligus — tidak ada operasi yang menyentuh satu unsur saja; (3) tabel relasi akan menambah join di setiap pengecekan akses tanpa manfaat — tidak ada query yang menyaring berdasarkan satu unsur ("token mana saja yang membuka juz 20" adalah pertanyaan admin yang jarang, bisa dijawab di kode aplikasi); (4) SQLite tidak punya tipe array native, jadi JSON text adalah representasi yang jujur; pola ini idiomatis di Drizzle. Ikatan user↔token TETAP memakai tabel relasi (`user_unlock_tokens`) karena itu relasi banyak-ke-banyak yang memang perlu dicari per user dan per token.

### 11.3. Aturan akses efektif (D44)

- Akses efektif = gabungan (union) semua token AKTIF (`is_active = 1`) milik user. Token nonaktif tidak dihitung.
- `full=true` di SATU token saja → semua terbuka (114 surah, 30 juz, 6 jilid Iqro').
- `surah=["*"]` di satu token → semua 114 surah terbuka (juz dan iqro tetap mengikuti array masing-masing).
- Satuan unlock = surah. Juz yang dibuka berarti semua surah yang DIMULAI di juz itu (field `juz` tiap surah, D37). Surah yang merentang beberapa juz diatur oleh juz awalnya saja — mis. surah 2 (juz 1–3) dibuka oleh juz 1. Konsekuensi: juz 2 dan 5 tidak membuka surah apa pun sendiri (tidak ada surah yang dimulai di sana, D37/D43).
- Himpunan efektif dihitung server-side: surah efektif = gabungan (surah eksplisit semua token, surah yang dimulai di juz gabungan, semua bila ada `full` atau `["*"]`); juz efektif dan iqro efektif = gabungan array masing-masing. Baseline gratis (§11.1) selalu ditambahkan: Juz 30 + Iqro' 1–6 terbuka tanpa token.

Contoh 1 — skenario user (donasi bertahap), dihitung langkah demi langkah:

- Token A (donasi Rp50.000): `full=false`, `surah=[]`, `juz=[1, 2, 3, ..., 20]` (20 juz — daftar 20 juz pastinya ditentukan pemilik saat menerbitkan, ini ilustrasi, bukan angka final), `iqro=[]`.
- Langkah 1 — setelah Token A saja: juz terbuka = 1–20; surah terbuka = surah yang dimulai di juz 1–20, yaitu surah 1–29 (29 surah — dihitung dari data: juz 1 → 1, 2; juz 3 → 3; juz 4 → 4; juz 6 → 5; juz 7 → 6; juz 8 → 7; juz 9 → 8; juz 10 → 9; juz 11 → 10, 11; juz 12 → 12; juz 13 → 13, 14; juz 14 → 15, 16; juz 15 → 17, 18; juz 16 → 19, 20; juz 17 → 21, 22; juz 18 → 23, 24, 25; juz 19 → 26, 27; juz 20 → 28, 29). Juz 2 dan 5 dalam daftar tidak menambah surah — tidak ada surah yang dimulai di sana. Iqro' 1–6 sudah terbuka lewat baseline gratis, jadi Token A tidak perlu membukanya.
- Langkah 2 — user donasi lagi, Token B: `full=true`.
- Langkah 3 — gabungan: `full=true` dari Token B mendominasi → semua terbuka (114 surah, 30 juz, 6 jilid Iqro'). Token A tetap tersimpan dan tetap dihitung, hanya saja tidak lagi menambah apa pun.

Contoh 2 — tiga token kecil:

- Token A: `juz=[30]`; Token B: `juz=[20]`; Token C: `iqro=[1, 2]`; semuanya `full=false`, `surah=[]`.
- Gabungan juz = {20, 30}; gabungan iqro = {1, 2}; gabungan surah eksplisit = {} (kosong).
- Surah terbuka dari juz: juz 20 → surah 28, 29; juz 30 → surah 78–114 (37 surah). Total 2 + 37 = 39 surah terbuka (28, 29, 78–114). Surah 1–27 dan 30–77 tetap terkunci.
- Iqro' jilid 1–2 dari Token C sudah terbuka lewat baseline gratis (§4.12.4: Iqro' 1–6 gratis), jadi Token C tidak menambah apa pun di atas baseline — kolom `iqro` tetap disimpan dalam model token karena diminta user dalam rancangan ini, dan berlaku bila nanti ada konten Iqro' yang tidak gratis atau bila baseline diubah.

### 11.4. Alur penerbitan (oleh pemilik)

1. Donasi masuk (atau pemberian gratis diputuskan pemilik).
2. Pemilik membuat token dengan isi unlock yang ditentukan (daftar juz/surah/iqro, atau `full=true`) + catatan donasi (`note`).
3. Pemilik memberikan kode token ke user DI LUAR aplikasi (misal chat — asumsi; tidak ada pengiriman kode di dalam aplikasi pada rancangan ini).
4. Pembuatan token dilakukan pemilik; perkakasnya (halaman admin atau insert langsung ke DB) BELUM diputuskan — dicatat sebagai pekerjaan implementasi, bukan bagian rancangan ini.

### 11.5. Alur penukaran (oleh user)

1. User membuka Profil → kolom "Masukkan Token" → memasukkan kode (mis. `MRJ-7K2Q-9X4P`) → kirim.
2. Aplikasi memvalidasi kode ke server: kode ada? aktif? belum terikat ke user lain?
3. Bila valid: token terikat ke akun user (baris baru di `user_unlock_tokens`), unlock langsung berlaku — Hub, daftar juz, dan arena langsung menampilkan konten yang baru terbuka tanpa perlu login ulang.
4. Bila kode salah (tidak ditemukan): pesan "Kode token tidak ditemukan" — tidak ada yang berubah.
5. Bila kode sudah terikat ke user LAIN: ditolak — "Token ini sudah dipakai akun lain". Satu token hanya bisa ditebus satu akun (keputusan rancangan ini; bila user ingin token bisa dipakai ramai-ramai, itu revisi rancangan).
6. Bila kode yang sama dimasukkan dua kali oleh user yang SAMA: idempotent — dijawab "Token ini sudah kamu pakai", tidak ada baris ganda (unik `user_id` + `token_id`), tidak ada yang berubah.
7. Bila kode ada tapi nonaktif (`is_active = 0`): ditolak — "Token ini sudah tidak aktif".

### 11.6. Alur pengecekan akses

- Satu sumber kebenaran, server-side: fungsi `getEffectiveUnlock(userId)` (nama usulan saat implementasi) yang membaca semua token aktif user dan mengembalikan himpunan efektif (full, surah, juz, iqro). Klien (Hub/arena) hanya MENAMPILKAN hasil — bukan sumber kebenaran.
- Tempat pengecekan: Hub daftar surah (`isSurahFree` diganti dari `DEVELOPMENT_UNLOCK_ALL || surah gratis` menjadi `DEVELOPMENT_UNLOCK_ALL || surahEfektif.has(nomorSurah)`), daftar juz (`JuzCardGrid`, `juz/index.vue`), arena (saat sesi dimulai, endpoint server memverifikasi surah boleh dimainkan — jangan hanya percaya tampilan Hub), Iqro' (jilid terbuka bila baseline gratis atau `iqroEfektif` memuatnya).
- Selama development, flag `DEVELOPMENT_UNLOCK_ALL = true` tetap berlaku dan MENGALAHKAN token: semua terbuka tanpa token. Token hanya berlaku bila flag mati (saat aplikasi jadi dan flag dimatikan).
- Aturan kunci saat ini tidak dihapus dulu — diganti pada implementasi token, bukan sekarang.

### 11.7. Prasyarat (dicatat jujur)

- Sistem ini BUTUH akun pengguna (O1 Auth — BELUM diputuskan). Token terikat ke akun (`user_unlock_tokens.user_id`); tanpa auth, token tidak bisa dibedakan antar user dan penukaran tidak bisa diikat ke siapa pun. Ini prasyarat, bukan sesuatu yang sudah diputuskan — implementasi token tidak bisa dimulai sebelum O1 dijawab.
- Butuh juga tabel `users` (dari O1) dan penyimpanan progres per akun.

### 11.8. Yang BELUM diputuskan (pertanyaan terbuka)

- O14 — Pencabutan token: apakah token bisa dicabut/dinonaktifkan setelah diberikan? (Kolom `is_active` sudah disiapkan sebagai saklarnya, tapi kebijakannya belum diputuskan.)
- O15 — Masa berlaku: apakah token punya tanggal kedaluwarsa?
- O16 — Banyak perangkat: apakah satu token (yang terikat satu akun) berlaku di semua perangkat milik user yang sama, atau per perangkat? (Mengikuti desain auth/sinkronisasi O1.)
- Perkakas penerbitan token oleh pemilik (halaman admin vs insert DB langsung).
- Apakah satu token boleh ditebus lebih dari satu akun (saat ini rancangan: tidak — satu token satu akun).

---

## Lampiran — sumber dokumen ini

- Studi browser referensi (Artimaedu Qur'an Play), 2026-12-05 00:37–00:44 WIB — inventaris lengkap §4, §5, §8.
- `server/data/quran/README.md` — data & validasi Juz 30 (§6).
- `public/README.md` — aset lokal / CDN sendiri (§6.4–6.6).
- `README.md` (root proyek) — arsitektur & cara menjalankan (§7).
- `~/MEMORY.md` — keputusan D1–D16 (§2).

> Catatan: dokumen ini adalah spesifikasi v0.1. Jika referensi berubah atau ada keputusan baru dari user, ubah PRD ini dulu (naikkan versi) sebelum mengubah kode.
