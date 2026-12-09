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

/* Surah Metadata Shape Returned By The All Surahs List Endpoint. */
export interface SurahMetadata {
  number: number
  nameArabic: string
  nameLatin: string
  meaningId: string
  ayahCount: number
  revelationPlace: string
  juz: number
}
