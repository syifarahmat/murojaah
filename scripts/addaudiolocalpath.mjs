// Tambahkan audio_local_path ke JSON Juz 30 yang sudah ada (tanpa rebuild
// dari API — build script sudah diubah untuk menulis field ini di build
// berikutnya, skrip ini hanya menambal file yang sudah jadi).
//   audio_local_path = '/audio/alafasy/' + basename(audio_url)
//                      contoh: '/audio/alafasy/114001.mp3'
// CDN (audio_url) tetap dipertahankan sebagai fallback.
// Tidak mengubah field lain; tulis ulang dengan format yang sama
// (JSON.stringify 2 spasi + newline).
//
// Jalankan:  node scripts/addaudiolocalpath.mjs
// Lalu validasi: node scripts/seedquranjuz30.mjs (harus exit 0).

import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'server/data/quran/30');

async function main() {
  const files = (await readdir(DIR)).filter((f) => f.endsWith('.json')).sort();
  let ayahs = 0;
  let added = 0;
  let already = 0;
  for (const f of files) {
    const p = path.join(DIR, f);
    const d = JSON.parse(await readFile(p, 'utf8'));
    let changed = false;
    for (const ay of d.ayahs) {
      ayahs++;
      const expected = `/audio/alafasy/${ay.audio_url.split('/').pop()}`;
      if (ay.audio_local_path === expected) {
        already++;
        continue;
      }
      if (ay.audio_local_path && ay.audio_local_path !== expected) {
        throw new Error(`${d.surah}:${ay.number}: audio_local_path sudah ada tapi beda: ${ay.audio_local_path} != ${expected}`);
      }
      ay.audio_local_path = expected;
      added++;
      changed = true;
    }
    if (changed) await writeFile(p, JSON.stringify(d, null, 2) + '\n', 'utf8');
  }
  console.log(`File: ${files.length}, Ayat: ${ayahs}, audio_local_path ditambah: ${added}, sudah benar: ${already}`);
}

main().catch((e) => {
  console.error('PATCH GAGAL:', e);
  process.exit(1);
});
