/* Apply Initial Drizzle Migration To Player Database. */
/* Resolve Paths From Script Location So It Runs From App Root, Output Directory, Or Deploy Directory. */
const path = require('node:path');
const fileSystem = require('node:fs');
const crypto = require('node:crypto');
const scriptDirectory = __dirname;
const scriptParentName = path.basename(scriptDirectory);
const applicationDirectory = (scriptParentName === '.output' || scriptParentName === 'deploy') ? path.dirname(scriptDirectory) : scriptDirectory;
const betterSqlitePath = path.join(applicationDirectory, '.output', 'server', 'node_modules', 'better-sqlite3');
const databasePath = path.join(applicationDirectory, 'server', 'data', 'murojaah.db');
const migrationSqlPath = path.join(applicationDirectory, 'server', 'database', 'migrations', '0000_initial.sql');
const journalPath = path.join(applicationDirectory, 'server', 'database', 'migrations', 'meta', '_journal.json');
if (!fileSystem.existsSync(betterSqlitePath)) {
  console.error('better-sqlite3 not found. Build the app first so .output exists.');
  process.exit(1);
}
if (!fileSystem.existsSync(migrationSqlPath)) {
  console.error('Migration file not found. Upload server/database/migrations first.');
  process.exit(1);
}
const Database = require(betterSqlitePath);
const migrationSql = fileSystem.readFileSync(migrationSqlPath, 'utf8');
const database = new Database(databasePath);
const existingTable = database.prepare('SELECT COUNT(*) AS count FROM sqlite_master WHERE type = ? AND name = ?').get('table', 'players').count;
if (existingTable === 0) {
  database.exec('BEGIN; ' + migrationSql + ' COMMIT;');
  console.log('migration applied');
} else {
  console.log('tables already exist, skipped');
}
database.exec('CREATE TABLE IF NOT EXISTS "__drizzle_migrations" (id INTEGER PRIMARY KEY AUTOINCREMENT, hash TEXT NOT NULL, created_at INTEGER)');
const migrationHash = crypto.createHash('sha256').update(migrationSql).digest('hex');
const journalContent = fileSystem.existsSync(journalPath) ? JSON.parse(fileSystem.readFileSync(journalPath, 'utf8')) : null;
const migrationCreatedAt = (journalContent && journalContent.entries && journalContent.entries[0] && journalContent.entries[0].when) ? journalContent.entries[0].when : Date.now();
const existingMigration = database.prepare('SELECT COUNT(*) AS count FROM "__drizzle_migrations" WHERE hash = ?').get(migrationHash);
if (existingMigration.count === 0) {
  database.prepare('INSERT INTO "__drizzle_migrations" (hash, created_at) VALUES (?, ?)').run(migrationHash, migrationCreatedAt);
  console.log('migration record inserted');
}
const tableNames = database.prepare('SELECT name FROM sqlite_master WHERE type = ? ORDER BY name').all('table').map((tableRow) => tableRow.name).join(',');
console.log('tables: ' + tableNames);
database.close();
