// Planet America · New York · Fifth Avenue — walkable 3D street with virtual shop units to rent.
// Everything is drawn here from the street model in nyc-fifth.js: no map service, no API key, no network.
import * as THREE from "../../vendor/three/three.module.min.js";
import { Sky } from "../../vendor/three/Sky.js";
import { mergeGeometries } from "../../vendor/three/BufferGeometryUtils.js";
import { createInterior } from "./interior.js";
import { TOWERS, buildTowers, directory, plateOf, unitsOf, footprintOf, sqftOf, programmeOf, SPIRE_BANKS } from "./towers.js";
import { submit as applySubmit, available as availSpaces, statusOf as spaceStatus, SPACE_TYPES } from "./spire-leasing.js";
import { createTowerInterior, STORE_INFO } from "./tower-interior.js";
import { catalogFor, storeFor, DemoConcierge } from "./atelier-data.js";
import { METALS } from "./ring.js";
import { CATEGORIES, CAT_SHORT, MERCHANTS, productsFor, loadClaims, guide, money, productImage as flatImage } from "./catalog.js";
import { productShot, mountViewer } from "./product3d.js";
import { officesAPI, addressOf, slotsFor, LINKS, floorOf, DEMO_OFFICE } from "./offices.js";
const productImage = (p, s) => productShot(p, s) || flatImage(p, s);
import { DEMO_NOTE, TEMPLATES, db, rentFigures, usd, sqft, propertyAgent, rateText, RATE } from "./properties.js";
import { parse as designParse, explain as designExplain } from "./architect.js";
import { createTraffic } from "./cars.js";
import { buildCity2050 } from "./city2050.js";
import { loadPeopleKit, createCrowd, makePerson } from "./people.js";
import { buildStreet, footprint, FRONT, KERB, GRID, streetZ, blockSpan, rng, formatDVC } from "./nyc-fifth.js";

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = { get(k, d) { try { const v = localStorage.getItem("dv-5a-" + k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("dv-5a-" + k, JSON.stringify(v)); } catch {} } };
const LOW = matchMedia("(max-width: 700px), (pointer: coarse)").matches;

{ const m = new URLSearchParams(location.search).get("embed"); if (m) { $("#stBack").href = "index.html?embed=" + encodeURIComponent(m); $("#atlasReturn").hidden = false; } }
const status = t => $("#stStatus").textContent = t;
status("Laying out the Manhattan grid…");

// ---------- renderer, scene, camera ----------
const canvas = $("#stCanvas");
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW, powerPreference: "high-performance" }); }
catch (e) { $("#stFallback").hidden = false; status(""); throw e; }
const PX_MAX = Math.min(devicePixelRatio || 1, LOW ? 1 : 1.35); // the avenue is heavy to draw: resolution is what gives way first
renderer.setPixelRatio(PX_MAX);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false; // shadows are refreshed a few times a second by keepSmooth(), not on every frame
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 20000); camera.rotation.order = "YXZ"; // yaw then pitch, for fly and first-person views
camera.rotation.order = "YXZ";

const street = buildStreet();

// ---------- procedural textures ----------
function cnv(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; }
function noise(g, w, h, amt, r) { for (let i = 0; i < w * h / 30; i++) { const a = (r() - 0.5) * amt; g.fillStyle = a > 0 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${-a})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } }

// Facade tile = 4 bays (3 m) x 4 floors (3.6 m) => 12 m x 14.4 m.
const BAY = 12, STOREY = 14.4;
const FACADES = {
  limestone: { wall: "#d3c7ae", win: "#2b3540", frame: "#e9e0cc", cols: 4, ww: .46, wh: .55, band: true },
  prewar: { wall: "#b79f84", win: "#263039", frame: "#ddd2c0", cols: 4, ww: .42, wh: .56, band: true },
  brick: { wall: "#8b5240", win: "#28313a", frame: "#e6e0d6", cols: 4, ww: .40, wh: .55, brick: true },
  granite: { wall: "#a29c94", win: "#2a3038", frame: "#c9c3ba", cols: 3, ww: .4, wh: .5, band: true },
  marble: { wall: "#ecebe6", win: "#1f2a35", frame: "#ffffff", cols: 6, ww: .3, wh: .92 },
  terracotta: { wall: "#b28a6c", win: "#2d3a46", frame: "#7e5a3e", cols: 4, ww: .5, wh: .9 },
  grid: { wall: "#f0efeb", win: "#22303c", frame: "#f0efeb", cols: 2, ww: .78, wh: .78 },
  metal: { wall: "#9aa4ad", win: "#2a3846", frame: "#c3cbd2", cols: 8, ww: .7, wh: .6, strip: true },
  glass: { wall: "#5d7c96", win: "#4a6782", frame: "#9fb4c4", cols: 8, ww: .94, wh: .8, curtain: true },
  darkglass: { wall: "#1d2630", win: "#18212a", frame: "#3b4855", cols: 8, ww: .94, wh: .84, curtain: true },
};
function facadeTextures(name, seed) {
  const f = FACADES[name], r = rng(seed), S = 512;
  const [c, g] = cnv(S, S), [e, ge] = cnv(S, S);
  g.fillStyle = f.wall; g.fillRect(0, 0, S, S);
  ge.fillStyle = "#000"; ge.fillRect(0, 0, S, S);
  if (f.brick) for (let y = 0; y < S; y += 6) for (let x = (y / 6) % 2 ? 0 : -6; x < S; x += 12) { g.fillStyle = `hsl(${12 + r() * 8},${38 + r() * 10}%,${30 + r() * 9}%)`; g.fillRect(x + .5, y + .5, 11, 5); }
  noise(g, S, S, .08, r);
  const cw = S / f.cols, rh = S / 4;
  for (let row = 0; row < 4; row++) {
    if (f.band) { g.fillStyle = "rgba(0,0,0,.10)"; g.fillRect(0, row * rh + rh - 6, S, 3); g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(0, row * rh + rh - 9, S, 3); }
    if (f.curtain) { g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(0, row * rh + rh * .84, S, rh * .16); }
    for (let col = 0; col < f.cols; col++) {
      const w = cw * f.ww, h = rh * f.wh, x = col * cw + (cw - w) / 2, y = row * rh + (rh - h) * .42;
      g.fillStyle = f.frame; g.fillRect(x - 3, y - 3, w + 6, h + 6);
      const sky = g.createLinearGradient(x, y, x + w * .4, y + h);
      const base = f.win; sky.addColorStop(0, shade(base, 1.45)); sky.addColorStop(.55, base); sky.addColorStop(1, shade(base, .8));
      g.fillStyle = sky; g.fillRect(x, y, w, h);
      if (!f.curtain) { const bl = r(); if (bl < .3) { g.fillStyle = `rgba(${225 + r() * 20},${210 + r() * 20},${180 + r() * 20},.85)`; g.fillRect(x, y, w, h * (.2 + r() * .6)); } g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x, y, w, 4); g.fillRect(x, y, 3, h); }
      if (!f.curtain && h > 30) { g.fillStyle = f.frame; g.fillRect(x, y + h * .48, w, 2); g.fillRect(x + w / 2 - 1, y, 2, h); }
      if (f.curtain) { g.fillStyle = f.frame; g.fillRect(x + w - 1, y, 2, h); }
      const lit = r();
      if (lit < .42) { ge.fillStyle = lit < .32 ? `hsl(${38 + r() * 10},${70 + r() * 20}%,${55 + r() * 20}%)` : `hsl(${200 + r() * 20},40%,${60 + r() * 15}%)`; ge.fillRect(x, y, w, h); ge.fillStyle = "rgba(0,0,0,.35)"; ge.fillRect(x, y + h * (.5 + r() * .4), w, h); }
    }
  }
  { const ao = g.createLinearGradient(0, 0, 0, S); ao.addColorStop(0, "rgba(255,255,255,.04)"); ao.addColorStop(1, "rgba(0,0,0,.06)"); g.fillStyle = ao; g.fillRect(0, 0, S, S); }
  if (f.strip) for (let row = 0; row < 4; row++) { g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(0, row * rh + 2, S, 2); }
  return { map: tex(c), emissiveMap: tex(e) };
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }

const MATS = {};
Object.keys(FACADES).forEach((k, i) => {
  const t = facadeTextures(k, 11 + i * 7), glass = FACADES[k].curtain;
  MATS[k] = new THREE.MeshStandardMaterial({ vertexColors: true, map: t.map, emissiveMap: t.emissiveMap, emissive: 0xffffff, emissiveIntensity: 0, roughness: glass ? .12 : .82, metalness: glass ? .55 : 0, envMapIntensity: glass ? 1.4 : .5 });
});
const solid = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .9, ...o });
const M = {
  roof: solid(0x55585c), trim: solid(0xd9cfbb), copper: solid(0x5f9a86, { roughness: .6 }), gold: solid(0xc9a54a, { metalness: .9, roughness: .3 }), steel: solid(0xc8ccd2, { metalness: .95, roughness: .2 }),
  stone: solid(0xbdb6a8), green: solid(0x5d7f45), dark: solid(0x2a2e33), pole: solid(0x2f3b33, { roughness: .5, metalness: .6 }),
  lamp: new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xffe2a0, emissiveIntensity: .2 }),
  tank: solid(0x7a5a3e),
};

// Roads, kerbs and pavements.
function asphalt() {
  const [c, g] = cnv(512, 512), r = rng(3); g.fillStyle = "#3d3f42"; g.fillRect(0, 0, 512, 512); noise(g, 512, 512, .16, r);
  for (let i = 0; i < 14; i++) { g.strokeStyle = "rgba(20,20,20,.35)"; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(r() * 512, r() * 512); g.lineTo(r() * 512, r() * 512); g.stroke(); }
  return tex(c);
}
function pavers() {
  const [c, g] = cnv(256, 256), r = rng(9); g.fillStyle = "#b9b4ab"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 64) { g.fillStyle = `hsl(35,5%,${68 + r() * 3}%)`; g.fillRect(x + 1, y + 1, 62, 62); }
  noise(g, 256, 256, .1, r); return tex(c);
}
const ASPH = asphalt(), PAVE = pavers();
const roadMat = new THREE.MeshStandardMaterial({ map: ASPH, roughness: .95 });
const paveMat = new THREE.MeshStandardMaterial({ map: PAVE, roughness: .9 });

// ---------- geometry helpers ----------
// Box with world-scale UVs so facade tiles keep the same storey height on every building.
function boxGeo(x0, x1, y0, y1, z0, z1, top = true) {
  const P = [], U = [], N = [], I = [];
  const quad = (a, b, c, d, n, uv) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); N.push(...n, ...n, ...n, ...n); U.push(...uv); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const v0 = y0 / STOREY, v1 = y1 / STOREY;
  const wx = (x1 - x0) / BAY, wz = (z1 - z0) / BAY;
  quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], [0, v0, wx, v0, wx, v1, 0, v1]);
  quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], [0, v0, wx, v0, wx, v1, 0, v1]);
  quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], [0, v0, wz, v0, wz, v1, 0, v1]);
  quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], [0, v0, wz, v0, wz, v1, 0, v1]);
  if (top) quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], [.02, .02, .03, .02, .03, .03, .02, .03]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return g;
}
const plainBox = (x0, x1, y0, y1, z0, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
const bins = {}; let TINT = null, OLD = false; const CITY = []; const addTo = (k, g) => { if (TINT && FACADES[k]) { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(TINT, i * 3); g.setAttribute("color", new THREE.Float32BufferAttribute(a, 3)); } (bins[OLD ? "o_" + k : k] ||= []).push(g); };
function norm(g) { g = g.index ? g.toNonIndexed() : g; if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (FACADE_BIN && !g.attributes.color) g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); for (const a of Object.keys(g.attributes)) if (!["position", "normal", "uv", ...(FACADE_BIN ? ["color"] : [])].includes(a)) g.deleteAttribute(a); g.morphAttributes = {}; return g; }
let FACADE_BIN = false;
const flush = (k, mat, { cast = true, receive = true } = {}) => { if (!bins[k] || !bins[k].length) return null; FACADE_BIN = !!FACADES[k.replace(/^o_/, "")]; const m = new THREE.Mesh(mergeGeometries(bins[k].map(norm)), mat); m.castShadow = cast; m.receiveShadow = receive; scene.add(m); bins[k] = []; return m; };

// A stack of tiers: [[height, inset], ...] where each inset narrows the tier below.
function tower(x0, x1, z0, z1, tiers, style, opts = {}) {
  OLD = true;
  { const v = .8 + r() * .28, w = (r() - .5) * .08; TINT = [v + w, v, v - w]; }
  let y = 0, a = { x0, x1, z0, z1 };
  for (const [h, inset] of tiers) {
    const i = Math.min(inset, (a.x1 - a.x0 - 8) / 2, (a.z1 - a.z0 - 8) / 2);
    a = { x0: a.x0 + Math.max(0, i), x1: a.x1 - Math.max(0, i), z0: a.z0 + Math.max(0, i), z1: a.z1 - Math.max(0, i) };
    addTo(style, boxGeo(a.x0, a.x1, y, h, a.z0, a.z1, false));
    addTo(opts.roof === "copper" && h === tiers[tiers.length - 1][0] ? "copper" : "roof", plainBox(a.x0, a.x1, h - .01, h + .02, a.z0, a.z1));
    if (["limestone", "prewar", "granite", "brick"].includes(style)) addTo("trim", plainBox(a.x0 - .5, a.x1 + .5, h - .7, h, a.z0 - .5, a.z1 + .5));
    y = h;
  }
  const cx = (a.x0 + a.x1) / 2, cz = (a.z0 + a.z1) / 2;
  if (opts.roof === "copper") { const g = new THREE.ConeGeometry(Math.min(a.x1 - a.x0, a.z1 - a.z0) * .72, 10, 4, 1); g.rotateY(Math.PI / 4); g.scale((a.x1 - a.x0) / Math.min(a.x1 - a.x0, a.z1 - a.z0), 1, (a.z1 - a.z0) / Math.min(a.x1 - a.x0, a.z1 - a.z0)); g.translate(cx, y + 5, cz); addTo("copper", g); }
  if (opts.crown) { const g = new THREE.ConeGeometry(Math.min(a.x1 - a.x0, a.z1 - a.z0) * .55, 18, 8); g.translate(cx, y + 9, cz); addTo(opts.crown, g); }
  if (opts.spire) { const g = new THREE.CylinderGeometry(.4, 2.2, opts.spire, 8); g.translate(cx, y + opts.spire / 2, cz); addTo("steel", g); }
  if (opts.tank) { const g = new THREE.CylinderGeometry(2.6, 2.6, 4.2, 12); g.translate(cx + (opts.tank - .5) * 6, y + 4.6, cz); addTo("tank", g); const l = new THREE.ConeGeometry(2.9, 1.8, 12); l.translate(cx + (opts.tank - .5) * 6, y + 7.6, cz); addTo("tank", l); for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) addTo("dark", plainBox(cx + (opts.tank - .5) * 6 + dx - .15, cx + (opts.tank - .5) * 6 + dx + .15, y, y + 2.5, cz + dz - .15, cz + dz + .15)); }
  TINT = null;
  if (y > 120 && FACADES[style].curtain) { addTo("dark", plainBox(cx - 6, cx + 6, y, y + 5, cz - 5, cz + 5)); }
  OLD = false; CITY.push({ x0, x1, z0, z1, h: y + (opts.spire || 0) * .5, kind: opts.kind || "filler", face: opts.face });
  return { top: y, cx, cz };
}

status("Raising the buildings…");
const labels = [];
const r = rng(2024);
// Avenue buildings.
for (const b of street.buildings) {
  const f = footprint(b);
  const isTank = ["prewar", "brick"].includes(b.style) && b.tiers[b.tiers.length - 1][0] < 120 && r() < .6;
  tower(f.x0, f.x1, f.z0, f.z1, b.tiers, b.style, { roof: b.roof, crown: b.crown, tank: isTank ? r() : 0, kind: "avenue", face: { x: f.face, sx: f.sx } });
  if (b.label) labels.push({ mode: "existing", text: b.label, pos: new THREE.Vector3(f.face + f.sx * 1, Math.min(b.tiers[0][0], 22) + 3, (f.z0 + f.z1) / 2) });
}
// Skyline.
for (const s of street.skyline) {
  tower(s.x - s.w / 2, s.x + s.w / 2, s.z - s.d / 2, s.z + s.d / 2, s.tiers || [[s.h, 0]], s.style, { spire: s.spire, crown: s.crown, kind: "skyline" });
  if (s.label) labels.push({ mode: "existing", text: s.label, pos: new THREE.Vector3(s.x, (s.h + (s.spire || 0)) + 8, s.z), far: true });
}

// The rest of Midtown: generic blocks between the avenues so the city reads as a city from above.
const AVX = [-840, -560, -282, 0, 128, 252, 378, 500, 620];
const occupied = [...street.skyline.map(s => ({ x0: s.x - s.w / 2 - 6, x1: s.x + s.w / 2 + 6, z0: s.z - s.d / 2 - 6, z1: s.z + s.d / 2 + 6 }))];
occupied.push(...TOWERS.map(t => ({ x0: t.plot.x0 - 2, x1: t.plot.x1 + 2, z0: t.plot.z0 - 2, z1: t.plot.z1 + 2 })));
const hit = (x0, x1, z0, z1) => occupied.some(o => x0 < o.x1 && x1 > o.x0 && z0 < o.z1 && z1 > o.z0);
const parkEdge = streetZ(59) - GRID.streetWidth / 2;
for (let n = 30; n < 66; n++) {
  const { z0, z1 } = blockSpan(n); // z1 north (smaller)
  for (let k = 0; k < AVX.length - 1; k++) {
    const ax0 = AVX[k] + 15, ax1 = AVX[k + 1] - 15;
    for (let x = ax0; x < ax1 - 6;) {
      const w = 14 + r() * 22, xx1 = Math.min(ax1, x + w);
      for (const half of [0, 1]) {
        const zz0 = half ? z1 : (z1 + z0) / 2 + 1, zz1 = half ? (z1 + z0) / 2 - 1 : z0;
        const nearFifth = xx1 > -70 && x < 70;
        if (nearFifth && n >= 47 && n <= 61) continue;
        if (x < 0 && zz0 < parkEdge && n >= 59) continue; // Central Park
        if (n >= 58 && n < 59 && x < -14 && xx1 > -190) continue; // Grand Army Plaza and its hotel
        if (hit(x, xx1, zz1 > zz0 ? zz0 : zz1, zz1 > zz0 ? zz1 : zz0)) continue;
        const mid = Math.abs(n - 52) < 10 && Math.abs(x) < 700;
        const nearTowers = (n >= 44 && n <= 48 && x < 60 && xx1 > -260) || (n >= 31 && n <= 36 && x > -320 && x < 220); const h = nearTowers ? 22 + r() * 38 : (mid ? 35 : 22) + Math.pow(r(), 2) * (mid ? 190 : 90);
        const style = ["limestone", "prewar", "brick", "glass", "darkglass", "metal", "brick", "prewar"][Math.floor(r() * 8)];
        tower(x, xx1, Math.min(zz0, zz1), Math.max(zz0, zz1), h > 100 && r() < .5 ? [[h * .5, 0], [h, 3]] : [[h, 0]], style, { tank: ["prewar", "brick"].includes(style) && h < 90 && r() < .4 ? r() : 0 });
      }
      x = xx1 + .5;
    }
  }
}

// Landmarks with their own shapes.
const cathedral = street.landmarks.find(l => l.cathedral);
{
  const { z0, z1 } = blockSpan(cathedral.block), len = z0 - z1;
  const zs = z0 - cathedral.from * len, zn = z0 - cathedral.to * len, x0 = FRONT + 9, x1 = x0 + 100;
  const W = zs - zn, cz = (zs + zn) / 2;
  addTo("cathedral", boxGeo(x0 + 10, x1, 0, 33, zn + 6, zs - 6, false));
  const roofG = new THREE.CylinderGeometry(0.01, (W - 12) / 2 / Math.SQRT1_2 * .74, 1, 4, 1); // pitched nave roof
  { const g = new THREE.BufferGeometry(); const hw = (W - 12) / 2, P = [x0 + 10, 33, cz - hw, x1, 33, cz - hw, x1, 47, cz, x0 + 10, 47, cz, x0 + 10, 33, cz + hw, x1, 33, cz + hw]; g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex([0, 2, 1, 0, 3, 2, 4, 5, 2, 4, 2, 3, 0, 4, 3]); g.computeVertexNormals(); addTo("copper", g.toNonIndexed()); roofG.dispose(); }
  addTo("cathedral", boxGeo(x0 + 70, x0 + 86, 0, 40, zn, zs, false)); // transept
  for (const tz of [zn + 6, zs - 6]) {
    addTo("cathedral", boxGeo(x0, x0 + 14, 0, 70, tz - 7, tz + 7, false));
    const sp = new THREE.ConeGeometry(7.2, 31, 8); sp.translate(x0 + 7, 85.5, tz); addTo("cathedral", sp);
    for (let k = 0; k < 4; k++) { const p = new THREE.ConeGeometry(1, 9, 6); p.translate(x0 + 7 + (k % 2 ? 6.5 : -6.5), 74, tz + (k < 2 ? 6.5 : -6.5)); addTo("cathedral", p); }
  }
  addTo("cathedral", boxGeo(x0, x0 + 12, 0, 38, zn + 13, zs - 13, false));
  for (const [pz, pw, ph] of [[cz, 7, 13], [zn + 6, 4.4, 9], [zs - 6, 4.4, 9]]) { const sh = new THREE.Shape(); sh.moveTo(-pw / 2, 0); sh.lineTo(-pw / 2, ph * .62); sh.quadraticCurveTo(-pw / 2, ph, 0, ph); sh.quadraticCurveTo(pw / 2, ph, pw / 2, ph * .62); sh.lineTo(pw / 2, 0); const pg = new THREE.ShapeGeometry(sh); pg.rotateY(-Math.PI / 2); pg.translate(x0 - .08, .6, pz); addTo("portal", pg); }
  for (let k = 0; k <= 6; k++) { const pz = zn + 13 + k * (W - 26) / 6; const pn = new THREE.ConeGeometry(.7, 6, 6); pn.translate(x0 + .5, 41, pz); addTo("cathedral", pn); addTo("cathedral", boxGeo(x0 - .8, x0 + .6, 0, 38, pz - .6, pz + .6, false)); }
  const gable = new THREE.ConeGeometry((W - 26) / 2 * 1.2, 12, 4); gable.rotateY(Math.PI / 4); gable.scale(.25, 1, 1); gable.translate(x0 + 3, 44, cz); addTo("cathedral", gable);
  const roseTex = (() => { const [c, g] = cnv(256, 256); g.fillStyle = "#2b2f45"; g.fillRect(0, 0, 256, 256); const cols = ["#6b4fc4", "#c43f4f", "#3f7fc4", "#d9a640", "#3fa37a"]; for (let ring = 5; ring > 0; ring--) for (let k = 0; k < 24; k++) { g.fillStyle = cols[(k + ring) % cols.length]; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, ring * 24, k / 24 * Math.PI * 2, (k + .8) / 24 * Math.PI * 2); g.fill(); } g.strokeStyle = "#cfc8b8"; g.lineWidth = 4; for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(k / 12 * Math.PI * 2) * 124, 128 + Math.sin(k / 12 * Math.PI * 2) * 124); g.stroke(); } g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.lineWidth = 8; g.stroke(); return tex(c); })();
  const rose = new THREE.Mesh(new THREE.CircleGeometry(5.5, 40), new THREE.MeshStandardMaterial({ map: roseTex, emissiveMap: roseTex, emissive: 0xffffff, emissiveIntensity: 0.1, roughness: .3 }));
  rose.position.set(x0 - .05, 27, cz); rose.rotation.y = -Math.PI / 2; scene.add(rose); M.rose = rose.material;
  addTo("stone", plainBox(FRONT, x0, 0, .6, zn + 4, zs - 4)); addTo("stone", plainBox(FRONT, x0 - 2, .6, 1.2, zn + 8, zs - 8));
  labels.push({ text: cathedral.label, pos: new THREE.Vector3(x0 + 7, 104, cz) });
  occupied.push({ x0, x1, z0: zn, z1: zs });
}
const cathTex = (() => { const [c, g] = cnv(256, 256), rr = rng(4); g.fillStyle = "#cfcac0"; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, .12, rr); for (let i = 0; i < 4; i++) { const x = 16 + i * 64; g.fillStyle = "#3d4250"; g.beginPath(); g.moveTo(x, 200); g.lineTo(x, 90); g.quadraticCurveTo(x + 16, 40, x + 32, 90); g.lineTo(x + 32, 200); g.fill(); g.fillStyle = "#cfcac0"; g.fillRect(x + 15, 80, 2, 120); } return tex(c); })();
const cathEm = (() => { const [c, g] = cnv(256, 256); g.fillStyle = "#000"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) { const x = 16 + i * 64; g.fillStyle = "#e3b45a"; g.beginPath(); g.moveTo(x, 200); g.lineTo(x, 90); g.quadraticCurveTo(x + 16, 40, x + 32, 90); g.lineTo(x + 32, 200); g.fill(); } return tex(c); })();
const cathMat = new THREE.MeshStandardMaterial({ map: cathTex, emissiveMap: cathEm, emissive: 0xffffff, emissiveIntensity: 0, roughness: .85 });

const stThomas = street.landmarks.find(l => l.church);
{
  const { z0, z1 } = blockSpan(stThomas.block), len = z0 - z1;
  const zs = z0 - stThomas.from * len, zn = z0 - stThomas.to * len, x1 = -FRONT, x0 = x1 - 60;
  addTo("cathedral", boxGeo(x0, x1, 0, 28, zn, zs, false));
  addTo("cathedral", boxGeo(x1 - 14, x1, 0, 52, zn, zn + 14, false));
  const g = new THREE.ConeGeometry(14, 10, 4); g.rotateY(Math.PI / 4); g.scale(1, 1, .5); g.translate(x0 + 30, 33, (zn + zs) / 2); addTo("copper", g);
  labels.push({ text: stThomas.label, pos: new THREE.Vector3(x1 - 7, 60, zn + 7) });
}

// Rockefeller Center Channel Gardens.
const channel = street.landmarks.find(l => l.garden);
{
  const { z0, z1 } = blockSpan(channel.block), len = z0 - z1;
  const zs = z0 - channel.from * len, zn = z0 - channel.to * len, cz = (zs + zn) / 2;
  addTo("stone", plainBox(-150, -FRONT, 0, .12, zn, zs));
  for (let x = -24; x > -110; x -= 14) { addTo("trim", plainBox(x - 5, x, 0, .9, cz - 3.2, cz - 1.2)); addTo("trim", plainBox(x - 5, x, 0, .9, cz + 1.2, cz + 3.2)); addTo("green", plainBox(x - 4.8, x - .2, .9, 1.4, cz - 3.0, cz - 1.4)); addTo("green", plainBox(x - 4.8, x - .2, .9, 1.4, cz + 1.4, cz + 3.0)); }
  addTo("stone", plainBox(-150, -118, -3, .14, cz - 18, cz + 18));
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = -134 + Math.cos(a) * 20, z = cz + Math.sin(a) * 20; addTo("steel", plainBox(x - .1, x + .1, 0, 14, z - .1, z + .1)); }
  labels.push({ text: channel.label, pos: new THREE.Vector3(-40, 12, cz) });
  occupied.push({ x0: -150, x1: -FRONT, z0: zn, z1: zs });
}

// Grand Army Plaza, its fountain, the gilded statue and the château-style hotel.
const plaza = street.landmarks.find(l => l.plaza);
{
  const zs = streetZ(58) - GRID.streetWidth / 2, zn = streetZ(59) + GRID.streetWidth / 2, cz = (zs + zn) / 2;
  addTo("stone", plainBox(-112, -FRONT, 0, .14, zn - 30, zs));
  const fz = zs - 18;
  for (const [rad, y0, y1] of [[9, 0, .8], [4.2, .8, 2.4], [2.6, 2.4, 3.4], [1.2, 3.4, 5.4]]) { const g = new THREE.CylinderGeometry(rad, rad, y1 - y0, 32); g.translate(-60, (y0 + y1) / 2, fz); addTo("trim", g); }
  const water = new THREE.Mesh(new THREE.CircleGeometry(8.4, 32), new THREE.MeshStandardMaterial({ color: 0x5f8fa8, roughness: .05, metalness: .3 })); water.rotation.x = -Math.PI / 2; water.position.set(-60, .82, fz); scene.add(water);
  addTo("stone", plainBox(-63, -57, 0, 4, zn + 16, zn + 24)); const st = new THREE.CylinderGeometry(.9, 1.6, 6, 8); st.translate(-60, 7, zn + 20); addTo("gold", st);
  tower(-178, -112, zn - 4, zs + 4, [[62, 0], [76, 4]], "prewar", { roof: "copper", kind: "skyline" });
  labels.push({ text: plaza.label, pos: new THREE.Vector3(-60, 14, cz) }); labels.push({ mode: "existing", text: "The Plaza", pos: new THREE.Vector3(-112, 30, cz) });
  for (let i = 0; i < 10; i++) treeAt(-25 - (i % 2) * 70, zs - 8 - Math.floor(i / 2) * 11);
}
// Plaza in front of the tower at 59th Street, with the glass cube pavilion.
const cube = street.landmarks.find(l => l.cube);
{
  const zs = streetZ(58) - GRID.streetWidth / 2, zn = streetZ(59) + GRID.streetWidth / 2, cz = (zs + zn) / 2;
  addTo("stone", plainBox(FRONT, FRONT + 48, 0, .3, zn, zs));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshPhysicalMaterial({ color: 0xdfefff, metalness: 0, roughness: .03, transmission: .85, transparent: true, opacity: .38, envMapIntensity: 2 }));
  glass.position.set(FRONT + 24, 5.3, cz); scene.add(glass);
  labels.push({ text: cube.label, pos: new THREE.Vector3(FRONT + 24, 15, cz) });
}

// ---------- streets, pavements, crossings ----------
status("Paving Fifth Avenue…");
const Z_MIN = streetZ(66), Z_MAX = streetZ(30);
{
  const g = new THREE.PlaneGeometry(3000, Z_MAX - Z_MIN + 400); g.rotateX(-Math.PI / 2); g.translate(0, -.02, (Z_MAX + Z_MIN) / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3000 / 14, uv.getY(i) * (Z_MAX - Z_MIN + 400) / 14);
  const m = new THREE.Mesh(g, roadMat); m.receiveShadow = true; scene.add(m);
}
// Pavements on every block (Fifth Avenue frontage and the cross streets), raised 15 cm with a kerb.
function pavement(x0, x1, z0, z1) {
  const g = plainBox(x0, x1, 0, .15, z0, z1); const uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 4, pos.getZ(i) / 4);
  addTo("pave", g);
}
for (let n = 30; n < 66; n++) {
  const { z0, z1 } = blockSpan(n);
  for (let k = 0; k < AVX.length - 1; k++) {
    const ax0 = AVX[k] + KERB, ax1 = AVX[k + 1] - KERB;
    if (ax1 > -200 && ax0 < 200 && n >= 59 && ax0 < 0 && k < 3) { pavement(ax1 - (FRONT - KERB), ax1, z1, z0); continue; }
    pavement(ax0, ax1, z1 + 4.6, z0 - 4.6); // block with its cross-street pavements (cross-street kerb 4.6 m from the building line)
    pavement(ax0, ax0 + (FRONT - KERB), z1, z0); pavement(ax1 - (FRONT - KERB), ax1, z1, z0);
  }
}
// Central Park: lawn, stone wall along Fifth Avenue and a forest of trees.
{
  const z1 = parkEdge, z0 = streetZ(66);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(860, z1 - z0), solid(0x4f7a3a)); lawn.rotation.x = -Math.PI / 2; lawn.position.set(-FRONT - 430, .12, (z0 + z1) / 2); lawn.receiveShadow = true; scene.add(lawn);
  addTo("stone", plainBox(-FRONT - .6, -FRONT, 0, .9, z0, z1 - 4));
  labels.push({ text: "Central Park", pos: new THREE.Vector3(-60, 22, z1 - 40) });
}
// Fifth Avenue 2050: Vaelorin Tower (580 Fifth Avenue) and Thessalune Spire (50 West 47th Street).
const towers = buildTowers(scene, { roof: M.roof, facade(x0, x1, y0, y1, z0, z1, style) { const g = boxGeo(x0, x1, y0, y1, z0, z1, true).toNonIndexed(), n = g.attributes.position.count; g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(.92), 3)); const m = new THREE.Mesh(g, MATS[style]); m.castShadow = m.receiveShadow = true; return m; } });
let showMode = store.get("showcase", "future");
for (const t of TOWERS) labels.push({ text: t.name, pos: new THREE.Vector3((t.plot.x0 + t.plot.x1) / 2, t.id === "spire" ? 48 : 30, (t.plot.z0 + t.plot.z1) / 2) });
// Lane markings, crossings and the 'BUS' lane on the avenue (Fifth Avenue runs south).
{
  const [c, g] = cnv(64, 1024); g.clearRect(0, 0, 64, 1024); g.fillStyle = "rgba(240,240,232,.85)"; g.fillRect(28, 0, 8, 512);
  const dash = tex(c); const mat = new THREE.MeshStandardMaterial({ map: dash, transparent: true, roughness: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const geos = [];
  for (let n = 30; n < 66; n++) {
    const { z0, z1 } = blockSpan(n);
    for (const x of [-5.49, -1.83, 1.83, 5.49]) { const p = new THREE.PlaneGeometry(.6, z0 - z1 - 8); p.rotateX(-Math.PI / 2); p.translate(x, .01, (z0 + z1) / 2); const uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * (z0 - z1 - 8) / 9); geos.push(p); }
  }
  scene.add(new THREE.Mesh(mergeGeometries(geos), mat));
  const zeb = [];
  for (let n = 30; n < 66; n++) {
    const sz = streetZ(n);
    for (const edge of [-1, 1]) { const zc = sz + edge * (GRID.streetWidth / 2 - 2); for (let x = -KERB + .4; x < KERB; x += 1.2) { const p = new THREE.PlaneGeometry(.6, 3.2); p.rotateX(-Math.PI / 2); p.translate(x, .012, zc); zeb.push(p); } }
    for (const sx of [-1, 1]) for (let z = sz - 3.5; z < sz + 3.5; z += 1.2) { const p = new THREE.PlaneGeometry(3.2, .6); p.rotateX(-Math.PI / 2); p.translate(sx * (FRONT + 2), .012, z); zeb.push(p); }
  }
  scene.add(new THREE.Mesh(mergeGeometries(zeb), new THREE.MeshStandardMaterial({ color: 0xe9e7df, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 })));
}

// ---------- shopfronts (the units to rent) ----------
status("Fitting the shopfronts…");
function shopfrontTexture() {
  const [c, g] = cnv(512, 512), rr = rng(12);
  g.fillStyle = "#2c2a27"; g.fillRect(0, 0, 512, 512);
  // stone surround
  g.fillStyle = "#cdbfa5"; g.fillRect(0, 0, 512, 70); g.fillRect(0, 0, 26, 512); g.fillRect(486, 0, 26, 512);
  noise(g, 512, 512, .05, rr);
  const glass = g.createLinearGradient(0, 90, 0, 512); glass.addColorStop(0, "#4b5864"); glass.addColorStop(.5, "#6f7c86"); glass.addColorStop(1, "#3b4148");
  g.fillStyle = glass; g.fillRect(34, 96, 444, 416);
  g.fillStyle = "rgba(255,255,255,.12)"; g.beginPath(); g.moveTo(60, 96); g.lineTo(170, 96); g.lineTo(80, 512); g.lineTo(34, 512); g.fill();
  g.fillStyle = "#1b1c1e"; g.fillRect(34, 300, 444, 4); g.fillRect(254, 96, 5, 416); g.fillRect(200, 300, 110, 212);
  g.fillStyle = "#a88a55"; g.fillRect(250, 390, 3, 40); g.fillRect(258, 390, 3, 40);
  return tex(c);
}
function shopfrontNight() {
  const [c, g] = cnv(512, 512); g.fillStyle = "#000"; g.fillRect(0, 0, 512, 512);
  const l = g.createLinearGradient(0, 96, 0, 512); l.addColorStop(0, "#fff1d0"); l.addColorStop(1, "#d9b77a"); g.fillStyle = l; g.fillRect(34, 96, 444, 416);
  g.fillStyle = "#000"; g.fillRect(34, 300, 444, 4); g.fillRect(254, 96, 5, 416);
  return tex(c);
}
const SHOP_MAT = new THREE.MeshStandardMaterial({ map: shopfrontTexture(), emissiveMap: shopfrontNight(), emissive: 0xffffff, emissiveIntensity: .05, roughness: .25, metalness: .2, envMapIntensity: 1.2 });
const KIND_COL = { property: "#c9a227", shop: "#1f8a5b", storefront: "#6b7280" };
const brands = store.get("brands", {});
const claims = loadClaims();
for (const u of street.units) { const c = claims[u.id]; if (c && c.name && u.kind !== "property") { u.kind = "shop"; u.merchant = { id: "claim-" + u.id, ...c, claimed: true }; } }
// Properties added by owners or agencies in the dashboard (kept in this browser until a server is connected).
for (const c of db.custom()) { const u = street.units.find(x => x.id === c.unitRef); if (!u || u.kind === "property") continue; u.kind = "property"; u.merchant = null; u.property = { ...c, demo: false, frontageM: u.frontageM, depthM: u.depthM, highlights: c.highlights || [] }; }
function brandOf(u) { return brands[u.id] || (u.kind === "shop" ? u.merchant : null); }
function signTexture(u) {
  const [c, g] = cnv(512, 80);
  const brand = brandOf(u);
  g.fillStyle = brand ? brand.bg : u.kind === "property" ? "#fbfaf6" : "#16191d"; g.fillRect(0, 0, 512, 80);
  g.textBaseline = "middle"; g.textAlign = "center";
  if (brand) { g.fillStyle = brand.fg; g.font = "600 40px Georgia, 'Times New Roman', serif"; g.fillText(brand.name.slice(0, 22), 256, 40); }
  else if (u.kind === "property") { g.fillStyle = "#111"; g.font = "700 26px system-ui, sans-serif"; g.fillText(`AVAILABLE PROPERTY · ${u.property.id}`, 256, 30); g.fillStyle = "#c9a227"; g.fillRect(0, 60, 512, 20); g.fillStyle = "#111"; g.font = "600 15px system-ui, sans-serif"; g.fillText("DEMONSTRATION LISTING · DIGITAL VALLEY", 256, 70); }
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
// Shopfront for a vacant property: whitewashed glass and a leasing poster.
const VACANT_MAT = (() => { const [c, g] = cnv(512, 512); g.fillStyle = "#2c2a27"; g.fillRect(0, 0, 512, 512); g.fillStyle = "#cdbfa5"; g.fillRect(0, 0, 512, 70); g.fillRect(0, 0, 26, 512); g.fillRect(486, 0, 26, 512); g.fillStyle = "#e9e7e1"; g.fillRect(34, 96, 444, 416); for (let i = 0; i < 300; i++) { g.strokeStyle = "rgba(255,255,255,.5)"; g.beginPath(); const x = 34 + Math.random() * 444, y = 96 + Math.random() * 416; g.arc(x, y, 8 + Math.random() * 30, 0, Math.PI); g.stroke(); } g.fillStyle = "#1b1c1e"; g.fillRect(254, 96, 5, 416); g.fillStyle = "#111"; g.fillRect(96, 170, 320, 150); g.fillStyle = "#c9a227"; g.fillRect(96, 290, 320, 30); g.fillStyle = "#fff"; g.font = "700 40px system-ui"; g.textAlign = "center"; g.fillText("AVAILABLE", 256, 230); g.font = "500 20px system-ui"; g.fillText("Walk in for a virtual tour", 256, 266); g.fillStyle = "#111"; g.font = "700 16px system-ui"; g.fillText("DEMONSTRATION LISTING", 256, 310); return new THREE.MeshStandardMaterial({ map: tex(c), roughness: .5, emissive: 0xffffff, emissiveMap: tex(c), emissiveIntensity: .05 }); })();
const unitMeshes = [];
for (const u of street.units) {
  const w = u.width - .6, h = 6.2;
  const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * Math.max(1, Math.round(w / 6)));
  const m = new THREE.Mesh(g, u.kind === "property" ? VACANT_MAT : SHOP_MAT);
  m.position.set(u.x - u.sx * .06, h / 2, u.zc); m.rotation.y = -u.sx * Math.PI / 2; m.receiveShadow = true;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w - .8, 8), 1.1), new THREE.MeshStandardMaterial({ map: signTexture(u), emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0, roughness: .5 }));
  sign.position.set(u.x - u.sx * .16, 5.55, u.zc); sign.rotation.y = m.rotation.y; sign.visible = !!brandOf(u) || u.kind === "property";
  const awn = plainBox(-.9, 0, 0, .14, -w / 2, w / 2);
  awn.rotateZ(u.sx * -.18); awn.translate(u.x - u.sx * .02 + (u.sx > 0 ? -.45 : .45), 4.55, u.zc); addTo(u.kind === "property" ? "awnP" : u.kind === "shop" ? "awnA" : "awnB", awn);
  m.userData.unit = sign.userData.unit = u; u.mesh = m; u.sign = sign;
  scene.add(m, sign); unitMeshes.push(m, sign);
}
// Window displays in front of the glass: products for shops, mannequins and plinths for the other storefronts.
const WIN = (() => {
  const vc = [], em = [], gl = [];
  const col = (geo, c) => { geo = geo.index ? geo.toNonIndexed() : geo; const k = new THREE.Color(c); geo.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: geo.attributes.position.count }, () => [k.r, k.g, k.b]).flat(), 3)); for (const a of Object.keys(geo.attributes)) if (!["position", "normal", "uv", "color"].includes(a)) geo.deleteAttribute(a); if (!geo.attributes.uv) geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); vc.push(geo); return geo; };
  const at = (geo, x, y, z) => { geo.translate(x, y, z); return geo; };
  const R = rng(31);
  for (const u of street.units) {
    if (u.kind === "property") continue;
    const cat = u.kind === "shop" ? u.merchant.cat : ["fashion", "lifestyle", "fashion", "accessories"][Math.floor(R() * 4)];
    const xd = u.x - u.sx * .5, n = Math.max(2, Math.round((u.width - 1.6) / 1.6));
    // plinth platform behind the glass
    col(at(new THREE.BoxGeometry(.9, .35, u.width - 1.2), xd, .32, u.zc), 0xf1efe9);
    for (let i = 0; i < n; i++) {
      const z = u.zc - (u.width - 2) / 2 + i * (u.width - 2) / Math.max(1, n - 1);
      if (cat === "fashion" || cat === "department") {
        const c = [0x1f2a44, 0xc9a77c, 0x7a1f2b, 0xe8e2d6, 0x3f5e4a, 0x121417][Math.floor(R() * 6)];
        col(at(new THREE.CylinderGeometry(.03, .03, .5, 8), xd, .75, z), 0x888888);
        col(at(new THREE.CylinderGeometry(.16, .26, .9, 14), xd, 1.35, z), c);
        col(at(new THREE.CylinderGeometry(.2, .16, .5, 14), xd, 2.0, z), c);
        col(at(new THREE.SphereGeometry(.11, 14, 10), xd, 2.42, z), 0xf4f2ee);
      } else if (cat === "jewellery" || cat === "accessories") {
        col(at(new THREE.BoxGeometry(.5, .8, .5), xd, .9, z), 0x16284a);
        if (cat === "jewellery") { col(at(new THREE.LatheGeometry([[0, 0], [.09, 0], [.06, .05], [.05, .2], [.1, .28], [.06, .34], [0, .35]].map(p => new THREE.Vector2(...p)), 16), xd, 1.3, z), 0xf2f0ec); col(at(new THREE.TorusGeometry(.08, .008, 6, 24), xd, 1.52, z), 0xd4af37); }
        else col(at(new THREE.BoxGeometry(.32, .24, .14), xd, 1.42, z), [0x5a3b2a, 0x121417, 0x7a1420][Math.floor(R() * 3)]);
      } else if (cat === "tech") { col(at(new THREE.BoxGeometry(.6, .05, .5), xd, 1.0, z), 0xdddddd); const s2 = new THREE.PlaneGeometry(.6, .4); s2.rotateY(-u.sx * Math.PI / 2); s2.translate(xd - u.sx * .02, 1.35, z); em.push(s2); col(at(new THREE.BoxGeometry(.04, .44, .64), xd + u.sx * .01, 1.35, z), 0x15171a); }
      else if (cat === "shoes") { col(at(new THREE.BoxGeometry(.5, .5 + (i % 2) * .3, .5), xd, .75 + (i % 2) * .15, z), 0xe8e2d6); col(at(new THREE.BoxGeometry(.28, .1, .1), xd, 1.07 + (i % 2) * .3, z), [0x3b2416, 0x121417, 0xf4f4f2][i % 3]); }
      else if (cat === "beauty") { for (let k = 0; k < 3; k++) col(at(new THREE.CylinderGeometry(.05, .06, .22, 12), xd, .62 + .11, z - .15 + k * .15), [0xf4c9b5, 0xb59ad9, 0xe8e2d6][k]); }
      else { col(at(new THREE.LatheGeometry([[0, 0], [.1, 0], [.15, .12], [.1, .3], [.06, .4], [0, .4]].map(p => new THREE.Vector2(...p)), 18), xd, .5, z), [0xa9c4b5, 0xe8e6e0, 0x7a1420][i % 3]); }
    }
    // glass pane in front
    const pane = new THREE.PlaneGeometry(u.width - .9, 4.3); pane.rotateY(-u.sx * Math.PI / 2); pane.translate(u.x - u.sx * 1.0, 2.15, u.zc); gl.push(pane);
  }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45 });
  const mesh = new THREE.Mesh(mergeGeometries(vc), mat); mesh.castShadow = true; scene.add(mesh);
  const glow = new THREE.MeshStandardMaterial({ color: 0, emissive: 0x6fa8ff, emissiveIntensity: .6 });
  if (em.length) scene.add(new THREE.Mesh(mergeGeometries(em), glow));
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xcfe0ee, transparent: true, opacity: .14, roughness: .02, metalness: .9, envMapIntensity: 2, depthWrite: false, side: THREE.DoubleSide });
  scene.add(new THREE.Mesh(mergeGeometries(gl), glassMat));
  return { glow };
})();

// ---------- street furniture ----------
function treeAt(x, z, s = 1) { const t = new THREE.CylinderGeometry(.14 * s, .22 * s, 3.4 * s, 6); t.translate(x, 1.7 * s, z); addTo("bark", t); const c = new THREE.IcosahedronGeometry(2.3 * s, 1); c.scale(1, .82, 1); c.translate(x, 4.6 * s, z); addTo("leaf", c); }
const lampHeads = [];
for (let n = 30; n < 66; n++) {
  const { z0, z1 } = blockSpan(n);
  for (const sx of [-1, 1]) {
    if (sx < 0 && n >= 59) continue;
    for (let z = z1 + 6; z < z0 - 4; z += 26) {
      const x = sx * (KERB + .55);
      addTo("pole", plainBox(x - .1, x + .1, 0, 8.6, z - .1, z + .1)); addTo("pole", plainBox(Math.min(x, x - sx * 1.6), Math.max(x, x - sx * 1.6), 8.4, 8.55, z - .06, z + .06));
      lampHeads.push(new THREE.Vector3(x - sx * 1.6, 8.25, z));
    }
    if (n >= 47 && n <= 58) for (let z = z1 + 13; z < z0 - 6; z += 26) treeAt(sx * (KERB + 1.4), z, .9 + r() * .2);
  }
}
for (let i = 0; i < 700; i++) { const x = -FRONT - 8 - r() * 520, z = parkEdge - 10 - r() * (parkEdge - streetZ(66) - 20); treeAt(x, z, 1.4 + r() * 1.6); }
// Traffic signals and street-name signs at each intersection on Fifth Avenue.
const signals = [];
const nameTex = new Map();
function nameSign(text) { if (nameTex.has(text)) return nameTex.get(text); const [c, g] = cnv(256, 64); g.fillStyle = "#0f6a3c"; g.fillRect(0, 0, 256, 64); g.strokeStyle = "#fff"; g.lineWidth = 3; g.strokeRect(4, 4, 248, 56); g.fillStyle = "#fff"; g.font = "700 34px 'Helvetica Neue', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 128, 34); const t = tex(c); nameTex.set(text, new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); return nameTex.get(text); }
for (let n = 47; n <= 60; n++) {
  const sz = streetZ(n);
  for (const [sx, sz2] of [[1, 1], [-1, -1]]) {
    const x = sx * (KERB + .5), z = sz + sz2 * (GRID.streetWidth / 2 - .5);
    addTo("pole", plainBox(x - .09, x + .09, 0, 5.4, z - .09, z + .09));
    addTo("pole", plainBox(Math.min(x, x - sx * 4.5), Math.max(x, x - sx * 4.5), 5.2, 5.35, z - .07, z + .07));
    const head = new THREE.Group(); head.position.set(x - sx * 4.2, 4.6, z);
    const box = new THREE.Mesh(new THREE.BoxGeometry(.4, 1.25, .4), M.dark); head.add(box);
    const red = new THREE.Mesh(new THREE.CircleGeometry(.12, 12), new THREE.MeshBasicMaterial({ color: 0x330000 })); red.position.set(0, .35, -sz2 * .21); red.rotation.y = sz2 > 0 ? Math.PI : 0;
    const grn = new THREE.Mesh(new THREE.CircleGeometry(.12, 12), new THREE.MeshBasicMaterial({ color: 0x003311 })); grn.position.set(0, -.35, -sz2 * .21); grn.rotation.y = red.rotation.y;
    head.add(red, grn); scene.add(head); signals.push({ red, grn });
    const side = sx > 0 ? "E" : "W";
    const s1 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .4), nameSign("5 Av")); s1.position.set(x, 3.1, z); s1.rotation.y = Math.PI / 2; scene.add(s1);
    const s2 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .4), nameSign(`${side} ${n} St`)); s2.position.set(x, 3.55, z); scene.add(s2);
  }
}

// Flush merged geometry into meshes.
const procedural = [];
Object.keys(FACADES).forEach(k => procedural.push(flush("o_" + k, MATS[k])));
procedural.push(flush("o_roof", M.roof), flush("o_trim", M.trim), flush("o_copper", M.copper), flush("o_gold", M.gold), flush("o_steel", M.steel), flush("o_tank", M.tank), flush("o_dark", M.dark));
flush("roof", M.roof); flush("trim", M.trim); flush("copper", M.copper); flush("gold", M.gold); flush("steel", M.steel); flush("tank", M.tank); flush("dark", M.dark);
// Planet America 2050: every building above, rebuilt as 2050 architecture on the same footprint.
status("Building Planet America 2050…");
const city = buildCity2050(scene, CITY, { renderer, low: LOW });
for (const n of city.names) labels.push({ ...n, mode: "future" });
window.__city = city;
// 2050 street furniture (shown with the 2050 city): lit kerbs, digital wayfinding pylons, transit shelters, digital billboards.
{
  const G = city.group, ledC = new THREE.MeshStandardMaterial({ color: 0x9fe6ff, emissive: 0x5fd0ff, emissiveIntensity: 1.2 }), dark = new THREE.MeshStandardMaterial({ color: 0x14181e, metalness: .7, roughness: .3 });
  const kerb = [], pyl = [];
  for (let n = 30; n < 66; n++) { const { z0, z1 } = blockSpan(n); for (const sx of [-1, 1]) { kerb.push(plainBox(sx * KERB - .06, sx * KERB + .06, .155, .19, z1 + 1, z0 - 1)); } }
  const km = new THREE.Mesh(mergeGeometries(kerb), ledC); G.add(km);
  const pyTex = {}; const pylonTex = n => pyTex[n] ||= (() => { const [c, g] = cnv(128, 384); g.fillStyle = "#0b1220"; g.fillRect(0, 0, 128, 384); g.fillStyle = "#5fd0ff"; g.fillRect(0, 0, 128, 6);
    g.fillStyle = "#fff"; g.font = "700 40px Inter, system-ui, sans-serif"; g.textAlign = "center"; g.fillText(n + "", 64, 70); g.font = "600 20px Inter, system-ui, sans-serif"; g.fillText("STREET", 64, 98);
    g.fillStyle = "#5fd0ff"; g.fillText("5TH AVENUE", 64, 150); g.fillStyle = "#c9d6e6"; g.font = "500 16px Inter, system-ui, sans-serif"; ["Shops ↑", "Fifth Spire ↓", "Transit →"].forEach((t, i) => g.fillText(t, 64, 200 + i * 34)); g.fillStyle = "#e9d8a6"; g.fillText("PLANET AMERICA 2050", 64, 360);
    const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .9, roughness: .2 }); })();
  for (let n = 46; n < 60; n++) for (const sx of [-1, 1]) for (const e of [-1, 1]) {
    const x = sx * (KERB + 1.1), z = streetZ(n) + e * (GRID.streetWidth / 2 + 1.6);
    pyl.push(plainBox(x - .25, x + .25, 0, 2.6, z - .15, z + .15));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.44, 1.32), pylonTex(n)); face.position.set(x, 1.6, z + e * .16); face.rotation.y = e > 0 ? 0 : Math.PI; G.add(face);
  }
  const shel = [], glassS = [];
  for (let n = 46; n < 60; n += 2) { const z = streetZ(n) - 30, x = KERB + 1.6;
    shel.push(plainBox(x - .9, x + 1.3, 2.7, 2.85, z - 4, z + 4)); for (const dz of [-3.8, 3.8]) shel.push(plainBox(x + 1, x + 1.15, 0, 2.7, z + dz - .1, z + dz + .1));
    glassS.push(plainBox(x + 1.15, x + 1.2, .3, 2.6, z - 3.8, z + 3.8)); }
  G.add(new THREE.Mesh(mergeGeometries(pyl), dark), new THREE.Mesh(mergeGeometries(shel), dark), new THREE.Mesh(mergeGeometries(glassS), new THREE.MeshPhysicalMaterial({ color: 0xdfeefa, roughness: .05, transparent: true, opacity: .35 })));
  // digital billboards above some avenue canopies (fictional businesses only)
  const ads = ["DIGITAL VALLEY · FIFTH AVENUE 2050", "THE FIFTH SPIRE · OFFICES FROM $60 A MONTH", "GEM OF TRUST · TAKE THE TEST", "MAISON ONDREVIE · FINE DIAMONDS", "QUELLIX DEVICES · NEW SERIES", "PLANET AMERICA · OPEN FOR BUSINESS"];
  const [ac, ag] = cnv(1024, 1024); ads.forEach((t, i) => { const y = i * 170; const gr = ag.createLinearGradient(0, y, 1024, y + 170); gr.addColorStop(0, ["#0b2a5a", "#2a0b4a", "#0b3a3a", "#1b1b1b", "#0b2545", "#3a1b0b"][i]); gr.addColorStop(1, "#05070c"); ag.fillStyle = gr; ag.fillRect(0, y, 1024, 170);
    ag.fillStyle = "#fff"; ag.font = "700 44px Inter, system-ui, sans-serif"; ag.textAlign = "center"; ag.fillText(t, 512, y + 100); ag.fillStyle = "#5fd0ff"; ag.fillRect(0, y + 160, 1024, 4); });
  const adT = tex(ac); adT.wrapS = adT.wrapT = THREE.RepeatWrapping; const adMat = new THREE.MeshStandardMaterial({ map: adT, emissiveMap: adT, emissive: 0xffffff, emissiveIntensity: 1, roughness: .3 });
  const rr = rng(808); const boards = [];
  for (const b of street.buildings) { if (rr() > .3 || b.block < 46 || b.block > 58) continue; const f = footprint(b), len = f.z1 - f.z0; if (len < 14) continue;
    const g = new THREE.PlaneGeometry(Math.min(16, len - 4), 2.6); const uv = g.attributes.uv; const k = Math.floor(rr() * 6); for (let i = 0; i < uv.count; i++) uv.setY(i, (5 - k + uv.getY(i)) / 6 + .0);
    const m = new THREE.Mesh(g, adMat); m.position.set(f.face - f.sx * .08, 12.5, (f.z0 + f.z1) / 2); m.rotation.y = -f.sx * Math.PI / 2; G.add(m); boards.push(m); }
  city.street = { ledC, adMat, pylons: Object.values(pyTex) };
}
function applyShow(m) { towers.setMode(m); const oldOn = m !== "future" && store.get("base", "official") !== "official" || (m !== "future" && !official); for (const x of procedural) if (x) x.visible = oldOn; city.setVisible(m !== "existing"); if (official) official.group.visible = m !== "future" && store.get("base", "official") === "official"; }
// Official NYC building footprints (data/nyc/footprints.json from tools/import-nyc-gis.mjs), when they have been imported.
let official = null;
fetch("data/nyc/footprints.json").then(r => r.ok ? r.json() : null).then(d => {
  if (!d?.buildings?.length) return;
  const geos = [], mat = new THREE.MeshStandardMaterial({ color: 0xc9c3b8, roughness: .85 }), est = new THREE.MeshStandardMaterial({ color: 0xb59a7a, roughness: .85 });
  const estGeos = [];
  for (const b of d.buildings) {
    if (TOWERS.some(t => { const [x, z] = b.ring[0]; return x > t.plot.x0 && x < t.plot.x1 && z > t.plot.z0 && z < t.plot.z1; })) continue; // the 2050 towers take these plots
    const shape = new THREE.Shape(b.ring.map(([x, z]) => new THREE.Vector2(x, -z)));
    const h = b.heightRoofM > 0 ? b.heightRoofM : 20;
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
    (b.heightEstimated ? estGeos : geos).push(g);
  }
  const grp = new THREE.Group(); grp.name = "official-footprints";
  for (const [list, m] of [[geos, mat], [estGeos, est]]) if (list.length) { const mesh = new THREE.Mesh(mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g)), m); mesh.castShadow = mesh.receiveShadow = true; grp.add(mesh); }
  official = { group: grp, meta: d.meta, count: d.buildings.length }; scene.add(grp); setBase(store.get("base", "official"));
}).catch(() => {});
function setBase(b) {
  if (!official) b = "procedural";
  store.set("base", b); if (official) official.group.visible = b === "official";
  applyShow(showMode);
  document.querySelectorAll("[data-base]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.base === b)));
}
flush("cathedral", cathMat); flush("portal", solid(0x2b2320)); flush("stone", M.stone, { cast: false }); flush("green", M.green);
flush("pave", paveMat, { cast: false }); flush("pole", M.pole);
flush("awnA", solid(0x1f5f45, { roughness: .7 })); flush("awnB", solid(0x3b2f2a, { roughness: .7 })); flush("awnP", solid(0xc9a227, { roughness: .6 }));
flush("bark", solid(0x4a3a2c)); flush("leaf", solid(0x5a8a3c, { roughness: .85, flatShading: true }));
{ const lg = mergeGeometries(lampHeads.map(p => { const g = new THREE.SphereGeometry(.32, 10, 8); g.translate(p.x, p.y, p.z); return g; })); scene.add(new THREE.Mesh(lg, M.lamp)); }
const POOL = (() => { const [c, g] = cnv(128, 128); const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, "rgba(255,214,150,1)"); rg.addColorStop(.45, "rgba(255,190,120,.45)"); rg.addColorStop(1, "rgba(255,180,110,0)"); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4 }); })();
{
  const pools = lampHeads.map(p => { const g = new THREE.PlaneGeometry(16, 16); g.rotateX(-Math.PI / 2); g.translate(p.x, .2, p.z); return g; });
  for (const u of street.units) { const g = new THREE.PlaneGeometry(7, Math.max(6, u.width)); g.rotateX(-Math.PI / 2); g.translate(u.x - u.sx * 3, .19, u.zc); pools.push(g); }
  const m = new THREE.Mesh(mergeGeometries(pools), POOL); m.renderOrder = 2; scene.add(m);
}

// ---------- traffic and people ----------
status("Calling the cabs…");
const LANES = [-6.7, -3.35, 0, 3.35, 6.7]; // five lanes of about 11 ft in the 55 ft roadbed
const traffic = createTraffic(scene, { count: LOW ? 54 : 90, lanes: LANES, zMin: Z_MIN + 150, zMax: Z_MAX - 150, low: LOW });
function pedGeo() {
  const legs = new THREE.CylinderGeometry(.16, .14, .86, 6); legs.translate(0, .43, 0);
  const body = new THREE.CylinderGeometry(.21, .17, .72, 8); body.translate(0, 1.22, 0);
  const head = new THREE.SphereGeometry(.12, 8, 6); head.translate(0, 1.72, 0);
  const col = (g, c) => { g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => c).flat(), 3)); return g.toNonIndexed(); };
  return mergeGeometries([col(legs, [.15, .16, .2]), col(body, [1, 1, 1]), col(head, [.86, .68, .55])]);
}
const PEDS = LOW ? 140 : 260;
const peds = new THREE.InstancedMesh(pedGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), PEDS);
peds.castShadow = true;
const pedState = [];
const COATS = [0x1d2733, 0x4a3b2f, 0x8c2f2f, 0xc9c2b4, 0x2f4f3f, 0x111111, 0x6f6a8a, 0xb5853f];
for (let i = 0; i < PEDS; i++) { peds.setColorAt(i, new THREE.Color(COATS[Math.floor(r() * COATS.length)])); const sx = r() < .5 ? -1 : 1; pedState.push({ x: sx * (KERB + 1.3 + r() * 4.2), z: streetZ(60) + r() * (streetZ(46) - streetZ(60)), dir: r() < .5 ? -1 : 1, v: 1.1 + r() * .5, ph: r() * 6 }); }
scene.add(peds);
const dummy = new THREE.Object3D();

// ---------- light, sky, time of day ----------
const sky = new Sky(); sky.scale.setScalar(15000); scene.add(sky);
const sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.castShadow = true;
sun.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 10, far: 1800 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .6;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x5a5146, .9); scene.add(hemi);
scene.fog = new THREE.Fog(0xc9d6e2, 220, 2100);
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;
const TIMES = {
  day: { elev: 46, az: 215, turb: 5, ray: 1.6, sun: 3.4, hemi: .62, fog: 0xc3d0dc, exp: .66, night: 0 },
  sunset: { elev: 6, az: 248, turb: 9, ray: 2.6, sun: 2.2, hemi: .55, fog: 0xd7b49a, exp: .5, night: .45 },
  night: { elev: -12, az: 248, turb: 2, ray: .3, sun: 0, hemi: .42, fog: 0x141b2a, exp: 1.05, night: 1 },
};
let timeKey = store.get("time", "day");
function setTime(k) {
  timeKey = k; store.set("time", k); const t = TIMES[k];
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - t.elev), THREE.MathUtils.degToRad(t.az));
  const u = sky.material.uniforms; u.turbidity.value = t.turb; u.rayleigh.value = t.ray; u.mieCoefficient.value = .005; u.mieDirectionalG.value = .8; u.sunPosition.value.copy(sunDir);
  sky.visible = k !== "night"; scene.background = k === "night" ? new THREE.Color(0x070b14) : null;
  sun.intensity = k === "night" ? .45 : t.sun; sun.color.set(k === "sunset" ? 0xffb37a : k === "night" ? 0x7f9bd6 : 0xfff4e6); sun.userData.dir = k === "night" ? new THREE.Vector3(-.4, .8, .45).normalize() : sunDir;
  hemi.intensity = t.hemi; hemi.color.set(k === "night" ? 0x5470a8 : 0xcfe3ff);
  scene.fog.color.set(t.fog); renderer.toneMappingExposure = t.exp;
  for (const m of Object.values(MATS)) m.emissiveIntensity = t.night * 1.15;
  if (typeof towers !== "undefined") towers.setNight(t.night); if (typeof city !== "undefined") city.setNight(t.night); if (typeof city !== "undefined" && city.street) { city.street.ledC.emissiveIntensity = .8 + t.night * 2.2; city.street.adMat.emissiveIntensity = .7 + t.night * 1.2; }
  cathMat.emissiveIntensity = t.night * .8; M.rose.emissiveIntensity = .15 + t.night * 1.6;
  SHOP_MAT.emissiveIntensity = .06 + t.night * 1.1; traffic.setNight(t.night); if (typeof WIN !== "undefined") WIN.glow.emissiveIntensity = .2 + t.night * 1.4; POOL.opacity = t.night * .9; M.lamp.emissiveIntensity = .2 + t.night * 3;
  for (const u of street.units) { u.sign.material.emissiveMap = u.sign.material.map; u.sign.material.emissiveIntensity = t.night * .9; u.sign.material.needsUpdate = true; }
  if (envRT) envRT.dispose();
  const envScene = new THREE.Scene();
  if (k === "night") envScene.background = new THREE.Color(0x0b1020); else { const s2 = new Sky(); s2.scale.setScalar(1000); Object.keys(u).forEach(key => s2.material.uniforms[key].value = u[key].value?.clone ? u[key].value.clone() : u[key].value); envScene.add(s2); }
  envRT = pmrem.fromScene(envScene, .02); scene.environment = envRT.texture;
  document.querySelectorAll("[data-time]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.time === k)));
}

// ---------- visitor, camera and movement ----------
const V = { pos: new THREE.Vector3(11.5, 0, 16), heading: 0, speed: 0, path: [], enterOnArrive: null, mode: "walk", person: null, anim: "idle" };
const CAM = { yaw: 0, pitch: .18, dist: 4.2 };
const F = { pos: new THREE.Vector3(), yaw: 0, pitch: -.45 };
let wantView = store.get("view", "third"), view = "first"; // "third" (avatar) or "first" (no avatar)
let avatarChoice = store.get("avatar", 0);
const keys = {};
const inBand = (z, w) => { const n = Math.round(GRID.firstStreet - z / GRID.blockPitch); return Math.abs(z - streetZ(n)) < w; };
function walkable(x, z) {
  if (z > Z_MAX - 60 || z < Z_MIN + 80) return false;
  if (Math.abs(x) <= FRONT - 1.15) return true;
  if (Math.abs(x) < 900 && inBand(z, GRID.streetWidth / 2 - .4)) return true;
  if (z < parkEdge && x < -FRONT && x > -560) return true;
  const s58 = streetZ(58) - GRID.streetWidth / 2, n59 = streetZ(59) + GRID.streetWidth / 2;
  if (z < s58 && z > n59 - 30 && x < -FRONT && x > -111) return true;
  if (z < s58 && z > n59 && x > FRONT && x < FRONT + 47) return Math.hypot(x - FRONT - 24, z - (s58 + n59) / 2) > 7.6;
  { const { z0, z1 } = blockSpan(49), len = z0 - z1, zs = z0 - .38 * len, zn = z0 - .62 * len; if (z < zs && z > zn && x < -FRONT && x > -148) return true; }
  { const { z0, z1 } = blockSpan(50), len = z0 - z1; if (x > FRONT && x < FRONT + 8.6 && z < z0 - .07 * len && z > z0 - .93 * len) return true; }
  return false;
}
const fwdOf = yaw => new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const doorOf = u => new THREE.Vector3(u.x - u.sx * 1.5, 0, u.zc);
// Pathfinding on the avenue: cross Fifth Avenue only at a crosswalk, and keep out of the traffic lanes otherwise.
function route(from, to) {
  if (inside) return [to.clone()];
  const onAve = p => Math.abs(p.x) < FRONT + .5 && !inBand(p.z, GRID.streetWidth / 2);
  const t = to.clone();
  if (Math.abs(t.x) < KERB + .3 && !inBand(t.z, GRID.streetWidth / 2)) t.x = Math.sign(t.x || from.x || 1) * (KERB + 1.4);
  const sideA = Math.sign(from.x || 1), sideB = Math.sign(t.x || 1);
  if (sideA !== sideB && (onAve(from) || onAve(t))) {
    let best = null; for (let n = 40; n <= 62; n++) { const zc = streetZ(n) + (GRID.streetWidth / 2 - 2); const cost = Math.abs(from.z - zc) + Math.abs(t.z - zc); if (!best || cost < best.cost) best = { zc, cost }; }
    return [new THREE.Vector3(sideA * (KERB + 1.2), 0, best.zc), new THREE.Vector3(sideB * (KERB + 1.2), 0, best.zc), t];
  }
  return [t];
}
const marker = new THREE.Mesh(new THREE.RingGeometry(.35, .5, 32), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: .9, depthWrite: false })); marker.rotation.x = -Math.PI / 2; marker.visible = false; scene.add(marker);
function walkTo(p, enterUnit = null) {
  V.path = route(V.pos, p); V.enterOnArrive = enterUnit;
  const last = V.path[V.path.length - 1]; marker.position.set(last.x, (inside ? .02 : .2), last.z); marker.visible = true;
  if (inside) marker.removeFromParent(), interior.scene.add(marker); else if (marker.parent !== scene) { marker.removeFromParent(); scene.add(marker); }
}
function placeVisitor(x, z, faceX, faceZ) { V.pos.set(x, 0, z); V.path = []; marker.visible = false; if (faceX !== undefined) { V.heading = Math.atan2(-(faceX - x), -(faceZ - z)); CAM.yaw = V.heading; } }
// Go anywhere: walk if it is near, otherwise arrive just short of it and walk the last metres.
function goTo(p, enterUnit = null) {
  if (V.mode === "fly") setMode("walk");
  if (inside) exitShop(false);
  const d = Math.hypot(p.x - V.pos.x, p.z - V.pos.z);
  if (d > 140) { const back = Math.sign(V.pos.z - p.z) || 1; placeVisitor(p.x, p.z + back * 10, p.x, p.z); }
  walkTo(p, enterUnit);
}

addEventListener("keydown", e => {
  if (e.target.closest("input,textarea,select")) return;
  keys[e.code] = true;
  if (e.code === "KeyE" && doorPrompt) enterUnit(doorPrompt);
  if (e.code === "Escape") { if (closeTop()) return; if (inside) exitShop(); }
  if (e.code === "KeyM") toggleMap();
  if (e.code === "KeyF" && !inside) setMode(V.mode === "walk" ? "fly" : "walk");
});
addEventListener("keyup", e => { keys[e.code] = false; });
addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
let drag = null;
canvas.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", e => {
  if (drag && drag.id === e.pointerId) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
    if (V.mode === "fly") { F.yaw -= dx * .004; F.pitch = Math.max(-1.4, Math.min(.6, F.pitch - dy * .0035)); }
    else { CAM.yaw -= dx * .005; CAM.pitch = Math.max(view === "first" ? -1.1 : -.25, Math.min(1.2, CAM.pitch + dy * .004 * (view === "first" ? -1 : 1))); }
  } else hover(e);
});
canvas.addEventListener("pointerup", e => { if (drag && drag.moved < 6) pick(e); drag = null; });
canvas.addEventListener("wheel", e => { e.preventDefault(); if (V.mode === "fly") F.pos.addScaledVector(new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(F.pitch, F.yaw, 0, "YXZ")), -e.deltaY * .25); else zoom(e.deltaY * .004); }, { passive: false });
function zoom(k) { if (view === "first") { if (k > 0 && V.person) setView("third"); return; } CAM.dist = Math.max(1.6, Math.min(16, CAM.dist * (1 + k))); if (CAM.dist <= 1.62 && k < 0) setView("first"); }
let pinch = null;
canvas.addEventListener("touchstart", e => { if (e.touches.length === 2) pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); }, { passive: true });
canvas.addEventListener("touchmove", e => { if (pinch && e.touches.length === 2) { const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); zoom((pinch - d) * .004); pinch = d; } }, { passive: true });
canvas.addEventListener("touchend", () => { pinch = null; }, { passive: true });
const joy = { x: 0, y: 0 };
{
  const pad = $("#stJoy"), knob = pad.querySelector("i"); let id = null, cx = 0, cy = 0;
  pad.addEventListener("pointerdown", e => { id = e.pointerId; pad.setPointerCapture(id); const b = pad.getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2; move(e); });
  const move = e => { if (e.pointerId !== id) return; let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy), m = 44; if (d > m) { dx *= m / d; dy *= m / d; } joy.x = dx / m; joy.y = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; };
  pad.addEventListener("pointermove", move);
  const end = e => { if (e.pointerId !== id) return; id = null; joy.x = joy.y = 0; knob.style.transform = ""; };
  pad.addEventListener("pointerup", end); pad.addEventListener("pointercancel", end);
}
function setMode(m) {
  V.mode = m; $("#stMode").textContent = m === "walk" ? "Fly over" : "Back to street";
  if (m === "fly") { F.pos.set(V.pos.x + 40, 90, V.pos.z + 120); F.yaw = 0; F.pitch = -.45; }
  hint();
}
function setView(v, persist = true) {
  if (persist) { wantView = v; store.set("view", v); }
  view = v === "third" && !V.person ? "first" : v;
  if (V.person) V.person.group.visible = view === "third";
  if (view === "third") CAM.dist = Math.max(CAM.dist, 3.2);
  CAM.pitch = view === "third" ? .18 : 0;
  $("#stView").value = view === "first" ? "none" : String(avatarChoice); hint();
}
function hint() {
  $("#stHint").textContent = V.mode === "fly" ? "W A S D to fly · Q / E to rise and sink · drag to look · scroll to move" :
    inside ? "Click the floor to walk · drag to look around · scroll to zoom · Esc to leave" :
    "Click the pavement to walk there · click a shop to go in · drag to look · scroll to zoom · M for the map";
}

// ---------- picking ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitPt = new THREE.Vector3();
function aim(e) { const b = canvas.getBoundingClientRect(); ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
function unitAt(e) { aim(e); ray.far = 260; const h = ray.intersectObjects(unitMeshes, false)[0]; return h ? h.object.userData.unit : null; }
function productAt(e) { aim(e); ray.far = 30; const h = ray.intersectObjects(interior.pickables, true)[0]; if (!h) return null; let o = h.object; while (o && !o.userData.product) o = o.parent; return o?.userData.product || null; }
function hover(e) { canvas.style.cursor = (inside?.tower ? towerPickAt(e) : inside ? productAt(e) : unitAt(e)) ? "pointer" : "grab"; }
function pick(e) {
  if (V.mode === "fly") return;
  if (inside?.tower) { const k = towerPickAt(e); if (k) { towerPick(k); return; } if (inspect) { setInspect(null); return; } aim(e); if (ray.ray.intersectPlane(ground, hitPt) && interior.walkable(hitPt.x, hitPt.z)) walkTo(hitPt.clone()); return; }
  if (inside) { const p = productAt(e); if (p) { openProduct(p); return; } aim(e); if (ray.ray.intersectPlane(ground, hitPt) && interior.walkable(hitPt.x, hitPt.z)) walkTo(hitPt.clone()); return; }
  const u = unitAt(e);
  if (u) { openUnit(u); if (u.kind !== "storefront") walkTo(doorOf(u), u); else walkTo(doorOf(u)); return; }
  aim(e);
  if (ray.ray.intersectPlane(ground, hitPt) && hitPt.distanceTo(V.pos) < 160) { const p = hitPt.clone(); if (!walkable(p.x, p.z)) p.x = Math.sign(p.x) * Math.min(Math.abs(p.x), FRONT - 1.3); if (walkable(p.x, p.z)) walkTo(p); }
}

// ---------- panels ----------
const panel = $("#stPanel");
function showPanel(html, wide = false) { panel.innerHTML = `<button class="st-x" aria-label="Close" data-close>×</button>` + html; panel.hidden = false; panel.classList.toggle("wide", wide); panel.querySelector("[data-close]").onclick = () => { panel.hidden = true; if (inspect) setInspect(null); }; panel.scrollTop = 0; return panel; }
function closeTop() { for (const id of ["#stModal", "#stPanel", "#stMap", "#stAsk"]) { const el = $(id); if (el && !el.hidden) { el.hidden = true; return true; } } return false; }
function modal(html) { const m = $("#stModal"); m.querySelector(".st-modal-body").innerHTML = html; m.hidden = false; return m; }
$("#stModal").addEventListener("click", e => { if (e.target.id === "stModal" || e.target.closest("[data-mclose]")) $("#stModal").hidden = true; });
const fmtArea = m2 => `${m2.toLocaleString("en-US")} m² · ${sqft(m2).toLocaleString("en-US")} sq ft`;

function propertyHTML(u) {
  const p = u.property, rf = p.rent ? rentFigures(p) : null, demo = p.demo, est = demo ? "Estimated" : p.verified ? "Verified" : "Unverified", money_ = demo ? "Illustrative" : p.verified ? "Verified" : "Unverified";
  const row = (k, v, tag, wide) => `<div${wide ? ' class="w"' : ""}><dt>${k}${tag ? ` <em class="st-tag ${tag === "Verified" ? "ok" : ""}">${tag}</em>` : ""}</dt><dd>${v}</dd></div>`;
  return `<p class="st-kicker">Property ${esc(p.id)} <span class="st-badge" style="background:${KIND_COL.property};color:#1a1408">${demo ? "Demonstration listing" : esc(p.availability || "Listed")}</span></p>
    <h2>${esc(p.building)}</h2><p class="st-sub">${esc(p.unitNo)} · ${esc(p.address)}</p>
    <p class="st-note">${demo ? esc(DEMO_NOTE) + " Dimensions are estimated from the 3D model; money figures are illustrative." : `Listed by ${esc(p.owner)} in the Digital Valley dashboard. ${p.verified ? "The lister confirmed the details are accurate." : "Details have not been confirmed by the lister."} The 3D shell uses the model's frontage and depth.`}</p>
    <div class="st-row"><button class="st-btn pri" data-a="tour">Take the virtual tour</button><button class="st-btn" data-a="concept">Preview a future business</button><button class="st-btn" data-a="plan">Floor plan</button></div>
    <dl class="st-facts">${row("Available floor area", fmtArea(p.areaM2), est)}${row("Frontage", `${p.frontageM} m`, "Estimated")}${row("Ceiling height", `${p.ceilingM} m`, est)}${row("Floors", p.floors === 2 ? "Ground + lower level" : "Ground floor")}
      ${row("Rent", rf ? `${usd(rf.monthly)} a month<br><small>${rateText(p.rent.perSqFtYear)} · $60 per 600 sq ft</small>` : "Not published", rf ? money_ : "")}${row("Service charge", p.serviceCharge ? (p.serviceCharge.perSqFtYear ? `${usd(p.serviceCharge.perSqFtYear)} / sq ft / year` : "Included in the rent") : "Not published", p.serviceCharge ? money_ : "")}
      ${row("Lease terms", esc(p.lease), demo ? "Illustrative" : "", 1)}${row("Condition", esc(p.condition), "", 1)}${row("Owner", esc(p.owner), "", 1)}${row("Agency", esc(p.agency), "", 1)}${row("Status", demo ? "Demonstration: not a real listing" : esc(p.availability || "Not stated"), "", 1)}${row("Contact", `${esc(p.contact.name)}<br><small>${esc(p.contact.email)} · ${esc(p.contact.phone)}</small>`, "", 1)}</dl>
    <ul class="st-list">${p.highlights.map(h => `<li>${esc(h)}</li>`).join("")}</ul>
    ${p.photos?.length ? `<div class="st-photos">${p.photos.map(src => `<img alt="Property photograph" src="${esc(src)}">`).join("")}</div>` : `<p class="st-note">Photographs and documents: none supplied${demo ? " for this demonstration" : ""}. Property owners add them in the dashboard.</p>`}
    <div class="st-row"><button class="st-btn pri" data-a="enquire">Leasing enquiry</button><button class="st-btn" data-a="viewing">Request a viewing</button><a class="st-btn" href="dashboard.html">Owner dashboard</a></div>
    <form class="st-form" data-f="enquire" hidden><h3>Leasing enquiry · ${esc(p.id)}</h3>
      <label>Your name<input name="name" required autocomplete="name"></label><label>Company or brand<input name="company" required autocomplete="organization"></label><label>Email<input name="email" type="email" required autocomplete="email"></label><label>Phone (optional)<input name="phone" autocomplete="tel"></label>
      <label>Intended use<select name="use">${Object.entries(TEMPLATES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label><label>Message<textarea name="message" rows="3" placeholder="Opening date, budget, questions…"></textarea></label>
      <div class="st-row"><button class="st-btn pri">Send to the leasing desk</button></div></form>
    <form class="st-form" data-f="viewing" hidden><h3>Request a viewing · ${esc(p.id)}</h3>
      <label>Your name<input name="name" required autocomplete="name"></label><label>Email<input name="email" type="email" required autocomplete="email"></label><label>Preferred date<input name="date" type="date" required></label><label>Viewing type<select name="type"><option>In person</option><option>Guided virtual tour</option></select></label>
      <div class="st-row"><button class="st-btn pri">Request the viewing</button></div></form>
    <p class="st-done" hidden></p>`;
}
function wireProperty(el, u) {
  const p = u.property, show = f => el.querySelectorAll(".st-form").forEach(x => x.hidden = x.dataset.f !== f);
  const done = t => { show(""); const d = el.querySelector(".st-done"); d.textContent = t; d.hidden = false; };
  el.querySelector('[data-a="tour"]').onclick = () => { panel.hidden = true; inside && inside.unit === u ? setInteriorMode("vacant") : goTo(doorOf(u), u); };
  el.querySelector('[data-a="concept"]').onclick = () => { panel.hidden = true; if (inside && inside.unit === u) setInteriorMode("concept"); else { pendingMode = "concept"; goTo(doorOf(u), u); } };
  el.querySelector('[data-a="plan"]').onclick = () => floorPlan(u);
  el.querySelector('[data-a="enquire"]').onclick = () => show("enquire");
  el.querySelector('[data-a="viewing"]').onclick = () => show("viewing");
  el.querySelector('[data-f="enquire"]').onsubmit = e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); db.addEnquiry({ property: p.id, ...f, concept: db.concepts()[p.id] || null }); db.track(p.id, "enquiries"); done("Thank you. Your enquiry is saved for the leasing desk and appears in the owner dashboard. This demo has no email connection, so nothing has been sent to anyone yet."); };
  el.querySelector('[data-f="viewing"]').onsubmit = e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); db.addViewing({ property: p.id, ...f }); db.track(p.id, "viewings"); done("Viewing request saved for the leasing desk (shown in the owner dashboard). It is not confirmed until the agent replies; no message has been sent yet."); };
}
function openUnit(u) {
  if (u.kind === "property") { db.track(u.property.id, "views"); const el = showPanel(propertyHTML(u)); wireProperty(el, u); return; }
  if (u.kind === "shop") {
    const m = u.merchant, items = productsFor(m);
    const el = showPanel(`<p class="st-kicker">${esc(CAT_SHORT[m.cat])} · ${esc(u.id)}</p><h2 style="font-family:Georgia,serif">${esc(m.name)}</h2><p class="st-sub">${esc(m.tagline || "")} · ${esc(u.where)}</p>
      ${m.claimed ? `<p class="st-note">Store set up in the merchant dashboard (saved in this browser).</p>` : `<p class="st-note">Placeholder business for the demonstration: an invented brand, not a real company. Prices are placeholders and there is no checkout.</p>`}
      <div class="st-row"><button class="st-btn pri" data-a="in">Walk in</button>${m.id === "maison-aurelle" ? `<a class="st-btn gold" href="diamonds.html?from=${encodeURIComponent(u.id)}">Diamond Atelier · 3D diamonds</a>` : ""}</div>
      <div class="st-grid">${items.slice(0, 6).map((p, i) => `<button class="st-prod" data-i="${i}"><img alt="" src="${p.image || productImage(p, 160)}"><b>${esc(p.name)}</b><small>${money(p.price)}</small></button>`).join("")}</div>`);
    el.querySelector('[data-a="in"]').onclick = () => { panel.hidden = true; goTo(doorOf(u), u); };
    el.querySelectorAll("[data-i]").forEach(b => b.onclick = () => openProduct(items[+b.dataset.i]));
    return;
  }
  const el = showPanel(`<p class="st-kicker">Storefront ${esc(u.id)}</p><h2>${esc(u.where)}</h2><p class="st-note">A storefront in the 3D model with no business or listing attached. Property owners can list a real unit in the dashboard; merchants can claim a store there.</p>
    <dl class="st-facts"><div><dt>Frontage (model)</dt><dd>${u.frontageM} m</dd></div><div><dt>Depth (model)</dt><dd>${u.depthM} m</dd></div></dl><div class="st-row"><a class="st-btn pri" href="dashboard.html">Open the dashboard</a></div>`);
}
function openProduct(p) {
  db.track(p.merchantId || "shop", "product-views");
  const avail = p.availability && p.availabilityVerified ? esc(p.availability) : p.availability ? `${esc(p.availability)} <em class="st-tag">Reported by the merchant, not verified</em>` : "Not verified";
  const mEl = modal(`<div class="st-product">${p.image ? `<img alt="${esc(p.name)}" src="${esc(p.image)}">` : `<div class="st-p3d" role="img" aria-label="3D view of ${esc(p.name)}. Drag to turn, scroll to zoom."></div>`}<div>
    <p class="st-kicker">${esc(p.merchant)} · ${esc(CAT_SHORT[p.cat] || "")}</p><h2>${esc(p.name)}</h2><p class="st-price">${money(p.price)}${p.sample ? ' <em class="st-tag">Placeholder price</em>' : ""}</p>
    <p>${esc(p.desc)}</p><dl class="st-facts"><div><dt>Merchant</dt><dd>${esc(p.merchant)}</dd></div><div><dt>Availability</dt><dd>${avail}</dd></div></dl>
    ${p.checkoutUrl && /^https:\/\//.test(p.checkoutUrl) ? `<a class="st-btn pri" href="${esc(p.checkoutUrl)}" target="_blank" rel="noopener noreferrer">Buy from ${esc(p.merchant)} ↗</a><p class="st-note">You will complete the purchase on the merchant's own site. Digital Valley does not take payment.</p>` : `<button class="st-btn" disabled>Checkout not connected</button><p class="st-note">${p.sample ? "This is a placeholder product from an invented business, so it cannot be bought." : "The merchant has not connected a checkout link yet."}</p>`}
    <div class="st-row"><button class="st-btn" data-mclose>Close</button></div></div></div>`);
  const v3 = mEl.querySelector(".st-p3d"); if (v3) { try { mountViewer(v3, p); } catch (e) { v3.outerHTML = `<img alt="" src="${flatImage(p, 480)}">`; } }
}
function floorPlan(u) {
  if (u.property?.plan) { modal(`<h2>Floor plan · ${esc(u.property.id)}</h2><img class="st-plan" alt="Floor plan supplied by the lister" src="${esc(u.property.plan)}"><p class="st-note">Supplied by the lister.</p><div class="st-row"><button class="st-btn" data-mclose>Close</button></div>`); return; }
  const W = u.frontageM, D = u.depthM, c = document.createElement("canvas"); c.width = 900; c.height = 640; const g = c.getContext("2d");
  const s = Math.min(760 / W, 520 / D), ox = (900 - W * s) / 2, oy = 60;
  g.fillStyle = "#fbfaf6"; g.fillRect(0, 0, 900, 640); g.strokeStyle = "#1b1b1b"; g.lineWidth = 8; g.strokeRect(ox, oy, W * s, D * s);
  g.strokeStyle = "#fbfaf6"; g.lineWidth = 10; g.beginPath(); g.moveTo(ox + W * s * .38, oy + D * s); g.lineTo(ox + W * s * .62, oy + D * s); g.stroke();
  g.strokeStyle = "#5b88c7"; g.lineWidth = 3; g.beginPath(); g.moveTo(ox, oy + D * s); g.lineTo(ox + W * s, oy + D * s); g.stroke();
  g.fillStyle = "#9aa0a6"; for (let z = D - 6.5; z > 1.5; z -= 6.5) for (const x of W > 11 ? [W / 3, 2 * W / 3] : [W / 2]) g.fillRect(ox + x * s - 7, oy + z * s - 7, 14, 14);
  if (u.floors === 2) { g.strokeStyle = "#1b1b1b"; g.lineWidth = 2; g.strokeRect(ox + 10, oy + 10, 1.4 * s, 3.2 * s); for (let k = 1; k < 8; k++) { g.beginPath(); g.moveTo(ox + 10, oy + 10 + k * 3.2 * s / 8); g.lineTo(ox + 10 + 1.4 * s, oy + 10 + k * 3.2 * s / 8); g.stroke(); } }
  g.fillStyle = "#1b1b1b"; g.font = "600 22px system-ui"; g.textAlign = "center";
  g.fillText(`${W} m frontage (Fifth Avenue)`, 450, oy + D * s + 40); g.save(); g.translate(ox - 26, oy + D * s / 2); g.rotate(-Math.PI / 2); g.fillText(`${D} m depth`, 0, 0); g.restore();
  g.font = "500 17px system-ui"; g.fillText(`${u.property?.id || u.id} · ${fmtArea(u.property?.areaM2 || u.areaM2)} · plan estimated from the 3D model, not a survey`, 450, 30);
  g.fillText("Entrance", ox + W * s / 2, oy + D * s - 14);
  modal(`<h2>Floor plan · ${esc(u.property?.id || u.id)}</h2><img class="st-plan" alt="Floor plan of ${esc(u.property?.id || u.id)}: ${W} m frontage by ${D} m depth" src="${c.toDataURL()}"><p class="st-note">Columns and stair are indicative. A measured survey from the owner replaces this plan when supplied.</p><div class="st-row"><button class="st-btn" data-mclose>Close</button></div>`);
}

// ---------- inside a unit ----------
const shopInterior = createInterior(renderer), towerInterior = createTowerInterior(renderer);
let interior = shopInterior;
let inside = null, pendingMode = null;
const STREET_SCENE = scene;
function enterUnit(u) {
  if (u.tower) { enterTower(u.tower, 1); return; }
  if (u.kind === "storefront") { openUnit(u); return; }
  doorPrompt = null; panel.hidden = true;
  const saved = { x: doorOf(u).x, z: doorOf(u).z, heading: u.sx > 0 ? Math.PI / 2 * -1 + Math.PI : Math.PI / 2 };
  inside = { unit: u, saved, mode: null, opts: null };
  if (u.kind === "shop") buildInside({ mode: "shop", template: u.merchant.cat, merchant: u.merchant });
  else { const c = db.concepts()[u.property.id]; buildInside(pendingMode === "concept" ? (c || { mode: "concept", template: "fashion", style: "luxurious", floor: "marble", lighting: "premium", name: "Your brand here" }) : { mode: "vacant" }); db.track(u.property.id, "tours"); }
  pendingMode = null;
  document.body.classList.add("inside"); renderInsideBar(); hint();
  if (kit && !interior.hasRealHost) interior.useRealHost(makePerson(kit, 2)); interior.greet();
  if (V.person) { V.person.group.removeFromParent(); interior.scene.add(V.person.group); }
  marker.removeFromParent(); interior.scene.add(marker); marker.visible = false;
}
function buildInside(opts) {
  const r = interior.build(inside.unit, opts); inside.mode = opts.mode; inside.opts = opts;
  V.pos.set(r.start.x, 0, r.start.z); V.heading = 0; CAM.yaw = 0; V.path = [];
  if (opts.mode === "concept") db.saveConcept(inside.unit.property.id, opts);
}
function setInteriorMode(m) { if (!inside || inside.unit.kind !== "property") return; const c = db.concepts()[inside.unit.property.id]; const keep = V.pos.clone(), yaw = CAM.yaw, h = V.heading; buildInside(m === "vacant" ? { mode: "vacant" } : (c || { mode: "concept", template: "fashion", style: "luxurious", floor: "marble", lighting: "premium", name: "Your brand here" })); V.pos.copy(keep); CAM.yaw = yaw; V.heading = h; renderInsideBar(); }
function exitShop(reopen = true) {
  if (inside?.tower) { if (inspect) setInspect(null); const t = inside.tower, a = towerDoor(t); inside = null; interior = shopInterior; if (V.person) { V.person.group.removeFromParent(); STREET_SCENE.add(V.person.group); } marker.removeFromParent(); STREET_SCENE.add(marker); marker.visible = false; placeVisitor(a.x, a.z + t.entrance.dir * 2.5, a.x, a.z - t.entrance.dir * 10); document.body.classList.remove("inside"); $("#stIn").hidden = true; hint(); if (reopen) openShowcase(t.id); return; }
  if (!inside) return; const u = inside.unit, s0 = inside.saved; inside = null;
  if (V.person) { V.person.group.removeFromParent(); STREET_SCENE.add(V.person.group); }
  marker.removeFromParent(); STREET_SCENE.add(marker); marker.visible = false;
  placeVisitor(s0.x - u.sx * 1.2, s0.z); V.heading = u.sx > 0 ? Math.PI / 2 : -Math.PI / 2; CAM.yaw = V.heading;
  document.body.classList.remove("inside"); $("#stIn").hidden = true; hint();
  if (reopen) openUnit(u);
}
function renderInsideBar() {
  if (inside.tower) { renderTowerBar(); return; }
  const u = inside.unit, bar = $("#stIn"); bar.hidden = false;
  if (u.kind === "shop") {
    bar.innerHTML = `<p><b>${esc(u.merchant.name)}</b> · ${esc(CAT_SHORT[u.merchant.cat])} · click a product to see it</p><div class="st-row"><button class="st-btn" data-b="list">All products</button><button class="st-btn pri" data-b="exit">Back to Fifth Avenue</button></div>`;
    bar.querySelector('[data-b="list"]').onclick = () => openUnit(u);
  } else {
    const p = u.property, concept = inside.mode === "concept", o = inside.opts || {};
    bar.innerHTML = `<div class="st-row st-inrow"><b>${esc(p.id)}</b><div class="st-seg" role="group" aria-label="Viewing mode"><button class="st-btn sm" data-m="vacant" aria-pressed="${!concept}">A · Vacant property</button><button class="st-btn sm" data-m="concept" aria-pressed="${concept}">B · Future business</button></div>${concept ? `<span class="st-pill gold">Visual concept</span>` : `<span class="st-pill">As it is today</span>`}</div>
      ${concept ? `<form class="st-design" data-f="design"><select name="t" aria-label="Business type">${Object.entries(TEMPLATES).map(([k, v]) => `<option value="${k}" ${o.template === k ? "selected" : ""}>${v}</option>`).join("")}</select><input name="q" placeholder="Or describe it: a luxury Italian boutique with a marble floor" aria-label="Describe your shop"><button class="st-btn pri">Design it</button></form><p class="st-design-note"></p>` : ""}
      <div class="st-row"><button class="st-btn sm" data-b="plan">Floor plan</button><button class="st-btn sm" data-b="details">Property details</button><button class="st-btn sm pri" data-b="enquire">Leasing enquiry</button><button class="st-btn sm" data-b="exit">Leave</button></div>`;
    bar.querySelectorAll("[data-m]").forEach(b => b.onclick = () => setInteriorMode(b.dataset.m));
    const sel = bar.querySelector('select[name="t"]'); if (sel) sel.onchange = () => { const keep = V.pos.clone(); buildInside({ ...inside.opts, mode: "concept", template: sel.value }); V.pos.copy(keep); renderInsideBar(); db.track(p.id, "concepts"); };
    const f = bar.querySelector('[data-f="design"]');
    if (f) f.onsubmit = e => { e.preventDefault(); const q = new FormData(f).get("q"); if (!String(q).trim()) { sel.onchange(); return; } const { opts, notes } = designParse(String(q), inside.opts?.mode === "concept" ? inside.opts : {}); const keep = V.pos.clone(); buildInside(opts); V.pos.copy(keep); renderInsideBar(); db.track(p.id, "concepts"); const n = $("#stIn .st-design-note"); n.textContent = notes.join(" ") + " " + designExplain(u, opts); };
    bar.querySelector('[data-b="plan"]').onclick = () => floorPlan(u);
    bar.querySelector('[data-b="details"]').onclick = () => openUnit(u);
    bar.querySelector('[data-b="enquire"]').onclick = () => { openUnit(u); panel.querySelector('[data-a="enquire"]').click(); };
  }
  bar.querySelector('[data-b="exit"]').onclick = () => exitShop();
}

// ---------- Fifth Avenue 2050: real estate showcase, tower lobbies, elevators and floors ----------
const towerDoor = t => new THREE.Vector3(t.entrance.x, 0, t.entrance.z + t.entrance.dir * 1.6);
let split = .5;
function setShowMode(m) {
  showMode = m; store.set("showcase", m); applyShow(m); $("#stSplit").hidden = m !== "compare";
  document.querySelectorAll("[data-show]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.show === m)));
}
const SHOW_LABEL = { existing: "Existing New York", future: "Digital Valley 2050", compare: "Transformation comparison" };
function openShowcase(id = "aurum") {
  const t = TOWERS.find(x => x.id === id), fp = footprintOf(t), typ = plateOf(t, Math.round(t.floors * .6));
  const el = showPanel(`<h2>Real estate showcase · Fifth Avenue 2050</h2>
    <div class="st-seg">${TOWERS.map(x => `<button class="st-btn" data-tw="${x.id}" aria-pressed="${x.id === id}">${esc(x.name)}</button>`).join("")}</div>
    <div class="st-seg" role="group" aria-label="View">${Object.entries(SHOW_LABEL).map(([k, v]) => `<button class="st-btn sm" data-show="${k}" aria-pressed="${showMode === k}">${v}</button>`).join("")}</div>
    <div class="st-seg" role="group" aria-label="Real-world base"><button class="st-btn sm" data-base="official" aria-pressed="${!!official && store.get("base", "official") === "official"}" ${official ? "" : "disabled"}>Official NYC footprints${official ? ` (${official.count})` : " · not imported yet"}</button><button class="st-btn sm" data-base="procedural" aria-pressed="${!official || store.get("base", "official") !== "official"}">Estimated model</button></div>
    <p class="st-note">Switching views keeps you exactly where you are. The comparison splits the screen: existing reference massing on the left, the 2050 design on the right.</p>
    <h3>${esc(t.name)}</h3><p><b>${esc(t.tagline)}</b></p>
    <dl class="st-dl"><dt>Address</dt><dd>${esc(t.address)} (${esc(t.addressAlt)})</dd><dt>Existing building</dt><dd>${esc(t.reference)}</dd>
      <dt>Floors</dt><dd>${t.floors} floors as briefed · ${esc(t.floorsPublished)}</dd><dt>Area</dt><dd>${esc(t.rsf)}</dd>
      <dt>Plot (estimate)</dt><dd>${fp.w.toFixed(1)} m × ${fp.d.toFixed(1)} m · ${fp.m2.toLocaleString("en-US")} m² (${sqftOf(fp.m2).toLocaleString("en-US")} sq ft)</dd>
      <dt>Typical tower floor (estimate)</dt><dd>${typ.w} m × ${typ.d} m · ${typ.m2.toLocaleString("en-US")} m² (${sqftOf(typ.m2).toLocaleString("en-US")} sq ft)</dd>
      <dt>Height in the model</dt><dd>about ${Math.round(t.floors * t.floorHeight)} m (${t.floorHeight} m per floor, estimate)</dd></dl>
    ${t.id === "spire" ? (() => { const P = programmeOf(t), n = v => v.toLocaleString("en-US"); return `<h3>Programme (from the 3D model)</h3><table class="st-pk"><tbody><tr><td>Private offices</td><td>${n(P.officeCount)} × 600 sq ft</td><td>${n(P.offices)} sq ft</td></tr><tr><td>Rent</td><td>$60 a month per 600 sq ft</td><td>$0.10 / sq ft / month</td></tr><tr><td>Landmark showrooms (double height)</td><td>${P.showroomCount}</td><td>${n(P.showrooms)} sq ft</td></tr><tr><td>Mega offices (full and half floors)</td><td>${P.megaCount} suites</td><td>${n(P.mega)} sq ft</td></tr><tr><td>Owners' club, salons, sky lounge</td><td>floors 81–86</td><td>${n(P.sky)} sq ft</td></tr><tr><td>Gross floor area (model)</td><td>102 floors</td><td>${n(P.gross)} sq ft</td></tr></tbody></table><p class="st-note">Two sky lobbies (9 and 50), express shuttles and zoned local elevators; a private owners' arrival with its own express. Smart-building layer: app visitor passes, bookable studios and boardrooms, concierge, climate and lighting control (concept).</p><div class="st-row"><button class="st-btn pri" data-a="apply">Reserve an office</button><a class="st-btn" href="dashboard.html?role=tenant&tab=reserve">Reserve from the dashboard</a></div>`; })() : ""}
    <div class="st-row"><button class="st-btn pri" data-a="go">Walk to the entrance</button><button class="st-btn" data-a="lobby">Enter the lobby</button><button class="st-btn" data-a="dir">Floor directory</button><button class="st-btn" data-a="fly">View from above</button></div>
    <p class="st-note">Demonstration only. The 2050 design is a virtual concept on the existing plot; it is not a planning proposal, there is no partnership with the building's owners, and nothing here is offered for sale or lease. Footprints, plates and heights are estimates from public references until official NYC footprint data is loaded. Names are working identities pending trademark clearance.</p>`);
  el.querySelectorAll("[data-tw]").forEach(b => b.onclick = () => openShowcase(b.dataset.tw));
  el.querySelectorAll("[data-show]").forEach(b => b.onclick = () => { setShowMode(b.dataset.show); });
  el.querySelectorAll("[data-base]").forEach(b => b.onclick = () => setBase(b.dataset.base));
  el.querySelector('[data-a="go"]').onclick = () => { panel.hidden = true; goTo(towerDoor(t), { tower: t }); };
  el.querySelector('[data-a="lobby"]').onclick = () => { panel.hidden = true; if (!inside) { const d = towerDoor(t); placeVisitor(d.x, d.z); } enterTower(t, 1); };
  el.querySelector('[data-a="dir"]').onclick = () => openFloorDirectory(t);
  el.querySelector('[data-a="apply"]')?.addEventListener("click", () => openApply());
  el.querySelector('[data-a="fly"]').onclick = () => { panel.hidden = true; if (inside) exitShop(false); setMode("fly"); const cx = (t.plot.x0 + t.plot.x1) / 2, cz = (t.plot.z0 + t.plot.z1) / 2; F.pos.set(4, 150, cz + 230); F.yaw = Math.atan2(4 - cx, 230); F.pitch = -.42; };
}
function openFloorDirectory(t) {
  const dir = directory(t);
  if (t.id === "spire") {
    const zones = []; for (const d of dir.slice().reverse()) { let z = zones.find(x => x.name === d.zone); if (!z) zones.push(z = { name: d.zone, floors: [] }); z.floors.push(d); }
    const el = showPanel(`<h2>The Fifth Spire · elevators and floors</h2><p class="st-note">Express shuttles carry you to two sky lobbies; local banks serve each zone, so 1,000+ offices never queue in one lobby.</p>
      <div class="st-ben">${SPIRE_BANKS.map(([n, d]) => `<div><b>${esc(n)}</b><small>${esc(d)}</small></div>`).join("")}</div>
      <div class="st-floors">${zones.map(z => `<h3>${esc(z.name)}</h3>${z.floors.length > 8 ? `<div class="st-row">${z.floors.slice().reverse().map(d => `<button class="st-btn sm" data-f="${d.floor}">${d.floor}</button>`).join("")}</div><small>${esc(z.floors[0].use)}</small>` : z.floors.map(d => `<button class="st-item" data-f="${d.floor}"><b>${d.floor === 1 ? "Lobby" : "Floor " + d.floor}</b><small>${esc(d.use)}</small></button>`).join("")}`).join("")}</div>
      <div class="st-row"><button class="st-btn pri" data-ap>Reserve an office</button></div>`);
    el.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { panel.hidden = true; if (!inside) { const d = towerDoor(t); placeVisitor(d.x, d.z); } enterTower(t, +b.dataset.f); });
    el.querySelector("[data-ap]").onclick = () => openApply(); return;
  }
  const el = showPanel(`<h2>${esc(t.name)} · floor directory</h2><p class="st-note">${t.floors} floors. Every floor can be visited. Uses are the planned 2050 programme; occupancy is <b>not verified</b>.</p>
    <div class="st-floors">${dir.slice().reverse().map(d => `<button class="st-item" data-f="${d.floor}"><b>${d.floor === 1 ? "Lobby" : "Floor " + d.floor}</b> ${d.store ? `<span class="st-badge" style="background:#c9a227;color:#1a1408">Demo store</span>` : ""}<small>${esc(d.use)}</small><small>${d.floor === 1 ? "" : plateOf(t, d.floor).m2.toLocaleString("en-US") + " m² plate (estimate) · " + unitsOf(t, d.floor).units.length + " units"}</small></button>`).join("")}</div>`);
  el.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { panel.hidden = true; if (!inside) { const d = towerDoor(t); placeVisitor(d.x, d.z); } enterTower(t, +b.dataset.f); });
}
function enterTower(t, f) {
  doorPrompt = null; if (inspect) setInspect(null);
  if (inside && !inside.tower) exitShop(false);
  const first = !inside;
  inside = { tower: t, floor: f, unit: { kind: "tower", sx: 0 } }; interior = towerInterior;
  const r = towerInterior.build(t, f); V.pos.set(r.start.x, 0, r.start.z); V.heading = CAM.yaw = r.heading || 0; V.path = [];
  if (first) { document.body.classList.add("inside"); if (V.person) { V.person.group.removeFromParent(); towerInterior.scene.add(V.person.group); } marker.removeFromParent(); towerInterior.scene.add(marker); marker.visible = false; }
  renderTowerBar(); hint();
}
function renderTowerBar() {
  const t = inside.tower, f = inside.floor, d = directory(t)[f - 1], bar = $("#stIn"); bar.hidden = false;
  bar.innerHTML = `<p><b>${esc(t.name)}</b> · ${f === 1 ? "Lobby" : "Floor " + f} · ${esc(d.use)}</p><div class="st-row"><button class="st-btn sm" data-b="down" ${f === 1 ? "disabled" : ""}>▼ Floor ${f - 1 || ""}</button><button class="st-btn sm pri" data-b="lift">Elevator · all ${t.floors} floors</button><button class="st-btn sm" data-b="up" ${f === t.floors ? "disabled" : ""}>▲ Floor ${f < t.floors ? f + 1 : ""}</button>${d.store ? `<button class="st-btn sm pri" data-b="tray">Display table · ${esc(STORE_INFO[d.store].name)}</button><a class="st-btn sm gold" href="${atelierLink(d.store, t, f)}">Full 3D shop</a>` : ""}${f > 1 ? `<button class="st-btn sm" data-b="plan">Floor plan</button>` : ""}${t.id === "spire" ? `<button class="st-btn sm pri" data-b="apply">Reserve an office</button>` : ""}<button class="st-btn sm" data-b="info">Building</button><button class="st-btn sm" data-b="exit">Leave the tower</button></div>`;
  bar.querySelector('[data-b="down"]').onclick = () => enterTower(t, f - 1);
  bar.querySelector('[data-b="up"]').onclick = () => enterTower(t, f + 1);
  bar.querySelector('[data-b="lift"]').onclick = () => openFloorDirectory(t);
  bar.querySelector('[data-b="plan"]')?.addEventListener("click", () => towerPlan(t, f));
  bar.querySelector('[data-b="tray"]')?.addEventListener("click", () => openTray(d.store, catalogFor(d.store)[0].id));
  bar.querySelector('[data-b="info"]').onclick = () => openShowcase(t.id);
  bar.querySelector('[data-b="apply"]')?.addEventListener("click", () => openApply({ type: directory(t)[f - 1].kind.startsWith("mega") ? "mega" : directory(t)[f - 1].kind === "showroom" ? "showroom" : "office" }));
  bar.querySelector('[data-b="exit"]').onclick = () => exitShop();
}
function towerPickAt(e) { aim(e); ray.far = 40; const h = ray.intersectObjects(towerInterior.pickables, true)[0]; if (!h) return null; let o = h.object; while (o && !o.userData.pick) o = o.parent; return o?.userData.pick || null; }
const atelierLink = (store, t, f) => `diamonds.html?store=${store}&from=tower-${t.id}-${f}`;
function towerPick(k) {
  const t = inside.tower, f = inside.floor;
  if (k.kind === "product") return openTray(k.store, k.id);
  if (k.kind === "elevator") return openFloorDirectory(t);
  if (k.kind === "store") { const s = STORE_INFO[k.store]; const el = showPanel(`<h2>${esc(s.name)}</h2><p>${esc(t.name)} · floor ${f}. A demonstration showroom run by an invented merchant, with its own collection, enquiries and analytics.</p><div class="st-row"><a class="st-btn pri" href="${atelierLink(k.store, t, f)}">Enter the showroom</a></div><p class="st-note">Sample products with placeholder prices and no laboratory reports. No real business is represented.</p>`); return el; }
  if (k.kind === "unit") return towerUnit(t, f, k.unit);
  if (k.kind === "market") return showPanel(`<h2>Global diamond market display</h2><p>This wall shows <b>demonstration data</b>, not live prices. A licensed market-data provider can be connected here later; nothing on the board should be read as a real quote.</p>`);
  if (k.kind === "private") return showPanel(`<h2>Private-client entrance</h2><p>A discreet entrance to the private buying rooms (floors 16–19 in the plan). In the demonstration you can visit them by elevator.</p><div class="st-row"><button class="st-btn pri" data-pf>Go to floor 16</button></div>`).querySelector("[data-pf]").onclick = () => { panel.hidden = true; enterTower(t, 16); };
  if (k.kind === "reception" && t.id === "spire") return openReception(t);
  if ((k.kind === "reception" || k.kind === "owners") && t.id === "spire") { const el = showPanel(`<h2>${k.kind === "owners" ? "Owners' arrival" : "Welcome to The Fifth Spire"}</h2><p>${k.kind === "owners" ? "Private arrival for mega-office tenants and members, with a direct express elevator to floors 51–64 and the crown." : "How can we help? Reserve an office, see the floors, or ride an express shuttle to a sky lobby."}</p><div class="st-row"><button class="st-btn pri" data-a="ap">Reserve an office</button><button class="st-btn" data-a="dir">Floor directory &amp; elevators</button><button class="st-btn" data-a="sl1">Sky Lobby 1 (9)</button><button class="st-btn" data-a="sl2">Sky Lobby 2 (50)</button></div>`); el.querySelector('[data-a="ap"]').onclick = () => openApply({ type: k.kind === "owners" ? "mega" : "office" }); el.querySelector('[data-a="dir"]').onclick = () => openFloorDirectory(t); el.querySelector('[data-a="sl1"]').onclick = () => { panel.hidden = true; enterTower(t, 9); }; el.querySelector('[data-a="sl2"]').onclick = () => { panel.hidden = true; enterTower(t, 50); }; return el; }
  if (k.kind === "reception" || k.kind === "concierge") return showPanel(`<h2>${k.kind === "reception" ? "Digital reception" : "Digital concierge"}</h2><p>Welcome to ${esc(t.name)}. Where would you like to go?</p><div class="st-floors">${directory(t).filter(d => d.store).map(d => `<button class="st-item" data-sf="${d.floor}"><b>${esc(STORE_INFO[d.store].name)}</b><small>Floor ${d.floor} · demonstration showroom</small></button>`).join("")}<button class="st-item" data-dir><b>Full floor directory</b><small>${t.floors} floors</small></button></div>`), panel.querySelectorAll("[data-sf]").forEach(b => b.onclick = () => { panel.hidden = true; enterTower(t, +b.dataset.sf); }), panel.querySelector("[data-dir]").onclick = () => openFloorDirectory(t);
  if (k.kind === "info" || k.kind === "gem") return showPanel(`<h2>${esc(k.title)}</h2><p>${esc(k.text)}</p>`);
}
const FITOUTS = { gallery: "Diamond gallery", trading: "Trading suite", atelier: "Design atelier", lounge: "Private-client lounge", office: "Executive office" };
function towerUnit(t, f, u) {
  if (t.id === "spire" && /^(Office|Mega office|Showroom)/.test(u.name || "") && !/upper/.test(u.name)) {
    const type = /^Office/.test(u.name) ? "office" : /^Mega/.test(u.name) ? "mega" : "showroom", st = spaceStatus(u.id);
    const el = showPanel(`<p class="st-kicker">The Fifth Spire · floor ${f}</p><h2>${esc(u.name)} · ${esc(u.id)}</h2><dl class="st-dl"><dt>Size</dt><dd>${u.sqft.toLocaleString("en-US")} sq ft (${u.m2} m²)${type === "office" ? " · private office" : ""}</dd><dt>Elevators</dt><dd>${esc(directory(t)[f - 1].zone)}</dd><dt>Status</dt><dd>${st ? esc(st) : "Available · demonstration"}</dd></dl>
      ${type === "office" ? "<p>Desk, meeting table for four, storage and city views. Shared floor lounge and pantry; the Exchange, Academy, sky garden and meeting centre are included for tenants.</p>" : type === "mega" ? "<p>A headquarters suite around the core with private arrival through the owners' express elevator, and access to the owners' club in the crown.</p>" : "<p>A double-height flagship facing Fifth Avenue or 34th Street, with its own frontage and signage.</p>"}
      <div class="st-row">${st ? "" : `<button class="st-btn pri" data-r>Reserve · submit application</button>`}<button class="st-btn" data-p>Floor plan</button><button class="st-btn" data-op hidden>Office page</button></div>`);
    el.querySelector("[data-r]")?.addEventListener("click", () => openApply({ type, unit: u.id }));
    Promise.resolve(OFF.list()).then(l => { const b = el.querySelector("[data-op]"); if (b && l && l[u.id]) { b.hidden = false; b.textContent = "Office page · " + (l[u.id].name || u.id); b.onclick = () => openOffice(u.id); } });
    el.querySelector("[data-p]").onclick = () => towerPlan(t, f); return;
  }
  const id = u.id, saved = (store.get("fitouts", {}))[id];
  const el = showPanel(`<h2>Unit ${esc(id)}</h2><dl class="st-dl"><dt>Building</dt><dd>${esc(t.name)} · floor ${f}</dd><dt>Size (estimate)</dt><dd>${u.wm} m × ${u.dm} m · ${u.m2} m² (${sqftOf(u.m2).toLocaleString("en-US")} sq ft)</dd><dt>Status</dt><dd>${esc(u.status)} · <b>occupancy not verified</b></dd></dl>
    <h3>Virtual fit-out</h3><div class="st-seg">${Object.entries(FITOUTS).map(([k, v]) => `<button class="st-btn sm" data-fo="${k}" aria-pressed="${saved === k}">${v}</button>`).join("")}</div>
    <p class="st-note">A fit-out is a visual concept saved in this browser; it doesn't reserve the unit.</p>
    <form class="st-form" data-f="enq"><h3>Leasing interest (demonstration)</h3><input name="name" required placeholder="Your name" aria-label="Your name"><input name="email" type="email" required placeholder="Email" aria-label="Email"><textarea name="msg" placeholder="What would you like to do with this space?" aria-label="Message"></textarea><button class="st-btn pri">Send enquiry</button><p class="st-note">Saved to the demo dashboard only. No owner or agent receives it, and no lease is offered.</p></form>`);
  el.querySelectorAll("[data-fo]").forEach(b => b.onclick = () => { const all = store.get("fitouts", {}); all[id] = b.dataset.fo; store.set("fitouts", all); towerUnit(t, f, u); });
  el.querySelector('[data-f="enq"]').onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); db.addEnquiry({ ...d, property: id, building: t.name, kind: "tower-unit", demo: true }); e.target.innerHTML = `<p class="st-ok">Saved to the demo dashboard as an enquiry for ${esc(id)}.</p>`; };
}
function towerPlan(t, f) {
  const { w: W, d: D } = plateOf(t, f), { units, core: C } = unitsOf(t, f), c = document.createElement("canvas"); c.width = 900; c.height = 700; const g = c.getContext("2d");
  const s = Math.min(760 / W, 560 / D), ox = 450 - W * s / 2, oy = 80;
  g.fillStyle = "#fff"; g.fillRect(0, 0, 900, 700); g.strokeStyle = "#111"; g.lineWidth = 3; g.strokeRect(ox, oy, W * s, D * s);
  g.fillStyle = "#333"; g.fillRect(ox + (W / 2 - C.w / 2) * s, oy + (D / 2 - C.d / 2) * s, C.w * s, C.d * s); g.fillStyle = "#fff"; g.font = "600 14px system-ui"; g.textAlign = "center"; g.fillText("Core · elevators", 450, oy + D * s / 2 + 5);
  const fit = store.get("fitouts", {});
  for (const u of units) { const x = ox + (u.x0 + W / 2) * s, y = oy + (u.z0 + D / 2) * s; g.fillStyle = u.status.startsWith("Demo") ? "#f6ecd0" : fit[u.id] ? "#e6f0ff" : "#f2f4f6"; g.fillRect(x, y, u.wm * s, u.dm * s); g.strokeStyle = "#5b6470"; g.lineWidth = 1.5; g.strokeRect(x, y, u.wm * s, u.dm * s); g.fillStyle = "#111"; g.font = "600 13px system-ui"; g.fillText(u.id, x + u.wm * s / 2, y + u.dm * s / 2 - 4); g.font = "12px system-ui"; g.fillText(`${u.sqft && /^Office/.test(u.name || "") ? u.sqft + " sq ft" : u.name && !/^Office/.test(u.name) ? u.name : u.m2 + " m²"}${fit[u.id] ? " · " + FITOUTS[fit[u.id]] : ""}`, x + u.wm * s / 2, y + u.dm * s / 2 + 13); }
  g.fillStyle = "#111"; g.font = "600 18px system-ui"; g.fillText(`${t.name} · floor ${f} · ${directory(t)[f - 1].use}`, 450, 34); g.font = "14px system-ui"; g.fillText(`${W} m × ${D} m plate (estimate) · units and core are indicative, not survey data · occupancy not verified`, 450, 58);
  modal(`<h2>Floor plan · ${esc(t.name)} floor ${f}</h2><img class="st-plan" alt="Floor plan of floor ${f}: ${units.length} units around a central core" src="${c.toDataURL()}"><div class="st-row"><button class="st-btn" data-mclose>Close</button></div>`);
}

// Diamond shops: Maison Ondrevie on the avenue and the four demonstration showrooms in the 2050 towers.
function openDiamonds() {
  const ma = street.units.find(u => u.merchant?.id === "maison-aurelle");
  const rows = [
    { name: "Maison Ondrevie · Diamond Atelier", where: ma ? ma.where : "Fifth Avenue", href: `diamonds.html${ma ? "?from=" + encodeURIComponent(ma.id) : ""}`, walk: ma ? "ma" : null, bg: "#111418", fg: "#e9d8a6" },
    ...TOWERS.flatMap(t => directory(t).filter(d => d.store).map(d => ({ name: STORE_INFO[d.store].name, where: `${t.name} · floor ${d.floor}`, href: atelierLink(d.store, t, d.floor), store: d.store, tower: t, floor: d.floor, bg: STORE_INFO[d.store].bg, fg: STORE_INFO[d.store].fg }))),
  ];
  const el = showPanel(`<h2>Diamond shops</h2><p>Five demonstration jewellers. Open a shop to browse its diamonds in 3D (rotate, zoom, compare, the full grading details), design a ring, see how a diamond handles light, or talk to the Diamond Concierge. You can also walk to each shop in 3D.</p>
    <div class="st-floors">${rows.map((r, i) => `<div class="st-item" style="border-left:6px solid ${r.fg}"><b>${esc(r.name)}</b><small>${esc(r.where)}</small><div class="st-row"><a class="st-btn sm pri" href="${r.href}">Open the shop · 3D diamonds</a><button class="st-btn sm" data-w="${i}">${r.tower ? "Go to the showroom floor" : "Walk to the shop"}</button><button class="st-btn sm" data-lk="${i}">Copy shop link</button></div></div>`).join("")}</div>
    <p class="st-note">All five are invented businesses. Diamonds are generated samples with placeholder prices and no laboratory reports; checkout is a labelled demo that takes no payment.</p>`);
  el.querySelectorAll("[data-lk]").forEach(b => b.onclick = () => { const r = rows[+b.dataset.lk]; copyLink(b, shopLink(r.store || "maison-aurelle")); });
  el.querySelectorAll("[data-w]").forEach(b => b.onclick = () => { const r = rows[+b.dataset.w]; panel.hidden = true; if (r.tower) { if (!inside) { const d = towerDoor(r.tower); placeVisitor(d.x, d.z); } enterTower(r.tower, r.floor); } else if (ma) goTo(doorOf(ma), ma); });
}

// ---------- showroom display table: view, compare, enquire, request an order, ask the concierge ----------
let inspect = null;
const inspectLight = new THREE.PointLight(0xfff4e0, 2.2, 2.5, 1.5), inspectFill = new THREE.PointLight(0xdfe8ff, 1.2, 2.5, 1.5);
function setInspect(pos, type) {
  inspect = pos ? { pos, dist: { watch: .6, pendant: .5, earrings: .4 }[type] || .32 } : null; camera.near = pos ? .02 : .3; if (!pos) camera.clearViewOffset(); camera.updateProjectionMatrix();
  for (const [l, o] of [[inspectLight, [.25, .45, .3]], [inspectFill, [-.3, .25, -.25]]]) { if (pos) { l.position.set(pos.x + o[0], pos.y + o[1], pos.z + o[2]); towerInterior.scene.add(l); } else l.removeFromParent(); }
  if (!pos && V.person) V.person.group.visible = view === "third";
}
const money$ = n => "$" + Math.round(n).toLocaleString("en-US");
const typeName = p => ({ ring: "Ring", pendant: "Necklace", earrings: "Earrings", watch: "Watch" })[p.type];
const stoneTxt = p => p.type === "watch" ? (p.carat ? `${p.carat} ct diamonds` : "—") : `${p.carat} ct ${p.shape}${p.pair ? " ×2" : ""} · ${p.fancy ? p.fancy : p.colour + " " + p.clarity} · ${p.origin === "lab" ? "lab" : "natural"}`;
function openTray(storeId, pid, opts = {}) {
  const S = STORE_INFO[storeId] || { name: "Maison Ondrevie" }, cat = catalogFor(storeId), st = storeFor(storeId), t = inside?.tower, f = inside?.floor;
  const sel = cat.find(p => p.id === pid) || cat[0], filter = opts.filter || "all", cmp = new Set(opts.cmp || []);
  const pos = towerInterior.products.find(x => x.id === sel.id)?.pos; if (pos && inside?.tower) setInspect(pos, sel.type);
  st.track("product_view", { product: sel.id, from: "3d-showroom" });
  const list = cat.filter(p => filter === "all" || p.type === filter);
  const full = id => `diamonds.html?store=${storeId}${t ? `&from=tower-${t.id}-${f}` : ""}#product/${id}`;
  const el = showPanel(`<p class="st-kicker">${esc(S.name)} · showroom display</p><h2>${esc(sel.name)}</h2>
    <p class="st-sub">${esc(typeName(sel))} · ${esc(stoneTxt(sel))} · ${esc(METALS[sel.metal]?.name || "")} · <b>${money$(sel.price)}</b> <span class="st-note">placeholder price</span></p>
    <div class="st-row"><button class="st-btn sm pri" data-a="enq">Enquire</button><button class="st-btn sm pri" data-a="ord">Request to buy</button><a class="st-btn sm gold" href="${full(sel.id)}">Full 3D viewer · details</a>${inspect ? `<button class="st-btn sm" data-a="shoplink">Copy shop link</button><button class="st-btn sm" data-a="done">Step back</button>` : ""}</div>
    <div class="st-seg st-cats">${[["all", "All"], ["ring", "Rings"], ["pendant", "Necklaces"], ["earrings", "Earrings"], ["watch", "Watches"]].map(([k, v]) => `<button class="st-btn sm" data-fl="${k}" aria-pressed="${filter === k}">${v}</button>`).join("")}</div>
    <div class="st-tbl"><table class="st-pk"><thead><tr><th></th><th>Piece</th><th>Stones</th><th>Metal</th><th>Price</th></tr></thead><tbody>
    ${list.map(p => `<tr class="${p.id === sel.id ? "on" : ""}" data-row="${p.id}"><td><input type="checkbox" aria-label="Compare ${esc(p.name)}" data-cmp="${p.id}" ${cmp.has(p.id) ? "checked" : ""}></td><td><b>${esc(p.name)}</b><br><small>${esc(typeName(p))}</small></td><td><small>${esc(stoneTxt(p))}</small></td><td><small>${esc(METALS[p.metal]?.name || "")}</small></td><td>${money$(p.price)}</td></tr>`).join("")}
    </tbody></table></div>
    ${cmp.size >= 2 ? `<h3>Compare</h3><div class="st-tbl"><table class="st-pk"><tbody>${[["Piece", p => esc(p.name)], ["Type", p => typeName(p)], ["Stones", p => esc(stoneTxt(p))], ["Metal", p => esc(METALS[p.metal]?.name || "")], ["Price", p => money$(p.price)]].map(([h, fn]) => `<tr><th>${h}</th>${cat.filter(p => cmp.has(p.id)).map(p => `<td>${fn(p)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : `<p class="st-note">Tick two or more pieces to compare them side by side.</p>`}
    <div class="st-chat"><h3>Concierge <span class="st-tag pl">Demo assistant</span></h3><div class="st-log" data-log><div class="ai"><p>Welcome to ${esc(S.name)}. Tell me what you're looking for (an engagement ring, a gift, a watch, a budget) and I'll suggest pieces from this display.</p></div></div>
      <form class="st-askf" data-f="ask"><input name="q" placeholder="e.g. an oval ring under $10,000" aria-label="Ask the concierge"><button class="st-btn pri">Ask</button></form></div>
    <form class="st-form" data-f="lead" hidden></form>
    <p class="st-note">${esc(S.name)} is an invented business. Products are samples with placeholder prices and no laboratory reports. Requests are saved to this store's merchant dashboard in this browser; nothing is charged and nobody is contacted.</p>`, true);
  const again = o => openTray(storeId, o.pid ?? sel.id, { filter: o.filter ?? filter, cmp: o.cmp ?? [...cmp] });
  el.querySelectorAll("[data-row]").forEach(r => r.onclick = e => { if (e.target.matches("input")) return; again({ pid: r.dataset.row }); });
  el.querySelectorAll("[data-cmp]").forEach(c => c.onchange = () => { c.checked ? cmp.add(c.dataset.cmp) : cmp.delete(c.dataset.cmp); if (cmp.size >= 2) st.track("comparison", { products: [...cmp] }); again({ cmp: [...cmp] }); });
  el.querySelectorAll("[data-fl]").forEach(b => b.onclick = () => again({ filter: b.dataset.fl }));
  el.querySelector('[data-a="done"]')?.addEventListener("click", () => { setInspect(null); panel.hidden = true; });
  panel.querySelector('[data-a="shoplink"]')?.addEventListener("click", () => copyLink(null, shopLink(storeId)));
  const lead = el.querySelector('[data-f="lead"]');
  const form = kind => { lead.hidden = false; lead.innerHTML = `<h3>${kind === "ord" ? "Request to buy" : "Enquire about"} · ${esc(sel.name)}</h3><input name="name" required placeholder="Full name" aria-label="Full name"><input name="email" type="email" required placeholder="Email" aria-label="Email"><input name="phone" placeholder="Phone (optional)" aria-label="Phone">${kind === "ord" ? `<select name="delivery" aria-label="Delivery"><option>Collect from the showroom</option><option>Insured delivery</option><option>Private appointment first</option></select>${sel.type === "ring" ? `<input name="size" placeholder="Ring size (if known)" aria-label="Ring size">` : ""}` : ""}<textarea name="message" placeholder="${kind === "ord" ? "Anything the merchant should know" : "Your question"}" aria-label="Message"></textarea><button class="st-btn pri">${kind === "ord" ? "Send purchase request" : "Send enquiry"}</button><p class="st-note">${kind === "ord" ? "A purchase request, not a payment. In live mode the merchant confirms availability and takes payment through its own checkout." : "Saved to the merchant's dashboard."}</p>`; lead.scrollIntoView({ block: "nearest" });
    lead.onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(lead)); if (kind === "ord") { const r = st.addOrderRequest({ ...d, product: sel.id, name_: sel.name, price: sel.price }); st.track("checkout_start", { product: sel.id }); lead.innerHTML = `<p class="st-ok">Purchase request ${esc(r.id)} saved for ${esc(S.name)}. In a live shop the merchant would now confirm availability and send a secure payment link.</p>`; } else { st.addEnquiry({ ...d, product: sel.id }); st.track("enquiry", { product: sel.id }); lead.innerHTML = `<p class="st-ok">Enquiry saved for ${esc(S.name)}'s dashboard.</p>`; } }; };
  el.querySelector('[data-a="enq"]').onclick = () => form("enq");
  el.querySelector('[data-a="ord"]').onclick = () => form("ord");
  const log = el.querySelector("[data-log]"), bot = new DemoConcierge(); let mem = opts.mem || {};
  el.querySelector('[data-f="ask"]').onsubmit = e => { e.preventDefault(); const q = String(new FormData(e.target).get("q") || "").trim(); if (!q) return; e.target.reset();
    log.insertAdjacentHTML("beforeend", `<div class="me"><p>${esc(q)}</p></div>`);
    const r = bot.respond({ message: q, memory: mem, inventory: cat }); mem = r.memory; st.track("concierge_message");
    log.insertAdjacentHTML("beforeend", `<div class="ai"><p>${esc(r.text.replace(/Maison Ondrevie/g, S.name))}</p>${(r.products || []).map(p => `<button class="st-btn sm" data-go="${p.id}">${esc(p.name)} · ${money$(p.price)}</button>`).join(" ")}</div>`);
    log.querySelectorAll("[data-go]").forEach(b => b.onclick = () => openTray(storeId, b.dataset.go, { filter: "all", cmp: [...cmp], mem })); log.scrollTop = log.scrollHeight; };
}

// ---------- The Fifth Spire: reserve a space and submit an application ----------
function openApply(pre = {}) {
  const type = pre.type || "office", av = type === "viewing" ? [] : availSpaces(type), T = TOWERS.find(t => t.id === "spire");
  const el = showPanel(`<p class="st-kicker">The Fifth Spire · 350 Fifth Avenue</p><h2>${type === "viewing" ? "Book a viewing" : "Reserve a space"}</h2>
    <p>Choose a space and send your application. Building management reviews every application and replies to you; you can follow it in the dashboard under <b>My applications</b>.</p>
    <div class="st-seg">${Object.entries(SPACE_TYPES).map(([k, v]) => `<button class="st-btn sm" data-ty="${k}" aria-pressed="${k === type}">${v}</button>`).join("")}</div>
    <p class="st-note"><b>${av.length}</b> available${type === "office" ? " of 1,000 offices" : ""}.</p>
    <form class="st-form" data-f="apply"><input type="hidden" name="type" value="${type}">
      ${type === "viewing" ? `<input name="when" type="datetime-local" required aria-label="Preferred date and time"><select name="interest" aria-label="Interested in"><option>Private office (600 sq ft)</option><option>Mega-office suite</option><option>Landmark showroom</option></select><input type="hidden" name="unit" value="">` : ""}<select name="unit" aria-label="Space" ${type === "viewing" ? "hidden disabled" : ""}><option value="any">Any available ${type === "office" ? "office" : "space"} (management assigns)</option>${av.slice(0, 300).map(x => `<option value="${esc(x.id)}" ${x.id === pre.unit ? "selected" : ""}>${esc(x.id)} · floor ${x.floor} · ${x.sqft.toLocaleString("en-US")} sq ft${type !== "office" ? " · " + esc(x.name) : ""}</option>`).join("")}</select>
      <input name="name" required placeholder="Full name" aria-label="Full name"><input name="company" required placeholder="Company" aria-label="Company">
      <input name="email" type="email" required placeholder="Email" aria-label="Email"><input name="phone" placeholder="Phone (optional)" aria-label="Phone">
      <input name="country" placeholder="Country" aria-label="Country"><input name="activity" placeholder="Business activity" aria-label="Business activity">
      <div class="st-row"><input name="team" type="number" min="1" value="3" aria-label="Team size" style="width:90px"><input name="start" type="date" aria-label="Preferred start"><select name="term" aria-label="Term"><option value="12">12 months</option><option value="24">24 months</option><option value="36">36 months</option><option value="60">60 months</option></select></div>
      <textarea name="message" placeholder="Anything management should know" aria-label="Message"></textarea>
      <label class="st-note"><input type="checkbox" required> I understand this is a demonstration: nothing is charged and no lease is created.</label>
      <button class="st-btn pri">Submit application</button></form>
    <p class="st-note">Demonstration: the application is stored in this browser and shown in the dashboard. Email replies start once a mail service is connected.</p>`, true);
  el.querySelectorAll("[data-ty]").forEach(b => b.onclick = () => openApply({ type: b.dataset.ty }));
  el.querySelector('[data-f="apply"]').onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); const r = applySubmit(d);
    if (r.error) { e.target.insertAdjacentHTML("afterbegin", `<p class="st-err">${esc(r.error)}</p>`); return; }
    try { localStorage.setItem("dv-fs-email", d.email); } catch {}
    e.target.innerHTML = `<p class="st-ok">Thank you, ${esc(d.name)}. Application <b>${esc(r.app.id)}</b> has been submitted for <b>${esc(r.app.unit || "the next available space")}</b>. Building management will review it and get back to you.</p><div class="st-row"><a class="st-btn pri" href="dashboard.html?role=tenant&tab=myapps">Track it in the dashboard</a>${r.app.unit ? `<button class="st-btn" data-see>See the space in 3D</button>` : ""}</div>`;
    e.target.querySelector("[data-see]")?.addEventListener("click", () => { const f = +((r.app.unit.match(/^FS-(\d+)/) || [])[1] || 2); panel.hidden = true; walkIn(T, f > 0 && f <= 102 ? f : 2); }); };
}

// ---------- guided tour of the 2050 towers ----------
function flyTo(P, T) { introOut = 0; if (inside) exitShop(false); if (V.mode !== "fly") setMode("fly"); F.pos.set(P[0], P[1], P[2]); F.yaw = Math.atan2(P[0] - T[0], P[2] - T[2]); F.pitch = Math.atan2(T[1] - P[1], Math.hypot(T[0] - P[0], T[2] - P[2])); }
function walkIn(t, f) { if (V.mode === "fly") setMode("walk"); if (!inside) { const d = towerDoor(t); placeVisitor(d.x, d.z); } enterTower(t, f); setView("third", false); }
const [TA, TL, TS] = TOWERS;
const TOUR = [
  { k: "For New York realtors · 1 of the pitch", t: "Fifth Avenue, in 3D, for your listings", p: "Prospective tenants and investors explore a building in its real street context from anywhere in the world, before they book a flight or a viewing. This is Fifth Avenue at 47th Street with two showcase towers.", go() { setShowMode("future"); flyTo([90, 210, 360], [-70, 60, 170]); } },
  { k: "Reposition an asset", t: "Show what a building could become", p: "Split view: today's building on the left, a 2050 repositioning concept on the right, from the same viewpoint. Owners use this to sell a redevelopment or a rebrand story.", go() { setShowMode("compare"); flyTo([45, 95, 215], [-40, 60, 137]); } },
  { k: "Market the building as a destination", t: "Vaelorin Tower · 580 Fifth Avenue", p: "A building identity tenants remember: architecture, lighting, entrance plaza and digital signage, all on the real plot and floor count.", go() { setShowMode("future"); flyTo([2, 26, 192], [-42, 55, 138]); } },
  { k: "The arrival experience", t: "Lobby, reception and elevators", p: "Visitors walk in, use the digital reception and take the elevator to any of the 34 floors. Click anything in the lobby to try it.", go() { walkIn(TA, 1); } },
  { k: "Every floor, every unit", t: "Floor plans with unit sizes and status", p: "Each floor has a plan with units, areas in m² and sq ft, status and fit-out previews. Brokers answer 'what's available on 9?' in seconds.", go() { walkIn(TA, 9); setTimeout(() => towerPlan(TA, 9), 700); } },
  { k: "Lease vacant space faster", t: "Vacant shell, or the tenant's future shop", p: "A vacant retail unit on Fifth Avenue: switch between the empty shell and a fitted-out concept for the tenant's own business type. Tenants picture themselves in the space.", go() { $("#stModal").hidden = true; const u = street.units.find(x => x.kind === "property"); if (inside) exitShop(false); if (V.mode === "fly") setMode("walk"); placeVisitor(doorOf(u).x, doorOf(u).z); pendingMode = "concept"; enterUnit(u); } },
  { k: "Tenants already trading", t: "Diamond showrooms inside the tower", p: "Kestravel Diamond House on floor 2 is a working demonstration tenant: diamonds, jewellery and watches in glass counters, a display table to compare and request pieces, and a concierge. Active, trading floors make a building easier to lease.", store: ["idh", TA, 2], go() { if (inside && !inside.tower) exitShop(false); walkIn(TA, 2); setTimeout(() => openTray("idh", "KDH-ER-002"), 900); } },
  { k: "A second asset", t: "Thessalune Spire · 50 West 47th Street", p: "A different building, a different identity: iridescent glass, light ribbons and a gemstone exhibition on 47th Street, with its own lobby, 36 floors and showrooms.", store: ["ggg", TL, 4], go() { setShowMode("future"); flyTo([10, 150, 330], [-93, 80, 201]); } },
  { k: "Shoppers buy as in a real store", t: "Prismaveld Gemstones · Thessalune floor 4", p: "Pieces sit in glass counters. Click one and the camera moves in close; the display table lists every piece to filter, compare, enquire about or request to buy, with a concierge assistant on hand.", store: ["ggg", TL, 4], go() { walkIn(TL, 4); setTimeout(() => openTray("ggg", "PVG-WA-012", { filter: "watch" }), 900); } },
  { k: "A new landmark · 350 Fifth Avenue", t: "The Fifth Spire", p: "A 102-floor tower where the old skyscraper stood: 10 double-height showrooms, 1,000 offices of 600 sq ft, 18 mega-office suites, two sky lobbies, a sky garden and an owners' club in the crown, topped by a light needle.", go() { if (inside) exitShop(false); setShowMode("future"); flyTo([120, 260, 1020], [-80, 200, 1248]); } },
  { k: "The Fifth Spire · lobby", t: "The world, from New York", p: "A holographic globe, live clocks for New York, London, Dubai, Singapore and Tokyo, a digital reception and the building directory. Click the directory or an elevator for any of the 102 floors.", go() { walkIn(TS, 1); } },
  { k: "1,000 offices of 600 sq ft", t: "Floors 10 to 49: 25 private offices on every floor", p: "Each office is 600 sq ft (55.7 m²) at $60 a month, with a desk, a meeting table for four and city views; every floor has a shared lounge and pantry. Brokers can show any office, on any floor, in seconds.", go() { walkIn(TS, 20); setTimeout(() => towerPlan(TS, 20), 700); } },
  { k: "Reserve in minutes", t: "Apply for an office, a mega suite or a showroom", p: "Pick a specific office or any available one, send the application, and building management replies in the dashboard. Applicants follow their status under 'My applications'.", go() { walkIn(TS, 20); setTimeout(() => openApply({ type: "office" }), 700); } },
  { k: "Learn, meet and trade", t: "Exchange, academy and business services", p: "Ten double-height showrooms on floors 2–5, then the Global Business Exchange, the Academy, a food hall, wellness and desks for company set-up, trade, visas and legal help.", go() { $("#stModal").hidden = true; walkIn(TS, 6); } },
  { k: "Leads come to you", t: "Enquiries and viewings in one dashboard", p: "Every enquiry and viewing request from the 3D model lands in the owner and agency dashboard with the unit, the intended use and the concept the tenant looked at.", go() { if (inside) exitShop(false); setShowMode("future"); flyTo([90, 210, 360], [-70, 60, 170]); showPanel(`<h2>Owner &amp; agency dashboard</h2><p>Enquiries, viewings, tenant matching and listing performance for every property you showcase.</p><div class="st-row"><a class="st-btn pri" href="dashboard.html">Open the dashboard</a></div><p class="st-note">Demo storage in this browser. Email or CRM delivery is connected as an integration.</p>`); } },
  { k: "Next step", t: "Showcase your building on Fifth Avenue", p: "Register your interest and tell us which building you'd like to present. We'll show it in context, floor by floor.", go() { openJoin("realtors"); } },
];
let tourAt = -1;
function startTour() { tourGo(0); }
function tourGo(i) {
  if (i < 0 || i >= TOUR.length) { tourAt = -1; $("#stTour").hidden = true; return; }
  tourAt = i; const s = TOUR[i], el = $("#stTour"); panel.hidden = true; $("#stModal").hidden = true;
  try { s.go(); } catch (e) { console.warn(e); }
  el.hidden = false;
  el.innerHTML = `<div class="bar"><i style="width:${((i + 1) / TOUR.length) * 100}%"></i></div><span class="k">${i + 1} / ${TOUR.length} · ${esc(s.k)}</span><h3>${esc(s.t)}</h3><p>${esc(s.p)}</p><div class="st-row"><button class="st-btn sm" data-t="prev" ${i ? "" : "disabled"}>← Back</button><button class="st-btn sm pri" data-t="next">${i === TOUR.length - 1 ? "Finish" : "Next →"}</button>${s.store ? `<a class="st-btn sm gold" href="${atelierLink(...s.store)}">Open ${esc(STORE_INFO[s.store[0]].name)} · 3D diamonds</a>` : ""}<button class="st-btn sm" data-t="end">End tour</button></div>`;
  el.querySelector('[data-t="prev"]').onclick = () => tourGo(i - 1);
  el.querySelector('[data-t="next"]').onclick = () => tourGo(i + 1);
  el.querySelector('[data-t="end"]').onclick = () => tourGo(-1);
}

// ---------- join: realtors, owners and merchants ----------
const PACKAGES = [["Micro Boutique", "250 sq ft", "$399"], ["Small Boutique", "500 sq ft", "$699"], ["Standard Boutique", "1,000 sq ft", "$1,299"], ["Premium Boutique", "2,000 sq ft", "$2,499"], ["Luxury Flagship", "4,000 sq ft", "$4,999"], ["Grand Flagship", "8,000 sq ft", "$8,999"], ["Signature House", "12,000+ sq ft", "Custom"]];
const ok = '<span class="st-tag ok">Try it now</span>', pl = '<span class="st-tag pl">In development</span>';
function openJoin(tab = "realtors") {
  const R = tab === "realtors";
  const el = showPanel(`<h2>Join Digital Valley Fifth Avenue</h2>
    <div class="st-seg"><button class="st-btn" data-j="realtors" aria-pressed="${R}">Realtors &amp; property owners</button><button class="st-btn" data-j="merchants" aria-pressed="${!R}">Merchants &amp; brands</button></div>
    ${R ? `<p><b>Show a building to tenants anywhere in the world, before anyone travels.</b> The two 2050 towers are the working example.</p>
    <div class="st-ben">
      <div><b>Digital building showcase ${ok}</b><small>Your building on its real plot, in today's form and as a future concept, with a side-by-side comparison.</small><div class="st-row"><button class="st-btn sm" data-try="show">See the comparison</button></div></div>
      <div><b>Virtual tours, floor by floor ${ok}</b><small>Lobby, elevators, floor directory and every floor walkable in 3D.</small><div class="st-row"><button class="st-btn sm" data-try="lobby">Enter a lobby</button></div></div>
      <div><b>Floor plans, units and fit-out previews ${ok}</b><small>Unit sizes, status and fit-out concepts; vacant units shown as shell or as a future business.</small><div class="st-row"><button class="st-btn sm" data-try="plan">Open a floor plan</button><button class="st-btn sm" data-try="vacant">Tour a vacant shop</button></div></div>
      <div><b>Leasing enquiries and viewings ${ok}</b><small>Enquiry and viewing forms feed the owner and agency dashboard (stored in this browser in the demo).</small><div class="st-row"><a class="st-btn sm" href="dashboard.html">Open the dashboard</a></div></div>
      <div><b>Property assistant and tenant matching ${ok}</b><small>Answers questions from your listing data and matches business types to units.</small><div class="st-row"><button class="st-btn sm" data-try="ask">Ask the assistant</button></div></div>
      <div><b>Official footprints and measurement report ${pl}</b><small>Import of NYC building footprints is built; it needs the official data loaded.</small></div>
      <div><b>Email and CRM notifications ${pl}</b><small>Enquiries reach your team once a mail or CRM integration is connected.</small></div>
    </div>` : `<p><b>A complete digital retail operation: a branded shop, 3D products, an AI sales assistant and lead capture.</b></p>
    <div class="st-ben">
      <div><b>Branded 3D shop on Fifth Avenue ${ok}</b><small>Storefront, interior and display zones, reachable from the street and the directory.</small><div class="st-row"><button class="st-btn sm" data-try="dia">See the diamond shops</button></div></div>
      <div><b>3D diamonds and jewellery ${ok}</b><small>360° viewing, close-up, comparison, full grading details, custom ring studio, light laboratory, try-on preview.</small><div class="st-row"><a class="st-btn sm" href="${atelierLink("idh", TA, 2)}">Open a showroom</a></div></div>
      <div><b>Concierge assistant ${ok}</b><small>Rule-based demo today, answering only from the shop's own product data. A live AI model connects through the same adapter once approved.</small></div>
      <div><b>Enquiries, consultations and analytics ${ok}</b><small>Merchant dashboard with products, enquiries, consultations and journey analytics (demo storage).</small><div class="st-row"><a class="st-btn sm" href="dashboard.html">Merchant dashboard</a></div></div>
      <div><b>Payments, live inventory sync, multilingual agents, campaigns ${pl}</b><small>Require integrations and testing before they are sold as operational.</small></div>
    </div>
    <h3>Proposed monthly packages (USD)</h3><table class="st-pk"><thead><tr><th>Package</th><th>Digital area</th><th>Monthly</th></tr></thead><tbody>${PACKAGES.map(([a, b, c]) => `<tr><td>${a}</td><td>${b}</td><td>${c}</td></tr>`).join("")}</tbody></table>
    <p class="st-note">Proposed rate card. No subscription or charge is taken here, and no traffic or sales are guaranteed. Custom 3D production, integrations and campaigns are quoted separately.</p>`}
    <form class="st-form" data-f="join"><h3>${R ? "Register your interest" : "Apply for a shop"}</h3>
      <input name="name" required placeholder="Full name" aria-label="Full name"><input name="company" required placeholder="${R ? "Brokerage, owner or company" : "Brand or company"}" aria-label="Company">
      <input name="email" type="email" required placeholder="Work email" aria-label="Work email"><input name="phone" placeholder="Phone (optional)" aria-label="Phone">
      <select name="role" aria-label="You are">${(R ? ["Realtor / broker", "Property owner", "Asset manager", "Developer"] : ["Independent jeweller", "Diamond dealer", "Jewellery brand", "Watch retailer", "Luxury retailer", "Jewellery designer"]).map(o => `<option>${o}</option>`).join("")}</select>
      ${R ? `<input name="building" placeholder="Building address you'd like to showcase" aria-label="Building address">` : `<select name="package" aria-label="Package">${PACKAGES.map(p => `<option>${p[0]} · ${p[2]}</option>`).join("")}</select>`}
      <textarea name="message" placeholder="Anything we should know" aria-label="Message"></textarea>
      <button class="st-btn pri">${R ? "Register" : "Apply"}</button>
      <p class="st-note">Saved to the Digital Valley dashboard in this browser for the demonstration. Nobody is charged and nothing is sent until a real sign-up service is connected.</p></form>`, true);
  el.querySelectorAll("[data-j]").forEach(b => b.onclick = () => openJoin(b.dataset.j));
  const tries = { show: () => { setShowMode("compare"); flyTo([45, 95, 215], [-40, 60, 137]); }, lobby: () => walkIn(TA, 1), plan: () => towerPlan(TA, 9), vacant: () => { const u = street.units.find(x => x.kind === "property"); pendingMode = null; goTo(doorOf(u), u); }, ask: () => openAsk(), dia: () => openDiamonds() };
  el.querySelectorAll("[data-try]").forEach(b => b.onclick = () => { if (b.dataset.try !== "dia" && b.dataset.try !== "plan") panel.hidden = true; tries[b.dataset.try](); });
  el.querySelector('[data-f="join"]').onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); db.addEnquiry({ ...d, property: R ? `Showcase sign-up${d.building ? " · " + d.building : ""}` : `Shop application · ${d.package}`, use: d.role, kind: R ? "realtor-signup" : "merchant-application", demo: true }); e.target.innerHTML = `<p class="st-ok">Thank you, ${esc(d.name)}. Your ${R ? "registration" : "application"} is saved in the demo dashboard. <a href="dashboard.html">Open the dashboard</a></p>`; };
}

// ---------- directory, search, assistant, map ----------
const SHOPS = () => street.units.filter(u => u.kind === "shop").map(u => ({ unit: u, merchant: u.merchant }));
const ALLP = () => street.units.filter(u => u.kind === "property").map(u => ({ ...u.property, unit: u }));
const PROPS = () => street.units.filter(u => u.kind === "property" && u.property.rent).map(u => ({ ...u.property, unit: u }));
function openDirectory(tab = "properties", cat = "") {
  const shops = SHOPS().filter(s => !cat || s.merchant.cat === cat).sort((a, b) => a.unit.block - b.unit.block);
  const el = showPanel(`<h2>Fifth Avenue directory</h2>
    <div class="st-seg"><button class="st-btn" data-tab="properties" aria-pressed="${tab === "properties"}">Properties to lease</button><button class="st-btn" data-tab="shops" aria-pressed="${tab === "shops"}">Shops</button></div>
    ${tab === "properties" ? `<p class="st-note">${esc(DEMO_NOTE)}</p>${ALLP().map(p => `<button class="st-item" data-u="${esc(p.unit.id)}"><b>${esc(p.id)} · ${esc(p.building)}</b> ${p.demo ? "" : `<span class="st-badge" style="background:${KIND_COL.property};color:#1a1408">Owner listing</span>`}<small>${esc(p.address)}</small><small>${fmtArea(p.areaM2)} · ${p.frontageM} m frontage · ceiling ${p.ceilingM} m${p.rent ? ` · ${p.demo ? "illustrative " : ""}${usd(rentFigures(p).monthly)}/month` : ""}</small></button>`).join("")}`
      : `<div class="st-seg st-cats"><button class="st-btn sm" data-cat="" aria-pressed="${!cat}">All</button>${Object.entries(CAT_SHORT).map(([k, v]) => `<button class="st-btn sm" data-cat="${k}" aria-pressed="${cat === k}">${v}</button>`).join("")}</div>
         <p class="st-note">Placeholder businesses with invented names, so the street can be explored before real merchants join.</p>
         ${shops.map(s => `<button class="st-item" data-u="${esc(s.unit.id)}"><b>${esc(s.merchant.name)}</b> <span class="st-badge" style="background:${KIND_COL.shop}">${esc(CAT_SHORT[s.merchant.cat])}</span><small>${esc(s.unit.where)}</small></button>`).join("") || `<p class="st-empty">No shops in this category yet.</p>`}`}`);
  el.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => openDirectory(b.dataset.tab));
  el.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => openDirectory("shops", b.dataset.cat));
  el.querySelectorAll("[data-u]").forEach(b => b.onclick = () => { const u = street.units.find(x => x.id === b.dataset.u); openUnit(u); goTo(doorOf(u), u); });
}
// Search box: properties, businesses, products and places.
const PLACES = [["Vaelorin Tower · 580 Fifth Avenue", TOWERS[0].entrance.x, TOWERS[0].entrance.z + 3], ["Thessalune Spire · 50 West 47th Street", TOWERS[1].entrance.x, TOWERS[1].entrance.z - 3], ["Rockefeller Center", -14, streetZ(49) - 40], ["St. Patrick's Cathedral", 12, streetZ(50) - 40], ["St. Thomas Church", -12, streetZ(53) - 55], ["Grand Army Plaza", -40, streetZ(58) - 22], ["Central Park", -30, streetZ(59) - 30], ["49th Street", 12, streetZ(49) + 8], ["57th Street", 12, streetZ(57) + 8]];
function searchAll(q) {
  q = q.toLowerCase().trim(); if (!q) return [];
  const out = [];
  for (const p of ALLP()) if ((p.id + " " + p.building + " property lease rent available " + p.address).toLowerCase().includes(q)) out.push({ kind: "Property", label: `${p.id} · ${p.building}`, go: () => { openUnit(p.unit); goTo(doorOf(p.unit), p.unit); } });
  for (const s of SHOPS()) if ((s.merchant.name + " " + CAT_SHORT[s.merchant.cat] + " " + CATEGORIES[s.merchant.cat]).toLowerCase().includes(q)) out.push({ kind: "Shop", label: `${s.merchant.name} · ${CAT_SHORT[s.merchant.cat]}`, go: () => { openUnit(s.unit); goTo(doorOf(s.unit), s.unit); } });
  for (const s of SHOPS()) for (const p of productsFor(s.merchant)) if ((p.name + " " + p.desc).toLowerCase().includes(q)) out.push({ kind: "Product", label: `${p.name} · ${s.merchant.name} · ${money(p.price)}`, go: () => { openProduct(p); goTo(doorOf(s.unit), s.unit); } });
  for (const [n, x, z] of PLACES) if (n.toLowerCase().includes(q)) out.push({ kind: "Place", label: n, go: () => goTo(new THREE.Vector3(x, 0, z)) });
  return out.slice(0, 12);
}
{
  const inp = $("#stSearch"), box = $("#stResults");
  let res = [];
  const render = () => { res = searchAll(inp.value); box.hidden = !res.length; box.innerHTML = res.map((r, i) => `<button role="option" data-r="${i}"><em>${r.kind}</em> ${esc(r.label)}</button>`).join(""); box.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { res[+b.dataset.r].go(); box.hidden = true; inp.value = ""; inp.blur(); }); };
  inp.addEventListener("input", render); inp.addEventListener("focus", render);
  inp.addEventListener("keydown", e => { if (e.key === "Enter" && res[0]) { res[0].go(); box.hidden = true; inp.value = ""; inp.blur(); } if (e.key === "Escape") { box.hidden = true; inp.blur(); } });
  document.addEventListener("click", e => { if (!e.target.closest(".st-search")) box.hidden = true; });
}
// Assistant: property questions and tenant matching, or shopping help, from the data on this street.
function ask(q) {
  const log = $("#stAskLog"); const me = document.createElement("p"); me.className = "me"; me.textContent = q; log.appendChild(me);
  const prop = /propert|lease|leasing|rent|frontage|unit|tenant|open a|opening|landlord|viewing|square|sq ?f(ee)?t|feet|office|how much|price|cost|usd|\$|m²|m2|compare (the )?units|restaurant|caf|furniture/.test(q.toLowerCase());
  const a = document.createElement("div"); a.className = "ai";
  if (prop) {
    const r = propertyAgent(q, PROPS());
    a.innerHTML = `<p>${esc(r.text)}</p><div class="st-row">${r.props.map(p => `<button class="st-btn sm" data-u="${esc(p.unit.id)}">${esc(p.id)}: open</button><button class="st-btn sm" data-tour="${esc(p.unit.id)}">Tour</button>`).join("")}</div>`;
  } else {
    const r = guide(q, SHOPS(), { z: V.pos.z });
    a.innerHTML = `<p>${esc(r.text)}</p><div class="st-row">${r.shops.map(s => `<button class="st-btn sm" data-go="${esc(s.unit.id)}">Take me to ${esc(s.merchant.name)}</button>`).join("")}</div>${r.products.length ? `<div class="st-grid">${r.products.map((p, i) => `<button class="st-prod" data-p="${i}"><img alt="" src="${productImage(p, 120)}"><b>${esc(p.name)}</b><small>${money(p.price)} · ${esc(p.merchant)}</small></button>`).join("")}</div>` : ""}`;
    a.querySelectorAll("[data-p]").forEach(b => b.onclick = () => openProduct(r.products[+b.dataset.p]));
  }
  a.querySelectorAll("[data-u]").forEach(b => b.onclick = () => openUnit(street.units.find(x => x.id === b.dataset.u)));
  a.querySelectorAll("[data-tour],[data-go]").forEach(b => b.onclick = () => { const u = street.units.find(x => x.id === (b.dataset.tour || b.dataset.go)); goTo(doorOf(u), u); $("#stAsk").hidden = true; });
  log.appendChild(a); log.scrollTop = log.scrollHeight;
}
function openAsk(q) { const el = $("#stAsk"); el.hidden = false; if (q) ask(q); setTimeout(() => $("#stAskIn").focus(), 50); }
$("#stAskForm").onsubmit = e => { e.preventDefault(); const v = $("#stAskIn").value.trim(); if (v) { ask(v); $("#stAskIn").value = ""; } };
document.querySelectorAll("[data-ask]").forEach(b => b.onclick = () => ask(b.dataset.ask));
$("#stAskClose").onclick = () => { $("#stAsk").hidden = true; };
// District map.
const mapC = $("#stMapC"), mapG = mapC.getContext("2d");
let mapXf = null;
function drawMap() {
  const W = mapC.width = mapC.clientWidth * devicePixelRatio, H = mapC.height = mapC.clientHeight * devicePixelRatio, g = mapG;
  const z0 = streetZ(48.6), z1 = streetZ(59.6), s = Math.min(H / (z0 - z1), W / 210), toX = x => W / 2 + x * s, toY = z => (z - z1) * s;
  mapXf = { s, toX, toY, fromX: px => (px - W / 2) / s, fromZ: py => py / s + z1 };
  g.fillStyle = "#e9e6df"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#cfc9bd"; for (let n = 48; n < 60; n++) { const { z0: a, z1: b } = blockSpan(n); for (const sx of [-1, 1]) g.fillRect(sx > 0 ? toX(FRONT) : toX(-100), toY(b), (100 - FRONT) * s, (a - b) * s); }
  g.fillStyle = "#9cc48a"; g.fillRect(0, 0, toX(-FRONT), toY(parkEdge));
  g.fillStyle = "#555b63"; g.fillRect(toX(-KERB), 0, KERB * 2 * s, H); for (let n = 48; n <= 60; n++) g.fillRect(0, toY(streetZ(n)) - GRID.streetWidth / 2 * s, W, GRID.streetWidth * s);
  g.fillStyle = "#f2f0eb"; g.fillRect(toX(-FRONT), 0, (FRONT - KERB) * s, H); g.fillRect(toX(KERB), 0, (FRONT - KERB) * s, H);
  g.font = `${11 * devicePixelRatio}px system-ui`; g.fillStyle = "#333"; g.textAlign = "left";
  for (let n = 49; n <= 59; n++) g.fillText(n === 59 ? "Central Park South" : `${n} St`, 6 * devicePixelRatio, toY(streetZ(n)) + 4 * devicePixelRatio);
  for (const u of street.units) { g.fillStyle = KIND_COL[u.kind]; const x = u.sx > 0 ? toX(FRONT) : toX(-FRONT) - 14 * s; g.fillRect(x, toY(u.z0), 14 * s, (u.z1 - u.z0) * s - 1); if (u.kind !== "storefront") { g.fillStyle = "#111"; g.textAlign = u.sx > 0 ? "left" : "right"; g.fillText(u.kind === "property" ? u.property.id : u.merchant.name, u.sx > 0 ? toX(FRONT) + 16 * s : toX(-FRONT) - 16 * s, toY(u.zc) + 4 * devicePixelRatio); } }
  g.fillStyle = "#0b2545"; g.textAlign = "center"; for (const [n, x, z] of PLACES.slice(0, 5)) g.fillText(n, toX(x * 2.2), toY(z));
  const vx = inside ? inside.saved.x : V.pos.x, vz = inside ? inside.saved.z : V.pos.z;
  g.fillStyle = "#e0a400"; g.beginPath(); g.arc(toX(vx), toY(vz), 7 * devicePixelRatio, 0, Math.PI * 2); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 3; g.stroke();
}
function toggleMap(force) { const m = $("#stMap"); m.hidden = force === undefined ? !m.hidden : !force; if (!m.hidden) drawMap(); }
mapC.addEventListener("click", e => {
  const b = mapC.getBoundingClientRect(), px = (e.clientX - b.left) * devicePixelRatio, py = (e.clientY - b.top) * devicePixelRatio;
  const x = mapXf.fromX(px), z = mapXf.fromZ(py);
  const u = street.units.find(u => Math.abs(Math.abs(x) - (FRONT + 7)) < 9 && Math.sign(x) === u.sx && z > u.z0 && z < u.z1);
  toggleMap(false);
  if (u) { openUnit(u); goTo(doorOf(u), u.kind === "storefront" ? null : u); } else goTo(new THREE.Vector3(Math.max(-FRONT + 1.3, Math.min(FRONT - 1.3, x)), 0, z));
});
$("#stMapClose").onclick = () => toggleMap(false);
$("#stMini").onclick = () => toggleMap(true);
// Top bar buttons.
$("#stDirBtn").onclick = () => openDirectory("properties");
$("#stShowBtn").onclick = () => openShowcase(inside?.tower?.id || "aurum");
$("#stDiaBtn").onclick = () => openDiamonds();
$("#stJoinBtn").onclick = () => openJoin("realtors");
$("#stSpireBtn").onclick = () => { if (inside?.tower?.id === "spire") openReception(); else enterSpire(); };
$("#stSkip").onclick = () => { if (cine) { cine.t = cine.dur; } };
setShowMode(showMode);
$("#stMapBtn").onclick = () => toggleMap();
$("#stAskBtn").onclick = () => openAsk();
$("#stMode").onclick = () => setMode(V.mode === "walk" ? "fly" : "walk");
$("#stView").onchange = e => { const v = e.target.value; if (v === "none") setView("first"); else { avatarChoice = +v; store.set("avatar", avatarChoice); makeVisitor(); setView("third"); } };
document.querySelectorAll("[data-time]").forEach(b => b.onclick = () => setTime(b.dataset.time));

// ---------- people ----------
let kit = null, crowd = null;
function shopsNear(x, z) { let best = null, bd = 5; for (const u of street.units) { if (u.kind === "property" || Math.sign(u.x) !== Math.sign(x)) continue; const d = Math.abs(u.zc - z); if (d < bd) { bd = d; best = u; } } return best; }
function makeVisitor() {
  if (!kit) return;
  const was = V.person; if (was) was.group.removeFromParent();
  V.person = makePerson(kit, [0, 1, 2, 3][avatarChoice] ?? 0); V.anim = "";
  (inside ? interior.scene : STREET_SCENE).add(V.person.group); V.person.group.visible = view === "third";
}
loadPeopleKit().then(k => {
  kit = k; crowd = createCrowd(STREET_SCENE, kit, { count: LOW ? 12 : 22, sidewalks: () => ({ min: KERB + 1.1, max: FRONT - 1.6 }) }); crowd.reset(V.pos.x, V.pos.z);
  makeVisitor(); setView(wantView, false);
}).catch(e => console.warn("people", e));

// ---------- minimap ----------
const mini = $("#stMini"), mg = mini.getContext("2d");
function drawMini() {
  const W = mini.width, H = mini.height; mg.clearRect(0, 0, W, H);
  const zc = V.pos.z, scale = H / 420, toY = z => H / 2 + (z - zc) * scale, toX = x => W / 2 + x * scale;
  mg.fillStyle = "rgba(10,14,20,.85)"; mg.fillRect(0, 0, W, H);
  mg.fillStyle = "#4a4f57"; mg.fillRect(toX(-FRONT), 0, FRONT * 2 * scale, H);
  for (let n = 40; n < 66; n++) { const y = toY(streetZ(n)); if (y < -10 || y > H + 10) continue; mg.fillRect(0, y - GRID.streetWidth / 2 * scale, W, GRID.streetWidth * scale); mg.fillStyle = "#cfd6de"; mg.font = "10px system-ui"; mg.fillText(`${n} St`, 4, y + 3); mg.fillStyle = "#4a4f57"; }
  if (toY(parkEdge) > 0) { mg.fillStyle = "#3d6b35"; mg.fillRect(0, 0, toX(-FRONT), toY(parkEdge)); }
  for (const u of street.units) { const y = toY(u.zc); if (y < 0 || y > H) continue; mg.fillStyle = KIND_COL[u.kind]; mg.fillRect(toX(u.x) - 3 + (u.sx > 0 ? 2 : -2), y - u.width * scale / 2, 4, u.width * scale - 1); }
  mg.save(); mg.translate(toX(V.pos.x), toY(V.pos.z)); mg.rotate(-(view === "first" ? CAM.yaw : V.heading)); mg.fillStyle = "#ffd36b"; mg.beginPath(); mg.moveTo(0, -8); mg.lineTo(5, 6); mg.lineTo(-5, 6); mg.fill(); mg.restore();
  mg.fillStyle = "#cfd6de"; mg.fillText("Tap for map", 4, H - 6);
}

// ---------- labels ----------
const labelLayer = $("#stLabels");
labels.forEach(l => { l.el = document.createElement("div"); l.el.className = "st-label"; l.el.textContent = l.text; labelLayer.appendChild(l.el); });
const v3 = new THREE.Vector3();
function drawLabels(w, h) {
  for (const l of labels) {
    if (l.mode && l.mode !== (showMode === "existing" ? "existing" : "future")) { l.el.style.display = "none"; continue; }
    const d = l.pos.distanceTo(camera.position); v3.copy(l.pos).project(camera);
    const vis = !inside && !introOn && v3.z < 1 && v3.z > -1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1 && d < (l.far ? 3000 : 260) && d > 14;
    l.el.style.display = vis ? "" : "none";
    if (vis) l.el.style.transform = `translate(${(v3.x * .5 + .5) * w}px,${(-v3.y * .5 + .5) * h}px) translate(-50%,-100%)`;
  }
}

// ---------- opening screen ----------
let introOn = true, introT = 0, introOut = 0;
const introFrom = new THREE.Vector3(), introLook = new THREE.Vector3();
function introCam(t) { // opening view: a slow, even glide up Fifth Avenue over the whole 2050 street
  const span = streetZ(34) - streetZ(58), z = streetZ(34) - 120 - ((t * 14) % span), sway = Math.sin(t * .11) * 10;
  camera.position.set(sway, 62 + Math.sin(t * .17) * 10, z); camera.lookAt(0, 34, z - 360);
}
// ---------- cinematic arrival: a complete view of The Fifth Spire, then the lobby and reception ----------
let cine = null;
function runCine(dt) {
  cine.t += dt; const u = Math.min(1, cine.t / cine.dur), e = u * u * (3 - 2 * u), T = cine.T, cx = (T.plot.x0 + T.plot.x1) / 2, cz = (T.plot.z0 + T.plot.z1) / 2;
  const orbit = k => { const a = 2.2 + k * Math.PI * 1.7, r = 440 - 250 * k, h = 500 - 430 * k; return [new THREE.Vector3(cx + Math.sin(a) * r, h, cz + Math.cos(a) * r), new THREE.Vector3(cx, 260 - 200 * k, cz)]; };
  const d = T.entrance, endP = new THREE.Vector3(d.x + 14, 7, d.z - 46), endL = new THREE.Vector3(d.x, 26, d.z);
  let P, L; if (e < .8) [P, L] = orbit(e / .8); else { const [p0, l0] = orbit(1), k = (e - .8) / .2; P = p0.lerp(endP, k); L = l0.lerp(endL, k); }
  camera.position.copy(P); camera.lookAt(L);
  if (u >= 1) { const done = cine.done; cine = null; $("#stSkip").hidden = true; done(); }
}
function enterSpire() {
  const T = TOWERS.find(x => x.id === "spire");
  if (inside) exitShop(false); if (V.mode === "fly") setMode("walk"); setShowMode("future"); panel.hidden = true; $("#stTour").hidden = true;
  if (introOn) { introOn = false; introOut = 0; $("#stIntro").classList.add("gone"); setTimeout(() => { $("#stIntro").hidden = true; }, 900); document.body.classList.remove("intro"); }
  $("#stSkip").hidden = false;
  cine = { t: 0, dur: 13, T, done() { const d = towerDoor(T); placeVisitor(d.x, d.z - 6, d.x, d.z + 4); hint(); setTimeout(() => arriveLobby(T), 700); } };
}
function arriveLobby(T) {
  enterTower(T, 1); V.pos.set(5, 0, 5); V.heading = CAM.yaw = Math.atan2(5, 8); setView("third", false);
  walkTo(new THREE.Vector3(0, 0, -1.3)); setTimeout(() => { if (inside?.tower === T && inside.floor === 1) openReception(T); }, 2600);
}

// ---------- offices in The Fifth Spire: address, direct link, office page and meeting bookings ----------
const OFF = officesAPI();
function note(t) { const el = $("#stHint"); el.textContent = t; clearTimeout(note.t); note.t = setTimeout(hint, 3500); }
const SPIRE = () => TOWERS.find(x => x.id === "spire");
const officeLink = id => (OFF.shared ? LINKS.main : LINKS.street) + "#office-" + id;
const shopLink = id => (OFF.shared ? LINKS.main : LINKS.street) + "#shop-" + id;
function goToShop(id) {
  panel.hidden = true; if (V.mode === "fly") setMode("walk"); setShowMode("future"); if (introOn) closeIntro();
  for (const t of TOWERS) { const d = directory(t).find(x => x.store === id); if (d) { if (inside) exitShop(false); const door = towerDoor(t); placeVisitor(door.x, door.z); enterTower(t, d.floor); setTimeout(() => openTray(id), 900); return true; } }
  const u = street.units.find(x => x.merchant && x.merchant.id === id); if (u) { if (inside) exitShop(false); placeVisitor(doorOf(u).x - u.sx * 2, u.zc + 6, u.x, u.zc); setTimeout(() => openUnit(u), 500); return true; }
  return false;
}
function copyLink(btn, url) { navigator.clipboard?.writeText(url).then(() => note("Link copied: " + url), () => { window.prompt("Copy this link", url); }); }
function goToOffice(id) { panel.hidden = true; const T = SPIRE(); if (V.mode === "fly") setMode("walk"); setShowMode("future"); if (introOn) closeIntro(); walkIn(T, floorOf(id)); setTimeout(() => openOffice(id), 900); }
async function openOfficeDirectory() {
  const all = Object.values(await OFF.list() || {}).filter(o => o && o.status !== "closed").sort((a, b) => a.id.localeCompare(b.id));
  const el = showPanel(`<p class="st-kicker">The Fifth Spire · directory</p><h2>Businesses in the building</h2>
    ${all.length ? all.map(o => `<button class="st-item" data-o="${esc(o.id)}"><b>${esc(o.name || "Office " + o.id)}</b> ${o.demo ? '<span class="st-badge" style="background:#6b7280">Demo</span>' : ""}<br><small>${esc(addressOf(o)[0])} · ${esc(o.tagline || "")}</small></button>`).join("") : "<p>No offices are listed yet.</p>"}
    <p class="st-note">Every office has an address, a direct link and a booking calendar. Reserve an office at reception to list your business.</p>`, true);
  el.querySelectorAll("[data-o]").forEach(b => b.onclick = () => openOffice(b.dataset.o));
}
async function openOffice(id, tab = "visit") {
  const offices = await OFF.list() || {}, o = offices[id], bookings = (await OFF.bookings()) || [], me = OFF.me();
  if (!o) { showPanel(`<h2>Office ${esc(id)}</h2><p>This office is not listed yet.</p>`); return; }
  const manage = OFF.canManage(o), mine = bookings.filter(b => b.office === id && b.by === me.id), addr = addressOf(o), link = officeLink(id), h = o.hours || DEMO_OFFICE.hours, c = o.contact || {};
  const days = slotsFor(o, bookings), DN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const visit = `
    <div class="of-addr"><b>Address</b>${addr.map(a => `<span>${esc(a)}</span>`).join("")}</div>
    <div class="of-link"><input readonly value="${esc(link)}" aria-label="Direct link to this office"><button class="st-btn sm" data-copy>Copy link</button></div>
    <p>${esc(o.about || "")}</p>
    <dl class="st-dl"><dt>Open</dt><dd>${h.days.map(d => DN[d]).join(", ")} · ${esc(h.from)}–${esc(h.to)} (your local time)</dd>${c.email ? `<dt>Email</dt><dd>${esc(c.email)}</dd>` : ""}${c.phone ? `<dt>Phone</dt><dd>${esc(c.phone)}</dd>` : ""}${c.web && /^https:\/\//.test(c.web) ? `<dt>Website</dt><dd><a href="${esc(c.web)}" target="_blank" rel="noopener noreferrer">${esc(c.web)}</a></dd>` : ""}</dl>
    <div class="st-row"><button class="st-btn" data-walk>Walk to the office (floor ${o.floor || floorOf(id)})</button></div>
    <h3>Book a meeting</h3>
    ${days.length ? `<div class="of-days">${days.map((d, i) => `<button class="st-btn sm" data-day="${i}" aria-pressed="${i === 0}">${esc(d.label)}</button>`).join("")}</div><div class="of-slots" data-slots></div>
    <form class="st-form" data-f="book" hidden><p class="of-pick" data-pick></p><input name="name" required maxlength="80" placeholder="Your name" aria-label="Your name"><input name="email" type="email" maxlength="120" placeholder="Email (optional, so the office can reply)" aria-label="Email"><textarea name="topic" required maxlength="400" placeholder="What would you like to discuss?" aria-label="Topic"></textarea><button class="st-btn pri">Request this meeting</button>
    <p class="st-note">The office confirms or declines; check back here for the status. ${OFF.shared ? "Your name, email and topic are visible to the office holder and to Digital Valley members with contributor access." : "Saved in this browser only (stand-alone page)."}</p></form>` : "<p>No times are open in the next days.</p>"}
    ${mine.length ? `<h3>Your bookings</h3>${mine.map(b => `<div class="of-bk"><b>${esc(new Date(b.slot).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</b> · ${esc(b.status || "requested")}${b.link && /^https:\/\//.test(b.link) ? ` · <a href="${esc(b.link)}" target="_blank" rel="noopener noreferrer">Join the call</a>` : ""}</div>`).join("")}` : ""}`;
  const theirs = bookings.filter(b => b.office === id).sort((a, b) => a.slot.localeCompare(b.slot));
  const manageHtml = manage ? `
    <h3>Meeting requests (${theirs.length})</h3>${theirs.length ? theirs.map(b => `<div class="of-bk"><b>${esc(new Date(b.slot).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</b> · ${esc(b.name || "Visitor")}${b.email ? " · " + esc(b.email) : ""}<br><small>${esc(b.topic || "")}</small><br><span class="st-badge">${esc(b.status || "requested")}</span>
      <input data-link="${esc(b.k)}" placeholder="Video-call link (https://…)" value="${esc(b.link || "")}"><button class="st-btn sm" data-ok="${esc(b.k)}">Confirm</button><button class="st-btn sm" data-no="${esc(b.k)}">Decline</button></div>`).join("") : "<p>No requests yet. Share your link to get bookings.</p>"}
    <h3>Office page</h3><form class="st-form" data-f="prof"><input name="name" maxlength="80" value="${esc(o.name || "")}" placeholder="Business name"><input name="tagline" maxlength="120" value="${esc(o.tagline || "")}" placeholder="What you do, in one line"><textarea name="about" maxlength="1200" placeholder="About your business">${esc(o.about || "")}</textarea>
      <input name="email" type="email" value="${esc(c.email || "")}" placeholder="Public email"><input name="phone" value="${esc(c.phone || "")}" placeholder="Public phone"><input name="web" value="${esc(c.web || "")}" placeholder="Website (https://…)">
      <div class="of-hours"><label>From <input name="from" type="time" value="${esc(h.from)}"></label><label>To <input name="to" type="time" value="${esc(h.to)}"></label><label>Meeting length <select name="len">${[15, 30, 45, 60].map(n => `<option ${h.len === n ? "selected" : ""}>${n}</option>`).join("")}</select> min</label></div>
      <div class="of-dw">${DN.map((d, i) => `<label><input type="checkbox" name="d${i}" ${h.days.includes(i) ? "checked" : ""}> ${d}</label>`).join("")}</div>
      <button class="st-btn pri">Save office page</button></form>
    ${me.isAdmin ? `<h3>Management</h3><form class="st-form" data-f="assign"><input name="member" placeholder="Member id of the tenant" value="${esc(o.member || "")}"><button class="st-btn">Assign this office</button><p class="st-note">The tenant then edits this page and answers bookings from their own account.</p></form>` : ""}` : "";
  const el = showPanel(`<p class="st-kicker">The Fifth Spire · office ${esc(id)}${o.demo ? " · demonstration" : ""}</p><h2 style="border-left:4px solid ${esc(o.color || "#c9a227")};padding-left:10px">${esc(o.name || "Office " + id)}</h2><p class="st-sub">${esc(o.tagline || "")}</p>
    ${manage ? `<div class="st-seg"><button class="st-btn sm" data-tab="visit" aria-pressed="${tab === "visit"}">Visitor view</button><button class="st-btn sm" data-tab="manage" aria-pressed="${tab === "manage"}">Manage office</button></div>` : ""}
    ${tab === "manage" && manage ? manageHtml : visit}`, true);
  el.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => openOffice(id, b.dataset.tab));
  el.querySelector("[data-copy]")?.addEventListener("click", async () => { try { await navigator.clipboard.writeText(link); note("Link copied"); } catch { el.querySelector(".of-link input").select(); } });
  el.querySelector("[data-walk]")?.addEventListener("click", () => goToOffice(id));
  let pick = null; const showDay = i => { el.querySelectorAll("[data-day]").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.day === i))); const box = el.querySelector("[data-slots]"); if (!box) return;
    box.innerHTML = days[i].slots.map(sl => `<button class="st-btn sm" data-slot="${esc(sl.key)}" ${sl.free ? "" : "disabled"}>${esc(sl.label)}${sl.free ? "" : " · taken"}</button>`).join("");
    box.querySelectorAll("[data-slot]").forEach(b => b.onclick = () => { pick = b.dataset.slot; box.querySelectorAll("[data-slot]").forEach(x => x.classList.toggle("pri", x === b)); const f = el.querySelector('[data-f="book"]'); f.hidden = false; f.querySelector("[data-pick]").textContent = "Meeting on " + new Date(pick).toLocaleString([], { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }); }); };
  el.querySelectorAll("[data-day]").forEach(b => b.onclick = () => showDay(+b.dataset.day)); if (days.length && tab === "visit") showDay(0);
  const bf = el.querySelector('[data-f="book"]'); if (bf) bf.onsubmit = async e => { e.preventDefault(); if (!pick) return; const d = Object.fromEntries(new FormData(bf)); try { await OFF.book(id, { slot: pick, name: d.name.trim(), email: d.email.trim(), topic: d.topic.trim() }); bf.innerHTML = `<p class="st-ok">Request sent to ${esc(o.name)}. You'll see the status under “Your bookings” when you come back to this office.</p>`; setTimeout(() => openOffice(id), 1800); } catch (err) { note("The booking could not be saved: " + (err && err.message || "try again")); } };
  el.querySelectorAll("[data-ok],[data-no]").forEach(b => b.onclick = async () => { const k = b.dataset.ok || b.dataset.no, lk = el.querySelector(`[data-link="${CSS.escape(k)}"]`)?.value.trim(); await OFF.decide(id, k, b.dataset.ok ? "confirmed" : "declined", lk && /^https:\/\//.test(lk) ? lk : ""); openOffice(id, "manage"); });
  const pf = el.querySelector('[data-f="prof"]'); if (pf) pf.onsubmit = async e => { e.preventDefault(); const d = Object.fromEntries(new FormData(pf)); const daysSel = [0, 1, 2, 3, 4, 5, 6].filter(i => d["d" + i]);
    await OFF.saveProfile(id, { name: d.name.trim(), tagline: d.tagline.trim(), about: d.about.trim(), contact: { email: d.email.trim(), phone: d.phone.trim(), web: /^https:\/\//.test(d.web.trim()) ? d.web.trim() : "" }, hours: { days: daysSel.length ? daysSel : [1, 2, 3, 4, 5], from: d.from || "09:00", to: d.to || "17:00", len: +d.len || 30 } }); note("Office page saved"); openOffice(id, "manage"); };
  const af = el.querySelector('[data-f="assign"]'); if (af) af.onsubmit = async e => { e.preventDefault(); const m = new FormData(af).get("member").trim(); if (!m) return; await OFF.assign(id, m); note("Office assigned"); openOffice(id, "manage"); };
}

function openReception(T = TOWERS.find(x => x.id === "spire")) {
  const tiles = [["ap", "Reserve an office", "600 sq ft private office · $60 a month"], ["mega", "Mega-office suites", "Full and half floors 51–64"], ["sr", "Landmark showrooms", "10 double-height flagships · floors 2–5"], ["of", "Tour an office floor", "Floor 20 with its plan"],
    ["vw", "Book a viewing", "Management shows you the space"], ["ex", "Global Business Exchange", "Networking and deal rooms · floor 6"], ["ac", "Fifth Spire Academy", "Auditorium and classes · floor 7"], ["sg", "Sky garden", "Sky Lobby 2 · floor 50"],
    ["club", "Owners' club", "Dining and salons · floor 81"], ["obs", "Observation deck", "Sky lounge · floor 86"], ["offices", "Find an office", "Businesses in the building · book a meeting"], ["dir", "Elevators & directory", "All 102 floors"], ["my", "My applications", "Track your reservation"]];
  const el = showPanel(`<p class="st-kicker">The Fifth Spire · reception</p><h2>Welcome. What would you like to do?</h2>
    <div class="st-tiles">${tiles.map(([k, a, b]) => `<button class="st-tile" data-k="${k}"><b>${a}</b><small>${b}</small></button>`).join("")}</div>
    <p class="st-note">Demonstration building. Applications and viewings are stored in this browser and appear in the management dashboard.</p>`, true);
  const go = f => { panel.hidden = true; enterTower(T, f); };
  const act = { offices: () => openOfficeDirectory(), ap: () => openApply({ type: "office" }), mega: () => openApply({ type: "mega" }), sr: () => go(2), of: () => { go(20); setTimeout(() => towerPlan(T, 20), 600); }, vw: () => openApply({ type: "viewing" }), ex: () => go(6), ac: () => go(7), sg: () => go(50), club: () => go(81), obs: () => go(86), dir: () => openFloorDirectory(T), my: () => { location.href = "dashboard.html?role=tenant&tab=myapps"; } };
  el.querySelectorAll("[data-k]").forEach(b => b.onclick = () => act[b.dataset.k]());
}
function closeIntro(then) {
  if (!introOn) return; introOn = false; introOut = 1; introFrom.copy(camera.position); camera.getWorldDirection(introLook);
  $("#stIntro").classList.add("gone"); setTimeout(() => { $("#stIntro").hidden = true; }, 900);
  document.body.classList.remove("intro"); if (then) setTimeout(then, 1300);
}
$("#stIntro").querySelectorAll("[data-go]").forEach(b => b.onclick = () => {
  const g = b.dataset.go;
  if (g === "fifthspire") { enterSpire(); return; }
  closeIntro({ enter: null, tour: () => startTour(), aurum: () => { const t = TOWERS[0], d = towerDoor(t); placeVisitor(d.x, d.z + 8, d.x, d.z - 10); openShowcase("aurum"); }, lumora: () => { const t = TOWERS[1], d = towerDoor(t); placeVisitor(d.x, d.z - 8, d.x, d.z + 10); openShowcase("lumora"); }, realtors: () => openJoin("realtors"), spire: () => { const t = TOWERS[2], d = towerDoor(t); placeVisitor(d.x, d.z - 10, d.x, d.z + 10); openShowcase("spire"); }, merchants: () => openJoin("merchants"), props: () => openDirectory("properties"), shops: () => openDirectory("shops"), search: () => $("#stSearch").focus(), map: () => toggleMap(true), ask: () => openAsk(), 2050: () => { placeVisitor(-6, 172, -45, 120); openShowcase("aurum"); }, diamonds: () => openDiamonds(), demooffice: () => goToOffice(DEMO_OFFICE.id), offices: () => { const T = SPIRE(), d = towerDoor(T); placeVisitor(d.x, d.z - 10, d.x, d.z + 10); openOfficeDirectory(); }, aerial: () => flyTo([140, 260, streetZ(46)], [0, 40, streetZ(54)]), rock: () => placeVisitor(-11, streetZ(49) - 30, -11, streetZ(50)), park: () => placeVisitor(-11, streetZ(58) - 10, -11, streetZ(59) - 30), crossing: () => placeVisitor(10.5, streetZ(53) + 12, 10.5, streetZ(56)) }[g]);
});

// ---------- loop ----------
function stopLineFor(zFront) { const n = Math.floor(GRID.firstStreet - (zFront + 12) / GRID.blockPitch) + 1; if (n < 30 || n > 65) return null; return { n, dist: streetZ(n) - GRID.streetWidth / 2 - 2.5 - zFront }; }
function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } return [w, h]; }
let last = performance.now(), clock = 0, visible = true, doorPrompt = null;
document.addEventListener("visibilitychange", () => { visible = !document.hidden; last = performance.now(); });
const near = $("#stNear");
near.onclick = () => doorPrompt && enterUnit(doorPrompt);
const camTarget = new THREE.Vector3(), camWant = new THREE.Vector3();
function updateVisitor(dt) {
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y;
  const s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x;
  let mv = new THREE.Vector3(), sp = 0;
  if (f || s) {
    V.path = []; V.enterOnArrive = null; marker.visible = false;
    const fw = fwdOf(CAM.yaw), rt = new THREE.Vector3(Math.cos(CAM.yaw), 0, -Math.sin(CAM.yaw));
    mv.addScaledVector(fw, f).addScaledVector(rt, s); if (mv.lengthSq() > 1) mv.normalize();
    sp = (keys.ShiftLeft || keys.ShiftRight ? 6 : 3) * mv.length(); mv.normalize();
  } else if (V.path.length) {
    const t = V.path[0], d = new THREE.Vector3(t.x - V.pos.x, 0, t.z - V.pos.z), L = d.length();
    if (L < .3) { V.path.shift(); if (!V.path.length) { marker.visible = false; if (V.enterOnArrive) { const u = V.enterOnArrive; V.enterOnArrive = null; enterUnit(u); } } }
    else { mv = d.divideScalar(L); const remain = L + V.path.slice(1).reduce((a, p, i, arr) => a + (i ? p.distanceTo(arr[i - 1]) : p.distanceTo(t)), 0); sp = inside ? 1.6 : remain > 30 ? 6 : 2.6; if (sp > L / dt) sp = L / dt; }
  }
  if (sp > 0) {
    const ok = inside ? interior.walkable : walkable;
    const nx = V.pos.x + mv.x * sp * dt, nz = V.pos.z + mv.z * sp * dt;
    if (ok(nx, nz)) { V.pos.x = nx; V.pos.z = nz; } else if (ok(nx, V.pos.z)) V.pos.x = nx; else if (ok(V.pos.x, nz)) V.pos.z = nz; else if (V.path.length) { V.path = []; marker.visible = false; }
    const want = Math.atan2(-mv.x, -mv.z); V.heading += wrap(want - V.heading) * Math.min(1, dt * 10);
    if (view === "first") CAM.yaw += wrap(want - CAM.yaw) * Math.min(1, dt * (f || s ? 0 : 3));
  }
  V.speed += (sp - V.speed) * Math.min(1, dt * 8);
  const y = !inside && Math.abs(V.pos.x) > KERB && Math.abs(V.pos.x) < FRONT + 1 && !inBand(V.pos.z, GRID.streetWidth / 2) ? .15 : 0;
  if (V.person) {
    const g = V.person.group; g.position.set(V.pos.x, y, V.pos.z); g.rotation.y = V.heading + Math.PI;
    const a = V.speed > 4.2 ? "run" : V.speed > .25 ? "walk" : "idle";
    if (a !== V.anim) { V.person.play(a); V.anim = a; }
    if (V.person.acts.walk) V.person.acts.walk.timeScale = Math.max(.6, V.speed / 1.6);
    if (V.person.acts.run) V.person.acts.run.timeScale = Math.max(.7, V.speed / 5);
    V.person.mixer.update(dt);
  }
  // door prompt: near the door of a shop or property
  doorPrompt = null;
  if (!inside && showMode !== "existing") for (const t of TOWERS) { const d = towerDoor(t); if (Math.hypot(V.pos.x - d.x, V.pos.z - d.z) < 3.2) doorPrompt = { tower: t }; }
  if (!inside && !doorPrompt) for (const u of street.units) { if (u.kind === "storefront") continue; if (Math.abs(V.pos.z - u.zc) < u.width / 2 && Math.abs(V.pos.x - doorOf(u).x) < 1.6) { doorPrompt = u; break; } }
  return y;
}
function updateCamera(dt, y) {
  if (V.mode === "fly") {
    const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y, s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
    const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(F.pitch, F.yaw, 0, "YXZ")), rt = new THREE.Vector3(Math.cos(F.yaw), 0, -Math.sin(F.yaw)), sp = keys.ShiftLeft ? 160 : 60;
    F.pos.addScaledVector(dir, f * sp * dt).addScaledVector(rt, s * sp * dt); F.pos.y += ((keys.KeyQ || keys.Space ? 1 : 0) - (keys.KeyE || keys.KeyC ? 1 : 0)) * sp * dt;
    F.pos.y = Math.max(4, Math.min(900, F.pos.y)); camera.position.copy(F.pos); camera.rotation.set(F.pitch, F.yaw, 0); return;
  }
  if (inspect) { // close look at a piece on the counter: orbit it (drag to turn)
    const want = inspect.pos.clone().add(new THREE.Vector3(-Math.sin(CAM.yaw) * -inspect.dist, inspect.dist * .55, -Math.cos(CAM.yaw) * -inspect.dist));
    if (!drag) CAM.yaw += dt * .25;
    camera.position.lerp(want, Math.min(1, dt * 7)); camera.lookAt(inspect.pos.x, inspect.pos.y + .03, inspect.pos.z); if (V.person) V.person.group.visible = false;
    { const cw = canvas.clientWidth, ch = canvas.clientHeight; if (!panel.hidden && cw > 760) camera.setViewOffset(cw, ch, Math.min(260, cw * .2), 0, cw, ch); else camera.clearViewOffset(); }
    return;
  }
  if (view === "first") { camera.position.set(V.pos.x, y + 1.65, V.pos.z); camera.rotation.set(-CAM.pitch, CAM.yaw, 0); return; }
  // third person: follow from behind; ease the camera round when the visitor walks away from it
  if (V.speed > .5 && !drag) CAM.yaw += wrap(V.heading - CAM.yaw) * Math.min(1, dt * .9);
  camTarget.set(V.pos.x, y + 1.5, V.pos.z);
  const dist = inside ? Math.min(CAM.dist, 2.6) : CAM.dist, fw = fwdOf(CAM.yaw), pitch = inside ? Math.min(CAM.pitch, .12) : CAM.pitch;
  camWant.copy(camTarget).addScaledVector(fw, -dist * Math.cos(pitch)); camWant.y += dist * Math.sin(pitch) + .25;
  if (inside) { const c = interior.current; camWant.x = Math.max(-c.W / 2 + .3, Math.min(c.W / 2 - .3, camWant.x)); camWant.z = Math.max(-c.D / 2 + .3, Math.min(c.D / 2 - .2, camWant.z)); camWant.y = Math.min(c.H - .3, camWant.y); const hd = Math.hypot(camWant.x - camTarget.x, camWant.z - camTarget.z); if (hd < dist * .8) camWant.y = camTarget.y + .2 + hd * .1; }
  else if (!inBand(camWant.z, GRID.streetWidth / 2)) camWant.x = Math.max(-FRONT + .4, Math.min(FRONT - .4, camWant.x));
  camWant.y = Math.max(.4, camWant.y);
  camera.position.lerp(camWant, Math.min(1, dt * 8)); camera.lookAt(camTarget);
}
// Keeps walking smooth. Shadows refresh on a slower beat than the picture, and when frames run slow the street
// is drawn at a lower resolution (and sharpened again when there is room).
const smooth = { t: 0, n: 0, beat: 4, frame: 0 };
function keepSmooth(ms) {
  if (smooth.frame++ % smooth.beat === 0) renderer.shadowMap.needsUpdate = true;
  smooth.t += ms; smooth.n++;
  if (smooth.t < 1500) return;
  const fps = smooth.n * 1000 / smooth.t, now = renderer.getPixelRatio(); smooth.t = smooth.n = 0;
  const next = fps < 32 ? Math.max(.55, now * .8) : fps > 56 ? Math.min(PX_MAX, now * 1.1) : now;
  if (Math.abs(next - now) > .03) renderer.setPixelRatio(next);
  smooth.beat = fps < 24 ? 12 : fps < 40 ? 8 : 4;
}
function frame(now) {
  requestAnimationFrame(frame);
  if (!visible) return;
  keepSmooth(now - last);
  const dt = Math.min(.05, (now - last) / 1000); last = now; clock += dt;
  let y = 0;
  if (cine) runCine(dt);
  else if (introOn) introCam(clock);
  else { y = updateVisitor(dt); updateCamera(dt, y); if (introOut > 0) { introOut = Math.max(0, introOut - dt / 1.2); const k = introOut * introOut; camera.position.lerp(introFrom, k); } }
  if (sun.userData.dir) { const c = introOn ? camera.position : V.pos; sun.target.position.set(c.x, 0, c.z); sun.position.copy(sun.target.position).addScaledVector(sun.userData.dir, 600); }
  const cyc = 54;
  signals.forEach((sg, i) => { const ph = (clock + Math.floor(i / 2) * 3.5) % cyc, green = ph < 32; sg.red.material.color.set(green ? 0x330000 : 0xff2a1a); sg.grn.material.color.set(green ? 0x2bff88 : 0x003311); });
  const greenAt = n => ((clock + (n - 47) * 3.5) % cyc) < 32;
  traffic.update(dt, { greenAt, stopLineFor, zMinWrap: Z_MIN + 120, zMaxWrap: Z_MAX - 20 });
  const cz = introOn ? camera.position.z : V.pos.z;
  pedState.forEach((p, i) => { p.z += p.dir * p.v * dt; if (p.z < streetZ(60)) p.z = streetZ(46); if (p.z > streetZ(46)) p.z = streetZ(60); p.ph += dt * p.v * 5.5; dummy.position.set(p.x, .15 + Math.abs(Math.sin(p.ph)) * .05, p.z); dummy.rotation.set(0, p.dir > 0 ? Math.PI : 0, Math.sin(p.ph) * .03); dummy.scale.setScalar(crowd && !introOn && Math.abs(p.z - cz) < 62 ? .0001 : 1); dummy.updateMatrix(); peds.setMatrixAt(i, dummy.matrix); });
  peds.instanceMatrix.needsUpdate = true;
  if (crowd && !inside) crowd.update(dt, V.pos.x, cz, shopsNear);
  marker.material.opacity = .55 + Math.sin(clock * 6) * .35;
  const [w, h] = resize();
  if (inside) { interior.update(clock, dt); renderer.render(interior.scene, camera); near.hidden = true; }
  else {
    near.hidden = !doorPrompt || introOn || V.mode === "fly";
    if (doorPrompt?.tower) near.innerHTML = `<b>${esc(doorPrompt.tower.name)}</b> <span>Press E or tap to enter the lobby</span>`;
    else if (doorPrompt) near.innerHTML = `<b>${esc(doorPrompt.kind === "property" ? doorPrompt.property.id + " · available property" : doorPrompt.merchant.name)}</b> <span>Press E or tap to go in</span>`;
    towers.update(clock); city.update(clock);
    if (showMode === "compare") { const sx = Math.round(w * split); renderer.setScissorTest(true); applyShow("existing"); renderer.setScissor(0, 0, sx, h); renderer.render(STREET_SCENE, camera); applyShow("future"); renderer.setScissor(sx, 0, w - sx, h); renderer.render(STREET_SCENE, camera); renderer.setScissorTest(false); towers.setMode("compare"); }
    else renderer.render(STREET_SCENE, camera);
  }
  drawLabels(w, h);
  if ((clock * 10 | 0) % 2 === 0 && !introOn) drawMini();
}

// ---------- start ----------
setTime(timeKey); setMode("walk"); placeVisitor(10.5, 112, -40, 150); CAM.pitch = .05; setView(wantView, false); // start on Fifth Avenue at 47th Street, facing the 2050 towers
document.body.classList.add("intro");
{ const m = location.hash.match(/^#tower-(aurum|lumora|spire)-(\d+)$/); if (m) { introOn = false; $("#stIntro").hidden = true; document.body.classList.remove("intro"); const t = TOWERS.find(x => x.id === m[1]); const d = towerDoor(t); placeVisitor(d.x, d.z, d.x, d.z - t.entrance.dir * 5); enterTower(t, Math.max(1, Math.min(t.floors, +m[2]))); } }
{ const m = (new URLSearchParams(location.search).get("office") || (location.hash.match(/^#office-(FS-\d{4})$/) || [])[1] || "").match(/^FS-\d{4}$/); if (m) { introOn = false; $("#stIntro").hidden = true; document.body.classList.remove("intro"); setTimeout(() => goToOffice(m[0]), 400); } }
{ const sid = new URLSearchParams(location.search).get("shop") || (location.hash.match(/^#shop-([a-z0-9-]{2,40})$/) || [])[1]; if (sid) { introOn = false; $("#stIntro").hidden = true; document.body.classList.remove("intro"); setTimeout(() => { if (!goToShop(sid)) note("That shop link is not valid."); }, 400); } }
{ const m = location.hash.match(/^#unit-(.+)$/); const u = m && street.units.find(x => x.id === decodeURIComponent(m[1])); if (u) { introOn = false; $("#stIntro").hidden = true; document.body.classList.remove("intro"); placeVisitor(doorOf(u).x - u.sx * 2, u.zc + 6, u.x, u.zc); if (u.kind !== "storefront") setTimeout(() => walkTo(doorOf(u), u), 600); else openUnit(u); } }
// Materials are prepared in the background first, so the page can be read and clicked while the avenue gets ready.
status("Opening the avenue…");
const begin = () => { status(""); requestAnimationFrame(t => { last = t; frame(t); }); };
Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 12000))]).then(begin, begin);
window.__street = { goToShop, openOffice, openOfficeDirectory, goToOffice, get crowd() { return crowd; }, get V() { return V; }, CAM, enterUnit, exitShop, goTo, walkTo, placeVisitor, street, openUnit, setTime, setMode, setView, closeIntro, openDirectory, toggleMap, openAsk, ask, setInteriorMode, get inside() { return inside; }, units: street.units, get interior() { return interior; }, towers, enterTower, openShowcase, setShowMode, openFloorDirectory, openDiamonds, openApply, enterSpire, openReception, flyTo, startTour, tourGo, openJoin, closeIntro };
