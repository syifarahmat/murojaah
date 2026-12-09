/* Player Shape Returned To The Client, One Source For Header, Shop, Arena, And Profile. */
export interface PlayerSnapshot {
  email: string
  stars: number
  lives: number
  maximumLives: number
  streakCount: number
  streakFreezeCount: number
  hintAllowance: number
  botColor: string
  headwear: string
  isSoundEffectsEnabled: boolean
  isWordAudioEnabled: boolean
  reminders: Record<string, boolean>
  ownedItems: string[]
  collectedCardKeys: string[]
  bestStarsBySurah: Record<number, number>
}

/* Result Returned To The Arena After A Session Is Saved. */
export interface SaveSessionResult {
  sessionId: string
  surahNameLatin: string
  isCompleted: boolean
  score: number
  starsEarned: number
  starsAwarded: number
  livesAfter: number
  maximumCombo: number
  perfectAyahCount: number
  newCardKeys: string[]
}

/* Arena Session Still Being Played, Every Number Is Computed By The Server From The Saved Tap Log. */
export interface ArenaProgress {
  events: string
  ayahIndex: number
  placedInAyah: number
  wrongInAyah: number
  lives: number
  remainingHints: number
  score: number
  combo: number
  maximumCombo: number
  correctCount: number
  wrongCount: number
  perfectAyahCount: number
}
