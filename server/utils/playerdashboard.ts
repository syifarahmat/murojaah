import { and, desc, eq, sql } from 'drizzle-orm'
import { gameSessions, sessionProgress } from '../database/schema'
import { database } from './database'

const RECENT_SESSION_LIMIT = 5

/* Build The Dashboard Figures Of One Player From Saved Sessions And Unfinished Progress. */
export function buildPlayerDashboard(playerId: string): PlayerDashboard {
  const totals = database.select({
    totalSessionCount: sql<number>`count(*)`,
    completedSessionCount: sql<number>`coalesce(sum(${gameSessions.isCompleted}), 0)`,
    correctTotal: sql<number>`coalesce(sum(${gameSessions.correctCount}), 0)`,
    wrongTotal: sql<number>`coalesce(sum(${gameSessions.wrongCount}), 0)`,
    highestScore: sql<number>`coalesce(max(${gameSessions.score}), 0)`,
    perfectAyahTotal: sql<number>`coalesce(sum(${gameSessions.perfectAyahCount}), 0)`,
    totalPlayDuration: sql<number>`coalesce(sum(${gameSessions.playDuration}), 0)`
  }).from(gameSessions).where(eq(gameSessions.playerId, playerId)).get()
  const completedSurahCount = database.select({ surah: gameSessions.surahNumber }).from(gameSessions)
    .where(and(eq(gameSessions.playerId, playerId), eq(gameSessions.isCompleted, true))).groupBy(gameSessions.surahNumber).all().length
  const answerTotal = (totals?.correctTotal ?? 0) + (totals?.wrongTotal ?? 0)
  return {
    totalSessionCount: totals?.totalSessionCount ?? 0,
    completedSessionCount: totals?.completedSessionCount ?? 0,
    completedSurahCount,
    accuracyPercent: answerTotal === 0 ? 0 : Math.round(((totals?.correctTotal ?? 0) / answerTotal) * 100),
    highestScore: totals?.highestScore ?? 0,
    perfectAyahTotal: totals?.perfectAyahTotal ?? 0,
    totalPlayDuration: totals?.totalPlayDuration ?? 0,
    recentSessions: database.select().from(gameSessions).where(eq(gameSessions.playerId, playerId)).orderBy(desc(gameSessions.id)).limit(RECENT_SESSION_LIMIT).all()
      .map((session) => ({ id: session.id, surah: session.surahNumber, surahNameLatin: session.surahNameLatin, mode: session.mode, level: session.level, score: session.score, starsEarned: session.starsEarned, playDuration: session.playDuration, isCompleted: session.isCompleted, createdAt: session.createdAt.toISOString() })),
    unfinishedSessions: database.select({ surah: sessionProgress.surahNumber, mode: sessionProgress.mode, level: sessionProgress.level }).from(sessionProgress)
      .where(eq(sessionProgress.playerId, playerId)).orderBy(desc(sessionProgress.updatedAt)).all()
  }
}
