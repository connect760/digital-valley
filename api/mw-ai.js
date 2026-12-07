// Milky Way AI gateway: one endpoint, several interchangeable reasoning providers, the same controlled tools.
//
//   POST /api/mw-ai   { message, planet?, place? }   (Authorization: Bearer <Supabase access token>, optional)
//
// Providers (MW_AI_PROVIDER):
//   builtin            default and free. Deterministic planner + tools in lib/mw-ai-core.js.
//   anthropic          Claude phrases the answer from the tool results only. Paid: needs ANTHROPIC_API_KEY AND
//                      MW_AI_PROVIDER=anthropic, so the academy's existing key is never spent here by accident.
//   openai-compatible  any OpenAI-compatible chat endpoint (MW_AI_BASE_URL, MW_AI_KEY, MW_AI_MODEL), e.g. a
//                      self-hosted open model. Same grounding rules.
// Whatever the provider, tools run here on data the caller may read (row-level security applies because the
// caller's own token is used), proposals for purchases, payments, investments or contracts are returned for
// human approval and never executed, and the reply lists the tools used and the sources quoted.
const core = require('../lib/mw-ai-core.js');
const demo = require('../planets/data/demo.json');
const {SB_URL, send, body, limited} = require('./_kv');
const SB_PUBLIC = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_vUbTYqatYuQfe_uWD3GfIA_jRJkWvYd';
const PROVIDER = (process.env.MW_AI_PROVIDER || 'builtin').toLowerCase();

const INDICATORS = [['NY.GDP.PCAP.CD', 'GDP per capita (current US$)'], ['NY.GDP.MKTP.KD.ZG', 'GDP growth (annual %)'], ['SL.UEM.TOTL.ZS', 'Unemployment (% of labour force, modelled ILO estimate)'],
  ['IT.NET.USER.ZS', 'Individuals using the Internet (% of population)'], ['SE.ADT.LITR.ZS', 'Adult literacy rate (% of people 15+)'], ['SP.POP.TOTL', 'Population, total']];
const PLANET_COUNTRIES = { hausa: [['NGA', 'Nigeria'], ['NER', 'Niger']], america: [['USA', 'United States']] };
let wbCache = { t: 0, key: '', data: null };

async function worldBank(planet) {
  const countries = PLANET_COUNTRIES[planet]; if (!countries) return { indicators: [], sources: [] };
  const key = planet; if (wbCache.key === key && Date.now() - wbCache.t < 864e5) return wbCache.data;
  const indicators = [], sources = [];
  await Promise.all(INDICATORS.map(async ([id, name]) => {
    const url = `https://api.worldbank.org/v2/country/${countries.map(c => c[0]).join(';')}/indicator/${id}?format=json&mrnev=1`;
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(6000) }); if (!r.ok) return; const j = await r.json();
      for (const row of (j[1] || [])) if (row.value != null) indicators.push({ id, name, country: row.country.value, year: row.date, value: row.value, display: fmt(id, row.value) });
      sources.push({ title: `World Bank Open Data: ${name}`, url: `https://data.worldbank.org/indicator/${id}` });
    } catch (e) { /* source unavailable: report nothing rather than guess */ }
  }));
  wbCache = { t: Date.now(), key, data: { indicators, sources } }; return wbCache.data;
}
function fmt(id, v) { if (id === 'SP.POP.TOTL') return Math.round(v).toLocaleString('en-US'); if (id === 'NY.GDP.PCAP.CD') return 'US$' + Math.round(v).toLocaleString('en-US'); return v.toFixed(1) + '%'; }

async function table(name, token, query = 'select=*') {
  try {
    const r = await fetch(`${SB_URL}/rest/v1/${name}?${query}&limit=200`, { headers: { apikey: SB_PUBLIC, Authorization: 'Bearer ' + (token || SB_PUBLIC) }, signal: AbortSignal.timeout(5000) });
    return r.ok ? await r.json() : [];
  } catch (e) { return []; }
}

async function loadData(planet, token) {
  const [merchants, products, professionals, projects, opportunities, wb] = await Promise.all([
    table('mw_merchants', token, 'select=id,name,category,blurb,planet_id&status=eq.approved'),
    table('mw_products', token, 'select=id,merchant_id,name,description,price_minor,currency,mode&status=eq.listed'),
    table('mw_professionals', token, 'select=id,display_name,profession,skills,languages,planet_id&listed=eq.true'),
    table('mw_projects', token, 'select=id,title,sector,stage,needs,planet_id&status=eq.published'),
    table('mw_opportunities', token, 'select=id,title,sector,ticket_note,planet_id&status=eq.published'),
    worldBank(planet)]);
  const pl = r => ({ ...r, planet: r.planet_id });
  return {
    merchants: [...Object.values(demo.merchants).map(m => ({ ...m, planet: 'america' })), ...merchants.map(pl)],
    products: [...demo.products, ...products.map(p => ({ ...p, desc: p.description, price: p.price_minor / 100 }))],
    professionals: [...demo.directory.professionals, ...professionals.map(p => ({ ...pl(p), name: p.display_name }))],
    projects: [...demo.directory.projects, ...projects.map(p => ({ ...pl(p), need: p.needs }))],
    opportunities: [...demo.directory.opportunities, ...opportunities.map(pl)],
    indicators: wb.indicators, sources: wb.sources,
  };
}

const GROUNDING = 'You are the Digital Valley assistant inside the Milky Way economic platform. Rewrite the DRAFT answer for the visitor in a warm, concise, professional voice. Use ONLY facts that appear in the DRAFT or TOOL RESULTS. Do not add products, prices, people, statistics, sources or promises that are not there. Keep every [DEMO] label. Never say an order, payment, investment or contract has been made: those need the visitor\'s explicit approval in the interface. Plain text, no markdown headings.';

async function anthropic(message, draft, facts) {
  // Raw HTTP, matching the repository's other server functions (this static site has no package.json to install the SDK).
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', signal: AbortSignal.timeout(25000),
    headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'anthropic-beta': 'server-side-fallback-2026-07-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.MW_AI_MODEL || 'claude-opus-5-5', max_tokens: 2000, output_config: { effort: 'low' }, fallbacks: 'default', system: GROUNDING,
      messages: [{ role: 'user', content: `VISITOR: ${message}\n\nTOOL RESULTS (JSON):\n${JSON.stringify(facts).slice(0, 12000)}\n\nDRAFT:\n${draft}` }] }) });
  if (!r.ok) throw new Error('anthropic ' + r.status);
  const j = await r.json(); if (j.stop_reason === 'refusal') throw new Error('refusal');
  return (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('').trim();
}
async function openaiCompatible(message, draft, facts) {
  const r = await fetch(process.env.MW_AI_BASE_URL.replace(/\/$/, '') + '/chat/completions', {
    method: 'POST', signal: AbortSignal.timeout(25000), headers: { Authorization: 'Bearer ' + (process.env.MW_AI_KEY || ''), 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.MW_AI_MODEL, messages: [{ role: 'system', content: GROUNDING }, { role: 'user', content: `VISITOR: ${message}\n\nTOOL RESULTS (JSON):\n${JSON.stringify(facts).slice(0, 12000)}\n\nDRAFT:\n${draft}` }] }) });
  if (!r.ok) throw new Error('openai-compatible ' + r.status);
  const j = await r.json(); return String(j.choices?.[0]?.message?.content || '').trim();
}

module.exports = async (req, res) => {
  if (req.method === 'GET') return send(res, 200, { provider: PROVIDER, tools: core.TOOLS.map(t => ({ name: t.name, description: t.description })) });
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0] || 'anon';
  if (limited('mw:' + ip, 30, 60000)) return send(res, 429, { error: 'Too many questions. Please wait a minute.' });
  let b; try { b = await body(req); } catch (e) { return send(res, 400, { error: 'bad json' }); }
  const message = String(b.message || '').slice(0, 1000).trim(); if (!message) return send(res, 400, { error: 'empty' });
  const planet = /^[a-z0-9-]{1,40}$/.test(b.planet || '') ? b.planet : undefined;
  const h = req.headers.authorization || ''; const token = h.startsWith('Bearer ') && h.length < 4000 ? h.slice(7) : null;
  const data = await loadData(planet, token);
  const out = core.respond(message, { planet }, data);
  let provider = 'builtin', text = out.text;
  try {
    if (PROVIDER === 'anthropic' && process.env.ANTHROPIC_API_KEY) { text = await anthropic(message, out.text, out.facts) || out.text; provider = 'anthropic'; }
    else if (PROVIDER === 'openai-compatible' && process.env.MW_AI_BASE_URL && process.env.MW_AI_MODEL) { text = await openaiCompatible(message, out.text, out.facts) || out.text; provider = 'openai-compatible'; }
  } catch (e) { console.error('mw-ai provider failed, using built-in answer', e.message); }
  send(res, 200, { provider, text, citations: out.citations, proposals: out.proposals, tools: out.tools });
};
