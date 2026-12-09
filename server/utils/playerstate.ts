import { and, desc, eq, sql } from 'drizzle-orm'
import type { H3Event } from 'h3'
import { randomUUID } from 'node:crypto'
import { MAXIMUM_HINTS_PER_SESSION, MAXIMUM_LIVES } from '../../shared/utils/gameconstants'
import { gameSessions, playerCards, players } from '../database/schema'
import { database } from './database'
import { findEarnedCardKeys, type RewardCardFacts } from './rewardcards'

export type PlayerRow = typeof players.$inferSelect

export const PLAYER_COOKIE_NAME = 'murojaah_player'
export const PLAYER_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365
const PLAYER_TIME_ZONE = 'Asia/Jakarta'
const MILLISECONDS_PER_DAY = 86_400_000

/* Format A Date As YYYY-MM-DD In The Player Time Zone. */
export function formatPlayerDate(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: PLAYER_TIME_ZONE }).format(date)
}

/* Whole Days Between Two YYYY-MM-DD Dates, Positive When The Second Is Later. */
function countDaysBetween(earlierDate: string, laterDate: string): number {
  return Math.round((Date.parse(laterDate) - Date.parse(earlierDate)) / MILLISECONDS_PER_DAY)
}

/* Find The Logged In Player From The Session Cookie, Anyone Without A Valid Session Is Rejected. */
export function getCurrentPlayer(event: H3Event): PlayerRow {
  const deviceToken = getCookie(event, PLAYER_COOKIE_NAME)
  const existingPlayer = deviceToken ? database.select().from(players).where(eq(players.deviceToken, deviceToken)).get() : undefined
  if (!existingPlayer) {
    throw createError({ statusCode: 401, statusMessage: 'Silakan masuk dulu' })
  }
  return grantDailyLifeSafetyNet(existingPlayer)
}

/* Issue A Fresh Session Token For The Player And Put It In The Cookie, So Old Cookies Stop Working. */
export function startPlayerSession(event: H3Event, playerId: string): void {
  const deviceToken = randomUUID()
  database.update(players).set({ deviceToken }).where(eq(players.id, playerId)).run()
  setCookie(event, PLAYER_COOKIE_NAME, deviceToken, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: PLAYER_COOKIE_MAX_AGE_SECONDS })
}

/* Interim Rule Until Life Regeneration Is Decided: A Player With No Lives Gets One Life Per Day, So Nobody Is Locked Out Forever. */
function grantDailyLifeSafetyNet(player: PlayerRow): PlayerRow {
  const today = formatPlayerDate(new Date())
  if (player.lives > 0 || player.lifeSafetyNetDate === today) {
    return player
  }
  return database.update(players).set({ lives: 1, lifeSafetyNetDate: today }).where(eq(players.id, player.id)).returning().get() as PlayerRow
}

/* Streak Shown To The Player, A Gap Longer Than Yesterday Ends It Unless A Freeze Covers One Missed Day. */
export function getEffectiveStreak(player: PlayerRow, today: string = formatPlayerDate(new Date())): number {
  if (!player.lastPlayedDate) {
    return 0
  }
  const missedDays = countDaysBetween(player.lastPlayedDate, today) - 1
  return missedDays <= 0 || (missedDays === 1 && player.streakFreezeCount > 0) ? player.streakCount : 0
}

/* Streak Fields After Finishing A Session Today, A Freeze Is Consumed Only To Bridge Exactly One Missed Day. */
export function advanceStreak(player: PlayerRow, today: string): { streakCount: number, streakFreezeCount: number, lastPlayedDate: string } {
  if (player.lastPlayedDate === today) {
    return { streakCount: player.streakCount, streakFreezeCount: player.streakFreezeCount, lastPlayedDate: today }
  }
  const missedDays = player.lastPlayedDate ? countDaysBetween(player.lastPlayedDate, today) - 1 : -1
  if (missedDays === 0) {
    return { streakCount: player.streakCount + 1, streakFreezeCount: player.streakFreezeCount, lastPlayedDate: today }
  }
  if (missedDays === 1 && player.streakFreezeCount > 0) {
    return { streakCount: player.streakCount + 1, streakFreezeCount: player.streakFreezeCount - 1, lastPlayedDate: today }
  }
  return { streakCount: 1, streakFreezeCount: player.streakFreezeCount, lastPlayedDate: today }
}

/* Best Stars Per Surah, Mode, And Level From Saved Sessions, The Ceiling For Star Rewards Of That Combination. */
export function getBestStarRecords(playerId: string): StarRecord[] {
  return database.select({ surah: gameSessions.surahNumber, mode: gameSessions.mode, level: gameSessions.level, stars: sql<number>`max(${gameSessions.starsEarned})` })
    .from(gameSessions).where(eq(gameSessions.playerId, playerId)).groupBy(gameSessions.surahNumber, gameSessions.mode, gameSessions.level).all()
}

/* Facts Used To Evaluate Reward Cards, Taken From Completed Sessions Only. */
export function getRewardCardFacts(player: PlayerRow): RewardCardFacts {
  const completedSessions = database.select({ surahNumber: gameSessions.surahNumber, wrongCount: gameSessions.wrongCount })
    .from(gameSessions).where(and(eq(gameSessions.playerId, player.id), eq(gameSessions.isCompleted, true))).all()
  return {
    completedSurahNumbers: new Set(completedSessions.map((session) => session.surahNumber)),
    hasFlawlessCompletedSession: completedSessions.some((session) => session.wrongCount === 0),
    lifetimeStars: player.lifetimeStars
  }
}

/* Unlock Every Newly Earned Card And Return Their Keys, Never Touching Cards Whose Rule Is Not Met. */
export function unlockEarnedCards(player: PlayerRow): string[] {
  const collectedKeys = new Set(database.select({ cardKey: playerCards.cardKey }).from(playerCards).where(eq(playerCards.playerId, player.id)).all().map((card) => card.cardKey))
  const newKeys = findEarnedCardKeys(getRewardCardFacts(player)).filter((cardKey) => !collectedKeys.has(cardKey))
  for (const cardKey of newKeys) {
    database.insert(playerCards).values({ playerId: player.id, cardKey }).run()
  }
  return newKeys
}

/* Build The Client Snapshot From One Fresh Row Read. */
export function buildPlayerSnapshot(player: PlayerRow): PlayerSnapshot {
  return {
    email: player.email,
    isAdministrator: player.isAdministrator,
    stars: player.stars,
    lives: player.lives,
    maximumLives: MAXIMUM_LIVES,
    streakCount: getEffectiveStreak(player),
    streakFreezeCount: player.streakFreezeCount,
    hintAllowance: MAXIMUM_HINTS_PER_SESSION + player.extraHintCount,
    botColor: player.botColor,
    headwear: player.headwear,
    isSoundEffectsEnabled: player.isSoundEffectsEnabled,
    isWordAudioEnabled: player.isWordAudioEnabled,
    reminders: JSON.parse(player.reminders) as Record<string, boolean>,
    ownedItems: JSON.parse(player.ownedItems) as string[],
    collectedCardKeys: database.select({ cardKey: playerCards.cardKey }).from(playerCards).where(eq(playerCards.playerId, player.id)).orderBy(desc(playerCards.id)).all().map((card) => card.cardKey),
    starRecords: getBestStarRecords(player.id)
  }
}

/* Reload A Player Row After A Write. */
export function reloadPlayer(playerId: string): PlayerRow {
  return database.select().from(players).where(eq(players.id, playerId)).get() as PlayerRow
}
