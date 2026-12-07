/* Milky Way AI core: controlled tools + a free built-in reasoning provider.
   Shared by the browser (offline preview) and the server gateway (/api/mw-ai).
   Rules enforced here, whatever model phrases the answer:
   - tools read only the data they are given (the caller passes only what the user may see);
   - nothing is invented: answers are built from tool results, with sources where there are any;
   - consequential actions (purchases, payments, investments, contracts) are returned as PROPOSALS that a
     person must approve in the interface. The agent never executes them. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MWAI = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const norm = s => String(s || '').toLowerCase();
  const words = s => norm(s).replace(/[^a-z0-9À-ɏ\s-]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w));
  const STOP = new Set(['the', 'and', 'for', 'with', 'what', 'which', 'who', 'are', 'can', 'you', 'show', 'find', 'any', 'some', 'have', 'there', 'need', 'want', 'looking', 'about', 'please', 'tell', 'that', 'this', 'from', 'under', 'over', 'than', 'less', 'more', 'planet', 'help', 'me', 'my', 'is', 'in', 'on', 'of', 'to', 'a', 'an', 'i']);
  const esc = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const has = (t, w) => new RegExp('\\b' + esc(w)).test(t);   // word-start match: "ring" matches "rings", not "earrings"
  const score = (text, q) => { const t = norm(text); return q.reduce((s, w) => s + (has(t, w) ? 1 : has(t, w.replace(/s$/, '')) ? .75 : 0), 0); };
  const money = (n, c = 'USD') => n ? new Intl.NumberFormat('en-US', { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(n) : 'Price on request';
  const label = r => r && r.demo ? ' [DEMO]' : '';

  /* ---------- tool catalogue (name, description, input schema) ---------- */
  const TOOLS = [
    { name: 'business_discovery', description: 'Find merchants and businesses on a planet by category or keyword.', input: { query: 'string', planet: 'string?' } },
    { name: 'product_search', description: 'Search listed products by keyword and maximum price.', input: { query: 'string', max_price: 'number?' } },
    { name: 'project_search', description: 'Search the planet project directory and investment opportunities.', input: { query: 'string', planet: 'string?' } },
    { name: 'professional_matching', description: 'Match listed professionals to a stated need by skills and languages.', input: { need: 'string', planet: 'string?' } },
    { name: 'research', description: 'Return sourced indicators and references for a topic. Never estimates missing figures.', input: { topic: 'string' } },
    { name: 'customer_support', description: 'Answer questions about orders, enquiries, returns, privacy and how the platform works.', input: { question: 'string' } },
    { name: 'economic_analysis', description: 'Summarise loaded, sourced indicators for a planet. Refuses when no sourced data is loaded.', input: { planet: 'string' } },
    { name: 'project_management', description: 'Draft a task or project plan. Drafts need human confirmation before they are saved.', input: { title: 'string' } },
  ];

  const FAQ = [
    { k: ['refund', 'return', 'exchange', 'cancel'], a: 'Returns and cancellations are set by each merchant. Digital Valley does not take payment in this preview, so nothing is charged. Ask the merchant through an enquiry before you send a purchase request.' },
    { k: ['pay', 'payment', 'card', 'checkout', 'charge'], a: 'Payment collection is not connected yet. A purchase request reserves nothing and charges nothing; the merchant confirms availability and arranges payment directly with you. Never send card details in a message.' },
    { k: ['privacy', 'data', 'delete', 'personal'], a: 'Enquiries and requests are visible only to you, the merchant, and Digital Valley reviewers. You can ask for deletion from your account page.' },
    { k: ['merchant', 'register', 'sell', 'storefront', 'lease', 'unit'], a: 'Merchants apply at the Merchant Registration Centre. Every application is reviewed (identity, business registration, sanctions screening) before a storefront goes live.' },
    { k: ['sanction', 'embargo', 'country', 'waitlist', 'wait list'], a: 'Jurisdictions under comprehensive US sanctions are placed on a wait list and are not activated until there is legal clearance. Other applicants are screened individually.' },
    { k: ['currency', 'coin', 'token', 'credit', 'crypto'], a: 'Digital Valley has no currency, coins or credits. Prices are shown in real currencies and are set by merchants.' },
    { k: ['demo', 'real', 'fake', 'genuine'], a: 'Records marked DEMO are fictional demonstrations. Only records without that badge come from real registrations.' },
  ];

  const CONSEQUENTIAL = [
    { re: /\b(buy|purchase|order|checkout|pay for|reserve)\b/, type: 'purchase_request', summary: 'Send a purchase request to the merchant' },
    { re: /\b(invest|investment commitment|fund (it|this)|wire|transfer money)\b/, type: 'investment_interest', summary: 'Register investment interest (no money moves)' },
    { re: /\b(sign|contract|agreement|commit)\b/, type: 'contract', summary: 'Prepare an agreement for human review' },
  ];

  /* ---------- tools ---------- */
  function run(name, args, data) {
    const q = words(args.query || args.need || args.topic || args.question || args.title || '');
    const planet = args.planet;
    const onPlanet = r => !planet || !r.planet || r.planet === planet;
    switch (name) {
      case 'business_discovery': {
        const list = (data.merchants || []).filter(onPlanet).map(m => ({ m, s: q.length ? score(`${m.name} ${m.category} ${m.blurb || ''}`, q) : 1 })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).map(x => x.m);
        return { items: list.slice(0, 6) };
      }
      case 'product_search': {
        let list = (data.products || []).map(p => ({ p, s: q.length ? score(`${p.name} ${p.desc || ''} ${(p.specs || []).flat().join(' ')} ${p.category || ''}`, q) : 1 })).filter(x => x.s > 0);
        if (args.max_price) list = list.filter(x => !x.p.price || x.p.price <= args.max_price);
        return { items: list.sort((a, b) => b.s - a.s).map(x => x.p).slice(0, 6) };
      }
      case 'project_search': {
        const pool = [...(data.projects || []).map(x => ({ ...x, _t: 'project' })), ...(data.opportunities || []).map(x => ({ ...x, _t: 'opportunity' }))].filter(onPlanet);
        const list = pool.map(r => ({ r, s: q.length ? score(`${r.title} ${r.sector || ''} ${r.need || ''} ${r.summary || ''}`, q) : 1 })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).map(x => x.r);
        return { items: list.slice(0, 8) };
      }
      case 'professional_matching': {
        const list = (data.professionals || []).filter(onPlanet).map(p => ({ p, s: score(`${p.profession} ${(p.skills || []).join(' ')} ${(p.languages || []).join(' ')}`, q) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
        return { items: list.slice(0, 6).map(x => ({ ...x.p, match: x.s })) };
      }
      case 'research':
      case 'economic_analysis': {
        const ind = (data.indicators || []).filter(i => i.value != null);
        const rel = q.length ? ind.filter(i => score(`${i.name} ${i.country}`, q) > 0) : ind;
        return { items: (rel.length ? rel : ind).slice(0, 12), sources: data.sources || [] };
      }
      case 'customer_support': {
        const t = norm(args.question); const hits = FAQ.filter(f => f.k.some(k => has(t, k)));
        return { items: hits.length ? hits : [] };
      }
      case 'project_management':
        return { items: [], proposal: { type: 'task_draft', requires_approval: true, summary: `Save task: “${String(args.title).slice(0, 120)}”`, payload: { title: String(args.title).slice(0, 200) } } };
    }
    return { items: [] };
  }

  /* ---------- deterministic planner: message -> tool calls ---------- */
  function plan(message, ctx = {}) {
    const t = norm(message), calls = [];
    const price = (t.match(/(?:under|below|less than|max(?:imum)?|up to)\s*\$?\s*([\d,.]+)\s*(k)?/) || []);
    const maxp = price[1] ? parseFloat(price[1].replace(/,/g, '')) * (price[2] ? 1000 : 1) : undefined;
    const planet = ctx.planet;
    if (/\b(ring|diamond|jewel|necklace|pendant|earring|watch|bag|tote|leather|product|gift|buy|price|shop|luxury)\b/.test(t)) calls.push({ name: 'product_search', args: { query: message, max_price: maxp } });
    if (/\b(merchant|store|shop|business|brand|seller|supplier|jeweller|company)\b/.test(t)) calls.push({ name: 'business_discovery', args: { query: message, planet } });
    if (/\b(project|opportunit|invest|funding|proposal|co-?invest)/.test(t)) calls.push({ name: 'project_search', args: { query: message, planet } });
    if (/\b(professional|expert|consultant|advis|economist|engineer|mentor|hire|talent|specialist)/.test(t)) calls.push({ name: 'professional_matching', args: { need: message, planet } });
    if (/\b(gdp|econom|growth|unemploy|literacy|internet|population|indicator|statistic|data\b|research)/.test(t)) calls.push({ name: /analy|summar|overview/.test(t) ? 'economic_analysis' : 'research', args: { topic: message, planet } });
    if (/\b(task|remind|to-?do|plan|milestone)\b/.test(t) && /\b(add|create|make|draft|save)\b/.test(t)) calls.push({ name: 'project_management', args: { title: message.replace(/^(please\s+)?(add|create|make|draft|save)\s+(a\s+)?(task|to-?do)\s*(to|:)?\s*/i, '') } });
    if (!calls.length || FAQ.some(f => f.k.some(k => has(t, k)))) calls.push({ name: 'customer_support', args: { question: message } });
    return calls;
  }

  /* ---------- compose a grounded answer from tool results ---------- */
  function compose(message, results) {
    const lines = [], citations = [], proposals = [];
    const t = norm(message);
    for (const { name, out } of results) {
      if (out.proposal) proposals.push(out.proposal);
      if (out.sources) citations.push(...out.sources);
      const it = out.items || [];
      if (name === 'product_search') lines.push(it.length ? 'Products that match:\n' + it.map(p => `• ${p.name} (${money(p.price, p.currency)})${label(p)}`).join('\n') : 'No listed products match that yet.');
      if (name === 'business_discovery') lines.push(it.length ? 'Merchants:\n' + it.map(m => `• ${m.name}, ${m.category}${label(m)}`).join('\n') : 'No registered merchants match that yet.');
      if (name === 'project_search') lines.push(it.length ? 'Projects and opportunities:\n' + it.map(r => `• ${r.title} (${r.sector || r._t}${r.stage ? ', ' + r.stage : ''})${label(r)}`).join('\n') : 'No projects or opportunities are listed for that yet. You can submit one from the Economic Council headquarters.');
      if (name === 'professional_matching') lines.push(it.length ? 'Professionals who may fit:\n' + it.map(p => `• ${p.name}, ${p.profession}: ${(p.skills || []).join(', ')}${label(p)}`).join('\n') : 'No listed professionals match that need yet.');
      if (name === 'research' || name === 'economic_analysis') {
        if (!it.length) lines.push('I have no sourced figures loaded for that. Open the Economic Research dashboard to load World Bank indicators, and I will only quote what it returns.');
        else lines.push('Sourced indicators (country level, not community-specific):\n' + it.map(i => `• ${i.country}: ${i.name}, ${i.display} (${i.year})`).join('\n'));
      }
      if (name === 'customer_support') lines.push(it.length ? it.map(f => f.a).join('\n\n') : 'I can help you find products, merchants, professionals, projects and sourced economic data, and explain how enquiries and purchase requests work.');
    }
    for (const c of CONSEQUENTIAL) if (c.re.test(t)) proposals.push({ type: c.type, requires_approval: true, summary: c.summary });
    if (proposals.some(p => p.type !== 'task_draft')) lines.push('Anything that commits money or signs an agreement needs your explicit approval. I have prepared it below; nothing happens until you confirm.');
    else if (proposals.length) lines.push('I drafted this for you. Confirm below to save it.');
    const seen = new Set();
    return { text: lines.join('\n\n'), citations: citations.filter(c => !seen.has(c.url) && seen.add(c.url)), proposals };
  }

  function respond(message, ctx, data) {
    const calls = plan(message, ctx);
    const results = calls.map(c => ({ name: c.name, args: c.args, out: run(c.name, c.args, data) }));
    const out = compose(message, results);
    return { provider: 'builtin', ...out, tools: results.map(r => ({ name: r.name, count: (r.out.items || []).length })), facts: results };
  }

  return { TOOLS, plan, run, compose, respond };
});
