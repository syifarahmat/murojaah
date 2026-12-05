// Download aset lokal Juz 30 untuk Murojaah (CDN sendiri nanti).
//   Audio per ayat : Mishary Rashid Alafasy (Quran.com reciter 7),
//                    128 kbps, 1 file MP3 per ayat, nama SSSAAA.mp3
//                    (contoh 114001.mp3 = surah 114 ayat 1).
//                    Daftar URL dibaca dari server/data/quran/30/*.json
//                    (field audio_url per ayat) — BUKAN hardcode.
//   Font           : KFGQPC Uthmanic Script Hafs v22 dari fonts.quran.ws
//                    (WOFF2 + TTF). Lisensi KFGQPC: gratis, tidak boleh
//                    dijual/dimodifikasi.
//   Teks Uthmani   : TIDAK diunduh di sini — sudah ada di
//                    server/data/quran/raw/quranuthmani.txt (Tanzil).
//
// Jalankan:  node scripts/downloadassetsjuz30.mjs
// Keluaran : public/audio/alafasy/NNNAAA.mp3 (564 file)
//            public/fonts/UthmanicHafs1Ver18.woff2
//            public/fonts/uthmanichafsv22.ttf
// Idempotent: file yang sudah ada dan ukurannya cocok (HEAD
// Content-Length) di-skip. Retry 2x per file, gagal = exit 1.
// MP3/font TIDAK untuk di-commit ke git (lihat .gitignore).

import { readdir, readFile, mkdir, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JSON_DIR = path.join(ROOT, 'server/data/quran/30');
const AUDIO_DIR = path.join(ROOT, 'public/audio/alafasy');
const FONT_DIR = path.join(ROOT, 'public/fonts');

const CONCURRENCY = 8;
const TIMEOUT_MS = 30_000;

const FONTS = [
  {
    // WOFF2: fonts.quran.ws .../uthmanic-hafs-v22.woff2 RUSAK di sumber
    // (mengembalikan halaman HTML "Page not found" GitHub, 302.290 byte —
    // bukan font; dicek 2026-12-05). Pengganti: WOFF2 resmi Quran.com /
    // Quran Foundation (dokumen API resmi Quran.com, "Integrating Quran
    // Font Rendering"): KFGQPC Uthmanic Script HAFS Ver18, keluarga font
    // yang sama, dipakai Quran.com sendiri untuk QPC Hafs.
    url: 'https://verses.quran.foundation/fonts/quran/hafs/uthmanic_hafs/UthmanicHafs1Ver18.woff2',
    file: 'UthmanicHafs1Ver18.woff2',
    magic: Buffer.from('wOF2', 'ascii'),
  },
  {
    // TTF v22 dari fonts.quran.ws — yang ini VALID (0x00010000).
    url: 'https://fonts.quran.ws/assets/fonts/uthmanic-hafs-v22.ttf',
    file: 'uthmanichafsv22.ttf',
    magic: Buffer.from([0x00, 0x01, 0x00, 0x00]),
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function isMp3Header(buf) {
  if (buf.length < 3) return false;
  if (buf.subarray(0, 3).toString('ascii') === 'ID3') return true;
  // Frame sync: 0xFF 0xFB / 0xF3 / 0xF2 (MPEG audio frame)
  return buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;
}

// Unduh satu URL ke dest (temp + rename). Retry 2x (total 3 percobaan).
// checkMagic: Buffer awal yang harus cocok (untuk font), atau 'mp3'.
async function downloadOne(url, dest, checkMagic, tries = 3) {
  let lastErr;
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
      const res = await fetch(url, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length === 0) throw new Error('file kosong (0 byte)');
      if (checkMagic === 'mp3') {
        if (!isMp3Header(buf)) throw new Error('header bukan MP3');
      } else if (checkMagic) {
        if (!buf.subarray(0, checkMagic.length).equals(checkMagic)) {
          throw new Error(`magic bytes tidak cocok (bukan ${checkMagic.toString('ascii') || 'TTF'})`);
        }
      }
      const tmp = `${dest}.tmp-${process.pid}`;
      await writeFile(tmp, buf);
      await rename(tmp, dest);
      return { bytes: buf.length, downloaded: true };
    } catch (e) {
      lastErr = e;
      if (attempt < tries) await sleep(1000 * attempt);
    }
  }
  throw lastErr;
}

// Ukuran remote via HEAD (untuk skip). null kalau tidak bisa dipastikan.
// Catatan: sebagian host (mis. fonts.quran.ws di balik Cloudflare)
// menghilangkan content-length pada HEAD — kalau begitu, coba GET dengan
// Range bytes=0-0 dan baca total dari header content-range.
async function remoteSize(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15_000);
  try {
    const res = await fetch(url, { method: 'HEAD', signal: ctrl.signal });
    if (res.ok) {
      const len = res.headers.get('content-length');
      if (len) return Number(len);
    }
  } catch {
    // lanjut ke fallback Range
  } finally {
    clearTimeout(timer);
  }
  try {
    const ctrl2 = new AbortController();
    const timer2 = setTimeout(() => ctrl2.abort(), 15_000);
    const res = await fetch(url, { headers: { Range: 'bytes=0-0' }, signal: ctrl2.signal });
    clearTimeout(timer2);
    const cr = res.headers.get('content-range'); // "bytes 0-0/<total>"
    const m = cr && cr.match(/\/(\d+)\s*$/);
    return m ? Number(m[1]) : null;
  } catch {
    return null;
  }
}

async function fileSize(p) {
  try {
    return (await stat(p)).size;
  } catch {
    return null;
  }
}

// Worker pool sederhana.
async function runPool(items, worker) {
  let idx = 0;
  let ok = 0;
  let skipped = 0;
  let failed = 0;
  let bytes = 0;
  const failures = [];
  const workers = Array.from({ length: CONCURRENCY }, async () => {
    while (idx < items.length) {
      const item = items[idx++];
      try {
        const r = await worker(item);
        if (r.skipped) skipped++;
        else {
          ok++;
          bytes += r.bytes;
        }
      } catch (e) {
        failed++;
        failures.push(`${item.label}: ${e.message}`);
      }
    }
  });
  await Promise.all(workers);
  return { ok, skipped, failed, bytes, failures };
}

async function main() {
  await mkdir(AUDIO_DIR, { recursive: true });
  await mkdir(FONT_DIR, { recursive: true });

  // ---- 1. Daftar audio dari JSON Juz 30 ----
  const files = (await readdir(JSON_DIR)).filter((f) => f.endsWith('.json')).sort();
  const audios = [];
  const seen = new Set();
  for (const f of files) {
    const d = JSON.parse(await readFile(path.join(JSON_DIR, f), 'utf8'));
    for (const ay of d.ayahs) {
      const url = ay.audio_url;
      if (!url || !url.startsWith('https://audio.qurancdn.com/Alafasy/mp3/')) {
        throw new Error(`${d.surah}:${ay.number}: audio_url tidak valid: ${url}`);
      }
      const name = url.split('/').pop();
      if (!/^\d{6}\.mp3$/.test(name)) throw new Error(`${d.surah}:${ay.number}: nama file aneh: ${name}`);
      if (seen.has(name)) throw new Error(`nama file ganda: ${name}`);
      seen.add(name);
      audios.push({ label: name, url, dest: path.join(AUDIO_DIR, name) });
    }
  }
  console.log(`Audio Juz 30 dari JSON: ${audios.length} file`);

  // ---- 2. Unduh audio (skip kalau sudah ada + ukuran cocok) ----
  const audioRes = await runPool(audios, async (item) => {
    const existing = await fileSize(item.dest);
    if (existing !== null && existing > 0) {
      const remote = await remoteSize(item.url);
      if (remote !== null && remote === existing) return { skipped: true };
    }
    const r = await downloadOne(item.url, item.dest, 'mp3');
    return r;
  });
  console.log(
    `Audio: ${audioRes.ok} diunduh, ${audioRes.skipped} sudah ada (skip), ${audioRes.failed} gagal — ${(audioRes.bytes / 1024 / 1024).toFixed(2)} MB diunduh sesi ini`,
  );
  for (const f of audioRes.failures) console.log(`  GAGAL: ${f}`);

  // ---- 3. Unduh font KFGQPC ----
  const fontRes = await runPool(
    FONTS.map((f) => ({ label: f.file, url: f.url, dest: path.join(FONT_DIR, f.file), magic: f.magic })),
    async (item) => {
      const existing = await fileSize(item.dest);
      if (existing !== null && existing > 0) {
        const remote = await remoteSize(item.url);
        if (remote !== null && remote === existing) return { skipped: true };
      }
      return downloadOne(item.url, item.dest, item.magic);
    },
  );
  console.log(`Font: ${fontRes.ok} diunduh, ${fontRes.skipped} sudah ada (skip), ${fontRes.failed} gagal`);
  for (const f of fontRes.failures) console.log(`  GAGAL: ${f}`);
  for (const f of FONTS) {
    const s = await fileSize(path.join(FONT_DIR, f.file));
    console.log(`  ${f.file}: ${s === null ? 'HILANG' : (s / 1024).toFixed(1) + ' KB'}`);
  }

  // ---- 4. Ringkasan akhir dari disk ----
  const onDisk = (await readdir(AUDIO_DIR)).filter((f) => f.endsWith('.mp3')).sort();
  let totalBytes = 0;
  let zero = 0;
  for (const f of onDisk) {
    const s = await fileSize(path.join(AUDIO_DIR, f));
    totalBytes += s ?? 0;
    if (!s) zero++;
  }
  console.log('---');
  console.log(`MP3 di disk: ${onDisk.length}/564, ukuran 0 byte: ${zero}`);
  console.log(`Total audio Juz 30: ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`Perkiraan full Quran (6236 ayat, rata-rata ${(totalBytes / onDisk.length / 1024).toFixed(1)} KB/ayat): ${(((totalBytes / onDisk.length) * 6236) / 1024 / 1024 / 1024).toFixed(2)} GB — angka ini MEREMEHKAN karena ayat Juz 30 pendek; set EveryAyah 128 kbps lengkap ~1,6 GB (6.348 file). JANGAN diunduh di sini, Juz 30 saja.`);

  if (audioRes.failed || fontRes.failed || onDisk.length !== 564 || zero) {
    console.error('SELESAI DENGAN MASALAH — lihat daftar gagal di atas.');
    process.exit(1);
  }
  console.log('SELESAI: semua aset Juz 30 lengkap.');
}

main().catch((e) => {
  console.error('DOWNLOAD GAGAL:', e);
  process.exit(1);
});
