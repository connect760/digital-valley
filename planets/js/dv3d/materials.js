/* DV-VQX material library: physically based presets.
   PlayCanvas StandardMaterial (metalness workflow) is a Cook-Torrance BRDF with a GGX microfacet distribution,
   Smith visibility and Fresnel-Schlick, energy-conserving between diffuse and specular, lit by image-based
   lighting from the active reflection probe (scene.envAtlas). Metal base colours below are the measured F0
   reflectances (linear) converted to sRGB. All textures are generated procedurally at start-up (no downloads). */
import { K, mat, ctex, normalFromHeight, rng, speckle } from '../kit.js';
const pc = window.pc;
const cache = new Map();
const once = (k, f) => cache.has(k) ? cache.get(k) : (cache.set(k, f()), cache.get(k));
const hi = () => K.quality === 'high';

/* ---------- procedural texture painters ---------- */
function veins(g, w, h, seed, base, vein, n = 7) {
  g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed);
  for (let k = 0; k < n; k++) { let x = r() * w, y = 0, a = .6 + r() * .9; g.strokeStyle = vein; g.globalAlpha = .12 + r() * .3; g.lineWidth = .6 + r() * 2.2; g.beginPath(); g.moveTo(x, y);
    while (y < h) { a += (r() - .5) * .5; x += Math.cos(a) * 9; y += Math.abs(Math.sin(a)) * 9 + 2; g.lineTo((x + w) % w, y); } g.stroke();
    for (let b = 0; b < 3; b++) { g.globalAlpha = .06; g.lineWidth = 6 + r() * 10; g.stroke(); } }
  g.globalAlpha = 1; speckle(g, w, h, rng(seed + 1), 'rgba(0,0,0,0)', .05, 4000);
}
const T = {
  marble: () => once('t-marble', () => ctex(1024, 1024, (g, w, h) => veins(g, w, h, 4, '#ecebe7', '#6e6a66', 11), { key: 'marble' })),
  marbleWarm: () => once('t-marbleW', () => ctex(1024, 1024, (g, w, h) => veins(g, w, h, 8, '#e9dfcf', '#8a6a48', 9), { key: 'marbleW' })),
  blackStone: () => once('t-blk', () => ctex(512, 512, (g, w, h) => { speckle(g, w, h, rng(5), '#16171a', .25, 30000); veins(g, w, h, 9, 'rgba(0,0,0,0)', '#cfcfcf', 3); }, { key: 'blkstone' })),
  concrete: () => once('t-conc', () => ctex(512, 512, (g, w, h) => speckle(g, w, h, rng(6), '#8b8984', .22, 40000), { key: 'concrete' })),
  concreteN: () => once('t-concN', () => normalFromHeight(256, 256, (g, w, h) => speckle(g, w, h, rng(7), '#808080', .6, 12000), 1.6, 'concrete-n')),
  wood: () => once('t-wood', () => ctex(512, 1024, (g, w, h) => { const r = rng(12); g.fillStyle = '#4a2b17'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 2) { const v = Math.sin(x * .07 + Math.sin(x * .013) * 6) * .5 + .5; g.fillStyle = `rgba(${120 + v * 50 | 0},${70 + v * 30 | 0},${36 + v * 14 | 0},${.18 + r() * .1})`; g.fillRect(x, 0, 2, h); }
    for (let k = 0; k < 900; k++) { g.fillStyle = 'rgba(20,10,4,.18)'; g.fillRect(r() * w, r() * h, 1, 6 + r() * 30); } }, { key: 'walnut' })),
  leatherN: () => once('t-leaN', () => normalFromHeight(256, 256, (g, w, h) => { const r = rng(3); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 100 + r() * 80 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(r() * w, r() * h, .6 + r() * 1.6, 0, 7); g.fill(); } }, 3, 'leather-grain')),
  waterN: () => once('t-watN', () => normalFromHeight(256, 256, (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 128 + 50 * Math.sin(x * .12 + Math.sin(y * .07) * 2) * Math.cos(y * .09 + Math.sin(x * .05)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 1, 1); } }, 2, 'water-n')),
  brushedN: () => once('t-brN', () => normalFromHeight(256, 256, (g, w, h) => { const r = rng(14); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) { const v = 110 + r() * 40 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, w, 1); } }, 1.2, 'brushed-n')),
};

/* ---------- presets (spec list of 14) ---------- */
export const PRESET = {
  // 1. architectural glass: thin, low-iron tint, strong Fresnel reflection; blended, not depth-writing
  glass: () => once('glass', () => mat({ glass: .2, c: '#9fb6bf', noCache: true })),
  // 2-5. metals: F0 from measured reflectance, near-mirror gloss; brushed metal uses an anisotropic stretch
  chrome: () => once('chrome', () => mat({ c: '#e6e7e9', m: 1, g: .96 })),
  gold: () => once('gold', () => mat({ c: '#f5d08a', m: 1, g: .9 })),
  platinum: () => once('plat', () => mat({ c: '#d6d1c9', m: 1, g: .9 })),
  silver: () => once('silver', () => mat({ c: '#fbf9f3', m: 1, g: .93 })),
  brass: () => once('brass', () => mat({ c: '#d6b36c', m: 1, g: .82 })),
  bronze: () => once('bronze', () => mat({ c: '#4a3424', m: 1, g: .62 })),
  // 6. diamond: see diamondMaterial() below
  // 7-8. stone: marble keeps a high gloss with visible veining; polished black stone
  marble: (tile = [1, 1]) => mat({ map: T.marble(), g: .9, m: 0, cc: hi() ? .35 : 0, tile, noCache: true }),
  marbleWarm: (tile = [1, 1]) => mat({ map: T.marbleWarm(), g: .88, m: 0, tile, noCache: true }),
  polishedStone: (tile = [1, 1]) => mat({ map: T.blackStone(), g: .88, m: 0, tile, noCache: true }),
  // 9. leather: grain normal map and a soft sheen lobe
  leather: (c = '#6b3a22') => once('lea' + c, () => mat({ c, g: .45, sheen: '#a8714d', nmap: T.leatherN(), bump: .6 })),
  // 10. wood: walnut with a clear coat
  wood: (tile = [1, 1]) => mat({ map: T.wood(), g: .55, cc: .6, tile, noCache: true }),
  // 11. fabric / velvet: low gloss and a strong sheen
  velvet: (c = '#141019', s = '#4a3a58') => once('vel' + c, () => mat({ c, g: .18, sheen: s })),
  fabric: (c = '#2a2c33') => once('fab' + c, () => mat({ c, g: .22, sheen: '#5a5e68' })),
  // 12. concrete
  concrete: (tile = [1, 1]) => mat({ map: T.concrete(), nmap: T.concreteN(), g: .28, tile, noCache: true }),
  // 13. water: dark, mirror-gloss, rippled normal
  water: () => once('water', () => mat({ c: '#1d3a46', g: .97, m: .05, nmap: T.waterN(), bump: .4, op: .88 })),
  // 14. brushed metal
  brushed: () => once('brushed', () => { const m = mat({ c: '#b7bbc0', m: 1, g: .7, nmap: T.brushedN(), bump: .3, noCache: true }); try { m.anisotropy = .7; m.update(); } catch (e) {} return m; }),
  paint: (c) => once('paint' + c, () => mat({ c, m: .35, g: .78, cc: 1 })),
  black: () => once('black', () => mat({ c: '#0b0c0e', g: .35 })),
};

/* Diamond: approximation, documented.
   Real diamonds need path tracing of internal reflections. In real time we use: an accurate round-brilliant
   mesh (57 facets at ideal-cut proportions), refraction with index 2.42 sampled from the probe or the scene
   behind, chromatic dispersion, flat facet normals so each facet flashes, high specular, and additive
   sparkle sprites (scintillation) that fire when a facet faces a light. Limitations: no multiple internal
   bounces, no physically exact fire, no contact caustics. */
export function diamondMaterial(dynamic = false) {
  return once('diamond' + dynamic, () => {
    const m = new pc.StandardMaterial();
    m.useMetalness = true; m.metalness = 0; m.gloss = 1; m.diffuse = new pc.Color(1, 1, 1);
    m.refraction = 1; m.refractionIndex = 1 / 2.42; m.thickness = .5; m.dispersion = hi() ? 8 : 0;
    m.useDynamicRefraction = dynamic; m.specularityFactor = 1; m.reflectivity = 1;
    m.blendType = pc.BLEND_NONE; m.depthWrite = true;
    m.update(); return m;
  });
}

/* Jewellery materials can carry their own reflection probe (the lighting a jeweller designs for stones and metal);
   this swaps it for every jewellery material at once: showroom, studio or daylight. */
export function setJewelEnv(atlas) {
  if (K.quality === 'low') return;   // without the HDR post chain the bright jeweller probe clips to white on low-end devices
  for (const m of [diamondMaterial(false), PRESET.platinum(), PRESET.gold(), PRESET.silver()]) { m.envAtlas = atlas; m.update(); }
}
