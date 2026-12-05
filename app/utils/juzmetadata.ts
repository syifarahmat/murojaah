/* Juz Summary Shape For The Juz List And The Hub Juz Tab. */
export interface JuzSummary {
  juz: number
  name: string
  surahStart: number
  surahEnd: number
  ayahCount: number
  firstSurahLatin: string
  lastSurahLatin: string
}

/* Juz Ranges And Ayah Counts Verified Against The Quran.com Juzs Endpoint. */
/* The 30 Juz Hold 6236 Ayahs In Total, Juz 30 Holds 564 Ayahs. */
export const JUZ_SUMMARY_LIST: JuzSummary[] = [
  { juz: 1, name: 'Alif Lam Mim', surahStart: 1, surahEnd: 2, ayahCount: 148, firstSurahLatin: 'Al-Fatihah', lastSurahLatin: 'Al-Baqarah' },
  { juz: 2, name: 'Sayaqulu', surahStart: 2, surahEnd: 2, ayahCount: 111, firstSurahLatin: 'Al-Baqarah', lastSurahLatin: 'Al-Baqarah' },
  { juz: 3, name: 'Tilka ar-Rusul', surahStart: 2, surahEnd: 3, ayahCount: 126, firstSurahLatin: 'Al-Baqarah', lastSurahLatin: 'Ali \'Imran' },
  { juz: 4, name: 'Kullu at-Ta\'am', surahStart: 3, surahEnd: 4, ayahCount: 131, firstSurahLatin: 'Ali \'Imran', lastSurahLatin: 'An-Nisa' },
  { juz: 5, name: 'Wa al-Muhsanat', surahStart: 4, surahEnd: 4, ayahCount: 124, firstSurahLatin: 'An-Nisa', lastSurahLatin: 'An-Nisa' },
  { juz: 6, name: 'La Yuhibbullah', surahStart: 4, surahEnd: 5, ayahCount: 110, firstSurahLatin: 'An-Nisa', lastSurahLatin: 'Al-Ma\'idah' },
  { juz: 7, name: 'Latajidanna', surahStart: 5, surahEnd: 6, ayahCount: 149, firstSurahLatin: 'Al-Ma\'idah', lastSurahLatin: 'Al-An\'am' },
  { juz: 8, name: 'Wa Lau Annana', surahStart: 6, surahEnd: 7, ayahCount: 142, firstSurahLatin: 'Al-An\'am', lastSurahLatin: 'Al-A\'raf' },
  { juz: 9, name: 'Qal al-Mala\'u', surahStart: 7, surahEnd: 8, ayahCount: 159, firstSurahLatin: 'Al-A\'raf', lastSurahLatin: 'Al-Anfal' },
  { juz: 10, name: 'Wa\'lamu', surahStart: 8, surahEnd: 9, ayahCount: 127, firstSurahLatin: 'Al-Anfal', lastSurahLatin: 'At-Tawbah' },
  { juz: 11, name: 'Innama as-Sabil', surahStart: 9, surahEnd: 11, ayahCount: 151, firstSurahLatin: 'At-Tawbah', lastSurahLatin: 'Hud' },
  { juz: 12, name: 'Wa Ma Min Dabbah', surahStart: 11, surahEnd: 12, ayahCount: 170, firstSurahLatin: 'Hud', lastSurahLatin: 'Yusuf' },
  { juz: 13, name: 'Wa Ma Ubarri\'u', surahStart: 12, surahEnd: 14, ayahCount: 154, firstSurahLatin: 'Yusuf', lastSurahLatin: 'Ibrahim' },
  { juz: 14, name: 'Rubama', surahStart: 15, surahEnd: 16, ayahCount: 227, firstSurahLatin: 'Al-Hijr', lastSurahLatin: 'An-Nahl' },
  { juz: 15, name: 'Subhanalladhi', surahStart: 17, surahEnd: 18, ayahCount: 185, firstSurahLatin: 'Al-Isra', lastSurahLatin: 'Al-Kahf' },
  { juz: 16, name: 'Qal Alam', surahStart: 18, surahEnd: 20, ayahCount: 269, firstSurahLatin: 'Al-Kahf', lastSurahLatin: 'Taha' },
  { juz: 17, name: 'Iqtaraba', surahStart: 21, surahEnd: 22, ayahCount: 190, firstSurahLatin: 'Al-Anbya', lastSurahLatin: 'Al-Hajj' },
  { juz: 18, name: 'Qad Aflaha', surahStart: 23, surahEnd: 25, ayahCount: 202, firstSurahLatin: 'Al-Mu\'minun', lastSurahLatin: 'Al-Furqan' },
  { juz: 19, name: 'Wa Qalalladhina', surahStart: 25, surahEnd: 27, ayahCount: 339, firstSurahLatin: 'Al-Furqan', lastSurahLatin: 'An-Naml' },
  { juz: 20, name: 'Fama Kana', surahStart: 27, surahEnd: 29, ayahCount: 171, firstSurahLatin: 'An-Naml', lastSurahLatin: 'Al-\'Ankabut' },
  { juz: 21, name: 'Wa La Tujadilu', surahStart: 29, surahEnd: 33, ayahCount: 178, firstSurahLatin: 'Al-\'Ankabut', lastSurahLatin: 'Al-Ahzab' },
  { juz: 22, name: 'Wa Man Yaqnut', surahStart: 33, surahEnd: 36, ayahCount: 169, firstSurahLatin: 'Al-Ahzab', lastSurahLatin: 'Ya-Sin' },
  { juz: 23, name: 'Wa Ma Anzalna', surahStart: 36, surahEnd: 39, ayahCount: 357, firstSurahLatin: 'Ya-Sin', lastSurahLatin: 'Az-Zumar' },
  { juz: 24, name: 'Faman Azlam', surahStart: 39, surahEnd: 41, ayahCount: 175, firstSurahLatin: 'Az-Zumar', lastSurahLatin: 'Fussilat' },
  { juz: 25, name: 'Ilaihi Yuraddu', surahStart: 41, surahEnd: 45, ayahCount: 246, firstSurahLatin: 'Fussilat', lastSurahLatin: 'Al-Jathiyah' },
  { juz: 26, name: 'Ha Mim', surahStart: 46, surahEnd: 51, ayahCount: 195, firstSurahLatin: 'Al-Ahqaf', lastSurahLatin: 'Adh-Dhariyat' },
  { juz: 27, name: 'Qal Fama Khathbukum', surahStart: 51, surahEnd: 57, ayahCount: 399, firstSurahLatin: 'Adh-Dhariyat', lastSurahLatin: 'Al-Hadid' },
  { juz: 28, name: 'Qad Sami\'allah', surahStart: 58, surahEnd: 66, ayahCount: 137, firstSurahLatin: 'Al-Mujadila', lastSurahLatin: 'At-Tahrim' },
  { juz: 29, name: 'Tabarakalladhi', surahStart: 67, surahEnd: 77, ayahCount: 431, firstSurahLatin: 'Al-Mulk', lastSurahLatin: 'Al-Mursalat' },
  { juz: 30, name: 'Amma', surahStart: 78, surahEnd: 114, ayahCount: 564, firstSurahLatin: 'An-Naba', lastSurahLatin: 'An-Nas' }
]

/* Only Juz 30 Is Free To Play, Juz 1 To 29 Need The Unlock Package. */
export const FREE_JUZ_NUMBER = 30