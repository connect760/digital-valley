/* Digital Valley · members layer (19 Dec 2026)
   - Beta notice and the GIP research line, on every view.
   - One Digital Valley account for Digital Bricks Studio: ?account=signin|signup&next=/digitalbricksplatform/
     opens the account dialog and, once signed in, returns to the studio, which signs in with the same account.
   Loaded by index.html after the member backend starts. Uses the page's own globals (MP, openAccount, toast, esc). */
(function(){
  const BETA = 'Beta · version 1.0 · in testing until 30 January 2027. Please try it, but don’t depend on Digital Valley or Digital Bricks Studio for critical work yet.';
  const GIP = 'A science and research project of Global Institute of People LLC, Kentucky';
  const NEXT_KEY = 'dv_next';
  const safeNext = p => typeof p === 'string' && (/^\/digitalbricksplatform(\/[\w\-./?=&%#]*)?$/.test(p) || /^\/members\.html(#[\w-]*)?$/.test(p)) ? p : null;
  // A partner's invite link (?partner=CODE) is remembered for 30 days in this browser; the members page saves it to the profile.
  try { const pc = new URLSearchParams(location.search).get('partner'); if(pc && /^[A-Za-z0-9][A-Za-z0-9-]{2,23}$/.test(pc)) localStorage.setItem('dv_partner', JSON.stringify({c: pc.toUpperCase(), t: Date.now()})); } catch(e) {}

  function betaStrip(){
    if(document.getElementById('dvBeta')) return;
    const css = document.createElement('style');
    css.textContent = `#dvBeta{position:fixed;left:0;right:0;bottom:0;z-index:9999;display:flex;flex-wrap:wrap;justify-content:center;gap:4px 14px;padding:5px 12px;background:rgba(255,254,250,.96);border-top:1px solid #ddcdaa;color:#5c4d3a;font:12px/1.35 Inter,system-ui,sans-serif;text-align:center;pointer-events:none}
#dvBeta b{color:#765211;font-weight:600}#dvBeta span{opacity:.85}
.dv-beta-badge{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;background:#f1d18a;color:#412800;font-size:10.5px;font-weight:700;letter-spacing:.02em;vertical-align:middle}
.au-beta{margin:8px 0 0;padding:8px 10px;border-radius:10px;background:rgba(255,211,107,.12);border:1px solid rgba(255,211,107,.45);font-size:12.5px;line-height:1.4;color:#5c4d3a}
@media (max-width:760px){#dvBeta{font-size:11px;padding:4px 8px}#dvBeta span{display:none}}`;
    document.head.appendChild(css);
    const bar = document.createElement('div'); bar.id = 'dvBeta'; bar.setAttribute('role', 'note');
    bar.innerHTML = `<b>Beta · version 1.0 · in testing until 30 January 2027</b><span>Please don’t depend on it for critical work yet.</span><span>${GIP}</span>`;
    document.body.appendChild(bar);
    const ver = document.getElementById('dvVer');
    if(ver && !document.querySelector('.dv-beta-badge')){ const b = document.createElement('span'); b.className = 'dv-beta-badge'; b.textContent = 'BETA 1.0'; b.title = BETA; ver.after(b); }
  }

  // The account dialog: beta note on sign-up and sign-in, and a studio tile for members.
  function patchAccountDialog(){
    if(typeof window.openAccount !== 'function' || window.openAccount.__dvm) return;
    const orig = window.openAccount;
    const wrapped = function(view){
      orig(view);
      const card = document.getElementById('auCard'); if(!card) return;
      if(mp() && mp().db){
        const grid = card.querySelector('.au-grid');
        if(grid && !grid.querySelector('[data-dvm="studio"]')){
          const a = document.createElement('a'); a.className = 'au-tile'; a.dataset.dvm = 'studio'; a.href = '/digitalbricksplatform/';
          a.innerHTML = '<b>Digital Bricks Studio</b><span>Your work tools · 7-day free trial</span>';
          const h = document.createElement('a'); h.className = 'au-tile'; h.dataset.dvm = 'hub'; h.href = '/members.html';
          h.innerHTML = '<b>My office &amp; needs board</b><span>Profession, Fifth Spire office, leads</span>';
          grid.prepend(a, h);
        }
      } else {
        const form = card.querySelector('#auF');
        if(form && !card.querySelector('.au-beta')){
          const p = document.createElement('p'); p.className = 'au-beta';
          p.textContent = 'Your Digital Valley account also opens Digital Bricks Studio, with a 7-day free trial. ' + BETA;
          form.before(p);
        }
      }
    };
    wrapped.__dvm = true;
    window.openAccount = wrapped;
    try { openAccount = wrapped; } catch(e) {}
  }

  // ?account=signin|signup&next=/digitalbricksplatform/
  function handleAccountLink(){
    let q; try { q = new URLSearchParams(location.search); } catch(e) { return; }
    const want = q.get('account'), next = safeNext(q.get('next'));
    // Kept for an hour in this browser, so it survives the confirmation email opening a new tab.
    if(next) try { localStorage.setItem(NEXT_KEY, JSON.stringify({p: next, t: Date.now()})); } catch(e) {}
    const stored = (()=>{ try { const v = JSON.parse(localStorage.getItem(NEXT_KEY) || 'null'); return v && Date.now() - v.t < 3600e3 ? safeNext(v.p) : null; } catch(e) { return null; } })();
    if(mp() && mp().db){
      if(stored){ try { localStorage.removeItem(NEXT_KEY); } catch(e) {} location.replace(stored); return; }
    } else if(want === 'signin' || want === 'signup'){
      setTimeout(()=>{ try { openAccount(want === 'signup' ? 'up' : 'in'); } catch(e) {} }, 300);
    }
    if(want || next){ try { q.delete('account'); q.delete('next'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } catch(e) {} }
  }

  // The page's member backend starts after the 3D world; wait for it (it never starts where WebGL 2 is missing).
  const mp = () => { try { return MP; } catch(e) { return null; } };
  function whenBackend(fn, tries){ const m = mp(); if(m && m.backend){ fn(); return; } if((tries||0) < 120) setTimeout(()=>whenBackend(fn, (tries||0)+1), 500); }
  // Member offices (table dvm_offices) in the shared office store used by The Fifth Spire, so holders can edit and answer bookings.
  function mergeMemberOffices(){
    const api = window.__dvOffices, m = mp();
    if(!api || api.__dvm || !window.DVB || !DVB.sb) return;
    const sb = DVB.sb, base = {list: api.list, canManage: api.canManage, saveProfile: api.saveProfile, decide: api.decide};
    let cache = null;
    const rows = async () => { if(cache && Date.now() - cache.t < 30000) return cache.rows; const {data} = await sb.from('dvm_offices').select('*').eq('status','active').limit(2000); cache = {t: Date.now(), rows: data || []}; return cache.rows; };
    const toOffice = r => ({id: r.id, floor: +String(r.id).slice(3,5), status: 'active', dvm: true, member: r.member, name: r.name, tagline: r.tagline || r.profession_title,
      about: r.about || (r.name + ' is a member office in The Fifth Spire. Profession: ' + r.profession_title + '.'), profession: r.profession_title, hours: r.hours,
      contact: {email: (r.contact||{}).email || '', phone: (r.contact||{}).phone || '', web: (r.contact||{}).web || ''}, decisions: r.decisions || {}});
    api.__dvm = true;
    api.list = async () => { const own = await base.list(); const out = {...own}; for(const r of await rows()) if(!out[r.id]) out[r.id] = toOffice(r); return out; };
    api.canManage = o => o && o.dvm ? !!(m && m.myId && o.member === m.myId) : base.canManage(o);
    api.saveProfile = async (id, patch) => { const r = (await rows()).find(x => x.id === id); if(!r) return base.saveProfile(id, patch);
      const allowed = {}; for(const k of ['name','tagline','about','hours']) if(k in patch) allowed[k] = patch[k];
      if(patch.contact) allowed.contact = {...(r.contact||{}), ...patch.contact};
      const {error} = await sb.from('dvm_offices').update(allowed).eq('id', id); if(error) throw error; cache = null; };
    api.decide = async (id, k, status, link) => { const r = (await rows()).find(x => x.id === id); if(!r) return base.decide(id, k, status, link);
      const decisions = {...(r.decisions||{}), [k]: {status, link: link||'', at: Date.now()}};
      const {error} = await sb.from('dvm_offices').update({decisions}).eq('id', id); if(error) throw error; cache = null; };
  }
  window.DVMembers = { BETA, GIP, start(){ betaStrip(); whenBackend(()=>{ patchAccountDialog(); handleAccountLink(); mergeMemberOffices(); }); } };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ()=>window.DVMembers.start()); else window.DVMembers.start();
})();
