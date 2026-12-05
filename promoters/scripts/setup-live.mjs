// Prepares a LIVE database (no demo data): department, training modules, 10 empty teams of five,
// and the first administrator account from ADMIN_EMAIL / ADMIN_PASSWORD. Safe to run on every deploy.
import { hashPassword } from '../lib/password.mjs';
import { TRAINING_MODULES } from '../lib/academy-facts.mjs';
import { scriptClient, bootstrapAdmin } from '../lib/dbconfig.mjs';
const db = await scriptClient();
const q = (s, p) => db.query(s, p);
if (!(await q('SELECT 1 FROM departments LIMIT 1')).rowCount) await q(`INSERT INTO departments(name) VALUES ('Digital Valley Academy Growth Operations')`);
for (const [i, m] of TRAINING_MODULES.entries())
  await q(`INSERT INTO training_modules(seq, code, title, title_rw, summary, lesson, quiz) VALUES ($1,$2,$3,$4,$5,$6,$7)
    ON CONFLICT (code) DO UPDATE SET seq=EXCLUDED.seq, title=EXCLUDED.title, title_rw=EXCLUDED.title_rw, summary=EXCLUDED.summary, lesson=EXCLUDED.lesson, quiz=EXCLUDED.quiz`,
    [i + 1, m.code, m.title, m.title_rw, m.summary, m.lesson, JSON.stringify(m.quiz)]);
const names = ['Nebula', 'Horizon', 'Pulse', 'Orbit', 'Spark', 'Vertex', 'Aurora', 'Quantum', 'Comet', 'Lumen'];
for (const [i, n] of names.entries()) await q(`INSERT INTO promoter_teams(code, name) VALUES ($1,$2) ON CONFLICT (code) DO NOTHING`, [`T${String(i + 1).padStart(2, '0')}`, `Team ${n}`]);
const admin = await bootstrapAdmin();
if (admin) {
  if (admin.password.length < 10) { console.error('The administrator password must be at least 10 characters'); process.exit(1); }
  const email = admin.email.trim().toLowerCase();
  const r = await q(`INSERT INTO users(email, full_name, password_hash, role, must_change_password) VALUES ($1,$2,$3,'admin',$4) ON CONFLICT (email) DO NOTHING RETURNING id`, [email, process.env.ADMIN_NAME || 'Programme Administrator', hashPassword(admin.password), admin.temporary]);
  console.log(r.rowCount ? `Created administrator ${email}` : `Administrator ${email} already exists`);
} else if (!(await q(`SELECT 1 FROM users WHERE role='admin' AND is_active LIMIT 1`)).rowCount) {
  console.warn('No administrator yet: set ADMIN_EMAIL and ADMIN_PASSWORD and redeploy.');
}
console.log('Live setup done'); await db.end();
