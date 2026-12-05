import { scriptClient } from '../lib/dbconfig.mjs';
import { migrate } from '../lib/setup.mjs';
const client = await scriptClient();
try { await migrate(client); console.log('Migrations up to date'); } catch (e) { console.error(e.message); process.exitCode = 1; }
await client.end();
