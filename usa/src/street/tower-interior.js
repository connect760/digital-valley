// Interiors of the two Fifth Avenue 2050 towers: lobbies, elevator cores and every floor, built from the estimated
// floor plates. Units, showrooms and furniture change with each floor's programme so floors don't look identical.
import * as THREE from "../../vendor/three/three.module.min.js";
import { RoomEnvironment } from "../../vendor/three/RoomEnvironment.js";
import { gemGeometry, buildRing, buildPendant, buildEarrings, buildWatch } from "./ring.js";
import { catalogFor } from "./atelier-data.js";
import { TOWERS, directory, plateOf, unitsOf } from "./towers.js";

const STORE_INFO = { idh: { name: "Kestravel Diamond House", bg: "#0b0d12", fg: "#e3c27a" }, rdg: { name: "Orlenne Rare Stones", bg: "#f4f1ea", fg: "#1b1b1b" }, hja: { name: "Atelier Sivaraine", bg: "#2a1838", fg: "#f1e6ff" }, ggg: { name: "Prismaveld Gemstones", bg: "#0f2f3a", fg: "#bff0ff" } };
export { STORE_INFO };
function tex(w, h, draw, rep) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
const marble = (W, D, dark) => tex(1024, 1024, (g, w, h) => { g.fillStyle = dark ? "#101114" : "#efede8"; g.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { g.strokeStyle = dark ? `rgba(220,200,160,${.05 + Math.random() * .12})` : `rgba(110,105,100,${.06 + Math.random() * .16})`; g.lineWidth = .6 + Math.random() * 2; g.beginPath(); let x = Math.random() * w, y = 0; g.moveTo(x, y); while (y < h) { x += (Math.random() - .5) * 60; y += 24; g.lineTo(x, y); } g.stroke(); } }, [W / 3, D / 3]);
const label = (lines, bg = "#0b0d12", fg = "#e3c27a") => tex(1024, 256, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = "center"; g.font = "600 84px Georgia, serif"; g.fillText(lines[0], w / 2, 120); if (lines[1]) { g.font = "500 34px system-ui"; g.fillText(lines[1], w / 2, 190); } });

function clocksTex() {
  return tex(1280, 256, (g, w, h) => { g.fillStyle = "#05121a"; g.fillRect(0, 0, w, h); const now = new Date();
    [["New York", "America/New_York"], ["London", "Europe/London"], ["Dubai", "Asia/Dubai"], ["Singapore", "Asia/Singapore"], ["Tokyo", "Asia/Tokyo"]].forEach(([c, z], i) => { const x = 128 + i * 256;
      let t = "--:--"; try { t = now.toLocaleTimeString("en-GB", { timeZone: z, hour: "2-digit", minute: "2-digit" }); } catch {}
      g.textAlign = "center"; g.fillStyle = "#9ff0ff"; g.font = "600 72px ui-monospace, monospace"; g.fillText(t, x, 130); g.fillStyle = "#e6f6ff"; g.font = "500 32px system-ui"; g.fillText(c, x, 190); }); });
}
export function createTowerInterior(renderer) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0d12);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .03).texture; scene.environmentIntensity = .55;
  let room = new THREE.Group(); scene.add(room);
  let clockWall = null, clockMin = -1;
  let pickables = [], bounds = null, blockers = [], spin = [], current = null, products = [], storeSpot = null;
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .4, ...o });
  const glow = (c, k = 2) => new THREE.MeshStandardMaterial({ color: 0, emissive: c, emissiveIntensity: k });
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xd9b46a, metalness: 1, roughness: .2, clearcoat: .5 }), plat = new THREE.MeshPhysicalMaterial({ color: 0xdfe3ea, metalness: 1, roughness: .15 });
  const glassWall = new THREE.MeshPhysicalMaterial({ color: 0x9fb4c8, transparent: true, opacity: .32, roughness: 0, metalness: .1, side: THREE.DoubleSide, depthWrite: false });
  const trimMat = t => t.id === "aurum" ? gold : plat;
  const box = (w, h, d, m, x, y, z, pick) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; room.add(o); if (pick) { o.userData.pick = pick; pickables.push(o); } return o; };
  const block = (x, z, hw, hd) => blockers.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd });
  function sprite(text, x, y, z, s = 1, col = "#ffd36b") { const t = tex(512, 96, g => { g.fillStyle = "rgba(10,12,16,.82)"; g.beginPath(); g.roundRect(4, 4, 504, 88, 40); g.fill(); g.fillStyle = col; g.font = "600 40px system-ui"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 50); }); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); sp.scale.set(2.6 * s, .49 * s, 1); sp.position.set(x, y, z); sp.renderOrder = 9; room.add(sp); return sp; }
  function shell(W, D, H, t, dark, kind) {
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshPhysicalMaterial({ map: marble(W, D, dark), roughness: .12, clearcoat: 1, clearcoatRoughness: .06 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; room.add(fl);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), std(dark ? 0x15171c : 0xf3f2ee, { side: THREE.BackSide })); ceil.rotation.x = -Math.PI / 2; ceil.position.y = H; room.add(ceil);
    // curtain wall with the city glowing outside
    const city = tex(1024, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#9fb8d8"); gr.addColorStop(1, "#dfe7f0"); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const bw = 10 + Math.random() * 40, bh = 40 + Math.random() * 180; g.fillStyle = `rgba(60,72,92,${.25 + Math.random() * .4})`; g.fillRect(Math.random() * w, h - bh, bw, bh); } });
    for (const [w, x, z, r] of [[W, 0, -D / 2, 0], [W, 0, D / 2, Math.PI], [D, -W / 2, 0, Math.PI / 2], [D, W / 2, 0, -Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), new THREE.MeshBasicMaterial({ map: city })); m.position.set(x, H / 2, z); m.rotation.y = r; room.add(m); for (let k = -w / 2; k <= w / 2; k += 3) { const mul = box(.08, H, .08, t.id === "aurum" ? gold : plat, 0, H / 2, 0); mul.position.set(r === 0 || r === Math.PI ? k : x, H / 2, r === 0 || r === Math.PI ? z : k); } }
    for (let z = -D / 2 + 3; z < D / 2; z += 4) box(W * .8, .05, .2, glow(t.id === "aurum" ? 0xffe2b0 : kind === "lobby" ? 0xd8d0ff : 0xffffff, 1.6), 0, H - .05, z);
    room.add(new THREE.HemisphereLight(0xffffff, 0x404858, dark ? .7 : .35));
    for (const z of [-D / 4, D / 4]) { const l = new THREE.PointLight(t.id === "aurum" ? 0xffeedd : 0xeee8ff, dark ? 30 : 12, Math.max(W, D), 1.6); l.position.set(0, H - .8, z); room.add(l); }
    bounds = { x: W / 2 - .5, z0: -D / 2 + .5, z1: D / 2 - .5 };
  }
  function core(cw, cd, H, t, f, oz = 0) {
    box(cw, H, cd, std(t.id === "aurum" ? 0x1b1712 : 0x1a1726, { roughness: .3 }), 0, H / 2, oz); block(0, oz, cw / 2 + .2, cd / 2 + .2);
    for (const side of [-1, 1]) for (let k = 0; k < 2; k++) { const z = oz + (k - .5) * cd * .45; box(.08, 2.6, 1.6, t.id === "aurum" ? gold : plat, side * (cw / 2 + .04), 1.3, z, { kind: "elevator" }); const ind = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .4), new THREE.MeshStandardMaterial({ map: label([`${f}`, ""], "#050608", "#ffd36b"), emissive: 0xffffff, emissiveIntensity: .8 })); ind.material.emissiveMap = ind.material.map; ind.position.set(side * (cw / 2 + .05), 3.0, z); ind.rotation.y = side * Math.PI / 2; room.add(ind); }
    sprite("Elevators · choose a floor", 0, 3.6, oz + cd / 2 + .3, .9);
  }
  // ---------- lobbies ----------
  function lobby(t) {
    const { w: W, d: D } = plateOf(t, 1), H = 9;
    shell(W, D, H, t, t.id === "aurum", "lobby");
    const cw = Math.min(10, W * .3), cd = Math.min(10, D * .22);
    if (t.id === "spire") {
      // a holographic world at the centre, world clocks, global business directory, reception and lounges
      const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 3), new THREE.MeshStandardMaterial({ color: 0x0b1620, emissive: 0x5fd4ff, emissiveIntensity: 1.2, wireframe: true })); globe.position.set(0, 4.2, D * .16); room.add(globe); spin.push(globe);
      const core2 = new THREE.Mesh(new THREE.SphereGeometry(2.1, 32, 20), new THREE.MeshPhysicalMaterial({ color: 0x0d2a3a, emissive: 0x1a6f8f, emissiveIntensity: .5, roughness: .2, transparent: true, opacity: .55 })); core2.position.copy(globe.position); room.add(core2);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, .05, 8, 96), glow(0x9ff0ff, 2)); ring.rotation.x = Math.PI / 2.3; ring.position.copy(globe.position); room.add(ring); spin.push(ring);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, .6, 48), std(0xf4f6f8, { roughness: .2 })); ped.position.set(0, .3, D * .16); room.add(ped); block(0, D * .16, 2.8, 2.8);
      globe.userData.pick = { kind: "info", title: "The world, from New York", text: "The Fifth Spire is built for global business: 1,000 offices, a business exchange, an academy and services to set up and trade internationally, all at one address." }; pickables.push(globe);
      clockWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.4), new THREE.MeshStandardMaterial({ map: clocksTex(), emissive: 0xffffff, emissiveIntensity: .9 })); clockWall.material.emissiveMap = clockWall.material.map; clockWall.position.set(0, 6.2, -D / 2 + .15); room.add(clockWall);
      clockWall.userData.pick = { kind: "info", title: "World clocks", text: "Local time in the five business capitals the building is designed to connect: New York, London, Dubai, Singapore and Tokyo." }; pickables.push(clockWall);
      const dirW = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.4), new THREE.MeshStandardMaterial({ map: label(["Directory", "Floors 2–8 learn & meet · 9–48 offices · 49 sky garden · 86 observation"], "#05121a", "#9ff0ff"), emissive: 0xffffff, emissiveIntensity: .7 })); dirW.material.emissiveMap = dirW.material.map; dirW.position.set(-W / 2 + .15, 3, D * .1); dirW.rotation.y = Math.PI / 2; room.add(dirW); dirW.userData.pick = { kind: "elevator" }; pickables.push(dirW);
      box(6, 1.1, 1.1, std(0xf4f6f8, { roughness: .2 }), 0, .55, -D * .05, { kind: "reception" }); box(6.1, .05, 1.2, glow(0x9ff0ff, 1.5), 0, 1.12, -D * .05); block(0, -D * .05, 3.3, .9);
      for (const x of [-W / 3, W / 3]) sofa(x, D * .3, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0x2a3a48);
      box(4, 1.1, 1, std(0x0d1a24, { roughness: .2 }), W * .33, .55, -D * .3, { kind: "owners" }); box(4.1, .05, 1.1, glow(0xffd36b, 1.5), W * .33, 1.12, -D * .3); block(W * .33, -D * .3, 2.3, .8);
      sprite("Owners' & mega-office arrival · private express", W * .33, 2.6, -D * .3 + .6, .9, "#ffd36b"); sprite("Reception · start here", 0, 2.4, -D * .05 + .8, 1, "#9ff0ff");
      for (const x of [-W / 2 + 3, W / 2 - 3]) for (const z of [-D / 3, D / 3]) { const tr = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), std(0x4f8f3c, { flatShading: true })); tr.position.set(x, 2.2, z); room.add(tr); const pot = box(1.4, .8, 1.4, std(0xf4f6f8), x, .4, z); block(x, z, .9, .9); }
    } else if (t.id === "aurum") {
      // monumental diamond sculpture on a gold plinth
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 1, 8), gold); cyl.position.set(0, .5, D * .18); room.add(cyl); block(0, D * .18, 3, 3);
      const gem = new THREE.Mesh(gemGeometry("round", 2.1), new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: .9, roughness: .01, flatShading: true, clearcoat: 1, emissive: 0xfff4dc, emissiveIntensity: .15 })); gem.rotation.x = Math.PI; gem.position.set(0, 4.2, D * .18); room.add(gem); spin.push(gem);
      gem.userData.pick = { kind: "info", title: "Monumental diamond sculpture", text: "A 4-metre faceted diamond form marks the entrance to the exchange. It is an artwork in the virtual building, not a stone." }; pickables.push(gem);
      // digital reception and the market display (demonstration data)
      box(5, 1.1, 1, std(0x0b0d12, { roughness: .2 }), 0, .55, -D * .05, { kind: "reception" }); box(5.1, .05, 1.1, gold, 0, 1.12, -D * .05); block(0, -D * .05, 2.8, .8);
      const mk = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), new THREE.MeshStandardMaterial({ map: marketBoard(), emissive: 0xffffff, emissiveIntensity: .9 })); mk.material.emissiveMap = mk.material.map; mk.position.set(0, 5.5, -D / 2 + .1); room.add(mk); mk.userData.pick = { kind: "market" }; pickables.push(mk);
      // waiting lounge and private-client entrance
      for (const x of [-W / 3, W / 3]) { sofa(x, D * .28, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0x2b2219); }
      box(.1, 3, 2.2, gold, -W / 2 + .1, 1.5, -D / 3, { kind: "private" }); sprite("Private-client entrance", -W / 2 + 1.6, 3.4, -D / 3, .8);
    } else {
      // spectrum light, suspended gems, interactive gemstone wall, exhibition and concierge
      const cols = [0xff3b5c, 0xff9b2e, 0xffe14a, 0x3be07a, 0x2ec8ff, 0x5a6bff, 0xb04aff];
      cols.forEach((c, k) => box(W * .9, .06, .14, glow(c, 2.2), 0, H - .3 - k * .02, -D / 2 + 2 + k * (D - 4) / 6));
      for (let k = 0; k < 42; k++) { const c = cols[k % cols.length], g = new THREE.Mesh(gemGeometry(["round", "oval", "pear", "emerald", "cushion"][k % 5], .35, true), new THREE.MeshPhysicalMaterial({ color: c, metalness: .5, roughness: .02, emissive: c, emissiveIntensity: .4, flatShading: true })); const a = k * 2.399, r = 1 + Math.sqrt(k) * .55; g.position.set(Math.cos(a) * r, 4 + (k % 7) * .55, D * .15 + Math.sin(a) * r); room.add(g); spin.push(g); const cbl = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, H - g.position.y, 4), plat); cbl.position.set(g.position.x, (H + g.position.y) / 2, g.position.z); room.add(cbl); }
      const wall = new THREE.Group(); room.add(wall);
      const names = ["Ruby", "Emerald", "Sapphire", "Yellow sapphire", "Amethyst", "Diamond", "Tourmaline", "Aquamarine"], wc = [0xd81b3c, 0x10a36a, 0x1f4fe0, 0xf2b51c, 0x8e3fe0, 0xffffff, 0xff5fa2, 0x7fd8f0];
      for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const c = wc[i], g = new THREE.Mesh(gemGeometry(["oval", "emerald", "cushion", "pear", "round", "round", "radiant", "emerald"][i], .3, true), new THREE.MeshPhysicalMaterial({ color: c, metalness: .5, roughness: .02, emissive: c, emissiveIntensity: .35, flatShading: true })); g.rotation.x = Math.PI / 2; g.position.set(-W * .35 + i * (W * .7 / 7), 1.6 + j * .8, -D / 2 + .3); room.add(g); g.userData.pick = { kind: "gem", title: names[i], text: `${names[i]} — part of the interactive gemstone wall. Demonstration display; no stones are offered for sale here.` }; pickables.push(g); }
      sprite("Interactive gemstone wall · touch a stone", 0, 5, -D / 2 + .6, 1.1, "#c9b8ff");
      for (const x of [-W / 3, W / 3]) for (const z of [D * .3]) { box(.9, 1.1, .9, std(0xf4f2ee), x, .55, z); const g = new THREE.Mesh(gemGeometry("cushion", .3, true), new THREE.MeshPhysicalMaterial({ color: x < 0 ? 0x1f4fe0 : 0x10a36a, metalness: .5, roughness: .02, emissive: x < 0 ? 0x1f4fe0 : 0x10a36a, emissiveIntensity: .4, flatShading: true })); g.position.set(x, 1.45, z); room.add(g); spin.push(g); block(x, z, .6, .6); }
      box(2.6, 1.1, .8, std(0x1a1726), W * .3, .55, -D * .05, { kind: "concierge" }); sprite("Digital concierge", W * .3, 2.2, -D * .05, .8, "#c9b8ff"); block(W * .3, -D * .05, 1.5, .6);
      sofa(-W / 3, -D * .05, Math.PI / 2, 0x2a1838);
    }
    core(cw, cd, H, t, 1, -D * .3); // elevator bank behind the reception
    for (const k of [-1, 1]) { const sp = new THREE.SpotLight(t.id === "aurum" ? 0xfff0d0 : 0xe6e0ff, 60, 14, .45, .4, 1.2); sp.position.set(k * 4, H - .3, D * .18 + 3); sp.target.position.set(0, 3.5, D * .18); room.add(sp, sp.target); }
    sprite(`${t.name} · ${t.address}`, 0, 7.4, D / 2 - 1, 1.6, t.id === "aurum" ? "#e3c27a" : "#c9b8ff");
    const sx = W * .3, sz = D / 2 - 3; return { start: new THREE.Vector3(sx, 0, sz), heading: Math.atan2(sx, sz - D * .18), W, D, H };
  }
  function sofa(x, z, rot, col) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; room.add(g); const m = std(col, { roughness: .9 }); const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, .42, .9), m); b.position.y = .21; g.add(b); const bk = new THREE.Mesh(new THREE.BoxGeometry(2.4, .5, .2), m); bk.position.set(0, .65, -.35); g.add(bk); block(x, z, 1.3, 1.3); }
  function marketBoard() { return tex(1024, 384, (g, w, h) => { g.fillStyle = "#05060a"; g.fillRect(0, 0, w, h); g.fillStyle = "#e3c27a"; g.font = "600 40px system-ui"; g.fillText("GLOBAL DIAMOND MARKET", 30, 56); g.fillStyle = "#ff8a6a"; g.font = "600 24px system-ui"; g.fillText("DEMONSTRATION DATA · NOT LIVE PRICES", 30, 92); g.font = "500 28px ui-monospace, monospace"; const rows = [["Round 1.0 ct D–F VS (lab)", "index 100.0"], ["Round 1.0 ct G–H VS (natural)", "index 100.0"], ["Oval 1.5 ct (lab)", "index 100.0"], ["Emerald 2.0 ct (natural)", "index 100.0"]]; rows.forEach(([a, b], i) => { g.fillStyle = "#f4efe4"; g.fillText(a, 30, 150 + i * 52); g.fillStyle = "#9fd8b2"; g.fillText(b, 720, 150 + i * 52); }); g.fillStyle = "#8a8578"; g.font = "500 22px system-ui"; g.fillText("A live feed connects here when a licensed data provider is chosen.", 30, 360); }); }

  // ---------- floors ----------
  function floor(t, f) {
    const dir = directory(t)[f - 1], { w: W, d: D } = plateOf(t, f), H = t.floorHeight - .25, { units, core: C } = unitsOf(t, f);
    const dark = !dir.store && (["vault", "trading", "suites"].includes(dir.kind) || t.id === "aurum" && f % 2 === 0);
    shell(W, D, H, t, dark, dir.kind);
    core(C.w, C.d, H, t, f);
    const accent = t.id === "spire" ? [0x5fd4ff, 0x9ff0ff, 0x7cf0c0, 0xbfa0ff][f % 4] : t.id === "aurum" ? [0xd9b46a, 0xdfe3ea, 0xc8a46a][f % 3] : [0x9d8cff, 0x5ad1ff, 0xff7ab8, 0x7cf0c0][f % 4];
    for (const u of units) {
      const cx = (u.x0 + u.x1) / 2, cz = (u.z0 + u.z1) / 2, w = u.x1 - u.x0, d = u.z1 - u.z0;
      // glass partitions with an opening toward the corridor
      const doorX = u.side < 0 ? u.x1 : u.x0;
      box(.06, H, d, glassWall, doorX, H / 2, cz - d * .3 + .0).scale.z = .4; box(.06, H, d * .4, glassWall, doorX, H / 2, cz + d * .3);
      box(w, H, .06, glassWall, cx, H / 2, u.z0); box(w, H, .06, glassWall, cx, H / 2, u.z1);
      const frame = t.id === "aurum" ? gold : plat;
      box(.12, .12, d, frame, doorX, H - .06, cz); box(.12, .08, d, frame, doorX, .04, cz); box(w, .12, .12, frame, cx, H - .06, u.z0); box(w, .12, .12, frame, cx, H - .06, u.z1);
      for (const zz of [u.z0, u.z1]) box(.1, H, .1, frame, doorX, H / 2, zz);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(w - .1, d - .1), new THREE.MeshStandardMaterial({ color: dark ? 0x22242b : (t.id === "aurum" ? 0x9c8a66 : 0x8e8fb0), roughness: .3 })); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, .01, cz); room.add(fl); fl.userData.pick = { kind: "unit", unit: u, floor: f }; pickables.push(fl);
      box(w * .9, .05, .1, glow(accent, 1.4), cx, H - .2, cz);
      const store = dir.store && u === units[0] ? STORE_INFO[dir.store] : null;
      sprite(store ? store.name : u.name ? (u.sqft && /^Office/.test(u.name) ? `${u.id} · ${u.sqft} sq ft` : u.name) : `${u.id} · ${u.m2} m²`, cx, H - .5, cz, store ? 1.1 : u.name ? .62 : .8, store ? "#ffd36b" : u.name ? "#bff4ff" : "#cfd6de");
      furnish(dir.kind, cx, cz, w, d, u, store, dir.store, t, accent, H);
    }
    sprite(`Floor ${f} · ${dir.use}`, 0, H - .7, -C.d / 2 - .4, 1, t.id === "aurum" ? "#e3c27a" : "#c9b8ff");
    return storeSpot ? { start: new THREE.Vector3(storeSpot.x, 0, storeSpot.z), heading: storeSpot.heading, W, D, H, units } : t.id === "spire" && dir.kind !== "office" ? { start: new THREE.Vector3(-C.w / 2 - 1.2, 0, 0), heading: Math.PI / 2, W, D, H, units } : { start: new THREE.Vector3(0, 0, C.d / 2 + 1.2), heading: Math.PI, W, D, H, units };
  }
  function furnish(kind, cx, cz, w, d, u, store, storeId, t, accent, H = 3.6) {
    const m = std(0x0b0d12, { roughness: .25 });
    if (store) {
      // A real showroom: glass display counters holding the store's own catalogue (diamonds, jewellery and watches),
      // shown about four times life size so they read from across the room. Click any piece to inspect it.
      const fas = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(Math.max(w, d) * .8, 6), 1), new THREE.MeshStandardMaterial({ map: label([store.name, "Demonstration showroom"], store.bg, store.fg), emissive: 0xffffff, emissiveIntensity: .5 })); fas.material.emissiveMap = fas.material.map; fas.position.set(u.side < 0 ? u.x0 + .05 : u.x1 - .05, 2.4, cz); fas.rotation.y = u.side < 0 ? Math.PI / 2 : -Math.PI / 2; room.add(fas);
      const backX = u.side < 0 ? u.x0 + .12 : u.x1 - .12;
      box(.1, H - .3, d - .4, std(new THREE.Color(store.bg).getHex(), { roughness: .5 }), backX, (H - .3) / 2, cz);
      for (let k = -1; k <= 1; k += 2) box(.04, H - .8, .06, trimMat(t), backX + (u.side < 0 ? .07 : -.07), (H - .3) / 2, cz + k * (d / 2 - .6));
      const rug = new THREE.Mesh(new THREE.PlaneGeometry(w - .8, d - .8), std(t.id === "aurum" ? 0x3b3226 : 0x2b2540, { roughness: .95 })); rug.rotation.x = -Math.PI / 2; rug.position.set(cx, .015, cz); room.add(rug);
      const cat = catalogFor(storeId).slice(0, 12), alongX = w >= d, L = (alongX ? w : d) * .8, n = 3, seg = L / n;
      const base = std(new THREE.Color(store.bg).getHex(), { roughness: .25, metalness: .2 }), trim = t.id === "aurum" ? gold : plat;
      for (let k = 0; k < n; k++) {
        const off = -L / 2 + seg * (k + .5), x = alongX ? cx + off : cx, z = alongX ? cz : cz + off, cl = seg * .82, cw = .8;
        box(alongX ? cl : cw, .95, alongX ? cw : cl, base, x, .475, z); box(alongX ? cl + .04 : cw + .04, .04, alongX ? cw + .04 : cl + .04, trim, x, .97, z);
        box(alongX ? cl : cw, .32, alongX ? cw : cl, glassWall, x, 1.15, z);
        const strip = box(alongX ? cl : .02, .02, alongX ? .02 : cl, glow(0xfff1d6, 2), x, 1.3, z); strip.position[alongX ? "z" : "x"] += 0;
        block(x, z, (alongX ? cl : cw) / 2 + .25, (alongX ? cw : cl) / 2 + .25);
        const sp = new THREE.SpotLight(0xfff2dc, 14, 6, .55, .5, 1.2); sp.position.set(x, H - .2, z); sp.target.position.set(x, 1, z); room.add(sp, sp.target);
        for (let j = 0; j < 4; j++) {
          const p = cat[k * 4 + j]; if (!p) continue;
          const o = { ...p, size: 6 }, obj = p.type === "watch" ? buildWatch(o, { low: true }) : p.type === "pendant" ? buildPendant(o, { low: true }) : p.type === "earrings" ? buildEarrings(o, { low: true }) : buildRing(o, { low: true });
          const holder = new THREE.Group(); holder.add(obj); obj.scale.setScalar(.004); if (p.type === "watch") obj.rotation.x = -.5; if (p.type === "pendant") obj.scale.setScalar(.0022);
          const q = -cl / 2 + cl * (j + .5) / 4; holder.position.set(alongX ? x + q : x, 1.06, alongX ? z : z + q); room.add(holder); spin.push(holder);
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(.09, .1, .03, 24), std(0xf3efe6, { roughness: .6 })); pad.position.set(holder.position.x, 1.0, holder.position.z); room.add(pad);
          const hit = new THREE.Mesh(new THREE.BoxGeometry(.22, .3, .22), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(holder.position.x, 1.12, holder.position.z); room.add(hit);
          hit.userData.pick = { kind: "product", store: storeId, id: p.id, pos: holder.position.clone() }; pickables.push(hit);
          products.push({ id: p.id, pos: holder.position.clone() });
        }
      }
      sprite("Click any piece to see it up close", cx, 2.1, cz, .8, "#ffd36b");
      storeSpot = { x: u.side < 0 ? u.x1 + 1.2 : u.x0 - 1.2, z: cz, heading: u.side < 0 ? Math.PI / 2 : -Math.PI / 2 };
      return;
    }
    const wood = std(0xb08a5e, { roughness: .5 }), whiteM = std(0xf4f6f8, { roughness: .3 }), seat = std(0x2a3a48, { roughness: .8 }), screenM = glow(0x5fd4ff, 1.1), alongX = w >= d;
    const desk = (x, z, rot = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; room.add(g); const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, .05, .8), wood); top.position.y = .74; g.add(top); for (const sx of [-.75, .75]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.05, .72, .7), whiteM); l.position.set(sx, .36, 0); g.add(l); } const sc = new THREE.Mesh(new THREE.BoxGeometry(.7, .42, .03), screenM); sc.position.set(0, 1.0, -.28); g.add(sc); const ch = new THREE.Mesh(new THREE.BoxGeometry(.5, .5, .5), seat); ch.position.set(0, .25, .55); g.add(ch); const bk = new THREE.Mesh(new THREE.BoxGeometry(.5, .55, .08), seat); bk.position.set(0, .75, .8); g.add(bk); };
    if (kind === "office") { // a 600 sq ft private office: desk, meeting table for four, storage and a plant
      const ins = u.wm > u.dm; desk(cx + (ins ? -w * .22 : 0), cz + (ins ? 0 : -d * .22), ins ? -Math.PI / 2 * (u.z0 < 0 ? -1 : 1) * 0 : 0);
      const tb = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .05, 24), whiteM); tb.position.set(cx + (ins ? w * .2 : 0), .74, cz + (ins ? 0 : d * .2)); room.add(tb); const st = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .72, 8), whiteM); st.position.set(tb.position.x, .36, tb.position.z); room.add(st);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, c = new THREE.Mesh(new THREE.BoxGeometry(.42, .45, .42), seat); c.position.set(tb.position.x + Math.cos(a) * .95, .22, tb.position.z + Math.sin(a) * .95); room.add(c); }
      const pl = new THREE.Mesh(new THREE.IcosahedronGeometry(.35, 1), std(0x4f8f3c, { flatShading: true })); pl.position.set(u.x0 + .5, .9, u.z0 + .5); room.add(pl);
      block(cx, cz, w * .38, d * .38); return; }
    if (kind === "exchange" || kind === "cowork") { for (let i = 0; i < 4; i++) { const x = cx + (alongX ? (i - 1.5) * w * .2 : 0), z = cz + (alongX ? 0 : (i - 1.5) * d * .2); const tb = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, .05, 20), whiteM); tb.position.set(x, 1.05, z); room.add(tb); const st = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.05, 8), whiteM); st.position.set(x, .52, z); room.add(st); }
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(Math.max(w, d) * .7, 8), 2.2), new THREE.MeshStandardMaterial({ map: label([kind === "exchange" ? "Global Business Exchange" : "Coworking", kind === "exchange" ? "Meet buyers, partners and investors from every market" : "Members' hot desks and team tables"], "#05121a", "#9ff0ff"), emissive: 0xffffff, emissiveIntensity: .7 })); wall.material.emissiveMap = wall.material.map; wall.position.set(u.side < 0 ? u.x0 + .08 : u.x1 - .08, 1.9, cz); wall.rotation.y = u.side < 0 ? Math.PI / 2 : -Math.PI / 2; room.add(wall); return; }
    if (kind === "academy") { const rows = 4, cols = 5; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = cx + (alongX ? (c - 2) * w * .14 : (r - 1.5) * w * .18), z = cz + (alongX ? (r - 1.5) * d * .18 : (c - 2) * d * .14); const sch = box(.5, .45, .5, seat, x, .22, z); } const scr = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w, d) * .8, 1.8), screenM); scr.position.set(u.side < 0 ? u.x0 + .08 : u.x1 - .08, 1.8, cz); scr.rotation.y = u.side < 0 ? Math.PI / 2 : -Math.PI / 2; room.add(scr); return; }
    if (kind === "food" || kind === "club" || kind === "garden" || kind === "observation") { for (let i = 0; i < 6; i++) { const x = cx + ((i % 3) - 1) * w * .25, z = cz + (i < 3 ? -1 : 1) * d * .2; const tb = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .05, 20), kind === "club" ? wood : whiteM); tb.position.set(x, .74, z); room.add(tb); for (const sx of [-.7, .7]) box(.4, .45, .4, seat, x + sx, .22, z); }
      if (kind === "garden") for (let i = 0; i < 4; i++) { const tr = new THREE.Mesh(new THREE.IcosahedronGeometry(.9, 1), std(0x4f8f3c, { flatShading: true })); tr.position.set(u.x0 + 1 + i * (w - 2) / 3, 1.8, u.z0 + 1); room.add(tr); } return; }
    if (kind === "wellness") { for (let i = 0; i < 5; i++) { box(.7, 1.1, 1.8, std(0x22262c), cx + (i - 2) * w * .16, .55, cz); } return; }
    if (kind === "services") { box(w * .6, 1.05, .8, whiteM, cx, .52, cz); box(w * .6, .04, .85, glow(0x9ff0ff, 1.2), cx, 1.06, cz); for (let i = 0; i < 3; i++) box(.45, .45, .45, seat, cx + (i - 1) * w * .18, .22, cz + 1.1); block(cx, cz, w * .32, .6); return; }
    if (kind === "meeting") { box(Math.max(w, d) * .5 * (alongX ? 1 : 0) + (alongX ? 0 : 1.4), .05, alongX ? 1.4 : Math.max(w, d) * .5, wood, cx, .74, cz); for (let i = 0; i < 8; i++) { const k = (i % 4 - 1.5) * .9; box(.45, .45, .45, seat, cx + (alongX ? k : (i < 4 ? -1 : 1)), .22, cz + (alongX ? (i < 4 ? -1 : 1) : k)); } return; }
    if (kind === "media" || kind === "labs") { for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.8, 6), whiteM); l.position.set(cx + (i - 1) * 1.6, .9, cz - 1); room.add(l); const head = new THREE.Mesh(new THREE.BoxGeometry(.5, .35, .3), glow(0xffffff, 2)); head.position.set(l.position.x, 1.85, cz - 1); room.add(head); } desk(cx, cz + .6); return; }
    if (kind === "hotel") { box(2, .5, 2.2, whiteM, cx, .25, cz); box(2, .3, .3, seat, cx, .6, cz - 1); return; }
    if (kind === "spire") return;
    if (kind === "trading") { for (let i = 0; i < 4; i++) { const x = cx - w * .3 + i * w * .2; box(1.6, .75, .8, m, x, .375, cz, null); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.9, .5), glow(accent, 1)); sc.position.set(x, 1.1, cz - .3); room.add(sc); block(x, cz, .9, .5); } return; }
    if (kind === "vault") { const door = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, .5, 40), plat); door.rotation.z = Math.PI / 2; door.position.set(u.side < 0 ? u.x0 + .3 : u.x1 - .3, 1.5, cz); room.add(door); for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1.2, 8), gold); s.position.copy(door.position); s.position.x += u.side < 0 ? .3 : -.3; s.rotation.x = k * Math.PI / 3; room.add(s); } return; }
    if (kind === "exhibition") { for (let i = 0; i < 3; i++) { const x = cx - w * .25 + i * w * .25; box(.8, 1.1, .8, std(0xf4f2ee), x, .55, cz); const g = new THREE.Mesh(gemGeometry(["round", "emerald", "pear"][i], .25, true), new THREE.MeshPhysicalMaterial({ color: accent, metalness: .6, roughness: .02, flatShading: true, emissive: accent, emissiveIntensity: .3 })); g.position.set(x, 1.4, cz); room.add(g); spin.push(g); block(x, cz, .5, .5); } return; }
    if (kind === "conference") { box(w * .6, .75, 1.6, std(0x2b2219, { roughness: .3 }), cx, .375, cz); block(cx, cz, w * .3 + .4, 1.2); return; }
    if (kind === "suites") { box(1.8, .75, .9, std(0x2b2219), cx - w * .2, .375, cz); sofa(cx + w * .2, cz, u.side < 0 ? Math.PI / 2 : -Math.PI / 2, 0x3b3a44); block(cx - w * .2, cz, 1, .6); return; }
    if (kind === "studio") { for (let i = 0; i < 2; i++) { box(2, .9, .8, std(0xc69c6d), cx - w * .2 + i * w * .4, .45, cz); block(cx - w * .2 + i * w * .4, cz, 1.1, .5); } return; }
    // retail: display counters with small pieces
    for (let i = 0; i < 2; i++) { const x = cx - w * .2 + i * w * .4; box(1.6, 1, .7, std(0xf7f7f5, { roughness: .2 }), x, .5, cz); box(1.65, .03, .75, glassWall, x, 1.02, cz); box(1.5, .02, .02, glow(accent, 1.6), x, 1, cz + .36); block(x, cz, .9, .5); }
  }

  function build(t, f) {
    pickables = []; blockers = []; spin = []; products = []; storeSpot = null; clockWall = null;
    scene.remove(room); room.traverse(o => { if (o.geometry) o.geometry.dispose(); }); room = new THREE.Group(); scene.add(room);
    scene.background.set(t.id === "aurum" ? 0x0b0d12 : 0x0d0b16);
    const r = f === 1 ? lobby(t) : floor(t, f); current = { t, f, ...r }; return r;
  }
  return {
    scene, build,
    get pickables() { return pickables; }, get current() { return current; }, get products() { return products; },
    walkable(x, z) { if (!bounds || Math.abs(x) > bounds.x || z < bounds.z0 || z > bounds.z1) return false; for (const b of blockers) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return false; return true; },
    update(time) { for (const s of spin) s.rotation.y = time * .4; const m = new Date().getMinutes(); if (clockWall && m !== clockMin) { clockMin = m; clockWall.material.map.dispose(); clockWall.material.map = clockWall.material.emissiveMap = clocksTex(); clockWall.material.needsUpdate = true; } },
  };
}
