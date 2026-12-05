import 'server-only';
import { Pool, type PoolClient, type QueryResultRow } from 'pg';
import { databaseUrl, schemaName, sslFor } from './dbconfig.mjs';
const g = globalThis as unknown as { __godiPool?: Promise<Pool> };
function getPool() { return (g.__godiPool ??= createPool().catch((e) => { g.__godiPool = undefined; throw e; })); }
async function createPool() {
  const url = await databaseUrl();
  const p = new Pool({ connectionString: url, max: Number(process.env.PG_POOL_MAX || 3), idleTimeoutMillis: 10_000, ssl: sslFor(url) });
  const schema = schemaName();
  if (schema) p.on('connect', (c) => { c.query(`SET search_path TO ${schema}, public, extensions`); });
  if (process.env.VERCEL || process.env.GODI_AUTO_SETUP === 'true') {
    const { migrate, liveSetup } = await import('./setup.mjs');
    const c = await p.connect();
    try { await migrate(c); await liveSetup(c); } finally { c.release(); }
  }
  return p;
}
export async function q<T extends QueryResultRow = any>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await (await getPool()).query<T>(sql, params)).rows;
}
export async function one<T extends QueryResultRow = any>(sql: string, params: unknown[] = []): Promise<T | null> {
  return (await q<T>(sql, params))[0] ?? null;
}
/** Runs fn inside one transaction. */
export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await (await getPool()).connect();
  try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r; }
  catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
}
export type Db = { query: PoolClient['query'] };
export async function audit(actor: string | null, action: string, entity?: string, entityId?: string, detail?: unknown, db?: Db, label?: string) {
  const sql = 'INSERT INTO audit_logs(actor_user_id, actor_label, action, entity, entity_id, detail) VALUES ($1,$2,$3,$4,$5,$6)';
  const params = [actor, label ?? null, action, entity ?? null, entityId ?? null, detail ? JSON.stringify(detail) : null];
  if (db) await db.query(sql, params); else await q(sql, params);
}
export async function setting<T = any>(key: string): Promise<T> {
  const r = await one<{ value: T }>('SELECT value FROM settings WHERE key = $1', [key]);
  return r?.value as T;
}
