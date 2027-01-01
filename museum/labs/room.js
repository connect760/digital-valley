import * as T from "three";
// One unit is one foot. The visitor's eye is 5.5 ft above the slab.
export function room(host, select) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(64, 1, 0.1, 170),
    r = new T.WebGLRenderer({ antialias: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  host.append(r.domElement);
  const canvas = r.domElement;
  scene.background = new T.Color(0x081627);
  const add = (geo, mat, x, y, z, parent = scene) => {
    const m = new T.Mesh(geo, mat);
    parent.add(m);
    m.position.set(x, y, z);
    return m;
  };
  const color = (c) =>
    new T.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.3 });
  const glow = (c) => new T.MeshBasicMaterial({ color: c });
  const blue = glow(0x78f8ff),
    gold = glow(0xffd294),
    slate = color(0x183749),
    stone = color(0x41546c),
    dark = color(0x0d2035);
  const box = (w, h, d, m, x, y, z, g) =>
    add(new T.BoxGeometry(w, h, d), m, x, y, z, g);
  box(100, 0.4, 50, slate, 0, -0.2, 0);
  box(100, 0.3, 50, dark, 0, 18, 0);
  for (let x = -50; x <= 50; x += 5) box(0.028, 0.02, 50, stone, x, 0, 0);
  for (let z = -25; z <= 25; z += 5) box(100, 0.02, 0.028, stone, 0, 0, z);
  for (let s of [-1, 1]) {
    box(1, 18, 50, dark, s * 50.5, 9, 0);
    box(100, 18, 1, dark, 0, 9, s * 25.5);
    for (let z of [9, 18, 24])
      box(100, 0.05, 0.08, z === 9 ? gold : blue, 0, 0.02, s * z);
    for (let y of [1, 14, 16])
      box(100, 0.12, 0.3, y === 14 ? gold : blue, 0, y, s * 24.8);
    for (let x = -50; x <= 50; x += 20) {
      box(1.5, 18, 1.4, stone, x, 9, s * 24);
      box(0.12, 18, 0.2, blue, x, 9, s * 23.2);
    }
  }
  for (let x = -50; x <= 50; x += 10) {
    box(0.55, 0.5, 50, stone, x, 17.5, 0);
    box(0.12, 0.15, 46, blue, x, 17.2, 0);
  }
  scene.add(new T.HemisphereLight(0xb6ddff, 0x6980bb, 2));
  const sun = new T.DirectionalLight(0xffeed2, 2.1);
  sun.position.set(15, 25, 12);
  scene.add(sun);
  const portraits = new T.TextureLoader().load("./fellows.png");
  const hologram = add(
    new T.PlaneGeometry(9.2, 9.2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        faces: { value: portraits },
        tile: { value: new T.Vector2() },
        clock: { value: 0 },
      },
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform sampler2D faces;uniform vec2 tile;uniform float clock;varying vec2 v;
void main(){float d=length(v-.5);if(d>.49)discard;
vec3 c=texture2D(faces,(tile+.02+.96*v)*.1).rgb;
float scan=.035*sin(v.y*580.)+.085*pow(.5+.5*cos(v.y*6.28-clock),22.);
float rim=smoothstep(.41,.49,d);
gl_FragColor=vec4(c*vec3(.95,1.04,1.1)+vec3(.17,.94,1.)*(rim+scan),.97);}`,
    }),
    0,
    6.8,
    0,
  );
  const orbit = new T.Group();
  scene.add(orbit);
  orbit.position.y = 6.8;
  for (let k = 0; k < 3; k++) {
    const band = add(
      new T.TorusGeometry(4.7 + k * 0.32, 0.036, 6, 128, Math.PI * 1.35),
      k === 1 ? gold : blue,
      0,
      0,
      0,
      orbit,
    );
    band.rotation.z = 2 * k;
  }
  for (let k = 0; k < 40; k++) {
    const theta = (k * 2 * Math.PI) / 40;
    add(
      new T.CylinderGeometry(0.008, 0.028, 3, 5),
      new T.MeshBasicMaterial({
        color: 0x63efff,
        transparent: true,
        opacity: 0.26,
      }),
      2.4 * Math.cos(theta),
      2.7,
      2.4 * Math.sin(theta),
    );
  }
  for (let y of [0.2, 0.65, 1.1])
    add(
      new T.CylinderGeometry(4 - y, 4.2 - y, 0.42, 64),
      y === 0.65 ? blue : dark,
      0,
      y,
      0,
    );
  for (let i = 0; i < 4; i++)
    add(
      new T.TorusGeometry(3.6 + i * 0.4, 0.035, 8, 96),
      i % 2 ? blue : gold,
      0,
      13 + i * 0.55,
      0,
    ).rotation.x = Math.PI / 2;
  const panels = [];
  for (let i = 0; i < 10; i++) {
    const g = new T.Group();
    scene.add(g);
    g.position.set(((i < 5 ? i : 9 - i) - 2) * 19.2, 0, i < 5 ? -23 : 23);
    g.rotation.y = i < 5 ? 0 : Math.PI;
    box(16, 11, 0.7, slate, 0, 7, 0, g);
    const screen = add(
      new T.PlaneGeometry(15.5, 9.8),
      glow(0xffffff),
      0,
      7,
      0.4,
      g,
    );
    screen.userData.id = i;
    panels.push(screen);
    box(15, 0.08, 0.2, gold, 0, 1.7, 0.6, g);
  }
  let yaw = 0,
    keys = {},
    lab,
    active = -1,
    dir = 0;
  function paint() {
    panels.forEach((p, i) => {
      const c = document.createElement("canvas");
      c.width = 960;
      c.height = 608;
      const a = c.getContext("2d"),
        bg = a.createLinearGradient(0, 0, 960, 600);
      bg.addColorStop(0, i === active ? "#175277" : "#102444");
      bg.addColorStop(1, "#061122");
      a.fillStyle = bg;
      a.fillRect(0, 0, 960, 608);
      a.fillStyle = "#f5d197";
      a.font = "bold 29px monospace";
      a.fillText(
        "STATION  " +
          String(i + 1).padStart(2, "0") +
          "    /    " +
          lab.role.toUpperCase(),
        42,
        62,
      );
      a.strokeStyle = "#78e5fb";
      a.lineWidth = 2;
      for (let j = 0; j < 22; j++) {
        a.beginPath();
        a.ellipse(
          480,
          244,
          190,
          24 + i * 7,
          (j * Math.PI) / 22,
          0,
          Math.PI * 2,
        );
        a.stroke();
      }
      for (const [t, y, col] of [
        [lab.rows[i][0], 476, "#ffffff"],
        ["2027   /   " + lab.rows[i][3], 551, "#95ecf1"],
      ]) {
        a.fillStyle = col;
        a.font = y === 476 ? "56px Georgia" : "34px sans-serif";
        a.fillText(t, 40, y, 878);
      }
      const map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      p.material.map?.dispose();
      p.material.map = map;
      p.material.needsUpdate = true;
    });
  }
  function visit(l, i) {
    if (l !== lab || i !== active) {
      lab = l;
      hologram.material.uniforms.tile.value.set(
        l.tile % 10,
        9 - Math.floor(l.tile / 10),
      );
      active = i;
      paint();
    }
    camera.position.set(panels[i].parent.position.x, 5.5, i < 5 ? -7 : 7);
    yaw = i < 5 ? 0 : Math.PI;
    keys = {};
    dir = 0;
  }
  let down;
  canvas.onpointerdown = (e) => {
    down = [e.clientX, e.clientY, yaw];
    canvas.setPointerCapture(e.pointerId);
    canvas.focus();
  };
  canvas.tabIndex = 0;
  canvas.style.touchAction = "none";
  canvas.onpointermove = (e) => {
    if (down) yaw = down[2] + (e.clientX - down[0]) * 0.008;
  };
  canvas.onpointerup = (e) => {
    if (!down) return;
    let click = Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5;
    down = null;
    if (!click) return;
    const rect = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      {
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: 1 - ((e.clientY - rect.top) / rect.height) * 2,
      },
      camera,
    );
    const hit = ray.intersectObjects(panels)[0];
    if (hit) select(hit.object.userData.id);
  };
  canvas.onpointercancel = () => (down = null);
  canvas.onkeydown = (e) => {
    if (/^(Arrow|Key[WASD])/.test(e.code)) {
      e.preventDefault();
      keys[e.code] = 1;
    }
  };
  canvas.onkeyup = (e) => (keys[e.code] = 0);
  canvas.onblur = () => (keys = {});
  for (let b of host.querySelectorAll("[data-dir]")) {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      dir = Number(b.dataset.dir);
    };
    b.onlostpointercapture = () => (dir = 0);
  }
  let prev = 0;
  r.setAnimationLoop((time) => {
    const dt = Math.min(0.05, (time - prev) / 1000);
    prev = time;
    if (!host.clientWidth) return;
    if (
      canvas.clientWidth !== host.clientWidth ||
      canvas.clientHeight !== host.clientHeight
    ) {
      r.setSize(host.clientWidth, host.clientHeight);
      camera.aspect = host.clientWidth / host.clientHeight;
      camera.updateProjectionMatrix();
    }
    yaw += dt * 1.8 * ((keys.ArrowLeft || 0) - (keys.ArrowRight || 0));
    camera.rotation.y = yaw;
    const f =
        dir +
        (keys.KeyW || keys.ArrowUp || 0) -
        (keys.KeyS || keys.ArrowDown || 0),
      side = (keys.KeyD || 0) - (keys.KeyA || 0);
    const x =
        camera.position.x +
        dt * 16 * (side * Math.cos(yaw) - f * Math.sin(yaw)),
      z =
        camera.position.z -
        dt * 16 * (f * Math.cos(yaw) + side * Math.sin(yaw));
    if (Math.hypot(x, z) > 4.6)
      camera.position.set(
        T.MathUtils.clamp(x, -48, 48),
        5.5,
        T.MathUtils.clamp(z, -21, 21),
      );
    hologram.quaternion.copy(camera.quaternion);
    orbit.quaternion.copy(camera.quaternion);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      orbit.rotateZ(time * 0.00028);
      hologram.material.uniforms.clock.value = time * 0.001;
    }
    r.render(scene, camera);
  });
  return {
    visit,
    overview() {
      camera.position.set(14, 5.5, 6.5);
      yaw = 1.14;
    },
  };
}
