import { loadSurahDetail } from '../../../utils/qurandata'

/* Return One Full Surah, Validated To Surah Numbers 1 To 114. */
export default defineEventHandler(async (event) => {
  const surahNumber = Number(getRouterParam(event, 'n'))
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    throw createError({ statusCode: 404, statusMessage: 'Surah tidak ditemukan' })
  }
  return await loadSurahDetail(surahNumber)
})
