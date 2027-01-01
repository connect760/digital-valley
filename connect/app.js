/* Digital Valley · Connect
   The members' professional network: profiles for the 1,000 professions, connections, posts,
   messages, groups and profession communities, with verified members, reporting, blocking and
   privacy controls. Static page; data in the Digital Valley Supabase project (cn_* tables and
   functions, see supabase/connect_network.sql). Every value from the database is escaped. */
(() => {
'use strict';
const SB_URL = 'https://gpvobpwqqyvnpunbokvd.supabase.co';
const SB_KEY = 'sb_publishable_vUbTYqatYuQfe_uWD3GfIA_jRJkWvYd';
const BETA = 'Beta, version 1.0. Connect is in testing until 30 January 2027. Things may change or break, so please don’t depend on it for important work yet.';
const GIP = 'A science and research project of Global Institute of People LLC, Kentucky.';
const root = document.getElementById('root'), dlg = document.getElementById('dlg');
let db, me = null, myProfile = null, counts = {requests: 0, unread: 0, admin: false}, professions = null, profByCode = new Map();
let pollTimer = null, threadTimer = null, route = '';

/* ---------- small helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const isId = s => /^[0-9a-f-]{36}$/i.test(s || '');
const fmtN = n => Number(n || 0).toLocaleString('en');
function toast(msg){ const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3200); }
function ago(ts){
  const d = (Date.now() - new Date(ts)) / 1000;
  if (d < 60) return 'now'; if (d < 3600) return Math.floor(d / 60) + 'm'; if (d < 86400) return Math.floor(d / 3600) + 'h';
  if (d < 604800) return Math.floor(d / 86400) + 'd';
  return new Date(ts).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: new Date(ts).getFullYear() === new Date().getFullYear() ? undefined : 'numeric'});
}
const initials = n => (String(n || '?').trim().split(/\s+/).map(w => [...w][0] || '').slice(0, 2).join('') || '?').toUpperCase();
const hueOf = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.codePointAt(0)) >>> 0; return h % 360; };
function linkify(text){
  // Plain text, with https links made clickable. Links open in a new tab, marked as user content.
  return esc(text).replace(/https:\/\/[^\s<>"']{3,300}/g, u => {
    const clean = u.replace(/[.,;:!?)]+$/, ''), rest = u.slice(clean.length);
    let host = ''; try { host = new URL(clean.replace(/&amp;/g, '&')).hostname; } catch { return u; }
    return `<a href="${clean}" target="_blank" rel="noopener noreferrer nofollow ugc" title="${esc(host)}">${clean}</a>${rest}`;
  });
}
const OPEN_TO = {collaborate: 'Collaborating', hire: 'Hiring', be_hired: 'New roles', mentor: 'Mentoring', be_mentored: 'Finding a mentor', invest: 'Investing', partner: 'Partnerships'};
const REACTIONS = {appreciate: 'Appreciate', insightful: 'Insightful', support: 'Support', celebrate: 'Celebrate'};
const VERIFY = {verified: 'Verified member', gip_team: 'GIP team', partner: 'Verified partner'};

/* ---------- icons (drawn here, no external files) ---------- */
const I = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17" cy="7" r="2.6"/><path d="M16.5 12.6c2.7.2 4.5 1.9 5 4.9"/>',
  chat: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>',
  groups: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4.4 4-6.5 8-6.5s7.2 2.1 8 6.5"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8.2 8 9 4.6-.8 8-4.5 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  block: '<circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  comment: '<path d="M4 5h16v11H9l-5 4z"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.5 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.5-3.5-8.5s1-5.9 3.5-8.5z"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  spark: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6 8.5 7 8.5-7"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
  send: '<path d="M4 12 20 4l-6 16-3-7z"/>',
  back: '<path d="M15 5 8 12l7 7"/>',
  appreciate: '<path d="M7 11v9H4v-9zM7 11l4-7c1.6 0 2.5 1.2 2.2 2.7L12.6 10H19a1.8 1.8 0 0 1 1.8 2.1l-1.2 6.3A2 2 0 0 1 17.6 20H7"/>',
  insightful: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
  support: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  celebrate: '<path d="M4 20 9 7l8 8zM14 4l.7 2.3M19 6l-2 1.4M20 11l-2.4-.4M11 3.5l1 1.5"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
};
const svg = (k, attrs = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${attrs}>${I[k]}</svg>`;
const SEAL = '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3e0ae"/><stop offset=".5" stop-color="#c8a96a"/><stop offset="1" stop-color="#8c6a2c"/></linearGradient></defs><path fill="url(#sg)" d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.6 1.9-1 3.1 1 3.1-2.6 1.9-1 3-3.2-.2L12 22.5 9.4 20.6l-3.2.2-1-3-2.6-1.9 1-3.1-1-3.1 2.6-1.9 1-3 3.2.2z"/><path d="m8 12.2 2.7 2.7L16.2 9.4" fill="none" stroke="#17120a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const seal = p => p && p.verified ? `<span class="seal" title="${esc(VERIFY[p.verified] || 'Verified')}" role="img" aria-label="${esc(VERIFY[p.verified] || 'Verified')}">${SEAL}</span>` : '';
const av = (p, size = '') => `<span class="av ${size} ${p && p.verified ? 'v' : ''}" style="--h:${Number(p && p.hue) || 38}" aria-hidden="true">${esc(initials(p && p.name))}</span>`;
const plink = p => `#/p/${esc(p.id)}`;
const subline = p => [p.headline || p.profession, [p.city, p.country].filter(Boolean).join(', ')].filter(Boolean).join(' · ');

/* ---------- data ---------- */
async function rpc(name, args){
  const {data, error} = await db.rpc(name, args || {});
  if (error) throw new Error(error.message && !/JWT|schema cache|function/i.test(error.message) ? error.message : 'Something went wrong. Please try again.');
  return data;
}
async function loadProfessions(){
  if (professions) return professions;
  const r = await fetch('/connect/professions.json');
  professions = (await r.json()).map(([code, title, position, sector]) => ({code, title, position, sector}));
  professions.forEach(p => profByCode.set(p.code, p));
  return professions;
}
const SECTORS = () => [...new Set(professions.map(p => p.sector))].sort();
const REGIONS = 'AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI XK KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG KP MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW'.split(' ');
let countryNames = null;
function countries(){
  if (countryNames) return countryNames;
  let dn = null; try { dn = new Intl.DisplayNames(['en'], {type: 'region'}); } catch {}
  countryNames = REGIONS.map(c => (dn && dn.of(c)) || c).filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a.localeCompare(b));
  return countryNames;
}
const LANGS = ['English','Arabic','Bengali','Chinese (Mandarin)','Chinese (Cantonese)','Dutch','Farsi','French','German','Greek','Gujarati','Hausa','Hebrew','Hindi','Igbo','Indonesian','Italian','Japanese','Kinyarwanda','Korean','Malay','Marathi','Nepali','Pashto','Polish','Portuguese','Punjabi','Romanian','Russian','Sign language','Somali','Spanish','Swahili','Tagalog','Tamil','Telugu','Thai','Turkish','Twi','Ukrainian','Urdu','Vietnamese','Yoruba','Zulu'];

/* ---------- shell ---------- */
function shell(active, html){
  const n = (href, key, label, icon, badge) => `<a href="${href}" class="${active === key ? 'on' : ''}" ${active === key ? 'aria-current="page"' : ''}>${svg(icon)}<span>${label}</span>${badge ? `<span class="badge" aria-label="${badge} new">${badge > 99 ? '99+' : badge}</span>` : ''}</a>`;
  const links = [n('#/home','home','Home','home'), n('#/network','network','Network','people',counts.requests), n('#/messages','messages','Messages','chat',counts.unread), n('#/groups','groups','Groups','groups'), n(myProfile ? '#/p/' + me.id : '#/welcome','me','Me','me')].join('');
  root.innerHTML = `<header class="bar"><div class="bar-in">
      <a class="brand" href="#/home"><i></i>Connect <b>· Digital Valley</b></a>
      <form class="search" role="search" id="topSearch"><label class="sr" for="q">Search people</label>${svg('search')}<input id="q" type="search" placeholder="Search people, professions, skills" autocomplete="off"></form>
      <nav class="nav" aria-label="Main">${links}</nav>
    </div></header>
    <main class="page" id="main">${html}</main>
    <footer class="foot"><span>${esc(BETA)}</span><span>${esc(GIP)} <a href="#/safety">Trust and safety</a> · <a href="#/settings">Privacy settings</a>${counts.admin ? ' · <a href="/connect/admin/">Admin</a>' : ''} · <a href="/">Digital Valley</a></span></footer>
    <nav class="tabbar" aria-label="Main">${links}</nav>`;
  $('#topSearch').onsubmit = e => { e.preventDefault(); location.hash = '#/people?q=' + encodeURIComponent($('#q').value.trim()); };
  const qs = new URLSearchParams(location.hash.split('?')[1] || ''); if (qs.get('q') && active === 'people') $('#q').value = qs.get('q');
  window.scrollTo(0, 0);
}
function loading(active){ shell(active, '<div class="skel"></div><div class="skel"></div><div class="skel"></div>'); }
function failed(active, e){ shell(active, `<div class="card empty">${svg('spark')}<h3>That didn’t load</h3><p>${esc(e && e.message || 'Please check your connection and try again.')}</p><button class="btn" onclick="location.reload()">Try again</button></div>`); }

/* ---------- dialogs ---------- */
function openDialog(title, body, foot = ''){
  dlg.innerHTML = `<div class="dh"><h2 id="dlgTitle">${esc(title)}</h2><button class="x" data-close aria-label="Close">${svg('x')}</button></div><div class="db">${body}</div>${foot ? `<div class="df">${foot}</div>` : ''}`;
  $$('[data-close]', dlg).forEach(b => b.onclick = () => dlg.close());
  if (!dlg.open) dlg.showModal();
  return dlg;
}
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
function confirmBox(title, text, okLabel, danger){
  return new Promise(res => {
    openDialog(title, `<p class="prose">${esc(text)}</p>`, `<button class="btn ghost" data-close>Cancel</button><button class="btn ${danger ? 'danger' : 'gold'}" id="okBtn">${esc(okLabel)}</button>`);
    let done = false; $('#okBtn').onclick = () => { done = true; dlg.close(); res(true); };
    dlg.addEventListener('close', () => { if (!done) res(false); }, {once: true});
  });
}
function report(kind, id, name){
  const reasons = {spam: ['Spam', 'Repeated, unwanted or promotional content'], harassment: ['Harassment or bullying', 'Targets a person with abuse or threats'], hate: ['Hate', 'Attacks people for who they are'],
    impersonation: ['Pretending to be someone', 'A fake profile or a false claim of identity'], scam: ['Scam or fraud', 'Asks for money, passwords or personal details'], unsafe: ['Unsafe or violent', 'Self-harm, violence or danger to someone'], other: ['Something else', 'Tell us below']};
  openDialog('Report ' + (name ? name : kind), `<p class="muted" style="margin:0 0 14px">Reports go to the Digital Valley team, not to the person you report. We review every one.</p>
    <form id="repForm">${Object.entries(reasons).map(([k, [t, d]], i) => `<label class="radio"><input type="radio" name="r" value="${k}" ${i ? '' : 'required'}><span><b>${t}</b><small>${d}</small></span></label>`).join('')}
    <label class="field" style="margin-top:12px"><span>Details <em>(optional)</em></span><textarea name="d" maxlength="1000" rows="3"></textarea></label><p class="err" id="repErr"></p></form>`,
    `<button class="btn ghost" data-close>Cancel</button><button class="btn gold" form="repForm">Send report</button>`);
  $('#repForm').onsubmit = async e => {
    e.preventDefault(); const f = e.target;
    try { await rpc('cn_report', {p_kind: kind, p_target: id, p_reason: f.r.value, p_details: f.d.value}); dlg.close(); toast('Thank you. Your report is with our team.'); }
    catch (err) { $('#repErr').textContent = err.message; }
  };
}
async function block(p){
  if (!await confirmBox('Block ' + p.name + '?', `${p.name} won’t be able to see your profile or posts, send you requests or message you, and your connection is removed. They aren’t told. You can unblock them in Privacy settings.`, 'Block', true)) return;
  const {error} = await db.from('cn_blocks').insert({blocker: me.id, blocked: p.id});
  if (error && error.code !== '23505') return toast('Blocking didn’t go through. Please try again.');
  toast(p.name + ' is blocked.'); location.hash = '#/home';
}
function menu(btn, items){
  // items: [label, icon, fn, danger]
  const wrap = btn.parentElement; const old = $('ul', wrap); if (old) { old.remove(); return; }
  $$('.menu ul').forEach(u => u.remove());
  const ul = document.createElement('ul'); ul.setAttribute('role', 'menu');
  ul.innerHTML = items.map(([l, ic, , d], i) => `<li><button role="menuitem" data-i="${i}" class="${d ? 'danger' : ''}">${svg(ic)}${esc(l)}</button></li>`).join('');
  wrap.appendChild(ul);
  ul.onclick = e => { const b = e.target.closest('button[data-i]'); if (!b) return; ul.remove(); items[+b.dataset.i][2](); };
  setTimeout(() => document.addEventListener('click', function off(ev){ if (!wrap.contains(ev.target)) { ul.remove(); document.removeEventListener('click', off); } }), 0);
  $('button', ul).focus();
}

/* ---------- connect button ---------- */
function connectBtn(p, cls = ''){
  if (p.connection === 'self') return `<a class="btn ${cls}" href="#/me/edit">Edit profile</a>`;
  if (p.connection === 'connected') return `<a class="btn ${cls}" href="#/messages/${esc(p.id)}">${svg('chat')}Message</a>`;
  if (p.connection === 'sent') return `<button class="btn ${cls}" data-withdraw="${esc(p.connection_id)}" aria-label="Request sent. Select to withdraw">Pending</button>`;
  if (p.connection === 'received') return `<button class="btn gold ${cls}" data-accept="${esc(p.connection_id)}">Accept</button>`;
  return `<button class="btn gold ${cls}" data-connect="${esc(p.id)}" data-name="${esc(p.name)}">${svg('plus')}Connect</button>`;
}
function wireConnect(scope, after){
  $$('[data-connect]', scope).forEach(b => b.onclick = () => askConnect(b.dataset.connect, b.dataset.name, after));
  $$('[data-accept]', scope).forEach(b => b.onclick = async () => { b.disabled = true; try { await rpc('cn_respond', {p_id: b.dataset.accept, p_accept: true}); toast('You’re connected.'); refreshCounts(); after && after(); } catch (e) { toast(e.message); b.disabled = false; } });
  $$('[data-withdraw]', scope).forEach(b => b.onclick = async () => { if (!await confirmBox('Withdraw request?', 'Your connection request will be withdrawn.', 'Withdraw')) return; try { await rpc('cn_disconnect', {p_id: b.dataset.withdraw}); toast('Request withdrawn.'); after && after(); } catch (e) { toast(e.message); } });
}
function askConnect(id, name, after){
  openDialog('Connect with ' + name, `<form id="cForm"><p class="muted" style="margin:0 0 14px">A short note about why you’d like to connect makes it easier for ${esc(name)} to say yes.</p>
    <label class="field"><span>Note <em>(optional, up to 300 characters)</em></span><textarea name="n" maxlength="300" rows="4" placeholder="Hi ${esc(name.split(' ')[0])}, I work on… and I’d like to…"></textarea></label><p class="err" id="cErr"></p></form>`,
    `<button class="btn ghost" data-close>Cancel</button><button class="btn gold" form="cForm">Send request</button>`);
  $('#cForm').onsubmit = async e => { e.preventDefault();
    try { const r = await rpc('cn_request', {p_to: id, p_note: e.target.n.value}); dlg.close(); toast(r && r.status === 'connected' ? 'You’re connected.' : 'Request sent to ' + name + '.'); after && after(); }
    catch (err) { $('#cErr').textContent = err.message; } };
}

/* ---------- posts ---------- */
function rxSummary(r){
  const total = Object.values(r || {}).reduce((a, b) => a + b, 0); if (!total) return '';
  const top = Object.entries(r).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => `<i title="${REACTIONS[k]}">${svg(k)}</i>`).join('');
  return `<span class="rx">${top}<span>${fmtN(total)}</span></span>`;
}
function postHTML(p){
  const a = p.author || {name: 'Member'}; const long = p.body.length > 700 || p.body.split('\n').length > 10;
  const aud = p.audience === 'connections' ? `${svg('lock', 'style="width:12px;vertical-align:-1px"')} Connections` : p.audience === 'group' ? '' : `${svg('globe', 'style="width:12px;vertical-align:-1px"')} Members`;
  return `<article class="card post" data-post="${esc(p.id)}">
    ${p.group ? `<p class="in">in <a href="#/g/${esc(p.group.id)}">${esc(p.group.name)}</a></p>` : ''}
    <header><a href="${plink(a)}" aria-label="${esc(a.name)}">${av(a)}</a><div class="grow"><h4><a href="${plink(a)}">${esc(a.name)}</a>${seal(a)}${a.connection === 'connected' ? '<small>· Connection</small>' : ''}</h4>
      <p>${esc(a.headline || a.profession || '')}</p><p>${ago(p.created_at)}${p.edited_at ? ' · edited' : ''} ${aud ? '· ' + aud : ''}</p></div>
      <div class="menu"><button aria-label="Post options" aria-haspopup="menu" data-pmenu>${svg('more')}</button></div></header>
    <div class="text ${long ? 'long' : ''}">${linkify(p.body)}</div>${long ? '<button class="btn ghost small" data-more>Show more</button>' : ''}
    <div class="meta"><span data-rx>${rxSummary(p.reactions)}</span><button class="act" style="flex:none;padding:0" data-cc>${p.comments ? fmtN(p.comments) + (p.comments === 1 ? ' comment' : ' comments') : ''}</button></div>
    <div class="acts"><div class="react"><button class="act ${p.my_reaction ? 'on' : ''}" data-react aria-haspopup="true">${svg(p.my_reaction || 'appreciate')}<span>${p.my_reaction ? REACTIONS[p.my_reaction] : 'Appreciate'}</span></button></div>
      <button class="act" data-comment>${svg('comment')}<span>Comment</span></button></div>
    <div class="comments" hidden></div></article>`;
}
function wirePosts(scope, list, reload){
  const byId = new Map(list.map(p => [p.id, p]));
  $$('[data-post]', scope).forEach(el => {
    const p = byId.get(el.dataset.post); if (!p) return;
    const more = $('[data-more]', el); if (more) more.onclick = () => { $('.text', el).classList.remove('long'); more.remove(); };
    $('[data-pmenu]', el).onclick = e => {
      const items = [];
      if (p.mine) { items.push(['Edit post', 'edit', () => editPost(p, reload)]); items.push(['Delete post', 'trash', async () => { if (await confirmBox('Delete this post?', 'It will be removed for everyone, with its comments and reactions.', 'Delete', true)) { try { await rpc('cn_delete_post', {p_id: p.id}); el.remove(); toast('Post deleted.'); } catch (err) { toast(err.message); } } }, true]); }
      else {
        items.push(['Report post', 'flag', () => report('post', p.id, 'this post')]);
        if (p.can_moderate) items.push(['Remove from group', 'trash', async () => { if (await confirmBox('Remove this post?', 'As a moderator you can remove posts that break the group’s rules.', 'Remove', true)) { try { await rpc('cn_delete_post', {p_id: p.id}); el.remove(); toast('Post removed.'); } catch (err) { toast(err.message); } } }, true]);
        if (p.author) items.push(['Block ' + p.author.name, 'block', () => block(p.author), true]);
      }
      menu(e.currentTarget, items);
    };
    const rb = $('[data-react]', el);
    const setReact = async kind => {
      const prev = p.my_reaction; const next = kind === prev ? null : kind;
      p.reactions = {...p.reactions}; if (prev) p.reactions[prev]--; if (next) p.reactions[next] = (p.reactions[next] || 0) + 1; p.my_reaction = next;
      for (const k in p.reactions) if (p.reactions[k] <= 0) delete p.reactions[k];
      rb.className = 'act' + (next ? ' on' : ''); rb.innerHTML = svg(next || 'appreciate') + `<span>${next ? REACTIONS[next] : 'Appreciate'}</span>`; $('[data-rx]', el).innerHTML = rxSummary(p.reactions);
      try { await rpc('cn_react', {p_post: p.id, p_kind: next || ''}); } catch (err) { toast(err.message); }
    };
    let holdT = null;
    const openPick = () => {
      const wrap = rb.parentElement; if ($('.pick', wrap)) return;
      const pick = document.createElement('div'); pick.className = 'pick'; pick.setAttribute('role', 'menu');
      pick.innerHTML = Object.entries(REACTIONS).map(([k, l]) => `<button role="menuitem" data-k="${k}" aria-label="${l}">${svg(k)}<span>${l}</span></button>`).join('');
      wrap.appendChild(pick); pick.onclick = ev => { const b = ev.target.closest('[data-k]'); if (b) { pick.remove(); setReact(b.dataset.k); } };
      setTimeout(() => document.addEventListener('click', function off(ev){ if (!wrap.contains(ev.target)) { pick.remove(); document.removeEventListener('click', off); } }), 0);
    };
    rb.onclick = () => { if (holdT === 'opened') { holdT = null; return; } setReact(p.my_reaction ? p.my_reaction : 'appreciate'); };
    rb.oncontextmenu = e => { e.preventDefault(); openPick(); };
    rb.parentElement.onmouseenter = () => { holdT = setTimeout(() => { openPick(); }, 450); };
    rb.parentElement.onmouseleave = () => { clearTimeout(holdT); holdT = null; const pk = $('.pick', rb.parentElement); if (pk) pk.remove(); };
    rb.addEventListener('touchstart', () => { holdT = setTimeout(() => { openPick(); holdT = 'opened'; }, 450); }, {passive: true});
    rb.addEventListener('touchend', () => { if (holdT !== 'opened') clearTimeout(holdT); });
    rb.addEventListener('keydown', e => { if (e.key === 'ArrowUp') { e.preventDefault(); openPick(); $('.pick button', rb.parentElement).focus(); } });
    const openComments = () => loadComments(el, p);
    $('[data-comment]', el).onclick = openComments; $('[data-cc]', el).onclick = openComments;
  });
}
async function loadComments(el, p, focus = true){
  const box = $('.comments', el); box.hidden = false; box.innerHTML = '<p class="muted">Loading comments…</p>';
  try {
    const list = await rpc('cn_comments_for', {p_post: p.id}) || [];
    box.innerHTML = list.map(c => `<div class="cmt" data-c="${esc(c.id)}"><a href="${plink(c.author)}">${av(c.author, 's')}</a><div style="flex:1;min-width:0"><div class="bubble"><h5><a href="${plink(c.author)}" style="color:var(--ink)">${esc(c.author.name)}</a>${seal(c.author)}<small style="font-weight:400">· ${ago(c.created_at)}</small></h5><p>${linkify(c.body)}</p></div>
      <div class="tools">${c.mine || p.mine || p.can_moderate ? '<button data-del>Remove</button>' : ''}${c.mine ? '' : '<button data-rep>Report</button>'}</div></div></div>`).join('')
      + (myProfile ? `<form class="addc">${av(myProfileCard(), 's')}<label class="sr" for="c-${esc(p.id)}">Add a comment</label><input id="c-${esc(p.id)}" maxlength="1500" placeholder="Add a comment…" autocomplete="off" required><button class="btn small gold">Post</button></form>` : '');
    $$('[data-c]', box).forEach(ce => { const c = list.find(x => x.id === ce.dataset.c);
      const d = $('[data-del]', ce); if (d) d.onclick = async () => { if (!await confirmBox('Remove this comment?', 'It will be removed from the post.', 'Remove', true)) return; try { await rpc('cn_delete_comment', {p_id: c.id}); ce.remove(); p.comments--; } catch (e) { toast(e.message); } };
      const r = $('[data-rep]', ce); if (r) r.onclick = () => report('comment', c.id, 'this comment'); });
    const f = $('form', box); if (f) { if (focus) $('input', f).focus();
      f.onsubmit = async e => { e.preventDefault(); const inp = $('input', f); const v = inp.value.trim(); if (!v) return; inp.disabled = true;
        try { await rpc('cn_comment', {p_post: p.id, p_body: v}); p.comments++; const cc = $('[data-cc]', el); cc.textContent = fmtN(p.comments) + (p.comments === 1 ? ' comment' : ' comments'); await loadComments(el, p); }
        catch (err) { toast(err.message); inp.disabled = false; } }; }
  } catch (e) { box.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}
function editPost(p, reload){
  openDialog('Edit post', `<form id="eForm"><label class="field"><span class="sr">Post</span><textarea name="b" maxlength="3000" rows="8" required></textarea></label><p class="err" id="eErr"></p></form>`, `<button class="btn ghost" data-close>Cancel</button><button class="btn gold" form="eForm">Save</button>`);
  const f = $('#eForm'); f.b.value = p.body;
  f.onsubmit = async e => { e.preventDefault(); try { await rpc('cn_edit_post', {p_id: p.id, p_body: f.b.value}); dlg.close(); toast('Post updated.'); reload && reload(); } catch (err) { $('#eErr').textContent = err.message; } };
}
function composerHTML(group){
  if (!myProfile) return '';
  return `<section class="card"><form class="composer" id="composer">${av(myProfileCard())}<div style="flex:1;min-width:0">
    <label class="sr" for="pBody">Write a post</label><textarea id="pBody" maxlength="3000" placeholder="${group ? 'Share with ' + esc(group.name) + '…' : 'Share work, a question or an opportunity…'}"></textarea>
    <div class="foot" hidden>${group ? `<span class="chip gold">${svg('groups', 'style="width:14px"')} Posting in this group</span>` : `<label class="sr" for="pAud">Who can see this</label><select id="pAud"><option value="members">All Digital Valley members</option><option value="connections">Connections only</option></select>`}
      <small id="pCount" style="margin-left:auto">0 / 3000</small><button class="btn gold small" id="pSend" disabled>Post</button></div></div></form></section>`;
}
function wireComposer(group, after){
  const f = $('#composer'); if (!f) return; const t = $('#pBody');
  t.onfocus = () => { f.classList.add('open'); $('.foot', f).hidden = false; };
  t.oninput = () => { $('#pCount').textContent = t.value.length + ' / 3000'; $('#pSend').disabled = !t.value.trim(); };
  f.onsubmit = async e => { e.preventDefault(); const b = $('#pSend'); b.disabled = true;
    try { await rpc('cn_create_post', {p_body: t.value, p_audience: group ? 'group' : $('#pAud').value, p_group: group ? group.id : null}); t.value = ''; toast('Posted.'); after && after(); }
    catch (err) { toast(err.message); b.disabled = false; } };
}
async function feedInto(el, args, reload){
  el.innerHTML = '<div class="skel"></div><div class="skel"></div>';
  const list = await rpc('cn_feed', args) || [];
  if (!list.length) { el.innerHTML = `<div class="card empty">${svg('spark')}<h3>${args.p_group ? 'No posts in this group yet' : args.p_author ? 'No posts yet' : 'Your feed starts here'}</h3><p>${args.p_group ? 'Start the conversation with a question, a piece of work or a welcome.' : args.p_author ? '' : 'Connect with people in your profession and join your community. Their posts, and yours, appear here.'}</p>${args.p_group || args.p_author ? '' : '<a class="btn gold" href="#/people">Find people</a>'}</div>`; return; }
  el.innerHTML = list.map(postHTML).join('') + (list.length >= 20 ? '<div style="text-align:center;margin:16px"><button class="btn" id="moreFeed">Show older posts</button></div>' : '');
  wirePosts(el, list, reload);
  const mb = $('#moreFeed', el); if (mb) mb.onclick = async () => {
    mb.disabled = true; const older = await rpc('cn_feed', {...args, p_before: list[list.length - 1].created_at}) || [];
    mb.parentElement.remove(); if (!older.length) return; const div = document.createElement('div'); div.innerHTML = older.map(postHTML).join(''); el.append(...div.children); wirePosts(el, older, reload); };
}
const myProfileCard = () => myProfile ? {...myProfile, name: myProfile.display_name, verified: myProfile._verified} : {name: '?'};

/* ---------- pages ---------- */
async function pageHome(){
  loading('home');
  const qs = new URLSearchParams(location.hash.split('?')[1] || ''); const scope = ['all','network','groups'].includes(qs.get('s')) ? qs.get('s') : 'all';
  try {
    const [sugg, mine, net] = await Promise.all([rpc('cn_suggestions', {p_limit: 5}), rpc('cn_groups_list', {p_mine: true, p_limit: 8}), rpc('cn_network')]);
    const mp = myProfileCard(); const prof = profByCode.get(myProfile.profession_code);
    shell('home', `<div class="grid3">
      <aside class="left stick"><section class="card me"><div class="cover"></div><div class="body"><a href="#/p/${esc(me.id)}">${av(mp, 'l')}</a><h3><a href="#/p/${esc(me.id)}" style="color:var(--ink)">${esc(mp.name)}</a> ${seal(mp)}</h3><p>${esc(myProfile.headline || (prof && prof.title) || '')}</p></div>
        <div class="stats"><a href="#/network"><b>${fmtN(net.connections.length)}</b>Connections</a><a href="#/network"><b>${fmtN(net.received.length)}</b>Requests</a></div></section>
        <section class="card"><h3>Your communities</h3>${mine.length ? `<div class="list">${mine.map(g => `<a class="row" href="#/g/${esc(g.id)}" style="padding:10px 0;color:var(--ink)"><span class="gmark" style="--h:${hueOf(g.name)};width:36px;height:36px;border-radius:10px;font-size:12px">${esc(initials(g.name))}</span><span class="grow"><h4 style="font-size:14px" class="clamp2">${esc(g.name)}</h4></span></a>`).join('')}</div>` : '<p class="muted" style="margin:0 0 12px">You haven’t joined any yet.</p>'}
          ${prof && !mine.some(g => g.profession_code === prof.code) ? `<a class="btn small gold" href="#/c/${esc(prof.code)}" style="margin-top:10px">Join your profession’s community</a>` : `<a class="btn small" href="#/groups" style="margin-top:10px">Explore groups</a>`}</section></aside>
      <div><div class="tabs" role="tablist">${[['all','Everything'],['network','My network'],['groups','My groups']].map(([k, l]) => `<a role="tab" aria-selected="${scope === k}" class="${scope === k ? 'on' : ''}" href="#/home?s=${k}">${l}</a>`).join('')}</div>
        ${composerHTML()}<div id="feed" style="margin-top:16px"></div></div>
      <aside class="right stick"><section class="card"><h3>People you may know</h3>${sugg.length ? `<div class="list">${sugg.map(p => `<div class="row"><a href="${plink(p)}">${av(p, 's')}</a><div class="grow"><h4><a href="${plink(p)}" style="color:var(--ink)">${esc(p.name)}</a>${seal(p)}</h4><p class="clamp2">${esc(p.headline || p.profession || '')}</p><small style="color:var(--gold);font-size:12px">${esc(p.why)}</small></div>${connectBtn(p, 'small')}</div>`).join('')}</div><a href="#/people" class="btn small ghost" style="margin-top:8px">See more people</a>` : '<p class="muted" style="margin:0">As more members join, people in your profession and country appear here.</p><a href="#/people" class="btn small" style="margin-top:12px">Browse members</a>'}</section>
        <section class="card trust"><h3>A network you can trust</h3><ul>
          <li>${svg('shield')}<span>Messages only between connections, so no cold messages.</span></li>
          <li>${svg('check')}<span>Gold seals mark members the Digital Valley team has verified.</span></li>
          <li>${svg('flag')}<span>Report or block anyone from their profile or posts.</span></li></ul><a href="#/safety" class="btn small ghost">How we keep Connect safe</a></section>
        <div class="beta">${esc(BETA)}</div></aside></div>`);
    wireConnect($('.right'), pageHome);
    const reload = () => feedInto($('#feed'), {p_scope: scope}, reload);
    wireComposer(null, reload); await reload();
  } catch (e) { failed('home', e); }
}

async function pagePeople(){
  loading('people');
  await loadProfessions();
  const qs = new URLSearchParams(location.hash.split('?')[1] || '');
  const st = {q: qs.get('q') || '', prof: qs.get('prof') || '', country: qs.get('country') || '', open: qs.get('open') || ''};
  shell('people', `<div class="head"><div><p class="eyebrow">Members</p><h1>Find your people</h1></div></div>
    <form class="card" id="pf" style="display:grid;grid-template-columns:2fr 2fr 1.3fr 1.3fr auto;gap:10px;align-items:end;margin-bottom:20px">
      <label class="field" style="margin:0"><span>Name, skill or headline</span><input type="search" name="q" value="${esc(st.q)}"></label>
      <label class="field" style="margin:0"><span>Profession</span><input type="text" name="profTxt" list="profList" placeholder="Any of 1,000 professions" value="${esc(st.prof && profByCode.get(st.prof) ? profByCode.get(st.prof).title : '')}"><datalist id="profList">${professions.map(p => `<option value="${esc(p.title)}">`).join('')}</datalist></label>
      <label class="field" style="margin:0"><span>Country</span><select name="country"><option value="">Anywhere</option>${countries().map(c => `<option ${c === st.country ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
      <label class="field" style="margin:0"><span>Open to</span><select name="open"><option value="">Anything</option>${Object.entries(OPEN_TO).map(([k, l]) => `<option value="${k}" ${k === st.open ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <button class="btn gold">Search</button></form><div id="res"></div>`);
  const pf = $('#pf'); if (innerWidth < 860) pf.style.gridTemplateColumns = '1fr';
  pf.onsubmit = e => { e.preventDefault(); const t = pf.profTxt.value.trim(); const pr = professions.find(p => p.title.toLowerCase() === t.toLowerCase());
    const n = new URLSearchParams(); if (pf.q.value.trim()) n.set('q', pf.q.value.trim()); if (pr) n.set('prof', pr.code); if (pf.country.value) n.set('country', pf.country.value); if (pf.open.value) n.set('open', pf.open.value);
    location.hash = '#/people?' + n; };
  try {
    const list = await rpc('cn_people', {p_q: st.q, p_profession: st.prof || null, p_country: st.country, p_open_to: st.open, p_limit: 48});
    const res = $('#res');
    res.innerHTML = list.length ? `<p class="muted" style="margin:0 0 12px">${list.length === 48 ? 'Showing the first 48 members' : fmtN(list.length) + (list.length === 1 ? ' member' : ' members')}</p><div class="people">${list.map(pcard).join('')}</div>`
      : `<div class="card empty">${svg('people')}<h3>No members match yet</h3><p>Connect is new, so many professions don’t have members yet. Invite colleagues to Digital Valley, or try a wider search.</p><a class="btn" href="#/people">Clear filters</a></div>`;
    wireConnect(res, pagePeople);
  } catch (e) { $('#res').innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}
const pcard = p => `<article class="pcard" style="--h:${Number(p.hue) || 38}"><div class="cover"></div>${`<a href="${plink(p)}" style="display:block">${av(p)}</a>`}<div class="b">
  <h4><a href="${plink(p)}">${esc(p.name)}</a>${seal(p)}</h4><p class="clamp2">${esc(p.headline || p.profession || '')}</p><p style="font-size:12px;color:var(--ink3)">${esc([p.city, p.country].filter(Boolean).join(', '))}</p>
  ${p.why ? `<p class="why">${esc(p.why)}</p>` : (p.open_to && p.open_to.length ? `<p class="why">Open to ${esc(OPEN_TO[p.open_to[0]] || '').toLowerCase()}</p>` : '<p class="why"></p>')}${connectBtn(p, 'small')}</div></article>`;

async function pageNetwork(){
  loading('network');
  try {
    const [net, sugg] = await Promise.all([rpc('cn_network'), rpc('cn_suggestions', {p_limit: 12})]);
    shell('network', `<div class="head"><div><p class="eyebrow">Your network</p><h1>People you know</h1></div><a class="btn" href="#/people">${svg('search')}Find people</a></div>
      <div class="grid2"><div>
        <section class="card"><h3>Invitations ${net.received.length ? `<small>· ${net.received.length}</small>` : ''}</h3>${net.received.length ? `<div class="list">${net.received.map(p => `<div class="row" style="align-items:flex-start"><a href="${plink(p)}">${av(p, 'l')}</a><div class="grow"><h4><a href="${plink(p)}" style="color:var(--ink)">${esc(p.name)}</a>${seal(p)}</h4><p>${esc(subline(p))}</p>${p.note ? `<p style="margin-top:8px;padding:10px 12px;border-radius:12px;background:var(--s2);color:var(--ink);white-space:pre-wrap">${esc(p.note)}</p>` : ''}<small>${ago(p.at)}</small></div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><button class="btn small ghost" data-ignore="${esc(p.connection_id)}">Ignore</button><button class="btn small gold" data-accept="${esc(p.connection_id)}">Accept</button></div></div>`).join('')}</div>` : '<p class="muted" style="margin:0">No invitations waiting.</p>'}</section>
        <section class="card"><h3>Connections <small>· ${fmtN(net.connections.length)}</small></h3>${net.connections.length ? `<div class="list">${net.connections.map(p => `<div class="row"><a href="${plink(p)}">${av(p)}</a><div class="grow"><h4><a href="${plink(p)}" style="color:var(--ink)">${esc(p.name)}</a>${seal(p)}</h4><p>${esc(subline(p))}</p></div><a class="btn small" href="#/messages/${esc(p.id)}">Message</a><div class="menu"><button aria-label="More for ${esc(p.name)}" data-cm="${esc(p.id)}">${svg('more')}</button></div></div>`).join('')}</div>` : '<p class="muted" style="margin:0">When people accept your requests, they appear here.</p>'}</section>
        ${net.sent.length ? `<section class="card"><h3>Sent <small>· ${net.sent.length}</small></h3><div class="list">${net.sent.map(p => `<div class="row"><a href="${plink(p)}">${av(p, 's')}</a><div class="grow"><h4><a href="${plink(p)}" style="color:var(--ink)">${esc(p.name)}</a></h4><p>Sent ${ago(p.at)}</p></div><button class="btn small ghost" data-withdraw="${esc(p.connection_id)}">Withdraw</button></div>`).join('')}</div></section>` : ''}
      </div><aside class="stick"><section class="card"><h3>People you may know</h3>${sugg.length ? `<div class="list">${sugg.map(p => `<div class="row"><a href="${plink(p)}">${av(p, 's')}</a><div class="grow"><h4><a href="${plink(p)}" style="color:var(--ink)">${esc(p.name)}</a>${seal(p)}</h4><p class="clamp2">${esc(p.headline || p.profession || '')}</p></div>${connectBtn(p, 'small')}</div>`).join('')}</div>` : '<p class="muted" style="margin:0">New suggestions appear as members join.</p>'}</section></aside></div>`);
    wireConnect($('#main'), pageNetwork);
    $$('[data-ignore]').forEach(b => b.onclick = async () => { try { await rpc('cn_respond', {p_id: b.dataset.ignore, p_accept: false}); toast('Invitation ignored. They aren’t told.'); refreshCounts(); pageNetwork(); } catch (e) { toast(e.message); } });
    $$('[data-cm]').forEach(b => b.onclick = e => { const p = net.connections.find(x => x.id === b.dataset.cm);
      menu(e.currentTarget, [['Remove connection', 'x', async () => { if (await confirmBox('Remove ' + p.name + '?', 'You’ll stop being connected and can no longer message each other. They aren’t told.', 'Remove', true)) { await rpc('cn_disconnect', {p_id: p.connection_id}); toast('Connection removed.'); pageNetwork(); } }], ['Report', 'flag', () => report('person', p.id, p.name)], ['Block', 'block', () => block(p), true]]); });
  } catch (e) { failed('network', e); }
}

async function pageProfile(id){
  loading('me');
  try {
    await loadProfessions();
    const p = await rpc('cn_profile', {p_id: id});
    if (!p) return shell(id === me.id ? 'me' : '', `<div class="card empty">${svg('lock')}<h3>This profile isn’t available</h3><p>The member may have made their profile visible to connections only, or the profile no longer exists.</p><a class="btn" href="#/people">Find people</a></div>`);
    const self = p.connection === 'self';
    const opento = (p.open_to || []).map(k => `<span class="chip gold">${esc(OPEN_TO[k] || k)}</span>`).join('');
    shell(self ? 'me' : '', `<div class="grid2"><div>
      <section class="card hero" style="--h:${Number(p.hue) || 38}"><div class="cover"><svg viewBox="0 0 800 190" preserveAspectRatio="none" aria-hidden="true">${constellation(hueOf(p.id), 800, 190)}</svg></div>
        <div class="top">${av(p, 'xl')}<div class="acts">${self ? '<a class="btn" href="#/me/edit">Edit profile</a><a class="btn ghost" href="#/settings">Privacy</a>' : connectBtn(p)}
          ${!self && p.connection !== 'connected' && p.connection !== 'sent' && p.connection !== 'received' && !p.can_request ? '<small>Not taking requests</small>' : ''}
          ${!self ? `<div class="menu"><button aria-label="More options" data-prof-menu>${svg('more')}</button></div>` : ''}</div></div>
        <div class="info"><h1>${esc(p.name)} ${seal(p)} ${p.pronouns ? `<small style="font:400 15px var(--sans)">(${esc(p.pronouns)})</small>` : ''}</h1>
          <p class="headline">${esc(p.headline || '')}</p>
          <div class="where">${p.profession ? `<a href="#/c/${esc(p.profession_code)}">${esc(p.profession)}</a>` : ''}${p.city || p.country ? `<span>${svg('pin', 'style="width:14px;vertical-align:-2px"')} ${esc([p.city, p.country].filter(Boolean).join(', '))}</span>` : ''}<span>${fmtN(p.connections)} connections${!self && p.mutual ? ` · ${fmtN(p.mutual)} mutual` : ''}</span></div>
          ${opento ? `<div class="chips">${opento}</div>` : ''}</div></section>
      ${p.about ? `<section class="card"><h2 class="sect">About</h2><p class="prose">${linkify(p.about)}</p></section>` : (self ? `<section class="card empty" style="padding:28px"><h3>Tell people what you do</h3><p>A few lines about your work and what you’re looking for help people decide to connect.</p><a class="btn gold" href="#/me/edit">Add an about section</a></section>` : '')}
      ${(p.skills || []).length ? `<section class="card"><h2 class="sect">Skills</h2><div class="chips">${p.skills.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div></section>` : ''}
      <h2 class="sect" style="margin:26px 0 14px">Posts</h2><div id="pfeed"></div></div>
      <aside class="stick"><section class="card trust"><h3>Trust</h3><ul>
        ${p.verified ? `<li>${svg('check')}<span><b style="color:var(--gold2)">${esc(VERIFY[p.verified])}</b>, checked by the Digital Valley team</span></li>` : `<li>${svg('shield')}<span>Not yet verified by the Digital Valley team</span></li>`}
        <li>${svg('mail')}<span>${p.email_confirmed ? 'Email address confirmed' : 'Email address not confirmed'}</span></li>
        <li>${svg('spark')}<span>Joined ${new Date(p.joined).toLocaleDateString(undefined, {month: 'long', year: 'numeric'})}</span></li></ul></section>
        ${(p.languages || []).length ? `<section class="card"><h3>Languages</h3><div class="chips">${p.languages.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div></section>` : ''}
        ${p.website ? `<section class="card"><h3>Website</h3><a href="${esc(p.website)}" target="_blank" rel="noopener noreferrer nofollow ugc" style="overflow-wrap:anywhere">${esc(p.website.replace(/^https:\/\//, ''))}</a></section>` : ''}
        ${(p.groups || []).length ? `<section class="card"><h3>Groups</h3><div class="list">${p.groups.map(g => `<a class="row" href="#/g/${esc(g.id)}" style="padding:9px 0;color:var(--ink)"><span class="gmark" style="--h:${hueOf(g.name)};width:32px;height:32px;border-radius:9px;font-size:11px">${esc(initials(g.name))}</span><span class="grow" style="font-size:14px">${esc(g.name)}</span></a>`).join('')}</div></section>` : ''}
      </aside></div>`);
    wireConnect($('.hero'), () => pageProfile(id));
    const pm = $('[data-prof-menu]'); if (pm) pm.onclick = e => { const items = [];
      if (p.connection === 'connected') items.push(['Remove connection', 'x', async () => { if (await confirmBox('Remove ' + p.name + '?', 'You’ll stop being connected. They aren’t told.', 'Remove', true)) { await rpc('cn_disconnect', {p_id: p.connection_id}); pageProfile(id); } }]);
      items.push(['Report ' + p.name, 'flag', () => report('person', p.id, p.name)]);
      items.push(['Block ' + p.name, 'block', () => block(p), true]);
      menu(e.currentTarget, items); };
    const reload = () => feedInto($('#pfeed'), {p_author: id}, reload); await reload();
  } catch (e) { failed('me', e); }
}
function constellation(seed, w, h){
  let s = seed || 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pts = Array.from({length: 26}, () => [r() * w, r() * h]);
  let lines = '';
  pts.forEach((a, i) => { const b = pts[(i * 7 + 3) % pts.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < w / 3) lines += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`; });
  return `<g stroke="#ead4a0" stroke-width=".6" opacity=".55">${lines}</g><g fill="#ead4a0">${pts.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(i % 4 ? 1.1 : 2.2)}"/>`).join('')}</g>`;
}

/* ---------- profile editor (also the first-time welcome) ---------- */
async function pageEdit(welcome){
  loading('me'); await loadProfessions();
  const cur = myProfile || {display_name: (me.user_metadata && me.user_metadata.name) || '', headline: '', profession_code: '', country: '', city: '', about: '', skills: [], languages: [], open_to: [], pronouns: '', website: '', hue: hueOf(me.id), visibility: 'members', allow_requests: 'everyone', messages_from: 'connections'};
  if (!cur.display_name) { try { const {data} = await db.from('dv_profiles').select('name').eq('id', me.id).maybeSingle(); if (data && data.name) cur.display_name = data.name; } catch {} }
  let prof = profByCode.get(cur.profession_code) || null, skills = [...cur.skills], langs = [...cur.languages], open = new Set(cur.open_to), hue = cur.hue;
  shell('me', `<div style="max-width:760px;margin:auto">${welcome ? `<div class="head"><div><p class="eyebrow">Welcome to Connect</p><h1>Create your profile</h1><p class="muted" style="margin:8px 0 0">This is how other Digital Valley members will find and recognise you. You can change any of it later.</p></div></div>` : '<div class="head"><div><p class="eyebrow">Your profile</p><h1>Edit profile</h1></div></div>'}
    <form class="card" id="ed" novalidate>
      <div style="display:flex;gap:18px;align-items:center;margin-bottom:20px;flex-wrap:wrap"><span id="avPrev"></span><div><span style="font-size:13px;color:var(--ink2)">Colour of your monogram</span><div class="hues" id="hues" style="margin-top:8px">${[8,28,38,52,96,150,172,196,220,262,292,330].map(h => `<button type="button" style="--h:${h}" data-h="${h}" aria-label="Colour ${h}" aria-pressed="${h === hue}"></button>`).join('')}</div></div></div>
      <div style="display:grid;grid-template-columns:2fr 1fr;gap:0 14px" class="two">
        <label class="field"><span>Name</span><input type="text" name="name" maxlength="60" required value="${esc(cur.display_name)}" autocomplete="name"></label>
        <label class="field"><span>Pronouns <em>(optional)</em></span><input type="text" name="pronouns" maxlength="30" value="${esc(cur.pronouns)}" placeholder="e.g. she/her, they/them"></label></div>
      <label class="field"><span>Headline</span><input type="text" name="headline" maxlength="120" value="${esc(cur.headline)}" placeholder="e.g. Tax accountant helping small firms go paperless"></label>
      <div class="field"><span>Profession <em>(one of the 1,000 professions in Digital Valley)</em></span>
        <div id="profNow" style="margin-bottom:8px"></div><input type="search" id="profQ" placeholder="Type to search, e.g. accounting, dentist, software" autocomplete="off"><div class="picker" id="profPick" hidden></div></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:0 14px" class="two">
        <label class="field"><span>Country</span><select name="country"><option value="">Choose…</option>${countries().map(c => `<option ${c === cur.country ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
        <label class="field"><span>City <em>(optional)</em></span><input type="text" name="city" maxlength="60" value="${esc(cur.city)}"></label></div>
      <label class="field"><span>About <em>(optional)</em></span><textarea name="about" maxlength="2000" rows="5" placeholder="What you work on, what you’re good at, and what you’re looking for.">${esc(cur.about)}</textarea></label>
      <div class="field"><span>Open to</span><div class="chips" id="openTo">${Object.entries(OPEN_TO).map(([k, l]) => `<button type="button" class="chip" data-o="${k}" aria-pressed="${open.has(k)}">${l}</button>`).join('')}</div></div>
      <div class="field"><span>Skills <em>(up to 20, press Enter after each)</em></span><div class="chips" id="skillChips" style="margin-bottom:8px"></div><input type="text" id="skillIn" maxlength="40" placeholder="e.g. Financial modelling"></div>
      <div class="field"><span>Languages you speak</span><div class="chips" id="langChips" style="margin-bottom:8px"></div><select id="langIn"><option value="">Add a language…</option>${LANGS.map(l => `<option>${l}</option>`).join('')}</select></div>
      <label class="field"><span>Website <em>(optional, starting with https://)</em></span><input type="url" name="website" maxlength="200" value="${esc(cur.website)}" placeholder="https://"></label>
      ${welcome ? `<fieldset style="border:1px solid var(--line2);border-radius:14px;padding:16px;margin:8px 0 18px"><legend class="eyebrow" style="padding:0 6px">Privacy</legend>
        <label class="radio"><input type="radio" name="vis" value="members" checked><span><b>All signed-in members can see my profile</b><small>Recommended, so people in your profession can find you</small></span></label>
        <label class="radio"><input type="radio" name="vis" value="connections"><span><b>Only my connections can see my profile</b><small>Others can’t find you in search</small></span></label>
        <p class="muted" style="margin:6px 0 0;font-size:13px">Your email address is never shown. You can change this any time in Privacy settings.</p></fieldset>` : ''}
      <p class="err" id="edErr"></p>
      <div style="display:flex;gap:10px;justify-content:flex-end">${welcome ? '' : '<a class="btn ghost" href="#/p/' + esc(me.id) + '">Cancel</a>'}<button class="btn gold">${welcome ? 'Create my profile' : 'Save profile'}</button></div></form>
      <div class="beta" style="margin-top:16px">${esc(BETA)}</div></div>`);
  if (innerWidth < 600) $$('.two').forEach(d => d.style.gridTemplateColumns = '1fr');
  const f = $('#ed');
  const drawAv = () => { $('#avPrev').innerHTML = av({name: f.name.value || '?', hue}, 'l'); };
  f.name.oninput = drawAv; drawAv();
  $('#hues').onclick = e => { const b = e.target.closest('[data-h]'); if (!b) return; hue = +b.dataset.h; $$('#hues button').forEach(x => x.setAttribute('aria-pressed', x === b)); drawAv(); };
  const drawProf = () => { $('#profNow').innerHTML = prof ? `<span class="chip on">${esc(prof.title)} <small>· ${esc(prof.sector)}</small></span>` : '<span class="muted">Not chosen yet</span>'; };
  drawProf();
  const pq = $('#profQ'), pick = $('#profPick');
  pq.oninput = () => { const q = pq.value.trim().toLowerCase(); if (q.length < 2) { pick.hidden = true; return; }
    const words = q.split(/\s+/); const hits = professions.filter(p => words.every(w => (p.title + ' ' + p.sector).toLowerCase().includes(w))).slice(0, 30);
    pick.hidden = false; pick.innerHTML = hits.length ? hits.map(p => `<button type="button" data-c="${esc(p.code)}">${esc(p.title)}<small>${esc(p.sector)}</small></button>`).join('') : '<p class="muted" style="padding:10px 14px;margin:0">No match. Try a broader word.</p>'; };
  pick.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; prof = profByCode.get(b.dataset.c); pick.hidden = true; pq.value = ''; drawProf(); };
  $('#openTo').onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; const k = b.dataset.o; open.has(k) ? open.delete(k) : open.add(k); b.setAttribute('aria-pressed', open.has(k)); };
  const drawChips = (el, arr) => { el.innerHTML = arr.map((s, i) => `<span class="chip on">${esc(s)}<button type="button" data-rm="${i}" aria-label="Remove ${esc(s)}" style="border:0;background:none;color:inherit;padding:0 0 0 4px">×</button></span>`).join('');
    el.onclick = e => { const b = e.target.closest('[data-rm]'); if (!b) return; arr.splice(+b.dataset.rm, 1); drawChips(el, arr); }; };
  drawChips($('#skillChips'), skills); drawChips($('#langChips'), langs);
  $('#skillIn').onkeydown = e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); const v = e.target.value.trim().replace(/,$/, ''); if (v && skills.length < 20 && !skills.some(s => s.toLowerCase() === v.toLowerCase())) { skills.push(v.slice(0, 40)); drawChips($('#skillChips'), skills); } e.target.value = ''; } };
  $('#langIn').onchange = e => { const v = e.target.value; if (v && !langs.includes(v) && langs.length < 12) { langs.push(v); drawChips($('#langChips'), langs); } e.target.value = ''; };
  f.onsubmit = async e => {
    e.preventDefault(); const err = $('#edErr'); err.textContent = '';
    const si = $('#skillIn').value.trim(); if (si && skills.length < 20) { skills.push(si.slice(0, 40)); $('#skillIn').value = ''; }
    const name = f.name.value.trim(), web = f.website.value.trim();
    if (name.length < 2) return err.textContent = 'Please enter your name.';
    if (!prof) return err.textContent = 'Please choose your profession, so people in your field can find you.';
    if (web && !/^https:\/\/[^\s<>"]{3,200}$/.test(web)) return err.textContent = 'The website needs to start with https://';
    const row = {id: me.id, display_name: name, pronouns: f.pronouns.value.trim(), headline: f.headline.value.trim(), profession_code: prof.code, country: f.country.value, city: f.city.value.trim(),
      about: f.about.value.trim(), skills, languages: langs, open_to: [...open], website: web, hue};
    if (welcome) row.visibility = (f.vis && f.vis.value) || 'members';
    const btn = $('button.gold', f); btn.disabled = true;
    const {error} = myProfile ? await db.from('cn_profiles').update(row).eq('id', me.id) : await db.from('cn_profiles').insert(row);
    btn.disabled = false;
    if (error) return err.textContent = 'Your profile wasn’t saved. Please check the fields and try again.';
    await loadMe();
    if (welcome) { try { await rpc('cn_community', {p_code: prof.code}); } catch {} toast('Welcome to Connect.'); location.hash = '#/c/' + prof.code; }
    else { toast('Profile saved.'); location.hash = '#/p/' + me.id; }
  };
}

/* ---------- messages ---------- */
async function pageMessages(withId){
  clearInterval(threadTimer);
  loading('messages');
  try {
    const inbox = await rpc('cn_inbox') || [];
    let other = withId ? (inbox.find(c => c.person.id === withId) || {person: await rpc('cn_profile', {p_id: withId})}).person : null;
    if (withId && !other) { toast('That conversation isn’t available.'); location.hash = '#/messages'; return; }
    shell('messages', `<section class="card msgs ${other ? 'has' : ''}"><div class="inbox"><h2>Messages</h2>
      ${inbox.length ? inbox.map(c => `<a class="convo ${c.unread ? 'unread' : ''} ${other && c.person.id === other.id ? 'on' : ''}" href="#/messages/${esc(c.person.id)}">${av(c.person)}<div class="grow"><h4><span>${esc(c.person.name)}</span><small>${ago(c.at)}</small></h4><p>${c.from_me ? 'You: ' : ''}${esc(c.last)}</p></div>${c.unread ? '<span class="dot" aria-label="Unread"></span>' : ''}</a>`).join('')
        : `<div class="empty" style="padding:30px 20px">${svg('chat')}<h3>No messages yet</h3><p>You can message people once you’re connected. It keeps Connect free of cold messages.</p><a class="btn small" href="#/network">Your connections</a></div>`}</div>
      <div class="thread">${other ? `<div class="th"><a href="#/messages" class="x" aria-label="Back to messages" style="${innerWidth < 860 ? '' : 'display:none'}">${svg('back')}</a><a href="${plink(other)}">${av(other, 's')}</a><div style="flex:1;min-width:0"><h3><a href="${plink(other)}" style="color:var(--ink)">${esc(other.name)}</a>${seal(other)}</h3><p>${esc(other.headline || other.profession || '')}</p></div><div class="menu"><button aria-label="Conversation options" data-tmenu>${svg('more')}</button></div></div>
        <div class="scroll" id="tScroll"><p class="muted">Loading…</p></div>
        ${other.connection === 'connected' ? `<p class="safe">${svg('shield')}Never share passwords, codes or card details in messages.</p><form class="compose" id="tForm"><label class="sr" for="tBody">Write a message</label><textarea id="tBody" rows="1" maxlength="2000" placeholder="Write a message…"></textarea><button class="btn gold" aria-label="Send">${svg('send')}</button></form>`
          : `<p class="safe" style="padding-bottom:16px">${svg('lock')}You can message ${esc(other.name)} once you’re connected.</p>`}`
        : `<div class="empty" style="margin:auto">${svg('chat')}<h3>Choose a conversation</h3><p>Or start one from a connection’s profile.</p></div>`}</div></section>`);
    if (!other) return;
    $('[data-tmenu]').onclick = e => menu(e.currentTarget, [['View profile', 'me', () => location.hash = plink(other)], ['Report conversation', 'flag', () => report('person', other.id, other.name)], ['Block ' + other.name, 'block', () => block(other), true]]);
    let last = '';
    const draw = async () => {
      const msgs = await rpc('cn_thread', {p_with: other.id}) || [];
      const sig = msgs.length + ':' + (msgs.length ? msgs[msgs.length - 1].id + msgs[msgs.length - 1].read : ''); if (sig === last) return; last = sig;
      const sc = $('#tScroll'); if (!sc) return; const atBottom = sc.scrollHeight - sc.scrollTop - sc.clientHeight < 80;
      let day = '';
      sc.innerHTML = msgs.length ? msgs.map((m, i) => { const d = new Date(m.at).toDateString(); const sep = d !== day ? `<p class="day">${new Date(m.at).toLocaleDateString(undefined, {weekday: 'short', day: 'numeric', month: 'short'})}</p>` : ''; day = d;
          return sep + `<div class="bub ${m.mine ? 'me' : ''}" data-m="${esc(m.id)}">${linkify(m.body)}<small>${new Date(m.at).toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'})}${m.mine && i === msgs.length - 1 && m.read ? ' · Seen' : ''}</small></div>`; }).join('')
        : `<div class="empty" style="margin:auto">${av(other, 'l')}<h3>Say hello to ${esc(other.name.split(' ')[0])}</h3><p>A short introduction about what you’d like to talk about works well.</p></div>`;
      $$('.bub:not(.me)', sc).forEach(b => b.oncontextmenu = e => { e.preventDefault(); report('message', b.dataset.m, 'this message'); });
      if (atBottom || sig.startsWith(msgs.length + ':')) sc.scrollTop = sc.scrollHeight;
      refreshCounts();
    };
    await draw(); $('#tScroll').scrollTop = 1e9;
    threadTimer = setInterval(() => { if (!document.hidden && location.hash.startsWith('#/messages/')) draw().catch(() => {}); }, 6000);
    const tf = $('#tForm'); if (tf) { const t = $('#tBody');
      t.oninput = () => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 160) + 'px'; };
      t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); tf.requestSubmit(); } };
      tf.onsubmit = async e => { e.preventDefault(); const v = t.value.trim(); if (!v) return; t.value = ''; t.style.height = '';
        try { await rpc('cn_send', {p_to: other.id, p_body: v}); last = ''; await draw(); $('#tScroll').scrollTop = 1e9; } catch (err) { t.value = v; toast(err.message); } };
      if (innerWidth > 860) t.focus(); }
  } catch (e) { failed('messages', e); }
}

/* ---------- groups and communities ---------- */
const gmark = (g, l = '') => `<span class="gmark ${l}" style="--h:${hueOf(g.name)}">${esc(initials(g.name))}</span>`;
const gcard = g => `<a class="gcard" href="#/g/${esc(g.id)}" style="color:var(--ink);text-decoration:none">${gmark(g)}<div style="min-width:0"><h4 class="clamp2">${esc(g.name)}</h4><p>${g.kind === 'profession' ? 'Profession community' : (g.privacy === 'request' ? 'Members approve new joiners' : 'Open group')} · ${fmtN(g.members)} ${g.members === 1 ? 'member' : 'members'}${g.my_role ? ` · <span style="color:var(--gold)">${g.my_role === 'pending' ? 'Requested' : 'Joined'}</span>` : ''}</p></div></a>`;
async function pageGroups(){
  loading('groups'); await loadProfessions();
  const qs = new URLSearchParams(location.hash.split('?')[1] || ''); const sector = qs.get('sector') || ''; const q = qs.get('q') || '';
  try {
    const [mine, groups] = await Promise.all([rpc('cn_groups_list', {p_mine: true, p_limit: 30}), rpc('cn_groups_list', {p_q: q, p_limit: 30})]);
    const member = groups.filter(g => g.kind === 'member');
    const secs = SECTORS(); const inSector = sector ? professions.filter(p => p.sector === sector) : [];
    const my = myProfile && profByCode.get(myProfile.profession_code);
    shell('groups', `<div class="head"><div><p class="eyebrow">Communities and groups</p><h1>Where people gather</h1></div><button class="btn gold" id="newG">${svg('plus')}Start a group</button></div>
      ${my ? `<section class="card" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-bottom:18px;background:radial-gradient(500px 200px at 100% 0,rgba(200,169,106,.12),transparent 70%),var(--s1)">${gmark({name: my.title}, 'l')}<div style="flex:1;min-width:220px"><p class="eyebrow">Your profession</p><h3 style="margin:6px 0 2px">${esc(my.title)}</h3><p class="muted" style="margin:0">${esc(my.sector)}</p></div><a class="btn gold" href="#/c/${esc(my.code)}">Open community</a></section>` : ''}
      ${mine.length ? `<h2 class="sect">Your groups</h2><div class="glist" style="margin-bottom:28px">${mine.map(gcard).join('')}</div>` : ''}
      <h2 class="sect">Groups started by members</h2>
      <form id="gq" style="display:flex;gap:10px;margin-bottom:14px;max-width:520px"><label class="sr" for="gqIn">Search groups</label><input id="gqIn" type="search" placeholder="Search groups" value="${esc(q)}"><button class="btn">Search</button></form>
      ${member.length ? `<div class="glist" style="margin-bottom:30px">${member.map(gcard).join('')}</div>` : `<div class="card empty" style="margin-bottom:30px;padding:28px"><h3>${q ? 'No groups match' : 'No member groups yet'}</h3><p>Start one for a project, a city, an interest or a cohort.</p></div>`}
      <h2 class="sect">Profession communities <small style="font:400 14px var(--sans)">· ${fmtN(professions.length)} professions in ${secs.length} sectors</small></h2>
      <div class="sectors" style="margin-bottom:18px">${secs.map(s => `<a class="sector ${s === sector ? 'on' : ''}" href="#/groups?sector=${encodeURIComponent(s)}" style="text-decoration:none"><b>${esc(s)}</b><small>${professions.filter(p => p.sector === s).length} professions</small></a>`).join('')}</div>
      ${sector ? `<section class="card" id="secList"><h3>${esc(sector)}</h3><div class="list">${inSector.map(p => `<div class="prof"><a href="#/c/${esc(p.code)}">${esc(p.title)}</a><small>${groups.find(g => g.profession_code === p.code) ? fmtN(groups.find(g => g.profession_code === p.code).members) + ' members' : 'Open'}</small></div>`).join('')}</div></section>` : ''}`);
    $('#gq').onsubmit = e => { e.preventDefault(); location.hash = '#/groups?q=' + encodeURIComponent($('#gqIn').value.trim()); };
    $('#newG').onclick = newGroup;
    if (sector) $('#secList').scrollIntoView({behavior: 'smooth', block: 'start'});
  } catch (e) { failed('groups', e); }
}
function newGroup(){
  if (!myProfile) return location.hash = '#/welcome';
  openDialog('Start a group', `<form id="ng"><label class="field"><span>Name</span><input type="text" name="n" minlength="3" maxlength="80" required placeholder="e.g. Women in structural engineering"></label>
    <label class="field"><span>What it’s for</span><textarea name="a" maxlength="1000" rows="4" placeholder="Who it’s for, what you’ll share, and any house rules."></textarea></label>
    <label class="radio"><input type="radio" name="p" value="open" checked><span><b>Open</b><small>Any member can join and read posts</small></span></label>
    <label class="radio"><input type="radio" name="p" value="request"><span><b>Approval needed</b><small>You approve who joins. Only members read posts</small></span></label><p class="err" id="ngErr"></p></form>`,
    `<button class="btn ghost" data-close>Cancel</button><button class="btn gold" form="ng">Create group</button>`);
  $('#ng').onsubmit = async e => { e.preventDefault(); const f = e.target;
    try { const id = await rpc('cn_create_group', {p_name: f.n.value, p_about: f.a.value, p_privacy: f.p.value}); dlg.close(); toast('Your group is ready.'); location.hash = '#/g/' + id; }
    catch (err) { $('#ngErr').textContent = err.message; } };
}
async function pageCommunity(code){
  loading('groups');
  try { const g = await rpc('cn_community', {p_code: code}); if (!g || !g.id) throw new Error('That profession isn’t in Digital Valley’s list.'); history.replaceState(null, '', '#/g/' + g.id); pageGroup(g.id); }
  catch (e) { failed('groups', e); }
}
async function pageGroup(id){
  loading('groups');
  try {
    const g = await rpc('cn_group', {p_id: id}); if (!g) throw new Error('This group no longer exists.');
    const inG = g.my_role && g.my_role !== 'pending', mod = ['owner', 'moderator'].includes(g.my_role), canRead = inG || g.privacy === 'open';
    shell('groups', `<div class="grid2"><div>
      <section class="card hero" style="--h:${hueOf(g.name)}"><div class="cover" style="height:150px"><svg viewBox="0 0 800 150" preserveAspectRatio="none" aria-hidden="true">${constellation(hueOf(g.id), 800, 150)}</svg></div>
        <div class="top" style="margin-top:-46px">${gmark(g, 'l')}<div class="acts">${!g.my_role ? `<button class="btn gold" id="joinG">${g.privacy === 'request' ? 'Ask to join' : 'Join'}</button>` : g.my_role === 'pending' ? '<button class="btn" disabled>Request sent</button>' : `<span class="chip gold">${svg('check', 'style="width:14px"')} ${g.my_role === 'member' ? 'Member' : g.my_role === 'owner' ? 'Owner' : 'Moderator'}</span>`}
          <div class="menu"><button aria-label="Group options" data-gmenu>${svg('more')}</button></div></div></div>
        <div class="info"><p class="eyebrow">${g.kind === 'profession' ? 'Profession community · ' + esc(g.sector || '') : g.privacy === 'request' ? 'Group · approval needed' : 'Open group'}</p><h1 style="margin-top:8px">${esc(g.name)}</h1>
          <p class="prose" style="margin-top:8px">${linkify(g.about)}</p><div class="where" style="margin-top:10px"><span>${fmtN(g.members)} ${g.members === 1 ? 'member' : 'members'}</span><span>${fmtN(g.posts)} posts</span></div></div></section>
      ${inG ? composerHTML(g) : ''}<div id="gfeed" style="margin-top:16px">${canRead ? '' : `<div class="card empty">${svg('lock')}<h3>Posts are for members</h3><p>Ask to join, and a moderator will review your request.</p></div>`}</div></div>
      <aside class="stick">${mod && g.pending.length ? `<section class="card"><h3>Asking to join · ${g.pending.length}</h3><div class="list">${g.pending.map(p => `<div class="row"><a href="${plink(p)}">${av(p, 's')}</a><div class="grow"><h4><a href="${plink(p)}" style="color:var(--ink)">${esc(p.name)}</a>${seal(p)}</h4><p>${esc(p.headline || p.profession || '')}</p></div><button class="btn small ghost" data-mod="decline" data-u="${esc(p.id)}">Decline</button><button class="btn small gold" data-mod="approve" data-u="${esc(p.id)}">Approve</button></div>`).join('')}</div></section>` : ''}
        <section class="card"><h3>Members</h3>${g.people.length ? `<div class="list">${g.people.slice(0, 12).map(p => `<div class="row"><a href="${plink(p)}">${av(p, 's')}</a><div class="grow"><h4><a href="${plink(p)}" style="color:var(--ink)">${esc(p.name)}</a>${seal(p)}${p.role !== 'member' ? `<small class="tag gold">${p.role === 'owner' ? 'Owner' : 'Moderator'}</small>` : ''}</h4><p class="clamp2">${esc(p.headline || p.profession || '')}</p></div>${mod && p.connection !== 'self' ? `<div class="menu"><button aria-label="Manage ${esc(p.name)}" data-mm="${esc(p.id)}">${svg('more')}</button></div>` : ''}</div>`).join('')}</div>` : `<p class="muted" style="margin:0">${canRead ? 'Be the first to join.' : 'Members are visible once you join.'}</p>`}</section>
        <section class="card trust"><h3>House rules</h3><ul><li>${svg('check')}<span>Be kind and specific. Share work, questions and opportunities.</span></li><li>${svg('shield')}<span>No selling, spam or requests for money or personal details.</span></li><li>${svg('flag')}<span>Report anything that breaks these rules. ${g.kind === 'profession' ? 'The Digital Valley team moderates profession communities.' : 'Owners and moderators look after this group.'}</span></li></ul></section>
        <div class="beta">${esc(BETA)}</div></aside></div>`);
    const jb = $('#joinG'); if (jb) jb.onclick = async () => { if (!myProfile) return location.hash = '#/welcome'; jb.disabled = true; try { const r = await rpc('cn_join', {p_group: g.id}); toast(r === 'pending' ? 'Request sent. A moderator will review it.' : 'You joined ' + g.name + '.'); pageGroup(id); } catch (e) { toast(e.message); jb.disabled = false; } };
    $('[data-gmenu]').onclick = e => { const items = [];
      if (inG) items.push(['Leave group', 'x', async () => { if (await confirmBox('Leave ' + g.name + '?', 'You can join again later.', 'Leave')) { try { await rpc('cn_leave', {p_group: g.id}); toast('You left the group.'); pageGroup(id); } catch (err) { toast(err.message); } } }]);
      items.push(['Report group', 'flag', () => report('group', g.id, g.name)]);
      menu(e.currentTarget, items); };
    $$('[data-mod]').forEach(b => b.onclick = async () => { try { await rpc('cn_moderate_member', {p_group: g.id, p_user: b.dataset.u, p_action: b.dataset.mod}); pageGroup(id); } catch (e) { toast(e.message); } });
    $$('[data-mm]').forEach(b => b.onclick = e => { const p = g.people.find(x => x.id === b.dataset.mm); const items = [];
      if (g.my_role === 'owner') { if (p.role === 'member') items.push(['Make moderator', 'shield', () => rpc('cn_moderate_member', {p_group: g.id, p_user: p.id, p_action: 'moderator'}).then(() => pageGroup(id), x => toast(x.message))]);
        else if (p.role === 'moderator') items.push(['Make member', 'me', () => rpc('cn_moderate_member', {p_group: g.id, p_user: p.id, p_action: 'member'}).then(() => pageGroup(id), x => toast(x.message))]);
        if (p.role !== 'owner') items.push(['Make owner', 'check', () => rpc('cn_moderate_member', {p_group: g.id, p_user: p.id, p_action: 'owner'}).then(() => pageGroup(id), x => toast(x.message))]); }
      items.push(['Remove from group', 'x', async () => { if (await confirmBox('Remove ' + p.name + '?', 'They can ask to join again later.', 'Remove', true)) rpc('cn_moderate_member', {p_group: g.id, p_user: p.id, p_action: 'remove'}).then(() => pageGroup(id), x => toast(x.message)); }, true]);
      menu(e.currentTarget, items); });
    if (canRead) { const reload = () => feedInto($('#gfeed'), {p_group: g.id}, reload); wireComposer(g, reload); await reload(); }
  } catch (e) { failed('groups', e); }
}

/* ---------- settings and safety ---------- */
async function pageSettings(){
  loading('me');
  const {data: blocks} = await db.from('cn_blocks').select('blocked, created_at').eq('blocker', me.id);
  let blocked = [];
  if (blocks && blocks.length) { const {data} = await db.from('cn_profiles').select('id, display_name, hue').in('id', blocks.map(b => b.blocked)); blocked = blocks.map(b => ({id: b.blocked, name: ((data || []).find(x => x.id === b.blocked) || {}).display_name || 'Member', hue: ((data || []).find(x => x.id === b.blocked) || {}).hue})); }
  const p = myProfile;
  const opt = (name, val, cur, title, sub) => `<label class="radio"><input type="radio" name="${name}" value="${val}" ${val === cur ? 'checked' : ''}><span><b>${title}</b><small>${sub}</small></span></label>`;
  shell('me', `<div style="max-width:760px;margin:auto"><div class="head"><div><p class="eyebrow">Settings</p><h1>Privacy and safety</h1></div></div>
    <form class="card" id="set"><h3>Who can see your profile</h3>${opt('vis','members',p.visibility,'All signed-in Digital Valley members','People can find you in search and in communities')}${opt('vis','connections',p.visibility,'Only your connections','You won’t appear in search or suggestions')}
      <h3 style="margin-top:22px">Who can send you connection requests</h3>${opt('req','everyone',p.allow_requests,'Any member','')}${opt('req','profession',p.allow_requests,'Only members in my profession','')}${opt('req','nobody',p.allow_requests,'Nobody for now','You can still send requests yourself')}
      <h3 style="margin-top:22px">Messages</h3>${opt('msg','connections',p.messages_from,'My connections can message me','Only people you’ve accepted can write to you')}${opt('msg','nobody',p.messages_from,'Turn messages off','Nobody can send you new messages')}
      <p class="muted" style="font-size:13px">Your email address is never shown to other members.</p><div style="text-align:right"><button class="btn gold">Save settings</button></div></form>
    <section class="card"><h3>Blocked members</h3>${blocked.length ? `<div class="list">${blocked.map(b => `<div class="row">${av(b, 's')}<div class="grow"><h4>${esc(b.name)}</h4></div><button class="btn small" data-unblock="${esc(b.id)}">Unblock</button></div>`).join('')}</div>` : '<p class="muted" style="margin:0">You haven’t blocked anyone.</p>'}</section>
    <section class="card"><h3>Account</h3><p class="muted" style="margin:0 0 14px">Connect uses your Digital Valley account, the same one you use for Digital Bricks Studio and the Science Lab.</p><button class="btn" id="out">Sign out</button></section></div>`);
  $('#set').onsubmit = async e => { e.preventDefault(); const f = e.target;
    const {error} = await db.from('cn_profiles').update({visibility: f.vis.value, allow_requests: f.req.value, messages_from: f.msg.value}).eq('id', me.id);
    if (error) return toast('Settings weren’t saved. Please try again.'); await loadMe(); toast('Settings saved.'); };
  $$('[data-unblock]').forEach(b => b.onclick = async () => { await db.from('cn_blocks').delete().eq('blocker', me.id).eq('blocked', b.dataset.unblock); toast('Unblocked.'); pageSettings(); });
  $('#out').onclick = async () => { await db.auth.signOut({scope: 'local'}); location.hash = ''; location.reload(); };
}
function pageSafety(){
  shell('', `<div style="max-width:780px;margin:auto"><div class="head"><div><p class="eyebrow">Trust and safety</p><h1>How we keep Connect safe</h1></div></div>
    <section class="card trust"><ul>
      <li>${svg('shield')}<span><b style="color:var(--ink)">No cold messages.</b> You can only message people who accepted your connection request, and anyone can turn messages off.</span></li>
      <li>${svg('check')}<span><b style="color:var(--ink)">Verified members.</b> A gold seal means the Digital Valley team checked who the member is. Every profile also shows whether its email address is confirmed and when the member joined.</span></li>
      <li>${svg('lock')}<span><b style="color:var(--ink)">Your privacy, your choice.</b> Choose who sees your profile, who can send you requests and who can message you. Email addresses are never shown.</span></li>
      <li>${svg('flag')}<span><b style="color:var(--ink)">Report anything.</b> Every profile, post, comment, message and group can be reported. Reports go to the Digital Valley team, and the person isn’t told who reported them.</span></li>
      <li>${svg('block')}<span><b style="color:var(--ink)">Block anyone.</b> Blocking removes your connection, hides your profile and posts from each other and stops requests and messages. They aren’t told.</span></li>
      <li>${svg('spark')}<span><b style="color:var(--ink)">Limits against spam.</b> Members can send up to 30 connection requests and 20 posts a day.</span></li></ul></section>
    <section class="card"><h3>Stay safe</h3><p class="prose">Never share passwords, sign-in codes, card numbers or bank details in Connect. Nobody from Digital Valley will ask you for them. If someone asks you for money or pushes you to act fast, report them.</p></section>
    <div class="beta" style="margin-top:16px">${esc(BETA)} ${esc(GIP)}</div></div>`);
}

/* ---------- signed-out landing ---------- */
async function landing(){
  let stats = null; try { const r = await db.rpc('cn_stats'); stats = r.data; } catch {}
  await loadProfessions().catch(() => {});
  const secs = professions ? SECTORS() : [];
  root.innerHTML = `<div class="land"><div class="lbar"><a class="brand" href="/connect/"><i></i>Connect <b>· Digital Valley</b></a><a class="btn ghost" href="/">Digital Valley</a></div>
    <section class="lhero"><div><p class="eyebrow">Digital Valley · Connect · Beta</p><h1>Your work. <em>Your people.</em> One trusted network.</h1>
      <p class="lead">Meet people across 1,000 professions and every country, join your profession’s community, share your work and talk only with people you’ve chosen to connect with.</p>
      <div class="counts"><div><b>${fmtN(stats ? stats.professions : 1000)}</b><span>professions</span></div><div><b>${secs.length || 20}</b><span>sectors</span></div>${stats && stats.members ? `<div><b>${fmtN(stats.members)}</b><span>members so far</span></div>` : ''}${stats && stats.countries ? `<div><b>${fmtN(stats.countries)}</b><span>countries</span></div>` : ''}</div></div>
      <form class="auth" id="auth"><h2 id="aT">Sign in</h2><p id="aS">Use your Digital Valley account. It also opens Digital Bricks Studio and the Science Lab.</p>
        <label class="field" id="nameF" hidden><span>Your name</span><input type="text" name="name" maxlength="60" autocomplete="name"></label>
        <label class="field"><span>Email address</span><input type="email" name="email" required autocomplete="email"></label>
        <label class="field"><span>Password</span><input type="password" name="password" required minlength="8" autocomplete="current-password"></label>
        <button class="btn gold" id="aB">Sign in</button><p class="err" id="aE" role="alert"></p>
        <button type="button" class="switch" id="aSw">New to Digital Valley? Create an account</button>
        <p class="muted" style="font-size:12px;margin:14px 0 0;text-align:center">${esc(BETA)}</p></form></section>
    <div class="constellation" aria-hidden="true"><svg viewBox="0 0 1200 280" preserveAspectRatio="none">${constellation(42, 1200, 280)}</svg></div>
    <section class="pillars">
      <article class="pillar">${svg('globe')}<h3>Made for everyone who works</h3><p>Profiles and communities for 1,000 professions in ${secs.length || 20} sectors, from farming and manufacturing to health, law, science and software.</p><ul><li>Say which languages you speak and what you’re open to</li><li>Optional pronouns, your own words, your own colours</li></ul></article>
      <article class="pillar">${svg('shield')}<h3>Trust built in</h3><p>Messages only between connections. Gold seals for members the Digital Valley team has verified. Report or block anyone, any time.</p><ul><li>Email addresses are never shown</li><li>Daily limits against spam</li></ul></article>
      <article class="pillar">${svg('groups')}<h3>Real conversations</h3><p>Post work, questions and opportunities. Join your profession’s community, or start a group for a project, a city or a cohort.</p><ul><li>Reactions and comments</li><li>Groups that are open or approval only</li></ul></article></section>
    ${secs.length ? `<section class="band"><div><p class="eyebrow">Profession communities</p><h2>A home for your profession, whatever it is</h2><p class="muted">Every one of Digital Valley’s 1,000 professions has a community waiting. Sign in to join yours.</p></div><div class="cloud">${secs.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div></section>` : ''}
    <footer class="foot" style="width:100%"><span>${esc(BETA)}</span><span>${esc(GIP)}</span></footer></div>`;
  let signup = false; const f = $('#auth');
  $('#aSw').onclick = () => { signup = !signup; $('#aT').textContent = signup ? 'Create your account' : 'Sign in'; $('#aB').textContent = signup ? 'Create account' : 'Sign in';
    $('#aSw').textContent = signup ? 'Already have an account? Sign in' : 'New to Digital Valley? Create an account'; $('#nameF').hidden = !signup; f.password.autocomplete = signup ? 'new-password' : 'current-password'; $('#aE').textContent = ''; };
  f.onsubmit = async e => { e.preventDefault(); const err = $('#aE'); err.textContent = ''; $('#aB').disabled = true;
    try {
      const cred = {email: f.email.value.trim(), password: f.password.value};
      const r = signup ? await db.auth.signUp({...cred, options: {data: {name: f.name.value.trim()}, emailRedirectTo: location.origin + '/connect/'}}) : await db.auth.signInWithPassword(cred);
      if (r.error) { err.textContent = /invalid/i.test(r.error.message) ? 'That email and password don’t match an account.' : r.error.message; return; }
      f.password.value = '';
      if (!r.data.session) { err.className = 'ok'; err.textContent = 'Check your inbox for a link to confirm your email address, then sign in here.'; return; }
      await start();
    } catch { err.textContent = 'We couldn’t reach Digital Valley. Check your connection and try again.'; }
    finally { $('#aB').disabled = false; } };
}

/* ---------- boot and routing ---------- */
async function loadMe(){
  const {data} = await db.from('cn_profiles').select('*').eq('id', me.id).maybeSingle();
  myProfile = data || null;
  if (myProfile) { try { const c = await rpc('cn_profile', {p_id: me.id}); myProfile._verified = c && c.verified; } catch {} }
}
async function refreshCounts(){
  try { const c = await rpc('cn_counts'); if (!c) return; const changed = c.requests !== counts.requests || c.unread !== counts.unread; counts = c;
    if (changed) $$('.nav a, .tabbar a').forEach(a => { const h = a.getAttribute('href'); const n = h === '#/network' ? c.requests : h === '#/messages' ? c.unread : 0; let b = $('.badge', a);
      if (n) { if (!b) { b = document.createElement('span'); b.className = 'badge'; a.appendChild(b); } b.textContent = n > 99 ? '99+' : n; } else if (b) b.remove(); }); } catch {}
}
async function router(){
  const h = location.hash || '#/home'; route = h; clearInterval(threadTimer); if (dlg.open) dlg.close();
  const [path] = h.slice(1).split('?'); const parts = path.split('/').filter(Boolean);
  if (!myProfile && !['welcome', 'safety'].includes(parts[0])) { location.hash = '#/welcome'; return; }
  switch (parts[0]) {
    case 'welcome': return myProfile ? (location.hash = '#/home') : pageEdit(true);
    case 'people': return pagePeople();
    case 'network': return pageNetwork();
    case 'messages': return pageMessages(isId(parts[1]) ? parts[1] : null);
    case 'groups': return pageGroups();
    case 'g': return isId(parts[1]) ? pageGroup(parts[1]) : pageGroups();
    case 'c': return /^\d{2,6}$/.test(parts[1] || '') ? pageCommunity(parts[1]) : pageGroups();
    case 'p': return isId(parts[1]) ? pageProfile(parts[1]) : pageHome();
    case 'me': return parts[1] === 'edit' ? pageEdit(false) : pageProfile(me.id);
    case 'settings': return pageSettings();
    case 'safety': return pageSafety();
    default: return pageHome();
  }
}
async function start(){
  const {data: {user}} = await db.auth.getUser();
  if (!user) return landing();
  me = user;
  await Promise.all([loadMe(), loadProfessions(), refreshCounts()]);
  db.from('connect_notice').select('body').maybeSingle().then(({data}) => { if (data && data.body) { const n = document.getElementById('notice'); n.textContent = data.body; n.hidden = false; } }, () => {});
  window.onhashchange = router; router();
  clearInterval(pollTimer); pollTimer = setInterval(() => { if (!document.hidden) refreshCounts(); }, 30000);
}
async function boot(){
  if (!window.supabase) { root.innerHTML = '<div class="page"><div class="card empty"><h3>Connect couldn’t load</h3><p>Please check your connection and reload the page.</p></div></div>'; return; }
  db = window.supabase.createClient(SB_URL, SB_KEY);
  db.auth.onAuthStateChange((ev, session) => { if (me && (!session || session.user.id !== me.id)) location.reload(); });
  try { await start(); } catch { root.innerHTML = '<div class="page"><div class="card empty"><h3>Connect couldn’t load</h3><p>Please check your connection and reload the page.</p><button class="btn" onclick="location.reload()">Try again</button></div></div>'; }
}
boot();
})();
