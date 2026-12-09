import { desc, eq } from 'drizzle-orm'
import { gameSessions } from '../../database/schema'
import { database } from '../../utils/database'

/* Return The Latest Saved Sessions Of The Current Player With The Surah Recorded At Play Time. */
export default defineEventHandler((event) => {
  const player = getCurrentPlayer(event)
  return database.select().from(gameSessions).where(eq(gameSessions.playerId, player.id)).orderBy(desc(gameSessions.id)).limit(50).all()
    .map((session) => ({ ...session, createdAt: session.createdAt.toISOString(), updatedAt: undefined }))
})
