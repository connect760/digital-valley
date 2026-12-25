/* Digital Valley · one list of every public place, used by the menu on every page.
   Add a place here once and it appears in the menu everywhere. (The promoter app and GODI are private and stay out.) */
(function(){
const PLACES = [
  ['Explore', [['3D map of the galaxy','/map','Fly to any of the 1,000 planets'],['Atlas of 1,000 planets','/atlas','Search and visit every planet'],['Walk on a planet','/visit/toi-700-e','Explore any of the 1,000 on foot'],['Planet America','/planet/america','The first planet to open'],['The 3D world','/world','An early preview, for fast computers']]],
  ['Learn and build', [['Academy','/academy','Free lessons, grades 1 to 3 open now'],['Digital Science Lab','/sciencelab','Run experiments in your browser'],['Digital Bricks Studio','/digitalbricksplatform/','Turn an idea into a working app'],['Digital Commerce Square','/digitalcommercesquare','Planet America’s first retail project']]],
  ['Communities', [['Community list','/atlas#communities','All 1,000 by name, with their planets'],['Community Charter','/charter/communities/','Why each community has a planet'],['Communities of the world','/references','Organizations we look up to'],['Office and needs board','/members.html','Open an office, ask for help or offer it'],['Become a host','/world#go-host','Apply to open a space on a planet']]],
  ['Trust', [['Mission and Charter','/charter/','What Digital Valley stands for'],['Constitution','/world#go-constitution','The rules everyone follows'],['Gem of Trust Test','/world#go-trust','Show that you can be trusted'],['Founding Scientists','/diamondtest/','Preview how they will be chosen'],['Help and safety','/world#go-police','Report a problem or get help']]]
];
const html = () => PLACES.map(([h, l]) => `<div><h3>${h}</h3>${l.map(([n, u, d]) => `<a href="${u}"><b>${n}</b><span>${d}</span></a>`).join('')}</div>`).join('');
let dlg;
function open(){
  if(!document.querySelector('link[href="/lib/theme.css"],link[href="/lib/site.css"]')){ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/lib/theme.css'; document.head.append(l); }
  if(!dlg){ dlg = document.createElement('dialog'); dlg.className = 'dvm'; dlg.setAttribute('aria-label','All places in Digital Valley');
    dlg.innerHTML = `<div class="dvm-top"><img src="/img/dv-s.webp" alt="Digital Valley" width="62" height="37"><button type="button">Close</button></div><nav class="places" aria-label="All places"><div><h3>Start</h3><a href="/"><b>Home</b><span>The front door</span></a><a href="/members.html"><b>Join free or sign in</b><span>One account for everything</span></a></div>${html()}</nav>`;
    document.body.append(dlg); dlg.querySelector('button').onclick = () => dlg.close(); dlg.addEventListener('click', e => { if(e.target.closest('a')) dlg.close(); }); }
  dlg.showModal(); }
document.addEventListener('click', e => { if(e.target.closest('[data-dv-menu]')){ e.preventDefault(); open(); } });
/* the community list opens on the page you are on; its code loads the first time it is asked for */
let list; const communities = () => { list ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/lib/communities.js'; s.onload = ok; s.onerror = () => { list = null; s.remove(); no(); }; document.head.append(s); }); return list.then(() => DVCommunities.open(), () => { if(!location.pathname.startsWith('/atlas')) location.href = '/atlas'; }); };
document.addEventListener('click', e => { const a = e.target.closest('a[href$="#communities"],[data-dv-communities]'); if(a && !e.metaKey && !e.ctrlKey && !e.shiftKey){ e.preventDefault(); communities(); } });
if(location.hash === '#communities') communities();
for(const el of document.querySelectorAll('[data-dv-places]')) el.innerHTML = html();
/* pages open faster: the browser fetches a page of ours when the pointer rests on its link */
if(HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')){ const r = document.createElement('script'); r.type = 'speculationrules'; r.textContent = JSON.stringify({prefetch:[{where:{and:[{href_matches:'/*'},{not:{href_matches:'/*/api/*'}}]},eagerness:'moderate'}]}); document.head.append(r); }
/* moving pictures: load and play only while on screen, never on data saver or reduced motion */
{ const still = matchMedia('(prefers-reduced-motion:reduce)').matches || (navigator.connection && navigator.connection.saveData), v = document.querySelectorAll('video[data-src]');
  if(v.length && !still){ const io = new IntersectionObserver(es => { for(const e of es){ const x = e.target; if(e.isIntersecting){ if(!x.src) x.src = x.dataset.src; x.play().catch(() => {}); } else if(x.src) x.pause(); } }, {rootMargin:'120px'}); v.forEach(x => io.observe(x)); } }
window.DVPlaces = {PLACES, open};
})();
