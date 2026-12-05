// Prepares a LIVE database (no demo data): department, training modules, 10 empty teams, first administrator.
import { scriptClient } from '../lib/dbconfig.mjs';
import { liveSetup } from '../lib/setup.mjs';
const db = await scriptClient();
try { await liveSetup(db); console.log('Live setup done'); } catch (e) { console.error(e.message); process.exitCode = 1; }
await db.end();
