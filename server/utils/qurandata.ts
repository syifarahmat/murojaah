import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

/* Surah Summary Shape Returned By The Juz List Endpoint. */
export interface SurahSummary {
  surah: number
  nameLatin: string
  nameArabic: string
  ayahCount: number
  wordCount: number
}

/* One Tajweed Segment Inside A Word, Coloured By Its Tajweed Rule Class. */
export interface TajweedSegment {
  text: string
  tajweedClass: string | null
}

/* Word Shape Inside One Ayah, Including The wbw Word Audio And The Alafasy Audio Slice Timing Fallback. */
export interface SurahWord {
  position: number
  textUthmani: string
  audioUrl: string | null
  audioUrlFull: string | null
  wbwMissing?: boolean
  audioSource: string
  audioFromMs: number
  audioToMs: number
  translationId: string
  transliteration: string
  tajweed?: TajweedSegment[]
}

/* Ayah Shape Inside One Surah, With Words And Meaning Chunks. */
export interface SurahAyah {
  number: number
  textUthmani: string
  translationId: string
  words: SurahWord[]
  artiChunks: string[]
  audioUrl: string
  audioLocalPath?: string
}

/* Full Surah Shape Returned By The Surah Detail Endpoint. */
export interface SurahDetail {
  surah: number
  nameLatin: string
  nameArabic: string
  meaningId: string
  ayahCount: number
  wordCount: number
  juz: number
  ayahs: SurahAyah[]
}

/* Total Juz Count In The Quran, One Folder Per Juz. */
const totalJuzCount = 30

/* Quran JSON Files Live In One Folder Per Juz, Named 01 To 30. */
const quranDataDirectory = join(process.cwd(), 'server', 'data', 'quran')

/* Folder Paths For All 30 Juz, Two Digit Numbers 01 To 30. */
const quranDataDirectories = Array.from({ length: totalJuzCount }, (_, index) => join(quranDataDirectory, String(index + 1).padStart(2, '0')))

/* Loaded Juz Summaries Are Cached Per Juz For The Lifetime Of The Server Process. */
const cachedJuzSummaries = new Map<number, SurahSummary[]>()

/* File Name Pattern For One Surah JSON, Three Digit Surah Number Plus Slug. */
const surahFileNamePattern = /^(\d{3})([a-z]+)\.json$/

/* Read And Parse One Surah JSON File By Its Surah Number, From Any Juz Folder. */
async function readSurahJsonFile(surahNumber: number): Promise<Record<string, unknown>> {
  const fileNamePrefix = String(surahNumber).padStart(3, '0')
  for (const quranDataDirectory of quranDataDirectories) {
    let directoryEntries: string[]
    try {
      directoryEntries = await readdir(quranDataDirectory)
    } catch {
      continue
    }
    const matchedFileName = directoryEntries.find((entryName) => entryName.startsWith(fileNamePrefix))
    if (matchedFileName) {
      const fileContent = await readFile(join(quranDataDirectory, matchedFileName), 'utf-8')
      return JSON.parse(fileContent) as Record<string, unknown>
    }
  }
  throw createError({ statusCode: 404, statusMessage: 'Surah tidak ditemukan' })
}

/* Map The Raw Snake Case Ayah Shape To The Camel Case API Shape. */
function mapSurahAyah(rawAyah: Record<string, unknown>): SurahAyah {
  const rawWords = rawAyah.words as Record<string, unknown>[]
  return {
    number: rawAyah.number as number,
    textUthmani: rawAyah.text_uthmani as string,
    translationId: rawAyah.translation_id as string,
    words: rawWords.map((rawWord) => ({
      position: rawWord.position as number,
      textUthmani: rawWord.text_uthmani as string,
      audioUrl: rawWord.audio_url as string | null,
      audioUrlFull: rawWord.audio_url_full as string | null,
      wbwMissing: rawWord.wbw_missing === true ? true : undefined,
      audioSource: rawWord.audio_source as string,
      audioFromMs: rawWord.audio_from_ms as number,
      audioToMs: rawWord.audio_to_ms as number,
      translationId: rawWord.translation_id as string,
      transliteration: rawWord.transliteration as string,
      tajweed: Array.isArray(rawWord.tajweed)
        ? (rawWord.tajweed as Record<string, unknown>[]).map((rawSegment) => ({
            text: rawSegment.text as string,
            tajweedClass: rawSegment.tajweed_class as string | null
          }))
        : undefined
    })),
    artiChunks: (rawAyah.arti_chunks as string[]) ?? [],
    audioUrl: rawAyah.audio_url as string,
    audioLocalPath: rawAyah.audio_local_path as string | undefined
  }
}

/* Load The Surah Summaries Of One Juz, Sorted By Surah Number. */
export async function loadJuzSummaries(juzNumber: number): Promise<SurahSummary[]> {
  const cachedSummaries = cachedJuzSummaries.get(juzNumber)
  if (cachedSummaries) {
    return cachedSummaries
  }
  /* Juz Numbers Are 1 Based, Folder Paths Are 0 Based, So Shift By One. */
  const juzDirectory = quranDataDirectories[juzNumber - 1]
  if (!juzDirectory) {
    throw createError({ statusCode: 404, statusMessage: 'Juz tidak ditemukan' })
  }
  const directoryEntries = await readdir(juzDirectory)
  const surahFileNames = directoryEntries
    .filter((entryName) => surahFileNamePattern.test(entryName))
    .sort()
  const surahSummaries: SurahSummary[] = []
  for (const fileName of surahFileNames) {
    const fileContent = await readFile(join(juzDirectory, fileName), 'utf-8')
    const rawSurah = JSON.parse(fileContent) as Record<string, unknown>
    surahSummaries.push({
      surah: rawSurah.surah as number,
      nameLatin: rawSurah.name_latin as string,
      nameArabic: rawSurah.name_arabic as string,
      ayahCount: rawSurah.ayah_count as number,
      wordCount: rawSurah.word_count as number
    })
  }
  cachedJuzSummaries.set(juzNumber, surahSummaries)
  return surahSummaries
}

/* Load One Full Surah From Any Juz By Its Surah Number. */
export async function loadSurahDetail(surahNumber: number): Promise<SurahDetail> {
  const rawSurah = await readSurahJsonFile(surahNumber)
  const rawAyahs = rawSurah.ayahs as Record<string, unknown>[]
  return {
    surah: rawSurah.surah as number,
    nameLatin: rawSurah.name_latin as string,
    nameArabic: rawSurah.name_arabic as string,
    meaningId: rawSurah.meaning_id as string,
    ayahCount: rawSurah.ayah_count as number,
    wordCount: rawSurah.word_count as number,
    juz: rawSurah.juz as number,
    ayahs: rawAyahs.map((rawAyah) => mapSurahAyah(rawAyah))
  }
}
