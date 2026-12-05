import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

/* Surah Metadata Shape Returned By The All Surahs List Endpoint. */
interface SurahMetadata {
  number: number
  nameArabic: string
  nameLatin: string
  meaningId: string
  ayahCount: number
  revelationPlace: string
  juz: number
}

/* Surah Metadata File Lives Under Server Data, Resolved From The Project Root. */
const surahsMetaPath = join(process.cwd(), 'server', 'data', 'quran', 'surahsmeta.json')

/* Loaded Metadata Is Cached For The Lifetime Of The Server Process. */
let cachedSurahMetadata: SurahMetadata[] | null = null

/* Load The 114 Surah Metadata Entries, Ordered By Surah Number. */
async function loadSurahMetadata(): Promise<SurahMetadata[]> {
  if (cachedSurahMetadata) {
    return cachedSurahMetadata
  }
  const fileContent = await readFile(surahsMetaPath, 'utf-8')
  const parsedDocument = JSON.parse(fileContent) as { surahs: SurahMetadata[] }
  cachedSurahMetadata = parsedDocument.surahs
  return cachedSurahMetadata
}

/* Return The 114 Surah Metadata Entries, Ordered By Surah Number. */
export default defineEventHandler(async () => {
  return await loadSurahMetadata()
})
