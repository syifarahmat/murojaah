// Validasi Seed Juz 1-29 (TIDAK Menulis Ke SQLite — Fokus Ke JSON Yang Benar).
// Membaca server/data/quran/01/*.json Sampai 29/*.json + Raw Tanzil, Lalu Memeriksa:
//   - 77 File Surah 1-77, Total 5672 Ayat, 75121 Kata
//   - Tiap Ayat: text_uthmani == Gabungan Kata (Harus SAMA PERSIS),
//     translation_id Terisi, translation_source == 'quran.com:33 Kemenag',
//     arti_chunks Kalau Digabung Kembali == Terjemahan Ayat (Tanpa Kutip),
//     Audio Ayat + Segments Ayat Tersimpan
//   - Tiap Kata: Posisi Berurutan, Audio Per Kata UTAMA = File wbw/
//     Quran.com (audio_url Relatif wbw/... + audio_url_full CDN Lengkap,
//     Diambil Apa Adanya Dari API — JANGAN Diturunkan Dari Position),
//     translation_id Terisi. Kata Yang File wbw-Nya 404 Ditandai
//     wbw_missing: true — Itu PERINGATAN, Bukan Error: Kata Itu Memakai
//     Fallback Potongan Audio Ayat Alafasy (audio_source == audio_url
//     Ayat, audio_from_ms < audio_to_ms, SAMA PERSIS Dengan Timing
//     Turunan Dari Segments Ayat Lewat deriveWordTimings — Segment
//     Mentah, Segment Degenerate Yang Diperbaiki, Segment Ekstra Yang
//     Digabung, Dan Kata Tanpa Segment Yang Diinterpolasi), Yang Tetap
//     Divalidasi Untuk SEMUA Kata.
//   - Cross-Check Ternormalisasi Vs Tanzil Mentah (Peringatan, Bukan Error:
//     Ada Varian Upstream Yang Diketahui, Lihat README.md) + Cross-Check
//     Jumlah Kata Per Ayat Vs Jumlah Kata Teks Tanzil (Peringatan).
//
// Jalankan:  node scripts/seedquranjuz129.mjs
// Keluar 1 Kalau Ada Error Keras; 0 Kalau Hanya Peringatan.
// Pola Yang Sama Persis Dengan scripts/seedquranjuz30.mjs.

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TAJWEED_CLASS_NAMES } from './tajweedmapping.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const QURAN_DATA_DIRECTORY = path.join(ROOT, 'server/data/quran');
const JUZ_DIRECTORY_COUNT = 29;
const RAW_TANZIL = path.join(ROOT, 'server/data/quran/raw/quranuthmani.txt');

const AUDIO_CDN = 'https://audio.qurancdn.com/';
const EXPECTED_SURAHS = Array.from({ length: 77 }, (_, i) => 1 + i);
const EXPECTED_AYAHS = 5672;
const EXPECTED_WORDS = 75121;

const NORM_REMOVE = /[\u0640\u06ED\u06E2\u06DA\u06D6\u06D7\u06D8\u06D9\u06DC\u06DE\u06E9\u06DB]/g;
const normalizeArabic = (s) =>
  (s ?? '')
    .normalize('NFC')
    .replace(NORM_REMOVE, '')
    .replace(/\s+/g, ' ')
    .trim();

// Derive Per-Word Audio Timing From The Verse Raw Segments Array.
// Salinan aturan yang sama seperti scripts/buildquranjuz129.mjs
// (deriveWordTimings): segment ekstra (posisi melebihi jumlah kata)
// digabung ke kata sebelumnya, segment degenerate diperbaiki (tukar
// bila terbalik, +10 ms bila nol), kata tanpa segment diinterpolasi
// dari celah antar segment. Validator menghitung ulang timing ini
// dari field `segments` yang tersimpan dan membandingkannya persis
// dengan audio_from_ms/audio_to_ms tiap kata.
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

const errors = [];
const warnings = [];
let totalAyahs = 0;
let totalWords = 0;
let totalChunks = 0;
let wordsWithTiming = 0;
let wordsTimingInterpolated = 0;
let wordsTimingRepaired = 0;
let wordsSegmentsMerged = 0;
let wordsWithWbw = 0;
let wordsWbwMissing = 0;
let wordsWithTajweed = 0;
let wordsTajweedFallback = 0;
let wordsTajweedPlain = 0;
let unmappedTajweedWords = new Set();

async function main() {
  // --- Laporan Cakupan Tajwid (Daftar Kata Yang Memang Tidak Terpetakan) ---
  // Kata Tanpa Field tajweed Ada Dua Macam: Terpetakan Tapi Polos (Tidak
  // Ada Segmen Berwarna — Normal, ~36% Kata) Dan Gagal Dipetakan (Varian
  // Upstream — Hanya 5 Kata Di Seluruh Quran). Laporan Ini Yang Membedakan.
  try {
    const tajweedReport = JSON.parse(await readFile(path.join(ROOT, 'server/data/quran/validationtajweed.json'), 'utf8'));
    for (const surahEntry of tajweedReport.surahs ?? []) {
      for (const fallbackAyah of surahEntry.fallbackAyahs ?? []) {
        for (const position of fallbackAyah.unmappedWordPositions ?? []) {
          unmappedTajweedWords.add(`${surahEntry.surah}:${fallbackAyah.ayah}:${position}`);
        }
      }
    }
  } catch {
    warnings.push('Laporan Tajwid validationtajweed.json Tidak Ditemukan — Kata Tanpa Tajweed Dihitung Polos');
  }

  // --- Tanzil mentah (pembanding) ---
  const raw = await readFile(RAW_TANZIL, 'utf8');
  const tanzil = new Map();
  for (const line of raw.split('\n')) {
    const m = line.match(/^(\d+)\|(\d+)\|(.*)$/);
    if (m) tanzil.set(`${m[1]}:${m[2]}`, m[3]);
  }
  const basmalah = tanzil.get('1:1');
  const basmalahVariants = [basmalah, basmalah.slice(0, 1) + 'ّ' + basmalah.slice(1)];
  const stripBasmalah = (surah, ayah, text) => {
    if (ayah === 1 && surah !== 1 && surah !== 9 && basmalah) {
      for (const prefix of basmalahVariants) {
        if (prefix && text.startsWith(prefix)) return text.slice(prefix.length).trim();
      }
    }
    return text;
  };

  /* Collect The Surah Files From The Juz 1 To 29 Folders, One Folder Per Juz. */
  const files = [];
  for (let juzNumber = 1; juzNumber <= JUZ_DIRECTORY_COUNT; juzNumber++) {
    const juzDirectory = path.join(QURAN_DATA_DIRECTORY, String(juzNumber).padStart(2, '0'));
    const juzFiles = (await readdir(juzDirectory)).filter((fileName) => fileName.endsWith('.json')).sort();
    for (const fileName of juzFiles) {
      files.push({ directory: juzDirectory, name: fileName, juz: juzNumber });
    }
  }
  files.sort((firstFile, secondFile) => firstFile.name.localeCompare(secondFile.name));
  const seenSurahs = [];
  for (const f of files) {
    const d = JSON.parse(await readFile(path.join(f.directory, f.name), 'utf8'));
    seenSurahs.push(d.surah);
    if (d.juz !== f.juz) errors.push(`${f.name}: juz=${d.juz}, harus ${f.juz} (folder tempat surah dimulai)`);
    if (d.ayah_count !== d.ayahs.length) errors.push(`${f.name}: ayah_count=${d.ayah_count} != ${d.ayahs.length}`);
    if (d.word_count !== d.ayahs.reduce((s, a) => s + a.words.length, 0)) errors.push(`${f.name}: word_count=${d.word_count} != jumlah kata ayat`);
    totalAyahs += d.ayahs.length;

    for (const ay of d.ayahs) {
      totalChunks += ay.arti_chunks?.length ?? 0;
      // teks ayat == gabungan kata (invarian utama game)
      const joined = ay.words.map((w) => w.text_uthmani).join(' ');
      if (joined !== ay.text_uthmani) errors.push(`${d.surah}:${ay.number}: text_uthmani != gabungan kata`);
      if (!ay.translation_id) errors.push(`${d.surah}:${ay.number}: translation_id kosong`);
      if (ay.translation_source !== 'quran.com:33 Kemenag') {
        errors.push(`${d.surah}:${ay.number}: translation_source=${ay.translation_source}`);
      }
      if (ay.arti_chunks.join(' ') !== ay.translation_id.replace(/"/g, '').replace(/\s+/g, ' ').trim()) {
        errors.push(`${d.surah}:${ay.number}: arti_chunks tidak merekonstruksi terjemahan ayat`);
      }
      if (!ay.audio_url || !ay.audio_url.startsWith(AUDIO_CDN + 'Alafasy/mp3/')) {
        errors.push(`${d.surah}:${ay.number}: audio_url ayat tidak valid`);
      }
      // Aset lokal: path harus '/audio/alafasy/SSSAAA.mp3' dengan nama
      // file yang sama seperti basename audio_url CDN (fallback).
      const expectedLocal = `/audio/alafasy/${ay.audio_url ? ay.audio_url.split('/').pop() : ''}`;
      if (ay.audio_local_path !== expectedLocal) {
        errors.push(`${d.surah}:${ay.number}: audio_local_path=${ay.audio_local_path}, harus ${expectedLocal}`);
      }
      if (!Array.isArray(ay.segments) || ay.segments.some((s) => !Array.isArray(s) || s.length < 4)) {
        errors.push(`${d.surah}:${ay.number}: segments ayat tidak valid`);
      }
      // Timing tiap kata harus sama persis dengan turunan dari segments
      // ayat (lihat deriveWordTimings): segment mentah, segment
      // degenerate yang diperbaiki, segment ekstra yang digabung, dan
      // kata tanpa segment yang diinterpolasi — semuanya terhitung ulang.
      const derivedTimings = deriveWordTimings(ay.segments ?? [], ay.words.length);
      wordsTimingInterpolated += derivedTimings.interpolated.length;
      wordsTimingRepaired += derivedTimings.repaired.length;
      wordsSegmentsMerged += derivedTimings.merged.length;
      // cross-check Tanzil (peringatan)
      const tz = tanzil.get(`${d.surah}:${ay.number}`);
      if (tz === undefined) warnings.push(`${d.surah}:${ay.number}: ayat tidak ada di Tanzil`);
      else {
        const tzStripped = stripBasmalah(d.surah, ay.number, tz);
        if (normalizeArabic(tzStripped) !== normalizeArabic(ay.text_uthmani_verse ?? ay.text_uthmani)) {
          warnings.push(`${d.surah}:${ay.number}: Tanzil != text_uthmani_verse (setelah normalisasi)`);
        }
        const tanzilWordCount = tzStripped.split(/\s+/).filter(Boolean).length;
        if (tanzilWordCount !== ay.words.length) {
          warnings.push(`${d.surah}:${ay.number}: jumlah kata Tanzil=${tanzilWordCount} != kata Quran.com=${ay.words.length}`);
        }
      }

      for (const w of ay.words) {
        totalWords++;
        if (w.position !== ay.words.indexOf(w) + 1) errors.push(`${d.surah}:${ay.number}: posisi kata tidak berurutan`);
        // Audio Per Kata UTAMA = File wbw/ Quran.com: audio_url Relatif
        // (wbw/...) + audio_url_full (CDN Lengkap) — Keduanya Wajib Ada
        // Dan Konsisten, Kecuali Kata Yang Ditandai wbw_missing: Itu
        // PERINGATAN, Bukan Error: File wbw-Nya 404 (Atau API Tidak
        // Mengembalikan audio_url) Dan Kata Itu Memakai Fallback
        // Potongan Audio Ayat Alafasy, Yang Timing-Nya Tetap
        // Divalidasi Di Bawah.
        if (w.wbw_missing === true) {
          wordsWbwMissing++;
          if (typeof w.audio_url === 'string' && w.audio_url) {
            warnings.push(`${d.surah}:${ay.number} kata ${w.position}: file wbw 404 (${w.audio_url}) — fallback potongan audio ayat Alafasy`);
            if (w.audio_url_full !== AUDIO_CDN + w.audio_url) {
              errors.push(`${d.surah}:${ay.number} kata ${w.position}: audio_url_full=${w.audio_url_full}, harus ${AUDIO_CDN + w.audio_url}`);
            }
          } else {
            warnings.push(`${d.surah}:${ay.number} kata ${w.position}: tanpa audio_url wbw dari API — fallback potongan audio ayat Alafasy`);
          }
        } else if (w.wbw_missing !== undefined) {
          errors.push(`${d.surah}:${ay.number} kata ${w.position}: wbw_missing harus true atau tidak ada, bukan ${w.wbw_missing}`);
        } else if (typeof w.audio_url !== 'string' || !w.audio_url.startsWith('wbw/') || !w.audio_url.endsWith('.mp3')) {
          errors.push(`${d.surah}:${ay.number} kata ${w.position}: audio_url wbw tidak valid: ${w.audio_url}`);
        } else if (w.audio_url_full !== AUDIO_CDN + w.audio_url) {
          errors.push(`${d.surah}:${ay.number} kata ${w.position}: audio_url_full=${w.audio_url_full}, harus ${AUDIO_CDN + w.audio_url}`);
        } else {
          wordsWithWbw++;
        }
        // Audio Per Kata Fallback = Potongan Audio Ayat Alafasy Via
        // Segments (Wajib Valid Untuk SEMUA Kata, Termasuk Yang wbw-Nya
        // Ada — Pemutar Fallback Ke Sini Bila File wbw Gagal Diputar).
        if (w.audio_source !== ay.audio_url) {
          errors.push(`${d.surah}:${ay.number} kata ${w.position}: audio_source != audio_url ayat`);
        }
        if (!Number.isInteger(w.audio_from_ms) || !Number.isInteger(w.audio_to_ms) || w.audio_from_ms < 0 || w.audio_from_ms >= w.audio_to_ms) {
          errors.push(`${d.surah}:${ay.number} kata ${w.position}: timing tidak valid (from=${w.audio_from_ms} to=${w.audio_to_ms})`);
        } else {
          const expectedTiming = derivedTimings.timings[w.position];
          if (!expectedTiming || expectedTiming.from_ms !== w.audio_from_ms || expectedTiming.to_ms !== w.audio_to_ms) {
            errors.push(`${d.surah}:${ay.number} kata ${w.position}: timing tidak cocok dengan turunan segments ayat (turunan=${expectedTiming ? `${expectedTiming.from_ms}-${expectedTiming.to_ms}` : 'tidak ada'}, tersimpan=${w.audio_from_ms}-${w.audio_to_ms})`);
          } else wordsWithTiming++;
        }
        if (!w.translation_id) errors.push(`${d.surah}:${ay.number} kata ${w.position}: translation_id kosong`);
        if (w.transliteration === null || w.transliteration === undefined) {
          warnings.push(`${d.surah}:${ay.number} kata ${w.position}: transliteration kosong`);
        }
        // Tajwid: Segmen Harus Merekonstruksi Persis text_uthmani Kata,
        // Class Harus Dikenal; Kata Tanpa Field tajweed = Fallback Polos
        // (Peringatan, Bukan Error: Ada Varian Upstream Yang Tidak Bisa
        // Dipetakan, Lihat README.md).
        if (w.tajweed === undefined) {
          if (unmappedTajweedWords.has(`${d.surah}:${ay.number}:${w.position}`)) {
            wordsTajweedFallback++;
            warnings.push(`${d.surah}:${ay.number} kata ${w.position}: tanpa segmen tajwid — tampil polos (fallback, varian upstream)`);
          } else {
            wordsTajweedPlain++;
          }
        } else if (!Array.isArray(w.tajweed)) {
          errors.push(`${d.surah}:${ay.number} kata ${w.position}: tajweed bukan array`);
        } else {
          const joinedSegments = w.tajweed.map((segment) => segment.text ?? '').join('');
          if (joinedSegments !== w.text_uthmani) {
            errors.push(`${d.surah}:${ay.number} kata ${w.position}: segmen tajwid tidak merekonstruksi text_uthmani`);
          }
          let coloredSegments = 0;
          for (const segment of w.tajweed) {
            if (typeof segment.text !== 'string') {
              errors.push(`${d.surah}:${ay.number} kata ${w.position}: segmen tajwid tanpa text`);
            }
            if (segment.tajweed_class !== null && !TAJWEED_CLASS_NAMES.has(segment.tajweed_class)) {
              errors.push(`${d.surah}:${ay.number} kata ${w.position}: class tajwid tidak dikenal: ${segment.tajweed_class}`);
            }
            if (segment.tajweed_class !== null) coloredSegments++;
          }
          if (coloredSegments > 0) wordsWithTajweed++;
          else wordsTajweedPlain++;
        }
      }
    }
  }

  for (const n of EXPECTED_SURAHS) {
    if (!seenSurahs.includes(n)) errors.push(`surah ${n} tidak ada filenya`);
  }
  if (totalAyahs !== EXPECTED_AYAHS) errors.push(`total ayat=${totalAyahs}, harus ${EXPECTED_AYAHS}`);
  if (totalWords !== EXPECTED_WORDS) errors.push(`total kata=${totalWords}, harus ${EXPECTED_WORDS}`);

  console.log(`Surah: ${seenSurahs.length}/77, Ayat: ${totalAyahs}/${EXPECTED_AYAHS}, Kata: ${totalWords}/${EXPECTED_WORDS}, Arti Chunks: ${totalChunks}`);
  console.log(`Kata Ber-Audio wbw: ${wordsWithWbw}/${totalWords}, Kata wbw 404 (Fallback Segmen): ${wordsWbwMissing}`);
  console.log(`Kata ber-timing audio: ${wordsWithTiming}/${totalWords} (interpolasi: ${wordsTimingInterpolated}, diperbaiki: ${wordsTimingRepaired}, segment digabung: ${wordsSegmentsMerged})`);
  console.log(`Kata Ber-Tajwid: ${wordsWithTajweed}/${totalWords} (${((wordsWithTajweed / totalWords) * 100).toFixed(2)}%), Kata Terpetakan Polos: ${wordsTajweedPlain}, Kata Fallback Polos: ${wordsTajweedFallback}`);
  console.log(`Error: ${errors.length}, Peringatan: ${warnings.length}`);
  for (const e of errors) console.log(`  ERROR: ${e}`);
  for (const w of warnings) console.log(`  WARN: ${w}`);
  if (errors.length) process.exit(1);
}

main().catch((e) => {
  console.error('VALIDASI GAGAL:', e);
  process.exit(1);
});
