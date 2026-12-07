/* Showcase products at real-world scale (metres). Fictional demo pieces of the demo brand "Halvane".
   Built from code: brilliant-cut stones, lathe-turned settings, torus bands and chain links. */
import { K, ent, prim, meshEnt, mat, ctex, latheMesh, torusMesh } from '../kit.js';
import { PRESET, diamondMaterial } from './materials.js';
import { brilliantMesh, sparkles } from './gem.js';
const pc = window.pc;

function stone(parent, d, pos, rot) { const e = meshEnt('diamond', parent, brilliantMesh(), diamondMaterial(), pos, rot, false); e.setLocalScale(d, d, d); return e; }
function prongs(parent, n, r, y0, y1, m, w) { for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2; prim('cylinder', parent, [Math.cos(a) * r, (y0 + y1) / 2, Math.sin(a) * r], [w, y1 - y0, w], m, [Math.sin(a) * 9, 0, -Math.cos(a) * 9], false); } }

/* solitaire: 6.5 mm stone (about 1 ct) on a six-prong cathedral setting, 2 mm band, inner diameter 17 mm */
export function solitaire(parent, metal = 'platinum') {
  const root = ent('solitaire', parent), M = PRESET[metal]();
  const band = meshEnt('band', root, torusMesh(.0095, .0011, 360, 128, 24), M, [0, 0, 0], [90, 0, 0]); band.setLocalScale(1, 1, 1.4);
  meshEnt('setting', root, latheMesh([[.0006, .0088], [.0018, .0096], [.0028, .0112], [.0031, .0118], [.0029, .012]], 64), M, [0, 0, 0], null, false);
  prongs(root, 6, .0031, .0112, .0142, M, .00055);
  const s = stone(root, .0065, [0, .0139, 0]);
  const sp = sparkles(s, 1, 12);
  return { root, focus: [0, .008, 0], dist: .075, spark: sp, name: 'Solitaire ring' };
}
export function pendant(parent) {
  const root = ent('pendant', parent), M = PRESET.platinum();
  stone(root, .008, [0, 0, 0], [180, 0, 0]);
  meshEnt('cup', root, latheMesh([[.0005, .004], [.0036, .004], [.0042, .0026]], 48), M, [0, 0, 0], [180, 0, 0], false);
  meshEnt('bail', root, torusMesh(.0016, .0004, 360, 24, 8), M, [0, .0068, 0], [0, 90, 0], false);
  const link = torusMesh(.0009, .00022, 360, 12, 6);
  for (let i = 0; i < 90; i++) { const a = -Math.PI * .93 + i / 89 * Math.PI * 1.86, x = Math.sin(a) * .06, y = .0085 + (1 - Math.cos(a)) * .06; meshEnt('link', root, link, M, [x, y, 0], [0, i % 2 ? 90 : 0, a * 57.3], false); }
  return { root, focus: [0, .02, 0], dist: .14, name: 'Drop pendant' };
}
export function studs(parent) {
  const root = ent('studs', parent), M = PRESET.platinum();
  for (const x of [-.008, .008]) { const s = ent('stud', root, [x, 0, 0]); stone(s, .005, [0, 0, 0], [90, 0, 0]);
    meshEnt('basket', s, latheMesh([[.0004, -.0028], [.0022, -.0006], [.0026, 0]], 32), M, [0, 0, 0], [90, 0, 0], false); }
  return { root, focus: [0, 0, 0], dist: .06, name: 'Stud earrings' };
}
export function bracelet(parent) {
  const root = ent('bracelet', parent), M = PRESET.platinum(), n = 46;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a) * .029, z = Math.sin(a) * .029;
    const c = ent('link', root, [x, 0, z]); c.setLocalEulerAngles(0, -a * 57.3, 0);
    prim('box', c, [0, 0, 0], [.0016, .0024, .0034], M, null, false); stone(c, .0028, [.0011, 0, 0], [0, 0, -90]); }
  return { root, focus: [0, 0, 0], dist: .13, name: 'Line bracelet' };
}
/* dress watch: 39 mm steel case, domed crystal, applied indices, dauphine hands, alligator-texture strap */
export function watch(parent) {
  const root = ent('watch', parent), steel = PRESET.silver(), s = .001;
  const dial = ctex(512, 512, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#f3efe6'); gr.addColorStop(1, '#ddd6c6'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.translate(w / 2, h / 2); g.strokeStyle = 'rgba(60,50,40,.18)'; for (let r = 30; r < 240; r += 3) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
    for (let i = 0; i < 60; i++) { g.save(); g.rotate(i / 60 * Math.PI * 2); g.fillStyle = '#3a3532'; g.fillRect(-1, -236, 2, 10); g.restore(); }
    g.fillStyle = '#2a2622'; g.font = '400 30px Georgia, serif'; g.textAlign = 'center'; g.fillText('HALVANE', 0, -80); g.font = '500 16px Inter, sans-serif'; g.fillText('DEMO · AUTOMATIC', 0, 100); }, { repeat: false, key: 'watchdial' });
  meshEnt('case', root, latheMesh([[0, -4.2 * s], [16 * s, -4.2 * s], [19.2 * s, -2.8 * s], [19.6 * s, 0], [19.4 * s, 2.4 * s], [18.2 * s, 3.6 * s], [17.2 * s, 3.8 * s]], 96), steel, [0, 0, 0], [90, 0, 0]);
  prim('cylinder', root, [0, 0, 3.2 * s], [34 * s, .2 * s, 34 * s], mat({ map: dial, g: .6, noCache: true }), [90, 0, 0], false);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const e = prim('box', root, [Math.sin(a) * 14 * s, Math.cos(a) * 14 * s, 3.5 * s], [i % 3 ? .9 * s : 1.6 * s, 4 * s, .5 * s], PRESET.gold(), null, false); e.setLocalEulerAngles(0, 0, -a * 57.3); }
  const hand = (len, w, deg, z) => { const p = ent('hand', root, [0, 0, z]); p.setLocalEulerAngles(0, 0, deg); prim('box', p, [0, len / 2, 0], [w, len, .3 * s], PRESET.gold(), null, false); };
  hand(10 * s, 1.4 * s, -62, 3.9 * s); hand(15 * s, 1 * s, 148, 4.2 * s); hand(16 * s, .25 * s, 28, 4.5 * s);
  meshEnt('crystal', root, latheMesh([[0, 4.6 * s], [10 * s, 4.4 * s], [16 * s, 4 * s], [17.2 * s, 3.6 * s]], 64), mat({ glass: .08 }), [0, 0, 0], [90, 0, 0], false);
  prim('cylinder', root, [20.8 * s, 0, 0], [5 * s, 3 * s, 5 * s], steel, [0, 0, 90], false);
  for (const y of [1, -1]) for (const x of [1, -1]) prim('box', root, [x * 9 * s, y * 21 * s, -1 * s], [4 * s, 7 * s, 4 * s], steel, [y * -10, 0, 0], false);
  const strap = PRESET.leather('#2b1c14');
  for (const y of [1, -1]) { prim('box', root, [0, y * 34 * s, -2 * s], [19 * s, 24 * s, 3.4 * s], strap, null, false); }
  return { root, focus: [0, 0, 0], dist: .12, name: 'Dress watch' };
}
/* halo ring: 1 ct centre stone ringed by 16 small brilliants, pavé shoulders */
export function halo(parent, metal = 'platinum') {
  const r = solitaire(parent, metal), M = PRESET[metal]();
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; stone(r.root, .0013, [Math.cos(a) * .0046, .0126, Math.sin(a) * .0046]); }
  for (const sd of [-1, 1]) for (let k = 0; k < 5; k++) { const a = sd * (.42 + k * .12); stone(r.root, .0011, [Math.sin(a) * .0106, Math.cos(a) * .0106, 0], [0, 0, -a * 57.3]); }   // pavé shoulders
  return { ...r, name: 'Halo ring' };
}
/* eternity band: 22 brilliants all the way round a 2.4 mm band */
export function eternity(parent, metal = 'platinum') {
  const root = ent('eternity', parent), M = PRESET[metal]();
  meshEnt('band', root, torusMesh(.0092, .0012, 360, 96, 16), M, [0, 0, 0], [90, 0, 0]);
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; const h = ent('s', root, [Math.sin(a) * .0102, Math.cos(a) * .0102, 0]); h.setLocalEulerAngles(0, 0, -a * 57.3); stone(h, .0021, [0, .0002, 0]); }
  return { root, focus: [0, 0, 0], dist: .07, name: 'Eternity band' };
}
export const BUILD = { solitaire, pendant, studs, bracelet, watch, halo, eternity };
