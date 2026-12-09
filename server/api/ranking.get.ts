import { and, eq, gte, sql } from 'drizzle-orm'
import { gameSessions } from '../database/schema'
import { database } from '../utils/database'

const CALENDAR_DAY_COUNT = 7
const MILLISECONDS_PER_DAY = 86_400_000

/* Personal Statistics And The Seven Day Streak Calendar, Aggregated From Saved Sessions Only. */
export default defineEventHandler((event) => {
  const player = getCurrentPlayer(event)
  const [totals] = database.select({
    totalScore: sql<number>`coalesce(sum(${gameSessions.score}), 0)`,
    correctCount: sql<number>`coalesce(sum(${gameSessions.correctCount}), 0)`,
    wrongCount: sql<number>`coalesce(sum(${gameSessions.wrongCount}), 0)`,
    maximumCombo: sql<number>`coalesce(max(${gameSessions.maximumCombo}), 0)`
  }).from(gameSessions).where(eq(gameSessions.playerId, player.id)).all()
  const completedSurahCount = database.select({ surahNumber: gameSessions.surahNumber }).from(gameSessions)
    .where(and(eq(gameSessions.playerId, player.id), eq(gameSessions.isCompleted, true))).groupBy(gameSessions.surahNumber).all().length
  const windowStart = new Date(Date.now() - (CALENDAR_DAY_COUNT + 1) * MILLISECONDS_PER_DAY)
  const activeDates = new Set(database.select({ createdAt: gameSessions.createdAt }).from(gameSessions)
    .where(and(eq(gameSessions.playerId, player.id), eq(gameSessions.isCompleted, true), gte(gameSessions.createdAt, windowStart))).all()
    .map((session) => formatPlayerDate(session.createdAt)))
  const calendar = Array.from({ length: CALENDAR_DAY_COUNT }, (_unused, dayIndex) => {
    const date = new Date(Date.now() - (CALENDAR_DAY_COUNT - 1 - dayIndex) * MILLISECONDS_PER_DAY)
    const dateText = formatPlayerDate(date)
    return { date: dateText, isToday: dayIndex === CALENDAR_DAY_COUNT - 1, isActive: activeDates.has(dateText) }
  })
  const answeredCount = (totals?.correctCount ?? 0) + (totals?.wrongCount ?? 0)
  return {
    totalScore: totals?.totalScore ?? 0,
    accuracyPercentage: answeredCount === 0 ? 0 : Math.round(((totals?.correctCount ?? 0) / answeredCount) * 100),
    completedSurahCount,
    maximumCombo: totals?.maximumCombo ?? 0,
    streakCount: buildPlayerSnapshot(player).streakCount,
    calendar
  }
})
