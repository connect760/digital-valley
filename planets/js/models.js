/* Procedural product models for the inspection stage and shop windows.
   Built from code (no downloaded assets). Units: 1 = 1 cm for jewellery, scaled by the caller. */
import { K, ent, prim, meshEnt, mat, ctex, gemMesh, latheMesh, torusMesh, normalFromHeight, rng } from './kit.js';
const pc = window.pc;

const gold = () => mat({ c: '#e7c06a', m: 1, g: .9 });
const whiteGold = () => mat({ c: '#e4e6ea', m: 1, g: .92 });
const steel = () => mat({ c: '#c9ccd1', m: 1, g: .82 });
const diamond = () => mat({ gem: true, c: '#ffffff' });

function prongs(parent, n, r, y0, y1, m) {
  for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2;
    prim('cylinder', parent, [Math.cos(a) * r, (y0 + y1) / 2, Math.sin(a) * r], [.06, y1 - y0, .06], m, [0, 0, (Math.cos(a) > 0 ? -1 : 1) * 8], false); }
}

export function ring(parent) {
  const root = ent('ring', parent);
  const band = meshEnt('band', root, torusMesh(.9, .085, 360, 96, 20), gold(), [0, 0, 0], [90, 0, 0]);
  band.setLocalScale(1, 1, 1.25);
  // setting: a small lathe cup holding the stone above the band
  meshEnt('setting', root, latheMesh([[.06, .82], [.2, .9], [.28, 1.05], [.3, 1.12], [.27, 1.14]], 48), whiteGold(), [0, 0, 0], null, false);
  prongs(root, 4, .3, 1.05, 1.42, whiteGold());
  const g = meshEnt('stone', root, gemMesh(.42, 16), diamond(), [0, 1.35, 0], null, false);
  return { root, focus: [0, .55, 0], dist: 4.2 };
}
export function pendant(parent) {
  const root = ent('pendant', parent);
  meshEnt('stone', root, gemMesh(.48, 16), diamond(), [0, 0, 0], [180, 0, 0], false);
  meshEnt('cup', root, latheMesh([[.05, .5], [.36, .5], [.5, .35], [.52, .3]], 48), whiteGold(), [0, -.1, 0], [180, 0, 0], false);
  meshEnt('bail', root, torusMesh(.16, .035, 360, 32, 10), whiteGold(), [0, .78, 0], [0, 90, 0], false);
  const chain = whiteGold(), link = torusMesh(.07, .016, 360, 16, 6);
  for (let i = 0; i < 70; i++) { const a = -Math.PI * .92 + i / 69 * Math.PI * 1.84, x = Math.sin(a) * 1.9, y = .95 + (1 - Math.cos(a)) * 1.9;
    meshEnt('link', root, link, chain, [x, y, 0], [0, i % 2 ? 90 : 0, a * 57.3], false); }
  return { root, focus: [0, 1.4, 0], dist: 6 };
}
export function studs(parent) {
  const root = ent('studs', parent);
  for (const x of [-.6, .6]) { const s = ent('stud', root, [x, 0, 0]);
    meshEnt('stone', s, gemMesh(.3, 16), diamond(), [0, 0, 0], [90, 0, 0], false);
    meshEnt('basket', s, latheMesh([[.05, -.35], [.26, -.12], [.3, -.05]], 32), whiteGold(), [0, 0, 0], [90, 0, 0], false);
    prim('cylinder', s, [0, 0, -.55], [.04, .5, .04], whiteGold(), [90, 0, 0], false); }
  return { root, focus: [0, 0, 0], dist: 3 };
}
export function watch(parent) {
  const root = ent('watch', parent);
  const dial = ctex(512, 512, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#203a5c'); gr.addColorStop(1, '#0c1626'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.translate(w / 2, h / 2);
    for (let i = 0; i < 60; i++) { g.save(); g.rotate(i / 60 * Math.PI * 2); g.fillStyle = i % 5 ? 'rgba(220,228,240,.55)' : '#e9eef6'; g.fillRect(-(i % 5 ? 1.5 : 5), -232, i % 5 ? 3 : 10, i % 5 ? 14 : 38); g.restore(); }
    g.fillStyle = '#e9eef6'; g.font = '600 22px Sora, sans-serif'; g.textAlign = 'center'; g.fillText('AUTOMATIC', 0, 90); g.font = '500 16px Inter, sans-serif'; g.fillStyle = 'rgba(233,238,246,.7)'; g.fillText('DEMO', 0, 116);
  }, { repeat: false });
  meshEnt('case', root, latheMesh([[0, -.32], [1.6, -.32], [1.95, -.2], [2.02, 0], [1.98, .18], [1.85, .26], [1.75, .26]], 96), steel(), [0, 0, 0], [90, 0, 0]);
  meshEnt('bezel', root, torusMesh(1.78, .09, 360, 96, 12), steel(), [0, 0, .27], [90, 0, 0]);
  prim('cylinder', root, [0, 0, .2], [3.5, .02, 3.5], mat({ map: dial, g: .7, m: .1, noCache: true }), [90, 0, 0], false);
  prim('cylinder', root, [0, 0, .3], [3.56, .06, 3.56], mat({ glass: .12 }), [90, 0, 0], false);
  const hand = (len, w, rot, z) => { const p = ent('hand', root, [0, 0, z]); p.setLocalEulerAngles(0, 0, rot); prim('box', p, [0, len / 2, 0], [w, len, .02], mat({ c: '#eef2f8', m: 1, g: .9 }), null, false); };
  hand(1.05, .09, -62, .24); hand(1.5, .06, 145, .25); hand(1.6, .02, 30, .26);
  prim('cylinder', root, [2.15, 0, 0], [.32, .3, .32], steel(), [0, 0, 90], false);
  const strap = mat({ c: '#2a1a12', g: .35, sheen: '#5a3b28', nmap: grain() });
  for (const s of [1, -1]) { prim('box', root, [0, s * 2.9, -.05], [1.7, 2.2, .22], strap, null, false); prim('box', root, [0, s * 5.0, -.4], [1.6, 2.4, .2], strap, [s * 24, 0, 0], false); }
  return { root, focus: [0, 0, 0], dist: 9, pitch: 5 };
}
function grain() { return normalFromHeight(256, 256, (g, w, h) => { const r = rng(3); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 100 + r() * 80 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(r() * w, r() * h, .6 + r() * 1.6, 0, 7); g.fill(); } }, 3, 'leather-grain'); }
export function bag(parent) {
  const root = ent('bag', parent);
  const leather = mat({ c: '#6b3a22', g: .42, sheen: '#a8714d', nmap: grain(), bump: .6 });
  const edge = mat({ c: '#2a160c', g: .5 });
  prim('box', root, [0, 1.6, 0], [4.4, 3.2, 1.6], leather);
  prim('box', root, [0, 3.18, 0], [4.46, .06, 1.66], edge, null, false);
  prim('box', root, [0, 2.4, .81], [2.2, .9, .04], leather, null, false);
  const brass = mat({ c: '#d8b06a', m: 1, g: .85 });
  prim('box', root, [0, 2.2, .84], [.5, .3, .05], brass, null, false);
  for (const x of [-1.2, 1.2]) meshEnt('handle', root, torusMesh(.85, .09, 180, 48, 12), leather, [x, 3.2, 0], [0, 90, 0]);
  for (const x of [-2, 2]) for (const z of [-.6, .6]) prim('cylinder', root, [x, .02, z], [.18, .06, .18], brass, null, false);
  return { root, focus: [0, 1.8, 0], dist: 9, pitch: 14 };
}
export const MODELS = { ring, pendant, studs, watch, bag };
export function build(kind, parent) { return (MODELS[kind] || ring)(parent); }
