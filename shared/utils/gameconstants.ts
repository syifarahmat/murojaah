/* Game Economy Constants Shared By The Server And The Arena, Values Follow The Decided Rules. */
export const MAXIMUM_LIVES = 5
export const MAXIMUM_HINTS_PER_SESSION = 3
export const POINTS_PER_CORRECT_UNIT = 10
export const POINTS_PER_HINT = 10
export const LIVES_REWARD_PER_PERFECT_AYAH = 1
export const LIVES_REWARD_PER_FINISHED_SESSION = 1
export const MAXIMUM_STARS_PER_LEVEL = 3
export const FLAWLESS_STAR_COUNT = 3
export const REWARD_CARD_STAR_TARGET = 5
/* Longest Gap Between Two Saves That Still Counts As Play Time, A Longer Gap Means The Player Walked Away. */
export const ACTIVE_PLAY_GAP_LIMIT_SECONDS = 30

/* Arena Event Codes Sent By The Client, One Character Per Tap In Tap Order. */
export const ARENA_EVENT_CORRECT = 'c'
export const ARENA_EVENT_WRONG = 'w'
export const ARENA_EVENT_HINT = 'h'
export const ARENA_MODE_ARRANGE_AYAH = 'arrangeayah'
export const ARENA_MODE_ARRANGE_MEANING = 'arrangemeaning'

/* Basmalah Text Shown Above The Surah Board, Except At Taubah. */
export const BASMALAH_TEXT = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ'

/* Arabic Indic Digits For The Ayah Number Circles. */
export const ARABIC_INDIC_DIGITS: string[] = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
