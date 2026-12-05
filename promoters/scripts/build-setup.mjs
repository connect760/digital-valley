// Runs at deploy time (vercel-build): creates/updates the tables and live setup, then the app is built.
// On a preview build that has no database settings, setup is skipped so the build can still be checked.
import { hasDatabaseConfig } from '../lib/dbconfig.mjs';
if (!hasDatabaseConfig()) {
  if (process.env.VERCEL_ENV === 'production') { console.error('No database settings (DATABASE_URL or SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY).'); process.exit(1); }
  console.warn('No database settings on this build: skipping database setup.'); process.exit(0);
}
await import('./migrate.mjs');
await import('./setup-live.mjs');
