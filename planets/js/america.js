/* Planet America · Fifth Avenue district (first commercial demonstration).
   Procedural architecture: every frontage building is a working place (showroom, merchant centre, concierge,
   professional exchange, dashboards, or an available storefront you can apply for). No real brands. */
import { K, ent, prim, mat, ctex, normalFromHeight, rng, speckle, setSky, sunLight, pointLight, sign, lod, gemMesh, meshEnt } from './kit.js';
import { FIFTH_AVENUE } from './registry.js';
const pc = window.pc;

const ROAD = 9, WALK = 7, FRONT = ROAD + WALK, DEPTH = 22, PODIUM = 8, FLOOR = 3.8, BAY = 4;

/* ---------- facade textures: 4 bays x 4 floors per tile, with varied lit windows ---------- */
const STYLES = {
  limestone: { wall: '#cdbf9f', frame: '#e2d6bb', glass: '#1c2a3a', lit: '#ffcf8a', litP: .42, win: [.2, .8, .16, .84] },
  granite: { wall: '#5b5652', frame: '#7a736c', glass: '#121b26', lit: '#ffd9a0', litP: .35, win: [.14, .86, .12, .88] },
  brick: { wall: '#7d4532', frame: '#d9cdb8', glass: '#1a2532', lit: '#ffc678', litP: .5, win: [.24, .76, .18, .82], brick: true },
  glass: { wall: '#2c3a4c', frame: '#8a97a8', glass: '#33506e', lit: '#f4f0e0', litP: .55, win: [.04, .96, .06, .94], curtain: true },
};
function facadeMaps(style, seed) {
  const S = STYLES[style], N = 4, px = 512, cell = px / N, r = rng(seed);
  const lit = Array.from({ length: N * N }, () => r() < S.litP ? .45 + r() * .55 : 0);
  const winRect = (i, j) => { const [x0, x1, y0, y1] = S.win; return [i * cell + x0 * cell, j * cell + y0 * cell, (x1 - x0) * cell, (y1 - y0) * cell]; };
  const diffuse = ctex(px, px, g => {
    speckle(g, px, px, rng(seed + 1), S.wall, .12, 9000);
    if (S.brick) { g.strokeStyle = 'rgba(40,20,14,.45)'; g.lineWidth = 1.2; for (let y = 0; y < px; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(px, y); g.stroke(); for (let x = (y / 8 % 2) * 10; x < px; x += 20) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 8); g.stroke(); } } }
    for (let j = 0; j < N; j++) {
      g.fillStyle = S.frame; g.fillRect(0, j * cell + cell * .9, px, cell * .05); // floor band
      for (let i = 0; i < N; i++) { const [x, y, w, h] = winRect(i, j);
        g.fillStyle = S.frame; g.fillRect(x - 3, y - 3, w + 6, h + 6);
        const gr = g.createLinearGradient(x, y, x + w * .6, y + h); gr.addColorStop(0, S.glass); gr.addColorStop(.55, shade(S.glass, 1.6)); gr.addColorStop(1, S.glass); g.fillStyle = gr; g.fillRect(x, y, w, h);
        g.fillStyle = S.frame; g.fillRect(x + w / 2 - 1.5, y, 3, h); if (!S.curtain) g.fillRect(x, y + h * .38, w, 3); }
    }
  }, { key: 'fd-' + style + seed });
  const emissive = ctex(px, px, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, px, px);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const L = lit[j * N + i]; if (!L) continue; const [x, y, w, h] = winRect(i, j);
      const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, shade(S.lit, .55 * L)); gr.addColorStop(1, shade(S.lit, L)); g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x + w / 2 - 1.5, y, 3, h); }
  }, { key: 'fe-' + style + seed });
  const gloss = ctex(px, px, g => { g.fillStyle = '#3a3a3a'; g.fillRect(0, 0, px, px); g.fillStyle = '#f2f2f2'; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const [x, y, w, h] = winRect(i, j); g.fillRect(x, y, w, h); } }, { srgb: false, key: 'fg-' + style });
  const normal = normalFromHeight(256, 256, (g, w, h) => { const c = w / N; g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const [x0, x1, y0, y1] = S.win; g.fillStyle = '#d0d0d0'; g.fillRect(i * c + x0 * c - 2, j * c + y0 * c - 2, (x1 - x0) * c + 4, (y1 - y0) * c + 4); g.fillStyle = '#404040'; g.fillRect(i * c + x0 * c, j * c + y0 * c, (x1 - x0) * c, (y1 - y0) * c); }
  }, 4, 'fn-' + style);
  return { diffuse, emissive, gloss, normal };
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; }
function facadeMat(style, seed, tx, ty, night) {
  const M = facadeMaps(style, seed);
  return mat({ map: M.diffuse, emap: M.emissive, e: '#ffffff', ei: night, gmap: M.gloss, nmap: M.normal, bump: .8, g: .75, m: style === 'glass' ? .3 : 0, tile: [tx, ty], noCache: true });
}

/* ---------- ground: asphalt, sidewalks, curbs ---------- */
function buildStreet(root, len) {
  const asphalt = ctex(512, 1024, (g, w, h) => {
    speckle(g, w, h, rng(11), '#2b2c2f', .18, 26000);
    g.fillStyle = 'rgba(240,240,235,.85)'; // dashed lane lines for a four-lane one-way avenue
    for (const lx of [.25, .5, .75]) for (let y = 0; y < h; y += 128) g.fillRect(lx * w - 3, y, 6, 64);
    g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(14, 0, 6, h); g.fillRect(w - 20, 0, 6, h);
    g.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 20 + Math.random() * 60, 8 + Math.random() * 20, 0, 0, 7); g.fill(); }
  }, { key: 'asphalt' });
  const asphaltN = normalFromHeight(256, 256, (g, w, h) => speckle(g, w, h, rng(12), '#808080', .5, 14000), 2.5, 'asphalt-n');
  const pavers = ctex(512, 512, (g, w, h) => { speckle(g, w, h, rng(21), '#a9a39a', .14, 12000); g.strokeStyle = 'rgba(60,55,50,.5)'; g.lineWidth = 2; for (let y = 0; y <= h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let x = 0; x <= w; x += 256) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, { key: 'pavers' });
  const paversN = normalFromHeight(256, 256, (g, w, h) => { g.fillStyle = '#909090'; g.fillRect(0, 0, w, h); g.fillStyle = '#505050'; for (let y = 0; y <= h; y += 64) g.fillRect(0, y - 1, w, 3); for (let x = 0; x <= w; x += 128) g.fillRect(x - 1, 0, 3, h); }, 3, 'pavers-n');
  prim('box', root, [0, -.05, 0], [ROAD * 2, .1, len], mat({ map: asphalt, nmap: asphaltN, bump: .6, g: .32, tile: [1, len / 36] }), null, false);
  for (const s of [-1, 1]) {
    prim('box', root, [s * (ROAD + WALK / 2), .07, 0], [WALK, .14, len], mat({ map: pavers, nmap: paversN, g: .4, tile: [WALK / 4, len / 4] }), null, false);
    prim('box', root, [s * (ROAD + .15), .08, 0], [.3, .16, len], mat({ c: '#8e8a84', g: .35 }), null, false);
  }
  prim('box', root, [0, -.2, 0], [600, .2, 600], mat({ c: '#1b1c1f', g: .2 }), null, false);
}

/* ---------- one building: storefront podium + facade tower ---------- */
function buildBuilding(root, B, i, night) {
  const s = B.side, z = B.z, w = B.w, H = PODIUM + B.floors * FLOOR, fx = s * FRONT, cx = s * (FRONT + DEPTH / 2);
  const g = ent(B.id, root);
  const near = ent('near', g), far = ent('far', g);
  const stone = mat({ c: B.facade === 'granite' ? '#4c4844' : B.facade === 'brick' ? '#b7a68a' : '#d6cab0', g: .45, nmap: normalFromHeight(128, 128, (gg, ww, hh) => speckle(gg, ww, hh, rng(5), '#808080', .4, 3000), 1.5, 'stone-n') });
  const bronze = mat({ c: '#3a2c20', m: 1, g: .62 });
  const brass = mat({ c: '#d4b06a', m: 1, g: .86 });
  // tower volume with facade panels on the street face and both sides
  const setback = B.floors > 12 ? Math.round(B.floors * .62) : B.floors;
  const h1 = PODIUM + setback * FLOOR, h2 = H;
  prim('box', g, [cx, h1 / 2, z], [DEPTH, h1, w], mat({ c: '#3a3d44', g: .3 }));
  const front = facadeMat(B.facade, i * 7 + 3, w / (BAY * 4), setback / 4, night);
  prim('box', g, [fx + s * -.01, PODIUM + (h1 - PODIUM) / 2, z], [.2, h1 - PODIUM, w], front, null, false);
  const side = facadeMat(B.facade, i * 7 + 5, DEPTH / (BAY * 4), setback / 4, night);
  for (const e of [-1, 1]) prim('box', g, [cx, PODIUM + (h1 - PODIUM) / 2, z + e * (w / 2 + .01)], [DEPTH, h1 - PODIUM, .2], side, null, false);
  if (setback < B.floors) { const w2 = w - 6, d2 = DEPTH - 6, cx2 = s * (FRONT + 3 + d2 / 2), hh = h2 - h1;
    prim('box', g, [cx2, h1 + hh / 2, z], [d2, hh, w2], mat({ c: '#3a3d44', g: .3 }));
    prim('box', g, [s * (FRONT + 3) - s * .01, h1 + hh / 2, z], [.2, hh, w2], facadeMat(B.facade, i * 7 + 6, w2 / (BAY * 4), (B.floors - setback) / 4, night), null, false);
    prim('box', g, [cx, h1 + .3, z], [DEPTH + .8, .6, w + .8], stone); }
  if (setback < B.floors) prim('box', g, [s * (FRONT + 3 + (DEPTH - 6) / 2), h2 + .4, z], [DEPTH - 5.2, .8, w - 5.2], stone);
  else prim('box', g, [cx, h2 + .4, z], [DEPTH + .8, .8, w + .8], stone);
  // rooftop plant (far detail only)
  prim('box', far, [cx + s * 3, h2 + 2, z - w * .2], [5, 3, 4], mat({ c: '#55585e', g: .3 }), null, false);
  prim('cylinder', far, [cx - s * 4, h2 + 2.4, z + w * .25], [3, 4, 3], mat({ c: '#6b5444', g: .25 }), null, false);

  // podium: pilasters, cornice, display window, door, canopy, signage
  prim('box', g, [fx + s * -.4, PODIUM + .5, z], [1.4, 1, w + 1], stone);                 // cornice
  prim('box', g, [fx + s * -.2, .4, z], [1, .8, w], stone);                                // plinth
  for (const e of [-1, 1]) prim('box', g, [fx + s * -.3, PODIUM / 2, z + e * (w / 2 - .6)], [1.2, PODIUM, 1.2], stone);
  const winW = w - 3.2;
  const interiorTex = ctex(512, 256, (gg, ww, hh) => {
    const gr = gg.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, '#3a2a1c'); gr.addColorStop(.7, '#6a4a2c'); gr.addColorStop(1, '#2a1c12'); gg.fillStyle = gr; gg.fillRect(0, 0, ww, hh);
    const r = rng(i + 40);
    if (B.kind === 'available') { gg.fillStyle = '#d8d2c4'; gg.fillRect(0, 0, ww, hh); gg.fillStyle = '#1b1c1f'; gg.font = '700 40px Sora, sans-serif'; gg.textAlign = 'center'; gg.fillText('AVAILABLE', ww / 2, hh / 2 - 6); gg.font = '500 22px Inter, sans-serif'; gg.fillText('Apply in the Merchant Centre', ww / 2, hh / 2 + 30); return; }
    for (let k = 0; k < 7; k++) { const x = 30 + k * 70; gg.fillStyle = `rgba(255,214,150,${.25 + r() * .3})`; gg.fillRect(x, 20, 6, hh - 60); }
    gg.fillStyle = 'rgba(255,230,190,.55)'; for (let k = 0; k < 3; k++) gg.fillRect(40 + k * 160, hh * .55, 120, 6);
  }, { repeat: false, key: 'int-' + B.id });
  // interior back wall (emissive, gives depth behind glass) and floor
  prim('box', g, [fx + s * 2.6, PODIUM * .45, z], [.1, PODIUM * .8, winW], mat({ emap: interiorTex, e: '#ffffff', ei: B.kind === 'available' ? .6 : 1.4, map: interiorTex, noCache: true }), null, false);
  prim('box', g, [fx + s * 1.4, .82, z], [2.6, .04, winW], mat({ c: '#e8e1d4', g: .9 }), null, false);
  prim('box', g, [fx + s * .05, PODIUM * .45 + .4, z], [.04, PODIUM * .8 - .4, winW], mat({ glass: .18 }), null, false);
  for (const y of [.85, PODIUM * .85 + .4]) prim('box', g, [fx + s * -.05, y, z], [.18, .12, winW + .2], brass, null, false);
  for (let k = -2; k <= 2; k++) prim('box', g, [fx + s * -.05, PODIUM * .45 + .4, z + k * winW / 5], [.14, PODIUM * .8 - .4, .1], bronze, null, false);
  // canopy and sign
  prim('box', g, [fx + s * -1.2, PODIUM * .62, z], [2.6, .18, Math.min(8, winW * .45)], bronze);
  for (const e of [-1, 1]) prim('cylinder', g, [fx + s * -2.3, PODIUM * .62 + .5, z + e * Math.min(8, winW * .45) / 2.2], [.05, 1.1, .05], brass, [0, 0, s * 35], false);
  const label = B.kind === 'available' ? 'Storefront available' : B.name;
  sign(g, Math.min(winW, 14), 1.1, (gg, ww, hh) => {
    gg.clearRect(0, 0, ww, hh); gg.fillStyle = B.kind === 'available' ? 'rgba(20,22,26,.0)' : 'rgba(10,10,12,.0)';
    gg.fillStyle = '#e8c77a'; gg.font = `600 ${Math.round(hh * .52)}px Sora, sans-serif`; gg.textAlign = 'center'; gg.textBaseline = 'middle';
    gg.fillText(label.toUpperCase(), ww / 2, hh / 2, ww - 20);
  }, [fx + s * -.25, PODIUM - .2, z], s > 0 ? -90 : 90, { px: 128, glow: 1.6 });
  // window display (near detail): plinths with sparkling stones for showrooms
  if (B.kind === 'showroom') {
    const stoneM = mat({ gem: true }), plinth = mat({ c: '#efe9df', g: .8 });
    for (let k = -1; k <= 1; k++) { const pz = z + k * winW / 3.2;
      prim('box', near, [fx + s * 1, 1.3, pz], [.7, 1, .7], plinth, null, false);
      const gm = meshEnt('gem', near, gemMesh(.14, 12), stoneM, [fx + s * 1, 1.95, pz], [0, 0, 0], false); gm.tags.add('spin');
      pointLight(near, [fx + s * .6, 3.4, pz], '#fff1d8', 1.2, 3.5); }
  }
  if (B.kind === 'ai-concierge') { // holographic kiosk on the sidewalk
    const k = ent('kiosk', g, [s * (ROAD + 3.2), 0, z]);
    prim('cylinder', k, [0, .6, 0], [1.2, 1.2, 1.2], mat({ c: '#1c2230', m: .6, g: .7 }));
    prim('cylinder', k, [0, 1.6, 0], [.9, .9, .9], mat({ unlit: true, e: '#4fd1ff', ei: 1.4, op: .35 }), null, false);
    prim('sphere', k, [0, 2.4, 0], .5, mat({ unlit: true, e: '#8fe6ff', ei: 2 }), null, false);
  }
  lod(near, far, [fx, 4, z], 70);
  return { g, H };
}

/* ---------- street furniture ---------- */
function buildFurniture(root, len, night) {
  const pole = mat({ c: '#1d2024', m: .9, g: .55 }), lampHead = mat({ unlit: true, e: '#ffd8a0', ei: 2.4 }), planter = mat({ c: '#6d6862', g: .35 });
  const leaf = mat({ c: '#2d4a2a', g: .25, sheen: '#5d7a4a' }), bark = mat({ c: '#3b2f26', g: .2 }), bench = mat({ c: '#5b3e28', g: .45 });
  const lights = K.quality === 'high' ? 1 : 0;
  for (let z = -len / 2 + 10; z < len / 2; z += 18) for (const s of [-1, 1]) {
    const x = s * (ROAD + .9), l = ent('lamp', root, [x, 0, z]);
    prim('cylinder', l, [0, 3, 0], [.18, 6, .18], pole, null, true);
    prim('box', l, [-s * .7, 6, 0], [1.6, .12, .12], pole, null, false);
    prim('cylinder', l, [-s * 1.4, 5.85, 0], [.55, .18, .55], lampHead, null, false);
    if (lights && Math.abs(z) < 90) pointLight(l, [-s * 1.4, 5.4, 0], '#ffcf96', 2.2, 16);
  }
  for (let z = -len / 2 + 19; z < len / 2; z += 18) for (const s of [-1, 1]) {
    const t = ent('tree', root, [s * (ROAD + 2.6), 0, z]), r = rng(Math.round(z * 10 + s));
    prim('box', t, [0, .35, 0], [1.6, .7, 1.6], planter);
    const near = ent('near', t), far = ent('far', t);
    prim('cylinder', t, [0, 2, 0], [.22, 3, .22], bark);
    for (let k = 0; k < 4; k++) prim('sphere', near, [(r() - .5) * 1.2, 3.6 + k * .45, (r() - .5) * 1.2], 1.4 + r() * .8, leaf);
    prim('sphere', far, [0, 4, 0], [2.6, 2.4, 2.6], leaf);
    lod(near, far, [s * (ROAD + 2.6), 3, z], 55);
    if (k2(z)) prim('box', root, [s * (ROAD + 4.6), .45, z + 5], [.5, .9, 2.4], bench);
  }
  function k2(z) { return Math.round(z) % 36 === 1 || Math.round(z) % 36 === -35; }
}

/* ---------- avenue ends: arrival plaza (south) and park (north) ---------- */
function buildEnds(root, len) {
  const N = -len / 2, S = len / 2;
  prim('box', root, [0, .02, N - 30], [80, .1, 50], mat({ c: '#2f4a2c', g: .2 }), null, false); // park lawn
  const leaf = mat({ c: '#2a4628', g: .25, sheen: '#4d6e3a' }), bark = mat({ c: '#3b2f26', g: .2 });
  const r = rng(77);
  for (let k = 0; k < 26; k++) { const x = (r() - .5) * 70, z = N - 10 - r() * 40; prim('cylinder', root, [x, 2, z], [.3, 4, .3], bark); prim('sphere', root, [x, 5.2, z], 4 + r() * 2.5, leaf); }
  prim('box', root, [0, .5, N - 6], [60, 1, 1], mat({ c: '#8c857a', g: .4 }));
  // arrival plaza with a portal ring back to the Milky Way
  prim('cylinder', root, [0, .05, S + 14], [26, .1, 26], mat({ c: '#b9b2a6', g: .55 }), null, false);
  const ring = ent('portal', root, [0, 0, S + 18]);
  prim('cylinder', ring, [0, .3, 0], [7, .6, 7], mat({ c: '#22252b', m: .8, g: .7 }));
  prim('torus', ring, [0, 4.6, 0], [7, 7, 7], mat({ c: '#e8c77a', m: 1, g: .9 }), [90, 0, 0]);
  prim('cylinder', ring, [0, 4.6, 0], [5.6, .05, 5.6], mat({ unlit: true, e: '#7fb3ff', ei: 1.2, op: .35 }), [90, 0, 0], false);
}

export async function buildAmerica(app, step) {
  const root = new pc.Entity('america'); app.root.addChild(root);
  const LEN = 230, night = .75;
  const sun = sunLight('#ffc993', 2.1, [78, -62, 0], 140);
  const up = sun.up.clone();
  await step('Painting the evening sky', () => setSky({ top: '#1d3462', horizon: '#e9a46a', ground: '#2a2620', sun: '#ffd2a0', sunDir: [up.x, up.y, up.z], haze: '#f3c49a', exposure: 1.15, skyIntensity: 1 }));
  app.scene.ambientLight = new pc.Color(.08, .09, .12);
  try { app.scene.fog.type = pc.FOG_EXP2; app.scene.fog.color = new pc.Color(.62, .5, .46); app.scene.fog.density = .0042; } catch (e) {}
  await step('Laying Fifth Avenue', () => { buildStreet(root, LEN); buildEnds(root, LEN); });
  const places = [];
  for (let i = 0; i < FIFTH_AVENUE.length; i += 2) {
    await step(`Raising buildings ${i + 1}–${Math.min(i + 2, FIFTH_AVENUE.length)} of ${FIFTH_AVENUE.length}`, () => {
      for (const B of FIFTH_AVENUE.slice(i, i + 2)) {
        const { H } = buildBuilding(root, B, FIFTH_AVENUE.indexOf(B), night);
        const s = B.side, fx = s * FRONT;
        places.push({ ...B, planet: 'america',
          box: { min: new pc.Vec3(Math.min(fx, fx + s * 3) - .5, 0, B.z - B.w / 2), max: new pc.Vec3(Math.max(fx, fx + s * 3) + .5, PODIUM + 1, B.z + B.w / 2) },
          tag: [fx - s * .5, PODIUM + 1.6, B.z], view: { pos: [-s * 2, 3.4, B.z + 15], look: [fx, 4.4, B.z] } });
      }
    });
  }
  await step('Placing lamps and trees', () => buildFurniture(root, LEN, night));
  return { root, places, spawn: { pos: [0, 3.4, LEN / 2 + 6], yaw: 0, pitch: 2 }, bounds: { x: [-FRONT + 1, FRONT - 1], z: [-LEN / 2 - 30, LEN / 2 + 30], y: [1.7, 60] } };
}
