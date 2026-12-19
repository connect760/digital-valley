/* Digital Valley · members layer (19 Dec 2026)
   - Beta notice and the GIP research line, on every view.
   - One Digital Valley account for Digital Bricks Studio: ?account=signin|signup&next=/digitalbricksplatform/
     opens the account dialog and, once signed in, returns to the studio, which signs in with the same account.
   Loaded by index.html after the member backend starts. Uses the page's own globals (MP, openAccount, toast, esc). */
(function(){
  const BETA = 'Beta · version 1.0 · in testing until 30 January 2027. Please try it, but don’t depend on Digital Valley or Digital Bricks Studio for critical work yet.';
  const GIP = 'A science and research project of Global Institute of People LLC, Kentucky';
  const NEXT_KEY = 'dv_next';
  const safeNext = p => typeof p === 'string' && /^\/digitalbricksplatform(\/[\w\-./?=&%#]*)?$/.test(p) ? p : null;

  function betaStrip(){
    if(document.getElementById('dvBeta')) return;
    const css = document.createElement('style');
    css.textContent = `#dvBeta{position:fixed;left:0;right:0;bottom:0;z-index:8;display:flex;flex-wrap:wrap;justify-content:center;gap:4px 14px;padding:5px 12px;background:rgba(8,12,40,.88);border-top:1px solid rgba(217,180,90,.45);color:#dfe6ff;font:12px/1.35 Inter,system-ui,sans-serif;text-align:center;pointer-events:none}
#dvBeta b{color:#ffd36b;font-weight:600}#dvBeta span{opacity:.85}
.dv-beta-badge{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;background:#ffd36b;color:#1a1400;font-size:10.5px;font-weight:700;letter-spacing:.02em;vertical-align:middle}
.au-beta{margin:8px 0 0;padding:8px 10px;border-radius:10px;background:rgba(255,211,107,.12);border:1px solid rgba(255,211,107,.45);font-size:12.5px;line-height:1.4;color:#ffe9b0}
@media (max-width:760px){#dvBeta{font-size:11px;padding:4px 8px}}`;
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
      if(MP && MP.db){
        const grid = card.querySelector('.au-grid');
        if(grid && !grid.querySelector('[data-dvm="studio"]')){
          const a = document.createElement('a'); a.className = 'au-tile'; a.dataset.dvm = 'studio'; a.href = '/digitalbricksplatform/';
          a.innerHTML = '<b>Digital Bricks Studio</b><span>Your work tools · 7-day free trial</span>';
          grid.prepend(a);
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
    if(MP && MP.db){
      if(stored){ try { localStorage.removeItem(NEXT_KEY); } catch(e) {} location.replace(stored); return; }
    } else if(want === 'signin' || want === 'signup'){
      setTimeout(()=>{ try { openAccount(want === 'signup' ? 'up' : 'in'); } catch(e) {} }, 300);
    }
    if(want || next){ try { q.delete('account'); q.delete('next'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } catch(e) {} }
  }

  window.DVMembers = { BETA, GIP, start(){ betaStrip(); patchAccountDialog(); handleAccountLink(); } };
  window.DVMembers.start();
})();
