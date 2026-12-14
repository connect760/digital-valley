// Studio-quality 3D product renders for the Fifth Avenue shops.
// Each catalogue product is modelled procedurally (no outside assets), lit like a product photo,
// and rendered to an image for cards, or shown in a live viewer that can be turned and zoomed.
import * as THREE from "../../vendor/three/three.module.min.js";
import { RoomEnvironment } from "../../vendor/three/RoomEnvironment.js";
import { OrbitControls } from "../../vendor/three/OrbitControls.js";

const C = h => new THREE.Color(h);
// ---------- materials ----------
const M = {
  fabric: c => new THREE.MeshPhysicalMaterial({ color: C(c), roughness: .92, sheen: 1, sheenRoughness: .6, sheenColor: C(c).lerp(C("#ffffff"), .35) }),
  silk: c => new THREE.MeshPhysicalMaterial({ color: C(c), roughness: .38, sheen: 1, sheenRoughness: .25, sheenColor: C("#ffffff"), clearcoat: .15 }),
  leather: c => new THREE.MeshPhysicalMaterial({ color: C(c), roughness: .5, clearcoat: .35, clearcoatRoughness: .45 }),
  suede: c => new THREE.MeshPhysicalMaterial({ color: C(c), roughness: 1, sheen: .8, sheenRoughness: .9, sheenColor: C(c).lerp(C("#fff"), .3) }),
  patent: c => new THREE.MeshPhysicalMaterial({ color: C(c), roughness: .12, clearcoat: 1, clearcoatRoughness: .05 }),
  gold: () => new THREE.MeshPhysicalMaterial({ color: C("#e3b955"), metalness: 1, roughness: .18 }),
  rose: () => new THREE.MeshPhysicalMaterial({ color: C("#e7a98a"), metalness: 1, roughness: .2 }),
  silver: () => new THREE.MeshPhysicalMaterial({ color: C("#e6e8ec"), metalness: 1, roughness: .14 }),
  steel: () => new THREE.MeshPhysicalMaterial({ color: C("#c9ccd1"), metalness: 1, roughness: .26 }),
  dark: c => new THREE.MeshPhysicalMaterial({ color: C(c || "#16181c"), metalness: .6, roughness: .32, clearcoat: .6 }),
  plastic: c => new THREE.MeshPhysicalMaterial({ color: C(c), roughness: .35, clearcoat: .4 }),
  glass: (c = "#ffffff", t = .08) => new THREE.MeshPhysicalMaterial({ color: C(c), metalness: 0, roughness: .03, transmission: 1, thickness: t, ior: 1.5, clearcoat: 1, transparent: true }),
  gem: c => new THREE.MeshPhysicalMaterial({ color: C(c), metalness: 0, roughness: 0, transmission: 1, thickness: .4, ior: 2.2, dispersion: 4, iridescence: .3, clearcoat: 1, transparent: true }),
  pearl: () => new THREE.MeshPhysicalMaterial({ color: C("#f4efe6"), roughness: .25, iridescence: .7, iridescenceIOR: 1.6, clearcoat: 1, sheen: .5, sheenColor: C("#ffe9f2") }),
  porcelain: c => new THREE.MeshPhysicalMaterial({ color: C(c), roughness: .2, clearcoat: 1, clearcoatRoughness: .08 }),
  liquid: c => new THREE.MeshPhysicalMaterial({ color: C(c), transmission: .7, roughness: .05, thickness: .5, ior: 1.33, transparent: true }),
  wax: c => new THREE.MeshPhysicalMaterial({ color: C(c), roughness: .6, transmission: .25, thickness: .5 }),
  wood: c => new THREE.MeshPhysicalMaterial({ color: C(c || "#5a3b26"), roughness: .45, clearcoat: .5 }),
  paper: () => new THREE.MeshStandardMaterial({ color: C("#efe7d4"), roughness: .95 }),
  screen: (a, b) => { const c = document.createElement("canvas"); c.width = 512; c.height = 320; const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 512, 320); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, 512, 320);
    g.globalAlpha = .18; g.fillStyle = "#fff"; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(80 + i * 95, 200 - i * 20, 70 + i * 12, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshPhysicalMaterial({ map: t, emissive: C("#ffffff"), emissiveMap: t, emissiveIntensity: .55, roughness: .05, clearcoat: 1 }); },
};
const shade = (c, k) => "#" + C(c).multiplyScalar(k).getHexString();
const tex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// ---------- geometry helpers ----------
const mesh = (geo, mat, p = [0, 0, 0], r = [0, 0, 0], s) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); if (Array.isArray(r)) m.rotation.set(...r); if (s) m.scale.set(...(Array.isArray(s) ? s : [s, s, s])); m.castShadow = true; m.receiveShadow = true; return m; };
const lathe = (pts, seg = 96) => { const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg); g.computeVertexNormals(); return g; };
const smooth = (pts, n = 60) => new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map(v => [Math.max(0, v.x), v.y]);
function rbox(w, h, d, r = .04, seg = 6) {
  const s = new THREE.Shape(), x = -w / 2 + r, y = -h / 2 + r, W = w - 2 * r, H = h - 2 * r;
  s.moveTo(x, y - r); s.lineTo(x + W, y - r); s.quadraticCurveTo(x + W + r, y - r, x + W + r, y); s.lineTo(x + W + r, y + H); s.quadraticCurveTo(x + W + r, y + H + r, x + W, y + H + r);
  s.lineTo(x, y + H + r); s.quadraticCurveTo(x - r, y + H + r, x - r, y + H); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
  const bev = Math.min(r, d / 2 * .9), g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.0001, d - 2 * bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev * .9, bevelSegments: seg, curveSegments: 10 });
  g.translate(0, 0, -(d - 2 * bev) / 2); g.computeVertexNormals(); return g;
}
const prof = (pts, depth, bev = .02) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(80).slice(1).forEach(v => s.lineTo(v.x, v.y)); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 5, curveSegments: 24 }); g.translate(0, 0, -depth / 2); g.computeVertexNormals(); return g; };
const brilliant = (r = .1) => { const g = lathe([[0, -r * 1.05], [r, 0], [r * .98, r * .08], [r * .55, r * .42], [0, r * .42]], 16); return g.toNonIndexed(); };
const tube = (pts, r, mat, closed = false) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), 160, r, 14, closed), mat);
const circlePts = (rx, rz, y = 0, n = 48, tilt = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [Math.cos(a) * rx, y + Math.sin(a) * rz * Math.sin(tilt), Math.sin(a) * rz * Math.cos(tilt)]; });
function taper(geo, f) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) * f(x, y)); } geo.computeVertexNormals(); return geo; }

// ---------- models ----------
function torsoForm(c, kind) {
  const g = new THREE.Group(), fab = kind === "silk" ? M.silk(c) : M.fabric(c);
  const body = lathe(smooth([[0, 0], [.27, .02], [.3, .25], [.26, .5], [.3, .75], [.36, .95], [.33, 1.06], [.12, 1.12], [.08, 1.16], [0, 1.17]]));
  g.add(mesh(body, fab, [0, .38, 0], 0, [1.2, 1, .72]));
  g.add(mesh(new THREE.CylinderGeometry(.07, .08, .12, 40), M.fabric("#e9e3d8"), [0, 1.58, 0]));
  g.add(mesh(new THREE.CylinderGeometry(.025, .025, .38, 24), M.gold(), [0, .2, 0]));
  g.add(mesh(new THREE.CylinderGeometry(.24, .26, .03, 64), M.gold(), [0, .015, 0]));
  return { g, fab };
}
function garment(p) {
  const n = p.name.toLowerCase(), c = p.colour;
  if (/dress/.test(n)) { const g = new THREE.Group(); const body = lathe(smooth([[0, 0], [.52, 0], [.4, .35], [.26, .78], [.17, 1.0], [.2, 1.14], [.23, 1.24], [.19, 1.32], [0, 1.33]]), 128); g.add(mesh(body, M.silk(c), [0, .12, 0], 0, [1.05, 1, .78]));
    g.add(mesh(lathe(smooth([[0, 1.3], [.16, 1.3], [.2, 1.36], [.22, 1.48], [.12, 1.56], [.07, 1.6], [.065, 1.72], [0, 1.73]])), M.fabric("#efe9df"), [0, .12, 0], 0, [1.1, 1, .7]));
    for (const s of [-1, 1]) g.add(tube([[s * .12, 1.43, .1], [s * .15, 1.58, .05], [s * .15, 1.6, -.04], [s * .12, 1.45, -.1]], .008, M.silk(c)));
    g.add(mesh(new THREE.TorusGeometry(.178, .012, 12, 80), M.gold(), [0, 1.12, 0], [Math.PI / 2, 0, 0], [1.05, .78, 1])); g.add(mesh(new THREE.CylinderGeometry(.3, .32, .03, 64), M.gold(), [0, .1, 0])); return g; }
  if (/skirt/.test(n)) { const g = new THREE.Group(), geo = lathe(smooth([[0, 0], [.48, 0], [.4, .35], [.3, .7], [.26, .82], [0, .83]]), 192); const pa = geo.attributes.position;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), y = pa.getY(i), a = Math.atan2(z, x), k = 1 + .045 * Math.cos(a * 28) * (1 - y / .83); pa.setX(i, x * k); pa.setZ(i, z * k); } geo.computeVertexNormals();
    g.add(mesh(geo, M.fabric(c), [0, .2, 0])); g.add(mesh(new THREE.TorusGeometry(.265, .025, 16, 96), M.fabric(shade(c, .85)), [0, 1.02, 0], [Math.PI / 2, 0, 0])); g.add(mesh(new THREE.CylinderGeometry(.3, .32, .03, 64), M.gold(), [0, .18, 0])); return g; }
  if (/throw/.test(n)) { const g = new THREE.Group(), t = tex(256, 256, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.strokeStyle = shade(c, .82); x.lineWidth = 6; for (let i = 0; i < w; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } });
    const mt = new THREE.MeshPhysicalMaterial({ map: t, roughness: .95, sheen: 1, sheenColor: C("#fff"), sheenRoughness: .7 }); for (let i = 0; i < 4; i++) g.add(mesh(rbox(1.2, .1, .8, .05), mt, [0, .05 + i * .1, 0], [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 22; i++) g.add(mesh(new THREE.CylinderGeometry(.006, .006, .1, 6), M.fabric(c), [-.55 + i * .052, .37, .42], [Math.PI / 2.4, 0, 0])); return g; }
  const kind = /cashmere|roll/.test(n) ? "knit" : "wool", { g, fab } = torsoForm(c, kind);
  if (/suit|coat|trench/.test(n)) { // lapels and buttons
    const lap = M.fabric(shade(c, .78)); for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(.05, .42, .01), lap, [s * .07, 1.25, .25], [-.1, 0, s * .32]));
    g.add(mesh(new THREE.ConeGeometry(.06, .2, 3), M.fabric(/suit/.test(n) ? "#f4f4f2" : shade(c, .9)), [0, 1.37, .23], [Math.PI, 0, 0], [1, 1, .3]));
    const btn = new THREE.CylinderGeometry(.018, .018, .01, 24), bm = /coat/.test(n) && !/trench/.test(n) ? M.wood("#4a3020") : M.dark("#111"); const cols = /double|trench|coat/.test(n) ? [-.07, .07] : [0];
    for (const x of cols) for (const y of [.95, 1.08]) g.add(mesh(btn, bm, [x, y, .268], [Math.PI / 2, 0, 0]));
    if (/trench/.test(n)) g.add(mesh(new THREE.TorusGeometry(.31, .022, 12, 80), M.fabric(shade(c, .85)), [0, .9, 0], [Math.PI / 2, 0, 0], [1.2, .72, 1]));
  }
  if (/shirt/.test(n)) { g.add(mesh(new THREE.ConeGeometry(.08, .14, 3), M.fabric("#ffffff"), [0, 1.42, .2], [Math.PI, 0, 0], [1, 1, .3])); for (let k = 0; k < 4; k++) g.add(mesh(new THREE.SphereGeometry(.012, 16, 12), M.porcelain("#fbfbf8"), [0, 1.25 - k * .12, .265])); }
  if (/roll-neck|cashmere/.test(n)) g.add(mesh(new THREE.TorusGeometry(.1, .05, 20, 60), fab, [0, 1.5, 0], [Math.PI / 2, 0, 0]));
  if (/kids/.test(n)) g.scale.setScalar(.78);
  return g;
}
function bag(p) {
  const n = p.name.toLowerCase(), c = p.colour, g = new THREE.Group(), lm = M.leather(c), gold = M.gold();
  if (/tote/.test(n)) { const geo = taper(rbox(.9, .7, .32, .06), (x, y) => 1 + (y < 0 ? -y * .2 : 0)); g.add(mesh(geo, lm, [0, .37, 0]));
    for (const s of [-1, 1]) g.add(tube([[-.22, .7, s * .1], [-.2, 1.02, s * .1], [0, 1.12, s * .1], [.2, 1.02, s * .1], [.22, .7, s * .1]], .022, lm));
    for (const x of [-.35, .35]) for (const z of [-.11, .11]) g.add(mesh(new THREE.SphereGeometry(.025, 20, 12), gold, [x, .02, z], 0, [1, .5, 1])); return g; }
  if (/quilted|shoulder/.test(n)) { const t = tex(512, 512, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.strokeStyle = "rgba(255,255,255,.14)"; x.lineWidth = 5; for (let i = -w; i < w * 2; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.beginPath(); x.moveTo(i, h); x.lineTo(i + h, 0); x.stroke(); } });
    const qm = new THREE.MeshPhysicalMaterial({ map: t, roughness: .4, clearcoat: .5, clearcoatRoughness: .3, sheen: .4 }); g.add(mesh(rbox(.8, .52, .22, .08), qm, [0, .28, 0]));
    g.add(mesh(rbox(.8, .3, .03, .03), qm, [0, .43, .12], [-.08, 0, 0])); g.add(mesh(rbox(.12, .07, .02, .01), gold, [0, .32, .14]));
    const link = new THREE.TorusGeometry(.025, .007, 10, 24); for (let i = 0; i <= 26; i++) { const a = Math.PI * i / 26, l = mesh(link, gold, [Math.cos(a) * .36, .52 + Math.sin(a) * .5, 0], [0, i % 2 ? Math.PI / 2 : 0, a]); g.add(l); } return g; }
  if (/duffle/.test(n)) { g.add(mesh(new THREE.CapsuleGeometry(.24, .65, 16, 48), lm, [0, .26, 0], [0, 0, Math.PI / 2], [1, 1, .95])); for (const s of [-1, 1]) g.add(tube([[-.2, .42, s * .06], [-.15, .66, s * .06], [.15, .66, s * .06], [.2, .42, s * .06]], .018, M.leather(shade(c, .7))));
    g.add(mesh(new THREE.TorusGeometry(.245, .012, 10, 80), M.leather(shade(c, .7)), [-.3, .26, 0], [0, Math.PI / 2, 0])); g.add(mesh(new THREE.TorusGeometry(.245, .012, 10, 80), M.leather(shade(c, .7)), [.3, .26, 0], [0, Math.PI / 2, 0])); g.add(mesh(new THREE.BoxGeometry(.9, .012, .02), gold, [0, .5, 0])); return g; }
  if (/card/.test(n)) { g.add(mesh(rbox(.5, .32, .025, .02), lm, [0, .0125, 0], [-Math.PI / 2, 0, 0])); g.add(mesh(rbox(.5, .32, .025, .02), M.leather(shade(c, .85)), [0, .2, -.12], [-.5, 0, 0])); g.add(mesh(new THREE.BoxGeometry(.44, .2, .005), M.porcelain("#f2efe8"), [0, .26, -.135], [-.5, 0, 0])); return g; }
  if (/sunglasses/.test(n)) { const fr = M.gold(); for (const s of [-1, 1]) { const lens = mesh(new THREE.SphereGeometry(.18, 48, 24, 0, Math.PI * 2, 0, .5), M.glass("#2a3a45", .02), [s * .2, .25, .02], [Math.PI / 2, 0, 0], [1, .25, 1.1]); g.add(lens); g.add(mesh(new THREE.TorusGeometry(.17, .008, 12, 64), fr, [s * .2, .25, .02], 0, [1, 1.08, 1]));
      g.add(tube([[s * .37, .3, 0], [s * .4, .3, -.3], [s * .38, .25, -.55]], .007, fr)); } g.add(tube([[-.05, .36, .02], [0, .38, .02], [.05, .36, .02]], .008, fr)); return g; }
  if (/belt/.test(n)) { const pts = Array.from({ length: 220 }, (_, i) => { const a = i / 220 * Math.PI * 2 * 3.2, r = .14 + i * .0009; return [Math.cos(a) * r, .05, Math.sin(a) * r]; });
    for (let k = 0; k < 3; k++) g.add(mesh(new THREE.CylinderGeometry(.16 + k * .06, .16 + k * .06, .1, 96, 1, true), M.leather(c), [0, .05, 0])); g.add(mesh(rbox(.14, .1, .025, .02), M.silver(), [.36, .05, 0], [0, Math.PI / 2, 0])); return g; }
  // scarf: a folded silk square
  const t = tex(512, 512, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.strokeStyle = "#7a1420"; x.lineWidth = 18; x.strokeRect(20, 20, w - 40, h - 40); x.strokeStyle = "#f7efe3"; x.lineWidth = 4; for (let r = 30; r < 220; r += 26) { x.beginPath(); x.arc(w / 2, h / 2, r, 0, 7); x.stroke(); } });
  const sm = new THREE.MeshPhysicalMaterial({ map: t, roughness: .32, sheen: .5, sheenColor: C(c), clearcoat: .3, side: THREE.DoubleSide }), geo = new THREE.PlaneGeometry(1.2, 1.2, 90, 90), pa = geo.attributes.position;
  for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i); pa.setZ(i, .09 * Math.sin(x * 8 + y * 2) * (1.1 - Math.abs(y)) + .05 * Math.sin(y * 6)); } geo.computeVertexNormals();
  g.add(mesh(geo, sm, [0, .12, 0], [-Math.PI / 2 + .55, 0, .4])); return g;
}
function jewel(p) {
  const n = p.name.toLowerCase(), g = new THREE.Group(), gold = M.gold(), wg = M.silver();
  const bust = lathe(smooth([[0, 0], [.2, 0], [.2, .03], [.05, .06], [.045, .22], [.18, .28], [.27, .4], [.29, .52], [.26, .62], [.12, .7], [.075, .76], [.07, .93], [0, .95]]), 120), velvet = M.fabric("#1d2233");
  if (/necklace|pearl/.test(n)) { g.add(mesh(bust, velvet, [0, 0, 0], 0, [1.35, 1, .62]));
    if (/pearl/.test(n)) { const pm = M.pearl(), sg = new THREE.SphereGeometry(.028, 32, 16); for (let i = 0; i < 46; i++) { const a = Math.PI * .1 + i / 45 * Math.PI * .8; g.add(mesh(sg, pm, [Math.cos(a) * .17, .7 - Math.sin(a) * .2, .1 + Math.sin(a) * .1])); } return g; }
    g.add(tube(Array.from({ length: 30 }, (_, i) => { const a = Math.PI * .08 + i / 29 * Math.PI * .84; return [Math.cos(a) * .15, .7 - Math.sin(a) * .2, .1 + Math.sin(a) * .1]; }), .004, wg));
    g.add(mesh(brilliant(.05), M.gem("#ffffff"), [0, .45, .215], [Math.PI / 2 - .25, 0, 0])); g.add(mesh(new THREE.TorusGeometry(.052, .006, 10, 48), wg, [0, .45, .205], [-.25, 0, 0])); return g; }
  if (/bracelet/.test(n)) { const link = new THREE.TorusGeometry(.05, .016, 16, 40); for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; g.add(mesh(link, gold, [Math.cos(a) * .3, .05 + .02 * Math.sin(a * 3), Math.sin(a) * .3], [Math.PI / 2, 0, -a + (i % 2) * Math.PI / 2], [1.4, 1, 1])); }
    g.add(mesh(new THREE.CylinderGeometry(.5, .5, .02, 64), M.fabric("#e8e2d6"), [0, -.01, 0])); return g; }
  if (/earring/.test(n)) { for (const s of [-1, 1]) { g.add(mesh(brilliant(.03), M.gem("#fff"), [s * .15, .62, 0], [Math.PI, 0, 0])); g.add(mesh(new THREE.TorusGeometry(.012, .003, 8, 20), wg, [s * .15, .58, 0])); g.add(mesh(new THREE.SphereGeometry(.07, 48, 32), M.gem(p.colour), [s * .15, .45, 0], 0, [1, 1.35, .9])); g.add(mesh(new THREE.TorusGeometry(.072, .006, 10, 48), wg, [s * .15, .45, 0], 0, [1, 1.35, 1])); }
    g.add(mesh(new THREE.BoxGeometry(.6, .7, .04), M.fabric("#1d2233"), [0, .38, -.08])); return g; }
  if (/watch/.test(n)) return watch(p, false);
  // signet ring on a velvet cushion
  g.add(mesh(new THREE.TorusGeometry(.2, .045, 32, 96), gold, [0, .28, 0], [0, 0, 0], [1, 1, 1.3])); g.add(mesh(new THREE.CylinderGeometry(.08, .1, .07, 48), gold, [0, .5, 0]));
  g.add(mesh(new THREE.CylinderGeometry(.068, .068, .002, 48), M.dark("#0c2a6b"), [0, .536, 0])); g.add(mesh(new THREE.SphereGeometry(.32, 48, 24), M.fabric("#1d2233"), [0, -.05, 0], 0, [1, .45, 1])); return g;
}
function watch(p, smart) {
  const g = new THREE.Group(), steel = smart ? M.dark("#2a2d33") : M.steel();
  const dial = tex(512, 512, (x, w, h) => { x.fillStyle = smart ? "#05070c" : "#f3f1ea"; x.beginPath(); x.arc(w / 2, h / 2, w / 2, 0, 7); x.fill(); x.save(); x.translate(w / 2, h / 2);
    if (smart) { x.strokeStyle = "#5ec8ff"; x.lineWidth = 18; x.beginPath(); x.arc(0, 0, 170, -1.5, 2.6); x.stroke(); x.strokeStyle = "#ff5c8a"; x.beginPath(); x.arc(0, 0, 135, -1.5, 1.2); x.stroke(); x.fillStyle = "#fff"; x.font = "600 92px Inter, sans-serif"; x.textAlign = "center"; x.fillText("10:09", 0, 34); }
    else { for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); x.fillStyle = "#1b1d22"; x.fillRect(-5, -220, 10, i % 3 === 2 ? 46 : 28); } x.fillStyle = "#1b1d22"; x.save(); x.rotate(-1.05); x.fillRect(-6, -150, 12, 150); x.restore(); x.save(); x.rotate(1.65); x.fillRect(-4, -200, 8, 200); x.restore(); x.fillStyle = "#b3243a"; x.rotate(2.6); x.fillRect(-2, -210, 4, 230); }
    x.restore(); });
  const face = smart ? mesh(rbox(.42, .5, .12, .1), steel, [0, .45, 0]) : mesh(new THREE.CylinderGeometry(.24, .24, .1, 96), steel, [0, .45, 0], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) for (const x of [-.09, .09]) g.add(mesh(new THREE.BoxGeometry(.05, .12, .06), steel, [x, .45 + s * .25, -.04], [s * -.5, 0, 0]));
  g.add(face); g.add(mesh(smart ? new THREE.PlaneGeometry(.36, .44) : new THREE.CircleGeometry(.2, 96), new THREE.MeshPhysicalMaterial({ map: dial, roughness: .3, emissive: C(smart ? "#ffffff" : "#000"), emissiveMap: smart ? dial : null, emissiveIntensity: smart ? .7 : 0 }), [0, .45, .061]));
  if (!smart) { g.add(mesh(new THREE.CylinderGeometry(.205, .205, .02, 96), M.glass(), [0, .45, .065], [Math.PI / 2, 0, 0])); g.add(mesh(new THREE.TorusGeometry(.215, .018, 16, 96), steel, [0, .45, .055])); g.add(mesh(new THREE.CylinderGeometry(.03, .03, .05, 24), steel, [.27, .45, 0], [0, 0, Math.PI / 2])); }
  const strap = M.leather(smart ? "#121417" : "#3b2416");
  g.add(mesh(new THREE.CylinderGeometry(.205, .205, .2, 96, 1, true), strap, [0, .45, -.2], [0, 0, Math.PI / 2]));
  g.add(mesh(new THREE.CylinderGeometry(.19, .19, .36, 64), M.fabric("#e8e2d6"), [0, .45, -.2], [0, 0, Math.PI / 2]));
  g.add(mesh(rbox(.5, .12, .5, .03), M.wood("#2a1d17"), [0, .2, -.2])); g.add(mesh(rbox(.48, .02, .48, .01), M.fabric("#1d2233"), [0, .265, -.2]));
  return g;
}
function beauty(p) {
  const n = p.name.toLowerCase(), c = p.colour, g = new THREE.Group(), gold = M.gold();
  if (/parfum|fragrance/.test(n)) { const bottle = (x, s = 1) => { g.add(mesh(rbox(.42 * s, .5 * s, .2 * s, .05 * s), M.glass("#fff8f3", .2), [x, .25 * s, 0])); g.add(mesh(rbox(.34 * s, .38 * s, .13 * s, .04 * s), M.liquid(c), [x, .22 * s, 0]));
      g.add(mesh(new THREE.CylinderGeometry(.04 * s, .04 * s, .06 * s, 32), gold, [x, .53 * s, 0])); g.add(mesh(rbox(.16 * s, .14 * s, .16 * s, .03 * s), gold, [x, .62 * s, 0])); };
    if (/set/.test(n)) { g.add(mesh(rbox(1.1, .08, .5, .03), M.leather("#efe6da"), [0, .04, 0])); for (let i = 0; i < 5; i++) { g.add(mesh(new THREE.CylinderGeometry(.045, .045, .32, 32), M.glass(), [-.4 + i * .2, .24, 0])); g.add(mesh(new THREE.CylinderGeometry(.038, .038, .22, 32), M.liquid(["#f4c9b5", "#f0b400", "#b59ad9", "#a9c4b5", "#e8a0a8"][i]), [-.4 + i * .2, .2, 0])); g.add(mesh(new THREE.CylinderGeometry(.047, .047, .06, 32), gold, [-.4 + i * .2, .42, 0])); } return g; }
    bottle(0, 1.3); return g; }
  if (/cream/.test(n)) { g.add(mesh(new THREE.CylinderGeometry(.3, .3, .26, 96), M.glass("#fbf6ef", .3), [0, .13, 0])); g.add(mesh(new THREE.CylinderGeometry(.27, .27, .2, 96), M.porcelain(c), [0, .12, 0])); g.add(mesh(new THREE.CylinderGeometry(.31, .31, .12, 96), gold, [0, .32, 0])); return g; }
  if (/lipstick/.test(n)) { g.add(mesh(new THREE.CylinderGeometry(.09, .09, .42, 64), gold, [0, .21, 0])); g.add(mesh(new THREE.CylinderGeometry(.075, .075, .2, 64), M.patent(c), [0, .52, 0]));
    const tip = mesh(new THREE.CylinderGeometry(.075, .075, .14, 64), M.patent(c), [0, .66, 0]); g.add(tip);
    g.add(mesh(new THREE.CylinderGeometry(.095, .095, .42, 64), M.dark("#16181c"), [.3, .21, -.05], [0, 0, 0])); g.add(mesh(new THREE.CylinderGeometry(.097, .097, .03, 64), gold, [.3, .4, -.05])); return g; }
  if (/serum|foundation/.test(n)) { const amber = /serum/.test(n); g.add(mesh(lathe(smooth([[0, 0], [.17, 0], [.18, .05], [.18, .42], [.1, .5], [.06, .52], [0, .52]])), M.glass(amber ? "#c77a14" : "#fff", .2), [0, 0, 0]));
    g.add(mesh(new THREE.CylinderGeometry(.16, .16, .34, 64), M.liquid(c), [0, .2, 0]));
    if (amber) { g.add(mesh(new THREE.CylinderGeometry(.07, .07, .1, 48), gold, [0, .57, 0])); g.add(mesh(new THREE.CapsuleGeometry(.055, .12, 12, 32), M.plastic("#1b1b1b"), [0, .72, 0])); }
    else g.add(mesh(rbox(.2, .2, .2, .04), gold, [0, .63, 0])); return g; }
  // candle and diffuser
  g.add(mesh(new THREE.CylinderGeometry(.22, .22, .36, 96), M.glass("#efe6ff", .2), [-.25, .18, 0])); g.add(mesh(new THREE.CylinderGeometry(.2, .2, .28, 96), M.wax("#f2ecff"), [-.25, .14, 0]));
  g.add(mesh(new THREE.CylinderGeometry(.004, .004, .05, 8), M.dark("#111"), [-.25, .3, 0])); g.add(mesh(new THREE.SphereGeometry(.025, 16, 16), new THREE.MeshBasicMaterial({ color: C("#ffcf6a") }), [-.25, .35, 0], 0, [1, 2, 1]));
  g.add(mesh(lathe(smooth([[0, 0], [.16, 0], [.17, .2], [.06, .34], [.05, .4], [0, .4]])), M.glass(c, .2), [.25, 0, 0])); g.add(mesh(new THREE.CylinderGeometry(.14, .15, .14, 48), M.liquid(c), [.25, .08, 0]));
  for (let i = 0; i < 7; i++) g.add(mesh(new THREE.CylinderGeometry(.006, .006, .7, 8), M.wood("#2a1d17"), [.25 + Math.cos(i) * .03, .65, Math.sin(i) * .03], [Math.cos(i * 2) * .25, 0, Math.sin(i * 2) * .25]));
  return g;
}
function tech(p) {
  const n = p.name.toLowerCase(), c = p.colour, g = new THREE.Group(), al = new THREE.MeshPhysicalMaterial({ color: C(c === "#15171a" ? "#2c2f35" : c), metalness: .9, roughness: .3 });
  if (/ultrabook|laptop/.test(n)) { g.add(mesh(rbox(1.2, .8, .04, .03), al, [0, .02, 0], [-Math.PI / 2, 0, 0])); const lid = new THREE.Group(); lid.position.set(0, .04, -.4); lid.rotation.x = -.25; g.add(lid);
    lid.add(mesh(rbox(1.2, .8, .025, .03), al, [0, .4, 0])); lid.add(mesh(new THREE.PlaneGeometry(1.1, .7), M.screen("#2b5cff", "#9b5cff"), [0, .41, .014]));
    g.add(mesh(new THREE.PlaneGeometry(1, .38), new THREE.MeshPhysicalMaterial({ color: C("#0c0d10"), roughness: .6 }), [0, .042, -.08], [-Math.PI / 2, 0, 0])); g.add(mesh(new THREE.PlaneGeometry(.4, .24), new THREE.MeshPhysicalMaterial({ color: C("#1a1c21"), roughness: .2 }), [0, .042, .24], [-Math.PI / 2, 0, 0])); return g; }
  if (/headphones/.test(n)) { const pm = M.plastic(c), cush = M.leather("#d9d6d0"); g.add(tube(Array.from({ length: 30 }, (_, i) => { const a = Math.PI * i / 29; return [Math.cos(a) * .36, .3 + Math.sin(a) * .5, 0]; }), .03, pm));
    for (const s of [-1, 1]) { g.add(mesh(new THREE.CapsuleGeometry(.14, .1, 16, 48), pm, [s * .38, .25, 0], [0, 0, Math.PI / 2], [1, .7, 1])); g.add(mesh(new THREE.TorusGeometry(.11, .045, 20, 64), cush, [s * .33, .25, 0], [0, Math.PI / 2, 0])); g.add(mesh(new THREE.TorusGeometry(.145, .008, 12, 64), M.silver(), [s * .45, .25, 0], [0, Math.PI / 2, 0])); } return g; }
  if (/smartphone|tablet/.test(n)) { const tab = /tablet/.test(n), w = tab ? .8 : .42, h = tab ? 1.1 : .86; const dev = new THREE.Group(); dev.rotation.set(-.35, .35, 0); dev.position.y = h * .52; g.add(dev);
    dev.add(mesh(rbox(w, h, .05, tab ? .05 : .07), al)); dev.add(mesh(new THREE.PlaneGeometry(w - .04, h - .04), M.screen("#0f2a5c", "#3fb6ff"), [0, 0, .0255]));
    const back = new THREE.Group(); back.rotation.y = Math.PI; back.position.z = -.026; dev.add(back); back.add(mesh(rbox(.18, .18, .02, .04), al, [-w / 2 + .14, h / 2 - .14, 0]));
    for (const [x, y] of [[-.04, .04], [.04, .04], [-.04, -.04]]) back.add(mesh(new THREE.CylinderGeometry(.03, .03, .02, 32), M.glass("#111", .05), [-w / 2 + .14 + x, h / 2 - .14 + y, .01], [Math.PI / 2, 0, 0]));
    g.add(mesh(rbox(.5, .04, .4, .02), M.dark("#20232a"), [0, .02, -.1])); return g; }
  if (/smartwatch/.test(n)) return watch(p, true);
  // wireless speaker
  const grille = tex(256, 256, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(0,0,0,.35)"; for (let i = 0; i < w; i += 6) for (let j = 0; j < h; j += 6) x.fillRect(i + ((j / 6) % 2) * 3, j, 2, 2); }); grille.wrapS = grille.wrapT = THREE.RepeatWrapping; grille.repeat.set(3, 2);
  g.add(mesh(new THREE.CylinderGeometry(.26, .26, .8, 96), new THREE.MeshPhysicalMaterial({ map: grille, roughness: .95, sheen: .6 }), [0, .42, 0])); g.add(mesh(new THREE.CylinderGeometry(.262, .262, .06, 96), M.silver(), [0, .82, 0]));
  g.add(mesh(new THREE.CylinderGeometry(.262, .262, .04, 96), M.dark(), [0, .02, 0])); g.add(mesh(new THREE.TorusGeometry(.12, .008, 10, 64), new THREE.MeshBasicMaterial({ color: C("#7fd1ff") }), [0, .852, 0], [Math.PI / 2, 0, 0])); return g;
}
function shoe(p) {
  const n = p.name.toLowerCase(), c = p.colour, g = new THREE.Group();
  const upM = /suede/.test(n) ? M.suede(c) : /stiletto|pump/.test(n) ? M.patent(c) : /sneaker/.test(n) ? M.leather(c) : M.leather(c);
  const L = 1, boot = /boot/.test(n), pump = /stiletto|pump/.test(n), flat = /ballet/.test(n), snk = /sneaker/.test(n);
  const top = boot ? .62 : pump ? .3 : flat ? .14 : .26, heelH = pump ? .34 : boot ? .05 : .04;
  const pts = pump ? [[-.5, heelH + .02], [-.5, heelH + .22], [-.42, heelH + .24], [-.2, .2], [.1, .1], [.38, .12], [.5, .05], [.48, .02], [.2, .02], [-.1, .1], [-.5, heelH + .02]]
    : boot ? [[-.5, .06], [-.53, .3], [-.5, .62], [-.3, .64], [-.18, .5], [-.1, .3], [.15, .19], [.38, .15], [.5, .1], [.52, .05], [-.5, .06]]
      : [[-.5, .06], [-.53, .2], [-.48, top], [-.34, top * 1.02], [-.2, top * .86], [-.02, top * .8], [.22, .17], [.42, .13], [.52, .08], [.51, .05], [-.5, .06]];
  const up = prof(pts, .3, .04); taper(up, (x, y) => { const toe = x > .05 ? Math.sqrt(Math.max(0, 1 - Math.pow((x - .05) / .5, 2))) : x < -.4 ? .8 + .2 * Math.cos((x + .4) / .13 * 1.5) : 1; const crown = 1 - .25 * Math.min(1, Math.max(0, y / Math.max(top, .2))); return Math.max(.18, toe * crown); });
  g.add(mesh(up, upM, [0, 0, 0]));
  if (!pump) g.add(mesh(new THREE.CylinderGeometry(.13, .13, .01, 40), M.fabric(snk ? "#d8d8d6" : "#2a1d14"), [boot ? -.39 : -.34, boot ? .632 : top * .97, 0], [0, 0, boot ? 0 : -.08], [1.2, 1, .62]));
  if (!pump) { const sole = prof([[-.52, 0], [-.52, .06], [.52, .06], [.53, .02], [.5, 0]], .32, .015); taper(sole, x => x > .15 ? Math.max(.35, 1 - (x - .15) * 1.1) : 1); g.add(mesh(sole, snk ? M.porcelain("#f7f7f5") : M.leather("#24170f"), [0, -.005, 0], 0, [1, snk ? 1.6 : 1, 1])); }
  else { g.add(mesh(new THREE.CylinderGeometry(.012, .03, heelH, 24), M.patent(c), [-.46, heelH / 2, 0])); const sole = prof([[-.5, heelH], [-.1, .09], [.5, 0], [.5, .015], [-.1, .1], [-.5, heelH + .015]], .24, .005); g.add(mesh(sole, M.patent("#b3243a"), [0, -.005, 0])); }
  if (/oxford/.test(n)) for (let k = 0; k < 4; k++) g.add(mesh(new THREE.BoxGeometry(.006, .006, .16), M.fabric("#1a120c"), [-.08 + k * .055, .21 - k * .02, 0], [0, 0, .5]));
  if (/loafer/.test(n)) g.add(mesh(new THREE.BoxGeometry(.04, .02, .2), M.leather(shade(c, .7)), [.02, .2, 0], [0, 0, .5]));
  if (boot) for (const s of [-1, 1]) g.add(mesh(new THREE.PlaneGeometry(.14, .3), M.fabric("#1a1a1a"), [-.38, .42, s * .14]));
  if (flat) g.add(mesh(new THREE.TorusGeometry(.03, .01, 10, 24), M.silk("#1b1b1b"), [.2, .14, 0], [0, Math.PI / 2, 0], [1, .6, 1]));
  g.rotation.y = -.35; g.position.y = .03; const pair = new THREE.Group(); pair.add(g); pair.add(mesh(new THREE.CylinderGeometry(.68, .7, .03, 96), M.porcelain("#f3f0ea"), [0, .015, 0])); return pair;
}
function homeware(p) {
  const n = p.name.toLowerCase(), c = p.colour, g = new THREE.Group(), gold = M.gold();
  if (/vase/.test(n)) { g.add(mesh(lathe(smooth([[0, 0], [.16, 0], [.2, .05], [.3, .35], [.25, .7], [.12, .9], [.13, 1.02], [.15, 1.06], [.13, 1.06], [.1, .96], [0, .96]])), M.porcelain(c))); return g; }
  if (/tumbler/.test(n)) { for (let i = 0; i < 4; i++) { const x = (i % 2 - .5) * .36, z = (Math.floor(i / 2) - .5) * .36; g.add(mesh(lathe([[0, 0], [.14, 0], [.15, .3], [.135, .3], [.125, .05], [0, .05]], 12), M.glass("#f4fbff", .2), [x, 0, z])); } return g; }
  if (/journal/.test(n)) { g.add(mesh(rbox(.6, .82, .1, .02), M.leather(c), [0, .05, 0], [-Math.PI / 2, 0, .2])); g.add(mesh(new THREE.BoxGeometry(.56, .78, .08), M.paper(), [.02, .05, 0], [-Math.PI / 2, 0, .2]));
    g.add(mesh(new THREE.BoxGeometry(.03, .82, .105), M.leather(shade(c, .7)), [.18, .05, -.05], [-Math.PI / 2, 0, .2])); g.add(mesh(new THREE.CylinderGeometry(.008, .008, .9, 12), M.leather(shade(c, .7)), [.05, .1, .3], [Math.PI / 2 - .1, 0, .2])); return g; }
  if (/chess/.test(n)) { const t = tex(512, 512, (x, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? "#1b1d22" : "#ece8df"; x.fillRect(i * 64, j * 64, 64, 64); } });
    g.add(mesh(new THREE.BoxGeometry(1.2, .06, 1.2), new THREE.MeshPhysicalMaterial({ map: t, roughness: .2, clearcoat: 1 }), [0, .03, 0])); const wm = M.porcelain("#efebe2"), bm = M.dark("#1b1d22");
    const pawn = lathe(smooth([[0, 0], [.055, 0], [.055, .02], [.03, .04], [.022, .12], [.04, .14], [.03, .15], [.035, .19], [0, .22]]), 48), king = lathe(smooth([[0, 0], [.065, 0], [.065, .025], [.035, .05], [.025, .24], [.05, .27], [.035, .29], [.04, .33], [0, .36]]), 48);
    for (let i = 0; i < 8; i++) { g.add(mesh(pawn, wm, [-.525 + i * .15, .06, .375])); g.add(mesh(pawn, bm, [-.525 + i * .15, .06, -.375])); } g.add(mesh(king, wm, [.075, .06, .525])); g.add(mesh(king, bm, [.075, .06, -.525])); g.add(mesh(king, wm, [-.075, .06, .525], 0, [1, .85, 1])); g.add(mesh(king, bm, [-.075, .06, -.525], 0, [1, .85, 1])); return g; }
  if (/candle/.test(n)) { for (const [x, s] of [[-.18, 1], [.18, .8]]) { g.add(mesh(lathe(smooth([[0, 0], [.16, 0], [.16, .03], [.04, .08], [.035, .5], [.08, .56], [.08, .6], [0, .6]])), M.silver(), [x, 0, 0], 0, [1, s, 1]));
      g.add(mesh(new THREE.CylinderGeometry(.03, .03, .45, 32), M.wax("#f7f3ea"), [x, .6 * s + .22, 0])); g.add(mesh(new THREE.SphereGeometry(.018, 16, 16), new THREE.MeshBasicMaterial({ color: C("#ffcf6a") }), [x, .6 * s + .48, 0], 0, [1, 2.2, 1])); } return g; }
  if (/trunk/.test(n)) { g.add(mesh(rbox(1.1, .62, .6, .04), M.leather(c), [0, .31, 0])); for (const x of [-.3, .3]) g.add(mesh(new THREE.BoxGeometry(.06, .64, .62), M.leather(shade(c, .6)), [x, .31, 0]));
    for (const x of [-.54, .54]) for (const y of [.02, .6]) for (const z of [-.29, .29]) g.add(mesh(new THREE.SphereGeometry(.04, 16, 12), gold, [x, y, z])); g.add(mesh(rbox(.12, .1, .03, .02), gold, [0, .55, .3])); g.add(mesh(new THREE.BoxGeometry(1.12, .02, .62), gold, [0, .45, 0])); return g; }
  if (/pen/.test(n)) { const pen = new THREE.Group(); pen.rotation.set(0, .5, Math.PI / 2 - .12); pen.position.y = .1; g.add(pen); pen.add(mesh(new THREE.CapsuleGeometry(.045, .7, 12, 48), M.patent(c)));
    pen.add(mesh(new THREE.CylinderGeometry(.047, .047, .03, 48), gold, [0, .1, 0])); pen.add(mesh(new THREE.CylinderGeometry(.047, .047, .02, 48), gold, [0, -.05, 0])); pen.add(mesh(new THREE.BoxGeometry(.012, .35, .02), gold, [.05, .2, 0]));
    pen.add(mesh(new THREE.ConeGeometry(.03, .12, 32), gold, [0, -.45, 0], [Math.PI, 0, 0])); g.add(mesh(rbox(1.1, .04, .3, .015), M.leather("#121417"), [0, .02, 0])); return g; }
  return garment(p);
}
export function buildProduct(p) {
  const n = (p.name || "").toLowerCase(), cat = p.cat;
  if (/watch/.test(n)) return /smart/.test(n) ? watch(p, true) : watch(p, false);
  if (/coat|suit|dress|skirt|shirt|roll-neck|throw/.test(n)) return garment(p);
  if (/belt|tote|bag|duffle|card holder|sunglasses|scarf/.test(n)) return bag(p);
  if (/fragrance|parfum/.test(n)) return beauty(p);
  if (cat === "jewellery") return jewel(p);
  if (cat === "beauty") return beauty(p);
  if (cat === "tech") return tech(p);
  if (cat === "shoes") return shoe(p);
  if (cat === "fashion") return garment(p);
  if (cat === "accessories") return bag(p);
  return homeware(p);
}

// ---------- studio ----------
let R = null;
function studio(renderer) {
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .03).texture; scene.environmentIntensity = .9;
  scene.background = tex(16, 512, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#fbfaf7"); gr.addColorStop(.62, "#efece5"); gr.addColorStop(1, "#ddd8ce"); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
  const key = new THREE.DirectionalLight("#fff6ea", 2.4); key.position.set(2.5, 4, 3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 8; key.shadow.blurSamples = 20; Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: .5, far: 12 }); key.shadow.bias = -.0004; scene.add(key);
  const rim = new THREE.DirectionalLight("#dfe8ff", 1.6); rim.position.set(-3, 2.5, -3); scene.add(rim);
  const fill = new THREE.DirectionalLight("#ffffff", .5); fill.position.set(-2, 1, 3); scene.add(fill);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: .2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  return scene;
}
function frame(obj, cam, aspect = 1, pad = 1.18) {
  const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  obj.position.x -= ctr.x; obj.position.z -= ctr.z; obj.position.y -= box.min.y; ctr.set(0, size.y / 2, 0);
  const r = Math.max(size.x, size.y, size.z) * .62 * pad, d = r / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2)) / Math.min(1, aspect);
  const dir = new THREE.Vector3(.55, .42, 1).normalize(); cam.position.copy(ctr).addScaledVector(dir, d); cam.near = d / 50; cam.far = d * 10; cam.lookAt(ctr); cam.updateProjectionMatrix(); return ctr;
}
const cache = new Map();
// A still studio render of the product, as a PNG data URL (cached).
export function productShot(p, size = 320) {
  const key = [p.name, p.colour, p.cat, size].join("|"); if (cache.has(key)) return cache.get(key);
  try {
    if (!R) { R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.VSMShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = THREE.SRGBColorSpace; R.scene = studio(R); }
    const px = Math.min(1024, Math.round(size * 2)); R.setPixelRatio(1); R.setSize(px, px, false);
    const obj = buildProduct(p), cam = new THREE.PerspectiveCamera(30, 1, .01, 100); R.scene.add(obj); frame(obj, cam);
    R.render(R.scene, cam); const url = R.domElement.toDataURL("image/png"); R.scene.remove(obj); dispose(obj);
    cache.set(key, url); return url;
  } catch (e) { console.warn("product render", e); return null; }
}
function dispose(o) { o.traverse(m => { if (m.isMesh) { m.geometry.dispose(); } }); }
// A live 3D viewer in el: drag to turn, scroll to zoom, slow auto-rotate. Stops when el leaves the page.
export function mountViewer(el, p) {
  const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); el.appendChild(renderer.domElement); Object.assign(renderer.domElement.style, { width: "100%", height: "100%", display: "block", borderRadius: "12px", cursor: "grab" });
  const scene = studio(renderer), obj = buildProduct(p); scene.add(obj);
  const cam = new THREE.PerspectiveCamera(30, 1, .01, 100), ctr = frame(obj, cam), ctl = new OrbitControls(cam, renderer.domElement);
  ctl.target.copy(ctr); ctl.enableDamping = true; ctl.autoRotate = true; ctl.autoRotateSpeed = 1.6; ctl.enablePan = false; ctl.minDistance = cam.position.distanceTo(ctr) * .45; ctl.maxDistance = cam.position.distanceTo(ctr) * 1.8; ctl.maxPolarAngle = Math.PI / 2 - .04;
  ctl.addEventListener("start", () => { ctl.autoRotate = false; });
  const fit = () => { const w = el.clientWidth || 400, h = el.clientHeight || 400; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  fit(); const ro = new ResizeObserver(fit); ro.observe(el);
  const loop = () => { if (!el.isConnected) { ro.disconnect(); ctl.dispose(); dispose(obj); renderer.dispose(); return; } ctl.update(); renderer.render(scene, cam); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
