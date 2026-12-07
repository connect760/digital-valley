/* Modular architecture for Fifth Avenue. Real geometry where the eye reads depth (piers, spandrels, cornices,
   storefront frames, recessed glass) and textures only for surface detail. Four building types share one
   kit of parts but differ in proportion, rhythm, material and crown, so no two buildings look the same.
   Local space: facade plane at z = 0 facing +Z (towards the street), building extends to -Z. */
import { K, ent, mat, ctex, normalFromHeight, rng, speckle, wbox, extrudeMesh, meshEnt, sign, batched, prim } from '../kit.js';
import { PRESET } from './materials.js';
const pc = window.pc;
const cache = new Map(); const once = (k, f) => cache.has(k) ? cache.get(k) : (cache.set(k, f()), cache.get(k));

/* ---------- wall materials (world-metre UVs) ---------- */
export const WALL = {
  limestone: () => once('w-lime', () => mat({ map: ctex(512, 512, (g, w, h) => { speckle(g, w, h, rng(21), '#d4c7ab', .1, 26000); g.strokeStyle = 'rgba(90,80,60,.28)'; g.lineWidth = 2; for (let y = 0; y <= h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 128 % 2) * 128; x < w; x += 256) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 128); g.stroke(); } } }, { key: 'lime' }),
    nmap: normalFromHeight(256, 256, (g, w, h) => { speckle(g, w, h, rng(22), '#a0a0a0', .25, 5000); g.fillStyle = '#505050'; for (let y = 0; y <= h; y += 64) g.fillRect(0, y - 1, w, 2); for (let y = 0; y < h; y += 64) for (let x = (y / 64 % 2) * 64; x < w; x += 128) g.fillRect(x - 1, y, 2, 64); }, 2.5, 'lime-n'), bump: .7, g: .32, tile: [1, 1] })),
  rusticated: () => once('w-rust', () => mat({ map: ctex(512, 512, (g, w, h) => { speckle(g, w, h, rng(23), '#cbbd9f', .12, 26000); }, { key: 'rust' }),
    nmap: normalFromHeight(256, 256, (g, w, h) => { g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, w, h); g.fillStyle = '#303030'; for (let y = 0; y <= h; y += 64) g.fillRect(0, y - 3, w, 6); }, 4, 'rust-n'), bump: 1, g: .3, tile: [1, 1] })),
  granite: () => once('w-gran', () => mat({ map: ctex(512, 512, (g, w, h) => speckle(g, w, h, rng(24), '#3d3a38', .35, 40000), { key: 'granite' }), g: .8, tile: [1, 1] })),
  graniteWarm: () => once('w-granw', () => mat({ map: ctex(512, 512, (g, w, h) => speckle(g, w, h, rng(25), '#8a6e5c', .3, 40000), { key: 'granitew' }), g: .78, tile: [1, 1] })),
  brick: () => once('w-brick', () => mat({ map: ctex(512, 512, (g, w, h) => { const r = rng(26); g.fillStyle = '#5a5048'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 16 - 16; x < w; x += 32) { const v = .8 + r() * .35; g.fillStyle = `rgb(${128 * v | 0},${62 * v | 0},${44 * v | 0})`; g.fillRect(x + 1, y + 1, 30, 14); } }, { key: 'brick' }),
    nmap: normalFromHeight(256, 256, (g, w, h) => { g.fillStyle = '#404040'; g.fillRect(0, 0, w, h); g.fillStyle = '#c0c0c0'; for (let y = 0; y < h; y += 8) for (let x = (y / 8 % 2) * 8 - 8; x < w; x += 16) g.fillRect(x + 1, y + 1, 14, 6); }, 2.5, 'brick-n'), bump: .9, g: .2, tile: [1, 1] })),
  panel: () => once('w-panel', () => mat({ c: '#2a2f36', m: .6, g: .7 })),
};

/* ---------- window glass: 4 x 4 cells per tile, glass reflects the probe, emissive shows varied interiors ---------- */
function windowMaps(kind, seed) {
  return once('win-' + kind + seed, () => {
    const N = 4, px = 512, c = px / N, r = rng(seed);
    const cells = Array.from({ length: N * N }, () => ({ lit: r() < .55 ? .35 + r() * .65 : 0, blind: r() < .35 ? r() * .6 : 0, warm: r() < .75, lamp: r() < .3 }));
    const frame = kind === 'deco' ? '#2a2018' : kind === 'modern' ? '#3c4148' : kind === 'brick' ? '#e8e2d6' : '#2b2a28';
    const mull = kind === 'modern' ? 2 : 1;
    const diffuse = ctex(px, px, g => {
      g.fillStyle = frame; g.fillRect(0, 0, px, px);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * c + 6, y = j * c + 6, w = c - 12, h = c - 12, C = cells[j * N + i];
        const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#1b2733'); gr.addColorStop(.5, '#2c3c4c'); gr.addColorStop(1, '#141c26'); g.fillStyle = gr; g.fillRect(x, y, w, h);
        if (C.blind) { g.fillStyle = 'rgba(200,190,170,.5)'; g.fillRect(x, y, w, h * C.blind); }
        g.fillStyle = frame; for (let k = 1; k <= mull; k++) g.fillRect(x + w * k / (mull + 1) - 2, y, 4, h); if (kind !== 'modern') g.fillRect(x, y + h * .62, w, 4); }
    }, { key: 'wd-' + kind + seed });
    const emissive = ctex(px, px, g => {
      g.fillStyle = '#000'; g.fillRect(0, 0, px, px);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * c + 6, y = j * c + 6, w = c - 12, h = c - 12, C = cells[j * N + i]; if (!C.lit) continue;
        const base = C.warm ? [255, 196, 130] : [210, 225, 255];
        const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, `rgba(${base},${.55 * C.lit})`); gr.addColorStop(1, `rgba(${base},${C.lit})`); g.fillStyle = gr; g.fillRect(x, y, w, h);
        if (C.lamp) { const rg = g.createRadialGradient(x + w * .3, y + h * .7, 2, x + w * .3, y + h * .7, w * .35); rg.addColorStop(0, 'rgba(255,230,180,1)'); rg.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = rg; g.fillRect(x, y, w, h); }
        if (C.blind) { g.fillStyle = `rgba(255,220,170,${.4 * C.lit})`; g.fillRect(x, y, w, h * C.blind); }
        g.fillStyle = '#000'; for (let k = 1; k <= mull; k++) g.fillRect(x + w * k / (mull + 1) - 2, y, 4, h); }
    }, { key: 'we-' + kind + seed });
    const gloss = ctex(px, px, g => { g.fillStyle = '#505050'; g.fillRect(0, 0, px, px); g.fillStyle = '#f5f5f5'; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) g.fillRect(i * c + 6, j * c + 6, c - 12, c - 12); }, { srgb: false, key: 'wg' });
    return { diffuse, emissive, gloss };
  });
}
export const EMISSIVE_MATS = [];   // window materials, re-levelled by lighting presets
function windowMat(kind, seed, bay, floor) {
  return once(`wm-${kind}-${seed}-${bay}-${floor}`, () => { const M = windowMaps(kind, seed);
    const m = mat({ map: M.diffuse, emap: M.emissive, e: '#ffffff', ei: .5, gmap: M.gloss, g: 1, m: .2, noCache: true }); EMISSIVE_MATS.push(m); return m; });
}

/* ---------- facade builder ---------- */
/* p: { w, h0 (shaft start), h1 (shaft end), bay, floor, wall, pier, spandrel, kind, seed, pierW, pierD, spandrelH } */
export function shaft(parent, p) {
  const H = p.h1 - p.h0, bays = Math.max(1, Math.round(p.w / p.bay)), bay = p.w / bays, floors = Math.round(H / p.floor), fl = H / floors;
  const g = ent('shaft', parent);
  wbox(g, [0, p.h0 + H / 2, -.75], [p.w, H, .3], p.wall, { texel: 4 });                                   // backing wall
  wbox(g, [0, p.h0 + H / 2, -.45], [p.w - .02, H, .04], windowMat(p.kind, p.seed, bay, fl), { texel: [bay * 4, fl * 4], shadows: false }); // glass
  const pw = p.pierW ?? .7, pd = p.pierD ?? .45;
  for (let i = 0; i <= bays; i++) { const x = -p.w / 2 + i * bay; const edge = i === 0 || i === bays;
    wbox(g, [edge ? x + Math.sign(-x) * pw * .75 : x, p.h0 + H / 2, -.45 + pd / 2], [edge ? pw * 1.5 : pw, H, pd], p.pier || p.wall, { texel: 4 }); }
  const sh = p.spandrelH ?? .9;
  for (let k = 0; k < floors; k++) wbox(g, [0, p.h0 + k * fl + sh / 2, -.45 + .15], [p.w - .02, sh, .3], p.spandrel || p.wall, { texel: 4 });
  if (p.sills) for (let k = 0; k < floors; k++) wbox(g, [0, p.h0 + k * fl + sh + .04, -.1], [p.w - .2, .08, .2], p.sills, { texel: 4 });
  batched(g); return g;
}
/* stepped cornice with a dentil course */
export function cornice(parent, w, y, m, { depth = 1.1, dentils = true } = {}) {
  const g = ent('cornice', parent);
  wbox(g, [0, y, depth * .25], [w + .2, .35, depth * .5 + .3], m, { texel: 4 });
  wbox(g, [0, y + .35, depth * .4], [w + .5, .3, depth * .8 + .3], m, { texel: 4 });
  wbox(g, [0, y + .7, depth * .5], [w + .8, .45, depth + .3], m, { texel: 4 });
  if (dentils && K.quality !== 'low') for (let x = -w / 2 + .3; x < w / 2; x += .5) wbox(g, [x, y + .05, depth * .5 + .05], [.22, .22, .25], m, { texel: 4, shadows: false });
  batched(g); return g;
}
function prismMesh(depth, h, inset) { return extrudeMesh([[-depth / 2, 0], [depth / 2, 0], [depth / 2 - inset, h], [-depth / 2 + inset, h]], 1); }

/* ---------- storefront module (ground floor) ---------- */
/* s: { w, h, style: 'jewel'|'luxury'|'modern'|'classic'|'available'|'service', brand, sub, accent, walkIn, frame, onDisplay(bayGroup, bayWidth) } */
export function storefront(parent, s) {
  const g = ent('storefront', parent), H = s.h, W = s.w;
  const frameM = s.frame || PRESET.polishedStone([.5, .5]), metal = s.style === 'modern' || s.style === 'service' ? PRESET.brushed() : PRESET.bronze(), brass = PRESET.brass();
  const signH = 1.3, glassTop = H - signH - .25;
  // surround: side piers + sign band
  for (const e of [-1, 1]) wbox(g, [e * (W / 2 - .45), H / 2, .12], [.9, H, .5], frameM, { texel: 2 });
  wbox(g, [0, H - signH / 2, .12], [W, signH, .5], frameM, { texel: 2 });
  wbox(g, [0, .2, .2], [W, .4, .5], PRESET.polishedStone([.5, .5]), { texel: 2 });
  const inner = W - 1.8, bays = Math.max(2, Math.round(inner / 4.2)), bw = inner / bays, door = Math.floor(bays / 2);
  for (let i = 0; i <= bays; i++) wbox(g, [-inner / 2 + i * bw, (glassTop + .4) / 2, .02], [.14, glassTop - .4, .22], metal, { shadows: false });
  wbox(g, [0, glassTop + .07, .02], [inner, .14, .22], metal, { shadows: false });
  wbox(g, [0, 2.9, .02], [inner, .08, .16], metal, { shadows: false });     // transom
  const bayGroups = [];
  for (let i = 0; i < bays; i++) {
    const cx = -inner / 2 + (i + .5) * bw, isDoor = i === door;
    if (!isDoor || !s.walkIn) wbox(g, [cx, (glassTop + .4) / 2 + .2, -.02], [bw - .14, glassTop - .4, .03], PRESET.glass(), { shadows: false });
    if (isDoor) { // recessed entrance with glass doors and brass pulls
      const d = ent('door', g, [cx, 0, 0]);
      for (const e of [-1, 1]) { if (!s.walkIn) continue; wbox(d, [e * (bw / 2 - .1), 1.45, -.6], [.12, 2.9, 1.2], metal); }
      if (!s.walkIn) for (const e of [-.5, .5]) { wbox(d, [e * 1.1, 1.4, -.55], [1.08, 2.7, .03], PRESET.glass(), { shadows: false }); wbox(d, [e * .45, 1.2, -.5], [.04, .9, .04], brass, { shadows: false }); }
      wbox(d, [0, .03, -.3], [bw - .2, .06, 1.3], PRESET.marble([.5, .5]), { shadows: false });
      continue;
    }
    if (s.walkIn) continue;
    // shallow lit display volume behind the glass
    const b = ent('bay', g, [cx, 0, 0]); bayGroups.push(b);
    wbox(b, [0, .55, -1.3], [bw - .2, .3, 2.4], s.style === 'available' ? PRESET.concrete([.5, .5]) : PRESET.marbleWarm([.6, .6]), { shadows: false });
    wbox(b, [0, glassTop / 2 + .35, -2.5], [bw - .2, glassTop - .1, .1], backdrop(s), { shadows: false });
    wbox(b, [0, glassTop + .05, -1.3], [bw - .2, .1, 2.5], mat({ c: '#e9e3d8', e: '#fff1dc', ei: s.style === 'available' ? .1 : .5 }), { shadows: false });
  }
  // signage: raised metal letters on the sign band (emissive edge for night legibility)
  if (s.brand) sign(g, Math.min(W - 3, 16), signH * .62, (gg, ww, hh) => {
    gg.clearRect(0, 0, ww, hh); gg.textAlign = 'center'; gg.textBaseline = 'middle';
    gg.fillStyle = s.accent || '#e8c77a'; gg.font = `${s.serif ? '400' : '600'} ${Math.round(hh * .62)}px ${s.serif ? 'Georgia, "Times New Roman", serif' : 'Sora, sans-serif'}`;
    gg.letterSpacing = s.serif ? '0.18em' : '0.08em';
    gg.fillText(s.brand, ww / 2, hh * .46, ww - 30);
    if (s.sub) { gg.font = `500 ${Math.round(hh * .16)}px Inter, sans-serif`; gg.fillStyle = 'rgba(240,232,214,.85)'; gg.fillText(s.sub, ww / 2, hh * .9, ww - 30); }
  }, [0, H - signH / 2, .4], 0, { px: 160, glow: 1.25 });
  // canopy / awning
  const cw = Math.min(bw * 1.4, 7);
  if (s.style === 'classic') { const aw = meshEnt('awning', g, prismMesh(1.6, .9, 1.2), PRESET.fabric(s.awning || '#1d2a24'), [-inner / 2 + (door + .5) * bw, glassTop - .7, 1], [0, 90, 0]); aw.setLocalScale(cw, 1, 1); }
  else { wbox(g, [-inner / 2 + (door + .5) * bw, 3.25, .9], [cw, .22, 1.8], metal); for (const e of [-1, 1]) wbox(g, [-inner / 2 + (door + .5) * bw + e * cw / 2.4, 3.9, .3], [.05, 1.3, .05], brass, { rot: [-38, 0, 0], shadows: false }); }
  batched(g);
  return { g, bays, bw, door, doorX: -inner / 2 + (door + .5) * bw, glassTop, bayGroups };   // add moving display items to bayGroups AFTER building() returns (they must not be batched)
}
function backdrop(s) {
  return once('bd-' + s.style + (s.accent || ''), () => {
    const t = ctex(512, 512, (g, w, h) => {
      if (s.style === 'available') { g.fillStyle = '#e6e1d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#16181c'; g.textAlign = 'center'; g.font = '700 58px Sora, sans-serif'; g.fillText('AVAILABLE', w / 2, h * .45); g.font = '500 26px Inter, sans-serif'; g.fillText('Storefront for lease', w / 2, h * .55); g.fillText('Apply at the Merchant Centre', w / 2, h * .61); return; }
      const base = { jewel: ['#1a1410', '#3b2a1c'], luxury: ['#22180f', '#5a3d22'], modern: ['#1c2028', '#3a4352'], service: ['#16202c', '#2d4258'], classic: ['#20160e', '#4a3420'] }[s.style] || ['#1c1c1c', '#3a3a3a'];
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, base[1]); gr.addColorStop(1, base[0]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const r = rng(s.style.length * 13);
      if (s.style === 'jewel' || s.style === 'luxury') { for (let k = 0; k < 6; k++) { const x = 40 + k * 86; const lg = g.createLinearGradient(x, 0, x + 40, 0); lg.addColorStop(0, 'rgba(255,215,160,0)'); lg.addColorStop(.5, 'rgba(255,215,160,.35)'); lg.addColorStop(1, 'rgba(255,215,160,0)'); g.fillStyle = lg; g.fillRect(x, 0, 40, h); } }
      if (s.style === 'modern' || s.style === 'service') { g.fillStyle = 'rgba(160,200,255,.25)'; for (let k = 0; k < 4; k++) g.fillRect(30 + k * 120, 60 + r() * 40, 90, 260); }
      if (s.style === 'classic') { g.strokeStyle = 'rgba(232,199,122,.35)'; g.lineWidth = 3; for (let k = 0; k < 3; k++) g.strokeRect(50 + k * 150, 80, 110, 300); }
    }, { repeat: false, key: 'bdt-' + s.style });
    return mat({ map: t, emap: t, e: '#ffffff', ei: .9, noCache: true });
  });
}

/* ---------- building types ---------- */
/* b: { type:'beaux'|'deco'|'modern'|'brick', w, depth, floors, seed, storefront:{...}, corner:'+x'|'-x'|null, interiorH } */
export function building(parent, b) {
  const g = ent(b.id || 'bldg', parent), D = b.depth || 24, baseH = b.baseH || 7.5;
  const fl = b.type === 'deco' ? 3.7 : b.type === 'modern' ? 4 : 3.6;
  const H = baseH + b.floors * fl;
  const wallM = { beaux: WALL.limestone(), deco: WALL.limestone(), modern: WALL.panel(), brick: WALL.brick() }[b.type];
  // massing: if the ground floor is a walk-in interior, the volume starts above it
  const massBase = b.interiorH ? b.interiorH : 0;
  wbox(g, [0, (H + massBase) / 2, -D / 2 - .7], [b.w, H - massBase, D - 1.4], wallM, { texel: 4 });
  const sf = storefront(g, { w: b.w, h: baseH, ...b.storefront });
  wbox(g, [0, baseH + .25, .2], [b.w + .2, .5, .6], b.type === 'modern' ? PRESET.brushed() : WALL.limestone(), { texel: 4 });
  const faces = [{ e: g, w: b.w }];
  if (b.corner) { // corner buildings show a second facade along the cross street
    const s = b.corner === '+x' ? 1 : -1, side = ent('side', g, [s * b.w / 2, 0, -D / 2]); side.setLocalEulerAngles(0, s * 90, 0); faces.push({ e: side, w: D });
    wbox(side, [0, baseH / 2, -.3], [D, baseH, .6], b.type === 'brick' ? WALL.rusticated() : WALL.rusticated(), { texel: 4 });
  }
  for (const F of faces) {
    if (b.type === 'beaux') {
      wbox(F.e, [0, baseH + 4, -.2], [F.w, 7, .5], WALL.rusticated(), { texel: 4 });
      shaft(F.e, { w: F.w, h0: baseH + 7.5, h1: H - 4, bay: 3.4, floor: fl, wall: WALL.limestone(), pier: WALL.limestone(), kind: 'classic', seed: b.seed, pierW: .9, pierD: .5, spandrelH: 1.1, sills: WALL.limestone() });
      shaft(F.e, { w: F.w, h0: H - 4, h1: H, bay: 3.4, floor: 4, wall: WALL.limestone(), pier: WALL.limestone(), kind: 'classic', seed: b.seed + 1, pierW: 1.2, pierD: .7 });
      cornice(F.e, F.w, H, WALL.limestone(), { depth: 1.4 });
    } else if (b.type === 'deco') {
      const s1 = Math.round(b.floors * .66), h1 = baseH + s1 * fl;
      wbox(F.e, [0, baseH + 2.5, -.15], [F.w, 5, .4], WALL.granite(), { texel: 3 });
      shaft(F.e, { w: F.w, h0: baseH + 5, h1, bay: 2.3, floor: fl, wall: WALL.limestone(), pier: WALL.limestone(), spandrel: PRESET.bronze(), kind: 'deco', seed: b.seed, pierW: .55, pierD: .55, spandrelH: 1.2 });
      if (F.e === g) { const up = ent('upper', g, [0, 0, -4]); const w2 = b.w - 8;
        wbox(up, [0, (H + h1) / 2, -D / 2 + 3], [w2, H - h1, D - 8], WALL.limestone(), { texel: 4 });
        shaft(up, { w: w2, h0: h1, h1: H, bay: 2.3, floor: fl, wall: WALL.limestone(), pier: WALL.limestone(), spandrel: PRESET.bronze(), kind: 'deco', seed: b.seed + 2, pierW: .55, pierD: .55, spandrelH: 1.2 });
        for (let k = 0; k < 3; k++) wbox(up, [0, H + 1 + k * 2, -D / 2 + 3], [w2 - 3 - k * 3, 2, D - 10 - k * 3], WALL.limestone(), { texel: 4 });
        for (let x = -w2 / 2 + 1; x <= w2 / 2 - 1; x += 2.3) wbox(up, [x, H + 3, .4], [.4, 6, .6], WALL.limestone(), { texel: 4 });
        wbox(g, [0, h1 + .4, -1.5], [b.w + .2, .8, 3.4], WALL.limestone(), { texel: 4 }); }
    } else if (b.type === 'modern') {
      shaft(F.e, { w: F.w, h0: baseH + .5, h1: H, bay: 1.5, floor: fl, wall: WALL.panel(), pier: PRESET.brushed(), spandrel: mat({ c: '#1d2229', m: .5, g: .8 }), kind: 'modern', seed: b.seed, pierW: .12, pierD: .7, spandrelH: .55 });
      wbox(F.e, [0, H + .6, -.3], [F.w + .4, 1.2, .9], PRESET.brushed(), { texel: 4 });
    } else { // brick prewar with limestone trim and quoins
      shaft(F.e, { w: F.w, h0: baseH + 1, h1: H - 1.5, bay: 3, floor: fl, wall: WALL.brick(), pier: WALL.brick(), spandrel: WALL.brick(), kind: 'brick', seed: b.seed, pierW: 1.1, pierD: .25, spandrelH: 1.3, sills: WALL.limestone() });
      wbox(F.e, [0, baseH + .5, -.1], [F.w, 1, .5], WALL.limestone(), { texel: 4 });
      for (const e of [-1, 1]) for (let y = baseH + 1; y < H - 1.5; y += 1.2) wbox(F.e, [e * (F.w / 2 - .45), y + .3, .05], [(y / 1.2 | 0) % 2 ? .9 : .6, .55, .3], WALL.limestone(), { texel: 4, shadows: false });
      cornice(F.e, F.w, H - 1.5, WALL.limestone(), { depth: 1 });
      wbox(F.e, [0, H + .3, -.4], [F.w, 1.2, .4], WALL.brick(), { texel: 4 });
    }
  }
  if (b.type === 'beaux' && b.mansard) { const m = meshEnt('mansard', g, prismMesh(D - 2, 4.5, 2), mat({ c: '#3b4a4a', m: .7, g: .45 }), [0, H + 1.1, -D / 2], [0, 90, 0]); m.setLocalScale(b.w - 1, 1, 1); }
  // rooftop plant (simple, far from the eye)
  wbox(g, [b.w * .2, H + 1.5, -D * .6], [4, 3, 3], mat({ c: '#4a4d52', g: .3 }), { shadows: false });
  batched(g);
  return { g, H, sf, baseH };
}
