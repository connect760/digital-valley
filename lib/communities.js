/* The list of communities: closed until a visitor asks for it, then every community by name, with search, main region and A to Z.
   lib/site.js loads this file on the first click on any link to #communities. Names, planets and regions come only from
   data/community-planets.json. On the map a choice flies to the planet; everywhere else it opens the planet's page. */
(function(){
const onMap = !!document.getElementById('map') && location.pathname.startsWith('/map');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* search and sorting ignore accents and apostrophes, so "Kiche" finds K’iche’ */
const plain = s => s.normalize('NFD').replace(/[^\p{L}\p{N} ]/gu, '').replace(/ı/g, 'i').replace(/ə/g, 'e').replace(/ɓ/g, 'b').replace(/[ɗđ]/gi, 'd').replace(/ø/gi, 'o').replace(/ł/gi, 'l').toLowerCase().trim();
const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const css = document.createElement('style'); css.textContent = `
dialog.dvc{box-sizing:border-box;border:0;padding:0;margin:0 0 0 auto;width:min(560px,100vw);height:100dvh;max-width:none;max-height:none;background:var(--dv-ivory);color:var(--dv-ink);font:400 16px/1.45 var(--dv-body);overflow:hidden;box-shadow:-20px 0 60px rgba(40,25,5,.3)}
dialog.dvc[open]{display:flex;flex-direction:column;animation:dvc-in .25s ease-out}dialog.dvc::backdrop{background:rgba(30,20,8,.45)}@keyframes dvc-in{from{opacity:0;transform:translateX(30px)}}
.dvc *{box-sizing:border-box}.dvc :focus-visible{outline:3px solid var(--dv-bronze2);outline-offset:-3px}
.dvc header{padding:18px 20px 12px;background:#fff;border-bottom:1px solid var(--dv-line)}.dvc .hd{display:flex;align-items:center;justify-content:space-between;gap:12px}.dvc h2{margin:0;font:400 30px/1.15 var(--dv-disp);letter-spacing:-.02em}.dvc h2:focus{outline:0}
.dvc .x{min-height:44px;padding:0 18px;border-radius:11px;border:1px solid var(--dv-line2);background:var(--dv-paper);color:var(--dv-ink);font:600 14px/1 var(--dv-body);cursor:pointer}
.dvc .by{display:flex;gap:10px;margin-top:12px}.dvc input,.dvc select{min-width:0;height:48px;border:1px solid var(--dv-line2);border-radius:50px;background:#fff;color:var(--dv-ink);font:400 16px/1.2 var(--dv-body);padding:0 18px}.dvc input{flex:1 1 55%}.dvc select{flex:1 1 45%}
.dvc .az{display:flex;gap:2px;margin:10px -20px 0;padding:0 16px;overflow-x:auto;scrollbar-width:thin}.dvc .az button{flex:1 0 auto;min-width:40px;height:44px;border:0;border-radius:10px;background:none;color:var(--dv-gold);font:600 16px/1 var(--dv-body);cursor:pointer}.dvc .az button:hover{background:var(--dv-sand)}.dvc .az button:disabled{color:#a89c86;cursor:default;background:none}
.dvc .n{margin:8px 0 0;font-size:14px;color:var(--dv-ink2)}
.dvc .ls{flex:1;overflow:auto;overscroll-behavior:contain;padding:0 20px 30px;position:relative}.dvc section{content-visibility:auto;contain-intrinsic-size:auto 1500px}.dvc h3{margin:0;padding:18px 0 6px;font:400 25px/1.2 var(--dv-disp);color:var(--dv-gold);border-bottom:1px solid var(--dv-line2)}
.dvc ul{list-style:none;margin:0;padding:0}.dvc li{display:flex;align-items:center;gap:10px;border-bottom:1px solid var(--dv-line)}.dvc li a{color:inherit;text-decoration:none}
.dvc .c{flex:1;min-width:0;padding:10px 8px;min-height:60px}.dvc .c b{display:block;font-weight:600;overflow-wrap:anywhere}.dvc .c span{display:block;font-size:14px;color:var(--dv-ink2)}.dvc .c:hover b{color:var(--dv-gold);text-decoration:underline;text-underline-offset:4px}
.dvc .w{flex:none;display:flex;align-items:center;min-height:44px;padding:0 14px;border:1px solid var(--dv-line2);border-radius:50px;background:#fff;color:#533c18!important;font-weight:600;font-size:14px}.dvc .w:hover{background:var(--dv-sand)}
.dvc .ft{padding:22px 0 0;font-size:14px;color:var(--dv-ink2)}.dvc .ft a{color:var(--dv-gold);overflow-wrap:anywhere}
@media(min-width:561px){.dvc .az{display:grid;grid-template-columns:repeat(13,1fr);margin-inline:0;padding:0}.dvc .az button{height:36px;min-width:0}}
@media(prefers-reduced-motion:reduce){dialog.dvc[open]{animation:none}}@media(max-height:560px){.dvc .az{display:none}.dvc header{padding-block:10px}}`; document.head.append(css);

const d = document.createElement('dialog'); d.className = 'dvc'; d.setAttribute('aria-labelledby', 'dvc-t');
d.innerHTML = `<header><div class="hd"><h2 id="dvc-t" tabindex="-1">Communities</h2><button class="x" type="button">Close</button></div>
<div class="by"><input type="search" placeholder="Search by name" aria-label="Search communities by name" autocomplete="off" spellcheck="false"><select aria-label="Main region" hidden><option value="">All regions</option></select></div>
<div class="az" role="group" aria-label="Jump to a letter"></div><p class="n" role="status">Loading the list…</p></header><div class="ls"></div>`;
document.body.append(d);
const $ = s => d.querySelector(s), q = $('input'), sel = $('select'), ls = $('.ls'), n = $('.n'), az = $('.az'); let list = null;
$('.x').onclick = () => d.close(); d.addEventListener('click', e => { if(e.target === d) d.close(); });

function draw(){ const k = plain(q.value), r = sel.value, hit = list.filter(c => (!r || c.region === r) && (!k || c.key.includes(k))), by = new Map();
  /* names that start with what was typed come first */
  if(k) hit.sort((a, b) => b.key.startsWith(k) - a.key.startsWith(k)); for(const c of hit){ const l = k ? '' : c.letter; if(!by.has(l)) by.set(l, []); by.get(l).push(c); }
  ls.innerHTML = [...by].map(([l, cs]) => `<section${l ? ` data-l="${l}" style="contain-intrinsic-size:auto ${cs.length * 65 + 56}px"` : ''}>${l ? `<h3 tabindex="-1">${l}</h3>` : ''}<ul>${cs.map(c => `<li><a class="c" href="${onMap ? '#' : '/planet/'}${c.slug}"><b>${esc(c.name)}</b><span>Planet ${esc(c.planet)}</span></a><a class="w" href="/visit/${c.slug}" aria-label="Walk on ${esc(c.planet)}, the planet of the ${esc(c.name)}">Walk there</a></li>`).join('')}</ul></section>`).join('') + '<p class="ft">First draft. These dedications are Digital Valley’s own. To add, correct or decline an entry, write to <a href="mailto:connect@globalinstituteofpeople.org">connect@globalinstituteofpeople.org</a>.</p>';
  ls.scrollTop = 0; for(const b of az.children) b.disabled = !by.has(b.textContent); az.hidden = !!k; az.style.display = k ? 'none' : '';
  n.textContent = hit.length ? `${hit.length.toLocaleString('en-US')} ${hit.length === 1 ? 'community' : 'communities'}. Choose one to ${onMap ? 'fly to' : 'open'} its planet.` : 'No community matches. Try a shorter name or all regions.'; }
az.onclick = e => { const b = e.target.closest('button'); if(!b) return; const s = ls.querySelector(`[data-l="${b.textContent}"]`); if(s){ s.scrollIntoView({block:'start'}); s.querySelector('h3').focus({preventScroll:true}); } };
q.oninput = sel.onchange = () => { if(list) draw(); };
/* arrow keys walk through the names */
d.addEventListener('keydown', e => { if(e.key !== 'ArrowDown' && e.key !== 'ArrowUp' || e.target === sel) return; const a = [...ls.querySelectorAll('a.c')], li = document.activeElement.closest?.('li'), i = li ? a.indexOf(li.querySelector('a.c')) : -1, down = e.key === 'ArrowDown'; if(i < 0 && !(down && e.target === q)) return; e.preventDefault(); if(i === 0 && !down) q.focus(); else a[i + (down ? 1 : -1)]?.focus(); });
q.addEventListener('keydown', e => { if(e.key === 'Enter' && q.value.trim()) ls.querySelector('a.c')?.click(); });
/* close first, so that the map can move the focus to the planet's card */
ls.addEventListener('click', e => { const a = e.target.closest('a.c'); if(!a || e.metaKey || e.ctrlKey || e.shiftKey) return; if(onMap){ e.preventDefault(); d.close(); if(location.hash === a.hash) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = a.hash; } });

async function load(){ try{ const r = await fetch('/data/community-planets.json'); if(!r.ok) throw Error(r.status); const pairs = (await r.json()).pairs;
    list = Object.entries(pairs).filter(([, c]) => c.community).map(([planet, c]) => { const key = plain(c.community), l = (key.normalize('NFD').match(/[a-z]/) || ['#'])[0].toUpperCase(); return {planet, slug:slug(planet), name:c.community, region:c.region || '', key, letter:l}; }).sort((a, b) => a.letter.localeCompare(b.letter) || a.key.localeCompare(b.key));
    const R = [...new Set(list.map(c => c.region).filter(Boolean))].sort(); if(R.length){ sel.hidden = false; sel.insertAdjacentHTML('beforeend', R.map(r => `<option>${esc(r)}</option>`).join('')); }
    az.innerHTML = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(l => `<button type="button" aria-label="Letter ${l}">${l}</button>`).join(''); draw();
  }catch(e){ console.error(e); n.textContent = 'The list could not load. Please close it and try again.'; } }
window.DVCommunities = {open(){ if(d.open) return; d.showModal(); /* on a phone, do not raise the keyboard before it is wanted */ (matchMedia('(pointer:coarse)').matches ? $('h2') : q).focus(); if(!list) load(); }};
})();
