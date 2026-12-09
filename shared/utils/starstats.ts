/* Star Statistics Over The Best Result Of Every Surah, Mode, And Level Combination, Shared By Hub Cards And The Setup Dialog. */
export const ARENA_LEVEL_COUNT = 3
export const ARENA_MODE_LIST = ['arrangeayah', 'arrangemeaning'] as const

/* Best Stars Of One Surah, Mode, And Level, Zero When That Combination Was Never Finished. */
export function getBestStars(starRecordList: StarRecord[] | undefined, surah: number, mode: string, level: number): number {
  return starRecordList?.find((starRecord) => starRecord.surah === surah && starRecord.mode === mode && starRecord.level === level)?.stars ?? 0
}

/* Average Stars Of One Surah Over All Mode And Level Combinations, Unplayed Combinations Count As Zero. */
export function getAverageStarsOfSurah(starRecordList: StarRecord[] | undefined, surah: number): number {
  const combinationCount = ARENA_MODE_LIST.length * ARENA_LEVEL_COUNT
  const starTotal = (starRecordList ?? []).filter((starRecord) => starRecord.surah === surah).reduce((total, starRecord) => total + starRecord.stars, 0)
  return starTotal / combinationCount
}

/* Average Of The Surah Averages In A Juz Range, Unplayed Surahs Count As Zero, So One Perfect Surah Never Fills The Whole Juz. */
export function getAverageStarsOfJuz(starRecordList: StarRecord[] | undefined, firstSurah: number, lastSurah: number): number {
  let starTotal = 0
  for (let surah = firstSurah; surah <= lastSurah; surah += 1) {
    starTotal += getAverageStarsOfSurah(starRecordList, surah)
  }
  return starTotal / (lastSurah - firstSurah + 1)
}
