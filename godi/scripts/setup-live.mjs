import { scriptClient } from '../lib/dbconfig.mjs';
import { migrate, liveSetup } from '../lib/setup.mjs';
const c = await scriptClient();
try { await migrate(c); await liveSetup(c); console.log('GODI database ready'); } catch (e) { console.error(e.message); process.exitCode = 1; } finally { await c.end(); }
