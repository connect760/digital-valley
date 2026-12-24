/* The planet list, from data/planets.json. Every planet uses the same page; an entry under "details" opens or enriches one. */
window.DVPlanets = {
  STATUS: {open:'Open now', consultation:'In consultation', upcoming:'Upcoming'},
  LOOKS: {ocean:'An ocean world', gas:'A gas giant', desert:'A desert world', ice:'An ice world', lava:'A lava world', rock:'A bare rock world', earth:'A living world'},
  esc: v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  async load(){
    const r = await fetch('/data/planets.json'); if(!r.ok) throw Error('planets.json ' + r.status); const d = await r.json(), D = {...d.details};
    const list = d.planets.map(([name, star, sys, src], i) => { const slug = PlanetArt.slug(name), x = D[slug] || {}; delete D[slug];
      return {no:i + 1, name, star, slug, system:d.systems[sys], source:'As listed by GIP: ' + d.sources[src], status:'upcoming', look:d.looks[name] || PlanetArt.look(name).kind, ...x}; });
    return [...Object.entries(D).map(([slug, x]) => ({slug, status:'upcoming', ...x})), ...list]; }
};
