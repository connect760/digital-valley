// Realistic pedestrians: Microsoft Rocketbox avatars (MIT licence) with motion-capture walk and idle clips.
// A pool of animated people stays around the visitor: walking both ways on the pavements and stopping
// at shop windows. Beyond them the simple instanced crowd carries on.
import * as THREE from "../../vendor/three/three.module.min.js";
import * as SkeletonUtils from "../../vendor/three/SkeletonUtils.js";

const MODELS = [{ id: "business_male_02", g: "m" }, { id: "business_male_05", g: "m" }, { id: "business_female_01", g: "f" }, { id: "business_female_02", g: "f" }];
const CLIPS = { m: { walk: "m_walkfast", idle: "m_idle", run: "m_run", wave: "m_wave" }, f: { walk: "f_walkfast", idle: "f_idle", run: "f_run", wave: "f_wave" } };
const ON_CLAUDE = /(^|\.)claude(usercontent)?\.(ai|com|site)$/.test(location.hostname);
// On the public website the people models are the site's own /avatars/*.glb; inside Claude they come from m/*.txt.
const base = ON_CLAUDE ? new URL("../../assets/people/", import.meta.url).href : new URL("../../../avatars/", import.meta.url).href;

// The glTF loader is optional: when it is not shipped, the street uses its simple instanced pedestrians instead.
let loaderP = null; const getLoader = () => loaderP || (loaderP = import(new URL("../../vendor/three/" + ["GLTF", "Loader.js"].join(""), import.meta.url).href).then(m => new m.GLTFLoader()));
const cache = {};
// Where the host stores models elsewhere (e.g. as artifact assets), assets/people/urls.json maps names to URLs.
let urlMap = null;
const urls = () => urlMap || (urlMap = fetch(base + "urls.json").then(r => r.ok ? r.json() : {}).catch(() => ({})));
// Models are stored as base64 text (m/<name>.txt at the site root) so the page can be shared publicly.
const M = new URL("../../../m/", import.meta.url).href;
const b64 = t => { const s = atob(t.trim()), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
const load = n => cache[n] || (cache[n] = (ON_CLAUDE ? fetch(M + n + ".txt") : Promise.reject(0)).then(r => { if (!r.ok) throw new Error(n); return r.text(); }).then(t => getLoader().then(l => l.parseAsync(b64(t), "")))
  .catch(() => urls().then(m => getLoader().then(l => l.loadAsync(m[n] || base + n + ".glb")))));

function dress(root) {
  root.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) {
      if (/opacity|glasses|lash/i.test(m.name)) { m.transparent = false; m.alphaTest = .35; m.depthWrite = true; m.side = THREE.DoubleSide; }
      m.roughness = Math.max(m.roughness ?? .8, /head/i.test(m.name) ? .55 : .75); m.metalness = 0; m.envMapIntensity = .6;
    }
  });
}

export async function loadPeopleKit() {
  const models = await Promise.all(MODELS.map(m => load(m.id).then(g => ({ ...m, gltf: g }))));
  const clips = {};
  for (const g of ["m", "f"]) { clips[g] = {}; for (const [k, f] of Object.entries(CLIPS[g])) { const c = (await load(f)).animations[0]; c.tracks = c.tracks.filter(t => !/Nub\./.test(t.name)); clips[g][k] = c; } }
  // normalise height to ~1.72 m
  for (const m of models) { const b = new THREE.Box3().setFromObject(m.gltf.scene); m.scale = 1.72 / Math.max(.5, b.max.y - b.min.y); dress(m.gltf.scene); }
  return { models, clips };
}

export function makePerson(kit, idx) {
  const m = kit.models[idx % kit.models.length];
  const obj = SkeletonUtils.clone(m.gltf.scene); obj.scale.setScalar(m.scale);
  const g = new THREE.Group(); g.add(obj);
  const mixer = new THREE.AnimationMixer(obj);
  const acts = {}; for (const [k, c] of Object.entries(kit.clips[m.g])) acts[k] = mixer.clipAction(c);
  let cur = null;
  const play = k => { if (cur === k || !acts[k]) return; const a = acts[k]; a.reset().fadeIn(.35).play(); if (cur) acts[cur].fadeOut(.35); cur = k; };
  return { group: g, mixer, acts, play, gender: m.g };
}

export function createCrowd(scene, kit, { count = 18, sidewalks, avoid }) {
  const people = [];
  const rnd = Math.random;
  for (let i = 0; i < count; i++) {
    const p = makePerson(kit, i);
    p.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(p.group);
    Object.assign(p, { x: 0, z: 0, dir: 1, speed: 1.35 + rnd() * .25, state: "walk", t: 0, phase: rnd() * 10 });
    p.acts.walk && (p.acts.walk.time = rnd() * 1.2);
    people.push(p);
  }
  function spawn(p, cx, cz, anywhere) {
    const side = rnd() < .5 ? -1 : 1, sw = sidewalks(side);
    p.x = side * (sw.min + rnd() * (sw.max - sw.min)); p.dir = rnd() < .5 ? -1 : 1;
    p.z = anywhere ? cz + (rnd() - .5) * 110 : cz + (rnd() < .5 ? -1 : 1) * (45 + rnd() * 15);
    p.state = "walk"; p.t = 0; p.play("walk"); p.acts.walk.timeScale = p.speed / 1.45;
    p.side = side;
  }
  people.forEach(p => spawn(p, 0, 0, true));
  return {
    people,
    reset(cx, cz) { people.forEach(p => spawn(p, cx, cz, true)); },
    update(dt, cx, cz, shopsNear) {
      for (const p of people) {
        if (Math.abs(p.z - cz) > 70) spawn(p, cx, cz, false);
        p.t += dt;
        if (p.state === "walk") {
          let nz = p.z + p.dir * p.speed * dt;
          if (avoid && avoid(p.x, nz)) { p.dir *= -1; nz = p.z; }
          p.z = nz;
          // now and then stop to look in a shop window
          if (p.t > 6 && rnd() < dt * .08) { const s = shopsNear(p.x, p.z); if (s) { p.state = "look"; p.t = 0; p.x = s.x - s.sx * 1.1; p.play("idle"); p.look = s; } }
          p.group.rotation.y = p.dir > 0 ? 0 : Math.PI;
        } else if (p.state === "look") {
          p.group.rotation.y = p.look.sx > 0 ? Math.PI / 2 : -Math.PI / 2;
          if (p.t > 5 + rnd() * 4) { p.state = "walk"; p.t = 0; p.play("walk"); }
        }
        p.group.position.set(p.x, .15, p.z);
        const d = Math.hypot(p.x - cx, p.z - cz);
        p.group.visible = d < 75;
        if (p.group.visible) p.mixer.update(dt);
      }
    },
  };
}
