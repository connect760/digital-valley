import * as THREE from 'three';

export type HumanArchetype =
  | 'creamSuit'
  | 'camelCoat'
  | 'emeraldJumpsuit'
  | 'navyBlazer'
  | 'burgundyGown'
  | 'charcoalSuit'
  | 'valetNavy';

export interface HumanRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  baseHipY: number;
  archetype: HumanArchetype;
}

interface PaletteSpec {
  height: number;
  skin: number;
  hair: number;
  outfitMain: number;
  outfitSecondary: number;
  accent: number;
  shoe: number;
  glove?: number;
  bag?: number;
  fabricRoughness: number;
  fabricSheen: number;
  hasHeadscarf?: boolean;
  hasCoat?: boolean;
  hasJumpsuit?: boolean;
  hasSkirt?: boolean;
  isMale?: boolean;
  hairStyle: 'chignon' | 'waves' | 'scarf' | 'shortTailored' | 'bob';
}

const ARCHETYPE_SPECS: Record<HumanArchetype, PaletteSpec> = {
  creamSuit: {
    height: 1.73,
    skin: 0xdcb495,
    hair: 0x2b1d14,
    outfitMain: 0xf1ebe0,
    outfitSecondary: 0xffffff,
    accent: 0xcfa95c,
    shoe: 0xb89c78,
    bag: 0x6f4b32,
    fabricRoughness: 0.48,
    fabricSheen: 0.65,
    hairStyle: 'chignon',
  },
  camelCoat: {
    height: 1.71,
    skin: 0xc99c7a,
    hair: 0x1a1310,
    outfitMain: 0xb88b62,
    outfitSecondary: 0x1e2128,
    accent: 0xd4b068,
    shoe: 0x241d18,
    bag: 0x3b261a,
    fabricRoughness: 0.88,
    fabricSheen: 0.2,
    hasHeadscarf: true,
    hasCoat: true,
    hairStyle: 'scarf',
  },
  emeraldJumpsuit: {
    height: 1.76,
    skin: 0xe6c3a8,
    hair: 0xc9a364,
    outfitMain: 0x0f6b53,
    outfitSecondary: 0x0a4d3c,
    accent: 0xdcb96d,
    shoe: 0x997349,
    bag: 0x562c1c,
    fabricRoughness: 0.4,
    fabricSheen: 0.85,
    hasJumpsuit: true,
    hairStyle: 'waves',
  },
  navyBlazer: {
    height: 1.72,
    skin: 0xb88360,
    hair: 0x1c1411,
    outfitMain: 0x162647,
    outfitSecondary: 0xf3eee6,
    accent: 0xd4af65,
    shoe: 0x17181d,
    bag: 0x641f27,
    fabricRoughness: 0.68,
    fabricSheen: 0.35,
    hasSkirt: true,
    hairStyle: 'bob',
  },
  burgundyGown: {
    height: 1.74,
    skin: 0x8f5e42,
    hair: 0x141010,
    outfitMain: 0x6b1d2b,
    outfitSecondary: 0x4d121d,
    accent: 0xe0bc72,
    shoe: 0x1a1414,
    bag: 0x231a18,
    fabricRoughness: 0.56,
    fabricSheen: 0.55,
    hasCoat: true,
    hairStyle: 'chignon',
  },
  charcoalSuit: {
    height: 1.83,
    skin: 0xd2a889,
    hair: 0x2f251e,
    outfitMain: 0x2a2f39,
    outfitSecondary: 0xf2f4f8,
    accent: 0x1b3a5f,
    shoe: 0x121417,
    fabricRoughness: 0.78,
    fabricSheen: 0.12,
    isMale: true,
    hairStyle: 'shortTailored',
  },
  valetNavy: {
    height: 1.84,
    skin: 0xc29270,
    hair: 0x181310,
    outfitMain: 0x101d38,
    outfitSecondary: 0xf4f6fa,
    accent: 0xd9b468,
    shoe: 0x0f1116,
    glove: 0xf6f6f2,
    fabricRoughness: 0.72,
    fabricSheen: 0.18,
    isMale: true,
    hairStyle: 'shortTailored',
  },
};

export interface SharedHumanAssets {
  disposables: { dispose: () => void }[];
  getSkinMat: (hex: number) => THREE.MeshPhysicalMaterial;
  getHairMat: (hex: number) => THREE.MeshStandardMaterial;
  getFabricMat: (hex: number, roughness: number, sheen: number) => THREE.MeshPhysicalMaterial;
  getLeatherMat: (hex: number) => THREE.MeshStandardMaterial;
  getGoldMat: () => THREE.MeshStandardMaterial;
  headGeo: THREE.LatheGeometry;
  neckGeo: THREE.CylinderGeometry;
  eyeGeo: THREE.SphereGeometry;
  noseGeo: THREE.ConeGeometry;
  browGeo: THREE.BoxGeometry;
  earGeo: THREE.SphereGeometry;
  earpieceGeo: THREE.SphereGeometry;
  femTorsoGeo: THREE.LatheGeometry;
  maleTorsoGeo: THREE.LatheGeometry;
  pelvisGeo: THREE.LatheGeometry;
  upperArmGeo: THREE.LatheGeometry;
  forearmGeo: THREE.LatheGeometry;
  handGeo: THREE.SphereGeometry;
  thighGeo: THREE.LatheGeometry;
  calfGeo: THREE.LatheGeometry;
  shoeGeo: THREE.ExtrudeGeometry;
  coatSkirtGeo: THREE.LatheGeometry;
  headscarfGeo: THREE.LatheGeometry;
  headscarfWrapGeo: THREE.TorusGeometry;
  chignonGeo: THREE.SphereGeometry;
  wavesHairGeo: THREE.LatheGeometry;
  shortHairGeo: THREE.SphereGeometry;
  bobHairGeo: THREE.LatheGeometry;
  lapelGeo: THREE.BoxGeometry;
  collarGeo: THREE.TorusGeometry;
  clutchGeo: THREE.BoxGeometry;
  buttonGeo: THREE.CylinderGeometry;
  beltGeo: THREE.TorusGeometry;
}

function makeLatheProfile(points: Array<[number, number]>, segs: number): THREE.LatheGeometry {
  const vecs = points.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  const geo = new THREE.LatheGeometry(vecs, segs);
  geo.computeVertexNormals();
  return geo;
}

function makeShoeGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.044, -0.09);
  s.quadraticCurveTo(-0.048, 0.02, -0.036, 0.12);
  s.quadraticCurveTo(0, 0.175, 0.036, 0.12);
  s.quadraticCurveTo(0.048, 0.02, 0.044, -0.09);
  s.quadraticCurveTo(0, -0.108, -0.044, -0.09);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0.08, 0.02);
  geo.computeVertexNormals();
  return geo;
}

export function createSharedHumanAssets(detail: 'hero' | 'crowd' = 'hero'): SharedHumanAssets {
  const seg = detail === 'hero' ? 18 : 11;
  const disposables: { dispose: () => void }[] = [];
  const matCache = new Map<string, THREE.Material>();

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const getSkinMat = (hex: number): THREE.MeshPhysicalMaterial => {
    const key = `skin-${hex}`;
    let m = matCache.get(key) as THREE.MeshPhysicalMaterial | undefined;
    if (!m) {
      m = track(
        new THREE.MeshPhysicalMaterial({
          color: hex,
          roughness: 0.56,
          metalness: 0.0,
          sheen: 0.25,
          sheenRoughness: 0.65,
          sheenColor: new THREE.Color(0xffd7c2),
        }),
      );
      matCache.set(key, m);
    }
    return m;
  };

  const getHairMat = (hex: number): THREE.MeshStandardMaterial => {
    const key = `hair-${hex}`;
    let m = matCache.get(key) as THREE.MeshStandardMaterial | undefined;
    if (!m) {
      m = track(
        new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.48,
          metalness: 0.08,
        }),
      );
      matCache.set(key, m);
    }
    return m;
  };

  const getFabricMat = (hex: number, roughness: number, sheen: number): THREE.MeshPhysicalMaterial => {
    const key = `fab-${hex}-${roughness.toFixed(2)}-${sheen.toFixed(2)}`;
    let m = matCache.get(key) as THREE.MeshPhysicalMaterial | undefined;
    if (!m) {
      m = track(
        new THREE.MeshPhysicalMaterial({
          color: hex,
          roughness,
          metalness: 0.02,
          sheen,
          sheenRoughness: 0.55,
          sheenColor: new THREE.Color(hex).lerp(new THREE.Color(0xffffff), 0.32),
        }),
      );
      matCache.set(key, m);
    }
    return m;
  };

  const getLeatherMat = (hex: number): THREE.MeshStandardMaterial => {
    const key = `lth-${hex}`;
    let m = matCache.get(key) as THREE.MeshStandardMaterial | undefined;
    if (!m) {
      m = track(
        new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.28,
          metalness: 0.12,
        }),
      );
      matCache.set(key, m);
    }
    return m;
  };

  let goldMat: THREE.MeshStandardMaterial | null = null;
  const getGoldMat = (): THREE.MeshStandardMaterial => {
    if (!goldMat) {
      goldMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xe3bf72,
          roughness: 0.22,
          metalness: 0.92,
        }),
      );
    }
    return goldMat;
  };

  // Anatomically contoured head (chin -> jaw -> cheeks -> cranium)
  const headGeo = track(
    makeLatheProfile(
      [
        [0.015, -0.02],
        [0.052, 0.0],
        [0.078, 0.04],
        [0.089, 0.095],
        [0.092, 0.145],
        [0.082, 0.195],
        [0.05, 0.225],
        [0.006, 0.236],
      ],
      seg,
    ),
  );
  headGeo.scale(0.92, 1.0, 1.04);

  const neckGeo = track(new THREE.CylinderGeometry(0.048, 0.056, 0.115, seg));
  const eyeGeo = track(new THREE.SphereGeometry(0.012, 8, 8));
  const noseGeo = track(new THREE.ConeGeometry(0.016, 0.048, 6));
  const browGeo = track(new THREE.BoxGeometry(0.028, 0.007, 0.008));
  const earGeo = track(new THREE.SphereGeometry(0.018, 6, 6));
  const earpieceGeo = track(new THREE.SphereGeometry(0.011, 6, 6));

  // Tailored female torso (slim waist flaring smoothly to bust and shoulders)
  const femTorsoGeo = track(
    makeLatheProfile(
      [
        [0.105, 0.0],
        [0.095, 0.08],
        [0.115, 0.19],
        [0.142, 0.30],
        [0.155, 0.39],
        [0.145, 0.45],
        [0.068, 0.49],
      ],
      seg,
    ),
  );
  femTorsoGeo.scale(1.08, 1.0, 0.72);

  // Broad-shouldered tailored male torso
  const maleTorsoGeo = track(
    makeLatheProfile(
      [
        [0.125, 0.0],
        [0.122, 0.09],
        [0.142, 0.22],
        [0.168, 0.35],
        [0.182, 0.44],
        [0.165, 0.5],
        [0.078, 0.54],
      ],
      seg,
    ),
  );
  maleTorsoGeo.scale(1.08, 1.0, 0.72);

  // Contoured pelvis / hip base
  const pelvisGeo = track(
    makeLatheProfile(
      [
        [0.098, -0.09],
        [0.142, -0.02],
        [0.148, 0.06],
        [0.112, 0.13],
      ],
      seg,
    ),
  );
  pelvisGeo.scale(1.08, 1.0, 0.78);

  // Smooth tapered limbs
  const upperArmGeo = track(
    makeLatheProfile(
      [
        [0.036, -0.29],
        [0.041, -0.16],
        [0.048, -0.04],
        [0.044, 0.02],
      ],
      Math.max(8, seg - 4),
    ),
  );
  const forearmGeo = track(
    makeLatheProfile(
      [
        [0.026, -0.26],
        [0.031, -0.14],
        [0.036, -0.02],
        [0.033, 0.015],
      ],
      Math.max(8, seg - 4),
    ),
  );
  const handGeo = track(new THREE.SphereGeometry(0.033, 8, 8));
  handGeo.scale(0.68, 1.38, 1.05);

  const thighGeo = track(
    makeLatheProfile(
      [
        [0.056, -0.43],
        [0.068, -0.24],
        [0.079, -0.06],
        [0.072, 0.02],
      ],
      Math.max(10, seg - 2),
    ),
  );
  const calfGeo = track(
    makeLatheProfile(
      [
        [0.036, -0.42],
        [0.046, -0.24],
        [0.058, -0.08],
        [0.052, 0.01],
      ],
      Math.max(10, seg - 2),
    ),
  );
  const shoeGeo = track(makeShoeGeometry());

  // Tailored flared coat / dress hem
  const coatSkirtGeo = track(
    makeLatheProfile(
      [
        [0.24, -0.48],
        [0.205, -0.32],
        [0.175, -0.14],
        [0.148, 0.02],
        [0.125, 0.1],
      ],
      seg,
    ),
  );
  coatSkirtGeo.scale(1.06, 1.0, 0.84);

  // Draped Emirati-inspired headscarf shell + neck wrap
  const headscarfGeo = track(
    makeLatheProfile(
      [
        [0.118, -0.06],
        [0.106, 0.03],
        [0.105, 0.12],
        [0.104, 0.175],
        [0.088, 0.218],
        [0.048, 0.244],
        [0.008, 0.25],
      ],
      seg,
    ),
  );
  headscarfGeo.scale(0.98, 1.0, 1.08);
  const headscarfWrapGeo = track(new THREE.TorusGeometry(0.082, 0.03, 8, seg));
  headscarfWrapGeo.rotateX(Math.PI / 2);

  // Hair styles
  const chignonGeo = track(new THREE.SphereGeometry(0.052, 10, 10));
  const wavesHairGeo = track(
    makeLatheProfile(
      [
        [0.118, -0.14],
        [0.112, -0.04],
        [0.102, 0.09],
        [0.102, 0.175],
        [0.072, 0.225],
        [0.008, 0.24],
      ],
      seg,
    ),
  );
  wavesHairGeo.scale(0.96, 1.0, 1.08);

  const bobHairGeo = track(
    makeLatheProfile(
      [
        [0.104, -0.02],
        [0.102, 0.08],
        [0.102, 0.175],
        [0.072, 0.225],
        [0.008, 0.24],
      ],
      seg,
    ),
  );
  bobHairGeo.scale(0.96, 1.0, 1.05);

  const shortHairGeo = track(
    new THREE.SphereGeometry(0.098, Math.max(10, seg - 2), 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
  );
  shortHairGeo.scale(0.94, 1.02, 1.08);

  const lapelGeo = track(new THREE.BoxGeometry(0.045, 0.2, 0.022));
  const collarGeo = track(new THREE.TorusGeometry(0.068, 0.015, 6, 14));
  collarGeo.rotateX(Math.PI / 2);
  const clutchGeo = track(new THREE.BoxGeometry(0.055, 0.14, 0.24));
  const buttonGeo = track(new THREE.CylinderGeometry(0.01, 0.01, 0.01, 8));
  buttonGeo.rotateX(Math.PI / 2);
  const beltGeo = track(new THREE.TorusGeometry(0.11, 0.016, 6, seg));
  beltGeo.rotateX(Math.PI / 2);
  beltGeo.scale(1.06, 1.0, 0.78);

  return {
    disposables,
    getSkinMat,
    getHairMat,
    getFabricMat,
    getLeatherMat,
    getGoldMat,
    headGeo,
    neckGeo,
    eyeGeo,
    noseGeo,
    browGeo,
    earGeo,
    earpieceGeo,
    femTorsoGeo,
    maleTorsoGeo,
    pelvisGeo,
    upperArmGeo,
    forearmGeo,
    handGeo,
    thighGeo,
    calfGeo,
    shoeGeo,
    coatSkirtGeo,
    headscarfGeo,
    headscarfWrapGeo,
    chignonGeo,
    wavesHairGeo,
    shortHairGeo,
    bobHairGeo,
    lapelGeo,
    collarGeo,
    clutchGeo,
    buttonGeo,
    beltGeo,
  };
}

function enableShadows(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function buildHumanCharacter3D(
  archetype: HumanArchetype,
  assets: SharedHumanAssets,
  detail: 'hero' | 'crowd' = 'hero',
): HumanRig {
  const spec = ARCHETYPE_SPECS[archetype];
  const root = new THREE.Group();

  const skinMat = assets.getSkinMat(spec.skin);
  const hairMat = assets.getHairMat(spec.hair);
  const mainMat = assets.getFabricMat(spec.outfitMain, spec.fabricRoughness, spec.fabricSheen);
  const secondaryMat = assets.getFabricMat(spec.outfitSecondary, 0.44, 0.45);
  const shoeMat = assets.getLeatherMat(spec.shoe);
  const gloveMat = spec.glove ? assets.getFabricMat(spec.glove, 0.62, 0.15) : skinMat;
  const goldMat = assets.getGoldMat();
  const eyeDarkMat = assets.getLeatherMat(0x1b1512);

  const hipOffsetX = spec.isMale ? 0.095 : 0.088;
  const shoulderOffsetX = spec.isMale ? 0.215 : 0.175;
  const torsoTopY = spec.isMale ? 0.52 : 0.47;
  const baseHipY = 0.915;

  const hips = new THREE.Group();
  hips.position.y = baseHipY;
  root.add(hips);

  // Pelvis / tailored trousers waist
  const pelvis = new THREE.Mesh(assets.pelvisGeo, spec.hasCoat ? mainMat : mainMat);
  hips.add(pelvis);

  // Flared coat / skirt silhouette wrapping hips cleanly
  if (spec.hasCoat || spec.hasSkirt) {
    const skirt = new THREE.Mesh(assets.coatSkirtGeo, mainMat);
    skirt.position.y = 0.04;
    hips.add(skirt);
  }

  // Torso group pivoted at waist
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  const torsoMesh = new THREE.Mesh(spec.isMale ? assets.maleTorsoGeo : assets.femTorsoGeo, mainMat);
  torso.add(torsoMesh);

  // Shirt / blouse V-insert front panel
  const blouseInset = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.26, 0.06),
    secondaryMat,
  );
  blouseInset.position.set(0, torsoTopY - 0.17, 0.085);
  torso.add(blouseInset);

  // Tailored lapels & gold belt/buttons for genuine silhouette read at close range
  const lapelLeft = new THREE.Mesh(assets.lapelGeo, spec.hasJumpsuit ? mainMat : mainMat);
  lapelLeft.position.set(-0.062, torsoTopY - 0.14, 0.1);
  lapelLeft.rotation.z = -0.24;
  lapelLeft.rotation.x = 0.08;
  const lapelRight = new THREE.Mesh(assets.lapelGeo, spec.hasJumpsuit ? mainMat : mainMat);
  lapelRight.position.set(0.062, torsoTopY - 0.14, 0.1);
  lapelRight.rotation.z = 0.24;
  lapelRight.rotation.x = 0.08;
  torso.add(lapelLeft, lapelRight);

  if (spec.hasJumpsuit || spec.hasCoat) {
    const belt = new THREE.Mesh(assets.beltGeo, spec.hasJumpsuit ? goldMat : shoeMat);
    belt.position.set(0, 0.08, 0);
    torso.add(belt);
  } else {
    const collar = new THREE.Mesh(assets.collarGeo, spec.isMale ? mainMat : secondaryMat);
    collar.position.set(0, torsoTopY - 0.01, 0.0);
    torso.add(collar);
  }

  if (detail === 'hero') {
    for (let b = 0; b < 3; b++) {
      const btn = new THREE.Mesh(assets.buttonGeo, goldMat);
      btn.position.set(0, 0.11 + b * 0.075, 0.112);
      torso.add(btn);
    }
    if (!spec.isMale && !spec.hasHeadscarf) {
      const necklace = new THREE.Mesh(assets.collarGeo, goldMat);
      necklace.scale.set(0.84, 0.84, 0.84);
      necklace.position.set(0, torsoTopY - 0.04, 0.025);
      torso.add(necklace);
    }
  }

  // Head & sculpted facial anatomy
  const head = new THREE.Group();
  head.position.set(0, torsoTopY + 0.085, 0.01);
  torso.add(head);

  const neck = new THREE.Mesh(assets.neckGeo, skinMat);
  neck.position.y = -0.04;
  head.add(neck);

  const skull = new THREE.Mesh(assets.headGeo, skinMat);
  head.add(skull);

  if (detail === 'hero') {
    const nose = new THREE.Mesh(assets.noseGeo, skinMat);
    nose.position.set(0, 0.095, 0.095);
    nose.rotation.x = Math.PI * 0.42;
    head.add(nose);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(assets.eyeGeo, eyeDarkMat);
      eye.position.set(side * 0.032, 0.118, 0.082);
      head.add(eye);

      const brow = new THREE.Mesh(assets.browGeo, hairMat);
      brow.position.set(side * 0.032, 0.136, 0.084);
      brow.rotation.z = side * -0.08;
      head.add(brow);

      if (!spec.hasHeadscarf) {
        const ear = new THREE.Mesh(assets.earGeo, skinMat);
        ear.position.set(side * 0.084, 0.1, 0);
        head.add(ear);
      }
    }

    if (archetype === 'valetNavy') {
      const earpiece = new THREE.Mesh(assets.earpieceGeo, eyeDarkMat);
      earpiece.position.set(0.088, 0.098, 0.012);
      head.add(earpiece);
    }
  }

  // Sculpted 3D hair or draped Emirati-inspired headscarf
  if (spec.hairStyle === 'scarf') {
    const scarfMat = assets.getFabricMat(0x2a272a, 0.78, 0.25);
    const scarf = new THREE.Mesh(assets.headscarfGeo, scarfMat);
    scarf.position.set(0, 0.01, -0.022);
    head.add(scarf);
    const wrap = new THREE.Mesh(assets.headscarfWrapGeo, scarfMat);
    wrap.position.set(0, 0.0, 0.0);
    head.add(wrap);
  } else if (spec.hairStyle === 'chignon') {
    const hairCap = new THREE.Mesh(assets.bobHairGeo, hairMat);
    hairCap.position.set(0, 0.012, -0.018);
    const bun = new THREE.Mesh(assets.chignonGeo, hairMat);
    bun.position.set(0, 0.09, -0.105);
    head.add(hairCap, bun);
  } else if (spec.hairStyle === 'waves') {
    const waves = new THREE.Mesh(assets.wavesHairGeo, hairMat);
    waves.position.set(0, 0.012, -0.022);
    head.add(waves);
  } else if (spec.hairStyle === 'bob') {
    const bob = new THREE.Mesh(assets.bobHairGeo, hairMat);
    bob.position.set(0, 0.012, -0.02);
    head.add(bob);
  } else {
    const shortHair = new THREE.Mesh(assets.shortHairGeo, hairMat);
    shortHair.position.set(0, 0.125, -0.006);
    head.add(shortHair);
  }

  // Articulated Arms (Shoulders -> Upper Arm -> Elbow -> Forearm -> Hand + Optional Handbag/Clutch)
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * shoulderOffsetX, torsoTopY - 0.06, 0);
    torso.add(shoulder);

    const upper = new THREE.Mesh(assets.upperArmGeo, mainMat);
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(assets.forearmGeo, mainMat);
    elbow.add(forearm);

    const hand = new THREE.Mesh(assets.handGeo, gloveMat);
    hand.position.set(0, -0.275, 0.01);
    elbow.add(hand);

    return { shoulder, elbow, hand };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Add realistic 3D leather clutch / tote on left hand for female executives
  if (spec.bag && !spec.isMale) {
    const bagMesh = new THREE.Mesh(assets.clutchGeo, assets.getLeatherMat(spec.bag));
    bagMesh.position.set(-0.04, -0.29, 0.04);
    leftArm.elbow.add(bagMesh);
    const clasp = new THREE.Mesh(assets.buttonGeo, goldMat);
    clasp.scale.set(1.3, 1.3, 1.3);
    clasp.position.set(-0.072, -0.26, 0.04);
    clasp.rotation.z = Math.PI / 2;
    leftArm.elbow.add(clasp);
  }

  // Articulated Legs (Hip -> Thigh -> Knee -> Calf -> Sculpted Shoe flush at y = 0)
  const legMat = spec.hasSkirt ? skinMat : spec.hasCoat ? secondaryMat : mainMat;
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * hipOffsetX, -0.02, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(assets.thighGeo, spec.hasSkirt ? secondaryMat : legMat);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.43, 0);
    hip.add(knee);

    const calf = new THREE.Mesh(assets.calfGeo, legMat);
    knee.add(calf);

    const shoe = new THREE.Mesh(assets.shoeGeo, shoeMat);
    shoe.position.set(0, -0.465, 0.025);
    knee.add(shoe);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Scale uniformly to realistic anatomical height so shoe soles rest cleanly on ground y = 0
  const scaleFactor = spec.height / 1.74;
  root.scale.setScalar(scaleFactor);

  enableShadows(root);

  return {
    root,
    hips,
    torso,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    baseHipY,
    archetype,
  };
}

export function animateHumanWalk(rig: HumanRig, phase: number, intensity = 1.0) {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const hipSwing = s * 0.44 * intensity;

  rig.leftHip.rotation.x = hipSwing;
  rig.rightHip.rotation.x = -hipSwing;

  // Natural knee flexion on forward swing leg
  rig.leftKnee.rotation.x = Math.max(0, -s * 0.56 * intensity) + Math.max(0, -c * 0.14 * intensity);
  rig.rightKnee.rotation.x = Math.max(0, s * 0.56 * intensity) + Math.max(0, c * 0.14 * intensity);

  // Counter-swinging arms with relaxed bent elbows
  rig.leftShoulder.rotation.x = -hipSwing * 0.72;
  rig.leftShoulder.rotation.z = -0.06;
  rig.leftElbow.rotation.x = -0.22 - Math.max(0, -hipSwing * 0.35);

  rig.rightShoulder.rotation.x = hipSwing * 0.72;
  rig.rightShoulder.rotation.z = 0.06;
  rig.rightElbow.rotation.x = -0.22 - Math.max(0, hipSwing * 0.35);

  // Pelvis vertical double-frequency bob + subtle shoulder/torso counter-twist
  rig.hips.position.y = rig.baseHipY + Math.abs(c) * 0.028 * intensity;
  rig.hips.rotation.y = -s * 0.07 * intensity;
  rig.torso.rotation.y = s * 0.11 * intensity;
  rig.torso.rotation.x = 0.03 * intensity;
  rig.head.rotation.y = -s * 0.04 * intensity;
}

export function animateHumanIdle(rig: HumanRig, elapsed: number, phase: number) {
  const breath = Math.sin(elapsed * 1.45 + phase);
  rig.leftHip.rotation.x = 0.02;
  rig.rightHip.rotation.x = -0.02;
  rig.leftKnee.rotation.x = 0.02;
  rig.rightKnee.rotation.x = 0.02;

  rig.leftShoulder.rotation.set(0.04 + breath * 0.015, 0, -0.09);
  rig.leftElbow.rotation.set(-0.24, 0, 0);
  rig.rightShoulder.rotation.set(0.04 + breath * 0.015, 0, 0.09);
  rig.rightElbow.rotation.set(-0.24, 0, 0);

  rig.hips.position.y = rig.baseHipY;
  rig.hips.rotation.y = 0;
  rig.torso.rotation.set(breath * 0.018, 0, 0);
  rig.head.rotation.set(Math.sin(elapsed * 0.6 + phase) * 0.035, Math.sin(elapsed * 0.42 + phase) * 0.14, 0);
}

export function animateHumanHandshake(rig: HumanRig, elapsed: number, phase: number) {
  const pump = Math.sin(elapsed * 4.4 + phase) * 0.07;
  const breath = Math.sin(elapsed * 1.3 + phase);
  rig.leftHip.rotation.x = 0.03;
  rig.rightHip.rotation.x = -0.05;
  rig.leftKnee.rotation.x = 0.02;
  rig.rightKnee.rotation.x = 0.04;

  // Extended warm right-hand greeting meeting partner at chest height
  rig.rightShoulder.rotation.set(-0.78 + pump * 0.55, -0.14, 0.1);
  rig.rightElbow.rotation.set(-0.52 + pump, 0.08, 0);

  rig.leftShoulder.rotation.set(0.06, 0, -0.1);
  rig.leftElbow.rotation.set(-0.32, 0, 0);

  rig.hips.position.y = rig.baseHipY;
  rig.torso.rotation.set(0.05 + breath * 0.012, -0.08, 0);
  rig.head.rotation.set(0.04, 0.06, Math.sin(elapsed * 1.4 + phase) * 0.02);
}

export function animateHumanBikePose(rig: HumanRig, pedalPhase: number) {
  const p = Math.sin(pedalPhase);
  rig.hips.position.y = rig.baseHipY - 0.18;
  rig.torso.rotation.set(0.42, 0, 0);
  rig.head.rotation.set(-0.32, 0, 0);

  rig.leftShoulder.rotation.set(-0.98, 0, -0.16);
  rig.rightShoulder.rotation.set(-0.98, 0, 0.16);
  rig.leftElbow.rotation.set(-0.28, 0, 0);
  rig.rightElbow.rotation.set(-0.28, 0, 0);

  rig.leftHip.rotation.set(-0.58 + p * 0.35, 0, 0);
  rig.leftKnee.rotation.set(0.88 - p * 0.35, 0, 0);
  rig.rightHip.rotation.set(-0.58 - p * 0.35, 0, 0);
  rig.rightKnee.rotation.set(0.88 + p * 0.35, 0, 0);
}
