import { REWARD_CARD_STAR_TARGET } from '../../shared/utils/gameconstants'

/* Reward Card Definition Served To The Cards Page, Each Card Unlocks Only By Its Own Rule. */
export interface RewardCardDefinition {
  key: string
  name: string
  requirement: string
  icon: string
}

/* Facts About A Player Used To Decide Which Cards Are Earned. */
export interface RewardCardFacts {
  completedSurahNumbers: Set<number>
  hasFlawlessCompletedSession: boolean
  lifetimeStars: number
}

export const rewardCardDefinitions: RewardCardDefinition[] = [
  { key: 'firststep', name: 'Langkah Pertama', requirement: 'Selesaikan satu surah apa pun untuk pertama kali.', icon: 'i-lucide-footprints' },
  { key: 'flawless', name: 'Hafalan Tanpa Salah', requirement: 'Selesaikan satu sesi tanpa satu pun ketukan salah.', icon: 'i-lucide-badge-check' },
  { key: 'surahikhlas', name: 'Tuntas Surah Al-Ikhlas', requirement: 'Tuntaskan Surah Al-Ikhlas sampai selesai.', icon: 'i-lucide-book-open' },
  { key: 'surahfalaq', name: 'Tuntas Surah Al-Falaq', requirement: 'Tuntaskan Surah Al-Falaq sampai selesai.', icon: 'i-lucide-book-open' },
  { key: 'surahnas', name: 'Tuntas Surah An-Nas', requirement: 'Tuntaskan Surah An-Nas sampai selesai.', icon: 'i-lucide-book-open' },
  { key: 'stars5', name: 'Bintang 5', requirement: 'Kumpulkan 5 bintang dari sesi arena.', icon: 'i-lucide-star' }
]

/* One Rule Per Card Key, A Card Never Depends On Another Surah Or Another Card. */
const cardRuleByKey: Record<string, (facts: RewardCardFacts) => boolean> = {
  firststep: (facts) => facts.completedSurahNumbers.size > 0,
  flawless: (facts) => facts.hasFlawlessCompletedSession,
  surahikhlas: (facts) => facts.completedSurahNumbers.has(112),
  surahfalaq: (facts) => facts.completedSurahNumbers.has(113),
  surahnas: (facts) => facts.completedSurahNumbers.has(114),
  stars5: (facts) => facts.lifetimeStars >= REWARD_CARD_STAR_TARGET
}

/* Return The Keys Of Every Card Whose Own Rule Is Satisfied. */
export function findEarnedCardKeys(facts: RewardCardFacts): string[] {
  return rewardCardDefinitions.filter((cardDefinition) => cardRuleByKey[cardDefinition.key]?.(facts)).map((cardDefinition) => cardDefinition.key)
}
