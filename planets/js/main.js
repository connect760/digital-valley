/* Milky Way economic districts — application shell.
   Scenes: planet selector (default), Planet America · Fifth Avenue (?planet=america), Planet Hausa (?planet=hausa).
   Options: ?gpu=webgpu (experimental, falls back to WebGL 2) · ?quality=low|med|high · ?mode=2d · ?stats=1 */
import { K, createApp, camera, updateLod, progressive, ent } from './kit.js';
import { Controls, joystick } from './controls.js';
import { PLANETS, ENTITY, COMPLIANCE, COUNTRIES, complianceFor, loadDemo, INDICATORS, INDICATOR_COUNTRIES, PLANET_CAPACITY, MEMBER_TARGET_PER_PLANET } from './registry.js';
import { store } from './store.js';
import * as Models from './models.js';

const pc = window.pc;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const Q = new URLSearchParams(location.search);
const PLANET = ['america', 'hausa'].includes(Q.get('planet')) ? Q.get('planet') : 'galaxy';
const money = (n, c = 'USD') => n ? new Intl.NumberFormat('en-US', { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(n) : 'Price on request';
const demoBadge = r => r && r.demo ? '<span class="demo">DEMO</span>' : '';
let DEMO = { merchants: {}, products: [], directory: { projects: [], professionals: [], opportunities: [] } };
let showDemo = localStorage.getItem('mw:showDemo') !== 'off';
const S = { places: [], controls: null, scene: null, inspect: null, peers: new Map(), net: null, indicators: null };

/* ================= boot ================= */
const loadBar = $('#loadBar'), loadMsg = $('#loadMsg');
const step = (msg, fn) => new Promise(r => { loadMsg.textContent = msg + '…'; requestAnimationFrame(() => setTimeout(() => { fn(); r(); }, 0)); });

async function boot() {
  document.querySelectorAll('#nav [data-p]').forEach(a => a.classList.toggle('on', a.dataset.p === PLANET));
  document.querySelectorAll('#nav [data-only]').forEach(a => { if (a.dataset.only !== PLANET) a.remove(); });
  if (PLANET === 'america') { const h = document.querySelector('#nav [data-p=hausa]'); if (h) h.remove(); }
  $('#legalBtn').onclick = openLegal; $('#listBtn').onclick = () => setFlat(!document.body.classList.contains('flat'));
  wireAI(); wireSheet();
  // The account check runs beside the 3D start, never in front of it: a slow network must not leave the visitor on a loading screen.
  store.init().then(() => { banner(); });
  DEMO = await loadDemo().catch(() => DEMO);
  banner();
  const webgl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } })();
  if (Q.get('mode') === '2d' || (!webgl && !navigator.gpu)) { done(); renderWhere(); return setFlat(true, !webgl ? 'This device does not support 3D (WebGL 2), so the list view is shown.' : ''); }
  try {
    const app = await createApp($('#c'), { gpu: Q.get('gpu') || 'webgl2', quality: Q.get('quality') || undefined });
    const { cam } = camera(PLANET === 'galaxy' ? 45 : 55);
    const controls = S.controls = new Controls(app, cam, $('#c'));
    joystick($('#joy'), controls);
    let steps = 0; const stepP = async (m, fn) => { steps++; loadBar.style.width = Math.min(95, steps * 9) + '%'; await step(m, fn); };
    const mod = PLANET === 'america' ? await import('./fifth/fifth.js') : PLANET === 'hausa' ? await import('./hausa.js') : await import('./galaxy.js');
    const scene = S.scene = await (PLANET === 'america' ? mod.buildFifth : PLANET === 'hausa' ? mod.buildHausa : mod.buildGalaxy)(app, stepP);
    S.places = scene.places;
    if (scene.spawn.orbit) { controls.setOrbit([0, 0, -4], 62, { yaw: 0, pitch: 18, min: 25, max: 110 }); controls.autoSpin = true; }
    else { controls.setWalk(scene.spawn.pos, scene.spawn.yaw, scene.spawn.pitch); if (scene.bounds) controls.bounds = scene.bounds; $('#joy').classList.add('on'); }
    if (scene.isFree) { controls.isFree = scene.isFree; controls.eye = 1.7; }
    controls.onTap = (x, y) => { const inside = scene.inside && scene.inside(controls.pos.x, controls.pos.z);
      const hit = controls.pick(x, y, inside ? S.places.filter(p => p.kind === 'product' || p.kind === 'enter') : S.places); if (hit) visit(hit); };
    buildLabels();
    if (PLANET !== 'galaxy') startPresence();
    let acc = 0, frames = 0, last = performance.now();
    app.on('update', dt => {
      controls.update(dt);
      updateLod(cam.getPosition());
      if (!S.inspect) { for (const e of app.root.findByTag('spin')) e.rotateLocal(0, dt * 25, 0); for (const e of app.root.findByTag('spin-slow')) e.rotateLocal(0, dt * 9, 0); }
      if (PLANET === 'america') fifthTick(dt, cam);
      placeLabels(cam); presenceTick(dt);
      frames++; acc += dt; if (acc > .5) { perf(frames / acc, app); frames = 0; acc = 0; }
    });
    if (Q.get('stats') === '1') { $('#perf').classList.add('on'); try { new pc.MiniStats(app); } catch (e) {} }
    renderWhere(); done();
    window.__mw = { app, controls, places: S.places, backend: K.backend, quality: K.quality, visit, openProduct }; // used by automated checks
    if (scene.loadPeople) setTimeout(scene.loadPeople, 600);
    if (PLANET === 'america') { adaptive(app); timeOfDay(); }
    const qp = Q.get('place'), qv = Q.get('view');
    if (qp) { const p = S.places.find(p => p.id === qp || p.productId === qp); if (p) visit(p); }
    else if (qv === 'inside' && scene.enterView) controls.glideTo(scene.enterView.pos, scene.enterView.look, 1);
    else if (scene.intro && qv !== 'street') controls.play(scene.intro);
    else if (scene.intro) { const l = scene.intro[scene.intro.length - 1]; controls.glideTo(l.pos, l.look, 1); }
  } catch (e) {
    console.error(e); done(); renderWhere();
    setFlat(true, 'The 3D view could not start on this device, so the list view is shown.');
  }
}
function done() { loadBar.style.width = '100%'; setTimeout(() => $('#load').classList.add('done'), 150); }
function banner() {
  const b = $('#banner');
  b.textContent = store.mode === 'cloud' ? `Prototype · signed in · records are saved to your Digital Valley account` :
    store.user ? 'Prototype · the Milky Way database tables are not switched on yet, so records stay in this browser' :
    'Prototype · not signed in, records stay in this browser only · items marked DEMO are fictional';
}
function perf(fps, app) {
  const st = app.stats || {}; const dc = st.drawCalls ? st.drawCalls.total : '–', tri = st.frame ? st.frame.triangles : '–';
  $('#perf').textContent = `${K.backend.toUpperCase()} · ${K.quality} · ${fps.toFixed(0)} fps · ${(1000 / fps).toFixed(1)} ms · ${dc} draws · ${typeof tri === 'number' ? (tri / 1000).toFixed(0) + 'k' : tri} tris`;
  window.__mwPerf = { fps, dc, tri };
}

/* ================= labels ================= */
function buildLabels() {
  const L = $('#labels'); L.innerHTML = '';
  for (const p of S.places) { if (p.noTag || !p.tag) continue; const d = document.createElement('div'); d.className = 'tag' + (p.walkIn ? ' flag' : ''); d.innerHTML = `${esc(shortName(p))}${p.kind === 'available' ? '<small>Apply for this unit</small>' : p.status === 'preview' ? '<small>Preview</small>' : ''}`; d.onclick = () => visit(p); L.appendChild(d); p.el = d; }
}
const shortName = p => p.kind === 'available' ? p.name.replace(' available', '') : p.name;
const tmpV = new pc.Vec3();
function placeLabels(cam) {
  const cp = cam.getPosition(), w = innerWidth, h = innerHeight, inspecting = !!S.inspect;
  for (const p of S.places) { if (!p.el) continue; tmpV.set(...p.tag); const d = tmpV.distance(cp);
    const vis = !inspecting && d < (PLANET === 'galaxy' ? 400 : 85);
    if (!vis) { p.el.style.display = 'none'; continue; }
    const s = cam.camera.worldToScreen(tmpV); if (s.z < 0 || s.x < -50 || s.x > w + 50 || s.y < 0 || s.y > h) { p.el.style.display = 'none'; continue; }
    p.el.style.display = ''; p.el.style.left = s.x + 'px'; p.el.style.top = s.y + 'px'; p.el.style.opacity = Math.max(.35, 1 - d / 95); }
}

/* ================= presence (real-time multiplayer foundation) ================= */
const peerEnts = new Map(); let sendT = 0;
function startPresence() {
  if (!store.sb) return;
  S.net = store.presence(PLANET, store.user ? (store.user.name || 'Member') : 'Guest', peers => { S.peers = peers; renderWhere(); });
}
function presenceTick(dt) {
  if (!S.net || !S.controls) return;
  sendT += dt; if (sendT > .4) { sendT = 0; const p = S.controls.pos; S.net.send([+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)]); }
  for (const [k, p] of S.peers) { if (!p.pos) continue; let e = peerEnts.get(k);
    if (!e) { e = new pc.Entity('peer'); e.addComponent('render', { type: 'capsule' }); const m = new pc.StandardMaterial(); m.diffuse = new pc.Color(.3, .8, 1); m.emissive = new pc.Color(.1, .4, .6); m.update(); e.render.material = m; K.app.root.addChild(e); peerEnts.set(k, e); }
    const cur = e.getPosition(); e.setPosition(cur.x + (p.pos[0] - cur.x) * .15, 1, cur.z + (p.pos[2] - cur.z) * .15); }
  for (const [k, e] of peerEnts) if (!S.peers.has(k)) { e.destroy(); peerEnts.delete(k); }
}

/* ================= districts with their own page (registry entries with an href) ================= */
const linkedDistricts = P => P.districts.filter(d => d.href);
const districtLinks = P => linkedDistricts(P).length ? `<div class="row">${linkedDistricts(P).map(d => `<a class="btn sm gold" href="${esc(d.href)}">Enter ${esc(d.name)}</a>`).join('')}</div>` : '';

/* ================= where-am-I card ================= */
function renderWhere() {
  const P = PLANETS.find(p => p.id === PLANET);
  const online = S.peers.size ? `${S.peers.size + 1} people here now` : (store.sb ? 'Live presence on' : '');
  $('#where').innerHTML = P ? `<h1>${esc(P.name)}</h1><p>${esc(P.districts[0].name)} · ${esc(P.tagline)}</p>
    <div class="row"><span class="chip warn">Preview</span><span class="chip">${esc(online || 'Single-player preview')}</span></div>${districtLinks(P)}
    <p style="margin-top:8px">${matchMedia('(pointer:coarse)').matches ? 'Drag to look, use the joystick to walk, tap a building or label.' : 'Drag to look · WASD or arrows to walk · Shift to run · click a building or label.'}</p>`
    : `<h1>The Milky Way</h1><p>Choose a planet. ${PLANETS.length} demonstration planets are open; ${(PLANET_CAPACITY - PLANETS.length).toLocaleString()} more are reserved for community consultation under the charter.</p>
    <div class="row">${PLANETS.map(p => `<a class="btn sm" href="./?planet=${p.id}">${esc(p.name)}</a>`).join('')}</div>`;
}

/* ================= sheet (side panel) ================= */
function wireSheet() { $('#sheetX').onclick = closeSheet; addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#modal').classList.contains('open')) closeModal(); else if (S.inspect) closeInspect(); else closeSheet(); } }); }
function openSheet(title, tabs, render) {
  $('#sheetTitle').textContent = title; const T = $('#sheetTabs'); T.innerHTML = '';
  const show = i => { [...T.children].forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); }); const body = $('#sheetBody'); body.innerHTML = ''; body.scrollTop = 0; (tabs ? tabs[i][1] : render)(body); };
  if (tabs) tabs.forEach(([name], i) => { const b = document.createElement('button'); b.textContent = name; b.setAttribute('role', 'tab'); b.onclick = () => show(i); T.appendChild(b); });
  T.style.display = tabs ? '' : 'none';
  $('#sheet').classList.add('open'); show(0); $('#sheetX').focus({ preventScroll: true });
}
function closeSheet() { $('#sheet').classList.remove('open'); }
const html = (el, s) => { el.insertAdjacentHTML('beforeend', s); return el.lastElementChild; };

/* ================= visiting a place ================= */
function visit(p) {
  if (p.kind === 'product') return openProduct(p.productId, p.item);
  if (p.kind === 'enter') return enterShop();
  if (p.view && S.controls) S.controls.glideTo(p.view.pos, p.view.look, 1400);
  if (PLANET === 'galaxy') return planetCard(p);
  const open = {
    showroom: () => showroom(p), 'merchant-centre': () => merchantCentre(p), 'merchant-dashboard': () => merchantDashboard(), 'ai-concierge': () => openAI(`Hello. I can search products and merchants on Fifth Avenue, explain how enquiries and purchase requests work, and prepare a purchase request for you to approve.`),
    professional: () => professionalExchange(p), available: () => merchantCentre(p, p.id),
    entry: () => planetInfo('hausa'), 'community-centre': () => communityCentre(), 'council-hq': () => councilHQ(), enterprise: () => enterpriseCentre(), partnerships: () => partnerships(), research: () => councilHQ(0),
  }[p.kind];
  if (open) setTimeout(open, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500);
}
function planetCard(p) {
  if (p.kind === 'hub') return openSheet('Digital Valley hub', null, b => html(b, `<p>The Digital Valley hub links every planet. It is the main Digital Valley world, with the Grand Mall, the Academy and governance.</p><a class="btn pri" href="../">Go to Digital Valley</a>`));
  planetInfo(p.id);
}
function planetInfo(id) {
  const P = PLANETS.find(x => x.id === id);
  openSheet(P.name, null, b => html(b, `<div>
    <p>${esc(P.tagline)}</p>
    <dl class="kv"><dt>Community</dt><dd>${esc(P.community)}</dd><dt>Status</dt><dd><span class="chip warn">Preview</span></dd><dt>District</dt><dd>${esc(P.districts[0].name)}</dd>
    <dt>Membership goal</dt><dd>${MEMBER_TARGET_PER_PLANET.toLocaleString()} invited professionals, business people, scientists and educators (goal, not a current count)</dd></dl>
    <div class="note">${esc(P.districts[0].note)}</div>${linkedDistricts(P).map(d => `<div class="card"><h3>${esc(d.name)}</h3><p>${esc(d.note)}</p><a class="btn sm gold" href="${esc(d.href)}">Enter ${esc(d.name)}</a></div>`).join('')}<div class="note warn">${esc(P.review)}</div>
    <p style="margin-top:12px">${PLANET === id ? '' : `<a class="btn pri" href="./?planet=${P.id}">Travel to ${esc(P.name)}</a>`}</p></div>`));
}

/* ================= commerce: showrooms, inspection, enquiries, purchase requests ================= */
function productsFor(merchantId) { return DEMO.products.filter(p => p.merchant === merchantId && (showDemo || !p.demo)); }
function showroom(p) {
  const M = DEMO.merchants[p.merchant];
  openSheet(M ? M.name : p.name, null, b => {
    html(b, `<div><p>${esc(p.name)} ${demoBadge(M)}</p><p style="color:var(--mute)">${esc(M ? M.blurb : '')}</p>
      <div class="note warn">This is a demonstration merchant with fictional products and illustrative prices. Requests sent here are saved as demo records and will not be fulfilled.</div></div>`);
    const list = productsFor(p.merchant);
    if (!list.length) html(b, `<p>Demo data is hidden. <button class="btn sm" id="sd">Show demo data</button></p>`).querySelector('#sd').onclick = () => { setShowDemo(true); showroom(p); };
    for (const pr of list) { const c = html(b, `<div class="card"><h3>${esc(pr.name)} ${demoBadge(pr)}</h3><p>${money(pr.price, pr.currency)} · ${pr.mode === 'buy' ? 'Purchase request' : 'Quote on request'}</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn sm pri" data-a="i">Inspect in 3D</button><button class="btn sm" data-a="e">Send enquiry</button>${pr.mode === 'buy' ? '<button class="btn sm gold" data-a="b">Request to buy</button>' : ''}</div></div>`);
      c.querySelector('[data-a=i]').onclick = () => openProduct(pr.id); c.querySelector('[data-a=e]').onclick = () => enquiry(pr);
      const bb = c.querySelector('[data-a=b]'); if (bb) bb.onclick = () => purchaseRequest(pr); }
    html(b, `<button class="btn" style="margin-top:6px">Ask the AI shopping assistant</button>`).onclick = () => openAI(`I can compare these pieces, answer questions about enquiries, returns and payment, and prepare a purchase request for you to approve.`);
  });
}
/* inspection stage: a dark gallery far from the street, lit by spotlights and reflecting the sky probe */
let stage = null;
function ensureStage() {
  if (stage) return stage;
  const root = ent('stage', null, [0, 0, 900]);
  const back = new pc.StandardMaterial(); back.diffuse = new pc.Color(.03, .03, .045); back.gloss = .2; back.cull = pc.CULLFACE_FRONT; back.useSkybox = false; back.update();
  const dome = new pc.Entity('dome'); dome.addComponent('render', { type: 'sphere', material: back }); dome.setLocalScale(60, 60, 60); root.addChild(dome);
  const plinthM = new pc.StandardMaterial(); plinthM.diffuse = new pc.Color(.08, .07, .07); plinthM.useMetalness = true; plinthM.metalness = 0; plinthM.gloss = .3; plinthM.useSheen = true; plinthM.sheen = new pc.Color(.25, .2, .25); plinthM.update();
  const pl = new pc.Entity('plinth'); pl.addComponent('render', { type: 'cylinder', material: plinthM }); pl.setLocalScale(9, .6, 9); pl.setLocalPosition(0, -2.6, 0); root.addChild(pl);
  for (const [x, y, z, i] of [[6, 9, 6, 7], [-7, 7, 3, 4], [0, 6, -8, 3]]) { const l = new pc.Entity('spot'); l.addComponent('light', { type: 'spot', color: new pc.Color(1, .96, .9), intensity: i, range: 30, innerConeAngle: 14, outerConeAngle: 26, castShadows: K.quality === 'high', shadowResolution: 1024 });
    l.setLocalPosition(x, y, z); root.addChild(l); l.lookAt(new pc.Vec3(0, 900 * 0, 900).add(new pc.Vec3(0, 0, 0))); l.rotateLocal(-90, 0, 0); }
  const holder = ent('product', root, [0, 0, 0]);
  stage = { root, holder }; return stage;
}
/* in-place product close-up (Fifth Avenue): the camera orbits the real piece where it sits, at true scale */
const ANGLES = { front: { yaw: 0, pitch: 8, k: 1 }, top: { yaw: 0, pitch: 72, k: 1 }, detail: { yaw: 35, pitch: 22, k: .55 }, side: { yaw: 90, pitch: 10, k: 1 } };
function sceneItem(id) { const sc = S.scene; if (!sc || !sc.interior) return null; return [...sc.interior.items, ...(sc.items || [])].find(i => i.productId === id) || null; }
function openProduct(id, item) {
  const pr = DEMO.products.find(p => p.id === id); if (!pr || !S.controls) return;
  item = item || sceneItem(id);
  if (S.inspect) closeInspect(true);
  const c = S.controls, cam = c.cam.camera;
  S.inspect = { prev: { pos: c.pos.clone(), yaw: c.yaw, pitch: c.pitch, mode: c.mode, near: cam.nearClip, far: cam.farClip, env: K.app.scene.envAtlas } };
  if (item) {
    const wt = item.holder.getWorldTransform(), sc = wt.getScale().x, f = item.built.focus;
    const tgt = wt.transformPoint(new pc.Vec3(f[0], f[1], f[2])), dist = item.built.dist * sc;
    S.inspect.item = item; S.inspect.tgt = tgt; S.inspect.dist = dist;
    const dome = S.scene.interior.hero.findByName('dome'); if (dome) { S.inspect.dome = dome; dome.enabled = false; }
    cam.nearClip = Math.max(.002, dist * .06); cam.farClip = 400;
    // face the viewer side: yaw of the current camera around the target
    const v = c.pos.clone().sub(tgt); S.inspect.baseYaw = Math.atan2(v.x, v.z) * 180 / Math.PI;
    c.setOrbit([tgt.x, tgt.y, tgt.z], dist, { yaw: S.inspect.baseYaw + 20, pitch: 16, min: dist * .35, max: dist * 2.6 }); c.orbit.ty = innerWidth < 640 ? .3 : 0;
    lightMode('showroom'); focusDof(true);
  } else { // fallback: legacy far stage for products that are not placed in the scene
    const st = ensureStage(); st.root.enabled = true; while (st.holder.children.length) st.holder.children[0].destroy();
    const built = Models.build(pr.model, st.holder);
    c.setOrbit([built.focus[0], built.focus[1], built.focus[2] + 900], built.dist, { yaw: 25, pitch: built.pitch ?? 14, min: built.dist * .35, max: built.dist * 2.2 });
  }
  closeSheet(); $('#where').classList.add('dim');
  const I = $('#inspect'); I.innerHTML = `<div class="info"><h3>${esc(pr.name)} ${demoBadge(pr)}</h3><p>${money(pr.price, pr.currency)} <button class="btn sm more-btn" id="iM">Details</button></p><p>${(pr.specs || []).map(s => esc(s[0] + ': ' + s[1])).join(' · ')}</p><p>${esc(pr.desc)}</p></div>
    ${item ? `<div class="seg" role="group" aria-label="Camera angle">${Object.keys(ANGLES).map(k => `<button class="btn sm" data-ang="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>
    <div class="seg" role="group" aria-label="Lighting">${['showroom', 'studio', 'daylight'].map(k => `<button class="btn sm${k === 'showroom' ? ' on' : ''}" data-light="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>` : ''}
    <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" id="iE">Enquire</button>${pr.mode === 'buy' ? '<button class="btn sm gold" id="iB">Request to buy</button>' : ''}<button class="btn sm" id="iA">Ask AI</button><button class="btn sm pri" id="iX">${item ? 'Step back' : 'Back to the street'}</button></div>`;
  I.classList.add('open'); I.classList.remove('more'); if ($('#iM')) $('#iM').onclick = () => I.classList.toggle('more'); $('#iX').onclick = () => closeInspect(); $('#iE').onclick = () => enquiry(pr); $('#iA').onclick = () => { openAI(); ask(`Tell me about the ${pr.name.replace(/\s*\(demo\)/, '')}`); };
  if ($('#iB')) $('#iB').onclick = () => purchaseRequest(pr);
  I.querySelectorAll('[data-ang]').forEach(b => b.onclick = () => { const a = ANGLES[b.dataset.ang], o = c.orbit; c.autoSpin = false; o.yaw = S.inspect.baseYaw + a.yaw; o.pitch = a.pitch; o.dist = S.inspect.dist * a.k; });
  I.querySelectorAll('[data-light]').forEach(b => b.onclick = () => { I.querySelectorAll('[data-light]').forEach(x => x.classList.toggle('on', x === b)); lightMode(b.dataset.light); });
}
/* lighting for the close-up: showroom (shop probe + spots), studio (softbox probe), daylight (street sky probe) */
function lightMode(m) {
  const sc = S.scene; if (!sc || !sc.probes) return; S.inspect && (S.inspect.light = m);
  K.app.scene.envAtlas = (m === 'studio' ? sc.probes.studio : m === 'daylight' ? sc.probes.street : sc.probes.interior).atlas;
  sc.setJewelEnv && sc.setJewelEnv((m === 'daylight' ? sc.probes.street : sc.probes.jewel).atlas);
  if (sc.interior) for (const l of sc.interior.lights) { if (!l.light) continue; if (l.__i == null) l.__i = l.light.intensity; l.light.intensity = l.__i * (m === 'daylight' ? .35 : m === 'studio' ? .25 : 1); }
}
function focusDof(on) { const f = K.frame; if (!f || !f.dof) return; try { f.dof.enabled = on && K.quality !== 'low'; if (on) { f.dof.focusDistance = S.inspect.dist; f.dof.focusRange = S.inspect.dist * .5; f.dof.blurRadius = 4; f.dof.nearBlur = false; f.dof.highQuality = K.quality === 'high'; } f.update(); } catch (e) { console.warn('dof', e); } }
function closeInspect(quiet) {
  if (!S.inspect) return; const p = S.inspect.prev, I0 = S.inspect; S.inspect = null; $('#inspect').classList.remove('open'); $('#where').classList.remove('dim'); if (stage) stage.root.enabled = false;
  const cam = S.controls.cam.camera; cam.nearClip = p.near; cam.farClip = p.far; if (I0.dome) I0.dome.enabled = true;
  if (I0.item) { lightMode('showroom'); focusDof(false); K.app.scene.envAtlas = p.env; S.probeState = null; }
  if (!quiet) S.controls.setWalk([p.pos.x, p.pos.y, p.pos.z], p.yaw, p.pitch);
}
function enquiry(pr) {
  modal(`<h2>Send an enquiry</h2><p style="color:var(--mute)">${esc(pr.name)} ${demoBadge(pr)}</p>
    <form class="f" id="fe"><label>Your message<textarea name="message" required maxlength="1500" rows="4" placeholder="For example: is this available in another size?"></textarea></label>
    <label>How should the merchant reply?<select name="contact_pref"><option>Reply inside Digital Valley</option><option>Email</option></select></label>
    <div class="note">Never include card details or your home address in a message.</div>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn" data-x>Cancel</button><button class="btn pri">Send enquiry</button></div></form>`, async f => {
    const d = Object.fromEntries(new FormData(f));
    await store.insert('enquiries', { product_ref: pr.id, merchant_ref: pr.merchant, message: d.message, contact_pref: d.contact_pref, status: 'open', is_demo: !!pr.demo });
    return `<h2>Enquiry sent</h2><p>${pr.demo ? 'Saved as a demo record. Demo merchants do not reply.' : 'The merchant will reply in your Digital Valley inbox.'}</p>`;
  });
}
/* consequential action: human approval step lists exactly what will be sent; nothing is charged */
function purchaseRequest(pr) {
  modal(`<h2>Approve this purchase request</h2>
    <dl class="kv"><dt>Item</dt><dd>${esc(pr.name)} ${demoBadge(pr)}</dd><dt>Price</dt><dd>${money(pr.price, pr.currency)} (set by the merchant)</dd><dt>Payment</dt><dd>Not collected. Payment collection is not connected in this prototype.</dd><dt>What happens</dt><dd>The merchant receives your request, confirms availability and arranges payment and delivery with you directly. You can cancel before you pay.</dd></dl>
    <form class="f" id="fb" style="margin-top:12px"><label>Quantity<input type="number" name="qty" min="1" max="5" value="1" required></label>
    <label class="check"><input type="checkbox" name="ok" required> I approve sending this purchase request. I understand no payment is taken now.</label>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn" data-x>Cancel</button><button class="btn gold">Send purchase request</button></div></form>`, async f => {
    const d = Object.fromEntries(new FormData(f)); const qty = Math.max(1, Math.min(5, +d.qty || 1));
    const rec = await store.insert('orders', { merchant_ref: pr.merchant, items: [{ product_ref: pr.id, name: pr.name, qty, unit_price_minor: Math.round((pr.price || 0) * 100) }], total_minor: Math.round((pr.price || 0) * 100 * qty), currency: pr.currency,
      status: 'requested', payment_status: 'not_collected', approved_by_customer_at: new Date().toISOString(), is_demo: !!pr.demo });
    return `<h2>Purchase request sent</h2><p>Reference <b>${esc(String(rec.id).slice(0, 8).toUpperCase())}</b>. ${pr.demo ? 'This is a demonstration merchant, so the request is saved as a demo record and will not be fulfilled.' : 'The merchant will confirm availability and payment with you.'}</p>`;
  });
}

/* ================= merchants ================= */
function merchantCentre(p, unit) {
  openSheet('Merchant Registration Centre', [['Register', b => merchantForm(b, unit)], ['How it works', b => html(b, `<div>
    <div class="card"><h3>1 · Apply</h3><p>Tell us who you are, where your business is registered and what you sell.</p></div>
    <div class="card"><h3>2 · Review</h3><p>Digital Valley checks identity, business registration and sanctions status. Applications from jurisdictions under comprehensive US sanctions are wait-listed until there is legal clearance.</p></div>
    <div class="card"><h3>3 · Storefront</h3><p>Approved merchants get a storefront unit, a dashboard for products, enquiries and purchase requests, and can be found by the AI assistant.</p></div>
    <div class="card"><h3>Fees</h3><p>No fees are charged in this prototype. Any future fee needs a published price list and your agreement first.</p></div>
    <div class="note">Merchants must sell only goods they have the right to sell and must not use another company's brand, logo or name.</div></div>`)]]);
}
function merchantForm(b, unit) {
  const units = S.places.filter(x => x.kind === 'available').map(x => `<option value="${x.id}" ${x.id === unit ? 'selected' : ''}>${esc(x.name.replace(' available', ''))}</option>`).join('');
  const f = html(b, `<form class="f"><label>Business name<input name="name" required maxlength="120"></label>
    <label>Legal entity name<input name="legal_name" required maxlength="160"></label>
    <label>Country of registration<select name="country" required><option value="">Choose…</option>${COUNTRIES.map(c => `<option>${c}</option>`).join('')}</select></label>
    <div id="cmp"></div>
    <label>Registration or licence number<input name="registration_no" required maxlength="80"></label>
    <label>Category<select name="category"><option>Fine jewellery</option><option>Timepieces</option><option>Fashion and leather</option><option>Home and design</option><option>Technology</option><option>Food and hospitality</option><option>Professional services</option><option>Other</option></select></label>
    <label>Preferred storefront<select name="unit_ref"><option value="">No preference</option>${units}</select></label>
    <label>Website (optional)<input name="website" type="url" maxlength="200" placeholder="https://"></label>
    <label>Contact email<input name="contact_email" type="email" required maxlength="160" value="${esc(store.user ? store.user.email : '')}"></label>
    <label>Short description<textarea name="blurb" rows="3" maxlength="600"></textarea></label>
    <label class="check"><input type="checkbox" required name="a1"> I am authorised to act for this business, and it sells only goods it has the right to sell.</label>
    <label class="check"><input type="checkbox" required name="a2"> We will not use another company's brand, logo or name, or imply an endorsement we do not have.</label>
    <label class="check"><input type="checkbox" required name="a3"> I agree to identity, business and sanctions screening before activation.</label>
    <button class="btn pri">Submit application</button><p class="msg" style="color:var(--mute)"></p></form>`);
  f.country.onchange = () => { const c = complianceFor(f.country.value); f.querySelector('#cmp').innerHTML = c.state === 'waitlist' || c.state === 'screen' ? `<div class="note warn">${esc(c.note)}</div>` : ''; };
  f.onsubmit = async e => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); delete d.a1; delete d.a2; delete d.a3; const c = complianceFor(d.country);
    try { await store.insert('merchants', { ...d, planet_id: 'america', compliance_state: c.state, status: c.state === 'waitlist' ? 'waitlisted' : 'pending_review' });
      b.innerHTML = `<div class="card"><h3>Application received</h3><p>Status: <b>${c.state === 'waitlist' ? 'Wait-listed (sanctions clearance needed)' : 'Pending review'}</b>.</p><p>${store.mode === 'cloud' ? 'You can follow it in the Merchant Office.' : 'Saved in this browser only, because you are not signed in or the database tables are not switched on yet.'}</p></div><button class="btn" id="go">Open the Merchant Office</button>`;
      $('#go').onclick = merchantDashboard;
    } catch (err) { f.querySelector('.msg').textContent = 'Could not save: ' + err.message; } };
}
async function merchantDashboard() {
  const mine = await store.list('merchants').catch(() => []);
  const tabs = [['My applications', b => {
    if (!mine.length) html(b, `<p>You have no merchant applications yet.</p><button class="btn pri" id="ap">Apply for a storefront</button>`).querySelector('#ap').onclick = () => merchantCentre();
    for (const m of mine) html(b, `<div class="card"><h3>${esc(m.name)}</h3><p>${esc(m.category)} · ${esc(m.country)}</p><p>Status: <span class="chip ${m.status === 'approved' ? 'ok' : m.status === 'waitlisted' ? 'bad' : 'warn'}">${esc(m.status.replace('_', ' '))}</span></p>
      ${m.status === 'approved' ? '' : '<p>Products, enquiries and purchase requests open after approval.</p>'}</div>`);
  }], ['Demo dashboard', b => demoDashboard(b)]];
  openSheet('Merchant Office', tabs);
}
async function demoDashboard(b) {
  const M = DEMO.merchants['demo-jeweller'];
  const enq = (await store.list('enquiries').catch(() => [])).filter(e => e.merchant_ref === M.id);
  const ord = (await store.list('orders').catch(() => [])).filter(o => o.merchant_ref === M.id);
  html(b, `<div><div class="note warn">Demonstration view for ${esc(M.name)} <span class="demo">DEMO</span>. Counts below come only from requests you sent in this preview, never from invented sales.</div>
    <dl class="kv"><dt>Storefront</dt><dd>Fine Jewellery &amp; Diamond Showroom</dd><dt>Listed products</dt><dd>${productsFor(M.id).length}</dd><dt>Open enquiries</dt><dd>${enq.length}</dd><dt>Purchase requests</dt><dd>${ord.length}</dd></dl>
    <h3 style="font:600 15px Sora;margin:14px 0 4px">Purchase requests</h3>
    ${ord.length ? `<table class="t"><tr><th>Ref</th><th>Item</th><th>Total</th><th>Status</th><th></th></tr>${ord.map(o => `<tr><td>${esc(String(o.id).slice(0, 8).toUpperCase())}</td><td>${esc(o.items[0].name)} ×${o.items[0].qty}</td><td>${money(o.total_minor / 100, o.currency)}</td><td>${esc(o.status)}</td><td>${o.status === 'requested' ? `<button class="btn sm" data-acc="${o.id}">Accept</button>` : ''}</td></tr>`).join('')}</table>` : '<p style="color:var(--mute)">None yet. Send one from the showroom to see it arrive here.</p>'}
    <h3 style="font:600 15px Sora;margin:14px 0 4px">Enquiries</h3>
    ${enq.length ? enq.map(e => `<div class="card"><p>${esc(e.message)}</p><p>${esc(e.product_ref)} · ${esc(e.contact_pref)}</p></div>`).join('') : '<p style="color:var(--mute)">None yet.</p>'}
    <h3 style="font:600 15px Sora;margin:14px 0 4px">Add a product</h3>
    <p style="color:var(--mute);font-size:13px">Approved merchants add products with photos, a 3D model (glTF, compressed) and certificates. This demo shows the form only.</p></div>`);
  b.querySelectorAll('[data-acc]').forEach(btn => btn.onclick = () => modal(`<h2>Accept this request?</h2><p>Accepting tells the customer the item is available. Payment is arranged directly; Digital Valley does not take payment in this prototype.</p>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-x>Cancel</button><button class="btn pri" id="ok">Accept</button></div>`, null, async () => { await store.update('orders', btn.dataset.acc, { status: 'accepted' }); closeModal(); merchantDashboard(); }));
}

/* ================= professionals ================= */
function professionalExchange() {
  openSheet('Professional Exchange', [['Directory', b => directory(b, 'professionals', PLANET)], ['Join the directory', b => professionalForm(b)], ['Find a match', b => { openAI('Describe the expertise you need (for example: "export compliance adviser who speaks French") and I will match listed professionals.'); html(b, '<p>The assistant is open on the left.</p>'); }]]);
}
async function directory(b, kind, planet) {
  const real = await store.list(kind).catch(() => []);
  const demo = showDemo ? (DEMO.directory[kind] || []).filter(r => !planet || r.planet === planet) : [];
  const rows = [...real.filter(r => !planet || !r.planet_id || r.planet_id === planet), ...demo];
  html(b, `<div class="note">Listings are added by the people and organisations themselves and reviewed before publication. ${showDemo ? '<button class="btn sm" id="hd">Hide demo data</button>' : '<button class="btn sm" id="hd">Show demo data</button>'}</div>`).querySelector('#hd').onclick = () => { setShowDemo(!showDemo); b.innerHTML = ''; directory(b, kind, planet); };
  if (!rows.length) return html(b, `<p>No listings yet. Be the first to add one.</p>`);
  for (const r of rows) html(b, kind === 'professionals'
    ? `<div class="card"><h3>${esc(r.name || r.display_name)} ${demoBadge(r)}</h3><p>${esc(r.profession)}</p><p>${esc((r.skills || []).join(', '))}${r.languages ? ' · ' + esc((r.languages || []).join(', ')) : ''}</p>${r.status && !r.demo ? `<span class="chip warn">${esc(r.status)}</span>` : ''}</div>`
    : kind === 'opportunities'
      ? `<div class="card"><h3>${esc(r.title)} ${demoBadge(r)}</h3><p>${esc(r.sector)} · ${esc(r.ticket || r.ticket_note || '')}</p><p><span class="chip warn">${esc(r.status || 'submitted')}</span></p></div>`
      : `<div class="card"><h3>${esc(r.title)} ${demoBadge(r)}</h3><p>${esc(r.sector)} · ${esc(r.stage || '')}</p><p>${esc(r.need || r.needs || '')}</p>${r.status ? `<span class="chip warn">${esc(r.status)}</span>` : ''}</div>`);
}
function professionalForm(b) {
  const f = html(b, `<form class="f"><label>Name to show<input name="display_name" required maxlength="80"></label><label>Profession<input name="profession" required maxlength="100"></label>
    <label>Skills (comma separated)<input name="skills" maxlength="300"></label><label>Languages (comma separated)<input name="languages" maxlength="200"></label>
    <label>Country<select name="country" required><option value="">Choose…</option>${COUNTRIES.map(c => `<option>${c}</option>`).join('')}</select></label>
    <label class="check"><input type="checkbox" required name="c"> I agree to my name, profession, skills and languages being listed on ${esc(PLANETS.find(p => p.id === PLANET)?.name || 'this planet')}. I can remove the listing at any time.</label>
    <button class="btn pri">Submit for review</button></form>`);
  f.onsubmit = async e => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); const c = complianceFor(d.country);
    await store.insert('professionals', { display_name: d.display_name, profession: d.profession, skills: split(d.skills), languages: split(d.languages), country: d.country, planet_id: PLANET, listed: false, status: c.state === 'waitlist' ? 'waitlisted' : 'pending_review', consent_at: new Date().toISOString(), compliance_state: c.state });
    b.innerHTML = `<div class="card"><h3>Thank you</h3><p>Your listing is ${c.state === 'waitlist' ? 'wait-listed pending sanctions clearance' : 'waiting for review'}.</p></div>`; };
}
const split = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 20);

/* ================= Planet Hausa: community and Economic Council ================= */
function communityCentre() {
  openSheet('Community Centre', [['About', b => html(b, `<div><p>The Community Centre is the home of Planet Hausa's community life: culture, language, events and consultation.</p>
    <div class="note warn">Community consultation has not been held yet. The planet's name, architecture, imagery and cultural content are placeholders until Hausa community representatives review and approve them. A digital planet confers no political authority and no ownership of any people or territory.</div>
    <div class="card"><h3>Cultural content</h3><p>To be written and approved by community members. Digital Valley will not publish cultural descriptions written without them.</p></div>
    <div class="card"><h3>Events</h3><p>No events scheduled yet.</p></div></div>`)],
  ['Join the consultation', b => requestForm(b, 'consultation', 'Register interest in the community consultation', [['organisation', 'Organisation or community group (optional)'], ['role', 'Your role'], ['message', 'What should the consultation cover?', 'textarea']])]]);
}
function enterpriseCentre() {
  openSheet('Local Enterprise Support Centre', [['Request support', b => requestForm(b, 'enterprise_support', 'Ask for help with your enterprise', [['business', 'Business name'], ['sector', 'Sector'], ['country', 'Country', 'country'], ['message', 'What help do you need? (finance readiness, export, digital sales, skills…)', 'textarea']])],
    ['Professionals', b => directory(b, 'professionals', 'hausa')]]);
}
function partnerships() {
  openSheet('International Partnership Pavilion', [['Propose a partnership', b => requestForm(b, 'partnership', 'Propose a partnership with Planet Hausa', [['organisation', 'Organisation'], ['country', 'Country', 'country'], ['kind', 'Type (government, university, company, NGO, investor)'], ['message', 'Proposal summary', 'textarea']])],
    ['Government relations', b => html(b, `<div><p>Digital Valley seeks support from governments to open doors for its members and to make the platform more trustworthy. Any partnership with a public body is published here only after both sides agree.</p><div class="note">No government partnerships are announced yet.</div></div>`)]]);
}
function requestForm(b, kind, title, fields) {
  const f = html(b, `<form class="f"><p style="margin:0;font-weight:600">${esc(title)}</p>${fields.map(([n, l, t]) => t === 'textarea' ? `<label>${esc(l)}<textarea name="${n}" rows="4" maxlength="2000" required></textarea></label>` : t === 'country' ? `<label>${esc(l)}<select name="${n}" required><option value="">Choose…</option>${COUNTRIES.map(c => `<option>${c}</option>`).join('')}</select></label>` : `<label>${esc(l)}<input name="${n}" maxlength="160" ${/optional/.test(l) ? '' : 'required'}></label>`).join('')}
    <label class="check"><input type="checkbox" required name="c"> Digital Valley may contact me about this request.</label><button class="btn pri">Send</button></form>`);
  f.onsubmit = async e => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); delete d.c; const c = complianceFor(d.country);
    await store.insert('requests', { kind, planet_id: PLANET, payload: d, status: c.state === 'waitlist' ? 'waitlisted' : 'received', compliance_state: c.state });
    b.innerHTML = `<div class="card"><h3>Received</h3><p>${c.state === 'waitlist' ? esc(c.note) : 'The planet team will reply.'}</p></div>`; };
}
function councilHQ(tab = 0) {
  openSheet('Economic Council Headquarters', [
    ['Research', b => research(b)], ['Projects', b => { directory(b, 'projects', 'hausa'); html(b, '<button class="btn pri" style="margin-top:8px">Submit a project</button>').onclick = () => projectForm(); }],
    ['Investment', b => { html(b, `<div class="note warn">Listings are not offers of securities and not investment advice. Digital Valley does not hold or move investor money. Any investment needs the parties' own legal, tax and sanctions checks.</div>`); directory(b, 'opportunities', 'hausa'); html(b, '<button class="btn pri" style="margin-top:8px">Submit an opportunity</button>').onclick = () => opportunityForm(); }],
    ['Professionals', b => directory(b, 'professionals', 'hausa')], ['Impact', b => impact(b)], ['Council', b => council(b)],
  ]);
  if (tab) [...$('#sheetTabs').children][tab]?.click();
}
async function research(b) {
  html(b, `<div><p>Context indicators for the countries where most Hausa communities live. These are <b>country-level</b> figures, not Hausa-specific figures. Community-level data will come from studies commissioned and reviewed by the Economic Council.</p><div id="wb"><p style="color:var(--mute)">Loading World Bank Open Data…</p></div></div>`);
  const box = b.querySelector('#wb');
  try {
    const data = S.indicators || (S.indicators = await worldBank());
    if (!data.rows.length) throw new Error('empty');
    box.innerHTML = `<table class="t"><tr><th>Indicator</th>${INDICATOR_COUNTRIES.map(c => `<th>${c.name}</th>`).join('')}</tr>${INDICATORS.map(I => `<tr><td><a href="https://data.worldbank.org/indicator/${I.id}" target="_blank" rel="noopener" style="color:var(--cyan)">${esc(I.name)}</a></td>${INDICATOR_COUNTRIES.map(c => { const r = data.rows.find(x => x.id === I.id && x.code === c.code); return `<td>${r ? `${esc(r.display)}<br><small style="color:var(--mute)">${esc(r.year)}</small>` : '<small style="color:var(--mute)">no recent value</small>'}</td>`; }).join('')}</tr>`).join('')}</table>
      <p style="font-size:12px;color:var(--mute)">Source: World Bank Open Data (CC BY 4.0), most recent available year, fetched live ${new Date().toLocaleDateString()}.</p>`;
  } catch (e) { box.innerHTML = `<div class="note warn">World Bank Open Data could not be reached from this browser, so no figures are shown. Nothing is estimated in their place. <a href="https://data.worldbank.org/country/nigeria" target="_blank" rel="noopener" style="color:var(--cyan)">Open the source</a>.</div>`; }
}
async function worldBank() {
  const rows = [];
  await Promise.all(INDICATORS.map(async I => {
    const r = await fetch(`https://api.worldbank.org/v2/country/${INDICATOR_COUNTRIES.map(c => c.code).join(';')}/indicator/${I.id}?format=json&mrnev=1`, { signal: AbortSignal.timeout(8000) });
    const j = await r.json();
    for (const x of (j[1] || [])) if (x.value != null) rows.push({ id: I.id, name: I.name, code: x.countryiso3code, country: x.country.value, year: x.date, value: x.value, display: I.id === 'SP.POP.TOTL' ? Math.round(x.value).toLocaleString() : I.id === 'NY.GDP.PCAP.CD' ? 'US$' + Math.round(x.value).toLocaleString() : x.value.toFixed(1) + '%' });
  }));
  return { rows, sources: INDICATORS.map(I => ({ title: 'World Bank Open Data: ' + I.name, url: 'https://data.worldbank.org/indicator/' + I.id })) };
}
function impact(b) {
  html(b, `<div><p>The Council reports only impact that is <b>measured and verified</b>. Each figure needs a defined metric, a baseline, a period, evidence and a named verifier.</p>
    <div class="card"><h3>Verified impact</h3><p>No verified impact has been reported yet.</p></div>
    <div class="card"><h3>Method</h3><p>Metrics follow the charter: jobs created, enterprises supported, revenue growth, exports, training completed and investment mobilised. Self-reported figures are shown as "submitted" until verified, and never added to totals.</p></div>
    <button class="btn pri">Submit an impact report for verification</button></div>`).querySelector('button').onclick = () => modal(`<h2>Submit an impact report</h2><form class="f" id="fi">
      <label>Project<input name="project" required maxlength="160"></label><label>Metric<select name="metric"><option>Jobs created</option><option>Enterprises supported</option><option>Revenue growth</option><option>Exports</option><option>People trained</option><option>Investment mobilised</option></select></label>
      <label>Value<input name="value" type="number" step="any" required></label><label>Period (for example 2026-Q4)<input name="period" required maxlength="20"></label>
      <label>Evidence link<input name="evidence_url" type="url" required></label><label>Method used<textarea name="method" rows="3" required maxlength="1000"></textarea></label>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn" data-x>Cancel</button><button class="btn pri">Submit</button></div></form>`, async f => {
      const d = Object.fromEntries(new FormData(f)); await store.insert('impact', { ...d, value: +d.value, planet_id: 'hausa', status: 'submitted' });
      return '<h2>Submitted</h2><p>The report is waiting for verification and is not counted until it is verified.</p>'; });
}
function council(b) {
  html(b, `<div><p>Every planet is encouraged to form an Economic Council that researches its community's economy and develops practical projects for productivity, enterprise, jobs, trade and investment.</p>
    <div class="card"><h3>Members</h3><p>The Planet Hausa Economic Council has not been formed yet. Members will be nominated through the community consultation.</p></div>
    <div class="card"><h3>Project management</h3><p>Council projects move through stages: idea → research → proposal → approved → in delivery → evaluated. Decisions that commit money or sign agreements always need a named human approver.</p></div></div>`);
  requestForm(b, 'council_nomination', 'Nominate a council member', [['nominee', 'Nominee name'], ['expertise', 'Expertise'], ['message', 'Why this person?', 'textarea']]);
}
function projectForm() {
  modal(`<h2>Submit a project</h2><form class="f"><label>Title<input name="title" required maxlength="160"></label><label>Sector<input name="sector" required maxlength="80"></label>
    <label>Stage<select name="stage"><option>Idea</option><option>Research</option><option>Pilot</option><option>Scaling</option></select></label><label>What does it need?<input name="needs" maxlength="200"></label>
    <label>Summary<textarea name="summary" rows="4" required maxlength="2000"></textarea></label><div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn" data-x>Cancel</button><button class="btn pri">Submit</button></div></form>`, async f => {
    await store.insert('projects', { ...Object.fromEntries(new FormData(f)), planet_id: 'hausa', status: 'submitted' }); return '<h2>Submitted</h2><p>The Council reviews projects before publishing them.</p>'; });
}
function opportunityForm() {
  modal(`<h2>Submit an investment opportunity</h2><form class="f"><label>Title<input name="title" required maxlength="160"></label><label>Sector<input name="sector" required maxlength="80"></label>
    <label>Funding sought (range and type)<input name="ticket_note" required maxlength="120"></label><label>Country of the venture<select name="country" required><option value="">Choose…</option>${COUNTRIES.map(c => `<option>${c}</option>`).join('')}</select></label>
    <label>Summary<textarea name="summary" rows="4" required maxlength="2000"></textarea></label>
    <label class="check"><input type="checkbox" required name="ack"> I understand this is a listing for introductions only. It is not an offer of securities, and no money is collected through Digital Valley.</label>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn" data-x>Cancel</button><button class="btn pri">Submit</button></div></form>`, async f => {
    const d = Object.fromEntries(new FormData(f)); delete d.ack; const c = complianceFor(d.country);
    await store.insert('opportunities', { ...d, planet_id: 'hausa', status: c.state === 'waitlist' ? 'waitlisted' : 'submitted', compliance_state: c.state, disclaimer_ack_at: new Date().toISOString() });
    return `<h2>Submitted</h2><p>${c.state === 'waitlist' ? esc(c.note) : 'It will be reviewed, including sanctions screening, before it is published.'}</p>`; });
}

/* ================= AI assistant ================= */
function wireAI() {
  $('#aiBtn').onclick = () => openAI(); $('#aiX').onclick = () => { $('#ai').classList.remove('open'); $('#aiBtn').style.display = ''; };
  $('#aiForm').onsubmit = e => { e.preventDefault(); const v = $('#aiIn').value.trim(); if (v) { $('#aiIn').value = ''; ask(v); } };
}
function openAI(greeting) {
  $('#ai').classList.add('open'); $('#aiBtn').style.display = 'none';
  if (greeting && !$('#aiLog').children.length) say('bot', greeting);
  else if (!$('#aiLog').children.length) say('bot', 'I can search products and merchants, match professionals, find projects and investment opportunities, quote sourced economic data, and prepare requests for your approval. I never invent figures and I never buy, pay or sign anything for you.');
  $('#aiIn').focus({ preventScroll: true });
}
function say(who, text, extra = '') { const d = document.createElement('div'); d.className = 'msg ' + who; d.textContent = text; if (extra) d.insertAdjacentHTML('beforeend', extra); $('#aiLog').appendChild(d); $('#aiLog').scrollTop = 1e6; return d; }
async function ask(message) {
  say('me', message); const wait = say('bot', '…');
  let r;
  try {
    const res = await fetch('../api/mw-ai', { method: 'POST', headers: { 'content-type': 'application/json', ...(store.token ? { Authorization: 'Bearer ' + store.token } : {}) }, body: JSON.stringify({ message, planet: PLANET === 'galaxy' ? undefined : PLANET }) });
    if (!res.ok || !(res.headers.get('content-type') || '').includes('json')) throw new Error('gateway ' + res.status);
    r = await res.json();
  } catch (e) { r = localAgent(message); }
  wait.remove();
  $('#aiProv').textContent = r.provider === 'builtin-local' ? 'built-in (offline)' : r.provider;
  const meta = `<div class="meta">Tools: ${esc((r.tools || []).map(t => t.name.replace(/_/g, ' ')).join(', ') || 'none')}${(r.citations || []).length ? ' · Sources: ' + r.citations.map(c => `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.title)}</a>`).join(', ') : ''}</div>`;
  const d = say('bot', r.text, meta);
  for (const p of r.proposals || []) { const btn = document.createElement('button'); btn.className = 'btn sm gold'; btn.style.marginTop = '8px'; btn.textContent = 'Review: ' + p.summary; btn.onclick = () => proposal(p); d.appendChild(btn); }
}
function localAgent(message) {
  const data = { merchants: Object.values(DEMO.merchants).map(m => ({ ...m, planet: 'america' })), products: DEMO.products, professionals: DEMO.directory.professionals, projects: DEMO.directory.projects, opportunities: DEMO.directory.opportunities,
    indicators: S.indicators ? S.indicators.rows : [], sources: S.indicators ? S.indicators.sources : [] };
  return { ...window.MWAI.respond(message, { planet: PLANET === 'galaxy' ? undefined : PLANET }, data), provider: 'builtin-local' };
}
function proposal(p) {
  if (p.type === 'purchase_request') { const pr = DEMO.products.find(x => x.mode === 'buy'); return modal(`<h2>Choose the item</h2><p>Open the showroom and press <b>Request to buy</b> on the item you want. You will see exactly what is sent before you approve it.</p><div style="display:flex;justify-content:flex-end"><button class="btn" data-x>Close</button></div>`); }
  if (p.type === 'task_draft') return modal(`<h2>Save this task?</h2><p>${esc(p.payload.title)}</p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-x>Cancel</button><button class="btn pri" id="ok">Save task</button></div>`, null, async () => { await store.insert('tasks', { title: p.payload.title, planet_id: PLANET, status: 'open' }); closeModal(); say('bot', 'Task saved.'); });
  modal(`<h2>Needs a human decision</h2><p>${esc(p.summary)}. Investments and agreements are never made through the assistant. Use the Economic Council headquarters to register interest; the parties then complete their own legal and sanctions checks.</p><div style="display:flex;justify-content:flex-end"><button class="btn" data-x>Close</button></div>`);
}

/* ================= modal ================= */
function modal(inner, onSubmit, onOk) {
  const box = $('#modalBox'); box.innerHTML = inner; $('#modal').classList.add('open');
  box.querySelectorAll('[data-x]').forEach(b => b.onclick = closeModal);
  const f = box.querySelector('form'); if (f && onSubmit) f.onsubmit = async e => { e.preventDefault(); const btn = f.querySelector('button:not([type=button])'); btn.disabled = true;
    try { box.innerHTML = (await onSubmit(f)) + '<div style="display:flex;justify-content:flex-end;margin-top:12px"><button class="btn pri" data-x>Done</button></div>'; box.querySelectorAll('[data-x]').forEach(b => b.onclick = closeModal); }
    catch (err) { btn.disabled = false; alertIn(f, 'Could not save: ' + err.message); } };
  const ok = box.querySelector('#ok'); if (ok && onOk) ok.onclick = onOk;
  (box.querySelector('input,textarea,select,button') || box).focus();
}
const alertIn = (el, t) => { let p = el.querySelector('.err'); if (!p) { p = document.createElement('p'); p.className = 'err'; p.style.color = 'var(--bad)'; el.appendChild(p); } p.textContent = t; };
function closeModal() { $('#modal').classList.remove('open'); }
function setShowDemo(v) { showDemo = v; localStorage.setItem('mw:showDemo', v ? 'on' : 'off'); }

/* ================= charter & legal ================= */
function openLegal() {
  openSheet('Charter & legal', null, b => html(b, `<div>
    <p><b>${esc(ENTITY.name)}</b> is a private initiative of <b>${esc(ENTITY.operator)}</b>, a United States company, with <b>${esc(ENTITY.partner)}</b>. Founder: ${esc(ENTITY.founder)}.</p>
    <div class="card"><h3>Not a government</h3><p>Digital Valley is not a government, a state or an international organisation. Planets are digital community spaces. They confer no sovereignty, no citizenship, no ownership of any people and no authority over real territory or celestial bodies.</p></div>
    <div class="card"><h3>Community representation</h3><p>Planet names and cultural content honour communities and require consultation, self-identification and consent. Until then they are marked as placeholders.</p></div>
    <div class="card"><h3>Sanctions and export controls</h3><p>Communities and businesses in jurisdictions under comprehensive US sanctions are placed on a wait list and are not activated unless there is legal clearance. Others are screened individually. This follows the waitlist in the <a href="/charter" style="color:var(--cyan)">Foundational Charter</a>. Configuration last checked ${esc(COMPLIANCE.reviewed)}; it must be confirmed by counsel against <a href="${esc(COMPLIANCE.source)}" target="_blank" rel="noopener" style="color:var(--cyan)">OFAC programmes</a> before launch.</p>
      <p>Wait-listed: ${COMPLIANCE.waitlist.map(c => esc(c.name)).join(', ')}.</p></div>
    <div class="card"><h3>Commerce</h3><p>Digital Valley has no currency, coins or credits. Prices are set by merchants in real currencies. In this prototype no payment is collected; purchase requests are passed to the merchant after you approve them.</p></div>
    <div class="card"><h3>Investment listings</h3><p>Listings are introductions only. They are not offers of securities or investment advice. Digital Valley does not hold or move investor money.</p></div>
    <div class="card"><h3>AI assistant</h3><p>The assistant uses only data you are allowed to see, cites its sources, never invents figures, and cannot buy, pay, invest or sign anything. Those steps need your explicit approval.</p></div>
    <div class="card"><h3>Demonstration data</h3><p>Records marked DEMO are fictional. Prices on demo products are illustrative. No statistics are invented: economic figures come from cited public sources or are not shown.</p></div>
    <div class="card"><h3>Brands and places</h3><p>Fifth Avenue is used as a district name inspired by a famous shopping street. Digital Valley is not affiliated with any street association, landlord, city or brand, and no real brand appears in this prototype.</p></div>
    <p style="font-size:12px;color:var(--mute)">This text is a draft for legal review and is not legal advice.</p></div>`));
}

/* ================= accessible 2D view ================= */
function setFlat(on, reason = '') {
  document.body.classList.toggle('flat', on); document.body.classList.toggle('three', !on); $('#listBtn').setAttribute('aria-pressed', on); $('#listBtn').textContent = on ? (S.controls ? '3D view' : 'List view') : 'List view';
  if (S.controls) S.controls.enabled = !on;
  if (!on) return;
  const L = $('#list2d'), P = PLANETS.find(p => p.id === PLANET);
  const places = S.places.length ? S.places : fallbackPlaces();
  L.innerHTML = `${reason ? `<div class="note warn">${esc(reason)}</div>` : ''}<h1>${esc(P ? P.name : 'The Milky Way')}</h1><p style="color:var(--mute)">${esc(P ? P.tagline : 'Choose a planet.')} Every place below opens the same services as the 3D view.</p><div class="grid"></div>`;
  const G = L.querySelector('.grid');
  if (P) for (const d of linkedDistricts(P)) html(G, `<div class="card"><h3>${esc(d.name)}</h3><p>${esc(d.note)}</p><a class="btn sm gold" href="${esc(d.href)}">Enter</a></div>`);
  for (const p of places) { const c = html(G, `<div class="card"><h3>${esc(shortName(p))}</h3><p>${esc(describe(p))}</p><button class="btn sm pri">Open</button></div>`); c.querySelector('button').onclick = () => (PLANET === 'galaxy' && p.kind === 'planet') ? (location.href = './?planet=' + p.id + (S.controls ? '' : '&mode=2d')) : visit(p); }
}
function describe(p) { return ({ showroom: 'Demo showroom: browse, inspect, enquire, request to buy', 'merchant-centre': 'Register as a merchant', 'merchant-dashboard': 'Your applications, enquiries and purchase requests', 'ai-concierge': 'AI shopping assistant', professional: 'Professional directory and matching', available: 'Storefront available: apply', entry: 'About Planet Hausa', 'community-centre': 'Community, culture and consultation', 'council-hq': 'Research, projects, investment, impact', enterprise: 'Support for local enterprises', partnerships: 'International and government partnerships', research: 'Economic research dashboard', planet: 'Planet', hub: 'Main Digital Valley world' })[p.kind] || ''; }
function fallbackPlaces() {
  if (PLANET === 'galaxy') return [...PLANETS.map(p => ({ ...p, kind: 'planet' })), { id: 'hub', kind: 'hub', name: 'Digital Valley hub' }];
  return PLANET === 'america' ? FIFTH() : HAUSA();
}
import { FIFTH_AVENUE, HAUSA_PLACES } from './registry.js';
const FIFTH = () => FIFTH_AVENUE.map(b => ({ ...b, planet: 'america' })), HAUSA = () => HAUSA_PLACES.map(b => ({ ...b, planet: 'hausa' }));

boot();

/* ================= Fifth Avenue per-frame work ================= */
let tAcc = 0, peopleT = 0;
function fifthTick(dt, cam) {
  const sc = S.scene; tAcc += dt;
  sc.traffic && sc.traffic.update(dt); sc.people && sc.people.update(dt);
  if (sc.interior) for (const it of sc.interior.items) if (it.built.spark) it.built.spark.update(cam, tAcc);
  // reflection probe follows the camera: shop interior vs street (close-up manages its own)
  shopUI();
  if (!S.inspect && sc.inside) { const p = S.controls.pos, inside = sc.inside(p.x, p.z) ? 'in' : 'out';
    if (S.probeState !== inside + sc.preset) { S.probeState = inside + sc.preset; K.app.scene.envAtlas = (inside === 'in' ? sc.probes.interior : sc.probes.street).atlas; } }
  if (S.inspect && S.inspect.item && K.frame && K.frame.dof && K.frame.dof.enabled) { const d = S.controls.orbit.dist; if (Math.abs(K.frame.dof.focusDistance - d) > d * .02) { K.frame.dof.focusDistance = d; K.frame.dof.focusRange = d * .5; } }
}
/* adaptive quality: steps down when the frame rate stays low, so phones and older laptops stay smooth (?adaptive=0 to disable) */
function adaptive(app) {
  if (Q.get('adaptive') === '0') return;
  const sc = S.scene, steps = [
    ['ambient occlusion off', () => { if (K.frame) { K.frame.ssao.type = 'none'; K.frame.update(); } }],
    ['street lamp lights off', () => { for (const l of sc.lampLights) l.enabled = false; }],
    ['shadows simplified', () => { sc.sun.light.shadowResolution = 1024; sc.sun.light.numCascades = 1; }],
    ['bloom off', () => { if (K.frame) { K.frame.bloom.enabled = false; K.frame.update(); } }],
    ['resolution lowered', () => { app.graphicsDevice.maxPixelRatio = Math.max(.75, app.graphicsDevice.maxPixelRatio * .75); app.resizeCanvas(); }],
    ['shadows off', () => { sc.sun.light.castShadows = false; }],
    ['pedestrians hidden', () => { if (sc.people) for (const p of sc.people.peds) p.e.enabled = false; }],
  ];
  let level = 0, low = 0, frames = 0, acc = 0, warm = 4; S.adaptive = [];
  app.on('update', dt => { frames++; acc += dt; if (acc < 2) return; const fps = frames / acc; frames = 0; acc = 0;
    if (warm > 0) { warm -= 2; return; }
    low = fps < 30 ? low + 1 : 0;
    if (low >= 2 && level < steps.length) { const [name, fn] = steps[level++]; try { fn(); } catch (e) {} S.adaptive.push(name); low = 0; console.info('[quality] ' + name + ' at ' + fps.toFixed(0) + ' fps'); } });
}
/* time-of-day presets */
const TOD = [['sunrise', 'Sunrise'], ['morning', 'Morning'], ['noon', 'Noon'], ['golden', 'Golden hour'], ['sunset', 'Sunset'], ['night', 'Night']];
function timeOfDay() {
  const el = document.createElement('div'); el.id = 'tod'; el.className = 'glass'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Time of day');
  el.innerHTML = TOD.map(([k, n]) => `<button class="btn sm${k === S.scene.preset ? ' on' : ''}" data-k="${k}">${n}</button>`).join('');
  el.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); S.scene.applyPreset(b.dataset.k); S.probeState = null; if (S.inspect && S.inspect.light) lightMode(S.inspect.light); };
  document.body.appendChild(el);
  const p = Q.get('time'); if (p && TOD.some(t => t[0] === p)) el.querySelector(`[data-k=${p}]`).click();
}

/* ================= jewellery shop: way in from the street, and a showcase list inside ================= */
const brandName = b => b.charAt(0) + b.slice(1).toLowerCase();
function enterShop() {
  const sc = S.scene; if (!sc.enterView) return; closeSheet();
  const p = S.controls.pos, inside = sc.inside(p.x, p.z);
  S.controls.play(inside ? [{ ...sc.enterView, ms: 1200 }] : [{ ...sc.doorView, ms: 2200 }, { ...sc.enterView, ms: 2000 }]);
}
let uiState = '';
function shopUI() {
  const sc = S.scene; if (!sc.flagship) return;
  const p = S.controls.pos, state = S.inspect ? 'inspect' : sc.inside(p.x, p.z) ? 'inside' : 'street';
  if (state === uiState) return; uiState = state;
  let cta = $('#cta'), sh = $('#showcase');
  if (!cta) { cta = document.createElement('button'); cta.id = 'cta'; cta.className = 'btn gold';
    cta.innerHTML = `<b>Enter ${esc(brandName(sc.flagship.brand))}</b><small>Diamond and jewellery shop · demo brand</small>`; cta.onclick = enterShop; document.body.appendChild(cta); }
  if (!sh) { sh = document.createElement('section'); sh.id = 'showcase'; sh.className = 'glass'; sh.setAttribute('aria-label', 'Pieces on display');
    const seen = new Map(); for (const it of [...sc.interior.items, ...sc.items]) if (!seen.has(it.productId)) seen.set(it.productId, it);
    sh.innerHTML = `<h3>${esc(brandName(sc.flagship.brand))} showcase</h3><p>Tap a piece here or in a glass case to see it up close.</p><div class="pieces">${[...seen.keys()].map(id => { const pr = DEMO.products.find(x => x.id === id); return pr ? `<button class="btn sm" data-pid="${id}">${esc(pr.name.replace(/\s*\(demo\)/i, '').replace(/,.*$/, ''))}</button>` : ''; }).join('')}</div>
      <button class="btn sm" id="shopOut">Back to the street</button>`;
    sh.querySelectorAll('[data-pid]').forEach(b => b.onclick = () => openProduct(b.dataset.pid, seen.get(b.dataset.pid)));
    sh.querySelector('#shopOut').onclick = () => { const l = sc.intro[sc.intro.length - 1]; S.controls.play([{ ...sc.doorView, ms: 1800 }, { pos: l.pos, look: l.look, ms: 2200 }]); };
    document.body.appendChild(sh); }
  cta.classList.toggle('on', state === 'street'); sh.classList.toggle('on', state === 'inside');
}
