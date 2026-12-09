import { randomUUIDv7 } from 'node:crypto'
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

/* Shared Audit Columns, Stored In UTC As Unix Epoch Seconds, Defined Once For Every Application Table. */
const auditColumns = {
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()).$onUpdateFn(() => new Date())
}

/* Player Account, Single Source Of Truth For Stars, Lives, Streak, Bot, And Settings. */
export const players = sqliteTable('players', {
  id: text('id').primaryKey().$defaultFn(randomUUIDv7),
  /* Session Token Stored In The Cookie, Rotated On Every Login. */
  deviceToken: text('device_token').notNull().unique(),
  /* Account Credentials, Every Player Registers With Email And Password, No Email Verification By Decision. */
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  /* Administrator Flag, Set Only By The Seed Script, No Registration Route Can Grant It. */
  isAdministrator: integer('is_administrator', { mode: 'boolean' }).notNull().default(false),
  stars: integer('stars').notNull().default(0),
  lifetimeStars: integer('lifetime_stars').notNull().default(0),
  lives: integer('lives').notNull().default(5),
  streakCount: integer('streak_count').notNull().default(0),
  /* Last Day With A Finished Session, Formatted YYYY-MM-DD In The Asia Jakarta Time Zone. */
  lastPlayedDate: text('last_played_date'),
  /* Day The Interim One Life Safety Net Was Last Granted, YYYY-MM-DD In Asia Jakarta. */
  lifeSafetyNetDate: text('life_safety_net_date'),
  streakFreezeCount: integer('streak_freeze_count').notNull().default(0),
  extraHintCount: integer('extra_hint_count').notNull().default(0),
  botColor: text('bot_color').notNull().default('#10b981'),
  headwear: text('headwear').notNull().default('Tanpa'),
  isSoundEffectsEnabled: integer('is_sound_effects_enabled', { mode: 'boolean' }).notNull().default(true),
  isWordAudioEnabled: integer('is_word_audio_enabled', { mode: 'boolean' }).notNull().default(true),
  /* JSON Object Of Reminder Time To Boolean, For Example {"18:30":true}. */
  reminders: text('reminders').notNull().default('{"05:30":false,"12:30":false,"15:30":false,"18:30":true}'),
  /* JSON Array Of Shop Item Keys Already Owned By The Player. */
  ownedItems: text('owned_items').notNull().default('[]'),
  ...auditColumns
})

/* Arena Session History, Insert Only, Never Edited After It Is Saved. */
export const gameSessions = sqliteTable('game_sessions', {
  id: text('id').primaryKey().$defaultFn(randomUUIDv7),
  playerId: text('player_id').notNull().references(() => players.id),
  surahNumber: integer('surah_number').notNull(),
  surahNameLatin: text('surah_name_latin').notNull(),
  mode: text('mode').notNull(),
  level: integer('level').notNull(),
  wordCount: integer('word_count').notNull(),
  correctCount: integer('correct_count').notNull(),
  wrongCount: integer('wrong_count').notNull(),
  hintCount: integer('hint_count').notNull(),
  score: integer('score').notNull(),
  maximumCombo: integer('maximum_combo').notNull(),
  perfectAyahCount: integer('perfect_ayah_count').notNull(),
  starsEarned: integer('stars_earned').notNull(),
  /* Stars Actually Added To The Balance, Only The Improvement Over The Best Earlier Result Of The Same Surah. */
  starsAwarded: integer('stars_awarded').notNull(),
  /* Active Play Time In Seconds, Measured By The Server From The Gaps Between Progress Saves, Never Sent By The Client. */
  playDuration: integer('play_duration').notNull().default(0),
  isCompleted: integer('is_completed', { mode: 'boolean' }).notNull(),
  ...auditColumns
}, (sessionTable) => [
  index('game_sessions_player_id_idx').on(sessionTable.playerId)
])

/* Reward Cards Already Collected By A Player, One Row Per Card. */
export const playerCards = sqliteTable('player_cards', {
  id: text('id').primaryKey().$defaultFn(randomUUIDv7),
  playerId: text('player_id').notNull().references(() => players.id),
  cardKey: text('card_key').notNull(),
  ...auditColumns
}, (cardTable) => [
  uniqueIndex('player_cards_player_card_idx').on(cardTable.playerId, cardTable.cardKey)
])

/* Shop Transaction History, Insert Only, Amounts In Stars With Negative Values For Spending. */
export const shopTransactions = sqliteTable('shop_transactions', {
  id: text('id').primaryKey().$defaultFn(randomUUIDv7),
  playerId: text('player_id').notNull().references(() => players.id),
  productKey: text('product_key').notNull(),
  description: text('description').notNull(),
  kind: text('kind').notNull(),
  starAmount: integer('star_amount').notNull(),
  status: text('status').notNull(),
  ...auditColumns
}, (transactionTable) => [
  index('shop_transactions_player_id_idx').on(transactionTable.playerId)
])

/* Arena Session Still Being Played, One Row Per Player Surah Mode And Level, Holds The Tap Log So The Session Resumes Where It Stopped. */
export const sessionProgress = sqliteTable('session_progress', {
  id: text('id').primaryKey().$defaultFn(randomUUIDv7),
  playerId: text('player_id').notNull().references(() => players.id),
  surahNumber: integer('surah_number').notNull(),
  mode: text('mode').notNull(),
  level: integer('level').notNull(),
  /* Lives And Hint Allowance Fixed When The Session Began, So Replaying The Log Always Gives The Same State. */
  startingLives: integer('starting_lives').notNull(),
  hintAllowance: integer('hint_allowance').notNull(),
  /* Active Play Time In Seconds Accumulated Over Every Save Of This Unfinished Session. */
  playDuration: integer('play_duration').notNull().default(0),
  events: text('events').notNull(),
  ...auditColumns
}, (progressTable) => [
  uniqueIndex('session_progress_player_surah_mode_level_idx').on(progressTable.playerId, progressTable.surahNumber, progressTable.mode, progressTable.level)
])
