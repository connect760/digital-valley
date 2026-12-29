import { roster, fellowship } from './fellowship.js';
import * as T from './three/three.module.js';

export const config = {
  title: 'Planet America: Frontier Tech Expo',
  theme: {
    steel: 0x142638,
    titanium: 0xc7d6e1,
    plaster: 0xe2dacf,
    glass: 0x214864,
    coast: 0x59e8ff,
    desert: 0xffa35a,
  },
  lighting: { outdoor: 2.25, indoor: 1.05, environment: 0.65, spots: 26 },
  booth: { spacing: 3.5, depth: -1.5, base: 1.09, scale: 0.86 },
  wings: ['AI & Compute', 'Aerospace & Orbital', 'Clean Energy', 'Robotics', 'Spatial Media', 'Bio-Tech'],
  styles: ['Carbon', 'Polar white', 'Pacific blue', 'Sandstone'],
  accents: ['#55dcff', '#eafaff', '#3486ff', '#ff995a'],
  // Each row identifies the three devices on display in a wing.
  exhibits: [
    [0, 1, 2],
    [3, 2, 4],
    [1, 4, 0],
    [2, 3, 0],
    [4, 0, 3],
    [5, 4, 1],
  ],
  devices: [
    ['Compute node', 'N01', 'Stacked accelerator • liquid cooling'],
    ['Battery core', 'E02', 'Solid-state • modular cell stack'],
    ['Autonomous rover', 'R03', 'Six-wheel drive • lidar mast'],
    ['Survey drone', 'A04', 'Quadrotor • optical payload'],
    ['Spatial visor', 'X05', 'Stereo optics • head tracking'],
    ['Optical scanner', 'B06', 'Imaging module • spectral sensor'],
  ],
};
const { sin, cos, PI } = Math,
  tau = PI * 2;
const V = (...v) => new T.Vector3(...v);
function group(p, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
}
const unlit = (color) => new T.MeshBasicMaterial({ color });
const surface = (color, metalness = 0.22, roughness = 0.45) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
function beam(p, a, b, r, m) {
  const d = b.clone().sub(a),
    obj = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 6), m);
  obj.position.lerpVectors(a, b, 0.5);
  obj.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  p.add(obj);
  return obj;
}
// Batch repeated fixed parts, while leaving interactive roots and labels addressable.
function batch(root) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    sets = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.material.transparent || o.userData.activate) return;
    const key = o.geometry.id + '-' + o.material.id;
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(o);
  });
  for (const items of sets.values()) {
    if (items.length < 4) continue;
    const m = new T.InstancedMesh(items[0].geometry, items[0].material, items.length);
    items.forEach((item, i) => {
      m.setMatrixAt(i, inv.clone().multiply(item.matrixWorld));
      item.removeFromParent();
    });
    root.add(m);
  }
}

export function create(ctx) {
  const {
    scene,
    sun,
    atrium,
    shop,
    wing,
    office,
    put,
    box,
    cyl,
    ring,
    paint,
    shadow,
    link,
    aisle,
    home,
    inspect,
    leave,
    openUnit,
    footprint,
    units,
    bays,
    pieces,
    booths,
    wingLabels,
    refresh,
  } = ctx;
  const { theme: t, lighting, booth, wings, devices, exhibits } = config;
  const steel = surface(t.steel, 0.65, 0.32),
    carbon = surface(0x101c27, 0.36, 0.44),
    white = surface(t.plaster, 0.07, 0.67);
  const silver = surface(t.titanium, 0.76, 0.28),
    glass = surface(t.glass, 0.45, 0.14);
  const ice = unlit(t.coast),
    amber = unlit(t.desert),
    light = unlit(0xe5faff);
  const canopy = new T.MeshPhysicalMaterial({
    color: 0x75b3cc,
    opacity: 0.27,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    roughness: 0.11,
  });
  const hemi = scene.children.find((o) => o.isHemisphereLight);
  hemi.color.set(0xe4f5ff);
  hemi.groundColor.set(0x8094ae);
  hemi.intensity = 1.2;
  sun.color.set(0xfff3df);
  let seed = 1776;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const env = paint(
    512,
    256,
    (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h);
      for (const [v, c] of [
        [0, '#6985ac'],
        [0.46, '#e4faff'],
        [0.52, '#445670'],
        [1, '#0d1827'],
      ])
        sky.addColorStop(v, c);
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 64) {
        g.fillStyle = '#fcffff';
        g.fillRect(x, 68, 45, 26);
        g.fillStyle = '#223952';
        g.fillRect(x, 96, 8, 55);
      }
    },
    false,
  ).map;
  env.mapping = T.EquirectangularReflectionMapping;
  scene.environment = env;
  scene.environmentIntensity = lighting.environment;
  const brushed = paint(512, 128, (g, w, h) => {
    g.fillStyle = '#c4d2dc';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      g.fillStyle = 'rgba(255,255,255,' + random() * 0.38 + ')';
      g.fillRect(0, y, w, 1);
    }
  });
  brushed.metalness = 0.72;
  brushed.roughness = 0.31;
  const signs = [];
  function label(p, s, x, y, z, width, accent = '#67ecff') {
    const mat = paint(
      1024,
      168,
      (g, w, h) => {
        g.fillStyle = '#071523';
        g.fillRect(0, 0, w, h);
        g.fillStyle = accent;
        g.fillRect(0, h - 6, w, 6);
        g.fillRect(24, 38, 8, 86);
        g.font = '600 66px sans-serif';
        g.fillStyle = '#f0faff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(s, w / 2, 84, 900);
      },
      false,
    );
    const o = put(p, new T.PlaneGeometry(width, (width * 168) / 1024), mat, x, y, z);
    signs.push(o);
    return o;
  }
  function floor(p, w, d) {
    const mat = paint(512, 512, (g, w, h) => {
      g.fillStyle = '#263747';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 14500; i++) {
        g.fillStyle = i % 2 ? '#c4f0ff24' : '#00000044';
        g.fillRect(random() * w, random() * h, random() * 3, 1.5);
      }
      g.strokeStyle = '#0b1724';
      g.lineWidth = 3;
      g.strokeRect(0, 0, w, h);
    });
    mat.map.wrapS = mat.map.wrapT = T.RepeatWrapping;
    mat.map.repeat.set(w / 2, d / 2);
    mat.roughness = 0.34;
    mat.metalness = 0.32;
    box(p, mat, 0, -0.1, 0, w, 0.2, d);
  }
  function halo(p, x, y, z, r, thickness, m) {
    const o = ring(p, x, y, z, r, thickness, m);
    o.rotation.x = PI / 2;
    return o;
  }
  const campus = new T.Group(),
    anchors = [],
    city = group(campus);
  const asphalt = surface(0x253340),
    concrete = surface(0x8798a5),
    grass = surface(0x386355),
    water = surface(0x1485a2, 0.44, 0.13);
  const leaf = new T.IcosahedronGeometry(1, 1),
    trees = [0x186456, 0x487e57, 0x628353].map((c) => surface(c));
  function tree(x, z) {
    const h = 3 + random() * 3;
    box(city, carbon, x, 2, z, 0.52, 4, 0.52);
    put(city, leaf, trees[Math.floor(random() * 3)], x, h * 0.84, z).scale.set(2.45, h * 0.66, 2.45);
  }
  box(city, asphalt, 0, -2, 0, 1650, 3, 1650);
  // Tiered skyline with setbacks, glazed galleries and lit mechanical crowns.
  const skins = ['#344e70', '#466581', '#25384e', '#647985'].map((c) => {
    const mat = paint(256, 512, (g, w, h) => {
      g.fillStyle = '#182a39';
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 16; j++)
        for (let k = 0; k < 9; k++) {
          g.fillStyle = random() < 0.058 ? '#edc492' : c;
          g.fillRect(k * 28.5, j * 32, 26, 29);
        }
    });
    mat.metalness = 0.46;
    mat.roughness = 0.25;
    return mat;
  });
  // Sun-aligned ground shadows use one shared opaque material for the skyline.
  const shade = surface(0x465567, 0, 0.93);
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 4; j++) {
      if (Math.abs(i) <= 2 && Math.abs(j) <= 2) continue;
      const x = i * 113,
        z = j * 113;
      box(city, concrete, x, 0, z, 93, 1, 93);
      if ((i + j) % 5 === 0) {
        box(city, grass, x, 0.65, z, 88, 0.5, 88);
        for (let k = 0; k < 28; k++) tree(x + random() * 78 - 39, z + random() * 78 - 39);
        continue;
      }
      for (let k = -1; k <= 1; k += 2) {
        const tower = group(city, x + 22 * k, 0, z + random() * 25 - 12);
        const h = (j >= 2 ? 0.32 : 1) * (24 + random() ** 2 * 144),
          w = 24 + random() * 13,
          d = 33 + random() * 21;
        const footprint = box(tower, shade, h * 0.19, 0.54, -h * 0.14, w + h * 0.36, 0.05, d + h * 0.24);
        footprint.rotation.y = 0.025;
        const skin = skins[Math.floor(random() * 4)],
          steps = 1 + Math.floor(random() * 3);
        for (let f = 0; f < steps; f++) {
          const sc = 1 - f * 0.15,
            dh = h / steps;
          box(tower, skin, 0, (f + 0.5) * dh, 0, w * sc, dh, d * sc);
          for (let y = 4; y < dh; y += 5) box(tower, steel, 0, y + f * dh, 0, w * sc + 0.36, 0.72, d * sc + 0.36);
          box(tower, brushed, 0, (f + 1) * dh, 0, w * sc + 0.6, 1.1, d * sc + 0.6);
          if (f === steps - 1) {
            box(tower, steel, 0, h + 1.4, 0, w * 0.41, 2, d * 0.37);
            if (h > 103) box(tower, light, 0, h + 9, 0, 0.44, 18, 0.44);
          }
        }
        box(tower, k === 1 ? ice : amber, -w * 0.5, h * 0.46, 0, 0.6, h * 0.88, 0.95);
      }
    }
  box(city, concrete, 0, 0, 0, 524, 1, 495);
  for (const z of [-211, 204]) {
    box(city, asphalt, 0, 0.59, z, 522, 0.15, 24);
    for (let x = -250; x < 253; x += 10) {
      box(city, light, x, 0.71, z, 4, 0.03, 0.22);
      if (Math.abs(x) > 45) tree(x, z - 16);
    }
    for (let i = 0; i < 15; i++) {
      const ev = group(city, random() * 470 - 235, 0.8, z + (i % 2 ? 5 : -5));
      box(ev, i % 2 ? white : steel, 0, 0.93, 0, 6, 1.6, 2.5);
      box(ev, glass, 0, 1.82, 0, 4.5, 0.83, 2.32);
      box(ev, ice, 3.03, 1, 0, 0.08, 0.15, 2.3);
      for (const side of [-1, 1])
        for (const end of [-1, 1]) box(ev, carbon, side * 1.94, 0.45, end * 1.26, 0.92, 0.86, 0.23);
    }
  }
  for (const x of [-236, 232, -31, 41]) {
    box(city, grass, x, 0.75, 0, 18, 0.45, 377);
    for (let z = -178; z <= 178; z += 9) if (Math.abs(z) > 57 || Math.abs(x) > 120) tree(x + random() * 9 - 4, z);
  }
  // Arrival promenades lead from the shuttle platforms to the rotunda.
  for (const side of [-1, 1]) {
    const x = side * 14;
    box(city, steel, x, 0.75, 126, 5, 0.28, 128);
    for (let j = 0; j < 15; j++) {
      const z = 69 + 8 * j;
      box(city, side < 0 ? ice : amber, x, 0.945, z, 3.5, 0.08, 0.29);
      tree(x + side * 7, z);
    }
  }
  for (const z of [-89, 78]) {
    box(city, water, 0, 0.93, z, 434, 0.44, 13);
    for (let x = -204; x < 210; x += 37) box(city, brushed, x, 1.46, z, 7, 0.52, 18);
  }
  // Transit concourse, articulated driverless shuttle and drop-off shelter.
  for (const x of [-78, 91]) {
    for (let k = -3; k <= 3; k++) box(city, steel, x + k * 12, 4.5, 181, 0.65, 9, 1);
    box(city, silver, x, 9, 181, 90, 0.8, 12);
    box(city, ice, x, 8.6, 187.1, 90, 0.45, 0.25);
    for (let k = -2; k <= 2; k++) {
      box(city, white, x + k * 13, 2.36, 192, 12, 3.5, 3.4);
      box(city, glass, x + k * 13, 2.9, 192, 12.12, 1.62, 3.55);
    }
  }
  const sites = [
    [-132, -132, 145, 77, 32, -0.07],
    [105, -138, 174, 63, 42, 0.1],
    [-141, -9, 115, 101, 25, 0.24],
    [141, -4, 126, 92, 30, -0.19],
    [-127, 125, 153, 65, 27, 0.06],
    [133, 126, 125, 68, 34, -0.08],
  ];
  sites.forEach(([x, z, w, d, h, tilt], i) => {
    const b = group(city, x, 1, z);
    b.rotation.y = tilt;
    const led = i % 2 ? amber : ice;
    box(b, shade, 6, -0.42, -5, w + 14, 0.095, d + 11);
    const base = box(b, glass, 0, h / 2, 0, w, h, d);
    link(base, () => aisle(i));
    for (let y = 3; y < h; y += 6) box(b, steel, 0, y, 0, w + 0.85, 0.64, d + 0.85);
    for (let k = -w / 2 + 2; k < w / 2; k += 4) box(b, silver, k, h / 2, 0, 0.36, h, d + 0.7);
    for (let k = -d / 2 + 2; k < d / 2; k += 4) box(b, steel, 0, h / 2, k, w + 0.75, h, 0.5);
    const roof = box(b, brushed, 0, h + 1, 0, w + 7, 2, d + 7);
    link(roof, () => aisle(i));
    box(b, led, 0, h - 0.18, 0, w + 6, 0.3, d + 6);
    const finCount = 3 + (i % 3);
    for (let k = 0; k < finCount; k++) {
      const fin = group(b, ((k - (finCount - 1) / 2) * w) / finCount, h + 3, 0);
      fin.rotation.x = (i % 2 ? 1 : -1) * (0.05 + 0.013 * k);
      const tile = box(
        fin,
        k === 0 ? steel : brushed,
        0,
        6 + sin(k * 2),
        0,
        w / finCount - 2,
        1.65,
        d + 7 + k * 2,
      );
      const slit = box(fin, glass, 0, 6.88 + sin(k * 2), -2, (w / finCount) * 0.52, 0.16, d * 0.72);
      link(slit, () => aisle(i));
      for (let z = -0.31 * d; z < 0.34 * d; z += 6)
        box(fin, silver, 0, 7.04 + sin(k * 2), z, (w / finCount) * 0.53, 0.13, 0.38);
      link(tile, () => aisle(i));
      box(fin, led, 0, 5.36 + sin(k * 2), (d + 7 + k * 2) / 2 + 0.08, w / finCount - 1.3, 0.4, 0.15);
    }
    const facade = label(b, wings[i], 0, h * 0.59, d / 2 + 0.98, Math.min(76, w * 0.64));
    anchors.push({ node: b, y: h + 10 });
    link(facade, () => aisle(i));
    shadow(b, 0, -0.48, 0, w * 1.63, d * 1.8);
  });
  // Orbital test article and photovoltaic canopies identify the two engineering courts.
  const launch = group(city, 22, 1, -118);
  cyl(launch, steel, 0, 2, 0, 11, 4);
  cyl(launch, white, 0, 30, 0, 3.1, 52);
  cyl(launch, steel, 0, 45, 0, 3.18, 4);
  cyl(launch, white, 0, 60, 0, 3.1, 8, 0.24);
  for (const x of [-4.8, 4.8]) {
    cyl(launch, brushed, x, 17, 0, 1.56, 28);
    cyl(launch, white, x, 33, 0, 1.56, 4, 0.2);
  }
  for (let i = 0; i < 5; i++) {
    const array = group(city, -62, 4, -39 + i * 15);
    array.rotation.x = -0.25;
    box(array, glass, 0, 0, 0, 25, 0.44, 11);
    for (let x = -12; x <= 12; x += 4) box(array, silver, x, 0.26, 0, 0.16, 0.1, 11);
    box(array, silver, 0, 0.26, 0, 25, 0.1, 0.16);
  }
  for (const [y, r, m] of [
    [2, 57, steel],
    [5, 52, brushed],
    [12, 48, glass],
    [19, 50, silver],
    [23, 44, glass],
  ]) {
    const deck = cyl(city, m, 0, y, 0, r, y === 12 ? 12 : 4);
    link(deck, home);
  }
  halo(city, 0, 20, 0, 50.15, 0.36, ice);
  const shell = put(city, new T.SphereGeometry(44, 48, 16, 0, tau, 0, PI / 2), glass, 0, 25, 0);
  shell.scale.y = 0.53;
  link(shell, home);
  const shellGrid = new T.MeshBasicMaterial({ color: 0x99d9e7, wireframe: true });
  put(city, new T.SphereGeometry(44.4, 32, 9, 0, tau, 0, PI / 2), shellGrid, 0, 25, 0).scale.y = 0.53;
  batch(city);
  const roof = group(atrium);
  floor(atrium, 29, 29);
  const wall = put(atrium, new T.CylinderGeometry(12.2, 12.2, 9, 72, 1, true), glass.clone(), 0, 4.5, 0);
  wall.material.side = T.BackSide;
  for (let j = 0; j < 56; j++) {
    const a = (j * tau) / 56;
    box(atrium, steel, 12 * sin(a), 4.5, 12 * cos(a), 0.14, 9, 0.16);
  }
  for (let r of [2.3, 3.6, 6.6, 9.1]) halo(atrium, 0, 0.012, 0, r, 0.009, ice);
  for (let k = 0; k < 24; k++) {
    const a = (k * tau) / 24;
    const mark = box(atrium, k % 3 ? steel : ice, 6.5 * sin(a), 0.021, 6.5 * cos(a), 0.016, 0.014, 8.2);
    mark.rotation.y = a;
  }
  for (const r of [10.9, 11.8]) {
    halo(roof, 0, 8.32, 0, r, 0.26, steel);
    halo(roof, 0, 8.08, 0, r, 0.05, light);
    halo(roof, 0, 7.95, 0, r, 0.016, ice);
  }
  put(roof, new T.SphereGeometry(12, 56, 20, 0, tau, 0, PI / 2), canopy, 0, 8.5, 0).scale.y = 0.55;
  function vertex(j, k) {
    const a = ((j + (k % 2) * 0.5) * tau) / 28,
      phi = (1.5 * k) / 9;
    return V(11.93 * cos(phi) * sin(a), 8.48 + 6.5 * sin(phi), 11.93 * cos(phi) * cos(a));
  }
  const grid = [];
  for (let j = 0; j < 28; j++)
    for (let k = 0; k < 9; k++)
      for (const offset of [0, k % 2 ? 1 : -1]) grid.push(vertex(j, k), vertex(j + offset, k + 1));
  roof.add(
    new T.LineSegments(new T.BufferGeometry().setFromPoints(grid), new T.LineBasicMaterial({ color: 0x173347 })),
  );
  for (let i = 0; i < 7; i++) {
    const a = ((i + 0.5) * tau) / 7,
      b = group(atrium, -11 * sin(a), 0, -11 * cos(a));
    b.rotation.y = a;
    bays.push(b);
    const visit = i === 6 ? () => ctx.enter(9) : () => aisle(i);
    const entrance = group(b);
    link(entrance, visit);
    box(entrance, steel, 0, 3.31, 0, 8.9, 6.62, 0.4);
    box(entrance, glass, 0, 1.99, 0.25, 6.7, 3.98, 0.12);
    for (const x of [-3.5, 3.5]) {
      box(entrance, brushed, x, 2.4, 0.48, 0.4, 4.8, 0.66);
      box(entrance, i % 2 ? ice : amber, x, 2.43, 0.83, 0.047, 4.8, 0.02);
    }
    box(entrance, light, 0, 4.2, 0.67, 6.65, 0.058, 0.16);
    label(entrance, i === 6 ? 'Fellowship' : wings[i], 0, 5.28, 0.5, 7.36);
    for (let k = -4; k <= 4; k++) box(entrance, steel, k * 0.695, 1.99, 0.36, 0.046, 3.96, 0.05);
  }
  for (const [r, y, m] of [
    [2, 0.09, steel],
    [1.84, 0.25, silver],
    [1.78, 0.39, carbon],
    [1.34, 0.52, glass],
  ])
    cyl(atrium, m, 0, y, 0, r, 0.16);
  for (const r of [1.36, 1.76]) halo(atrium, 0, 0.48, 0, r, 0.023, ice);
  shadow(atrium, 0, 0, 0, 6, 6);
  const globe = group(atrium, 0, 2.93, 0);
  link(globe, () => leave('charter'));
  const earth = put(globe, new T.SphereGeometry(1.71, 80, 52), unlit(0x123656), 0, 0, 0);
  earth.rotation.order = 'XYZ';
  earth.rotation.set(0.55, 0.12, 0);
  // Natural Earth 1:110m land polygons, public domain, coordinates stored in tenths of a degree.
  fetch('/lib/frontier-land.json')
    .then((r) => r.json())
    .then((paths) => {
      earth.material = paint(
        2048,
        1024,
        (g, w, h) => {
          g.fillStyle = '#031c37';
          g.fillRect(0, 0, w, h);
          g.beginPath();
          for (const path of paths) {
            for (let i = 0; i < path.length; i += 2) {
              const x = ((path[i] + 1800) * w) / 3600,
                y = ((900 - path[i + 1]) * h) / 1800;
              i ? g.lineTo(x, y) : g.moveTo(x, y);
            }
            g.closePath();
          }
          g.fillStyle = '#1887ac';
          g.fill('evenodd');
          g.strokeStyle = '#7af5ff';
          g.lineWidth = 1.7;
          g.stroke();
          g.globalCompositeOperation = 'source-atop';
          g.strokeStyle = '#80eafa55';
          g.lineWidth = 1;
          g.beginPath();
          for (let x = 0; x < w; x += w / 36) {
            g.moveTo(x, 0);
            g.lineTo(x, h);
          }
          for (let y = 0; y < h; y += h / 18) {
            g.moveTo(0, y);
            g.lineTo(w, y);
          }
          g.stroke();
          for (let y = 0; y < h; y += 5) {
            g.fillStyle = '#00142943';
            g.fillRect(0, y, w, 1);
          }
          const cities = [
            [-122, 38],
            [-118, 34],
            [-122, 47],
            [-104, 40],
            [-97, 30],
            [-87, 42],
            [-74, 41],
            [-80, 26],
            [-77, 39],
          ];
          g.strokeStyle = '#ffb361';
          g.lineWidth = 2;
          g.fillStyle = '#fff1b4';
          for (const [lon, lat] of cities) {
            const x = ((lon + 180) * w) / 360,
              y = ((90 - lat) * h) / 180;
            g.beginPath();
            g.arc(x, y, 5, 0, tau);
            g.fill();
            g.beginPath();
            g.arc(x, y, 10, 0, tau);
            g.stroke();
            g.beginPath();
            g.moveTo(x, y);
            g.quadraticCurveTo((x + 485) / 2, y - 55, 432, 284);
            g.stroke();
          }
        },
        false,
      );
      refresh();
    })
    .catch(() => {});
  put(
    globe,
    new T.SphereGeometry(1.74, 72, 46),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        'varying float rim; void main(){vec4 p=modelViewMatrix*vec4(position,1.);rim=pow(1.-max(0.,dot(normalize(normalMatrix*normal),normalize(-p.xyz))),3.);gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying float rim;void main(){gl_FragColor=vec4(.21,.85,1.,rim);}',
    }),
    0,
    0,
    0,
  );
  for (let j = 0; j < 3; j++)
    ring(globe, 0, 0, 0, 1.92 + j * 0.15, 0.012, j === 0 ? light : ice).rotation.set(
      j * 0.75,
      0.25 + j * 0.29,
      j * 0.45,
    );
  const projector = new T.MeshBasicMaterial({
    color: 0x26ddff,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
  });
  cyl(atrium, projector, 0, 1.06, 0, 0.89, 0.95, 1.53);
  label(atrium, 'NORTH AMERICA   /   DEMO', 0, 0.56, 1.91, 2.26);

  function hardware(p, i) {
    const m = group(p);
    if (i === 0) {
      box(m, carbon, 0, 0, 0, 1.21, 1.18, 0.79);
      for (const x of [-0.64, 0.64]) box(m, brushed, x, 0, 0, 0.1, 1.28, 0.9);
      for (let n = 0; n < 7; n++) {
        const y = n * 0.154 - 0.46;
        box(m, steel, 0, y, 0.431, 1.1, 0.12, 0.09);
        box(m, ice, 0.36, y, 0.482, 0.29, 0.025, 0.012);
        for (let k = 0; k < 9; k++) box(m, silver, k * 0.058 - 0.48, y, 0.484, 0.016, 0.086, 0.014);
      }
      for (let n = 0; n < 14; n++) box(m, silver, n * 0.084 - 0.55, 0.635, 0, 0.032, 0.09, 0.71);
    } else if (i === 1) {
      for (let k = -4; k <= 4; k++) {
        box(m, silver, k * 0.157, 0, 0, 0.132, 0.89, 0.72);
        box(m, k % 2 ? ice : amber, k * 0.157, 0, 0.363, 0.058, 0.77, 0.018);
        cyl(m, k % 2 ? amber : steel, k * 0.157, 0.48, 0, 0.048, 0.07);
      }
      for (let x of [-0.78, 0.78]) box(m, carbon, x, 0, 0, 0.1, 1.02, 0.85);
      for (let y of [-0.39, 0.35]) box(m, steel, 0, y, 0.425, 1.67, 0.065, 0.061);
    } else if (i === 2) {
      box(m, brushed, 0, -0.06, 0, 1.34, 0.42, 0.78);
      box(m, steel, 0, 0.21, 0, 1.18, 0.14, 0.73);
      for (const x of [-0.59, 0, 0.59])
        for (const d of [-1, 1]) {
          const wheel = group(m, x, -0.29, d * 0.52);
          wheel.rotation.x = PI / 2;
          cyl(wheel, carbon, 0, 0, 0, 0.265, 0.26);
          cyl(wheel, silver, 0, 0, 0, 0.17, 0.28);
          cyl(wheel, steel, 0, 0, 0, 0.095, 0.29);
          for (let j = 0; j < 12; j++)
            box(
              wheel,
              steel,
              0.26 * sin((j * PI) / 6),
              0,
              0.26 * cos((j * PI) / 6),
              0.052,
              0.25,
              0.04,
            ).rotation.y = (j * PI) / 6;
        }
      cyl(m, silver, -0.23, 0.49, 0, 0.042, 0.46);
      box(m, steel, -0.23, 0.76, 0, 0.47, 0.22, 0.28);
      for (const x of [-0.34, -0.12]) cyl(m, ice, x, 0.76, 0.147, 0.062, 0.03).rotation.x = PI / 2;
      m.rotation.y = -0.52;
    } else if (i === 3) {
      box(m, white, 0, 0.02, 0, 0.53, 0.24, 0.67);
      cyl(m, glass, 0, -0.16, 0.29, 0.14, 0.21);
      for (const x of [-0.68, 0.68])
        for (const z of [-0.53, 0.53]) {
          beam(m, V(0, 0, 0), V(x, 0.12, z), 0.061, steel);
          cyl(m, brushed, x, 0.14, z, 0.108, 0.23);
          halo(m, x, 0.24, z, 0.41, 0.026, steel);
          box(m, carbon, x, 0.26, z, 0.74, 0.031, 0.08).rotation.y = x + z;
          cyl(m, ice, x, 0.302, z, 0.062, 0.042);
        }
      m.rotation.x = 0.42;
      m.rotation.y = 0.32;
    } else if (i === 4) {
      const visor = put(m, ballGeo, glass, 0, 0, 0);
      visor.scale.set(0.83, 0.39, 0.46);
      for (const x of [-0.51, 0.51]) cyl(m, ice, x, 0, 0.36, 0.052, 0.026).rotation.x = PI / 2;
      halo(m, 0, 0.035, -0.28, 0.61, 0.074, silver);
      m.rotation.y = 0.44;
    } else {
      box(m, silver, 0, -0.51, 0, 1.37, 0.19, 0.88);
      for (let x of [-0.56, 0.56]) box(m, steel, x, 0, -0.27, 0.13, 1, 0.21);
      box(m, white, 0, 0.54, 0, 1.31, 0.21, 0.79);
      for (let x of [-0.33, 0, 0.33]) {
        cyl(m, steel, x, 0.27, 0, 0.135, 0.33);
        halo(m, x, 0.12, 0, 0.135, 0.015, ice);
        cyl(m, glass, x, -0.35, 0, 0.14, 0.15);
      }
    }
    batch(m);
    return m;
  }
  const ballGeo = new T.SphereGeometry(1, 36, 24);
  const templates = devices.map((_, i) => hardware(new T.Group(), i));
  function device(parent, id, x, y, z, s) {
    const o = templates[id].clone();
    o.position.set(x, y, z);
    o.scale.setScalar(s);
    parent.add(o);
    return o;
  }
  // Six independently navigable showroom collections. Static trim is shared.
  for (const p of [shop, office]) {
    floor(p, 14, 14);
    box(p, carbon, 0, 6.2, 0, 14, 0.4, 14);
    box(p, steel, 0, 3, 6.91, 14, 6, 0.18);
    for (const side of [-1, 1]) {
      box(p, p === shop ? steel : white, 6.91 * side, 3, 0, 0.18, 6, 14);
      for (let z = -6; z < 7; z += 0.65) box(p, p === shop ? carbon : steel, 6.72 * side, 3, z, 0.22, 6, 0.09);
      box(p, light, 6.55 * side, 5.72, 0, 0.075, 0.055, 13.7);
      box(p, ice, 6.55 * side, 0.15, 0, 0.055, 0.034, 13.7);
      box(p, light, 4.6 * side, 5.96, 0, 0.055, 0.052, 13.7);
    }
  }
  box(office, glass, 0, 3, -6.82, 14, 6, 0.18);
  const officePanels = [null, ...roster].map((role, k) => {
    const panel = group(office);
    const color = role?.color || '#5ee2ff';
    const bar = unlit(color);
    const title = role ? 'F0' + k + '   /   ' + role.name.toUpperCase() + ' FELLOW' : 'FRONTIER   /   FELLOWSHIP';
    label(panel, title, 0, 3.96, -6.53, 8.8, color);
    label(panel, role?.role || 'OFFICE DIRECTORY', 0, 2.5, -6.52, 7.2, color);
    for (const side of [-1, 1]) {
      box(panel, bar, side * 5, 2.9, -6.5, 0.049, 5.4, 0.05);
      box(panel, bar, side * 5.76, 0.24, 0, 0.035, 0.015, 12);
      const base = group(panel, side * 3.9, 0, -3.75);
      cyl(base, steel, 0, 0.61, 0, 0.85, 1.22);
      halo(base, 0, 1.22, 0, 0.84, 0.025, bar);
      device(base, ((role?.device || 0) + (side < 0 ? 0 : 1)) % devices.length, 0, 1.98, 0, 0.87);
    }
    label(panel, role?.tool || 'CHOOSE OFFICE', 0, 1.56, -0.87, 1.49, color);
    panel.visible = k === 0;
    return panel;
  });
  const fellows = fellowship({
    tour: ctx.tour,
    visit: () => ctx.enter(9),
    officeActive: ctx.officeActive,
    display: (n) => officePanels.forEach((panel, k) => (panel.visible = k === n + 1)),
  });
  for (const panel of officePanels) link(panel, () => fellows.activate());
  box(office, steel, 0, 0.99, -1, 4, 0.2, 1.4);
  for (const x of [-1.8, 1.8]) box(office, silver, x, 0.48, -1, 0.14, 0.96, 1.1);
  box(office, carbon, 0, 1.56, -0.94, 1.62, 0.91, 0.1);

  for (const [x, z, dir] of [
    [0, -2.25, -1],
    [-1, 1, 1],
    [1, 1, 1],
  ]) {
    cyl(office, steel, x, 0.25, z, 0.26, 0.5, 0.06);
    box(office, carbon, x, 0.55, z, 0.91, 0.2, 0.91);
    box(office, carbon, x, 1, z + 0.4 * dir, 0.91, 0.94, 0.13);
  }
  for (const side of [-1, 1]) {
    box(office, white, side * 4.8, 0.51, 1, 1.54, 0.85, 3.7);
    box(office, white, side * 5.46, 1.1, 1, 0.27, 0.97, 3.7);
    cyl(office, glass, side * 3.34, 0.4, 1, 0.63, 0.8);
  }
  for (let style = 0; style < 4; style++) {
    const g = group(shop);
    booths.push(g);
    const finish = [carbon, white, glass, brushed][style];
    const accent = surface(config.accents[style], 0.24, 0.26);
    box(g, finish, 0, 3, -6.84, 14, 6, 0.28);
    for (let j = -1; j <= 1; j++) {
      const x = j * booth.spacing;
      box(g, finish, x, 2.4, -4.5, 3.41, 4.8, 0.42);
      for (let n = 0; n < 3; n++)
        box(g, accent, x - 1.54 + n * 0.062, 2.38, -4.27, 0.029, 4.4, 0.03).userData.tint = true;
      if (style === 0)
        for (let n = 0; n < 9; n++) box(g, steel, x + 1.28 - n * 0.21, 2.1, -4.25, 0.048, 3.95, 0.08);
      if (style === 1) box(g, steel, x, 1.6, -4.22, 2.64, 2.66, 0.12);
      if (style === 2) halo(g, x, 5.64, booth.depth, 1.26, 0.034, ice);
      if (style === 3) ring(g, x, 2, -4.18, 1.27, 0.034, amber);
    }
  }
  const displays = [],
    plaques = [];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * booth.spacing,
      z = booth.depth;
    const base = group(shop, x, 0, z);
    shadow(base, 0, 0, 0, 3.55, 2.65);
    box(base, steel, 0, 0.46, -0.24, 1.63, 0.91, 1.08);
    box(base, ice, 0, 0.87, 0, 2.48, 0.043, 1.51);
    box(base, ice, 0, 0.113, -0.23, 1.67, 0.043, 1.12);
    const pool = paint(
      128,
      128,
      (g, w, h) => {
        const glow = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        glow.addColorStop(0, '#0fdbffb0');
        glow.addColorStop(1, '#0fdbff00');
        g.fillStyle = glow;
        g.fillRect(0, 0, w, h);
      },
      false,
    );
    pool.transparent = true;
    pool.blending = T.AdditiveBlending;
    pool.depthWrite = false;
    put(base, new T.PlaneGeometry(3.75, 3.5), pool, 0, 0.014, -0.25).rotation.x = -PI / 2;
    box(base, carbon, 0, 0.967, 0, 2.61, 0.15, 1.61);
    box(base, glass, 0, 1.062, 0, 2.63, 0.046, 1.63);
    box(base, light, 0, 1.065, 0.819, 2.42, 0.008, 0.006);
    shadow(base, 0, booth.base, 0, 2, 1.39);
    const piece = group(shop, x, 1.83, z);
    pieces.push(piece);
    link(piece, () => inspect(i));
    const spot = new T.SpotLight(0xe3faff, lighting.spots, 9, 0.48, 0.72, 2);
    spot.position.set(x, 5.84, z + 1.2);
    spot.target = piece;
    shop.add(spot);
    cyl(shop, steel, x, 5.91, z + 1.2, 0.25, 0.15);
    cyl(shop, light, x, 5.825, z + 1.2, 0.185, 0.025);
    displays.push(
      devices.map((_, j) => {
        const model = device(piece, j, 0, 0, 0, booth.scale);
        model.updateWorldMatrix(true, true);
        const bounds = new T.Box3().setFromObject(model);
        const gap = bounds.min.y - booth.base;
        if (j === 3 || j === 4) {
          cyl(model, steel, 0, -0.64, 0, 0.033, 0.43);
          cyl(model, silver, 0, -0.849, 0, 0.22, 0.024);
        } else model.position.y -= gap;
        return model;
      }),
    );
    plaques.push(
      devices.map(([name, code], j) => {
        const g = group(base);
        link(g, () => inspect(i));
        label(g, code + '   ' + name, 0, 0.659, 0.85, 2.48, j % 2 ? '#ffb777' : '#5deaff');
        label(g, devices[j][2].split(' • ')[0], 0, 2.98, -0.23, 2.1);
        box(g, j % 2 ? amber : ice, -0.97, 2.635, -0.22, 0.012, 0.32, 0.012);
        return g;
      }),
    );
  }
  const headers = wings.map((s) => label(shop, s.toUpperCase(), 0, 4.15, -4.02, 5.55));
  function select(i) {
    headers.forEach((h, k) => (h.visible = k === i));
    exhibits[i].forEach((id, k) => {
      displays[k].forEach((m, n) => (m.visible = plaques[k][n].visible = n === id));
    });
    return exhibits[i].map((id) => devices[id]);
  }

  floor(wing, 34, 126);
  box(wing, carbon, 0, 8.25, 0, 34, 0.5, 126);
  for (const side of [-1, 1]) {
    box(wing, steel, side * 16.5, 4, 0, 0.4, 8, 126);
    box(wing, steel, 0, 4, side * 62.8, 34, 8, 0.3);
    box(wing, ice, side * 4.94, 0.018, 0, 0.055, 0.02, 125);
    for (const x of [2.6, 6, 12]) box(wing, light, side * x, 7.92, 0, 0.13, 0.07, 125);
    for (let j = 0; j < 10; j++) {
      const n = 2 * j + Number(side > 0),
        z = 54 - j * 12,
        [w, d] = footprint(n + 1);
      const b = group(wing, side * (6 + d / 2), 0, z);
      b.rotation.y = (-side * PI) / 2;
      units[n] = b;
      link(b, () => openUnit(n));
      box(b, n % 3 === 0 ? white : carbon, 0, 2.3, -d / 2 + 0.12, w, 4.6, 0.24);
      box(b, brushed, 0, 4.6, 0, w, 0.16, d);
      box(b, n % 2 ? ice : amber, 0, 4.48, d / 2 - 0.06, w, 0.06, 0.09);
      box(b, glass, 0, 0.61, 0, w * 0.69, 1.2, 1.33);
      box(b, light, 0, 0.13, 0, w * 0.7, 0.038, 1.35);
      const exhibit = group(b, 0, 2.13, 0);
      b.userData.display = exhibit;
      const number = 'B' + String(n + 1).padStart(2, '0');
      label(b, number + '   /   ' + w + ' × ' + d + ' m', 0, 3.68, d / 2, Math.min(4, w - 0.22));
      const sideSign = label(b, number, 0, 3.48, d / 2 + 0.61, 1.85);
      sideSign.rotation.y = (side * PI) / 2;
      shadow(b, 0, 0, 0, w, d);
    }
  }
  for (const name of wings) {
    const g = group(wing);
    wingLabels.push(g);
    for (const z of [44, 0, -44]) {
      label(g, name, 0, 5.98, z, 9.7);
      for (const x of [-4.4, 4.4]) box(g, steel, x, 7.38, z, 0.062, 1.24, 0.062);
    }
  }
  const cachedModels = new Map();
  function populateWing(i) {
    units.forEach((b, n) => {
      const slot = b.userData.display;
      const id = exhibits[i][n % 3];
      if (slot.userData.id === id) return;
      slot.clear();
      slot.userData.id = id;
      const key = n + '-' + id;
      if (!cachedModels.has(key)) cachedModels.set(key, device(slot, id, 0, 0, 0, 1.19));
      else slot.add(cachedModels.get(key));
    });
  }
  const worldHits = [];
  campus.traverse((o) => {
    if (o.userData.activate) worldHits.push(o);
  });
  const tags = anchors.map((a, i) => {
    const b = document.createElement('button');
    b.className = 'wing-tag';
    b.textContent = String(i + 1).padStart(2, '0') + '  ' + wings[i];
    b.onclick = () => aisle(i);
    ctx.tour.append(b);
    return b;
  });
  function positionTags(camera) {
    const w = ctx.tour.clientWidth,
      h = ctx.tour.clientHeight,
      placed = [];
    const low = ctx.tour.querySelector('.bar').offsetHeight;
    const high = Math.min(ctx.tour.querySelector('.guide').offsetTop, h - 72);
    tags.forEach((b, i) => {
      const a = anchors[i],
        p = a.node.localToWorld(V(0, a.y, 0)).project(camera);
      b.hidden = false;
      const x = ((p.x + 1) * w) / 2,
        y = ((1 - p.y) * h) / 2,
        bw = b.offsetWidth,
        bh = b.offsetHeight;
      b.hidden =
        Math.abs(p.z) > 1 ||
        x < bw / 2 + 4 ||
        x > w - bw / 2 - 4 ||
        y < low + bh / 2 ||
        y > high - bh / 2 ||
        placed.some((e) => Math.abs(e.x - x) < (e.bw + bw) / 2 + 4 && Math.abs(e.y - y) < bh + 5);
      if (!b.hidden) {
        b.style.left = x + 'px';
        b.style.top = y + 'px';
        placed.push({ x, y, bw });
      }
    });
  }
  // Hide whole signs as they cross a screen edge, including the HUD safe areas.
  // Material visibility leaves the selected exhibit and parent group state intact.
  function prepare(camera, room, mapping) {
    camera.updateMatrixWorld();
    room.updateWorldMatrix(true, true);
    const bar = ctx.tour.querySelector('.bar').offsetHeight;
    const controls = ctx.tour.querySelector('.guide');
    const edge = 1 - (2 * bar) / ctx.tour.clientHeight;
    const corner = V();
    const centre = V(0, 2.93, 0).project(camera);
    const radius =
      (1.79 * camera.projectionMatrix.elements[5]) / Math.max(0.1, V(0, 2.93, 0).distanceTo(camera.position));
    const covered = [];
    const left = (2 * controls.offsetLeft) / ctx.tour.clientWidth - 1;
    const bottom = 1 - (2 * controls.offsetTop) / ctx.tour.clientHeight;
    for (const o of signs) {
      let root = o;
      while (root.parent && root.parent !== scene) root = root.parent;
      if (root !== room) continue;
      const { width, height } = o.geometry.parameters;
      let visible = !mapping;
      let x0 = 1,
        x1 = -1,
        y0 = 1,
        y1 = -1;
      for (const x of [-0.5, 0.5])
        for (const y of [-0.5, 0.5]) {
          corner
            .set(width * x, height * y, 0)
            .applyMatrix4(o.matrixWorld)
            .project(camera);
          x0 = Math.min(x0, corner.x);
          x1 = Math.max(x1, corner.x);
          y0 = Math.min(y0, corner.y);
          y1 = Math.max(y1, corner.y);
          if (
            corner.z < -1 ||
            corner.z > 1 ||
            Math.abs(corner.x) > 0.99 ||
            corner.y > edge ||
            corner.y < -0.98 ||
            (((corner.x + 1) * ctx.tour.clientWidth) / 2 > controls.offsetLeft &&
              ((1 - corner.y) * ctx.tour.clientHeight) / 2 > controls.offsetTop)
          )
            visible = false;
        }
      if (x1 > left && y0 < bottom) visible = false;
      if (room === atrium && o.parent !== atrium && centre.z < 1) {
        const dx = Math.max(x0 - centre.x, 0, centre.x - x1) * camera.aspect;
        const dy = Math.max(y0 - centre.y, 0, centre.y - y1);
        if (Math.hypot(dx, dy) < radius) visible = false;
      }
      if (room === shop && visible && o.visible && o.parent.visible) {
        if (covered.some((rect) => x1 > rect.x0 && rect.x1 > x0 && y1 > rect.y0 && rect.y1 > y0)) visible = false;
        else covered.push({ x0, x1, y0, y1 });
      }
      o.material.visible = visible;
    }
  }
  return {
    campus,
    roof,
    worldHits,
    select,
    positionTags,
    config,
    prepare,
    populateWing,
    fellows,
    change(room) {
      for (const b of tags) b.hidden = room !== campus;
      sun.intensity = room === campus ? lighting.outdoor : lighting.indoor;
      scene.background.set(room === campus ? 0x8aaac3 : 0x7092ac);
      scene.fog.color.set(0x9cb9d0);
      scene.fog.density = room === campus ? 0.00124 : room === wing ? 0.005 : 0.009;
    },
  };
}
