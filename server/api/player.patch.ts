import { eq } from 'drizzle-orm'
import { players } from '../database/schema'
import { database } from '../utils/database'

/* Allowed Bot Colors And Headwear, Mirroring The Profile Choices Plus Owned Shop Headwear. */
const ALLOWED_BOT_COLORS = ['#10b981', '#38bdf8', '#f472b6', '#facc15', '#c084fc', '#2dd4bf', '#dc2626', '#fb923c']
const BASE_HEADWEAR = ['Tanpa', 'Peci Putih', 'Kopyah', 'Hijab', 'Topi Cap', 'Koboi', 'Bucket']
const OWNED_HEADWEAR_BY_ITEM_KEY: Record<string, string> = { goldencap: 'Peci Emas', coolglasses: 'Kacamata Keren' }
const REMINDER_TIMES = ['05:30', '12:30', '15:30', '18:30']

/* Update Profile And Reminder Settings, Every Field Is Validated Against The Allowed Values. */
export default defineEventHandler(async (event): Promise<PlayerSnapshot> => {
  const player = getCurrentPlayer(event)
  const body = await readBody<Record<string, unknown>>(event)
  const updates: Partial<typeof players.$inferInsert> = {}
  const ownedHeadwear = (JSON.parse(player.ownedItems) as string[]).map((itemKey) => OWNED_HEADWEAR_BY_ITEM_KEY[itemKey]).filter(Boolean)
  if (body.botColor !== undefined) {
    if (typeof body.botColor !== 'string' || !ALLOWED_BOT_COLORS.includes(body.botColor)) {
      throw createError({ statusCode: 422, statusMessage: 'Warna bot tidak dikenal' })
    }
    updates.botColor = body.botColor
  }
  if (body.headwear !== undefined) {
    if (typeof body.headwear !== 'string' || ![...BASE_HEADWEAR, ...ownedHeadwear].includes(body.headwear)) {
      throw createError({ statusCode: 422, statusMessage: 'Penutup kepala belum dimiliki atau tidak dikenal' })
    }
    updates.headwear = body.headwear
  }
  for (const [bodyKey, columnKey] of [['isSoundEffectsEnabled', 'isSoundEffectsEnabled'], ['isWordAudioEnabled', 'isWordAudioEnabled']] as const) {
    if (body[bodyKey] !== undefined) {
      if (typeof body[bodyKey] !== 'boolean') {
        throw createError({ statusCode: 422, statusMessage: 'Pengaturan harus berupa nyala atau mati' })
      }
      updates[columnKey] = body[bodyKey]
    }
  }
  if (body.reminders !== undefined) {
    const reminders = body.reminders as Record<string, unknown>
    if (typeof reminders !== 'object' || reminders === null || REMINDER_TIMES.some((time) => typeof reminders[time] !== 'boolean')) {
      throw createError({ statusCode: 422, statusMessage: 'Pengingat harus memuat empat waktu' })
    }
    updates.reminders = JSON.stringify(Object.fromEntries(REMINDER_TIMES.map((time) => [time, reminders[time]])))
  }
  if (Object.keys(updates).length > 0) {
    database.update(players).set(updates).where(eq(players.id, player.id)).run()
  }
  return buildPlayerSnapshot(reloadPlayer(player.id))
})
