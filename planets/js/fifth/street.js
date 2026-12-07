/* Streetscape: asphalt with lane markings and crosswalks, granite curbs, slab pavements, tree pits with grates,
   street trees with alpha-card foliage, lanterns, planters, bollards, a bus shelter and traffic signals. */
import { K, ent, prim, mat, ctex, normalFromHeight, rng, speckle, wbox, meshEnt, latheMesh, sign, batched, lod } from '../kit.js';
import { PRESET } from './materials.js';
const pc = window.pc;
export const ROAD = 8.5, WALK = 7, LINE = ROAD + WALK;   // building line at |x| = 15.5
export const LAMPS = [];                                 // lantern materials, dimmed by lighting presets
let lampMat = null;

function asphaltMat(tileLen) {
  const t = ctex(1024, 1024, (g, w, h) => { speckle(g, w, h, rng(11), '#434448', .2, 70000); g.fillStyle = 'rgba(0,0,0,.14)'; const r = rng(3); for (let i = 0; i < 50; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, 30 + r() * 90, 10 + r() * 30, r() * 3, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 25; i++) g.fillRect(r() * w, r() * h, 2 + r() * 3, 40 + r() * 140); }, { key: 'asphalt2' });
  const n = normalFromHeight(256, 256, (g, w, h) => speckle(g, w, h, rng(12), '#808080', .7, 18000), 2.2, 'asphalt2-n');
  const gl = ctex(256, 256, (g, w, h) => { speckle(g, w, h, rng(13), '#4a4a4a', .3, 6000); g.fillStyle = 'rgba(255,255,255,.35)'; const r = rng(4); for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 30, 6 + r() * 14, 0, 0, 7); g.fill(); } }, { srgb: false, key: 'asphalt2-g' });
  return mat({ map: t, nmap: n, bump: .7, gmap: gl, g: .42, tile: [1, 1], noCache: true });
}
function paverMat() {
  const t = ctex(1024, 1024, (g, w, h) => { const r = rng(21); speckle(g, w, h, r, '#9d978d', .12, 30000);
    for (let y = 0; y < h; y += 128) for (let x = 0; x < w; x += 256) { const v = (r() - .5) * 18; g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 255})`; g.fillRect(x, y, 256, 128); }
    g.strokeStyle = 'rgba(50,46,40,.55)'; g.lineWidth = 3; for (let y = 0; y <= h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let y = 0; y < h; y += 128) for (let x = 0; x <= w; x += 256) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 128); g.stroke(); } }, { key: 'pavers2' });
  const n = normalFromHeight(256, 256, (g, w, h) => { g.fillStyle = '#a0a0a0'; g.fillRect(0, 0, w, h); g.fillStyle = '#404040'; for (let y = 0; y <= h; y += 32) g.fillRect(0, y - 1, w, 2); for (let y = 0; y < h; y += 32) for (let x = 0; x <= w; x += 64) g.fillRect(x - 1, y, 2, 32); }, 3, 'pavers2-n');
  return mat({ map: t, nmap: n, bump: .6, g: .38, tile: [1, 1], noCache: true });
}
function stripes(parent, x, z, w, len, alongX, n = 8) { // zebra crosswalk
  const m = mat({ c: '#c9c5bc', g: .22 });
  for (let i = 0; i < n; i++) { const o = -w / 2 + (i + .5) * w / n; alongX ? wbox(parent, [x + o, .012, z], [w / n * .55, .02, len], m, { shadows: false }) : wbox(parent, [x, .012, z + o], [len, .02, w / n * .55], m, { shadows: false }); }
}

/* foliage: alpha-tested leaf clusters on crossed cards */
let leafMat = null;
function leaves() {
  if (leafMat) return leafMat;
  const t = ctex(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const r = rng(8);
    for (let i = 0; i < 900; i++) { const a = r() * Math.PI * 2, d = Math.pow(r(), .6) * w * .46, x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d * .85; const s = 7 + r() * 9, v = .55 + r() * .45;
      g.fillStyle = `rgb(${46 * v | 0},${78 * v | 0},${36 * v | 0})`; g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.beginPath(); g.ellipse(0, 0, s, s * .45, 0, 0, 7); g.fill(); g.restore(); } }, { repeat: false, key: 'leaves' });
  const m = new pc.StandardMaterial(); m.diffuseMap = t; m.opacityMap = t; m.opacityMapChannel = 'a'; m.alphaTest = .45; m.cull = pc.CULLFACE_NONE; m.useMetalness = true; m.metalness = 0; m.gloss = .3;
  m.useSheen = true; m.sheen = new pc.Color(.25, .35, .15); m.update(); return leafMat = m;
}
function tree(parent, x, z, seed) {
  const t = ent('tree', parent, [x, 0, z]), r = rng(seed);
  wbox(t, [0, .02, 0], [1.6, .04, 1.6], mat({ c: '#1a1a1a', m: .8, g: .4 }), { shadows: false });          // iron grate
  const bark = mat({ c: '#6d6458', g: .25 });
  meshEnt('trunk', t, latheMesh([[.2, 0], [.16, 1.5], [.13, 3], [.08, 4.6]], 10), bark, [0, 0, 0]);
  for (let k = 0; k < 4; k++) { const a = k * 1.7 + r(); prim('cylinder', t, [Math.cos(a) * .5, 3.8, Math.sin(a) * .5], [.07, 1.6, .07], bark, [Math.sin(a) * 35, 0, -Math.cos(a) * 35], false); }
  const near = ent('near', t), far = ent('far', t);
  for (let k = 0; k < 9; k++) { const c = ent('clump', near, [(r() - .5) * 2.8, 4.4 + r() * 2.4, (r() - .5) * 2.8]); const s = 1.6 + r() * 1.1;
    for (let j = 0; j < 3; j++) prim('plane', c, [0, 0, 0], [s, 1, s], leaves(), [90, j * 60 + r() * 30, (r() - .5) * 30], true); }
  prim('sphere', far, [0, 5.4, 0], [3.6, 3, 3.6], mat({ c: '#33502a', g: .2 }));
  lod(near, far, [x, 5, z], 60);
  return t;
}
/* lantern: tapered fluted pole, bronze finish, glass lantern with warm emitter (original design) */
function lantern(parent, x, z, face) {
  const l = ent('lamp', parent, [x, 0, z]), M = PRESET.bronze();
  meshEnt('pole', l, latheMesh([[.2, 0], [.2, .5], [.13, .7], [.09, 2.5], [.075, 5.2], [.1, 5.4]], 12), M, [0, 0, 0]);
  wbox(l, [face * .55, 5.5, 0], [1.2, .08, .08], M, { shadows: false });
  const head = ent('head', l, [face * 1.1, 5.1, 0]);
  meshEnt('cap', head, latheMesh([[.06, .55], [.32, .4], [.26, .3]], 16), M, [0, 0, 0], null, false);
  if (!lampMat) { lampMat = mat({ unlit: true, e: '#ffd7a0', ei: 1, noCache: true }); LAMPS.push(lampMat); }
  meshEnt('globe', head, latheMesh([[.06, -.25], [.22, -.05], [.24, .15], [.22, .3]], 16), lampMat, [0, 0, 0], null, false);
  return { l, light: [x + face * 1.1, 4.9, z] };
}
function signal(parent, x, z, rotY) { // traffic signal pole with two heads; heads are returned for animation
  const s = ent('signal', parent, [x, 0, z], rotY), M = mat({ c: '#1e2124', m: .7, g: .5 });
  prim('cylinder', s, [0, 3, 0], [.18, 6, .18], M); wbox(s, [2.4, 5.8, 0], [4.8, .14, .14], M, { shadows: false });
  const heads = [];
  for (const [hx, hy] of [[3.6, 5.2], [0, 3.2]]) { const h = ent('head', s, [hx, hy, .15]); wbox(h, [0, 0, 0], [.36, 1.05, .3], M, { shadows: false });
    const lamps = ['#ff3b2f', '#ffb21c', '#38e07a'].map((c, i) => { const m = mat({ unlit: true, e: c, ei: .05, noCache: true }); prim('cylinder', h, [0, .32 - i * .32, .16], [.22, .04, .22], m, [90, 0, 0], false); return m; }); heads.push(lamps); }
  return heads;
}

export function buildStreet(root, { z0, z1, crossings }) {
  const len = z1 - z0, cz = (z0 + z1) / 2;
  const asphalt = asphaltMat(), paver = paverMat(), curb = PRESET.polishedStone([.5, .5]);
  const g = ent('street', root);
  wbox(g, [0, -.06, cz], [ROAD * 2, .12, len], asphalt, { texel: 12 });
  for (const C of crossings) wbox(g, [0, -.059, C.z], [220, .12, C.w], asphalt, { texel: 12 });
  // lane lines (white dashed) and crosswalks
  const line = mat({ c: '#d2cec5', g: .25 });
  for (const lx of [-4.25, 0, 4.25]) for (let z = z0; z < z1; z += 9) { if (crossings.some(C => Math.abs(z - C.z) < C.w / 2 + 3)) continue; wbox(g, [lx, .012, z], [.14, .02, 3.2], line, { shadows: false }); }
  for (const C of crossings) { stripes(g, 0, C.z + C.w / 2 - 2, ROAD * 2 - 1, 3.4, true, 11); stripes(g, 0, C.z - C.w / 2 + 2, ROAD * 2 - 1, 3.4, true, 11);
    for (const s of [-1, 1]) stripes(g, s * (ROAD + WALK / 2), C.z, C.w - 14, 3.4, false, 6);
    wbox(g, [0, .012, C.z - C.w / 2 - .6], [ROAD * 2, .02, .4], line, { shadows: false }); }
  // pavements and curbs between crossings (and along the cross streets)
  const blocks = []; let zs = z0; for (const C of [...crossings].sort((a, b) => a.z - b.z)) { blocks.push([zs, C.z - C.w / 2]); zs = C.z + C.w / 2; } blocks.push([zs, z1]);
  for (const [a, b] of blocks) for (const s of [-1, 1]) {
    wbox(g, [s * (ROAD + WALK / 2), .075, (a + b) / 2], [WALK, .15, b - a], paver, { texel: 4 });
    wbox(g, [s * (ROAD + .15), .08, (a + b) / 2], [.3, .16, b - a], curb, { texel: 2 });
    for (const e of [a, b]) if (e !== z0 && e !== z1) { const zc = e + (e === a ? -3.5 : 3.5); wbox(g, [s * (LINE + 25), .075, zc], [50 + 1.4, .15, 7], paver, { texel: 4 }); wbox(g, [s * (LINE + 25), .08, zc + (e === a ? -3.65 : 3.65)], [50, .16, .3], curb, { texel: 2 }); }
  }
  wbox(g, [0, -.3, cz], [600, .3, len + 200], mat({ c: '#151517', g: .2 }), { shadows: false });
  batched(g);
  // furniture: lanterns, trees, planters, bollards
  const furn = ent('furniture', root), lights = [];
  for (const [a, b] of blocks) for (const s of [-1, 1]) {
    for (let z = a + 6; z < b - 4; z += 20) lights.push(lantern(furn, s * (ROAD + .7), z, -s).light);
    for (let z = a + 16; z < b - 8; z += 20) tree(furn, s * (ROAD + 2.4), z, Math.round(z * 3 + s * 7));
    for (let z = a + 11; z < b - 8; z += 40) { const p = ent('planter', furn, [s * (ROAD + 2.2), 0, z]); wbox(p, [0, .45, 0], [1.1, .9, 2.4], curb, { texel: 2 }); for (let k = -1; k <= 1; k++) prim('sphere', p, [0, 1.05, k * .7], [.95, .7, .9], mat({ c: '#2b4626', g: .2, sheen: '#4d6e3a' })); }
  }
  batched(furn);
  // signals at the crossings
  const heads = [];
  for (const C of crossings) { heads.push({ ns: true, h: signal(furn, ROAD + .8, C.z + C.w / 2 + 1, 180) }, { ns: true, h: signal(furn, -ROAD - .8, C.z + C.w / 2 + 1, 180) },
    { ns: false, h: signal(furn, ROAD + .8, C.z - C.w / 2 - 1, 90) }, { ns: false, h: signal(furn, -ROAD - .8, C.z - C.w / 2 - 1, -90) }); }
  // street name signs (fictional cross streets)
  for (const C of crossings) sign(furn, 2.4, .5, (gg, w, h) => { gg.fillStyle = '#0f5a3a'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#fff'; gg.font = `600 ${h * .55}px Inter, sans-serif`; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(C.name, w / 2, h / 2); }, [ROAD + .8, 3.4, C.z + C.w / 2 + 1.25], 90, { back: 'opaque', glow: .8, px: 96 });
  return { lights, signals: heads };
}
