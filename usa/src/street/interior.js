// Interiors for Fifth Avenue units, built at the unit's own measurements (frontage, depth, ceiling, levels).
//  • "vacant"  : Mode A, the property as it is: shell and core, exposed services, columns, dimension lines.
//  • "concept" : Mode B, a proposed business in the same shell. Always a visual concept, never a real fit-out.
//  • "shop"    : a merchant's live storefront with its catalogue products (clickable).
import * as THREE from "../../vendor/three/three.module.min.js";
import { RoomEnvironment } from "../../vendor/three/RoomEnvironment.js";
import { productsFor } from "./catalog.js";

const CAT_TO_LAYOUT = { fashion: "fashion", jewellery: "jewellery", beauty: "beauty", tech: "tech", shoes: "shoes", lifestyle: "lifestyle", accessories: "jewellery", department: "fashion", furniture: "furniture", restaurant: "restaurant", cafe: "cafe" };

function canvasTex(w, h, draw, repeat) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t; }
function speckle(g, w, h, n, a) { for (let i = 0; i < n; i++) { const v = Math.random() - .5; g.fillStyle = v > 0 ? `rgba(255,255,255,${v * a})` : `rgba(0,0,0,${-v * a})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } }
const FLOORS = {
  concrete: (W, D) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#8d8f90"; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, .18); for (let i = 0; i < 6; i++) { g.strokeStyle = "rgba(0,0,0,.12)"; g.beginPath(); g.moveTo(Math.random() * w, 0); g.lineTo(Math.random() * w, h); g.stroke(); } }, [W / 4, D / 4]),
  polished: (W, D) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#5b5f66"; g.fillRect(0, 0, w, h); speckle(g, w, h, 6000, .1); }, [W / 4, D / 4]),
  marble: (W, D) => canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = "#efede8"; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(120,115,110,${.08 + Math.random() * .18})`; g.lineWidth = .6 + Math.random() * 2.2; g.beginPath(); let x = Math.random() * w, y = 0; g.moveTo(x, y); while (y < h) { x += (Math.random() - .5) * 60; y += 20 + Math.random() * 30; g.lineTo(x, y); } g.stroke(); } g.strokeStyle = "rgba(0,0,0,.08)"; g.lineWidth = 2; for (let k = 0; k <= 2; k++) { g.beginPath(); g.moveTo(k * w / 2, 0); g.lineTo(k * w / 2, h); g.moveTo(0, k * h / 2); g.lineTo(w, k * h / 2); g.stroke(); } }, [W / 2.4, D / 2.4]),
  oak: (W, D) => canvasTex(512, 512, (g, w, h) => { for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * -128; x < w; x += 256) { g.fillStyle = `hsl(${30 + Math.random() * 6},${38 + Math.random() * 10}%,${46 + Math.random() * 10}%)`; g.fillRect(x, y, 254, 30); for (let k = 0; k < 6; k++) { g.strokeStyle = "rgba(60,35,15,.15)"; g.beginPath(); g.moveTo(x, y + Math.random() * 30); g.lineTo(x + 254, y + Math.random() * 30); g.stroke(); } } }, [W / 3, D / 3]),
  terrazzo: (W, D) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#e6e1d8"; g.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { g.fillStyle = ["#b9a68e", "#8c8f93", "#d6c3a5", "#a3685a", "#5f6b62"][i % 5]; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 1 + Math.random() * 4, 1 + Math.random() * 3, Math.random() * 3, 0, Math.PI * 2); g.fill(); } }, [W / 3, D / 3]),
};

export function createInterior(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1118);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.7;
  let room = new THREE.Group(); scene.add(room);
  const hostAnchor = new THREE.Group(); scene.add(hostAnchor);
  const stand = makeStandIn(); hostAnchor.add(stand.group);
  let realHost = null, pickables = [], catalogue = [], placed = 0, bounds = { x: 3, z0: -4, z1: 4 }, blockers = [], current = null;
  const labels = [];

  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .45, ...o });
  const glow = (c, k = 2.2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: k });
  const gold = std(0xd4af37, { metalness: 1, roughness: .2 }), steel = std(0xd8dade, { metalness: 1, roughness: .15 }), glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: .92, roughness: .02, thickness: .02, transparent: true, opacity: .35 });
  function box(w, h, d, mat, x, y, z, parent = room) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
  function cyl(rt, rb, h, mat, x, y, z, seg = 20) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); room.add(m); return m; }
  const block = (x, z, hw, hd) => blockers.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd });
  function textTex(lines, { w = 1024, h = 256, bg = "#0f2340", fg = "#ffffff", serif = true, size = 120 } = {}) {
    return canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; lines.forEach((t, i) => { g.font = `${i ? 500 : 600} ${i ? size * .3 : size}px ${i || !serif ? "system-ui, sans-serif" : "Georgia, 'Times New Roman', serif"}`; g.fillText(t, w / 2, h * (lines.length > 1 ? (i ? .8 : .42) : .52)); }); });
  }
  function sprite(text, x, y, z, scale = 1) {
    const t = canvasTex(512, 96, (g) => { g.fillStyle = "rgba(10,14,20,.85)"; g.beginPath(); g.roundRect(4, 4, 504, 88, 44); g.fill(); g.fillStyle = "#ffd36b"; g.font = "600 44px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 50); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(2.2 * scale, .41 * scale, 1); s.position.set(x, y, z); s.renderOrder = 10; room.add(s); return s;
  }
  function dimLine(a, b, label, off) {
    const mat = new THREE.LineBasicMaterial({ color: 0xffd36b, depthTest: false });
    const pts = [a, b]; const g = new THREE.BufferGeometry().setFromPoints(pts); const l = new THREE.Line(g, mat); l.renderOrder = 9; room.add(l);
    for (const p of [a, b]) { const t = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd36b, depthTest: false })); t.position.copy(p); t.renderOrder = 9; room.add(t); }
    sprite(label, (a.x + b.x) / 2 + (off?.x || 0), (a.y + b.y) / 2 + (off?.y || .3), (a.z + b.z) / 2 + (off?.z || 0));
  }

  // ---------- products ----------
  function product(cat, x, y, z, parent, i) {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    if (catalogue.length) { const item = catalogue[placed++ % catalogue.length]; g.userData.product = item; pickables.push(g); }
    const tint = g.userData.product?.colour;
    const silver = steel;
    if (cat === "department") cat = ["fashion-table", "beauty", "accessories"][i % 3];
    if (cat === "fashion-table") { for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.BoxGeometry(.34, .05, .26), std(tint || [0xc9b79c, 0x1f2a44, 0x7a1f2b][(i + k) % 3], { roughness: .9 })); f.position.y = .025 + k * .052; f.rotation.y = (k - 1) * .06; g.add(f); } return g; }
    if (cat === "accessories") { const bag = new THREE.Mesh(new THREE.BoxGeometry(.3, .22, .12), std(tint || [0x5a3b2a, 0x121417, 0x7a1420][i % 3], { roughness: .5 })); bag.position.y = .11; g.add(bag); const h = new THREE.Mesh(new THREE.TorusGeometry(.09, .008, 8, 24, Math.PI), gold); h.position.y = .22; g.add(h); return g; }
    if (cat === "shoes") { const sh = new THREE.Shape(); sh.moveTo(-.14, 0); sh.lineTo(.14, 0); sh.lineTo(.14, .035); sh.quadraticCurveTo(.06, .05, 0, .09); sh.lineTo(-.12, .1); sh.lineTo(-.14, .06); sh.closePath(); const geo = new THREE.ExtrudeGeometry(sh, { depth: .09, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }); geo.translate(0, 0, -.045); for (const dz of [-.06, .06]) { const m = new THREE.Mesh(geo, std(tint || [0x3b2416, 0x121417, 0xf4f4f2, 0x8a6a4a][i % 4], { roughness: .35, metalness: .1 })); m.position.z = dz; g.add(m); } return g; }
    if (cat === "lifestyle") { const v = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.07, 0], [.1, .08], [.07, .2], [.04, .26], [.05, .3], [0, .3]].map(p => new THREE.Vector2(...p)), 28), std(tint || [0xa9c4b5, 0xe8e6e0, 0x7a1420, 0x2f4f3f][i % 4], { roughness: .2 })); g.add(v); return g; }
    if (cat === "jewellery") {
      const bust = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.09, 0], [.06, .05], [.05, .2], [.1, .28], [.06, .34], [0, .35]].map(p => new THREE.Vector2(...p)), 24), std(i % 2 ? 0x1c1c1f : 0xf2f0ec, { roughness: .6 }));
      bust.scale.set(1.2, 1, .7); g.add(bust);
      const chain = new THREE.Mesh(new THREE.TorusGeometry(.075, .006, 8, 40, Math.PI * 1.3), i % 3 ? gold : silver); chain.position.set(0, .24, .04); chain.rotation.set(.2, 0, Math.PI * 1.15); g.add(chain);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.018), new THREE.MeshPhysicalMaterial({ color: [0xffffff, 0x3fa3ff, 0xd9425b][i % 3], transmission: .9, roughness: 0, ior: 2.4, thickness: .05 })); gem.position.set(0, .16, .07); g.add(gem);
    } else if (cat === "fashion") {
      const coat = new THREE.Mesh(new THREE.CylinderGeometry(.13, .19, .7, 16, 1, true), std(tint || [0x1f2a44, 0xc9b79c, 0x8c2f39, 0xeeeeee, 0x3f5e4a][i % 5], { roughness: .9, side: THREE.DoubleSide })); coat.position.y = -.38; g.add(coat);
      const hanger = new THREE.Mesh(new THREE.TorusGeometry(.12, .006, 6, 20, Math.PI), silver); hanger.position.y = -.02; g.add(hanger);
    } else if (cat === "tech") {
      const d = new THREE.Mesh(new THREE.BoxGeometry(.2 + (i % 2) * .14, .3 - (i % 2) * .1, .012), std(0x15171a, { metalness: .6, roughness: .25 })); d.position.y = .17; d.rotation.x = -.18; g.add(d);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(.18 + (i % 2) * .14, .27 - (i % 2) * .1), new THREE.MeshStandardMaterial({ color: 0, emissive: [0x3b82f6, 0x8b5cf6, 0x14b8a6][i % 3], emissiveIntensity: 1.2 })); sc.position.set(0, .17, .007); sc.rotation.x = -.18; g.add(sc);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, .03, 24), silver); st.position.y = .015; g.add(st);
    } else {
      for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.035, .04, .14 + k * .03, 20), new THREE.MeshPhysicalMaterial({ color: tint && k === 1 ? tint : [0xf4c9b5, 0xe8e2d6, 0xb59ad9][(i + k) % 3], transmission: .5, roughness: .1, thickness: .1 })); b.position.set((k - 1) * .1, .07 + k * .015, 0); g.add(b); const cap = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .05, 16), gold); cap.position.set((k - 1) * .1, .16 + k * .03, 0); g.add(cap); }
    }
    return g;
  }

  // ---------- furniture ----------
  function chair(x, z, rot, col = 0x2a2d33) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; room.add(g); const m = std(col, { roughness: .7 }); const seat = new THREE.Mesh(new THREE.BoxGeometry(.46, .08, .46), m); seat.position.y = .46; g.add(seat); const back = new THREE.Mesh(new THREE.BoxGeometry(.46, .5, .06), m); back.position.set(0, .72, -.2); g.add(back); for (const [a, b] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .46, 8), steel); l.position.set(a, .23, b); g.add(l); } return g; }
  function table(x, z, r = .45, round = true, top = 0xf2f0ec) { const t = round ? new THREE.Mesh(new THREE.CylinderGeometry(r, r, .04, 32), std(top, { roughness: .25 })) : new THREE.Mesh(new THREE.BoxGeometry(r * 2, .04, r * 2), std(top, { roughness: .25 })); t.position.set(x, .75, z); room.add(t); cyl(.03, .03, .73, steel, x, .37, z, 10); cyl(.22, .22, .02, steel, x, .01, z, 24); block(x, z, r + .35, r + .35); }
  function sofa(x, z, rot, col = 0xc9b79c, len = 2.2) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; room.add(g); const m = std(col, { roughness: .95 }); const b = new THREE.Mesh(new THREE.BoxGeometry(len, .42, .9), m); b.position.y = .21; g.add(b); const bk = new THREE.Mesh(new THREE.BoxGeometry(len, .5, .2), m); bk.position.set(0, .65, -.35); g.add(bk); for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.BoxGeometry(.2, .3, .9), m); a.position.set(s * (len / 2 - .1), .57, 0); g.add(a); } block(x, z, Math.max(len / 2, .5) + .2, Math.max(len / 2, .5) + .2); }
  function plant(x, z, s = 1) { cyl(.22 * s, .17 * s, .45 * s, std(0xe8e4dc, { roughness: .4 }), x, .22 * s, z); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(.45 * s, 1), std(0x3f6b3a, { roughness: .8, flatShading: true })); c.position.set(x, .85 * s, z); c.scale.y = 1.3; room.add(c); block(x, z, .3, .3); }
  function rug(x, z, w, d, col) { const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), std(col, { roughness: 1 })); r.rotation.x = -Math.PI / 2; r.position.set(x, .006, z); room.add(r); }

  // ---------- shell ----------
  function shell(W, D, H, vacant, o) {
    const floorTex = FLOORS[vacant ? "concrete" : (o.floor || "polished")](W, D);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshPhysicalMaterial({ map: floorTex, roughness: vacant ? .85 : o.floor === "oak" ? .45 : .18, clearcoat: vacant ? 0 : o.floor === "oak" ? .4 : 1, clearcoatRoughness: .1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; room.add(floor);
    const wallCol = vacant ? 0xd2d0cb : o.style === "luxurious" ? 0xeae2d4 : o.style === "minimalist" ? 0xfafafa : 0xf1f0ec;
    const wall = std(wallCol, { roughness: vacant ? .95 : .8 });
    box(W, H, .2, wall, 0, H / 2, -D / 2 - .1); box(.2, H, D, wall, -W / 2 - .1, H / 2, 0); box(.2, H, D, wall, W / 2 + .1, H / 2, 0);
    box(W, .2, D, std(vacant ? 0x3a3c40 : o.style === "minimalist" ? 0xf2f2f2 : 0x15181d, { roughness: .9 }), 0, H + .1, 0);
    // shopfront glazing with the avenue glowing behind it
    const front = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ color: 0xbfd6ee, emissive: 0x9fb6cc, emissiveIntensity: .55 })); front.position.set(0, H / 2, D / 2); front.rotation.y = Math.PI; room.add(front);
    for (let x = -W / 2; x <= W / 2 + .01; x += W / Math.max(2, Math.round(W / 3.2))) box(.08, H, .08, std(0x222222, { metalness: .8, roughness: .3 }), x, H / 2, D / 2 - .05);
    if (o.style === "luxurious" && !vacant) { for (const sx of [-1, 1]) for (let z = -D / 2 + 1.5; z < D / 2 - 1; z += 2.2) box(.04, H - .6, .05, gold, sx * (W / 2 - .02), H / 2, z); box(W, .06, .06, gold, 0, H - .25, -D / 2 + .03); }
  }
  function columns(W, D, H) { const sp = 6.5; const cols = []; for (let z = D / 2 - sp; z > -D / 2 + 1.5; z -= sp) for (const x of W > 11 ? [-W / 6, W / 6] : [0]) { box(.5, H, .5, std(0xb9b7b2, { roughness: .95 }), x, H / 2, z); block(x, z, .45, .45); cols.push([x, z]); } return cols; }

  // ---------- Mode A: the vacant property ----------
  function buildVacant(W, D, H, unit) {
    shell(W, D, H, true, {});
    columns(W, D, H);
    // exposed services: ducts, cable trays, work lights
    for (const x of [-W / 4, W / 4]) { const d = cyl(.3, .3, D - .6, steel, x, H - .5, 0, 16); d.rotation.x = Math.PI / 2; }
    box(.4, .06, D - .6, std(0x6b6f75, { metalness: .6 }), 0, H - .25, 0);
    for (let z = -D / 2 + 2; z < D / 2 - 1; z += 3.5) for (const x of [-W / 3, 0, W / 3]) box(1.2, .05, .14, glow(0xf2f6ff, 1.8), x, H - .9, z);
    const L = [new THREE.PointLight(0xeef3ff, 14, 14, 2), new THREE.PointLight(0xeef3ff, 10, 14, 2)]; L[0].position.set(0, H - 1, D / 4); L[1].position.set(0, H - 1, -D / 4); L.forEach(l => room.add(l));
    room.add(new THREE.HemisphereLight(0xffffff, 0x4a4f57, .9));
    // capped services, a ladder, a sign
    box(.6, 1.1, .4, std(0x9aa0a6, { metalness: .5 }), W / 2 - .45, .55, -D / 2 + .6); block(W / 2 - .45, -D / 2 + .6, .4, .3);
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .8), new THREE.MeshStandardMaterial({ map: textTex([unit.property?.id || unit.id, "AVAILABLE PROPERTY · DEMONSTRATION"], { bg: "#ffffff", fg: "#111111", serif: false, size: 100 }), emissive: 0xffffff, emissiveIntensity: .25 })); plaque.material.emissiveMap = plaque.material.map; plaque.position.set(0, 2.2, -D / 2 + .02); room.add(plaque);
    if (unit.floors === 2) { box(1.4, .02, 3.2, std(0x111111), -W / 2 + 1.2, .011, -D / 2 + 2.4); for (const sx of [-1, 1]) box(.04, 1, 3.2, steel, -W / 2 + 1.2 + sx * .7, .5, -D / 2 + 2.4); sprite("Stair to lower level", -W / 2 + 1.2, 1.6, -D / 2 + 2.4, .8); block(-W / 2 + 1.2, -D / 2 + 2.4, .9, 1.8); }
    // dimension lines (measured from the unit model)
    const y = .05;
    dimLine(new THREE.Vector3(-W / 2, y, D / 2 - .4), new THREE.Vector3(W / 2, y, D / 2 - .4), `Frontage ${unit.frontageM} m`, { y: .5 });
    dimLine(new THREE.Vector3(-W / 2 + .3, y, -D / 2), new THREE.Vector3(-W / 2 + .3, y, D / 2), `Depth ${unit.depthM} m`, { x: .9, y: .5 });
    dimLine(new THREE.Vector3(W / 2 - .3, 0, -D / 2 + .3), new THREE.Vector3(W / 2 - .3, H, -D / 2 + .3), `Ceiling ${H} m`, { x: -.9 });
  }

  // ---------- Mode B and shops: business layouts ----------
  function lights(W, D, H, o) {
    const premium = o.lighting === "premium" || o.style === "luxurious";
    const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.min(1.6, W / 6), .05, 12, 64), glow(0xfff4e0)); ring.rotation.x = Math.PI / 2; ring.position.set(0, H - .35, 0); room.add(ring);
    for (const sx of [-1, 1]) box(.12, .04, D * .8, glow(0xffffff), sx * (W / 2 - 1.2), H - .12, 0);
    if (premium) for (let z = -D / 2 + 2; z < D / 2 - 1.5; z += 2.5) for (const x of [-W / 4, W / 4]) { const p = new THREE.Mesh(new THREE.SphereGeometry(.14, 18, 12), glow(0xffe9c4, 2.6)); p.position.set(x, H - 1.2, z); room.add(p); box(.01, 1.1, .01, std(0x111111), x, H - .6, z); }
    const pl = [new THREE.PointLight(0xfff1dc, premium ? 22 : 16, 14, 2), new THREE.PointLight(0xfff1dc, premium ? 16 : 12, 12, 2), new THREE.PointLight(0xdbe8ff, 10, 12, 2)];
    pl[0].position.set(0, H - .6, 0); pl[1].position.set(0, H - .6, -D / 2 + 2.5); pl[2].position.set(0, H - .6, D / 2 - 2); pl.forEach(l => room.add(l));
    room.add(new THREE.HemisphereLight(0xffffff, 0x404858, premium ? .55 : .65));
  }
  function brandWall(W, D, H, name, bg, fg, concept) {
    const fascia = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(W * .62, 9), 1.1), new THREE.MeshStandardMaterial({ map: textTex([name], { bg, fg }), emissive: 0xffffff, emissiveIntensity: .35 }));
    fascia.material.emissiveMap = fascia.material.map; fascia.position.set(0, Math.min(H - 1.05, 4.1), -D / 2 + .12); room.add(fascia);
    box(Math.min(W * .62, 9) + .2, 1.3, .08, std(new THREE.Color(bg).multiplyScalar(.8).getHex(), { roughness: .4 }), 0, Math.min(H - 1.05, 4.1), -D / 2 + .07);
    if (concept) { const c = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .5), new THREE.MeshStandardMaterial({ map: textTex(["VISUAL CONCEPT", "Not a completed fit-out"], { bg: "#ffd36b", fg: "#1a1408", serif: false, size: 110 }), emissive: 0xffffff, emissiveIntensity: .3 })); c.material.emissiveMap = c.material.map; c.position.set(W / 2 - .02, 2.4, D / 2 - 1.4); c.rotation.y = -Math.PI / 2; room.add(c); }
  }
  function niches(W, D, cat, accent) {
    for (const sx of [-1, 1]) {
      const n = Math.max(2, Math.floor((D - 4) / 2.4));
      for (let k = 0; k < n; k++) {
        const z = -D / 2 + 2 + k * 2.4 + 1.1, x = sx * (W / 2 - .32);
        box(.12, 3.3, 2.2, std(accent, { roughness: .5 }), x + sx * .16, 2.05, z);
        for (const dz of [-1.08, 1.08]) box(.42, 3.3, .06, std(accent, { roughness: .5 }), x - sx * .06, 2.05, z + dz);
        box(.42, .08, 2.2, std(accent, { roughness: .5 }), x - sx * .06, 3.7, z);
        const back = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 3.1), new THREE.MeshStandardMaterial({ color: 0xf4f6fb, emissive: 0xffffff, emissiveIntensity: .45 })); back.position.set(x + sx * .095, 2.05, z); back.rotation.y = -sx * Math.PI / 2; room.add(back);
        for (let s = 0; s < 3; s++) {
          const y = .95 + s * .95;
          if (cat !== "fashion" || s === 0) box(.36, .025, 2.1, glass, x - sx * .08, y, z);
          box(.012, .012, 2.1, glow(0x9cc7ff), x - sx * .25, y - .02, z);
          for (let p = 0; p < 3; p++) { if (cat === "fashion" && s > 0) continue; const pr = product(cat, x - sx * .08, y + (cat === "fashion" ? 1.6 : .013), z - .6 + p * .6, room, k * 9 + s * 3 + p); pr.rotation.y = -sx * Math.PI / 2; }
        }
        if (cat === "fashion") box(.03, .03, 2.1, steel, x - sx * .08, 2.55, z);
        block(x, z, .55, 1.15);
      }
    }
  }
  function island(x, z, iw, id, cat, i0, mat = std(0xf7f7f5, { roughness: .3 }), led = 0xffffff) {
    box(iw, .9, id, mat, x, .45, z); box(iw + .04, .02, id + .04, glass, x, .92, z);
    box(iw, .02, .02, glow(led), x, .9, z + id / 2 + .01); box(iw, .02, .02, glow(led), x, .9, z - id / 2 - .01);
    const n = Math.max(2, Math.round(iw / .8));
    for (let p = 0; p < n; p++) product(cat === "fashion" ? "fashion-table" : cat, x - iw / 2 + .4 + p * (iw - .8) / Math.max(1, n - 1), .93, z, room, p + i0);
    block(x, z, iw / 2 + .3, id / 2 + .3);
  }
  function fittingRooms(W, D, H) { for (let k = 0; k < 2; k++) { const x = W / 2 - 1.1, z = -D / 2 + 3.2 + k * 1.6; box(1.6, 2.4, .06, std(0x1f2a44), x, 1.2, z - .75); const c = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.2), std(0x7a1f2b, { roughness: 1, side: THREE.DoubleSide })); c.position.set(x - .78, 1.15, z); c.rotation.y = Math.PI / 2; room.add(c); block(x, z, .9, .8); } sprite("Fitting rooms", W / 2 - 1.1, 2.8, -D / 2 + 4, .8); }

  function buildBusiness(W, D, H, layout, o, unit) {
    shell(W, D, H, false, o);
    lights(W, D, H, o);
    const lux = o.style === "luxurious", minimal = o.style === "minimalist";
    const accent = o.accent || (lux ? 0x2b2219 : minimal ? 0xe9e9e9 : 0x16284a);
    const iw = Math.min(3.6, W * .38), id = Math.min(1.6, D * .14);
    const counterMat = std(minimal ? 0xffffff : lux ? 0x1b1b1b : 0xf7f7f5, { roughness: lux ? .15 : .3, metalness: lux ? .3 : 0 });
    const ledCol = lux ? 0xffd9a0 : 0xffffff;
    switch (layout) {
      case "fashion": case "jewellery": case "beauty": case "shoes": case "lifestyle": {
        const shelfCat = layout;
        niches(W, D, shelfCat, accent);
        const counters = Math.max(1, Math.min(4, o.counters || (layout === "jewellery" ? 3 : 1)));
        const spots = { 1: [[0, 0]], 2: [[-W / 6, 0], [W / 6, 0]], 3: [[-W / 6, -D / 6], [W / 6, -D / 6], [0, D / 8]], 4: [[-W / 6, -D / 6], [W / 6, -D / 6], [-W / 6, D / 8], [W / 6, D / 8]] }[counters];
        spots.forEach(([x, z], c) => island(x, z, counters > 1 ? Math.min(iw * .7, W / 3 - .6) : iw, id, o.counters && layout !== "fashion" ? "jewellery" === layout ? "jewellery" : shelfCat : shelfCat, c * 10 + 40, counterMat, ledCol));
        if (layout === "shoes") for (const x of [-W / 6, W / 6]) { cyl(.45, .45, .42, std(lux ? 0x5a3b2a : 0xc9b79c, { roughness: .9 }), x, .21, D / 4); block(x, D / 4, .6, .6); }
        if (layout === "jewellery") { chair(-W / 4, D / 2 - 3, Math.PI, 0x1f2a44); chair(-W / 4 + .8, D / 2 - 3, Math.PI, 0x1f2a44); table(-W / 4 + .4, D / 2 - 3.9, .35); }
        if (layout === "beauty") { const mirror = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .02 })); mirror.position.set(W * .25, 1.9, -D / 2 + .13); room.add(mirror); }
        if (layout === "fashion" || o.fittingRooms) fittingRooms(W, D, H);
        break;
      }
      case "tech": {
        for (const sx of [-1, 1]) for (let z = -D / 2 + 2.2; z < D / 2 - 2; z += 2.6) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.1), new THREE.MeshStandardMaterial({ color: 0, emissive: [0x2f6fe6, 0x7a4fe0, 0x14a39a][Math.abs(Math.round(z)) % 3], emissiveIntensity: .9 })); s.position.set(sx * (W / 2 - .02), 2.2, z); s.rotation.y = -sx * Math.PI / 2; room.add(s); }
        for (let r = 0; r < Math.max(1, Math.floor((D - 5) / 4)); r++) { const z = -D / 2 + 3 + r * 4, tw = Math.min(5, W * .55); box(tw, .08, 1.1, std(lux ? 0x3b2416 : 0xc69c6d, { roughness: .45 }), 0, .9, z); for (const sx of [-1, 1]) box(.08, .86, 1, std(0xdddddd, { metalness: .8, roughness: .2 }), sx * (tw / 2 - .2), .43, z); for (let p = 0; p < 5; p++) product("tech", -tw / 2 + .5 + p * (tw - 1) / 4, .94, z, room, p + r * 5); block(0, z, tw / 2 + .3, .85); }
        break;
      }
      case "furniture": {
        rug(-W / 5, -D / 6, 3.4, 2.6, 0x8a6a4a); sofa(-W / 5, -D / 6 - .6, 0, lux ? 0x2f4f3f : 0xc9b79c); chair(-W / 5 - 1.3, -D / 6 + .9, 2.4, 0x5a3b2a); table(-W / 5, -D / 6 + .4, .45, true, 0x3b2416);
        rug(W / 5, D / 6, 3, 2.4, 0x2f4f3f); sofa(W / 5, D / 6 + .6, Math.PI, 0xe8e2d6, 2); table(W / 5, D / 6 - .3, .4, false, 0xf2f0ec);
        box(2.4, .8, .5, std(0x3b2416, { roughness: .4 }), 0, .4, -D / 2 + .6); block(0, -D / 2 + .6, 1.3, .4);
        for (const [x, z] of [[-W / 2 + 1, D / 2 - 2], [W / 2 - 1, -D / 2 + 2], [W / 2 - 1, D / 2 - 2]]) { cyl(.02, .02, 1.6, std(0x111111), x, .8, z, 8); const sh = cyl(.2, .3, .3, std(0xf4efe4, { emissive: 0xffe2b0, emissiveIntensity: .6 }), x, 1.7, z); }
        for (const z of [-D / 2 + 2.2, D / 2 - 2.5]) plant(-W / 2 + 1, z, 1.2);
        break;
      }
      case "restaurant": case "cafe": {
        const cafe = layout === "cafe";
        // counter / bar at the back
        const bw = Math.min(W - 2, cafe ? 5 : 6.5);
        box(bw, 1.05, .8, std(lux ? 0x1b1b1b : cafe ? 0xc69c6d : 0x2b2219, { roughness: .35 }), 0, .525, -D / 2 + 1.8); box(bw + .1, .04, .9, std(cafe ? 0xf2f0ec : 0xe8e6e0, { roughness: .15 }), 0, 1.07, -D / 2 + 1.8); block(0, -D / 2 + 1.8, bw / 2 + .3, .7);
        if (cafe) { box(.7, .55, .5, steel, -bw / 2 + .7, 1.36, -D / 2 + 1.75); const case_ = box(1.4, .5, .6, glass, bw / 2 - 1, 1.34, -D / 2 + 1.8); for (let p = 0; p < 6; p++) cyl(.07, .07, .05, std([0xc68a4a, 0x7a3b1f, 0xf0d9a6][p % 3]), bw / 2 - 1.5 + (p % 3) * .4, 1.12, -D / 2 + 1.65 + Math.floor(p / 3) * .25, 16); const menu = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshStandardMaterial({ map: textTex(["Menu", "Espresso · Flat white · Croissant · Tartine"], { bg: "#1b1b1b", fg: "#f4efe4", size: 110 }), emissive: 0xffffff, emissiveIntensity: .25 })); menu.material.emissiveMap = menu.material.map; menu.position.set(0, 2.6, -D / 2 + .12); room.add(menu); }
        else { for (let k = 0; k < 6; k++) cyl(.18, .14, .04, std(0x1b1b1b), -bw / 2 + .6 + k * (bw - 1.2) / 5, .78, -D / 2 + 2.6, 16); for (let k = 0; k < 8; k++) cyl(.04, .04, .3, new THREE.MeshPhysicalMaterial({ color: [0x3f7f4f, 0x7a1420, 0xd9a640][k % 3], transmission: .5, roughness: .1 }), -bw / 2 + .4 + k * (bw - .8) / 7, 1.24, -D / 2 + 1.7, 12); }
        // banquette along one wall and tables across the floor
        if (!cafe) { box(.7, .45, D - 6, std(lux ? 0x7a1f2b : 0x2f4f3f, { roughness: .9 }), -W / 2 + .45, .225, 1); box(.15, .9, D - 6, std(lux ? 0x7a1f2b : 0x2f4f3f, { roughness: .9 }), -W / 2 + .12, .6, 1); block(-W / 2 + .45, 1, .5, (D - 6) / 2); }
        const cols = cafe ? 2 : 3, rows = Math.max(2, Math.floor((D - 6) / 2.4));
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = -W / 2 + (cafe ? 1.6 : 2) + c * ((W - (cafe ? 3.2 : 3.4)) / Math.max(1, cols - 1)), z = -D / 2 + 4 + r * 2.4; table(x, z, cafe ? .35 : .45, cafe || c % 2 === 0, lux ? 0xf2f0ec : 0xe8e2d6); chair(x, z + .7, Math.PI, lux ? 0x2b2219 : 0x5a3b2a); chair(x, z - .7, 0, lux ? 0x2b2219 : 0x5a3b2a); if (!cafe) { const cnd = cyl(.03, .03, .08, glow(0xffc070, 1.5), x, .81, z, 8); } }
        for (const z of [D / 2 - 1.2]) { plant(-W / 2 + .8, z); plant(W / 2 - .8, z); }
        if (!cafe) sprite("Kitchen pass", 0, 2.6, -D / 2 + .5, .8);
        break;
      }
    }
    if (!["restaurant", "cafe", "furniture"].includes(layout)) { plant(-W / 2 + 1, D / 2 - 1.2); plant(W / 2 - 1, D / 2 - 1.2); }
    // digital screen
    if (!["restaurant", "cafe"].includes(layout)) { const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2), new THREE.MeshStandardMaterial({ map: textTex([o.name || "Your brand", o.tagline || "Fifth Avenue"], { w: 512, h: 820, bg: "#1b2a44", fg: "#f4efe4", size: 70 }), emissive: 0xffffff, emissiveIntensity: .8 })); scr.material.emissiveMap = scr.material.map; scr.position.set(-W * .22, 1.9, -D / 2 + .13); room.add(scr); }
  }

  function build(unit, opts) {
    pickables = []; placed = 0; blockers = [];
    scene.remove(room); room.traverse(x => { if (x.geometry) x.geometry.dispose(); }); room = new THREE.Group(); scene.add(room);
    const W = Math.max(5, unit.frontageM - .6), D = Math.max(8, unit.depthM), H = opts.ceiling || unit.property?.ceilingM || 5.2;
    bounds = { x: W / 2 - .45, z0: -D / 2 + .6, z1: D / 2 - .5 };
    catalogue = opts.mode === "shop" && opts.merchant ? productsFor(opts.merchant) : [];
    if (opts.mode === "vacant") buildVacant(W, D, H, unit);
    else {
      const layout = CAT_TO_LAYOUT[opts.template] || "fashion";
      const o = { ...opts }; if (opts.merchant) { o.name = opts.merchant.name; o.tagline = opts.merchant.tagline; }
      buildBusiness(W, D, H, layout, o, unit);
      const name = opts.merchant?.name || opts.name || "Your brand here", bg = opts.merchant?.bg || opts.bg || "#0f2340", fg = opts.merchant?.fg || opts.fg || "#ffffff";
      brandWall(W, D, H, name, bg, fg, opts.mode === "concept");
    }
    hostAnchor.position.set(W / 2 - 1.6, 0, D / 2 - 2.6); hostAnchor.rotation.y = -2.3;
    blockers.push({ x0: W / 2 - 2, x1: W / 2 - 1.2, z0: D / 2 - 3, z1: D / 2 - 2.2 });
    current = { unit, W, D, H, opts };
    return { start: new THREE.Vector3(Math.min(0, W / 2 - 2.6), 1.65, D / 2 - 3.2), W, D, H };
  }

  return {
    scene,
    build,
    get pickables() { return pickables; },
    get current() { return current; },
    get hasRealHost() { return !!realHost; },
    useRealHost(p) { realHost = p; stand.group.visible = false; hostAnchor.add(p.group); p.play("idle"); },
    greet() { if (realHost) { realHost.play("wave"); setTimeout(() => realHost && realHost.play("idle"), 4200); } },
    walkable(x, z) { if (Math.abs(x) > bounds.x || z < bounds.z0 || z > bounds.z1) return false; for (const b of blockers) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return false; return true; },
    update(t, dt = 1 / 60) { stand.update(t); if (realHost) realHost.mixer.update(dt); },
  };
}

// Simple stand-in figure until the realistic people have loaded.
function makeStandIn() {
  const group = new THREE.Group();
  const m = (c, r = .7) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const add = (g, mat, x, y, z) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); group.add(o); return o; };
  add(new THREE.CapsuleGeometry(.075, .72, 6, 12), m(0xf1f1ee), -.09, .46, 0); add(new THREE.CapsuleGeometry(.075, .72, 6, 12), m(0xf1f1ee), .09, .46, 0);
  add(new THREE.CapsuleGeometry(.19, .42, 8, 16), m(0x8fb3e0), 0, 1.18, 0).scale.set(1, 1, .7);
  add(new THREE.SphereGeometry(.11, 24, 18), m(0xb98a6a), 0, 1.64, 0);
  return { group, update() {} };
}
