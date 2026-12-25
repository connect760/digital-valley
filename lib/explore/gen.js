/* Turns one line of data/planets.json into a complete place. The same name always gives the same planet, so nothing
   is stored per planet. Pure functions, no graphics, so they also run in the land worker. */
export const hash = s => { let h = 2166136261; for(const c of s){ h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
export function rng(seed){ let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const lerp = (a, b, t) => a + (b - a) * t;

/* Light of the host star. Well-known stars use their real class; the rest are an artist's choice. */
const SUNS = { M:[1,.60,.36], K:[1,.76,.53], G:[1,.88,.73], F:[1,.95,.88], A:[.86,.92,1] };
const KNOWN = [[/TRAPPIST|Proxima|Ross|Teegarden|Wolf|LHS|Gliese|GJ|Kepler-186|Kepler-1649|K2-18|K2-3\b/i,'M'],[/Kepler-(62|442)\b/,'K'],[/51 Pegasi|Kepler-(22|452|10|69)\b/,'G'],[/51 Eridani/,'F'],[/TOI-1518/,'A']];

/* Skies: zenith, horizon, glow around the sun, cloud amount, visible stars, ground haze (1/m). Linear colour. */
const SKIES = {
  ocean:[{z:[.075,.21,.50],h:[.60,.74,.86],g:[1,.80,.55],cloud:.55,stars:0,haze:.00055},{z:[.10,.18,.40],h:[.92,.66,.46],g:[1,.62,.32],cloud:.50,stars:.15,haze:.00075},{z:[.05,.24,.36],h:[.66,.82,.78],g:[1,.88,.62],cloud:.42,stars:0,haze:.0006},{z:[.13,.12,.32],h:[.78,.52,.58],g:[1,.55,.40],cloud:.45,stars:.35,haze:.0007}],
  gas:[{z:[.24,.27,.42],h:[.98,.76,.50],g:[1,.72,.40],cloud:.35,stars:.2,haze:.0010},{z:[.07,.14,.33],h:[.68,.76,.86],g:[1,.86,.68],cloud:.30,stars:.3,haze:.0009},{z:[.22,.12,.26],h:[.92,.60,.52],g:[1,.60,.40],cloud:.38,stars:.3,haze:.0010},{z:[.05,.22,.25],h:[.74,.86,.76],g:[1,.90,.66],cloud:.30,stars:.15,haze:.0010}],
  desert:[{z:[.17,.27,.45],h:[.93,.74,.52],g:[1,.78,.48],cloud:.18,stars:0,haze:.0007},{z:[.34,.22,.20],h:[.90,.58,.38],g:[1,.72,.50],cloud:.14,stars:.1,haze:.0009},{z:[.11,.15,.33],h:[.95,.56,.36],g:[1,.52,.25],cloud:.30,stars:.3,haze:.0007},{z:[.24,.33,.44],h:[.88,.80,.66],g:[1,.88,.66],cloud:.10,stars:0,haze:.0006}],
  ice:[{z:[.07,.20,.46],h:[.72,.83,.92],g:[1,.88,.72],cloud:.32,stars:0,haze:.0006},{z:[.035,.07,.20],h:[.62,.55,.66],g:[1,.62,.45],cloud:.25,stars:.7,haze:.0006,aurora:1},{z:[.06,.16,.26],h:[.86,.80,.74],g:[1,.78,.55],cloud:.40,stars:.1,haze:.0008}],
  lava:[{z:[.030,.026,.05],h:[.40,.17,.085],g:[1,.48,.20],cloud:.40,stars:.6,haze:.0005},{z:[.06,.055,.085],h:[.50,.32,.22],g:[1,.60,.32],cloud:.5,stars:.35,haze:.0006},{z:[.025,.03,.075],h:[.42,.24,.26],g:[1,.50,.28],cloud:.35,stars:.8,haze:.0005}],
  rock:[{z:[.004,.006,.014],h:[.10,.12,.17],g:[1,.90,.76],cloud:0,stars:1,haze:.00012},{z:[.010,.012,.030],h:[.30,.22,.18],g:[1,.74,.50],cloud:.08,stars:.9,haze:.00028},{z:[.02,.035,.075],h:[.34,.38,.44],g:[1,.86,.70],cloud:.10,stars:.7,haze:.0003}] };

/* Ground colours: low, high, rock face, accent. */
const LANDS = {
  ocean:[[[.40,.34,.23],[.085,.13,.045],[.20,.18,.15],[.05,.20,.24]],[[.50,.45,.36],[.13,.14,.05],[.27,.23,.18],[.03,.23,.25]],[[.12,.115,.11],[.10,.15,.06],[.14,.13,.13],[.03,.13,.20]],[[.52,.40,.30],[.17,.10,.09],[.28,.19,.16],[.05,.16,.24]]],
  gas:[[[.93,.80,.62],[1,.95,.86],[.72,.48,.32],[0,0,0]],[[.62,.70,.82],[.95,.97,1],[.34,.44,.62],[0,0,0]],[[.86,.62,.58],[1,.90,.84],[.56,.32,.36],[0,0,0]],[[.62,.80,.74],[.96,1,.94],[.28,.50,.50],[0,0,0]]],
  desert:[[[.56,.36,.20],[.64,.45,.27],[.36,.18,.10],[0,0,0]],[[.47,.23,.12],[.56,.31,.17],[.28,.12,.075],[0,0,0]],[[.68,.57,.42],[.74,.66,.52],[.46,.34,.23],[0,0,0]],[[.50,.33,.26],[.62,.47,.38],[.30,.17,.14],[0,0,0]]],
  ice:[[[.72,.80,.87],[.93,.95,.98],[.21,.24,.28],[.20,.48,.62]],[[.78,.81,.85],[.96,.95,.94],[.30,.26,.24],[.28,.50,.56]]],
  lava:[[[.016,.015,.017],[.040,.036,.036],[.022,.020,.021],[1,.22,.025]],[[.026,.020,.019],[.060,.047,.042],[.028,.023,.022],[1,.30,.04]]],
  rock:[[[.30,.29,.275],[.40,.385,.365],[.20,.19,.185],[0,0,0]],[[.34,.28,.225],[.45,.38,.31],[.22,.17,.14],[0,0,0]],[[.20,.205,.215],[.33,.335,.345],[.13,.13,.14],[0,0,0]]] };

export const FORMS = ['halo','sails','spire','canopy','dome','terraces','arches'];
export const FORM_NAMES = {halo:'The Halo', sails:'The Sails', spire:'The Spire', canopy:'The Canopy', dome:'The Glass Garden', terraces:'The Terraces', arches:'The Long Arches'};
const LANDFORMS = {ocean:['peaks','isles','cliffs'], gas:['clouds','towers'], desert:['dunes','mesas','ranges'], ice:['peaks','glacier','cliffs'], lava:['shield','ranges'], rock:['craters','ranges','mesas']};
const METALS = [[.83,.60,.27],[.88,.70,.40],[.72,.46,.22],[.93,.80,.58]];           // gold, pale gold, bronze, champagne
const STONES = [[.86,.82,.75],[.90,.885,.86],[.82,.755,.66],[.87,.80,.755]];       // ivory, white, sand, blush
const ACCENTS = [[.16,.095,.055],[.24,.155,.095],[.09,.075,.07],[.20,.13,.10]];    // walnut, chestnut, umber, cocoa

export const PLACES = ['Community Market','Craft and Design','Technology','Food and Culture','Health and Wellness','Professionals','Innovation','Global Trade','Creators','Planet Services'];

export function design(p){
  const H = hash(p.name), r = rng(H), pick = a => a[Math.floor(r() * a.length) % a.length], look = SKIES[p.look] ? p.look : 'ocean';
  const cls = (KNOWN.find(k => k[0].test(p.name)) || [])[1] || 'MKKGGGFFA'[Math.floor(rng(hash(p.star || p.name))() * 9)];
  const sky = pick(SKIES[look]), land = pick(LANDS[look]).map(c => c.map(v => v * lerp(.9, 1.1, r()))), landform = pick(LANDFORMS[look]);
  const form = FORMS[H % FORMS.length], hall = pick(FORMS.filter(f => f !== form && f !== 'spire' && f !== 'halo'));
  const plan = pick(['crescent','avenue','ring']), side = r() < .5 ? -1 : 1;
  const el = lerp(look === 'lava' ? 9 : 14, 40, Math.pow(r(), 1.5)) * Math.PI / 180, az = side * lerp(1.30, 2.45, r());
  /* azimuth 0 looks from the plaza to the landmark; the sun stands to the side or behind you, so the landmark is lit */
  const sun = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)], low = 1 - Math.min(1, el / .6);
  const tint = SUNS[cls].map((v, i) => v * [1, 1 - .12 * low, 1 - .26 * low][i] * .72 + .28 * [1, .93, .84][i]);
  const plazaR = lerp(38, 46, r());
  const sites = [{id:'plaza', x:0, z:0, r:plazaR}, {id:'landmark', x:0, z:-(plazaR + 56), r:lerp(43, 50, r())}, {id:'hall', x:side * (plazaR + 25), z:-lerp(26, 42, r()), r:19}, {id:'portal', x:-side * (plazaR + 21), z:-lerp(18, 38, r()), r:13}];
  const paths = sites.slice(1).map(s => ({x0:0, z0:0, x1:s.x, z1:s.z, w:s.id === 'landmark' ? 9 : 4.5}));
  const bays = []; for(let i = 0; i < 10; i++){ const s = i < 5 ? -1 : 1, k = i % 5; let a, x, z;
    if(plan === 'ring'){ a = Math.PI / 2 + s * (Math.PI * .5 + (k - 2) * .46); x = Math.cos(a) * (plazaR - 7); z = Math.sin(a) * (plazaR - 7); x = s * Math.abs(x); }
    else if(plan === 'avenue'){ x = s * 21; z = -25 + k * 12.5; if(Math.hypot(x, z) > plazaR - 5) x = s * Math.sqrt((plazaR - 5) ** 2 - z * z); }
    else { a = (k - 2) * .40 + .22; x = s * Math.cos(a) * (plazaR - 7); z = Math.sin(a) * (plazaR - 7); }
    const face = plan === 'avenue' ? Math.atan2(-s, 0) : Math.atan2(-x, -z); bays.push({x, z, face, name:PLACES[i]}); }
  return {seed:H, name:p.name, look, cls, sky, land, landform, form, hall, plan, side, sun, tint, sunPower:lerp(3.4, 4.6, r()) * (look === 'lava' ? .8 : 1),
    metal:pick(METALS), stone:pick(STONES), accent:pick(ACCENTS), panel:[pick([1.2,1.8,2.4]), pick([2.4,3.2,3.6])], sites, paths, bays,
    size:lerp(.9, 1.1, r()), count:r(), twist:r() * 2 - 1, slim:r(), lean:r(), roof:pick(['disc','petal','vault']), lamp:pick(['stem','blade','arc']), centre:pick(['pool','garden','rings']), green:look === 'ocean' ? 1 : look === 'gas' ? .8 : .55, leaf:pick([[1,1,1],[1.15,1.02,.7],[.8,1,.9],[1.35,.85,.62]])};
}
export const signature = d => [d.look, d.landform, d.form, d.hall, d.plan, d.side, d.roof, d.centre, d.lamp, d.cls, d.sky.z, d.stone, d.metal, d.sun.map(v => v.toFixed(2)), d.size.toFixed(2), d.count.toFixed(2)].join('|');

/* distance outside the paved ground, in metres: 0 when standing on it */
export function offPaving(d, x, z){ let m = 1e9; for(const s of d.sites) m = Math.min(m, Math.hypot(x - s.x, z - s.z) - s.r);
  for(const p of d.paths){ const dx = p.x1 - p.x0, dz = p.z1 - p.z0, t = Math.max(0, Math.min(1, ((x - p.x0) * dx + (z - p.z0) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - p.x0 - dx * t, z - p.z0 - dz * t) - p.w / 2); } return Math.max(0, m); }
