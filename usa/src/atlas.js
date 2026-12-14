// Digital Valley USA — interactive 3D atlas (Phase 2, first milestone).
// Three.js globe with Census Bureau state boundaries, state picking, camera fly-to and ACAI-X story markers.
// No map tiles, satellite imagery or API keys: everything is drawn from public-domain vector data in /data.
import * as THREE from "../vendor/three/three.module.min.js";
import { OrbitControls } from "../vendor/three/OrbitControls.js";
import { lonLatToVec3, vec3ToLonLat, stateAt, labelPoint, framingBBox, framingDistance, areaKm2, regionOf, kindOf, STATE_CODES, bboxOf } from "./geo.js";
import { escapeHtml, formatArea } from "./ui.js";

const R = 1;
const HOME = { lon: -98.5, lat: 38.5, dist: 2.85 };
const REGION_COLOURS = { Northeast: "#3d7c8f", Midwest: "#6f8f52", South: "#a27a47", West: "#7d5f8f", "U.S. territory": "#4f8a86" };
const CAT_COLOURS = { Aviation: "#7fd3ff", Heritage: "#e7c47e", Nature: "#7fe0a4", Architecture: "#ff9d7f", Science: "#b79cff", Arts: "#ff8fc0" };
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const lowPower = (navigator.deviceMemory && navigator.deviceMemory <= 4) || Math.min(screen.width, screen.height) < 700;

const hashHue = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };
const v3 = (lon, lat, r = R) => new THREE.Vector3(...lonLatToVec3(lon, lat, r));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// Equirectangular drawing of GeoJSON rings onto a canvas, handling rings that cross the antimeridian.
function tracePolygon(g, rings, W, H) {
  const X = lon => (lon + 180) / 360 * W, Y = lat => (90 - lat) / 180 * H;
  const shifts = new Set([0]);
  const unwrapped = rings.map(ring => { let prev = ring[0][0], off = 0; return ring.map(([lon, lat]) => { const d = lon - prev; if (d > 180) off -= 360; else if (d < -180) off += 360; prev = lon; const L = lon + off; if (L < -180) shifts.add(W); if (L > 180) shifts.add(-W); return [L, lat]; }); });
  g.beginPath();
  for (const s of shifts) for (const ring of unwrapped) ring.forEach(([lon, lat], i) => (i ? g.lineTo : g.moveTo).call(g, X(lon) + s, Y(lat)));
}
const polygonsOf = geom => geom.type === "Polygon" ? [geom.coordinates] : geom.type === "MultiPolygon" ? geom.coordinates : [];

export async function mountAtlas({ root, experiences, onSelectState = () => {}, onOpenStory = () => {}, onShowStories = null }) {
  const canvas = root.querySelector("canvas.atlas-canvas");
  const status = root.querySelector(".atlas-status");
  const setStatus = t => { if (status) { status.textContent = t; status.hidden = !t; } };
  setStatus("Loading the United States…");

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowPower, powerPreference: "high-performance" }); }
  catch (e) { root.classList.add("atlas-failed"); setStatus(""); throw new Error("WebGL is not available in this browser"); }
  renderer.setPixelRatio(Math.min(devicePixelRatio, lowPower ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;

  const base = new URL("../data/", import.meta.url);
  const [statesJson, landJson] = await Promise.all(["us-states.geo.json", "world-land.geo.json"].map(f => fetch(new URL(f, base)).then(r => { if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`); return r.json(); })));
  const features = statesJson.features.map(f => ({ ...f, code: STATE_CODES[f.name], bbox: bboxOf(f.geometry), region: regionOf(f.name), kind: kindOf(f.name), area: areaKm2(f.geometry), label: labelPoint(f.geometry) }));
  const byName = new Map(features.map(f => [f.name, f]));

  /* ---- scene, camera, controls ---- */
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#02060d");
  const camera = new THREE.PerspectiveCamera(40, 1, 0.005, 200);
  camera.position.copy(v3(HOME.lon, HOME.lat, HOME.dist));
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: true, dampingFactor: .08, enablePan: false, minDistance: 1.03, maxDistance: 5.5, zoomSpeed: .9, autoRotate: !reduceMotion, autoRotateSpeed: .25 });
  controls.listenToKeyEvents(canvas);

  /* ---- textures drawn from vector data ---- */
  const TW = lowPower ? 4096 : 8192, TH = TW / 2;
  const baseCanvas = document.createElement("canvas"); baseCanvas.width = TW; baseCanvas.height = TH;
  { const g = baseCanvas.getContext("2d");
    const sea = g.createLinearGradient(0, 0, 0, TH); sea.addColorStop(0, "#04121f"); sea.addColorStop(.5, "#0a2a45"); sea.addColorStop(1, "#04121f");
    g.fillStyle = sea; g.fillRect(0, 0, TW, TH);
    g.strokeStyle = "rgba(120,190,230,.10)"; g.lineWidth = TW / 4096;
    for (let lon = -180; lon <= 180; lon += 10) { const x = (lon + 180) / 360 * TW; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, TH); g.stroke(); }
    for (let lat = -80; lat <= 80; lat += 10) { const y = (90 - lat) / 180 * TH; g.beginPath(); g.moveTo(0, y); g.lineTo(TW, y); g.stroke(); }
    g.fillStyle = "#1a3a37"; g.strokeStyle = "rgba(160,220,210,.35)"; g.lineWidth = TW / 3000;
    for (const p of polygonsOf(landJson.geometry)) { tracePolygon(g, p, TW, TH); g.fill("evenodd"); g.stroke(); }
    for (const f of features) {
      const c = new THREE.Color(REGION_COLOURS[f.region] || "#5a7f7a"); const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h + (hashHue(f.name) - .5) * .05, hsl.s, hsl.l + (hashHue(f.name + "l") - .5) * .08);
      g.fillStyle = "#" + c.getHexString();
      for (const p of polygonsOf(f.geometry)) { tracePolygon(g, p, TW, TH); g.fill("evenodd"); }
    }
    g.strokeStyle = "rgba(255,238,205,.85)"; g.lineWidth = TW / 5200; g.lineJoin = "round";
    for (const f of features) for (const p of polygonsOf(f.geometry)) { tracePolygon(g, p, TW, TH); g.stroke(); }
  }
  const baseTex = new THREE.CanvasTexture(baseCanvas);
  baseTex.colorSpace = THREE.SRGBColorSpace; baseTex.anisotropy = renderer.capabilities.getMaxAnisotropy(); baseTex.generateMipmaps = true;

  const OW = 2048, OH = 1024, overlayCanvas = document.createElement("canvas"); overlayCanvas.width = OW; overlayCanvas.height = OH;
  const og = overlayCanvas.getContext("2d"), overlayTex = new THREE.CanvasTexture(overlayCanvas); overlayTex.colorSpace = THREE.SRGBColorSpace;

  /* ---- globe, atmosphere, stars, lights ---- */
  const globe = new THREE.Group(); scene.add(globe);
  const sphere = new THREE.SphereGeometry(R, 192, 128);
  const earth = new THREE.Mesh(sphere, new THREE.MeshStandardMaterial({ map: baseTex, roughness: .82, metalness: 0, emissiveMap: baseTex, emissive: new THREE.Color("#ffffff"), emissiveIntensity: .32 }));
  earth.rotation.y = -Math.PI / 2; globe.add(earth); // aligns Three's sphere UVs with lonLatToVec3 (longitude 0 faces +Z)
  const overlay = new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ map: overlayTex, transparent: true, depthWrite: false }));
  overlay.rotation.y = -Math.PI / 2; overlay.scale.setScalar(1.0008); globe.add(overlay);

  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.ShaderMaterial({
    transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }",
    fragmentShader: "varying vec3 vN; varying vec3 vV; void main(){ float f = pow(clamp(1.0 - abs(dot(vN, vV)), 0., 1.), 2.6); gl_FragColor = vec4(vec3(.35,.68,1.)*f*1.35, f); }"
  })); atmo.scale.setScalar(1.16); scene.add(atmo);
  const rim = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }",
    fragmentShader: "varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.), 4.); gl_FragColor = vec4(vec3(.45,.75,1.)*f, f*.85); }"
  })); rim.scale.setScalar(1.003); scene.add(rim);
  { const n = lowPower ? 1500 : 3500, pos = new Float32Array(n * 3), colArr = new Float32Array(n * 3), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const d = new THREE.Vector3().randomDirection().multiplyScalar(60 + Math.random() * 40); pos.set([d.x, d.y, d.z], i * 3); c.setHSL(.55 + Math.random() * .12, .35, .55 + Math.random() * .45); colArr.set([c.r, c.g, c.b], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); sg.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: .22, vertexColors: true, sizeAttenuation: true, transparent: true, opacity: .9 }))); }
  scene.add(new THREE.HemisphereLight("#bfd8ff", "#0b1a2a", .55));
  const sun = new THREE.DirectionalLight("#fff3df", 2.1); sun.position.set(2.2, 1.6, 1.4); camera.add(sun); scene.add(camera);

  /* ---- state borders as crisp 3D lines, and the selected-state outline ---- */
  const ringPoints = (ring, r) => { const out = []; for (let i = 0; i < ring.length - 1; i++) { const [a0, b0] = ring[i], [a1, b1] = ring[i + 1]; if (Math.abs(a1 - a0) > 180) continue; out.push(...lonLatToVec3(a0, b0, r), ...lonLatToVec3(a1, b1, r)); } return out; };
  { const pts = []; for (const f of features) for (const p of polygonsOf(f.geometry)) for (const ring of p) pts.push(...ringPoints(ring, R * 1.0012));
    const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    globe.add(new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ color: "#fff1d6", transparent: true, opacity: .5 }))); }
  const selLine = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: "#ffd27a", transparent: true, opacity: 1 }));
  selLine.renderOrder = 3; globe.add(selLine);

  /* ---- story markers ---- */
  const markers = [], pickables = [];
  const haloTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.25, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  for (const x of experiences.filter(e => Array.isArray(e.coords))) {
    const colour = new THREE.Color(CAT_COLOURS[x.category] || "#ffffff"), [lon, lat] = x.coords;
    const m = new THREE.Group(); m.position.copy(v3(lon, lat, R)); m.lookAt(v3(lon, lat, 2)); globe.add(m);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.0012, .0012, .03, 6), new THREE.MeshBasicMaterial({ color: colour })); stem.rotation.x = Math.PI / 2; stem.position.z = .015; m.add(stem);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.0055, 16, 12), new THREE.MeshBasicMaterial({ color: colour })); head.position.z = .032; m.add(head);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: colour, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(.04); halo.position.z = .032; m.add(halo);
    const pick = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); pick.position.z = .03; pick.userData.story = x; m.add(pick);
    markers.push({ group: m, halo, story: x, phase: Math.random() * 6 }); pickables.push(pick);
  }

  /* ---- HTML overlays: hover tooltip, selected label ---- */
  const tip = root.querySelector(".atlas-tip"), tag = root.querySelector(".atlas-tag");
  const panel = root.querySelector(".atlas-panel"), picker = root.querySelector(".atlas-picker");
  picker.innerHTML = `<option value="">Choose a state, district or territory…</option>` + features.map(f => `<option value="${escapeHtml(f.name)}">${escapeHtml(f.name)} (${f.code})</option>`).join("");

  /* ---- selection, hover and the panel ---- */
  let selected = null, hovered = null;
  function drawOverlay() {
    og.clearRect(0, 0, OW, OH);
    if (hovered && hovered !== selected) { og.fillStyle = "rgba(255,255,255,.16)"; for (const p of polygonsOf(hovered.geometry)) { tracePolygon(og, p, OW, OH); og.fill("evenodd"); } }
    if (selected) { og.fillStyle = "rgba(255,206,110,.38)"; for (const p of polygonsOf(selected.geometry)) { tracePolygon(og, p, OW, OH); og.fill("evenodd"); } }
    overlayTex.needsUpdate = true;
  }
  function setSelectedOutline(f) {
    selLine.geometry.dispose(); const pts = [];
    if (f) for (const p of polygonsOf(f.geometry)) for (const ring of p) pts.push(...ringPoints(ring, R * 1.0025));
    selLine.geometry = new THREE.BufferGeometry(); selLine.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  }
  const STREETS = { NY: { blurb: "Fifth Avenue from 49th Street to Central Park: walk the avenue, see the landmarks and view shop units to rent.", cta: "Walk Fifth Avenue in 3D" } };
  function streetHref() { const m = new URLSearchParams(location.search).get("embed"); return "street.html" + (m ? "?embed=" + encodeURIComponent(m) : ""); }
  function renderPanel() {
    const f = selected;
    if (!f) {
      panel.innerHTML = `<p class="atlas-kick">PLANET AMERICA · 3D ATLAS</p><h3>The United States</h3>
        <p>${features.filter(x => x.kind === "State").length} states, the District of Columbia and ${features.filter(x => x.kind === "Territory").length} territories, drawn from US Census Bureau boundaries.</p>
        <p class="atlas-hint">Drag to turn the globe · scroll or pinch to zoom · click a state to fly there · glowing pins are ACAI-X stories.</p>
        <div class="atlas-legend">${Object.entries(REGION_COLOURS).map(([k, c]) => `<span><i style="background:${c}"></i>${k}</span>`).join("")}</div>
        <div class="atlas-row"><a class="atlas-btn street" href="${streetHref()}">Walk Fifth Avenue, New York in 3D</a><button class="atlas-btn" data-act="tour">Start the grand tour</button></div>`;
    } else {
      const stories = experiences.filter(e => e.state === f.name);
      panel.innerHTML = `<p class="atlas-kick">${escapeHtml(f.kind.toUpperCase())} · ${escapeHtml(f.code)}${f.region && f.kind !== "Territory" ? " · " + escapeHtml(f.region.toUpperCase()) : ""}</p><h3>${escapeHtml(f.name)}</h3>
        <dl class="atlas-facts"><dt>Area (approx.)</dt><dd>${formatArea(f.area)}</dd><dt>Centre (approx.)</dt><dd>${f.label[1].toFixed(2)}°, ${f.label[0].toFixed(2)}°</dd></dl>
        ${STREETS[f.code] ? `<div class="atlas-street"><h4>Street level</h4><p>${escapeHtml(STREETS[f.code].blurb)}</p><a class="atlas-btn street" href="${streetHref()}">${escapeHtml(STREETS[f.code].cta)}</a></div>` : `<p class="atlas-empty">Street-level 3D for ${escapeHtml(f.name)} is planned; New York's Fifth Avenue is the first street open.</p>`}
        <h4>ACAI-X stories here</h4>
        ${stories.length ? `<ul class="atlas-stories">${stories.map(s => `<li><button data-story="${escapeHtml(s.id)}"><i style="background:${CAT_COLOURS[s.category] || "#fff"}"></i><span>${escapeHtml(s.title)}<small>${escapeHtml(s.category)} · ${escapeHtml(s.place)}</small></span></button></li>`).join("")}</ul>`
          : `<p class="atlas-empty">No stories have been published for ${escapeHtml(f.name)} yet. The foundation dataset holds ${experiences.length} seed stories.</p>`}
        <div class="atlas-row">${onShowStories && stories.length ? `<button class="atlas-btn" data-act="list">Show in story explorer</button>` : ""}<button class="atlas-btn ghost" data-act="home">Whole country</button></div>`;
    }
    panel.querySelectorAll("[data-story]").forEach(b => b.onclick = () => onOpenStory(b.dataset.story));
    const act = a => panel.querySelector(`[data-act="${a}"]`);
    if (act("home")) act("home").onclick = () => select(null);
    if (act("list")) act("list").onclick = () => onShowStories(f.name);
    if (act("tour")) act("tour").onclick = startTour;
    picker.value = f ? f.name : "";
  }
  function select(f, { silent = false, fly = true } = {}) {
    if (typeof f === "string") f = byName.get(f) || null;
    stopTour(f ? "keep" : undefined);
    selected = f; setSelectedOutline(f); drawOverlay(); renderPanel();
    controls.autoRotate = !f && !reduceMotion && !tour;
    if (fly) flyTo(f);
    if (!silent) onSelectState(f ? f.name : "");
  }
  picker.onchange = () => select(picker.value || null);

  /* ---- camera flights ---- */
  let flight = null;
  function flyTo(f) {
    let lon = HOME.lon, lat = HOME.lat, dist = HOME.dist;
    if (f) { const b = framingBBox(f.geometry); lon = (b[0] + b[2]) / 2; lat = (b[1] + b[3]) / 2; dist = framingDistance(b, camera.fov); }
    const toDir = v3(lon, lat).normalize();
    if (reduceMotion) { camera.position.copy(toDir.multiplyScalar(dist)); controls.update(); return; }
    flight = { t: 0, dur: 1.6, fromDir: camera.position.clone().normalize(), toDir, fromDist: camera.position.length(), toDist: dist };
  }
  function stepFlight(dt) {
    if (!flight) return;
    flight.t = Math.min(1, flight.t + dt / flight.dur); const k = ease(flight.t);
    const q = new THREE.Quaternion().setFromUnitVectors(flight.fromDir, flight.toDir), qk = new THREE.Quaternion().slerp(q, k);
    const lift = Math.sin(Math.PI * k) * Math.min(.9, flight.fromDir.angleTo(flight.toDir) * .7);
    camera.position.copy(flight.fromDir.clone().applyQuaternion(qk).multiplyScalar(THREE.MathUtils.lerp(flight.fromDist, flight.toDist, k) + lift));
    camera.lookAt(0, 0, 0);
    if (flight.t >= 1) flight = null;
  }

  /* ---- grand tour: visits every state that has a story ---- */
  let tour = null;
  function startTour() {
    const stops = [...new Set(experiences.map(e => e.state))].map(n => byName.get(n)).filter(Boolean);
    if (!stops.length) return;
    tour = { stops, i: 0, timer: null };
    const next = () => { if (!tour) return; const f = tour.stops[tour.i++ % tour.stops.length]; selected = f; setSelectedOutline(f); drawOverlay(); renderPanel(); flyTo(f); onSelectState(f.name);
      tour.timer = setTimeout(next, reduceMotion ? 6000 : 5200); };
    controls.autoRotate = false; root.classList.add("touring"); next();
  }
  function stopTour() { if (!tour) return; clearTimeout(tour.timer); tour = null; root.classList.remove("touring"); }

  /* ---- picking ---- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pickAt(clientX, clientY) {
    const r = canvas.getBoundingClientRect(); ndc.set((clientX - r.left) / r.width * 2 - 1, -(clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const mHit = ray.intersectObjects(pickables, false)[0], eHit = ray.intersectObject(earth, false)[0];
    if (mHit && (!eHit || mHit.distance <= eHit.distance + .02)) return { story: mHit.object.userData.story };
    if (!eHit) return null;
    const [lon, lat] = vec3ToLonLat(eHit.point.x, eHit.point.y, eHit.point.z);
    return { state: stateAt(features, lon, lat), lon, lat };
  }
  let down = null, lastMove = 0;
  canvas.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; flight = null; if (tour) stopTour(); controls.autoRotate = false; });
  canvas.addEventListener("pointerup", e => {
    if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), quick = performance.now() - down.t < 500; down = null;
    if (moved > 6 || !quick) return;
    const hit = pickAt(e.clientX, e.clientY); if (!hit) return;
    if (hit.story) onOpenStory(hit.story.id); else if (hit.state) select(hit.state);
  });
  canvas.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || down) return; const now = performance.now(); if (now - lastMove < 40) return; lastMove = now;
    const hit = pickAt(e.clientX, e.clientY), r = root.getBoundingClientRect();
    const label = hit?.story ? `${hit.story.title}` : hit?.state ? `${hit.state.name}` : "";
    tip.hidden = !label; if (label) { tip.textContent = label; tip.style.left = `${e.clientX - r.left + 14}px`; tip.style.top = `${e.clientY - r.top + 12}px`; }
    canvas.style.cursor = label ? "pointer" : "grab";
    const h = hit?.state || null; if (h !== hovered) { hovered = h; drawOverlay(); }
  });
  canvas.addEventListener("pointerleave", () => { tip.hidden = true; if (hovered) { hovered = null; drawOverlay(); } });
  canvas.addEventListener("keydown", e => { if (e.key === "Escape") select(null); });

  /* ---- size, visibility, loop ---- */
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize();
  let visible = true; const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }); io.observe(canvas);
  const clock = new THREE.Clock(), tmp = new THREE.Vector3(), camDir = new THREE.Vector3();
  let raf = 0, frames = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), .05);
    if (!visible || document.hidden) return;
    stepFlight(dt);
    if (!flight) controls.update();
    const dist = camera.position.length();
    controls.rotateSpeed = Math.max(.08, Math.min(.7, (dist - 1) * .45));
    const s = Math.max(.12, Math.min(1, (dist - 1) * .9)), t = clock.elapsedTime;
    for (const m of markers) { m.group.scale.setScalar(s); m.halo.material.opacity = .55 + Math.sin(t * 2.2 + m.phase) * .3; }
    if (selected && selected.label) {
      tmp.copy(v3(selected.label[0], selected.label[1], R * 1.01)); camDir.copy(camera.position).normalize();
      const facing = tmp.clone().normalize().dot(camDir) > .2; tmp.project(camera);
      tag.hidden = !facing || flight !== null; if (facing) { tag.textContent = selected.name; tag.style.left = `${(tmp.x + 1) / 2 * canvas.clientWidth}px`; tag.style.top = `${(1 - tmp.y) / 2 * canvas.clientHeight}px`; }
    } else tag.hidden = true;
    renderer.render(scene, camera);
    if (++frames === 2) { setStatus(""); root.classList.add("atlas-ready"); }
  }
  drawOverlay(); renderPanel(); frame();

  return {
    flyToState(name) { const f = name ? byName.get(name) || null : null; if (f !== selected) select(f, { silent: true }); },
    focusStory(id) { const x = experiences.find(e => e.id === id); if (!x) return; select(x.state, { silent: true, fly: false });
      const [lon, lat] = x.coords; const toDir = v3(lon, lat).normalize(); flight = reduceMotion ? null : { t: 0, dur: 1.6, fromDir: camera.position.clone().normalize(), toDir, fromDist: camera.position.length(), toDist: 1.35 };
      if (reduceMotion) { camera.position.copy(toDir.multiplyScalar(1.35)); controls.update(); } },
    select: name => select(name),
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); stopTour(); controls.dispose(); renderer.dispose(); },
    debug: { camera, features, pickAt, get selected() { return selected && selected.name; } }
  };
}
