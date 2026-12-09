import { eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { database } from '../utils/database'
import { hashPassword } from '../utils/accountauth'
import { players } from './schema'

/* Initial Administrator Accounts, The Shared Password Comes From The Environment So It Never Enters Source Control. */
const ADMINISTRATOR_EMAIL_LIST = ['root@syifarahmat.click', 'syifarahmat.id@gmail.com']
const MINIMUM_PASSWORD_LENGTH = 8

/* Create Each Administrator Account When Missing, An Existing Account Keeps Its Password And Is Only Promoted. */
async function seedAdministrators(): Promise<void> {
  const administratorPassword = process.env.ADMIN_SEED_PASSWORD ?? ''
  if (administratorPassword.length < MINIMUM_PASSWORD_LENGTH) {
    throw new Error(`Set ADMIN_SEED_PASSWORD To At Least ${MINIMUM_PASSWORD_LENGTH} Characters Before Seeding.`)
  }
  for (const email of ADMINISTRATOR_EMAIL_LIST) {
    const existingPlayer = database.select({ id: players.id }).from(players).where(eq(players.email, email)).get()
    if (existingPlayer) {
      database.update(players).set({ isAdministrator: true }).where(eq(players.id, existingPlayer.id)).run()
      console.log(`Promoted existing account ${email}`)
      continue
    }
    database.insert(players).values({ email, passwordHash: await hashPassword(administratorPassword), deviceToken: randomUUID(), isAdministrator: true }).run()
    console.log(`Created administrator ${email}`)
  }
}

seedAdministrators().catch((seedError) => {
  console.error(seedError instanceof Error ? seedError.message : seedError)
  process.exit(1)
})
