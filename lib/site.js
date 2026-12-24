/* Digital Valley · one list of every public place, used by the menu on every page.
   Add a place here once and it appears in the menu everywhere. (The promoter app and GODI are private and stay out.) */
(function(){
const PLACES = [
  ['Learn', [['Academy','/academy','Free lessons for grades 1 to 11'],['Digital Science Lab','/sciencelab','Run experiments in your browser'],['Scientific Exchange','/world#go-exchange','Inventions and the people behind them'],['Research','/world#go-research','GIP research programmes'],['Diamond Test','/diamondtest/','Preview how Founding Scientists are chosen']]],
  ['Build', [['Digital Bricks Studio','/digitalbricksplatform/','Turn an idea into a working app'],['Projects','/world#go-projects','Join or start a project'],['Become a host','/world#go-host','Run a planet or a space'],['Members and offices','/members.html','Your account, office and needs board']]],
  ['Explore', [['Atlas of 1,000 planets','/atlas','Search and visit every planet'],['Planet America','/planet/america','The first planet to open'],['Fifth Avenue 2050','/usa/street.html','Walk the avenue in 3D'],['Digital Commerce Square','/digitalcommercesquare','The global commerce district'],['The 3D world','/world','Fly in with your own avatar'],['Grand Mall','/world#go-mall','Shops, brands and stores']]],
  ['Meet', [['Meet people live','/world#go-meetlive','See who is here now'],['Communities','/world#go-community','Find and join a community'],['Events','/world#go-events','What is on and coming up'],['Meeting Lounge','/world#go-meet','Hold a meeting'],['Investors','/world#go-investors','The Investor Arena']]],
  ['Trust', [['Mission and Charter','/charter/','What Digital Valley stands for'],['Constitution','/world#go-constitution','The rules everyone follows'],['Gem of Trust Test','/world#go-trust','Show that you can be trusted'],['Citizen brief','/planets/america/brief/','What citizens of Planet America can do'],['Help and safety','/world#go-police','Report a problem or get help']]]
];
const html = () => PLACES.map(([h, l]) => `<div><h3>${h}</h3>${l.map(([n, u, d]) => `<a href="${u}"><b>${n}</b><span>${d}</span></a>`).join('')}</div>`).join('');
let dlg;
function open(){
  if(!document.querySelector('link[href="/lib/site.css"]')){ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/lib/site.css'; document.head.append(l); }
  if(!dlg){ dlg = document.createElement('dialog'); dlg.className = 'dvm'; dlg.setAttribute('aria-label','All places in Digital Valley');
    dlg.innerHTML = `<div class="dvm-top"><b>Digital Valley</b><button type="button">Close</button></div><nav class="places" aria-label="All places"><div><h3>Start</h3><a href="/"><b>Home</b><span>The front door</span></a><a href="/members.html"><b>Join free or sign in</b><span>One account for everything</span></a></div>${html()}</nav>`;
    document.body.append(dlg); dlg.querySelector('button').onclick = () => dlg.close(); dlg.addEventListener('click', e => { if(e.target.closest('a')) dlg.close(); }); }
  dlg.showModal(); }
document.addEventListener('click', e => { if(e.target.closest('[data-dv-menu]')){ e.preventDefault(); open(); } });
for(const el of document.querySelectorAll('[data-dv-places]')) el.innerHTML = html();
const bar = document.querySelector('.bar'); if(bar){ const f = () => bar.classList.toggle('solid', scrollY > 40); addEventListener('scroll', f, {passive:true}); f(); }
window.DVPlaces = {PLACES, open};
})();
