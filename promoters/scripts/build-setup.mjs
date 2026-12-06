// Runs at deploy time (vercel-build) before the app is built. Database setup here is best effort:
// if the database can't be reached yet, the build still succeeds (the rest of the site keeps deploying)
// and the live app sets up its tables itself on first use.
import { hasDatabaseConfig, scriptClient } from '../lib/dbconfig.mjs';
import { migrate, liveSetup } from '../lib/setup.mjs';
if (!hasDatabaseConfig()) { console.warn('No database settings on this build: skipping database setup.'); process.exit(0); }
const timer = setTimeout(() => { console.warn('Database setup timed out at build; the app will finish it on first use.'); process.exit(0); }, 60_000);
try {
  const c = await scriptClient();
  try { await migrate(c); await liveSetup(c); console.log('Database ready'); } finally { await c.end().catch(() => {}); }
} catch (e) { console.warn(`Database setup skipped at build: ${e.message}`); }
clearTimeout(timer);
process.exit(0);
