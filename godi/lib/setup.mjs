// Database setup shared by the deploy scripts and the live app (runs once per server start; cheap when done).
import { hashPassword } from './password.mjs';
import { MIGRATIONS } from './migrations.generated.mjs';
import { bootstrapAdmin, schemaName } from './dbconfig.mjs';
import { DEFAULT_SETTINGS, PROGRAMME } from './programme.mjs';

export async function migrate(client, log = console.log) {
  const s = schemaName();
  if (s) { await client.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = '${s}') THEN EXECUTE 'CREATE SCHEMA ${s}'; END IF; END $$`); await client.query(`SET search_path TO ${s}, public, extensions`); }
  await client.query('BEGIN');
  try {
    await client.query('SELECT pg_advisory_xact_lock(904417)');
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

export const ROLES = [
  ['admin', 'Administrator', 'Everything, including users, settings and deletion requests', ['*']],
  ['admissions_manager', 'Admissions manager', 'Pipeline, outreach approval, applications, payments and enrolments',
    ['prospects.read', 'prospects.write', 'evidence.review', 'outreach.approve', 'admissions.write', 'payments.confirm', 'campaigns.write', 'imports.run', 'exports.run', 'agents.run', 'analytics.read']],
  ['reviewer', 'Evidence reviewer', 'Reviews evidence and signals, adjusts scores with a reason',
    ['prospects.read', 'evidence.review', 'analytics.read']],
  ['analyst', 'Analyst', 'Read-only analytics and campaign performance (no contact details)', ['analytics.read', 'prospects.read_masked']],
];
export const AGENTS = ['market_research', 'signal_extraction', 'prospect_classification', 'evidence_review', 'lead_prioritisation', 'admissions_assistant', 'campaign_analytics', 'feedback'];

// Sources for the UAE campaign. Each is honest about whether it works today.
export const UAE_SOURCES = [
  { code: 'gip-landing', name: 'GIP AI programme landing page', category: 'first_party', url: '/godi/ai-architect', access_method: 'web_form', permission_status: 'owned',
    connector: { type: 'godi_web_form', status: 'operational', rate: 600, action: null } },
  { code: 'gip-advisor', name: 'GIP AI admissions advisor (chat & voice)', category: 'first_party', url: '/godi/ai-architect#advisor', access_method: 'web_form', permission_status: 'owned',
    connector: { type: 'godi_advisor', status: 'operational', rate: 600, action: null } },
  { code: 'gip-website', name: 'GIP website enquiry form', category: 'first_party', url: 'https://www.globalinstituteofpeople.org', access_method: 'api', permission_status: 'owned',
    connector: { type: 'enquiry_api', status: 'not_configured', rate: 600, action: 'Point the GIP website form (or a "Apply" link) at the GODI enquiry API or landing page. Create an API token in Settings → API tokens.' } },
  { code: 'referrals', name: 'GIP referral programme', category: 'referral', url: '/godi/ai-architect?ref=CODE', access_method: 'web_form', permission_status: 'owned',
    connector: { type: 'referral_codes', status: 'operational', rate: null, action: null } },
  { code: 'meetup-uae-ai', name: 'Meetup — UAE AI groups (Dubai, Abu Dhabi)', category: 'community_event', url: 'https://www.meetup.com', access_method: 'partner_list', permission_status: 'pending_review',
    connector: { type: 'meetup_api', status: 'manual_only', rate: null, action: 'Meetup member data is not imported. Partner with organisers to share GIP’s landing page at events, or import registrations only where attendees consented to share them with GIP (CSV import).' } },
  { code: 'uae-ai-events', name: 'Dubai / Abu Dhabi AI events & hackathons', category: 'community_event', url: null, access_method: 'partner_list', permission_status: 'pending_review',
    connector: { type: 'event_registration_import', status: 'manual_only', rate: null, action: 'Agree a sponsorship/partnership that includes an opt-in "share my details with GIP" box, then import that list as CSV.' } },
  { code: 'uae-universities', name: 'UAE university graduate communities (incl. Sharjah)', category: 'community_event', url: null, access_method: 'partner_list', permission_status: 'pending_review',
    connector: { type: 'university_partnership', status: 'manual_only', rate: null, action: 'Agree a careers-office partnership: they share the GIP link or a referral code; graduates enquire themselves.' } },
  { code: 'gip-webinars', name: 'GIP AI learning webinars', category: 'first_party', url: null, access_method: 'manual_import', permission_status: 'owned',
    connector: { type: 'webinar_registration_import', status: 'manual_only', rate: null, action: 'Export webinar registrations (with the GIP consent question) and import the CSV.' } },
  { code: 'search-intel', name: 'Search intelligence — public AI-course demand', category: 'search', url: null, access_method: 'search', permission_status: 'terms_permit',
    connector: { type: 'search_api', status: 'not_configured', rate: 100, action: 'Optional: add a search API key (e.g. Brave Search free tier) as SEARCH_API_KEY. It finds demand trends and communities, never individual contact data.' } },
  { code: 'manual', name: 'Manual entry by GIP staff', category: 'first_party', url: null, access_method: 'manual_entry', permission_status: 'owned',
    connector: { type: 'manual', status: 'operational', rate: null, action: null } },
  { code: 'ordinary', name: 'Ordinary acquisition (walk-ins, word of mouth, direct email)', category: 'first_party', url: null, access_method: 'manual_entry', permission_status: 'owned', ordinary: true,
    connector: { type: 'manual', status: 'operational', rate: null, action: null } },
];

// Live (non-demo) basics: organisation, roles, the UAE campaign, its sources, settings, agent controls, first admin.
export async function liveSetup(client, log = console.log) {
  const q = (sql, p) => client.query(sql, p);
  for (const [code, name, desc, perms] of ROLES)
    await q(`INSERT INTO roles(code,name,description,permissions) VALUES ($1,$2,$3,$4) ON CONFLICT (code) DO UPDATE SET name=$2, description=$3, permissions=$4`, [code, name, desc, perms]);
  let org = (await q(`SELECT id FROM organizations WHERE slug='gip'`)).rows[0];
  if (!org) org = (await q(`INSERT INTO organizations(name, slug) VALUES ('Global Institute of People','gip') RETURNING id`)).rows[0];
  let camp = (await q(`SELECT id FROM campaigns WHERE code='GODI-UAE-GIP-001'`)).rows[0];
  if (!camp) camp = (await q(`INSERT INTO campaigns(organization_id, code, name, country, audience, programme, price_usd, target_discovered, target_enquiries,
      target_qualified, target_applications, target_enrolments, target_revenue, status, start_date)
      VALUES ($1,'GODI-UAE-GIP-001','UAE — AI Education Demand Experiment','United Arab Emirates','Individual AI learners and professionals',$2,400,500,100,30,20,10,4000,'active',current_date) RETURNING id`,
      [org.id, PROGRAMME.name])).rows[0];
  for (const s of UAE_SOURCES) {
    const r = await q(`INSERT INTO sources(organization_id, campaign_id, code, name, category, url, access_method, permission_status, is_ordinary_channel)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (code) DO NOTHING RETURNING id`,
      [org.id, camp.id, s.code, s.name, s.category, s.url, s.access_method, s.permission_status, !!s.ordinary]);
    if (r.rowCount) await q(`INSERT INTO source_connectors(source_id, connector_type, status, rate_limit_per_hour, user_action_required) VALUES ($1,$2,$3,$4,$5)`,
      [r.rows[0].id, s.connector.type, s.connector.status, s.connector.rate, s.connector.action]);
  }
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) await q(`INSERT INTO settings(key, value) VALUES ($1,$2) ON CONFLICT (key) DO NOTHING`, [k, JSON.stringify(v)]);
  for (const a of AGENTS) await q(`INSERT INTO agent_controls(agent) VALUES ($1) ON CONFLICT DO NOTHING`, [a]);
  const hasAdmin = (await q(`SELECT 1 FROM users WHERE role='admin' LIMIT 1`)).rowCount > 0;
  if (!hasAdmin) {
    const admin = await bootstrapAdmin();
    if (admin) {
      if (admin.password && admin.password.length < 10) throw new Error('The administrator password must be at least 10 characters');
      await q(`INSERT INTO users(organization_id, email, full_name, password_hash, role, must_change_password) VALUES ($1,$2,$3,$4,'admin',$5) ON CONFLICT (email) DO NOTHING`,
        [org.id, admin.email.trim().toLowerCase(), process.env.ADMIN_NAME || 'GODI Administrator', admin.passwordHash || hashPassword(admin.password), admin.temporary]);
      log(`Created administrator ${admin.email}`);
    }
  }
}
