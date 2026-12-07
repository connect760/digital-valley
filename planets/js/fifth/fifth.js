/* Planet America · Fifth Avenue — flagship environment for the DV-VQX review:
   one street block, one premium shop interior (Halvane) and one product showcase. */
import { K, ent, sunLight, pointLight, generateBatches, rng } from '../kit.js';
import { FIFTH_AVENUE, CROSSINGS } from '../registry.js';
import { building } from './arch.js';
import { buildStreet, LAMPS, ROAD, WALK, LINE } from './street.js';
import { buildInterior } from './interior.js';
import { buildTraffic, buildPedestrians } from './traffic.js';
import { bakeProbe, PRESETS, skyFn, sunDir, interiorFn, studioFn, jewelFn } from './lighting.js';
import { setJewelEnv } from './materials.js';
import { EMISSIVE_MATS } from './arch.js';
import { BUILD } from './products.js';
import * as Models from '../models.js';
const pc = window.pc;
const DEPTH = 24, BASE = 7.5;

/* local (facade-space) -> world for a frontage building */
function frame(B) { const zc = (B.z0 + B.z1) / 2; return { zc, w: B.z1 - B.z0, pos: [B.side * LINE, 0, zc], yaw: B.side > 0 ? -90 : 90 }; }
export function toWorld(B, lx, ly, lz) { const f = frame(B); return B.side > 0 ? [LINE - lz, ly, f.zc + lx] : [-LINE + lz, ly, f.zc - lx]; }

export async function buildFifth(app, step) {
  const root = new pc.Entity('fifth'); app.root.addChild(root);
  const lowEnd = K.quality === 'low';
  const S = { root, places: [], probes: {}, preset: 'golden', items: [], lampLights: [] };
  // light & probes
  S.sun = sunLight('#ffbe7d', 2.3, [0, 0, 0], 150);
  await step('Baking reflection probes', () => { S.probes.interior = bakeProbe(interiorFn()); S.probes.studio = bakeProbe(studioFn()); S.probes.jewel = bakeProbe(jewelFn(), K.quality === 'low' ? 128 : 256); });
  await step('Lighting the golden hour', () => applyPreset(S, 'golden'));
  await step('Laying Fifth Avenue and the cross streets', () => { const st = buildStreet(root, { z0: -200, z1: 200, crossings: CROSSINGS }); S.signals = st.signals;
    if (!lowEnd) for (const p of st.lights.filter(p => Math.abs(p[2]) < 90)) S.lampLights.push(pointLight(root, p, '#ffcf96', 0, 14)); });
  // the review block
  for (let i = 0; i < FIFTH_AVENUE.length; i++) {
    const B = FIFTH_AVENUE[i];
    await step(`Raising ${B.name.replace(' available', '')}`, () => {
      const f = frame(B), holder = ent(B.id, root, f.pos, f.yaw);
      const corner = B.z1 === 60 ? (B.side > 0 ? '+x' : '-x') : B.z0 === -60 ? (B.side > 0 ? '-x' : '+x') : null;
      const out = building(holder, { id: B.id, type: B.type, w: f.w, depth: DEPTH, floors: B.floors, seed: i * 11 + 3, mansard: B.mansard, corner, baseH: BASE, interiorH: B.walkIn ? 7.5 : 0,
        storefront: { style: B.style, brand: B.brand, sub: B.sub, accent: B.accent, serif: B.serif, awning: B.awning, walkIn: !!B.walkIn } });
      if (B.walkIn) { S.interior = buildInterior(holder, { w: f.w }); S.halvane = B; S.doorX = out.sf.doorX; }
      // window displays (added after batching so items can turn)
      if (B.merchant === 'demo-watchmaker') for (const bay of out.sf.bayGroups) { const h = ent('disp', bay, [0, 1.3, -1.2]); h.setLocalScale(6, 6, 6); BUILD.watch(h); h.tags.add('spin-slow'); S.items.push({ kind: 'watch', productId: 'p-watch', holder: h, built: { focus: [0, 0, 0], dist: .12, name: 'Dress watch' } }); }
      if (B.merchant === 'demo-atelier') for (const bay of out.sf.bayGroups) { const h = ent('disp', bay, [0, .7, -1.2]); h.setLocalScale(.08, .08, .08); Models.bag(h); }
      const w = f.w, P = { ...B, planet: 'america' };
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
    for (const [za, zb] of [[84, 200], [-200, -84]]) for (const side of [-1, 1]) { let z = za;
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
    S.places.push({ id: 'prod-' + it.productId + '-' + S.places.length, kind: 'product', productId: it.productId, name: it.built.name || 'Product', planet: 'america', item: it, noTag: true,
      box: { min: new pc.Vec3(p.x - r, p.y - .1, p.z - r), max: new pc.Vec3(p.x + r, p.y + r, p.z + r) } });
  }
  S.places.push({ id: 'halvane-enter', kind: 'enter', name: 'Enter Halvane', planet: 'america', noTag: true, box: { min: new pc.Vec3(LINE - .6, 0, 48 + S.doorX - 1.3), max: new pc.Vec3(LINE + .6, 3, 48 + S.doorX + 1.3) } });
  setJewelEnv(S.probes.jewel.atlas); S.setJewelEnv = setJewelEnv;
  await step('Merging static geometry', () => generateBatches());
  // traffic now, pedestrians streamed in after first frame
  S.traffic = buildTraffic(root, { crossings: CROSSINGS, signals: S.signals, z0: -200, z1: 200, lowEnd });
  S.loadPeople = () => buildPedestrians(root, { z0: -60, z1: 60, count: lowEnd ? 0 : K.quality === 'med' ? 4 : 8 }).then(p => S.people = p);
  // walkable space: avenue, cross streets, Halvane door and interior; obstacles inside the shop
  const doorZ = 48 + (S.doorX || 0);
  S.walk = { rects: [[-LINE + .3, LINE - .3, -200, 200], ...CROSSINGS.map(C => [-120, 120, C.z - C.w / 2 + .3, C.z + C.w / 2 - .3]), [LINE - .5, LINE + 1.2, doorZ - 1.1, doorZ + 1.1], [LINE + .6, LINE + 16.6, 36.9 + .5, 59.1 - .5]],
    blocks: [[LINE + 4.5, LINE + 6.2, 48 - 5.8, 48 - 3.4], [LINE + 4.5, LINE + 6.2, 48 + 3.4, 48 + 5.8], [LINE + 10.9, LINE + 12.6, 48 - 5.8, 48 - 3.4], [LINE + 10.9, LINE + 12.6, 48 + 3.4, 48 + 5.8], [LINE + 7.6, LINE + 9.2, 47.2, 48.8],
      [LINE + 13.4, LINE + 15.8, 48 - 6.8, 48 - 3.6], [LINE + 12.6, LINE + 16.4, 48 + 3.4, 48 + 7.6]] };
  S.isFree = (x, z) => S.walk.rects.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d) && !S.walk.blocks.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d);
  S.inside = (x, z) => x > LINE + .4 && z > 36.9 && z < 59.1;
  S.applyPreset = name => applyPreset(S, name);
  S.enterView = { pos: [LINE + 4.6, 1.7, 48 + (doorZ - 48) * .4], look: [LINE + 8.4, 1.2, 48] };
  S.spawn = { pos: [-11.2, 1.7, 57], yaw: 0, pitch: 0 };
  S.intro = [{ pos: [0, 70, 190], look: [0, 12, 30], ms: 1 }, { pos: [0, 26, 120], look: [0, 6, 20], ms: 4200 }, { pos: [-11.2, 1.7, 57], look: [LINE, 4.6, 44], ms: 3800 }];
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
