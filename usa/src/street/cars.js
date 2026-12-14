// Detailed procedural vehicles: yellow cabs, sedans, SUVs, vans and city buses.
// Each type is drawn with a handful of instanced meshes (paint, glass, trim, lights, wheels),
// so a full avenue of traffic costs a few dozen draw calls.
import * as THREE from "../../vendor/three/three.module.min.js";
import { mergeGeometries } from "../../vendor/three/BufferGeometryUtils.js";

// Side profile (x = along the car, front at +x; y = up) extruded across the car's width with rounded edges.
function profileBody(pts, width, bevel = .08) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 6 });
  g.translate(0, 0, -(width - bevel * 2) / 2); g.computeVertexNormals(); return g;
}
const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
function clean(g) { g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(a)) g.deleteAttribute(a); if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }
const merge = gs => mergeGeometries(gs.map(clean));

// Types: L length, W width, body profile, greenhouse (glass) profile, roof, wheel radius, axle positions.
const TYPES = {
  taxi: { L: 5.0, W: 1.86, wheel: .34, axles: [1.45, -1.45], body: [[-2.5, .32], [2.5, .32], [2.5, .72], [2.25, .92], [1.15, 1.0], [-1.6, 1.0], [-2.45, .95], [-2.5, .72]], glass: [[1.15, 1.0], [.45, 1.42], [-1.05, 1.42], [-1.6, 1.0]], roofY: 1.42, sign: true },
  sedan: { L: 4.9, W: 1.85, wheel: .33, axles: [1.42, -1.42], body: [[-2.45, .3], [2.45, .3], [2.45, .7], [2.2, .9], [1.1, .98], [-1.55, .98], [-2.4, .94], [-2.45, .7]], glass: [[1.1, .98], [.4, 1.4], [-1.0, 1.4], [-1.55, .98]], roofY: 1.4 },
  suv: { L: 5.1, W: 1.98, wheel: .4, axles: [1.55, -1.55], body: [[-2.55, .38], [2.55, .38], [2.55, .95], [2.3, 1.14], [1.35, 1.22], [-2.45, 1.22], [-2.55, 1.1]], glass: [[1.35, 1.22], [.75, 1.78], [-2.35, 1.78], [-2.45, 1.22]], roofY: 1.78 },
  van: { L: 5.9, W: 2.0, wheel: .38, axles: [1.95, -1.85], body: [[-2.95, .36], [2.95, .36], [2.95, 1.05], [2.4, 1.35], [1.7, 2.35], [-2.95, 2.4]], glass: [[2.42, 1.35], [1.75, 2.15], [1.2, 2.15], [1.2, 1.35]], roofY: 2.4, sideGlass: false },
  bus: { L: 12.2, W: 2.55, wheel: .5, axles: [4.0, -3.2], body: [[-6.1, .35], [6.1, .35], [6.1, 3.15], [-6.1, 3.15]], glass: null, roofY: 3.15, bus: true },
};

function buildType(t) {
  const paint = [profileBody(t.body, t.W)];
  const glass = [], trim = [], head = [], tail = [];
  if (t.glass) { const g = profileBody(t.glass, t.W - .12, .05); glass.push(g); paint.push(box(Math.abs(t.glass[1][0] - t.glass[2][0]) + .1, .06, t.W - .14, (t.glass[1][0] + t.glass[2][0]) / 2, t.roofY + .02, 0)); }
  if (t.bus) {
    glass.push(box(10.6, 1.05, t.W + .02, -.5, 2.05, 0), box(.06, 1.7, t.W - .2, 6.08, 2.05, 0));
    paint.push(box(12.0, .12, t.W - .2, 0, 3.22, 0));
    trim.push(box(12.24, .38, t.W + .03, 0, .5, 0));
  }
  if (t.sign) head.push(box(.32, .3, .9, -.2, t.roofY + .2, 0));
  const fx = t.L / 2, by = t.bus ? .8 : .66;
  trim.push(box(.12, .22, t.W * .62, fx + .02, by - .2, 0), box(.1, .2, t.W - .1, -fx - .02, by - .26, 0)); // grille and rear bumper
  for (const s of [-1, 1]) {
    head.push(box(.08, .14, .38, fx + .01, by, s * (t.W / 2 - .3)));
    tail.push(box(.08, .16, .34, -fx - .01, by + .06, s * (t.W / 2 - .28)));
    trim.push(box(.22, .12, .06, (t.glass ? t.glass[0][0] - .15 : fx - 1), (t.bus ? 2.6 : t.body[4]?.[1] ?? 1) + .02, s * (t.W / 2 + .06))); // mirrors
  }
  // wheel: tyre + rim, built at the origin, spun around z
  const tyre = new THREE.CylinderGeometry(t.wheel, t.wheel, .26, 22); tyre.rotateX(Math.PI / 2);
  const rim = new THREE.CylinderGeometry(t.wheel * .62, t.wheel * .62, .28, 10); rim.rotateX(Math.PI / 2);
  const col = (g, c) => { g = clean(g); g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => c).flat(), 3)); return g; };
  const wheel = mergeGeometries([col(tyre, [.05, .05, .055]), col(rim, [.75, .76, .78])]);
  return { paint: merge(paint), glass: merge(glass.length ? glass : [box(.01, .01, .01, 0, 0, 0)]), trim: merge(trim), head: merge(head), tail: merge(tail), wheel };
}

const PAINT = {
  taxi: [0xf2b705, 0xf0b400, 0xf5bd12],
  sedan: [0x121417, 0xe9e9e6, 0x2c3e5c, 0x6c7076, 0x7b1d22, 0xb8bcc2, 0x1d3b2f],
  suv: [0x0d0f12, 0x101215, 0x2a2d31, 0xdcdcd8, 0x3a3f46],
  van: [0xf4f4f2, 0xe6e6e3, 0x2f4a6d],
  bus: [0x1e4fa3],
};

export function createTraffic(scene, { count = 70, lanes, zMin, zMax, low = false } = {}) {
  const mats = {
    paint: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: .55, roughness: .32, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.2 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0b1118, metalness: .2, roughness: .04, envMapIntensity: 1.6 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x141518, roughness: .5, metalness: .4 }),
    head: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d6, emissiveIntensity: .4 }),
    tail: new THREE.MeshStandardMaterial({ color: 0x3a0606, emissive: 0xff1a12, emissiveIntensity: .5 }),
    wheel: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .5 }),
    sign: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2c4, emissiveIntensity: .5 }),
  };
  const mix = low ? { taxi: .42, sedan: .3, suv: .18, van: .06, bus: .04 } : { taxi: .4, sedan: .28, suv: .2, van: .07, bus: .05 };
  const cars = [];
  const rnd = (() => { let s = 99; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let i = 0; i < count; i++) {
    let r = rnd(), type = "sedan"; for (const [k, p] of Object.entries(mix)) { if (r < p) { type = k; break; } r -= p; }
    const lane = type === "bus" ? lanes[lanes.length - 1] : lanes[Math.floor(rnd() * lanes.length)];
    cars.push({ type, lane, z: zMin + rnd() * (zMax - zMin), v: 0, vmax: type === "bus" ? 7 : 9 + rnd() * 4, spin: 0, paint: PAINT[type][Math.floor(rnd() * PAINT[type].length)] });
  }
  const groups = {};
  for (const [type, t] of Object.entries(TYPES)) {
    const list = cars.filter(c => c.type === type); if (!list.length) continue;
    const g = buildType(t), n = list.length;
    const im = (geo, mat, k = n) => { const m = new THREE.InstancedMesh(geo, mat, k); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; };
    const G = { t, list, paint: im(g.paint, mats.paint), glass: im(g.glass, mats.glass), trim: im(g.trim, mats.trim), head: im(g.head, mats.head), tail: im(g.tail, mats.tail), wheel: im(g.wheel, mats.wheel, n * 4) };
    G.head.castShadow = G.tail.castShadow = false;
    list.forEach((c, i) => { G.paint.setColorAt(i, new THREE.Color(c.paint)); c.i = i; c.G = G; c.len = t.L; });
    groups[type] = G;
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), yAxis = new THREE.Vector3(0, 1, 0), zAxis = new THREE.Vector3(0, 0, 1);
  q.setFromAxisAngle(yAxis, -Math.PI / 2); // models face +x; traffic heads south (+z)
  function place(c) {
    const G = c.G, t = G.t;
    pos.set(c.lane, 0, c.z); m4.compose(pos, q, one);
    for (const k of ["paint", "glass", "trim", "head", "tail"]) G[k].setMatrixAt(c.i, m4);
    for (let w = 0; w < 4; w++) {
      const ax = t.axles[w >> 1], side = w & 1 ? 1 : -1;
      pos.set(c.lane + side * (t.W / 2 - .12), t.wheel, c.z + ax); // axle offset along +z after the turn
      q2.setFromAxisAngle(yAxis, -Math.PI / 2).multiply(new THREE.Quaternion().setFromAxisAngle(zAxis, -c.spin));
      m4.compose(pos, q2, one); G.wheel.setMatrixAt(c.i * 4 + w, m4);
    }
  }
  cars.forEach(place);
  return {
    cars, mats,
    setNight(k) { mats.head.emissiveIntensity = .4 + k * 3.2; mats.tail.emissiveIntensity = .5 + k * 2.2; },
    update(dt, { greenAt, stopLineFor, zMinWrap, zMaxWrap }) {
      const byLane = new Map(); for (const c of cars) (byLane.get(c.lane) || byLane.set(c.lane, []).get(c.lane)).push(c);
      for (const list of byLane.values()) {
        list.sort((a, b) => b.z - a.z);
        list.forEach((c, k) => {
          let target = c.vmax;
          if (k > 0) { const ahead = list[k - 1], gap = ahead.z - ahead.len / 2 - (c.z + c.len / 2); if (gap < 16) target = Math.min(target, Math.max(0, (gap - 2.2) * 1.1)); }
          const s = stopLineFor(c.z + c.len / 2);
          if (s && !greenAt(s.n) && s.dist > 0 && s.dist < 30) target = Math.min(target, Math.max(0, (s.dist - 1) * .55));
          c.v += Math.max(-8, Math.min(2.6, target - c.v)) * dt * 1.5; c.z += c.v * dt; c.spin += c.v * dt / c.G.t.wheel;
          if (c.z > zMaxWrap) { c.z = zMinWrap + Math.random() * 40; c.v = c.vmax * .6; }
          place(c);
        });
      }
      for (const G of Object.values(groups)) for (const k of ["paint", "glass", "trim", "head", "tail", "wheel"]) G[k].instanceMatrix.needsUpdate = true;
    },
  };
}
