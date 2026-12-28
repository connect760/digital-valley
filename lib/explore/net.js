/* Who else is on this planet. Uses the site's existing Supabase project on its free plan (200 people connected and
   100 messages a second across the whole site, 2 million messages a month), so it is deliberately quiet:
   - nothing is sent while you are alone, or while you stand still or keep walking straight;
   - a group holds 10 people, then a new group opens for the same planet;
   - an idle or hidden visitor is disconnected.
   Safeguards: no free text and no typed names travel. Greetings are numbers into a fixed list, names come from the
   connection id, and every value from another visitor is checked. */
export const HELLO = ['Hello','Welcome','Follow me','Look at this','Thank you','Goodbye'];
const URL_ = 'https://gpvobpwqqyvnpunbokvd.supabase.co', KEY = 'sb_publishable_vUbTYqatYuQfe_uWD3GfIA_jRJkWvYd', GROUP = 10, IDLE = 5 * 60e3;
export const nameOf = id => { let h = 7; for(const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return 'Explorer ' + (100 + h % 900); };
const num = (v, m) => typeof v === 'number' && Number.isFinite(v) ? Math.max(-m, Math.min(m, v)) : 0;
export const readMove = d => Array.isArray(d) && d.length >= 5 && d.slice(0, 5).every(v => typeof v === 'number' && Number.isFinite(v)) ? {x:num(d[0], 260), z:num(d[1], 260), vx:num(d[2], 7), vz:num(d[3], 7), a:num(d[4], 7)} : null;
export const gap = n => Math.max(260, n * n * 22);           // ms between my messages when n people are together
let lib; const load = () => lib ||= new Promise((ok, no) => { if(window.supabase) return ok(); const s = document.createElement('script'); s.src = new URL('../supabase.js', import.meta.url).href; s.onload = ok; s.onerror = no; document.head.append(s); });
export async function join(slug, look, on, base, wardrobe){
  await load(); const sb = window.supabase.createClient(base || URL_, KEY, {auth:{persistSession:false, autoRefreshToken:false, detectSessionInUrl:false}, realtime:{params:{eventsPerSecond:5}}}), id = crypto.randomUUID().slice(0, 12), peers = new Map(), sent = {t:0, x:0, z:0, vx:0, vz:0}; let ch, live = false, over = false, group = 1, active = Date.now(), last = null, lastHi = 0, seen = {};
  const count = () => on.count(live ? peers.size + 1 : 0, live), drop = k => { peers.delete(k); on.leave(k); };
  function open(){ live = false; for(const k of [...peers.keys()]) drop(k); const c = ch = sb.channel(`dv-planet-${slug}-${group}`, {config:{presence:{key:id}, broadcast:{self:false, ack:false}}});
    c.on('presence', {event:'sync'}, () => { if(c !== ch || over) return; const st = c.presenceState(), ids = Object.keys(st).filter(k => /^[\w-]{6,24}$/.test(k)), order = ids.map(k => [Number(st[k][0]?.t) || 0, k]).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)).map(x => x[1]);
      if(order.indexOf(id) >= GROUP && group < 20){ group++; sb.removeChannel(c); open(); return; }
      const others = order.slice(0, GROUP).filter(k => k !== id); for(const k of [...peers.keys()]) if(!others.includes(k)) drop(k); let fresh = false; for(const k of others) if(!peers.has(k)){ const l = Math.floor(num(st[k][0]?.l, 5)); peers.set(k, 1); fresh = true; on.enter(k, nameOf(k), Math.max(0, l), st[k][0]?.a); } if(fresh){ sent.t = 0; sent.force = true; } count(); });
    c.on('broadcast', {event:'m'}, ({payload:p}) => { const k = p?.i, m = readMove(p?.d); if(!peers.has(k) || !m) return; const t = performance.now(); if(t - (seen[k] || 0) < 120) return; seen[k] = t; on.move(k, m); });
    c.on('broadcast', {event:'h'}, ({payload:p}) => { const k = p?.i, n = p?.n; if(peers.has(k) && Number.isInteger(n) && (HELLO[n] || (n>=10 && n<20))){ const t = performance.now(); if(t - (seen['h' + k] || 0) < 1500) return; seen['h' + k] = t; if(n>=10) on.emote(k,n-10); else on.hello(k, HELLO[n]); } });
    c.subscribe(s => { if(c !== ch || over) return; if(s === 'SUBSCRIBED'){ live = true; c.track({l:look, a:wardrobe, t:Date.now()}); count(); } else if(s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED'){ live = false; count(); } }); }
  const stop = why => { if(over) return; over = true; clearInterval(tick); document.removeEventListener('visibilitychange', vis); live = false; for(const k of [...peers.keys()]) drop(k); try{ sb.removeAllChannels(); sb.realtime.disconnect(); }catch(e){} on.count(0, false, why); };
  let hid; const vis = () => { clearTimeout(hid); if(document.hidden) hid = setTimeout(() => stop('idle'), 60e3); }; document.addEventListener('visibilitychange', vis); const tick = setInterval(() => { if(Date.now() - active > IDLE) stop('idle'); }, 15e3);
  open(); return { stop, get live(){ return live; }, active(){ active = Date.now(); },
    move(x, z, vx, vz, a){ if(!live || !peers.size) return; const t = performance.now(), e = (t - sent.t) / 1000; if(t - sent.t < gap(peers.size + 1)) return; const moving = Math.hypot(vx, vz) > .1, was = Math.hypot(sent.vx, sent.vz) > .1, off = Math.hypot(sent.x + sent.vx * e - x, sent.z + sent.vz * e - z); if(!sent.force && off < .7 && moving === was && e < (moving ? 6 : 1e9)) return; sent.t = t; sent.force = false; sent.x = x; sent.z = z; sent.vx = vx; sent.vz = vz; const q = v => Math.round(v * 100) / 100; ch.send({type:'broadcast', event:'m', payload:{i:id, d:[x, z, vx, vz, a].map(q)}}); },
    hello(n){ const t = performance.now(); if(!live || t - lastHi < 1500) return; lastHi = t; ch.send({type:'broadcast', event:'h', payload:{i:id, n}}); } }; }
