/* DV 3D district builder — the approved Fifth Avenue pieces turned into one reusable assembly.
   Any planet describes its district as a layout (frontage buildings, cross streets, flagship store,
   window displays, spawn and intro) and gets the same street, shop interior, product showcase,
   lighting presets, probes and quality standards. See ./standards.js and ../../ARCHITECTURE.md. */
import { K, ent, sunLight, pointLight, generateBatches, rng, prim, sign } from '../kit.js';
import { building } from './arch.js';
import { buildStreet, LAMPS, ROAD, WALK, LINE } from './street.js';
import { buildInterior, interiorWalk } from './interior.js';
import { buildTraffic, buildPedestrians } from './traffic.js';
import { bakeProbe, PRESETS, skyFn, sunDir, interiorFn, studioFn, jewelFn } from './lighting.js';
import { setJewelEnv, PRESET } from './materials.js';
import { EMISSIVE_MATS } from './arch.js';
import { BUILD } from './products.js';
import * as Models from '../models.js';
const pc = window.pc;
const DEPTH = 24, BASE = 7.5;

/* local (facade-space) -> world for a frontage building */
function frame(B) { const zc = (B.z0 + B.z1) / 2; return { zc, w: B.z1 - B.z0, pos: [B.side * LINE, 0, zc], yaw: B.side > 0 ? -90 : 90 }; }
export function toWorld(B, lx, ly, lz) { const f = frame(B); return B.side > 0 ? [LINE - lz, ly, f.zc + lx] : [-LINE + lz, ly, f.zc - lx]; }

export function toLocal(B, x, z) { const zc = (B.z0 + B.z1) / 2; return B.side > 0 ? [z - zc, LINE - x] : [zc - z, x + LINE]; }
const rectW = (B, [lx0, lx1, lz0, lz1]) => { const a = toWorld(B, lx0, 0, lz0), b = toWorld(B, lx1, 0, lz1); return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2])]; };

/* L: { id, planet, name, frontage:[buildings], crossings, extent:[z0,z1], block:[z0,z1], context:[[za,zb],...],
        preset, windowDisplays:{merchantId:{kind:'watch'|'bag', productId}}, spawn, intro(LINE) } */
export async function buildDistrict(app, step, L) {
  const root = new pc.Entity(L.id); app.root.addChild(root);
  const lowEnd = K.quality === 'low', [Z0, Z1] = L.extent, [B0, B1] = L.block, CROSSINGS = L.crossings;
  const S = { root, places: [], probes: {}, preset: L.preset || 'golden', items: [], lampLights: [] };
  // light & probes
  S.sun = sunLight('#ffbe7d', 2.3, [0, 0, 0], 150);
  await step('Baking reflection probes', () => { S.probes.interior = bakeProbe(interiorFn()); S.probes.studio = bakeProbe(studioFn()); S.probes.jewel = bakeProbe(jewelFn(), K.quality === 'low' ? 128 : 256); });
  await step('Setting the light', () => applyPreset(S, S.preset));
  await step(`Laying ${L.name} and the cross streets`, () => { const st = buildStreet(root, { z0: Z0, z1: Z1, crossings: CROSSINGS }); S.signals = st.signals;
    if (!lowEnd) for (const p of st.lights.filter(p => p[2] > B0 - 30 && p[2] < B1 + 30)) S.lampLights.push(pointLight(root, p, '#ffcf96', 0, 14)); });
  // the review block
  for (let i = 0; i < L.frontage.length; i++) {
    const B = L.frontage[i];
    await step(`Raising ${B.name.replace(' available', '')}`, () => {
      const f = frame(B), holder = ent(B.id, root, f.pos, f.yaw);
      const corner = B.z1 === B1 ? (B.side > 0 ? '+x' : '-x') : B.z0 === B0 ? (B.side > 0 ? '-x' : '+x') : null;
      const out = building(holder, { id: B.id, type: B.type, w: f.w, depth: DEPTH, floors: B.floors, seed: i * 11 + 3, mansard: B.mansard, corner, baseH: BASE, interiorH: B.walkIn ? 7.5 : 0,
        storefront: { style: B.style, brand: B.brand, sub: B.sub, accent: B.accent, serif: B.serif, awning: B.awning, walkIn: !!B.walkIn } });
      if (B.walkIn) { S.interior = buildInterior(holder, { w: f.w, brand: B.brand }); S.flagship = B; S.doorX = out.sf.doorX;
        // flagship windows: lit plinths with display-scale pieces that read from across the avenue
        const inner = f.w - 1.8, KINDS = [['solitaire', 'p-ring', 'platinum'], ['halo', 'p-halo', 'platinum'], ['eternity', 'p-eternity', 'gold'], ['solitaire', 'p-ring-gold', 'gold']];
        for (let k = 0, n = 0; k < out.sf.bays; k++) { if (k === out.sf.door) continue; const cx = -inner / 2 + (k + .5) * out.sf.bw, [kind, pid, metal] = KINDS[n++ % KINDS.length];
          const pl = ent('window-plinth', holder, [cx, 0, -1.1]);
          prim('cylinder', pl, [0, .55, 0], [.55, 1.1, .55], PRESET.polishedStone([.5, .5]), null, false); prim('cylinder', pl, [0, 1.11, 0], [.6, .02, .6], PRESET.brass(), null, false);
          const h = ent('window-piece', pl, [0, 1.13, 0]); h.setLocalScale(16, 16, 16); const built = BUILD[kind](h, metal); h.tags.add('spin-slow');
          S.items.push({ kind, productId: pid, holder: h, built });
          if (!lowEnd) { const l = pointLight(pl, [0, 2.3, .6], '#f4f6ff', 2.2, 3.2); S.windowLights = (S.windowLights || []).concat(l); } }
        // projecting blade signs either side of the entrance, legible along the avenue
        const bx = out.sf.doorX + out.sf.bw / 2 + .1, draw = (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(18,14,10,.92)'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8c77a'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
          g.fillStyle = '#e8c77a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 ${h * .3}px Georgia, serif`; g.fillText(B.brand.toUpperCase(), w / 2, h * .36); g.font = `600 ${h * .14}px Inter, sans-serif`; g.fillStyle = '#f3ead8'; g.fillText('DIAMONDS · JEWELLERY · OPEN', w / 2, h * .72); };
        for (const ry of [90, -90]) sign(holder, 2.8, 1, draw, [bx, 4.6, 1.5], ry, { px: 200, glow: 1.4 });
      }
      // window displays (added after batching so items can turn)
      const WD = (L.windowDisplays || {})[B.merchant];
      if (WD && WD.kind === 'watch') for (const bay of out.sf.bayGroups) { const h = ent('disp', bay, [0, 1.3, -1.2]); h.setLocalScale(6, 6, 6); BUILD.watch(h); h.tags.add('spin-slow'); S.items.push({ kind: 'watch', productId: WD.productId, holder: h, built: { focus: [0, 0, 0], dist: .12, name: 'Dress watch' } }); }
      if (WD && WD.kind === 'bag') for (const bay of out.sf.bayGroups) { const h = ent('disp', bay, [0, .7, -1.2]); h.setLocalScale(.08, .08, .08); Models.bag(h); }
      const w = f.w, P = { ...B, planet: L.planet };
      const a = toWorld(B, -w / 2, 0, 1.5), b = toWorld(B, w / 2, BASE + 1, -2.5);
      P.box = { min: new pc.Vec3(Math.min(a[0], b[0]), 0, Math.min(a[2], b[2])), max: new pc.Vec3(Math.max(a[0], b[0]), BASE + 1, Math.max(a[2], b[2])) };
      P.tag = toWorld(B, out.sf.doorX, BASE + .9, 1.2);
      const eye = toWorld(B, out.sf.doorX - 3, 1.7, 9), look = toWorld(B, out.sf.doorX, 3.2, 0);
      P.view = { pos: eye, look }; P.door = toWorld(B, out.sf.doorX, 0, 0);
      S.places.push(P);
    });
  }
  // context blocks beyond the cross streets (simplified, non-interactive placeholders for later phases)
  await step('Framing the avenue beyond the block', () => {
    const r = rng(99), types = ['beaux', 'deco', 'brick', 'modern'];
    for (const [za, zb] of L.context) for (const side of [-1, 1]) { let z = za;
      while (z < zb - 10) { const w = 20 + Math.round(r() * 10), B = { side, z0: z, z1: Math.min(zb, z + w) }; const f = frame(B); const h = ent('ctx', root, f.pos, f.yaw);
        building(h, { type: types[(r() * 4) | 0], w: f.w, depth: DEPTH, floors: 8 + ((r() * 18) | 0), seed: 200 + ((r() * 1000) | 0), baseH: BASE, corner: null, storefront: { style: 'classic' } });
        z += w; if (lowEnd && z > za + 60) break; } }
    // frontages along the cross streets so the view down Valley St and Orbit St is not empty
    for (const C of CROSSINGS) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { let x = LINE + DEPTH + 1;
      while (x < (lowEnd ? 70 : 110)) { const w = 18 + Math.round(r() * 10), xc = sx * (x + w / 2);
        const h = ent('ctx-x', root, [xc, 0, C.z + sz * C.w / 2], sz < 0 ? 0 : 180);
        building(h, { type: types[(r() * 4) | 0], w, depth: DEPTH, floors: 6 + ((r() * 12) | 0), seed: 500 + ((r() * 1000) | 0), baseH: BASE, corner: null, storefront: { style: 'classic' } });
        x += w; } }
  });
  // Halvane products as interactive places; hero sparkle
  if (S.interior) for (const it of [...S.interior.items, ...S.items]) {
    const p = it.holder.getPosition(), r = it.kind === 'watch' && it.holder.getLocalScale().x > 1 ? .5 : .35;
    S.places.push({ id: 'prod-' + it.productId + '-' + S.places.length, kind: 'product', productId: it.productId, name: it.built.name || 'Product', planet: L.planet, item: it, noTag: true,
      box: { min: new pc.Vec3(p.x - r, p.y - .1, p.z - r), max: new pc.Vec3(p.x + r, p.y + r, p.z + r) } });
  }
  const FB = S.flagship;
  if (FB) { const door = rectW(FB, [S.doorX - 1.3, S.doorX + 1.3, -.6, .6]);
    S.places.push({ id: FB.id + '-enter', kind: 'enter', name: 'Enter ' + FB.brand, planet: L.planet, noTag: true, box: { min: new pc.Vec3(door[0], 0, door[2]), max: new pc.Vec3(door[1], 3, door[3]) } }); }
  setJewelEnv(S.probes.jewel.atlas); S.setJewelEnv = setJewelEnv;
  await step('Merging static geometry', () => generateBatches());
  // traffic now, pedestrians streamed in after first frame
  S.traffic = buildTraffic(root, { crossings: CROSSINGS, signals: S.signals, z0: Z0, z1: Z1, lowEnd });
  S.loadPeople = () => buildPedestrians(root, { z0: B0, z1: B1, count: lowEnd ? 0 : K.quality === 'med' ? 4 : 8 }).then(p => S.people = p);
  // walkable space: avenue and cross streets, plus the flagship door and interior minus its furniture
  S.walk = { rects: [[-LINE + .3, LINE - .3, Z0, Z1], ...CROSSINGS.map(C => [-120, 120, C.z - C.w / 2 + .3, C.z + C.w / 2 - .3])], blocks: [] };
  if (FB) { const IW = interiorWalk(FB.z1 - FB.z0);
    S.walk.rects.push(rectW(FB, [S.doorX - 1.1, S.doorX + 1.1, -1.2, .5]), rectW(FB, IW.floor)); S.walk.blocks.push(...IW.blocks.map(b => rectW(FB, b)));
    S.inside = (x, z) => { const [lx, lz] = toLocal(FB, x, z); return lz < -.4 && Math.abs(lx) < (FB.z1 - FB.z0) / 2 - .9; };
    S.enterView = { pos: toWorld(FB, S.doorX * .4, 1.7, -4.6), look: toWorld(FB, 0, 1.2, -8.4) };
    S.doorView = { pos: toWorld(FB, S.doorX, 1.7, 7), look: toWorld(FB, S.doorX, 2.2, 0) }; }
  else S.inside = () => false;
  S.isFree = (x, z) => S.walk.rects.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d) && !S.walk.blocks.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d);
  S.applyPreset = name => applyPreset(S, name);
  S.spawn = L.spawn; S.intro = L.intro;
  return S;
}

export function applyPreset(S, name) {
  const P = PRESETS[name]; S.preset = name; const app = K.app;
  const probe = bakeProbe(skyFn(P)); if (S.probes.street) { S.probes.street.atlas.destroy(); }
  S.probes.street = probe; app.scene.skybox = probe.cube; app.scene.skyboxMip = 0; app.scene.envAtlas = probe.atlas; app.scene.exposure = P.exp;
  const d = sunDir(P); const c = new pc.Color(); c.fromString(P.sun); S.sun.light.color = c; S.sun.light.intensity = Math.max(0, P.sunI);
  const tgt = new pc.Vec3(-d.x, -d.y, -d.z); S.sun.setPosition(0, 0, 0); S.sun.lookAt(tgt); S.sun.rotateLocal(-90, 0, 0); S.sun.light.enabled = P.el > -3;
  app.scene.ambientLight = new pc.Color(P.amb, P.amb, P.amb * 1.1);
  try { app.scene.fog.type = pc.FOG_EXP2; const f = new pc.Color(); f.fromString(P.fog); app.scene.fog.color = f; app.scene.fog.density = P.fogD; } catch (e) {}
  for (const m of EMISSIVE_MATS) { m.emissiveIntensity = P.windows; m.update(); }
  for (const m of LAMPS) { m.emissiveIntensity = .2 + P.lamps * 1.6; m.update(); }
  for (const l of S.lampLights) l.light.intensity = P.lamps * 2.4;
}
