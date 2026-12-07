/* Persistence adapter. Uses the Digital Valley Supabase project (same login as the main site) when the Milky Way
   tables exist and the visitor is signed in; otherwise keeps records in this browser only and says so.
   Row-level security in supabase/milky_way_economy.sql decides who can read and write what. */
const SB_URL = 'https://gpvobpwqqyvnpunbokvd.supabase.co';
const SB_KEY = 'sb_publishable_vUbTYqatYuQfe_uWD3GfIA_jRJkWvYd';
const TABLES = { merchants: 'mw_merchants', products: 'mw_products', enquiries: 'mw_enquiries', orders: 'mw_orders', professionals: 'mw_professionals',
  projects: 'mw_projects', opportunities: 'mw_opportunities', requests: 'mw_requests', impact: 'mw_impact_reports', tasks: 'mw_tasks' };

function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));

export const store = {
  mode: 'local', user: null, sb: null, token: null,
  async init() {
    try {
      await loadScript('../lib/supabase.js');
      this.sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
      const { data } = await this.sb.auth.getSession();
      if (data.session) { this.user = { id: data.session.user.id, email: data.session.user.email, name: (data.session.user.user_metadata || {}).name || '' }; this.token = data.session.access_token; }
      const probe = await this.sb.from('mw_planets').select('id').limit(1);
      if (!probe.error && this.user) this.mode = 'cloud';
      this.tablesReady = !probe.error;
    } catch (e) { this.sb = null; }
    return this;
  },
  _local(kind) { try { return JSON.parse(localStorage.getItem('mw:' + kind) || '[]'); } catch (e) { return []; } },
  _save(kind, rows) { localStorage.setItem('mw:' + kind, JSON.stringify(rows.slice(-500))); },
  async list(kind, filter = {}) {
    if (this.mode === 'cloud') {
      let q = this.sb.from(TABLES[kind]).select('*').order('created_at', { ascending: false }).limit(200);
      for (const [k, v] of Object.entries(filter)) q = q.eq(k, v);
      const { data, error } = await q; if (error) throw error; return data || [];
    }
    return this._local(kind).filter(r => Object.entries(filter).every(([k, v]) => r[k] === v)).reverse();
  },
  async insert(kind, row) {
    if (this.mode === 'cloud') { const { data, error } = await this.sb.from(TABLES[kind]).insert(row).select().single(); if (error) throw error; return data; }
    const rec = { id: uuid(), created_at: new Date().toISOString(), owner: 'this-browser', ...row };
    const rows = this._local(kind); rows.push(rec); this._save(kind, rows); return rec;
  },
  async update(kind, id, patch) {
    if (this.mode === 'cloud') { const { data, error } = await this.sb.from(TABLES[kind]).update(patch).eq('id', id).select().single(); if (error) throw error; return data; }
    const rows = this._local(kind); const r = rows.find(x => x.id === id); if (r) Object.assign(r, patch); this._save(kind, rows); return r;
  },
  /* realtime presence per district (Supabase Realtime, free tier) */
  presence(room, me, onPeers) {
    if (!this.sb) return null;
    const key = (this.user ? this.user.id : 'guest') + '-' + Math.random().toString(36).slice(2, 7);
    const ch = this.sb.channel('mw-' + room, { config: { presence: { key }, broadcast: { self: false } } });
    const peers = new Map();
    ch.on('presence', { event: 'sync' }, () => { const st = ch.presenceState(); for (const k of [...peers.keys()]) if (!st[k]) peers.delete(k); for (const [k, m] of Object.entries(st)) if (k !== key) peers.set(k, { ...(peers.get(k) || {}), name: (m[m.length - 1] || {}).name || 'Visitor' }); onPeers(peers); });
    ch.on('broadcast', { event: 'pos' }, ({ payload }) => { if (!payload || payload.k === key) return; const p = peers.get(payload.k) || { name: payload.n || 'Visitor' }; p.pos = payload.p; p.t = performance.now(); peers.set(payload.k, p); onPeers(peers); });
    let ok = false; ch.subscribe(s => { if (s === 'SUBSCRIBED') { ok = true; ch.track({ name: me }); } });
    return { send: p => ok && ch.send({ type: 'broadcast', event: 'pos', payload: { k: key, n: me, p } }), leave: () => this.sb.removeChannel(ch), peers };
  },
};
