/* Milky Way economic districts — rendering kit.
   Engine: PlayCanvas (MIT, already vendored at /lib/playcanvas.min.js and used by the main Digital Valley site).
   Everything here is procedural: no paid or third-party 3D assets. */
const pc = window.pc;
export const K = { app: null, device: null, quality: 'high', backend: 'webgl2' };

/* ---------- device & application ---------- */
export async function createApp(canvas, { gpu = 'webgl2', quality } = {}) {
  const coarse = matchMedia('(pointer:coarse)').matches;
  K.quality = quality || (coarse || Math.min(innerWidth, innerHeight) < 600 ? 'low' : 'high');
  const types = gpu === 'webgpu' ? [pc.DEVICETYPE_WEBGPU, pc.DEVICETYPE_WEBGL2] : [pc.DEVICETYPE_WEBGL2];
  const device = await pc.createGraphicsDevice(canvas, { deviceTypes: types, antialias: K.quality !== 'low', alpha: false, powerPreference: 'high-performance' });
  device.maxPixelRatio = K.quality === 'low' ? 1.25 : Math.min(devicePixelRatio || 1, 2);
  const o = new pc.AppOptions();
  o.graphicsDevice = device;
  o.mouse = new pc.Mouse(canvas); o.touch = 'ontouchstart' in window ? new pc.TouchDevice(canvas) : null; o.keyboard = new pc.Keyboard(window);
  o.componentSystems = [pc.RenderComponentSystem, pc.CameraComponentSystem, pc.LightComponentSystem, pc.ScriptComponentSystem, pc.AnimComponentSystem];
  o.batchManager = pc.BatchManager;
  o.resourceHandlers = [pc.TextureHandler, pc.ContainerHandler, pc.AnimClipHandler, pc.AnimStateGraphHandler].filter(Boolean);
  const app = new pc.AppBase(canvas); app.init(o);
  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW); app.setCanvasResolution(pc.RESOLUTION_AUTO);
  addEventListener('resize', () => app.resizeCanvas());
  app.start();
  K.app = app; K.device = device; K.backend = device.isWebGPU ? 'webgpu' : 'webgl2';
  return app;
}

/* ---------- small helpers ---------- */
export const col = (h, a = 1) => { const n = parseInt(h.slice(1), 16); return new pc.Color((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, a); };
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function ent(name, parent, pos, rotY) { const e = new pc.Entity(name); if (pos) e.setLocalPosition(pos[0], pos[1], pos[2]); if (rotY) e.setLocalEulerAngles(0, rotY, 0); (parent || K.app.root).addChild(e); return e; }
export function prim(type, parent, pos, scale, m, rot, shadows = true) {
  const e = new pc.Entity(type); e.addComponent('render', { type, material: m });
  e.render.castShadows = shadows && K.quality !== 'low'; e.render.receiveShadows = true;
  e.setLocalPosition(pos[0], pos[1], pos[2]);
  if (scale != null) typeof scale === 'number' ? e.setLocalScale(scale, scale, scale) : e.setLocalScale(scale[0], scale[1], scale[2]);
  if (rot) e.setLocalEulerAngles(rot[0], rot[1], rot[2]);
  (parent || K.app.root).addChild(e); return e;
}
export function meshEnt(name, parent, mesh, m, pos, rot, shadows = true) {
  const e = new pc.Entity(name); e.addComponent('render', { meshInstances: [new pc.MeshInstance(mesh, m)] });
  e.render.castShadows = shadows && K.quality !== 'low'; e.render.receiveShadows = true;
  if (pos) e.setLocalPosition(pos[0], pos[1], pos[2]); if (rot) e.setLocalEulerAngles(rot[0], rot[1], rot[2]);
  (parent || K.app.root).addChild(e); return e;
}

/* ---------- PBR materials (metalness workflow) ---------- */
const matCache = new Map();
export function mat(o) {
  const key = JSON.stringify(o, (k, v) => v instanceof pc.Texture ? v.name : v);
  if (!o.noCache && matCache.has(key)) return matCache.get(key);
  const m = new pc.StandardMaterial();
  m.useMetalness = true; m.metalness = o.m ?? 0; m.gloss = o.g ?? .5;
  m.diffuse = col(o.c || '#808080');
  if (o.map) { m.diffuseMap = o.map; if (o.tile) m.diffuseMapTiling = new pc.Vec2(o.tile[0], o.tile[1]); }
  if (o.gmap) { m.glossMap = o.gmap; m.glossMapChannel = 'r'; if (o.tile) m.glossMapTiling = new pc.Vec2(o.tile[0], o.tile[1]); }
  if (o.nmap) { m.normalMap = o.nmap; m.bumpiness = o.bump ?? 1; if (o.tile) m.normalMapTiling = new pc.Vec2(o.tile[0], o.tile[1]); }
  if (o.e) { m.emissive = col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.emap) { m.emissiveMap = o.emap; m.emissive = o.e ? col(o.e) : new pc.Color(1, 1, 1); m.emissiveIntensity = o.ei ?? 1; if (o.tile) m.emissiveMapTiling = new pc.Vec2(o.tile[0], o.tile[1]); }
  if (o.unlit) { m.useLighting = false; m.diffuse = new pc.Color(0, 0, 0); m.useSkybox = false; }
  if (o.op != null) { m.opacity = o.op; m.blendType = pc.BLEND_NORMAL; m.depthWrite = false; }
  if (o.glass) { m.blendType = pc.BLEND_NORMAL; m.opacity = o.glass; m.depthWrite = false; m.metalness = .1; m.gloss = .95; m.specularityFactor = 1; m.reflectivity = 1; m.cull = pc.CULLFACE_NONE; }
  if (o.cc) { m.clearCoat = o.cc; m.clearCoatGloss = .92; }
  if (o.sheen) { m.useSheen = true; m.sheen = col(o.sheen); m.sheenGloss = .4; }
  if (o.gem) { // transmissive, dispersive gemstone
    m.metalness = 0; m.gloss = 1; m.refraction = 1; m.refractionIndex = 1 / 2.42; m.dispersion = K.quality === 'low' ? 0 : 6;
    m.thickness = .4; m.useDynamicRefraction = false; m.blendType = pc.BLEND_NORMAL; m.opacity = .55; m.specularityFactor = 1; m.reflectivity = 1;
    m.diffuse = col(o.c || '#ffffff'); m.depthWrite = true;
  }
  if (o.cull != null) m.cull = o.cull;
  if (o.nofog) m.useFog = false;
  m.update(); if (!o.noCache) matCache.set(key, m); return m;
}

/* ---------- canvas textures ---------- */
let texId = 0; const texCache = new Map();
export function ctex(w, h, draw, { repeat = true, srgb = true, key } = {}) {
  if (key && texCache.has(key)) return texCache.get(key);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new pc.Texture(K.device, { name: 'ctex' + (texId++), width: w, height: h, format: srgb ? pc.PIXELFORMAT_SRGBA8 : pc.PIXELFORMAT_RGBA8, mipmaps: true,
    addressU: repeat ? pc.ADDRESS_REPEAT : pc.ADDRESS_CLAMP_TO_EDGE, addressV: repeat ? pc.ADDRESS_REPEAT : pc.ADDRESS_CLAMP_TO_EDGE });
  t.setSource(cv); t.anisotropy = K.quality === 'low' ? 2 : 8;
  if (key) texCache.set(key, t); return t;
}
/* noise helper for material textures */
export function speckle(g, w, h, r, base, amt, n = 4000) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { const v = (r() - .5) * amt; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
}
/* tangent-space normal map from a height function drawn on canvas */
export function normalFromHeight(w, h, drawHeight, strength = 2, key) {
  if (key && texCache.has(key)) return texCache.get(key);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); drawHeight(g, w, h);
  const src = g.getImageData(0, 0, w, h).data, out = g.createImageData(w, h), d = out.data;
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x - 1, y) - H(x + 1, y)) * strength, dy = (H(x, y - 1) - H(x, y + 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    d[i] = (dx / l * .5 + .5) * 255; d[i + 1] = (dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new pc.Texture(K.device, { name: 'nmap' + (texId++), width: w, height: h, format: pc.PIXELFORMAT_RGBA8, mipmaps: true, addressU: pc.ADDRESS_REPEAT, addressV: pc.ADDRESS_REPEAT });
  t.setSource(cv); t.anisotropy = 8; if (key) texCache.set(key, t); return t;
}

/* ---------- sky & image-based lighting ----------
   A procedural sky is painted into the six faces of a cubemap, then PlayCanvas pre-filters it into an
   environment atlas, so every PBR material gets physically plausible reflections without HDR downloads. */
export function setSky({ top, horizon, ground, sun, sunDir = [0.3, 0.25, -1], stars = 0, haze = '#ffffff', exposure = 1, skyIntensity = 1 }) {
  const S = K.quality === 'low' ? 128 : 256;
  const r = rng(7);
  const dir = (f, u, v) => { // face index -> direction (PlayCanvas/GL cube convention)
    const a = 2 * u - 1, b = 2 * v - 1;
    return [[1, -b, -a], [-1, -b, a], [a, 1, b], [a, -1, -b], [a, -b, 1], [-a, -b, -1]][f];
  };
  const T = col(top), Hz = col(horizon), G = col(ground), Sn = col(sun), Hh = col(haze);
  const sd = (() => { const l = Math.hypot(...sunDir); return sunDir.map(x => x / l); })();
  const faces = [];
  for (let f = 0; f < 6; f++) {
    const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'); const img = g.createImageData(S, S), d = img.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let [dx, dy, dz] = dir(f, (x + .5) / S, (y + .5) / S); const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      let c;
      if (dy >= 0) { const t = Math.pow(dy, .45); c = [Hz.r + (T.r - Hz.r) * t, Hz.g + (T.g - Hz.g) * t, Hz.b + (T.b - Hz.b) * t]; }
      else { const t = Math.min(1, -dy * 4); c = [Hz.r + (G.r - Hz.r) * t, Hz.g + (G.g - Hz.g) * t, Hz.b + (G.b - Hz.b) * t]; }
      const hz = Math.exp(-Math.abs(dy) * 9) * .35; c = c.map((v, i) => v + ([Hh.r, Hh.g, Hh.b][i] - v) * hz);
      const cs = dx * sd[0] + dy * sd[1] + dz * sd[2];
      const glow = Math.pow(Math.max(0, cs), 64) * .8 + Math.pow(Math.max(0, cs), 2200) * 6;
      c = c.map((v, i) => v + [Sn.r, Sn.g, Sn.b][i] * glow);
      const i = (y * S + x) * 4; d[i] = Math.min(255, c[0] * 255); d[i + 1] = Math.min(255, c[1] * 255); d[i + 2] = Math.min(255, c[2] * 255); d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    if (stars) { for (let k = 0; k < stars; k++) { const x = r() * S, y = r() * S; const [, dy] = dir(f, x / S, y / S); if (dy < .05) continue; g.fillStyle = `rgba(255,255,255,${.3 + r() * .7})`; g.fillRect(x, y, r() < .1 ? 2 : 1, r() < .1 ? 2 : 1); } }
    faces.push(cv);
  }
  const cube = new pc.Texture(K.device, { name: 'sky', cubemap: true, width: S, height: S, format: pc.PIXELFORMAT_SRGBA8, mipmaps: true });
  cube.setSource(faces);
  const scene = K.app.scene;
  try {
    const lighting = pc.EnvLighting.generateLightingSource(cube);
    const atlas = pc.EnvLighting.generateAtlas(lighting);
    lighting.destroy();
    scene.envAtlas = atlas;
  } catch (e) { console.warn('IBL unavailable', e); }
  scene.skybox = cube; scene.skyboxMip = 0; scene.skyboxIntensity = skyIntensity; scene.exposure = exposure;
  return cube;
}

/* ---------- lighting & post-processing ---------- */
export function camera(fov = 50) {
  const cam = new pc.Entity('camera');
  cam.addComponent('camera', { clearColor: new pc.Color(0, 0, 0), farClip: 2500, nearClip: .1, fov });
  K.app.root.addChild(cam);
  let frame = null;
  if (K.quality !== 'low') {
    try {
      frame = new pc.CameraFrame(K.app, cam.camera);
      frame.rendering.toneMapping = pc.TONEMAP_NEUTRAL ?? pc.TONEMAP_ACES; frame.rendering.samples = 4;
      frame.bloom.enabled = true; frame.bloom.intensity = .025; frame.bloom.blurLevel = 6;
      if (K.quality === 'high') { frame.ssao.type = 'combine'; frame.ssao.intensity = .45; frame.ssao.radius = 1.2; frame.ssao.blurEnabled = true; }
      frame.vignette.enabled = true; frame.vignette.intensity = .35; frame.vignette.inner = .6; frame.vignette.outer = 1.4;
      frame.update();
    } catch (e) { console.warn('post-processing unavailable', e); frame = null; }
  }
  K.frame = frame;
  if (!frame) { try { cam.camera.toneMapping = pc.TONEMAP_ACES; cam.camera.gammaCorrection = pc.GAMMA_SRGB; } catch (e) {} }
  return { cam, frame };
}
export function sunLight(color, intensity, euler, shadowDistance = 120) {
  const s = new pc.Entity('sun');
  const shadows = K.quality !== 'low';
  s.addComponent('light', { type: 'directional', color: col(color), intensity, castShadows: shadows, shadowDistance, shadowResolution: K.quality === 'high' ? 2048 : 1024,
    shadowBias: .2, normalOffsetBias: .05, numCascades: shadows ? 3 : 1, cascadeDistribution: .6, shadowType: pc.SHADOW_PCF3_32F ?? pc.SHADOW_PCF3 });
  s.setEulerAngles(euler[0], euler[1], euler[2]); K.app.root.addChild(s); return s;
}
export function pointLight(parent, pos, color, intensity, range) {
  const l = new pc.Entity('pl'); l.addComponent('light', { type: 'omni', color: col(color), intensity, range, castShadows: false });
  l.setLocalPosition(pos[0], pos[1], pos[2]); (parent || K.app.root).addChild(l); return l;
}

/* ---------- labelled sign (canvas texture on a plane) ---------- */
export function sign(parent, w, h, draw, pos, rotY = 0, { px = 256, glow = 1.2, back } = {}) {
  const holder = ent('sign', parent, pos, rotY);
  const tw = Math.round(px * w / h / 64) * 64 || 64;
  const t = ctex(tw, px, draw, { repeat: false });
  const m = mat({ unlit: true, emap: t, ei: glow, noCache: true, op: back === 'opaque' ? null : 1 });
  if (back !== 'opaque') { m.opacityMap = t; m.opacityMapChannel = 'a'; m.alphaTest = .02; m.blendType = pc.BLEND_NORMAL; m.update(); }
  prim('plane', holder, [0, 0, 0], [w, 1, h], m, [90, 0, 0], false);
  return holder;
}

/* ---------- procedural geometry ---------- */
/* brilliant-cut gemstone: table, crown facets, girdle, pavilion — flat-shaded */
export function gemMesh(r = .5, seg = 16) {
  const P = [], N = [], I = [];
  const tri = (a, b, c) => { const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
    const k = P.length / 3; P.push(...a, ...b, ...c); N.push(...n, ...n, ...n); I.push(k, k + 1, k + 2); };
  const ring = (rad, y, off = 0) => Array.from({ length: seg }, (_, i) => { const a = (i + off) / seg * Math.PI * 2; return [Math.cos(a) * rad, y, Math.sin(a) * rad]; });
  const table = ring(r * .55, r * .32, .5), crown = ring(r * .85, r * .16), girdle = ring(r, 0, .5), tip = [0, -r * .86, 0], top = [0, r * .32, 0];
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg;
    tri(top, table[j], table[i]);
    tri(table[i], table[j], crown[j]); tri(table[i], crown[j], crown[i]);
    tri(crown[i], crown[j], girdle[i]); tri(crown[j], girdle[j], girdle[i]);
    tri(girdle[i], girdle[j], tip);
  }
  const mesh = new pc.Mesh(K.device); mesh.setPositions(P); mesh.setNormals(N); mesh.setIndices(I); mesh.update(); return mesh;
}
/* lathe: revolve a 2D profile [[r,y],...] around Y */
export function latheMesh(profile, seg = 48) {
  const P = [], N = [], UV = [], I = [];
  for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    profile.forEach(([r, y], k) => { P.push(ca * r, y, sa * r);
      const p0 = profile[Math.max(0, k - 1)], p1 = profile[Math.min(profile.length - 1, k + 1)]; const dr = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.hypot(dr, dy) || 1;
      N.push(ca * dy / l, -dr / l, sa * dy / l); UV.push(i / seg, k / (profile.length - 1)); }); }
  const L = profile.length;
  for (let i = 0; i < seg; i++) for (let k = 0; k < L - 1; k++) { const a = i * L + k, b = (i + 1) * L + k; I.push(a, a + 1, b, b, a + 1, b + 1); } // counter-clockwise seen from outside
  const mesh = new pc.Mesh(K.device); mesh.setPositions(P); mesh.setNormals(N); mesh.setUvs(0, UV); mesh.setIndices(I); mesh.update(); return mesh;
}
export function torusMesh(R, t, sector = 360, segs = 64, sides = 16) {
  return pc.Mesh.fromGeometry(K.device, new pc.TorusGeometry({ ringRadius: R, tubeRadius: t, segments: segs, sides, sectorAngle: sector }));
}
export function boxMesh(w, h, d, uvScale = 1) {
  // box with world-scaled UVs so tiled textures keep a constant texel density on any size
  const mesh = pc.Mesh.fromGeometry(K.device, new pc.BoxGeometry({ halfExtents: new pc.Vec3(w / 2, h / 2, d / 2) }));
  return mesh;
}

/* ---------- level of detail ----------
   register(entityNear, entityFar, centre): near detail shows within `near` metres of the camera, the far proxy beyond. */
const LODS = [];
export function lod(near, far, centre, dist = 70) { LODS.push({ near, far, c: new pc.Vec3(...centre), dist }); }
export function updateLod(camPos) {
  const q = K.quality === 'low' ? .6 : K.quality === 'med' ? .8 : 1;
  for (const L of LODS) { const d = L.c.distance(camPos), show = d < L.dist * q; if (L.near && L.near.enabled !== show) L.near.enabled = show; if (L.far && L.far.enabled === show) L.far.enabled = !show; }
}
export function clearLod() { LODS.length = 0; }

/* ---------- progressive build: run builders across frames so the page stays responsive ---------- */
export async function progressive(steps, onStep) {
  for (let i = 0; i < steps.length; i++) { onStep && onStep(steps[i][0], (i + 1) / steps.length); await new Promise(r => requestAnimationFrame(() => r())); steps[i][1](); }
}

/* ---------- static batching: merge static meshes that share a material into few draw calls ---------- */
let batchId = null;
export function batchGroup(name = 'static') { if (batchId == null) { const g = K.app.batcher.addGroup(name, false, 40); batchId = g.id; } return batchId; }
export function batched(e) { const id = batchGroup(); for (const r of e.findComponents('render')) r.batchGroupId = id; return e; }
export function generateBatches() { if (batchId != null) K.app.batcher.generate(); }

/* ---------- extrusion of a 2D outline [[x,y],...] (counter-clockwise) along Z by depth ---------- */
export function extrudeMesh(outline, depth, { bevel = 0 } = {}) {
  const P = [], N = [], UV = [], I = []; const n = outline.length, hz = depth / 2;
  const push = (p, nn, uv) => { P.push(...p); N.push(...nn); UV.push(...uv); return P.length / 3 - 1; };
  // caps (fan triangulation; outline must be convex or star-shaped around its first vertex)
  const cx = outline.reduce((a, p) => a + p[0], 0) / n, cy = outline.reduce((a, p) => a + p[1], 0) / n; // fan from the centroid (outline must be star-shaped around it)
  for (const [z, s] of [[hz, 1], [-hz, -1]]) { const c = push([cx, cy, z], [0, 0, s], [cx / 4, cy / 4]); outline.forEach(([x, y]) => push([x, y, z], [0, 0, s], [x / 4, y / 4]));
    for (let i = 0; i < n; i++) { const a = c + 1 + i, b = c + 1 + (i + 1) % n; s > 0 ? I.push(c, a, b) : I.push(c, b, a); } }
  for (let i = 0; i < n; i++) { const [x0, y0] = outline[i], [x1, y1] = outline[(i + 1) % n]; const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1; const nn = [dy / l, -dx / l, 0];
    const a = push([x0, y0, hz], nn, [0, 0]), b = push([x1, y1, hz], nn, [l / 4, 0]), c = push([x1, y1, -hz], nn, [l / 4, depth / 4]), d = push([x0, y0, -hz], nn, [0, depth / 4]);
    I.push(a, d, b, b, d, c); }
  const mesh = new pc.Mesh(K.device); mesh.setPositions(P); mesh.setNormals(N); mesh.setUvs(0, UV); mesh.setIndices(I); mesh.update(); return mesh;
}
/* box with UVs in world metres (u along the longest horizontal side, v up), so tiled facades never stretch */
const boxCache = new Map();
export function worldBox(w, h, d, texel = 1) {
  const [tu, tv] = Array.isArray(texel) ? texel : [texel, texel]; const k = [w, h, d, tu, tv].map(v => v.toFixed(3)).join(); if (boxCache.has(k)) return boxCache.get(k);
  const x = w / 2, y = h / 2, z = d / 2, P = [], N = [], UV = [], I = [];
  const face = (c, n, uAxis, vAxis, uLen, vLen) => { const b = P.length / 3; for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      P.push(c[0] + uAxis[0] * su * uLen / 2 + vAxis[0] * sv * vLen / 2, c[1] + uAxis[1] * su * uLen / 2 + vAxis[1] * sv * vLen / 2, c[2] + uAxis[2] * su * uLen / 2 + vAxis[2] * sv * vLen / 2);
      N.push(...n); UV.push((su + 1) / 2 * uLen / tu, (sv + 1) / 2 * vLen / tv); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  face([0, 0, z], [0, 0, 1], [1, 0, 0], [0, 1, 0], w, h); face([0, 0, -z], [0, 0, -1], [-1, 0, 0], [0, 1, 0], w, h);
  face([x, 0, 0], [1, 0, 0], [0, 0, -1], [0, 1, 0], d, h); face([-x, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 1, 0], d, h);
  face([0, y, 0], [0, 1, 0], [1, 0, 0], [0, 0, -1], w, d); face([0, -y, 0], [0, -1, 0], [1, 0, 0], [0, 0, 1], w, d);
  const mesh = new pc.Mesh(K.device); mesh.setPositions(P); mesh.setNormals(N); mesh.setUvs(0, UV); mesh.setIndices(I); mesh.update(); boxCache.set(k, mesh); return mesh;
}
export function wbox(parent, pos, size, m, { texel = 1, shadows = true, rot } = {}) { return meshEnt('wbox', parent, worldBox(size[0], size[1], size[2], texel), m, pos, rot, shadows); }
