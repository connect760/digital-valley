// Runs at deploy time (vercel-build): creates/updates the tables and live setup, then the app is built.
// Without database settings, setup is skipped (the rest of the site still deploys); the app then shows a setup notice.
import { hasDatabaseConfig } from '../lib/dbconfig.mjs';
if (!hasDatabaseConfig()) {
  console.warn('No database settings on this build: skipping database setup.'); process.exit(0);
}
await import('./migrate.mjs');
await import('./setup-live.mjs');
