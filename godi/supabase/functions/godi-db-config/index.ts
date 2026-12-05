// Deployed to Supabase as edge function "godi-db-config" (verify_jwt off: it authenticates the caller itself).
// Hands the GODI app its restricted database login, only to the production Digital Valley deployment on Vercel.
// Proof of identity: Vercel's signed OIDC token (header x-vercel-oidc), verified against Vercel's published keys,
// project "digital-valley", environment "production", and the owner/project pinned by public.godi_oidc_pin().
import { createRemoteJWKSet, decodeJwt, jwtVerify } from 'npm:jose@5.9.6';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ISSUER = /^https:\/\/oidc\.vercel\.com(\/[a-z0-9-]+)?$/;
const deny = (status: number, message: string) => new Response(JSON.stringify({ error: message }), { status, headers: { 'content-type': 'application/json' } });
const rpc = async (fn: string, body: unknown) => {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${fn} failed: ${r.status}`);
  return r.json();
};

Deno.serve(async (req) => {
  if (req.method !== 'POST') return deny(405, 'POST only');
  const token = req.headers.get('x-vercel-oidc') || '';
  if (!token) return deny(401, 'missing token');
  let claims: Record<string, unknown>;
  try {
    const unverified = decodeJwt(token);
    const iss = String(unverified.iss || '');
    if (!ISSUER.test(iss)) return deny(401, 'issuer not Vercel');
    const jwks = createRemoteJWKSet(new URL(`${iss}/.well-known/jwks`));
    const owner = String(unverified.owner || '');
    ({ payload: claims } = await jwtVerify(token, jwks, { issuer: iss, audience: `https://vercel.com/${owner}` }));
  } catch (e) {
    console.log('godi-db-config: token rejected', String(e));
    return deny(401, 'invalid token');
  }
  if (claims.project !== 'digital-valley' || claims.environment !== 'production') {
    console.log('godi-db-config: wrong project/environment', claims.project, claims.environment);
    return deny(403, 'not the production digital-valley deployment');
  }
  const ok = await rpc('godi_oidc_pin', { p_owner_id: String(claims.owner_id), p_project_id: String(claims.project_id) });
  if (ok !== true) {
    console.log('godi-db-config: owner/project does not match pin', claims.owner_id, claims.project_id);
    return deny(403, 'deployment not allowed');
  }
  const config = await rpc('godi_db_config', {});
  console.log('godi-db-config: issued login to', claims.owner, claims.project);
  return new Response(JSON.stringify(config), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
});
