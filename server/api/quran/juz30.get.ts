import { loadJuz30Summaries } from '../../utils/qurandata'

/* Return The Juz 30 Surah Summaries, 37 Surahs Ordered By Surah Number. */
export default defineEventHandler(async () => {
  return await loadJuz30Summaries()
})
