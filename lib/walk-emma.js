import { suit, face } from './emma-look.js?v=rose3';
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
  styleEmma(body, maps);
  pinBadge(body);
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

// Author accessories in rest-pose metres before normalizing the avatar.
function styleEmma(body, maps) {
  body.updateMatrixWorld(true);
  // Shape both eyes and lids together. Keep the rig, joint weights and seams intact.
  body.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return;
    if (mesh.material.name === 'f007_head') {
      // Register the painted smile and brows to the rig's rest pose.
      const uv = mesh.geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i),
          v = uv.getY(i),
          dx = Math.abs(u - 0.5);
        const lip =
          (1 - T.MathUtils.smoothstep(dx, 0.07, 0.13)) *
          (1 - T.MathUtils.smoothstep(Math.abs(v - 0.414), 0.022, 0.065));
        const brow =
          (1 - T.MathUtils.smoothstep(dx, 0.03, 0.12)) *
          (1 - T.MathUtils.smoothstep(Math.abs(v - 0.247), 0.008, 0.041));
        uv.setY(i, v + lip * (0.013 + 0.16 * (v - 0.41)) + 0.009 * brow);
      }
    }
    const pos = mesh.geometry.attributes.position;
    const inverse = mesh.bindMatrix.clone().invert(),
      v = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix);
      const x = Math.abs(v.x);
      if (v.z < -0.145 && v.y > 1.47) {
        const tuck = T.MathUtils.smoothstep(-v.z, 0.145, 0.175);
        v.z += (-0.124 - v.z) * tuck;
        v.y += (1.59 - v.y) * tuck * 0.7;
      }
      if (v.z > 0.02 && v.y > 1.48) {
        const smile =
          (1 - T.MathUtils.smoothstep(x, 0.026, 0.056)) *
          (1 - T.MathUtils.smoothstep(Math.abs(v.y - 1.544), 0.013, 0.041));
        v.x *= 1 - 0.14 * smile;
        v.y -= (v.y - 1.544) * smile * 0.12;
        v.z -= 0.002 * smile;
      }
      if (v.z > 0.012 && v.y > 1.5) {
        const dx = x - 0.031,
          dy = v.y - 1.611;
        const eye = Math.exp(-((dx / 0.024) ** 2 + (dy / 0.017) ** 2));
        v.y += dy * eye * 0.23;
        v.x += Math.sign(v.x) * dx * eye * 0.06;
        v.y += 0.001 * Math.exp(-(((x - 0.023) / 0.012) ** 2 + ((v.y - 1.545) / 0.012) ** 2));
      } else if (x < 0.2 && v.y > 0.81 && v.y < 1.37) {
        const fit = Math.exp(-(((v.y - 1.103) / 0.107) ** 2)) * (1 - T.MathUtils.smoothstep(x, 0.145, 0.2));
        v.x *= 1 - 0.082 * fit;
        v.z *= 1 - 0.045 * fit;
      }
      v.applyMatrix4(inverse);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  });
  const bun = new T.Group();
  const hair = new T.MeshStandardMaterial({ map: maps[1], roughness: 0.58 });
  for (let i = 0; i < 9; i++) {
    const curl = new T.Mesh(new T.SphereGeometry(1, 24, 16), hair);
    const strands = curl.geometry.attributes.uv;
    for (let k = 0; k < strands.count; k++) {
      strands.setXY(k, 0.739 + 0.12 * strands.getY(k), 0.87 + 0.05 * strands.getX(k));
    }
    curl.scale.set(0.052, 0.035, 0.044);
    curl.position.set(0, 1.561, -0.148);
    curl.rotation.z = (i * Math.PI) / 9;
    bun.add(curl);
  }
  body.getObjectByName('Bip01_Head').attach(bun);
}

// Left breast pin, aligned to the blazer in the rest pose.
function pinBadge(body) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 400;
  const ctx = canvas.getContext('2d');
  const gold = ctx.createLinearGradient(0, 0, 240, 440);
  ['#bd7921', '#fff1a1', '#e6ac40', '#ffe693', '#b57821'].forEach((c, i) => gold.addColorStop(i / 4, c));
  ctx.fillStyle = gold;
  ctx.fillRect(0, 0, 1024, 400);
  ctx.strokeStyle = '#754411';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 996, 372);
  ctx.fillStyle = ctx.strokeStyle = '#231809';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(178, 200, 123, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(178, 200, 158, 48, -0.45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffda77';
  ctx.fillRect(68, 143, 220, 114);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#251905';
  ctx.font = 'bold 128px Georgia';
  ctx.fillText('DV', 178, 245);
  ctx.font = 'bold 172px Arial';
  ctx.fillText('EMMA', 660, 201);
  ctx.font = 'bold 82px Arial';
  ctx.fillText('DIGITAL VALLEY', 660, 314, 646);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const rim = new T.MeshStandardMaterial({ color: 0xe5a537, metalness: 0.55, roughness: 0.27 });
  const face = new T.MeshBasicMaterial({ map, toneMapped: false });
  const pin = new T.Mesh(new T.BoxGeometry(0.098, 0.038, 0.005), [rim, rim, rim, rim, face, rim]);
  pin.position.set(0.095, 1.306, 0.085);
  pin.rotation.set(-0.53, 0.43, 0, 'YXZ');
  body.getObjectByName('Bip01_Spine2').attach(pin);
}
