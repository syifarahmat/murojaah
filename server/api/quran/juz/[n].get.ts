import { loadJuzSummaries } from '../../../utils/qurandata'

/* First And Last Valid Juz Numbers. */
const firstJuzNumber = 1
const lastJuzNumber = 30

/* Return The Surah Summaries Of One Juz, Validated To Juz Numbers 1 To 30. */
export default defineEventHandler(async (event) => {
  const juzNumber = Number(getRouterParam(event, 'n'))
  if (!Number.isInteger(juzNumber) || juzNumber < firstJuzNumber || juzNumber > lastJuzNumber) {
    throw createError({ statusCode: 404, statusMessage: 'Juz tidak ditemukan' })
  }
  return await loadJuzSummaries(juzNumber)
})
