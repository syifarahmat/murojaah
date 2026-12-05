import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import * as schema from '../database/schema'

/* SQLite File Lives At Server Data Murojaah Db, Overridable With DATABASE_PATH. */
const databasePath = process.env.DATABASE_PATH || join(process.cwd(), 'server', 'data', 'murojaah.db')
mkdirSync(dirname(databasePath), { recursive: true })

const sqliteConnection = new Database(databasePath)
sqliteConnection.pragma('journal_mode = WAL')
sqliteConnection.pragma('foreign_keys = ON')

export const database = drizzle(sqliteConnection, { schema })
