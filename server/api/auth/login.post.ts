import { eq } from 'drizzle-orm'
import { players } from '../../database/schema'
import { database } from '../../utils/database'

/* Log In With Email And Password, A Fresh Session Token Is Issued So Old Cookies Stop Working. */
export default defineEventHandler(async (event): Promise<PlayerSnapshot> => {
  const { email, password } = validateCredentials(await readBody<Record<string, unknown>>(event))
  const account = database.select().from(players).where(eq(players.email, email)).get()
  if (!account || !(await verifyPassword(password, account.passwordHash))) {
    throw createError({ statusCode: 401, statusMessage: 'Email atau kata sandi salah' })
  }
  startPlayerSession(event, account.id)
  return buildPlayerSnapshot(reloadPlayer(account.id))
})
