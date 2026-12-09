import { rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

/* Development Only Clean Rebuild: Drop Database And Migrations, Generate One Initial Migration, Migrate. */
const databasePath = process.env.DATABASE_PATH ?? 'server/data/murojaah.db'
for (const suffix of ['', '-wal', '-shm']) {
  rmSync(databasePath + suffix, { force: true })
}
rmSync('server/database/migrations', { recursive: true, force: true })
for (const commandArguments of [['drizzle-kit', 'generate', '--name', 'initial'], ['drizzle-kit', 'migrate']]) {
  const result = spawnSync('pnpm', ['exec', ...commandArguments], { stdio: 'inherit', shell: true })
  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}
