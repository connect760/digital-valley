/* Round brilliant cut, 57 facets, at ideal-cut proportions (diameter 1):
   table 57 %, crown height 16.2 % (crown angle ~34.5°), pavilion depth 43.1 % (pavilion angle ~40.8°),
   star facets 50 %, lower girdle facets 77 %, thin girdle 3 %. Flat-shaded so each facet catches light on its own. */
import { K, ctex } from '../kit.js';
const pc = window.pc;
let cached = null;
export function brilliantMesh() {
  if (cached) return cached;
  const P = [], N = [], I = [];
  const tri = (a, b, c) => { const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
    const k = P.length / 3; P.push(...a, ...b, ...c); N.push(...n, ...n, ...n); I.push(k, k + 1, k + 2); };
  const R = .5, rt = .285, gt = .015, hc = .162, hp = .431;
  const at = (ang, r, y) => [Math.cos(ang) * r, y, Math.sin(ang) * r];
  const A = i => i * Math.PI / 4, M = i => (i + .5) * Math.PI / 4;           // main and mid angles
  const crownY = r => gt + (R - r) / (R - rt) * hc;
  const T = i => at(A(i), rt, gt + hc), G = i => at(i * Math.PI / 8, R, gt), Gb = i => at(i * Math.PI / 8, R, -gt);
  const rs = rt + .5 * (R - rt) * 1.0, S = i => at(M(i), rs * .98, crownY(rs * .98));
  const rl = R * (1 - .77), L = i => at(M(i), rl, -gt - hp * .77), C = [0, -gt - hp, 0], top = [0, gt + hc, 0];
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8;
    tri(top, T(j), T(i));                                   // table (8 triangles = 1 facet)
    tri(T(i), T(j), S(i));                                  // star
    tri(T(i), S(i), G(2 * i)); tri(T(i), G(2 * i), S((i + 7) % 8)); // bezel (kite)
    tri(S(i), G(2 * i + 1), G(2 * i)); tri(S(i), G(2 * j), G(2 * i + 1)); // upper girdle (2)
    tri(G(2 * i), G(2 * i + 1), Gb(2 * i + 1)); tri(G(2 * i), Gb(2 * i + 1), Gb(2 * i)); // girdle band
    tri(G(2 * i + 1), G(2 * j), Gb(2 * j)); tri(G(2 * i + 1), Gb(2 * j), Gb(2 * i + 1));
    tri(Gb(2 * i), Gb(2 * i + 1), L(i)); tri(Gb(2 * i + 1), Gb(2 * j), L(i)); // lower girdle (2)
    tri(Gb(2 * j), C, L(i)); tri(Gb(2 * j), L(j), C);        // pavilion main (kite between L(i), L(j))
  }
  // fix winding so normals point outward
  for (let k = 0; k < I.length; k += 3) { const a = I[k] * 3, cx = (P[a] + P[a + 3] + P[a + 6]) / 3, cy = (P[a + 1] + P[a + 4] + P[a + 7]) / 3 - (gt - hp) / 2 * 0, cz = (P[a + 2] + P[a + 5] + P[a + 8]) / 3;
    const ny = cy > 0 ? cy - 0 : cy; const dot = N[a] * cx + N[a + 1] * ny + N[a + 2] * cz;
    if (dot < 0) { for (let v = 0; v < 3; v++) { N[a + v * 3] *= -1; N[a + v * 3 + 1] *= -1; N[a + v * 3 + 2] *= -1; } const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; } }
  const mesh = new pc.Mesh(K.device); mesh.setPositions(P); mesh.setNormals(N); mesh.setIndices(I); mesh.update();
  cached = mesh; return mesh;
}

/* Scintillation: small additive star sprites placed on crown facets. Each sprite brightens only when its facet
   normal is near the mirror direction between the camera and a key light, so the stone twinkles as it turns. */
let starTex = null;
function star() { return starTex || (starTex = ctex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); const c = w / 2;
  const rg = g.createRadialGradient(c, c, 0, c, c, c); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.12, 'rgba(255,250,240,.6)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.9)'; for (const [sx, sy] of [[w, 3], [3, h]]) { const lg = g.createLinearGradient(c - sx / 2, c - sy / 2, c + sx / 2, c + sy / 2); g.fillRect(c - sx / 2, c - sy / 2, sx, sy); } }, { repeat: false, key: 'sparkle' })); }
export function sparkles(parent, size, n = 10) {
  const m = new pc.StandardMaterial(); m.useLighting = false; m.diffuse = new pc.Color(0, 0, 0); m.emissive = new pc.Color(1, 1, 1); m.emissiveMap = star(); m.emissiveIntensity = 4;
  m.opacityMap = star(); m.opacityMapChannel = 'a'; m.blendType = pc.BLEND_ADDITIVE; m.depthWrite = false; m.useFog = false; m.update();
  const list = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + (i % 2) * .3, r = (i % 3 === 0 ? .18 : .36) * size, y = (i % 3 === 0 ? .17 : .1) * size;
    const e = new pc.Entity('spark'); e.addComponent('render', { type: 'plane', material: m, castShadows: false }); e.setLocalPosition(Math.cos(a) * r, y, Math.sin(a) * r); parent.addChild(e);
    const nrm = new pc.Vec3(Math.cos(a) * .6, .8, Math.sin(a) * .6).normalize(); list.push({ e, nrm, phase: i * 1.7 }); }
  const light = new pc.Vec3(.3, 1, .4).normalize(), wn = new pc.Vec3(), tv = new pc.Vec3(), hv = new pc.Vec3();
  return { update(cam, t) { const cp = cam.getPosition();
    for (const s of list) { const p = s.e.getPosition(); parent.getWorldTransform().transformVector(s.nrm, wn); wn.normalize();
      tv.sub2(cp, p).normalize(); hv.add2(tv, light).normalize(); const k = Math.pow(Math.max(0, wn.dot(hv)), 14) * (.6 + .4 * Math.sin(t * 7 + s.phase));
      const sc = size * .8 * k; s.e.enabled = sc > .002; if (!s.e.enabled) continue;
      s.e.lookAt(cp); s.e.rotateLocal(90, 0, 0); s.e.setLocalScale(sc, sc, sc); } } };
}
