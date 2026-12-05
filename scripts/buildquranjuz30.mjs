// Build seed Juz 30 (surah 78-114) untuk Murojaah dari sumber terbuka.
//   Teks Arab kanonik : Tanzil Project, tipe `uthmani` (file mentah di
//                       server/data/quran/raw/quranuthmani.txt, CC BY 3.0)
//   Kata + audio + terjemahan : Quran.com API v4 legacy (gratis, tanpa auth)
//                       https://api.quran.com/api/v4
//   Terjemahan per ayat : Quran.com translation id 33
//                       ("Indonesian Islamic Affairs Ministry" = Kemenag)
//   Audio per ayat : Mishary Rashid Alafasy, Quran.com reciter 7
//                       base https://audio.qurancdn.com/
//   Audio per kata : UTAMA file wbw/ Quran.com (qari kata-per-kata,
//                       URL diambil apa adanya dari API — JANGAN
//                       pernah diturunkan dari position: terbukti
//                       nomor file bisa melompat, mis. 19:6 posisi 6
//                       -> wbw/019_006_007.mp3). Disimpan per kata
//                       sebagai audio_url (relatif wbw/...) +
//                       audio_url_full (CDN lengkap). Keputusan user
//                       2026-12-05 (D18, membalikkan D9): potongan
//                       segmen Alafasy tetap terasa aneh di tengah
//                       ayat, jadi per kata kembali memakai file wbw.
//                       Potongan audio ayat Alafasy (audio_source +
//                       audio_from_ms/audio_to_ms dari segments) TETAP
//                       disimpan sebagai fallback untuk kata yang
//                       file wbw-nya 404 (dicek via HEAD saat build,
//                       ditandai wbw_missing: true).
//                       Verifikasi 404 memakai HTTP/2 (node:http2):
//                       CDN menutup koneksi HTTP/1.1 tiap request
//                       (Connection: close) sehingga HEAD lewat fetch
//                       cuma ~7/detik, sementara satu sesi HTTP/2
//                       mencapai ~90/detik (diukur 2026-12-05).
//
// Jalankan:  node scripts/buildquranjuz30.mjs
// Keluaran : server/data/quran/30/NNN-nama-surah.json (37 file)
//            + server/data/quran/validationjuz30.json (laporan validasi)
//
// Skrip ini HANYA membangun JSON. Validasi ulang JSON hasil build memakai
// scripts/seedquranjuz30.mjs (tidak menulis ke SQLite).

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import http2 from 'node:http2';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { enrichSurahNumbers } from './addtajweedtoquran.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW_TANZIL = path.join(ROOT, 'server/data/quran/raw/quranuthmani.txt');
const OUT_DIR = path.join(ROOT, 'server/data/quran/30');
const REPORT_PATH = path.join(ROOT, 'server/data/quran/validationjuz30.json');

const QC = 'https://api.quran.com/api/v4';
const AUDIO_CDN = 'https://audio.qurancdn.com/';
const TRANSLATION_ID = 33; // Quran.com: Indonesian Islamic Affairs Ministry (Kemenag)
const RECITER_ID = 7; // Mishary Rashid Alafasy
const SURAHS = Array.from({ length: 37 }, (_, i) => 78 + i);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- Verifikasi URL wbw via HTTP/2 HEAD (satu sesi, banyak stream) ----
// CDN audio.qurancdn.com menutup koneksi HTTP/1.1 tiap request
// (Connection: close), jadi HEAD lewat fetch cuma ~7/detik —
// verifikasi puluhan ribu kata akan makan waktu berjam-jam. Lewat satu
// sesi HTTP/2, puluhan stream jalan bersamaan (~90/detik, diukur
// 2026-12-05). 404 = file memang tidak ada di CDN -> kata itu
// ditandai wbw_missing dan memakai fallback potongan Alafasy.
// Status yang gagal dipastikan (error jaringan/timeout) dicoba ulang
// 3x; kalau tetap tidak bisa dipastikan, kata TIDAK ditandai hilang —
// pemutar akan mencoba dulu di runtime lalu fallback ke segmen.
const WBW_CHECK_CONCURRENCY = 32;
let wbwHttp2Session = null;
let wbwSessionReady = null;

function getWbwHttp2Session() {
  if (wbwHttp2Session && !wbwHttp2Session.destroyed && !wbwHttp2Session.closed) {
    return wbwHttp2Session;
  }
  wbwHttp2Session = http2.connect(AUDIO_CDN);
  wbwSessionReady = new Promise((resolve) => {
    wbwHttp2Session.on('connect', resolve);
    wbwHttp2Session.on('error', resolve);
  });
  wbwHttp2Session.on('error', () => {
    wbwHttp2Session = null;
  });
  wbwHttp2Session.on('goaway', () => {
    wbwHttp2Session = null;
  });
  return wbwHttp2Session;
}

async function wbwHeadOnce(path) {
  let session;
  try {
    session = getWbwHttp2Session();
    await wbwSessionReady;
  } catch {
    return null;
  }
  if (!session || session.destroyed || session.closed) return null;
  return new Promise((resolve) => {
    let settled = false;
    const done = (v) => {
      if (!settled) {
        settled = true;
        resolve(v);
      }
    };
    const req = session.request({ ':method': 'HEAD', ':path': path });
    req.setTimeout(15000, () => {
      req.close();
      done(null);
    });
    req.on('response', (headers) => done(headers[':status']));
    req.on('error', () => done(null));
    req.end();
  });
}

async function wbwHeadStatus(path, tries = 3) {
  for (let attempt = 1; attempt <= tries; attempt++) {
    const status = await wbwHeadOnce(path);
    if (status !== null) return status;
    // Sesi putus (GOAWAY dsb.): paksa sesi baru lalu ulangi.
    wbwHttp2Session = null;
    await sleep(500 * attempt);
  }
  return null;
}

// Cek status HTTP tiap URL wbw (path relatif "wbw/..."). Kembalian:
// Map path -> status (200, 404, atau null kalau tidak bisa dipastikan).
async function verifyWbwUrls(paths) {
  const results = new Map();
  let idx = 0;
  const workers = Array.from({ length: WBW_CHECK_CONCURRENCY }, async () => {
    while (idx < paths.length) {
      const p = paths[idx++];
      results.set(p, await wbwHeadStatus('/' + p));
    }
  });
  await Promise.all(workers);
  return results;
}

async function fetchJson(url, tries = 3) {
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
      return await res.json();
    } catch (e) {
      if (attempt === tries) throw e;
      await sleep(1000 * attempt);
    }
  }
}

function cleanTranslation(text) {
  return (text ?? '')
    .replace(/<sup[^>]*>.*?<\/sup>/g, '') // hapus catatan kaki beserta angkanya
    .replace(/<[^>]+>/g, '') // hapus tag HTML lain
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

// Potong terjemahan per ayat jadi frasa pendek untuk mode Susun Arti.
// ATURAN (sederhana, terdokumentasi — BUTUH REVIEW MANUAL):
//   1. buang tanda kutip pembuka/penutup ayat,
//   2. kelompokkan kata berurutan, maksimal 3 kata per frasa,
//   3. frasa dipotong lebih awal kalau sebuah kata berakhiran , ; atau :
// Bukan kata-per-kata harfiah: terjemahan Kemenag adalah terjemahan per ayat.
function chunkTranslation(text) {
  // Tanda kutip ayat ("...") dibuang — hanya tanda baca, bukan isi frasa.
  const stripped = text.replace(/"/g, '').trim();
  const tokens = stripped.split(/\s+/).filter(Boolean);
  const chunks = [];
  let cur = [];
  for (const tok of tokens) {
    cur.push(tok);
    const endsWithPunct = /[,;:]$/.test(tok);
    if (endsWithPunct || cur.length >= 3) {
      chunks.push(cur.join(' '));
      cur = [];
    }
  }
  if (cur.length) chunks.push(cur.join(' '));
  return chunks;
}

// Normalisasi HANYA untuk perbandingan validasi (data tersimpan TIDAK diubah).
// Perbedaan sistematis yang terbukti antara Quran.com dan Tanzil:
//   - U+06ED (small low meem) & U+06E2 (small high meem): penanda tajwid
//     (iqlab) yang ada di teks per-kata Quran.com, tidak ada di teks per-ayat.
//   - U+0640 (tatweel): Quran.com menulis alif khanjariah sebagai
//     tatweel + superscript-alef, Tanzil hanya superscript-alef.
//   - U+06DA, U+06D6, U+06DC, U+06DE, U+06E9, U+06D7, U+06DB: simbol
//     jeda/sajdah/rub-el-hizb (marginalia mushaf, bukan kata).
// Kata-katanya sendiri identik; yang berbeda hanya tanda baca tajwid/mushaf.
const NORM_REMOVE = /[\u0640\u06ED\u06E2\u06DA\u06D6\u06DC\u06DE\u06E9\u06D7\u06DB]/g;
const normalizeArabic = (s) =>
  (s ?? '')
    .normalize('NFC') // susun ulang tanda baca gabung (mis. fatha+shadda -> shadda+fatha)
    .replace(NORM_REMOVE, '')
    .replace(/\s+/g, ' ')
    .trim();

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, '');
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  // ---- 1. Baca Tanzil mentah: "surah|ayah|teks" (6236 baris ayat) ----
  const raw = await readFile(RAW_TANZIL, 'utf8');
  const tanzil = new Map();
  for (const line of raw.split('\n')) {
    const m = line.match(/^(\d+)\|(\d+)\|(.*)$/);
    if (m) tanzil.set(`${m[1]}:${m[2]}`, m[3]);
  }
  // Basmalah diambil dari teks Tanzil surah 1 ayat 1 (bukan hardcode):
  // Tanzil menempelkan basmalah di depan ayat 1 tiap surah (kecuali 1 & 9).
  const basmalah = tanzil.get('1:1');
  // Varian basmalah Tanzil: di surah 95 & 97, basmalah ditempel dengan
  // syaddah ekstra pada huruf ba (بِّسْمِ, bukan بِسْمِ). Coba kedua varian.
  const basmalahVariants = [basmalah, basmalah.slice(0, 1) + 'ّ' + basmalah.slice(1)];
  const stripBasmalah = (surah, ayah, text) => {
    if (ayah === 1 && surah !== 1 && surah !== 9 && basmalah) {
      for (const prefix of basmalahVariants) {
        if (prefix && text.startsWith(prefix)) return text.slice(prefix.length).trim();
      }
    }
    return text;
  };

  // ---- 2. Metadata 114 surah (nama Indonesia via ?language=id) ----
  const chapters = await fetchJson(`${QC}/chapters?language=id`);
  const meta = new Map(chapters.chapters.map((c) => [c.id, c]));
  await sleep(350);

  const issues = [];
  let totalAyahs = 0;
  let totalWords = 0;
  let wordsWithTiming = 0;
  let wordsTimingMissing = 0;
  let wordsWithWbw = 0;
  let wordsWbwMissing = 0;
  let wordsWbwUnchecked = 0;

  for (const n of SURAHS) {
    const ch = meta.get(n);
    const fileName = `${String(n).padStart(3, '0')}${slugify(ch.name_simple)}.json`;

    // ---- 3. Ayat + kata + audio + terjemahan dari Quran.com ----
    let verses = [];
    let page = 1;
    for (;;) {
      const data = await fetchJson(
        `${QC}/verses/by_chapter/${n}?words=true&word_fields=text_uthmani,translation,audio_url` +
          `&translations=${TRANSLATION_ID}&fields=text_uthmani&audio=${RECITER_ID}` +
          `&language=id&per_page=300&page=${page}`,
      );
      verses.push(...data.verses);
      if (!data.pagination || page >= data.pagination.total_pages) break;
      page++;
    }
    await sleep(350);

    const ayahs = [];
    for (const v of verses) {
      // audio per ayat (Mishary, reciter 7) + segments kata — dihitung
      // DULU, karena timing per kata diambil dari segments ini.
      const audioRaw = v.audio?.url ?? null;
      const audioFull = audioRaw ? AUDIO_CDN + audioRaw : null;
      const segments = Array.isArray(v.audio?.segments) ? v.audio.segments : [];
      if (!audioRaw) {
        issues.push({ surah: n, ayah: v.verse_number, type: 'VERSE_AUDIO_MISSING', detail: 'audio.url kosong' });
      }
      const segmentByPosition = new Map();
      for (const s of segments) {
        if (Array.isArray(s) && s.length >= 4) segmentByPosition.set(s[1], { from_ms: s[2], to_ms: s[3] });
      }

      const words = v.words
        .filter((w) => w.char_type_name === 'word')
        .sort((a, b) => a.position - b.position)
        .map((w) => {
          const wordTrans = w.translation?.text ?? '';
          const wordTransLang = w.translation?.language_name ?? null;
          if (wordTransLang && wordTransLang !== 'indonesian') {
            issues.push({ surah: n, ayah: v.verse_number, type: 'WORD_TRANS_NOT_ID', detail: `kata ${w.position}: language=${wordTransLang}` });
          }
          // Potongan audio ayat Alafasy (segments) tetap dihitung
          // dan divalidasi: ini fallback bila file wbw kata itu 404.
          const seg = segmentByPosition.get(w.position);
          if (!seg) {
            wordsTimingMissing++;
            issues.push({ surah: n, ayah: v.verse_number, type: 'SEGMENT_MISSING', detail: `kata posisi ${w.position} (${w.text_uthmani}) tanpa segment` });
          } else if (!(Number.isInteger(seg.from_ms) && Number.isInteger(seg.to_ms) && seg.from_ms >= 0 && seg.from_ms < seg.to_ms)) {
            wordsTimingMissing++;
            issues.push({ surah: n, ayah: v.verse_number, type: 'SEGMENT_TIMING', detail: `kata posisi ${w.position}: from_ms=${seg.from_ms} to_ms=${seg.to_ms}` });
          } else {
            wordsWithTiming++;
          }
          // Audio per kata UTAMA: file wbw/ Quran.com (qari kata-per-
          // kata), diambil apa adanya dari API (w.audio_url) — JANGAN
          // diturunkan dari position. Potongan audio ayat Alafasy
          // (audio_source + audio_from_ms/audio_to_ms) TETAP disimpan
          // sebagai fallback untuk kata yang file wbw-nya 404.
          const wbwRel = w.audio_url ?? null;
          return {
            position: w.position,
            text_uthmani: w.text_uthmani,
            audio_url: wbwRel,
            audio_url_full: wbwRel ? AUDIO_CDN + wbwRel : null,
            audio_source: audioFull,
            audio_from_ms: seg ? seg.from_ms : null,
            audio_to_ms: seg ? seg.to_ms : null,
            translation_id: wordTrans,
            transliteration: w.transliteration?.text ?? null,
          };
        });

      const textUthmani = (v.text_uthmani ?? '').trim();
      const translation = cleanTranslation(v.translations?.[0]?.text ?? '');

      if (segments.length !== words.length) {
        issues.push({ surah: n, ayah: v.verse_number, type: 'SEGMENTS_COUNT', detail: `segments=${segments.length} kata=${words.length}` });
      } else {
        const covered = segments.map((s) => s[1]);
        const expected = words.map((w) => w.position);
        if (JSON.stringify(covered) !== JSON.stringify(expected)) {
          issues.push({ surah: n, ayah: v.verse_number, type: 'SEGMENTS_COVERAGE', detail: `segments mencakup posisi ${covered.join(',')} (kata: ${expected.join(',')})` });
        }
      }

      // ---- 4. Validasi (perbandingan ternormalisasi, lihat normalizeArabic) ----
      // Teks ayat kanonik untuk game = gabungan kata-kata (papan mushaf harus
      // sama persis dengan chip kata). Teks per-ayat Quran.com disimpan juga
      // di text_uthmani_verse untuk audit.
      const joined = words.map((w) => w.text_uthmani).join(' ');
      if (normalizeArabic(joined) !== normalizeArabic(textUthmani)) {
        issues.push({ surah: n, ayah: v.verse_number, type: 'JOIN_MISMATCH', detail: 'gabungan kata != text_uthmani Quran.com (setelah normalisasi)' });
      }
      const tanzilRaw = tanzil.get(`${n}:${v.verse_number}`);
      if (tanzilRaw === undefined) {
        issues.push({ surah: n, ayah: v.verse_number, type: 'TANZIL_MISSING', detail: 'ayat tidak ada di file Tanzil' });
      } else if (normalizeArabic(stripBasmalah(n, v.verse_number, tanzilRaw)) !== normalizeArabic(textUthmani)) {
        issues.push({ surah: n, ayah: v.verse_number, type: 'TANZIL_MISMATCH', detail: 'Tanzil (tanpa basmalah) != text_uthmani Quran.com (setelah normalisasi)' });
      }

      // arti_chunks HARUS dipotong dari terjemahan per ayat (ID 33) — JANGAN
      // dari gabungan terjemahan per kata (nuansanya beda). Validasi: gabung
      // kembali chunks harus sama dengan terjemahan (tanpa tanda kutip).
      const artiChunks = chunkTranslation(translation);
      if (artiChunks.join(' ') !== translation.replace(/"/g, '').replace(/\s+/g, ' ').trim()) {
        issues.push({ surah: n, ayah: v.verse_number, type: 'ARTICHUNKS_LOSS', detail: 'gabungan arti_chunks != terjemahan ayat' });
      }

      ayahs.push({
        number: v.verse_number,
        text_uthmani: joined,
        text_uthmani_verse: textUthmani,
        translation_id: translation,
        translation_source: 'quran.com:33 Kemenag',
        page: v.page_number,
        words,
        arti_chunks: artiChunks,
        audio_url: audioFull,
        audio_url_raw: audioRaw,
        // Aset lokal (CDN sendiri): file MP3 yang sama diunduh ke
        // public/audio/alafasy/SSSAAA.mp3 (lihat
        // scripts/downloadassetsjuz30.mjs). audio_url CDN tetap ada
        // sebagai fallback. Nama file lokal = basename audio_url.
        audio_local_path: audioRaw ? `/audio/alafasy/${audioRaw.split('/').pop()}` : null,
        segments,
      });
    }

    if (ayahs.length !== ch.verses_count) {
      issues.push({ surah: n, ayah: null, type: 'AYAH_COUNT', detail: `dapat ${ayahs.length}, metadata ${ch.verses_count}` });
    }

    // ---- 3b. Verifikasi URL wbw tiap kata (HEAD via HTTP/2) ----
    // audio_url diambil apa adanya dari API (JANGAN diturunkan dari
    // position — terbukti nomor file bisa melompat, mis. 19:6 posisi 6
    // -> wbw/019_006_007.mp3). URL yang 404 ditandai wbw_missing:
    // kata itu tetap bisa berbunyi lewat fallback potongan Alafasy
    // (timing-nya sudah divalidasi di atas). URL yang statusnya tidak
    // bisa dipastikan TIDAK ditandai hilang — pemutar mencoba dulu di
    // runtime lalu fallback ke segmen bila gagal.
    const wbwPaths = [];
    for (const ay of ayahs) {
      for (const w of ay.words) if (w.audio_url) wbwPaths.push(w.audio_url);
    }
    const wbwStatuses = await verifyWbwUrls(wbwPaths);
    for (const ay of ayahs) {
      for (const w of ay.words) {
        if (!w.audio_url) {
          w.wbw_missing = true;
          wordsWbwMissing++;
          issues.push({ surah: n, ayah: ay.number, type: 'WBW_URL_MISSING', detail: `kata posisi ${w.position} (${w.text_uthmani}) tanpa audio_url dari API — fallback segmen Alafasy` });
          continue;
        }
        const status = wbwStatuses.get(w.audio_url);
        if (status === 404) {
          w.wbw_missing = true;
          wordsWbwMissing++;
          issues.push({ surah: n, ayah: ay.number, type: 'WBW_404', detail: `kata posisi ${w.position} (${w.text_uthmani}): ${w.audio_url} HTTP 404 — fallback segmen Alafasy` });
        } else if (status === 200) {
          wordsWithWbw++;
        } else {
          wordsWbwUnchecked++;
          issues.push({ surah: n, ayah: ay.number, type: 'WBW_CHECK_FAILED', detail: `kata posisi ${w.position} (${w.text_uthmani}): ${w.audio_url} status tidak bisa dipastikan (status=${status}) — tidak ditandai hilang` });
        }
      }
    }

    const doc = {
      surah: n,
      name_latin: ch.name_simple,
      name_arabic: ch.name_arabic,
      meaning_id: ch.translated_name?.name ?? null,
      ayah_count: ayahs.length,
      word_count: ayahs.reduce((s, a) => s + a.words.length, 0),
      juz: 30,
      page_start: ch.pages?.[0] ?? null,
      audio_reciter: 'Mishary Rashid Alafasy (Quran.com reciter 7)',
      ayahs,
    };
    totalAyahs += ayahs.length;
    totalWords += doc.word_count;

    await writeFile(path.join(OUT_DIR, fileName), JSON.stringify(doc, null, 2) + '\n', 'utf8');
    console.log(`OK ${fileName}: ${ayahs.length} ayat, ${doc.word_count} kata`);
  }

  // ---- Tajweed: segmen warna hukum tajwid per kata ----
  // Build ulang harus mereproduksi tajweed, jadi enrichment dijalankan
  // di sini untuk surah yang baru dibangun (fetch markup uthmani_tajweed
  // Quran.com lalu petakan ke kata lewat scripts/tajweedmapping.mjs).
  const tajweedStatistics = await enrichSurahNumbers(SURAHS);
  console.log(`Tajwid: ${tajweedStatistics.mappedWords}/${tajweedStatistics.totalWords} kata terpetakan (${tajweedStatistics.mappedWordCoveragePercent}%), ${tajweedStatistics.coloredWords} berwarna (${tajweedStatistics.coloredWordCoveragePercent}%), ${tajweedStatistics.unmappedWords} fallback polos`);

  const report = {
    generated_at: new Date().toISOString(),
    sources: {
      text_arabic: 'Tanzil Project, tipe uthmani (raw: server/data/quran/raw/quranuthmani.txt, CC BY 3.0, kredit tanzil.net)',
      words_audio_translation: 'Quran.com API v4 legacy (api.quran.com/api/v4, gratis tanpa auth)',
      translation_id: 33,
      translation_name: 'Indonesian Islamic Affairs Ministry (Kemenag)',
      audio_reciter_id: 7,
      audio_reciter_name: 'Mishary Rashid Alafasy',
      audio_cdn: AUDIO_CDN,
      audio_per_word: 'File wbw/ Quran.com per kata (audio_url relatif + audio_url_full CDN, qari kata-per-kata). Potongan audio ayat Alafasy via segments (audio_from_ms/audio_to_ms per kata, audio_source = audio_url ayat) tetap disimpan sebagai fallback untuk kata yang file wbw-nya 404 (ditandai wbw_missing: true, dicek via HEAD saat build).',
      tajweed: 'Quran.com API v4 quran/verses/uthmani_tajweed (markup per ayat, dipetakan ke kata via scripts/tajweedmapping.mjs, segmen disimpan per kata sebagai tajweed: [{text, tajweed_class}]).',
    },
    totals: {
      surahs: SURAHS.length,
      ayahs: totalAyahs,
      words: totalWords,
      words_with_wbw_audio: wordsWithWbw,
      words_wbw_missing: wordsWbwMissing,
      words_wbw_unchecked: wordsWbwUnchecked,
      words_with_audio_timing: wordsWithTiming,
      words_timing_missing: wordsTimingMissing,
      words_tajweed_mapped: tajweedStatistics.mappedWords,
      words_with_tajweed: tajweedStatistics.coloredWords,
      words_tajweed_fallback: tajweedStatistics.unmappedWords,
    },
    issues,
  };
  await writeFile(REPORT_PATH, JSON.stringify(report, null, 2) + '\n', 'utf8');

  // Tutup sesi HTTP/2 verifikasi wbw supaya proses bisa keluar
  // (sesi yang terbuka menahan event loop Node).
  if (wbwHttp2Session) wbwHttp2Session.close();

  console.log('---');
  console.log(`Surah: ${SURAHS.length}, Ayat: ${totalAyahs}, Kata: ${totalWords}`);
  console.log(`Kata ber-audio wbw: ${wordsWithWbw}, kata wbw 404 (fallback segmen): ${wordsWbwMissing}, kata status wbw tak terperiksa: ${wordsWbwUnchecked}`);
  console.log(`Kata ber-timing audio: ${wordsWithTiming}, kata tanpa timing: ${wordsTimingMissing}`);
  console.log(`Kata ber-tajwid: ${tajweedStatistics.coloredWords}, kata tajwid terpetakan: ${tajweedStatistics.mappedWords}, kata fallback polos: ${tajweedStatistics.unmappedWords}`);
  console.log(`Issue validasi: ${issues.length}`);
  for (const i of issues) console.log(`  [${i.type}] ${i.surah}:${i.ayah ?? '-'} ${i.detail}`);
}

main().catch((e) => {
  console.error('BUILD GAGAL:', e);
  process.exit(1);
});
