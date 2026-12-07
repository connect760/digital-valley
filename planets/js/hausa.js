/* Planet Hausa · Council Quarter (first community economic demonstration).
   Architecture is a DESIGN STUDY that draws on Hausa building traditions — earthen plaster, raised relief
   patterns around doorways, corner pinnacles and domed halls. It is a placeholder until Hausa community
   representatives review and approve it. Every building opens a working service. */
import { K, ent, prim, mat, ctex, normalFromHeight, rng, speckle, setSky, sunLight, pointLight, sign, lod } from './kit.js';
import { HAUSA_PLACES } from './registry.js';
const pc = window.pc;

/* plaster with a geometric relief band; the same drawing is turned into a normal map so the relief catches light */
function reliefPattern(g, w, h, light) {
  g.strokeStyle = light; g.lineWidth = 7; g.lineCap = 'round';
  const c = w / 4;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * c + c / 2, y = j * c + c / 2;
    g.beginPath(); g.moveTo(x, y - c * .38); g.lineTo(x + c * .38, y); g.lineTo(x, y + c * .38); g.lineTo(x - c * .38, y); g.closePath(); g.stroke();
    g.beginPath(); g.arc(x, y, c * .14, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(x - c / 2, y - c / 2); g.lineTo(x - c * .38, y - c * .38); g.moveTo(x + c / 2, y - c / 2); g.lineTo(x + c * .38, y - c * .38); g.moveTo(x - c / 2, y + c / 2); g.lineTo(x - c * .38, y + c * .38); g.moveTo(x + c / 2, y + c / 2); g.lineTo(x + c * .38, y + c * .38); g.stroke(); }
}
function materials() {
  const plaster = ctex(512, 512, (g, w, h) => { speckle(g, w, h, rng(31), '#c98d55', .16, 22000); g.fillStyle = 'rgba(120,70,35,.08)'; for (let i = 0; i < 30; i++) { g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 40 + Math.random() * 90, 20 + Math.random() * 50, Math.random() * 3, 0, 7); g.fill(); } }, { key: 'plaster' });
  const plasterN = normalFromHeight(256, 256, (g, w, h) => speckle(g, w, h, rng(32), '#808080', .55, 9000), 2.2, 'plaster-n');
  const relief = ctex(512, 512, (g, w, h) => { speckle(g, w, h, rng(33), '#d39a62', .14, 16000); reliefPattern(g, w, h, '#ecc48f'); }, { key: 'relief' });
  const reliefN = normalFromHeight(256, 256, (g, w, h) => { g.fillStyle = '#707070'; g.fillRect(0, 0, w, h); g.save(); g.scale(.5, .5); reliefPattern(g, 512, 512, '#e0e0e0'); g.restore(); }, 5, 'relief-n');
  return {
    wall: mat({ map: plaster, nmap: plasterN, bump: .8, g: .18, tile: [3, 2] }),
    wallSmall: mat({ map: plaster, nmap: plasterN, bump: .8, g: .18, tile: [1.5, 1] }),
    relief: mat({ map: relief, nmap: reliefN, bump: 1, g: .22, tile: [1, 1] }),
    dark: mat({ c: '#1c140e', g: .1 }),
    wood: mat({ c: '#5a3a22', g: .35 }),
    green: mat({ c: '#2f8f6a', g: .5 }),
    brass: mat({ c: '#c9a25b', m: 1, g: .8 }),
  };
}

/* a Hausa-inspired building block: walls, parapet with corner pinnacles, relief doorway, small windows, waterspouts */
function block(parent, M, w, h, d, { dome = 0, door = 3.2, reliefBand = true } = {}) {
  prim('box', parent, [0, h / 2, 0], [w, h, d], M.wall);
  prim('box', parent, [0, h + .35, 0], [w + .3, .7, d + .3], M.wall);           // parapet
  for (const x of [-1, 1]) for (const z of [-1, 1]) {                           // corner pinnacles
    prim('cone', parent, [x * (w / 2), h + 1.3, z * (d / 2)], [.8, 1.6, .8], M.wall);
  }
  for (let k = 0; k < Math.floor(w / 4); k++) prim('cylinder', parent, [-w / 2 + 2 + k * 4, h - .2, d / 2 + .4], [.18, .9, .18], M.wood, [90, 0, 0], false); // waterspouts
  // doorway with raised relief surround
  if (reliefBand) prim('box', parent, [0, Math.min(h, door + 2.6) / 2, d / 2 + .06], [door + 3.2, Math.min(h, door + 2.6), .12], M.relief, null, false);
  prim('box', parent, [0, door / 2, d / 2 + .1], [door * .62, door, .1], M.dark, null, false);
  prim('cylinder', parent, [0, door, d / 2 + .1], [door * .62, .1, door * .62], M.dark, [90, 0, 0], false);
  for (const x of [-1, 1]) for (let k = 1; k <= Math.floor((w / 2 - 3) / 3); k++) prim('box', parent, [x * (door / 2 + 1.4 + k * 2.6), h * .62, d / 2 + .02], [.9, 1.1, .06], M.dark, null, false);
  if (dome) { prim('sphere', parent, [0, h, -d * .1], [dome, dome * .9, dome], M.wall); prim('cone', parent, [0, h + dome * .45 + .6, -d * .1], [.6, 1.4, .6], M.wall); }
}

export async function buildHausa(app, step) {
  const root = new pc.Entity('hausa'); app.root.addChild(root);
  const sun = sunLight('#ffe2b8', 2.6, [58, 32, 0], 120);
  const up = sun.up.clone();
  await step('Painting the savanna sky', () => setSky({ top: '#3f78b8', horizon: '#f0cf9e', ground: '#6b4a2c', sun: '#fff0d0', sunDir: [up.x, up.y, up.z], haze: '#f6dcb4', exposure: 1.05 }));
  app.scene.ambientLight = new pc.Color(.16, .13, .1);
  try { app.scene.fog.type = pc.FOG_EXP2; app.scene.fog.color = new pc.Color(.86, .74, .58); app.scene.fog.density = .006; } catch (e) {}
  const M = materials();
  await step('Laying the Council Quarter', () => {
    const earth = ctex(512, 512, (g, w, h) => speckle(g, w, h, rng(41), '#a5653a', .22, 30000), { key: 'earth' });
    const earthN = normalFromHeight(256, 256, (g, w, h) => speckle(g, w, h, rng(42), '#808080', .7, 12000), 2.5, 'earth-n');
    prim('box', root, [0, -.1, 0], [400, .2, 400], mat({ map: earth, nmap: earthN, g: .12, tile: [60, 60] }), null, false);
    const tiles = ctex(512, 512, (g, w, h) => { speckle(g, w, h, rng(43), '#c7a27a', .12, 12000); g.strokeStyle = 'rgba(90,60,35,.45)'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } g.save(); g.globalAlpha = .35; reliefPattern(g, w, h, '#7a4a28'); g.restore(); }, { key: 'plaza' });
    prim('cylinder', root, [0, .02, -6], [86, .08, 86], mat({ map: tiles, g: .3, tile: [10, 10] }), null, false);
    prim('box', root, [0, .03, 30], [10, .08, 40], mat({ map: tiles, g: .3, tile: [1.2, 5] }), null, false);
    // low boundary wall around the quarter
    for (let a = 0; a < 360; a += 6) { if (a > 78 && a < 102) continue; const r = 64, x = Math.cos(a * Math.PI / 180) * r, z = Math.sin(a * Math.PI / 180) * r - 6;
      const e = prim('box', root, [x, 1.1, z], [6.8, 2.2, 1], M.wallSmall); e.setLocalEulerAngles(0, -a + 90, 0); }
    // central well-court with a shade ring
    prim('cylinder', root, [0, .4, -4], [9, .8, 9], M.wallSmall);
    prim('cylinder', root, [0, .82, -4], [7.4, .05, 7.4], mat({ c: '#3a6a8a', g: .95, m: .1 }), null, false);
  });
  const places = [];
  const at = id => HAUSA_PLACES.find(p => p.id === id);
  const face = (x, z) => Math.atan2(-x, -(z + 4)) * 180 / Math.PI;
  const add = (P, w, d, h, build) => {
    const yaw = P.kind === 'entry' ? 0 : face(P.x, P.z);
    const g = ent(P.id, root, [P.x, 0, P.z], yaw); build(g);
    const fwd = [Math.sin(yaw * Math.PI / 180), Math.cos(yaw * Math.PI / 180)], R = Math.max(w, d) / 2;
    const fx = P.x + fwd[0] * (d / 2), fz = P.z + fwd[1] * (d / 2);
    places.push({ ...P, planet: 'hausa', box: { min: new pc.Vec3(P.x - R, 0, P.z - R), max: new pc.Vec3(P.x + R, h, P.z + R) }, tag: [fx, h + 2.6, fz],
      view: { pos: [P.x + fwd[0] * (d / 2 + 16), 3.6, P.z + fwd[1] * (d / 2 + 16)], look: [fx, 4.5, fz] } });
  };
  await step('Raising the gate and community centre', () => {
    add(at('hz-gate'), 22, 6, 12, g => {
      for (const x of [-8, 8]) { const t = ent('tower', g, [x, 0, 0]); block(t, M, 6, 10, 6, { door: 0, reliefBand: false }); prim('box', t, [0, 5, 3.08], [5, 7, .12], M.relief, null, false); }
      prim('box', g, [0, 9.2, 0], [10.2, 1.6, 5], M.wall);
      prim('torus', g, [0, 6.6, 0], [10, 4, 10], M.wall, [90, 0, 0]);
      prim('box', g, [0, 10.4, 2.55], [8, 1, .12], M.relief, null, false);
    });
    add(at('hz-community'), 18, 14, 9, g => block(g, M, 18, 7, 14, { dome: 6 }));
  });
  await step('Raising the Economic Council headquarters', () => {
    add(at('hz-council'), 32, 20, 16, g => {
      block(g, M, 32, 10, 20, { dome: 9, door: 4.2 });
      const portal = ent('portal', g, [0, 0, 10.6]); block(portal, M, 11, 14, 2.4, { door: 4.6 });
      for (const x of [-12, 12]) { const t = ent('wing', g, [x, 0, 6]); block(t, M, 6, 12, 6, { door: 0, reliefBand: false }); }
      prim('box', g, [0, .25, 14], [16, .5, 5], mat({ c: '#b88a5c', g: .3 }));
    });
  });
  await step('Raising enterprise, partnership and research buildings', () => {
    add(at('hz-enterprise'), 16, 12, 8, g => block(g, M, 16, 6.5, 12, {}));
    add(at('hz-research'), 14, 12, 9, g => block(g, M, 14, 7.5, 12, { dome: 4 }));
    add(at('hz-partners'), 18, 14, 7, g => { // lightweight pavilion: open columns under a shade canopy, for visiting partners
      prim('box', g, [0, .3, 0], [18, .6, 14], M.wallSmall);
      for (const x of [-7.5, -2.5, 2.5, 7.5]) for (const z of [-5.5, 5.5]) prim('cylinder', g, [x, 3.3, z], [.5, 5.4, .5], M.wall);
      prim('box', g, [0, 6.2, 0], [19, .5, 15], M.wood);
      prim('box', g, [0, 6.6, 0], [17, .3, 13], M.green);
      prim('box', g, [0, 2.2, -4], [10, 3, .3], M.relief, null, false);
    });
  });
  await step('Planting neem and baobab trees', () => {
    const leaf = mat({ c: '#3d5a2a', g: .2, sheen: '#6f8a44' }), bark = mat({ c: '#6a5a4a', g: .2 }), r = rng(9);
    for (let k = 0; k < 22; k++) { const a = r() * Math.PI * 2, rad = 46 + r() * 12, x = Math.cos(a) * rad, z = Math.sin(a) * rad - 6; if (z > 30 && Math.abs(x) < 10) continue;
      const t = ent('tree', root, [x, 0, z]); const near = ent('n', t), far = ent('f', t);
      prim('cylinder', t, [0, 2, 0], [.4, 4, .4], bark);
      for (let i = 0; i < 4; i++) prim('sphere', near, [(r() - .5) * 2.4, 4.6 + r() * 1.2, (r() - .5) * 2.4], 2.4 + r() * 1.4, leaf);
      prim('sphere', far, [0, 5, 0], [4.4, 3.4, 4.4], leaf); lod(near, far, [x, 4, z], 60); }
    for (const [x, z] of [[-48, 40], [52, 34], [70, -40]]) { const t = ent('baobab', root, [x, 0, z]);
      prim('cylinder', t, [0, 4, 0], [3.4, 8, 3.4], bark); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; prim('cylinder', t, [Math.cos(a) * 2, 9, Math.sin(a) * 2], [.5, 4, .5], bark, [Math.sin(a) * 30, 0, -Math.cos(a) * 30]); prim('sphere', t, [Math.cos(a) * 3, 11, Math.sin(a) * 3], 2.2, leaf); } }
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; pointLight(root, [Math.cos(a) * 30, 3, Math.sin(a) * 30 - 6], '#ffcf8a', .8, 10); }
  });
  return { root, places, spawn: { pos: [0, 3.4, 78], yaw: 0, pitch: 1 }, bounds: { x: [-70, 70], z: [-75, 95], y: [1.7, 60] } };
}
