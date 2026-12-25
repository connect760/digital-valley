/* Builds the ground of one planet off the main thread: height field, water erosion, then baked sunlight and sky light. */
import {rng, offPaving} from './gen.js';
const SPAN = 3000;
onmessage = ({data:{d, N, drops}}) => { const t0 = performance.now(), out = build(d, N, drops); postMessage({...out, ms:performance.now() - t0}, [out.H.buffer, out.T.buffer]); };
function build(d, N, drops){
  const R = rng(d.seed ^ 0x5bd1e995), P = new Uint16Array(512); { const a = [...Array(256).keys()]; for(let i = 255; i > 0; i--){ const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } for(let i = 0; i < 512; i++) P[i] = a[i & 255]; }
  const V = new Float32Array(256).map(() => R() * 2 - 1); let gx = 0, gz = 0;
  /* value noise with slopes left in gx, gz */
  const ns = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), f = x - xi, g = z - zi, u = f*f*f*(f*(f*6-15)+10), v = g*g*g*(g*(g*6-15)+10), du = 30*f*f*(f*(f-2)+1), dv = 30*g*g*(g*(g-2)+1), X = xi & 255, Z = zi & 255;
    const a = V[P[P[X] + Z]], b = V[P[P[X+1] + Z]], c = V[P[P[X] + Z + 1]], e = V[P[P[X+1] + Z + 1]], k1 = b - a, k2 = c - a, k4 = a - b - c + e; gx = du * (k1 + k4 * v); gz = dv * (k2 + k4 * u); return a + k1*u + k2*v + k4*u*v; };
  const fbm = (x, z, o) => { let s = 0, a = .5; for(let i = 0; i < o; i++){ s += a * ns(x, z); const t = x * 1.6 - z * 1.2; z = x * 1.2 + z * 1.6; x = t + 17.3; a *= .5; } return s; };
  const mount = (x, z, o, k = 1) => { let s = 0, a = .5, dx = 0, dz = 0; for(let i = 0; i < o; i++){ const n = ns(x, z); dx += gx; dz += gz; s += a * (n * .5 + .5) / (1 + k * (dx*dx + dz*dz)); const t = x * 1.6 - z * 1.2; z = x * 1.2 + z * 1.6; x = t + 9.7; a *= .5; } return s; };
  const ridge = (x, z, o) => { let s = 0, a = .5, w = 1; for(let i = 0; i < o; i++){ let n = 1 - Math.abs(ns(x, z)); n *= n * w; w = Math.min(1, n * 1.7); s += a * n; const t = x * 1.6 - z * 1.2; z = x * 1.2 + z * 1.6; x = t + 5.1; a *= .5; } return s; };
  const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const ox = R() * 200, oz = R() * 200, big = .75 + R() * .6, bearing = R() * 6.28, L = d.look, F = d.landform, craters = [];
  if(F === 'craters') for(let i = 0; i < 90; i++){ const a = R() * 6.283, q = 130 + Math.pow(R(), .7) * 1300, r = 14 + Math.pow(R(), 4) * 260; craters.push([Math.cos(a) * (q + r), Math.sin(a) * (q + r), r]); }
  const raw = (x, z) => { const r = Math.hypot(x, z + 30), far = ss(150, 620, r), rim = ss(300, 1050, r), u = x / 420 + ox, v = z / 420 + oz; let h = 0;
    if(L === 'gas'){ const w = fbm(u * .6, v * .6, 3) * 1.4, b = 1 - Math.abs(ns(u * 1.7 + w, v * 1.7)), c = 1 - Math.abs(ns(u * 4.3, v * 4.3 + w)), e = 1 - Math.abs(ns(u * 10, v * 10)), g = 1 - Math.abs(ns(u * 23, v * 23)); h = -72 + 46 * b * b + 20 * c * c + 8 * e + 3.4 * g; if(F === 'towers') h += rim * 330 * big * Math.pow(Math.max(0, fbm(u * .9 + 3, v * .9, 3) + .28), 1.6) * (1.1 + .5 * c + .22 * e); else h += rim * 60 * b; return h; }
    if(F === 'dunes'){ const c = Math.cos(bearing), s = Math.sin(bearing), a = x * c + z * s, b = -x * s + z * c, w = fbm(u, v, 3) * 150, du = q => { q -= Math.floor(q); return q < .72 ? Math.pow(q / .72, 1.6) : Math.pow(1 - (q - .72) / .28, 1.25); }; const amp = .4 + .6 * (fbm(u * .8 + 7, v * .8, 2) + .5); h = (5 + 30 * far) * amp * du((a + w + 24 * ns(b / 95, 3.3)) / 210) + (1.4 + 5 * far) * du((a + w * .7 + 12 * ns(b / 40, 8)) / 58) + rim * 190 * big * mount(u * .75, v * .75, 7, .8); }
    else if(F === 'mesas'){ const n = fbm(u * .9, v * .9, 6) + .14; let q = Math.max(0, n) * 4.2 * big; const st = Math.floor(q), f = q - st; q = st + Math.pow(ss(.0, .34, f), .8) * .93 + f * .07; h = far * q * 74 + 9 * fbm(u * 3, v * 3, 5) * (.3 + far); }
    else if(F === 'craters'){ h = 60 * fbm(u * .8, v * .8, 6) * (.12 + far) + 4 * fbm(u * 8, v * 8, 4) + rim * 150 * big * ridge(u * .7, v * .7, 6); for(const [cx, cz, cr] of craters){ const q = Math.hypot(x - cx, z - cz) / cr; if(q < 2.2){ const w = 1 + .12 * ns(x / cr * 3 + 9, z / cr * 3), t = q * w; h += cr * .20 * (t < 1 ? Math.max(t * t * 1.6 - 1.05, -.72) + (cr > 90 ? .5 * Math.exp(-t * t * 40) : 0) : .55 * Math.exp(-(t - 1) * 3.4)); } } }
    else if(F === 'isles'){ const n = fbm(u * 1.15 + .4, v * 1.15, 7); h = far * (n * 210 + 14) * big + 5 * fbm(u * 4, v * 4, 4) + rim * 90 * mount(u, v, 6); h = h < 0 ? h * .5 : h * (.6 + h / 200); }
    else if(F === 'cliffs'){ const n = fbm(u * .8, v * .8, 6); h = far * (ss(-.05, .06, n) * 88 * big + n * 130 + 40 * ridge(u * 2, v * 2, 5)) - far * 18; }
    else if(F === 'glacier'){ h = rim * 460 * big * Math.pow(ridge(u * .55, v * .55, 8), 1.35) + 7 * fbm(u * 2, v * 2, 5) - 14 * far * (1 - rim) * Math.abs(ns(u * 6, v * 2)); }
    else if(F === 'shield'){ const c = [Math.cos(bearing) * 950, -900], q = Math.hypot(x - c[0], z - c[1]); h = 420 * big * Math.pow(Math.max(0, 1 - q / 1000), 1.35) - 95 * Math.exp(-q * q / 9000) + far * 85 * mount(u * 1.6, v * 1.6, 8, .5) + 10 * ridge(u * 5, v * 5, 5) * (.25 + far) - 16 * far; }
    else { h = far * 60 * mount(u * 1.8, v * 1.8, 6) + rim * (F === 'peaks' ? 640 : 470) * big * mount(u * .72, v * .72, 9, 1.1) + 7 * fbm(u * 4, v * 4, 4) - (L === 'ocean' ? 26 * far * (1 - .5 * rim) : 0); }
    if(L === 'lava'){ const w = fbm(u * 2, v * 2, 3) * .9, c = Math.abs(ns(u * 1.15 + w + 4, v * 1.15 - w)), e = Math.abs(ns(u * 2.6 - w, v * 2.6 + w + 9)); h = Math.max(h, -1) + 2.5 - 13 * (1 - ss(.04, .17, c)) * (1 - .7 * rim) - 8 * (1 - ss(.03, .11, e)) * (1 - rim); }
    return h; };
  let H = new Float32Array(N * N); const cell = SPAN / N, W = i => (i + .5) * cell - SPAN / 2;
  for(let j = 0; j < N; j++) for(let i = 0; i < N; i++) H[j * N + i] = raw(W(i), W(j));
  if(L !== 'gas' && F !== 'dunes') erode(H, N, drops, R, cell);
  const deep = L === 'gas' ? -1e9 : -.42;
  if(L !== 'gas') for(let j = 0; j < N; j++) for(let i = 0; i < N; i++){ const x = W(i), z = W(j); if(Math.hypot(x, z + 40) > 330) continue; const off = offPaving(d, x, z), t = ss(2, L === 'ocean' || L === 'lava' ? 42 : 70, off), k = j * N + i; H[k] = deep * (1 - t) + (deep + (H[k] - deep) * (.35 + .65 * t)) * t; }
  /* light: slope, sun shadow with soft edge, open sky */
  const T = new Uint8Array(N * N * 4), sx = d.sun[0], sy = d.sun[1], sz = d.sun[2], sh = Math.hypot(sx, sz), ux = sx / sh, uz = sz / sh, rise = sy / sh, at = (x, z) => { x = Math.max(0, Math.min(N - 1.001, x)); z = Math.max(0, Math.min(N - 1.001, z)); const i = x | 0, j = z | 0, f = x - i, g = z - j, k = j * N + i, r = i < N - 1 ? 1 : 0, b = j < N - 1 ? N : 0; return (H[k] * (1 - f) + H[k + r] * f) * (1 - g) + (H[k + b] * (1 - f) + H[k + b + r] * f) * g; };
  const DIR = [[1,0],[.7,.7],[0,1],[-.7,.7],[-1,0],[-.7,-.7],[0,-1],[.7,-.7]];
  for(let j = 0; j < N; j++) for(let i = 0; i < N; i++){ const k = j * N + i, h = H[k], l = H[j * N + Math.max(0, i - 1)], r = H[j * N + Math.min(N - 1, i + 1)], u = H[Math.max(0, j - 1) * N + i], b = H[Math.min(N - 1, j + 1) * N + i]; let nx = (l - r) / (2 * cell), nz = (u - b) / (2 * cell); const q = 1 / Math.sqrt(nx * nx + nz * nz + 1);
    let vis = 1; for(let s = 1.5, n = 0; n < 22; n++, s *= 1.26){ const y = h + rise * s * cell, g = at(i + ux * s, j + uz * s) - y; vis = Math.min(vis, .5 - g / (s * cell * .07)); if(vis <= 0 || y > 700) break; }
    let sky = 0; for(const [a, c] of DIR){ let m = 0; for(const s of [2, 5, 13]){ const g = (at(i + a * s, j + c * s) - h) / (s * cell); if(g > m) m = g; } sky += 1 - m / Math.sqrt(1 + m * m); }
    T[k * 4] = (nx * q * .5 + .5) * 255; T[k * 4 + 1] = (nz * q * .5 + .5) * 255; T[k * 4 + 2] = Math.max(0, Math.min(1, vis)) * 255; T[k * 4 + 3] = sky / 8 * 255; }
  return {H, T, N, SPAN};
}
/* rain drops that carry soil downhill (after H. T. Beyer, 2015) */
function erode(H, N, drops, R, cell){ const k = 1 / cell, h = H; for(let i = 0; i < H.length; i++) h[i] *= k;
  for(let n = 0; n < drops; n++){ let x = R() * (N - 3) + 1, y = R() * (N - 3) + 1, dx = 0, dy = 0, sp = 1, wa = 1, se = 0;
    for(let s = 0; s < 34; s++){ const i = x | 0, j = y | 0, u = x - i, v = y - j, q = j * N + i, a = h[q], b = h[q + 1], c = h[q + N], e = h[q + N + 1], gx = (b - a) * (1 - v) + (e - c) * v, gy = (c - a) * (1 - u) + (e - b) * u, y0 = a*(1-u)*(1-v) + b*u*(1-v) + c*(1-u)*v + e*u*v;
      dx = dx * .08 - gx * .92; dy = dy * .08 - gy * .92; const l = Math.hypot(dx, dy); if(l < 1e-6) break; dx /= l; dy /= l; x += dx; y += dy; if(x < 1 || y < 1 || x >= N - 2 || y >= N - 2) break;
      const I = x | 0, J = y | 0, U = x - I, G = y - J, Q = J * N + I, y1 = h[Q]*(1-U)*(1-G) + h[Q+1]*U*(1-G) + h[Q+N]*(1-U)*G + h[Q+N+1]*U*G, dh = y1 - y0, cap = Math.max(-dh, .01) * sp * wa * 3.2;
      let m; if(se > cap || dh > 0){ m = dh > 0 ? Math.min(dh, se) : (se - cap) * .3; se -= m; } else { m = -Math.min((cap - se) * .28, -dh); se -= m; }
      h[q] += m*(1-u)*(1-v); h[q+1] += m*u*(1-v); h[q+N] += m*(1-u)*v; h[q+N+1] += m*u*v; sp = Math.sqrt(Math.max(0, sp * sp - dh * 4)); wa *= .985; } }
  for(let i = 0; i < H.length; i++) h[i] *= cell; }
