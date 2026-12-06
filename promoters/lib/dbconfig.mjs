// Works out how to reach the database.
// 1. DATABASE_URL, if set (local development, or any Postgres host).
// 2. Otherwise, on the Digital Valley Vercel project: the Supabase URL and service key the main site already has.
//    The app asks Supabase (RPC promoters_db_config, callable only with the service key) for its own private
//    database login, which can only use the "promoters" schema, then connects through the Supabase session pooler.
import pg from 'pg';
const LOCAL = 'postgres://dv:dv@localhost:5432/dvpromoters';
let cached, rpcConfig;
// On the live Vercel site with no database settings: prove to Supabase (function promoters-db-config) that this is
// the production digital-valley deployment, using Vercel's signed OIDC identity token, and receive the app's login.
const CONFIG_FUNCTION = 'https://gpvobpwqqyvnpunbokvd.supabase.co/functions/v1/promoters-db-config';
async function viaVercelIdentity() {
  let token = process.env.VERCEL_OIDC_TOKEN;
  if (!token) { const { getVercelOidcToken } = await import('@vercel/oidc'); token = await getVercelOidcToken(); }
  const r = await fetch(CONFIG_FUNCTION, { method: 'POST', headers: { 'x-vercel-oidc': token } });
  if (!r.ok) throw new Error(`Supabase refused the promoter database login (HTTP ${r.status}).`);
  return (rpcConfig = await r.json());
}
export function schemaName() {
  const s = process.env.DB_SCHEMA || (process.env.DATABASE_URL ? '' : (process.env.PROMOTERS_DB_PASSWORD || process.env.SUPABASE_URL || process.env.VERCEL ? 'promoters' : ''));
  if (s && !/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error('bad DB_SCHEMA');
  return s;
}
export const sslFor = (url) => (/localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false });
async function candidates() {
  if (process.env.DATABASE_URL) return [process.env.DATABASE_URL];
  // The app's own Supabase login (role promoters_app, which can only use the promoters schema): only its password is secret.
  if (process.env.PROMOTERS_DB_PASSWORD) return poolerUrls({ user: 'promoters_app', ref: 'gpvobpwqqyvnpunbokvd', region: 'ap-northeast-1', password: process.env.PROMOTERS_DB_PASSWORD });
  const base = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if ((!base || !key) && process.env.VERCEL) return poolerUrls(await viaVercelIdentity());
  if (!base || !key) return [LOCAL];
  const headers = { apikey: key, 'Content-Type': 'application/json' };
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
  const r = await fetch(`${base.replace(/\/$/, '')}/rest/v1/rpc/promoters_db_config`, { method: 'POST', headers, body: '{}' });
  if (!r.ok) throw new Error(`Could not read the promoter database settings from Supabase (HTTP ${r.status}).`);
  const c = (rpcConfig = await r.json());
  if (!c?.password) throw new Error('The promoter database password is missing in Supabase Vault.');
  return poolerUrls(c);
}
function poolerUrls(c) {
  const user = encodeURIComponent(`${c.user}.${c.ref}`), pw = encodeURIComponent(c.password);
  return ['aws-0', 'aws-1', 'aws-2'].map((p) => `postgresql://${user}:${pw}@${p}-${c.region}.pooler.supabase.com:5432/postgres`);
}
// Returns a connection string that works (tries each pooler host once, then remembers the one that answered).
export async function databaseUrl() {
  if (cached) return cached;
  const list = await candidates();
  if (list.length === 1) return (cached = list[0]);
  let last;
  for (const url of list) {
    const c = new pg.Client({ connectionString: url, ssl: sslFor(url), connectionTimeoutMillis: 5000 });
    try { await c.connect(); await c.end(); return (cached = url); } catch (e) { last = e; try { await c.end(); } catch {} }
  }
  throw new Error(`Could not connect to the promoter database: ${last?.message}`);
}
// A connected client for scripts, with the app's schema selected (created if needed).
export async function scriptClient() {
  const url = await databaseUrl();
  const client = new pg.Client({ connectionString: url, ssl: sslFor(url) });
  await client.connect();
  const s = schemaName();
  if (s) { if (!(await client.query('SELECT 1 FROM pg_namespace WHERE nspname=$1', [s])).rowCount) await client.query(`CREATE SCHEMA ${s}`); await client.query(`SET search_path TO ${s}, public, extensions`); }
  return client;
}
// First administrator: ADMIN_EMAIL / ADMIN_PASSWORD, or the one-time login stored in Supabase Vault
// (promoters_admin_email / promoters_admin_temp_password). A Vault login must be changed at first sign-in.
export async function bootstrapAdmin() {
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) return { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD, temporary: false };
  await databaseUrl();
  if (rpcConfig?.admin_email && rpcConfig?.admin_password) return { email: rpcConfig.admin_email, password: rpcConfig.admin_password, temporary: true };
  // Built-in first login for the live site: a one-time password (only its scrypt hash is stored here),
  // which must be changed at first sign-in. It is created only while no administrator exists.
  return { email: 'admin@digitalvalley.space', passwordHash: 'scrypt$184763d097614cdc1edb2d4c932becf6$caf42d024d15dcf9c68b5c4fd89f41de95e53f1361171e26e1f96a3540b8b8166cb45f9673569516136072a440cca1bd8fba0f07769a426827ae25780781159f', temporary: true };
}
// True when this environment has some way to reach a real database (used to skip setup on preview builds without one).
export const hasDatabaseConfig = () => !!(process.env.DATABASE_URL || process.env.PROMOTERS_DB_PASSWORD || (process.env.VERCEL_ENV === 'production') || (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY));
