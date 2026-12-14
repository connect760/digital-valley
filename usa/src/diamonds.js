// Maison Ondrevie · Diamond Atelier (sample merchant) on Fifth Avenue, Digital Valley.
// Zones A–I, a shared 3D viewer, loose-diamond search with a full specification for every stone, a three-step
// custom studio, the light laboratory, try-on, the Diamond Concierge, a trust centre, saved items and a demo checkout.
import * as THREE from "../vendor/three/three.module.min.js";
import { OrbitControls } from "../vendor/three/OrbitControls.js";
import { RoomEnvironment } from "../vendor/three/RoomEnvironment.js";
import { buildRing, buildPendant, buildEarrings, buildWatch, buildStone, shapeOutline, setStudioEnvironment, METALS, SETTINGS, BANDS, FANCY } from "./street/ring.js";
import { inventory, SHAPE_KEYS, SHAPE_NAMES, COLOUR_SCALE, CLARITY_SCALE, CUT_SCALE, POLISH_SCALE, FANCY_NAMES, stoneTitle } from "./street/diamond-inventory.js";
import { MERCHANT, SAMPLE_TERMS, COLLECTIONS, ZONES, store, track, DemoConcierge, ServerConcierge } from "./street/atelier-data.js";

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const usd = v => "$" + Math.round(v).toLocaleString("en-US");
const app = $("#app");
const STONES = inventory(180);
const stoneById = id => STONES.find(s => s.sku === id);
const prodById = id => store.products().find(p => p.id === id);
const LOW = matchMedia("(max-width: 760px), (pointer: coarse)").matches;
let quality = store.get("quality", LOW ? "performance" : "cinematic");

// ---------- 3D: one live viewer moved between pages, one off-screen renderer for pictures ----------
let gl = null, scene, camera, controls, current = null, raf = 0, slot = null, interacted = false;
const holder = $("#viewerWrap"), canvas = $("#viewer");
function initGL() {
  if (gl) return true;
  try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false }); } catch { return false; }
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; setQuality(quality);
  scene = new THREE.Scene(); scene.background = new THREE.Color(0xffffff);
  scene.environment = setStudioEnvironment(gl);
  for (const [x, y, z, i] of [[30, 40, 30, 700], [-30, 30, 20, 450], [0, 50, -30, 350], [0, -20, 40, 220]]) { const l = new THREE.PointLight(0xffffff, i, 0, 1.2); l.position.set(x, y, z); scene.add(l); }
  camera = new THREE.PerspectiveCamera(30, 1, .5, 600);
  controls = new OrbitControls(camera, canvas); controls.enableDamping = true; controls.autoRotate = true; controls.autoRotateSpeed = 1.6;
  controls.addEventListener("start", () => { if (!interacted && current) { track("rotate", { product: current.id }); interacted = true; } });
  canvas.addEventListener("wheel", () => current && track("zoom", { product: current.id }), { once: false, passive: true });
  new ResizeObserver(fit).observe(holder);
  return true;
}
function setQuality(q) { quality = q; store.set("quality", q); if (gl) gl.setPixelRatio(Math.min(devicePixelRatio, q === "cinematic" ? 2 : 1)); document.querySelectorAll("[data-quality]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.quality === q))); }
function fit() { if (!gl) return; const w = holder.clientWidth, h = holder.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
function objectFor(item) {
  const low = quality === "performance";
  if (item.kind === "stone") return buildStone({ shape: item.shape, carat: item.carat, colour: item.colour, fancy: item.fancy }, { low });
  const o = { ...item, size: item.size || 6 };
  return item.type === "watch" ? buildWatch(o, { low }) : item.type === "pendant" ? buildPendant(o, { low }) : item.type === "earrings" ? buildEarrings(o, { low }) : buildRing(o, { low });
}
function frameObject(obj, view = "three") {
  const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2;
  const d = r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * .95;
  const stone = obj.getObjectByName("stone"), sp = stone ? stone.getWorldPosition(new THREE.Vector3()) : c;
  const V = { front: [0, 0, 1], side: [1, 0, 0], top: [0, 1, .02], three: [.55, .5, .7], face: [0, 1, .02], profile: [1, .02, 0] }[view] || [.55, .5, .7];
  if (view === "macro") { controls.target.copy(sp); const rr = (stone?.userData.R || 3) * 2.4; camera.position.copy(sp).add(new THREE.Vector3(.4, .7, .6).normalize().multiplyScalar(rr * 2.2)); camera.fov = 22; }
  else { camera.fov = 30; controls.target.copy(c); camera.position.copy(c).add(new THREE.Vector3(...V).normalize().multiplyScalar(d)); }
  camera.near = d / 100; camera.far = d * 20; camera.updateProjectionMatrix(); controls.minDistance = r * .5; controls.maxDistance = d * 3; controls.update();
}
function show(item, slotEl, view) {
  if (!initGL()) { slotEl.innerHTML = `<img alt="" src="${picture(item)}" style="width:100%;height:100%;object-fit:contain">`; return; }
  slot = slotEl; slotEl.appendChild(holder); holder.hidden = false;
  if (current?.obj) { scene.remove(current.obj); current.obj.traverse(m => m.geometry?.dispose()); }
  const obj = objectFor(item); scene.add(obj); current = { id: item.id || item.sku, obj, item }; interacted = false;
  fit(); frameObject(obj, view || (item.kind === "stone" ? "three" : "three")); controls.autoRotate = true;
  cancelAnimationFrame(raf); const loop = () => { raf = requestAnimationFrame(loop); if (!holder.isConnected || holder.hidden) return; controls.update(); gl.render(scene, camera); }; loop();
}
function hideViewer() { holder.hidden = true; document.body.appendChild(holder); cancelAnimationFrame(raf); }
// Pictures: rendered once per design and cached; they are representative renders, not photographs.
let pr = null; const pics = new Map();
function picture(item, size = 360) {
  const key = JSON.stringify([item.kind, item.type, item.shape, item.fancy, item.kind === "stone" ? (COLOUR_SCALE.indexOf(item.colour) > 5 ? "w" : COLOUR_SCALE.indexOf(item.colour) > 3 ? "n" : "y") : [item.metal, item.setting, item.band, item.halo, Math.round(item.carat * 4)]]);
  if (pics.has(key)) return pics.get(key);
  try {
    if (!pr) { const c = document.createElement("canvas"); c.width = c.height = size; pr = { r: new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true, alpha: false }), s: new THREE.Scene(), c: new THREE.PerspectiveCamera(30, 1, .5, 600) }; pr.r.setSize(size, size, false); pr.r.toneMapping = THREE.ACESFilmicToneMapping;  pr.s.background = new THREE.Color(0xf6f5f2); pr.s.environment = setStudioEnvironment(pr.r); for (const [x, y, z, i] of [[30, 40, 30, 700], [-30, 30, 20, 450], [0, 50, -30, 350]]) { const l = new THREE.PointLight(0xffffff, i, 0, 1.2); l.position.set(x, y, z); pr.s.add(l); } }
    const o = objectFor({ ...item }); pr.s.add(o);
    const box = new THREE.Box3().setFromObject(o), c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2, d = r / Math.sin(THREE.MathUtils.degToRad(15)) * .9;
    pr.c.position.copy(c).add(new THREE.Vector3(...(item.kind === "stone" ? [.35, .75, .55] : item.type === "ring" ? [.25, .35, 1] : [0, .1, 1])).normalize().multiplyScalar(d)); pr.c.lookAt(c); pr.c.near = d / 50; pr.c.far = d * 10; pr.c.updateProjectionMatrix();
    pr.r.render(pr.s, pr.c); const url = pr.r.domElement.toDataURL("image/jpeg", .86); pr.s.remove(o); o.traverse(m => m.geometry?.dispose()); pics.set(key, url); return url;
  } catch { return ""; }
}
const shapeSVG = k => { const p = shapeOutline(k, 40); return `<svg viewBox="-1.25 -1.25 2.5 2.5" width="44" height="44" aria-hidden="true"><path d="M${p.map(q => `${q[0].toFixed(3)} ${q[1].toFixed(3)}`).join("L")}Z" fill="#f6f5f2" stroke="#141414" stroke-width=".06"/></svg>`; };

// ---------- page frame ----------
const NAV = [["welcome", "A · Welcome"], ["engagement", "B · Engagement rings"], ["natural", "C · Natural"], ["lab", "D · Lab-grown"], ["necklaces", "E · Necklaces & earrings"], ["watches", "Watches"], ["studio", "F · Custom studio"], ["light", "G · Light laboratory"], ["tryon", "Try-on"], ["lounge", "H · Concierge & lounge"], ["trust", "Trust centre"], ["saved", "Saved"], ["checkout", "I · Checkout"]];
document.querySelector(".steps").outerHTML = `<nav class="zones" aria-label="Boutique zones">${NAV.map(([k, v]) => `<a href="#${k}" data-z="${k}">${v}</a>`).join("")}</nav><div class="qbar">Graphics <button data-quality="cinematic">Cinematic</button><button data-quality="performance">Performance</button></div>`;
document.querySelectorAll("[data-quality]").forEach(b => b.onclick = () => { setQuality(b.dataset.quality); route(); });
setQuality(quality);
// back link: to this boutique's door on Fifth Avenue
{ const m = new URLSearchParams(location.search).get("from"); if (m) { $("#back").href = /^tower-/.test(m) ? `street.html#${encodeURIComponent(m)}` : `street.html#unit-${encodeURIComponent(m)}`; if (/^tower-/.test(m)) $("#back").textContent = "← Back to the tower"; } }
if (!MERCHANT.isDefault) { document.title = `${MERCHANT.name} · Diamonds · Fifth Avenue 2050`; const b = document.querySelector(".brand"); if (b) b.innerHTML = `<b>${esc(MERCHANT.name)}</b><small>${esc(MERCHANT.address)}</small>`; document.documentElement.style.setProperty("--brand-bg", MERCHANT.bg); document.documentElement.style.setProperty("--brand-fg", MERCHANT.fg); const n = document.querySelector(".notice"); if (n) n.textContent = `This is a demonstration showroom. ${MERCHANT.name} is an invented business; the diamonds are generated samples with placeholder prices, no laboratory reports and no checkout.`; }
track("store_visit");

function route() {
  hideViewer(); const z = (location.hash.slice(1) || "welcome").split("/");
  document.querySelectorAll("[data-z]").forEach(a => a.setAttribute("aria-current", a.dataset.z === z[0] ? "page" : "false"));
  track("zone_visit", { zone: z[0] });
  (PAGES[z[0]] || PAGES.welcome)(z.slice(1));
  scrollTo({ top: 0 });
}
addEventListener("hashchange", route);

// ---------- products ----------
const card = p => `<button class="card" data-p="${esc(p.id)}"><span class="ph"><img alt="" loading="lazy" src="${p.images?.[0] || picture({ ...p, kind: "product" })}"><span class="tag">${p.sample ? "Sample" : "Merchant product"}</span></span><b>${esc(p.name)}</b>${p.type === "watch" ? `<small>${p.caseMm} mm · ${esc(p.movement)}${p.carat ? ` · ${p.carat} ct diamonds` : ""}</small>` : ""}<small${p.type === "watch" ? ' hidden' : ""}>${p.carat} ct ${esc(SHAPE_NAMES[p.shape])} · ${p.fancy ? esc(FANCY_NAMES[p.fancy]) : `${esc(p.colour)} · ${esc(p.clarity)}`} · ${p.origin === "lab" ? "lab-grown" : "natural"}</small><small>${esc(METALS[p.metal]?.name || "")}</small><span class="pr">${usd(p.price)}</span></button>`;
function wireCards(root) { root.querySelectorAll("[data-p]").forEach(b => b.onclick = () => location.hash = "product/" + b.dataset.p); }
function collectionPage(title, filter, intro) {
  const list = store.products().filter(filter);
  app.innerHTML = `<h1 class="h1">${title}</h1><p class="lead">${intro}</p><div class="grid">${list.map(card).join("") || `<p class="note">No pieces here yet.</p>`}</div>
    <p class="note">Pictures are representative 3D renders of sample products; no product photography has been supplied. Prices are placeholders.</p>
    ${filter.loose ? "" : `<div class="more"><a class="btn" href="#studio">Design your own in the custom studio</a></div>`}`;
  wireCards(app);
}
function dims(p) {
  if (p.type === "ring") { const d = 11.63 + .8128 * (p.size || 6); return `Inner diameter ${d.toFixed(1)} mm at size ${p.size || 6}; band about 2.2 mm wide`; }
  if (p.type === "pendant") return "Pendant on a 45 cm (18 in) chain";
  if (p.type === "watch") return `${p.caseMm} mm case · ${p.strap === "leather" ? "leather strap" : "bracelet"} · water resistance ${p.water}`;
  return "Pair of studs on posts with friction backs";
}
function stoneMm(p) { if (p.type === "watch") return p.carat ? `${p.carat} ct total, set in the bezel${p.pave ? " and dial" : ""}` : "No diamonds"; const s = STONES.find(x => x.shape === p.shape) ; const w = ({ round: 6.45, princess: 5.5, cushion: 5.8, emerald: 5.0, marquise: 4.6, oval: 5.3, radiant: 5.3, pear: 5.0, asscher: 5.4, heart: 6.2 })[p.shape] * Math.cbrt(p.carat); return `${w.toFixed(1)} mm across (approximate, from carat)`; }
function productPage(id) {
  const p = prodById(id); if (!p) { location.hash = "engagement"; return; }
  store.viewed(p.id); track("product_view", { product: p.id });
  const wished = store.wishlist().includes(p.id);
  app.innerHTML = `<a class="crumb" href="#${p.collection}">← ${esc(COLLECTIONS[p.collection] || "Collection")}</a>
  <section class="detail"><div><div class="stage"><div class="slot" id="slot"></div><span class="size">${p.sample ? "Representative 3D model" : "3D model"}</span>
    <div class="views">${[["three", "3/4"], ["front", "Front"], ["side", "Side"], ["top", "Top"], ["macro", "Macro"]].map(([k, v]) => `<button data-v="${k}">${v}</button>`).join("")}<button data-v="spin" aria-pressed="true">Turn</button></div></div>
    <div class="photos"><figure><img alt="Representative render of ${esc(p.name)}" src="${p.images?.[0] || picture({ ...p, kind: "product" })}"><figcaption>${p.images?.length ? "Merchant photograph" : "Representative render · no product photography supplied"}</figcaption></figure></div></div>
    <div class="spec"><p class="k">${esc(p.merchant)} · ${esc(p.id)}</p><h2>${esc(p.name)}</h2><p class="pr">${usd(p.price)} <small class="note">${p.sample ? "placeholder price" : ""}</small></p>
      <div class="opt"><h3>Metal</h3><div class="metal">${Object.entries(METALS).filter(([k, m]) => !m.watchOnly || p.type === "watch").map(([k, m]) => `<button data-metal="${k}" aria-pressed="${k === p.metal}"><i style="background:#${m.color.toString(16).padStart(6, "0")}"></i>${m.name}</button>`).join("")}</div></div>
      ${p.type === "ring" ? `<div class="opt"><h3>Ring size</h3><select id="rsize">${Array.from({ length: 15 }, (_, i) => 3 + i * .5).map(s => `<option ${s === (p.size || 6) ? "selected" : ""}>${s}</option>`).join("")}</select></div>` : ""}
      <table><tbody>${(p.type === "watch" ? [["Product ID", p.id], ["Merchant", p.merchant], ["Movement", p.movement], ["Case", `${p.caseMm} mm, ${METALS[p.metal].name}`], ["Dial", p.dialName], ["Diamonds", stoneMm(p)], ["Crystal", "Sapphire (sample specification)"], ["Strap", p.strap === "leather" ? "Leather" : "Metal bracelet"], ["Water resistance", p.water], ["Certification", "None — sample product"], ["Availability", p.availability]] : null) || [["Product ID", p.id], ["Merchant", p.merchant], ["Diamond type", p.fancy ? `${FANCY_NAMES[p.fancy]}, ${p.origin}` : p.origin === "lab" ? "Laboratory-grown" : "Natural"], ["Carat weight", `${p.carat} ct${p.pair ? " each (pair)" : ""}`], ["Shape", SHAPE_NAMES[p.shape]], ["Cut", p.cut], ["Colour", p.fancy ? FANCY_NAMES[p.fancy] : p.colour], ["Clarity", p.clarity], ["Certification", p.certification.lab ? `${p.certification.lab} ${p.certification.number}` : "None — sample product"], ["Metal", METALS[p.metal].name], ["Setting", `${SETTINGS[p.setting] || ""}${p.halo ? " with halo" : ""}`], ["Stone size", stoneMm(p)], ["Dimensions", dims(p)], ["Availability", p.availability], ["3D model reference", p.model]].map(([k, v]) => `<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join("")}</tbody></table>
      <div class="row"><button class="btn pri" data-a="cart">Add to bag (demo)</button><button class="btn" data-a="wish">${wished ? "In your wishlist" : "Add to wishlist"}</button><button class="btn" data-a="cmp">Compare</button></div>
      <div class="row" style="margin-top:8px"><a class="btn" href="#trust/${esc(p.id)}">Certification and trust</a><a class="btn" href="#tryon/${esc(p.id)}">Try on</a><a class="btn green" href="#lounge/${esc(p.id)}">Ask the concierge or book a consultation</a></div>
      <p class="note">Sample product from an invented merchant. The 3D model is a representative model built from these specifications; it does not verify any diamond's quality.</p></div></section>
  <h2>You may also like</h2><div class="grid">${store.products().filter(x => x.id !== p.id && (x.collection === p.collection || x.shape === p.shape)).slice(0, 4).map(card).join("")}</div>`;
  let item = { ...p, kind: "product" }; const slotEl = $("#slot"); show(item, slotEl);
  app.querySelectorAll("[data-v]").forEach(b => b.onclick = () => { if (b.dataset.v === "spin") { controls.autoRotate = !controls.autoRotate; b.setAttribute("aria-pressed", controls.autoRotate); } else { controls.autoRotate = false; frameObject(current.obj, b.dataset.v); track(b.dataset.v === "macro" ? "zoom" : "interaction_3d", { product: p.id }); } });
  app.querySelectorAll("[data-metal]").forEach(b => b.onclick = () => { item = { ...item, metal: b.dataset.metal }; app.querySelectorAll("[data-metal]").forEach(x => x.setAttribute("aria-pressed", x === b)); show(item, slotEl); track("interaction_3d", { product: p.id, change: "metal" }); });
  const rs = $("#rsize"); if (rs) rs.onchange = () => { item = { ...item, size: +rs.value }; show(item, slotEl); };
  app.querySelector('[data-a="cart"]').onclick = e => { const c = store.cart(); c.push({ id: p.id, metal: item.metal, size: item.size || null }); store.setCart(c); e.target.textContent = "Added to bag"; };
  app.querySelector('[data-a="wish"]').onclick = e => { const on = store.toggleWish(p.id); if (on) track("wishlist_add", { product: p.id }); e.target.textContent = on ? "In your wishlist" : "Add to wishlist"; };
  app.querySelector('[data-a="cmp"]').onclick = () => addCompare("p:" + p.id);
  wireCards(app);
}

// ---------- comparison (products and loose stones) ----------
let cmp = [];
function addCompare(key) { if (!cmp.includes(key)) cmp = [...cmp, key].slice(-3); renderCmpBar(); }
function renderCmpBar() {
  let bar = $("#cmpbar"); if (!bar) { bar = document.createElement("div"); bar.id = "cmpbar"; bar.className = "cmpbar"; document.body.appendChild(bar); }
  bar.hidden = !cmp.length; bar.innerHTML = `${cmp.length} selected to compare <button class="btn pri" id="cmpGo" ${cmp.length < 2 ? "disabled" : ""}>Compare side by side</button><button class="btn" id="cmpClear">Clear</button>`;
  $("#cmpGo").onclick = () => openCompare(cmp); $("#cmpClear").onclick = () => { cmp = []; renderCmpBar(); };
}
function rowsFor(key) {
  const [t, id] = key.split(":");
  if (t === "p") { const p = prodById(id); return { pic: p.images?.[0] || picture({ ...p, kind: "product" }), name: p.name, origin: p.origin, r: { Type: p.type, Carat: p.carat, Shape: SHAPE_NAMES[p.shape], Cut: p.cut, Colour: p.fancy ? FANCY_NAMES[p.fancy] : p.colour, Clarity: p.clarity, "Diamond type": p.origin === "lab" ? "Lab-grown" : "Natural", Metal: METALS[p.metal].name, Price: usd(p.price), Certification: "None (sample)" } }; }
  const s = stoneById(id); return { pic: picture({ ...s, kind: "stone" }), name: stoneTitle(s), origin: s.origin, r: { Type: "Loose diamond", Carat: s.carat, Shape: SHAPE_NAMES[s.shape], Cut: s.cut, Colour: s.fancy ? FANCY_NAMES[s.fancy] : s.colour, Clarity: s.clarity, "Diamond type": s.origin === "lab" ? "Lab-grown" : "Natural", Measurements: `${s.length} × ${s.width} × ${s.depth} mm`, Price: usd(s.price), Certification: "None (sample)" } };
}
function openCompare(keys) {
  const cols = keys.map(rowsFor), fields = [...new Set(cols.flatMap(c => Object.keys(c.r)))];
  const kinds = new Set(cols.map(c => c.origin)); track("comparison", { kinds: kinds.size > 1 ? "natural-vs-lab" : "same" }); store.saveComparison(keys);
  modal(`<h2>Side-by-side comparison</h2><div class="scroll"><table class="cmp"><thead><tr><th></th>${cols.map(c => `<th><img alt="" src="${c.pic}"><br>${esc(c.name)}</th>`).join("")}</tr></thead><tbody>${fields.map(f => `<tr><th>${f}</th>${cols.map(c => `<td>${esc(c.r[f] ?? "—")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    ${kinds.size > 1 ? `<p class="note">Natural and laboratory-grown diamonds are the same material with the same optical properties; they differ in origin, rarity and price.</p>` : ""}<p class="note">All items are samples; pictures are representative renders.</p><div class="row"><button class="btn" data-close>Close</button></div>`);
}
function modal(html) { const m = $("#modal"); $("#modalBody").innerHTML = html; m.hidden = false; m.querySelectorAll("[data-close]").forEach(b => b.onclick = () => m.hidden = true); }
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") e.target.hidden = true; });
addEventListener("keydown", e => { if (e.key === "Escape") $("#modal").hidden = true; });

// ---------- loose diamonds with full details (natural, lab, coloured) ----------
let F = { tab: "lab", shapes: new Set(), price: [100, 200000], carat: [.3, 5], colour: [0, 8], clarity: [0, 7], cut: 0, polish: 0, sort: "price-asc", shown: 24, sel: null };
function stonesPage(tab) {
  if (tab) F.tab = tab;
  const list = STONES.filter(s => (F.tab === "coloured" ? !!s.fancy : !s.fancy && s.origin === F.tab) && (!F.shapes.size || F.shapes.has(s.shape)) && s.price >= F.price[0] && s.price <= F.price[1] && s.carat >= F.carat[0] && s.carat <= F.carat[1]
    && (s.fancy || (COLOUR_SCALE.indexOf(s.colour) >= F.colour[0] && COLOUR_SCALE.indexOf(s.colour) <= F.colour[1])) && CLARITY_SCALE.indexOf(s.clarity) >= F.clarity[0] && CLARITY_SCALE.indexOf(s.clarity) <= F.clarity[1]
    && (s.cut === "Not graded" || CUT_SCALE.indexOf(s.cut) >= F.cut) && POLISH_SCALE.indexOf(s.polish) >= F.polish)
    .sort({ "price-asc": (a, b) => a.price - b.price, "price-desc": (a, b) => b.price - a.price, "carat-desc": (a, b) => b.carat - a.carat }[F.sort]);
  const sel = (arr, i0, i1, k) => `<div class="pair"><select data-r="${k}0" aria-label="From">${arr.map((v, i) => `<option value="${i}" ${i === i0 ? "selected" : ""}>${v}</option>`).join("")}</select>to<select data-r="${k}1" aria-label="To">${arr.map((v, i) => `<option value="${i}" ${i === i1 ? "selected" : ""}>${v}</option>`).join("")}</select></div>`;
  return `<div class="tabs" role="group" aria-label="Diamond type">${[["natural", "Natural"], ["lab", "Lab created"], ["coloured", "Coloured"]].map(([k, v]) => `<button data-tab="${k}" aria-pressed="${F.tab === k}">${v}</button>`).join("")}</div>
  <div class="filters">
    <div class="f shapes" role="group" aria-label="Shape">${SHAPE_KEYS.map(k => `<button data-shape="${k}" aria-pressed="${F.shapes.has(k)}">${shapeSVG(k)}${SHAPE_NAMES[k]}</button>`).join("")}</div>
    <div class="f"><h3>Price</h3><div class="pair"><input type="number" data-n="price0" value="${F.price[0]}" min="0" aria-label="Minimum price">to<input type="number" data-n="price1" value="${F.price[1]}" min="0" aria-label="Maximum price"></div></div>
    <div class="f"><h3>Carat</h3><div class="pair"><input type="number" step=".05" data-n="carat0" value="${F.carat[0]}" aria-label="Minimum carat">to<input type="number" step=".05" data-n="carat1" value="${F.carat[1]}" aria-label="Maximum carat"></div></div>
    ${F.tab === "coloured" ? "" : `<div class="f"><h3>Colour</h3>${sel(COLOUR_SCALE, F.colour[0], F.colour[1], "colour")}</div>`}
    <div class="f"><h3>Clarity</h3>${sel(CLARITY_SCALE, F.clarity[0], F.clarity[1], "clarity")}</div>
    <div class="f"><h3>Cut (round stones)</h3><div class="chips">${CUT_SCALE.map((c, i) => `<button data-cut="${i}" aria-pressed="${F.cut === i}">${c}${i < 3 ? " +" : ""}</button>`).join("")}</div></div>
    <div class="f"><h3>Polish</h3><div class="chips">${POLISH_SCALE.map((c, i) => `<button data-polish="${i}" aria-pressed="${F.polish === i}">${c}${i < 2 ? " +" : ""}</button>`).join("")}</div></div>
  </div>
  <div class="bar"><span class="count">${list.length} sample diamonds · every stone has a 3D view</span><div class="row"><button class="btn" id="clr">Clear filters</button><select id="sort" aria-label="Sort"><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="carat-desc">Carat: largest first</option></select></div></div>
  <section id="stoneDetail"></section>
  <div class="grid">${list.slice(0, F.shown).map(s => `<button class="card" data-s="${s.sku}" aria-pressed="${F.sel === s.sku}"><span class="ph"><img alt="" loading="lazy" src="${picture({ ...s, kind: "stone" })}"><span class="tag">3D</span></span><b>${esc(stoneTitle(s))}</b><small>${s.fancy ? esc(FANCY_NAMES[s.fancy]) : `${s.colour} colour`} · ${s.clarity} · ${s.cut === "Not graded" ? "cut not graded" : s.cut + " cut"}</small><small>${s.length} × ${s.width} mm · L/W ${s.lw}</small><span class="pr">${usd(s.price)}</span><label><input type="checkbox" data-cmp="${s.sku}" ${cmp.includes("s:" + s.sku) ? "checked" : ""}> Compare</label></button>`).join("")}</div>
  ${list.length > F.shown ? `<div class="more"><button class="btn" id="moreS">Show more (${list.length - F.shown} left)</button></div>` : ""}`;
}
function wireStones(root, rerender) {
  root.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { F.tab = b.dataset.tab; F.sel = null; rerender(); });
  root.querySelectorAll("[data-shape]").forEach(b => b.onclick = () => { F.shapes.has(b.dataset.shape) ? F.shapes.delete(b.dataset.shape) : F.shapes.add(b.dataset.shape); rerender(); });
  root.querySelectorAll("[data-n]").forEach(i => i.onchange = () => { const k = i.dataset.n.slice(0, -1), j = +i.dataset.n.slice(-1); F[k][j] = +i.value; rerender(); });
  root.querySelectorAll("[data-r]").forEach(i => i.onchange = () => { const k = i.dataset.r.slice(0, -1), j = +i.dataset.r.slice(-1); F[k][j] = +i.value; if (F[k][0] > F[k][1]) F[k].reverse(); rerender(); });
  root.querySelectorAll("[data-cut]").forEach(b => b.onclick = () => { F.cut = +b.dataset.cut; rerender(); });
  root.querySelectorAll("[data-polish]").forEach(b => b.onclick = () => { F.polish = +b.dataset.polish; rerender(); });
  const so = $("#sort"); so.value = F.sort; so.onchange = () => { F.sort = so.value; rerender(); };
  $("#clr").onclick = () => { F = { ...F, shapes: new Set(), price: [100, 200000], carat: [.3, 5], colour: [0, 8], clarity: [0, 7], cut: 0, polish: 0 }; rerender(); };
  const m = $("#moreS"); if (m) m.onclick = () => { F.shown += 24; rerender(); };
  root.querySelectorAll("[data-cmp]").forEach(c => { c.onclick = e => e.stopPropagation(); c.onchange = () => { const k = "s:" + c.dataset.cmp; if (c.checked) addCompare(k); else { cmp = cmp.filter(x => x !== k); renderCmpBar(); } }; });
  root.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { F.sel = b.dataset.s; openStone(stoneById(F.sel)); root.querySelectorAll("[data-s]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
  if (F.sel) openStone(stoneById(F.sel), false);
}
const scale = (arr, v, label) => { const i = arr.indexOf(v); return `<div class="scale" style="--n:${arr.length}">${arr.map((_, k) => `<span class="${k <= i ? "on" : ""}"></span>`).join("")}</div><div class="scale-l"><span>${arr[0]}</span><span>${label}: ${v}</span><span>${arr[arr.length - 1]}</span></div>`; };
function openStone(s, scrollIt = true) {
  const box = $("#stoneDetail"); track("product_view", { product: s.sku, kind: "stone" });
  box.innerHTML = `<div class="detail"><div class="stage"><div class="slot" id="sslot"></div><span class="size">${s.length} × ${s.width} mm · representative 3D model</span>
    <div class="views">${[["three", "3/4"], ["face", "Face up"], ["profile", "Profile"], ["macro", "Macro"]].map(([k, v]) => `<button data-v="${k}">${v}</button>`).join("")}<button data-v="spin" aria-pressed="true">Turn</button></div></div>
    <div class="spec"><p class="k">${esc(s.sku)} · sample stone</p><h2>${esc(stoneTitle(s))}</h2><p class="pr">${usd(s.price)} <small class="note">placeholder price</small></p>
    ${s.fancy ? "" : scale(COLOUR_SCALE, s.colour, "Colour")}${scale(CLARITY_SCALE, s.clarity, "Clarity")}${s.cut !== "Not graded" ? scale(CUT_SCALE, s.cut, "Cut") : ""}
    <table><tbody>${[["Stock number", s.sku], ["Shape", SHAPE_NAMES[s.shape]], ["Carat weight", s.carat + " ct"], ["Colour", s.fancy ? FANCY_NAMES[s.fancy] : s.colour], ["Clarity", s.clarity], ["Cut", s.cut === "Not graded" ? "Not graded (fancy shapes have no standard cut grade)" : s.cut], ["Polish", s.polish], ["Symmetry", s.symmetry], ["Fluorescence", s.fluorescence], ["Measurements", `${s.length} × ${s.width} × ${s.depth} mm`], ["Length-to-width ratio", s.lw], ["Table", s.tablePct + "%"], ["Depth", s.depthPct + "%"], ["Girdle", s.girdle], ["Culet", s.culet], ["Origin", s.origin === "lab" ? `Laboratory-grown (${s.growth})` : "Natural"], ["Grading report", "None — sample stone"], ["Availability", "Sample only, not in stock"]].map(([k, v]) => `<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join("")}</tbody></table>
    <div class="row"><button class="btn pri" data-a="pick">Select this diamond</button><button class="btn" data-a="cmp">Compare</button><a class="btn" href="#lounge/${s.sku}">Ask about this stone</a></div>
    <p class="note">These grades are generated for the demonstration. A real listing shows the laboratory report number (for example GIA or IGI) so you can check it with the laboratory. The 3D view shows the shape and proportions; it is not a photograph and does not verify quality.</p></div></div>`;
  show({ ...s, kind: "stone" }, $("#sslot"));
  box.querySelectorAll("[data-v]").forEach(b => b.onclick = () => { if (b.dataset.v === "spin") { controls.autoRotate = !controls.autoRotate; b.setAttribute("aria-pressed", controls.autoRotate); } else { controls.autoRotate = false; frameObject(current.obj, b.dataset.v); if (b.dataset.v === "macro") track("zoom", { product: s.sku }); } });
  box.querySelector('[data-a="pick"]').onclick = () => { build.stone = s.sku; location.hash = "studio/2"; };
  box.querySelector('[data-a="cmp"]').onclick = () => addCompare("s:" + s.sku);
  if (scrollIt) box.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ---------- custom studio: diamond → setting → complete ----------
const build = store.get("build", { stone: null, setting: "solitaire4", metal: "pt", size: 6 });
const SETS = {
  solitaire4: { name: "Classic four-prong solitaire", type: "ring", setting: "four", band: "plain", halo: false, price: 0 },
  solitaire6: { name: "Six-prong solitaire", type: "ring", setting: "six", band: "plain", halo: false, price: 80 },
  bezel: { name: "Bezel solitaire", type: "ring", setting: "bezel", band: "plain", halo: false, price: 160 },
  pave: { name: "Pavé band solitaire", type: "ring", setting: "four", band: "pave", halo: false, price: 520 },
  halo: { name: "Halo with pavé band", type: "ring", setting: "four", band: "pave", halo: true, price: 980 },
  knife: { name: "Knife-edge solitaire", type: "ring", setting: "four", band: "knife", halo: false, price: 90 },
  pendant4: { name: "Solitaire pendant", type: "pendant", setting: "four", halo: false, price: 0 },
  pendantBezel: { name: "Bezel pendant", type: "pendant", setting: "bezel", halo: false, price: 120 },
  pendantHalo: { name: "Halo pendant", type: "pendant", setting: "four", halo: true, price: 640 },
};
const settingPrice = (k, metal) => ({ "14w": 650, "14y": 650, "14r": 650, "18w": 950, "18y": 950, "18r": 950, pt: 1150 }[metal]) + SETS[k].price - (SETS[k].type === "pendant" ? 250 : 0);
function studioItem() { const s = stoneById(build.stone), S = SETS[build.setting]; return { kind: "product", type: S.type, shape: s.shape, carat: s.carat, colour: s.colour, fancy: s.fancy, metal: build.metal, setting: S.setting, band: S.band, halo: S.halo, size: build.size }; }
function studioPage(step) {
  step = +step || (build.stone ? 2 : 1); if (step > 1 && !build.stone) step = 1; store.set("build", build);
  const steps = `<ol class="steps">${["Select diamond", "Select setting", "Complete your piece"].map((t, i) => `<li data-s="${i + 1}" ${step === i + 1 ? 'aria-current="step"' : ""} class="${step > i + 1 ? "done" : ""}"><i>${i + 1}</i>${t}</li>`).join("")}</ol>`;
  if (step === 1) { const rerender = () => { app.innerHTML = steps + `<h1 class="h1">Choose your diamond</h1>` + stonesPage(); wireSteps(); wireStones(app, rerender); }; rerender(); return; }
  const s = stoneById(build.stone);
  if (step === 2) {
    app.innerHTML = steps + `<h1 class="h1">Choose a setting</h1><p class="lead">For your ${esc(stoneTitle(s))} · ${usd(s.price)} · <a href="#studio/1">change diamond</a></p>
      <h3>Metal</h3><div class="metal">${Object.entries(METALS).filter(([k, m]) => !m.watchOnly).map(([k, m]) => `<button data-metal="${k}" aria-pressed="${k === build.metal}"><i style="background:#${m.color.toString(16).padStart(6, "0")}"></i>${m.name}</button>`).join("")}</div>
      <div class="settings">${Object.entries(SETS).map(([k, S]) => `<button class="card" data-set="${k}" aria-pressed="${build.setting === k}"><span class="ph"><img alt="" src="${picture({ ...studioItem(), type: S.type, setting: S.setting, band: S.band, halo: S.halo })}"></span><b>${S.name}</b><small>${S.type === "ring" ? "Ring" : "Necklace"} · ${METALS[build.metal].name}</small><span class="pr">Setting ${usd(settingPrice(k, build.metal))}</span></button>`).join("")}</div>
      <div class="more"><a class="btn pri" href="#studio/3">Continue to complete your piece</a></div>`;
    wireSteps();
    app.querySelectorAll("[data-metal]").forEach(b => b.onclick = () => { build.metal = b.dataset.metal; studioPage(2); });
    app.querySelectorAll("[data-set]").forEach(b => b.onclick = () => { build.setting = b.dataset.set; store.set("build", build); location.hash = "studio/3"; });
    return;
  }
  const S = SETS[build.setting], total = s.price + settingPrice(build.setting, build.metal);
  app.innerHTML = steps + `<div class="final"><div class="stage"><div class="slot" id="fslot"></div><div class="views">${[["three", "3/4"], ["front", "Front"], ["side", "Side"], ["top", "Top"], ["macro", "Macro"]].map(([k, v]) => `<button data-v="${k}">${v}</button>`).join("")}<button data-v="spin" aria-pressed="true">Turn</button></div><span class="size">Representative 3D model of your design</span></div>
    <div class="sum"><p class="k">Your design · sample</p><h2>${esc(S.name)}</h2><dl><dt>Diamond</dt><dd>${esc(stoneTitle(s))}, ${s.fancy ? esc(FANCY_NAMES[s.fancy]) : s.colour + " colour"}, ${s.clarity} (${s.sku})</dd><dt>Metal</dt><dd>${METALS[build.metal].name}</dd>${S.type === "ring" ? `<dt>Ring size</dt><dd><select id="fsize">${Array.from({ length: 15 }, (_, i) => 3 + i * .5).map(v => `<option ${v === build.size ? "selected" : ""}>${v}</option>`).join("")}</select></dd>` : ""}<dt>Diamond price</dt><dd>${usd(s.price)}</dd><dt>Setting price</dt><dd>${usd(settingPrice(build.setting, build.metal))}</dd></dl>
      <div class="total"><span>Total</span><span>${usd(total)}</span></div><p class="note">Placeholder prices from a sample shop. Not a quote.</p>
      <div class="row"><button class="btn pri" data-a="bag">Add to bag (demo)</button><a class="btn" href="#tryon/custom">Try it on</a><a class="btn green" href="#lounge/custom">Book a consultation</a></div><div id="fmsg"></div></div></div>`;
  wireSteps();
  show(studioItem(), $("#fslot"));
  app.querySelectorAll("[data-v]").forEach(b => b.onclick = () => { if (b.dataset.v === "spin") { controls.autoRotate = !controls.autoRotate; b.setAttribute("aria-pressed", controls.autoRotate); } else { controls.autoRotate = false; frameObject(current.obj, b.dataset.v); } });
  const fs = $("#fsize"); if (fs) fs.onchange = () => { build.size = +fs.value; store.set("build", build); show(studioItem(), $("#fslot")); };
  app.querySelector('[data-a="bag"]').onclick = () => { const c = store.cart(); c.push({ custom: true, stone: s.sku, setting: build.setting, metal: build.metal, size: build.size, price: total, name: `${S.name} with ${stoneTitle(s)}` }); store.setCart(c); $("#fmsg").innerHTML = `<p class="ok">Added to your bag. <a href="#checkout">Go to checkout (demo)</a></p>`; };
}
function wireSteps() { app.querySelectorAll(".steps li").forEach(li => li.onclick = () => location.hash = "studio/" + li.dataset.s); }

// ---------- light laboratory: 2D ray tracing through a diamond profile (simulation) ----------
function tracePavilion(angleDeg, crownDeg = 34.5) {
  // Half profile: girdle radius 1; pavilion from (±1, 0) to culet (0, -tan(a)); crown up to table (±.56, h).
  const n = 2.417, a = angleDeg * Math.PI / 180, c = crownDeg * Math.PI / 180, culetY = -Math.tan(a), tableY = .44 * Math.tan(c);
  const segs = [[[-1, 0], [0, culetY]], [[0, culetY], [1, 0]], [[1, 0], [.56, tableY]], [[.56, tableY], [-.56, tableY]], [[-.56, tableY], [-1, 0]]];
  const hit = (p, d) => { let best = null; segs.forEach((s, i) => { const [A, B] = s, ex = B[0] - A[0], ey = B[1] - A[1], den = d[0] * ey - d[1] * ex; if (Math.abs(den) < 1e-9) return; const t = ((A[0] - p[0]) * ey - (A[1] - p[1]) * ex) / den, u = ((A[0] - p[0]) * d[1] - (A[1] - p[1]) * d[0]) / den; if (t > 1e-6 && u >= 0 && u <= 1 && (!best || t < best.t)) best = { t, i, nx: ey, ny: -ex }; }); return best; };
  const rays = [], N = 15; let returned = 0;
  for (let k = 0; k < N; k++) {
    const x = -.5 + k / (N - 1); let p = [x, tableY], d = [0, -1]; const path = [[x, tableY + .5], [...p]]; let out = null;
    for (let b = 0; b < 8; b++) {
      const h = hit(p, d); if (!h) break; p = [p[0] + d[0] * h.t, p[1] + d[1] * h.t]; path.push([...p]);
      let nx = h.nx, ny = h.ny; const L = Math.hypot(nx, ny); nx /= L; ny /= L; if (nx * d[0] + ny * d[1] > 0) { nx = -nx; ny = -ny; }
      const cosi = -(nx * d[0] + ny * d[1]), sint2 = n * n * (1 - cosi * cosi);
      if (sint2 > 1) { d = [d[0] + 2 * cosi * nx, d[1] + 2 * cosi * ny]; continue; } // total internal reflection
      const cost = Math.sqrt(1 - sint2); d = [n * d[0] + (n * cosi - cost) * nx, n * d[1] + (n * cosi - cost) * ny]; out = h.i >= 2 ? "top" : "bottom"; path.push([p[0] + d[0] * .7, p[1] + d[1] * .7]); break;
    }
    if (out === "top") returned++; rays.push({ path, out });
  }
  return { rays, ret: Math.round(returned / N * 100), segs, culetY, tableY };
}
function lightPage() {
  app.innerHTML = `<h1 class="h1">The diamond light laboratory</h1><p class="lead">See how proportions decide where light goes. This is a simplified physics simulation (refraction and total internal reflection in a 2D profile, refractive index 2.42). It explains the idea; it does not measure or verify any real stone.</p>
  <section class="lab"><div><svg id="ray" viewBox="-1.4 -1.4 2.8 2.4" role="img" aria-label="Light paths through a diamond profile"></svg>
    <div class="row"><label>Pavilion angle <input type="range" id="pa" min="36" max="45" step=".1" value="40.8"> <output id="pao"></output></label></div>
    <div class="chips">${[["Shallow", 37.5], ["Ideal", 40.8], ["Deep", 43.5]].map(([k, v]) => `<button data-pa="${v}">${k}</button>`).join("")}</div>
    <p class="big" id="ret"></p></div>
    <div><div class="stage"><div class="slot" id="lslot"></div><span class="size">Representative 3D stone under studio light</span></div>
    <h3>Brilliance, fire and scintillation</h3><ul class="note2"><li><b>Brilliance</b> is white light returned to your eye. A well-angled pavilion reflects light internally and sends it back up through the crown.</li><li><b>Fire</b> is the flash of colour as white light splits into its spectrum (dispersion, about 0.044 in diamond).</li><li><b>Scintillation</b> is the sparkle and pattern of light and dark facets as the stone, the light or you move.</li></ul>
    <h3>Natural and laboratory-grown</h3><table class="cmp"><tbody><tr><th></th><td>Natural</td><td>Laboratory-grown</td></tr><tr><th>Material</th><td>Carbon crystal</td><td>Carbon crystal</td></tr><tr><th>Hardness and optics</th><td>Same</td><td>Same</td></tr><tr><th>Origin</th><td>Formed in the earth</td><td>Grown by CVD or HPHT</td></tr><tr><th>Rarity</th><td>Finite supply</td><td>Can be produced to order</td></tr><tr><th>Price for the same grades</th><td>Higher</td><td>Usually much lower</td></tr><tr><th>Identification</th><td colspan="2">Needs laboratory testing; a report states which it is</td></tr></tbody></table>
    <div class="row" style="margin-top:12px"><a class="btn" href="#natural">See natural diamonds</a><a class="btn" href="#lab">See lab-grown diamonds</a></div></div></section>`;
  const draw = a => { const r = tracePavilion(a), svg = $("#ray"); const pt = p => `${p[0]},${-p[1]}`;
    svg.innerHTML = `<polygon points="${[[-1, 0], [-.56, r.tableY], [.56, r.tableY], [1, 0], [0, r.culetY]].map(pt).join(" ")}" fill="#eef4fa" stroke="#141414" stroke-width=".012"/>` + r.rays.map(x => `<polyline points="${x.path.map(pt).join(" ")}" fill="none" stroke="${x.out === "top" ? "#0f3d2e" : "#c8371e"}" stroke-width=".012" opacity=".85"/>`).join("");
    $("#pao").textContent = a.toFixed(1) + "°"; $("#ret").innerHTML = `Light returned through the top: <b>${r.ret}%</b> of the rays shown <small>(green returns, red leaks)</small>`; };
  $("#pa").oninput = e => draw(+e.target.value); app.querySelectorAll("[data-pa]").forEach(b => b.onclick = () => { $("#pa").value = b.dataset.pa; draw(+b.dataset.pa); track("interaction_3d", { zone: "light" }); });
  draw(40.8); show({ kind: "stone", shape: "round", carat: 1.5, colour: "E" }, $("#lslot"), "three");
}

// ---------- try-on: a sample hand at real scale; optional camera ----------
function makeHand(skin = 0xc99a7c) {
  const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: skin, roughness: .55, sheen: .3, sheenColor: 0xffd9c8 });
  const palm = new THREE.Mesh(new THREE.CapsuleGeometry(34, 52, 8, 24), m); palm.scale.set(1, 1, .38); palm.position.y = -20; g.add(palm);
  const fingers = [[-27, 70, 8.2, 62], [-9, 78, 8.6, 70], [9, 76, 8.4, 66], [26, 66, 7.6, 52]];
  fingers.forEach(([x, y, r, len], i) => { const f = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 18), m); f.position.set(x, y - 30 + len / 2, 0); f.rotation.z = -x * .004; f.scale.z = .9; g.add(f); if (i === 2) g.userData.ringFinger = { x, y: y - 30 + len * .32, r }; });
  const th = new THREE.Mesh(new THREE.CapsuleGeometry(10, 46, 8, 18), m); th.position.set(-48, -6, 6); th.rotation.z = .9; g.add(th);
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(30, 32, 60, 24), m); wrist.scale.z = .5; wrist.position.y = -90; g.add(wrist);
  g.rotation.set(-.25, 0, 0); return g;
}
function tryonPage(id) {
  const base = id === "custom" && build.stone ? studioItem() : prodById(id) ? { ...prodById(id), kind: "product" } : { ...store.products()[0], kind: "product" };
  let item = { ...base, type: "ring" in base && base.type !== "ring" ? base.type : base.type }, skin = 0xc99a7c;
  const rings = store.products().filter(p => p.type === "ring");
  app.innerHTML = `<h1 class="h1">Virtual try-on</h1><p class="lead">A sample hand at real proportions, with the ring sized to the finger. Camera try-on is optional; you never need it to browse.</p>
  <div class="final"><div class="stage"><div class="slot" id="tslot"></div><video id="cam" playsinline muted hidden></video><span class="size" id="tsz"></span></div>
  <div class="sum"><h3>Design</h3><select id="tdesign">${item.type === "ring" && id === "custom" ? `<option value="custom">Your custom design</option>` : ""}${rings.map(p => `<option value="${p.id}" ${p.id === base.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select>
  <h3>Metal</h3><div class="metal">${["pt", "18w", "18y", "18r"].map(k => `<button data-metal="${k}" aria-pressed="${k === item.metal}"><i style="background:#${METALS[k].color.toString(16).padStart(6, "0")}"></i>${METALS[k].name}</button>`).join("")}</div>
  <h3>Ring size (US)</h3><input type="range" id="tsize" min="3" max="10" step=".5" value="${item.size || 6}"><output id="tso"></output>
  <h3>Skin tone</h3><div class="chips">${[0xf1d0b8, 0xd9a988, 0xc99a7c, 0x9c6b4e, 0x6a4330].map(c => `<button data-skin="${c}" style="background:#${c.toString(16)};width:34px;height:34px;border-radius:50%" aria-label="Skin tone"></button>`).join("")}</div>
  <div class="row" style="margin-top:12px"><button class="btn" id="camBtn">Try with your camera</button></div><p class="note" id="camNote">The camera view lets you hold your hand up behind the ring and drag the ring into place. Nothing is recorded or sent anywhere.</p></div></div>`;
  const draw = () => {
    if (!initGL()) return; const slotEl = $("#tslot"); slot = slotEl; slotEl.appendChild(holder); holder.hidden = false; fit();
    if (current?.obj) { scene.remove(current.obj); current.obj.traverse(m => m.geometry?.dispose()); }
    const g = new THREE.Group(), hand = makeHand(skin), rf = hand.userData.ringFinger, ring = buildRing({ ...item, size: item.size || 6 }, { low: quality === "performance" });
    const fingerR = (11.63 + .8128 * (item.size || 6)) / 2; hand.children[3].scale.x = hand.children[3].scale.y = fingerR / rf.r * .97;
    ring.rotation.x = Math.PI / 2; ring.position.set(rf.x, rf.y, 0); ring.rotation.z = 0; hand.add(ring); g.add(hand);
    g.visible = !camOn || true; if (camOn) hand.children.forEach(c => { if (c !== ring) c.visible = false; });
    scene.add(g); current = { id: base.id, obj: g, item }; scene.background = camOn ? null : new THREE.Color(0xffffff); gl.setClearAlpha?.(camOn ? 0 : 1);
    if (!draw.framed) { frameObject(g, "front"); camera.position.set(0, 40, 260); controls.target.set(0, 10, 0); draw.framed = true; } controls.autoRotate = false;
    cancelAnimationFrame(raf); const loop = () => { raf = requestAnimationFrame(loop); controls.update(); gl.render(scene, camera); }; loop();
    $("#tso").textContent = `US ${item.size || 6} · inner diameter ${(fingerR * 2).toFixed(1)} mm`; $("#tsz").textContent = "Sample hand model · real proportions";
  };
  let camOn = false; draw.framed = false; draw();
  $("#tdesign").onchange = e => { const v = e.target.value; item = v === "custom" ? studioItem() : { ...prodById(v), kind: "product", size: item.size, metal: item.metal }; track("interaction_3d", { product: v, zone: "tryon" }); draw(); };
  app.querySelectorAll("[data-metal]").forEach(b => b.onclick = () => { item = { ...item, metal: b.dataset.metal }; app.querySelectorAll("[data-metal]").forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); });
  $("#tsize").oninput = e => { item = { ...item, size: +e.target.value }; draw(); };
  app.querySelectorAll("[data-skin]").forEach(b => b.onclick = () => { skin = +b.dataset.skin; draw(); });
  $("#camBtn").onclick = async () => {
    const v = $("#cam");
    if (camOn) { v.srcObject?.getTracks().forEach(t => t.stop()); v.hidden = true; camOn = false; $("#camBtn").textContent = "Try with your camera"; draw(); return; }
    try { const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } }); v.srcObject = st; await v.play(); v.hidden = false; camOn = true; $("#camBtn").textContent = "Stop the camera"; gl.setClearColor(0, 0); draw(); }
    catch { $("#camNote").textContent = "The camera isn't available here (permission refused or not supported in this view). The sample hand works without it."; }
  };
}

// ---------- concierge and consultation lounge ----------
const concierge = new ServerConcierge("/api/concierge"); // your own server endpoint; falls back to the demo concierge
let memory = store.get("concierge-memory", {});
function loungePage(ref) {
  app.innerHTML = `<h1 class="h1">Private consultation lounge</h1><p class="lead">Talk with the Diamond Concierge, then book time with a jeweller. The concierge runs in demonstration mode in your browser; a language model can be connected later through the same adapter, with keys kept on the server.</p>
  <div class="final"><section class="chat"><header><b>The Diamond Concierge</b><button class="btn" id="forget">Forget my preferences</button></header><div class="log" id="log"></div>
    <div class="chips" id="sugg">${["I'm looking for an engagement ring", "Lab-grown or natural?", "Explain the 4Cs", "Under $5,000", "What does certification mean?", "I'd like to speak to someone"].map(t => `<button>${t}</button>`).join("")}</div>
    <form id="cf" class="cf"><input id="ci" placeholder="Ask anything about diamonds or this collection" aria-label="Message the concierge" autocomplete="off"><button class="btn pri">Send</button></form></section>
  <section class="sum"><h2>Book a consultation</h2><form class="f2" id="consult"><label>Name<input name="name" required autocomplete="name"></label><label>Email<input name="email" type="email" required autocomplete="email"></label><label>Phone (optional)<input name="phone" autocomplete="tel"></label>
    <label>Format<select name="format"><option>In the Fifth Avenue lounge</option><option>Video consultation</option><option>Phone call</option></select></label><label>Preferred date<input name="date" type="date" required></label><label>Time<select name="time"><option>10:00</option><option>12:00</option><option>14:00</option><option>16:00</option><option>18:00</option></select></label>
    <label>About<input name="about" value="${esc(ref ? (prodById(ref)?.name || stoneById(ref) && stoneTitle(stoneById(ref)) || (ref === "custom" ? "My custom design" : "")) : "")}"></label><label>Notes<textarea name="notes" rows="3" placeholder="Occasion, timing, budget…"></textarea></label><button class="btn pri">Request the consultation</button></form><div id="cmsg"></div>
    <p class="note">Sample shop: the request is saved for the merchant's dashboard. Nobody is contacted and no appointment is confirmed.</p></section></div>`;
  const log = $("#log");
  const add = (who, html) => { const d = document.createElement("div"); d.className = who; d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight; };
  const history = store.get("concierge-log", []);
  if (!history.length) add("ai", `<p>Good afternoon, and welcome to ${MERCHANT.name}. I'm the Diamond Concierge. What brings you in today?</p>`);
  for (const h of history.slice(-12)) add(h.who, h.html);
  const send = async text => {
    add("me", `<p>${esc(text)}</p>`); track("concierge_message");
    const r = await concierge.respond({ message: text, memory, inventory: store.products() }); memory = r.memory; store.set("concierge-memory", memory); store.setPrefs(memory);
    const html = `<p>${esc(r.text)}</p>${r.products?.length ? `<div class="grid mini">${r.products.map(card).join("")}</div>` : ""}`;
    add("ai", html); wireCards(log); store.set("concierge-log", [...store.get("concierge-log", []), { who: "me", html: `<p>${esc(text)}</p>` }, { who: "ai", html }].slice(-24));
  };
  wireCards(log);
  $("#cf").onsubmit = e => { e.preventDefault(); const v = $("#ci").value.trim(); if (v) { $("#ci").value = ""; send(v); } };
  $("#sugg").querySelectorAll("button").forEach(b => b.onclick = () => send(b.textContent));
  $("#forget").onclick = () => { memory = {}; store.set("concierge-memory", {}); store.set("concierge-log", []); loungePage(ref); };
  if (ref && (prodById(ref) || stoneById(ref))) send(`Tell me about ${prodById(ref)?.name || stoneTitle(stoneById(ref))}`);
  $("#consult").onsubmit = e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); store.addConsultation({ ...f, ref: ref || null, prefs: memory }); track("consultation_request", { product: ref || null }); e.target.reset(); $("#cmsg").innerHTML = `<p class="ok">Request saved for ${MERCHANT.name}'s dashboard. This is a sample shop, so nothing is booked and nobody will contact you.</p>`; };
}

// ---------- trust centre ----------
function trustPage(id) {
  const p = prodById(id) || store.products()[0]; track("certificate_view", { product: p.id });
  app.innerHTML = `<h1 class="h1">Trust and authenticity centre</h1><p class="lead">What you would check before buying a diamond, and what is (and isn't) known about this sample.</p>
  <div class="row" style="justify-content:center;margin-bottom:14px"><select id="tp">${store.products().map(x => `<option value="${x.id}" ${x.id === p.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></div>
  <div class="final"><section class="report"><p class="wm">SAMPLE · NOT A REAL REPORT</p><h2>Diamond grading report</h2><p class="note">Demonstration layout only. No laboratory has examined this stone and no certificate number exists.</p>
    <table><tbody>${[["Laboratory", "None (sample product)"], ["Report number", "None"], ["Natural or laboratory-grown", p.origin === "lab" ? "Laboratory-grown (as described by the sample merchant)" : "Natural (as described by the sample merchant)"], ["Shape and cutting style", SHAPE_NAMES[p.shape] + " brilliant"], ["Carat weight", p.carat + " ct"], ["Colour", p.fancy ? FANCY_NAMES[p.fancy] : p.colour], ["Clarity", p.clarity], ["Cut", p.cut], ["Provenance", "Not verified"]].map(([k, v]) => `<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join("")}</tbody></table>
    <p class="note">On a real listing this section shows the laboratory's own report (GIA, IGI or similar) with its number, so you can confirm it on the laboratory's website. A 3D model or rendering never verifies quality.</p></section>
  <section class="sum"><h2>Merchant and terms</h2><dl><dt>Merchant</dt><dd>${esc(MERCHANT.legal)}</dd><dt>Showroom</dt><dd>${esc(MERCHANT.address)}</dd><dt>Contact</dt><dd>${esc(MERCHANT.phone)} · ${esc(MERCHANT.email)}</dd><dt>Warranty</dt><dd>${esc(SAMPLE_TERMS.warranty)}</dd><dt>Returns</dt><dd>${esc(SAMPLE_TERMS.returns)}</dd><dt>Delivery</dt><dd>${esc(SAMPLE_TERMS.delivery)}</dd><dt>Payment</dt><dd>${esc(SAMPLE_TERMS.payment)}</dd></dl>
    <p class="note">Digital Valley provides the virtual boutique. The merchant owns its inventory, prices, payment, order acceptance, delivery, returns and warranty.</p></section></div>`;
  $("#tp").onchange = e => location.hash = "trust/" + e.target.value;
}

// ---------- saved: wishlist, comparisons, recently viewed, history ----------
function savedPage() {
  const w = store.wishlist().map(prodById).filter(Boolean), r = store.recent().map(id => prodById(id)).filter(Boolean), c = store.comparisons();
  const hist = (JSON.parse(localStorage.getItem("dv-atelier-events") || "[]")).filter(e => e.session === sessionStorage.getItem("dv-atelier-session")).slice(-15).reverse();
  app.innerHTML = `<h1 class="h1">Your selections</h1><p class="lead">Saved in this browser only. No account needed.</p>
    <h2>Wishlist</h2>${w.length ? `<div class="grid">${w.map(card).join("")}</div>` : `<p class="note">Nothing saved yet.</p>`}
    <h2>Recently viewed</h2>${r.length ? `<div class="grid">${r.map(card).join("")}</div>` : `<p class="note">Nothing viewed yet.</p>`}
    <h2>Saved comparisons</h2>${c.length ? c.map((x, i) => `<p><button class="btn" data-c="${i}">Compare again: ${x.ids.map(k => esc(rowsFor(k).name)).join(" · ")}</button></p>`).join("") : `<p class="note">No comparisons yet.</p>`}
    <h2>This visit</h2><ul class="note2">${hist.map(e => `<li>${new Date(e.at).toLocaleTimeString()} · ${esc(e.type.replace(/_/g, " "))}${e.product ? " · " + esc(e.product) : ""}${e.zone ? " · " + esc(e.zone) : ""}</li>`).join("")}</ul>
    <h2>Recommended for you</h2><div class="grid">${recommend().map(card).join("")}</div>`;
  wireCards(app); app.querySelectorAll("[data-c]").forEach(b => b.onclick = () => openCompare(c[+b.dataset.c].ids));
}
function recommend() { const m = store.prefs(), seen = new Set([...store.recent(), ...store.wishlist()]), all = store.products(); const score = p => (m.origin === p.origin) * 2 + (m.shape === p.shape) * 2 + (m.type === p.type) * 2 + (m.budget && p.price <= m.budget) * 2 + all.filter(x => seen.has(x.id) && x.shape === p.shape).length - (seen.has(p.id) ? 3 : 0); return [...all].sort((a, b) => score(b) - score(a)).slice(0, 4); }

// ---------- checkout (demo mode) ----------
function checkoutPage() {
  const c = store.cart(), lines = c.map((x, i) => { const p = x.custom ? null : prodById(x.id); return { i, name: x.custom ? x.name : p.name, price: x.custom ? x.price : p.price, detail: x.custom ? `${METALS[x.metal].name}${x.size ? " · size " + x.size : ""}` : `${METALS[x.metal || p.metal].name}${x.size ? " · size " + x.size : ""}` }; });
  const total = lines.reduce((a, l) => a + l.price, 0);
  app.innerHTML = `<h1 class="h1">Checkout and merchant services</h1><p class="demo">DEMO MODE · no payment details are collected and nothing is bought</p>
  <div class="final"><section>${lines.length ? `<table class="cmp"><tbody>${lines.map(l => `<tr><th>${esc(l.name)}<br><small class="note">${esc(l.detail)}</small></th><td>${usd(l.price)}</td><td><button class="btn" data-rm="${l.i}">Remove</button></td></tr>`).join("")}<tr><th>Total (placeholder prices)</th><td><b>${usd(total)}</b></td><td></td></tr></tbody></table>` : `<p class="note">Your bag is empty. <a href="#engagement">Browse engagement rings</a>.</p>`}</section>
  <section class="sum"><h2>How buying works</h2><ol class="note2"><li>You choose your pieces here in the boutique.</li><li>In live mode you continue to the merchant's own secure checkout (for example Stripe or the jeweller's existing provider). Digital Valley never receives card details.</li><li>The merchant accepts the order, delivers it and handles returns and warranty.</li></ol>
    <form class="f2" id="co"><label>Email for the demo receipt<input type="email" name="email" required autocomplete="email"></label><button class="btn pri" ${lines.length ? "" : "disabled"}>Place demo order</button></form><div id="omsg"></div>
    <p class="note">${esc(SAMPLE_TERMS.payment)}</p></section></div>`;
  if (lines.length) track("checkout_start", { items: lines.length });
  app.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { const cc = store.cart(); cc.splice(+b.dataset.rm, 1); store.setCart(cc); checkoutPage(); });
  const f = $("#co"); f.onsubmit = e => { e.preventDefault(); const id = "DEMO-" + Date.now().toString(36).toUpperCase(); store.addOrder({ id, at: new Date().toISOString(), lines, total, email: new FormData(f).get("email"), demo: true }); track("demo_purchase", { order: id }); store.setCart([]); app.querySelector("section").innerHTML = ""; $("#omsg").innerHTML = `<p class="ok">Demo order ${id} recorded for the merchant dashboard. This was a demonstration: no payment was taken, nothing will be delivered and no email is sent.</p>`; };
}

// ---------- welcome zone ----------
function welcomePage() {
  app.innerHTML = `<section class="hero"><p class="k">Fifth Avenue · New York</p><h1>${esc(MERCHANT.name)}</h1><p>Step through the boutique: explore engagement rings, natural and laboratory-grown diamonds, design your own piece, see how a diamond handles light, try a ring on, and talk to the Diamond Concierge.</p>
    <div class="row" style="justify-content:center"><a class="btn pri" href="#engagement">Engagement rings</a><a class="btn" href="#studio/1">Design your own</a><a class="btn green" href="#lounge">Meet the concierge</a></div></section>
    <div class="zgrid">${ZONES.map(([k, l, t]) => `<a class="zone" href="#${k === "welcome" ? "engagement" : k === "studio" ? "studio/1" : k}"><i>${l}</i><b>${t}</b></a>`).join("")}<a class="zone" href="#tryon"><i>★</i><b>Virtual try-on</b></a><a class="zone" href="#trust"><i>✓</i><b>Trust centre</b></a></div>
    <h2>Featured</h2><div class="grid">${store.products().slice(0, 4).map(card).join("")}</div>
    <p class="note">${esc(MERCHANT.name)} is an invented merchant used to demonstrate how a Digital Valley jeweller works. Products are samples with placeholder prices and no laboratory reports.</p>`;
  wireCards(app);
}

const PAGES = {
  welcome: welcomePage,
  engagement: () => collectionPage("Engagement rings", p => p.collection === "engagement", "Solitaires, halos and pavé bands from the sample collection."),
  natural: () => { app.innerHTML = `<h1 class="h1">Natural diamonds</h1>`; const rr = () => { app.innerHTML = `<h1 class="h1">Natural diamonds</h1>` + stonesPage("natural"); wireStones(app, rr); }; rr(); },
  lab: () => { const rr = () => { app.innerHTML = `<h1 class="h1">Laboratory-grown diamonds</h1>` + stonesPage("lab"); wireStones(app, rr); }; rr(); },
  watches: () => collectionPage("Watches", p => p.type === "watch", "Automatic watches, some set with diamonds. Turn the case, look at the dial up close, and compare."),
  necklaces: () => collectionPage("Necklaces and earrings", p => p.collection === "necklaces" || p.collection === "earrings", "Pendants and studs, including a natural fancy yellow."),
  studio: a => studioPage(a[0]),
  light: lightPage,
  tryon: a => tryonPage(a[0]),
  lounge: a => loungePage(a[0]),
  trust: a => trustPage(a[0]),
  saved: savedPage,
  checkout: checkoutPage,
  product: a => productPage(a[0]),
};
renderCmpBar();
route();
window.__atelier = { route, STONES, store };
