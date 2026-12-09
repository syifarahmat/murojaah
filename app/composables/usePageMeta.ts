/* Set The Title And Description Of One Page For The Browser Tab, Social Cards, And Search, Every Page Calls This Once. */
export function usePageMeta(title: string, description = 'Belajar menghafal Al-Quran Juz 30 dengan cara bermain.') {
  const fullTitle = `${title} ~ Murojaah`
  useSeoMeta({
    title: fullTitle,
    ogTitle: fullTitle,
    twitterTitle: fullTitle,
    description,
    ogDescription: description,
    twitterDescription: description
  })
}
