// Runs at deploy time (vercel-build) before the app is built. Database setup here is best effort:
// if the database can't be reached yet, the build still succeeds (the rest of the site keeps deploying)
// and the live app sets up its tables itself on first use.
import { hasDatabaseConfig, scriptClient } from '../lib/dbconfig.mjs';
import { migrate, liveSetup } from '../lib/setup.mjs';
if (!hasDatabaseConfig()) { console.warn('No database settings on this build: skipping database setup.'); process.exit(0); }
try {
  const c = await scriptClient();
  await migrate(c); await liveSetup(c); await c.end();
  console.log('Database ready');
} catch (e) { console.warn(`Database setup skipped at build: ${e.message}`); }
