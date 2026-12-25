/* The planet list, from data/planets.json. Every planet uses the same page; an entry under "details" opens or enriches one.
   list.former holds real planets that used to be on the list: they are not shown in the atlas, but their pages still open. */
window.DVPlanets = {
  STATUS: {open:'Open now', consultation:'In consultation', upcoming:'Upcoming', former:'Not on the current list'},
  /* how a dedication is worded, on the map and on the planet pages; the names live only in data/community-planets.json */
  dedication: c => `Dedicated by Digital Valley to the ${c}${/(people|Islanders|Maroons)$/.test(c) ? '' : ' community'}`,
  /* HTML, with the public contact address: insert it unescaped */
  INVITE: 'First draft. This is Digital Valley’s own dedication, not an official name of the planet. The community is invited to correct or decline it: <a href="mailto:connect@globalinstituteofpeople.org" style="overflow-wrap:anywhere">connect@globalinstituteofpeople.org</a>',
  LOOKS: {ocean:'An ocean world', gas:'A gas world', desert:'A desert world', ice:'An ice world', lava:'A lava world', rock:'A bare rock world', earth:'A living world'},
  /* the wording NASA's archive asks for */
  CREDIT: 'Planet names and facts are from NASA’s TESS mission and the <a href="https://exoplanetarchive.ipac.caltech.edu/">NASA Exoplanet Archive</a>. This research has made use of the NASA Exoplanet Archive, which is operated by the California Institute of Technology, under contract with the National Aeronautics and Space Administration under the Exoplanet Exploration Program. NASA does not sponsor or endorse Digital Valley.',
  esc: v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  async load(){
    const [r, cr] = await Promise.all([fetch('/data/planets.json'), fetch('/data/community-planets.json').catch(() => null)]), cd = await (cr && cr.ok ? cr.json().catch(() => ({})) : {}), pairs = cd.pairs || {}; DVPlanets.OPEN = cd.open_label || 'To be named soon'; if(!r.ok) throw Error('planets.json ' + r.status); const d = await r.json(), D = {...d.details};
    const make = ([name, star, look, type, radius, radiusCalc, temp, ly, year, method, days], i) => { const slug = PlanetArt.slug(name), x = D[slug] || {}; delete D[slug];
      return {no:i + 1, name, star, slug, look, type:type < 0 ? '' : d.types[type], typeNo:type, radius, radiusCalc:!!radiusCalc, temp, ly, year, method:d.methods[method], days, source:d.source, status:'upcoming', community:pairs[name]?.community || '', why:pairs[name]?.why || '', ...x}; };
    const list = d.planets.map(make), former = (d.former || []).map(p => ({...make(p, -1), status:'former', about:'This is a real planet, but it is not one of the 1,000 in Digital Valley, which now follow the first 1,000 planets confirmed from NASA’s TESS mission.'}));
    const all = [...Object.entries(D).map(([slug, x]) => ({slug, status:'upcoming', ...x})), ...list];
    all.former = former; all.aliases = d.aliases || {}; all.find1 = s => { s = all.aliases[s] || s; return all.find(p => p.slug === s) || former.find(p => p.slug === s); };
    return all; }
};
for(const el of document.querySelectorAll('[data-planet-credit]')) el.innerHTML = DVPlanets.CREDIT;
