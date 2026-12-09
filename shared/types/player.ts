/* Best Stars Of One Surah, Mode, And Level Combination. */
export interface StarRecord {
  surah: number
  mode: string
  level: number
  stars: number
}

/* Player Shape Returned To The Client, One Source For Header, Shop, Arena, And Profile. */
export interface PlayerSnapshot {
  email: string
  isAdministrator: boolean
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
  starRecords: StarRecord[]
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

/* One Saved Session Line In The Dashboard History. */
export interface DashboardSessionSummary {
  id: string
  surah: number
  surahNameLatin: string
  mode: string
  level: number
  score: number
  starsEarned: number
  playDuration: number
  isCompleted: boolean
  createdAt: string
}

/* One Unfinished Arena Session The Player Can Resume. */
export interface DashboardUnfinishedSession {
  surah: number
  mode: string
  level: number
}

/* Player Dashboard Figures, Every Number Is Computed By The Server From Saved Sessions. */
export interface PlayerDashboard {
  totalSessionCount: number
  completedSessionCount: number
  completedSurahCount: number
  accuracyPercent: number
  highestScore: number
  perfectAyahTotal: number
  totalPlayDuration: number
  recentSessions: DashboardSessionSummary[]
  unfinishedSessions: DashboardUnfinishedSession[]
}
