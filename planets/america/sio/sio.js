/* Planet America · My SIO. Interface + data layer.
   Speed design ("as fast as a chip"): no framework; the page draws from a local snapshot before any network call;
   intent parsing and the local index answer inside one frame; network answers are cached and revalidated in the
   background; edits are optimistic; the database ranks a bounded candidate set so cost stays flat as membership grows. */
import { parse, LocalIndex, matchCards, reason, briefing, preview, perf, tags, tag, OPEN_TO, OPEN_TO_LABEL, PURPOSES, SHAREABLE, SHARE_LABEL } from './sio-core.js';
import { DEMO_CARDS } from './demo-network.js';

const SB_URL = 'https://gpvobpwqqyvnpunbokvd.supabase.co';
const SB_KEY = 'sb_publishable_vUbTYqatYuQfe_uWD3GfIA_jRJkWvYd';   // public by design; row level security decides access
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16));
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const now = () => new Date().toISOString();
const expired = i => i.state === 'INTRODUCTION_REQUESTED' && new Date(i.expires_at) < new Date();
const stateOf = i => expired(i) ? 'EXPIRED' : i.state;
const STATE_LABEL = { INTRODUCTION_REQUESTED: 'Waiting', ACCEPTED: 'Accepted', DECLINED: 'Declined', CANCELLED: 'Cancelled', EXPIRED: 'Expired' };
const params = new URLSearchParams(location.search);

/* ======================= data layer ======================= */
const demoIndex = new LocalIndex(DEMO_CARDS);
const local = {
  mode: 'local',
  async mine() { return { sio: LS.get('pa:sio', null), card: LS.get('pa:card', null), vault: LS.get('pa:vault', { goals: [], notes: [] }) }; },
  log(action, resource = '', detail = {}) { const a = LS.get('pa:audit', []); a.push({ id: a.length + 1, action, resource, detail, at: now() }); LS.set('pa:audit', a.slice(-300)); },
  async createSio(name) {
    const sio = { id: 'local-' + uuid(), handle: 'sio:local' + uuid().slice(0, 8), status: 'active', created_at: now() };
    LS.set('pa:sio', sio); this.log('member.sio.provisioned', sio.handle);
    const card = { sio_id: sio.id, visible: false, display_name: name, region: '', bio: '', offers: [], needs: [], interests: [], languages: [], open_to: ['introductions'] };
    LS.set('pa:card', card); this.log('agent.capability.updated', sio.id); return { sio, card };
  },
  async saveCard(card) {
    const prev = LS.get('pa:card', {}); LS.set('pa:card', card);
    this.log(card.visible && !prev.visible ? 'agent.capability.published' : !card.visible && prev.visible ? 'agent.capability.hidden' : 'agent.capability.updated', card.sio_id);
    return card;
  },
  async saveVault(v) { LS.set('pa:vault', v); this.log('member.vault.updated', 'private'); return v; },
  blocked() { return LS.get('pa:blocks', []); },
  async discover({ q, region, openTo }) { const b = this.blocked(); return demoIndex.search({ q, region, openTo, limit: 20 }).filter(c => !b.includes(c.sio_id)).slice(0, 12); },
  async matches(card) { const b = this.blocked(); return matchCards(card, DEMO_CARDS, 20).filter(c => !b.includes(c.sio_id)).slice(0, 12); },
  async intros() { const all = LS.get('pa:intros', []); return { received: [], sent: all.slice().reverse() }; },
  async requestIntro(to, purpose, message, share, contact, key) {
    const all = LS.get('pa:intros', []);
    if (all.some(i => i.to_sio === to.sio_id && i.state === 'INTRODUCTION_REQUESTED' && !expired(i))) throw new Error('You already have an introduction waiting with this member.');
    const mine = LS.get('pa:card', null);
    const rec = { id: key, to_sio: to.sio_id, to_name: to.display_name, demo: !!to.demo, purpose, message, shared: preview(mine, share, contact), state: 'INTRODUCTION_REQUESTED', created_at: now(), expires_at: new Date(Date.now() + 14 * 864e5).toISOString() };
    all.push(rec); LS.set('pa:intros', all); this.log('agent.introduction.requested', key, { to: to.sio_id, purpose, fields_shared: Object.keys(rec.shared) }); return key;
  },
  async respond() { throw new Error('Not available in this browser-only preview.'); },
  async cancel(id) { const all = LS.get('pa:intros', []); const i = all.find(x => x.id === id); if (i) { i.state = 'CANCELLED'; LS.set('pa:intros', all); this.log('agent.introduction.cancelled', id); } },
  async block(id) { const b = this.blocked(); if (!b.includes(id)) b.push(id); LS.set('pa:blocks', b); this.log('member.counterparty.blocked', id); },
  async audit() { return LS.get('pa:audit', []).slice().reverse(); },
  async pulse() { const cards = DEMO_CARDS; const n = {}; for (const c of cards) for (const t of [...c.interests, ...c.offers]) n[t] = (n[t] || 0) + 1;
    return { sios: cards.length, published: cards.length, intros_accepted_30d: 0, demo: true, top_interests: Object.entries(n).filter(([, v]) => v >= 3).sort((a, b) => b[1] - a[1]).slice(0, 16).map(([tag, n]) => ({ tag, n })) }; },
};

const cloud = {
  mode: 'cloud', sb: null, user: null, cache: new Map(),
  rpcErr(e) { const m = String(e?.message || e || 'Something went wrong'); return new Error(m.replace(/^pa_[a-z_]+:\s*/, '').replace(/^./, c => c.toUpperCase())); },
  async rpc(fn, args) { const { data, error } = await this.sb.rpc(fn, args); if (error) throw this.rpcErr(error); return data; },
  async mine() {
    const [s, c] = await Promise.all([this.sb.from('pa_sios').select('*').maybeSingle(), this.sb.from('pa_cards').select('sio_id,visible,display_name,region,bio,offers,needs,interests,languages,open_to,updated_at').maybeSingle()]);
    if (s.error) throw this.rpcErr(s.error);
    const sio = s.data; return { sio, card: c.data || null, vault: Object.assign({ goals: [], notes: [] }, sio?.vault || {}) };
  },
  async createSio(name) {
    const { data: sio, error } = await this.sb.from('pa_sios').insert({ owner: this.user.id }).select().single(); if (error) throw this.rpcErr(error);
    const card = { sio_id: sio.id, owner: this.user.id, visible: false, display_name: name, open_to: ['introductions'] };
    const r = await this.sb.from('pa_cards').insert(card).select().single(); if (r.error) throw this.rpcErr(r.error);
    return { sio, card: r.data };
  },
  async saveCard(card) {
    const { sio_id, visible, display_name, region, bio, offers, needs, interests, languages, open_to } = card;
    const { data, error } = await this.sb.from('pa_cards').update({ visible, display_name, region, bio, offers, needs, interests, languages, open_to }).eq('sio_id', sio_id).select().single();
    if (error) throw this.rpcErr(error); this.cache.clear(); return data;
  },
  async saveVault(v) { const { error } = await this.sb.from('pa_sios').update({ vault: v, updated_at: now() }).eq('owner', this.user.id); if (error) throw this.rpcErr(error); return v; },
  async discover({ q, region, openTo }) { return this.rpc('pa_discover', { q: q || null, p_region: region || null, p_open_to: openTo || null, lim: 12 }) || []; },
  async matches() { return this.rpc('pa_matches', { lim: 12 }) || []; },
  async intros() {
    const { data, error } = await this.sb.from('pa_intros').select('*').order('created_at', { ascending: false }).limit(100); if (error) throw this.rpcErr(error);
    return { received: data.filter(i => i.to_owner === this.user.id), sent: data.filter(i => i.from_owner === this.user.id) };
  },
  async requestIntro(to, purpose, message, share, contact, key) { return this.rpc('pa_request_intro', { p_to_sio: to.sio_id, p_purpose: purpose, p_message: message, p_share: share, p_contact: contact || '', p_idempotency_key: key }); },
  async respond(id, accept, reply, share, contact) { return this.rpc('pa_respond_intro', { p_id: id, p_accept: accept, p_reply: reply || '', p_share: share || [], p_contact: contact || '' }); },
  async cancel(id) { return this.rpc('pa_cancel_intro', { p_id: id }); },
  async block(id) { this.cache.clear(); return this.rpc('pa_block', { p_sio: id }); },
  async audit() { const { data, error } = await this.sb.from('pa_audit').select('*').order('at', { ascending: false }).limit(100); if (error) throw this.rpcErr(error); return data; },
  async pulse() { return this.rpc('pa_network_pulse', {}); },
  watchInbox(cb) { return this.sb.channel('pa-inbox-' + this.user.id).on('postgres_changes', { event: '*', schema: 'public', table: 'pa_intros' }, cb).subscribe(); },
};

let net = local;

/* ======================= state + rendering ======================= */
const S = { tab: params.get('tab') || 'officer', sio: null, card: null, vault: { goals: [], notes: [] }, results: [], lastQuery: null, matches: [], intros: { received: [], sent: [] }, audit: [], pulse: null, netNote: '' };
const TABS = [['officer', 'My SIO'], ['discover', 'Discover'], ['inbox', 'Introductions'], ['card', 'My card'], ['vault', 'Private vault'], ['activity', 'Activity'], ['network', 'Network']];
const pending = () => S.intros.received.filter(i => stateOf(i) === 'INTRODUCTION_REQUESTED').length;

function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2600); }
function speed(op, ms) { perf.add(op, ms); $('#speed').textContent = `⚡ ${ms < 10 ? ms.toFixed(1) : Math.round(ms)} ms`; $('#speed').title = `Your SIO answered “${op}” in ${ms.toFixed(1)} ms`; if (S.tab === 'network') renderNetwork(); }
async function timed(op, fn) { const t = performance.now(); try { return await fn(); } finally { speed(op, performance.now() - t); } }
function snapshot() { if (net.mode === 'cloud') LS.set('pa:snap:' + net.user.id, { sio: S.sio, card: S.card, vault: S.vault, matches: S.matches, intros: S.intros }); }

function renderTabs() {
  $('#tabs').innerHTML = TABS.map(([k, l]) => `<button role="tab" data-k="${k}" aria-selected="${S.tab === k}">${l}${k === 'inbox' && pending() ? `<span class="n">${pending()}</span>` : ''}</button>`).join('');
  document.querySelectorAll('section[data-tab]').forEach(s => { s.hidden = s.dataset.tab !== S.tab; });
}
function go(tab) { S.tab = tab; renderTabs(); render(); if (tab === 'activity') loadAudit(); if (tab === 'network') loadPulse(); }

function tagsHtml(list, cls = '') { return list?.length ? `<div class="tg ${cls}">${list.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''; }
function personCard(c, why = '') {
  return `<article class="card"><div class="h"><b>${esc(c.display_name)}</b><span class="meta">${esc(c.region || '')}${c.demo ? ' <span class="demo">DEMO</span>' : ''}</span></div>
   ${why ? `<div class="why">${esc(why)}</div>` : ''}
   ${c.bio ? `<div>${esc(c.bio)}</div>` : ''}
   ${c.offers?.length ? `<div class="meta">Offers</div>${tagsHtml(c.offers, 'o')}` : ''}
   ${c.needs?.length ? `<div class="meta">Needs</div>${tagsHtml(c.needs, 'n')}` : ''}
   ${c.interests?.length ? `<div class="meta">Interests</div>${tagsHtml(c.interests)}` : ''}
   <div class="meta">Open to: ${(c.open_to || []).map(o => OPEN_TO_LABEL[o] || o).join(', ') || 'nothing yet'}</div>
   <div class="act">${(c.open_to || []).includes('introductions') ? `<button class="go" data-intro="${esc(c.sio_id)}">Introduce me <span class="lv lvC">C</span></button>` : '<span class="note">Not taking introductions</span>'}
   <button class="ghost" data-block="${esc(c.sio_id)}" title="Hide this member from your results and stop them reaching you">Block</button></div></article>`;
}
const known = new Map();   // sio_id -> card, for the introduction dialog
function remember(list) { for (const c of list) known.set(c.sio_id, c); return list; }

function renderOfficer() {
  const el = $('section[data-tab=officer]');
  if (!S.sio) {
    el.innerHTML = `<div class="two"><div><h2>Create your SIO</h2><p>Your SIO is yours alone. It starts private: nothing about you is searchable until you publish your card.</p>
     <form id="mk"><label for="mkName">What should neighbours call you?</label><input id="mkName" maxlength="60" required placeholder="First name and last initial is fine">
     <p><button class="go">Create my SIO <span class="lv lvB">B</span></button></p></form></div>
     <div>${levelsHtml()}</div></div>`;
    $('#mk').onsubmit = async e => { e.preventDefault(); const name = $('#mkName').value.trim(); if (!name) return;
      try { const r = await timed('create SIO', () => net.createSio(name)); S.sio = r.sio; S.card = r.card; snapshot(); toast('Your SIO is ready.'); render(); } catch (er) { toast(er.message); } };
    return;
  }
  const tips = briefing(S.card, S.vault, { pending: pending() });
  el.innerHTML = `<div class="two"><div><h2>Briefing</h2>
    ${tips.length ? `<ul class="brief">${tips.map(t => `<li><span>${esc(t.text)}</span>${t.run ? `<button data-run="${esc(t.run)}">Search</button>` : `<button data-go="${t.go}">Open</button>`}</li>`).join('')}</ul>` : '<p class="note">Your card is in good shape. Your SIO keeps watching for good matches.</p>'}
    </div><div>${levelsHtml()}</div></div>
    <h2>People who fit you</h2><p class="note">Matched on what they offer that you need, what they need that you offer, and shared interests.${net.mode === 'local' ? ' These are DEMO citizens until the live network is on.' : ''}</p>
    ${S.matches.length ? `<div class="grid">${remember(S.matches).map(m => personCard(m, reason(m))).join('')}</div>` : `<p class="empty">No matches yet. Add what you offer and what you need on your card, then publish it.</p>`}`;
}
function levelsHtml() {
  return `<h3>What your SIO may do</h3><ul class="brief">
   <li><span><span class="lv lvA">A</span> Search, match and suggest. Automatic, nothing leaves your account.</span></li>
   <li><span><span class="lv lvB">B</span> Change your own card or vault. One tap from you.</span></li>
   <li><span><span class="lv lvC">C</span> Anything that reaches another person. You approve exactly what is shared.</span></li></ul>`;
}

function renderDiscover() {
  const el = $('section[data-tab=discover]'); const q = S.lastQuery;
  el.innerHTML = `<form id="df" class="two" style="align-items:end"><div><label for="dq">Looking for</label><input id="dq" value="${esc(q?.q || '')}" placeholder="beekeeping, tax help, spanish…"></div>
   <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:end"><div><label for="dr">State or area</label><input id="dr" value="${esc(q?.region || S.card?.region || '')}"></div>
   <div><label for="do">Open to</label><select id="do"><option value="">Anything</option>${OPEN_TO.map(o => `<option value="${o}" ${q?.openTo === o ? 'selected' : ''}>${OPEN_TO_LABEL[o]}</option>`).join('')}</select></div><button class="go">Search</button></div></form>
   <p class="note">Discovery is query-based and returns at most 12 people, so nobody can list the whole network. ${net.mode === 'local' ? 'Showing DEMO citizens.' : ''}</p>
   ${!S.sio ? '<p class="empty">Create your SIO first.</p>' : S.results.length ? `<div class="grid">${remember(S.results).map(c => personCard(c)).join('')}</div>` : q ? '<p class="empty">Nobody matches that yet. Try a shorter word.</p>' : ''}`;
  $('#df').onsubmit = e => { e.preventDefault(); discover({ q: $('#dq').value, region: $('#dr').value.trim() || null, openTo: $('#do').value || null }); };
  let h; $('#dq').oninput = () => { clearTimeout(h); h = setTimeout(() => { if ($('#dq').value.trim().length > 1) discover({ q: $('#dq').value, region: $('#dr').value.trim() || null, openTo: $('#do').value || null }, true); }, net.mode === 'local' ? 0 : 160); };
}

function introRow(i, dir) {
  const st = stateOf(i); const other = dir === 'in' ? (i.shared?.display_name || 'A Planet America citizen') : (i.to_name || known.get(i.to_sio)?.display_name || 'A citizen');
  const shared = dir === 'in' ? i.shared : i.reply_shared;
  return `<article class="card"><div class="h"><b>${esc(other)}</b><span class="state ${st}">${STATE_LABEL[st]}</span></div>
   <div class="meta">${PURPOSES[i.purpose] || i.purpose} · ${new Date(i.created_at).toLocaleDateString()}${i.demo ? ' · <span class="demo">DEMO</span> not delivered to a real person' : ''}</div>
   ${i.message ? `<div>“${esc(i.message)}”</div>` : ''}
   ${shared && Object.keys(shared).length ? `<div class="meta">${dir === 'in' ? 'They chose to share' : 'They shared back'}:</div><pre class="send">${esc(Object.entries(shared).map(([k, v]) => `${SHARE_LABEL[k] || k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('\n'))}</pre>` : ''}
   ${i.reply ? `<div class="meta">Reply: “${esc(i.reply)}”</div>` : ''}
   <div class="act">${dir === 'in' && st === 'INTRODUCTION_REQUESTED' ? `<button class="go" data-accept="${i.id}">Accept… <span class="lv lvC">C</span></button><button data-decline="${i.id}">Decline</button><button class="ghost" data-blocksio="${i.from_sio}">Block</button>` : ''}
   ${dir === 'out' && st === 'INTRODUCTION_REQUESTED' ? `<button data-cancel="${i.id}">Cancel</button>` : ''}</div></article>`;
}
function renderInbox() {
  const el = $('section[data-tab=inbox]'); const { received, sent } = S.intros;
  el.innerHTML = `<h2>Received</h2>${net.mode === 'local' ? '<p class="note">Sign in to receive introductions from real citizens.</p>' : ''}
   ${received.length ? `<div class="grid">${received.map(i => introRow(i, 'in')).join('')}</div>` : '<p class="empty">No introductions yet.</p>'}
   <h2 style="margin-top:22px">Sent</h2>${sent.length ? `<div class="grid">${sent.map(i => introRow(i, 'out')).join('')}</div>` : '<p class="empty">You have not asked for any introductions.</p>'}
   <p class="note">Introductions expire after 14 days. You can send up to 20 a day.</p>`;
}

function renderCard() {
  const el = $('section[data-tab=card]'); const c = S.card;
  if (!c) { el.innerHTML = '<p class="empty">Create your SIO first.</p>'; return; }
  el.innerHTML = `<div class="two"><form id="cf"><h2>My card</h2><p class="note">This is the only part of you that other citizens' SIOs can find, and only while it is published.</p>
   <label class="checks"><label><input type="checkbox" id="cVis" ${c.visible ? 'checked' : ''}> Published (others can discover me)</label></label>
   <label for="cName">Name</label><input id="cName" maxlength="60" value="${esc(c.display_name)}">
   <label for="cReg">State or area</label><input id="cReg" maxlength="40" value="${esc(c.region)}" placeholder="Kentucky">
   <label for="cBio">Short bio (280 characters)</label><textarea id="cBio" maxlength="280">${esc(c.bio)}</textarea>
   <label for="cOff">I can offer (comma separated)</label><input id="cOff" value="${esc((c.offers || []).join(', '))}" placeholder="welding, spanish tutoring">
   <label for="cNeed">I need help with</label><input id="cNeed" value="${esc((c.needs || []).join(', '))}" placeholder="tax help, website">
   <label for="cInt">Interests</label><input id="cInt" value="${esc((c.interests || []).join(', '))}" placeholder="farming, music">
   <label for="cLang">Languages</label><input id="cLang" value="${esc((c.languages || []).join(', '))}" placeholder="english, spanish">
   <label>Open to</label><div class="checks">${OPEN_TO.map(o => `<label><input type="checkbox" name="ot" value="${o}" ${(c.open_to || []).includes(o) ? 'checked' : ''}> ${OPEN_TO_LABEL[o]}</label>`).join('')}</div>
   <p><button class="go">Save card <span class="lv lvB">B</span></button></p></form>
   <div><h3>How others see you</h3><div class="grid" style="grid-template-columns:1fr">${personCard({ ...c, sio_id: '' }).replace(/<div class="act">[\s\S]*<\/div><\/article>$/, '</article>')}</div>
   <p class="note">Your private vault, introductions and activity are never part of this card.</p></div></div>`;
  $('#cf').onsubmit = e => { e.preventDefault(); saveCard({ ...S.card, visible: $('#cVis').checked, display_name: $('#cName').value.trim() || S.card.display_name, region: $('#cReg').value.trim(), bio: $('#cBio').value.trim(),
    offers: tags($('#cOff').value), needs: tags($('#cNeed').value), interests: tags($('#cInt').value), languages: tags($('#cLang').value, 6), open_to: [...document.querySelectorAll('input[name=ot]:checked')].map(x => x.value) }); };
}

function renderVault() {
  const el = $('section[data-tab=vault]'); const v = S.vault;
  if (!S.sio) { el.innerHTML = '<p class="empty">Create your SIO first.</p>'; return; }
  el.innerHTML = `<h2>Private vault</h2><p class="note">Only you can read this. Your SIO uses your goals to suggest searches on this device; they are never searchable and never sent to another member.</p>
   <div class="two"><div><h3>Goals</h3>${v.goals.length ? `<ul class="brief">${v.goals.map((g, i) => `<li><span>${esc(g.text)}</span><button class="ghost" data-delgoal="${i}">Remove</button></li>`).join('')}</ul>` : '<p class="empty">No goals yet. Type “goal: start a honey business” above.</p>'}
   <form id="gf"><input id="gIn" maxlength="200" placeholder="Add a goal"><p><button>Add goal <span class="lv lvB">B</span></button></p></form></div>
   <div><h3>Notes</h3>${v.notes.length ? `<ul class="brief">${v.notes.map((n, i) => `<li><span>${esc(n.text)}</span><button class="ghost" data-delnote="${i}">Remove</button></li>`).join('')}</ul>` : '<p class="empty">No notes yet. Type “remember …” above.</p>'}</div></div>`;
  $('#gf').onsubmit = e => { e.preventDefault(); const t = $('#gIn').value.trim(); if (t) saveVault({ ...v, goals: [...v.goals, { text: t, at: now() }] }); };
}

function renderActivity() {
  const el = $('section[data-tab=activity]');
  el.innerHTML = `<h2>Activity</h2><p class="note">An append-only record of what your SIO did for you. Nobody can edit or delete it, including you.</p>
   ${S.audit.length ? `<div style="overflow-x:auto"><table><thead><tr><th>When</th><th>What</th><th>Details</th></tr></thead><tbody>${S.audit.map(a => `<tr><td>${new Date(a.at).toLocaleString()}</td><td>${esc(a.action)}</td><td class="note">${esc(a.detail?.fields_shared ? 'shared: ' + (a.detail.fields_shared.join(', ') || 'nothing') : a.detail?.purpose || a.detail?.reason || '')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Nothing yet.</p>'}`;
}

function renderNetwork() {
  const el = $('section[data-tab=network]'); const p = S.pulse;
  const ops = Object.keys(perf.s); const GOALS = { 'understand': 2, 'local search': 16, 'search': 600, 'matches': 600, 'create SIO': 1500, 'save card': 16, 'send introduction': 1500, 'first screen': 1000 };
  el.innerHTML = `<h2>Network pulse</h2>${p ? `<p>${p.demo ? '<span class="demo">DEMO</span> ' : ''}<b>${p.sios.toLocaleString()}</b> citizens have an SIO · <b>${p.published.toLocaleString()}</b> published cards · <b>${p.intros_accepted_30d}</b> introductions accepted in the last 30 days</p>
   <h3>What the community offers and cares about</h3><p class="note">Only topics used by three or more members are shown.</p>${tagsHtml((p.top_interests || []).map(t => `${t.tag} · ${t.n}`))}` : '<p class="empty">Loading…</p>'}
   <h2 style="margin-top:24px">Speed, measured on this device</h2><p class="note">Every answer your SIO gives is timed. Targets come from the white paper's service objectives, tightened for a community network.</p>
   <div style="overflow-x:auto"><table><thead><tr><th>Operation</th><th class="n">Times</th><th class="n">Median</th><th class="n">95th percentile</th><th class="n">Target</th></tr></thead><tbody>
   ${ops.map(op => { const s = perf.stat(op); const g = GOALS[op]; return `<tr><td>${esc(op)}</td><td class="n">${s.n}</td><td class="n">${s.p50.toFixed(1)} ms</td><td class="n">${s.p95.toFixed(1)} ms</td><td class="n">${g ? (s.p95 <= g ? '✓ ' : '') + '< ' + g + ' ms' : ''}</td></tr>`; }).join('')}
   </tbody></table></div>`;
}

function render() {
  renderTabs();
  ({ officer: renderOfficer, discover: renderDiscover, inbox: renderInbox, card: renderCard, vault: renderVault, activity: renderActivity, network: renderNetwork })[S.tab]();
}

/* ======================= actions ======================= */
async function discover(q, live = false) {
  if (!S.sio) { go('officer'); toast('Create your SIO first.'); return; }
  S.lastQuery = q; const key = JSON.stringify(q);
  if (net.cache?.has(key)) { S.results = net.cache.get(key); speed('search (cached)', 0.1); if (!live) go('discover'); else renderDiscover(); }
  try {
    const r = await timed(net.mode === 'local' ? 'local search' : 'search', () => net.discover(q));
    net.cache?.set(key, r); if (net.cache?.size > 50) net.cache.delete(net.cache.keys().next().value);
    if (JSON.stringify(S.lastQuery) !== key) return;   // a newer query won
    S.results = r; if (!live && S.tab !== 'discover') go('discover'); else { const f = document.activeElement?.id; renderDiscover(); if (f) { const x = $('#' + f); x?.focus(); if (x?.setSelectionRange) x.setSelectionRange(x.value.length, x.value.length); } }
  } catch (e) { toast(e.message); }
}
async function refreshMatches() { if (!S.card) return; try { S.matches = await timed('matches', () => net.matches(S.card)); snapshot(); if (S.tab === 'officer') renderOfficer(); } catch (e) { S.netNote = e.message; } }
async function refreshIntros() { try { S.intros = await net.intros(); snapshot(); renderTabs(); if (S.tab === 'inbox') renderInbox(); if (S.tab === 'officer') renderOfficer(); } catch (e) {} }
async function loadAudit() { try { S.audit = await net.audit(); if (S.tab === 'activity') renderActivity(); } catch (e) {} }
async function loadPulse() { try { S.pulse = await net.pulse(); if (S.tab === 'network') renderNetwork(); } catch (e) {} }

async function saveCard(card) {
  const prev = S.card; S.card = card; render();            // optimistic: the screen changes first
  const t = performance.now();
  try { S.card = { ...card, ...(await net.saveCard(card)) }; speed('save card', performance.now() - t); snapshot(); toast(card.visible && !prev.visible ? 'Card published.' : 'Card saved.'); refreshMatches(); }
  catch (e) { S.card = prev; render(); toast(e.message); }
}
async function saveVault(v) { const prev = S.vault; S.vault = v; render(); try { await net.saveVault(v); snapshot(); } catch (e) { S.vault = prev; render(); toast(e.message); } }

function introDialog(c) {
  if (!S.card) { toast('Create your SIO first.'); return; }
  const d = $('#dlg'); const key = uuid();
  d.innerHTML = `<form method="dialog" id="inf"><div class="in"><h2>Introduce me to ${esc(c.display_name)} <span class="lv lvC">C</span></h2>
   <p class="note">Your SIO will send this only after you press Approve. ${c.demo ? '<b>This is a DEMO citizen, so nothing reaches a real person.</b>' : ''}</p>
   <label for="iP">Purpose</label><select id="iP">${Object.entries(PURPOSES).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
   <label for="iM">Message (500 characters)</label><textarea id="iM" maxlength="500" placeholder="Say who you are and why you are reaching out."></textarea>
   <label>Share from my card</label><div class="checks">${SHAREABLE.map(k => `<label><input type="checkbox" name="sh" value="${k}" ${['display_name', 'region'].includes(k) ? 'checked' : ''}> ${SHARE_LABEL[k]}</label>`).join('')}</div>
   <div id="iCw" hidden><label for="iC">A way to reach me (only if you tick it)</label><input id="iC" maxlength="120" placeholder="email or phone"></div>
   <label>Exactly what will be sent</label><pre class="send" id="iPrev"></pre></div>
   <div class="foot"><button value="cancel" class="ghost">Cancel</button><button class="go" id="iGo" value="ok">Approve and send</button></div></form>`;
  const upd = () => { const share = [...d.querySelectorAll('input[name=sh]:checked')].map(x => x.value); $('#iCw').hidden = !share.includes('contact');
    const o = { To: c.display_name, Purpose: PURPOSES[$('#iP').value], Message: $('#iM').value.trim() || '(none)', ...preview(S.card, share, $('#iC').value) };
    $('#iPrev').textContent = Object.entries(o).map(([k, v]) => `${SHARE_LABEL[k] || k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('\n'); };
  d.oninput = upd; upd(); d.showModal();
  $('#iGo').onclick = async e => { e.preventDefault(); const share = [...d.querySelectorAll('input[name=sh]:checked')].map(x => x.value); $('#iGo').disabled = true;
    try { await timed('send introduction', () => net.requestIntro(c, $('#iP').value, $('#iM').value.trim(), share, $('#iC').value, key)); d.close(); toast(c.demo ? 'Saved (DEMO, not delivered).' : 'Introduction sent. You will see the answer in Introductions.'); refreshIntros(); }
    catch (er) { toast(er.message); $('#iGo').disabled = false; } };
}
function acceptDialog(i) {
  const d = $('#dlg');
  d.innerHTML = `<form method="dialog"><div class="in"><h2>Accept introduction <span class="lv lvC">C</span></h2><p class="note">They will see your reply and only the details you tick.</p>
   <label for="aR">Reply</label><textarea id="aR" maxlength="500"></textarea>
   <label>Share back</label><div class="checks">${['display_name', 'region', 'bio', 'contact'].map(k => `<label><input type="checkbox" name="ash" value="${k}" ${k === 'display_name' ? 'checked' : ''}> ${SHARE_LABEL[k]}</label>`).join('')}</div>
   <label for="aC">A way to reach me (only if ticked)</label><input id="aC" maxlength="120"></div>
   <div class="foot"><button value="cancel" class="ghost">Cancel</button><button class="go" id="aGo">Approve and accept</button></div></form>`;
  d.showModal();
  $('#aGo').onclick = async e => { e.preventDefault(); $('#aGo').disabled = true;
    try { await timed('answer introduction', () => net.respond(i.id, true, $('#aR').value.trim(), [...d.querySelectorAll('input[name=ash]:checked')].map(x => x.value), $('#aC').value)); d.close(); toast('Accepted.'); refreshIntros(); }
    catch (er) { toast(er.message); $('#aGo').disabled = false; } };
}

async function execute(p) {
  if (!p) return;
  if (p.kind === 'discover') return discover({ q: p.q, region: p.region, openTo: p.openTo });
  if (p.kind === 'matches') { go('officer'); return refreshMatches(); }
  if (p.kind === 'open') return go(p.tab);
  if (!S.sio) { go('officer'); toast('Create your SIO first.'); return; }
  if (p.kind === 'card') {
    const c = { ...S.card }; if (p.patch) Object.assign(c, p.patch);
    if (p.add) for (const [k, v] of Object.entries(p.add)) c[k] = tags([...(c[k] || []), ...v], k === 'languages' ? 6 : 12);
    await saveCard(c); if (p.then) return execute(p.then); return;
  }
  if (p.kind === 'vault') { const v = { ...S.vault }; if (p.goal) v.goals = [...v.goals, { text: p.goal, at: now() }]; if (p.note) v.notes = [...v.notes, { text: p.note, at: now() }]; await saveVault(v); toast('Saved in your private vault.'); return go('vault'); }
  if (p.kind === 'introduce') {
    const name = tag(p.who); const hit = [...known.values()].find(c => tag(c.display_name).includes(name));
    if (hit) return introDialog(hit);
    await discover({ q: p.who }); toast('Pick the person below, then press “Introduce me”.');
  }
}

/* ======================= command bar: understood as you type ======================= */
let plan = null;
$('#cmd').addEventListener('input', () => {
  const t = performance.now(); plan = parse($('#cmd').value); perf.add('understand', performance.now() - t);
  $('#plan').innerHTML = plan ? `<span class="lv lv${plan.level}">${plan.level}</span> ${esc(plan.say)} ${plan.level === 'A' ? '<span class="note">Press Enter.</span>' : plan.level === 'B' ? '<span class="note">Press Enter to approve.</span>' : '<span class="note">You will see exactly what is shared first.</span>'}` : '';
  if (plan?.kind === 'discover' && net.mode === 'local' && S.sio && plan.q.length > 1) discover({ q: plan.q, region: plan.region, openTo: plan.openTo }, S.tab === 'discover');
});
$('#cmdForm').onsubmit = async e => { e.preventDefault(); const p = parse($('#cmd').value); if (!p) return; $('#cmd').value = ''; $('#plan').innerHTML = ''; await execute(p); };
const EX = ['I can teach welding', 'I need help with tax help', 'find a beekeeping mentor in Kentucky', 'I speak spanish', 'goal: start a honey business', 'show my matches'];
$('#examples').innerHTML = EX.map(x => `<button type="button">${esc(x)}</button>`).join('');
$('#examples').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('#cmd').value = b.textContent; $('#cmd').dispatchEvent(new Event('input')); $('#cmd').focus(); };

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const ds = b.dataset;
  if (ds.k) return go(ds.k);
  if (ds.go) return go(ds.go);
  if (ds.run) return discover({ q: ds.run });
  if (ds.intro) return introDialog(known.get(ds.intro));
  if (ds.block || ds.blocksio) { const id = ds.block || ds.blocksio; try { await net.block(id); S.results = S.results.filter(c => c.sio_id !== id); S.matches = S.matches.filter(c => c.sio_id !== id); toast('Blocked. They will not appear or reach you.'); render(); refreshIntros(); } catch (er) { toast(er.message); } return; }
  if (ds.accept) return acceptDialog(S.intros.received.find(i => i.id === ds.accept));
  if (ds.decline) { try { await net.respond(ds.decline, false); toast('Declined.'); refreshIntros(); } catch (er) { toast(er.message); } return; }
  if (ds.cancel) { try { await net.cancel(ds.cancel); toast('Cancelled.'); refreshIntros(); } catch (er) { toast(er.message); } return; }
  if (ds.delgoal) return saveVault({ ...S.vault, goals: S.vault.goals.filter((_, i) => i !== +ds.delgoal) });
  if (ds.delnote) return saveVault({ ...S.vault, notes: S.vault.notes.filter((_, i) => i !== +ds.delnote) });
  if (ds.signin) return signInDialog();
  if (ds.signout) { await cloud.sb.auth.signOut(); location.reload(); }
});

/* ======================= sign in + boot ======================= */
function signInDialog() {
  const d = $('#dlg');
  d.innerHTML = `<form method="dialog"><div class="in"><h2>Sign in to Digital Valley</h2><p class="note">Use your Digital Valley account. No account yet? <a href="/">Create one on the home page</a>, then come back.</p>
   <label for="sE">Email</label><input id="sE" type="email" autocomplete="email"><label for="sP">Password</label><input id="sP" type="password" autocomplete="current-password"><p class="note" id="sMsg"></p></div>
   <div class="foot"><button value="cancel" class="ghost">Cancel</button><button class="go" id="sGo">Sign in</button></div></form>`;
  d.showModal();
  $('#sGo').onclick = async e => { e.preventDefault(); $('#sGo').disabled = true;
    const { error } = await cloud.sb.auth.signInWithPassword({ email: $('#sE').value.trim(), password: $('#sP').value });
    if (error) { $('#sMsg').textContent = error.message; $('#sGo').disabled = false; } else location.reload(); };
}
function setMode(text, banner = '') { $('#mode').textContent = text; $('#banner').innerHTML = banner ? `<div class="banner">${banner}</div>` : ''; }
function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }

async function boot() {
  const t0 = performance.now();
  // 1. Draw at once from what this device already knows (local-first).
  const lm = await local.mine(); Object.assign(S, lm);
  const lastUid = LS.get('pa:lastUid', null); const snap = lastUid && LS.get('pa:snap:' + lastUid, null);
  if (snap) Object.assign(S, snap);
  if (S.card && !snap) S.matches = await local.matches(S.card);
  if (!snap) S.intros = await local.intros();
  setMode('Connecting…'); render();
  requestAnimationFrame(() => speed('first screen', performance.now()));   // measured from the moment the page was requested
  // 2. Then connect to the live network in the background.
  try {
    await loadScript('/lib/supabase.js');
    cloud.sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    const [{ data: sess }, probe] = await Promise.all([cloud.sb.auth.getSession(), cloud.sb.rpc('pa_network_pulse')]);
    const ready = !probe.error;
    if (sess.session && ready) {
      cloud.user = sess.session.user; net = cloud; LS.set('pa:lastUid', cloud.user.id);
      $('#who').innerHTML = `<span class="pill">${esc(cloud.user.email)}</span> <button class="ghost" data-signout="1" style="color:inherit;border-color:rgba(255,255,255,.4);padding:3px 10px">Sign out</button>`;
      setMode('● Live network');
      Object.assign(S, await timed('load my SIO', () => cloud.mine()), { results: [] }); S.pulse = probe.data;
      render(); snapshot(); await Promise.all([refreshMatches(), refreshIntros()]);
      cloud.watchInbox(() => refreshIntros());
    } else if (!ready) {
      setMode('Browser-only preview', 'The live SIO network is not switched on yet, so this is a preview: your SIO and card are kept in this browser only, and the people you see are <b>DEMO</b> citizens.');
      if (sess.session) $('#who').innerHTML = `<span class="pill">${esc(sess.session.user.email)}</span>`;
    } else {
      setMode('Browser-only preview', 'You are not signed in, so your SIO lives in this browser only and the people you see are <b>DEMO</b> citizens. <button data-signin="1">Sign in</button> to join the live network.');
    }
  } catch (e) {
    setMode('Offline', 'Could not reach the network. Your SIO keeps working on this device with DEMO citizens.');
  }
  speed('ready', performance.now() - t0);
  if (params.get('q')) execute(parse(params.get('q')));
}
boot();
