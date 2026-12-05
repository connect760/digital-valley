import fs from 'node:fs'; import path from 'node:path';
import { scriptClient } from '../lib/dbconfig.mjs';
const client = await scriptClient();
await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz DEFAULT now())');
const dir = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'db', 'migrations');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
  const done = await client.query('SELECT 1 FROM schema_migrations WHERE name=$1', [f]);
  if (done.rowCount) continue;
  console.log('Applying', f);
  await client.query('BEGIN');
  try { await client.query(fs.readFileSync(path.join(dir, f), 'utf8')); await client.query('INSERT INTO schema_migrations(name) VALUES ($1)', [f]); await client.query('COMMIT'); }
  catch (e) { await client.query('ROLLBACK'); console.error(e.message); process.exit(1); }
}
console.log('Migrations up to date'); await client.end();
