import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildRealisticPeople, type RealisticPeopleHandles } from './realisticPeople3D';

/**
 * The Grand Gallery: an enclosed luxury arcade with four sample showrooms (watches, jewellery,
 * perfume and automobiles). Every brand here is invented for the demonstration. All geometry is
 * built in code or comes from openly licensed models already in the project, so it costs nothing
 * to serve beyond the car model and the people.
 *
 * Coordinates are local to the gallery group. The hall runs along +Z from the entrance (z = 0).
 */

const publicUrl = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

/** Where the gallery sits in the world: well away from the Square so the two never overlap. */
export const GALLERY_ORIGIN = new THREE.Vector3(0, 0, 760);

export type BoutiqueId = 'watches' | 'jewellery' | 'perfume' | 'cars';

export interface BoutiqueInfo {
  id: BoutiqueId;
  label: string;
  brand: string;
  craft: string;
  /** Camera position and look target, in world coordinates. */
  camera: [number, number, number];
  target: [number, number, number];
}

const W = (x: number, y: number, z: number): [number, number, number] => [
  GALLERY_ORIGIN.x + x,
  GALLERY_ORIGIN.y + y,
  GALLERY_ORIGIN.z + z,
];

export const GALLERY_ENTRANCE_VIEW = { camera: W(0, 2.3, 0.6), target: W(0, 2.0, 20) };

export const BOUTIQUES: BoutiqueInfo[] = [
  { id: 'watches', label: 'Watches', brand: 'CORVANE', craft: 'Horlogerie', camera: W(-4.2, 1.85, 13.8), target: W(-8.6, 1.25, 11.2) },
  { id: 'jewellery', label: 'Jewellery', brand: 'ORLIANE', craft: 'Joaillerie', camera: W(2.6, 1.9, 15.2), target: W(8.2, 1.15, 11.2) },
  { id: 'perfume', label: 'Perfume', brand: 'MAISON ÉLANDRE', craft: 'Parfums', camera: W(-2.4, 2.0, 30.4), target: W(-7.9, 1.1, 27.4) },
  { id: 'cars', label: 'Cars', brand: 'HALVORN', craft: 'Automobiles', camera: W(0.8, 2.7, 21.0), target: W(8.6, 0.8, 28.5) },
];

export interface GalleryHandles {
  group: THREE.Group;
  update: (delta: number, elapsed: number) => void;
  dispose: () => void;
}

/* ------------------------------------------------------------------ textures */

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Calacatta-style white marble with soft grey-gold veining. */
function makeMarbleTexture(size: number, seed: number, tint = [244, 240, 232]): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = `rgb(${tint[0]},${tint[1]},${tint[2]})`;
  ctx.fillRect(0, 0, size, size);
  const rnd = seededRandom(seed);
  // Soft clouding
  for (let i = 0; i < 60; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = size * (0.08 + rnd() * 0.25);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(205,198,186,${0.05 + rnd() * 0.06})`);
    g.addColorStop(1, 'rgba(205,198,186,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  // Veins: wandering polylines, a few bold and many fine
  const vein = (width: number, alpha: number, color: string) => {
    let x = rnd() * size;
    let y = -size * 0.1;
    let ang = Math.PI / 2 + (rnd() - 0.5) * 1.2;
    ctx.strokeStyle = color.replace('A', String(alpha));
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    const steps = 140;
    for (let i = 0; i < steps; i++) {
      ang += (rnd() - 0.5) * 0.35;
      x += Math.cos(ang) * (size / 90);
      y += Math.sin(ang) * (size / 90);
      ctx.lineTo(x, y);
      if (rnd() < 0.03) {
        ctx.stroke();
        ctx.lineWidth = Math.max(0.4, ctx.lineWidth * (0.6 + rnd() * 0.6));
        ctx.beginPath();
        ctx.moveTo(x, y);
      }
    }
    ctx.stroke();
  };
  for (let i = 0; i < 5; i++) vein(size / 300 + rnd() * size / 400, 0.3, 'rgba(120,112,100,A)');
  for (let i = 0; i < 4; i++) vein(size / 500, 0.5, 'rgba(176,146,92,A)');
  for (let i = 0; i < 26; i++) vein(size / 900, 0.28, 'rgba(140,132,122,A)');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Brand signage: engraved serif lettering on a transparent ground. */
function makeSignTexture(brand: string, craft: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#E9D3A2';
  ctx.font = '500 104px "Cormorant Garamond", "Playfair Display", Georgia, "Times New Roman", serif';
  const spaced = brand.split('').join('\u2009');
  ctx.fillText(spaced, 512, 108);
  ctx.font = 'italic 400 46px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#CDB384';
  ctx.fillText(craft, 512, 200);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A watch dial: sunburst ground, applied indices, small brand line. */
function makeDialTexture(ground: string, indices: string, seed: number): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
  g.addColorStop(0, ground);
  g.addColorStop(1, shade(ground, -0.35));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2);
  ctx.fill();
  // Sunburst brushing
  const rnd = seededRandom(seed);
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * Math.PI * 2;
    ctx.strokeStyle = `rgba(255,255,255,${0.02 + rnd() * 0.04})`;
    ctx.beginPath();
    ctx.moveTo(s / 2, s / 2);
    ctx.lineTo(s / 2 + Math.cos(a) * s * 0.48, s / 2 + Math.sin(a) * s * 0.48);
    ctx.stroke();
  }
  ctx.fillStyle = indices;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(s / 2 + Math.sin(a) * s * 0.38, s / 2 - Math.cos(a) * s * 0.38);
    ctx.rotate(a);
    const long = i % 3 === 0;
    ctx.fillRect(-(long ? 5 : 3), -(long ? 16 : 11), long ? 10 : 6, long ? 32 : 22);
    ctx.restore();
  }
  ctx.font = '600 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CORVANE', s / 2, s * 0.32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function shade(hex: string, amt: number): string {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, amt);
  return `#${c.getHexString()}`;
}

/* ------------------------------------------------------------------ builder */

export function buildLuxuryGallery(opts: { compact: boolean; isSoftwareGl: boolean }): GalleryHandles {
  const { compact, isSoftwareGl } = opts;
  const group = new THREE.Group();
  group.name = 'GrandGallery';
  group.position.copy(GALLERY_ORIGIN);
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };
  const turntables: THREE.Object3D[] = [];
  const watchHands: Array<{ hour: THREE.Object3D; minute: THREE.Object3D; second: THREE.Object3D }> = [];
  const richGlass = !compact && !isSoftwareGl;
  let disposed = false;
  let people: RealisticPeopleHandles | null = null;

  /* ---- materials ---- */
  const marbleFloorTex = track(makeMarbleTexture(compact ? 512 : 1024, 7));
  marbleFloorTex.repeat.set(6, 9);
  const floorMat = track(
    new THREE.MeshPhysicalMaterial({
      map: marbleFloorTex,
      roughness: 0.14,
      metalness: 0,
      clearcoat: 0.9,
      clearcoatRoughness: 0.06,
      envMapIntensity: 0.9,
    }),
  );
  const wallTex = track(makeMarbleTexture(512, 21, [234, 226, 211]));
  wallTex.repeat.set(2, 1);
  const wallMat = track(new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.45, envMapIntensity: 0.6 }));
  const darkStoneTex = track(makeMarbleTexture(512, 33, [38, 34, 31]));
  const darkStoneMat = track(
    new THREE.MeshPhysicalMaterial({ map: darkStoneTex, roughness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.08 }),
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc9a465, metalness: 1, roughness: 0.22, envMapIntensity: 1.2 }),
  );
  const brushedBrassMat = track(
    new THREE.MeshStandardMaterial({ color: 0xb89255, metalness: 1, roughness: 0.38, envMapIntensity: 1 }),
  );
  const velvetMat = (color: number) =>
    track(new THREE.MeshPhysicalMaterial({ color, roughness: 0.9, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(color).offsetHSL(0, 0, 0.25) }));
  const walnutMat = track(new THREE.MeshStandardMaterial({ color: 0x4a2f1f, roughness: 0.42, metalness: 0 }));
  const vitrineGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.02,
      metalness: 0,
      transparent: true,
      opacity: 0.12,
      envMapIntensity: 1.4,
      depthWrite: false,
    }),
  );
  const ceilingMat = track(new THREE.MeshStandardMaterial({ color: 0xf3ede2, roughness: 0.8 }));
  const coveLightMat = track(
    new THREE.MeshStandardMaterial({ color: 0xfff0d2, emissive: 0xffe2b0, emissiveIntensity: 1.6, roughness: 1 }),
  );

  /* ---- architecture: a 24 m wide, 42 m long arcade with 8.5 m ceiling and a glass vault ---- */
  const HALL_W = 24;
  const HALL_L = 42;
  const HALL_H = 8.5;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, HALL_L), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, HALL_L / 2 - 2);
  floor.receiveShadow = true;
  group.add(floor);

  // Inlaid brass border strips along the central gallery
  for (const sx of [-4.2, 4.2]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.004, HALL_L - 2), brassMat);
    strip.position.set(sx, 0.002, HALL_L / 2 - 2);
    group.add(strip);
  }
  // Compass-rose medallion at the centre
  const medallion = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.32, 96), brassMat);
  medallion.rotation.x = -Math.PI / 2;
  medallion.position.set(0, 0.003, 19);
  group.add(medallion);
  const medallionStone = new THREE.Mesh(new THREE.CircleGeometry(2.2, 96), darkStoneMat);
  medallionStone.rotation.x = -Math.PI / 2;
  medallionStone.position.set(0, 0.002, 19);
  group.add(medallionStone);

  // Side and end walls (inward facing)
  const sideWallGeo = new THREE.PlaneGeometry(HALL_L, HALL_H);
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(sideWallGeo, wallMat);
    wall.position.set(side * HALL_W / 2, HALL_H / 2, HALL_L / 2 - 2);
    wall.rotation.y = -side * Math.PI / 2;
    group.add(wall);
  }
  const endWall = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, HALL_H), wallMat);
  endWall.position.set(0, HALL_H / 2, HALL_L - 2);
  endWall.rotation.y = Math.PI;
  group.add(endWall);
  const entranceWallL = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W / 2 - 3, HALL_H), wallMat);
  entranceWallL.position.set(-(HALL_W / 4 + 1.5), HALL_H / 2, -2);
  const entranceWallR = entranceWallL.clone();
  entranceWallR.position.x *= -1;
  const lintel = new THREE.Mesh(new THREE.PlaneGeometry(6, HALL_H - 5.2), wallMat);
  lintel.position.set(0, 5.2 + (HALL_H - 5.2) / 2, -2);
  group.add(entranceWallL, entranceWallR, lintel);
  // Bronze entrance portal frame
  const portal = new THREE.Mesh(new THREE.TorusGeometry(3, 0.09, 12, 64, Math.PI), brassMat);
  portal.position.set(0, 2.2, -1.95);
  group.add(portal);

  // Ceiling with a central glass vault (skylight) and warm cove lighting
  for (const side of [-1, 1]) {
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W / 2 - 4, HALL_L), ceilingMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(side * (HALL_W / 4 + 2), HALL_H, HALL_L / 2 - 2);
    group.add(ceil);
    const cove = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, HALL_L - 1), coveLightMat);
    cove.position.set(side * 4.1, HALL_H - 0.08, HALL_L / 2 - 2);
    group.add(cove);
  }
  const vaultGeo = new THREE.CylinderGeometry(4, 4, HALL_L, 32, 1, true, -Math.PI / 2, Math.PI);
  const vault = new THREE.Mesh(
    vaultGeo,
    track(new THREE.MeshPhysicalMaterial({ color: 0xdfeaf2, roughness: 0.05, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })),
  );
  vault.rotation.z = Math.PI / 2;
  vault.rotation.y = Math.PI / 2;
  vault.position.set(0, HALL_H, HALL_L / 2 - 2);
  group.add(vault);
  // Brass vault ribs
  const ribGeo = new THREE.TorusGeometry(4, 0.05, 8, 48, Math.PI);
  for (let z = 0; z <= HALL_L - 2; z += 3) {
    const rib = new THREE.Mesh(ribGeo, brushedBrassMat);
    rib.position.set(0, HALL_H, z);
    group.add(rib);
  }

  // Colonnade: fluted columns between the boutiques
  const columnGeo = new THREE.CylinderGeometry(0.32, 0.36, HALL_H, 24);
  const baseGeo = new THREE.CylinderGeometry(0.48, 0.5, 0.3, 24);
  const capGeo = new THREE.CylinderGeometry(0.52, 0.34, 0.35, 24);
  for (const side of [-1, 1]) {
    for (const z of [2.5, 19.2, 35.8]) {
      const col = new THREE.Mesh(columnGeo, wallMat);
      col.position.set(side * 7.4, HALL_H / 2, z);
      const base = new THREE.Mesh(baseGeo, brassMat);
      base.position.set(side * 7.4, 0.15, z);
      const cap = new THREE.Mesh(capGeo, brassMat);
      cap.position.set(side * 7.4, HALL_H - 0.2, z);
      group.add(col, base, cap);
    }
  }

  // Central fountain: dark stone basin with a still water mirror and a brass sculpture
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.0, 0.5, 64), darkStoneMat);
  basin.position.set(0, 0.25, 19);
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(1.8, 64),
    track(new THREE.MeshPhysicalMaterial({ color: 0x1f3b44, roughness: 0.02, metalness: 0.1, clearcoat: 1, envMapIntensity: 1.6 })),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.48, 19);
  const sculpture = new THREE.Mesh(new THREE.TorusKnotGeometry(0.55, 0.07, 220, 16, 2, 3), brassMat);
  sculpture.position.set(0, 1.55, 19);
  turntables.push(sculpture);
  group.add(basin, water, sculpture);

  /* ---- boutiques ---- */
  const boutiqueBay = (side: -1 | 1, zCenter: number, brand: string, craft: string, accent: number) => {
    const bay = new THREE.Group();
    bay.position.set(side * 10.6, 0, zCenter);
    // Back wall in dark stone with a lit niche
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.2, 12), darkStoneMat);
    back.position.set(side * 1.1, 2.6, 0);
    bay.add(back);
    const niche = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 3.2),
      track(new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.18, roughness: 0.9 })),
    );
    niche.position.set(side * 0.94, 2.2, 0);
    niche.rotation.y = -side * Math.PI / 2;
    bay.add(niche);
    // Brand sign above
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 1.2),
      track(new THREE.MeshBasicMaterial({ map: track(makeSignTexture(brand, craft)), transparent: true, depthWrite: false })),
    );
    sign.position.set(side * 0.9, 4.45, 0);
    sign.rotation.y = -side * Math.PI / 2;
    bay.add(sign);
    // Brass frame around the bay
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 12.2), brassMat);
    frameTop.position.set(side * 0.95, 5.25, 0);
    bay.add(frameTop);
    group.add(bay);
    return bay;
  };

  const vitrine = (w: number, d: number, h: number, baseH: number) => {
    const v = new THREE.Group();
    const base = new THREE.Mesh(new RoundedBoxGeometry(w, baseH, d, 3, 0.03), walnutMat);
    base.position.y = baseH / 2;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.03, d + 0.02), brassMat);
    trim.position.y = baseH;
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), velvetMat(0x241a14));
    top.position.y = baseH + 0.02;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), vitrineGlassMat);
    glass.position.y = baseH + h / 2 + 0.03;
    glass.renderOrder = 2;
    v.add(base, trim, top, glass);
    return v;
  };

  /* Watches: CORVANE */
  const watchBay = boutiqueBay(-1, 11.2, 'CORVANE', 'Horlogerie', 0x2b3a48);
  const caseMats = [
    track(new THREE.MeshStandardMaterial({ color: 0xd8b26a, metalness: 1, roughness: 0.18 })), // yellow gold
    track(new THREE.MeshStandardMaterial({ color: 0xe2e5e8, metalness: 1, roughness: 0.16 })), // steel
    track(new THREE.MeshStandardMaterial({ color: 0xd99c84, metalness: 1, roughness: 0.2 })), // rose gold
  ];
  const strapMats = [
    track(new THREE.MeshStandardMaterial({ color: 0x2a1b12, roughness: 0.55 })),
    track(new THREE.MeshStandardMaterial({ color: 0x0f1f33, roughness: 0.5 })),
    track(new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.55 })),
  ];
  const dials = [
    ['#18324f', '#e8d6a8'],
    ['#f1ece2', '#3a3a3a'],
    ['#0f3d2e', '#e8d6a8'],
    ['#2a2a2e', '#d8d8d8'],
    ['#5a1e24', '#efd9a6'],
    ['#ece6da', '#9c7a3c'],
  ];
  const crystalMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transparent: true, opacity: 0.18, envMapIntensity: 2, depthWrite: false }),
  );
  const handMat = track(new THREE.MeshStandardMaterial({ color: 0xf2e4c0, metalness: 1, roughness: 0.2 }));
  const makeWatch = (i: number, scale = 1) => {
    const w = new THREE.Group();
    const caseMat = caseMats[i % caseMats.length];
    const r = 0.021;
    const caseBody = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.97, 0.011, 64), caseMat);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, 0.0018, 12, 64), caseMat);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.y = 0.0056;
    const [ground, ind] = dials[i % dials.length];
    const dial = new THREE.Mesh(
      new THREE.CircleGeometry(r * 0.9, 64),
      track(new THREE.MeshStandardMaterial({ map: track(makeDialTexture(ground, ind, i + 3)), roughness: 0.35, metalness: 0.3 })),
    );
    dial.rotation.x = -Math.PI / 2;
    dial.position.y = 0.0052;
    const crystal = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.93, 0.002, 48), crystalMat);
    crystal.position.y = 0.0068;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.004, 16), caseMat);
    crown.rotation.z = Math.PI / 2;
    crown.position.set(r + 0.002, 0, 0);
    const hands = new THREE.Group();
    hands.position.y = 0.0058;
    const hour = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.0005, 0.011), handMat);
    hour.geometry.translate(0, 0, -0.0045);
    const minute = new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.0005, 0.016), handMat);
    minute.geometry.translate(0, 0.0004, -0.0068);
    const second = new THREE.Mesh(
      new THREE.BoxGeometry(0.0005, 0.0004, 0.018),
      track(new THREE.MeshStandardMaterial({ color: 0xb8352a, roughness: 0.4 })),
    );
    second.geometry.translate(0, 0.0008, -0.007);
    hands.add(hour, minute, second);
    watchHands.push({ hour, minute, second });
    // Strap: two curved leather lengths
    const strapMat = strapMats[i % strapMats.length];
    for (const s of scale > 5 ? [] : [-1, 1]) {
      const strap = new THREE.Mesh(new RoundedBoxGeometry(0.019, 0.004, 0.06, 2, 0.0015), strapMat);
      strap.position.set(0, -0.006, s * 0.045);
      strap.rotation.x = s * 0.35;
      w.add(strap);
    }
    w.add(caseBody, bezel, dial, crystal, crown, hands);
    w.scale.setScalar(scale);
    w.traverse((o) => ((o as THREE.Mesh).castShadow = false));
    return w;
  };
  // Three vitrines, four watches each, tilted on small cushions toward the visitor
  [-3.4, 0, 3.4].forEach((vz, vi) => {
    const v = vitrine(1.6, 0.7, 0.32, 1.0);
    v.position.set(vi === 1 ? 3.6 : 2.9, 0, vz);
    v.rotation.y = Math.PI / 2;
    for (let k = 0; k < 4; k++) {
      const cushion = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.04, 0.12, 3, 0.018), velvetMat(0xe9dcc4));
      cushion.position.set(-0.55 + k * 0.37, 1.06, 0);
      v.add(cushion);
      const watch = makeWatch(vi * 4 + k, 1.6);
      watch.position.set(-0.55 + k * 0.37, 1.1, 0);
      watch.rotation.x = 0.55;
      v.add(watch);
    }
    watchBay.add(v);
  });
  // Hero piece: a large watch sculpture on a plinth, slowly turning
  const heroPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.6, 64), darkStoneMat);
  heroPlinth.position.set(1.4, 0.8, 0);
  const heroWatch = makeWatch(0, 16);
  heroWatch.rotation.x = Math.PI / 2;
  const heroHolder = new THREE.Group();
  heroHolder.position.set(1.4, 2.05, 0);
  heroWatch.position.set(0, 0, 0);
  heroHolder.add(heroWatch);
  turntables.push(heroHolder);
  watchBay.add(heroPlinth, heroHolder);

  /* Jewellery: ORLIANE */
  const jewelBay = boutiqueBay(1, 11.2, 'ORLIANE', 'Joaillerie', 0x3b2230);
  const gold = caseMats[0];
  const platinum = caseMats[1];
  const gemMat = (color: number) =>
    track(
      richGlass
        ? new THREE.MeshPhysicalMaterial({
            color,
            metalness: 0,
            roughness: 0,
            transmission: 1,
            thickness: 0.02,
            ior: 2.42,
            dispersion: 0.4,
            envMapIntensity: 2.4,
          })
        : new THREE.MeshPhysicalMaterial({ color, metalness: 0.2, roughness: 0.02, clearcoat: 1, envMapIntensity: 3, transparent: true, opacity: 0.85 }),
    );
  const diamond = gemMat(0xffffff);
  const emerald = gemMat(0x1f9a68);
  const sapphire = gemMat(0x2440a8);
  const ruby = gemMat(0xb0123a);
  const pearlMat = track(new THREE.MeshPhysicalMaterial({ color: 0xf6efe6, roughness: 0.25, sheen: 0.6, sheenColor: new THREE.Color(0xffe8f0), clearcoat: 1, iridescence: 0.4 }));
  const gemGeo = new THREE.OctahedronGeometry(1, 1);
  const makeRing = (band: THREE.Material, stone: THREE.Material, size = 1) => {
    const r = new THREE.Group();
    const bandMesh = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0016, 16, 64), band);
    const gem = new THREE.Mesh(gemGeo, stone);
    gem.scale.set(0.0042, 0.0034, 0.0042);
    gem.position.y = 0.0112;
    const prongs = new THREE.Mesh(new THREE.TorusGeometry(0.0034, 0.0005, 8, 24), band);
    prongs.rotation.x = Math.PI / 2;
    prongs.position.y = 0.0098;
    r.add(bandMesh, gem, prongs);
    r.scale.setScalar(size);
    return r;
  };
  // Busts with pearl and gem necklaces
  const bustMat = velvetMat(0x30364a);
  [-3.4, 3.4].forEach((bz, bi) => {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 1.05, 48), darkStoneMat);
    plinth.position.set(-2.4, 0.525, bz);
    const bust = new THREE.Group();
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.22, 32), bustMat);
    neck.position.y = 0.35;
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), bustMat);
    chest.scale.set(1.25, 1.1, 0.7);
    chest.position.y = 0.12;
    bust.add(neck, chest);
    bust.position.set(-2.4, 1.05, bz);
    bust.rotation.y = -Math.PI / 2;
    // Necklace: arc of pearls or gems around the neck
    const count = 46;
    const strand = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), bi === 0 ? pearlMat : gold, count);
    const m = new THREE.Matrix4();
    for (let k = 0; k < count; k++) {
      const a = -Math.PI * 0.82 + (k / (count - 1)) * Math.PI * 1.64;
      const x = Math.sin(a) * 0.105;
      const z = Math.cos(a) * 0.075;
      const y = 0.27 - (1 - Math.cos(a)) * 0.06 - (Math.abs(a) < 0.3 ? 0.012 : 0);
      const s = bi === 0 ? 0.0085 : 0.0042;
      m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s));
      strand.setMatrixAt(k, m);
    }
    bust.add(strand);
    if (bi === 1) {
      const pendant = new THREE.Mesh(gemGeo, emerald);
      pendant.scale.set(0.02, 0.028, 0.012);
      pendant.position.set(0, 0.17, 0.088);
      bust.add(pendant);
    }
    jewelBay.add(plinth, bust);
  });
  // Ring vitrine in the middle
  const ringCase = vitrine(1.4, 0.7, 0.3, 1.0);
  ringCase.position.set(-2.6, 0, 0);
  ringCase.rotation.y = -Math.PI / 2;
  const stones = [diamond, emerald, sapphire, ruby, diamond, sapphire];
  stones.forEach((st, k) => {
    const ring = makeRing(k % 2 ? platinum : gold, st, 3.4);
    ring.position.set(-0.55 + k * 0.22, 1.1, 0);
    ring.rotation.y = 0.3;
    ringCase.add(ring);
  });
  jewelBay.add(ringCase);
  // A large diamond on its own pedestal, turning under a spotlight
  const gemPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 1.15, 48), brassMat);
  gemPedestal.position.set(-4.7, 0.575, 0);
  const heroGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 1), diamond);
  heroGem.scale.set(1, 0.8, 1);
  heroGem.position.set(-4.7, 1.5, 0);
  turntables.push(heroGem);
  jewelBay.add(gemPedestal, heroGem);

  /* Perfume: MAISON ÉLANDRE */
  const perfumeBay = boutiqueBay(-1, 27.4, 'MAISON ÉLANDRE', 'Parfums', 0x4a3424);
  const bottleGlass = track(
    richGlass
      ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transmission: 1, thickness: 0.03, ior: 1.5, envMapIntensity: 1.6 })
      : new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.32, envMapIntensity: 2, depthWrite: false }),
  );
  const juiceColors = [0xd89a3a, 0xe7c9a1, 0x8a2f3c, 0xc4d2b8, 0xf2d27a, 0x5b3a8a];
  const makeBottle = (i: number, scale = 1) => {
    const b = new THREE.Group();
    const kind = i % 3;
    const glass =
      kind === 0
        ? new RoundedBoxGeometry(0.07, 0.09, 0.035, 4, 0.008)
        : kind === 1
          ? new THREE.CylinderGeometry(0.032, 0.036, 0.1, 48)
          : new THREE.SphereGeometry(0.045, 48, 32);
    const body = new THREE.Mesh(glass, bottleGlass);
    body.position.y = kind === 2 ? 0.045 : 0.05;
    const juice = new THREE.Mesh(
      kind === 0
        ? new RoundedBoxGeometry(0.058, 0.07, 0.025, 3, 0.006)
        : kind === 1
          ? new THREE.CylinderGeometry(0.026, 0.03, 0.075, 32)
          : new THREE.SphereGeometry(0.037, 32, 24),
      track(new THREE.MeshStandardMaterial({ color: juiceColors[i % juiceColors.length], roughness: 0.15, transparent: true, opacity: 0.85 })),
    );
    juice.position.y = body.position.y - 0.006;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 24), brassMat);
    neck.position.y = (kind === 2 ? 0.09 : 0.1) + 0.006;
    const cap =
      i % 2 === 0
        ? new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), kind === 1 ? brassMat : bottleGlass)
        : new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 32), brassMat);
    cap.position.y = neck.position.y + 0.02;
    b.add(juice, body, neck, cap);
    b.scale.setScalar(scale);
    return b;
  };
  // Tiered display: three stepped dark-stone tiers with bottles in a symmetric arrangement
  const tiers = new THREE.Group();
  tiers.position.set(2.6, 0, 0);
  for (let t = 0; t < 3; t++) {
    const tier = new THREE.Mesh(new RoundedBoxGeometry(1.0 - t * 0.25, 0.32, 3.4 - t * 0.9, 3, 0.02), t === 0 ? walnutMat : darkStoneMat);
    tier.position.set(t * 0.12, 0.16 + t * 0.32, 0);
    tiers.add(tier);
    const n = 7 - t * 2;
    for (let k = 0; k < n; k++) {
      const z = (k - (n - 1) / 2) * ((3.2 - t * 0.9) / n);
      const bottle = makeBottle(k + t * 3, 1.6 + t * 0.25);
      bottle.position.set(t * 0.12, 0.32 + t * 0.32, z);
      tiers.add(bottle);
    }
  }
  perfumeBay.add(tiers);
  // Mirrored wall shelves behind with more bottles
  for (const sy of [1.6, 2.3]) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.03, 8), brassMat);
    shelf.position.set(0.75, sy, 0);
    perfumeBay.add(shelf);
    for (let k = 0; k < 11; k++) {
      const bottle = makeBottle(k + (sy > 2 ? 5 : 0), 1.3);
      bottle.position.set(0.75, sy + 0.015, -3.6 + k * 0.72);
      perfumeBay.add(bottle);
    }
  }
  // Hero bottle
  const heroBottleHolder = new THREE.Group();
  heroBottleHolder.position.set(4.4, 1.15, 0);
  const heroBottle = makeBottle(0, 7);
  heroBottleHolder.add(heroBottle);
  const heroBottlePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 1.15, 64), darkStoneMat);
  heroBottlePlinth.position.set(4.6, 0.575, 0);
  turntables.push(heroBottleHolder);
  perfumeBay.add(heroBottlePlinth, heroBottleHolder);

  /* Cars: HALVORN — an open atelier at the end of the hall, cars on turning plinths */
  const carBay = new THREE.Group();
  carBay.position.set(8.8, 0, 28.5);
  group.add(carBay);
  const carSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.4, 1.35),
    track(new THREE.MeshBasicMaterial({ map: track(makeSignTexture('HALVORN', 'Automobiles')), transparent: true, depthWrite: false })),
  );
  carSign.position.set(2.9, 5.2, 0);
  carSign.rotation.y = -Math.PI / 2;
  carBay.add(carSign);
  const carBack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6, 13), darkStoneMat);
  carBack.position.set(3.1, 3, 0);
  carBay.add(carBack);
  const platforms: THREE.Group[] = [];
  for (const pz of [-3.2, 3.2]) {
    const plat = new THREE.Group();
    plat.position.set(0, 0, pz);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.1, 0.18, 96), darkStoneMat);
    disc.position.y = 0.09;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.08, 0.03, 8, 128), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.18;
    plat.add(disc, ring);
    carBay.add(plat);
    platforms.push(plat);
  }
  const carPaints = [
    { body: 0x10233f, accent: 0xb9c2cc }, // midnight blue
    { body: 0xe8e2d6, accent: 0x2b2a28 }, // pearl ivory
  ];
  const carLoader = new GLTFLoader();
  carLoader.setMeshoptDecoder(MeshoptDecoder);
  carLoader.load(
    publicUrl('/assets/3d/vehicles/CarConcept.glb'),
    (gltf) => {
      if (disposed) return;
      const raw = gltf.scene;
      raw.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(raw);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const scale = 4.78 / Math.max(size.x, size.z);
      platforms.forEach((plat, i) => {
        const car = raw.clone(true);
        car.scale.setScalar(scale);
        car.position.set(-center.x * scale, 0.18 - box.min.y * scale, -center.z * scale);
        car.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh || !mesh.material) return;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const next = mats.map((mm) => {
            const nm = (mm.name || '').toLowerCase();
            if (nm.includes('paint 1') || nm.includes('paint 2')) {
              const p = track(mm.clone() as THREE.MeshPhysicalMaterial);
              p.color.setHex(nm.includes('paint 1') ? carPaints[i].body : carPaints[i].accent);
              p.metalness = 0.75;
              p.roughness = 0.2;
              if ('clearcoat' in p) {
                p.clearcoat = 1;
                p.clearcoatRoughness = 0.04;
              }
              return p;
            }
            return mm;
          });
          mesh.material = Array.isArray(mesh.material) ? next : next[0];
        });
        const spinner = new THREE.Group();
        spinner.add(car);
        spinner.rotation.y = i === 0 ? 0.6 : -2.2;
        plat.add(spinner);
        turntables.push(spinner);
      });
    },
    undefined,
    () => {
      /* The showroom still opens without the cars if the model cannot load. */
    },
  );

  /* ---- lighting: warm gallery light with focused accents on each display ---- */
  const hemi = new THREE.HemisphereLight(0xfff4e2, 0x3a3128, 0.55);
  hemi.position.set(0, HALL_H, 19);
  group.add(hemi);
  const addSpot = (x: number, y: number, z: number, tx: number, ty: number, tz: number, intensity: number, angle = 0.45) => {
    const s = new THREE.SpotLight(0xfff1da, intensity, 16, angle, 0.55, 1.6);
    s.position.set(x, y, z);
    s.target.position.set(tx, ty, tz);
    group.add(s, s.target);
    return s;
  };
  const spotScale = compact ? 0 : 1;
  // One accent per boutique hero piece plus a wash over each display (4 on phones).
  addSpot(-6, 7.5, 11.2, -10.6 + 2.6, 1, 11.2, 60, 0.6);
  addSpot(6, 7.5, 11.2, 10.6 - 2.6, 1, 11.2, 60, 0.6);
  addSpot(-6, 7.5, 27.4, -10.6 + 2.6, 1, 27.4, 60, 0.6);
  addSpot(4.5, 8, 28.5, 8.8, 0.5, 28.5, 90, 0.7);
  if (spotScale) {
    addSpot(-5, 6.5, 13, -9.2, 2.05, 11.2, 30, 0.22);
    addSpot(3, 6.5, 11.2, 6, 1.42, 11.2, 30, 0.2);
    addSpot(-3, 6.5, 27.4, -6, 1.3, 27.4, 30, 0.25);
    addSpot(0, 7.5, 19, 0, 1.4, 19, 25, 0.35);
  }
  const fill = new THREE.PointLight(0xffe7c4, 22, 30, 1.6);
  fill.position.set(0, 6.5, 8);
  const fill2 = fill.clone();
  fill2.position.set(0, 6.5, 30);
  group.add(fill, fill2);

  /* ---- people browsing the boutiques ---- */
  people = buildRealisticPeople(
    [
      { person: 'business_female_02', x: -6.6, z: 10.2, yaw: -Math.PI / 2, mode: 'idle', phase: 0.2 },
      { person: 'emirati_male_kandura', x: 6.4, z: 8.4, yaw: Math.PI / 2, mode: 'idle', phase: 0.6 },
      { person: 'female_adult_07', x: -6.5, z: 28.6, yaw: -Math.PI / 2, mode: 'idle', phase: 0.4 },
      { person: 'business_male_02', x: 5.4, z: 24.6, yaw: Math.PI * 0.4, mode: 'idle', phase: 0.1 },
      ...(compact
        ? []
        : ([
            { person: 'emirati_female_abaya', x: 6.4, z: 10.0, yaw: Math.PI / 2, mode: 'idle', phase: 0.8 },
            { person: 'business_female_01', x: -1.2, z: 6, mode: 'walk', dir: 1, minZ: 1, maxZ: 36, phase: 0.3 },
            { person: 'male_adult_08', x: 1.3, z: 30, mode: 'walk', dir: -1, minZ: 1, maxZ: 36, phase: 0.7 },
            { person: 'female_adult_06', x: -1.4, z: 22, mode: 'walk', dir: -1, minZ: 1, maxZ: 36, phase: 0.5 },
          ] as const)),
    ],
    0,
  );
  group.add(people.group);

  let clockSeconds = 10 * 3600 + 10 * 60;
  const update = (delta: number, _elapsed: number) => {
    people?.update(delta);
    for (let i = 0; i < turntables.length; i++) turntables[i].rotation.y += delta * 0.22;
    clockSeconds += delta;
    const s = clockSeconds % 60;
    const m = (clockSeconds / 60) % 60;
    const h = (clockSeconds / 3600) % 12;
    for (const w of watchHands) {
      w.second.rotation.y = -(s / 60) * Math.PI * 2;
      w.minute.rotation.y = -(m / 60) * Math.PI * 2;
      w.hour.rotation.y = -(h / 12) * Math.PI * 2;
    }
  };

  const dispose = () => {
    disposed = true;
    people?.dispose();
    disposables.forEach((d) => d.dispose());
    group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && mesh.geometry) mesh.geometry.dispose();
    });
  };

  return { group, update, dispose };
}
