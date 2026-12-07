/* Living street: southbound avenue traffic that obeys the signals, cross-street traffic, and pedestrians
   (Microsoft Rocketbox avatars, MIT licence, already shipped with the main site) walking the pavements. */
import { K, ent, prim, mat, wbox, meshEnt, extrudeMesh } from '../kit.js';
import { PRESET } from './materials.js';
import { ROAD, WALK } from './street.js';
const pc = window.pc;

/* car body from an extruded side profile (metres; x = length, y = height) */
/* side profiles (x forward, y up, metres): lower body to the belt line, and a narrower glasshouse (tumblehome) */
const SEDAN = [[-2.4, .32], [2.35, .32], [2.42, .55], [2.3, .78], [1.25, .92], [-1.75, 1.0], [-2.38, .92], [-2.46, .62]];
const SUV = [[-2.35, .38], [2.3, .38], [2.38, .7], [2.2, 1.0], [1.35, 1.12], [-2.36, 1.14], [-2.42, .8]];
const GLASS_S = [[1.3, .9], [.55, 1.38], [-.85, 1.42], [-1.8, 1.0]], GLASS_U = [[1.4, 1.1], [.95, 1.7], [-1.95, 1.74], [-2.3, 1.55], [-2.36, 1.1]];
const COLOURS = ['#0d0f12', '#e9eaec', '#8d939a', '#1b2740', '#5a1218', '#2b3a2e', '#c9c3b5', '#101418'];
function car(parent, kind, colour) {
  const c = ent('car', parent), suv = kind === 'suv';
  meshEnt('body', c, extrudeMesh(suv ? SUV : SEDAN, 1.86), PRESET.paint(colour), [0, 0, 0]);
  meshEnt('glass', c, extrudeMesh(suv ? GLASS_U : GLASS_S, suv ? 1.64 : 1.58), mat({ c: '#07090c', g: .96, m: .5 }), [0, 0, 0], null, false);
  wbox(c, suv ? [-.5, 1.73, 0] : [-.15, 1.405, 0], suv ? [2.8, .05, 1.6] : [1.3, .04, 1.5], PRESET.paint(colour), { shadows: false });
  const tyre = mat({ c: '#111', g: .3 }), rim = PRESET.chrome();
  for (const x of [1.45, -1.5]) for (const z of [-.86, .86]) { prim('cylinder', c, [x, .36, z], [.72, .24, .72], tyre, [90, 0, 0]); prim('cylinder', c, [x, .36, z * 1.02], [.44, .22, .44], rim, [90, 0, 0], false); }
  wbox(c, [2.36, .7, 0], [.08, .12, 1.5], mat({ unlit: true, e: '#fff6e6', ei: 2.2 }), { shadows: false });
  wbox(c, [-2.42, .8, 0], [.06, .1, 1.5], mat({ unlit: true, e: '#ff2a1a', ei: 1.6 }), { shadows: false });
  return c;
}

export function buildTraffic(root, { crossings, signals, z0, z1, lowEnd }) {
  const cars = [], lanes = [-6.3, -2.1, 2.1, 6.3];
  const n = lowEnd ? 6 : 14;
  for (let i = 0; i < n; i++) { const e = car(root, i % 4 === 1 ? 'suv' : 'sedan', COLOURS[i % COLOURS.length]); e.setLocalEulerAngles(0, -90, 0);   // nose towards +z (southbound)
    cars.push({ e, lane: lanes[i % 4], z: z0 + (i / n) * (z1 - z0), v: 9, vmax: 8 + (i % 3) * 1.6, axis: 'z' }); }
  const cross = [];
  for (const C of crossings) for (let i = 0; i < (lowEnd ? 1 : 3); i++) { const e = car(root, i % 2 ? 'suv' : 'sedan', COLOURS[(i + 3) % COLOURS.length]); e.setLocalEulerAngles(0, i % 2 ? 0 : 180, 0);
    cross.push({ e, C, dir: i % 2 ? 1 : -1, x: -120 + i * 70, v: 8, laneZ: C.z + (i % 2 ? -2.6 : 2.6) }); }
  // signal plan: 24 s cycle; avenue green 0-13, amber 13-16, all red 16-17, cross green 17-22, amber 22-24
  let t = 0;
  const phase = () => { const c = t % 24; return { ns: c < 13 ? 'g' : c < 16 ? 'a' : 'r', ew: c >= 17 && c < 22 ? 'g' : c >= 22 ? 'a' : 'r' }; };
  const setHead = (h, s) => { h[0].emissiveIntensity = s === 'r' ? 2.6 : .05; h[1].emissiveIntensity = s === 'a' ? 2.6 : .05; h[2].emissiveIntensity = s === 'g' ? 2.6 : .05; h.forEach(m => m.update()); };
  let lastP = '';
  return {
    cars, update(dt) {
      t += dt; const P = phase(), key = P.ns + P.ew;
      if (key !== lastP) { lastP = key; for (const S of signals) for (const h of S.h) setHead(h, S.ns ? P.ns : P.ew); }
      for (const c of cars) {
        let target = c.vmax;
        for (const C of crossings) { const stop = C.z - C.w / 2 - 4.5, d = stop - c.z; if (d > 0 && d < 22 && P.ns !== 'g') target = Math.min(target, Math.max(0, (d - 1) * .6)); }
        for (const o of cars) if (o !== c && o.lane === c.lane) { const d = o.z - c.z; if (d > 0 && d < 9) target = Math.min(target, Math.max(0, (d - 6) * 1.2)); }
        c.v += (target - c.v) * Math.min(1, dt * (target < c.v ? 3 : 1.2)); c.z += c.v * dt;
        if (c.z > z1) c.z = z0; c.e.setLocalPosition(c.lane, 0, c.z);
      }
      for (const c of cross) { let target = 8; const stop = c.dir > 0 ? -ROAD - 5 : ROAD + 5, d = (stop - c.x) * c.dir; if (d > 0 && d < 20 && P.ew !== 'g') target = Math.max(0, (d - 1) * .6);
        c.v += (target - c.v) * Math.min(1, dt * 2); c.x += c.v * c.dir * dt; if (c.x > 140) c.x = -140; if (c.x < -140) c.x = 140; c.e.setLocalPosition(c.x, 0, c.laneZ); }
    },
    nsGreen: () => phase().ns === 'g',
  };
}

/* pedestrians: load a few avatars and walking clips after the district is visible */
const AV = ['business_female_01', 'business_male_02', 'female_adult_07', 'male_adult_08', 'business_male_05', 'business_female_02'];
function loadGLB(app, name) { return new Promise((ok, no) => app.assets.loadFromUrlAndFilename(`../avatars/${name}.glb`, name + '.glb', 'container', (e, a) => e ? no(e) : ok(a))); }
export async function buildPedestrians(root, { z0, z1, count }) {
  const app = K.app, peds = [];
  try {
    const [mw, fw] = await Promise.all([loadGLB(app, 'm_walk'), loadGLB(app, 'f_walk')]);
    const clip = { m: mw.resource.animations[0].resource, f: fw.resource.animations[0].resource };
    const names = AV.slice(0, Math.max(2, Math.ceil(count / 2)));
    const models = await Promise.all(names.map(n => loadGLB(app, n).catch(() => null)));
    for (let i = 0; i < count; i++) {
      const a = models[i % models.length]; if (!a) continue; const name = names[i % names.length], g = /female/.test(name) ? 'f' : 'm';
      const e = a.resource.instantiateRenderEntity(); root.addChild(e);
      for (const r of e.findComponents('render')) { r.castShadows = K.quality === 'high'; for (const mi of r.meshInstances) { const m = mi.material; if (m && !m.__dv) { m.__dv = true; m.useMetalness = false; m.specular = new pc.Color(.05, .05, .05); m.gloss = .25; m.update(); } } }
      e.addComponent('anim', { activate: true }); e.anim.assignAnimation('Walk', clip[g], undefined, 1, true); e.anim.baseLayer.transition('Walk', 0);
      e.anim.speed = .9 + (i % 3) * .08;
      const side = i % 2 ? 1 : -1, x = side * (ROAD + 3.6 + (i % 3) * 1.1), dir = i % 4 < 2 ? 1 : -1;
      peds.push({ e, x, z: z0 + 10 + ((i * 37) % (z1 - z0 - 20)), dir, v: 1.25 * e.anim.speed });
    }
  } catch (err) { console.warn('pedestrians unavailable', err); }
  return { peds, update(dt) { for (const p of peds) { p.z += p.v * p.dir * dt; if (p.z > z1 - 6 || p.z < z0 + 6) { p.dir *= -1; p.z += p.v * p.dir * dt * 2; } p.e.setLocalPosition(p.x, .15, p.z); p.e.setLocalEulerAngles(0, p.dir > 0 ? 0 : 180, 0); } } };
}
