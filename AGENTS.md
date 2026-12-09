# AGENTS.md

# Standar Coding & Panduan Teknis Project Murojaah

Project ini adalah **Murojaah** — aplikasi belajar menghafal Al-Quran Juz 30
dengan cara bermain (susun ayat, susun arti, kumpulkan bintang dan nyawa),
untuk anak Gen Alpha, didampingi orang tua.

Dokumen ini diadaptasi dari `AGENTS.md` KoperTrack (PC
`D:\Projects\Php\KoperTrack\AGENTS.md`, 1495 baris). Pola penulisan kodenya
diambil utuh — larangan singkatan, komentar Inggris Word Case, komponen Vue
nama lengkap, Nuxt UI wajib — lalu diterjemahkan dari stack Laravel +
Inertia + Flutter ke stack Murojaah: **Nuxt 4 fullstack (Vue 3 +
TypeScript), Tailwind v4, Nuxt UI v4, SQLite via Drizzle ORM +
better-sqlite3**.

Yang dibuang dari KoperTrack karena tidak ada padanannya di Murojaah:
arsitektur modular `nwidart/laravel-modules`, multi-tenancy Spatie
(Landlord vs Tenant DB), Laravel Orion, Laravel Sanctum, Flutter, Firebase
Cloud Messaging, Spatie Media Library, dan seluruh domain koper/travel
(Trip, Traveler, LuggageTrack, Tour Leader, hotel move, katalog tahap).
Jangan menambah fitur atau istilah domain itu ke proyek ini.

Ikuti arsitektur, konvensi, dan dependency yang sudah ada di project.
Jangan mengasumsikan library, file, atau arsitektur yang tidak
benar-benar ada di project.

### Tech Stack Utama:

* **Framework:** Nuxt 4 Fullstack (Target runtime produksi Node.js,
  TypeScript strict)
* **Frontend:** Vue 3 Composition API + Nuxt UI v4 + Tailwind CSS v4
  (`app/` sebagai `srcDir`)
* **Backend:** Nitro server routes (`server/api/`)
* **Database:** SQLite via Drizzle ORM + better-sqlite3, mode WAL
  (Primary Key integer; pindah ke PostgreSQL nanti hanya ganti driver)
* **Data Quran:** JSON per surah di `server/data/quran/01/` sampai `30/`
  (satu folder per juz), dibaca langsung oleh server dari file, tidak disalin ke SQLite
* **Audio:** Mishary Rashid Alafasy saja, MP3 lokal + fallback CDN
* **Font Arab:** KFGQPC Uthmanic Script Hafs, disimpan lokal di
  `public/fonts/`

---

# Dokumen Acuan

Setiap pengembangan fitur dan integrasi database **WAJIB** merujuk pada:

1. **`PRD.md`**: Definisi produk Murojaah v0.1 — inventaris fitur 1:1
   dari referensi, aturan game dan ekonomi (nyawa, bintang, combo,
   skor, bantuan, toko), data dan aset, serta keputusan terbuka
   (O1–O13). Ini adalah sumber kebenaran domain.
2. **`DESIGN.md`** (belum dibuat): Sistem desain Murojaah, mengikuti
   pola DESIGN.md KoperTrack (Nuxt UI v4, Multi-View, DraggableModal,
   warna semantik, larangan desain generik). Sampai DESIGN.md ditulis,
   aturan desain di dokumen ini (§14 dan §15) yang berlaku.
3. **`server/data/quran/README.md` dan `public/README.md`**: Sumber,
   lisensi, dan struktur data Quran dan aset (teks, terjemahan, audio,
   font). Jangan mengubah isinya tanpa instruksi.

Jika PRD.md dan contoh lama bertentangan, PRD.md yang menang untuk
domain Murojaah, dan AGENTS.md ini yang menang untuk aturan coding.

---

# 1. Prinsip Utama

Prioritas dalam menulis kode:

1. Kebenaran kode (terutama kebenaran data Quran dan skor game)
2. Keamanan (validasi dan otorisasi di server, bukan hanya di UI)
3. Arsitektur Nuxt fullstack yang sudah ada
4. Konvensi framework (Nuxt, Vue, Drizzle)
5. Type safety
6. Keterbacaan
7. Kemudahan pemeliharaan
8. Performa (game harus responsif, tanpa timer yang menekan anak)
9. Keringkasan kode

Kode harus:

```text
jelas
ringkas
eksplisit
type-safe
mudah dipelihara
```

Utamakan kode yang ringkas tanpa mengorbankan keterbacaan.
Jangan membuat kode menjadi panjang hanya karena ingin terlihat
lebih eksplisit.

---

# 2. Aturan Penamaan

## 2.1 DILARANG Menggunakan Singkatan

Nama berikut TIDAK BOLEH disingkat:

* fungsi
* method
* variable
* parameter
* constant
* class
* property
* interface
* type
* composable
* component
* kolom database (DILARANG menyematkan singkatan satuan seperti
  `_gb`, `_mb`, `_sec`; gunakan nama bersih dan sertakan satuan
  pada komentar kolom)

Gunakan nama lengkap dan jelas.

### Jangan:

```ts
const usr = currentUser;
const usrId = user.user_id;
const cfg = configuration;
const req = request;
const res = response;
const msg = message;
const btn = button;
const idx = index;
const num = number;
const str = string;
const arr = array;
const obj = object;
const db = database;
const auth = authentication;
const perm = permission;
const repo = repository;
const svc = service;
const util = utility;
const srh = surah;
const ayt = ayah;
const wrd = word;
```

### Gunakan:

```ts
const user = currentUser;
const userId = user.user_id;
const configuration = configuration;
const request = request;
const response = response;
const message = message;
const button = button;
const index = index;
const number = number;
const string = string;
const array = array;
const object = object;
const database = database;
const authentication = authentication;
const permission = permission;
const repository = repository;
const service = service;
const utility = utility;
const surah = surah;
const ayah = ayah;
const word = word;
```

Aturan ini berlaku meskipun nama yang disingkat sudah umum digunakan.
Di kode, surah ditulis `surah`, bukan `srh`. Ayat ditulis `ayah`,
bukan `ayt`. Kata ditulis `word`, bukan `wrd`. Nyawa ditulis
`lives`, bukan `lv`. Bintang ditulis `stars`, bukan `str`.

### 2.2 Pengecualian Singkatan Teknis Baku

Singkatan teknis standar industri internasional diperbolehkan karena
merupakan istilah resmi:

* `HTTP`, `HTTPS`, `URL`, `URI`, `JSON`, `JWT`, `SQL`, `API`, `ID`,
  `UUID`, `IP`, `TCP`, `UI`, `MP3`, `WAL`, `CDN`, `TTS`.

Pengecualian tersebut tidak boleh dijadikan alasan untuk membuat
singkatan baru.

### 2.3 Pengecualian Yang Sudah Ada Di Skema

Kolom `audio_from_ms` dan `audio_to_ms` di tabel `words` memakai
sufiks `_ms` karena itu bagian dari kontrak `segments` Quran.com
(timing audio per kata dalam milidetik). Kedua kolom ini sudah ada
di `server/database/schema.ts` dan **DILARANG** diganti namanya.
Untuk kolom baru, ikuti §2.1: nama bersih, satuan ditulis di
komentar kolom, bukan di nama kolom.

---

# 3. Nama Fungsi

Nama fungsi harus menggunakan kata yang lengkap dan menjelaskan
tujuannya.

### Jangan:

```ts
getUsr();
setPerm();
saveCfg();
delUsr();
updData();
getSurah();
```

### Gunakan:

```ts
getUser();
setPermission();
saveConfiguration();
deleteUser();
updateData();
getSurahDetail();
```

Jangan menggunakan nama fungsi ambigu:

```ts
doSomething();
handleData();
process();
run();
execute();
```

Gunakan nama yang spesifik:

```ts
createUser();
updateUserPermission();
deleteUserSession();
calculateTotalScore();
createGameSessionWithDetails();
sendStreakReminderNotification();
```

---

# 4. Nama Variable

Nama variable harus lengkap dan mudah dipahami.

### Jangan:

```ts
const usr = currentUser;
const usrId = user.user_id;
const perm = permission;
const cfg = configuration;
const msg = message;
const req = request;
const res = response;
```

### Gunakan:

```ts
const user = currentUser;
const userId = user.user_id;
const permission = permission;
const configuration = configuration;
const message = message;
const request = request;
const response = response;
```

Jangan menggunakan variable satu huruf jika masih bisa menggunakan
nama yang jelas:

### Jangan:

```ts
surahList.forEach((s) => {
    /* ... */
});
```

Jangan juga memakai nama generik yang ambigu seperti `data`,
`item`, `val`, atau `temp` bila nama yang deskriptif tersedia
(misal `surahItem` untuk satu surah dari daftar surah).

### Gunakan:

```ts
surahList.forEach((surahSummary) => {
    /* ... */
});
```

---

# 5. Callback dan Closure

Aturan nama lengkap juga berlaku untuk callback:

### Jangan:

```ts
words.map((wordItem) => wordItem.textUthmani);

words.filter((wordItem) => wordItem.isCorrect);

words.sort((firstItem, secondItem) => firstItem.position - secondItem.position);
```

### Gunakan:

```ts
words.map((word) => word.textUthmani);

words.filter((word) => word.isCorrect);

words.sort((firstWord, secondWord) => firstWord.position - secondWord.position);
```

Untuk index, gunakan `index` bukan `i`.

## 5.1 Penyederhanaan Callback & Direct Function Reference (Point-Free / Ringkas & Eksplisit)

DILARANG membuat wrapper arrow function atau closure anonim yang
bertele-tele jika suatu fungsi dapat dipanggil langsung melalui
referensi fungsinya (*direct function reference*).

### 1. Watchers di Vue (`watch`)

**Jangan:**

```ts
watch(isDark, () => {
    refreshCaptcha();
});
watch(isDark, () => refreshCaptcha); /* SALAH: tidak mengeksekusi fungsi */
```

**Gunakan:**

```ts
watch(isDark, refreshCaptcha);
```

### 2. Event Listener di Template Vue (`@click`, `@submit`, `@change`)

**Jangan:**

```html
<UButton @click="() => refreshCaptcha()">
<UButton @click="(event) => toggleThemePainted(event)">
<UForm @submit="() => submit()">
```

**Gunakan:**

```html
<UButton @click="refreshCaptcha">
<UButton @click="toggleThemePainted">
<UForm @submit="submit">
```

*(Gunakan arrow function inline hanya jika perlu mengoper argumen
kustom khusus, misal `@click="removeWord(word.position)"`.)*

### 3. Async & Promises (`.then`, `.catch`, `.finally`)

**Jangan:**

```ts
fetchData()
    .then(() => { reloadTable(); })
    .catch((error) => { handleError(error); })
    .finally(() => { stopLoading(); });
```

**Gunakan:**

```ts
fetchData()
    .then(reloadTable)
    .catch(handleError)
    .finally(stopLoading);
```

### 4. Timers (`setTimeout`, `setInterval`)

**Jangan:**

```ts
setTimeout(() => {
    refreshCaptcha();
}, 500);
```

**Gunakan:**

```ts
setTimeout(refreshCaptcha, 500);
```

### 5. Array Filtering & Mapping Sederhana

**Jangan:**

```ts
items.filter((item) => Boolean(item));
values.map((value) => Number(value));
```

**Gunakan:**

```ts
items.filter(Boolean);
values.map(Number);
```

---

# 6. Nama Constant

Constant juga tidak boleh menggunakan singkatan:

### Jangan:

```ts
const MAX_USR = 100;
const DEFAULT_PG = 1;
const MAX_REQ = 10;
```

### Gunakan:

```ts
const MAXIMUM_USERS = 100;
const DEFAULT_PAGE = 1;
const MAXIMUM_REQUESTS = 10;
```

Constant game Murojaah (nyawa awal, bantuan per sesi, dan
sejenisnya) wajib didefinisikan sebagai constant bernama lengkap
di satu tempat, bukan angka mentah yang tersebar di banyak file.
Angka itu sendiri mengikuti PRD.md §5; jangan mengubah nilainya
tanpa keputusan yang dicatat di PRD.md.

---

# 7. Utamakan Kode Ringkas & Standar TypeScript Modern

Kode harus ringkas jika logikanya tetap jelas. Manfaatkan fitur
modern TypeScript dan JavaScript yang stabil:

1. **Nullish coalescing (`??`) dan optional chaining (`?.`)**
   untuk akses dan fallback nilai (lihat §12).
2. **Array methods modern:** Gunakan `Array.prototype.find()`,
   `findIndex()`, `some()`, `every()`, `at()`, dan
   `Object.hasOwn()` untuk memangkas loop `for` imperatif saat
   mencari atau memvalidasi array.
3. **Destructuring dan object shorthand** untuk DTO dan response
   API, tanpa mengorbankan nama yang lengkap.
4. **DILARANG Menggunakan Sintaks Belum Rilis:** Jangan gunakan
   sintaks eksperimental atau draft yang belum masuk rilis stabil
   TypeScript dan Node.js yang dipakai project ini.

```ts
const activeSurah = surahList.find((surahSummary) => surahSummary.surah === selectedSurahNumber);
```

Jangan mengubah logika sederhana menjadi blok `if/elseif` atau
`foreach` manual yang panjang bertele-tele.

---

# 8. Jangan Terlalu Verbose

### Jangan:

```ts
let isUserActive = false;

if (user.isActive === true) {
    isUserActive = true;
}
```

### Gunakan:

```ts
const isUserActive = user.isActive;
```

---

# 9. Early Return

Kurangi nesting menggunakan early return:

### Jangan:

```ts
if (user !== null) {
    if (user.isActive) {
        return user;
    }
}
```

### Gunakan:

```ts
if (user === null || !user.isActive) {
    return null;
}

return user;
```

---

# 10. TypeScript Strict Typing

Project ini memakai TypeScript strict (`tsconfig.json`).

* Wajib menggunakan type declaration eksplisit pada parameter
  dan return value fungsi, terutama di `server/` dan di
  composable.
* Dilarang memakai `any` tanpa alasan teknis yang dicatat di
  komentar. Bila data luar (JSON seed, response API) belum
  bertipe, definisikan `interface` di file yang sama atau di
  `server/utils/` — lihat contoh `SurahSummary`, `SurahWord`,
  `SurahAyah`, `SurahDetail` di `server/utils/qurandata.ts`.
* Dilarang memakai `// @ts-ignore` untuk menutupi kesalahan
  tipe. Perbaiki tipenya.

---

# 11. String

Gunakan single quote untuk string literal biasa:

```ts
const message = 'User berhasil dibuat';
```

Gunakan double quote hanya bila memang membutuhkan interpolasi,
atau gunakan template literal backtick:

```ts
const message = `Surah ${surahDetail.nameLatin} berhasil dimuat`;
```

---

# 12. Aturan Komentar Kode (Code Comments Rule)

1. **Bahasa:** Wajib menggunakan **Bahasa Inggris (*English*)**.
2. **Format Sintaks:** Wajib menggunakan sintaks block comment
   `/* ... */` (C-style) pada TypeScript, JavaScript, dan tag
   `<script>` Vue, atau `<!-- ... -->` pada tag `<template>` Vue.
3. **DILARANG Menggunakan `//`:** Tidak boleh menggunakan komentar
   single-line `//` untuk penjelasan logika bisnis atau alur kode,
   pada TypeScript, JavaScript, Vue, CSS, maupun SQL.
4. **Komentar Penjelasan/Deskripsi:** Komentar yang hanya berisi
   deskripsi atau penjelasan singkat **WAJIB ditulis dalam SATU
   BARIS saja** (`/* Description here */`). **DILARANG** dipecah
   berbaris-baris jika hanya berupa teks penjelasan tanpa tag
   docblock formal.
5. **Komentar di Dalam Body / Inline:** Wajib satu baris penuh
   `/* ... */` dan DILARANG menggunakan penomoran berurutan
   (DILARANG: `/* 1. */`, `/* 2. */`).
6. **Isi Komentar:** Komentar harus menjelaskan alasan
   (*why/intent*), bukan mengulang apa yang sudah jelas dari kode
   (*what*).
7. **DILARANG Merujuk PRD di Dalam Komentar:** Jangan menulis
   referensi seperti `PRD Bab 5`, `PRD §5`, `D1`, atau `O6` di
   komentar kode. Komentar menjelaskan kode itu sendiri, bukan
   menunjuk ke dokumen.
8. **Word Case:** Setiap kata utama pada komentar diawali huruf
   kapital (`/* Fetch Active Surah List From Database. */`),
   bukan huruf kecil semua dan bukan huruf kapital semua.

### Contoh yang Benar:

```ts
/* Fetch The Juz 30 Surah List From The Server Endpoint. */
const { data: surahList } = await useFetch<SurahSummary[]>('/api/quran/juz30');
```

### Jangan:

```ts
// update status
const lives = lives - 1; // set lives

/* 1. First step */
/* 2. Second step */

/*
 * Fetch the surah list
 */
const surahList = [];
```

**Pengecualian Tooling:** Directive compiler / linter baris
tunggal diperbolehkan (`// @ts-expect-error ...`,
`// eslint-disable-next-line`).

---

# 13. Aturan Fallback Nilai (Nullish Coalescing vs Logical OR)

Pada kode frontend (Vue, TypeScript, JavaScript) maupun backend
(Nitro):

1. **Ekspresi Fallback Nilai:** WAJIB menggunakan operator
   nullish coalescing `??` untuk nilai default/fallback (bukan
   logical OR `||`). Hal ini penting agar nilai falsy yang sah
   (seperti string kosong `''`, angka `0`, atau boolean `false`)
   tidak tertimpa secara tidak sengaja oleh nilai fallback default.
2. **Kondisi Boolean / IF Logic:** Logical OR `||` HANYA digunakan
   untuk percabangan boolean (kondisi `if (...)`, `v-if="..."`,
   `v-else-if="..."`, ternary condition
   `condition1 || condition2 ? a : b`, atau pengembalian nilai
   boolean murni).

### Contoh yang Benar:

```ts
/* Fallback values must use nullish coalescing ?? */
const surahName = surahDetail?.nameLatin ?? 'Unknown Surah';
const remainingLives = gameSession.remainingLives ?? 5;
const remainingHints = gameSession.remainingHints ?? 3;
const wordList = currentAyah.words ?? [];
const icon = rewardCard.icon ?? 'i-lucide-star';

/* Logical OR || is only allowed for boolean conditions */
if (selectedMode === 'arrangeayah' || selectedMode === 'arrangemeaning') {
    return isGameActive.value || hasRemainingLives.value;
}
```

### Jangan:

```ts
/* WRONG: using || for fallback expressions */
const surahName = surahDetail?.nameLatin || 'Unknown Surah';
const remainingLives = gameSession.remainingLives || 5;
const wordList = currentAyah.words || [];
```

---

# 14. Arsitektur Nuxt Fullstack

Murojaah adalah satu repo Nuxt fullstack, mengikuti pola
LayarMasjid:

```text
app/
├── app.vue                 # UApp + NuxtLayout + NuxtPage
├── app.config.ts           # Warna UI (primary emerald)
├── assets/css/main.css     # Tailwind v4 + Nuxt UI + font Uthmanic Hafs lokal
├── layouts/default.vue     # Header: logo, bintang/nyawa/streak, toggle tema
├── pages/index.vue         # Hub Juz 30: kartu 37 surah
├── pages/juz/30.vue        # Detail surah: daftar ayat + arti per kata
└── pages/play/arrangeayah.vue + arrangemeaning.vue  # Arena Susun Ayat dan Susun Arti (rute /play/arrangeayah/ dan /play/arrangemeaning/)
server/
├── api/quran/juz30.get.ts      # GET /api/quran/juz30 — ringkasan 37 surah
├── api/quran/surah/[n].get.ts  # GET /api/quran/surah/{78..114} — 1 surah lengkap
├── utils/qurandata.ts         # Baca + petakan JSON Juz 30 ke bentuk API
├── utils/database.ts           # Koneksi Drizzle + better-sqlite3 (WAL)
├── database/schema.ts          # Skema Drizzle (data pemain saja)
└── data/quran/01/ ... 30/      # 114 JSON per surah, satu folder per juz (sumber data, bukan dari DB)
scripts/
├── buildquran.mjs       # Bangun ulang JSON dari Tanzil + Quran.com
├── validatequran.mjs        # Validator JSON
└── downloadassets.mjs   # Unduh audio + font lokal (Juz 30)
public/
├── audio/alafasy/              # MP3 per ayat (diunduh terpisah, tidak di-commit)
└── fonts/                      # Font KFGQPC Uthmanic Hafs (diunduh terpisah)
```

* `app/` adalah `srcDir` Nuxt 4. `server/` tetap di root.
* Jangan menambahkan dependency baru (pnpm) tanpa alasan teknis
  yang jelas dan dicatat.
* Jangan mengasumsikan library, file, atau arsitektur yang tidak
  benar-benar ada di project.
* Seluruh logika game, skor, nyawa, dan toko harus hidup di
  server/API, bukan hanya di frontend web — aplikasi mobile nanti
  memanggil API Nuxt yang sama, tanpa tulis ulang backend.

---

# 15. Standar Database & Drizzle

## 15.1 Aturan Penamaan Kolom dan Tabel

1. **Nama tabel:** snake_case jamak, tanpa prefix modul
   (`surahs`, `ayahs`, `words`). Tabel progres, toko, dan kartu
   hadiah mengikuti pola yang sama saat dibuat, dan namanya
   diputuskan di PRD.md sebelum scaffold.
2. **Primary Key:** `id` bertipe teks berisi UUID versi 7 (default `randomUUIDv7` dari `node:crypto`, urut menurut waktu), keputusan user. `surahs` tetap punya `number` unik sebagai nomor surah (1–114).
3. **Foreign Key:** Berformat `{parent}_id` (`surah_id`,
   `ayah_id`), snake_case.
4. **Nama kolom:** snake_case, nama bersih tanpa prefix nama tabel
   (`text_uthmani`, `translation_id`, `audio_url`,
   `audio_local_path`, `audio_from_ms`, `audio_to_ms`).
   Pengecualian `_ms` yang sudah ada lihat §2.3.
5. **Kolom audit bersama:** Setiap tabel aplikasi wajib punya
   kolom `created_at` dan `updated_at` (dan `deleted_at` bila
   memakai soft delete), didefinisikan di tempat yang sama di
   tiap tabel. Jangan menyebar definisi kolom audit yang berbeda
   di tiap file skema.

## 15.2 Skema via Drizzle Migrations — Satu Migrasi Awal, Clean Tiap Perubahan (Development)

Hanya ada SATU migrasi awal. Tiap ada perubahan tabel atau kolom
di skema, jalankan clean rebuild (stop dev → drop database →
hapus semua file di `server/migrations/` → `drizzle-kit generate`
→ migrate + seed). Dilarang menambah migrasi kedua atau
inkremental selama fase development; dilarang menyisipkan patch
kolom atau blok `ALTER TABLE` mentah ke dalam source code
(seperti di seeder atau server route), dan dilarang memakai file
SQL manual untuk skema. Data Quran tidak di-seed ke database.
Source code aplikasi tetap *clean*, *fresh*, murni, dan bebas
dari kolom warisan (*legacy glue columns*).

**Catatan:** pola satu-migrasi + drop DB ini HANYA untuk
development/demo (DB berisi data seed saja). Untuk production
(data nyata pemain), JANGAN drop database — pakai migrasi
inkremental per perubahan skema.

## 15.3 Data Quran Tidak Masuk Database

* Teks, terjemahan, kata, dan audio Quran dibaca dari JSON di
  `server/data/quran/` oleh `server/utils/qurandata.ts`. Database
  hanya berisi data pemain, jadi tidak ada seeder Quran. Satu-satunya
  seed adalah akun administrator awal di `server/database/seed.ts`
  (`pnpm db:seed`), dengan kata sandi dari environment
  `ADMIN_SEED_PASSWORD`, bukan tertulis di kode.
* Dilarang meletakkan `ALTER TABLE` mentah atau blok try-catch
  skema darurat di dalam server route atau plugin.

## 15.4 Standar Datetime

* **Penyimpanan Database:** Seluruh kolom `datetime` dan
  `timestamp` disimpan dalam **UTC**.
* **Tampilan:** Waktu ditampilkan dalam zona waktu pemain
  (`Asia/Jakarta` sebagai default), bukan string UTC mentah.
  Jangan merender string ISO mentah di UI.

---

# 16. Model Domain Murojaah

Bagian ini adalah sumber modeling untuk coding agent. Jangan
menebak field, tabel, atau relasi di luar bagian ini dan PRD.md.
Bila ada perbedaan, bagian ini dan PRD.md harus diselaraskan dan
dicatat, bukan dipilih diam-diam salah satu.

## 16.1 Quran — Hanya Di JSON, Bukan Tabel Database

Data Quran hidup di JSON per surah (struktur di
`server/data/quran/README.md`) dengan relasi surah 1--N ayat 1--N
kata. Server membacanya lewat `server/utils/qurandata.ts`; tidak ada
tabel `surahs`, `ayahs`, atau `words`. Pencarian ayat nanti dibuat di
memori dari JSON yang sama, atau tabel `ayahs` dengan FTS5 bila perlu.

## 16.2 Game, Progres, Toko, dan Kartu — Sudah Ada Sebagian

Tabel yang sudah ada di `server/database/schema.ts`: `players`, `game_sessions`, `player_cards`, `shop_transactions` (aturannya di PRD.md D73 sampai D77). Uji Hafalan, Iqro', dan QRIS belum punya tabel.

Modul-modul di PRD.md §4 (arena, bot dan profil, ranking dan
statistik, pengingat, kartu hadiah, riwayat transaksi, Uji
Hafalan, toko dan power-up, Iqro', sinkronisasi offline) belum
punya tabel. Tabelnya dibuat mengikuti §15 saat modul itu
dibangun, dan fieldnya diputuskan di PRD.md sebelum scaffold —
jangan menebak field, harga, atau aturan di luar PRD.md.

Aturan domain yang tidak boleh dilanggar saat modul itu dibuat:

1. **Skor, nyawa, dan bintang dihitung di server.** Frontend
   hanya menampilkan hasil. Jangan percaya angka skor, nyawa,
   atau bintang yang dikirim frontend tanpa validasi server.
2. **Total harus bisa direkonsiliasi.** Bintang dan nyawa yang
   ditampilkan di header, di toko, dan di ranking harus berasal
   dari satu sumber yang sama. Bug referensi (nyawa header 4/5
   sementara toko 5/5 di saat yang sama) DILARANG terulang —
   lihat PRD.md §8.
3. **Satu sesi arena, satu transaksi.** Pembuatan sesi arena
   beserta jawaban dan hasilnya harus dibungkus dalam satu
   transaksi database, supaya tidak ada sesi tanpa hasil atau
   hasil tanpa sesi.
4. **Riwayat tidak boleh diubah diam-diam.** Sesi yang sudah
   disimpan tidak boleh diubah tanpa jejak. Koreksi, bila ada,
   dicatat sebagai data baru dengan referensi ke data asal dan
   alasan, bukan edit diam-diam.

---

# 17. API Nitro

1. **Route API:** Seluruh route API memakai prefix `/api/`
   langsung (`/api/quran/juz30`, `/api/quran/surah/114`).
   **DILARANG** menyisipkan segmen versi seperti `/v1/` atau
   `/v2/` ke dalam route maupun pemanggilan endpoint di frontend.
2. **Route handler harus tetap tipis (*lean handler*).**
   Validasi input dan logika bisnis dipisahkan ke util atau
   service di `server/utils/`, bukan ditumpuk di handler.
3. **Validasi di server, bukan hanya di UI.** Seluruh batasan
   otorisasi, hak akses, dan aturan bisnis ditegakkan di sisi
   server. DILARANG hanya mengandalkan pengecekan di
   frontend. Jangan pernah memakai body request tanpa validasi.
4. **Jangan menulis raw query** bila method Drizzle sudah
   memadai. Hindari N+1 query dengan mengambil relasi yang
   dibutuhkan dalam satu query.
5. **Transaksi database:** Jika beberapa operasi database harus
   berhasil atau gagal bersamaan (misal: simpan sesi arena +
   update bintang + update nyawa), gunakan transaksi Drizzle.
   Pembuatan sesi beserta jawaban dan medianya adalah satu
   transaksi.
6. **Response konsisten:** Endpoint daftar mengembalikan
   `data` dan `meta` (`current_page`, `last_page`, `per_page`,
   `total`, `has_more`) bila memakai paginasi; endpoint detail
   mengembalikan satu objek. Jangan mengubah kontrak API publik,
   route, payload request, atau response JSON tanpa instruksi
   yang jelas.
7. **Mobile nanti memanggil API yang sama.** Jangan membuat
   endpoint khusus web yang tidak bisa dipakai mobile. Header
   dan format response yang sama berlaku untuk keduanya.

---

# 18. Standar Bahasa, Response & Tipografi UI

Aturan ini diadaptasi dari KoperTrack §22, dengan satu
penyimpangan yang disengaja dan dicatat di sini: **UI Murojaah
berbahasa Indonesia**, bukan Inggris. Anak pemain berbahasa
Indonesia, terjemahan Quran memakai Kemenag, dan seluruh PRD
ditulis dalam Bahasa Indonesia. Jangan mencampur bahasa secara
diam-diam per halaman — seluruh halaman memakai Bahasa Indonesia,
kecuali istilah Quran dan nama qari yang memang Arab atau nama
orang.

## 18.1 Bahasa UI dan Pesan Backend

* **Seluruh antarmuka (UI):** Label, placeholder, judul modal,
  deskripsi kartu, header tabel, tombol aksi, badge status,
  empty state, dan help text **WAJIB** menggunakan **Bahasa
  Indonesia**.
* **Pesan backend:** Validation error, flash/toast, dan response
  JSON **WAJIB** menggunakan **Bahasa Indonesia** agar konsisten
  dengan UI.
* **Komentar kode tetap Bahasa Inggris** (lihat §12). Bahasa UI
  dan bahasa komentar kode adalah dua hal yang berbeda.

## 18.2 DILARANG Menggunakan Tanda Kurung `()` pada Teks UI

* **Teks UI TIDAK BOLEH mengandung tanda kurung `()`**.
* Gunakan pemisah yang bersih seperti tanda gelombang `~`
  atau kalimat langsung yang mengalir:
  * `Juz 30 (Gratis)` menjadi `Juz 30 ~ Gratis`
  * `Bintang (12)` menjadi `Bintang ~ 12`

## 18.3 DILARANG Menggunakan Tanda Hubung `-` pada Istilah & Frasa UI

* **Teks UI TIDAK BOLEH menggunakan tanda hubung `-` untuk
  kata majemuk atau frasa penghubung**.
* Gunakan spasi terpisah atau istilah bersih:
  * `Susun-Ayat` menjadi `Susun Ayat`
  * `Sign-in` / `Sign-out` menjadi `Masuk` / `Keluar`

## 18.4 Standar Penamaan Header Modal dan Dialog

* **Dialog Pembuatan Data Baru:** Wajib berformat
  `"Buat <Entitas> Baru"` (contoh: `Buat Pengingat Baru`).
* **Dialog Pembaruan Data:** Wajib berformat
  `"Ubah <Entitas>"` (contoh: `Ubah Pengingat`).
* **Dialog Game (Arena):** Judul dialog memakai nama surah dan
  mode, contoh: `An-Nas ~ Susun Ayat Level 1`.

## 18.5 Standar Header Tabel & Stabilitas Ketinggian Header

* **Title Case / Word Case:** Seluruh kolom header tabel
  **WAJIB** menggunakan format **Title Case** (contoh:
  `Nama Surah`, `Jumlah Ayat`, `Tanggal`, `Aksi`).
* Seluruh header tabel wajib memiliki styling ketinggian tetap,
  sehingga ketinggian header tidak berubah saat loading.
* Skeleton header wajib menyamakan ketinggian baris dan padding
  agar transisi loading mulus 1:1.
* **Empty State Konsisten:** Setiap tampilan tabel wajib tetap
  memunculkan header tabel secara utuh saat data kosong, dengan
  slot `#empty` atau centered empty state card.

## 18.6 Standar Control Panel Header (Single-Line Truncation)

Baris pertama pada Control Panel Header (badge dan teks deskripsi
di kiri, serta kotak pencarian di kanan) **WAJIB** dipaksa tetap
sebaris (`whitespace-nowrap truncate min-w-0`).

---

# 19. URL & Routing Standar

## 19.1 Tidak Boleh Menggunakan `-` atau `_`

URL project TIDAK BOLEH menggunakan tanda minus `-` maupun garis
bawah `_`. Gunakan `/` untuk hierarki:

### Jangan:

```text
/surah-list
/surah_detail
/play-susun-ayat
```

### Gunakan:

```text
/juz/30
/play
/shop
```

Rute Murojaah yang sudah ada mengikuti aturan ini:
`/`, `/login`, `/register`, `/juz/30`, `/play`, `/hub`, `/tahfiz`, `/shop`, `/cards`,
`/ranking`, `/transactions`, `/profile`.

## 19.2 Query Parameter Hanya untuk State

Query parameter hanya untuk state halaman dan sesi game
(`?surah=`, `?sub_session=`, `?mode=`, `?level=`,
`?view=`); dilarang memakai query parameter untuk identitas
resource halaman yang sudah ada di path (detail surah memakai
`/juz/30?surah=114` mengikuti pola arena referensi, bukan
`/juz/30/114` — pengecualian ini mengikuti rute referensi
`/play/?surah={n}` yang sudah dikunci di PRD.md).

---

# 20. Vue 3 & Nuxt UI Standar

Untuk frontend (Vue 3 + Nuxt UI v4):

* Wajib menggunakan **Vue Composition API** dengan
  `<script setup lang="ts">`.
* Gunakan komponen Nuxt UI yang tersedia (`<UButton>`,
  `<UTable>`, `<UModal>`, `<UForm>`, `<UBadge>`, `<UAlert>`,
  `<USkeleton>`, `<UTooltip>`, dll) daripada membuat elemen
  HTML mentah.
* **DILARANG Menggunakan Atribut HTML Mentah `title="..."`:**
  Untuk seluruh petunjuk hover / hint pada icon button, badge,
  dan kontrol UI, **WAJIB** membungkus elemen dengan komponen
  `<UTooltip text="...">` dari Nuxt UI v4 agar tampilan
  tooltip seragam, responsif instan tanpa delay browser/OS,
  dan konsisten dengan tema.
* **Always wrap in `<UApp>`:** Seluruh root aplikasi dibungkus
  dalam `<UApp>` untuk toaster, modal programmatic, dan context
  provider.
* **Wajib Semantic Colors:** Gunakan class semantik
  (`text-highlighted`, `text-muted`, `bg-elevated`,
  `border-muted`), jangan gunakan Tailwind palette mentah
  seperti `text-gray-500`.
* **Format Icon:** Gunakan format `i-lucide-{name}` (contoh:
  `i-lucide-star`, `i-lucide-heart`, `i-lucide-book-open`).
* **Standar Ukuran Tombol Aksi (`<UButton size="md">`):**
  Seluruh tombol aksi utama pada toolbar dan halaman
  **wajib menggunakan `size="md"`**. Dilarang menggunakan
  tombol aksi berukuran kerdil `size="sm"` atau `size="xs"`
  untuk aksi utama. Tombol icon-only di header (misal toggle
  tema) adalah pengecualian.
* **Label Tombol Submit Modal:** Gunakan `Buat` untuk tombol
  submit pada modal pembuatan data baru dan `Simpan` untuk
  modal pembaruan data (hindari variasi seperti `Simpan
  Perubahan`, `Buat Pengingat Baru`, dll.).
* **Modal Aksi:** Modal create/update memakai `DraggableModal`
  (komponen bersama, dibuat saat pertama dibutuhkan),
  bukan `UModal` mentah. Dialog hapus dan konfirmasi tetap
  memakai `UModal`.
* **DILARANG Menampilkan Teks Error Validasi di Bawah Input:**
  Teks error di bawah elemen input menyebabkan form layout
  shift. Error validasi ditampilkan lewat tooltip pada field
  (mengikuti pola `UFormField` + `UTooltip` KoperTrack),
  dengan input mendapat warna error dan ring merah.
* **Pola `<USwitch>` pada Form:** Seluruh switch form
  (seperti `is_active` dengan label `Status Aktif`) dibungkus
  field dengan container `h-8 px-2.5 rounded-md bg-default
  ring ring-inset ring-accented`, teks deskripsi singkat
  `text-xs text-muted truncate`, dan `<USwitch size="sm" />`.
* Derivasi state wajib menggunakan `computed()`, jangan membuat
  `ref` duplikat atau `watch` yang tidak perlu.
* Setiap modul data utama menyediakan pola Multi-View yang sama
  seperti KoperTrack (Card View, Table View, Chart View) bila
  relevan, dengan state view tersinkron ke URL query
  (`?view=card`, `?view=table`, `?view=chart`) dan skeleton
  yang memetakan dimensi 1:1 dengan data asli. Halaman Hub
  memakai Card View; arena game bukan tabel, jadi Multi-View
  tidak berlaku di arena.
* Halaman detail surah wajib menampilkan daftar ayat lengkap
  dengan teks Utsmani, terjemahan, dan arti per kata. Halaman
  arena wajib menampilkan papan kata, chip kata yang diacak,
  skor, combo, nyawa, dan bantuan secara langsung tanpa reload.

---

# 21. Larangan Desain (Dipertahankan dari KoperTrack)

* Dilarang menggunakan gradien ungu-biru mengambang yang umum
  pada template AI generik.
* Dilarang membuat semua elemen berbentuk kapsul. Tombol dan
  form input menggunakan sudut tegas proporsional (`rounded-md`
  atau `rounded-lg`). Chip kata di arena boleh membulat lebih
  besar karena itu elemen permainan untuk anak, bukan tombol
  form — pengecualian ini hanya untuk chip kata arena.
* Dilarang menggunakan bayangan berlebih. Gunakan `shadow-xs`
  atau `shadow-2xs` untuk batas elevasi fungsional.
* Dilarang menggunakan tanda strip panjang (*em dash*) dalam
  copy/teks antarmuka. Gunakan koma, titik dua, tanda kurung,
  atau tilde (`~`).
* Seluruh tombol dan kontrol interaktif wajib memiliki fungsi
  aksi nyata atau feedback validasi yang jelas. Tombol mati
  DILARANG.
* Kode teknis wajib monospace: skor, combo, dan angka jumlah
  ayat/kata yang dibandingkan secara vertikal.
* Teks Arab Quran wajib memakai font KFGQPC Uthmanic Script
  Hafs (class `.font-quran`), bukan font sans-serif biasa.
  Ukuran teks Arab harus cukup besar untuk dibaca anak.

## 21.1 Gaya 3D Taktil Konsisten (D42)

Semua kartu, tombol, dan kolom search memakai gaya 3D taktil
yang sama (tepi tebal di bawah + bayangan keras, contoh gambar
tombol emas referensi). Definisi hanya sekali, di
`app/assets/css/main.css` — jangan mendefinisikan ulang gaya
serupa di file lain:

* **Tombol:** class `.arena-tactile-button` + satu varian
  (`.arena-tactile-button-emerald` untuk aksi utama,
  `.arena-tactile-button-gold` untuk level aktif dan Bantuan,
  `.arena-tactile-button-secondary` untuk pilihan tidak aktif).
  Tinggi minimum tombol 40px (D40). Komponen `UButton` tetap
  boleh dipakai, tapi wajib membawa class taktil di atas.
* **Kartu:** class `.arena-tactile-card` pada setiap kartu
  (komponen `UCard` + class ini). Varian
  `.arena-tactile-card-featured` (border amber, kartu unggulan)
  dan `.arena-tactile-card-selected` (border emerald, kartu
  terpilih). Hover kartu memakai border emerald lewat aturan
  di `main.css`.
* **Hover kartu konten:** class `.arena-card-hover` di samping
  `.arena-tactile-card` pada semua kartu konten (surah, juz,
  Iqro', kartu ayat detail). Saat hover kartu miring acak
  deterministik (-2° sampai +2°, variasi `nth-child`, aman SSR,
  tanpa `Math.random()` saat render) dan membesar 1.03x;
  border emerald saat hover tetap jalan. `prefers-reduced-motion`
  mematikan efek. Jangan dipakai pada kartu header, banner,
  strip, panel baca, dialog, atau tombol (D51).
* **Hover tombol:** semua tombol miring acak deterministik
  (-2° sampai +2°, variasi `nth-child`, aman SSR, tanpa
  `Math.random()` saat render) dan membesar 1.03x saat hover,
  transisi transform 180ms — aturan yang sama untuk
  `.arena-tactile-button`, `.arena-header-button`,
  `.arena-word-chip` (termasuk chip jawaban Arab Susun Ayat dan
  chip frasa Susun Arti), `.arena-tactile-tab`,
  `.tahfiz-microphone-button`, dan tombol tanpa class bersama
  lewat class opt-in `.arena-button-hover` (pemilih warna dan
  penutup kepala Profil, tombol ganti tema). Tombol `disabled`
  tidak ikut (`:not(:disabled)`), umpan balik tekan (`:active`)
  tetap menang saat tombol ditahan, dan
  `prefers-reduced-motion` mematikan efek. Bukan tombol: slot
  chip kosong (`.arena-word-chip-empty`, `div` placeholder) dan
  baris daftar ayat Tahfiz (`.tahfiz-ayah-row`, selebar baris —
  miring akan terpotong tepi wadah) sengaja tidak ikut (D59).
* **Scrollbar global ala KoperTrack:** semua area scroll
  memakai scrollbar KoperTrack persis (port dari
  `resources/css/application.css` baris 70–195 dan DESIGN.md
  §5.3): lebar 6px di Chromium/Safari, tanpa tombol panah,
  thumb transparan saat idle dan muncul saat konten di-hover
  (variabel `--sb-thumb`: `rgba(100, 116, 139, 0.38)` terang,
  `rgba(255, 255, 255, 0.25)` gelap; hover langsung di thumb
  0.65/0.45; aktif warna primer). Aturan WebKit dan Firefox
  tetap terpisah — Firefox hanya lewat `@-moz-document
  url-prefix()` (`scrollbar-width: thin`, `scrollbar-color`),
  karena `scrollbar-color` non-`auto` membuat Chromium
  mengabaikan `::-webkit-scrollbar`. Gaya didefinisikan sekali
  di `main.css`, tidak ada lagi aturan scrollbar khusus
  `.arena-middle` (D61).
* **Kolom search dan input teks:** class
  `.arena-tactile-input` (border 2px + bayangan keras yang
  sama, border emerald saat fokus, `overflow: hidden` supaya
  sudut input di dalam tidak menonjol keluar dari radius
  wrapper). Komponen `UInput` yang memakai class ini wajib
  `variant="none"`, supaya ring 1px bawaan Nuxt UI tidak
  berlapis di atas border 2px taktil — hanya ada satu
  border yang rapi (D48).
* **Bayangan:** hanya token `--reference-shadow-card` yang
  boleh dipakai. Dilarang menulis nilai `box-shadow` ad-hoc
  yang berbeda-beda di tiap komponen. Aturan ini menggantikan
  larangan bayangan `shadow-xs` / `shadow-2xs` di §21 untuk
  komponen-komponen di atas (keputusan user D42).
* **Baris tab Hub:** class `.arena-tactile-tabbar` pada
  container (token kartu yang sama, radius 14px, sama seperti
  kotak pencarian) dan class `.arena-tactile-tab` pada tombol
  tab (radius 14px, teks rata tengah lewat
  `justify-content: center`). Tombol tab memakai `size="lg"`,
  sama seperti kolom pencarian, supaya tingginya setara.
  Tab aktif solid emerald, tab nonaktif ghost (D46, D48).
* **Background gambar global:** gambar siluet masjid senja
  (`public/images/mosquedusk.jpg`) dipasang sekali di `body`
  lewat `main.css` (`background-attachment: fixed`, jadi gambar
  diam saat halaman di-scroll, `background-position: center
  bottom`, `background-size: cover`) dan berlaku untuk semua
  halaman. Kanvas halaman (`.page-canvas` di layout default,
  `.arena-canvas` di layout arena) memakai warna kanvas
  translusen di atas gambar (terang `rgba(235, 247, 242, 0.88)`,
  gelap `rgba(12, 31, 24, 0.7)`, arena gelap
  `rgba(17, 24, 39, 0.7)`), supaya gambar hanya terlihat samar
  dan teks tetap terbaca. Panel dan kartu (`.arena-top`,
  `.arena-bottom`, `.site-header-panel`, `.arena-tactile-card`)
  tetap solid, tidak transparan (D71).
* **Papan mushaf rata tengah dan nyambung:** papan mushaf kedua arena memakai aliran teks inline kontinu (block biasa, `text-align: center`, `dir="rtl"`), bukan flex-wrap — kata dan lingkaran nomor mengalir seperti mushaf, tiap baris rata tengah, ayat (nomor) ayat (nomor) tanpa jarak blok. Kata terakhir tiap ayat diikat ke lingkarannya lewat class `.arena-ayah-number-group` (`display: inline-block`, `white-space: nowrap`), lingkaran nomor `vertical-align: middle`, dan `.arena-board-word` memakai `margin: 8px 6px` sebagai pengganti gap flex lama (D72).
* **Pengecualian (tetap seperti semula):** chip jawaban arena
  (`.arena-word-chip`, sudah taktil sendiri, tinggi minimum
  44px), tombol header arena (`.arena-header-button`), dan tombol
  rekam mikrofon Tahfiz (`.tahfiz-microphone-button`, tombol
  bulat besar khas).
* **Catatan teknis:** class taktil di `main.css` ditulis di
  luar layer Tailwind, sehingga menang atas utility berlapis
  (misalnya `hover:border-*` atau `ring-*` pada kartu yang
  sama tidak akan terlihat). Jangan mengandalkan utility
  tersebut untuk mengubah border atau bayangan kartu taktil;
  pakai varian class di atas.

---

# 22. Data Quran — Aturan Khusus Murojaah

Aturan di bagian ini tidak ada di KoperTrack; ini adalah inti
produk Murojaah dan tidak boleh dilanggar.

1. **Sumber teks Arab:** Tanzil Project, tipe `uthmani`
   (CC BY 3.0, kredit tanzil.net). Jangan scrape Artimaedu.
   Jangan mengubah teks Utsmani yang sudah tervalidasi.
2. **Sumber kata, terjemahan, dan audio:** Quran.com API v4.
   Diunduh sekali saat seed, disimpan lokal; gameplay tidak
   memanggil API online.
3. **Terjemahan per ayat:** Kemenag — Quran.com translation
   ID 33. Jangan mengganti sumber terjemahan tanpa keputusan
   yang dicatat di PRD.md.
4. **Audio per ayat:** Mishary Rashid Alafasy saja (Quran.com
   reciter 7). Jangan menambah qari lain tanpa keputusan di
   PRD.md.
5. **Audio per kata:** File `wbw/` Quran.com (qari kata-per-kata)
   adalah sumber UTAMA — `audio_url` (relatif `wbw/...`) +
   `audio_url_full` (CDN lengkap) per kata, diambil apa adanya
   dari API, JANGAN diturunkan dari `position` (nomor file bisa
   melompat, mis. 19:6 posisi 6 -> `wbw/019_006_007.mp3`).
   Potongan audio ayat Alafasy via `segments`
   (`audio_from_ms` / `audio_to_ms`) tetap disimpan sebagai
   FALLBACK untuk kata yang file wbw-nya 404 (ditandai
   `wbw_missing: true` di JSON). Keputusan D18 (PRD.md)
   membalikkan D9: potongan segmen tetap terasa aneh di tengah
   ayat.
6. **Struktur data seed:** JSON per surah di
   `server/data/quran/01/` sampai `30/` adalah source of truth seed.
   Revisi = edit satu file JSON surah, lalu re-seed dan
   re-validasi (`node scripts/validatequran.mjs` harus
   exit 0). Jangan mengubah struktur JSON (field kata, ayat,
   atau `arti_chunks`) tanpa instruksi.
7. **`arti_chunks`:** Potongan frasa terjemahan untuk mode
   Susun Arti, dipotong dari terjemahan ayat ID 33 — BUKAN
   dari gabungan terjemahan per kata. Potongan otomatis masih
   butuh review manusia; jangan menyajikan potongan yang
   belum direview sebagai final.
8. **Jangan mengarang rumus skor.** Rumus skor dan ambang
   bintang referensi belum diketahui (PRD.md O6). Skor
   prototipe wajib transparan dan didokumentasikan di kode,
   bukan diklaim sebagai rumus referensi. Jangan menebak
   ambang bintang, aturan streak, atau harga yang tidak ada
   di PRD.md.
9. **Lisensi:** Kredit ke reciter dan sumber audio wajib ada.
   Audio dan font tidak boleh dijual terpisah. Font KFGQPC
   tidak boleh dijual atau dimodifikasi.
10. **Aset lokal:** Audio Juz 30 hanya ada di PC
    (`D:\Projects\NodeJS\Murojaah\public\audio\alafasy\`
    dan `D:\Projects\NodeJS\Murojaah\public\audio\wbw\`),
    bukan di VM. Kode pemutar audio WAJIB punya fallback ke
    `audio_url` / `audio_url_full` CDN bila file lokal tidak ada.
    Download Juz 1–29 (audio ayat maupun audio wbw) dijalankan
    langsung di PC, bukan di VM.
11. **Warna tajwid:** Segmen tajwid per kata berasal dari Quran.com
    API v4 `quran/verses/uthmani_tajweed` (markup per ayat), dipetakan
    ke kata lewat `scripts/tajweedmapping.mjs` (parser stack +
    alignment DP; kata yang tidak cocok fallback polos, jangan
    pernah menyimpan data salah) dan disimpan per kata sebagai
    `tajweed: [{text, tajweed_class}]` hanya bila ada ≥1 segmen
    berwarna — gabungan `text` segmen harus sama persis dengan
    `text_uthmani` kata itu (validator mengeceknya sebagai error
    keras). Build ulang mereproduksi tajwid lewat
    `scripts/addtajweedtoquran.mjs` (dijalankan otomatis oleh
    kedua script build). Warna mengikuti palet klasik Quran.com
    dengan biru gelap diterangkan untuk arena gelap (tabel lengkap
    di `server/data/quran/README.md`); kata ghost tetap ghost
    transparan, tidak diwarnai.

---

# 23. Yang TIDAK Termasuk Tahap Pertama

Jangan menambahkan fitur berikut tanpa keputusan eksplisit di
PRD.md:

* Face recognition atau pelacakan orang di dalam area.
* GPS live tracking atau RFID reader.
* Pembayaran dan QRIS sebelum provider diputuskan (PRD.md O2).
* Juz 1–29 sebelum hosting/CDN diputuskan (PRD.md O10).
* Akses progres antar-perangkat sebelum auth diputuskan
  (PRD.md O1).
* Fitur di luar PRD.md §4 (inventaris fitur 1:1).

Jika fitur di atas diminta nanti, buat dulu sebagai perubahan
PRD.md, lalu implementasikan sebagai tahap terpisah, bukan
diselipkan diam-diam ke dalam pembuatan arena atau modul lain.

---

# 24. Alur Kerja Pengembangan

1. Baca PRD.md sebelum mengembangkan fitur.
2. Jika ada keraguan domain, tanyakan atau catat sebagai
   keputusan terbuka di PRD.md, jangan menebak nama surah,
   rumus skor, harga toko, atau aturan nyawa.
3. Buat skema Drizzle, seed, route API, dan halaman Vue
   mengikuti pola yang sudah ada di project ini.
4. Jalankan `pnpm typecheck` dan validator seed
   (`node scripts/validatequran.mjs`) sebelum menganggap
   pekerjaan selesai.
5. Jangan mengubah proyek lain (LayarMasjid, KoperTrack, dan
   lain-lain). Murojaah adalah proyek terpisah di
   `D:\Projects\NodeJS\Murojaah` (PC) dan
   `~/workspace/projects/NodeJS/Murojaah` (VM). Perubahan di
   Murojaah tidak boleh ditulis kembali ke proyek lain, dan
   sebaliknya.
6. Sync VM ke PC mengikuti aturan VM sebagai single source of
   truth: cek dulu apakah ada file proyek di PC yang berubah
   sejak sync terakhir; bila ada, BERHENTI dan tanyakan ke
   user, jangan menimpa. Jangan sync `public/audio/` (audio
   hanya di PC) dan jangan hapus file simpanan user di folder
   PC.

---

# 25. Aturan Kepadatan Baris Kosong (Compact Formatting)

1. **DILARANG memberi enter kosong yang tidak perlu** di antara
   statement yang berurutan dan masih satu alur logika
   (termasuk sebelum `throw`, `return`, atau antar assignment
   berurutan).
2. **Contoh yang Benar:**

   ```ts
   const remainingLives = gameSession.remainingLives ?? 5;
   const remainingHints = gameSession.remainingHints ?? 3;
   if (remainingLives <= 0) {
       return gameOverResult;
   }
   ```

3. **Berlaku lintas stack:** Aturan yang sama berlaku untuk
   TypeScript, Vue, dan skrip `.mjs` di `scripts/`.
4. Gunakan baris kosong secukupnya hanya untuk memisahkan blok
   logika besar yang benar-benar berbeda atau antar method dan
   class sesuai konvensi.

---

# 26. Checklist Sebelum Menyelesaikan Pekerjaan

### Penamaan & Standar Kode

* [ ] Seluruh variabel, fungsi, method, class, dan komponen
  menggunakan kata lengkap tanpa singkatan buatan sendiri.
* [ ] Nama file dan segmen path URL memakai kata lengkap tanpa
  singkatan (pengecualian rute referensi lihat §19.2).
* [ ] Komponen Vue menggunakan `PascalCase` dan kata deskriptif
  lengkap.
* [ ] Props dan emits didefinisikan secara eksplisit dengan tipe
  data TypeScript.
* [ ] Pemetaan kondisi/status menggunakan lookup `Record` atau
  `switch` ringkas, bukan rantai `if-else` panjang.
* [ ] Modal aksi Create/Update memakai `DraggableModal`;
  dialog hapus dan konfirmasi memakai `UModal`.
* [ ] Rute halaman mengikuti aturan §19 (tanpa `-` atau `_`,
  query parameter hanya untuk state).
* [ ] Formulir tidak menggunakan HTML primitif (`<select>`,
  checkbox native); seluruhnya wajib menggunakan Nuxt UI
  (`<USelectMenu>`, `<USelect>`, `<USwitch>`,
  `<UFormField>`).
* [ ] Endpoint API mengikuti §17 (prefix `/api/`, tanpa
  versioning, validasi di server, transaksi untuk operasi
  multi-tulis).
* [ ] Skor, nyawa, dan bintang dihitung dan divalidasi di
  server, bukan hanya di frontend.
* [ ] Data Quran (teks, terjemahan, audio, `arti_chunks`)
  tidak diubah strukturnya tanpa instruksi; validator seed
  tetap exit 0.

### Komentar & Bahasa

* [ ] Seluruh komentar penjelasan logika menggunakan **Bahasa
  Inggris (English Language)**.
* [ ] Seluruh komentar penjelasan menggunakan format blok
  `/* ... */` (atau `<!-- ... -->` pada template).
* [ ] Tidak ada komentar penjelasan yang menggunakan `//`.
* [ ] Seluruh komentar ditulis menggunakan format **Word Case**
  (setiap kata utama diawali huruf kapital).
* [ ] Tidak ada komentar yang menggunakan penomoran urut
  (seperti `1.`, `2.`, `3.`).
* [ ] Setiap komentar penjelasan hanya satu baris dan tidak
  merujuk PRD (tanpa `PRD Bab`, `§`, `D1`, atau `O6`).
* [ ] UI dan pesan backend berbahasa Indonesia; tidak ada
  campuran bahasa diam-diam per halaman.

### Kualitas Runtime & UI

* [ ] Tidak ada memory leak pada timer, interval, atau event
  listener audio (selalu dibersihkan di `onUnmounted()`).
* [ ] Desain mematuhi aturan Anti-Slop (kontras memadai,
  tidak ada dead buttons, navigasi valid, teks Arab memakai
  font KFGQPC).
* [ ] Skema database dikelola via SATU migrasi awal Drizzle
  yang dibuat ulang tiap ada perubahan skema (bukan script
  DDL / `ALTER TABLE` mentah atau file SQL) dan bebas dari
  kolom warisan (*legacy glue*).
* [ ] `pnpm typecheck` lolos dan dev server menampilkan
  halaman yang diubah tanpa error.
* [ ] Audio kata memutar potongan Alafasy yang benar
  (`audio_from_ms` s.d. `audio_to_ms`) dengan fallback CDN
  bila file lokal tidak ada.

---

## Antislop

Dokumen ini beserta PRD.md adalah sumber kebiasaan penulisan kode
Murojaah: agent menulis kode dengan mengikuti aturan di sini tanpa
perlu diajari ulang setiap kali ada modul baru. "Antislop" di sini
artinya menulis kode secara kebiasaan mengikuti AGENTS.md dan
PRD.md project ini — bukan soal gaya prosa. Untuk UI, copy, dan
komentar kode, hindari pola generik AI (template generik, teks
placeholder, tombol mati, data palsu).
