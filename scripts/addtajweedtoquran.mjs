/* Add Tajweed Segments To Every Quran Word, Fetched From Quran.com. */
import { readdir, readFile, writeFile, mkdir, cp } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mapTajweedMarkupToAyahWords, TAJWEED_CLASS_NAMES } from './tajweedmapping.mjs'

const QURAN_API_BASE_URL = 'https://api.quran.com/api/v4'
const VERSES_PER_PAGE = 300
const TOTAL_SURAH_COUNT = 114
const REQUEST_DELAY_MILLISECONDS = 150
const MAXIMUM_FETCH_ATTEMPTS = 3
const FETCH_RETRY_DELAY_MILLISECONDS = 1000

const CURRENT_DIRECTORY = dirname(fileURLToPath(import.meta.url))
const PROJECT_DIRECTORY = join(CURRENT_DIRECTORY, '..')
const QURAN_DATA_DIRECTORY = join(PROJECT_DIRECTORY, 'server', 'data', 'quran')
/* Total Juz Count In The Quran, One Folder Per Juz. */
const TOTAL_JUZ_COUNT = 30
const QURAN_JUZ_DIRECTORIES = Array.from({ length: TOTAL_JUZ_COUNT }, (_, index) => join(QURAN_DATA_DIRECTORY, String(index + 1).padStart(2, '0')))
const REPORT_PATH = join(QURAN_DATA_DIRECTORY, 'validationtajweed.json')
const BACKUP_DIRECTORY = join('/tmp', 'tajweed-backup')

/* Fetch Tajweed Markup For One Whole Chapter, Retrying On Failure. */
async function fetchChapterTajweed(chapterNumber) {
  const requestUrl = `${QURAN_API_BASE_URL}/quran/verses/uthmani_tajweed?chapter_number=${chapterNumber}&per_page=${VERSES_PER_PAGE}`
  let lastError = null
  for (let attempt = 1; attempt <= MAXIMUM_FETCH_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(requestUrl)
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }
      const payload = await response.json()
      return payload.verses
    } catch (error) {
      lastError = error
      console.error(`Chapter ${chapterNumber} attempt ${attempt} failed: ${error.message}`)
      await new Promise((resolve) => setTimeout(resolve, FETCH_RETRY_DELAY_MILLISECONDS))
    }
  }
  throw lastError
}

/* Find The Stored JSON File For One Surah Number. */
async function findSurahFilePath(surahNumber) {
  const filePrefix = String(surahNumber).padStart(3, '0')
  for (const directory of QURAN_JUZ_DIRECTORIES) {
    const fileNames = await readdir(directory)
    const matchedFileName = fileNames.find((fileName) => fileName.startsWith(filePrefix))
    if (matchedFileName) {
      return join(directory, matchedFileName)
    }
  }
  throw new Error(`No stored JSON file for surah ${surahNumber}`)
}

/* Remove Every Tajweed Field From A Document Copy, For The No Other Change Check. */
function stripTajweedFields(value) {
  if (Array.isArray(value)) {
    return value.map((item) => stripTajweedFields(item))
  }
  if (value !== null && typeof value === 'object') {
    const strippedObject = {}
    for (const [key, entryValue] of Object.entries(value)) {
      if (key === 'tajweed') {
        continue
      }
      strippedObject[key] = stripTajweedFields(entryValue)
    }
    return strippedObject
  }
  return value
}

/* Enrich One Surah Document With Tajweed Segments, Returning Its Statistics. */
function enrichSurahDocument(surahDocument, tajweedVersesByKey) {
  const surahStatistics = {
    surah: surahDocument.surah,
    totalWords: 0,
    mappedWords: 0,
    coloredWords: 0,
    unmappedWords: 0,
    classCounts: {},
    fallbackAyahs: []
  }
  for (const ayah of surahDocument.ayahs) {
    const verseKey = `${surahDocument.surah}:${ayah.number}`
    const tajweedVerse = tajweedVersesByKey.get(verseKey)
    if (!tajweedVerse) {
      throw new Error(`Missing tajweed markup for verse ${verseKey}`)
    }
    const mappingResult = mapTajweedMarkupToAyahWords(tajweedVerse.text_uthmani_tajweed, ayah.words)
    for (const unknownTag of mappingResult.unknownTags) {
      console.error(`Verse ${verseKey} has unknown tajweed tag: ${unknownTag}`)
    }
    if (mappingResult.leftoverTokenCount > 0) {
      console.error(`Verse ${verseKey} has ${mappingResult.leftoverTokenCount} leftover tajweed tokens`)
    }
    if (mappingResult.unmappedWordPositions.length > 0) {
      surahStatistics.fallbackAyahs.push({
        ayah: ayah.number,
        unmappedWordPositions: mappingResult.unmappedWordPositions
      })
    }
    ayah.words.forEach((word, wordIndex) => {
      surahStatistics.totalWords += 1
      const segments = mappingResult.wordSegments[wordIndex]
      if (segments === null) {
        surahStatistics.unmappedWords += 1
        return
      }
      surahStatistics.mappedWords += 1
      const coloredSegments = segments.filter((segment) => segment.tajweedClass !== null)
      if (coloredSegments.length === 0) {
        return
      }
      surahStatistics.coloredWords += 1
      for (const segment of coloredSegments) {
        surahStatistics.classCounts[segment.tajweedClass] = (surahStatistics.classCounts[segment.tajweedClass] ?? 0) + 1
      }
      word.tajweed = segments.map((segment) => ({
        text: segment.text,
        tajweed_class: segment.tajweedClass
      }))
    })
  }
  return surahStatistics
}

/* Enrich The Given Surahs With Tajweed Segments, Returning Coverage Statistics. */
export async function enrichSurahNumbers(surahNumbers) {
  await mkdir(BACKUP_DIRECTORY, { recursive: true })
  const totalStatistics = {
    generatedAt: new Date().toISOString(),
    source: 'Quran.com API v4 quran/verses/uthmani_tajweed, chapter by chapter, per_page 300',
    totalSurahs: surahNumbers.length,
    totalWords: 0,
    mappedWords: 0,
    coloredWords: 0,
    unmappedWords: 0,
    classCounts: {},
    classNames: [...TAJWEED_CLASS_NAMES],
    surahs: []
  }
  for (const surahNumber of surahNumbers) {
    const surahFilePath = await findSurahFilePath(surahNumber)
    await cp(surahFilePath, join(BACKUP_DIRECTORY, surahFilePath.split('/').pop()))
    const originalText = await readFile(surahFilePath, 'utf8')
    const originalDocument = JSON.parse(originalText)
    const tajweedVerses = await fetchChapterTajweed(surahNumber)
    const tajweedVersesByKey = new Map(tajweedVerses.map((verse) => [verse.verse_key, verse]))
    const surahStatistics = enrichSurahDocument(originalDocument, tajweedVersesByKey)
    const strippedDocumentText = JSON.stringify(stripTajweedFields(originalDocument))
    const originalDocumentText = JSON.stringify(stripTajweedFields(JSON.parse(originalText)))
    if (strippedDocumentText !== originalDocumentText) {
      throw new Error(`Surah ${surahNumber} changed a field other than tajweed, aborting before write`)
    }
    await writeFile(surahFilePath, JSON.stringify(originalDocument, null, 2) + '\n', 'utf8')
    totalStatistics.totalWords += surahStatistics.totalWords
    totalStatistics.mappedWords += surahStatistics.mappedWords
    totalStatistics.coloredWords += surahStatistics.coloredWords
    totalStatistics.unmappedWords += surahStatistics.unmappedWords
    for (const [className, classCount] of Object.entries(surahStatistics.classCounts)) {
      totalStatistics.classCounts[className] = (totalStatistics.classCounts[className] ?? 0) + classCount
    }
    totalStatistics.surahs.push(surahStatistics)
    console.log(`Surah ${surahNumber}: ${surahStatistics.mappedWords}/${surahStatistics.totalWords} mapped, ${surahStatistics.coloredWords} colored, ${surahStatistics.unmappedWords} unmapped`)
    await new Promise((resolve) => setTimeout(resolve, REQUEST_DELAY_MILLISECONDS))
  }
  totalStatistics.mappedWordCoveragePercent = Number(((totalStatistics.mappedWords / totalStatistics.totalWords) * 100).toFixed(2))
  totalStatistics.coloredWordCoveragePercent = Number(((totalStatistics.coloredWords / totalStatistics.totalWords) * 100).toFixed(2))
  return totalStatistics
}

/* Run The Enrichment For All Surahs And Write The Coverage Report. */
async function enrichAllSurahs() {
  const surahNumbers = Array.from({ length: TOTAL_SURAH_COUNT }, (_, index) => index + 1)
  const totalStatistics = await enrichSurahNumbers(surahNumbers)
  await writeFile(REPORT_PATH, JSON.stringify(totalStatistics, null, 2) + '\n', 'utf8')
  console.log(`Done: ${totalStatistics.mappedWords}/${totalStatistics.totalWords} mapped (${totalStatistics.mappedWordCoveragePercent}%), ${totalStatistics.coloredWords} colored (${totalStatistics.coloredWordCoveragePercent}%), ${totalStatistics.unmappedWords} unmapped`)
}

const isMainModule = process.argv[1] === fileURLToPath(import.meta.url)
if (isMainModule) {
  await enrichAllSurahs()
}
