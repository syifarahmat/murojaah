import { desc, eq } from 'drizzle-orm'
import { shopTransactions } from '../database/schema'
import { database } from '../utils/database'

/* Return The Shop Transaction History Of The Current Player, Newest First. */
export default defineEventHandler((event) => {
  const player = getCurrentPlayer(event)
  return database.select().from(shopTransactions).where(eq(shopTransactions.playerId, player.id)).orderBy(desc(shopTransactions.id)).all()
    .map((transaction) => ({ ...transaction, createdAt: transaction.createdAt.toISOString(), updatedAt: undefined }))
})
