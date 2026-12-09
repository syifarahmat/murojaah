/* Download Local Word By Word Audio (Quran.com wbw/ Files), Idempotent. */
/* Run: node scripts/downloadaudiowbw.mjs [startSurah endSurah], Default All 114 Surahs. */
/* URLs Come From audio_url_full In The JSON, Never Derived From Position. Words Marked wbw_missing Are Skipped. */
/* Output: public/audio/wbw/SSS_AAA_PPP.mp3. Not Committed To Git, Run On The PC Only. */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, downloadAll, listSurahFiles, parseSurahRange, readSurahFile, reportDownload, summarizeDisk } from './quranfiles.mjs';

const AUDIO_DIRECTORY = path.join(ROOT, 'public/audio/wbw');
const { startSurah, endSurah } = parseSurahRange('downloadaudiowbw.mjs');
await mkdir(AUDIO_DIRECTORY, { recursive: true });

const audios = [];
const seenNames = new Set();
let wbwMissingCount = 0;
for (const surahFile of await listSurahFiles(startSurah, endSurah)) {
  const surahData = await readSurahFile(surahFile);
  for (const ayah of surahData.ayahs) {
    for (const word of ayah.words) {
      /* 404 Words Have No wbw File, They Use The Alafasy Segment Fallback. */
      if (word.wbw_missing === true) {
        wbwMissingCount++;
        continue;
      }
      const url = word.audio_url_full;
      if (!url?.startsWith('https://audio.qurancdn.com/wbw/')) throw new Error(`${surahData.surah}:${ayah.number} Word ${word.position}: Invalid audio_url_full: ${url}`);
      const name = url.split('/').pop();
      if (!/^\d{3}_\d{3}_\d{3}\.mp3$/.test(name)) throw new Error(`${surahData.surah}:${ayah.number} Word ${word.position}: Unexpected File Name: ${name}`);
      if (seenNames.has(name)) throw new Error(`Duplicate File Name: ${name}`);
      seenNames.add(name);
      audios.push({ label: name, url, destination: path.join(AUDIO_DIRECTORY, name) });
    }
  }
}
console.log(`Audio wbw From JSON (Surah ${startSurah}-${endSurah}): ${audios.length} Files (${wbwMissingCount} 404 Words Skipped)`);
const audioResult = await downloadAll(audios);
reportDownload('Audio', audioResult);

const { files, totalBytes, zeroSize } = await summarizeDisk(AUDIO_DIRECTORY, startSurah, endSurah);
console.log(`MP3 wbw On Disk: ${files.length}/${audios.length}, Zero Byte Files: ${zeroSize}, Total ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
if (audioResult.failed || zeroSize || files.length !== audios.length) {
  console.error('FINISHED WITH PROBLEMS: See The Failure List Above.');
  process.exit(1);
}
console.log(`FINISHED: Surah ${startSurah}-${endSurah} Complete.`);
