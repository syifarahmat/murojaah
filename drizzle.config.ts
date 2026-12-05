import { defineConfig } from 'drizzle-kit'

/* Same Database File The App Uses, DATABASE_PATH From Environment Else The Development Default. */
export default defineConfig({
  dialect: 'sqlite',
  schema: './server/database/schema.ts',
  out: './server/database/migrations',
  dbCredentials: {
    url: process.env.DATABASE_PATH || './server/data/murojaah.db'
  }
})
