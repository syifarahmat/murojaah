import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

/* Surah Master Data, One Row Per Surah, Mirrors The Juz 30 JSON Metadata. */
export const surahs = sqliteTable('surahs', {
  id: integer('id').primaryKey(),
  number: integer('number').notNull().unique(),
  nameLatin: text('name_latin').notNull(),
  nameArabic: text('name_arabic').notNull(),
  meaningId: text('meaning_id').notNull(),
  ayahCount: integer('ayah_count').notNull(),
  wordCount: integer('word_count').notNull(),
  juz: integer('juz').notNull(),
  pageStart: integer('page_start')
})

/* Ayah Data, One Row Per Ayah, With Uthmani Text And Kemenag Translation. */
export const ayahs = sqliteTable('ayahs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  surahId: integer('surah_id').notNull().references(() => surahs.id),
  number: integer('number').notNull(),
  textUthmani: text('text_uthmani').notNull(),
  translationId: text('translation_id').notNull(),
  translationSource: text('translation_source').notNull(),
  page: integer('page'),
  audioUrl: text('audio_url').notNull(),
  audioLocalPath: text('audio_local_path')
}, (ayahTable) => [
  index('ayahs_surah_id_idx').on(ayahTable.surahId)
])

/* Word Data, One Row Per Word, With Alafasy Audio Slice Timing In Milliseconds. */
export const words = sqliteTable('words', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  ayahId: integer('ayah_id').notNull().references(() => ayahs.id),
  position: integer('position').notNull(),
  textUthmani: text('text_uthmani').notNull(),
  translationId: text('translation_id').notNull(),
  transliteration: text('transliteration').notNull(),
  audioSource: text('audio_source').notNull(),
  audioFromMs: integer('audio_from_ms').notNull(),
  audioToMs: integer('audio_to_ms').notNull()
}, (wordTable) => [
  index('words_ayah_id_idx').on(wordTable.ayahId)
])
