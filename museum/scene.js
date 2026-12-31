// The 3D museum: Discovery Atrium, ten glass bridges, the Physics wing with its Living Legacy Chambers,
// the Experiment Arena and the Hall of Tomorrow. Built with the Three.js copy already in Digital Valley.
// Parts load lazily: the wing's chambers are built only when a visitor heads that way.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "/museum/lib/GLTFLoader.js";
import { clone as cloneSkinned } from "/museum/lib/utils/SkeletonUtils.js";

const TAU = Math.PI * 2, V3 = THREE.Vector3;
export const SLOTS = { entrance: 0, tomorrow: 6 }, WING_SLOTS = [3, 4, 5, 7, 8, 9, 10, 11, 1, 2];
const R_ATRIUM = 30, dirOf = i => new V3(Math.sin(i * TAU / 12), 0, Math.cos(i * TAU / 12));
const CHAMBER_X = [60, 72, 84, 96, 108];
export const chamberPos = k => ({ x: CHAMBER_X[k % 5], side: k < 5 ? -1 : 1 });
const ARENA = new V3(131, 0, 0), TOMORROW = new V3(0, 0, -68);

function canvasTex(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function wrap(g, text, x, y, maxW, lh) { const words = String(text).split(" "); let line = ""; for (const w of words) { const t = line ? line + " " + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; } if (line) g.fillText(line, x, y); return y + lh; }
function label(text, sub, { w = 1024, h = 256, scale = 4, color = "#3a2a12", glow = "#fff8e6" } = {}) {
  const tex = canvasTex(w, h, (g) => { g.clearRect(0, 0, w, h); g.fillStyle = "rgba(255,252,243,.96)"; const r = 40; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, r); g.fill(); g.strokeStyle = "#c69a45"; g.lineWidth = 6; g.stroke();
    g.fillStyle = "#241a0c"; g.textAlign = "center"; let fs = sub ? 96 : 110; do { g.font = `400 ${fs}px Georgia, serif`; fs -= 4; } while (g.measureText(text).width > w - 90 && fs > 30); g.fillText(text, w / 2, sub ? h * .48 : h * .62); if (sub) { g.font = "600 44px Inter, system-ui, sans-serif"; g.fillStyle = "#7a5210"; g.fillText(sub, w / 2, h * .8); } void glow; });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false })); s.scale.set(scale, scale * h / w, 1); return s;
}
function marbleTex() { return canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = "#f6f1e6"; g.fillRect(0, 0, w, h); for (let k = 0; k < 70; k++) { g.strokeStyle = `rgba(180,160,120,${Math.random() * .12})`; g.lineWidth = Math.random() * 2.2 + .3; g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let s = 0; s < 8; s++) { x += (Math.random() - .5) * 220; y += (Math.random() - .3) * 140; g.lineTo(x, y); } g.stroke(); } }); }

export function createScene(canvas, data, hooks) {
  const small = Math.min(innerWidth, innerHeight) < 700 || matchMedia("(pointer:coarse)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.25 : 1.75)); renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xf6efe0, 90, 260);
  const camera = new THREE.PerspectiveCamera(small ? 66 : 58, innerWidth / innerHeight, 0.1, 600);
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .55;
  
  // Materials
  const M = {
    marble: new THREE.MeshStandardMaterial({ map: marbleTex(), roughness: .16, metalness: 0, color: 0xfffaf2 }),
    ivory: new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: .45 }),
    ivoryDark: new THREE.MeshStandardMaterial({ color: 0xe9dfca, roughness: .5 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd8b26a, metalness: 1, roughness: .26, emissive: 0x2a1a00, emissiveIntensity: .2 }),
    goldGlow: new THREE.MeshStandardMaterial({ color: 0xf3d48c, emissive: 0xd9a94e, emissiveIntensity: 1.6, metalness: .3, roughness: .4 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: .05, transmission: small ? 0 : .9, transparent: true, opacity: small ? .28 : .55, thickness: .2, ior: 1.4 }),
    holo: new THREE.MeshStandardMaterial({ color: 0x4fb3cc, emissive: 0x1f86a3, emissiveIntensity: .7, roughness: .3, metalness: .2, transparent: true, opacity: .88 }),
    holoGold: new THREE.MeshStandardMaterial({ color: 0xe6b860, emissive: 0xc28a2a, emissiveIntensity: .8, roughness: .3, metalness: .6, transparent: true, opacity: .95 }),
  };
  const anim = []; // functions (t, dt)
  const walk = []; // walkable tests (x, z) => bool
  const hits = []; // clickable meshes with userData.act
  const floors = [];

  // Light and sky
  scene.add(new THREE.HemisphereLight(0xfff6e6, 0xcdb88e, .95));
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.6); sun.position.set(40, 80, 30); scene.add(sun);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {},
    vertexShader: "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec3 p;void main(){float h=clamp(p.y*.5+.5,0.,1.);vec3 top=vec3(.80,.87,.95),hor=vec3(.99,.96,.90),low=vec3(.93,.89,.82);vec3 c=mix(low,hor,smoothstep(.3,.5,h));c=mix(c,top,smoothstep(.55,1.,h));gl_FragColor=vec4(c,1.);}" }));
  scene.add(sky);
  // the void below the station: a soft cloud floor far beneath
  const clouds = new THREE.Mesh(new THREE.CircleGeometry(380, 48), new THREE.MeshBasicMaterial({ color: 0xf3ece0, fog: true })); clouds.rotation.x = -Math.PI / 2; clouds.position.y = -60; scene.add(clouds);

  function floorDisc(r, x, z, y = 0) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 72), M.marble); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m); floors.push(m); return m; }
  function goldRing(r, x, z, w = .12, y = .02) { const m = new THREE.Mesh(new THREE.RingGeometry(r - w, r, 128), M.goldGlow); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m); }

  // ---------- Discovery Atrium ----------
  const atrium = new THREE.Group(); scene.add(atrium);
  floorDisc(R_ATRIUM + 4, 0, 0); [6, 12, 18.5, 26].forEach(r => goldRing(r, 0, 0));
  for (let i = 0; i < 24; i++) { const a = i * TAU / 24, len = i % 2 ? 7 : 20, r0 = 6, ray = new THREE.Mesh(new THREE.PlaneGeometry(.1, len), M.goldGlow); ray.rotation.x = -Math.PI / 2; ray.rotation.z = -a; ray.position.set(Math.sin(a) * (r0 + len / 2), .021, Math.cos(a) * (r0 + len / 2)); atrium.add(ray); } walk.push((x, z) => x * x + z * z < (R_ATRIUM - 1.2) ** 2);
  // underside of the station
  const under = new THREE.Mesh(new THREE.CylinderGeometry(R_ATRIUM + 4, R_ATRIUM - 6, 6, 72, 1, true), M.ivoryDark); under.position.y = -3; scene.add(under);
  const underCap = new THREE.Mesh(new THREE.CircleGeometry(R_ATRIUM - 6, 64), M.ivoryDark); underCap.rotation.x = Math.PI / 2; underCap.position.y = -6; scene.add(underCap);
  // columns between the twelve openings
  const colGeo = new THREE.CylinderGeometry(.9, 1.05, 18, small ? 16 : 28), capGeo = new THREE.TorusGeometry(1.05, .18, 8, 28);
  for (let i = 0; i < 12; i++) { const d = dirOf(i + .5), c = new THREE.Mesh(colGeo, M.ivory); c.position.set(d.x * (R_ATRIUM + 1.5), 9, d.z * (R_ATRIUM + 1.5)); atrium.add(c);
    for (const y of [.4, 17.6]) { const r = new THREE.Mesh(capGeo, M.gold); r.rotation.x = Math.PI / 2; r.position.set(c.position.x, y, c.position.z); atrium.add(r); } }
  // glass curtain between columns, leaving each opening clear
  for (let i = 0; i < 12; i++) { const a0 = (i + .5) * TAU / 12, seg = new THREE.Mesh(new THREE.CylinderGeometry(R_ATRIUM + 1.5, R_ATRIUM + 1.5, 18, 6, 1, true, a0 + .06, TAU / 12 - .12), M.glass);
    seg.position.y = 9; const open = 1; void open; // the middle of each segment is the opening; glass sits above the portal only
    seg.scale.y = .42; seg.position.y = 14.2; atrium.add(seg); }
  // gallery ring and dome
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R_ATRIUM + 1.5, .5, 12, 120), M.gold); ring.rotation.x = Math.PI / 2; ring.position.y = 18.2; atrium.add(ring);
  const balcony = new THREE.Mesh(new THREE.RingGeometry(R_ATRIUM - 3, R_ATRIUM + 1.4, 96), new THREE.MeshBasicMaterial({ color: 0xf1e7d3 })); balcony.rotation.x = -Math.PI / 2; balcony.position.y = 9; balcony.material.side = THREE.DoubleSide; atrium.add(balcony);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(R_ATRIUM - 3, .07, 6, 120), M.gold); rail.rotation.x = Math.PI / 2; rail.position.y = 10.1; atrium.add(rail);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R_ATRIUM + 1.5, 48, 20, 0, TAU, 0, Math.PI / 2 * .92), new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: .6, side: THREE.BackSide, transparent: true, opacity: .62 })); dome.position.y = 18.2; dome.scale.y = .55; atrium.add(dome);
  for (let i = 0; i < 12; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(R_ATRIUM + 1.4, .16, 6, 60, Math.PI / 2 * .92), M.gold); rib.position.y = 18.2; rib.rotation.y = i * TAU / 12; rib.scale.y = .55; atrium.add(rib); }
  const ocul = new THREE.Mesh(new THREE.TorusGeometry(6.2, .35, 10, 64), M.goldGlow); ocul.rotation.x = Math.PI / 2; ocul.position.y = 18.2 + (R_ATRIUM + 1.5) * .55 * Math.sin(Math.PI / 2 * .92) - .3; atrium.add(ocul);
  // central plinth with beam of light
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, .7, 64), M.ivory); plinth.position.y = .35; atrium.add(plinth); walk.push((x, z) => true); walk.pop();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(4.5, .12, 8, 80), M.goldGlow); rim.rotation.x = Math.PI / 2; rim.position.y = .72; atrium.add(rim);
  const blocked = [(x, z) => x * x + z * z < 5 * 5];

  // the holographic Earth, drawn from Natural Earth land outlines (public domain), already in /lib
  const earth = new THREE.Group(); earth.position.set(0, 9.6, 0); atrium.add(earth);
  earth.add(new THREE.Mesh(new THREE.SphereGeometry(4.55, 64, 40), new THREE.MeshPhysicalMaterial({ color: 0xcfeef6, emissive: 0x6fc3d8, emissiveIntensity: .25, roughness: .15, metalness: 0, transparent: true, opacity: .32, depthWrite: false })));
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(5.1, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide,
    vertexShader: "varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}",
    fragmentShader: "varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(n,v)),3.);gl_FragColor=vec4(vec3(.85,.62,.22),f*.55);}" })); earth.add(atmo);
  const grid = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(4.62, 24, 12)), new THREE.LineBasicMaterial({ color: 0xb8862f, transparent: true, opacity: .35, depthWrite: false })); earth.add(grid);
  fetch("/lib/frontier-land.json").then(r => r.json()).then(rings => {
    const pts = [];
    for (const rg of rings) for (let k = 0; k + 1 < rg.length; k += 2) { const lon = rg[k] / 10 * Math.PI / 180, lat = rg[k + 1] / 10 * Math.PI / 180; pts.push(4.62 * Math.cos(lat) * Math.sin(lon), 4.62 * Math.sin(lat), 4.62 * Math.cos(lat) * Math.cos(lon)); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    earth.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x17707f, size: .085, transparent: true, opacity: .95, depthWrite: false })));
    // fill continents with a faint dot grid of land points nearby the outlines
  }).catch(() => {});
  for (const [r, tilt] of [[6.4, .3], [7.2, -.5]]) { const o = new THREE.Mesh(new THREE.TorusGeometry(r, .03, 6, 160), M.holoGold); o.rotation.x = Math.PI / 2 + tilt; earth.add(o); }
  anim.push(t => { earth.rotation.y = t * .08; });

  // animated discoveries floating above the Earth
  const disc = new THREE.Group(); disc.position.y = 15.5; atrium.add(disc);
  const atom = new THREE.Group(); atom.add(new THREE.Mesh(new THREE.SphereGeometry(.45, 20, 14), M.holoGold)); for (let k = 0; k < 3; k++) { const o = new THREE.Mesh(new THREE.TorusGeometry(1.6, .03, 6, 80), M.holo); o.rotation.set(k * 1.05, k * .6, 0); atom.add(o); const e = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), M.holo); o.add(e); anim.push(t => e.position.set(1.6 * Math.cos(t * 2 + k * 2), 1.6 * Math.sin(t * 2 + k * 2), 0)); }
  const dna = new THREE.Group(); for (let k = 0; k < 26; k++) { const y = (k - 13) * .17, a = k * .5; for (const s of [0, Math.PI]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.11, 8, 6), s ? M.holo : M.holoGold); b.position.set(Math.cos(a + s) * .65, y, Math.sin(a + s) * .65); dna.add(b); } }
  const galaxy = (() => { const n = 1800, p = new Float32Array(n * 3); for (let k = 0; k < n; k++) { const arm = k % 2, r = Math.random() ** .7 * 2.2, a = r * 2.4 + arm * Math.PI + (Math.random() - .5) * .5; p.set([Math.cos(a) * r, (Math.random() - .5) * .12, Math.sin(a) * r], k * 3); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xc99a3c, size: .07, transparent: true, opacity: .9, depthWrite: false })); })();
  const wave = (() => { const pts = []; for (let k = 0; k <= 120; k++) pts.push(new V3(k / 120 * 4 - 2, Math.sin(k / 120 * TAU * 2) * .45, 0)); return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x1f86a3 })); })();
  const benzene = new THREE.Group(); for (let k = 0; k < 6; k++) { const a = k * TAU / 6, b = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 8), M.holoGold); b.position.set(Math.cos(a), Math.sin(a), 0); benzene.add(b); const bond = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 6), M.holo); bond.position.set(Math.cos(a + TAU / 12) * .87, Math.sin(a + TAU / 12) * .87, 0); bond.rotation.z = a + TAU / 12; benzene.add(bond); }
  [atom, dna, galaxy, wave, benzene].forEach((o, k) => { disc.add(o); anim.push(t => { const a = t * .12 + k * TAU / 5; o.position.set(Math.cos(a) * 10, Math.sin(t * .6 + k) * .6, Math.sin(a) * 10); o.rotation.y = t * .5; if (o === wave) o.rotation.z = Math.sin(t) * .2; }); });

  // ---------- portals and bridges ----------
  const portalGeo = new THREE.TorusGeometry(3.4, .22, 10, 60, Math.PI);
  function portal(i, title, sub, act) {
    const d = dirOf(i), p = new THREE.Mesh(portalGeo, M.gold); p.position.set(d.x * (R_ATRIUM + 1.5), 5.2, d.z * (R_ATRIUM + 1.5)); p.rotation.y = Math.atan2(d.x, d.z) + Math.PI / 2; p.lookAt(0, 5.2, 0); atrium.add(p);
    for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(.4, 5.2, .4), M.gold); const side = new V3(d.z, 0, -d.x).multiplyScalar(3.4 * s); post.position.set(p.position.x + side.x, 2.6, p.position.z + side.z); atrium.add(post); }
    const l = label(title, sub, { scale: 6.4 }); l.position.set(d.x * (R_ATRIUM - .6), 7.4, d.z * (R_ATRIUM - .6)); atrium.add(l);
    if (act) { const hb = new THREE.Mesh(new THREE.BoxGeometry(7, 9, 1.2), new THREE.MeshBasicMaterial({ visible: false })); hb.position.set(d.x * (R_ATRIUM + 1.5), 4.5, d.z * (R_ATRIUM + 1.5)); hb.lookAt(0, 4.5, 0); hb.userData.act = act; atrium.add(hb); hits.push(hb); }
  }
  function bridge(i, from, to, gate) {
    const d = dirOf(i), len = to - from, mid = (from + to) / 2, ang = Math.atan2(d.x, d.z);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, .35, len), M.glass); deck.position.set(d.x * mid, -.18, d.z * mid); deck.rotation.y = ang; scene.add(deck); floors.push(deck);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(6, .12, len), M.goldGlow); trim.position.set(d.x * mid, -.42, d.z * mid); trim.rotation.y = ang; scene.add(trim);
    for (const s of [-1, 1]) { const rl = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, len), M.gold); const side = new V3(d.z, 0, -d.x).multiplyScalar(2.8 * s); rl.position.set(d.x * mid + side.x, 1.1, d.z * mid + side.z); rl.rotation.y = ang; scene.add(rl);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(.04, 1.1, len), M.glass); pane.position.set(d.x * mid + side.x, .55, d.z * mid + side.z); pane.rotation.y = ang; scene.add(pane); }
    // a glass tube over the bridge
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, len, 32, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .14, roughness: .1, side: THREE.DoubleSide, depthWrite: false }));
    tube.rotation.set(Math.PI / 2, 0, 0); const holder = new THREE.Group(); holder.add(tube); holder.position.set(d.x * mid, 0, d.z * mid); holder.rotation.y = ang; scene.add(holder);
    walk.push((x, z) => { const along = x * d.x + z * d.z, perp = Math.abs(x * d.z - z * d.x); return along > from - 1.5 && along < to - (gate ? 1.4 : -1.2) && perp < 2.4; });
    if (gate) { const g = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.2, .1), M.glass); g.position.set(d.x * (to - .5), 2.1, d.z * (to - .5)); g.rotation.y = ang; scene.add(g);
      const l = label(gate[0], gate[1], { scale: 4.2 }); l.position.set(d.x * (to - .8), 2.6, d.z * (to - .8)); scene.add(l); }
  }
  // entrance (south) with portico and steps down to Planet America
  portal(SLOTS.entrance, "Entrance", "Planet America", null);
  bridge(SLOTS.entrance, R_ATRIUM, 46, null);
  const steps = new THREE.Group(); for (let k = 0; k < 6; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(16 - k * .4, .3, 1.4), M.ivory); st.position.set(0, -.3 - k * .3, 46 + k * 1.4); steps.add(st); } scene.add(steps);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(26, 64), M.marble); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, -2, 70); scene.add(plaza);
  // Charter wall by the entrance, inside the atrium
  const charterTex = canvasTex(1024, 640, (g, w, h) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#c69a45"; g.lineWidth = 10; g.strokeRect(20, 20, w - 40, h - 40); g.fillStyle = "#8a6420"; g.textAlign = "center"; g.font = "600 30px Inter, sans-serif"; g.fillText("MUSEUM OF HUMAN DISCOVERY · VERSION 1.0", w / 2, 92);
    g.fillStyle = "#2f271d"; g.font = "400 58px Georgia, serif"; g.fillText("Charter of Scientific Heritage", w / 2, 170); g.font = "italic 400 34px Georgia, serif"; g.fillStyle = "#5c4d3a"; wrap(g, data.museum.charter.pledge, w / 2, 260, 820, 50);
    g.font = "400 26px Inter, sans-serif"; g.fillStyle = "#5c4d3a"; wrap(g, "Fellows are AI interpretations, not the original scientists. Recognition does not imply endorsement by any scientist's family, estate or institution.", w / 2, 420, 820, 38); g.fillStyle = "#8a6420"; g.font = "600 28px Inter, sans-serif"; g.fillText("Click to read the charter", w / 2, 570); });
  const charter = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.375), new THREE.MeshStandardMaterial({ map: charterTex, emissive: 0xffffff, emissiveMap: charterTex, emissiveIntensity: .35 }));
  const cd = dirOf(1.5); charter.position.set(cd.x * (R_ATRIUM - 3), 3.2, cd.z * (R_ATRIUM - 3)); charter.lookAt(0, 3.2, 0); charter.userData.act = { open: "charter" }; atrium.add(charter); hits.push(charter);
  const cframe = new THREE.Mesh(new THREE.BoxGeometry(7.4, 4.8, .2), M.gold); cframe.position.copy(charter.position).add(new V3(cd.x * .12, 0, cd.z * .12)); cframe.lookAt(0, 3.2, 0); atrium.add(cframe);

  // Hall of Tomorrow (north)
  portal(SLOTS.tomorrow, "Hall of Tomorrow", "Unanswered questions", { go: "tomorrow" });
  bridge(SLOTS.tomorrow, R_ATRIUM, 54, null);
  floorDisc(16, TOMORROW.x, TOMORROW.z); goldRing(15.6, TOMORROW.x, TOMORROW.z, .2); goldRing(5, TOMORROW.x, TOMORROW.z); walk.push((x, z) => (x - TOMORROW.x) ** 2 + (z - TOMORROW.z) ** 2 < 14.5 ** 2);
  const tDome = new THREE.Mesh(new THREE.SphereGeometry(16, 40, 16, 0, TAU, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .16, roughness: .05, side: THREE.DoubleSide, depthWrite: false })); tDome.position.copy(TOMORROW); scene.add(tDome);
  const tRib = new THREE.Mesh(new THREE.TorusGeometry(16, .25, 8, 100), M.gold); tRib.rotation.x = Math.PI / 2; tRib.position.copy(TOMORROW); scene.add(tRib);
  data.museum.tomorrow.forEach((q, k) => { const a = k / data.museum.tomorrow.length * TAU, s = label(q.q, null, { w: 1280, h: 220, scale: 4 }); const base = new V3(TOMORROW.x + Math.cos(a) * 12, 4.4 + (k % 2) * 1.8, TOMORROW.z + Math.sin(a) * 12); s.position.copy(base); s.material.opacity = .95; scene.add(s);
    anim.push(t => { s.position.y = base.y + Math.sin(t * .7 + k) * .18; });
    const hb = new THREE.Mesh(new THREE.BoxGeometry(5, 1.2, 1), new THREE.MeshBasicMaterial({ visible: false })); hb.position.copy(base); hb.lookAt(TOMORROW.x, base.y, TOMORROW.z); hb.userData.act = { open: "tomorrow", q: k }; scene.add(hb); hits.push(hb); });
  const seed = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), new THREE.MeshBasicMaterial({ color: 0xb8862f, wireframe: true }));
  seed.position.set(TOMORROW.x, 2.2, TOMORROW.z); seed.userData.act = { open: "tomorrow", launch: true }; scene.add(seed); hits.push(seed); anim.push(t => { seed.rotation.y = t * .4; seed.rotation.x = t * .25; seed.scale.setScalar(1 + Math.sin(t * 1.5) * .06); });
  const seedLabel = label("Launch your research", "Start a question of your own", { scale: 4.6 }); seedLabel.position.set(TOMORROW.x, 4.8, TOMORROW.z); scene.add(seedLabel);
  blocked.push((x, z) => (x - TOMORROW.x) ** 2 + (z - TOMORROW.z) ** 2 < 2.2 ** 2);

  // Ten wings
  const wingHits = {};
  data.museum.wings.forEach((w, k) => {
    const i = WING_SLOTS[k], count = data.counts[w.id] || 0;
    portal(i, w.name, w.open ? "Open · 10 reviewed scientists" : `${count} on the roster · opening later`, { wing: w.id });
    if (w.open) bridge(i, R_ATRIUM, 52.5, null); else bridge(i, R_ATRIUM, 44, [w.name, "Opening in a later phase"]);
    wingHits[w.id] = i;
  });

  // ---------- Physics wing (built on demand) ----------
  const wing = { built: false, group: new THREE.Group(), chambers: [] };
  scene.add(wing.group);
  const WX0 = 52, WX1 = 119, WZ = 12;
  // the hall shell is cheap, so it is always there; the chambers' contents load lazily
  (() => {
    const g = wing.group;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(WX1 - WX0, WZ * 2), M.marble); fl.rotation.x = -Math.PI / 2; fl.position.set((WX0 + WX1) / 2, 0, 0); g.add(fl); floors.push(fl);
    const run = new THREE.Mesh(new THREE.PlaneGeometry(WX1 - WX0, 1.2), M.goldGlow); run.rotation.x = -Math.PI / 2; run.position.set((WX0 + WX1) / 2, .015, 0); g.add(run);
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(WX1 - WX0, WZ * 2), new THREE.MeshStandardMaterial({ color: 0xfffaf0, side: THREE.DoubleSide, transparent: true, opacity: .55 })); roof.rotation.x = Math.PI / 2; roof.position.set((WX0 + WX1) / 2, 11, 0); g.add(roof);
    for (let x = WX0 + 2; x < WX1; x += 6) { const beamR = new THREE.Mesh(new THREE.BoxGeometry(.25, .25, WZ * 2), M.gold); beamR.position.set(x, 10.9, 0); g.add(beamR); }
    for (const s of [-1, 1]) { const wall = new THREE.Mesh(new THREE.BoxGeometry(WX1 - WX0, 11, .4), M.ivory); wall.position.set((WX0 + WX1) / 2, 5.5, s * WZ); g.add(wall);
      const cor = new THREE.Mesh(new THREE.BoxGeometry(WX1 - WX0, .2, .5), M.gold); cor.position.set((WX0 + WX1) / 2, 7.6, s * (WZ - .3)); g.add(cor); }
    CHAMBER_X.forEach(x => { for (const s of [-1, 1]) for (const dx of [-5.6, 5.6]) { const fin = new THREE.Mesh(new THREE.BoxGeometry(.5, 7.6, 5.6), M.ivory); fin.position.set(x + dx, 3.8, s * (WZ - 2.8)); g.add(fin); const ft = new THREE.Mesh(new THREE.BoxGeometry(.56, .14, 5.6), M.gold); ft.position.set(x + dx, 7.6, s * (WZ - 2.8)); g.add(ft); } });
    const sign = label("Physics", "From electromagnetism to the quantum", { scale: 7 }); sign.position.set(WX0 + 1.5, 8.6, 0); g.add(sign);
    walk.push((x, z) => x > WX0 - .5 && x < WX1 + .5 && Math.abs(z) < WZ - 1.2 && !(Math.abs(z) > WZ - 5.6 && CHAMBER_X.some(cx => Math.abs(x - cx - 5.6) < .7 || Math.abs(x - cx + 5.6) < .7)));
    // Experiment Arena at the far end
    floorDisc(13.5, ARENA.x, ARENA.z); goldRing(13.2, ARENA.x, ARENA.z, .2); goldRing(4.5, ARENA.x, ARENA.z);
    walk.push((x, z) => (x - ARENA.x) ** 2 + (z - ARENA.z) ** 2 < 12.4 ** 2);
    const prof = [[10, 0], [10, .45], [11, .45], [11, .9], [12, .9], [12, 1.35], [13.2, 1.35], [13.2, 0]].map(([r, y]) => new THREE.Vector2(r, y));
    const seats = new THREE.Mesh(new THREE.LatheGeometry(prof, 72, Math.PI * 1.85, Math.PI * 1.3), M.ivory); seats.position.copy(ARENA); g.add(seats);
    for (const [r, y] of [[10, .46], [11, .91], [12, 1.36]]) { const edge = new THREE.Mesh(new THREE.TorusGeometry(r, .04, 6, 90, Math.PI * 1.3), M.goldGlow); edge.rotation.x = -Math.PI / 2; edge.rotation.z = Math.PI * 1.85 - Math.PI / 2; edge.position.set(ARENA.x, y, ARENA.z); g.add(edge); }
    blocked.push((x, z) => { const dx = x - ARENA.x, dz = z - ARENA.z, r = Math.hypot(dx, dz); return r > 9.6 && Math.abs(Math.atan2(dz, -dx)) > Math.PI * .34; });
    const aDome = new THREE.Mesh(new THREE.SphereGeometry(14, 40, 14, 0, TAU, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .14, side: THREE.DoubleSide, depthWrite: false })); aDome.position.copy(ARENA); g.add(aDome);
    const show = new THREE.Group(); show.position.set(ARENA.x, 3.2, ARENA.z); g.add(show);
    const aAtom = atom.clone(true), aGal = galaxy.clone(), aMol = benzene.clone(true); aAtom.scale.setScalar(1.4); aGal.scale.setScalar(1.6); aMol.scale.setScalar(1.4); [aAtom, aGal, aMol].forEach(o => show.add(o));
    anim.push(t => { const k = Math.floor(t / 6) % 3; [aAtom, aGal, aMol].forEach((o, j) => { o.visible = j === k; o.rotation.y = t * .6; }); });
    const ap = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, .6, 48), M.ivory); ap.position.set(ARENA.x, .3, ARENA.z); g.add(ap); ap.userData.act = { open: "arena" }; hits.push(ap);
    const ahb = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 6, 16), new THREE.MeshBasicMaterial({ visible: false })); ahb.position.set(ARENA.x, 3, ARENA.z); ahb.userData.act = { open: "arena" }; g.add(ahb); hits.push(ahb);
    const al = label("Experiment Arena", "Hands-on simulations", { scale: 6 }); al.position.set(ARENA.x, 7.4, ARENA.z); g.add(al);
    blocked.push((x, z) => (x - ARENA.x) ** 2 + (z - ARENA.z) ** 2 < 4.1 ** 2);
  })();

  // ---------- Living Legacy Chambers ----------
  const loader = new GLTFLoader();
  let fellowBase = null;
  function loadFellowBase() {
    if (fellowBase) return fellowBase;
    const glb = u => new Promise((ok, no) => loader.load(u, ok, undefined, no));
    fellowBase = Promise.all([glb("/avatars/business_male_05.glb"), glb("/avatars/medical_female_02.glb"), glb("/avatars/m_idle.glb"), glb("/avatars/f_idle.glb")]).catch(() => null);
    return fellowBase;
  }
  const holoFellowMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, emissive: 0xd9b36a, emissiveIntensity: .45, metalness: .55, roughness: .3, transparent: true, opacity: .86 });
  function fellowFigure(parent, pos, face, female) {
    const base = new THREE.Group(); base.position.copy(pos); base.lookAt(face.x, pos.y, face.z); parent.add(base);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(.75, .85, .12, 40), M.goldGlow); pad.position.y = .06; base.add(pad);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(.65, .025, 6, 60), M.holoGold); halo.rotation.x = Math.PI / 2; halo.position.y = 2.15; base.add(halo);
    anim.push(t => { halo.position.y = 2.1 + Math.sin(t * 1.4) * .05; halo.rotation.z = t; });
    const rays = new THREE.Mesh(new THREE.CylinderGeometry(.7, .78, 2.1, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xf3d48c, transparent: true, opacity: .07, side: THREE.DoubleSide, depthWrite: false })); rays.position.y = 1.15; base.add(rays);
    loadFellowBase().then(set => {
      if (!set) { const body = new THREE.Mesh(new THREE.CapsuleGeometry(.32, 1.1, 6, 16), holoFellowMat); body.position.y = 1.05; base.add(body); return; }
      const [m, f, mi, fi] = set; for (const a of [mi, fi]) a.animations.forEach(c => { c.tracks = c.tracks.filter(t => !/Nub\./.test(t.name)); }); const src = female ? f : m, idle = female ? fi : mi, fig = cloneSkinned(src.scene);
      fig.traverse(o => { if (o.isMesh) { o.material = holoFellowMat; o.frustumCulled = false; } }); fig.position.y = .12; base.add(fig);
      const mixer = new THREE.AnimationMixer(fig); if (idle.animations[0]) { const a = mixer.clipAction(idle.animations[0]); a.time = Math.random() * 3; a.play(); }
      anim.push((t, dt) => mixer.update(dt));
    });
    return base;
  }
  function schoolWall(p, w = 1536, h = 864) {
    const tex = canvasTex(w, h, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#fffdf6"); gr.addColorStop(1, "#f6ecd4"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#c69a45"; g.lineWidth = 8; g.strokeRect(18, 18, w - 36, h - 36);
      g.fillStyle = p.school.kind === "historical" ? "#7a5210" : "#17635e"; g.font = "700 26px Inter, sans-serif"; g.textAlign = "left";
      g.fillText(p.school.kind === "historical" ? "SCHOOL OF THOUGHT · HISTORICAL" : `DIGITAL VALLEY RESEARCH THEME INSPIRED BY ${p.name.toUpperCase()}`, 70, 86);
      g.fillStyle = "#2f271d"; g.font = "400 58px Georgia, serif"; let y = wrap(g, p.school.title, 70, 160, w - 140, 66);
      g.font = "400 30px Inter, sans-serif"; g.fillStyle = "#4a3c2a"; y = wrap(g, p.school.text, 70, y + 10, w - 140, 42);
      g.font = "700 26px Inter, sans-serif"; g.fillStyle = "#8a6420"; g.fillText("PRINCIPLES", 70, y + 30); g.fillText("DISCOVERIES", w / 2 + 20, y + 30);
      g.font = "400 28px Inter, sans-serif"; g.fillStyle = "#2f271d"; let y1 = y + 76, y2 = y + 76;
      for (const s of p.school.principles) y1 = wrap(g, "• " + s, 70, y1, w / 2 - 110, 38);
      for (const s of p.contributions.slice(0, 4)) y2 = wrap(g, "• " + s, w / 2 + 20, y2, w / 2 - 90, 38);
      g.font = "600 24px Inter, sans-serif"; g.fillStyle = "#8a6420"; g.fillText("Click the wall to explore the School of Thought", 70, h - 50);
    });
    return new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .42, roughness: .7 });
  }
  function portraitFrame(p) {
    const tex = canvasTex(512, 768, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#fffaf0"); gr.addColorStop(1, "#ead9b4"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#8a6420"; g.textAlign = "center"; g.font = "400 150px Georgia, serif"; g.fillText(p.name.split(" ").filter(s => /^[A-Z]/.test(s)).map(s => s[0]).slice(0, 2).join(""), w / 2, h * .5); g.font = "400 40px Georgia, serif"; g.fillStyle = "#2f271d"; g.fillText(p.name, w / 2, h * .7); g.font = "600 30px Inter, sans-serif"; g.fillStyle = "#8a6420"; g.fillText(p.life, w / 2, h * .78); });
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .25, roughness: .6 });
    hooks.portrait?.(p).then(info => { if (!info) return; new THREE.TextureLoader().setCrossOrigin("anonymous").load(info.src, t => { t.colorSpace = THREE.SRGBColorSpace;
      const c = document.createElement("canvas"); c.width = 512; c.height = 768; const g = c.getContext("2d"); g.fillStyle = "#f3e9d4"; g.fillRect(0, 0, 512, 768);
      const img = t.image, s = Math.max(512 / img.width, 680 / img.height), iw = img.width * s, ih = img.height * s; g.drawImage(img, (512 - iw) / 2, (680 - ih) / 2, iw, ih); g.fillStyle = "#fffaf0"; g.fillRect(0, 680, 512, 88); g.fillStyle = "#2f271d"; g.font = "400 34px Georgia, serif"; g.textAlign = "center"; g.fillText(p.name + "  " + p.life, 256, 726); g.font = "400 16px Inter, sans-serif"; g.fillStyle = "#5c4d3a"; g.fillText((info.author + " · " + info.licence + " · Wikimedia Commons").slice(0, 70), 256, 754);
      const nt = new THREE.CanvasTexture(c); nt.colorSpace = THREE.SRGBColorSpace; mat.map = nt; mat.emissiveMap = nt; mat.needsUpdate = true; }); }).catch(() => {});
    return mat;
  }
  // each chamber's signature discovery, with its own scientific character
  function signature(kind) {
    const g = new THREE.Group(), H = M.holo, G = M.holoGold;
    if (kind === "coil") { const pts = []; for (let k = 0; k <= 400; k++) { const a = k / 400 * TAU * 14; pts.push(new V3(Math.cos(a) * .55, k / 400 * 2 - 1, Math.sin(a) * .55)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 600, .035, 6), G)); g.add(new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 2.4, 20), M.gold));
      for (let k = 0; k < 6; k++) { const loopM = new THREE.Mesh(new THREE.TorusGeometry(1.2, .015, 6, 60), H); loopM.scale.set(.6, 1.6, 1); loopM.rotation.y = k * Math.PI / 6; g.add(loopM); } anim.push(t => { g.rotation.y = t * .3; }); }
    else if (kind === "surface") { const geo = new THREE.PlaneGeometry(2.6, 2.6, 28, 28), p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k); p.setZ(k, .35 * (x * x - y * y) + .15 * Math.sin(3 * x)); } geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffd27a, wireframe: true, transparent: true, opacity: .7, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2.4; g.add(m); anim.push(t => { g.rotation.y = t * .25; }); }
    else if (kind === "interferometer") { const arm = (dx, dz) => { const b = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(dx) || .05, .05, Math.abs(dz) || .05), H); b.position.set(dx / 2, 0, dz / 2); g.add(b); const mir = new THREE.Mesh(new THREE.BoxGeometry(dx ? .05 : .5, .5, dz ? .05 : .5), M.gold); mir.position.set(dx, 0, dz); g.add(mir); };
      arm(1.6, 0); arm(0, -1.6); arm(-1.6, 0); const split = new THREE.Mesh(new THREE.BoxGeometry(.5, .5, .04), G); split.rotation.y = Math.PI / 4; g.add(split);
      const pulses = [0, 1, 2].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), G); g.add(s); return s; }); anim.push(t => { pulses.forEach((s, k) => { const u = (t * .6 + k / 3) % 1; s.position.set(u < .5 ? -1.6 + u * 3.2 : 0, 0, u < .5 ? 0 : -(u - .5) * 3.2); }); g.rotation.y = Math.sin(t * .3) * .3; }); }
    else if (kind === "scatter") { const e = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), M.goldGlow); g.add(e); const mk = (ang) => { const pts = []; for (let k = 0; k <= 80; k++) pts.push(new V3(k / 80 * 1.6, Math.sin(k / 80 * TAU * 4) * .1, 0)); const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: ang ? 0xffc27a : 0x9fe3ff })); l.rotation.z = ang; if (!ang) l.position.x = -1.7; g.add(l); return l; };
      mk(0); const out = mk(.9); anim.push(t => { out.rotation.z = .6 + Math.sin(t * .5) * .5; out.scale.x = 1 + .15 * (1 - Math.cos(out.rotation.z)); g.rotation.y = Math.sin(t * .2) * .4; }); }
    else if (kind === "cyclotron") { for (const s of [-1, 1]) { const dee = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, .25, 40, 1, false, s > 0 ? 0 : Math.PI, Math.PI), new THREE.MeshStandardMaterial({ color: 0xe8c983, metalness: .9, roughness: .3, transparent: true, opacity: .55 })); dee.position.x = s * .06; g.add(dee); }
      const pts = []; for (let a = 0; a < TAU * 6; a += .05) { const r = 1.1 * Math.sqrt(a / (TAU * 6)); pts.push(new V3(r * Math.cos(a), .2, r * Math.sin(a))); } const spiral = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x9fe3ff })); g.add(spiral);
      const pt = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), M.goldGlow); g.add(pt); anim.push(t => { const i = Math.floor((t * 60) % pts.length); pt.position.copy(pts[i]); g.rotation.x = .5; g.rotation.y = t * .2; }); }
    else if (kind === "sun") { const s = new THREE.Mesh(new THREE.SphereGeometry(.8, 32, 20), new THREE.MeshStandardMaterial({ color: 0xffb53d, emissive: 0xff9a1f, emissiveIntensity: 1.1, roughness: .8 })); g.add(s); const cor = new THREE.Mesh(new THREE.SphereGeometry(1.1, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffb54a, transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(cor);
      const ps = [0, 1, 2, 3].map(k => { const p = new THREE.Mesh(new THREE.SphereGeometry(.08, 8, 6), H); g.add(p); return p; }); anim.push(t => { cor.scale.setScalar(1 + Math.sin(t * 2) * .06); ps.forEach((p, k) => { const r = 1.4 - ((t * .3 + k / 4) % 1) * 1.2, a = k * TAU / 4 + t; p.position.set(Math.cos(a) * r, Math.sin(a * .7) * .3, Math.sin(a) * r); }); }); }
    else if (kind === "shells") { [.35, .65, .95, 1.25].forEach((r, k) => { const sh = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xffd27a : 0x9fe3ff, wireframe: true, transparent: true, opacity: .35, blending: THREE.AdditiveBlending })); g.add(sh); anim.push(t => { sh.rotation.y = t * (.2 + k * .1); }); });
      for (let k = 0; k < 20; k++) { const n = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), k % 2 ? M.goldGlow : H); const r = [.35, .65, .95][k % 3], a = k * 2.4, b = k * 1.3; n.position.set(r * Math.cos(a) * Math.sin(b), r * Math.cos(b), r * Math.sin(a) * Math.sin(b)); g.add(n); } }
    else if (kind === "transistor") { const chip = new THREE.Mesh(new THREE.BoxGeometry(1.1, .5, .7), new THREE.MeshStandardMaterial({ color: 0x2f271d, roughness: .4, metalness: .4 })); g.add(chip); [-.35, 0, .35].forEach(x => { const leg = new THREE.Mesh(new THREE.BoxGeometry(.06, 1, .06), M.gold); leg.position.set(x, -.7, 0); g.add(leg); });
      const pairs = [0, 1, 2].map(() => [0, 1].map(() => { const e = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), H); g.add(e); return e; })); anim.push(t => { pairs.forEach((pp, k) => { const x = ((t * .5 + k / 3) % 1) * 2.4 - 1.2; pp.forEach((e, j) => e.position.set(x, .55 + Math.sin(t * 6 + k) * .05, (j ? .12 : -.12) * Math.cos(t * 6 + k))); }); g.rotation.y = Math.sin(t * .3) * .5; }); }
    else if (kind === "mirror") { const nuc = new THREE.Mesh(new THREE.SphereGeometry(.3, 20, 14), M.goldGlow); nuc.position.x = -.7; g.add(nuc); const arrow = new THREE.ArrowHelper(new V3(0, 1, 0), new V3(-.7, .3, 0), .8, 0xffd27a, .2, .12); g.add(arrow);
      const mir = new THREE.Mesh(new THREE.PlaneGeometry(.02, 2.2), M.holo); g.add(mir); const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.2), new THREE.MeshBasicMaterial({ color: 0xcfefff, transparent: true, opacity: .12, side: THREE.DoubleSide, depthWrite: false })); pane.rotation.y = Math.PI / 2; g.add(pane);
      const em = Array.from({ length: 10 }, () => { const e = new THREE.Mesh(new THREE.SphereGeometry(.04, 6, 4), H); g.add(e); return e; }); anim.push(t => { nuc.rotation.y = t * 3; em.forEach((e, k) => { const u = (t * .7 + k / 10) % 1, dn = k % 10 < 7 ? -1 : 1, a = k * 1.7; e.position.set(-.7 + Math.cos(a) * .3 * u, dn * u * 1, Math.sin(a) * .3 * u); }); g.rotation.y = Math.PI / 2 + Math.sin(t * .2) * .3; }); }
    else if (kind === "diagram") { // Feynman: a holographic blackboard with a diagram, and particles moving along its lines
      const board = canvasTex(768, 512, (c, w, h) => { c.fillStyle = "rgba(20,40,48,.9)"; c.fillRect(0, 0, w, h); c.strokeStyle = "#e9f6ff"; c.lineWidth = 5; c.beginPath(); c.moveTo(120, 420); c.lineTo(300, 256); c.lineTo(120, 92); c.moveTo(648, 420); c.lineTo(468, 256); c.lineTo(648, 92); c.stroke();
        c.strokeStyle = "#ffd27a"; c.beginPath(); for (let x = 300; x <= 468; x += 2) c.lineTo(x, 256 + 16 * Math.sin((x - 300) / 168 * TAU * 4)); c.stroke(); c.fillStyle = "#e9f6ff"; c.font = "italic 34px Georgia, serif"; c.fillText("e⁻", 80, 440); c.fillText("e⁻", 80, 90); c.fillText("e⁻", 660, 440); c.fillText("e⁻", 660, 90); c.fillStyle = "#ffd27a"; c.fillText("γ", 372, 226);
        c.font = "22px Inter, sans-serif"; c.fillStyle = "#bfd8e4"; c.fillText("Two electrons exchanging a photon · time runs upward", 150, 490); });
      const bm = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ map: board, transparent: true, opacity: .92 })); bm.position.y = .1; g.add(bm);
      const path = [[-1.2, -.7], [-.25, 0], [-1.2, .7], [1.2, -.7], [.25, 0], [1.2, .7]];
      const dots = [0, 1].map(s => { const d = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), H); g.add(d); return d; }), ph = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), G); g.add(ph);
      anim.push(t => { const u = (t * .35) % 1; [0, 1].forEach(s => { const [a, b, c] = path.slice(s * 3, s * 3 + 3), q = u < .5 ? [a, b, u * 2] : [b, c, (u - .5) * 2]; dots[s].position.set(q[0][0] + (q[1][0] - q[0][0]) * q[2], q[0][1] + (q[1][1] - q[0][1]) * q[2] + .1, .06); }); ph.position.set(-.25 + .5 * ((t * 1.2) % 1), .1 + .05 * Math.sin(t * 20), .06); }); }
    return g;
  }
  function buildChambers() {
    if (wing.built) return; wing.built = true;
    data.scientists.forEach((p, k) => {
      const { x, side } = chamberPos(k), g = new THREE.Group(); wing.group.add(g);
      const backZ = side * (WZ - .25), face = new V3(x, 0, 0);
      // the illuminated School of Thought wall
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 5.4), schoolWall(p)); wall.position.set(x, 4.3, backZ - side * .02); wall.lookAt(x, 4.3, 0); g.add(wall); wall.userData.act = { chamber: p.id, tab: "school" }; hits.push(wall);
      // the scientist: a tall portrait frame, beside the signature discovery
      const pf = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.25), portraitFrame(p)); pf.position.set(x - 3.2, 2.3, side * (WZ - 3.1)); pf.lookAt(x - 1.2, 2.3, 0); g.add(pf); pf.userData.act = { chamber: p.id, tab: "profile" }; hits.push(pf);
      const pfr = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.45, .08), M.gold); pfr.position.copy(pf.position); pfr.quaternion.copy(pf.quaternion); pfr.translateZ(-.05); g.add(pfr);
      const easel = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.2, 8), M.gold); easel.position.set(pf.position.x, .6, pf.position.z); g.add(easel);
      // signature discovery on a plinth
      const pl = new THREE.Mesh(new THREE.CylinderGeometry(.8, 1, 1.3, 40), M.ivory); pl.position.set(x - .4, .65, side * (WZ - 4.4)); g.add(pl);
      const plr = new THREE.Mesh(new THREE.TorusGeometry(.95, .05, 6, 50), M.goldGlow); plr.rotation.x = Math.PI / 2; plr.position.set(pl.position.x, 1.32, pl.position.z); g.add(plr);
      const sig = signature(p.signature); sig.position.set(pl.position.x, 3.05, pl.position.z); sig.scale.setScalar(.95); sig.lookAt(pl.position.x, 3.05, 0); g.add(sig); pl.userData.act = { chamber: p.id, tab: "demo" }; hits.push(pl);
      // the AI research fellow: a white-and-gold companion, labelled as an interpretation
      fellowFigure(g, new V3(x + 2.7, 0, side * (WZ - 5.4)), face, ["mayer", "wu"].includes(p.id));
      const fl = label("AI research fellow", "an interpretation, not " + p.name.split(" ").slice(-1)[0], { scale: 2.6 }); fl.position.set(x + 2.7, 2.75, side * (WZ - 5.4)); g.add(fl);
      const fhb = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, 2.4, 10), new THREE.MeshBasicMaterial({ visible: false })); fhb.position.set(x + 2.7, 1.2, side * (WZ - 5.4)); fhb.userData.act = { chamber: p.id, tab: "fellow" }; g.add(fhb); hits.push(fhb);
      // research desk
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.4, .08, .7), M.gold); desk.position.set(x + 2.9, .95, side * (WZ - 2.6)); g.add(desk); const dl = new THREE.Mesh(new THREE.BoxGeometry(.08, .95, .5), M.gold); dl.position.set(x + 2.9, .47, side * (WZ - 2.6)); g.add(dl);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(.9, .55), new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); scr.position.set(x + 2.9, 1.35, side * (WZ - 2.6)); scr.lookAt(x + 2.9, 1.35, 0); g.add(scr); desk.userData.act = { chamber: p.id, tab: "library" }; hits.push(desk);
      // name over the alcove, facing the hall
      const nl = label(p.name, `${p.life} · ${p.field}`, { scale: 6.4 }); nl.position.set(x, 8.5, side * (WZ - 5.4)); g.add(nl);
      // floor medallion and soft light
      goldRing(1.6, x, side * (WZ - 6.5), .08, .02);
      const lamp = new THREE.PointLight(0xffe2a8, small ? 0 : 70, 16, 2); lamp.position.set(x, 6.5, side * (WZ - 4)); g.add(lamp);
      wing.chambers.push({ id: p.id, view: new V3(x - .3, 0, side * (WZ - 9.2)), look: new V3(x - .3, 2.2, backZ) });
    });
  }

  // ---------- the visitor ----------
  const player = { aerial: false, aYaw: .6, pos: new V3(0, 0, 40), yaw: Math.PI, pitch: .16, target: null, speed: 0, avatar: null, mixer: null, actions: {}, first: false };
  const camDist = () => (player.first ? 0 : small ? 4.6 : 5.2);
  function loadAvatar(choice) {
    const glb = u => new Promise((ok, no) => loader.load(u, ok, undefined, no));
    const fem = choice === "f", body = fem ? "/avatars/business_female_01.glb" : "/avatars/business_male_02.glb";
    return Promise.all([glb(body), glb(fem ? "/avatars/f_idle.glb" : "/avatars/m_idle.glb"), glb(fem ? "/avatars/f_walk.glb" : "/avatars/m_walk.glb")]).then(([b, i, w]) => {
      if (player.avatar) scene.remove(player.avatar);
      const a = b.scene; a.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); scene.add(a); player.avatar = a; player.mixer = new THREE.AnimationMixer(a);
      for (const a of [i, w]) a.animations.forEach(c => { c.tracks = c.tracks.filter(t => !/Nub\./.test(t.name)); }); player.actions.idle = player.mixer.clipAction(i.animations[0]); player.actions.walk = player.mixer.clipAction(w.animations[0]); player.actions.idle.play(); player.actions.walk.play(); player.actions.walk.weight = 0;
    }).catch(() => {});
  }
  const ok = (x, z) => walk.some(f => f(x, z)) && !blocked.some(f => f(x, z));
  function stepTo(nx, nz) { if (ok(nx, nz)) { player.pos.x = nx; player.pos.z = nz; return true; } if (ok(nx, player.pos.z)) { player.pos.x = nx; return true; } if (ok(player.pos.x, nz)) { player.pos.z = nz; return true; } return false; }

  // places a visitor can jump to
  const places = {
    entrance: { pos: new V3(0, 0, 40), yaw: Math.PI, name: "Entrance", sub: "Planet America" },
    atrium: { pos: new V3(0, 0, 17), yaw: Math.PI, name: "Discovery Atrium", sub: "Museum of Human Discovery" },
    physics: { pos: new V3(53.5, 0, 0), yaw: Math.PI / 2, name: "Physics wing", sub: "10 reviewed scientists" },
    arena: { pos: new V3(122, 0, 0), yaw: Math.PI / 2, name: "Experiment Arena", sub: "Physics wing" },
    tomorrow: { pos: new V3(0, 0, -57), yaw: Math.PI, name: "Hall of Tomorrow", sub: "Unanswered questions" },
  };
  function wingPlace(id) { const i = WING_SLOTS[data.museum.wings.findIndex(w => w.id === id)], d = dirOf(i); return { pos: new V3(d.x * 26, 0, d.z * 26), yaw: Math.atan2(d.x, d.z), name: data.museum.wings.find(w => w.id === id).name + " wing", sub: "Opening in a later phase" }; }
  function where() {
    const { x, z } = player.pos;
    if ((x - ARENA.x) ** 2 + z * z < 14 ** 2) return { name: "Experiment Arena", sub: "Physics wing" };
    if (x > WX0 - 1 && x < WX1 + 1) { const k = wing.chambers.find(c => Math.abs(c.view.x - x) < 5.5 && Math.sign(c.view.z) === Math.sign(z) && Math.abs(z) > 2); const p = k && data.scientists.find(s => s.id === k.id); return p ? { name: p.name, sub: "Physics wing · Living Legacy Chamber", id: p.id } : { name: "Physics wing", sub: "Museum of Human Discovery" }; }
    if ((x - ARENA.x) ** 2 + z * z < 14 ** 2) return { name: "Experiment Arena", sub: "Physics wing" };
    if ((x - TOMORROW.x) ** 2 + (z - TOMORROW.z) ** 2 < 17 ** 2) return { name: "Hall of Tomorrow", sub: "Unanswered questions" };
    if (x * x + z * z < R_ATRIUM ** 2) return { name: "Discovery Atrium", sub: "Museum of Human Discovery" };
    return { name: "Glass bridge", sub: "Museum of Human Discovery" };
  }
  let lastWhere = "";
  function teleport(pl) { player.aerial = false; player.pos.copy(pl.pos); player.yaw = pl.yaw; player.pitch = pl.pitch ?? .16; player.target = null; if (pl.pos.x > 40) buildChambers(); snapCamera(); }
  function goTo(name) {
    if (name.startsWith("s:")) { buildChambers(); const id = name.slice(2), c = wing.chambers.find(c => c.id === id); if (!c) return; const yaw = Math.atan2(c.look.x - c.view.x, c.look.z - c.view.z); teleport({ pos: c.view.clone(), yaw }); return; }
    if (name.startsWith("w:")) { const w = name.slice(2); teleport(w === "physics" ? places.physics : wingPlace(w)); return; }
    if (places[name]) teleport(places[name]);
  }
  function snapCamera() { placeCamera(1); }
  const camTarget = new V3();
  function placeCamera(lerp) {
    if (player.aerial) { const c = new V3(52, 0, -12), want = new V3(c.x + Math.sin(player.aYaw) * 150, 150, c.z + Math.cos(player.aYaw) * 150); camera.position.lerp(want, Math.min(1, lerp * .8)); camera.lookAt(c); return; }
    const head = new V3(player.pos.x, 1.62, player.pos.z), d = camDist(), fwd = new V3(Math.sin(player.yaw) * Math.cos(player.pitch), Math.sin(player.pitch), Math.cos(player.yaw) * Math.cos(player.pitch));
    let want = player.first ? head.clone().add(new V3(0, .05, 0)) : head.clone().sub(fwd.clone().multiplyScalar(d)).add(new V3(0, .8, 0));
    camera.position.lerp(want, lerp); camTarget.copy(head).add(fwd.clone().multiplyScalar(player.first ? 10 : 6)); camera.lookAt(camTarget);
  }

  // ---------- input ----------
  const keys = new Set(); let drag = null, moved = 0; const stick = { x: 0, y: 0 };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, yaw: player.yaw, pitch: player.pitch, aYaw: player.aYaw }; moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", e => { if (!drag) { hover(e); return; } const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved = Math.max(moved, Math.hypot(dx, dy)); if (player.aerial) { player.aYaw = (drag.aYaw ?? player.aYaw) - dx * .004; return; } player.yaw = drag.yaw - dx * .005; player.pitch = Math.max(-.7, Math.min(.6, drag.pitch - dy * .004)); });
  canvas.addEventListener("pointerup", e => { const was = drag; drag = null; if (was && moved < 6) click(e); });
  function pick(e) { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); return ray; }
  function hover(e) { const r = pick(e).intersectObjects(hits, false)[0]; canvas.style.cursor = r && r.distance < 40 ? "pointer" : "default"; }
  function click(e) {
    const r = pick(e), h = r.intersectObjects(hits, false)[0], f = r.intersectObjects(floors, false)[0];
    if (h && (!f || h.distance <= f.distance + 2) && h.distance < 45) { act(h.object.userData.act); return; }
    if (f) { const p = f.point; if (player.aerial) { player.aerial = false; if (ok(p.x, p.z)) { player.pos.set(p.x, 0, p.z); if (p.x > 36) buildChambers(); } return; } player.target = new V3(p.x, 0, p.z); }
  }
  function act(a) {
    if (!a) return;
    if (a.chamber) { goTo("s:" + a.chamber); hooks.open?.({ chamber: a.chamber, tab: a.tab }); return; }
    if (a.wing) { if (a.wing === "physics") { buildChambers(); player.target = new V3(56, 0, 0); } else hooks.open?.({ wing: a.wing }); return; }
    if (a.go === "tomorrow") { player.target = new V3(0, 0, -56); return; }
    hooks.open?.(a);
  }
  addEventListener("keydown", e => { if (e.target.closest?.("input,textarea,select")) return; keys.add(e.key.toLowerCase()); if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) e.preventDefault(); });
  addEventListener("keyup", e => keys.delete(e.key.toLowerCase()));
  const st = document.getElementById("stick"), knob = st?.querySelector("i");
  if (st) { let sid = null; const move = e => { const r = st.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), m = Math.min(1, Math.hypot(dx, dy) / 45), a = Math.atan2(dy, dx); stick.x = Math.cos(a) * m; stick.y = Math.sin(a) * m; knob.style.transform = `translate(${stick.x * 35}px,${stick.y * 35}px)`; };
    st.addEventListener("pointerdown", e => { sid = e.pointerId; st.setPointerCapture(sid); move(e); e.stopPropagation(); }); st.addEventListener("pointermove", e => { if (e.pointerId === sid) move(e); });
    st.addEventListener("pointerup", () => { sid = null; stick.x = stick.y = 0; knob.style.transform = ""; }); }
  addEventListener("resize", () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

  // ---------- loop ----------
  const clock = new THREE.Timer(); let paused = false, frames = 0, fpsT = 0, fps = 60;
  function frame() {
    if (paused) return; requestAnimationFrame(frame);
    clock.update(); const dt = Math.min(clock.getDelta(), .05), t = clock.getElapsed();
    frames++; fpsT += dt; if (fpsT > 1) { fps = frames / fpsT; frames = 0; fpsT = 0; }
    let mx = 0, mz = 0; const k = keys;
    if (k.has("w") || k.has("arrowup")) mz += 1; if (k.has("s") || k.has("arrowdown")) mz -= 1; if (k.has("a")) mx -= 1; if (k.has("d")) mx += 1;
    if (k.has("arrowleft") || k.has("q")) player.yaw += dt * 1.8; if (k.has("arrowright") || k.has("e")) player.yaw -= dt * 1.8;
    mz -= stick.y; mx += stick.x;
    let speed = 0;
    if ((mx || mz) && player.aerial) player.aerial = false;
    if (mx || mz) { player.target = null; const f = new V3(Math.sin(player.yaw), 0, Math.cos(player.yaw)), r = new V3(-f.z, 0, f.x), v = f.multiplyScalar(mz).add(r.multiplyScalar(mx)); if (v.length() > 1) v.normalize(); speed = 5.2 * v.length(); stepTo(player.pos.x + v.x * dt * 5.2, player.pos.z + v.z * dt * 5.2); if (v.lengthSq() > .01 && mz > 0) { /* keep facing */ } }
    else if (player.target) { const d = player.target.clone().sub(player.pos); d.y = 0; const L = d.length(); if (L < .15) player.target = null; else { const s = Math.min(L, dt * 6); d.normalize(); const want = Math.atan2(d.x, d.z); let dy = ((want - player.yaw + Math.PI * 3) % TAU) - Math.PI; player.yaw += dy * Math.min(1, dt * 5); if (!stepTo(player.pos.x + d.x * s, player.pos.z + d.z * s)) player.target = null; speed = 6; } }
    if (player.pos.x > 36) buildChambers();
    if (player.avatar) { player.avatar.visible = !player.first; player.avatar.position.copy(player.pos); player.avatar.rotation.y = player.yaw; const w = Math.min(1, speed / 5); player.actions.walk.weight += (w - player.actions.walk.weight) * Math.min(1, dt * 8); player.actions.idle.weight = 1 - player.actions.walk.weight; player.mixer.update(dt * (1 + w * .3)); }
    for (const f of anim) f(t, dt);
    placeCamera(Math.min(1, dt * 7));
    const w = player.aerial ? { name: "Aerial view", sub: "Click any floor to land there" } : where(); if (w.name !== lastWhere) { lastWhere = w.name; hooks.where?.(w); }
    renderer.render(scene, camera);
  }
  snapCamera(); frame();
  return {
    goTo, places, act, loadAvatar, setFirstPerson(v) { player.first = v; }, buildChambers,
    pause(v) { paused = v; if (!v) { clock.update(); frame(); } },
    stats: () => ({ fps: Math.round(fps), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, pos: player.pos.toArray().map(n => +n.toFixed(1)), chambers: wing.chambers.length }),
    aerial() { buildChambers(); player.aerial = true; player.target = null; },
  };
}
