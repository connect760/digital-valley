import * as THREE from 'three';
import type { ParkTimeOfDay } from '../types';
import {
  animateHumanBikePose,
  animateHumanHandshake,
  animateHumanIdle,
  animateHumanWalk,
  buildHumanCharacter3D,
  createSharedHumanAssets,
  type HumanArchetype,
  type HumanRig,
} from './humanCharacters3D';

export interface TransitRigHandles {
  root: THREE.Group;
  walker: THREE.Group;
  carpet: THREE.Group;
  ebike: THREE.Group;
  walkerRig: HumanRig;
  carpetRiderRig: HumanRig;
  ebikeRiderRig: HumanRig;
  ebikeFrontWheel: THREE.Group;
  ebikeRearWheel: THREE.Group;
  carpetTassels: THREE.Mesh[];
  carpetAura: THREE.Mesh;
  setTimeOfDay: (mode: ParkTimeOfDay) => void;
  dispose: () => void;
}

function createCarpetCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0B1D42';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#D9B471';
    ctx.lineWidth = 26;
    ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

    ctx.strokeStyle = '#3EECE7';
    ctx.lineWidth = 6;
    ctx.strokeRect(52, 52, canvas.width - 104, canvas.height - 104);

    ctx.fillStyle = '#142A5B';
    ctx.fillRect(72, 72, canvas.width - 144, canvas.height - 144);

    ctx.strokeStyle = '#F0D6A0';
    ctx.lineWidth = 4;
    const corners = [
      [88, 88],
      [canvas.width - 88, 88],
      [88, canvas.height - 88],
      [canvas.width - 88, canvas.height - 88],
    ];
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, 32, 0, Math.PI * 2);
      ctx.stroke();
    }

    const mx = canvas.width / 2;
    const my = canvas.height / 2;
    ctx.fillStyle = '#0A1633';
    ctx.beginPath();
    ctx.moveTo(mx, my - 150);
    ctx.lineTo(mx + 115, my);
    ctx.lineTo(mx, my + 150);
    ctx.lineTo(mx - 115, my);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#D9B471';
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.fillStyle = '#3EECE7';
    ctx.beginPath();
    ctx.moveTo(mx, my - 72);
    ctx.lineTo(mx + 22, my - 22);
    ctx.lineTo(mx + 72, my);
    ctx.lineTo(mx + 22, my + 22);
    ctx.lineTo(mx, my + 72);
    ctx.lineTo(mx - 22, my + 22);
    ctx.lineTo(mx - 72, my);
    ctx.lineTo(mx - 22, my - 22);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#F0D6A0';
    ctx.beginPath();
    ctx.arc(mx, my, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSoftGroundAOTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.5);
    g.addColorStop(0, 'rgba(6, 12, 24, 0.52)');
    g.addColorStop(0.55, 'rgba(6, 12, 24, 0.24)');
    g.addColorStop(1, 'rgba(6, 12, 24, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildWheelGroup(
  radius: number,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  accentMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.075, 12, 28), tireMat);
  tire.castShadow = true;
  group.add(tire);

  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.72, 0.028, 10, 24), rimMat);
  group.add(innerRim);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 12), accentMat);
  hub.rotation.x = Math.PI / 2;
  group.add(hub);

  const spokeGeo = new THREE.BoxGeometry(0.028, radius * 1.44, 0.028);
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    spoke.rotation.z = (i * Math.PI) / 4;
    group.add(spoke);
  }
  return group;
}

export function buildTransitRigs(
  _maxAnisotropy = 4,
  _initialTimeOfDay: ParkTimeOfDay = 'day',
): TransitRigHandles {
  const root = new THREE.Group();
  const carpetTex = createCarpetCanvasTexture();
  const humanAssets = createSharedHumanAssets('hero');

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9b471, roughness: 0.28, metalness: 0.86 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x0e182d, roughness: 0.34, metalness: 0.72 });
  const fabricIvoryMat = new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.86, metalness: 0.04 });
  const aquaGlowMat = new THREE.MeshStandardMaterial({
    color: 0x3eece7,
    emissive: 0x2fd8d3,
    emissiveIntensity: 1.25,
    roughness: 0.22,
    metalness: 0.2,
  });
  const goldGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf5dba3,
    emissive: 0xd9a84e,
    emissiveIntensity: 0.85,
    roughness: 0.32,
    metalness: 0.6,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x12151c, roughness: 0.92, metalness: 0.04 });
  const carpetTopMat = new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.85, metalness: 0.08 });
  const carpetEdgeMat = new THREE.MeshStandardMaterial({ color: 0xc99c4a, roughness: 0.45, metalness: 0.62 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x5c3621, roughness: 0.62, metalness: 0.06 });

  // 1. Walker Rig — genuine articulated 3D woman executive facing -Z forward
  const walker = new THREE.Group();
  walker.visible = false;
  const walkerRig = buildHumanCharacter3D('creamSuit', humanAssets, 'hero');
  walkerRig.root.rotation.y = Math.PI; // local +Z face points along -Z travel direction
  walker.add(walkerRig.root);
  root.add(walker);

  // 2. Magic Carpet Rig — woven royal deck + gold trim + swaying tassels + genuine 3D executive passenger
  const carpet = new THREE.Group();
  carpet.visible = false;

  const deckGeo = new THREE.BoxGeometry(2.6, 0.12, 4.2);
  const deckMesh = new THREE.Mesh(deckGeo, [
    carpetEdgeMat,
    carpetEdgeMat,
    carpetTopMat,
    carpetEdgeMat,
    carpetEdgeMat,
    carpetEdgeMat,
  ]);
  deckMesh.position.y = 0.18;
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  carpet.add(deckMesh);

  const railGeo = new THREE.CylinderGeometry(0.05, 0.05, 4.25, 10);
  railGeo.rotateX(Math.PI / 2);
  const leftRail = new THREE.Mesh(railGeo, brassMat);
  leftRail.position.set(-1.32, 0.19, 0);
  carpet.add(leftRail);
  const rightRail = new THREE.Mesh(railGeo, brassMat);
  rightRail.position.set(1.32, 0.19, 0);
  carpet.add(rightRail);

  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.2, 0.48), fabricIvoryMat);
  cushion.position.set(0, 0.34, 0.72);
  carpet.add(cushion);

  const carpetTassels: THREE.Mesh[] = [];
  const tasselGeo = new THREE.ConeGeometry(0.11, 0.46, 8);
  const tasselPositions: [number, number][] = [
    [-1.3, -2.1],
    [1.3, -2.1],
    [-1.3, 2.1],
    [1.3, 2.1],
  ];
  for (const [tx, tz] of tasselPositions) {
    const tassel = new THREE.Mesh(tasselGeo, goldGlowMat);
    tassel.rotation.x = Math.PI;
    tassel.position.set(tx, -0.02, tz);
    carpet.add(tassel);
    carpetTassels.push(tassel);
  }

  const carpetAura = new THREE.Mesh(
    new THREE.RingGeometry(1.2, 1.65, 32),
    new THREE.MeshBasicMaterial({
      color: 0x3eece7,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
    }),
  );
  carpetAura.rotation.x = -Math.PI / 2;
  carpetAura.position.y = -0.26;
  carpet.add(carpetAura);

  const carpetRiderRig = buildHumanCharacter3D('camelCoat', humanAssets, 'hero');
  carpetRiderRig.root.position.set(0, 0.24, -0.08);
  carpetRiderRig.root.rotation.y = Math.PI;
  carpet.add(carpetRiderRig.root);
  root.add(carpet);

  // 3. E-Bike Rig — champagne-brass & obsidian futuristic cruiser with genuine 3D rider
  const ebike = new THREE.Group();
  ebike.visible = false;

  const wheelRadius = 0.44;
  const ebikeRearWheel = buildWheelGroup(wheelRadius, tireMat, brassMat, aquaGlowMat);
  ebikeRearWheel.rotation.y = Math.PI / 2;
  ebikeRearWheel.position.set(0, wheelRadius, 0.85);
  ebike.add(ebikeRearWheel);

  const ebikeFrontWheel = buildWheelGroup(wheelRadius, tireMat, brassMat, aquaGlowMat);
  ebikeFrontWheel.rotation.y = Math.PI / 2;
  ebikeFrontWheel.position.set(0, wheelRadius, -0.85);
  ebike.add(ebikeFrontWheel);

  const mainFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 1.48), darkMetalMat);
  mainFrame.position.set(0, 0.82, 0.02);
  mainFrame.rotation.x = 0.16;
  ebike.add(mainFrame);

  const batteryPod = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.72), brassMat);
  batteryPod.position.set(0, 0.7, -0.15);
  batteryPod.rotation.x = 0.35;
  ebike.add(batteryPod);

  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.94, 10), darkMetalMat);
  fork.position.set(0, 0.88, -0.76);
  fork.rotation.x = -0.22;
  ebike.add(fork);

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.78, 10), brassMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.32, -0.62);
  ebike.add(handlebar);

  const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.075, 0.07), aquaGlowMat);
  headlight.position.set(0, 1.24, -0.76);
  ebike.add(headlight);

  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.05), aquaGlowMat);
  tailLight.position.set(0, 0.94, 0.85);
  ebike.add(tailLight);

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.34), leatherMat);
  saddle.position.set(0, 1.02, 0.36);
  ebike.add(saddle);

  const ebikeRiderRig = buildHumanCharacter3D('charcoalSuit', humanAssets, 'hero');
  ebikeRiderRig.root.position.set(0, 0.28, 0.16);
  ebikeRiderRig.root.rotation.y = Math.PI;
  animateHumanBikePose(ebikeRiderRig, 0);
  ebike.add(ebikeRiderRig.root);
  root.add(ebike);

  const setTimeOfDay = (_mode: ParkTimeOfDay) => {
    // True 3D PBR materials respond directly to scene lighting & PMREM environment map
  };

  const dispose = () => {
    carpetTex.dispose();
    humanAssets.disposables.forEach((d) => d.dispose());
    const mats = [
      brassMat,
      darkMetalMat,
      fabricIvoryMat,
      aquaGlowMat,
      goldGlowMat,
      tireMat,
      carpetTopMat,
      carpetEdgeMat,
      leatherMat,
      carpetAura.material as THREE.Material,
    ];
    mats.forEach((m) => m.dispose());
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry.dispose();
      }
    });
  };

  return {
    root,
    walker,
    carpet,
    ebike,
    walkerRig,
    carpetRiderRig,
    ebikeRiderRig,
    ebikeFrontWheel,
    ebikeRearWheel,
    carpetTassels,
    carpetAura,
    setTimeOfDay,
    dispose,
  };
}

/* ---------------- Genuine 3D Articulated Promenade Crowd & Luxury Motorcade ---------------- */

export interface PromenadeLifeHandles {
  group: THREE.Group;
  update: (elapsed: number, delta: number, _camera?: THREE.Camera) => void;
  setTimeOfDay: (mode: ParkTimeOfDay) => void;
  dispose: () => void;
}

interface HumanActor {
  rig: HumanRig;
  x: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  phase: number;
  mode: 'walk' | 'idle' | 'handshake';
  minZ: number;
  maxZ: number;
}

interface CarActor {
  mesh: THREE.Group;
  x: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  minZ: number;
  maxZ: number;
  stationary?: boolean;
}

function buildLuxuryCar(
  kind: 'landaulet' | 'hypercar' | 'sportscar' | 'sedan',
  bodyMat: THREE.Material,
  roofMat: THREE.Material,
  glassMat: THREE.Material,
  chromeMat: THREE.Material,
  wheelMat: THREE.Material,
  headlightMat: THREE.Material,
  taillightMat: THREE.Material,
  shadowMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();

  const len = kind === 'landaulet' ? 5.8 : kind === 'sedan' ? 5.05 : 4.65;
  const wid = kind === 'hypercar' || kind === 'sportscar' ? 2.1 : 2.02;
  const wheelR = kind === 'landaulet' ? 0.39 : 0.35;
  const hl = len * 0.5;
  const bodyW = wid * 0.92;

  const profile = new THREE.Shape();
  if (kind === 'landaulet') {
    profile.moveTo(-hl, 0.28);
    profile.lineTo(-hl, 1.02);
    profile.lineTo(-hl + 0.14, 1.12);
    profile.lineTo(-hl + 1.85, 1.15);
    profile.quadraticCurveTo(-hl + 2.3, 1.64, -hl + 2.62, 1.68);
    profile.lineTo(hl - 1.08, 1.68);
    profile.quadraticCurveTo(hl - 0.62, 1.6, hl - 0.32, 1.12);
    profile.lineTo(hl - 0.08, 1.03);
    profile.lineTo(hl, 0.32);
    profile.closePath();
  } else if (kind === 'hypercar') {
    profile.moveTo(-hl, 0.19);
    profile.quadraticCurveTo(-hl + 0.18, 0.62, -hl + 1.12, 0.78);
    profile.quadraticCurveTo(-hl + 2.0, 1.24, -hl + 2.5, 1.22);
    profile.quadraticCurveTo(hl - 1.02, 1.14, hl - 0.2, 0.84);
    profile.lineTo(hl, 0.64);
    profile.lineTo(hl, 0.21);
    profile.closePath();
  } else if (kind === 'sportscar') {
    profile.moveTo(-hl, 0.21);
    profile.quadraticCurveTo(-hl + 0.24, 0.7, -hl + 1.3, 0.84);
    profile.quadraticCurveTo(-hl + 2.2, 1.32, -hl + 2.8, 1.3);
    profile.quadraticCurveTo(hl - 0.88, 1.16, hl - 0.14, 0.82);
    profile.lineTo(hl, 0.6);
    profile.lineTo(hl, 0.22);
    profile.closePath();
  } else {
    profile.moveTo(-hl, 0.24);
    profile.quadraticCurveTo(-hl + 0.14, 0.8, -hl + 0.92, 0.92);
    profile.lineTo(-hl + 1.68, 0.96);
    profile.quadraticCurveTo(-hl + 2.18, 1.44, -hl + 2.7, 1.48);
    profile.lineTo(hl - 1.12, 1.48);
    profile.quadraticCurveTo(hl - 0.6, 1.38, hl - 0.24, 0.94);
    profile.lineTo(hl, 0.8);
    profile.lineTo(hl, 0.26);
    profile.closePath();
  }

  const extrudeGeo = new THREE.ExtrudeGeometry(profile, {
    depth: bodyW,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.055,
    bevelSegments: 3,
    curveSegments: 12,
  });
  extrudeGeo.translate(0, 0, -bodyW * 0.5);
  extrudeGeo.rotateY(-Math.PI / 2);

  const chassis = new THREE.Mesh(extrudeGeo, bodyMat);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  const cabLen = kind === 'landaulet' ? 2.85 : kind === 'sedan' ? 2.28 : 1.72;
  const cabH = kind === 'landaulet' ? 0.5 : kind === 'sedan' ? 0.42 : 0.33;
  const cabZ = kind === 'landaulet' ? 0.48 : kind === 'sedan' ? 0.26 : 0.02;
  const cabY = kind === 'landaulet' ? 1.36 : kind === 'sedan' ? 1.2 : 0.99;
  const greenhouse = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.95, cabH, cabLen), glassMat);
  greenhouse.position.set(0, cabY, cabZ);
  greenhouse.castShadow = true;
  group.add(greenhouse);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.82, 0.085, cabLen * 0.92), roofMat);
  roofCap.position.set(0, cabY + cabH * 0.5 + 0.045, cabZ);
  roofCap.castShadow = true;
  group.add(roofCap);

  // Side mirrors for realistic automotive read at street-level orbit
  const mirrorGeo = new THREE.BoxGeometry(0.16, 0.08, 0.12);
  for (const side of [-1, 1]) {
    const mirror = new THREE.Mesh(mirrorGeo, bodyMat);
    mirror.position.set(side * (wid * 0.56), cabY - cabH * 0.28, cabZ - cabLen * 0.38);
    group.add(mirror);
  }

  if (kind === 'landaulet') {
    const grille = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.46, 0.65, 0.14), chromeMat);
    grille.position.set(0, 0.7, -hl - 0.07);
    group.add(grille);
    // Vertical chrome slats
    const slatGeo = new THREE.BoxGeometry(0.025, 0.6, 0.17);
    for (let s = -4; s <= 4; s++) {
      const slat = new THREE.Mesh(slatGeo, bodyMat);
      slat.position.set(s * 0.085, 0.7, -hl - 0.08);
      group.add(slat);
    }
    const mascot = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), chromeMat);
    mascot.position.set(0, 1.15, -hl - 0.06);
    group.add(mascot);
  } else {
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.86, 0.075, 0.16), chromeMat);
    splitter.position.set(0, 0.24, -hl - 0.04);
    group.add(splitter);
  }

  if (kind === 'hypercar') {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.94, 0.055, 0.34), chromeMat);
    wing.position.set(0, 1.15, hl - 0.14);
    group.add(wing);
    for (const sx of [-0.52, 0.52]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.16), chromeMat);
      strut.position.set(sx, 1.0, hl - 0.18);
      group.add(strut);
    }
  }

  const hlY = kind === 'landaulet' ? 0.85 : kind === 'sedan' ? 0.7 : 0.56;
  const hlBar = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.8, 0.075, 0.08), headlightMat);
  hlBar.position.set(0, hlY, -hl - 0.065);
  group.add(hlBar);

  const tlBar = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.84, 0.065, 0.08), taillightMat);
  tlBar.position.set(0, hlY + 0.055, hl + 0.065);
  group.add(tlBar);

  const tireGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.3, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(wheelR * 0.68, wheelR * 0.68, 0.32, 14);
  rimGeo.rotateZ(Math.PI / 2);
  const wx = wid * 0.48;
  const wz = len * 0.32;
  for (const [x, z] of [
    [-wx, -wz],
    [wx, -wz],
    [-wx, wz],
    [wx, wz],
  ]) {
    const tire = new THREE.Mesh(tireGeo, wheelMat);
    tire.position.set(x, wheelR, z);
    tire.castShadow = true;
    tire.receiveShadow = true;
    group.add(tire);
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    rim.position.set(x, wheelR, z);
    group.add(rim);
  }

  // Subtle ambient-occlusion contact pool directly beneath chassis
  const carShadowGeo = new THREE.PlaneGeometry(wid * 1.4, len * 1.18);
  carShadowGeo.rotateX(-Math.PI / 2);
  const carShadow = new THREE.Mesh(carShadowGeo, shadowMat);
  carShadow.position.y = 0.055;
  group.add(carShadow);

  return group;
}

export function buildPromenadeLife(
  _maxAnisotropy = 4,
  initialTimeOfDay: ParkTimeOfDay = 'day',
): PromenadeLifeHandles {
  const group = new THREE.Group();
  const materialsToDispose: THREE.Material[] = [];
  const texturesToDispose: THREE.Texture[] = [];
  const actors: HumanActor[] = [];

  const heroAssets = createSharedHumanAssets('hero');
  const crowdAssets = createSharedHumanAssets('crowd');

  const trackMat = <T extends THREE.Material>(m: T): T => {
    materialsToDispose.push(m);
    return m;
  };

  const shadowTex = createSoftGroundAOTexture();
  texturesToDispose.push(shadowTex);
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: initialTimeOfDay === 'night' ? 0.35 : 0.56,
    }),
  );

  const groundY = 0.04; // flush with top of travertine promenade & esplanade sidewalks

  const addHuman = (opts: {
    archetype: HumanArchetype;
    x: number;
    z: number;
    yaw: number;
    mode: 'walk' | 'idle' | 'handshake';
    detail?: 'hero' | 'crowd';
    dir?: 1 | -1;
    speed?: number;
    phase?: number;
    minZ?: number;
    maxZ?: number;
  }) => {
    const detail = opts.detail ?? 'hero';
    const rig = buildHumanCharacter3D(opts.archetype, detail === 'hero' ? heroAssets : crowdAssets, detail);
    rig.root.position.set(opts.x, groundY, opts.z);
    rig.root.rotation.y = opts.yaw;
    group.add(rig.root);

    const phase = opts.phase ?? 0;
    if (opts.mode === 'handshake') {
      animateHumanHandshake(rig, 0, phase);
    } else if (opts.mode === 'idle') {
      animateHumanIdle(rig, 0, phase);
    } else {
      animateHumanWalk(rig, phase);
    }

    actors.push({
      rig,
      x: opts.x,
      z: opts.z,
      dir: opts.dir ?? -1,
      speed: opts.speed ?? 0,
      phase,
      mode: opts.mode,
      minZ: opts.minZ ?? -84,
      maxZ: opts.maxZ ?? 92,
    });
  };

  /* ---------------- 1. Distant Background Boulevard Strollers (North of VIP Demo Court, z < 48) ---------------- */
  // The foreground VIP Arrival & Demonstration Boulevard (z = 48..88) is now populated exclusively by
  // real textured GLB characters (Michelle.glb + readyplayer.me.glb) & detailed CarConcept.glb vehicles!
  addHuman({ archetype: 'camelCoat', x: -8.9, z: 42.0, yaw: Math.PI * 0.25, mode: 'idle', detail: 'crowd', phase: 1.7 });
  addHuman({ archetype: 'valetNavy', x: -8.85, z: 32.0, yaw: -Math.PI * 0.5, mode: 'idle', detail: 'crowd', phase: 0.9 });

  /* ---------------- 3. 24 Strolling Articulated 3D Executives & Global Buyers ---------------- */
  const strollArchetypes: HumanArchetype[] = [
    'creamSuit',
    'emeraldJumpsuit',
    'navyBlazer',
    'camelCoat',
    'burgundyGown',
    'charcoalSuit',
  ];
  for (let i = 0; i < 16; i++) {
    const lane = i % 4;
    const x = lane === 0 ? -0.95 : lane === 1 ? 0.95 : lane === 2 ? -8.85 : 8.85;
    const z = -80 + ((i * 7.8) % 120); // strictly north of VIP demo court (z <= 44)
    const dir: 1 | -1 = i % 3 === 0 ? 1 : -1;
    const speed = 1.2 + (i % 4) * 0.2;
    const archetype = strollArchetypes[i % strollArchetypes.length];
    addHuman({
      archetype,
      x,
      z,
      yaw: dir === 1 ? 0 : Math.PI,
      mode: 'walk',
      detail: 'crowd',
      dir,
      speed,
      phase: i * 1.15,
      minZ: -84,
      maxZ: 44,
    });
  }

  /* ---------------- 4. Bespoke Ultra-Luxury Arrival Motorcade (100% Solid Granite Lanes) ---------------- */
  const makeCarPaint = (color: number, roughness = 0.2, metalness = 0.82) =>
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color,
        roughness,
        metalness,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.55,
      }),
    );

  const navyCoachMat = makeCarPaint(0x0b214d, 0.18, 0.84);
  const platinumRoofMat = makeCarPaint(0xd0d7e2, 0.2, 0.9);
  const frenchBlueMat = makeCarPaint(0x10409c, 0.16, 0.82);
  const rossoMat = makeCarPaint(0xb31820, 0.18, 0.78);
  const emeraldMat = makeCarPaint(0x0b6345, 0.18, 0.82);
  const champagneMat = makeCarPaint(0xcfae78, 0.22, 0.86);
  const carGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x061124,
      roughness: 0.06,
      metalness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 1.0,
      envMapIntensity: 1.85,
    }),
  );
  const chromeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xeef3fa,
      roughness: 0.1,
      metalness: 0.98,
      envMapIntensity: 1.6,
    }),
  );
  const wheelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.88, metalness: 0.12 }));
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff8e2, emissive: 0xffe8b0, emissiveIntensity: 1.6, roughness: 0.2 }),
  );
  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff3b3b, emissive: 0xe81e1e, emissiveIntensity: 1.45, roughness: 0.2 }),
  );

  // Zero cars in water canals! Parked hero cars sit on the widened central granite drop-off lanes (±3.05);
  // moving boulevard motorcades cruise smoothly along outer boulevard decks (±41.5) & north section.
  const carSpecs: {
    kind: 'landaulet' | 'hypercar' | 'sportscar' | 'sedan';
    body: THREE.Material;
    roof: THREE.Material;
    x: number;
    z: number;
    dir: 1 | -1;
    speed: number;
    minZ?: number;
    maxZ?: number;
    stationary?: boolean;
  }[] = [
    // Outer flanking boulevards only (the entire central promenade & VIP court uses real CarConcept.glb!)
    { kind: 'sedan', body: champagneMat, roof: champagneMat, x: -41.5, z: -64, dir: -1, speed: 11.5 },
    { kind: 'sedan', body: navyCoachMat, roof: platinumRoofMat, x: 41.5, z: 42, dir: 1, speed: 11.2 },
    { kind: 'hypercar', body: champagneMat, roof: champagneMat, x: -41.5, z: 66, dir: -1, speed: 13.8 },
    { kind: 'landaulet', body: navyCoachMat, roof: platinumRoofMat, x: 41.5, z: -80, dir: 1, speed: 10.8 },
  ];

  const cars: CarActor[] = carSpecs.map((spec) => {
    const mesh = buildLuxuryCar(
      spec.kind,
      spec.body,
      spec.roof,
      carGlassMat,
      chromeMat,
      wheelMat,
      headlightMat,
      taillightMat,
      shadowMat,
    );
    mesh.position.set(spec.x, groundY, spec.z);
    mesh.rotation.y = spec.dir === -1 ? 0 : Math.PI;
    group.add(mesh);
    return {
      mesh,
      x: spec.x,
      z: spec.z,
      dir: spec.dir,
      speed: spec.speed,
      minZ: spec.minZ ?? -86,
      maxZ: spec.maxZ ?? 92,
      stationary: spec.stationary,
    };
  });

  const update = (elapsed: number, delta: number, _camera?: THREE.Camera) => {
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      if (a.mode === 'walk') {
        a.z += a.dir * a.speed * delta;
        if (a.z < a.minZ) a.z = a.maxZ;
        if (a.z > a.maxZ) a.z = a.minZ;
        a.phase += a.speed * delta * 3.8;
        a.rig.root.position.set(a.x, groundY, a.z);
        animateHumanWalk(a.rig, a.phase, 1.0);
      } else if (a.mode === 'handshake') {
        animateHumanHandshake(a.rig, elapsed, a.phase);
      } else {
        animateHumanIdle(a.rig, elapsed, a.phase);
      }
    }

    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      if (c.stationary) continue;
      c.z += c.dir * c.speed * delta;
      if (c.z < c.minZ) c.z = c.maxZ;
      if (c.z > c.maxZ) c.z = c.minZ;
      c.mesh.position.set(c.x, groundY, c.z);
    }
  };

  const setTimeOfDay = (mode: ParkTimeOfDay) => {
    shadowMat.opacity = mode === 'night' ? 0.35 : mode === 'sunset' ? 0.48 : 0.56;
  };

  const dispose = () => {
    heroAssets.disposables.forEach((d) => d.dispose());
    crowdAssets.disposables.forEach((d) => d.dispose());
    texturesToDispose.forEach((t) => t.dispose());
    materialsToDispose.forEach((m) => m.dispose());
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry.dispose();
      }
    });
  };

  return { group, update, setTimeOfDay, dispose };
}
