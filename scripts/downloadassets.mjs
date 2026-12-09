/* Download Local Audio Per Ayah (Alafasy) And The KFGQPC Fonts, Idempotent. */
/* Run: node scripts/downloadassets.mjs [startSurah endSurah], Default All 114 Surahs. */
/* Output: public/audio/alafasy/SSSAAA.mp3 And public/fonts/*. Not Committed To Git, Run On The PC Only. */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, downloadAll, listSurahFiles, parseSurahRange, readSurahFile, reportDownload, summarizeDisk } from './quranfiles.mjs';

const AUDIO_DIRECTORY = path.join(ROOT, 'public/audio/alafasy');
const FONT_DIRECTORY = path.join(ROOT, 'public/fonts');
const EXPECTED_AYAH_COUNT = 6236;

/* The Fonts.quran.ws WOFF2 Is Broken Upstream (Returns An HTML Page), So The Official Quran Foundation Ver18 WOFF2 Is Used. */
const FONTS = [
  { url: 'https://verses.quran.foundation/fonts/quran/hafs/uthmanic_hafs/UthmanicHafs1Ver18.woff2', file: 'UthmanicHafs1Ver18.woff2', magic: Buffer.from('wOF2', 'ascii') },
  { url: 'https://fonts.quran.ws/assets/fonts/uthmanic-hafs-v22.ttf', file: 'uthmanichafsv22.ttf', magic: Buffer.from([0x00, 0x01, 0x00, 0x00]) },
];

const { startSurah, endSurah } = parseSurahRange('downloadassets.mjs');
await mkdir(AUDIO_DIRECTORY, { recursive: true });
await mkdir(FONT_DIRECTORY, { recursive: true });

const audios = [];
const seenNames = new Set();
for (const surahFile of await listSurahFiles(startSurah, endSurah)) {
  const surahData = await readSurahFile(surahFile);
  for (const ayah of surahData.ayahs) {
    const url = ayah.audio_url;
    if (!url?.startsWith('https://audio.qurancdn.com/Alafasy/mp3/')) throw new Error(`${surahData.surah}:${ayah.number}: Invalid audio_url: ${url}`);
    const name = url.split('/').pop();
    if (!/^\d{6}\.mp3$/.test(name)) throw new Error(`${surahData.surah}:${ayah.number}: Unexpected File Name: ${name}`);
    if (seenNames.has(name)) throw new Error(`Duplicate File Name: ${name}`);
    seenNames.add(name);
    audios.push({ label: name, url, destination: path.join(AUDIO_DIRECTORY, name) });
  }
}
console.log(`Audio From JSON (Surah ${startSurah}-${endSurah}): ${audios.length} Files`);
const audioResult = await downloadAll(audios);
reportDownload('Audio', audioResult);

const fontResult = await downloadAll(FONTS.map((font) => ({ label: font.file, url: font.url, destination: path.join(FONT_DIRECTORY, font.file), expected: font.magic })));
reportDownload('Font', fontResult);

const { files, totalBytes, zeroSize } = await summarizeDisk(AUDIO_DIRECTORY, startSurah, endSurah);
console.log(`MP3 On Disk: ${files.length}/${audios.length}, Zero Byte Files: ${zeroSize}, Total ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
const isFullRun = startSurah === 1 && endSurah === 114;
if (audioResult.failed || fontResult.failed || zeroSize || files.length !== audios.length || (isFullRun && audios.length !== EXPECTED_AYAH_COUNT)) {
  console.error('FINISHED WITH PROBLEMS: See The Failure List Above.');
  process.exit(1);
}
console.log(`FINISHED: Surah ${startSurah}-${endSurah} Complete.`);
