/* Shared Helpers For The Quran Scripts: Surah JSON Listing And Resumable MP3 Downloads. */
import { readdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const QURAN_DATA_DIRECTORY = path.join(ROOT, 'server/data/quran');
export const FIRST_SURAH = 1;
export const LAST_SURAH = 114;
export const JUZ_COUNT = 30;
const CONCURRENCY = 8;
const TIMEOUT_MILLISECONDS = 30_000;

export const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/* Parse An Optional Surah Range From The Command Line, Exit 1 When Invalid. */
export function parseSurahRange(scriptName) {
  const startSurah = Number(process.argv[2] ?? FIRST_SURAH);
  const endSurah = Number(process.argv[3] ?? LAST_SURAH);
  if (!Number.isInteger(startSurah) || !Number.isInteger(endSurah) || startSurah < FIRST_SURAH || endSurah > LAST_SURAH || startSurah > endSurah) {
    console.error(`Invalid Surah Range: Use ${FIRST_SURAH} To ${LAST_SURAH}, For Example "node scripts/${scriptName} 1 10".`);
    process.exit(1);
  }
  return { startSurah, endSurah };
}

/* List Every Surah JSON File Across The 30 Juz Folders, Sorted By File Name. */
export async function listSurahFiles(startSurah = FIRST_SURAH, endSurah = LAST_SURAH) {
  const surahFiles = [];
  for (let juzNumber = 1; juzNumber <= JUZ_COUNT; juzNumber++) {
    const directory = path.join(QURAN_DATA_DIRECTORY, String(juzNumber).padStart(2, '0'));
    for (const name of (await readdir(directory)).filter((fileName) => fileName.endsWith('.json')).sort()) {
      const surahNumber = Number(name.slice(0, 3));
      if (surahNumber >= startSurah && surahNumber <= endSurah) surahFiles.push({ directory, name, juz: juzNumber, surah: surahNumber });
    }
  }
  return surahFiles.sort((firstFile, secondFile) => firstFile.name.localeCompare(secondFile.name));
}

/* Read And Parse One Surah File Returned By listSurahFiles. */
export async function readSurahFile(surahFile) {
  return JSON.parse(await readFile(path.join(surahFile.directory, surahFile.name), 'utf8'));
}

export function isMp3Header(buffer) {
  if (buffer.length < 3) return false;
  if (buffer.subarray(0, 3).toString('ascii') === 'ID3') return true;
  /* Frame Sync: 0xFF 0xFB / 0xF3 / 0xF2 (MPEG Audio Frame). */
  return buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0;
}

export async function fileSize(filePath) {
  try {
    return (await stat(filePath)).size;
  } catch {
    return null;
  }
}

/* Download One URL To Destination Via Temporary File Plus Rename, Retrying Before Giving Up. */
/* Expected Is 'mp3' Or The Magic Bytes Buffer Of A Font File. */
export async function downloadOne(url, destination, expected = 'mp3', attempts = 4) {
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
      if (expected === 'mp3' ? !isMp3Header(buffer) : !buffer.subarray(0, expected.length).equals(expected)) {
        throw new Error('Unexpected File Header');
      }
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

/* Download Items With A Worker Pool, Skipping Files Already Present With Size Above Zero. */
export async function downloadAll(items, expected = 'mp3') {
  let index = 0;
  const result = { downloaded: 0, skipped: 0, failed: 0, bytes: 0, failures: [] };
  const workers = Array.from({ length: CONCURRENCY }, async () => {
    while (index < items.length) {
      const item = items[index++];
      try {
        if ((await fileSize(item.destination)) > 0) result.skipped++;
        else {
          result.bytes += (await downloadOne(item.url, item.destination, item.expected ?? expected)).bytes;
          result.downloaded++;
        }
      } catch (error) {
        result.failed++;
        result.failures.push(`${item.label}: ${error.message}`);
      }
      const processed = result.downloaded + result.skipped + result.failed;
      if (processed % 500 === 0) console.log(`  Progress: ${processed}/${items.length}`);
    }
  });
  await Promise.all(workers);
  return result;
}

/* Print The Download Result Line And Every Failure. */
export function reportDownload(label, result) {
  console.log(`${label}: ${result.downloaded} Downloaded, ${result.skipped} Already Present, ${result.failed} Failed, ${(result.bytes / 1024 / 1024).toFixed(2)} MB This Session`);
  for (const failure of result.failures) console.log(`  FAILED: ${failure}`);
}

/* Count MP3 Files On Disk Within The Surah Range Plus Zero Byte Files And Total Bytes. */
export async function summarizeDisk(directory, startSurah, endSurah) {
  const files = (await readdir(directory)).filter((name) => name.endsWith('.mp3') && Number(name.slice(0, 3)) >= startSurah && Number(name.slice(0, 3)) <= endSurah);
  let totalBytes = 0;
  let zeroSize = 0;
  for (const name of files) {
    const size = (await fileSize(path.join(directory, name))) ?? 0;
    totalBytes += size;
    if (!size) zeroSize++;
  }
  return { files, totalBytes, zeroSize };
}
