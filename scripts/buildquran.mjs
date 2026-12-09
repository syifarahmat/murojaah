// Build seed Quran (surah 1-114, bisa dibatasi rentang surah) untuk Murojaah dari sumber terbuka.
//   Teks Arab kanonik : Tanzil Project, tipe `uthmani` (file mentah di
//                       server/data/quran/raw/quranuthmani.txt, CC BY 3.0)
//   Kata + audio + terjemahan : Quran.com API v4 legacy (gratis, tanpa auth)
//                       https://api.quran.com/api/v4
//   Terjemahan per ayat : Quran.com translation id 33
//                       ("Indonesian Islamic Affairs Ministry" = Kemenag)
//   Audio per ayat : Mishary Rashid Alafasy, Quran.com reciter 7
//                       base https://audio.qurancdn.com/
//   Audio Per Kata : UTAMA File wbw/ Quran.com (Qari Kata-Per-Kata,
//                       URL Diambil Apa Adanya Dari API — JANGAN
//                       Pernah Diturunkan Dari Position: Terbukti
//                       Nomor File Bisa Melompat, Mis. 19:6 Posisi 6
//                       -> wbw/019_006_007.mp3). Disimpan Per Kata
//                       Sebagai audio_url (Relatif wbw/...) +
//                       audio_url_full (CDN Lengkap). Keputusan User
//                       2026-12-05 (D18, Membalikkan D9): Potongan
//                       Segmen Alafasy Tetap Terasa Aneh Di Tengah
//                       Ayat, Jadi Per Kata Kembali Memakai File wbw.
//                       Potongan Audio Ayat Alafasy (audio_source +
//                       audio_from_ms/audio_to_ms Dari Segments) TETAP
//                       Disimpan Sebagai Fallback Untuk Kata Yang
//                       File wbw-Nya 404 (Dicek Via HEAD Saat Build,
//                       Ditandai wbw_missing: true).
//                       Verifikasi 404 Memakai HTTP/2 (node:http2):
//                       CDN Menutup Koneksi HTTP/1.1 Tiap Request
//                       (Connection: close) Sehingga HEAD Lewat fetch
//                       Cuma ~7/Detik, Sementara Satu Sesi HTTP/2
//                       Mencapai ~90/Detik (Diukur 2026-12-05).
//
// Jalankan:  node scripts/buildquran.mjs [surahAwal surahAkhir]  (default 1 114)
// Keluaran : server/data/quran/NN/NNNnamasurah.json (satu folder per juz 01-30, juz dari ayat pertama surah)
//            + server/data/quran/validationquran.json (laporan validasi)
//
// Skrip ini HANYA membangun JSON. Validasi ulang JSON hasil build memakai
// scripts/validatequran.mjs (tidak menulis ke SQLite). Field `juz` diambil dari
// juz_number ayat pertama surah (surah panjang bisa merentang beberapa juz,
// mis. Al-Baqarah juz 1-3).

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import http2 from 'node:http2';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { enrichSurahNumbers } from './addtajweedtoquran.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW_TANZIL = path.join(ROOT, 'server/data/quran/raw/quranuthmani.txt');
const QURAN_DATA_DIRECTORY = path.join(ROOT, 'server/data/quran');
const REPORT_PATH = path.join(ROOT, 'server/data/quran/validationquran.json');

const QC = 'https://api.quran.com/api/v4';
const AUDIO_CDN = 'https://audio.qurancdn.com/';
const TRANSLATION_ID = 33; // Quran.com: Indonesian Islamic Affairs Ministry (Kemenag)
const RECITER_ID = 7; // Mishary Rashid Alafasy
const FIRST_SURAH = Number(process.argv[2] ?? 1);
const LAST_SURAH = Number(process.argv[3] ?? 114);
if (!Number.isInteger(FIRST_SURAH) || !Number.isInteger(LAST_SURAH) || FIRST_SURAH < 1 || LAST_SURAH > 114 || FIRST_SURAH > LAST_SURAH) {
  console.error('Invalid Surah Range: Use 1 To 114, For Example "node scripts/buildquran.mjs 78 114".');
  process.exit(1);
}
const SURAHS = Array.from({ length: LAST_SURAH - FIRST_SURAH + 1 }, (_, index) => FIRST_SURAH + index);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Verify Wbw URLs Via HTTP/2 HEAD (One Session, Many Streams).
// The audio.qurancdn.com CDN Closes Every HTTP/1.1 Connection
// (Connection: close), So HEAD Via fetch Only Reaches ~7/Second —
// Verifying Tens Of Thousands Of Words Would Take Hours. One HTTP/2
// Session Runs Dozens Of Streams Concurrently (~90/Second, Measured
// 2026-12-05). 404 Means The File Really Is Missing On The CDN, So
// That Word Is Marked wbw_missing And Uses The Alafasy Segment
// Fallback. A Status That Cannot Be Determined (Network Error Or
// Timeout) Is Retried 3 Times; If It Still Cannot Be Determined, The
// Word Is NOT Marked Missing — The Player Tries It At Runtime First
// And Falls Back To The Segment If It Fails.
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
    const done = (value) => {
      if (!settled) {
        settled = true;
        resolve(value);
      }
    };
    const request = session.request({ ':method': 'HEAD', ':path': path });
    request.setTimeout(15000, () => {
      request.close();
      done(null);
    });
    request.on('response', (headers) => done(headers[':status']));
    request.on('error', () => done(null));
    request.end();
  });
}

async function wbwHeadStatus(path, tries = 3) {
  for (let attempt = 1; attempt <= tries; attempt++) {
    const status = await wbwHeadOnce(path);
    if (status !== null) return status;
    // Session Dropped (GOAWAY Or Similar): Force A New Session And Retry.
    wbwHttp2Session = null;
    await sleep(500 * attempt);
  }
  return null;
}

// Check The HTTP Status Of Each wbw URL (Relative Path "wbw/...").
// Returns A Map Path -> Status (200, 404, Or Null If Undetermined).
async function verifyWbwUrls(paths) {
  const results = new Map();
  let index = 0;
  const workers = Array.from({ length: WBW_CHECK_CONCURRENCY }, async () => {
    while (index < paths.length) {
      const currentPath = paths[index++];
      results.set(currentPath, await wbwHeadStatus('/' + currentPath));
    }
  });
  await Promise.all(workers);
  return results;
}

async function fetchJson(url, tries = 5) {
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (res.status === 429) {
        /* Rate Limit Hit: Wait Longer Before Retrying. */
        const waitMs = 5000 * attempt;
        console.log(`  429 rate limit, tunggu ${waitMs / 1000}s lalu ulangi (${attempt}/${tries})`);
        await sleep(waitMs);
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
      return await res.json();
    } catch (e) {
      if (attempt === tries) throw e;
      await sleep(2000 * attempt);
    }
  }
  throw new Error(`Gagal mengambil ${url} setelah ${tries} percobaan`);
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
//   - U+06DA, U+06D6, U+06D7, U+06D8, U+06D9, U+06DC, U+06DE, U+06E9,
//     U+06DB: simbol jeda/sajdah/rub-el-hizb dan tanda waqf (marginalia
//     mushaf, bukan kata). U+06D8/U+06D9 ditambahkan setelah Juz 1-29
//     menunjukkan Quran.com memakai keduanya di teks per-ayat (mis. 2:25
//     "ۙ", 2:26 "ۘ") sementara Tanzil tidak.
// Kata-katanya sendiri identik; yang berbeda hanya tanda baca tajwid/mushaf.
const NORM_REMOVE = /[\u0640\u06ED\u06E2\u06DA\u06D6\u06D7\u06D8\u06D9\u06DC\u06DE\u06E9\u06DB]/g;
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

// Derive Per-Word Audio Timing From The Verse Raw Segments Array.
// Upstream segments are not perfect for Juz 1-29 (61 words affected):
//   - some words have NO segment (alignment skipped them; the gap between
//     the neighbouring segments is exactly 10 ms, the usual inter-word gap);
//   - some segments are degenerate (to_ms <= from_ms, off by 10 ms);
//   - a few segments carry a position beyond the word count (the reciter
//     splits one written word into two sung parts, e.g. 37:130 "إِلْ يَاسِينَ").
// Rules (deterministic, documented, no invented durations):
//   1. Each segment belongs to the greatest word position <= its position,
//      so an extra segment merges into the preceding word (min from, max to).
//   2. Degenerate merged span: if to < from, swap; if to == from, to = from + 10.
//   3. Words with no segment share the gap between the previous known word
//      to_ms and the next known word from_ms, split evenly (at least 1 ms
//      each); a trailing run extends 10 ms per word past the last known
//      to_ms; a leading run sits 10 ms per word before the first known
//      from_ms. Every derived timing is reported as SEGMENT_INTERPOLATED
//      or SEGMENT_TIMING_REPAIRED, never hidden.
function deriveWordTimings(segments, wordCount) {
  const byWord = new Map();
  for (const segment of segments) {
    if (!Array.isArray(segment) || segment.length < 4) continue;
    const position = Math.min(segment[1], wordCount);
    if (position < 1) continue;
    const entry = byWord.get(position) ?? { from_ms: segment[2], to_ms: segment[3], segment_count: 0, merged_extra: false };
    entry.from_ms = Math.min(entry.from_ms, segment[2]);
    entry.to_ms = Math.max(entry.to_ms, segment[3]);
    entry.segment_count++;
    if (segment[1] > wordCount) entry.merged_extra = true;
    byWord.set(position, entry);
  }
  const timings = new Array(wordCount + 1).fill(null);
  const repaired = [];
  const merged = [];
  for (let position = 1; position <= wordCount; position++) {
    const entry = byWord.get(position);
    if (!entry) continue;
    let fromMs = entry.from_ms;
    let toMs = entry.to_ms;
    let wasRepaired = false;
    if (toMs < fromMs) {
      const swapped = fromMs;
      fromMs = toMs;
      toMs = swapped;
      wasRepaired = true;
    } else if (toMs === fromMs) {
      toMs = fromMs + 10;
      wasRepaired = true;
    }
    timings[position] = { from_ms: fromMs, to_ms: toMs };
    if (wasRepaired) repaired.push({ position, original_from_ms: entry.from_ms, original_to_ms: entry.to_ms, from_ms: fromMs, to_ms: toMs });
    if (entry.merged_extra) merged.push({ position, segment_count: entry.segment_count, from_ms: fromMs, to_ms: toMs });
  }
  const interpolated = [];
  let position = 1;
  while (position <= wordCount) {
    if (timings[position]) {
      position++;
      continue;
    }
    const runStart = position;
    while (position <= wordCount && !timings[position]) position++;
    const runEnd = position - 1;
    const runLength = runEnd - runStart + 1;
    const prevTiming = runStart > 1 ? timings[runStart - 1] : null;
    const nextTiming = position <= wordCount ? timings[position] : null;
    let gapStart = prevTiming ? prevTiming.to_ms : (nextTiming ? nextTiming.from_ms - 10 * runLength : 0);
    let gapEnd = nextTiming ? nextTiming.from_ms : (prevTiming ? prevTiming.to_ms + 10 * runLength : 10 * runLength);
    gapStart = Math.max(0, gapStart);
    if (gapEnd - gapStart < runLength) gapEnd = gapStart + 10 * runLength;
    const slice = Math.max(1, Math.floor((gapEnd - gapStart) / runLength));
    for (let index = 0; index < runLength; index++) {
      const fromMs = gapStart + index * slice;
      timings[runStart + index] = { from_ms: fromMs, to_ms: fromMs + slice };
      interpolated.push({ position: runStart + index, from_ms: fromMs, to_ms: fromMs + slice });
    }
  }
  return { timings, repaired, merged, interpolated };
}

async function main() {
  await mkdir(QURAN_DATA_DIRECTORY, { recursive: true });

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
  let totalChunks = 0;
  let wordsWithTiming = 0;
  let wordsTimingMissing = 0;
  let wordsTimingInterpolated = 0;
  let wordsTimingRepaired = 0;
  let wordsSegmentsMerged = 0;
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
      const wordCount = v.words.filter((w) => w.char_type_name === 'word').length;
      const derivedTimings = deriveWordTimings(segments, wordCount);
      for (const item of derivedTimings.interpolated) {
        issues.push({ surah: n, ayah: v.verse_number, type: 'SEGMENT_INTERPOLATED', detail: `kata posisi ${item.position} tanpa segment upstream: timing ${item.from_ms}-${item.to_ms} ms diinterpolasi dari celah antar segment` });
      }
      for (const item of derivedTimings.repaired) {
        issues.push({ surah: n, ayah: v.verse_number, type: 'SEGMENT_TIMING_REPAIRED', detail: `kata posisi ${item.position}: segment upstream ${item.original_from_ms}-${item.original_to_ms} ms diperbaiki jadi ${item.from_ms}-${item.to_ms} ms` });
      }
      for (const item of derivedTimings.merged) {
        issues.push({ surah: n, ayah: v.verse_number, type: 'SEGMENT_MERGED', detail: `kata posisi ${item.position}: ${item.segment_count} segment digabung (segment posisi melebihi jumlah kata), timing ${item.from_ms}-${item.to_ms} ms` });
      }

      wordsTimingInterpolated += derivedTimings.interpolated.length;
      wordsTimingRepaired += derivedTimings.repaired.length;
      wordsSegmentsMerged += derivedTimings.merged.length;

      const words = v.words
        .filter((w) => w.char_type_name === 'word')
        .sort((a, b) => a.position - b.position)
        .map((w) => {
          const wordTrans = w.translation?.text ?? '';
          const wordTransLang = w.translation?.language_name ?? null;
          if (wordTransLang && wordTransLang !== 'indonesian') {
            issues.push({ surah: n, ayah: v.verse_number, type: 'WORD_TRANS_NOT_ID', detail: `kata ${w.position}: language=${wordTransLang}` });
          }
          // Potongan Audio Ayat Alafasy (Segments, Diturunkan Lewat
          // deriveWordTimings — Lihat Fungsi Itu) Tetap Dihitung Dan
          // Divalidasi: Ini Fallback Bila File wbw Kata Itu 404.
          const timing = derivedTimings.timings[w.position];
          if (!timing) {
            wordsTimingMissing++;
            issues.push({ surah: n, ayah: v.verse_number, type: 'SEGMENT_MISSING', detail: `kata posisi ${w.position} (${w.text_uthmani}) tanpa timing turunan` });
          } else {
            wordsWithTiming++;
          }
          // Audio Per Kata UTAMA: File wbw/ Quran.com (Qari Kata-Per-
          // Kata), Diambil Apa Adanya Dari API (w.audio_url) — JANGAN
          // Diturunkan Dari Position. Potongan Audio Ayat Alafasy
          // (audio_source + audio_from_ms/audio_to_ms) TETAP Disimpan
          // Sebagai Fallback Untuk Kata Yang File wbw-Nya 404.
          const wbwRel = w.audio_url ?? null;
          return {
            position: w.position,
            text_uthmani: w.text_uthmani,
            audio_url: wbwRel,
            audio_url_full: wbwRel ? AUDIO_CDN + wbwRel : null,
            audio_source: audioFull,
            audio_from_ms: timing ? timing.from_ms : null,
            audio_to_ms: timing ? timing.to_ms : null,
            translation_id: wordTrans,
            transliteration: w.transliteration?.text ?? null,
          };
        });

      const textUthmani = (v.text_uthmani ?? '').trim();
      const translation = cleanTranslation(v.translations?.[0]?.text ?? '');

      // Jumlah segment mentah boleh berbeda dari jumlah kata: segment
      // yang posisinya melebihi jumlah kata digabung ke kata sebelumnya
      // dan kata tanpa segment diinterpolasi (lihat deriveWordTimings).
      // Yang divalidasi di sini: tiap kata hasil turunan punya timing
      // valid dan terurut di dalam rentang audio ayat.
      const derivedList = derivedTimings.timings.slice(1);
      if (derivedList.some((t) => !t || !(Number.isInteger(t.from_ms) && Number.isInteger(t.to_ms) && t.from_ms >= 0 && t.from_ms < t.to_ms))) {
        issues.push({ surah: n, ayah: v.verse_number, type: 'TIMING_INVALID', detail: 'timing turunan kata tidak valid' });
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
      totalChunks += artiChunks.length;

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
        // scripts/downloadassets.mjs). audio_url CDN tetap ada
        // sebagai fallback. Nama file lokal = basename audio_url.
        // MP3 Juz 1-29 BELUM diunduh (diunduh agent lain langsung di PC);
        // path tetap ditulis mengikuti pola Juz 30.
        audio_local_path: audioRaw ? `/audio/alafasy/${audioRaw.split('/').pop()}` : null,
        segments,
      });
    }

    if (ayahs.length !== ch.verses_count) {
      issues.push({ surah: n, ayah: null, type: 'AYAH_COUNT', detail: `dapat ${ayahs.length}, metadata ${ch.verses_count}` });
    }

    // Verify Wbw URL For Each Word (HEAD Via HTTP/2).
    // audio_url Is Taken As-Is From The API (NEVER Derived From
    // Position — Proven File Numbers Can Skip, E.g. 19:6 Position 6
    // -> wbw/019_006_007.mp3). A 404 URL Is Marked wbw_missing:
    // That Word Still Sounds Via The Alafasy Segment Fallback
    // (Its Timing Was Already Validated Above). A URL Whose Status
    // Cannot Be Determined Is NOT Marked Missing — The Player Tries
    // It At Runtime First And Falls Back To The Segment If It Fails.
    const wbwPaths = [];
    for (const ayah of ayahs) {
      for (const word of ayah.words) if (word.audio_url) wbwPaths.push(word.audio_url);
    }
    const wbwStatuses = await verifyWbwUrls(wbwPaths);
    for (const ayah of ayahs) {
      for (const word of ayah.words) {
        if (!word.audio_url) {
          word.wbw_missing = true;
          wordsWbwMissing++;
          issues.push({ surah: n, ayah: ayah.number, type: 'WBW_URL_MISSING', detail: `kata posisi ${word.position} (${word.text_uthmani}) tanpa audio_url dari API — fallback segmen Alafasy` });
          continue;
        }
        const status = wbwStatuses.get(word.audio_url);
        if (status === 404) {
          word.wbw_missing = true;
          wordsWbwMissing++;
          issues.push({ surah: n, ayah: ayah.number, type: 'WBW_404', detail: `kata posisi ${word.position} (${word.text_uthmani}): ${word.audio_url} HTTP 404 — fallback segmen Alafasy` });
        } else if (status === 200) {
          wordsWithWbw++;
        } else {
          wordsWbwUnchecked++;
          issues.push({ surah: n, ayah: ayah.number, type: 'WBW_CHECK_FAILED', detail: `kata posisi ${word.position} (${word.text_uthmani}): ${word.audio_url} status tidak bisa dipastikan (status=${status}) — tidak ditandai hilang` });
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
      // Juz tempat surah dimulai (juz_number ayat pertama). Surah panjang
      // bisa merentang beberapa juz; field ini BUKAN daftar juz surah.
      juz: verses[0]?.juz_number ?? null,
      page_start: ch.pages?.[0] ?? null,
      audio_reciter: 'Mishary Rashid Alafasy (Quran.com reciter 7)',
      ayahs,
    };
    totalAyahs += ayahs.length;
    totalWords += doc.word_count;

    if (!Number.isInteger(doc.juz)) throw new Error(`surah ${n}: juz_number ayat pertama tidak ada di API`);
    const surahDirectory = path.join(QURAN_DATA_DIRECTORY, String(doc.juz).padStart(2, '0'));
    await mkdir(surahDirectory, { recursive: true });
    await writeFile(path.join(surahDirectory, fileName), JSON.stringify(doc, null, 2) + '\n', 'utf8');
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
      audio_per_word: 'File wbw/ Quran.com Per Kata (audio_url Relatif + audio_url_full CDN, Qari Kata-Per-Kata). Potongan Audio Ayat Alafasy Via Segments (audio_from_ms/audio_to_ms Per Kata, audio_source = audio_url Ayat) Tetap Disimpan Sebagai Fallback Untuk Kata Yang File wbw-Nya 404 (Ditandai wbw_missing: true, Dicek Via HEAD Saat Build).',
      tajweed: 'Quran.com API v4 quran/verses/uthmani_tajweed (Markup Per Ayat, Dipetakan Ke Kata Via scripts/tajweedmapping.mjs, Segmen Disimpan Per Kata Sebagai tajweed: [{text, tajweed_class}]).',
    },
    totals: {
      surahs: SURAHS.length,
      ayahs: totalAyahs,
      words: totalWords,
      arti_chunks: totalChunks,
      words_with_wbw_audio: wordsWithWbw,
      words_wbw_missing: wordsWbwMissing,
      words_wbw_unchecked: wordsWbwUnchecked,
      words_with_audio_timing: wordsWithTiming,
      words_timing_missing: wordsTimingMissing,
      words_timing_interpolated: wordsTimingInterpolated,
      words_timing_repaired: wordsTimingRepaired,
      words_segments_merged: wordsSegmentsMerged,
      words_tajweed_mapped: tajweedStatistics.mappedWords,
      words_with_tajweed: tajweedStatistics.coloredWords,
      words_tajweed_fallback: tajweedStatistics.unmappedWords,
    },
    issues,
  };
  /* Merge Into The Existing Report: Keep Other Surahs' Issues And Builds, Replace Only The Range Just Rebuilt. */
  const previousReport = await readFile(REPORT_PATH, 'utf8').then(JSON.parse, () => null);
  const isRebuilt = (surah) => surah >= FIRST_SURAH && surah <= LAST_SURAH;
  const builds = [
    ...(previousReport?.builds ?? []).filter((build) => !(isRebuilt(build.first_surah) && isRebuilt(build.last_surah))),
    { first_surah: FIRST_SURAH, last_surah: LAST_SURAH, generated_at: report.generated_at, totals: report.totals },
  ].sort((firstBuild, secondBuild) => firstBuild.first_surah - secondBuild.first_surah);
  const mergedTotals = {};
  for (const build of builds) for (const [key, value] of Object.entries(build.totals)) mergedTotals[key] = (mergedTotals[key] ?? 0) + value;
  const mergedReport = {
    ...report,
    totals: mergedTotals,
    builds,
    issues: [...(previousReport?.issues ?? []).filter((issue) => !isRebuilt(issue.surah)), ...issues]
      .sort((firstIssue, secondIssue) => firstIssue.surah - secondIssue.surah || (firstIssue.ayah ?? 0) - (secondIssue.ayah ?? 0)),
  };
  await writeFile(REPORT_PATH, JSON.stringify(mergedReport, null, 2) + '\n', 'utf8');

  // Close The wbw Verification HTTP/2 Session So The Process Can Exit
  // (An Open Session Holds The Node Event Loop Open).
  if (wbwHttp2Session) wbwHttp2Session.close();

  console.log('---');
  console.log(`Surah: ${SURAHS.length}, Ayat: ${totalAyahs}, Kata: ${totalWords}, Arti Chunks: ${totalChunks}`);
  console.log(`Kata Ber-Audio wbw: ${wordsWithWbw}, Kata wbw 404 (Fallback Segmen): ${wordsWbwMissing}, Kata Status wbw Tak Terperiksa: ${wordsWbwUnchecked}`);
  console.log(`Kata ber-timing audio: ${wordsWithTiming}, kata tanpa timing: ${wordsTimingMissing}`);
  console.log(`Kata Ber-Tajwid: ${tajweedStatistics.coloredWords}, Kata Tajwid Terpetakan: ${tajweedStatistics.mappedWords}, Kata Fallback Polos: ${tajweedStatistics.unmappedWords}`);
  console.log(`Kata timing interpolasi: ${wordsTimingInterpolated}, timing diperbaiki: ${wordsTimingRepaired}, segment digabung: ${wordsSegmentsMerged}`);
  console.log(`Issue validasi: ${issues.length}`);
  for (const i of issues) console.log(`  [${i.type}] ${i.surah}:${i.ayah ?? '-'} ${i.detail}`);
}

main().catch((e) => {
  console.error('BUILD GAGAL:', e);
  process.exit(1);
});
