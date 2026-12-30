import { suit, face } from './emma-look.js';
import * as T from './three/three.module.js';
import { GLTFLoader } from './explore/three.min.js';

// Share the exhibition's existing rig and authored animation clips.
export async function walkEmma({ shop, wing, office, atrium, camera, shadow, open, pose, tour }) {
  const loader = new GLTFLoader();
  const [actor, ...moves] = await Promise.all(
    ['female_adult_07', 'f_idle', 'f_walk', 'f_wave'].map((name) => loader.loadAsync('/avatars/' + name + '.glb')),
  );
  const maps = await Promise.all(
    [suit, face].map(async (url) => {
      const map = await new T.TextureLoader().loadAsync(url);
      map.flipY = false;
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      return map;
    }),
  );
  const body = actor.scene,
    root = new T.Group(),
    bones = new Set();
  body.traverse((o) => {
    bones.add(o.name);
    if (o.isMesh) {
      o.frustumCulled = false;
      const index = ['f007_body', 'f007_head'].indexOf(o.material.name);
      if (index >= 0) {
        o.material.map = maps[index];
        o.material.normalMap = null;
        o.material.color.set(0xffffff);
      }
      o.material.roughness = 0.78;
      o.material.metalness = 0;
      if (o.material.transparent) {
        o.material.transparent = false;
        o.material.alphaTest = 0.38;
      }
    }
  });
  const h = new T.Box3().setFromObject(body).getSize(new T.Vector3()).y;
  body.scale.multiplyScalar(1.75 / h);
  body.traverse((o) => {
    if (o.isMesh && o.material.map && o.material.emissive) {
      o.material.emissiveMap = o.material.map;
      o.material.emissive.set(0xffffff);
      o.material.emissiveIntensity = 0.12;
    }
  });
  root.add(body);
  const fitDress = dress(body, root);
  root.userData.activate = open;
  shadow(root, 0, 0.012, 0, 1.35, 0.72);
  const mixer = new T.AnimationMixer(body);
  const actions = moves.map((src) => {
    const clip = src.animations[0].clone();
    clip.tracks = clip.tracks.filter((t) => {
      const [name, key] = t.name.split('.');
      if (!bones.has(name) || /mouth|jaw|lip/i.test(name) || key === 'scale') return false;
      if (key !== 'position') return true;
      if (name !== 'Bip01') return false;
      for (let j = 3; j < t.values.length; j += 3) {
        t.values[j] = t.values[0];
        t.values[j + 2] = t.values[2];
      }
      return true;
    });
    return mixer.clipAction(clip);
  });
  const panel = document.getElementById('concierge');
  const button = document.createElement('button');
  button.id = 'walkEmma';
  document.getElementById('emma').after(button);
  let room,
    path = [],
    active = -1,
    wave = 0,
    walking = false,
    stepTime = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function play(n) {
    if (n === active) return;
    if (active >= 0) actions[active].fadeOut(0.22);
    actions[n].reset().fadeIn(0.22).play();
    active = n;
  }
  function stop() {
    path = [];
    walking = false;
    button.textContent = 'Walk with Emma';
  }
  function place(next, x, z) {
    stop();
    wave = 0;
    if (![shop, office, wing, atrium].includes(next)) {
      root.visible = false;
      button.hidden = true;
      room = null;
      return;
    }
    room = next;
    room.add(root);
    root.visible = true;
    button.hidden = false;
    const a = room === atrium,
      w = room === wing;
    const goal = a
      ? [1.65, 5.7]
      : w
        ? [1, z - 3.3]
        : [x + (camera.aspect < 0.9 ? 0.36 : 1), room === office ? 2.64 : 2.24];
    root.position.set(goal[0], 0, goal[1]);
    root.rotation.y = 0;
    if (!reduced.matches) {
      root.position.x -= camera.aspect < 0.9 ? 1.5 : 3.15;
      root.rotation.y = Math.PI / 2;
      path = [goal];
    }
  }
  function start() {
    if (!room) return;
    if (walking) {
      stop();
      return;
    }
    const p = root.position;
    if (room === atrium) {
      const angle = Math.atan2(p.x, p.z);
      path = Array.from({ length: 18 }, (_, k) => [
        5.8 * Math.sin(angle + (k + 1) * 0.095),
        5.8 * Math.cos(angle + (k + 1) * 0.095),
      ]);
    } else if (room === wing) path = [[0.55, p.z > -110 ? p.z - 20 : p.z + 20]];
    else if (room === office) path = [[p.x > 0 ? -2 : 2, 2.55]];
    else {
      const full = document.getElementById('brand').textContent.indexOf('PA-') < 0;
      path = [[p.x > 3 ? 0 : p.x < -3 ? 0 : p.x >= 0 ? (full ? -13 : -3.4) : full ? 13 : 3.4, 1.6]];
    }
    walking = true;
    wave = 0;
    button.textContent = 'Stop walk';
  }
  button.onclick = start;
  function tick(dt, blocked) {
    if (!room) return false;
    root.visible = !blocked;
    button.hidden = blocked;
    if (blocked || document.hidden) return false;
    if (panel.open) {
      if (path.length) stop();
      wave = 0;
      root.rotation.y = 0;
    }
    const p = root.position;
    const dest = path[0];
    let speed = 0,
      angle = panel.open ? 0 : Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
    if (dest) {
      const dx = dest[0] - p.x,
        dz = dest[1] - p.z,
        d = Math.hypot(dx, dz);
      angle = Math.atan2(dx, dz);
      const delta = angle - root.rotation.y;
      if (Math.cos(delta) > 0.4) {
        speed = 1.48;
        const fraction = Math.min(1, (dt * speed) / Math.max(0.001, d));
        p.x += dx * fraction;
        p.z += dz * fraction;
        if (d < 0.11) {
          path.shift();
          if (!path.length) {
            walking = false;
            button.textContent = 'Walk with Emma';
            wave = actions[2].getClip().duration * 0.88;
          }
        }
      }
      if (walking) {
        if (room === atrium) {
          const theta = Math.atan2(p.x, p.z);
          pose(8.62 * Math.sin(theta), 8.62 * Math.cos(theta), theta, -0.27, true);
        } else pose(p.x, p.z + 3.05, 0, -0.27, true);
      }
    }
    root.rotation.y +=
      Math.atan2(Math.sin(angle - root.rotation.y), Math.cos(angle - root.rotation.y)) * Math.min(1, dt * 10);
    wave = Math.max(0, wave - dt);
    play(speed ? 1 : wave ? 2 : 0);
    stepTime += dt;
    if (stepTime < (path.length || wave ? 1 / 30 : 1 / 15)) return false;
    mixer.update(stepTime);
    fitDress();
    stepTime = 0;
    return true;
  }
  function closeUp() {
    const active = panel.open && root.visible && room;
    panel.classList.toggle('beside', !!active);
    if (!active) return;
    const narrow = innerWidth <= 720;
    const p = root.position;
    camera.position.set(p.x, 1.52, p.z + (narrow ? 1.04 : 1.32));
    camera.rotation.set(narrow ? -0.43 : -0.18, narrow ? 0 : -0.34, 0, 'YXZ');
  }
  return { place, tick, stop, start, closeUp };
}
// Loft the dress around both legs so the hem opens with each stride.
function dress(body, root) {
  const joints = ['Spine', 'L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf'].map((n) =>
    body.getObjectByName('Bip01_' + n),
  );
  const rings = [
    [0, 0.184],
    [0.05, 0.188],
    [0.27, 0.227],
    [0.42, 0.235],
    [0.65, 0.246],
    [0.92, 0.268],
    [0.96, 0.272],
    [0.985, 0.275],
    [1, 0.276],
  ];
  const geo = new T.BufferGeometry(),
    count = 80,
    points = new T.BufferAttribute(new Float32Array(rings.length * count * 3), 3),
    indices = [];
  geo.setAttribute('position', points);
  for (let r = 1; r < rings.length; r++) {
    geo.addGroup(indices.length, count * 6, r === 1 || r === 7 ? 1 : 0);
    for (let j = 0; j < count; j++) {
      const a = (r - 1) * count + j,
        b = (r - 1) * count + ((j + 1) % count);
      indices.push(a, b, a + count, b, b + count, a + count);
    }
  }
  geo.setIndex(indices);
  const skirt = new T.Mesh(geo, [
    new T.MeshStandardMaterial({ color: 0xeeeae5, roughness: 0.72, emissive: 0x505050 }),
    new T.MeshStandardMaterial({ color: 0xe1a64a, metalness: 0.28, roughness: 0.38 }),
  ]);
  skirt.frustumCulled = false;
  root.add(skirt);
  const positions = joints.map(() => new T.Vector3());
  return () => {
    const [waist, l, r, k, h] = joints.map((bone, i) => root.worldToLocal(bone.getWorldPosition(positions[i])));
    rings.forEach(([t, radius], row) => {
      const f = Math.max(0, (t - 0.25) * 1.46);
      const zLeft = l.z + (k.z - l.z) * f,
        zRight = r.z + (h.z - r.z) * f;
      const centerZ = T.MathUtils.lerp(waist.z, (zLeft + zRight) / 2, Math.min(1, t * 4));
      const depth = radius * 0.79 + Math.abs(zLeft - zRight) * 0.55;
      for (let i = 0; i < count; i++) {
        const a = (i * 2 * Math.PI) / count,
          pleat = 1 + 0.035 * t * Math.cos(16 * a);
        points.setXYZ(
          row * count + i,
          waist.x + radius * Math.cos(a) * pleat,
          waist.y + 0.09 - t * 0.715,
          centerZ + depth * Math.sin(a) * pleat,
        );
      }
    });
    points.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
