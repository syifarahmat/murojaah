/* Build The 114 Surah Metadata File From The Quran.com Chapters Endpoint. */
import { writeFile, readFile } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

/* Quran.com Chapters Endpoint, Free And Without Authentication. */
const CHAPTERS_URL = 'https://api.quran.com/api/v4/chapters?language=id'

/* Juz Verse Ranges Come From The Quran.com Juzs Endpoint. */
const JUZS_URL = 'https://api.quran.com/api/v4/juzs'

/* Tanzil Uthmani Text Is The Independent Check For Every Ayah Count. */
const TANZIL_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', 'server', 'data', 'quran', 'raw', 'quranuthmani.txt')
const OUTPUT_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', 'server', 'data', 'quran', 'surahsmeta.json')

/* Fetch JSON From A URL, Failing Loudly On A Non Successful Status. */
async function fetchJson(url) {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Request failed for ${url}: ${response.status}`)
  }
  return response.json()
}

/* Count Tanzil Lines Per Surah Number From The Raw Text File. */
async function loadTanzilAyahCounts() {
  const rawText = await readFile(TANZIL_PATH, 'utf-8')
  const ayahCounts = {}
  for (const line of rawText.trim().split('\n')) {
    const surahNumber = Number(line.split('|')[0])
    ayahCounts[surahNumber] = (ayahCounts[surahNumber] ?? 0) + 1
  }
  return ayahCounts
}

/* Find The First Juz That Contains A Surah, From The Juz Verse Mapping. */
function buildSurahStartJuz(juzList) {
  const surahStartJuz = {}
  for (const juzEntry of juzList) {
    for (const surahKey of Object.keys(juzEntry.verse_mapping)) {
      const surahNumber = Number(surahKey)
      if (surahStartJuz[surahNumber] === undefined) {
        surahStartJuz[surahNumber] = juzEntry.juz_number
      }
    }
  }
  return surahStartJuz
}

const chaptersData = await fetchJson(CHAPTERS_URL)
const juzsData = await fetchJson(JUZS_URL)
const tanzilAyahCounts = await loadTanzilAyahCounts()
const surahStartJuz = buildSurahStartJuz(juzsData.juzs)
const surahMetadataList = []
for (const chapter of chaptersData.chapters) {
  if (tanzilAyahCounts[chapter.id] !== chapter.verses_count) {
    throw new Error(`Ayah count mismatch for surah ${chapter.id}: Quran.com ${chapter.verses_count}, Tanzil ${tanzilAyahCounts[chapter.id]}`)
  }
  surahMetadataList.push({
    number: chapter.id,
    nameArabic: chapter.name_arabic,
    nameLatin: chapter.name_simple,
    meaningId: chapter.translated_name.name,
    ayahCount: chapter.verses_count,
    revelationPlace: chapter.revelation_place,
    juz: surahStartJuz[chapter.id]
  })
}
if (surahMetadataList.length !== 114) {
  throw new Error(`Expected 114 surahs, got ${surahMetadataList.length}`)
}
const outputDocument = {
  source: 'Quran.com API v4 chapters endpoint, language id, ayah counts verified against Tanzil uthmani text',
  surahCount: 114,
  surahs: surahMetadataList
}
await writeFile(OUTPUT_PATH, `${JSON.stringify(outputDocument, null, 2)}\n`, 'utf-8')
console.log(`Wrote ${surahMetadataList.length} surahs to ${OUTPUT_PATH}`)
