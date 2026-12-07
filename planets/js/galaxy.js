/* Milky Way planet selector: the two demonstration planets, plus the reserved slots of the 1,000-planet charter. */
import { K, ent, prim, mat, ctex, rng, setSky } from './kit.js';
import { PLANETS } from './registry.js';
const pc = window.pc;

/* value-noise fBm on an equirectangular canvas */
function noise2(seed) { const r = rng(seed), P = new Float32Array(256 * 256); for (let i = 0; i < P.length; i++) P[i] = r();
  const at = (x, y) => P[((y & 255) * 256) + (x & 255)];
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v; }; }
function fbm(n, x, y) { let s = 0, a = .5, f = 1; for (let o = 0; o < 5; o++) { s += a * n(x * f, y * f); a *= .5; f *= 2; } return s; }
function planetTex(kind, seed) {
  const W = K.quality === 'low' ? 256 : 512, H = W / 2, n = noise2(seed);
  const pal = kind === 'commercial' ? { sea: [18, 52, 110], shore: [40, 96, 150], land: [64, 104, 66], high: [150, 140, 110], lights: true }
    : { sea: [40, 70, 98], shore: [196, 150, 96], land: [176, 112, 58], high: [110, 120, 62], lights: false };
  const map = ctex(W, H, (g) => { const img = g.createImageData(W, H), d = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const h = fbm(n, x / W * 8, y / H * 4), lat = Math.abs(y / H - .5) * 2, i = (y * W + x) * 4;
      let c = h < .48 ? pal.sea : h < .5 ? pal.shore : h < .62 ? pal.land : pal.high; if (lat > .86) c = [235, 240, 245];
      const k = .85 + fbm(n, x / W * 40, y / H * 20) * .3; d[i] = c[0] * k; d[i + 1] = c[1] * k; d[i + 2] = c[2] * k; d[i + 3] = 255; }
    g.putImageData(img, 0, 0); }, { repeat: true });
  const lights = pal.lights ? ctex(W, H, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const r = rng(seed + 9);
    for (let k = 0; k < 2600; k++) { const x = r() * W, y = H * .2 + r() * H * .6; if (fbm(n, x / W * 8, y / H * 4) < .5) continue; g.fillStyle = `rgba(255,${190 + r() * 50 | 0},120,${.4 + r() * .6})`; g.fillRect(x, y, 1.2, 1.2); } }, { repeat: true }) : null;
  return { map, lights };
}

export async function buildGalaxy(app, step) {
  const root = new pc.Entity('galaxy'); app.root.addChild(root);
  await step('Painting the Milky Way', () => setSky({ top: '#04060f', horizon: '#120c26', ground: '#04060f', sun: '#b9a0ff', sunDir: [.4, .15, -1], stars: 900, haze: '#2a1d55', exposure: 1.2 }));
  app.scene.ambientLight = new pc.Color(.03, .03, .06);
  try { app.scene.fog.type = pc.FOG_NONE; } catch (e) {}
  const key = new pc.Entity('key'); key.addComponent('light', { type: 'directional', color: new pc.Color(1, .93, .84), intensity: 2.2, castShadows: false }); key.setEulerAngles(30, -60, 0); root.addChild(key);
  const places = [];
  await step('Charting the planets', () => {
    // Digital Valley hub at the centre (link back to the main site)
    prim('sphere', root, [0, 0, 0], 3.2, mat({ unlit: true, e: '#ffe1a0', ei: 3 }), null, false);
    prim('sphere', root, [0, 0, 0], 5, mat({ unlit: true, e: '#d9b45a', ei: .6, op: .18 }), null, false);
    places.push({ id: 'hub', kind: 'hub', name: 'Digital Valley hub', box: { min: new pc.Vec3(-5, -5, -5), max: new pc.Vec3(5, 5, 5) }, tag: [0, 6.5, 0] });
    PLANETS.forEach((P, i) => {
      const a = i === 0 ? -.55 : .55, R = 22, x = Math.sin(a) * R, z = -Math.cos(a) * R * .4, size = 6;
      const pe = ent(P.id, root, [x, 0, z]);
      const t = planetTex(P.theme, i * 17 + 5);
      const m = mat({ map: t.map, g: .35, m: 0, noCache: true, ...(t.lights ? { emap: t.lights, ei: 1.6 } : {}) });
      const s = prim('sphere', pe, [0, 0, 0], size, m, [0, 0, 18], false); s.tags.add('spin');
      prim('sphere', pe, [0, 0, 0], size * 1.06, mat({ unlit: true, e: P.colour, ei: .7, op: .14, cull: pc.CULLFACE_FRONT }), null, false);
      prim('torus', pe, [0, 0, 0], [size * 1.9, size * 1.9, size * 1.9], mat({ unlit: true, e: P.accent, ei: .8, op: .35 }), [72, 0, 0], false);
      places.push({ ...P, kind: 'planet', box: { min: new pc.Vec3(x - size, -size, z - size), max: new pc.Vec3(x + size, size, z + size) }, tag: [x, size * .75 + 2.4, z] });
    });
    // reserved slots for the 1,000-planet charter: shown as faint markers, never as live communities
    const r = rng(4), dim = mat({ c: '#3a4060', g: .3 });
    for (let k = 0; k < 120; k++) { const a = r() * Math.PI * 2, rad = 34 + r() * 40, y = (r() - .5) * 14;
      prim('sphere', root, [Math.cos(a) * rad, y, Math.sin(a) * rad * .5 - 10], .4 + r() * .8, dim, null, false); }
  });
  return { root, places, spawn: { orbit: true } };
}
