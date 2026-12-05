// Works out how to reach the database. Order:
// 1. DATABASE_URL (local development, Docker, or any Postgres host).
// 2. GODI_DB_PASSWORD: the app's own Supabase login (role godi_app, which can only use the "godi" schema).
// 3. SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY: ask Supabase (RPC godi_db_config, service key only) for that login.
// 4. On the Digital Valley Vercel deployment with none of the above: prove the deployment's identity with Vercel's
//    signed OIDC token to the Supabase function godi-db-config, which returns the login.
import pg from 'pg';
const LOCAL = 'postgres://postgres:postgres@localhost:5432/godi';
export const SUPABASE_REF = 'gpvobpwqqyvnpunbokvd';
export const SUPABASE_REGION = 'ap-northeast-1';
const CONFIG_FUNCTION = `https://${SUPABASE_REF}.supabase.co/functions/v1/godi-db-config`;
let cached, rpcConfig;

async function viaVercelIdentity() {
  let token = process.env.VERCEL_OIDC_TOKEN;
  if (!token) { const { getVercelOidcToken } = await import('@vercel/oidc'); token = await getVercelOidcToken(); }
  const r = await fetch(CONFIG_FUNCTION, { method: 'POST', headers: { 'x-vercel-oidc': token } });
  if (!r.ok) throw new Error(`Supabase refused the GODI database login (HTTP ${r.status}): ${(await r.text()).slice(0, 200)}`);
  return (rpcConfig = await r.json());
}
export function schemaName() {
  const s = process.env.DB_SCHEMA ?? (process.env.DATABASE_URL ? '' : 'godi');
  if (s && !/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error('bad DB_SCHEMA');
  return s;
}
export const sslFor = (url) => (/localhost|127\.0\.0\.1|@db:|@postgres:/.test(url) ? false : { rejectUnauthorized: false });
async function candidates() {
  if (process.env.DATABASE_URL) return [process.env.DATABASE_URL];
  if (process.env.GODI_DB_PASSWORD) return poolerUrls({ user: 'godi_app', ref: SUPABASE_REF, region: SUPABASE_REGION, password: process.env.GODI_DB_PASSWORD });
  const base = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (base && key) {
    const headers = { apikey: key, 'Content-Type': 'application/json' };
    if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
    const r = await fetch(`${base.replace(/\/$/, '')}/rest/v1/rpc/godi_db_config`, { method: 'POST', headers, body: '{}' });
    if (r.ok) { const c = (rpcConfig = await r.json()); if (c?.password) return poolerUrls(c); }
  }
  if (process.env.VERCEL) return poolerUrls(await viaVercelIdentity());
  return [LOCAL];
}
function poolerUrls(c) {
  const user = encodeURIComponent(`${c.user}.${c.ref}`), pw = encodeURIComponent(c.password);
  return ['aws-0', 'aws-1', 'aws-2'].map((p) => `postgresql://${user}:${pw}@${p}-${c.region}.pooler.supabase.com:5432/postgres`);
}
export async function databaseUrl() {
  if (cached) return cached;
  const list = await candidates();
  if (list.length === 1) return (cached = list[0]);
  let last;
  for (const url of list) {
    const c = new pg.Client({ connectionString: url, ssl: sslFor(url), connectionTimeoutMillis: 5000 });
    try { await c.connect(); await c.end(); return (cached = url); } catch (e) { last = e; try { await c.end(); } catch {} }
  }
  throw new Error(`Could not connect to the GODI database: ${last?.message}`);
}
export async function scriptClient() {
  const url = await databaseUrl();
  const client = new pg.Client({ connectionString: url, ssl: sslFor(url) });
  await client.connect();
  const s = schemaName();
  if (s) { await client.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = '${s}') THEN EXECUTE 'CREATE SCHEMA ${s}'; END IF; END $$`); await client.query(`SET search_path TO ${s}, public, extensions`); }
  return client;
}
// First administrator: ADMIN_EMAIL / ADMIN_PASSWORD, or the one-time login handed over with the database login.
export async function bootstrapAdmin() {
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) return { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD, temporary: false };
  await databaseUrl();
  if (rpcConfig?.admin_email && rpcConfig?.admin_password_hash) return { email: rpcConfig.admin_email, passwordHash: rpcConfig.admin_password_hash, temporary: true };
  return null;
}
export const hasDatabaseConfig = () => !!(process.env.DATABASE_URL || process.env.GODI_DB_PASSWORD || process.env.VERCEL_ENV === 'production' || (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY));
