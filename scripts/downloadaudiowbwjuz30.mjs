// Download audio per kata wbw/ Juz 30 untuk Murojaah (CDN sendiri nanti).
//   Audio per kata : file wbw/ Quran.com (qari kata-per-kata), 1 file MP3
//                    per kata, nama SSS_AAA_PPP.mp3 (contoh
//                    079_001_001.mp3 = surah 79 ayat 1 kata 1).
//                    Daftar URL dibaca dari server/data/quran/30/*.json
//                    (field audio_url_full per kata) — BUKAN hardcode
//                    dan BUKAN diturunkan dari position (nomor file bisa
//                    melompat, mis. 19:6 posisi 6 -> wbw/019_006_007.mp3).
//                    Kata yang file wbw-nya 404 (ditandai wbw_missing:
//                    true di JSON) TIDAK diunduh — kata itu memakai
//                    fallback potongan audio ayat Alafasy.
//   Audio per ayat : TIDAK diunduh di sini — lihat
//                    scripts/downloadassetsjuz30.mjs (sudah ada di PC).
//
// Jalankan:  node scripts/downloadaudiowbwjuz30.mjs
// Keluaran : public/audio/wbw/SSS_AAA_PPP.mp3 (2288 file, 20 kata 404
//            tidak ada filenya)
// Idempotent: file yang sudah ada dan ukurannya > 0 di-skip (unduhan
//            memakai temp + rename, jadi file final tidak pernah
//            setengah). Retry 3x per file, gagal = exit 1.
// MP3 TIDAK untuk di-commit ke git (lihat .gitignore).
// Audio tinggal di PC (lihat AGENTS.md §22.10): unduh dulu di VM,
// pindah ke PC via tar pipe, verifikasi, baru hapus dari VM.

import { readdir, readFile, mkdir, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JSON_DIR = path.join(ROOT, 'server/data/quran/30');
const AUDIO_DIR = path.join(ROOT, 'public/audio/wbw');

const CONCURRENCY = 8;
const TIMEOUT_MS = 30_000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function isMp3Header(buf) {
  if (buf.length < 3) return false;
  if (buf.subarray(0, 3).toString('ascii') === 'ID3') return true;
  // Frame sync: 0xFF 0xFB / 0xF3 / 0xF2 (MPEG audio frame)
  return buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;
}

// Unduh satu URL ke dest (temp + rename). Retry 3x (total 4 percobaan).
async function downloadOne(url, dest, tries = 4) {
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
      if (!isMp3Header(buf)) throw new Error('header bukan MP3');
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

  // ---- 1. Daftar audio wbw dari JSON Juz 30 ----
  const files = (await readdir(JSON_DIR)).filter((f) => f.endsWith('.json')).sort();
  const audios = [];
  const seen = new Set();
  let wbwMissingCount = 0;
  for (const f of files) {
    const d = JSON.parse(await readFile(path.join(JSON_DIR, f), 'utf8'));
    for (const ay of d.ayahs) {
      for (const w of ay.words) {
        // Kata 404 tidak punya file wbw — lewati (fallback segmen).
        if (w.wbw_missing === true) {
          wbwMissingCount++;
          continue;
        }
        const url = w.audio_url_full;
        if (!url || !url.startsWith('https://audio.qurancdn.com/wbw/')) {
          throw new Error(`${d.surah}:${ay.number} kata ${w.position}: audio_url_full tidak valid: ${url}`);
        }
        const name = url.split('/').pop();
        if (!/^\d{3}_\d{3}_\d{3}\.mp3$/.test(name)) {
          throw new Error(`${d.surah}:${ay.number} kata ${w.position}: nama file aneh: ${name}`);
        }
        if (seen.has(name)) throw new Error(`nama file ganda: ${name}`);
        seen.add(name);
        audios.push({ label: name, url, dest: path.join(AUDIO_DIR, name) });
      }
    }
  }
  console.log(`Audio wbw Juz 30 dari JSON: ${audios.length} file (${wbwMissingCount} kata 404 dilewati)`);

  // ---- 2. Unduh audio (skip kalau sudah ada + ukuran > 0) ----
  const audioRes = await runPool(audios, async (item) => {
    const existing = await fileSize(item.dest);
    if (existing !== null && existing > 0) return { skipped: true };
    return downloadOne(item.url, item.dest);
  });
  console.log(
    `Audio: ${audioRes.ok} diunduh, ${audioRes.skipped} sudah ada (skip), ${audioRes.failed} gagal — ${(audioRes.bytes / 1024 / 1024).toFixed(2)} MB diunduh sesi ini`,
  );
  for (const f of audioRes.failures) console.log(`  GAGAL: ${f}`);

  // ---- 3. Ringkasan akhir dari disk + cek header MP3 acak ----
  const onDisk = (await readdir(AUDIO_DIR)).filter((f) => f.endsWith('.mp3')).sort();
  let totalBytes = 0;
  let zero = 0;
  for (const f of onDisk) {
    const s = await fileSize(path.join(AUDIO_DIR, f));
    totalBytes += s ?? 0;
    if (!s) zero++;
  }
  // Cek header MP3 pada 5 file acak (bukan cuma ukuran).
  const sample = [...onDisk].sort(() => Math.random() - 0.5).slice(0, 5);
  let badHeader = 0;
  for (const f of sample) {
    const buf = await readFile(path.join(AUDIO_DIR, f));
    const okHeader = isMp3Header(buf);
    console.log(`  sampel ${f}: ${(buf.length / 1024).toFixed(1)} KB, header MP3 ${okHeader ? 'OK' : 'RUSAK'}`);
    if (!okHeader) badHeader++;
  }
  console.log('---');
  console.log(`MP3 wbw di disk: ${onDisk.length}/${audios.length}, ukuran 0 byte: ${zero}, header rusak (sampel): ${badHeader}`);
  console.log(`Total audio wbw Juz 30: ${(totalBytes / 1024 / 1024).toFixed(2)} MB (rata-rata ${(totalBytes / Math.max(1, onDisk.length) / 1024).toFixed(1)} KB/kata)`);

  if (audioRes.failed || onDisk.length !== audios.length || zero || badHeader) {
    console.error('SELESAI DENGAN MASALAH — lihat daftar gagal di atas.');
    process.exit(1);
  }
  console.log('SELESAI: semua audio wbw Juz 30 lengkap.');
}

main().catch((e) => {
  console.error('DOWNLOAD GAGAL:', e);
  process.exit(1);
});
