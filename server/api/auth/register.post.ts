import { eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { players } from '../../database/schema'
import { database } from '../../utils/database'

/* Register A New Player With Email And Password, Then Log Them In. */
export default defineEventHandler(async (event): Promise<PlayerSnapshot> => {
  const { email, password } = validateCredentials(await readBody<Record<string, unknown>>(event))
  if (database.select({ id: players.id }).from(players).where(eq(players.email, email)).get()) {
    throw createError({ statusCode: 409, statusMessage: 'Email sudah terdaftar' })
  }
  const player = database.insert(players).values({ email, passwordHash: await hashPassword(password), deviceToken: randomUUID() }).returning().get()
  startPlayerSession(event, player.id)
  return buildPlayerSnapshot(reloadPlayer(player.id))
})
