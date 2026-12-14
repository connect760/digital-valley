// Ring studio for the Fifth Avenue diamond shop sample (Maison Ondrevie, an invented jeweller).
// Builds an engagement ring in millimetres from the chosen options: diamond shape and size, metal, setting,
// band and finger size. Prices are placeholders from an invented business, never quotes, and there is no checkout.
import * as THREE from "../../vendor/three/three.module.min.js";
import { OrbitControls } from "../../vendor/three/OrbitControls.js";
import { RoomEnvironment } from "../../vendor/three/RoomEnvironment.js";

export const SHAPES = { round: "Round", oval: "Oval", princess: "Princess", cushion: "Cushion", emerald: "Emerald", radiant: "Radiant", asscher: "Asscher", marquise: "Marquise", pear: "Pear", heart: "Heart" };
export const METALS = {
  "14w": { name: "14K white gold", color: 0xe4e4df, base: 950 }, "14y": { name: "14K yellow gold", color: 0xe7c47a, base: 950 }, "14r": { name: "14K rose gold", color: 0xe9b49f, base: 950 },
  "18w": { name: "18K white gold", color: 0xe9e9e5, base: 1300 }, "18y": { name: "18K yellow gold", color: 0xeabd5f, base: 1300 }, "18r": { name: "18K rose gold", color: 0xebaa92, base: 1300 },
  pt: { name: "Platinum", color: 0xe2e3e6, base: 1450 },
  st: { name: "Stainless steel", color: 0xc9ccd1, base: 0, watchOnly: true },
};
export const CARATS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];
export const COLOURS = ["D", "E", "F", "G", "H"];
export const CLARITIES = ["IF", "VVS1", "VVS2", "VS1", "VS2", "SI1"];
export const SETTINGS = { four: "Four-prong", six: "Six-prong", bezel: "Bezel" };
export const BANDS = { plain: "Plain polished band", pave: "Pavé diamond band", knife: "Knife-edge band" };
export const DEFAULT_RING = { shape: "round", metal: "pt", carat: 1, origin: "lab", colour: "E", clarity: "VS1", setting: "four", band: "plain", size: 6 };

// Placeholder price (invented business): setting by metal and options + centre stone by origin, carat, colour and clarity.
export function priceOf(o) {
  const setting = METALS[o.metal].base + (o.band === "pave" ? 520 : o.band === "knife" ? 90 : 0) + (o.setting === "six" ? 80 : o.setting === "bezel" ? 160 : 0);
  const cf = 1 + (4 - COLOURS.indexOf(o.colour)) * .07, qf = 1 + (5 - CLARITIES.indexOf(o.clarity)) * .06, sf = o.shape === "round" ? 1.12 : 1;
  const stone = (o.origin === "lab" ? 780 * o.carat ** 1.55 : 5600 * o.carat ** 1.9) * cf * qf * sf;
  return { setting: Math.round(setting / 10) * 10, stone: Math.round(stone / 10) * 10, total: Math.round((setting + stone) / 10) * 10 };
}
export const summary = o => `${o.carat} ct ${SHAPES[o.shape].toLowerCase()} ${o.origin === "lab" ? "lab-grown" : "natural"} diamond, ${o.colour} colour, ${o.clarity}; ${SETTINGS[o.setting].toLowerCase()} setting; ${BANDS[o.band].toLowerCase()} in ${METALS[o.metal].name}; size ${o.size}`;

// ---------- geometry ----------
// Girdle outline for each shape, normalised so the longest half-extent is 1 (x across, z along the finger).
function outline(shape, n = 64) {
  const pts = [], P = (x, z) => pts.push([x, z]);
  const poly = (corners, cut) => { // rectangle with cut corners, walked at n points
    const [a, b] = corners; const c = cut; const path = [[a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c], [-a + c, -b]];
    const per = Math.max(1, Math.floor(n / path.length)); for (let i = 0; i < path.length; i++) { const p = path[i], q = path[(i + 1) % path.length]; for (let k = 0; k < per; k++) { const t = k / per; P(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t); } }
  };
  switch (shape) {
    case "oval": for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; P(Math.cos(t) * .72, Math.sin(t)); } break;
    case "marquise": for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; P(Math.cos(t) * .5 * Math.abs(Math.cos(t)) ** .15 * (1 - .0), Math.sin(t)); } for (const p of pts) p[0] *= Math.sqrt(Math.max(0, 1 - p[1] * p[1])) / Math.max(.001, Math.sqrt(Math.max(0, 1 - p[1] * p[1]))); break;
    case "pear": for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; P(Math.sin(t) * Math.sin(t / 2) * .7, -Math.cos(t)); } break;
    case "heart": for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; P(16 * Math.sin(t) ** 3 / 17, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17 + .1); } break;
    case "princess": poly([1, 1], .08); break;
    case "asscher": poly([1, 1], .32); break;
    case "emerald": poly([.72, 1], .2); break;
    case "radiant": poly([.74, 1], .13); break;
    case "cushion": for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); P(Math.sign(c) * Math.abs(c) ** .55 * .95, Math.sign(s) * Math.abs(s) ** .55); } break;
    default: for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; P(Math.cos(t), Math.sin(t)); }
  }
  if (shape === "marquise") { pts.length = 0; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, z = Math.sin(t), w = .52 * (1 - z * z) ** .75; P(Math.sign(Math.cos(t)) * w * Math.min(1, Math.abs(Math.cos(t)) * 3), z); } }
  return pts;
}
// Faceted stone: table, crown, girdle, pavilion and culet, from a girdle outline. Flat-shaded facets.
export function gemGeometry(shape, R, low = false) {
  const n = low ? 16 : shape === "round" || shape === "oval" || shape === "pear" || shape === "heart" || shape === "cushion" || shape === "marquise" ? 48 : 32;
  const o = outline(shape, n), N = o.length, rot = (p, k) => p;
  const ring = (s, y, off = 0) => o.map((p, i) => { const q = off ? o[(i + 1) % N] : p; return new THREE.Vector3((p[0] + (off ? (q[0] - p[0]) * .5 : 0)) * s * R, y * R, (p[1] + (off ? (q[1] - p[1]) * .5 : 0)) * s * R); });
  const table = ring(.56, .34), star = ring(.8, .22, 1), girdT = ring(1, .02), girdB = ring(1, -.02), lower = ring(.58, -.46, 1), culet = new THREE.Vector3(0, -.86 * R, 0), top = new THREE.Vector3(0, .34 * R, 0);
  const P = []; const tri = (a, b, c) => P.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    tri(top, table[j], table[i]);
    tri(table[i], table[j], star[i]); tri(table[i], star[i], girdT[i]); tri(star[i], table[j], girdT[j]); tri(girdT[i], star[i], girdT[j]);
    tri(girdT[i], girdT[j], girdB[i]); tri(girdT[j], girdB[j], girdB[i]);
    tri(girdB[i], girdB[j], lower[i]); tri(girdB[i], lower[i], culet); tri(lower[i], girdB[j], culet);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
// Size of the stone (half the longest girdle extent, mm) from carat, using typical spread for each shape.
export function stoneRadius(shape, carat) { const round1 = 3.25; const k = { round: 1, oval: 1.2, pear: 1.18, marquise: 1.4, emerald: 1.12, radiant: 1.08, princess: .86, asscher: .84, cushion: .98, heart: 1.02 }[shape] || 1; return round1 * k * Math.cbrt(carat); }

export const FANCY = { pink: 0xf6b8c8, blue: 0xa9cdf5, yellow: 0xf7dc74, champagne: 0xe6cba0 };
const GRADES = ["D", "E", "F", "G", "H", "I", "J", "K", "L"];
export function diamondMaterial(o = {}) {
  const tint = o.fancy ? new THREE.Color(FANCY[o.fancy]) : new THREE.Color(0xffffff).lerp(new THREE.Color(0xffe9b0), Math.max(0, GRADES.indexOf(o.colour || "E")) * .045);
  // Faceted mirror-crystal look: each facet reflects a high-contrast studio, which reads as a diamond's
  // black-and-white facet pattern; a little transmission and dispersion add depth and fire where supported.
  const m = new THREE.MeshPhysicalMaterial({ color: tint, metalness: .9, roughness: .01, transmission: .15, ior: 2.42, thickness: 2, dispersion: 6, iridescence: .25, iridescenceIOR: 1.8, specularIntensity: 1, envMapIntensity: 2.6, flatShading: true, clearcoat: 1, clearcoatRoughness: 0 });
  return m;
}
// A high-contrast "jeweller's studio" environment (dark room with bright soft-boxes) for stones.
const STUDIO_ENVS = new WeakMap();
export function setStudioEnvironment(renderer) {
  if (STUDIO_ENVS.has(renderer)) return STUDIO_ENVS.get(renderer);
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0xb4b4ba);
  const add = (w, h, x, y, z, k = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
  add(7, 4, 0, 8, 0, 7); add(4, 9, 7, 2, 2, 6); add(4, 9, -7, 2, -2, 6); add(9, 3, 0, 1, 7, 5); add(3, 7, 3, 3, -7, 5); add(1.5, 1.5, -4, 6, 4, 10); add(1.5, 1.5, 4, 5, -4, 10); add(2, 6, -6, 0, 5, 0); add(2, 6, 6, 0, -5, 0); add(3, 3, 0, -3, -7, 0); add(2, 5, -2, -2, 7, .05); add(14, 14, 0, -9, 0, 1.4);
  const t = new THREE.PMREMGenerator(renderer).fromScene(sc, .01).texture; STUDIO_ENVS.set(renderer, t); return t;
}
export function metalMaterial(key) { return new THREE.MeshPhysicalMaterial({ color: METALS[key].color, metalness: 1, roughness: .13, clearcoat: .6, clearcoatRoughness: .05, envMapIntensity: 1.6 }); }

// The ring in millimetres. The band lies in the x–y plane (finger along z); the stone sits on top (+y).
export function buildRing(o, { low = false } = {}) {
  const g = new THREE.Group();
  const metal = metalMaterial(o.metal), dia = diamondMaterial(o);
  const inner = (11.63 + .8128 * o.size) / 2, thick = 1.7, width = o.band === "knife" ? 2.1 : 2.2, mid = inner + thick / 2;
  // band: torus with an oval cross-section, a knife edge pinches it at the top
  const band = new THREE.Mesh(new THREE.TorusGeometry(mid, thick / 2, low ? 10 : 24, low ? 48 : 160), metal); band.scale.z = width / thick; g.add(band);
  if (o.band === "knife") { const ridge = new THREE.Mesh(new THREE.TorusGeometry(inner + thick, .22, 6, low ? 48 : 160), metal); g.add(ridge); }
  const R = stoneRadius(o.shape, o.carat), girdleY = inner + thick + (o.setting === "bezel" ? 1.6 : 2.6) + .86 * R * .55;
  const stone = new THREE.Mesh(gemGeometry(o.shape, R, low), dia); stone.position.y = girdleY; stone.name = "stone"; g.add(stone);
  const out = outline(o.shape, 96);
  const edgeAt = ang => { let best = out[0], bd = 9; for (const p of out) { const a = Math.atan2(p[1], p[0]), d = Math.abs(Math.atan2(Math.sin(a - ang), Math.cos(a - ang))); if (d < bd) { bd = d; best = p; } } return best; };
  const baseY = inner + thick * .85;
  if (o.setting === "bezel") {
    const sh = new THREE.Shape(out.map(p => new THREE.Vector2(p[0] * (R + .55), p[1] * (R + .55)))); sh.holes.push(new THREE.Path(out.map(p => new THREE.Vector2(p[0] * (R - .15), p[1] * (R - .15))).reverse()));
    const bz = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: true, bevelSize: .15, bevelThickness: .15, bevelSegments: 2, curveSegments: 4 }), metal); bz.rotation.x = Math.PI / 2; bz.position.y = girdleY + .45; g.add(bz);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(R * .55, 1.2, girdleY - baseY - 1, 24, 1, true), metal); cup.position.y = (girdleY + baseY) / 2 - .6; g.add(cup);
  } else {
    const count = o.setting === "six" ? 6 : 4, angs = [];
    const pointed = { pear: [Math.PI / 2], marquise: [Math.PI / 2, -Math.PI / 2], heart: [-Math.PI / 2] }[o.shape];
    for (let k = 0; k < count; k++) angs.push((k / count) * Math.PI * 2 + (count === 4 ? Math.PI / 4 : 0));
    if (pointed) angs.push(...pointed);
    for (const a of angs) {
      const e = edgeAt(a), top = new THREE.Vector3(e[0] * (R + .2), girdleY + .55, e[1] * (R + .2)), bot = new THREE.Vector3(e[0] * 1.6, baseY, e[1] * 1.6);
      const len = top.distanceTo(bot), prong = new THREE.Mesh(new THREE.CylinderGeometry(.42, .5, len, low ? 6 : 14), metal);
      prong.position.copy(top).add(bot).multiplyScalar(.5); prong.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bot).normalize()); g.add(prong);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(.48, low ? 8 : 16, low ? 6 : 12), metal); tip.position.copy(top); tip.scale.set(1, .75, 1); g.add(tip);
    }
    // basket rail under the girdle
    const rail = new THREE.Mesh(new THREE.TorusGeometry(R * .62, .32, 8, low ? 24 : 64), metal); rail.rotation.x = Math.PI / 2; rail.position.y = girdleY - .86 * R * .55; rail.scale.set(1, 1, 1); g.add(rail);
  }
  if (o.band === "pave") {
    const small = gemGeometry("round", .62, true), mat = diamondMaterial(o); mat.thickness = .8;
    const n = low ? 18 : 30, im = new THREE.InstancedMesh(small, mat, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
    let k = 0; for (let i = 0; i < n; i++) { const t = (i / (n - 1) - .5) * 2.1, a = Math.PI / 2 + (t > 0 ? t + .18 : t - .18); const p = new THREE.Vector3(Math.cos(a) * (inner + thick - .05), Math.sin(a) * (inner + thick - .05), 0); q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.clone().normalize()); m4.compose(p, q, s); im.setMatrixAt(k++, m4); }
    im.count = k; g.add(im);
  }
  if (o.halo) addHalo(g, o, R, girdleY, low);
  g.userData = { inner, girdleY, R };
  return g;
}
function addHalo(g, o, R, y, low) {
  const out = outline(o.shape, 96), n = Math.max(14, Math.round(R * 6)), small = gemGeometry("round", .42, true), mat = diamondMaterial({ colour: "E" }); mat.thickness = .6;
  const im = new THREE.InstancedMesh(small, mat, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  let total = 0; const seg = []; for (let i = 0; i < out.length; i++) { const a = out[i], b = out[(i + 1) % out.length]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push(d); total += d; }
  for (let k = 0; k < n; k++) { let t = k / n * total, i = 0; while (t > seg[i]) { t -= seg[i]; i++; } const a = out[i], b = out[(i + 1) % out.length], f = t / seg[i]; const x = (a[0] + (b[0] - a[0]) * f), z = (a[1] + (b[1] - a[1]) * f); const L = Math.hypot(x, z) || 1; m4.compose(new THREE.Vector3(x * R + x / L * .75, y - .15, z * R + z / L * .75), q, one); im.setMatrixAt(k, m4); }
  g.add(im);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, .12, 6, 64), metalMaterial(o.metal)); rim.rotation.x = Math.PI / 2; rim.scale.set(R + 1.2, R + 1.2 * (1 / 1), 1); rim.position.y = y - .45; g.add(rim);
}
// Pendant on a fine chain, in millimetres, the stone facing the viewer (+z).
export function buildPendant(o, { low = false } = {}) {
  const g = new THREE.Group(), metal = metalMaterial(o.metal), R = stoneRadius(o.shape, o.carat);
  const holder = new THREE.Group(); holder.rotation.x = Math.PI / 2; g.add(holder); // stone table faces +z
  const stone = new THREE.Mesh(gemGeometry(o.shape, R, low), diamondMaterial(o)); stone.name = "stone"; holder.add(stone);
  const out = outline(o.shape, 96);
  if (o.setting === "bezel") { const sh = new THREE.Shape(out.map(p => new THREE.Vector2(p[0] * (R + .5), p[1] * (R + .5)))); sh.holes.push(new THREE.Path(out.map(p => new THREE.Vector2(p[0] * (R - .15), p[1] * (R - .15))).reverse())); const bz = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.5, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 2 }), metal); bz.rotation.x = Math.PI / 2; bz.position.y = .45; holder.add(bz); }
  else { const angs = o.setting === "six" ? [0, 1, 2, 3, 4, 5].map(k => k * Math.PI / 3) : [1, 3, 5, 7].map(k => k * Math.PI / 4); for (const a of angs) { let best = out[0], bd = 9; for (const p of out) { const d = Math.abs(Math.atan2(Math.sin(Math.atan2(p[1], p[0]) - a), Math.cos(Math.atan2(p[1], p[0]) - a))); if (d < bd) { bd = d; best = p; } } const top = new THREE.Vector3(best[0] * (R + .15), .5, best[1] * (R + .15)), bot = new THREE.Vector3(best[0] * R * .5, -R * .8, best[1] * R * .5); const pr = new THREE.Mesh(new THREE.CylinderGeometry(.34, .4, top.distanceTo(bot), 10), metal); pr.position.copy(top).add(bot).multiplyScalar(.5); pr.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bot).normalize()); holder.add(pr); const tip = new THREE.Mesh(new THREE.SphereGeometry(.4, 10, 8), metal); tip.position.copy(top); holder.add(tip); } }
  if (o.halo) addHalo(holder, o, R, 0, low);
  // bail and chain: a catenary of small oval links
  const topY = R * (o.shape === "round" ? 1 : 1.05) + (o.halo ? 1.4 : .6);
  const bail = new THREE.Mesh(new THREE.TorusGeometry(1.1, .32, 10, 28), metal); bail.position.set(0, topY + 1.1, 0); bail.rotation.y = Math.PI / 2; g.add(bail);
  const link = new THREE.TorusGeometry(.55, .13, 6, 14); link.scale(1, 1.6, 1);
  const N = low ? 60 : 110, im = new THREE.InstancedMesh(link, metal, N * 2), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  let k = 0; for (const side of [-1, 1]) for (let i = 0; i < N; i++) { const t = i / N, x = side * (1.2 + t * 32), y = topY + 2 + t * t * 46, ang = Math.atan2(2 * t * 46, 32) * side; q.setFromEuler(new THREE.Euler(i % 2 ? Math.PI / 2 : 0, 0, ang - side * Math.PI / 2 + Math.PI / 2)); m4.compose(new THREE.Vector3(x, y, 0), q, one); im.setMatrixAt(k++, m4); }
  g.add(im);
  g.userData = { R, girdleY: 0, inner: 0 };
  return g;
}
// A pair of stud earrings: stones face the viewer, four prongs and a post each.
export function buildEarrings(o, { low = false } = {}) {
  const g = new THREE.Group(), metal = metalMaterial(o.metal), R = stoneRadius(o.shape, o.carat);
  for (const sx of [-1, 1]) {
    const h = new THREE.Group(); h.position.x = sx * (R * 2 + 6); h.rotation.x = Math.PI / 2; g.add(h);
    const st = new THREE.Mesh(gemGeometry(o.shape, R, low), diamondMaterial(o)); st.name = "stone"; h.add(st);
    for (const a of [1, 3, 5, 7].map(k => k * Math.PI / 4)) { const top = new THREE.Vector3(Math.cos(a) * (R + .1), .45, Math.sin(a) * (R + .1)), bot = new THREE.Vector3(Math.cos(a) * R * .45, -R * .85, Math.sin(a) * R * .45); const pr = new THREE.Mesh(new THREE.CylinderGeometry(.3, .36, top.distanceTo(bot), 10), metal); pr.position.copy(top).add(bot).multiplyScalar(.5); pr.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bot).normalize()); h.add(pr); const tip = new THREE.Mesh(new THREE.SphereGeometry(.36, 10, 8), metal); tip.position.copy(top); h.add(tip); }
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 10, 10), metal); post.position.y = -R * .85 - 5; h.add(post);
    const back = new THREE.Mesh(new THREE.TorusGeometry(2.2, .5, 8, 24), metal); back.position.y = -R * .85 - 7; back.rotation.x = Math.PI / 2; h.add(back);
  }
  g.userData = { R }; return g;
}
// A loose stone, table up, for the diamond viewer and thumbnails.
// A wristwatch in millimetres, dial facing +y (like a ring's stone), bracelet or strap running along z.
// o: { metal, caseMm, dial: css colour, carat (diamond bezel total, 0 = none), strap: "bracelet" | "leather", pave: dial set with diamonds }
export function buildWatch(o = {}, { low = false } = {}) {
  const g = new THREE.Group(), metal = metalMaterial(o.metal || "st"), R = (o.caseMm || 40) / 2, H = 10.5;
  const seg = low ? 36 : 72;
  const caseG = new THREE.CylinderGeometry(R, R * .97, H, seg); const cs = new THREE.Mesh(caseG, metal); cs.position.y = H / 2; g.add(cs);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(R * .8, R * .75, 1.4, seg), metal); back.position.y = -.6; g.add(back);
  // bezel: polished ring, or set with diamonds
  const bez = new THREE.Mesh(new THREE.TorusGeometry(R - 1.3, 1.25, 12, seg), metal); bez.rotation.x = Math.PI / 2; bez.position.y = H + .2; g.add(bez);
  if (o.carat > 0) {
    const n = low ? 36 : 48, r = .9, geo = gemGeometry("round", r, true), mat = diamondMaterial({ colour: o.colour || "F" });
    const inst = new THREE.InstancedMesh(geo, mat, n), d = new THREE.Object3D();
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; d.position.set(Math.cos(a) * (R - 1.3), H + 1.25, Math.sin(a) * (R - 1.3)); d.rotation.set(0, 0, 0); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); }
    inst.name = "stone"; g.add(inst);
  }
  // dial with applied indices and hands
  const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d");
  const grd = x.createRadialGradient(256, 220, 20, 256, 256, 256); grd.addColorStop(0, o.dialHi || "#3a4a6a"); grd.addColorStop(1, o.dial || "#0f1a2e"); x.fillStyle = grd; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18; i++) { x.strokeStyle = "rgba(255,255,255,.05)"; x.lineWidth = 3; x.beginPath(); x.arc(256, 256, 40 + i * 12, 0, Math.PI * 2); x.stroke(); }
  x.fillStyle = "rgba(240,236,226,.92)"; x.textAlign = "center"; x.font = "600 26px Georgia, serif"; x.fillText(o.brand || "FIFTH AVENUE", 256, 170); x.font = "500 16px system-ui"; x.fillText(o.caption || "AUTOMATIC · SAMPLE", 256, 345);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(R - 2.4, seg), new THREE.MeshPhysicalMaterial({ map: (() => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), roughness: .35, metalness: .2, clearcoat: 1 }));
  dial.rotation.x = -Math.PI / 2; dial.position.y = H - .6; g.add(dial);
  const idx = new THREE.MeshPhysicalMaterial({ color: METALS[o.metal || "st"].color, metalness: 1, roughness: .1 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const m = new THREE.Mesh(new THREE.BoxGeometry(i % 3 ? .9 : 1.4, .5, i % 3 ? 3 : 4.2), idx); m.position.set(Math.sin(a) * (R - 5.5), H - .3, -Math.cos(a) * (R - 5.5)); m.rotation.y = -a; g.add(m);
    if (o.pave) { const s = new THREE.Mesh(gemGeometry("round", .7, true), diamondMaterial({ colour: "F" })); s.position.set(Math.sin(a) * (R - 9.5), H - .2, -Math.cos(a) * (R - 9.5)); g.add(s); } }
  const hand = (len, w, a, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .3, len), idx); m.geometry.translate(0, 0, -len / 2 + 1.5); m.rotation.y = -a; m.position.y = y; g.add(m); };
  hand(R * .55, 1.6, 5.3, H); hand(R * .8, 1.1, 1.05, H + .35); { const m = new THREE.Mesh(new THREE.BoxGeometry(.4, .2, R * .9), new THREE.MeshStandardMaterial({ color: 0xd8402a })); m.geometry.translate(0, 0, -R * .35); m.rotation.y = -3.6; m.position.y = H + .6; g.add(m); }
  const crystal = new THREE.Mesh(new THREE.CylinderGeometry(R - 1.8, R - 1.8, .9, seg), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, roughness: 0, thickness: .9, ior: 1.77, transparent: true, opacity: .25, clearcoat: 1 }));
  crystal.position.y = H + .5; g.add(crystal);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 3, 16), metal); crown.rotation.z = Math.PI / 2; crown.position.set(R + 1.4, H / 2, 0); g.add(crown);
  // lugs and bracelet (or leather strap) curving down on both sides
  const strapMat = o.strap === "leather" ? new THREE.MeshStandardMaterial({ color: o.leather || 0x3a2418, roughness: .7 }) : metal;
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) { const lug = new THREE.Mesh(new THREE.BoxGeometry(2.4, 5, 8), metal); lug.position.set(sx * (R * .62), H / 2 - .5, sz * (R + 2)); g.add(lug); }
    const links = o.strap === "leather" ? 8 : 14, W = R * 1.05;
    for (let i = 0; i < links; i++) {
      const t = i / links, a = t * Math.PI * .85, rad = 26, z = sz * (R + 5 + Math.sin(a) * rad), y = H / 2 - (1 - Math.cos(a)) * rad;
      const len = o.strap === "leather" ? 6.2 : 3.4, m = new THREE.Mesh(new THREE.BoxGeometry(W - (o.strap === "leather" ? 0 : (i % 2) * 6), 3, len), strapMat);
      m.position.set(0, y, z); m.rotation.x = sz * a; g.add(m);
      if (o.strap !== "leather" && i % 2 === 0) for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(W * .3, 3.1, len * .95), metal); e.position.set(sx * W * .36, y, z); e.rotation.x = sz * a; g.add(e); }
    }
  }
  return g;
}
export function buildStone(o, { low = false } = {}) { const R = stoneRadius(o.shape, o.carat || 1); const m = new THREE.Mesh(gemGeometry(o.shape, R, low), diamondMaterial(o)); m.name = "stone"; m.userData = { R }; return m; }
export { outline as shapeOutline };

// ---------- studio overlay ----------
export function createRingStudio(root, { onAppointment, merchant = "Maison Ondrevie", money = v => "$" + v.toLocaleString("en-US") } = {}) {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let o = { ...DEFAULT_RING }, renderer = null, scene, camera, controls, ring = null, raf = 0, bg = "light";
  const saved = (() => { try { return JSON.parse(localStorage.getItem("dv-ring-saved")) || []; } catch { return []; } })();
  root.innerHTML = `<div class="rs-view"><canvas class="rs-canvas" aria-label="3D view of the ring you are designing. Drag to turn it, scroll or pinch to zoom."></canvas>
      <div class="rs-top"><b>${esc(merchant)}</b><span>Ring studio · Fifth Avenue</span><button class="rs-x" data-close aria-label="Close the ring studio">×</button></div>
      <div class="rs-views"><button data-v="front">Front</button><button data-v="side">Side</button><button data-v="top">Top</button><button data-v="close">Close-up</button><button data-v="spin" aria-pressed="true">Turn</button><button data-v="bg">Light / dark</button></div>
      <p class="rs-hint">Drag to turn · scroll or pinch to zoom</p></div>
    <aside class="rs-panel"><p class="rs-k">Sample shop · invented jeweller</p><h2>Design your engagement ring</h2>
      <div class="rs-g"><h3>Diamond shape</h3><div class="rs-chips" data-k="shape">${Object.entries(SHAPES).map(([k, v]) => `<button data-val="${k}"><svg viewBox="-1.2 -1.2 2.4 2.4" aria-hidden="true"><path d="${shapePath(k)}"/></svg>${v}</button>`).join("")}</div></div>
      <div class="rs-g"><h3>Metal</h3><div class="rs-chips metal" data-k="metal">${Object.entries(METALS).filter(([k, m]) => !m.watchOnly).map(([k, m]) => `<button data-val="${k}"><i style="background:#${m.color.toString(16).padStart(6, "0")}"></i>${m.name}</button>`).join("")}</div></div>
      <div class="rs-g"><h3>Carat <output data-out="carat"></output></h3><input type="range" min="0" max="${CARATS.length - 1}" step="1" data-k="carat" aria-label="Carat weight"></div>
      <div class="rs-g two"><div><h3>Diamond</h3><div class="rs-chips" data-k="origin"><button data-val="lab">Lab-grown</button><button data-val="natural">Natural</button></div></div>
        <div><h3>Ring size (US)</h3><select data-k="size" aria-label="Ring size">${Array.from({ length: 15 }, (_, i) => 3 + i * .5).map(s => `<option value="${s}">${s}</option>`).join("")}</select></div></div>
      <div class="rs-g two"><div><h3>Colour</h3><div class="rs-chips sm" data-k="colour">${COLOURS.map(c => `<button data-val="${c}">${c}</button>`).join("")}</div></div><div><h3>Clarity</h3><div class="rs-chips sm" data-k="clarity">${CLARITIES.map(c => `<button data-val="${c}">${c}</button>`).join("")}</div></div></div>
      <div class="rs-g"><h3>Setting</h3><div class="rs-chips" data-k="setting">${Object.entries(SETTINGS).map(([k, v]) => `<button data-val="${k}">${v}</button>`).join("")}</div></div>
      <div class="rs-g"><h3>Band</h3><div class="rs-chips" data-k="band">${Object.entries(BANDS).map(([k, v]) => `<button data-val="${k}">${v}</button>`).join("")}</div></div>
      <div class="rs-price"><div><span>Setting</span><b data-p="setting"></b></div><div><span>Centre diamond</span><b data-p="stone"></b></div><div class="t"><span>Total</span><b data-p="total"></b></div><p>Placeholder prices from an invented jeweller, shown to demonstrate the experience. Not a quote.</p></div>
      <p class="rs-sum" data-sum></p>
      <div class="rs-row"><button class="pri" data-a="appt">Book a showroom appointment</button><button data-a="save">Save this design</button><button disabled title="This sample shop has no checkout">Checkout not connected</button></div>
      <form class="rs-form" hidden><h3>Showroom appointment</h3><label>Name<input name="name" required autocomplete="name"></label><label>Email<input name="email" type="email" required autocomplete="email"></label><label>Preferred date<input name="date" type="date" required></label><label>Visit<select name="type"><option>In the Fifth Avenue showroom</option><option>Virtual appointment</option></select></label><label>Notes<textarea name="notes" rows="2" placeholder="Engraving, budget, timing…"></textarea></label><button class="pri">Request the appointment</button></form>
      <p class="rs-done" hidden></p>
      <div class="rs-saved" data-saved></div></aside>`;
  const $ = s => root.querySelector(s);
  const canvas = $(".rs-canvas");

  function init() {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    scene = new THREE.Scene(); scene.background = new THREE.Color(0xf4f2ee);
    const pm = new THREE.PMREMGenerator(renderer), env = new RoomEnvironment(); scene.environment = pm.fromScene(env, .02).texture;
    camera = new THREE.PerspectiveCamera(30, 1, 1, 400); camera.position.set(0, 18, 46);
    controls = new OrbitControls(camera, canvas); controls.enableDamping = true; controls.minDistance = 16; controls.maxDistance = 90; controls.autoRotate = true; controls.autoRotateSpeed = 1.4; controls.target.set(0, 6, 0);
    for (const [x, y, z, i] of [[30, 40, 30, 600], [-30, 30, 20, 400], [0, 50, -30, 300], [0, -20, 40, 200]]) { const l = new THREE.PointLight(0xffffff, i, 0, 1.2); l.position.set(x, y, z); scene.add(l); }
    const sh = new THREE.Mesh(new THREE.CircleGeometry(16, 48), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .08 })); sh.rotation.x = -Math.PI / 2; sh.position.y = -12; sh.name = "shadow"; scene.add(sh);
    new ResizeObserver(size).observe(canvas); size();
  }
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  function rebuild() {
    if (ring) { scene.remove(ring); ring.traverse(m => { if (m.geometry) m.geometry.dispose(); }); }
    ring = buildRing(o); ring.position.y = -ring.userData.inner * .4; scene.add(ring);
    const p = priceOf(o); for (const k of ["setting", "stone", "total"]) $(`[data-p="${k}"]`).textContent = money(p[k]);
    $("[data-out=carat]").textContent = `${o.carat} ct`; $("[data-k=carat]").value = CARATS.indexOf(o.carat); $("[data-k=size]").value = String(o.size);
    root.querySelectorAll(".rs-chips").forEach(c => c.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(String(o[c.dataset.k]) === b.dataset.val))));
    $("[data-sum]").textContent = summary(o) + ".";
  }
  function setView(v) {
    const t = new THREE.Vector3(0, 6, 0), y = ring ? ring.userData.girdleY - ring.userData.inner * .4 : 14;
    const P = { front: [0, 14, 50], side: [50, 14, 0], top: [0, 58, 6], close: [7, y + 7, 17] }[v]; if (!P) return;
    controls.autoRotate = false; root.querySelector('[data-v="spin"]').setAttribute("aria-pressed", "false");
    if (v === "close") t.set(0, y, 0); controls.target.copy(t); camera.position.set(...P); controls.update();
  }
  root.querySelectorAll(".rs-chips").forEach(c => c.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; o[c.dataset.k] = b.dataset.val; rebuild(); }));
  $("[data-k=carat]").oninput = e => { o.carat = CARATS[+e.target.value]; rebuild(); };
  $("[data-k=size]").onchange = e => { o.size = +e.target.value; rebuild(); };
  root.querySelectorAll("[data-v]").forEach(b => b.onclick = () => {
    if (b.dataset.v === "spin") { controls.autoRotate = !controls.autoRotate; b.setAttribute("aria-pressed", String(controls.autoRotate)); }
    else if (b.dataset.v === "bg") { bg = bg === "light" ? "dark" : "light"; scene.background.set(bg === "light" ? 0xf4f2ee : 0x0f1218); root.classList.toggle("dark", bg === "dark"); }
    else setView(b.dataset.v);
  });
  const done = t => { const d = $(".rs-done"); d.textContent = t; d.hidden = false; };
  $('[data-a="appt"]').onclick = () => { $(".rs-form").hidden = false; $(".rs-form input").focus(); };
  $(".rs-form").onsubmit = e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); onAppointment?.({ ...f, design: { ...o }, summary: summary(o), price: priceOf(o).total }); e.target.hidden = true; done("Appointment request saved for the jeweller's dashboard. This is a sample shop, so nobody is contacted and nothing is booked."); };
  function renderSaved() { $("[data-saved]").innerHTML = saved.length ? `<h3>Saved designs</h3>${saved.map((s, i) => `<div class="rs-s"><span>${esc(summary(s))} · ${money(priceOf(s).total)}</span><button data-load="${i}">View</button><button data-del="${i}" aria-label="Remove">×</button></div>`).join("")}` : "";
    root.querySelectorAll("[data-load]").forEach(b => b.onclick = () => { o = { ...saved[+b.dataset.load] }; rebuild(); }); root.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { saved.splice(+b.dataset.del, 1); store(); renderSaved(); }); }
  const store = () => { try { localStorage.setItem("dv-ring-saved", JSON.stringify(saved)); } catch {} };
  $('[data-a="save"]').onclick = () => { saved.unshift({ ...o }); saved.length = Math.min(saved.length, 8); store(); renderSaved(); };
  root.querySelector("[data-close]").onclick = () => api.close();
  function loop() { raf = requestAnimationFrame(loop); controls.update(); const s = ring?.getObjectByName("stone"); renderer.render(scene, camera); }
  const api = {
    open(preset = {}) { o = { ...DEFAULT_RING, ...preset }; root.hidden = false; if (!renderer) init(); rebuild(); setView("front"); controls.autoRotate = true; root.querySelector('[data-v="spin"]').setAttribute("aria-pressed", "true"); renderSaved(); $(".rs-done").hidden = true; $(".rs-form").hidden = true; cancelAnimationFrame(raf); loop(); size(); },
    close() { root.hidden = true; cancelAnimationFrame(raf); api.onclose?.(); },
    get options() { return o; },
  };
  return api;
}
function shapePath(k) { const p = outline(k, 40); return "M" + p.map(q => `${q[0].toFixed(3)} ${q[1].toFixed(3)}`).join("L") + "Z"; }
