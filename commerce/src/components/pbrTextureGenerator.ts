import * as THREE from 'three';

/** Deterministic pseudo-random helper for repeatable organic stone/metal micro-variation */
function hash2(x: number, y: number, seed = 1): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

/** Converts a scalar height buffer (0..1) into a crisp tangent-space normal DataTexture */
function heightToNormalTexture(
  height: Float32Array,
  size: number,
  strength: number,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dX = (height[y * size + xp] - height[y * size + xm]) * strength;
      const dY = (height[yp * size + x] - height[ym * size + x]) * strength;
      const invLen = 1 / Math.sqrt(dX * dX + dY * dY + 1);
      const nx = -dX * invLen;
      const ny = -dY * invLen;
      const nz = invLen;
      const i = (y * size + x) * 4;
      data[i] = clampByte((nx * 0.5 + 0.5) * 255);
      data[i + 1] = clampByte((ny * 0.5 + 0.5) * 255);
      data[i + 2] = clampByte((nz * 0.5 + 0.5) * 255);
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeLinearDataTex(
  bytes: Uint8Array,
  size: number,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.DataTexture {
  const tex = new THREE.DataTexture(bytes, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface PbrMaterialMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  metalnessMap?: THREE.DataTexture;
  emissiveMap?: THREE.CanvasTexture;
  aoMap?: THREE.DataTexture;
}

/**
 * Honed Roman Travertine ashlar stone PBR set (albedo + mineral veining + mortar normal + roughness + crevice AO)
 */
export function generateTravertinePbr(
  maxAnisotropy: number,
  repeatX = 4,
  repeatY = 4,
): PbrMaterialMaps {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const height = new Float32Array(size * size);
  const roughBytes = new Uint8Array(size * size * 4);
  const aoBytes = new Uint8Array(size * size * 4);

  const img = ctx ? ctx.createImageData(size, size) : null;
  const data = img ? img.data : null;

  const rows = 4;
  const cols = 4;
  const tileH = size / rows;
  const tileW = size / cols;

  for (let y = 0; y < size; y++) {
    const row = Math.floor(y / tileH);
    const localY = y % tileH;
    const xShift = (row % 2) * (tileW * 0.5);
    for (let x = 0; x < size; x++) {
      const shiftedX = (x + xShift) % size;
      const col = Math.floor(shiftedX / tileW);
      const localX = shiftedX % tileW;
      const tileSeed = hash2(col, row, 11);

      const isJoint = localY < 2 || localX < 2 || localY > tileH - 1 || localX > tileW - 1;
      const nearJoint = localY < 5 || localX < 5 || localY > tileH - 4 || localX > tileW - 4;

      // Horizontal sedimentary travertine veining
      const vein =
        Math.sin((y * 0.16 + tileSeed * 12) + Math.sin(x * 0.045 + row) * 2.2) * 0.5 + 0.5;
      const fine = hash2(x >> 1, y, 3) * 0.18 + hash2(x, y >> 1, 7) * 0.12;
      const pore = vein < 0.18 && fine > 0.2 ? 0.16 : 0;

      const idx = y * size + x;
      const hVal = isJoint ? 0.15 : Math.max(0.28, 0.88 - vein * 0.14 - pore - fine * 0.12);
      height[idx] = hVal;

      const baseTone = 208 + tileSeed * 18 - vein * 14 - pore * 32 - (isJoint ? 42 : 0);
      const r = clampByte(baseTone + 10);
      const g = clampByte(baseTone + 1);
      const b = clampByte(baseTone - 16);

      const p = idx * 4;
      if (data) {
        data[p] = r;
        data[p + 1] = g;
        data[p + 2] = b;
        data[p + 3] = 255;
      }

      // Honed stone roughness: slightly glossy smooth faces (0.46–0.62), matte pores/joints (0.86–0.94)
      const rough = isJoint ? 240 : clampByte((0.46 + vein * 0.14 + pore * 0.45 + fine * 0.16) * 255);
      roughBytes[p] = rough;
      roughBytes[p + 1] = rough;
      roughBytes[p + 2] = rough;
      roughBytes[p + 3] = 255;

      const ao = isJoint ? 135 : nearJoint ? 205 : clampByte((0.92 + hVal * 0.08) * 255);
      aoBytes[p] = ao;
      aoBytes[p + 1] = ao;
      aoBytes[p + 2] = ao;
      aoBytes[p + 3] = 255;
    }
  }

  if (ctx && img) ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.max(1, maxAnisotropy);

  return {
    map,
    normalMap: heightToNormalTexture(height, size, 2.2, repeatX, repeatY, maxAnisotropy),
    roughnessMap: makeLinearDataTex(roughBytes, size, repeatX, repeatY, maxAnisotropy),
    aoMap: makeLinearDataTex(aoBytes, size, repeatX, repeatY, maxAnisotropy),
  };
}

/**
 * Polished dark granite arrival-lane / plinth PBR set with wet-stone specular micro-variation
 */
export function generateGranitePbr(
  maxAnisotropy: number,
  repeatX = 4,
  repeatY = 4,
): PbrMaterialMaps {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');
  const img = ctx ? ctx.createImageData(size, size) : null;
  const data = img ? img.data : null;

  const height = new Float32Array(size * size);
  const roughBytes = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const p = idx * 4;
      const isJoint = y % 64 < 2 || x % 64 < 2;
      const speckle = hash2(x, y, 23);
      const mica = speckle > 0.94 ? 32 : speckle < 0.08 ? -14 : (speckle - 0.5) * 14;
      const sheenPatch =
        Math.sin(x * 0.03 + Math.cos(y * 0.04) * 1.6) * 0.5 + 0.5;

      height[idx] = isJoint ? 0.2 : 0.78 + speckle * 0.14;

      const baseR = isJoint ? 18 : 34 + mica;
      const baseG = isJoint ? 24 : 42 + mica;
      const baseB = isJoint ? 34 : 56 + mica;

      if (data) {
        data[p] = clampByte(baseR);
        data[p + 1] = clampByte(baseG);
        data[p + 2] = clampByte(baseB);
        data[p + 3] = 255;
      }

      // Wet-sheen dark polished granite (0.22 glossy patches .. 0.48 dry patches, 0.85 joints)
      const rough = isJoint ? 218 : clampByte((0.2 + sheenPatch * 0.28 + speckle * 0.08) * 255);
      roughBytes[p] = rough;
      roughBytes[p + 1] = rough;
      roughBytes[p + 2] = rough;
      roughBytes[p + 3] = 255;
    }
  }

  if (ctx && img) ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.max(1, maxAnisotropy);

  return {
    map,
    normalMap: heightToNormalTexture(height, size, 1.8, repeatX, repeatY, maxAnisotropy),
    roughnessMap: makeLinearDataTex(roughBytes, size, repeatX, repeatY, maxAnisotropy),
  };
}

/**
 * Brushed champagne-gold architectural bronze micro-grain normal + roughness maps
 */
export function generateBrushedMetalMaps(maxAnisotropy: number): {
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
} {
  const size = 256;
  const height = new Float32Array(size * size);
  const roughBytes = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const rowStreak = hash2(0, y, 51);
    for (let x = 0; x < size; x++) {
      const micro = hash2(x >> 2, y, 57) * 0.35 + rowStreak * 0.65;
      const idx = y * size + x;
      height[idx] = 0.4 + micro * 0.35;
      const rough = clampByte((0.16 + micro * 0.19) * 255);
      const p = idx * 4;
      roughBytes[p] = rough;
      roughBytes[p + 1] = rough;
      roughBytes[p + 2] = rough;
      roughBytes[p + 3] = 255;
    }
  }

  return {
    normalMap: heightToNormalTexture(height, size, 1.15, 2, 2, maxAnisotropy),
    roughnessMap: makeLinearDataTex(roughBytes, size, 2, 2, maxAnisotropy),
  };
}

/**
 * Botanical meadow turf normal + organic roughness variation (breaks up flat green plastic)
 */
export function generateTurfMaps(
  maxAnisotropy: number,
  repeatX = 10,
  repeatY = 12,
): { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture } {
  const size = 256;
  const height = new Float32Array(size * size);
  const roughBytes = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const blade = hash2(x, y, 81) * 0.6 + hash2(x >> 1, y >> 1, 89) * 0.4;
      const patch = Math.sin(x * 0.05) * Math.cos(y * 0.05) * 0.5 + 0.5;
      height[idx] = blade;
      const rough = clampByte((0.76 + patch * 0.18 + blade * 0.06) * 255);
      const p = idx * 4;
      roughBytes[p] = rough;
      roughBytes[p + 1] = rough;
      roughBytes[p + 2] = rough;
      roughBytes[p + 3] = 255;
    }
  }

  return {
    normalMap: heightToNormalTexture(height, size, 2.5, repeatX, repeatY, maxAnisotropy),
    roughnessMap: makeLinearDataTex(roughBytes, size, repeatX, repeatY, maxAnisotropy),
  };
}

/**
 * Architectural Promenade deck PBR: central warm Roman travertine flanked by polished dark granite
 * arrival lanes, brushed-brass inlay drains, and crisp expansion joints.
 */
export function generateLuxuryPromenadePbr(maxAnisotropy: number): PbrMaterialMaps {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');
  const img = ctx ? ctx.createImageData(size, size) : null;
  const data = img ? img.data : null;

  const height = new Float32Array(size * size);
  const roughBytes = new Uint8Array(size * size * 4);
  const metalBytes = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const isCrossJoint = y % 32 < 2;
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const p = idx * 4;
      const u = x / size;
      const edgeDist = Math.min(u, 1 - u);
      const speckle = hash2(x, y, 42);
      const vein = Math.sin(y * 0.22 + Math.sin(x * 0.08) * 1.4) * 0.5 + 0.5;

      let r = 0;
      let g = 0;
      let b = 0;
      let rough = 128;
      let metal = 0;
      let h = 0.8;

      if (edgeDist < 0.045) {
        // Polished dark canal coping edge
        r = 28 + speckle * 10;
        g = 40 + speckle * 10;
        b = 58 + speckle * 12;
        rough = 72;
        metal = 42;
        h = 0.94;
      } else if (edgeDist < 0.068) {
        // Brushed champagne-gold architectural inlay strip
        r = 212 + speckle * 14;
        g = 178 + speckle * 12;
        b = 112 + speckle * 10;
        rough = 62;
        metal = 232;
        h = 0.9;
      } else if (edgeDist < 0.21) {
        // Honed warm travertine pedestrian flanks
        const tone = 198 - vein * 14 + (speckle - 0.5) * 10 - (isCrossJoint ? 36 : 0);
        r = tone + 12;
        g = tone + 2;
        b = tone - 14;
        rough = isCrossJoint ? 225 : 132 + vein * 34;
        metal = 10;
        h = isCrossJoint ? 0.3 : 0.82 - vein * 0.08;
      } else if (edgeDist < 0.228) {
        // Subtle brass drainage/guide rail
        r = 186;
        g = 152;
        b = 94;
        rough = 78;
        metal = 210;
        h = 0.72;
      } else {
        // Central wet-honed polished charcoal granite arrival avenue
        const tone = 46 + (speckle - 0.5) * 14 - (isCrossJoint ? 12 : 0);
        r = tone;
        g = tone + 6;
        b = tone + 16;
        rough = isCrossJoint ? 195 : 58 + speckle * 38;
        metal = 36;
        h = isCrossJoint ? 0.32 : 0.76 + speckle * 0.08;
      }

      if (data) {
        data[p] = clampByte(r);
        data[p + 1] = clampByte(g);
        data[p + 2] = clampByte(b);
        data[p + 3] = 255;
      }
      height[idx] = h;
      roughBytes[p] = clampByte(rough);
      roughBytes[p + 1] = clampByte(rough);
      roughBytes[p + 2] = clampByte(rough);
      roughBytes[p + 3] = 255;
      metalBytes[p] = clampByte(metal);
      metalBytes[p + 1] = clampByte(metal);
      metalBytes[p + 2] = clampByte(metal);
      metalBytes[p + 3] = 255;
    }
  }

  if (ctx && img) ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 14);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.max(1, maxAnisotropy);

  return {
    map,
    normalMap: heightToNormalTexture(height, size, 2.0, 1, 14, maxAnisotropy),
    roughnessMap: makeLinearDataTex(roughBytes, size, 1, 14, maxAnisotropy),
    metalnessMap: makeLinearDataTex(metalBytes, size, 1, 14, maxAnisotropy),
  };
}

/**
 * Generates full PBR facade maps (albedo + emissive mask + recessed window normalMap +
 * glass-vs-stone roughnessMap + mullion metalnessMap) so every skyscraper & pavilion
 * catches real directional sunlight and sky reflections instead of looking flat.
 */
export function generateFacadePbrSet(
  variant: 'podium' | 'helios' | 'crystal',
  maxAnisotropy: number,
): PbrMaterialMaps {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = size;
  glowCanvas.height = size;

  const aCtx = albedoCanvas.getContext('2d');
  const gCtx = glowCanvas.getContext('2d');
  const aImg = aCtx ? aCtx.createImageData(size, size) : null;
  const gImg = gCtx ? gCtx.createImageData(size, size) : null;
  const aData = aImg ? aImg.data : null;
  const gData = gImg ? gImg.data : null;

  const height = new Float32Array(size * size);
  const roughBytes = new Uint8Array(size * size * 4);
  const metalBytes = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const p = idx * 4;
      let r = 18;
      let g = 28;
      let b = 46;
      let er = 0;
      let eg = 0;
      let eb = 0;
      let h = 0.85;
      let rough = 160;
      let metal = 40;

      if (variant === 'podium') {
        // Double-height travertine-and-bronze luxury flagship curtain wall
        const floorH = 64;
        const bayW = 32;
        const ly = y % floorH;
        const lx = x % bayW;
        const bayId = Math.floor(x / bayW) + Math.floor(y / floorH) * 13;
        const isSpandrel = ly < 10 || ly > 58;
        const isMullion = lx < 3 || lx > 29;
        const isLit = hash2(bayId, 1, 9) > 0.34;
        const isWarm = hash2(bayId, 2, 13) > 0.2;

        if (isSpandrel) {
          // Warm champagne-bronze architectural spandrel band
          const grain = hash2(x, y, 5) * 12;
          r = 128 + grain;
          g = 104 + grain * 0.8;
          b = 68 + grain * 0.5;
          h = 0.96;
          rough = 105;
          metal = 198;
        } else if (isMullion) {
          // Dark architectural bronze vertical fin
          r = 62;
          g = 52;
          b = 38;
          h = 0.92;
          rough = 86;
          metal = 215;
        } else {
          // Recessed double-height showroom glazing
          const vGrad = 1 - ly / floorH;
          h = 0.18;
          rough = 22; // mirror-smooth glass
          metal = 88;
          if (isLit) {
            const innerV = 0.65 + vGrad * 0.35;
            r = (isWarm ? 196 : 86) * innerV;
            g = (isWarm ? 156 : 162) * innerV;
            b = (isWarm ? 98 : 186) * innerV;
            er = (isWarm ? 232 : 76) * innerV;
            eg = (isWarm ? 184 : 184) * innerV;
            eb = (isWarm ? 102 : 210) * innerV;
          } else {
            r = 16 + vGrad * 20;
            g = 32 + vGrad * 28;
            b = 54 + vGrad * 36;
          }
        }
      } else if (variant === 'helios') {
        // Warm Champagne-Gold stepped skyscraper curtain wall
        const floorH = 16;
        const bayW = 16;
        const ly = y % floorH;
        const lx = x % bayW;
        const cellX = Math.floor(x / bayW);
        const cellY = Math.floor(y / floorH);
        const isSlab = ly < 3;
        const isMajorSlab = y % 48 < 4;
        const isFin = lx < 2;
        const lit = hash2(cellX, cellY, 31) > 0.42;

        if (isMajorSlab) {
          r = 198;
          g = 162;
          b = 98;
          h = 1.0;
          rough = 68;
          metal = 224;
        } else if (isSlab || isFin) {
          r = 92;
          g = 76;
          b = 50;
          h = 0.88;
          rough = 98;
          metal = 190;
        } else {
          h = 0.22;
          rough = 26;
          metal = 132;
          if (lit) {
            const tint = hash2(cellX, cellY, 37);
            r = 212;
            g = 178 - tint * 18;
            b = 118 - tint * 20;
            er = 236;
            eg = 196 - tint * 22;
            eb = 122 - tint * 18;
          } else {
            const grad = 1 - y / size;
            r = 20 + grad * 28;
            g = 34 + grad * 34;
            b = 62 + grad * 44;
          }
        }
      } else {
        // Crystal Diagrid sapphire glass monolith
        const d1 = (x + y) % 32;
        const d2 = (x - y + 512) % 32;
        const isDiagrid = d1 < 2 || d2 < 2;
        const isSlab = y % 16 < 2;
        const cellX = Math.floor(x / 16);
        const cellY = Math.floor(y / 16);
        const litHash = hash2(cellX, cellY, 71);

        if (isDiagrid) {
          r = 148;
          g = 196;
          b = 228;
          h = 0.98;
          rough = 56;
          metal = 235;
        } else if (isSlab) {
          r = 28;
          g = 52;
          b = 84;
          h = 0.72;
          rough = 108;
          metal = 165;
        } else {
          h = 0.16;
          rough = 18;
          metal = 148;
          if (litHash > 0.62) {
            const warm = litHash > 0.82;
            r = warm ? 198 : 78;
            g = warm ? 168 : 178;
            b = warm ? 114 : 220;
            er = warm ? 216 : 68;
            eg = warm ? 182 : 184;
            eb = warm ? 116 : 228;
          } else {
            const grad = 1 - y / size;
            r = 14 + grad * 24;
            g = 42 + grad * 42;
            b = 82 + grad * 58;
          }
        }
      }

      if (aData && gData) {
        aData[p] = clampByte(r);
        aData[p + 1] = clampByte(g);
        aData[p + 2] = clampByte(b);
        aData[p + 3] = 255;
        gData[p] = clampByte(er);
        gData[p + 1] = clampByte(eg);
        gData[p + 2] = clampByte(eb);
        gData[p + 3] = 255;
      }
      height[idx] = h;
      roughBytes[p] = clampByte(rough);
      roughBytes[p + 1] = clampByte(rough);
      roughBytes[p + 2] = clampByte(rough);
      roughBytes[p + 3] = 255;
      metalBytes[p] = clampByte(metal);
      metalBytes[p + 1] = clampByte(metal);
      metalBytes[p + 2] = clampByte(metal);
      metalBytes[p + 3] = 255;
    }
  }

  if (aCtx && aImg) aCtx.putImageData(aImg, 0, 0);
  if (gCtx && gImg) gCtx.putImageData(gImg, 0, 0);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.max(1, maxAnisotropy);

  const emissiveMap = new THREE.CanvasTexture(glowCanvas);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = Math.max(1, maxAnisotropy);

  return {
    map,
    emissiveMap,
    normalMap: heightToNormalTexture(height, size, 3.0, 1, 1, maxAnisotropy),
    roughnessMap: makeLinearDataTex(roughBytes, size, 1, 1, maxAnisotropy),
    metalnessMap: makeLinearDataTex(metalBytes, size, 1, 1, maxAnisotropy),
  };
}

/**
 * Sky-matched procedural HDR-like environment cube map via PMREMGenerator so glass towers,
 * bronze arches, reflection canals, and clearcoat luxury cars reflect realistic sky & horizon light
 * for Daytime, Golden Hour Sunset, and Twilight/Midnight modes.
 */
export function buildSkyMatchedEnvironmentMap(
  renderer: THREE.WebGLRenderer,
  mode: 'day' | 'sunset' | 'night',
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (mode === 'day') {
      grad.addColorStop(0.0, '#1f5fa8');
      grad.addColorStop(0.32, '#6ea9e0');
      grad.addColorStop(0.49, '#fff5e4');
      grad.addColorStop(0.52, '#d8c9b0');
      grad.addColorStop(0.75, '#425b4a');
      grad.addColorStop(1.0, '#18242e');
    } else if (mode === 'sunset') {
      grad.addColorStop(0.0, '#182952');
      grad.addColorStop(0.28, '#5e466e');
      grad.addColorStop(0.45, '#f29a58');
      grad.addColorStop(0.5, '#ffe0a3');
      grad.addColorStop(0.56, '#7a5244');
      grad.addColorStop(1.0, '#0f1628');
    } else {
      grad.addColorStop(0.0, '#050c20');
      grad.addColorStop(0.34, '#0f2448');
      grad.addColorStop(0.48, '#3f5074');
      grad.addColorStop(0.52, '#c89b58');
      grad.addColorStop(0.58, '#10263c');
      grad.addColorStop(1.0, '#040914');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Bright specular sun/moon softbox disc for sharp metallic & car-paint clearcoat glints
    const sunX = mode === 'sunset' ? w * 0.68 : w * 0.34;
    const sunY = mode === 'sunset' ? h * 0.44 : mode === 'day' ? h * 0.24 : h * 0.22;
    const sunRadius = mode === 'night' ? 18 : 42;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, sunRadius);
    if (mode === 'day') {
      sunGrad.addColorStop(0, 'rgba(255,253,245,1)');
      sunGrad.addColorStop(0.35, 'rgba(255,244,218,0.65)');
      sunGrad.addColorStop(1, 'rgba(255,244,218,0)');
    } else if (mode === 'sunset') {
      sunGrad.addColorStop(0, 'rgba(255,240,198,1)');
      sunGrad.addColorStop(0.4, 'rgba(248,162,84,0.65)');
      sunGrad.addColorStop(1, 'rgba(248,162,84,0)');
    } else {
      sunGrad.addColorStop(0, 'rgba(218,236,255,0.92)');
      sunGrad.addColorStop(0.5, 'rgba(130,178,232,0.3)');
      sunGrad.addColorStop(1, 'rgba(130,178,232,0)');
    }
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle horizontal warm architectural bounce lights along horizon for twilight realism
    if (mode !== 'day') {
      for (let i = 0; i < 16; i++) {
        const bx = (i * 34 + 12) % w;
        const bw = 10 + (i % 3) * 8;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(62, 224, 240, 0.28)' : 'rgba(244, 198, 122, 0.34)';
        ctx.fillRect(bx, h * 0.51, bw, 6);
      }
    }
  }

  const eqTex = new THREE.CanvasTexture(canvas);
  eqTex.mapping = THREE.EquirectangularReflectionMapping;
  eqTex.colorSpace = THREE.SRGBColorSpace;
  const envRT = pmrem.fromEquirectangular(eqTex);
  eqTex.dispose();
  pmrem.dispose();
  return envRT.texture;
}

/**
 * Procedural furrowed tree bark PBR set (albedo + vertical fissure normal + matte roughness)
 */
export function generateBarkPbr(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
} {
  const size = 128;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');
  const img = ctx ? ctx.createImageData(size, size) : null;
  const data = img ? img.data : null;

  const height = new Float32Array(size * size);
  const roughBytes = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const p = idx * 4;
      const furrow =
        Math.sin(x * 0.42 + Math.sin(y * 0.08) * 1.8) * 0.5 +
        0.5;
      const fine = hash2(x, y >> 1, 93) * 0.35;
      const h = Math.min(1, furrow * 0.7 + fine);
      height[idx] = h;
      const tone = 56 + h * 44;
      if (data) {
        data[p] = clampByte(tone * 1.18);
        data[p + 1] = clampByte(tone * 0.9);
        data[p + 2] = clampByte(tone * 0.68);
        data[p + 3] = 255;
      }
      const rough = clampByte((0.82 + (1 - h) * 0.16) * 255);
      roughBytes[p] = rough;
      roughBytes[p + 1] = rough;
      roughBytes[p + 2] = rough;
      roughBytes[p + 3] = 255;
    }
  }
  if (ctx && img) ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.max(1, maxAnisotropy);

  return {
    map,
    normalMap: heightToNormalTexture(height, size, 3.0, 1, 2, maxAnisotropy),
    roughnessMap: makeLinearDataTex(roughBytes, size, 1, 2, maxAnisotropy),
  };
}

/**
 * Alpha-cutout multi-leaf Mediterranean/arboretum botanical branch cluster texture for instanced
 * layered canopy trees (eliminates low-poly icosahedron lollipop spheres while staying GPU-fast).
 */
export function generateBotanicalLeafClusterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);

    // Subtle interior twigs radiating from bottom-center
    ctx.strokeStyle = 'rgba(72, 54, 36, 0.92)';
    ctx.lineWidth = 4;
    const twigAngles = [-0.85, -0.35, 0.15, 0.65, 1.05];
    for (const a of twigAngles) {
      ctx.beginPath();
      ctx.moveTo(128, 224);
      ctx.quadraticCurveTo(128 + Math.sin(a) * 42, 160, 128 + Math.sin(a) * 84, 128 - Math.cos(a) * 58);
      ctx.stroke();
    }

    // Layered overlapping teardrop leaves with natural sunlit-to-shaded olive/emerald hues
    for (let i = 0; i < 145; i++) {
      const r1 = hash2(i, 1, 17);
      const r2 = hash2(i, 2, 29);
      const r3 = hash2(i, 3, 43);
      const angle = r1 * Math.PI * 2;
      const dist = Math.sqrt(r2) * 96;
      const cx = 128 + Math.cos(angle) * dist;
      const cy = 124 + Math.sin(angle) * dist * 0.84;
      const leafLen = 14 + r3 * 16;
      const leafWid = 7 + r3 * 8;
      const rot = angle + (hash2(i, 4, 61) - 0.5) * 1.4;

      // Upper leaves brighter warm sunlit emerald; lower inner leaves cooler deep forest green
      const heightRatio = 1 - Math.min(1, Math.max(0, cy / size));
      const hue = 96 + (r3 - 0.5) * 30;
      const sat = 36 + heightRatio * 18;
      const light = 22 + heightRatio * 24 + (r1 - 0.5) * 6;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.fillStyle = `hsl(${hue.toFixed(0)}, ${sat.toFixed(0)}%, ${light.toFixed(0)}%)`;
      ctx.beginPath();
      ctx.ellipse(0, 0, leafLen, leafWid, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
