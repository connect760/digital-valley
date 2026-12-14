// Planet America 2050 · Fifth Avenue. Every conventional building in the street model is rebuilt as
// 2050 architecture on its existing footprint: twisted and tapering glass towers, crystal prisms,
// organic garden towers, cantilevered stacks, terraced sky gardens, sails, diagrids, twin towers and
// glass pavilions, on glass podiums that keep every shopfront where it was.
// All geometry is procedural and merged by material, so the whole city is a handful of draw calls.
import * as THREE from "../../vendor/three/three.module.min.js";
import { mergeGeometries } from "../../vendor/three/BufferGeometryUtils.js";

const BAY = 12, STOREY = 14.4; // same facade tile scale as the street model (4 bays x 4 storeys)
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909), (s ^= s >>> 16) >>> 0) / 4294967296); }
function cnv(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }

// ---------- facade materials (map + night emissive map, tiled at world scale) ----------
function skin(kind, seed, renderer) {
  const S = 512, r = rng(seed), [c, g] = cnv(S, S), [e, ge] = cnv(S, S); ge.fillStyle = "#000"; ge.fillRect(0, 0, S, S);
  const rows = 4, rh = S / rows;
  const lit = (x, y, w, h, p = .26) => { if (r() < p) { ge.fillStyle = r() < .7 ? `hsl(${36 + r() * 12},${60 + r() * 25}%,${58 + r() * 18}%)` : `hsl(${195 + r() * 25},55%,${62 + r() * 15}%)`; ge.fillRect(x, y, w, h); } };
  const grad = (y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, S * .3, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  switch (kind) {
    case "electro": { // smart electrochromic glass: deep teal to blue, slim mullions, tinted bands
      for (let row = 0; row < rows; row++) { g.fillStyle = grad(row * rh, row * rh + rh, "#2a5873", "#0d2236"); g.fillRect(0, row * rh, S, rh); g.fillStyle = "rgba(10,25,40,.55)"; g.fillRect(0, row * rh + rh - 10, S, 10);
        for (let k = 0; k < 8; k++) { const x = k * S / 8; g.fillStyle = `rgba(${120 + r() * 60},${200 + r() * 40},255,${.05 + r() * .12})`; g.fillRect(x, row * rh, S / 8, rh - 10); g.fillStyle = "rgba(200,230,255,.5)"; g.fillRect(x, row * rh, 2, rh); lit(x + 3, row * rh + 4, S / 8 - 6, rh - 18); } } break; }
    case "silver": { // high-performance mirror glass
      for (let row = 0; row < rows; row++) { g.fillStyle = grad(row * rh, row * rh + rh, "#8496a8", "#3a4b5c"); g.fillRect(0, row * rh, S, rh); g.fillStyle = "rgba(255,255,255,.7)"; g.fillRect(0, row * rh + rh - 4, S, 4);
        for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(60,80,100,.35)"; g.fillRect(k * S / 6, row * rh, 2, rh); lit(k * S / 6 + 3, row * rh + 3, S / 6 - 6, rh - 10, .3); } } break; }
    case "pv": { // photovoltaic glass: indigo cells with silver busbars
      g.fillStyle = "#0e1a3c"; g.fillRect(0, 0, S, S);
      for (let y = 0; y < S; y += 32) for (let x = 0; x < S; x += 32) { g.fillStyle = `hsl(${222 + r() * 10},${55 + r() * 15}%,${16 + r() * 8}%)`; g.fillRect(x + 2, y + 2, 28, 28); g.fillStyle = "rgba(190,205,230,.35)"; g.fillRect(x + 2, y + 15, 28, 1); }
      for (let row = 0; row < rows; row++) { g.fillStyle = "rgba(170,190,220,.7)"; g.fillRect(0, row * rh, S, 3); for (let k = 0; k < 8; k++) lit(k * 64 + 4, row * rh + rh * .55, 56, rh * .38, .35); } break; }
    case "titanium": { // brushed titanium panels with ribbon windows
      g.fillStyle = "#8d949b"; g.fillRect(0, 0, S, S); for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${r() < .5 ? 255 : 0},${r() < .5 ? 255 : 0},${r() < .5 ? 255 : 0},.03)`; g.fillRect(0, r() * S, S, 1); }
      for (let row = 0; row < rows; row++) { const y = row * rh + rh * .38; g.fillStyle = grad(y, y + rh * .44, "#41627d", "#1b2b3b"); g.fillRect(0, y, S, rh * .44); g.fillStyle = "#c6ccd2"; g.fillRect(0, y - 3, S, 3); for (let k = 0; k < 8; k++) { g.fillStyle = "#5a6168"; g.fillRect(k * 64, y, 3, rh * .44); lit(k * 64 + 4, y + 2, 58, rh * .4); } } break; }
    case "carbon": { // carbon-fibre skin with ribbon glazing (LED seams are separate geometry)
      g.fillStyle = "#15181c"; g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 8) for (let x = 0; x < S; x += 8) { g.fillStyle = (x / 8 + y / 8) % 2 ? "#1f2328" : "#121418"; g.fillRect(x, y, 8, 8); }
      for (let row = 0; row < rows; row++) { const y = row * rh + rh * .3; g.fillStyle = grad(y, y + rh * .5, "#2b3f55", "#0c141e"); g.fillRect(0, y, S, rh * .5); for (let k = 0; k < 8; k++) lit(k * 64 + 3, y + 3, 58, rh * .46, .45); } break; }
    case "garden": { // glass with planted balconies (vertical garden)
      for (let row = 0; row < rows; row++) { g.fillStyle = grad(row * rh, row * rh + rh, "#4f7686", "#203845"); g.fillRect(0, row * rh, S, rh); for (let k = 0; k < 8; k++) lit(k * 64 + 3, row * rh + 3, 58, rh * .6, .3);
        const y = row * rh + rh * .7; g.fillStyle = "#e8e6df"; g.fillRect(0, y, S, rh * .08); for (let x = 0; x < S; x += 4) { g.fillStyle = `hsl(${95 + r() * 40},${40 + r() * 25}%,${22 + r() * 22}%)`; g.beginPath(); g.arc(x, y - r() * 6, 3 + r() * 6, 0, 7); g.fill(); g.fillRect(x, y, 4, rh * .25 * r()); } } break; }
    case "crystal": { // pale crystal glass with faceted reflections
      for (let row = 0; row < rows; row++) { g.fillStyle = grad(row * rh, row * rh + rh, "#c9d8e6", "#7d95ad"); g.fillRect(0, row * rh, S, rh); for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(${200 + r() * 55},${200 + r() * 55},255,.25)`; g.beginPath(); g.moveTo(k * 128, row * rh); g.lineTo(k * 128 + 128, row * rh + rh * r()); g.lineTo(k * 128 + 40, row * rh + rh); g.fill(); g.fillStyle = "rgba(255,255,255,.8)"; g.fillRect(k * 128, row * rh, 2, rh); lit(k * 128 + 4, row * rh + 4, 120, rh - 10, .28); } g.fillStyle = "#ffffff"; g.fillRect(0, row * rh, S, 2); } break; }
    case "led": { // dark glass skin with a programmable LED lattice
      g.fillStyle = "#0d1420"; g.fillRect(0, 0, S, S); for (let row = 0; row < rows; row++) { g.fillStyle = grad(row * rh, row * rh + rh, "#1e3247", "#0b121b"); g.fillRect(0, row * rh, S, rh - 6); for (let k = 0; k < 8; k++) lit(k * 64 + 3, row * rh + 3, 58, rh - 14, .32); }
      for (let y = 0; y < S; y += 16) { ge.fillStyle = `hsla(${190 + (y / S) * 80},90%,60%,.85)`; ge.fillRect(0, y, S, 2); g.fillStyle = "rgba(120,200,255,.25)"; g.fillRect(0, y, S, 2); } break; }
    case "podium": { // retail podium: full-height clear glass, slim black frames, warm interiors
      g.fillStyle = "#1b1e22"; g.fillRect(0, 0, S, S); for (let k = 0; k < 4; k++) { const x = k * 128 + 6; const q = g.createLinearGradient(0, 0, 0, S); q.addColorStop(0, "#8fa1b0"); q.addColorStop(1, "#4b5864"); g.fillStyle = q; g.fillRect(x, 6, 116, S - 12);
        ge.fillStyle = `hsl(${34 + r() * 10},70%,${62 + r() * 12}%)`; ge.fillRect(x, 6, 116, S - 12); } break; }
  }
  const T = cv => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4; return t; };
  return { map: T(c), emissiveMap: T(e) };
}
const SKINS = {
  electro: { metal: .6, rough: .1, env: 1.2 }, silver: { metal: .8, rough: .1, env: 1.25 }, pv: { metal: .5, rough: .12, env: 1.4 }, titanium: { metal: .75, rough: .35, env: 1.1 },
  carbon: { metal: .3, rough: .45, env: .9 }, garden: { metal: .2, rough: .4, env: 1 }, crystal: { metal: .45, rough: .07, env: 1.3, irid: true }, led: { metal: .5, rough: .1, env: 1.4 }, podium: { metal: .4, rough: .15, env: .8 },
};

// ---------- geometry ----------
// Superellipse section: p = 2 is an ellipse, larger p is a rounded rectangle.
function sect(a, b, p, n, rot = 0, ox = 0, oz = 0) {
  const out = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2 + Math.PI / n, ct = Math.cos(t), st = Math.sin(t); const x = a * Math.sign(ct) * Math.pow(Math.abs(ct), 2 / p), z = b * Math.sign(st) * Math.pow(Math.abs(st), 2 / p); out.push([x * c - z * s + ox, x * s + z * c + oz]); }
  return out;
}
// Loft: side walls through sections [{y, pts}] (same count), world-scale UVs, optional top cap.
function loft(cx, cz, secs, cap = true) {
  const P = [], U = [], n = secs[0].pts.length;
  for (let l = 0; l < secs.length - 1; l++) {
    const A = secs[l], B = secs[l + 1]; let ua = 0, ub = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a0 = A.pts[i], a1 = A.pts[j], b0 = B.pts[i], b1 = B.pts[j];
      const la = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), lb = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]);
      const v0 = A.y / STOREY, v1 = B.y / STOREY, u0a = ua / BAY, u1a = (ua + la) / BAY, u0b = ub / BAY, u1b = (ub + lb) / BAY;
      P.push(cx + a0[0], A.y, cz + a0[1], cx + b1[0], B.y, cz + b1[1], cx + a1[0], A.y, cz + a1[1], cx + a0[0], A.y, cz + a0[1], cx + b0[0], B.y, cz + b0[1], cx + b1[0], B.y, cz + b1[1]);
      U.push(u0a, v0, u1b, v1, u1a, v0, u0a, v0, u0b, v1, u1b, v1); ua += la; ub += lb;
    }
  }
  if (cap) { const T = secs[secs.length - 1]; let mx = 0, mz = 0; T.pts.forEach(p => { mx += p[0] / n; mz += p[1] / n; });
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; P.push(cx + mx, T.y, cz + mz, cx + T.pts[j][0], T.y, cz + T.pts[j][1], cx + T.pts[i][0], T.y, cz + T.pts[i][1]); U.push(.01, .01, .02, .01, .02, .02); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
}
const prism = (cx, cz, a, b, p, n, y0, y1, rot = 0) => loft(cx, cz, [{ y: y0, pts: sect(a, b, p, n, rot) }, { y: y1, pts: sect(a, b, p, n, rot) }]);
const box = (x0, x1, y0, y1, z0, z1) => { const a = (x1 - x0) / 2, b = (z1 - z0) / 2, pts = [[a, b], [-a, b], [-a, -b], [a, -b]]; return loft((x0 + x1) / 2, (z0 + z1) / 2, [{ y: y0, pts }, { y: y1, pts }]); };

// ---------- fictional names (invented syllables, no real brands) ----------
const SYL_A = ["Aur", "Vel", "Ser", "Lum", "Cal", "Nov", "Thal", "Or", "Ver", "Ael", "Cyr", "Hal", "Ism", "Kael", "Mir", "Ost", "Pell", "Quor", "Ryn", "Sol", "Tess", "Ulm", "Vy", "Zar"];
const SYL_B = ["ion", "ara", "ennis", "ova", "ith", "elle", "orin", "iva", "andra", "ethe", "yra", "onde", "ivar", "essa", "aris", "elon"];
const KIND_NAME = { twist: "Helix", taper: "Spire", crystal: "Prism", organic: "Gardens", stack: "Stack", terrace: "Terraces", sail: "Sail", diagrid: "Lattice", twin: "Twin Towers", pavilion: "Pavilion", fins: "Tower" };

// ---------- building types ----------
const TYPES = ["twist", "taper", "crystal", "organic", "stack", "terrace", "sail", "diagrid", "twin", "fins"];
const SKIN_FOR = { twist: ["electro", "led", "silver"], taper: ["electro", "pv", "silver"], crystal: ["crystal", "electro"], organic: ["garden", "electro"], stack: ["titanium", "carbon", "electro"], terrace: ["garden", "titanium", "pv"],
  sail: ["electro", "crystal", "silver"], diagrid: ["pv", "titanium", "silver"], twin: ["silver", "electro", "led"], fins: ["carbon", "titanium", "led"], pavilion: ["crystal", "electro", "garden"] };

export function buildCity2050(scene, list, { renderer, low = false } = {}) {
  const group = new THREE.Group(); group.name = "planet-america-2050"; scene.add(group);
  const bins = {}; const add = (k, g, tint) => { g = g.index ? g.toNonIndexed() : g; if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set(tint || [1, 1, 1], i * 3); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); (bins[k] ||= []).push(g); };
  const names = [];
  const R = rng(2050);
  list.forEach((b, idx) => {
    const r = rng(9001 + idx * 131), w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, far = b.kind === "filler" && Math.abs(cx) > 160;
    const mid = b.kind === "filler" && !far, N = far || low ? 10 : mid ? 16 : 24, H = Math.max(18, b.h * (b.kind === "avenue" ? 1 : 1) * (0.92 + r() * .25));
    const tint = (() => { const v = .86 + r() * .2, wv = (r() - .5) * .1; return [v + wv, v, v - wv]; })();
    let type = H < 42 ? "pavilion" : TYPES[Math.floor(r() * TYPES.length)];
    if (b.kind === "filler" && far && type !== "pavilion") type = ["taper", "twist", "crystal", "organic", "fins", "taper"][Math.floor(r() * 6)];
    const sk = SKIN_FOR[type][Math.floor(r() * SKIN_FOR[type].length)];
    // podium: the street storey stays on the building line so every shopfront keeps its place
    const podH = b.kind === "avenue" ? 7 + Math.floor(r() * 2) * 3.6 : 6.5;
    add("podium", box(b.x0, b.x1, 0, podH, b.z0, b.z1), tint);
    add("ledWarm", box(b.x0 - .08, b.x1 + .08, podH - .35, podH, b.z0 - .08, b.z1 + .08));
    if (b.kind === "avenue" && b.face) { // smart canopy over the storefronts, glass with a lit edge
      const sx = b.face.sx, x = b.face.x; add("canopy", box(Math.min(x, x - sx * 2.6), Math.max(x, x - sx * 2.6), podH + .1, podH + .3, b.z0 + .4, b.z1 - .4)); add("ledCool", box(Math.min(x - sx * 2.6, x - sx * 2.7), Math.max(x - sx * 2.6, x - sx * 2.7), podH + .1, podH + .32, b.z0 + .4, b.z1 - .4)); }
    if (type === "pavilion") { // low glass pavilion with a floating roof and a green roof
      const a = w / 2 - 1.2, c = d / 2 - 1.2, top = Math.max(podH + 6, H * .7);
      add(sk, loft(cx, cz, [{ y: podH, pts: sect(a, c, 6, N) }, { y: top, pts: sect(a * .96, c * .96, 6, N) }], false), tint);
      add("roof", prism(cx, cz, a + 1.5, c + 1.5, 5, N, top, top + .8)); add("green", prism(cx, cz, a * .8, c * .8, 4, N, top + .8, top + 1.3)); add("ledCool", prism(cx, cz, a + 1.55, c + 1.55, 5, N, top + .25, top + .45));
      return;
    }
    const a0 = w / 2 - .8, c0 = d / 2 - .8, base = podH;
    const secs = [], L = far ? 2 : mid ? Math.max(3, Math.min(8, Math.round(H / 18))) : Math.max(4, Math.min(16, Math.round(H / 10)));
    const crown = []; let topA = a0, topC = c0, topY = H;
    switch (type) {
      case "twist": { const m = Math.min(a0, c0), tw = (r() < .5 ? -1 : 1) * (.6 + r() * .7); for (let i = 0; i <= L; i++) { const t = i / L, s = 1 - .12 * t; secs.push({ y: base + (H - base) * t, pts: sect(m * s * (a0 / m) ** .3, m * s * (c0 / m) ** .3 * .98, 3.2, N, tw * t) }); } topA = topC = m * .85; break; }
      case "taper": { const p = 5 + r() * 4, k = .45 + r() * .25; for (let i = 0; i <= L; i++) { const t = i / L, s = 1 - (1 - k) * Math.pow(t, 1.4); secs.push({ y: base + (H - base) * t, pts: sect(a0 * s, c0 * s, p, N) }); } topA = a0 * k; topC = c0 * k; crown.push("needle"); break; }
      case "crystal": { const p = 12, lean = (r() - .5) * .25; for (let i = 0; i <= L; i++) { const t = i / L; secs.push({ y: base + (H - base) * t, pts: sect(a0 * (1 - .08 * t), c0 * (1 - .08 * t), p, N, 0, lean * t * a0, 0) }); }
        const top = secs[secs.length - 1]; secs.push({ y: H + Math.min(a0, c0) * 1.1, pts: top.pts.map(([x, z]) => [x * .15 + (r() - .5) * .2, z * .9]) }); topY = H + Math.min(a0, c0) * 1.1; crown.push("none"); break; }
      case "organic": { const p = 2.4; for (let i = 0; i <= L; i++) { const t = i / L, s = .82 + .22 * Math.sin(Math.PI * (t * .9 + .1)) - .18 * t; secs.push({ y: base + (H - base) * t, pts: sect(a0 * s, c0 * s, p, N) }); } topA = a0 * .66; topC = c0 * .66; crown.push("garden"); break; }
      case "fins": case "diagrid": { const p = type === "diagrid" ? 2.3 : 9; for (let i = 0; i <= L; i++) { const t = i / L; secs.push({ y: base + (H - base) * t, pts: sect(a0 * (1 - .05 * t), c0 * (1 - .05 * t), p, N) }); } crown.push(type === "diagrid" ? "halo" : "fins"); break; }
      case "sail": { const m = Math.max(a0, c0); for (let i = 0; i <= L; i++) { const t = i / L, s = 1 - .35 * t * t; secs.push({ y: base + (H - base) * t, pts: sect(a0 * s, c0 * s, 2.2, N).map(([x, z]) => [x, z > 0 ? z * .35 : z]) }); } crown.push("sailtip"); break; }
      case "stack": case "terrace": case "twin": break;
    }
    if (secs.length) add(sk, loft(cx, cz, secs), tint);
    if (type === "stack") { // cantilevered volumes that seem to float, offset in turn
      const n = Math.max(3, Math.min(6, Math.round((H - base) / 24))); let y = base;
      for (let i = 0; i < n; i++) { const h = (H - base) / n, off = (i % 2 ? 1 : -1) * Math.min(4, d * .12), sa = a0 * (.92 - .05 * (i % 3)), sc = c0 * .82;
        add(sk, loft(cx, cz + off, [{ y: y + .8, pts: sect(sa, sc, 14, N) }, { y: y + h, pts: sect(sa, sc, 14, N) }]), tint); add("ledCool", prism(cx, cz + off, sa + .1, sc + .1, 14, N, y + .3, y + .8)); y += h; }
      topA = a0 * .8; topC = c0 * .7; crown.push("helipad"); }
    if (type === "terrace") { // three setbacks, each with a planted sky garden
      const k = [1, .8, .62]; let y = base;
      for (let i = 0; i < 3; i++) { const h = (H - base) * [.45, .33, .22][i], sa = a0 * k[i], sc = c0 * k[i]; add(sk, prism(cx, cz, sa, sc, 8, N, y, y + h), tint);
        if (i < 2) { add("green", prism(cx, cz, sa * .98, sc * .98, 8, N, y + h, y + h + .7)); add("glassRail", loft(cx, cz, [{ y: y + h + .7, pts: sect(sa * .99, sc * .99, 8, N) }, { y: y + h + 1.8, pts: sect(sa * .99, sc * .99, 8, N) }], false)); } y += h; }
      topA = a0 * .62; topC = c0 * .62; crown.push("halo"); }
    if (type === "twin") { // twin slender towers joined by a sky bridge
      const ta = a0 * .44, tc = c0 * .8, H2 = H * (.82 + r() * .1);
      for (const [s, hh] of [[-1, H], [1, H2]]) add(sk, loft(cx + s * a0 * .52, cz, [{ y: base, pts: sect(ta, tc, 4, N) }, { y: hh * .7, pts: sect(ta, tc, 4, N) }, { y: hh, pts: sect(ta * .8, tc * .7, 4, N) }]), tint);
      const yb = H2 * .62; add("bridge", box(cx - a0 * .3, cx + a0 * .3, yb, yb + 6, cz - tc * .5, cz + tc * .5)); add("ledCool", box(cx - a0 * .3, cx + a0 * .3, yb - .25, yb, cz - tc * .5, cz + tc * .5));
      crown.push("twinNeedles"); topA = ta; topC = tc; topY = H; }
    // light rings: LED bands that trace the form every ~36 m
    if (!far && !mid && secs.length) for (let i = 1; i < secs.length - 1; i += Math.max(2, Math.round(36 / ((H - base) / L)))) { const s = secs[i]; add("ledCool", loft(cx, cz, [{ y: s.y - .2, pts: s.pts.map(([x, z]) => [x * 1.012, z * 1.012]) }, { y: s.y + .2, pts: s.pts.map(([x, z]) => [x * 1.012, z * 1.012]) }], false)); }
    if (type === "fins" && !far && !mid) for (let i = 0; i < N; i += 2) { const p = secs[0].pts[i], q = secs[secs.length - 1].pts[i]; const g = new THREE.CylinderGeometry(.18, .18, H - base, 4); g.translate(0, (H + base) / 2, 0); g.scale(1, 1, 1); g.translate(cx + p[0] * 1.04, 0, cz + p[1] * 1.04); add(i % 4 ? "fin" : "ledCool", g); }
    if (type === "diagrid" && !far && !mid) { const n = 8, turns = Math.max(2, Math.round((H - base) / 40)); for (let k = 0; k < n; k++) for (const dir of [-1, 1]) { const pts = []; for (let i = 0; i <= turns * 6; i++) { const t = i / (turns * 6), ang = (k / n + dir * t * turns / n * 2) * Math.PI * 2, s = 1 - .05 * t; pts.push(new THREE.Vector3(cx + Math.cos(ang) * a0 * s * 1.02, base + (H - base) * t, cz + Math.sin(ang) * c0 * s * 1.02)); }
        add("fin", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 6, .22, 3)); } }
    // crowns
    const yT = topY;
    if (!far) for (const cr of crown) {
      if (cr === "needle") { const g = new THREE.CylinderGeometry(.15, .9, H * .18, 8); g.translate(cx, yT + H * .09, cz); add("metal", g); const b2 = new THREE.SphereGeometry(.7, 10, 8); b2.translate(cx, yT + H * .18, cz); add("beacon", b2); }
      if (cr === "garden") { add("green", prism(cx, cz, topA, topC, 2.4, N, yT, yT + .8)); for (let i = 0; i < 7; i++) { const t = new THREE.IcosahedronGeometry(1.6 + r(), 0); t.translate(cx + (r() - .5) * topA, yT + 2, cz + (r() - .5) * topC); add("green", t); } }
      if (cr === "halo") { const g = new THREE.TorusGeometry(Math.min(topA, topC) * .9, .35, 6, 48); g.rotateX(Math.PI / 2); g.translate(cx, yT + 6, cz); add("ledCool", g); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, p = new THREE.CylinderGeometry(.2, .2, 6, 4); p.translate(cx + Math.cos(a) * Math.min(topA, topC) * .9, yT + 3, cz + Math.sin(a) * Math.min(topA, topC) * .9); add("metal", p); } }
      if (cr === "fins") { for (let k = -2; k <= 2; k++) add("metal", box(cx + k * topA * .35 - .3, cx + k * topA * .35 + .3, yT, yT + 8 - Math.abs(k) * 2.5, cz - topC * .8, cz + topC * .8)); }
      if (cr === "helipad") { add("roof", prism(cx, cz, Math.min(topA, topC) * .8, Math.min(topA, topC) * .8, 2, 24, yT, yT + .6)); add("ledWarm", prism(cx, cz, Math.min(topA, topC) * .82, Math.min(topA, topC) * .82, 2, 24, yT + .6, yT + .75)); }
      if (cr === "twinNeedles") for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(.1, .6, 14, 6); g.translate(cx + s * a0 * .52, (s < 0 ? H : H * .87) + 7, cz); add("metal", g); }
      if (cr === "sailtip") { const g = new THREE.ConeGeometry(.6, H * .12, 6); g.translate(cx, yT + H * .06, cz - c0 * .1); add("metal", g); }
    }
    if (secs.length && type !== "crystal" && type !== "garden") add("roof", prism(cx, cz, topA * .5, topC * .5, 6, 12, yT, yT + 3));
    // fictional identity for buildings on the avenue and the skyline
    if (b.kind === "skyline" || (b.kind === "avenue" && H > 70)) { const nm = SYL_A[Math.floor(R() * SYL_A.length)] + SYL_B[Math.floor(R() * SYL_B.length)]; names.push({ text: `${nm} ${KIND_NAME[type]}`, pos: new THREE.Vector3(b.face ? b.face.x + b.face.sx : cx, b.kind === "avenue" ? Math.min(H, 30) + 4 : yT + 10, cz), far: false }); }
  });

  // ---------- materials and merged meshes ----------
  const mats = {}, ems = [];
  for (const [k, o] of Object.entries(SKINS)) { const t = skin(k, 31 + k.length * 7, renderer);
    mats[k] = new THREE.MeshPhysicalMaterial({ vertexColors: true, map: t.map, emissiveMap: t.emissiveMap, emissive: 0xffffff, emissiveIntensity: 0, metalness: o.metal, roughness: o.rough, envMapIntensity: o.env, ...(o.irid ? { iridescence: .6, iridescenceIOR: 1.4 } : {}), clearcoat: .25, clearcoatRoughness: .15 }); ems.push(mats[k]); }
  mats.ledCool = new THREE.MeshStandardMaterial({ color: 0x9fe6ff, emissive: 0x6fd8ff, emissiveIntensity: .6, roughness: .3 });
  mats.ledWarm = new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffd08a, emissiveIntensity: .6, roughness: .3 });
  mats.beacon = new THREE.MeshStandardMaterial({ color: 0xff6a6a, emissive: 0xff3b3b, emissiveIntensity: 1.5 });
  mats.metal = new THREE.MeshStandardMaterial({ color: 0xd6dbe1, metalness: .95, roughness: .18, envMapIntensity: 1.6 });
  mats.fin = new THREE.MeshStandardMaterial({ color: 0xb9c1c9, metalness: .9, roughness: .3, envMapIntensity: 1.3 });
  mats.roof = new THREE.MeshStandardMaterial({ color: 0x2b3037, metalness: .6, roughness: .5 });
  mats.green = new THREE.MeshStandardMaterial({ color: 0x4f8a3e, roughness: .85, flatShading: true });
  mats.canopy = new THREE.MeshPhysicalMaterial({ color: 0xdfeefa, metalness: .2, roughness: .05, transmission: .6, transparent: true, opacity: .55, envMapIntensity: 1.6 });
  mats.glassRail = new THREE.MeshPhysicalMaterial({ color: 0xdfeefa, metalness: .1, roughness: .05, transparent: true, opacity: .35, side: THREE.DoubleSide });
  mats.bridge = new THREE.MeshPhysicalMaterial({ color: 0xcfe2f2, metalness: .6, roughness: .06, envMapIntensity: 1.8, clearcoat: 1 });
  const meshes = [];
  for (const [k, list2] of Object.entries(bins)) { if (!list2.length) continue; const mat = mats[k]; if (!mat) continue; const geo = mergeGeometries(list2); if (!mat.vertexColors) geo.deleteAttribute("color");
    const m = new THREE.Mesh(geo, mat); m.castShadow = !["ledCool", "ledWarm", "glassRail", "canopy", "beacon"].includes(k); m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); meshes.push(m); }
  const ledT = mats.led.emissiveMap;
  return {
    group, names,
    setVisible(v) { group.visible = v; },
    setNight(k) { for (const m of ems) m.emissiveIntensity = k * .95; mats.led.emissiveIntensity = .25 + k * 1.6; mats.ledCool.emissiveIntensity = .5 + k * 2.4; mats.ledWarm.emissiveIntensity = .5 + k * 2.2; mats.beacon.emissiveIntensity = 1 + k * 3; mats.podium.emissiveIntensity = .12 + k * 1.1; },
    update(t) { ledT.offset.y = (t * .05) % 1; mats.beacon.emissiveIntensity = (mats.beacon.userData.base ??= mats.beacon.emissiveIntensity) * (.5 + .5 * Math.max(0, Math.sin(t * 2.4))); },
    stats: () => ({ buildings: list.length, meshes: meshes.length, triangles: meshes.reduce((s, m) => s + m.geometry.attributes.position.count / 3, 0) }),
  };
}
