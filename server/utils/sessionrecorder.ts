import { and, eq } from 'drizzle-orm'
import { ACTIVE_PLAY_GAP_LIMIT_SECONDS, MAXIMUM_HINTS_PER_SESSION, MAXIMUM_STARS_PER_LEVEL } from '../../shared/utils/gameconstants'
import { getBestStars } from '../../shared/utils/starstats'
import { gameSessions, players, sessionProgress } from '../database/schema'
import { database } from './database'
import { advanceStreak, formatPlayerDate, getBestStarRecords, unlockEarnedCards, type PlayerRow } from './playerstate'
import { loadSurahDetail } from './qurandata'
import { replaySession } from './gamescoring'

/* Validated Request Body For Saving One Arena Session. */
export interface SaveSessionRequest {
  surah: number
  mode: 'arrangeayah' | 'arrangemeaning'
  level: number
  events: string
}

/* Validate The Untrusted Request Body Before Anything Is Replayed. */
export function validateSaveSessionRequest(body: Record<string, unknown>): SaveSessionRequest {
  const { surah, mode, level, events } = body
  if (!Number.isInteger(surah) || (surah as number) < 1 || (surah as number) > 114) {
    throw createError({ statusCode: 422, statusMessage: 'Nomor surah tidak valid' })
  }
  if (mode !== 'arrangeayah' && mode !== 'arrangemeaning') {
    throw createError({ statusCode: 422, statusMessage: 'Mode permainan tidak valid' })
  }
  if (!Number.isInteger(level) || (level as number) < 1 || (level as number) > 3) {
    throw createError({ statusCode: 422, statusMessage: 'Level tidak valid' })
  }
  if (typeof events !== 'string' || events.length === 0 || events.length > 5000) {
    throw createError({ statusCode: 422, statusMessage: 'Catatan ketukan tidak valid' })
  }
  return { surah: surah as number, mode, level: level as number, events }
}

/* Seconds Of Active Play Since The Last Save, Capped So A Player Who Walks Away Does Not Inflate Play Time. */
function measureActiveGapSeconds(lastSavedAt: Date): number {
  return Math.min(ACTIVE_PLAY_GAP_LIMIT_SECONDS, Math.max(0, Math.floor((Date.now() - lastSavedAt.getTime()) / 1000)))
}

/* Units Per Ayah Are Words In Arrange Ayah Mode And Meaning Chunks In Arrange Meaning Mode. */
function getUnitCountPerAyah(surahDetail: SurahDetail, mode: SaveSessionRequest['mode']): number[] {
  return surahDetail.ayahs.map((ayah) => mode === 'arrangeayah' ? ayah.words.length : ayah.artiChunks.length)
}

/* Row Condition For The Unfinished Session Of One Player Surah Mode And Level. */
function progressMatches(playerId: string, request: Pick<SaveSessionRequest, 'surah' | 'mode' | 'level'>) {
  return and(eq(sessionProgress.playerId, playerId), eq(sessionProgress.surahNumber, request.surah), eq(sessionProgress.mode, request.mode), eq(sessionProgress.level, request.level))
}

function findSessionProgress(playerId: string, request: Pick<SaveSessionRequest, 'surah' | 'mode' | 'level'>) {
  return database.select().from(sessionProgress).where(progressMatches(playerId, request)).get()
}

/* Validate The Query Of A Progress Request, Surah Mode And Level Only. */
export function validateProgressQuery(query: Record<string, unknown>): Pick<SaveSessionRequest, 'surah' | 'mode' | 'level'> {
  const { surah, mode, level } = validateSaveSessionRequest({ surah: Number(query.surah), mode: query.mode, level: Number(query.level), events: 'c' })
  return { surah, mode, level }
}

/* Resume State Of An Unfinished Session, Null When There Is Nothing To Resume. */
export async function loadArenaProgress(player: PlayerRow, request: Pick<SaveSessionRequest, 'surah' | 'mode' | 'level'>): Promise<ArenaProgress | null> {
  const savedProgress = findSessionProgress(player.id, request)
  if (!savedProgress) {
    return null
  }
  const replay = replaySession({
    unitCountPerAyah: getUnitCountPerAyah(await loadSurahDetail(request.surah), request.mode),
    startingLives: savedProgress.startingLives,
    hintAllowance: savedProgress.hintAllowance,
    events: savedProgress.events
  }, true)
  return {
    events: savedProgress.events,
    ayahIndex: replay.ayahIndex,
    placedInAyah: replay.placedInAyah,
    wrongInAyah: replay.wrongInAyah,
    lives: replay.lives,
    remainingHints: savedProgress.hintAllowance - replay.hintCount,
    score: replay.score,
    combo: replay.combo,
    maximumCombo: replay.maximumCombo,
    correctCount: replay.correctCount,
    wrongCount: replay.wrongCount,
    perfectAyahCount: replay.perfectAyahCount
  }
}

/* Save The Tap Log Of A Session In Progress After Replaying It, A Finished Or Failed Log Is Left To The Final Save. */
export async function saveArenaProgress(player: PlayerRow, request: SaveSessionRequest): Promise<void> {
  const savedProgress = findSessionProgress(player.id, request)
  const startingLives = savedProgress?.startingLives ?? player.lives
  const hintAllowance = savedProgress?.hintAllowance ?? MAXIMUM_HINTS_PER_SESSION + player.extraHintCount
  const replay = replaySession({ unitCountPerAyah: getUnitCountPerAyah(await loadSurahDetail(request.surah), request.mode), startingLives, hintAllowance, events: request.events }, true)
  /* A Late Request Carrying A Shorter Log Than The Saved One Is Ignored, Logs Only Ever Grow. */
  if (replay.isCompleted || replay.lives <= 0 || (savedProgress && savedProgress.events.length >= request.events.length)) {
    return
  }
  if (savedProgress) {
    database.update(sessionProgress).set({ events: request.events, playDuration: savedProgress.playDuration + measureActiveGapSeconds(savedProgress.updatedAt) }).where(eq(sessionProgress.id, savedProgress.id)).run()
    return
  }
  database.insert(sessionProgress).values({ playerId: player.id, surahNumber: request.surah, mode: request.mode, level: request.level, startingLives, hintAllowance, events: request.events }).run()
}

/* Drop The Unfinished Session So The Surah Starts From The First Ayah Again. */
export function discardArenaProgress(playerId: string, request: Pick<SaveSessionRequest, 'surah' | 'mode' | 'level'>): void {
  database.delete(sessionProgress).where(progressMatches(playerId, request)).run()
}

/* Replay The Session On The Server, Then Save Session, Stars, Lives, Streak, And Cards In One Transaction. */
export async function saveArenaSession(player: PlayerRow, request: SaveSessionRequest): Promise<SaveSessionResult> {
  if (player.lives <= 0 && !findSessionProgress(player.id, request)) {
    throw createError({ statusCode: 409, statusMessage: 'Nyawa habis, isi ulang nyawa di toko' })
  }
  const surahDetail = await loadSurahDetail(request.surah)
  const unitCountPerAyah = getUnitCountPerAyah(surahDetail, request.mode)
  /* A Resumed Session Is Replayed With The Lives And Hints It Started With, Not With Today's Balance. */
  const savedProgress = findSessionProgress(player.id, request)
  const replay = replaySession({
    unitCountPerAyah,
    startingLives: savedProgress?.startingLives ?? player.lives,
    hintAllowance: savedProgress?.hintAllowance ?? MAXIMUM_HINTS_PER_SESSION + player.extraHintCount,
    events: request.events
  })
  return database.transaction((transaction) => {
    transaction.delete(sessionProgress).where(progressMatches(player.id, request)).run()
    /* Stars Reward Only The Improvement Over The Best Earlier Result Of This Surah, Mode, And Level, So Replays Cannot Farm Stars. */
    const bestEarlierStars = getBestStars(getBestStarRecords(player.id), request.surah, request.mode, request.level)
    const starsAwarded = Math.max(0, Math.min(MAXIMUM_STARS_PER_LEVEL, replay.starsEarned) - bestEarlierStars)
    const inserted = transaction.insert(gameSessions).values({
      playerId: player.id,
      surahNumber: request.surah,
      surahNameLatin: surahDetail.nameLatin,
      mode: request.mode,
      level: request.level,
      wordCount: unitCountPerAyah.reduce((total, unitCount) => total + unitCount, 0),
      correctCount: replay.correctCount,
      wrongCount: replay.wrongCount,
      hintCount: replay.hintCount,
      score: replay.score,
      maximumCombo: replay.maximumCombo,
      perfectAyahCount: replay.perfectAyahCount,
      starsEarned: replay.starsEarned,
      starsAwarded,
      playDuration: savedProgress ? savedProgress.playDuration + measureActiveGapSeconds(savedProgress.updatedAt) : 0,
      isCompleted: replay.isCompleted
    }).returning({ id: gameSessions.id }).get()
    const extraHintsUsed = Math.max(0, replay.hintCount - MAXIMUM_HINTS_PER_SESSION)
    const streak = replay.isCompleted ? advanceStreak(player, formatPlayerDate(new Date())) : {}
    transaction.update(players).set({
      lives: replay.livesAfter,
      stars: player.stars + starsAwarded,
      lifetimeStars: player.lifetimeStars + starsAwarded,
      extraHintCount: player.extraHintCount - extraHintsUsed,
      ...streak
    }).where(eq(players.id, player.id)).run()
    const refreshedPlayer = transaction.select().from(players).where(eq(players.id, player.id)).get() as PlayerRow
    return {
      sessionId: inserted.id,
      surahNameLatin: surahDetail.nameLatin,
      isCompleted: replay.isCompleted,
      score: replay.score,
      starsEarned: replay.starsEarned,
      starsAwarded,
      livesAfter: replay.livesAfter,
      maximumCombo: replay.maximumCombo,
      perfectAyahCount: replay.perfectAyahCount,
      newCardKeys: unlockEarnedCards(refreshedPlayer)
    }
  })
}
