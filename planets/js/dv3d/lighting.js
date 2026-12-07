/* Layered lighting: direct sun + sky, image-based environment lighting from reflection probes, clustered local
   lights, shadow cascades, SSAO and bloom. Presets keep light direction, exposure and colour temperature consistent. */
import { K, col, rng } from '../kit.js';
const pc = window.pc;

/* Bake a cubemap from a direction -> [r,g,b] (linear-ish 0..n) function, then pre-filter it into an env atlas. */
export function bakeProbe(fn, size = K.quality === 'low' ? 96 : 192) {
  // HDR: stored as RGBM (gamma-2 colour times a shared multiplier in alpha, range 0..64 linear), so light sources
  // brighter than white survive into reflections instead of being clipped
  const dir = (f, u, v) => { const a = 2 * u - 1, b = 2 * v - 1; return [[1, -b, -a], [-1, -b, a], [a, 1, b], [a, -1, -b], [a, -b, 1], [-a, -b, -1]][f]; };
  const cube = new pc.Texture(K.device, { name: 'probe', cubemap: true, width: size, height: size, format: pc.PIXELFORMAT_RGBA8, type: pc.TEXTURETYPE_RGBM, mipmaps: true });
  for (let f = 0; f < 6; f++) { const d = cube.lock({ face: f });
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const [dx, dy, dz] = dir(f, (x + .5) / size, (y + .5) / size); const l = Math.hypot(dx, dy, dz); const c = fn(dx / l, dy / l, dz / l), i = (y * size + x) * 4;
      const r = Math.sqrt(Math.max(0, c[0])), g = Math.sqrt(Math.max(0, c[1])), b = Math.sqrt(Math.max(0, c[2]));
      const m = Math.min(1, Math.max(1 / 255, Math.ceil(Math.max(r, g, b) / 8 * 255) / 255)), k = 255 / (m * 8);
      d[i] = Math.min(255, Math.round(r * k)); d[i + 1] = Math.min(255, Math.round(g * k)); d[i + 2] = Math.min(255, Math.round(b * k)); d[i + 3] = Math.round(m * 255); } }
  cube.unlock();
  const src = pc.EnvLighting.generateLightingSource(cube); const atlas = pc.EnvLighting.generateAtlas(src); src.destroy();
  return { cube, atlas };
}
const lin = h => { const c = col(h); return [Math.pow(c.r, 2.2), Math.pow(c.g, 2.2), Math.pow(c.b, 2.2)]; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/* time-of-day presets: sun elevation/azimuth (deg), colours, intensities, exposure, fog, emissive levels */
export const PRESETS = {
  sunrise: { el: 6, az: 75, sun: '#ffb27a', sunI: 1.6, zen: '#3e5f9a', hor: '#f4b48c', gnd: '#3a3430', exp: 1.45, fog: '#d9b6a2', fogD: .0045, amb: .09, windows: .35, lamps: .4 },
  morning: { el: 24, az: 110, sun: '#fff0dc', sunI: 2.4, zen: '#4f86d1', hor: '#cfe0ef', gnd: '#5b5650', exp: 1.2, fog: '#c7d6e4', fogD: .0028, amb: .14, windows: .1, lamps: 0 },
  noon: { el: 62, az: 170, sun: '#fffaf0', sunI: 2.9, zen: '#3c79cf', hor: '#d9e7f2', gnd: '#64605a', exp: 1.05, fog: '#d5e1ec', fogD: .0022, amb: .16, windows: .05, lamps: 0 },
  golden: { el: 9, az: 250, sun: '#ffbe7d', sunI: 2.3, zen: '#36578f', hor: '#f3b07a', gnd: '#5a4e44', exp: 1.5, fog: '#d7a88a', fogD: .0036, amb: .1, windows: .45, lamps: .6 },
  sunset: { el: 2.5, az: 262, sun: '#ff9a5c', sunI: 1.4, zen: '#273d6e', hor: '#f08a5a', gnd: '#2f2a28', exp: 1.6, fog: '#b98274', fogD: .004, amb: .08, windows: .8, lamps: 1 },
  night: { el: -18, az: 250, sun: '#9fb3ff', sunI: .12, zen: '#050913', hor: '#1b2340', gnd: '#0b0b0e', exp: 1.5, fog: '#141a2c', fogD: .005, amb: .05, windows: 1.25, lamps: 1.6, stars: true },
};
export const INTERIOR = { exp: 1.05 };

export function skyFn(P) {
  const az = P.az * Math.PI / 180, el = P.el * Math.PI / 180, sd = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
  const Z = lin(P.zen), H = lin(P.hor), G = lin(P.gnd), S = lin(P.sun), r = rng(5);
  return (x, y, z) => {
    let c = y >= 0 ? mix(H, Z, Math.pow(y, .5)) : mix(H, G, Math.min(1, -y * 5));
    const cs = x * sd[0] + y * sd[1] + z * sd[2];
    const glow = Math.pow(Math.max(0, cs), 8) * .35 + Math.pow(Math.max(0, cs), 90) * 1.2 + (cs > .9996 ? 30 : 0) * (P.el > -2 ? 1 : 0);
    c = c.map((v, i) => v + S[i] * glow);
    if (y > 0 && y < .35) { const band = Math.sin(x * 9 + z * 5) * .5 + .5; c = c.map(v => v * (1 - .1 * band * (1 - y * 3))); } // soft cloud banding near the horizon
    if (P.stars && y > .05 && r() > .9965) c = [1.4, 1.4, 1.5];
    return c;
  };
}
export function sunDir(P) { const az = P.az * Math.PI / 180, el = P.el * Math.PI / 180; return new pc.Vec3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); }

/* interior probe: warm walls, bright ceiling downlights and a luminous back wall, so polished metal and stone
   reflect a believable boutique rather than the outdoor sky */
export function interiorFn() {
  return (x, y, z) => {
    let c = y > .2 ? [.55, .45, .34] : y < -.3 ? [.22, .2, .19] : [.42, .32, .22];
    if (y > .55) { const a = Math.atan2(z, x) * 4, b = Math.acos(y) * 9; if (Math.sin(a * 3) > .8 && Math.sin(b * 2) > .6) c = [7, 6.3, 5.4]; }
    if (Math.abs(y) < .25 && x > .6) c = [2.2, 1.7, 1.2];
    return c;
  };
}
/* studio probe for product close-ups: dark surround with rectangular softboxes that create crisp highlights */
export function studioFn() {
  return (x, y, z) => {
    let c = [.025, .025, .03];
    const box = (cx, cy, cz, s, k) => { const d = x * cx + y * cy + z * cz; if (d > s) c = c.map(v => v + k); };
    box(0, .8, .6, .93, 9); box(.75, .45, -.45, .95, 6); box(-.8, .35, -.3, .96, 5); box(0, .2, -.98, .975, 3.5);
    if (y < -.2) c = [.05, .045, .05];
    return c;
  };
}

/* jeweller's probe: what a stone sees in a well-lit showroom. A dark surround with a grid of small, cool-white
   ceiling LEDs and two softboxes. Flat facets each pick up a different spot, so the stone reads as crisp
   light-and-dark contrast (brilliance) rather than a uniform grey. Neutral white keeps platinum white. */
export function jewelFn() {
  return (x, y, z) => {
    let c = y > 0 ? [.75, .76, .8] : [.32, .32, .34];
    const u = Math.atan2(z, x) / Math.PI * 11, v = Math.acos(Math.max(-1, Math.min(1, y))) / Math.PI * 16;
    const du = Math.abs(u - Math.round(u)), dv = Math.abs(v - Math.round(v)), cell = (Math.round(u) * 7 + Math.round(v) * 13) & 7;
    if (du < .11 && dv < .16) c = cell === 0 ? [22, 17, 11] : cell === 1 ? [11, 15, 24] : [20, 20, 21];   // mostly white LEDs, a few warm/cool
    else if (du < .2 && dv < .26) c = [.06, .06, .07];                                                    // dark mullions around lights add contrast
    const box = (cx, cy, cz, s, k) => { if (x * cx + y * cy + z * cz > s) c = c.map(v => v + k); };
    box(.7, .35, .62, .965, 6); box(-.75, .3, -.58, .97, 5); box(0, .1, -1, .985, 3);
    return c;
  };
}
