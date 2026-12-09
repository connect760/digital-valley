import { Pool, type QueryResultRow } from 'pg';
import { databaseUrl, schemaName, sslFor } from './dbconfig.mjs';
const g = globalThis as unknown as { __dvPool?: Promise<Pool> };
// Created on first use, so the database address can be looked up at run time (see lib/dbconfig.mjs).
function getPool() { return (g.__dvPool ??= createPool().catch((e) => { g.__dvPool = undefined; throw e; })); }
async function createPool() {
  const url = await databaseUrl();
  const p = new Pool({ connectionString: url, max: Number(process.env.PG_POOL_MAX || 6), idleTimeoutMillis: 10_000, ssl: sslFor(url) });
  // When the app shares a database with other systems its tables live in their own schema (e.g. DB_SCHEMA=promoters).
  // Use a session-mode connection (Supabase session pooler, port 5432) so this setting holds.
  const schema = schemaName();
  if (schema) p.on('connect', (c) => { c.query(`SET search_path TO ${schema}, public, extensions`); });
  // On the live site, make sure the tables and basics exist (cheap when already done).
  // The deploy build already does this; here it only runs if the build could not reach the database (one cheap check).
  if (process.env.VERCEL) {
    const { migrate, liveSetup } = await import('./setup.mjs');
    const { MIGRATIONS } = await import('./migrations.generated.mjs');
    const c = await p.connect();
    try {
      const n = await c.query(`SELECT count(*)::int n FROM schema_migrations`).then((r) => r.rows[0].n, () => -1);
      if (n < MIGRATIONS.length) { await migrate(c); await liveSetup(c); }
    } finally { c.release(); }
  }
  return p;
}
export async function q<T extends QueryResultRow = any>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await (await getPool()).query<T>(sql, params)).rows;
}
export async function one<T extends QueryResultRow = any>(sql: string, params: unknown[] = []): Promise<T | null> {
  return (await q<T>(sql, params))[0] ?? null;
}
export function monthStart(d = new Date()) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString().slice(0, 10);
}
export async function audit(actor: string | null, action: string, entity?: string, entityId?: string, detail?: unknown) {
  await (await getPool()).query('INSERT INTO audit_logs(actor_user_id, action, entity, entity_id, detail) VALUES ($1,$2,$3,$4,$5)', [actor, action, entity ?? null, entityId ?? null, detail ? JSON.stringify(detail) : null]);
}
