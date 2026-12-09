import { eq } from 'drizzle-orm'
import { MAXIMUM_LIVES } from '../../../shared/utils/gameconstants'
import { players, shopTransactions } from '../../database/schema'
import { database } from '../../utils/database'
import { HINTS_PER_HINT_PACK, starExchangeProducts } from '../../utils/shopcatalogue'

/* Exchange Stars For A Power Up, Balance Check, Effect, And Transaction Record Happen In One Transaction. */
export default defineEventHandler(async (event): Promise<PlayerSnapshot> => {
  const player = getCurrentPlayer(event)
  const { productKey } = await readBody<{ productKey?: unknown }>(event)
  const product = starExchangeProducts.find((candidate) => candidate.key === productKey)
  if (!product) {
    throw createError({ statusCode: 422, statusMessage: 'Produk tidak dikenal' })
  }
  const ownedItems = JSON.parse(player.ownedItems) as string[]
  if (product.key === 'fulllives' && player.lives >= MAXIMUM_LIVES) {
    throw createError({ statusCode: 409, statusMessage: 'Nyawa sudah penuh' })
  }
  if ((product.key === 'goldencap' || product.key === 'coolglasses') && ownedItems.includes(product.key)) {
    throw createError({ statusCode: 409, statusMessage: 'Barang ini sudah kamu miliki' })
  }
  if (player.stars < product.starCost) {
    throw createError({ statusCode: 409, statusMessage: 'Bintang belum cukup' })
  }
  const effectByKey: Record<string, Partial<typeof players.$inferInsert>> = {
    fulllives: { lives: MAXIMUM_LIVES },
    streakfreeze: { streakFreezeCount: player.streakFreezeCount + 1 },
    hintpack: { extraHintCount: player.extraHintCount + HINTS_PER_HINT_PACK },
    goldencap: { ownedItems: JSON.stringify([...ownedItems, product.key]), headwear: 'Peci Emas' },
    coolglasses: { ownedItems: JSON.stringify([...ownedItems, product.key]), headwear: 'Kacamata Keren' }
  }
  database.transaction((transaction) => {
    transaction.update(players).set({ ...effectByKey[product.key], stars: player.stars - product.starCost }).where(eq(players.id, player.id)).run()
    transaction.insert(shopTransactions).values({
      playerId: player.id,
      productKey: product.key,
      description: `Tukar bintang: ${product.name}`,
      kind: 'Penukaran Bintang',
      starAmount: -product.starCost,
      status: 'Berhasil'
    }).run()
  })
  return buildPlayerSnapshot(reloadPlayer(player.id))
})
