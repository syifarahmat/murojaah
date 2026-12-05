/* Download Word By Word Audio For Juz 1 To 29 For Murojaah. */
/*   Audio Per Kata : File wbw/ Quran.com (Qari Kata-Per-Kata), One MP3 */
/*                    File Per Word, Named SSS_AAA_PPP.mp3 (Example */
/*                    002_255_001.mp3 = Surah 2 Ayah 255 Word 1). */
/*                    URL List Read From server/data/quran/01/ To 29/*.json */
/*                    (Field audio_url_full Per Word) — NOT Hardcoded */
/*                    And NOT Derived From Position (File Numbers Can */
/*                    Skip, For Example 19:6 Position 6 -> */
/*                    wbw/019_006_007.mp3). Words Whose wbw File Is 404 */
/*                    (Marked wbw_missing: true In The JSON) Are NOT */
/*                    Downloaded — Those Words Use The Alafasy Segment */
/*                    Fallback. */
/*   Audio Per Ayah : NOT Downloaded Here — See */
/*                    scripts/downloadassetsjuz129.mjs. */
/* */
/* Run   : node scripts/downloadaudiowbwjuz129.mjs [startSurah endSurah] */
/*         Without Arguments Downloads All Surahs 1 To 77. */
/*         With Arguments Downloads Only That Surah Range, For Example */
/*         node scripts/downloadaudiowbwjuz129.mjs 1 10 */
/* Output: public/audio/wbw/SSS_AAA_PPP.mp3 (About 74,000 Files, Surah */
/*         1 To 77 — Exact Count Comes From The JSON At Runtime, Minus */
/*         The wbw 404 Words; Estimated Total Size About 3.9 GB, */
/*         Extrapolated From The Verified Juz 30 Average Of 53.9 KB */
/*         Per Word (2288 Files, 120.33 MB). Treat It As A Rough Guide: */
/*         Juz 1-29 Words May Average Slightly Differently. */
/* Idempotent: Files Already Present With Size Greater Than Zero Are */
/* Skipped (Downloads Use Temporary File Plus Rename, So A Final File */
/* Is Never Partial). Retry 3 Times Per Failed File (Total 4 Attempts), */
/* Failures Exit 1. */
/* MP3 Files Are NOT Committed To Git (See .gitignore). */
/* RUN THIS SCRIPT ON THE PC ONLY — Never On The Virtual Machine */
/* (About 74,000 Files, Several Gigabytes; The VM Stays Empty Like */
/* The Ayah Audio). */

import { readdir, readFile, mkdir, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const QURAN_DATA_DIRECTORY = path.join(ROOT, 'server/data/quran');
const JUZ_DIRECTORY_COUNT = 29;
const AUDIO_DIRECTORY = path.join(ROOT, 'public/audio/wbw');

const CONCURRENCY = 8;
const TIMEOUT_MILLISECONDS = 30_000;
const FIRST_SURAH = 1;
const LAST_SURAH = 77;

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function isMp3Header(buffer) {
  if (buffer.length < 3) return false;
  if (buffer.subarray(0, 3).toString('ascii') === 'ID3') return true;
  /* Frame Sync: 0xFF 0xFB / 0xF3 / 0xF2 (MPEG Audio Frame). */
  return buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0;
}

/* Download One URL To Destination (Temporary File Plus Rename). */
/* Retry 3 Times (Total 4 Attempts) Before Giving Up. */
async function downloadOne(url, destination, attempts = 4) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MILLISECONDS);
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length === 0) throw new Error('Empty File (0 Bytes)');
      if (!isMp3Header(buffer)) throw new Error('Header Is Not MP3');
      const temporaryPath = `${destination}.tmp-${process.pid}`;
      await writeFile(temporaryPath, buffer);
      await rename(temporaryPath, destination);
      return { bytes: buffer.length, downloaded: true };
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await sleep(1000 * attempt);
    }
  }
  throw lastError;
}

async function fileSize(filePath) {
  try {
    return (await stat(filePath)).size;
  } catch {
    return null;
  }
}

/* Simple Worker Pool. */
async function runPool(items, worker) {
  let index = 0;
  let downloaded = 0;
  let skipped = 0;
  let failed = 0;
  let bytes = 0;
  const failures = [];
  const workers = Array.from({ length: CONCURRENCY }, async () => {
    while (index < items.length) {
      const item = items[index++];
      try {
        const result = await worker(item);
        if (result.skipped) skipped++;
        else {
          downloaded++;
          bytes += result.bytes;
        }
      } catch (error) {
        failed++;
        failures.push(`${item.label}: ${error.message}`);
      }
      const processed = downloaded + skipped + failed;
      if (processed % 500 === 0) {
        console.log(`  Progress: ${processed}/${items.length} (Downloaded ${downloaded}, Skipped ${skipped}, Failed ${failed})`);
      }
    }
  });
  await Promise.all(workers);
  return { downloaded, skipped, failed, bytes, failures };
}

async function main() {
  const startSurah = Number(process.argv[2] ?? FIRST_SURAH);
  const endSurah = Number(process.argv[3] ?? LAST_SURAH);
  if (!Number.isInteger(startSurah) || !Number.isInteger(endSurah) || startSurah < FIRST_SURAH || endSurah > LAST_SURAH || startSurah > endSurah) {
    console.error(`Invalid Surah Range: Use ${FIRST_SURAH} To ${LAST_SURAH}, For Example "node scripts/downloadaudiowbwjuz129.mjs 1 10".`);
    process.exit(1);
  }
  await mkdir(AUDIO_DIRECTORY, { recursive: true });

  /* Build The wbw Audio List From The Juz 1 To 29 JSON Files. */
  const surahFiles = [];
  for (let juzNumber = 1; juzNumber <= JUZ_DIRECTORY_COUNT; juzNumber++) {
    const juzDirectory = path.join(QURAN_DATA_DIRECTORY, String(juzNumber).padStart(2, '0'));
    const juzFiles = (await readdir(juzDirectory)).filter((file) => file.endsWith('.json')).sort();
    for (const file of juzFiles) {
      surahFiles.push(path.join(juzDirectory, file));
    }
  }
  surahFiles.sort();
  const audios = [];
  const seenNames = new Set();
  let wbwMissingCount = 0;
  for (const filePath of surahFiles) {
    const surahData = JSON.parse(await readFile(filePath, 'utf8'));
    if (surahData.surah < startSurah || surahData.surah > endSurah) continue;
    for (const ayah of surahData.ayahs) {
      for (const word of ayah.words) {
        /* 404 Words Have No wbw File — Skip Them (Segment Fallback). */
        if (word.wbw_missing === true) {
          wbwMissingCount++;
          continue;
        }
        const url = word.audio_url_full;
        if (!url || !url.startsWith('https://audio.qurancdn.com/wbw/')) {
          throw new Error(`${surahData.surah}:${ayah.number} Word ${word.position}: Invalid audio_url_full: ${url}`);
        }
        const name = url.split('/').pop();
        if (!/^\d{3}_\d{3}_\d{3}\.mp3$/.test(name)) {
          throw new Error(`${surahData.surah}:${ayah.number} Word ${word.position}: Unexpected File Name: ${name}`);
        }
        if (seenNames.has(name)) throw new Error(`Duplicate File Name: ${name}`);
        seenNames.add(name);
        audios.push({ label: name, url, destination: path.join(AUDIO_DIRECTORY, name) });
      }
    }
  }
  console.log(`Audio wbw Juz 1-29 From JSON (Surah ${startSurah}-${endSurah}): ${audios.length} Files (${wbwMissingCount} 404 Words Skipped)`);

  /* Download Audio, Skipping Files Already Present With Size Above Zero. */
  const audioResult = await runPool(audios, async (item) => {
    const existingSize = await fileSize(item.destination);
    if (existingSize !== null && existingSize > 0) return { skipped: true };
    return downloadOne(item.url, item.destination);
  });
  console.log(
    `Audio: ${audioResult.downloaded} Downloaded, ${audioResult.skipped} Already Present (Skipped), ${audioResult.failed} Failed — ${(audioResult.bytes / 1024 / 1024).toFixed(2)} MB Downloaded This Session`,
  );
  for (const failure of audioResult.failures) console.log(`  FAILED: ${failure}`);

  /* Final Summary From Disk, Counting Only Surah 1 To 77 Files. */
  const onDisk = (await readdir(AUDIO_DIRECTORY))
    .filter((file) => file.endsWith('.mp3') && Number(file.slice(0, 3)) >= FIRST_SURAH && Number(file.slice(0, 3)) <= LAST_SURAH)
    .sort();
  let totalBytes = 0;
  let zeroSize = 0;
  for (const file of onDisk) {
    const size = await fileSize(path.join(AUDIO_DIRECTORY, file));
    totalBytes += size ?? 0;
    if (!size) zeroSize++;
  }
  /* Spot Check The MP3 Header Of 5 Random Files (Not Just Size). */
  const sample = [...onDisk].sort(() => Math.random() - 0.5).slice(0, 5);
  let badHeader = 0;
  for (const file of sample) {
    const buffer = await readFile(path.join(AUDIO_DIRECTORY, file));
    const headerOk = isMp3Header(buffer);
    console.log(`  Sample ${file}: ${(buffer.length / 1024).toFixed(1)} KB, MP3 Header ${headerOk ? 'OK' : 'BROKEN'}`);
    if (!headerOk) badHeader++;
  }
  console.log('---');
  console.log(`MP3 wbw Juz 1-29 On Disk: ${onDisk.length}/${audios.length} (Range Surah ${startSurah}-${endSurah}), Zero Byte Files: ${zeroSize}, Broken Headers (Sample): ${badHeader}`);
  console.log(`Total Audio wbw Juz 1-29: ${(totalBytes / 1024 / 1024).toFixed(2)} MB (${(totalBytes / 1024 / 1024 / 1024).toFixed(3)} GB, Average ${(totalBytes / Math.max(1, onDisk.length) / 1024).toFixed(1)} KB/Word)`);
  const juz30Count = (await readdir(AUDIO_DIRECTORY)).filter((file) => file.endsWith('.mp3') && Number(file.slice(0, 3)) > LAST_SURAH).length;
  console.log(`MP3 wbw Juz 30 On Disk (Untouched): ${juz30Count}/2288`);

  if (audioResult.failed || zeroSize || badHeader || (startSurah === FIRST_SURAH && endSurah === LAST_SURAH && onDisk.length !== audios.length)) {
    console.error('FINISHED WITH PROBLEMS — See The Failure List Above.');
    process.exit(1);
  }
  console.log(`FINISHED: Surah ${startSurah}-${endSurah} Complete.`);
}

main().catch((error) => {
  console.error('DOWNLOAD FAILED:', error);
  process.exit(1);
});
