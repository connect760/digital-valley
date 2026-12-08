/* Premium shop interior: the Halvane (demo brand) jewellery flagship. Walk in from Fifth Avenue through the
   central door. Marble floor with stone inlay, coffered ceiling with downlights, walnut panelling with brass
   reveals, a backlit onyx feature wall, lit wall niches, glass vitrines, a central hero showcase, a seating
   salon and a consultation desk. Local space: storefront glass at z = 0, room extends to z = -D. */
import { K, ent, prim, mat, ctex, wbox, meshEnt, latheMesh, torusMesh, sign, batched, pointLight, rng } from '../kit.js';
import { PRESET } from './materials.js';
import { BUILD } from './products.js';
const pc = window.pc;

export function buildInterior(parent, { w, D = 17, H = 6.4, brand = 'HALVANE' }) {
  const g = ent('interior', parent), X = w / 2 - .9;
  const walnut = PRESET.wood([.6, .6]), brass = PRESET.brass(), velvet = PRESET.velvet('#12161f', '#3c4a63'), black = PRESET.polishedStone([.5, .5]);
  // floor: large-format marble with a black stone border
  const tiles = ctex(1024, 1024, (gg, ww, hh) => { gg.drawImage(PRESET.marble().diffuseMap.getSource(), 0, 0, ww, hh); gg.strokeStyle = 'rgba(80,76,72,.35)'; gg.lineWidth = 2; for (let k = 0; k <= 2; k++) { gg.beginPath(); gg.moveTo(k * ww / 2, 0); gg.lineTo(k * ww / 2, hh); gg.stroke(); gg.beginPath(); gg.moveTo(0, k * hh / 2); gg.lineTo(ww, k * hh / 2); gg.stroke(); } }, { key: 'marble-tiles' });
  wbox(g, [0, .03, -D / 2], [2 * X, .06, D], mat({ map: tiles, g: .92, cc: K.quality === 'high' ? .4 : 0, tile: [1, 1], noCache: true }), { texel: 2.4, shadows: false });
  for (const [x, z, sw, sd] of [[0, -1.2, 2 * X - 1, .25], [0, -D + 1.2, 2 * X - 1, .25], [-X + .6, -D / 2, .25, D - 2.4], [X - .6, -D / 2, .25, D - 2.4]]) wbox(g, [x, .065, z], [sw, .01, sd], black, { shadows: false });
  // walls
  wbox(g, [0, H / 2, -D - .1], [2 * X, H, .2], walnut, { texel: 2 });
  for (const s of [-1, 1]) wbox(g, [s * (X + .1), H / 2, -D / 2], [.2, H, D], walnut, { texel: 2 });
  for (const s of [-1, 1]) for (let z = -2; z > -D; z -= 3) wbox(g, [s * (X - .02), H / 2, z], [.05, H, .04], brass, { shadows: false });   // brass reveals
  wbox(g, [0, H - .3, -D / 2], [2 * X, .02, D], mat({ c: '#e9e4dc', g: .2 }), { shadows: false });
  // coffered ceiling with recessed luminous panels and downlights
  const ceil = mat({ c: '#efe9df', g: .25 }), glow = mat({ unlit: true, e: '#fff1dc', ei: 1.1 }), dl = mat({ unlit: true, e: '#fff6e8', ei: 3 });
  wbox(g, [0, H + .1, -D / 2], [2 * X, .2, D], ceil, { shadows: false });
  for (let x = -X + 3; x < X; x += 3) wbox(g, [x, H - .25, -D / 2], [.3, .5, D], ceil, { shadows: false });
  for (let z = -3; z > -D; z -= 3) wbox(g, [0, H - .25, z], [2 * X, .5, .3], ceil, { shadows: false });
  for (let x = -X + 1.5; x < X; x += 3) for (let z = -1.5; z > -D; z -= 3) { wbox(g, [x, H - .02, z], [2.2, .02, 2.2], glow, { shadows: false }); prim('cylinder', g, [x + .9, H - .52, z + .9], [.14, .02, .14], dl, null, false); }
  // backlit onyx feature wall with brand letters
  const onyx = mat({ map: PRESET.marbleWarm().diffuseMap, emap: PRESET.marbleWarm().diffuseMap, e: '#ffd9a8', ei: 1.4, g: .95, noCache: true });
  wbox(g, [0, 2.9, -D + .05], [8, 4.6, .08], onyx, { texel: [8, 4.6], shadows: false });
  wbox(g, [0, 2.9, -D + .02], [8.3, 4.9, .04], brass, { shadows: false });
  sign(g, 5, .9, (gg, ww, hh) => { gg.clearRect(0, 0, ww, hh); gg.fillStyle = '#3a2a14'; gg.font = `400 ${hh * .66}px Georgia, "Times New Roman", serif`; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.letterSpacing = '0.3em'; gg.fillText(brand.toUpperCase(), ww / 2, hh / 2); }, [0, 3.9, -D + .12], 0, { px: 160, glow: .9 });
  // wall niches (lit display recesses) on both side walls
  const niches = [];
  for (const s of [-1, 1]) for (let z = -4; z > -D + 2; z -= 4.5) { const n = ent('niche', g, [s * (X - .05), 0, z]); n.setLocalEulerAngles(0, -s * 90, 0);
    wbox(n, [0, 1.55, .2], [1.8, 1.3, .5], mat({ c: '#1a1320', g: .15, sheen: '#4a3a58' }), { shadows: false });
    wbox(n, [0, 2.25, .2], [1.8, .06, .5], mat({ unlit: true, e: '#fff1dc', ei: 2 }), { shadows: false });
    wbox(n, [0, 1.55, .46], [1.84, 1.34, .02], PRESET.glass(), { shadows: false });
    for (const [y, h] of [[.45, .9], [2.6, .5]]) wbox(n, [0, y, .25], [2.1, h, .4], walnut, { texel: 2 }); niches.push(n); }
  // floor vitrines
  const vit = [];
  for (const [x, z] of [[-4.6, -5.2], [4.6, -5.2], [-4.6, -11.5], [4.6, -11.5]]) { const v = ent('vitrine', g, [x, 0, z]);
    wbox(v, [0, .45, 0], [2.2, .9, 1], walnut, { texel: 2 }); wbox(v, [0, .92, 0], [2.26, .04, 1.06], brass, { shadows: false });
    wbox(v, [0, .97, 0], [2.1, .05, .9], velvet, { shadows: false });
    wbox(v, [0, 1.2, 0], [2.2, .46, 1], PRESET.glass(), { shadows: false });
    wbox(v, [0, 1.44, 0], [2.24, .02, 1.04], brass, { shadows: false }); vit.push(v); }
  // hero showcase: polished black drum, brass ring, glass dome
  const hero = ent('hero', g, [0, 0, -8.4]);
  meshEnt('drum', hero, latheMesh([[0, 0], [.75, 0], [.75, .05], [.62, .12], [.55, 1], [.62, 1.04], [.62, 1.08], [0, 1.08]], 48), black, [0, 0, 0]);
  meshEnt('ring', hero, torusMesh(.6, .025, 360, 64, 12), brass, [0, 1.06, 0], null, false);
  prim('cylinder', hero, [0, 1.12, 0], [.7, .04, .7], velvet, null, false);
  meshEnt('dome', hero, latheMesh([[.33, 0], [.33, .34], [.3, .42], [.2, .48], [0, .5]], 48), PRESET.glass(), [0, 1.14, 0], null, false);
  const stand = ent('stand', hero, [0, 1.14, 0]); meshEnt('cushion', stand, latheMesh([[0, 0], [.06, 0], [.07, .02], [.05, .045], [0, .05]], 32), velvet, [0, 0, 0], null, false);
  // salon: rug, armchairs, marble table; consultation desk with brass lamp
  prim('cylinder', g, [5.2, .075, -14.4], [4.6, .02, 3.6], PRESET.velvet('#3a2a30', '#7a5a62'), null, false);
  for (const a of [-1, 1]) { const c = ent('chair', g, [5.2 + a * 1.2, 0, -14.6]); c.setLocalEulerAngles(0, a * -25, 0); const lea = PRESET.leather('#7a4a2e');
    wbox(c, [0, .3, 0], [.85, .3, .85], lea); wbox(c, [0, .75, -.36], [.85, .7, .16], lea); for (const s of [-1, 1]) wbox(c, [s * .38, .5, 0], [.12, .35, .85], lea);
    for (const [x, z] of [[-.35, -.35], [.35, -.35], [-.35, .35], [.35, .35]]) prim('cylinder', c, [x, .07, z], [.04, .14, .04], brass, null, false); }
  meshEnt('table', g, latheMesh([[0, .42], [.5, .42], [.5, .46], [0, .46]], 40), PRESET.marble([.5, .5]), [5.2, 0, -13.6], null, false); prim('cylinder', g, [5.2, .21, -13.6], [.12, .42, .12], brass, null, false);
  const desk = ent('desk', g, [-5.2, 0, -14.6]); wbox(desk, [0, .4, 0], [2.6, .8, .9], walnut, { texel: 2 }); wbox(desk, [0, .82, 0], [2.7, .05, 1], PRESET.marble([.5, .5]), { shadows: false });
  prim('cylinder', desk, [.9, 1.05, 0], [.03, .45, .03], brass, null, false); meshEnt('shade', desk, latheMesh([[.04, 1.3], [.16, 1.22], [.17, 1.2]], 24), brass, [.9, 0, 0], null, false);
  for (const s of [-1, 1]) { const p = ent('plant', g, [s * (X - 1), 0, -1.6]); meshEnt('pot', p, latheMesh([[.2, 0], [.3, .1], [.32, .7], [.3, .72]], 24), black, [0, 0, 0]);
    for (let k = 0; k < 8; k++) prim('sphere', p, [Math.cos(k) * .25, 1.1 + (k % 4) * .35, Math.sin(k) * .25], [.5, .42, .5], mat({ c: '#2f4a28', g: .25, sheen: '#557a40' })); }
  batched(g);
  // lighting: spots on the hero and vitrines, soft fill
  const lights = [];
  if (K.quality !== 'low') {
    const spot = (pos, tgt, i, cone = 22) => { const l = new pc.Entity('spot'); l.addComponent('light', { type: 'spot', color: new pc.Color(.96, .97, 1), intensity: i, range: 9, innerConeAngle: cone * .5, outerConeAngle: cone, castShadows: false });
      l.setLocalPosition(...pos); g.addChild(l); const wp = l.getPosition(); const t = new pc.Vec3(); g.getWorldTransform().transformPoint(new pc.Vec3(...tgt), t); l.lookAt(t); l.rotateLocal(-90, 0, 0); lights.push(l); return l; };
    spot([.6, H - .5, -7.8], [0, 1.2, -8.4], 9, 14); spot([-.6, H - .5, -9], [0, 1.2, -8.4], 6, 14);
    for (const [x, z] of [[-4.6, -5.2], [4.6, -5.2], [-4.6, -11.5], [4.6, -11.5]]) spot([x, H - .5, z + .5], [x, 1, z], 6, 30);
    for (const [x, z] of [[-6, -3], [6, -3], [-6, -10], [6, -10], [0, -15]]) lights.push(pointLight(g, [x, H - 1, z], '#ffe3c0', 1.4, 9));
  }
  // products: hero solitaire, vitrine pieces (added after batching so they can move)
  const items = [];
  const place = (kind, parentE, pos, rot, productId, scale = 2, arg) => { const holder = ent('item', parentE, pos); if (rot) holder.setLocalEulerAngles(...rot); holder.setLocalScale(scale, scale, scale); const built = BUILD[kind](holder, arg); items.push({ kind, productId, holder, built }); return built; };
  const heroB = place('solitaire', stand, [0, .05, 0], [0, 0, 0], 'p-ring', 5);   // display-scale centrepiece so it reads across the room
  heroB.root.tags.add('spin');
  const rich = K.quality !== 'low';
  // display props: velvet necklace busts, slotted ring trays, earring and watch pillows (static, batched later by the caller)
  const bust = (p, pos) => { const b = ent('bust', p, pos); meshEnt('bust', b, latheMesh([[0, 0], [.09, 0], [.1, .02], [.05, .05], [.045, .16], [.11, .22], [.12, .25], [.06, .3], [.03, .33], [.028, .38], [0, .38]], 32), velvet, [0, 0, 0]); return b; };
  const tray = (p, pos, w) => { const t = ent('tray', p, pos); wbox(t, [0, .015, 0], [w, .03, .12], velvet, { shadows: false }); wbox(t, [0, .001, 0], [w + .02, .004, .14], brass, { shadows: false }); return t; };
  const pillow = (p, pos) => { const t = ent('pillow', p, pos); meshEnt('pillow', t, latheMesh([[0, 0], [.04, 0], [.05, .015], [.04, .03], [0, .032]], 24), velvet, [0, 0, 0], null, false); return t; };
  // case 1 (front left): necklaces on busts
  for (const [k, x] of [[0, -.6], [1, 0], [2, .6]]) { if (!rich && k !== 1) continue; const b = bust(vit[0], [x, .995, 0]); place('pendant', b, [0, .16, .055], [0, 0, 0], 'p-pendant', 1); }
  // case 2 (front right): stud pairs on pillows and eternity bands in a tray
  for (const x of rich ? [-.75, -.4] : [-.6]) { const t = pillow(vit[1], [x, .995, 0]); place('studs', t, [0, .035, 0], [-70, 0, 0], 'p-earrings'); }
  { const t = tray(vit[1], [.35, .995, 0], .7); for (let k = 0; k < (rich ? 5 : 2); k++) place('eternity', t, [-.26 + k * .13, .03, 0], [0, 0, 0], 'p-eternity', 1, k % 2 ? 'gold' : 'platinum'); }
  // case 3 (back left): bracelets and a dress watch
  place('bracelet', vit[2], [-.45, 1.0, 0], [0, 0, 0], 'p-bracelet');
  if (rich) place('bracelet', vit[2], [.05, 1.0, 0], [0, 40, 0], 'p-bracelet');
  { const t = pillow(vit[2], [.6, .995, 0]); place('watch', t, [0, .03, 0], [-75, 0, 0], 'p-watch'); }
  // case 4 (back right): engagement rings standing in a slotted tray
  { const t = tray(vit[3], [0, .995, 0], 1.7); const n = rich ? 9 : 4;
    for (let k = 0; k < n; k++) { const x = -.72 + k * (1.44 / (n - 1)), halo = k % 3 === 1, gold = k % 3 === 2;
      place(halo ? 'halo' : 'solitaire', t, [x, .035, 0], [0, 0, 0], halo ? 'p-halo' : gold ? 'p-ring-gold' : 'p-ring', 1, gold ? 'gold' : 'platinum'); } }
  // wall niches: one feature piece each on a lit plinth
  const NICHE = [['halo', 'p-halo', 'platinum'], ['watch', 'p-watch'], ['pendant', 'p-pendant'], ['solitaire', 'p-ring-gold', 'gold'], ['eternity', 'p-eternity', 'gold'], ['studs', 'p-earrings']];
  niches.forEach((n, k) => { if (!rich && k > 1) return; const [kind, id, metal] = NICHE[k % NICHE.length];
    if (kind === 'pendant') { const b = bust(n, [0, .93, .25]); place('pendant', b, [0, .16, .055], [0, 0, 0], id, 1); return; }
    const t = pillow(n, [0, .93, .25]); place(kind, t, [0, .035, 0], kind === 'watch' || kind === 'studs' ? [-75, 0, 0] : [0, 0, 0], id, 1, metal); });
  return { g, items, lights, hero };
}

/* walkable floor and furniture footprints of the standard flagship interior, in the storefront's local frame
   ([lx0, lx1, lz0, lz1]; facade at lz = 0, interior towards -z). Used for walk collision on any planet. */
export function interiorWalk(w, D = 17) { const X = w / 2 - .9; return { floor: [-X + .5, X - .5, -D + .4, -.6],
  blocks: [[-5.8, -3.4, -6.2, -4.5], [3.4, 5.8, -6.2, -4.5], [-5.8, -3.4, -12.6, -10.9], [3.4, 5.8, -12.6, -10.9], [-.8, .8, -9.2, -7.6], [-6.8, -3.6, -15.8, -13.4], [3.4, 7.6, -16.4, -12.6]] }; }
