import * as THREE from 'three';
import camelCoatUrl from '../assets/images/cutout_exec_camel_coat_1797839608639.webp';
import creamSuitUrl from '../assets/images/cutout_exec_cream_suit_1797839608121.webp';
import emeraldJumpsuitUrl from '../assets/images/cutout_exec_emerald_jumpsuit_1797839606676.webp';
import handshakePairUrl from '../assets/images/cutout_exec_handshake_pair_1797839610362.webp';
import navyBlazerUrl from '../assets/images/cutout_exec_navy_blazer_1797839610001.webp';
import valetNavyUrl from '../assets/images/cutout_valet_navy_gloves_1797839610323.webp';

export type CutoutId =
  | 'creamSuit'
  | 'emeraldJumpsuit'
  | 'camelCoat'
  | 'handshakePair'
  | 'navyBlazer'
  | 'valetNavy';

export interface ProcessedCutout {
  id: CutoutId;
  texture: THREE.CanvasTexture;
  aspect: number; // width / height after tight crop
}

interface CutoutSpec {
  id: CutoutId;
  url: string;
  creamSafe: boolean;
  skipInteriorPass?: boolean;
}

const CUTOUT_SPECS: CutoutSpec[] = [
  { id: 'creamSuit', url: creamSuitUrl, creamSafe: true },
  { id: 'emeraldJumpsuit', url: emeraldJumpsuitUrl, creamSafe: false },
  { id: 'camelCoat', url: camelCoatUrl, creamSafe: false },
  { id: 'handshakePair', url: handshakePairUrl, creamSafe: true },
  { id: 'navyBlazer', url: navyBlazerUrl, creamSafe: false },
  // Preserve valet's crisp white cotton gloves and shirt collar from interior keying
  { id: 'valetNavy', url: valetNavyUrl, creamSafe: true, skipInteriorPass: true },
];

const cutoutCanvasCache = new Map<CutoutId, { canvas: HTMLCanvasElement; aspect: number }>();
let loadPromise: Promise<void> | null = null;

function processWhiteBgImageToCutout(
  img: HTMLImageElement,
  creamSafe: boolean,
  skipInteriorPass: boolean,
): { canvas: HTMLCanvasElement; aspect: number } {
  // Cap working width at 640px for crisp close-up quality with instant processing
  const maxDim = 680;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(2, Math.round((img.naturalWidth || 512) * scale));
  const h = Math.max(2, Math.round((img.naturalHeight || 680) * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { canvas: work, aspect: w / h };
  }
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const total = w * h;

  // Sample studio background from the four corners (averaging 3x3 patches)
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  let samples = 0;
  const corners = [
    [2, 2],
    [w - 4, 2],
    [2, h - 4],
    [w - 4, h - 4],
  ];
  for (const [cx, cy] of corners) {
    for (let dy = 0; dy < 3; dy++) {
      for (let dx = 0; dx < 3; dx++) {
        const px = Math.min(w - 1, Math.max(0, cx + dx));
        const py = Math.min(h - 1, Math.max(0, cy + dy));
        const i = (py * w + px) * 4;
        bgR += data[i];
        bgG += data[i + 1];
        bgB += data[i + 2];
        samples++;
      }
    }
  }
  bgR /= samples;
  bgG /= samples;
  bgB /= samples;

  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const floorBandY = Math.floor(h * 0.8);

  const matchesEdgeBg = (idx: number): boolean => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC - minC;
    const lum = (r + g + b) / 3;
    const dr = Math.abs(r - bgR);
    const dg = Math.abs(g - bgG);
    const db = Math.abs(b - bgB);
    const maxDiff = Math.max(dr, dg, db);
    const y = (idx / w) | 0;

    if (creamSafe) {
      // Protect warm cream silk (slightly yellow/warm hue or softer luminance)
      const warmth = r - b;
      if (maxDiff <= 22 && sat <= 11 && warmth <= 8 && lum >= 232) return true;
      // Gently clear faint neutral floor wash in the bottom band only
      if (y >= floorBandY && sat <= 8 && lum >= 216 && warmth <= 6) return true;
      return false;
    }

    if (maxDiff <= 44 && sat <= 18 && lum >= 216) return true;
    if (y >= floorBandY && sat <= 12 && lum >= 198) return true;
    return false;
  };

  const trySeed = (idx: number) => {
    if (visited[idx]) return;
    if (matchesEdgeBg(idx)) {
      visited[idx] = 1;
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  // Pass 1: Border-connected BFS flood fill
  for (let x = 0; x < w; x++) {
    trySeed(x);
    trySeed((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    trySeed(y * w);
    trySeed(y * w + (w - 1));
  }

  while (head < tail) {
    const curr = queue[head++];
    const x = curr % w;
    const y = (curr / w) | 0;
    if (x > 0) trySeed(curr - 1);
    if (x < w - 1) trySeed(curr + 1);
    if (y > 0) trySeed(curr - w);
    if (y < h - 1) trySeed(curr + w);
  }

  // Pass 2: Small enclosed neutral-white gaps (between legs / arms / shaking hands)
  if (!skipInteriorPass) {
    const minBright = creamSafe ? 245 : 234;
    const maxSat = creamSafe ? 5 : 12;
    const maxWarmth = creamSafe ? 4 : 10;

    for (let y = Math.floor(h * 0.14); y < h - 2; y++) {
      for (let x = 2; x < w - 2; x++) {
        const idx = y * w + x;
        if (isBg[idx]) continue;
        const p = idx * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC - minC;
        const warmth = r - b;
        if (minC >= minBright && sat <= maxSat && warmth <= maxWarmth) {
          isBg[idx] = 1;
        }
      }
    }
  }

  // Pass 3: Soft 1px alpha feather + subtle white-fringe decontamination
  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;

  const origR = new Uint8Array(total);
  const origG = new Uint8Array(total);
  const origB = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    origR[i] = data[p];
    origG[i] = data[p + 1];
    origB[i] = data[p + 2];
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const p = idx * 4;
      if (isBg[idx]) {
        data[p + 3] = 0;
        continue;
      }

      // Count background 4-neighbors to soften outer edge and remove white halo
      let bgNeighbors = 0;
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let solidNeighbors = 0;
      const neighbors = [
        x > 0 ? idx - 1 : -1,
        x < w - 1 ? idx + 1 : -1,
        y > 0 ? idx - w : -1,
        y < h - 1 ? idx + w : -1,
      ];
      for (const n of neighbors) {
        if (n < 0 || isBg[n]) {
          bgNeighbors++;
        } else {
          sumR += origR[n];
          sumG += origG[n];
          sumB += origB[n];
          solidNeighbors++;
        }
      }

      if (bgNeighbors > 0) {
        // Pull very bright boundary fringe gently toward adjacent subject color
        const lum = (origR[idx] + origG[idx] + origB[idx]) / 3;
        if (solidNeighbors > 0 && lum > 205) {
          const avgR = sumR / solidNeighbors;
          const avgG = sumG / solidNeighbors;
          const avgB = sumB / solidNeighbors;
          const blend = Math.min(0.65, (lum - 185) / 80);
          data[p] = Math.round(origR[idx] * (1 - blend) + avgR * blend);
          data[p + 1] = Math.round(origG[idx] * (1 - blend) + avgG * blend);
          data[p + 2] = Math.round(origB[idx] * (1 - blend) + avgB * blend);
        }
        data[p + 3] = bgNeighbors >= 3 ? 65 : bgNeighbors === 2 ? 175 : 228;
      } else {
        data[p + 3] = 255;
      }

      if (data[p + 3] > 32) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    return { canvas: work, aspect: w / h };
  }

  // Tight crop so shoe soles sit flush at bottom edge (v = 0)
  const padX = 4;
  const padTop = 4;
  const padBottom = 1;
  const sx = Math.max(0, minX - padX);
  const sy = Math.max(0, minY - padTop);
  const sw = Math.min(w - sx, maxX - minX + 1 + padX * 2);
  const sh = Math.min(h - sy, maxY - minY + 1 + padTop + padBottom);

  const cropped = document.createElement('canvas');
  cropped.width = sw;
  cropped.height = sh;
  const cCtx = cropped.getContext('2d');
  if (cCtx) {
    cCtx.drawImage(work, sx, sy, sw, sh, 0, 0, sw, sh);
  }
  return { canvas: cropped, aspect: sw / sh };
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

export async function preloadCutoutTextures(
  maxAnisotropy: number,
): Promise<Map<CutoutId, ProcessedCutout>> {
  if (!loadPromise) {
    loadPromise = Promise.all(
      CUTOUT_SPECS.map(async (spec) => {
        try {
          const img = await loadImage(spec.url);
          const processed = processWhiteBgImageToCutout(
            img,
            spec.creamSafe,
            Boolean(spec.skipInteriorPass),
          );
          cutoutCanvasCache.set(spec.id, processed);
        } catch {
          // Skip failed individual cutout gracefully without breaking the 3D scene
        }
      }),
    ).then(() => undefined);
  }

  await loadPromise;

  const out = new Map<CutoutId, ProcessedCutout>();
  cutoutCanvasCache.forEach(({ canvas, aspect }, id) => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.max(1, maxAnisotropy);
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    out.set(id, { id, texture, aspect });
  });
  return out;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(6, 12, 24, 0.52)');
    grad.addColorStop(0.55, 'rgba(6, 12, 24, 0.24)');
    grad.addColorStop(1, 'rgba(6, 12, 24, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
