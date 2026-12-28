import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  COMMERCE_TRANSECTS,
  GATE_LANDMARKS,
  ICONIC_TOWERS,
  mapRetailSpacesTo3D,
  type GateLandmark,
  type IconicTower,
  type MappedDistrictLot3D,
} from '../data/commerceSquareMapData';
import type {
  AutonomousLeadInvite,
  ParkTimeOfDay,
  RetailClientSio,
  RetailSpaceUnit,
  SioBusinessSession,
  SpaceStatus,
} from '../types';
import {
  generateBarkPbr,
  generateBrushedMetalMaps,
  generateFacadePbrSet,
  generateGranitePbr,
  generateLuxuryPromenadePbr,
  generateTravertinePbr,
  generateTurfMaps,
} from './pbrTextureGenerator';

export type SelectableMapItem =
  | {
      kind: 'district';
      data: MappedDistrictLot3D;
      assignedSio?: RetailClientSio;
    }
  | {
      kind: 'tower';
      data: IconicTower;
    }
  | {
      kind: 'gate';
      data: GateLandmark;
    };

export interface SceneLayerGroups {
  districtsGroup: THREE.Group;
  westDistrictsGroup: THREE.Group;
  eastDistrictsGroup: THREE.Group;
  towersGroup: THREE.Group;
  westTowersGroup: THREE.Group;
  eastTowersGroup: THREE.Group;
  parkGroup: THREE.Group;
  transectLabelsGroup: THREE.Group;
  sioArcsGroup: THREE.Group;
  clickables: THREE.Object3D[];
  animatedFountains: THREE.Mesh[];
  animatedSculptures: THREE.Group[];
  animatedBalloons: Array<{
    group: THREE.Group;
    baseY: number;
    phase: number;
  }>;
  animatedHoverPods: Array<{
    mesh: THREE.Mesh;
    curve: THREE.CatmullRomCurve3;
    speed: number;
    offset: number;
  }>;
  animatedArcOrbs: Array<{
    mesh: THREE.Mesh;
    curve: THREE.QuadraticBezierCurve3;
    speed: number;
    offset: number;
  }>;
  texturesToDispose: THREE.Texture[];
  waterMat: THREE.MeshPhysicalMaterial;
  skyDomeMat: THREE.ShaderMaterial;
  starsPoints: THREE.Points;
  conservatoryGoldMat: THREE.MeshPhysicalMaterial;
  conservatoryTealMat: THREE.MeshPhysicalMaterial;
  groundMat: THREE.MeshStandardMaterial;
  podiumFacadeMat: THREE.MeshStandardMaterial;
  heliosShaftMat: THREE.MeshStandardMaterial;
  crystalShaftMat: THREE.MeshStandardMaterial;
  neonCyanMat: THREE.MeshStandardMaterial;
  goldTrimMat: THREE.MeshPhysicalMaterial;
  waterNormalTex: THREE.DataTexture;
  signageMats: THREE.MeshStandardMaterial[];
  /**
   * Avenue and south-garden trees that a realistic tree set can replace once it has loaded.
   * `hideSimpleTrees` hides the simple stand-ins at exactly these places.
   */
  featureTrees: {
    coords: Array<[number, number, number, number]>;
    avenueCount: number;
    hideSimpleTrees: (count: number) => void;
  };
}

export interface TimeOfDayLightingRig {
  hemiLight: THREE.HemisphereLight;
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
}

const STATUS_COLORS: Record<SpaceStatus, number> = {
  Offered: 0xd9b471,
  Organizing: 0xb88b45,
  Reserved: 0x00b7b3,
  Leased: 0x5ce0a8,
};

const STATUS_HEX_CSS: Record<SpaceStatus, string> = {
  Offered: '#D9B471',
  Organizing: '#B88B45',
  Reserved: '#00B7B3',
  Leased: '#5CE0A8',
};

function getShortFocusTag(category: string): string {
  if (category.includes('Investment Banking')) return 'BANKING';
  if (category.includes('Exchange')) return 'EXCHANGE';
  if (category.includes('Jewelry') || category.includes('Horology')) return 'HOROLOGY';
  if (category.includes('Family Office')) return 'FAMILY OFC';
  if (category.includes('Observation') || category.includes('Dining')) return 'SKY LOUNGE';
  return 'LUXURY';
}

/* ---------------- Procedural Sky & PBR Canvas Textures ---------------- */

function createSkyDomeShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x070e28) },
      midColor: { value: new THREE.Color(0x1b2b5e) },
      horizonColor: { value: new THREE.Color(0x9a5f66) },
      bottomColor: { value: new THREE.Color(0x061024) },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        vec3 col;
        if (h >= 0.0) {
          float midBlend = smoothstep(0.0, 0.22, h);
          float topBlend = smoothstep(0.18, 0.72, h);
          col = mix(horizonColor, midColor, midBlend);
          col = mix(col, topColor, topBlend);
        } else {
          col = mix(horizonColor, bottomColor, smoothstep(0.0, -0.18, h));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createStarfield(maxCount: number): THREE.Points {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(maxCount * 3);
  for (let i = 0; i < maxCount; i += 1) {
    const theta = ((i * 73.13) % 360) * (Math.PI / 180);
    const phi = (0.14 + ((i * 19.7) % 65) / 100) * (Math.PI * 0.5);
    const r = 460;
    positions[i * 3] = r * Math.cos(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi);
    positions[i * 3 + 2] = r * Math.cos(phi) * Math.sin(theta);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xd9e8ff,
    size: 1.8,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.72,
    fog: false,
  });
  return new THREE.Points(geo, mat);
}

function createWaterNormalMap(maxAnisotropy: number): THREE.DataTexture {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const dx =
        Math.cos(u * 4 + v * 2) * 0.35 +
        Math.cos(u * 9 - v * 5) * 0.22 +
        Math.cos(u * 15 + v * 11) * 0.12;
      const dy =
        Math.sin(v * 5 - u * 3) * 0.35 +
        Math.sin(v * 11 + u * 4) * 0.22 +
        Math.sin(v * 17 - u * 9) * 0.12;
      const nx = Math.max(0, Math.min(255, Math.round((dx * 0.5 + 0.5) * 255)));
      const ny = Math.max(0, Math.min(255, Math.round((dy * 0.5 + 0.5) * 255)));
      const idx = (y * size + x) * 4;
      data[idx] = nx;
      data[idx + 1] = ny;
      data[idx + 2] = 242;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 22);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createHorizonGroundTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1E2D3D';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(110, 145, 178, 0.18)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createParkTurfTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#366838');
    grad.addColorStop(0.5, '#467D42');
    grad.addColorStop(1, '#2E5B32');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle organic botanical lawn mow & meadow contours
    ctx.strokeStyle = 'rgba(130, 186, 108, 0.16)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 18; i += 1) {
      ctx.beginPath();
      ctx.arc((i * 89) % 512, (i * 137) % 512, 42 + (i % 5) * 18, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPromenadeStripTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, '#0C1C38');
    grad.addColorStop(0.18, '#1B2B4B');
    grad.addColorStop(0.5, '#2A3959');
    grad.addColorStop(0.82, '#1B2B4B');
    grad.addColorStop(1, '#0C1C38');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 1024);

    // Crisp subtle cyan & brushed gold canal curb trim
    ctx.fillStyle = '#20B8D0';
    ctx.fillRect(0, 0, 5, 1024);
    ctx.fillRect(251, 0, 5, 1024);
    ctx.fillStyle = 'rgba(217, 180, 113, 0.72)';
    ctx.fillRect(9, 0, 3, 1024);
    ctx.fillRect(244, 0, 3, 1024);

    // Architectural travertine stone joints & discreet median markers
    for (let y = 12; y < 1024; y += 36) {
      ctx.fillStyle = 'rgba(217, 180, 113, 0.2)';
      ctx.fillRect(22, y, 212, 2);
      ctx.fillStyle = 'rgba(243, 216, 155, 0.45)';
      ctx.fillRect(124, y + 8, 8, 12);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCommerceSquareWordmarkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 136;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#08152E';
    ctx.fillRect(0, 0, 720, 136);
    ctx.strokeStyle = 'rgba(217, 180, 113, 0.85)';
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, 710, 126);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#E8C984';
    ctx.font = '800 34px "Montserrat", sans-serif';
    ctx.fillText('DIGITAL COMMERCE SQUARE', 360, 50);
    ctx.fillStyle = '#4ED6E8';
    ctx.font = '600 18px "Montserrat", sans-serif';
    ctx.fillText('PLANET AMERICA · 26 DISTRICTS · 2M SQ FT GREAT PARK', 360, 96);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createTransectLabelTexture(
  label: string,
  highlight: boolean,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 360, 64);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = highlight ? '#E6C682' : '#B7D1EE';
    ctx.font = highlight
      ? '700 22px "Montserrat", sans-serif'
      : '600 19px "Montserrat", sans-serif';
    ctx.fillText(label, 8, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createDistrictPlaqueTexture(
  lot: MappedDistrictLot3D,
  hasSio: boolean,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const statusHex = STATUS_HEX_CSS[lot.unit.status];
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#07142B');
    grad.addColorStop(0.55, '#0C1E3F');
    grad.addColorStop(1, '#121826');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = statusHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 240);

    ctx.strokeStyle = 'rgba(217, 180, 113, 0.52)';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, 472, 216);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#D9B471';
    ctx.font = '700 22px "Montserrat", sans-serif';
    const subTag = lot.subLabel ? ` (${lot.subLabel.toUpperCase()})` : '';
    ctx.fillText(`DISTRICT ${lot.slot.letter}${subTag}`, 256, 44);

    ctx.fillStyle = '#F7FAFF';
    ctx.font = '800 76px "Montserrat", sans-serif';
    ctx.fillText(lot.slot.letter, 256, 108);

    ctx.fillStyle = '#DCE8FA';
    ctx.font = '600 20px "Montserrat", sans-serif';
    ctx.fillText(lot.slot.shortTheme.toUpperCase().slice(0, 30), 256, 168);

    ctx.fillStyle = statusHex;
    ctx.font = '700 18px "IBM Plex Mono", monospace';
    const brands = lot.unit.brandTarget ?? lot.slot.brandTarget;
    const shortTag = brands ? `${brands} BRANDS` : getShortFocusTag(lot.unit.retailCategory);
    ctx.fillText(
      `${lot.unit.sqFt.toLocaleString('en-US')} SF · ${shortTag}`,
      256,
      214,
    );

    if (hasSio) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#38D6E8';
      ctx.font = '700 18px "IBM Plex Mono", monospace';
      ctx.fillText('SIO', 476, 44);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createFacadeTextures(maxAnisotropy: number) {
  // 1. Curved Pavilion Storefront Glass + Separate Selective Window Emissive Mask
  const podiumCanvas = document.createElement('canvas');
  podiumCanvas.width = 512;
  podiumCanvas.height = 256;
  const podiumGlowCanvas = document.createElement('canvas');
  podiumGlowCanvas.width = 512;
  podiumGlowCanvas.height = 256;
  const pCtx = podiumCanvas.getContext('2d');
  const pgCtx = podiumGlowCanvas.getContext('2d');
  if (pCtx && pgCtx) {
    const grad = pCtx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#0B172F');
    grad.addColorStop(0.55, '#132241');
    grad.addColorStop(1, '#1A1818');
    pCtx.fillStyle = grad;
    pCtx.fillRect(0, 0, 512, 256);

    pgCtx.fillStyle = '#000000';
    pgCtx.fillRect(0, 0, 512, 256);

    for (let y = 16; y < 240; y += 54) {
      for (let x = 14; x < 498; x += 44) {
        const isLit = ((x * 3 + y * 5) % 11) > 2;
        const warm = (x + y) % 88 !== 0;
        if (isLit) {
          pCtx.fillStyle = warm ? '#D8A960' : '#40B0C8';
          pgCtx.fillStyle = warm ? '#E8B86A' : '#35B8D0';
        } else {
          pCtx.fillStyle = '#091428';
          pgCtx.fillStyle = '#000000';
        }
        pCtx.fillRect(x, y, 30, 36);
        pgCtx.fillRect(x + 2, y + 2, 26, 32);
      }
      // Dark architectural bronze spandrel band (non-emissive for strong contrast)
      pCtx.fillStyle = '#6E5835';
      pCtx.fillRect(0, y + 40, 512, 6);
    }
    pCtx.fillStyle = '#2494AC';
    pCtx.fillRect(0, 4, 512, 4);
    pgCtx.fillStyle = '#18758A';
    pgCtx.fillRect(0, 4, 512, 4);
  }
  const podiumTex = new THREE.CanvasTexture(podiumCanvas);
  podiumTex.colorSpace = THREE.SRGBColorSpace;
  podiumTex.wrapS = THREE.RepeatWrapping;
  podiumTex.wrapT = THREE.RepeatWrapping;
  podiumTex.anisotropy = maxAnisotropy;

  const podiumEmissiveTex = new THREE.CanvasTexture(podiumGlowCanvas);
  podiumEmissiveTex.colorSpace = THREE.SRGBColorSpace;
  podiumEmissiveTex.wrapS = THREE.RepeatWrapping;
  podiumEmissiveTex.wrapT = THREE.RepeatWrapping;
  podiumEmissiveTex.anisotropy = maxAnisotropy;

  // 2. Warm Champagne-Gold Tower Facade + Selective Window Lights
  const heliosCanvas = document.createElement('canvas');
  heliosCanvas.width = 256;
  heliosCanvas.height = 512;
  const heliosGlowCanvas = document.createElement('canvas');
  heliosGlowCanvas.width = 256;
  heliosGlowCanvas.height = 512;
  const hCtx = heliosCanvas.getContext('2d');
  const hgCtx = heliosGlowCanvas.getContext('2d');
  if (hCtx && hgCtx) {
    const grad = hCtx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#362A17');
    grad.addColorStop(0.45, '#13213D');
    grad.addColorStop(1, '#0A1224');
    hCtx.fillStyle = grad;
    hCtx.fillRect(0, 0, 256, 512);

    hgCtx.fillStyle = '#000000';
    hgCtx.fillRect(0, 0, 256, 512);

    for (let y = 10; y < 504; y += 16) {
      hCtx.fillStyle = y % 48 === 10 ? '#B89456' : '#4E3F24';
      hCtx.fillRect(0, y, 256, 2);
      for (let x = 8; x < 248; x += 22) {
        const lit = ((x * 7 + y * 13) % 10) > 3;
        hCtx.fillStyle = lit ? '#E2BA76' : '#081224';
        hCtx.fillRect(x, y + 3, 14, 10);
        if (lit) {
          hgCtx.fillStyle = ((x + y) % 5 === 0) ? '#FFF0C2' : '#CFA052';
          hgCtx.fillRect(x + 1, y + 4, 12, 8);
        }
      }
    }
  }
  const heliosTex = new THREE.CanvasTexture(heliosCanvas);
  heliosTex.colorSpace = THREE.SRGBColorSpace;
  heliosTex.wrapS = THREE.RepeatWrapping;
  heliosTex.wrapT = THREE.RepeatWrapping;
  heliosTex.anisotropy = maxAnisotropy;

  const heliosEmissiveTex = new THREE.CanvasTexture(heliosGlowCanvas);
  heliosEmissiveTex.colorSpace = THREE.SRGBColorSpace;
  heliosEmissiveTex.wrapS = THREE.RepeatWrapping;
  heliosEmissiveTex.wrapT = THREE.RepeatWrapping;
  heliosEmissiveTex.anisotropy = maxAnisotropy;

  // 3. Diagrid Crystal Monolith Facade (Deep Sapphire Glass + Selective Interior Floors)
  const crystalCanvas = document.createElement('canvas');
  crystalCanvas.width = 256;
  crystalCanvas.height = 512;
  const crystalGlowCanvas = document.createElement('canvas');
  crystalGlowCanvas.width = 256;
  crystalGlowCanvas.height = 512;
  const cCtx = crystalCanvas.getContext('2d');
  const cgCtx = crystalGlowCanvas.getContext('2d');
  if (cCtx && cgCtx) {
    const grad = cCtx.createLinearGradient(0, 0, 256, 512);
    grad.addColorStop(0, '#091B3A');
    grad.addColorStop(0.5, '#11345C');
    grad.addColorStop(1, '#061026');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, 256, 512);

    cgCtx.fillStyle = '#000000';
    cgCtx.fillRect(0, 0, 256, 512);

    // Structural metallic diagrid mullions (unlit in emissive mask so they read dark against glass!)
    cCtx.strokeStyle = 'rgba(130, 195, 232, 0.65)';
    cCtx.lineWidth = 3;
    for (let y = -256; y < 512; y += 44) {
      cCtx.beginPath();
      cCtx.moveTo(0, y);
      cCtx.lineTo(256, y + 256);
      cCtx.stroke();

      cCtx.beginPath();
      cCtx.moveTo(256, y);
      cCtx.lineTo(0, y + 256);
      cCtx.stroke();
    }

    for (let y = 14; y < 502; y += 30) {
      for (let x = 14; x < 244; x += 28) {
        const mod = (x + y) % 56;
        if (mod === 0) {
          cCtx.fillStyle = 'rgba(232, 194, 128, 0.72)';
          cCtx.fillRect(x, y, 11, 11);
          cgCtx.fillStyle = 'rgba(220, 180, 108, 0.85)';
          cgCtx.fillRect(x, y, 11, 11);
        } else if (mod === 28) {
          cCtx.fillStyle = 'rgba(84, 200, 235, 0.52)';
          cCtx.fillRect(x, y, 9, 9);
          cgCtx.fillStyle = 'rgba(65, 190, 230, 0.72)';
          cgCtx.fillRect(x, y, 9, 9);
        }
      }
    }
  }
  const crystalTex = new THREE.CanvasTexture(crystalCanvas);
  crystalTex.colorSpace = THREE.SRGBColorSpace;
  crystalTex.wrapS = THREE.RepeatWrapping;
  crystalTex.wrapT = THREE.RepeatWrapping;
  crystalTex.anisotropy = maxAnisotropy;

  const crystalEmissiveTex = new THREE.CanvasTexture(crystalGlowCanvas);
  crystalEmissiveTex.colorSpace = THREE.SRGBColorSpace;
  crystalEmissiveTex.wrapS = THREE.RepeatWrapping;
  crystalEmissiveTex.wrapT = THREE.RepeatWrapping;
  crystalEmissiveTex.anisotropy = maxAnisotropy;

  return {
    podiumTex,
    podiumEmissiveTex,
    heliosTex,
    heliosEmissiveTex,
    crystalTex,
    crystalEmissiveTex,
  };
}

function createTowerLabelTexture(code: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 56;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#071226';
    ctx.fillRect(0, 0, 160, 56);
    ctx.strokeStyle = '#D9B471';
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 154, 50);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 28px "IBM Plex Mono", monospace';
    ctx.fillText(code, 80, 29);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGateBannerTexture(
  title: string,
  subtitle: string | undefined,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 680;
  canvas.height = 120;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#08142B';
    ctx.fillRect(0, 0, 680, 120);
    ctx.strokeStyle = '#F0D6A0';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 670, 110);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F3D89B';
    if (subtitle && subtitle.trim().length > 0) {
      ctx.font = '800 36px "Montserrat", sans-serif';
      ctx.fillText(title, 340, 44);
      ctx.fillStyle = '#38F2FF';
      ctx.font = '600 18px "Montserrat", sans-serif';
      ctx.fillText(subtitle, 340, 88);
    } else {
      ctx.font = '800 40px "Montserrat", sans-serif';
      ctx.fillText(title, 340, 61);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function tagSelectable(root: THREE.Object3D, item: SelectableMapItem, clickables: THREE.Object3D[]) {
  root.userData.selectableItem = item;
  root.traverse((obj) => {
    obj.userData.selectableItem = item;
    if ((obj as THREE.Mesh).isMesh) {
      obj.layers.enable(1);
    }
  });
  clickables.push(root);
}

/* ---------------- Architectural Geometry Helpers ---------------- */

/**
 * Curved cantilevered glass & champagne-gold pavilion matching the sweeping rib profile
 * of the 26 Commercial Districts in the Digital Commerce Square masterplan.
 */
function createCurvedDistrictAtriumGeometry(width: number, height: number, depth: number): THREE.ExtrudeGeometry {
  const halfD = depth / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-halfD, 0);
  shape.lineTo(halfD, 0);
  shape.lineTo(halfD * 0.94, height * 0.55);
  shape.quadraticCurveTo(halfD * 0.58, height * 1.04, 0, height);
  shape.quadraticCurveTo(-halfD * 0.58, height * 1.04, -halfD * 0.94, height * 0.55);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.22,
    bevelSize: 0.18,
    bevelSegments: 2,
  });
  geo.rotateY(Math.PI / 2);
  geo.translate(-width / 2, 0, 0);
  return geo;
}

/**
 * Organic flaring parametric Zaha-style crystal lattice Sky-Bridge spanning the Twin Canals
 * and Sovereign Commerce Promenade at Z = +40, -8, -56.
 */
function buildParametricSkyBridge(params: {
  zPos: number;
  goldMat: THREE.Material;
  crystalGlassMat: THREE.Material;
  neonCyanMat: THREE.Material;
  travertineMat: THREE.Material;
}): THREE.Group {
  const { zPos, goldMat, crystalGlassMat, neonCyanMat, travertineMat } = params;
  const bridge = new THREE.Group();
  bridge.position.set(0, 0, zPos);

  // Flared structural abutment piers seated neatly on outer promenade edges (±12.2)
  for (const sx of [-12.2, 12.2]) {
    const pier = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 1.45, 7.6, 8),
      goldMat,
    );
    pier.position.set(sx, 3.8, 0);
    bridge.add(pier);

    const pierGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.14, 8, 20),
      neonCyanMat,
    );
    pierGlowRing.rotation.x = Math.PI / 2;
    pierGlowRing.position.set(sx, 7.4, 0);
    bridge.add(pierGlowRing);
  }

  // Sweeping undulating deck spanning West District to East District (width 28)
  const deckSlab = new THREE.Mesh(new THREE.BoxGeometry(27.6, 0.42, 3.6), travertineMat);
  deckSlab.position.set(0, 7.5, 0);
  const deckNeonEdges = new THREE.Mesh(new THREE.BoxGeometry(28.0, 0.16, 3.9), neonCyanMat);
  deckNeonEdges.position.set(0, 7.28, 0);
  bridge.add(deckSlab, deckNeonEdges);

  // Sculptural flaring parametric lattice ribs arching upward at center over promenade
  const ribZOffsets = [-1.9, -0.7, 0.7, 1.9];
  ribZOffsets.forEach((rz, idx) => {
    const archPeak = idx === 1 || idx === 2 ? 12.2 : 10.6;
    const flare = idx === 0 || idx === 3 ? 1.55 : 0.75;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-13.8, 6.2, rz),
      new THREE.Vector3(-6.8, 9.6, rz * flare),
      new THREE.Vector3(0, archPeak, rz * (flare * 1.15)),
      new THREE.Vector3(6.8, 9.6, rz * flare),
      new THREE.Vector3(13.8, 6.2, rz),
    ]);
    const ribTube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 28, 0.19, 6, false),
      neonCyanMat,
    );
    bridge.add(ribTube);
  });

  // Central translucent vaulted crystal canopy dome over the promenade
  const canopyShell = new THREE.Mesh(
    new THREE.SphereGeometry(5.6, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.44),
    crystalGlassMat,
  );
  canopyShell.scale.set(2.2, 0.85, 0.92);
  canopyShell.position.set(0, 7.55, 0);
  const canopyWire = new THREE.Mesh(
    new THREE.SphereGeometry(5.68, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.44),
    new THREE.MeshBasicMaterial({ color: 0xd9be86, wireframe: true, transparent: true, opacity: 0.32 }),
  );
  canopyWire.scale.set(2.2, 0.85, 0.92);
  canopyWire.position.set(0, 7.55, 0);

  bridge.add(canopyShell, canopyWire);
  return bridge;
}

/**
 * 5 Distinct High-End Futuristic Skyscraper Archetypes for the 70 Flanking Towers.
 */
function buildFuturisticTowerMesh(params: {
  tower: IconicTower;
  heliosMat: THREE.Material;
  crystalMat: THREE.Material;
  podiumMat: THREE.Material;
  goldMat: THREE.Material;
  neonCyanMat: THREE.Material;
  conservatoryGlassMat: THREE.Material;
}): { group: THREE.Group; crownTopY: number } {
  const { tower, heliosMat, crystalMat, podiumMat, goldMat, neonCyanMat, conservatoryGlassMat } = params;
  const g = new THREE.Group();
  g.position.set(tower.x, 0, tower.z);

  const archetype = tower.indexOnSide % 5;
  const r = tower.width * 0.56;
  const h = tower.height;

  // Grounded Podium Base
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 1.15, r * 1.24, 4.8, 8),
    podiumMat,
  );
  plinth.position.y = 2.4;
  g.add(plinth);

  let crownTopY = h + 4.8;

  if (archetype === 0) {
    // Archetype 0: Faceted Diamond Diagrid Monolith
    const mainShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.78, r * 1.02, h * 0.78, 6),
      crystalMat,
    );
    mainShaft.position.y = 4.8 + (h * 0.78) / 2;
    const midNeck = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.92, r * 0.78, h * 0.14, 6),
      crystalMat,
    );
    midNeck.position.y = 4.8 + h * 0.78 + (h * 0.14) / 2;
    const crownCap = new THREE.Mesh(
      new THREE.ConeGeometry(r * 0.92, 8.5, 6),
      conservatoryGlassMat,
    );
    crownCap.position.y = 4.8 + h * 0.92 + 4.25;
    const diagGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.94, r * 0.8, h * 0.14 + 0.4, 6),
      new THREE.MeshBasicMaterial({ color: 0xd9be86, wireframe: true, transparent: true, opacity: 0.3 }),
    );
    diagGlow.position.copy(midNeck.position);
    crownTopY = 4.8 + h * 0.92 + 8.5;
    g.add(mainShaft, midNeck, crownCap, diagGlow);
  } else if (archetype === 1) {
    // Archetype 1: Aerodynamic Tapered Sail Wing (Curved Extrusion)
    const sailShape = new THREE.Shape();
    sailShape.moveTo(-r * 0.9, -r * 0.48);
    sailShape.quadraticCurveTo(0, -r * 0.95, r * 0.9, -r * 0.48);
    sailShape.quadraticCurveTo(r * 1.15, 0, r * 0.7, r * 0.65);
    sailShape.quadraticCurveTo(0, r * 0.95, -r * 0.9, r * 0.48);
    sailShape.closePath();

    const shaftGeo = new THREE.ExtrudeGeometry(sailShape, {
      depth: h * 0.88,
      bevelEnabled: true,
      bevelThickness: 0.4,
      bevelSize: 0.3,
      bevelSegments: 2,
    });
    shaftGeo.rotateX(-Math.PI / 2);
    const sailShaft = new THREE.Mesh(shaftGeo, heliosMat);
    sailShaft.position.y = 4.8;
    sailShaft.scale.set(1, 1, 0.85);

    const spireFin = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, 10.5, 4), goldMat);
    spireFin.position.y = 4.8 + h * 0.88 + 5.2;
    const finRib = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, h * 0.96, 6), neonCyanMat);
    finRib.position.set(tower.side === 'West' ? r * 0.75 : -r * 0.75, 4.8 + (h * 0.96) / 2, 0);
    crownTopY = 4.8 + h * 0.88 + 10.5;
    g.add(sailShaft, spireFin, finRib);
  } else if (archetype === 2) {
    // Archetype 2: Helical Twisted Multi-Tier Spire
    const tierCount = 5;
    const tierH = (h * 0.92) / tierCount;
    for (let t = 0; t < tierCount; t += 1) {
      const scale = 1 - t * 0.1;
      const tierMesh = new THREE.Mesh(
        new THREE.BoxGeometry(tower.width * scale, tierH, tower.depth * scale),
        t % 2 === 0 ? crystalMat : heliosMat,
      );
      tierMesh.position.y = 4.8 + t * tierH + tierH / 2;
      tierMesh.rotation.y = t * 0.24 * (tower.side === 'West' ? 1 : -1);
      g.add(tierMesh);

      const glowBelt = new THREE.Mesh(
        new THREE.BoxGeometry(tower.width * scale + 0.25, 0.26, tower.depth * scale + 0.25),
        neonCyanMat,
      );
      glowBelt.position.y = 4.8 + (t + 1) * tierH;
      glowBelt.rotation.y = tierMesh.rotation.y;
      g.add(glowBelt);
    }
    crownTopY = 4.8 + h * 0.92;
  } else if (archetype === 3) {
    // Archetype 3: Twin-Blade Skybridge Cathedral
    const bladeH = h * 0.9;
    const bladeW = tower.width * 0.42;
    for (const bx of [-bladeW * 0.8, bladeW * 0.8]) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(bladeW, bladeH, tower.depth * 0.92),
        crystalMat,
      );
      blade.position.set(bx, 4.8 + bladeH / 2, 0);
      g.add(blade);
    }
    const skyBridge = new THREE.Mesh(
      new THREE.BoxGeometry(tower.width * 1.15, 2.6, tower.depth * 0.72),
      goldMat,
    );
    skyBridge.position.set(0, 4.8 + bladeH * 0.74, 0);
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), neonCyanMat);
    beacon.position.set(0, 4.8 + bladeH + 2.2, 0);
    crownTopY = 4.8 + bladeH + 3.5;
    g.add(skyBridge, beacon);
  } else {
    // Archetype 4: Sovereign Tapered Champagne Obelisk
    const lowerShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.84, r * 1.05, h * 0.56, 4),
      heliosMat,
    );
    lowerShaft.rotation.y = Math.PI / 4;
    lowerShaft.position.y = 4.8 + (h * 0.56) / 2;

    const upperShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.48, r * 0.78, h * 0.36, 4),
      heliosMat,
    );
    upperShaft.rotation.y = Math.PI / 4;
    upperShaft.position.y = 4.8 + h * 0.56 + (h * 0.36) / 2;

    const goldRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.72, 0.3, 8, 24), goldMat);
    goldRing.rotation.x = Math.PI / 2;
    goldRing.position.y = 4.8 + h * 0.92;

    const needle = new THREE.Mesh(new THREE.ConeGeometry(r * 0.25, 9.2, 4), goldMat);
    needle.rotation.y = Math.PI / 4;
    needle.position.y = 4.8 + h * 0.92 + 4.6;
    crownTopY = 4.8 + h * 0.92 + 9.2;
    g.add(lowerShaft, upperShaft, goldRing, needle);
  }

  // Luminous Apex Beacon Orb on tallest observation towers
  if (tower.observationDeck) {
    const deckHalo = new THREE.Mesh(
      new THREE.TorusGeometry(r * 0.65, 0.22, 8, 24),
      neonCyanMat,
    );
    deckHalo.rotation.x = Math.PI / 2;
    deckHalo.position.y = crownTopY - 2.2;
    g.add(deckHalo);
  }

  return { group: g, crownTopY };
}

function getDistrictCrownKind(letter: string): 'runway' | 'prism' | 'aero' | 'lattice' | 'conservatory' | 'lantern' {
  if ('APSTUV'.includes(letter)) return 'runway';
  if ('BQR'.includes(letter)) return 'prism';
  if ('CFO'.includes(letter)) return 'aero';
  if ('EK'.includes(letter)) return 'lattice';
  if ('DHIJNW'.includes(letter)) return 'conservatory';
  return 'lantern';
}

function createDistrictLetterMedallionTexture(letter: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0B1B3A';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#D9B471';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 120, 120);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F3D89B';
    ctx.font = '800 68px "Montserrat", sans-serif';
    ctx.fillText(letter, 64, 66);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Glorified Multi-Tier Symmetrical Pavilion for Each of the 26 Districts (A-Z):
 * Bilaterally mirrored across X=0 (mirrorSign: -1 West, +1 East) with stepped waterfront terrace,
 * recessed bronze colonnade arcade, curved glass atrium with arched champagne ribs, green rooftop garden,
 * thematic sculptural crown, and crisp readable District Crest totem.
 */
/**
 * Generates merged 3D multi-branch tree wood geometry (root-flared trunk + primary & secondary limbs)
 * and irregular multi-lobed volumetric 3D foliage clusters positioned at each branch tip.
 * Zero flat planes, zero lollipop single spheres, renders hundreds of trees in 2 draw calls.
 */
function buildOrganicTreeGeometries(): {
  woodGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
} {
  const woodParts: THREE.BufferGeometry[] = [];
  const leafParts: THREE.BufferGeometry[] = [];

  const pushNormGeo = (target: THREE.BufferGeometry[], raw: THREE.BufferGeometry) => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const count = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    target.push(g);
    raw.dispose();
  };

  // Root-flared tapered main trunk (pivoted at bottom y = 0)
  const trunk = new THREE.CylinderGeometry(0.16, 0.34, 2.25, 9, 3);
  trunk.translate(0, 1.125, 0);
  pushNormGeo(woodParts, trunk);

  // Subtle surface buttress roots gripping travertine planter / turf
  for (let r = 0; r < 4; r++) {
    const ang = (r / 4) * Math.PI * 2 + 0.3;
    const root = new THREE.CylinderGeometry(0.08, 0.14, 0.55, 6);
    root.rotateZ(0.88);
    root.rotateY(ang);
    root.translate(Math.cos(ang) * 0.22, 0.16, Math.sin(ang) * 0.22);
    pushNormGeo(woodParts, root);
  }

  // 5 asymmetric angled primary boughs + branch-tip organic multi-lobed foliage clusters
  const branchTips: Array<{ pos: THREE.Vector3; rad: number }> = [
    { pos: new THREE.Vector3(0, 3.85, 0), rad: 1.05 },
  ];
  const branchSpecs = [
    { yaw: 0.2, tilt: 0.58, len: 1.65, yStart: 1.85, rad: 0.92 },
    { yaw: 1.48, tilt: 0.68, len: 1.72, yStart: 1.72, rad: 0.88 },
    { yaw: 2.74, tilt: 0.52, len: 1.55, yStart: 1.98, rad: 0.85 },
    { yaw: 4.02, tilt: 0.64, len: 1.68, yStart: 1.78, rad: 0.94 },
    { yaw: 5.26, tilt: 0.48, len: 1.45, yStart: 2.05, rad: 0.8 },
  ];

  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < branchSpecs.length; i++) {
    const b = branchSpecs[i];
    const dir = new THREE.Vector3(
      Math.cos(b.yaw) * Math.sin(b.tilt),
      Math.cos(b.tilt),
      Math.sin(b.yaw) * Math.sin(b.tilt),
    ).normalize();
    const start = new THREE.Vector3(0, b.yStart, 0);
    const end = start.clone().addScaledVector(dir, b.len);
    const mid = start.clone().addScaledVector(dir, b.len * 0.5);

    const limb = new THREE.CylinderGeometry(0.055, 0.13, b.len, 7);
    const quat = new THREE.Quaternion().setFromUnitVectors(up, dir);
    limb.applyQuaternion(quat);
    limb.translate(mid.x, mid.y, mid.z);
    pushNormGeo(woodParts, limb);

    branchTips.push({ pos: end, rad: b.rad });

    // Secondary twig forking upward for realistic crown silhouette
    const subYaw = b.yaw + (i % 2 === 0 ? 0.55 : -0.55);
    const subTilt = Math.max(0.25, b.tilt - 0.28);
    const subDir = new THREE.Vector3(
      Math.cos(subYaw) * Math.sin(subTilt),
      Math.cos(subTilt),
      Math.sin(subYaw) * Math.sin(subTilt),
    ).normalize();
    const subStart = start.clone().addScaledVector(dir, b.len * 0.52);
    const subLen = b.len * 0.58;
    const subMid = subStart.clone().addScaledVector(subDir, subLen * 0.5);
    const subEnd = subStart.clone().addScaledVector(subDir, subLen);
    const subLimb = new THREE.CylinderGeometry(0.032, 0.06, subLen, 6);
    subLimb.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, subDir));
    subLimb.translate(subMid.x, subMid.y, subMid.z);
    pushNormGeo(woodParts, subLimb);
    branchTips.push({ pos: subEnd, rad: b.rad * 0.72 });
  }

  // Organic perturbed 3D foliage sub-clusters at every branch tip (no flat cards, no perfect spheres)
  branchTips.forEach((tip, tIdx) => {
    const cluster = new THREE.DodecahedronGeometry(tip.rad, 1);
    const pos = cluster.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const vx = pos.getX(v);
      const vy = pos.getY(v);
      const vz = pos.getZ(v);
      const n =
        1.0 +
        0.16 * Math.sin(vx * 3.1 + tIdx * 1.7) +
        0.14 * Math.cos(vz * 2.9 - tIdx * 1.1) +
        0.08 * Math.sin(vy * 4.3);
      pos.setXYZ(v, vx * n * 1.12, vy * n * 0.78, vz * n * 1.08);
    }
    cluster.translate(tip.pos.x, tip.pos.y + 0.14, tip.pos.z);
    cluster.computeVertexNormals();
    pushNormGeo(leafParts, cluster);
  });

  const woodGeo = mergeGeometries(woodParts, false);
  const foliageGeo = mergeGeometries(leafParts, false);
  woodParts.forEach((g) => g.dispose());
  leafParts.forEach((g) => g.dispose());

  if (!woodGeo || !foliageGeo) {
    throw new Error('Failed to merge procedural 3D tree geometries');
  }
  return { woodGeo, foliageGeo };
}

function buildDistrictPavilionGroup(params: {
  lot: MappedDistrictLot3D;
  hasSio: boolean;
  statusColor: number;
  maxAnisotropy: number;
  podiumFacadeMat: THREE.Material;
  travertineDeckMat: THREE.Material;
  granitePlinthMat: THREE.Material;
  parkTurfMat: THREE.Material;
  goldTrimMat: THREE.Material;
  neonCyanMat: THREE.Material;
  conservatoryTealMat: THREE.Material;
  conservatoryGoldMat: THREE.Material;
  signageMats: THREE.MeshStandardMaterial[];
  texturesToDispose: THREE.Texture[];
}): THREE.Group {
  const {
    lot,
    hasSio,
    statusColor,
    maxAnisotropy,
    podiumFacadeMat,
    travertineDeckMat,
    granitePlinthMat,
    parkTurfMat,
    goldTrimMat,
    neonCyanMat,
    conservatoryTealMat,
    conservatoryGoldMat,
    signageMats,
    texturesToDispose,
  } = params;

  const mirrorSign = lot.slot.side === 'West' ? -1 : 1; // -1 West wing, +1 East wing
  const innerEdgeX = -mirrorSign * (lot.width * 0.49); // Faces X=0 Promenade
  const outerShoulderX = mirrorSign * (lot.width * 0.34); // Faces Flanking Towers

  const lotGroup = new THREE.Group();
  lotGroup.position.set(lot.x, 0, lot.z);

  // 1. Stepped Granite Waterfront Plinth + Promenade Grand Steps
  const basePlinth = new THREE.Mesh(
    new THREE.BoxGeometry(lot.width, 0.56, lot.depth * 0.96),
    granitePlinthMat,
  );
  basePlinth.position.set(0, 0.28, 0);
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;
  lotGroup.add(basePlinth);

  for (let s = 0; s < 3; s += 1) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(1.1 - s * 0.25, 0.16, lot.depth * 0.72),
      travertineDeckMat,
    );
    step.position.set(innerEdgeX - mirrorSign * (0.35 + s * 0.32), 0.14 + (2 - s) * 0.14, 0);
    step.receiveShadow = true;
    lotGroup.add(step);
  }

  // 2. Ground-Floor Flagship Colonnade Arcade (recessed behind genuine 3D storefront glazing!)
  const recessedInteriorMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c1d,
    emissive: 0xdca85c,
    emissiveIntensity: 0.42,
    roughness: 0.65,
    metalness: 0.08,
  });
  signageMats.push(recessedInteriorMat);

  const groundHall = new THREE.Mesh(
    new THREE.BoxGeometry(lot.width * 0.72, 1.88, lot.depth * 0.86),
    podiumFacadeMat,
  );
  groundHall.position.set(mirrorSign * 3.8, 1.5, 0);
  groundHall.castShadow = true;
  groundHall.receiveShadow = true;
  lotGroup.add(groundHall);

  // Recessed warm-lit luxury boutique interior cavity behind real 3D transparent glass windows
  const frontFaceX = innerEdgeX + mirrorSign * 0.45;
  const interiorBackWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.86, lot.depth * 0.84),
    recessedInteriorMat,
  );
  interiorBackWall.position.set(frontFaceX + mirrorSign * 2.95, 1.49, 0);
  lotGroup.add(interiorBackWall);

  // Real 3D storefront display plinths & minimalist sculpture accents inside the recessed glass bay
  const plinthMat = travertineDeckMat;
  for (const dz of [-lot.depth * 0.27, lot.depth * 0.27]) {
    const displayPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.85), plinthMat);
    displayPlinth.position.set(frontFaceX + mirrorSign * 0.82, 0.84, dz);
    lotGroup.add(displayPlinth);
    const displaySculpture = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), goldTrimMat);
    displaySculpture.position.set(frontFaceX + mirrorSign * 0.82, 1.38, dz);
    lotGroup.add(displaySculpture);
  }

  // Genuine 3D transparent low-iron reflective storefront glass panes (left & right of grand double doors)
  const bayWidth = lot.depth * 0.3;
  for (const dz of [-lot.depth * 0.26, lot.depth * 0.26]) {
    const glassPane = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.72, bayWidth),
      conservatoryTealMat,
    );
    glassPane.position.set(frontFaceX + mirrorSign * 0.08, 1.42, dz);
    lotGroup.add(glassPane);
  }

  // Vertical brushed-bronze structural mullions & horizontal transom rail framing every storefront bay
  const mullionPositionsZ = [-lot.depth * 0.41, -lot.depth * 0.26, -lot.depth * 0.11, lot.depth * 0.11, lot.depth * 0.26, lot.depth * 0.41];
  for (const mz of mullionPositionsZ) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.88, 0.12), goldTrimMat);
    mullion.position.set(frontFaceX, 1.5, mz);
    mullion.castShadow = true;
    lotGroup.add(mullion);
  }
  const transom = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, lot.depth * 0.84), goldTrimMat);
  transom.position.set(frontFaceX, 2.38, 0);
  lotGroup.add(transom);

  // Grand double-door entrance portal with protruding travertine architrave & brushed-brass push-bars
  for (const doorSide of [-1, 1]) {
    const doorPane = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 1.78, 0.88),
      conservatoryGoldMat,
    );
    doorPane.position.set(frontFaceX + mirrorSign * 0.06, 1.45, doorSide * 0.48);
    lotGroup.add(doorPane);

    const handleBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8),
      goldTrimMat,
    );
    handleBar.position.set(frontFaceX - mirrorSign * 0.04, 1.32, doorSide * 0.14);
    lotGroup.add(handleBar);
  }
  for (const frameZ of [-1.05, 1.05]) {
    const doorJamb = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.98, 0.22), travertineDeckMat);
    doorJamb.position.set(frontFaceX - mirrorSign * 0.05, 1.54, frameZ);
    doorJamb.castShadow = true;
    lotGroup.add(doorJamb);
  }

  // Sculpted flanking travertine planter urns with genuine 3D sculpted olive/boxwood shrubs
  for (const pz of [-lot.depth * 0.17, lot.depth * 0.17]) {
    const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.56, 10), travertineDeckMat);
    urn.position.set(innerEdgeX - mirrorSign * 0.42, 0.32, pz);
    urn.castShadow = true;
    lotGroup.add(urn);
    const shrubMat = new THREE.MeshStandardMaterial({ color: 0x2f5e36, roughness: 0.86, metalness: 0.02 });
    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), shrubMat);
    shrub.scale.set(1.0, 1.18, 1.0);
    shrub.position.set(innerEdgeX - mirrorSign * 0.42, 0.86, pz);
    shrub.castShadow = true;
    lotGroup.add(shrub);
  }

  // Crisp Travertine Colonnade Piers flanking North/South Facades symmetrically
  const colCount = 6;
  for (let c = 0; c < colCount; c += 1) {
    const cx = -lot.width * 0.41 + (c / (colCount - 1)) * (lot.width * 0.82);
    for (const cz of [-lot.depth * 0.445, lot.depth * 0.445]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.05, 0.42), travertineDeckMat);
      pier.position.set(cx, 1.56, cz);
      pier.castShadow = true;
      lotGroup.add(pier);
    }
  }

  // Grand Sovereign Canal Portico Canopy + cantilevered glass awning with slender tension rods
  const porticoCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.24, lot.depth * 0.54),
    goldTrimMat,
  );
  porticoCanopy.position.set(innerEdgeX - mirrorSign * 0.35, 2.48, 0);
  porticoCanopy.castShadow = true;
  lotGroup.add(porticoCanopy);

  const awningGlass = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.06, lot.depth * 0.5),
    conservatoryTealMat,
  );
  awningGlass.position.set(innerEdgeX - mirrorSign * 0.35, 2.34, 0);
  lotGroup.add(awningGlass);

  for (const pz of [-lot.depth * 0.22, lot.depth * 0.22]) {
    const porticoPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.28, 2.05, 10),
      goldTrimMat,
    );
    porticoPillar.position.set(innerEdgeX - mirrorSign * 0.85, 1.48, pz);
    porticoPillar.castShadow = true;
    lotGroup.add(porticoPillar);
  }

  // 3. Curved Vaulted Glass Atrium Shell + Mezzanine Cornice Deck (y = 2.35 .. 4.9)
  const terraceDeck = new THREE.Mesh(
    new THREE.BoxGeometry(lot.width * 0.94, 0.26, lot.depth * 0.88),
    travertineDeckMat,
  );
  terraceDeck.position.set(0, 2.46, 0);
  terraceDeck.castShadow = true;
  terraceDeck.receiveShadow = true;
  lotGroup.add(terraceDeck);

  const atriumGeo = createCurvedDistrictAtriumGeometry(lot.width * 0.84, 2.25, lot.depth * 0.78);
  const atriumMesh = new THREE.Mesh(atriumGeo, podiumFacadeMat);
  atriumMesh.position.set(mirrorSign * 0.4, 2.58, 0);
  atriumMesh.castShadow = true;
  atriumMesh.receiveShadow = true;
  lotGroup.add(atriumMesh);

  // 3 Arched Champagne-Gold Structural Vault Ribs spanning the Pavilion
  for (const rx of [-lot.width * 0.34, 0, lot.width * 0.34]) {
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rx, 2.58, -lot.depth * 0.38),
      new THREE.Vector3(rx, 4.45, -lot.depth * 0.19),
      new THREE.Vector3(rx, 4.95, 0),
      new THREE.Vector3(rx, 4.45, lot.depth * 0.19),
      new THREE.Vector3(rx, 2.58, lot.depth * 0.38),
    ]);
    const ribMesh = new THREE.Mesh(
      new THREE.TubeGeometry(ribCurve, 18, 0.18, 6, false),
      goldTrimMat,
    );
    ribMesh.position.x = mirrorSign * 0.4;
    lotGroup.add(ribMesh);
  }

  // 4. Lush Green Rooftop Podium Garden Terraces (matching realistic architectural rendering)
  const roofGardenBed = new THREE.Mesh(
    new THREE.BoxGeometry(lot.width * 0.74, 0.28, lot.depth * 0.34),
    parkTurfMat,
  );
  roofGardenBed.position.set(mirrorSign * 0.4, 4.86, 0);
  roofGardenBed.receiveShadow = true;
  lotGroup.add(roofGardenBed);

  // Symmetrical Perimeter Hedges / Planters on Mezzanine Shoulders
  for (const hz of [-lot.depth * 0.39, lot.depth * 0.39]) {
    const planterStrip = new THREE.Mesh(
      new THREE.BoxGeometry(lot.width * 0.82, 0.24, 0.55),
      parkTurfMat,
    );
    planterStrip.position.set(0, 2.7, hz);
    lotGroup.add(planterStrip);
  }

  // 5. Glorified District-Specific Architectural Crown (Mirrored Symmetrically West <-> East)
  const crownKind = getDistrictCrownKind(lot.slot.letter);
  const crownCenter = new THREE.Group();
  crownCenter.position.set(-mirrorSign * 1.4, 5.0, 0);

  if (crownKind === 'runway') {
    // Fashion / Footwear / Apparel: Swept Glass Runway Skylight Spine + Twin Gold Arches
    const spine = new THREE.Mesh(new THREE.BoxGeometry(lot.width * 0.42, 0.85, 2.2), conservatoryGoldMat);
    spine.position.y = 0.42;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(lot.width * 0.46, 0.16, 0.28), goldTrimMat);
    ridge.position.y = 0.92;
    crownCenter.add(spine, ridge);
  } else if (crownKind === 'prism') {
    // Jewellery, Horology & Optical: Faceted Crystal Rotunda Skylight
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.7, 0.32, 8), goldTrimMat);
    bezel.position.y = 0.16;
    const prism = new THREE.Mesh(new THREE.OctahedronGeometry(1.75, 0), conservatoryTealMat);
    prism.scale.set(1.2, 0.82, 1.2);
    prism.position.y = 1.05;
    crownCenter.add(bezel, prism);
  } else if (crownKind === 'aero') {
    // Sports, Outdoor & Automotive: Swept Cantilevered Wing Fin Canopy
    const wing = new THREE.Mesh(new THREE.BoxGeometry(lot.width * 0.46, 0.24, 3.1), goldTrimMat);
    wing.position.set(0, 0.95, 0);
    wing.rotation.z = mirrorSign * 0.12;
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.65, 1.1, 6), travertineDeckMat);
    pylon.position.y = 0.48;
    const edgeLight = new THREE.Mesh(new THREE.BoxGeometry(lot.width * 0.44, 0.12, 0.18), neonCyanMat);
    edgeLight.position.set(0, 1.08, 1.45);
    edgeLight.rotation.z = mirrorSign * 0.12;
    crownCenter.add(pylon, wing, edgeLight);
  } else if (crownKind === 'lattice') {
    // Tech, Electronics & Entertainment: Parametric Crystal Meridian Halo
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.18, 8, 24), neonCyanMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.85;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.85, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      conservatoryTealMat,
    );
    dome.position.y = 0.05;
    crownCenter.add(dome, ring);
  } else if (crownKind === 'conservatory') {
    // Dining, Cafés, Beauty, Wellness, Hospitality, Sustainable: Glass Conservatory Cupola
    const cupola = new THREE.Mesh(
      new THREE.SphereGeometry(2.25, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
      conservatoryGoldMat,
    );
    cupola.scale.set(1.35, 0.85, 0.95);
    const frameRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.16, 8, 24), goldTrimMat);
    frameRing.rotation.x = Math.PI / 2;
    frameRing.scale.set(1.35, 0.95, 1);
    frameRing.position.y = 0.12;
    crownCenter.add(cupola, frameRing);
  } else {
    // Art, Home/Interior, Kids, Education, Pets, Specialty: Clerestory Gallery Lantern
    const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.72, 3.2), travertineDeckMat);
    base.position.y = 0.36;
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.82, 2.4), conservatoryGoldMat);
    lantern.position.y = 1.05;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.2, 2.8), goldTrimMat);
    cap.position.y = 1.52;
    crownCenter.add(base, lantern, cap);
  }
  lotGroup.add(crownCenter);

  // 6. Crisp Elevated District Crest Totem on Outer Shoulder + Canal Letter Medallion
  const plaqueTex = createDistrictPlaqueTexture(lot, hasSio, maxAnisotropy);
  texturesToDispose.push(plaqueTex);
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    emissive: 0xffffff,
    emissiveMap: plaqueTex,
    emissiveIntensity: 0.14,
    roughness: 0.45,
    metalness: 0.18,
  });
  signageMats.push(plaqueMat);

  const crestStand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 2.2, 8), goldTrimMat);
  crestStand.position.set(outerShoulderX, 4.9, 0.4);
  lotGroup.add(crestStand);

  const plaqueMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(lot.width * 0.42, lot.depth * 0.42),
    plaqueMat,
  );
  plaqueMesh.rotation.x = -Math.PI / 2 + 0.56;
  plaqueMesh.position.set(outerShoulderX, 6.25, 0.75);
  lotGroup.add(plaqueMesh);

  // Canal-facing Portico Letter Crest Medallion
  const medalTex = createDistrictLetterMedallionTexture(lot.slot.letter, maxAnisotropy);
  texturesToDispose.push(medalTex);
  const medalMat = new THREE.MeshStandardMaterial({
    map: medalTex,
    emissive: 0xffffff,
    emissiveMap: medalTex,
    emissiveIntensity: 0.18,
    roughness: 0.38,
    metalness: 0.25,
    side: THREE.DoubleSide,
  });
  signageMats.push(medalMat);
  const medal = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), medalMat);
  medal.position.set(innerEdgeX - mirrorSign * 0.95, 3.15, 0);
  medal.rotation.y = mirrorSign === -1 ? Math.PI / 2 : -Math.PI / 2;
  lotGroup.add(medal);

  // Subtle architectural status curb outline (crisp & thin, zero neon flood)
  const perimeterGlow = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(lot.width + 0.18, 0.6, lot.depth * 0.96 + 0.18)),
    new THREE.LineBasicMaterial({ color: statusColor, transparent: true, opacity: 0.78 }),
  );
  perimeterGlow.position.y = 0.31;
  lotGroup.add(perimeterGlow);

  return lotGroup;
}

/* ---------------- Atmospheric Lighting Synchronization ---------------- */

export function applyParkTimeOfDayAtmosphere(params: {
  mode: ParkTimeOfDay;
  scene: THREE.Scene;
  rig: TimeOfDayLightingRig;
  groups: SceneLayerGroups;
  renderer?: THREE.WebGLRenderer;
}) {
  const { mode, scene, rig, groups, renderer } = params;

  if (mode === 'day') {
    // Rich Editorial Architectural Daylight (deep shadows, warm sunlit stone, saturated paint & foliage, zero milky washout)
    scene.background = new THREE.Color(0x88b4dc);
    scene.fog = new THREE.FogExp2(0xa5c3de, 0.00068);
    scene.environmentIntensity = 0.46;
    if (renderer) renderer.toneMappingExposure = 0.78;
    groups.skyDomeMat.uniforms.topColor.value.setHex(0x2a66ad);
    groups.skyDomeMat.uniforms.midColor.value.setHex(0x6da3d8);
    groups.skyDomeMat.uniforms.horizonColor.value.setHex(0xc4dcf0);
    groups.skyDomeMat.uniforms.bottomColor.value.setHex(0x254432);
    groups.starsPoints.visible = false;
    rig.hemiLight.color.setHex(0xd4e8ff);
    rig.hemiLight.groundColor.setHex(0x1f3628);
    rig.hemiLight.intensity = 0.36;
    rig.keyLight.color.setHex(0xfff0d4);
    rig.keyLight.intensity = 2.25;
    rig.keyLight.position.set(112, 162, 114);
    rig.rimLight.color.setHex(0x529fd2);
    rig.rimLight.intensity = 0.22;
    groups.waterMat.color.setHex(0x115f78);
    groups.waterMat.emissive.setHex(0x021b26);
    groups.waterMat.emissiveIntensity = 0.04;
    groups.conservatoryGoldMat.emissiveIntensity = 0.03;
    groups.conservatoryTealMat.emissiveIntensity = 0.04;
    groups.podiumFacadeMat.emissiveIntensity = 0.03;
    groups.heliosShaftMat.emissiveIntensity = 0.03;
    groups.crystalShaftMat.emissiveIntensity = 0.04;
    groups.neonCyanMat.emissiveIntensity = 0.06;
    groups.goldTrimMat.emissiveIntensity = 0.01;
    groups.signageMats.forEach((m) => {
      m.emissiveIntensity = 0.02;
    });
    groups.groundMat.color.setHex(0x7d8a96);
  } else if (mode === 'sunset') {
    scene.background = new THREE.Color(0x201833);
    scene.fog = new THREE.FogExp2(0x2c203c, 0.00088);
    scene.environmentIntensity = 0.56;
    if (renderer) renderer.toneMappingExposure = 0.86;
    groups.skyDomeMat.uniforms.topColor.value.setHex(0x111330);
    groups.skyDomeMat.uniforms.midColor.value.setHex(0x412954);
    groups.skyDomeMat.uniforms.horizonColor.value.setHex(0xd47c50);
    groups.skyDomeMat.uniforms.bottomColor.value.setHex(0x0b1424);
    groups.starsPoints.visible = true;
    rig.hemiLight.color.setHex(0xe8b584);
    rig.hemiLight.groundColor.setHex(0x142030);
    rig.hemiLight.intensity = 0.44;
    rig.keyLight.color.setHex(0xff9650);
    rig.keyLight.intensity = 1.65;
    rig.keyLight.position.set(-145, 58, 128);
    rig.rimLight.color.setHex(0x2c8fb8);
    rig.rimLight.intensity = 0.36;
    groups.waterMat.color.setHex(0x0a4d64);
    groups.waterMat.emissive.setHex(0x043244);
    groups.waterMat.emissiveIntensity = 0.16;
    groups.conservatoryGoldMat.emissiveIntensity = 0.22;
    groups.conservatoryTealMat.emissiveIntensity = 0.2;
    groups.podiumFacadeMat.emissiveIntensity = 0.22;
    groups.heliosShaftMat.emissiveIntensity = 0.18;
    groups.crystalShaftMat.emissiveIntensity = 0.2;
    groups.neonCyanMat.emissiveIntensity = 0.32;
    groups.goldTrimMat.emissiveIntensity = 0.04;
    groups.signageMats.forEach((m) => {
      m.emissiveIntensity = 0.14;
    });
    groups.groundMat.color.setHex(0x555d72);
  } else {
    // Calibrated Architectural Twilight (deep moody contrast, zero glare, selective interior glow)
    scene.background = new THREE.Color(0x060d1f);
    scene.fog = new THREE.FogExp2(0x081024, 0.00095);
    scene.environmentIntensity = 0.48;
    if (renderer) renderer.toneMappingExposure = 0.84;
    groups.skyDomeMat.uniforms.topColor.value.setHex(0x040817);
    groups.skyDomeMat.uniforms.midColor.value.setHex(0x101d40);
    groups.skyDomeMat.uniforms.horizonColor.value.setHex(0x47324b);
    groups.skyDomeMat.uniforms.bottomColor.value.setHex(0x040a18);
    groups.starsPoints.visible = true;
    rig.hemiLight.color.setHex(0x8fa6ce);
    rig.hemiLight.groundColor.setHex(0x060e1e);
    rig.hemiLight.intensity = 0.38;
    rig.keyLight.color.setHex(0xf4dab0);
    rig.keyLight.intensity = 0.92;
    rig.keyLight.position.set(92, 168, 118);
    rig.rimLight.color.setHex(0x2482ab);
    rig.rimLight.intensity = 0.32;
    groups.waterMat.color.setHex(0x05435a);
    groups.waterMat.emissive.setHex(0x032c40);
    groups.waterMat.emissiveIntensity = 0.24;
    groups.conservatoryGoldMat.emissiveIntensity = 0.3;
    groups.conservatoryTealMat.emissiveIntensity = 0.32;
    groups.podiumFacadeMat.emissiveIntensity = 0.34;
    groups.heliosShaftMat.emissiveIntensity = 0.3;
    groups.crystalShaftMat.emissiveIntensity = 0.32;
    groups.neonCyanMat.emissiveIntensity = 0.45;
    groups.goldTrimMat.emissiveIntensity = 0.04;
    groups.signageMats.forEach((m) => {
      m.emissiveIntensity = 0.18;
    });
    groups.groundMat.color.setHex(0x3f4e66);
  }
}

/* ---------------- Main High-End Realistic Scene Builder ---------------- */

export function buildCommerceSquareScene(params: {
  scene: THREE.Scene;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
  spaces: RetailSpaceUnit[];
  sios: RetailClientSio[];
  sessions: SioBusinessSession[];
  leads: AutonomousLeadInvite[];
}): SceneLayerGroups {
  const { scene, maxAnisotropy, isSoftwareGl, spaces, sios, sessions, leads } = params;
  const texturesToDispose: THREE.Texture[] = [];
  const signageMats: THREE.MeshStandardMaterial[] = [];
  const clickables: THREE.Object3D[] = [];
  const animatedFountains: THREE.Mesh[] = [];
  const animatedSculptures: THREE.Group[] = [];
  const animatedBalloons: SceneLayerGroups['animatedBalloons'] = [];
  const animatedHoverPods: SceneLayerGroups['animatedHoverPods'] = [];
  const animatedArcOrbs: SceneLayerGroups['animatedArcOrbs'] = [];

  const waterNormalTex = createWaterNormalMap(maxAnisotropy);
  const groundTex = createHorizonGroundTexture(maxAnisotropy);
  const parkTurfTex = createParkTurfTexture(maxAnisotropy);
  const turfMaps = generateTurfMaps(maxAnisotropy, 10, 12);
  const promenadePbr = generateLuxuryPromenadePbr(maxAnisotropy);
  const travertinePbr = generateTravertinePbr(maxAnisotropy, 3, 2);
  if (travertinePbr.aoMap) travertinePbr.aoMap.channel = 0;
  const granitePbr = generateGranitePbr(maxAnisotropy, 3, 2);
  const brushedBronzeMaps = generateBrushedMetalMaps(maxAnisotropy);
  const podiumPbr = generateFacadePbrSet('podium', maxAnisotropy);
  const heliosPbr = generateFacadePbrSet('helios', maxAnisotropy);
  const crystalPbr = generateFacadePbrSet('crystal', maxAnisotropy);
  const wordmarkTex = createCommerceSquareWordmarkTexture(maxAnisotropy);

  texturesToDispose.push(
    waterNormalTex,
    groundTex,
    parkTurfTex,
    turfMaps.normalMap,
    turfMaps.roughnessMap,
    promenadePbr.map,
    promenadePbr.normalMap,
    promenadePbr.roughnessMap,
    travertinePbr.map,
    travertinePbr.normalMap,
    travertinePbr.roughnessMap,
    granitePbr.map,
    granitePbr.normalMap,
    granitePbr.roughnessMap,
    brushedBronzeMaps.normalMap,
    brushedBronzeMaps.roughnessMap,
    podiumPbr.map,
    podiumPbr.normalMap,
    podiumPbr.roughnessMap,
    heliosPbr.map,
    heliosPbr.normalMap,
    heliosPbr.roughnessMap,
    crystalPbr.map,
    crystalPbr.normalMap,
    crystalPbr.roughnessMap,
    wordmarkTex,
  );
  if (promenadePbr.metalnessMap) texturesToDispose.push(promenadePbr.metalnessMap);
  if (travertinePbr.aoMap) texturesToDispose.push(travertinePbr.aoMap);
  if (podiumPbr.emissiveMap) texturesToDispose.push(podiumPbr.emissiveMap);
  if (podiumPbr.metalnessMap) texturesToDispose.push(podiumPbr.metalnessMap);
  if (heliosPbr.emissiveMap) texturesToDispose.push(heliosPbr.emissiveMap);
  if (heliosPbr.metalnessMap) texturesToDispose.push(heliosPbr.metalnessMap);
  if (crystalPbr.emissiveMap) texturesToDispose.push(crystalPbr.emissiveMap);
  if (crystalPbr.metalnessMap) texturesToDispose.push(crystalPbr.metalnessMap);

  // Sky Dome & Starfield
  const skyDomeMat = createSkyDomeShaderMaterial();
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(520, 32, 20), skyDomeMat);
  scene.add(skyDome);
  const starsPoints = createStarfield(280);
  scene.add(starsPoints);

  // Full Physically-Based Architectural Materials (Albedo + Normal + Roughness + Metalness + AO)
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.92,
    metalness: 0.06,
  });
  const parkTurfMat = new THREE.MeshStandardMaterial({
    map: parkTurfTex,
    normalMap: turfMaps.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: turfMaps.roughnessMap,
    roughness: 1.0,
    metalness: 0.02,
  });
  const podiumFacadeMat = new THREE.MeshPhysicalMaterial({
    map: podiumPbr.map,
    normalMap: podiumPbr.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: podiumPbr.roughnessMap,
    metalnessMap: podiumPbr.metalnessMap,
    emissive: 0xffe0a0,
    emissiveMap: podiumPbr.emissiveMap,
    emissiveIntensity: 0.06,
    roughness: 1.0,
    metalness: 1.0,
    clearcoat: 0.55,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.35,
  });
  const heliosShaftMat = new THREE.MeshPhysicalMaterial({
    map: heliosPbr.map,
    normalMap: heliosPbr.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: heliosPbr.roughnessMap,
    metalnessMap: heliosPbr.metalnessMap,
    emissive: 0xffe4ad,
    emissiveMap: heliosPbr.emissiveMap,
    emissiveIntensity: 0.05,
    roughness: 1.0,
    metalness: 1.0,
    clearcoat: 0.88,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.45,
  });
  const crystalShaftMat = new THREE.MeshPhysicalMaterial({
    map: crystalPbr.map,
    normalMap: crystalPbr.normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: crystalPbr.roughnessMap,
    metalnessMap: crystalPbr.metalnessMap,
    emissive: 0x74d8f8,
    emissiveMap: crystalPbr.emissiveMap,
    emissiveIntensity: 0.06,
    roughness: 1.0,
    metalness: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.6,
  });
  const goldTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9b471,
    normalMap: brushedBronzeMaps.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: brushedBronzeMaps.roughnessMap,
    emissive: 0x3b2a10,
    emissiveIntensity: 0.02,
    roughness: 1.0,
    metalness: 0.94,
    anisotropy: 0.85,
    envMapIntensity: 1.45,
  });
  // Accent trim: warm champagne brass instead of bright cyan, for a restrained, high-end look.
  // (The name is kept so every existing use picks up the new finish.)
  const neonCyanMat = new THREE.MeshStandardMaterial({
    color: 0xc9a46a,
    emissive: 0x7a5524,
    emissiveIntensity: 0.12,
    roughness: 0.3,
    metalness: 0.88,
  });
  const travertineDeckMat = new THREE.MeshStandardMaterial({
    map: travertinePbr.map,
    normalMap: travertinePbr.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: travertinePbr.roughnessMap,
    aoMap: travertinePbr.aoMap,
    aoMapIntensity: 0.65,
    roughness: 1.0,
    metalness: 0.04,
    envMapIntensity: 0.95,
  });
  const granitePlinthMat = new THREE.MeshStandardMaterial({
    map: granitePbr.map,
    normalMap: granitePbr.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: granitePbr.roughnessMap,
    roughness: 1.0,
    metalness: 0.18,
    envMapIntensity: 1.25,
  });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c7890,
    emissive: 0x042632,
    emissiveIntensity: 0.08,
    normalMap: waterNormalTex,
    normalScale: new THREE.Vector2(0.58, 0.58),
    roughness: 0.06,
    metalness: 0.24,
    ior: 1.333,
    reflectivity: 0.96,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.65,
  });
  const conservatoryGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4dcac,
    emissive: 0x8f6c30,
    emissiveIntensity: 0.06,
    roughness: 0.12,
    metalness: 0.16,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.52 : 0.86,
    depthWrite: false,
  });
  const conservatoryTealMat = new THREE.MeshPhysicalMaterial({
    color: 0x72e6f5,
    emissive: 0x0a728a,
    emissiveIntensity: 0.08,
    roughness: 0.12,
    metalness: 0.15,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.48 : 0.84,
    depthWrite: false,
  });

  // 1. Expansive Horizon Ground Plane (shadow receiver)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(920, 920), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  ground.receiveShadow = true;
  scene.add(ground);

  // 2. Central Sovereign Commerce Promenade + Twin Rippled Waterways + Northern Water Rotunda
  const promenadeMat = new THREE.MeshStandardMaterial({
    map: promenadePbr.map,
    normalMap: promenadePbr.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: promenadePbr.roughnessMap,
    metalnessMap: promenadePbr.metalnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 1.3,
  });
  const promenade = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 232), promenadeMat);
  promenade.rotation.x = -Math.PI / 2;
  promenade.position.set(0, 0.04, 2);
  promenade.receiveShadow = true;
  scene.add(promenade);

  // Continuous solid travertine storefront esplanade sidewalks running flush beside every District A–Z
  for (const sx of [-8.9, 8.9]) {
    const esplanadeWalk = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 224),
      travertineDeckMat,
    );
    esplanadeWalk.rotation.x = -Math.PI / 2;
    esplanadeWalk.position.set(sx, 0.04, 0);
    esplanadeWalk.receiveShadow = true;
    scene.add(esplanadeWalk);
  }

  // Travertine stone canal footbridges connecting central promenade directly to flagship doors
  for (const bz of [96, 68, 32, 0, -32, -56, -88]) {
    for (const cx of [-6.05, 6.05]) {
      const bridge = new THREE.Mesh(
        new THREE.BoxGeometry(2.7, 0.14, 4.4),
        travertineDeckMat,
      );
      bridge.position.set(cx, 0.08, bz);
      bridge.castShadow = true;
      bridge.receiveShadow = true;
      scene.add(bridge);
    }
  }

  const wordmarkMat = new THREE.MeshStandardMaterial({
    map: wordmarkTex,
    emissive: 0xffffff,
    emissiveMap: wordmarkTex,
    emissiveIntensity: 0.06,
    roughness: 0.48,
    metalness: 0.12,
  });
  signageMats.push(wordmarkMat);
  const wordmarkMesh = new THREE.Mesh(new THREE.PlaneGeometry(26, 4.8), wordmarkMat);
  wordmarkMesh.rotation.x = -Math.PI / 2;
  wordmarkMesh.rotation.z = Math.PI / 2;
  wordmarkMesh.position.set(0, 0.06, 26);
  wordmarkMesh.receiveShadow = true;
  scene.add(wordmarkMesh);

  // Twin Luminous Cyan Canals + Crisp Curb Edges + Waterfall Weirs (flush between promenade ±4.7 and sidewalks ±7.2)
  for (const cx of [-6.05, 6.05]) {
    const canal = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 224), waterMat);
    canal.rotation.x = -Math.PI / 2;
    canal.position.set(cx, 0.03, 0);
    scene.add(canal);

    for (const edgeOffset of [-1.2, 1.2]) {
      const curbGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.14, 224),
        neonCyanMat,
      );
      curbGlow.position.set(cx + edgeOffset, 0.08, 0);
      scene.add(curbGlow);
    }

    for (let wz = 86; wz >= -86; wz -= 44) {
      const weirBar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.24, 0.5), travertineDeckMat);
      weirBar.position.set(cx, 0.14, wz);
      scene.add(weirBar);

      const foam = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.1, 0.3), neonCyanMat);
      foam.position.set(cx, 0.26, wz - 0.22);
      scene.add(foam);
    }
  }

  // Grand Northern Water Rotunda & Luminous Spire Fountain (Terminus of the Twin Canals)
  const rotundaGroup = new THREE.Group();
  rotundaGroup.position.set(0, 0, -104);
  const rotundaBasin = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 17.5, 0.45, 40), travertineDeckMat);
  rotundaBasin.position.y = 0.22;
  const rotundaWater = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 15.2, 0.5, 40), waterMat);
  rotundaWater.position.y = 0.28;
  const rotundaRing = new THREE.Mesh(new THREE.TorusGeometry(15.3, 0.26, 10, 48), neonCyanMat);
  rotundaRing.rotation.x = Math.PI / 2;
  rotundaRing.position.y = 0.55;

  // Sculpted Lathe Crystalline Spire Plume (matching central luminous water spire in hero render)
  const plumePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(3.8, 0.4),
    new THREE.Vector2(2.6, 5.2),
    new THREE.Vector2(1.4, 11.5),
    new THREE.Vector2(0.25, 16.2),
    new THREE.Vector2(0.0, 17.5),
  ];
  const waterSpire = new THREE.Mesh(new THREE.LatheGeometry(plumePts, 24), conservatoryTealMat);
  waterSpire.position.y = 0.5;
  const waterSpireCore = new THREE.Mesh(new THREE.ConeGeometry(1.1, 14.5, 16), neonCyanMat);
  waterSpireCore.position.y = 7.7;

  const rotundaRipple = new THREE.Mesh(
    new THREE.RingGeometry(4.8, 6.1, 36),
    new THREE.MeshBasicMaterial({ color: 0x72f8ff, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
  );
  rotundaRipple.rotation.x = -Math.PI / 2;
  rotundaRipple.position.y = 0.58;
  animatedFountains.push(rotundaRipple);

  rotundaGroup.add(rotundaBasin, rotundaWater, rotundaRing, waterSpire, waterSpireCore, rotundaRipple);
  scene.add(rotundaGroup);

  // Outer Boulevard Decks bordering the 70 Towers & Transitioning into the 2M Sq. Ft. Great Park
  for (const bx of [-41.5, 41.5]) {
    const outerWay = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 224),
      new THREE.MeshStandardMaterial({ color: 0x10203d, roughness: 0.72, metalness: 0.2 }),
    );
    outerWay.rotation.x = -Math.PI / 2;
    outerWay.position.set(bx, 0.02, 0);
    scene.add(outerWay);
  }

  // 3. 14 Commerce Transects
  const transectLabelsGroup = new THREE.Group();
  const crossBandMat = new THREE.MeshBasicMaterial({ color: 0x0f2144, transparent: true, opacity: 0.85 });
  const crossLineMat = new THREE.LineBasicMaterial({ color: 0x265b82, transparent: true, opacity: 0.65 });

  for (const tr of COMMERCE_TRANSECTS) {
    const band = new THREE.Mesh(new THREE.PlaneGeometry(142, 1.9), crossBandMat);
    band.rotation.x = -Math.PI / 2;
    band.position.set(0, 0.01, tr.z);
    scene.add(band);

    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-72, 0.02, tr.z),
      new THREE.Vector3(72, 0.02, tr.z),
    ]);
    scene.add(new THREE.Line(lineGeo, crossLineMat));

    if (tr.isMajor) {
      const eastTex = createTransectLabelTexture(tr.eastLabel, true, maxAnisotropy);
      const westTex = createTransectLabelTexture(tr.westLabel, true, maxAnisotropy);
      texturesToDispose.push(eastTex, westTex);

      const eastLabel = new THREE.Mesh(
        new THREE.PlaneGeometry(18, 3.2),
        new THREE.MeshBasicMaterial({ map: eastTex, transparent: true }),
      );
      eastLabel.rotation.x = -Math.PI / 2;
      eastLabel.position.set(84, 0.42, tr.z);
      transectLabelsGroup.add(eastLabel);

      const westLabel = new THREE.Mesh(
        new THREE.PlaneGeometry(18, 3.2),
        new THREE.MeshBasicMaterial({ map: westTex, transparent: true }),
      );
      westLabel.rotation.x = -Math.PI / 2;
      westLabel.position.set(-84, 0.42, tr.z);
      transectLabelsGroup.add(westLabel);
    }
  }
  scene.add(transectLabelsGroup);

  // 4. SURROUNDING 2,000,000 SQ. FT. GREAT PARK OF DIGITAL COMMERCE SQUARE (360° Ecological Belt)
  const parkGroup = new THREE.Group();

  // 4A. Continuous 360-Degree Emerald Botanical Park Perimeter (West, East, South, North)
  const westParkWing = new THREE.Mesh(new THREE.BoxGeometry(84, 0.34, 344), parkTurfMat);
  westParkWing.position.set(-116, 0.17, -6);
  westParkWing.receiveShadow = true;
  const eastParkWing = new THREE.Mesh(new THREE.BoxGeometry(84, 0.34, 344), parkTurfMat);
  eastParkWing.position.set(116, 0.17, -6);
  eastParkWing.receiveShadow = true;
  const southParkWing = new THREE.Mesh(new THREE.BoxGeometry(316, 0.34, 62), parkTurfMat);
  southParkWing.position.set(0, 0.17, 138);
  southParkWing.receiveShadow = true;
  const northParkWing = new THREE.Mesh(new THREE.BoxGeometry(316, 0.34, 78), parkTurfMat);
  northParkWing.position.set(0, 0.17, -148);
  northParkWing.receiveShadow = true;
  parkGroup.add(westParkWing, eastParkWing, southParkWing, northParkWing);

  // Sculpted Terraced Green Hills on Outer Park Flanks for depth & topography
  for (const [hx, hz, rx, rz, hScale] of [
    [-124, 32, 22, 34, 2.8],
    [-132, -62, 24, 38, 3.4],
    [124, 24, 22, 36, 2.8],
    [130, -56, 24, 40, 3.5],
    [-98, -146, 26, 24, 3.8],
    [98, -146, 26, 24, 3.8],
  ] as Array<[number, number, number, number, number]>) {
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      parkTurfMat,
    );
    hill.scale.set(rx, hScale, rz);
    hill.position.set(hx, 0.25, hz);
    hill.receiveShadow = true;
    parkGroup.add(hill);
  }

  // Winding Champagne-Gold Botanical Park Trails encircling the entire property
  const outerParkTrailCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-42, 0.44, 136),
      new THREE.Vector3(-96, 0.44, 128),
      new THREE.Vector3(-106, 0.44, 44),
      new THREE.Vector3(-98, 0.44, -42),
      new THREE.Vector3(-104, 0.44, -124),
      new THREE.Vector3(-48, 0.44, -158),
      new THREE.Vector3(48, 0.44, -158),
      new THREE.Vector3(104, 0.44, -124),
      new THREE.Vector3(98, 0.44, -42),
      new THREE.Vector3(106, 0.44, 44),
      new THREE.Vector3(96, 0.44, 128),
      new THREE.Vector3(42, 0.44, 136),
    ],
    true,
  );
  const trailRibbon = new THREE.Mesh(
    new THREE.TubeGeometry(outerParkTrailCurve, 140, 0.72, 6, true),
    goldTrimMat,
  );
  trailRibbon.scale.set(1, 0.16, 1);
  parkGroup.add(trailRibbon);

  // Meandering Luminous Turquoise Park Streams along West & East Great Park
  for (const side of [-1, 1]) {
    const streamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 48, 0.36, -138),
      new THREE.Vector3(side * 86, 0.36, -92),
      new THREE.Vector3(side * 94, 0.36, -12),
      new THREE.Vector3(side * 88, 0.36, 74),
      new THREE.Vector3(side * 34, 0.36, 122),
    ]);
    const streamMesh = new THREE.Mesh(
      new THREE.TubeGeometry(streamCurve, 64, 2.2, 6, false),
      waterMat,
    );
    streamMesh.scale.set(1, 0.08, 1);
    parkGroup.add(streamMesh);
  }

  // 4B. 5 Great Park Commercial Village Pavilions (GP, WQ, AC, EQ, WN) nestled inside the 2M sq. ft. Park
  const villageCoords: Array<[number, number, number]> = [
    [0, 144, 0xd9b471],      // GP · Grand Park Promenade Village (South Gardens)
    [-98, 22, 0x38f2ff],     // WQ · Waterfront Quarter (West Stream)
    [-98, -72, 0xe879a9],    // AC · Arts & Culture Village
    [98, 22, 0x5ce0a8],      // EQ · Eco-Retail & Innovation Quarter (East Grove)
    [98, -72, 0xf0d6a0],     // WN · Wellness & Sanctuary Village
  ];
  for (const [vx, vz, accentHex] of villageCoords) {
    const vGroup = new THREE.Group();
    vGroup.position.set(vx, 0.34, vz);
    const vDeck = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.2, 0.45, 24), travertineDeckMat);
    vDeck.position.y = 0.22;
    vDeck.receiveShadow = true;
    const vGlass = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.8, 3.2, 16), podiumFacadeMat);
    vGlass.position.y = 2.05;
    vGlass.castShadow = true;
    vGlass.receiveShadow = true;
    const vCanopy = new THREE.Mesh(new THREE.ConeGeometry(8.2, 2.2, 16), goldTrimMat);
    vCanopy.position.y = 4.75;
    vCanopy.castShadow = true;
    const vHalo = new THREE.Mesh(
      new THREE.TorusGeometry(6.6, 0.2, 8, 28),
      new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.24,
        roughness: 0.3,
      }),
    );
    vHalo.rotation.x = Math.PI / 2;
    vHalo.position.y = 3.65;
    vGroup.add(vDeck, vGlass, vCanopy, vHalo);
    parkGroup.add(vGroup);
  }

  // 4C. 3 Parametric Organic Crystalline Sky-Bridges spanning Promenade & Twin Canals (Z = +40, -8, -56)
  for (const bz of [40, -8, -56]) {
    parkGroup.add(
      buildParametricSkyBridge({
        zPos: bz,
        goldMat: goldTrimMat,
        crystalGlassMat: conservatoryTealMat,
        neonCyanMat,
        travertineMat: travertineDeckMat,
      }),
    );
  }

  // 4D. Monumental Southern Entrance Gate ("DIGITAL COMMERCE SQUARE") + Twin Reflection Fountains
  const meridianGateData = GATE_LANDMARKS[0];
  const meridianGroup = new THREE.Group();
  meridianGroup.position.set(0, 0, 122);

  // Sweeping Parabolic Brushed-Gold Entrance Arch
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-12.2, 0.2, 0),
    new THREE.Vector3(-10.2, 10.5, 0),
    new THREE.Vector3(-5.2, 18.2, 0),
    new THREE.Vector3(0, 20.6, 0),
    new THREE.Vector3(5.2, 18.2, 0),
    new THREE.Vector3(10.2, 10.5, 0),
    new THREE.Vector3(12.2, 0.2, 0),
  ]);
  const solarArch = new THREE.Mesh(
    new THREE.TubeGeometry(archCurve, 48, 1.15, 14, false),
    goldTrimMat,
  );
  solarArch.castShadow = true;
  solarArch.receiveShadow = true;
  const archInnerGlowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-10.9, 0.3, 0),
    new THREE.Vector3(-9.0, 9.8, 0),
    new THREE.Vector3(-4.5, 17.0, 0),
    new THREE.Vector3(0, 19.2, 0),
    new THREE.Vector3(4.5, 17.0, 0),
    new THREE.Vector3(9.0, 9.8, 0),
    new THREE.Vector3(10.9, 0.3, 0),
  ]);
  const archInnerGlow = new THREE.Mesh(
    new THREE.TubeGeometry(archInnerGlowCurve, 44, 0.22, 8, false),
    neonCyanMat,
  );
  meridianGroup.add(solarArch, archInnerGlow);

  // Monumental Entrance Gate Nameplate: DIGITAL COMMERCE SQUARE
  const gateBannerTex = createGateBannerTexture(
    'DIGITAL COMMERCE SQUARE',
    '',
    maxAnisotropy,
  );
  texturesToDispose.push(gateBannerTex);
  const gateBannerMat = new THREE.MeshStandardMaterial({
    map: gateBannerTex,
    emissive: 0xffffff,
    emissiveMap: gateBannerTex,
    emissiveIntensity: 0.18,
    roughness: 0.4,
    metalness: 0.15,
    side: THREE.DoubleSide,
  });
  signageMats.push(gateBannerMat);
  const gatePlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(21.5, 3.8),
    gateBannerMat,
  );
  gatePlaque.position.set(0, 18.2, 1.55);
  meridianGroup.add(gatePlaque);

  // Twin Luminous Circular Reflection Fountains flanking the Gate
  for (const fx of [-27.5, 27.5]) {
    const outerBasin = new THREE.Mesh(new THREE.CylinderGeometry(11.4, 12.0, 0.72, 36), travertineDeckMat);
    outerBasin.position.set(fx, 0.45, 0);
    const poolWater = new THREE.Mesh(new THREE.CylinderGeometry(10.4, 10.4, 0.8, 36), waterMat);
    poolWater.position.set(fx, 0.5, 0);
    const outerGlowRing = new THREE.Mesh(new THREE.TorusGeometry(10.5, 0.24, 8, 36), neonCyanMat);
    outerGlowRing.rotation.x = Math.PI / 2;
    outerGlowRing.position.set(fx, 0.94, 0);
    const innerGoldRing = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.18, 8, 32), goldTrimMat);
    innerGoldRing.rotation.x = Math.PI / 2;
    innerGoldRing.position.set(fx, 0.95, 0);
    const plume = new THREE.Mesh(
      new THREE.ConeGeometry(1.6, 8.8, 16),
      new THREE.MeshBasicMaterial({ color: 0x9ef9ff, transparent: true, opacity: 0.86 }),
    );
    plume.position.set(fx, 5.2, 0);
    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(3.6, 4.7, 32),
      new THREE.MeshBasicMaterial({ color: 0x38f2ff, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.set(fx, 0.98, 0);
    animatedFountains.push(ripple);
    meridianGroup.add(outerBasin, poolWater, outerGlowRing, innerGoldRing, plume, ripple);
  }
  tagSelectable(meridianGroup, { kind: 'gate', data: meridianGateData }, clickables);
  parkGroup.add(meridianGroup);

  // 4E. Northern Living Planet Conservatories + Starlight Lagoon Sanctuary
  const northParkData = GATE_LANDMARKS[1];
  const northParkGroup = new THREE.Group();
  northParkGroup.position.set(0, 0, -148);

  const starlightLagoon = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 0.46, 44), waterMat);
  starlightLagoon.scale.set(2.05, 1, 0.78);
  starlightLagoon.position.set(0, 0.32, 6);
  const lagoonGlowRing = new THREE.Mesh(new THREE.TorusGeometry(34.2, 0.3, 8, 56), neonCyanMat);
  lagoonGlowRing.rotation.x = Math.PI / 2;
  lagoonGlowRing.scale.set(2.05, 0.78, 1);
  lagoonGlowRing.position.set(0, 0.56, 6);

  const mainDome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    conservatoryGoldMat,
  );
  mainDome.position.set(0, 0.38, -16);
  const mainLattice = new THREE.Mesh(
    new THREE.SphereGeometry(20.25, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
    new THREE.MeshBasicMaterial({ color: 0xf4dcac, wireframe: true, transparent: true, opacity: 0.72 }),
  );
  mainLattice.position.copy(mainDome.position);

  for (const dx of [-27, 27]) {
    const wingDome = new THREE.Mesh(
      new THREE.SphereGeometry(12.5, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
      conservatoryTealMat,
    );
    wingDome.position.set(dx, 0.38, -14);
    const wingLattice = new THREE.Mesh(
      new THREE.SphereGeometry(12.75, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.54),
      new THREE.MeshBasicMaterial({ color: 0x5df6ff, wireframe: true, transparent: true, opacity: 0.72 }),
    );
    wingLattice.position.copy(wingDome.position);
    northParkGroup.add(wingDome, wingLattice);
  }

  const biosphereTex = createGateBannerTexture(
    'DIGITAL COMMERCE SQUARE',
    '',
    maxAnisotropy,
  );
  texturesToDispose.push(biosphereTex);
  const biosphereMat = new THREE.MeshStandardMaterial({
    map: biosphereTex,
    emissive: 0xffffff,
    emissiveMap: biosphereTex,
    emissiveIntensity: 0.14,
    roughness: 0.45,
    metalness: 0.12,
  });
  signageMats.push(biosphereMat);
  const biosphereSign = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 6.0),
    biosphereMat,
  );
  biosphereSign.rotation.x = -Math.PI / 2;
  biosphereSign.position.set(0, 0.62, 26);

  northParkGroup.add(starlightLagoon, lagoonGlowRing, mainDome, mainLattice, biosphereSign);
  tagSelectable(northParkGroup, { kind: 'gate', data: northParkData }, clickables);
  parkGroup.add(northParkGroup);

  // 4E-2. Waterfront Botanical Lagoon Archipelago on Outer Great Park Wings (matching luxury waterfront render)
  for (const side of [-1, 1]) {
    const lagoonBasin = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 0.38, 36), waterMat);
    lagoonBasin.scale.set(0.92, 1, 2.55);
    lagoonBasin.position.set(side * 128, 0.25, -18);
    lagoonBasin.receiveShadow = true;
    parkGroup.add(lagoonBasin);

    // 2 Lush Landscaped Botanical Islands connected by slender champagne footbridges
    for (const [iz, irx, irz] of [
      [-42, 10.5, 16],
      [12, 9.2, 14],
    ] as Array<[number, number, number]>) {
      const island = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1.12, 0.65, 20),
        parkTurfMat,
      );
      island.scale.set(irx, 1, irz);
      island.position.set(side * 128, 0.42, iz);
      island.receiveShadow = true;
      parkGroup.add(island);

      const bridgeSpan = new THREE.Mesh(
        new THREE.BoxGeometry(18, 0.28, 2.2),
        travertineDeckMat,
      );
      bridgeSpan.position.set(side * 116, 0.85, iz);
      bridgeSpan.castShadow = true;
      parkGroup.add(bridgeSpan);
    }
  }

  // 4F. Kinetic Sculpture Courts & Tethered Kestrelith Sky Observation Balloons
  for (const [sx, sz] of [
    [-38, -54],
    [38, -54],
    [-38, 56],
    [38, 56],
  ] as Array<[number, number]>) {
    const courtPlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 4.0, 0.45, 24), travertineDeckMat);
    courtPlinth.position.set(sx, 0.22, sz);
    parkGroup.add(courtPlinth);

    const sculpture = new THREE.Group();
    sculpture.position.set(sx, 3.3, sz);
    const ribbonA = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.22, 10, 28), goldTrimMat);
    ribbonA.rotation.x = Math.PI / 5;
    const ribbonB = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.18, 10, 24), neonCyanMat);
    ribbonB.rotation.y = Math.PI / 3;
    const coreDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), goldTrimMat);
    sculpture.add(ribbonA, ribbonB, coreDiamond);
    animatedSculptures.push(sculpture);
    parkGroup.add(sculpture);
  }

  // Tethered Panoramic Sky Balloons gliding peacefully over the 2M sq. ft. Great Park
  const balloonPositions: Array<[number, number, number, number]> = [
    [-112, 46, -24, 0xf3d89b],
    [114, 52, 18, 0x5df6ff],
    [-92, 42, -138, 0xff9f80],
  ];
  balloonPositions.forEach(([bx, by, bz, col], idx) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, by, bz);
    const envelope = new THREE.Mesh(
      new THREE.SphereGeometry(5.2, 16, 14),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.45,
        roughness: 0.35,
      }),
    );
    envelope.scale.set(1, 1.24, 1);
    const basket = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 1.8), goldTrimMat);
    basket.position.y = -8.4;
    const tether = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, by - 4, 6),
      new THREE.MeshBasicMaterial({ color: 0x89a8d6, transparent: true, opacity: 0.55 }),
    );
    tether.position.y = -(by / 2) - 4;
    bGroup.add(envelope, basket, tether);
    animatedBalloons.push({ group: bGroup, baseY: by, phase: idx * 2.1 });
    parkGroup.add(bGroup);
  });

  // 4G. GPU-Instanced Genuine 3D Multi-Branch Arboretum Trees (zero flat cards, zero lollipop spheres)
  const treeCoords: Array<[number, number, number]> = [];

  // Outer storefront esplanade avenue trees placed cleanly in gaps between flagship districts
  for (let row = 0; row <= 12; row += 1) {
    const tz = -88 + row * 16;
    if (Math.abs(tz - 68) < 12 || Math.abs(tz) < 10) continue;
    treeCoords.push([-10.1, 0.05, tz], [10.1, 0.05, tz]);
  }

  const avenueTreeCount = treeCoords.length;
  // South entrance landscaped gardens
  for (const tz of [114, 130, 152]) {
    for (let tx = -132; tx <= 132; tx += 11) {
      if (Math.abs(tx) < 16 || Math.abs(Math.abs(tx) - 27.5) < 12) continue;
      treeCoords.push([tx + ((tz * 7 + tx) % 5) - 2, 0.05, tz + ((tx * 3) % 5) - 2]);
    }
  }

  const featureTreeCount = treeCoords.length;
  // West & East 2M sq. ft. Great Park arboretum groves (avoiding outer lagoon water basins)
  const parkOffsetsX = [76, 86, 112, 126, 142];
  for (const side of [-1, 1]) {
    for (let tz = 104; tz >= -114; tz -= 11) {
      for (const ox of parkOffsetsX) {
        const jx = ((tz * 13 + ox * 7) % 7) - 3;
        const jz = ((tz * 5 + ox * 11) % 7) - 3;
        const tx = side * (ox + jx * 0.45);
        const z = tz + jz * 0.45;
        const dxL = (Math.abs(tx) - 128) / 28.5;
        const dzL = (z + 18) / 77;
        if (dxL * dxL + dzL * dzL < 1.0) continue;
        if (Math.abs(z) < 11) continue;
        treeCoords.push([tx, 0.05, z]);
      }
    }

    for (const [iz, irx, irz] of [
      [-42, 10.5, 16],
      [12, 9.2, 14],
    ] as Array<[number, number, number]>) {
      for (let i = 0; i < 6; i += 1) {
        const ang = (i / 6) * Math.PI * 2 + 0.35;
        treeCoords.push([
          side * 128 + Math.cos(ang) * irx * 0.46,
          0.74,
          iz + Math.sin(ang) * irz * 0.5,
        ]);
      }
    }
  }

  // North Conservatory botanical canopy surrounding Starlight Lagoon & Biosphere domes
  for (let i = 0; i < 120; i += 1) {
    const ang = (i / 120) * Math.PI * 2;
    const rad = 52 + ((i * 23) % 44);
    const tx = Math.cos(ang) * rad * 1.48;
    const tz = -148 + Math.sin(ang) * rad * 0.72;
    const dxLag = tx / 73;
    const dzLag = (tz + 142) / 30;
    if (dxLag * dxLag + dzLag * dzLag < 1.0) continue;
    if (Math.abs(tz + 163) < 25 && Math.abs(tx) < 42) continue;
    if (Math.abs(tx) < 10 && tz > -135) continue;
    treeCoords.push([tx, 0.05, tz]);
  }

  const barkPbr = generateBarkPbr(maxAnisotropy);
  texturesToDispose.push(barkPbr.map, barkPbr.normalMap, barkPbr.roughnessMap);
  const { woodGeo, foliageGeo } = buildOrganicTreeGeometries();

  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkPbr.map,
    normalMap: barkPbr.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: barkPbr.roughnessMap,
    roughness: 1.0,
    metalness: 0.02,
  });
  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.02,
  });

  const trunkInst = new THREE.InstancedMesh(woodGeo, trunkMat, treeCoords.length);
  const canopyInst = new THREE.InstancedMesh(foliageGeo, foliageMat, treeCoords.length);

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const featureCoords: Array<[number, number, number, number]> = [];
  treeCoords.forEach(([x, y, z], idx) => {
    const s = 0.82 + ((idx * 17) % 42) / 100;
    if (idx < featureTreeCount) featureCoords.push([x, y, z, (idx * 1.13) % (Math.PI * 2)]);
    const baseYaw = (idx * 1.13) % (Math.PI * 2);
    const heightStretch = 0.94 + (idx % 4) * 0.07;

    dummy.position.set(x, y, z);
    dummy.rotation.set(((idx % 3) - 1) * 0.035, baseYaw, (((idx * 2) % 3) - 1) * 0.035);
    dummy.scale.set(s, s * heightStretch, s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    canopyInst.setMatrixAt(idx, dummy.matrix);

    const baseHue = 0.27 + ((idx % 7) - 3) * 0.015; // organic olive/emerald/sage range
    const baseSat = 0.36 + (idx % 4) * 0.06;
    const baseLight = 0.28 + (idx % 5) * 0.045;
    tint.setHSL(baseHue, baseSat, baseLight);
    canopyInst.setColorAt(idx, tint);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;
  canopyInst.castShadow = true;
  canopyInst.receiveShadow = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  parkGroup.add(trunkInst, canopyInst);
  const hideSimpleTrees = (count: number) => {
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < Math.min(count, featureTreeCount); i++) {
      trunkInst.setMatrixAt(i, zero);
      canopyInst.setMatrixAt(i, zero);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
  };

  // 4H. GPU-Instanced Promenade Street Furniture (Brushed-Bronze Lamps, Valet Bollards & Teak Benches)
  const lampZs: number[] = [];
  for (let lz = 90; lz >= -90; lz -= 16) lampZs.push(lz);
  const lampCount = lampZs.length * 2;
  const lampPoleGeo = new THREE.CylinderGeometry(0.08, 0.14, 4.4, 8);
  const lampPoleInst = new THREE.InstancedMesh(lampPoleGeo, goldTrimMat, lampCount);
  const lampHeadGeo = new THREE.CylinderGeometry(0.28, 0.2, 0.4, 10);
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: 0xffc870,
    emissiveIntensity: 1.35,
    roughness: 0.22,
    metalness: 0.1,
  });
  signageMats.push(lampGlowMat);
  const lampHeadInst = new THREE.InstancedMesh(lampHeadGeo, lampGlowMat, lampCount);

  let lIdx = 0;
  for (const lz of lampZs) {
    for (const side of [-1, 1]) {
      const lx = side * 4.62;
      dummy.position.set(lx, 2.2, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      lampPoleInst.setMatrixAt(lIdx, dummy.matrix);

      dummy.position.set(lx, 4.56, lz);
      dummy.updateMatrix();
      lampHeadInst.setMatrixAt(lIdx, dummy.matrix);
      lIdx++;
    }
  }
  lampPoleInst.instanceMatrix.needsUpdate = true;
  lampHeadInst.instanceMatrix.needsUpdate = true;
  lampPoleInst.castShadow = true;
  lampPoleInst.computeBoundingSphere();
  lampHeadInst.computeBoundingSphere();
  parkGroup.add(lampPoleInst, lampHeadInst);

  // Valet Arrival Esplanade Bronze Security Bollards aligned flush along solid canal curbs
  const bollardGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.9, 10);
  const bollardCapGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.08, 10);
  const bollardPositions: Array<[number, number]> = [];
  for (let bz = 80; bz >= 20; bz -= 8) {
    if (Math.abs(bz - 68) < 3) continue; // keep District C footbridge open
    bollardPositions.push([-7.36, bz], [7.36, bz]);
    bollardPositions.push([-4.62, bz], [4.62, bz]);
  }
  const bollardInst = new THREE.InstancedMesh(bollardGeo, goldTrimMat, bollardPositions.length);
  const bollardCapInst = new THREE.InstancedMesh(bollardCapGeo, lampGlowMat, bollardPositions.length);
  bollardPositions.forEach(([bx, bz], i) => {
    dummy.position.set(bx, 0.48, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bollardInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(bx, 0.96, bz);
    dummy.updateMatrix();
    bollardCapInst.setMatrixAt(i, dummy.matrix);
  });
  bollardInst.instanceMatrix.needsUpdate = true;
  bollardCapInst.instanceMatrix.needsUpdate = true;
  bollardInst.castShadow = true;
  bollardInst.computeBoundingSphere();
  bollardCapInst.computeBoundingSphere();
  parkGroup.add(bollardInst, bollardCapInst);

  // Travertine & Teak Promenade Benches placed cleanly on solid travertine outside VIP handshake court
  const benchTopGeo = new THREE.BoxGeometry(0.64, 0.11, 2.0);
  const benchLegGeo = new THREE.BoxGeometry(0.54, 0.4, 0.16);
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.72, metalness: 0.05 });
  const benchCoords: Array<[number, number]> = [];
  for (let row = 0; row < 8; row++) {
    const bz = 44 - row * 18;
    benchCoords.push([-1.65, bz], [1.65, bz]);
  }
  const benchTopInst = new THREE.InstancedMesh(benchTopGeo, teakMat, benchCoords.length);
  const benchLegInst = new THREE.InstancedMesh(benchLegGeo, travertineDeckMat, benchCoords.length * 2);
  benchCoords.forEach(([bx, bz], i) => {
    dummy.position.set(bx, 0.48, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    benchTopInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, 0.22, bz - 0.72);
    dummy.updateMatrix();
    benchLegInst.setMatrixAt(i * 2, dummy.matrix);
    dummy.position.set(bx, 0.22, bz + 0.72);
    dummy.updateMatrix();
    benchLegInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  });
  benchTopInst.instanceMatrix.needsUpdate = true;
  benchLegInst.instanceMatrix.needsUpdate = true;
  benchTopInst.castShadow = true;
  benchTopInst.receiveShadow = true;
  benchTopInst.computeBoundingSphere();
  benchLegInst.computeBoundingSphere();
  parkGroup.add(benchTopInst, benchLegInst);

  // Futuristic Lifestyle Autonomous Pods gliding serenely along Outer Park Trails (never clipping promenade humans/cars)
  const promenadeLoopCurve = outerParkTrailCurve;
  const podGeo = new THREE.CapsuleGeometry(0.42, 1.3, 4, 8);
  podGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 8; i += 1) {
    const isOuter = i % 2 === 1;
    const pod = new THREE.Mesh(
      podGeo,
      i % 3 === 0 ? neonCyanMat : goldTrimMat,
    );
    animatedHoverPods.push({
      mesh: pod,
      curve: isOuter ? outerParkTrailCurve : promenadeLoopCurve,
      speed: isOuter ? 0.022 : 0.04,
      offset: (i * 0.125) % 1,
    });
    parkGroup.add(pod);
  }

  scene.add(parkGroup);

  // 5. 26 Glorified Symmetrical Luxury Districts (A–M West, N–Z East)
  const districtsGroup = new THREE.Group();
  const westDistrictsGroup = new THREE.Group();
  const eastDistrictsGroup = new THREE.Group();
  districtsGroup.add(westDistrictsGroup, eastDistrictsGroup);

  const mappedLots = mapRetailSpacesTo3D(spaces);
  const unitToLotMap = new Map<string, MappedDistrictLot3D>();

  for (const lot of mappedLots) {
    unitToLotMap.set(lot.unit.unitCode, lot);
    const assignedSio = sios.find((s) => s.retailUnitCode === lot.unit.unitCode);
    const statusColor = STATUS_COLORS[lot.unit.status];

    const lotGroup = buildDistrictPavilionGroup({
      lot,
      hasSio: Boolean(assignedSio),
      statusColor,
      maxAnisotropy,
      podiumFacadeMat,
      travertineDeckMat,
      granitePlinthMat,
      parkTurfMat,
      goldTrimMat,
      neonCyanMat,
      conservatoryTealMat,
      conservatoryGoldMat,
      signageMats,
      texturesToDispose,
    });

    tagSelectable(lotGroup, { kind: 'district', data: lot, assignedSio }, clickables);

    if (lot.slot.side === 'West') {
      westDistrictsGroup.add(lotGroup);
    } else {
      eastDistrictsGroup.add(lotGroup);
    }
  }
  scene.add(districtsGroup);

  // 6. 70 Sculpted Glass & Titanium Skyscrapers on Green-Roofed Urban Podiums
  const towersGroup = new THREE.Group();
  const westTowersGroup = new THREE.Group();
  const eastTowersGroup = new THREE.Group();
  towersGroup.add(westTowersGroup, eastTowersGroup);

  for (const tower of ICONIC_TOWERS) {
    const { group: towerGroup, crownTopY } = buildFuturisticTowerMesh({
      tower,
      heliosMat: heliosShaftMat,
      crystalMat: crystalShaftMat,
      podiumMat: podiumFacadeMat,
      goldMat: goldTrimMat,
      neonCyanMat,
      conservatoryGlassMat: conservatoryTealMat,
    });

    // Green Podium Roof Collar + Shadows for architectural realism
    const podiumGreen = new THREE.Mesh(
      new THREE.CylinderGeometry(tower.width * 0.68, tower.width * 0.72, 0.35, 8),
      parkTurfMat,
    );
    podiumGreen.position.y = 4.9;
    podiumGreen.receiveShadow = true;
    towerGroup.add(podiumGreen);

    towerGroup.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    const towerLabelTex = createTowerLabelTexture(tower.towerCode, maxAnisotropy);
    texturesToDispose.push(towerLabelTex);
    const towerLabelMat = new THREE.MeshStandardMaterial({
      map: towerLabelTex,
      emissive: 0xffffff,
      emissiveMap: towerLabelTex,
      emissiveIntensity: 0.16,
      roughness: 0.42,
      metalness: 0.15,
      side: THREE.DoubleSide,
    });
    signageMats.push(towerLabelMat);
    const labelBadge = new THREE.Mesh(
      new THREE.PlaneGeometry(6.6, 2.3),
      towerLabelMat,
    );
    labelBadge.position.set(
      tower.side === 'West' ? tower.width * 0.65 : -tower.width * 0.65,
      crownTopY - 3.6,
      0,
    );
    labelBadge.rotation.y = tower.side === 'West' ? Math.PI / 2 : -Math.PI / 2;
    towerGroup.add(labelBadge);

    tagSelectable(towerGroup, { kind: 'tower', data: tower }, clickables);

    if (tower.side === 'West') {
      westTowersGroup.add(towerGroup);
    } else {
      eastTowersGroup.add(towerGroup);
    }
  }
  scene.add(towersGroup);

  // 6B. Surrounding Digital Valley Urban Context Horizon Blocks (Instanced outside the 2M sq. ft. Great Park)
  const ctxCoords: Array<[number, number, number, number, number]> = [];
  for (const side of [-1, 1]) {
    for (let bz = -210; bz <= 195; bz += 30) {
      for (const bx of [178, 212, 246]) {
        const bw = 14 + ((Math.abs(bz * 3 + bx) % 5) * 2.2);
        const bd = 14 + ((Math.abs(bz + bx * 5) % 4) * 2.4);
        const bh = 10 + ((Math.abs(bz * 7 + bx * 2) % 9) * 3.5);
        ctxCoords.push([side * bx, bz, bw, bh, bd]);
      }
    }
  }
  const ctxBlockGeo = new THREE.BoxGeometry(1, 1, 1);
  const ctxBlockMat = new THREE.MeshStandardMaterial({
    map: crystalPbr.map,
    normalMap: crystalPbr.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: crystalPbr.roughnessMap,
    metalnessMap: crystalPbr.metalnessMap,
    emissive: 0x3b6c94,
    emissiveMap: crystalPbr.emissiveMap,
    emissiveIntensity: 0.08,
    roughness: 1.0,
    metalness: 1.0,
    color: 0xaec4dc,
  });
  const ctxInst = new THREE.InstancedMesh(ctxBlockGeo, ctxBlockMat, ctxCoords.length);
  ctxInst.receiveShadow = true;
  const ctxDummy = new THREE.Object3D();
  const ctxTint = new THREE.Color();
  ctxCoords.forEach(([x, z, w, h, d], idx) => {
    ctxDummy.position.set(x, h / 2, z);
    ctxDummy.scale.set(w, h, d);
    ctxDummy.updateMatrix();
    ctxInst.setMatrixAt(idx, ctxDummy.matrix);
    ctxTint.setHSL(0.58, 0.14, 0.44 + (idx % 4) * 0.05);
    ctxInst.setColorAt(idx, ctxTint);
  });
  ctxInst.instanceMatrix.needsUpdate = true;
  if (ctxInst.instanceColor) ctxInst.instanceColor.needsUpdate = true;
  ctxInst.computeBoundingSphere();
  parkGroup.add(ctxInst);

  // 7. SIO Network Geodesic Arcs linking Active Districts
  const sioArcsGroup = new THREE.Group();
  const arcPairs: Array<{ fromUnit: string; toUnit: string; color: number }> = [];

  for (const sess of sessions) {
    const init = sios.find((s) => s.id === sess.initiatorClientId);
    const resp = sios.find((s) => s.id === sess.responderClientId);
    if (init && resp) {
      arcPairs.push({ fromUnit: init.retailUnitCode, toUnit: resp.retailUnitCode, color: 0xf3d89b });
    }
  }
  for (const lead of leads.slice(0, 6)) {
    const src = sios.find((s) => s.id === lead.shopSioId);
    const dst = sios.find((s) => s.id === lead.targetClientId);
    if (src && dst) {
      arcPairs.push({ fromUnit: src.retailUnitCode, toUnit: dst.retailUnitCode, color: 0x38f2ff });
    }
  }

  arcPairs.forEach((pair, idx) => {
    const fromLot = unitToLotMap.get(pair.fromUnit);
    const toLot = unitToLotMap.get(pair.toUnit);
    if (!fromLot || !toLot) return;

    const p0 = new THREE.Vector3(fromLot.x, 4.9, fromLot.z);
    const p2 = new THREE.Vector3(toLot.x, 4.9, toLot.z);
    const mid = p0.clone().add(p2).multiplyScalar(0.5);
    mid.y = 20 + (idx % 3) * 6;

    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 28, 0.24, 6, false),
      new THREE.MeshBasicMaterial({ color: pair.color, transparent: true, opacity: 0.78 }),
    );
    sioArcsGroup.add(tube);

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfff1c9 }),
    );
    sioArcsGroup.add(orb);
    animatedArcOrbs.push({
      mesh: orb,
      curve,
      speed: 0.24 + (idx % 3) * 0.06,
      offset: (idx * 0.27) % 1,
    });
  });

  scene.add(sioArcsGroup);

  return {
    districtsGroup,
    westDistrictsGroup,
    eastDistrictsGroup,
    towersGroup,
    westTowersGroup,
    eastTowersGroup,
    parkGroup,
    transectLabelsGroup,
    sioArcsGroup,
    clickables,
    animatedFountains,
    animatedSculptures,
    animatedBalloons,
    animatedHoverPods,
    animatedArcOrbs,
    texturesToDispose,
    waterMat,
    skyDomeMat,
    starsPoints,
    conservatoryGoldMat,
    conservatoryTealMat,
    groundMat,
    podiumFacadeMat,
    heliosShaftMat,
    crystalShaftMat,
    neonCyanMat,
    goldTrimMat,
    waterNormalTex,
    signageMats,
    featureTrees: { coords: featureCoords, avenueCount: avenueTreeCount, hideSimpleTrees },
  };
}

export function disposeSceneResources(scene: THREE.Scene, textures: THREE.Texture[]) {
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
  textures.forEach((t) => t.dispose());
}
