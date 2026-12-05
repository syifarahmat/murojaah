// Validasi seed Juz 30 (TIDAK menulis ke SQLite — fokus ke JSON yang benar).
// Membaca server/data/quran/30/*.json + raw Tanzil, lalu memeriksa:
//   - 37 file surah 78-114, total 564 ayat
//   - tiap ayat: text_uthmani == gabungan kata (harus SAMA PERSIS),
//     translation_id terisi, translation_source == 'quran.com:33 Kemenag',
//     arti_chunks kalau digabung kembali == terjemahan ayat (tanpa kutip),
//     audio ayat + segments mencakup semua kata
//   - tiap kata: posisi berurutan, audio per kata UTAMA = file wbw/
//     Quran.com (audio_url relatif wbw/... + audio_url_full CDN lengkap,
//     diambil apa adanya dari API — JANGAN diturunkan dari position),
//     translation_id terisi. Kata yang file wbw-nya 404 ditandai
//     wbw_missing: true — itu PERINGATAN, bukan error: kata itu memakai
//     fallback potongan audio ayat Alafasy (audio_source == audio_url
//     ayat, audio_from_ms < audio_to_ms, cocok dengan segments ayat),
//     yang tetap divalidasi untuk SEMUA kata.
//   - cross-check ternormalisasi vs Tanzil mentah (peringatan, bukan error:
//     ada 1 varian upstream yang diketahui, lihat README.md)
//
// Jalankan:  node scripts/seedquranjuz30.mjs
// Keluar 1 kalau ada error keras; 0 kalau hanya peringatan.

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TAJWEED_CLASS_NAMES } from './tajweedmapping.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'server/data/quran/30');
const RAW_TANZIL = path.join(ROOT, 'server/data/quran/raw/quranuthmani.txt');

const AUDIO_CDN = 'https://audio.qurancdn.com/';
const EXPECTED_SURAHS = Array.from({ length: 37 }, (_, i) => 78 + i);

const NORM_REMOVE = /[\u0640\u06ED\u06E2\u06DA\u06D6\u06DC\u06DE\u06E9\u06D7\u06DB]/g;
const normalizeArabic = (s) =>
  (s ?? '')
    .normalize('NFC')
    .replace(NORM_REMOVE, '')
    .replace(/\s+/g, ' ')
    .trim();

const errors = [];
const warnings = [];
let totalAyahs = 0;
let totalWords = 0;
let wordsWithTiming = 0;
let wordsWithWbw = 0;
let wordsWbwMissing = 0;
let wordsWithTajweed = 0;
let wordsTajweedFallback = 0;
let wordsTajweedPlain = 0;
let unmappedTajweedWords = new Set();

async function main() {
  // --- Laporan cakupan tajwid (daftar kata yang memang tidak terpetakan) ---
  // Kata tanpa field tajweed ada dua macam: terpetakan tapi polos (tidak
  // ada segmen berwarna — normal, ~36% kata) dan gagal dipetakan (varian
  // upstream — hanya 5 kata di seluruh Quran). Laporan ini yang membedakan.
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
    warnings.push('laporan tajwid validationtajweed.json tidak ditemukan — kata tanpa tajweed dihitung polos');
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

  const files = (await readdir(DIR)).filter((f) => f.endsWith('.json')).sort();
  const seenSurahs = [];
  for (const f of files) {
    const d = JSON.parse(await readFile(path.join(DIR, f), 'utf8'));
    seenSurahs.push(d.surah);
    if (d.juz !== 30) errors.push(`${f}: juz=${d.juz}, harus 30`);
    if (d.ayah_count !== d.ayahs.length) errors.push(`${f}: ayah_count=${d.ayah_count} != ${d.ayahs.length}`);
    totalAyahs += d.ayahs.length;

    for (const ay of d.ayahs) {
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
      if (!Array.isArray(ay.segments) || ay.segments.length !== ay.words.length) {
        errors.push(`${d.surah}:${ay.number}: segments (${ay.segments?.length}) != kata (${ay.words.length})`);
      } else if (JSON.stringify(ay.segments.map((s) => s[1])) !== JSON.stringify(ay.words.map((w) => w.position))) {
        errors.push(`${d.surah}:${ay.number}: segments tidak mencakup semua posisi kata`);
      }
      // cross-check Tanzil (peringatan)
      const tz = tanzil.get(`${d.surah}:${ay.number}`);
      if (tz === undefined) warnings.push(`${d.surah}:${ay.number}: ayat tidak ada di Tanzil`);
      else if (normalizeArabic(stripBasmalah(d.surah, ay.number, tz)) !== normalizeArabic(ay.text_uthmani_verse ?? ay.text_uthmani)) {
        warnings.push(`${d.surah}:${ay.number}: Tanzil != text_uthmani_verse (setelah normalisasi)`);
      }

      for (const w of ay.words) {
        totalWords++;
        if (w.position !== ay.words.indexOf(w) + 1) errors.push(`${d.surah}:${ay.number}: posisi kata tidak berurutan`);
        // Audio per kata UTAMA = file wbw/ Quran.com: audio_url relatif
        // (wbw/...) + audio_url_full (CDN lengkap) — keduanya wajib ada
        // dan konsisten, kecuali kata yang ditandai wbw_missing: itu
        // PERINGATAN, bukan error: file wbw-nya 404 (atau API tidak
        // mengembalikan audio_url) dan kata itu memakai fallback
        // potongan audio ayat Alafasy, yang timing-nya tetap
        // divalidasi di bawah.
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
        // Audio per kata fallback = potongan audio ayat Alafasy via
        // segments (wajib valid untuk SEMUA kata, termasuk yang wbw-nya
        // ada — pemutar fallback ke sini bila file wbw gagal diputar).
        if (w.audio_source !== ay.audio_url) {
          errors.push(`${d.surah}:${ay.number} kata ${w.position}: audio_source != audio_url ayat`);
        }
        if (!Number.isInteger(w.audio_from_ms) || !Number.isInteger(w.audio_to_ms) || w.audio_from_ms < 0 || w.audio_from_ms >= w.audio_to_ms) {
          errors.push(`${d.surah}:${ay.number} kata ${w.position}: timing tidak valid (from=${w.audio_from_ms} to=${w.audio_to_ms})`);
        } else {
          const seg = ay.segments.find((s) => s[1] === w.position);
          if (!seg || seg[2] !== w.audio_from_ms || seg[3] !== w.audio_to_ms) {
            errors.push(`${d.surah}:${ay.number} kata ${w.position}: timing tidak cocok dengan segments ayat`);
          } else wordsWithTiming++;
        }
        if (!w.translation_id) errors.push(`${d.surah}:${ay.number} kata ${w.position}: translation_id kosong`);
        if (w.transliteration === null || w.transliteration === undefined) {
          warnings.push(`${d.surah}:${ay.number} kata ${w.position}: transliteration kosong`);
        }
        // Tajwid: segmen harus merekonstruksi persis text_uthmani kata,
        // class harus dikenal; kata tanpa field tajweed = fallback polos
        // (peringatan, bukan error: ada varian upstream yang tidak bisa
        // dipetakan, lihat README.md).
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

  console.log(`Surah: ${seenSurahs.length}/37, Ayat: ${totalAyahs}/564, Kata: ${totalWords}`);
  console.log(`Kata ber-audio wbw: ${wordsWithWbw}/${totalWords}, kata wbw 404 (fallback segmen): ${wordsWbwMissing}`);
  console.log(`Kata ber-timing audio: ${wordsWithTiming}/${totalWords}`);
  console.log(`Kata ber-tajwid: ${wordsWithTajweed}/${totalWords} (${((wordsWithTajweed / totalWords) * 100).toFixed(2)}%), kata terpetakan polos: ${wordsTajweedPlain}, kata fallback polos: ${wordsTajweedFallback}`);
  console.log(`Error: ${errors.length}, Peringatan: ${warnings.length}`);
  for (const e of errors) console.log(`  ERROR: ${e}`);
  for (const w of warnings) console.log(`  WARN: ${w}`);
  if (errors.length) process.exit(1);
}

main().catch((e) => {
  console.error('VALIDASI GAGAL:', e);
  process.exit(1);
});
