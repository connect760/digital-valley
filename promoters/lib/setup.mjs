// Database setup shared by the deploy scripts and the live app (which runs it once per server start).
import { hashPassword } from './password.mjs';
import { MODULES_V2 as TRAINING_MODULES } from './academy-facts.mjs';
import { MIGRATIONS } from './migrations.generated.mjs';
import { bootstrapAdmin, schemaName } from './dbconfig.mjs';

export async function migrate(client, log = console.log) {
  const s = schemaName();
  if (s) { if (!(await client.query('SELECT 1 FROM pg_namespace WHERE nspname=$1', [s])).rowCount) await client.query(`CREATE SCHEMA ${s}`); await client.query(`SET search_path TO ${s}, public, extensions`); }
  await client.query('BEGIN');
  try {
    await client.query('SELECT pg_advisory_xact_lock(724501)'); // one setup at a time
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz DEFAULT now())');
    const done = new Set((await client.query('SELECT name FROM schema_migrations')).rows.map((r) => r.name));
    for (const m of MIGRATIONS) {
      if (done.has(m.name)) continue;
      log(`Applying ${m.name}`);
      await client.query(m.sql); await client.query('INSERT INTO schema_migrations(name) VALUES ($1)', [m.name]);
    }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK'); throw e; }
}

// Live (non-demo) basics: department, training modules, 10 empty teams of five, first administrator.
export async function liveSetup(client, log = console.log) {
  const q = (sql, p) => client.query(sql, p);
  if (!(await q('SELECT 1 FROM departments LIMIT 1')).rowCount) await q(`INSERT INTO departments(name) VALUES ('Digital Valley Academy Growth Operations')`);
  for (const [i, m] of TRAINING_MODULES.entries())
    await q(`INSERT INTO training_modules(seq, code, title, title_rw, summary, lesson, quiz, content) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      ON CONFLICT (code) DO UPDATE SET seq=EXCLUDED.seq, title=EXCLUDED.title, title_rw=EXCLUDED.title_rw, summary=EXCLUDED.summary, lesson=EXCLUDED.lesson, quiz=EXCLUDED.quiz, content=EXCLUDED.content`,
      [i + 1, m.code, m.title, m.title_rw, m.summary, m.lesson, JSON.stringify(m.quiz), JSON.stringify(m.content)]);
  const names = ['Nebula', 'Horizon', 'Pulse', 'Orbit', 'Spark', 'Vertex', 'Aurora', 'Quantum', 'Comet', 'Lumen'];
  for (const [i, n] of names.entries()) await q(`INSERT INTO promoter_teams(code, name) VALUES ($1,$2) ON CONFLICT (code) DO NOTHING`, [`T${String(i + 1).padStart(2, '0')}`, `Team ${n}`]);
  // Other countries get their ten teams when their first applicant is reviewed (ensureCountryTeams).
  const admin = await bootstrapAdmin();
  const hasAdmin = (await q(`SELECT 1 FROM users WHERE role='admin' LIMIT 1`)).rowCount > 0;
  if (admin && (!admin.passwordHash || !hasAdmin)) {
    if (admin.password && admin.password.length < 10) throw new Error('The administrator password must be at least 10 characters');
    const email = admin.email.trim().toLowerCase();
    const r = await q(`INSERT INTO users(email, full_name, password_hash, role, must_change_password) VALUES ($1,$2,$3,'admin',$4) ON CONFLICT (email) DO NOTHING RETURNING id`, [email, process.env.ADMIN_NAME || 'Programme Administrator', admin.passwordHash || hashPassword(admin.password), admin.temporary]);
    if (r.rowCount) log(`Created administrator ${email}`);
  }
}

export const TEAM_NAMES = ['Nebula', 'Horizon', 'Pulse', 'Orbit', 'Spark', 'Vertex', 'Aurora', 'Quantum', 'Comet', 'Lumen'];
/** Ten teams of five for a country (Rwanda keeps its original T01–T10). Idempotent. */
export async function ensureCountryTeams(q, iso) {
  if (iso === 'RW' || !/^[A-Z]{2}$/.test(iso)) return;
  // One statement for all ten teams (one round trip).
  const codes = TEAM_NAMES.map((_, i) => `${iso}-T${String(i + 1).padStart(2, '0')}`), names = TEAM_NAMES.map((n) => `${iso} Team ${n}`);
  await q(`INSERT INTO promoter_teams(code, name, country) SELECT c, n, $3 FROM unnest($1::text[], $2::text[]) AS t(c, n) ON CONFLICT (code) DO NOTHING`, [codes, names, iso]);
}
