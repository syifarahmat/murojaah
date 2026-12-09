import {
  ARENA_EVENT_CORRECT, ARENA_EVENT_HINT, ARENA_EVENT_WRONG, LIVES_REWARD_PER_FINISHED_SESSION,
  LIVES_REWARD_PER_PERFECT_AYAH, MAXIMUM_LIVES, POINTS_PER_CORRECT_UNIT, POINTS_PER_HINT
} from '../../shared/utils/gameconstants'

/* Input Of One Session Replay, Unit Counts Are Words In Arrange Ayah Mode And Meaning Chunks In Arrange Meaning Mode. */
export interface SessionReplayInput {
  unitCountPerAyah: number[]
  startingLives: number
  hintAllowance: number
  events: string
}

/* Result Of One Session Replay, Computed Only On The Server. */
export interface SessionReplayResult {
  isCompleted: boolean
  score: number
  correctCount: number
  wrongCount: number
  hintCount: number
  maximumCombo: number
  perfectAyahCount: number
  starsEarned: number
  livesAfter: number
  /* Live State At The End Of The Log, Used To Resume A Session That Is Not Finished Yet. */
  lives: number
  ayahIndex: number
  placedInAyah: number
  wrongInAyah: number
  combo: number
}

/* Replay The Tap Log Against The Real Surah Structure, Rejecting Any Impossible Sequence. */
export function replaySession(input: SessionReplayInput, isUnfinishedAllowed = false): SessionReplayResult {
  let lives = input.startingLives
  let ayahIndex = 0
  let placedInAyah = 0
  let wrongInAyah = 0
  let combo = 0
  const result = { score: 0, correctCount: 0, wrongCount: 0, hintCount: 0, maximumCombo: 0, perfectAyahCount: 0 }
  let isFailed = false
  /* An Ayah Without Units Completes Itself As A Perfect Ayah, Exactly Like The Arena Does On Setup. */
  const skipEmptyAyahs = () => {
    while (ayahIndex < input.unitCountPerAyah.length && input.unitCountPerAyah[ayahIndex] === 0) {
      result.perfectAyahCount += 1
      lives = Math.min(MAXIMUM_LIVES, lives + LIVES_REWARD_PER_PERFECT_AYAH)
      ayahIndex += 1
    }
  }
  skipEmptyAyahs()
  for (const eventCode of input.events) {
    if (isFailed || ayahIndex >= input.unitCountPerAyah.length) {
      throw createError({ statusCode: 400, statusMessage: 'Urutan ketukan tidak valid' })
    }
    if (eventCode === ARENA_EVENT_WRONG) {
      result.wrongCount += 1
      wrongInAyah += 1
      combo = 0
      lives -= 1
      isFailed = lives <= 0
      continue
    }
    if (eventCode === ARENA_EVENT_HINT) {
      result.hintCount += 1
      result.score += POINTS_PER_HINT
      if (result.hintCount > input.hintAllowance) {
        throw createError({ statusCode: 400, statusMessage: 'Bantuan melebihi jatah' })
      }
    } else if (eventCode === ARENA_EVENT_CORRECT) {
      result.correctCount += 1
      result.score += POINTS_PER_CORRECT_UNIT
      combo += 1
      result.maximumCombo = Math.max(result.maximumCombo, combo)
    } else {
      throw createError({ statusCode: 400, statusMessage: 'Kode ketukan tidak dikenal' })
    }
    placedInAyah += 1
    if (placedInAyah >= (input.unitCountPerAyah[ayahIndex] ?? 0)) {
      if (wrongInAyah === 0) {
        result.perfectAyahCount += 1
        lives = Math.min(MAXIMUM_LIVES, lives + LIVES_REWARD_PER_PERFECT_AYAH)
      }
      ayahIndex += 1
      placedInAyah = 0
      wrongInAyah = 0
      skipEmptyAyahs()
    }
  }
  const isCompleted = !isFailed && ayahIndex === input.unitCountPerAyah.length
  if (!isCompleted && !isFailed && !isUnfinishedAllowed) {
    throw createError({ statusCode: 400, statusMessage: 'Sesi belum selesai' })
  }
  /* Stars Follow The Prototype Rule: Flawless Gives Three, Otherwise Two With Three Or More Lives Left, Else One. */
  const starsEarned = !isCompleted ? 0 : result.wrongCount === 0 ? 3 : lives >= 3 ? 2 : 1
  const livesAfter = isCompleted ? Math.min(MAXIMUM_LIVES, lives + LIVES_REWARD_PER_FINISHED_SESSION) : 0
  return { ...result, isCompleted, starsEarned, livesAfter, lives, ayahIndex, placedInAyah, wrongInAyah, combo }
}
