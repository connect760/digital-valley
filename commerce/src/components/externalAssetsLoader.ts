import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import type { ParkTimeOfDay } from '../types';
import { loadStorefrontConfigs } from '../data/assetCatalog';

/** Files in public/ are served under the app's mount path (/digitalcommercesquare/), not the domain root. */
const publicUrl = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

const HDRI_PATHS: Record<ParkTimeOfDay, string> = {
  day: '/assets/3d/lighting/kloofendal_48d_partly_cloudy_puresky.hdr',
  sunset: '/assets/3d/lighting/venice_sunset.hdr',
  night: '/assets/3d/lighting/kloppenheim_06_puresky.hdr',
};

const hdriPromiseCache = new Map<ParkTimeOfDay, Promise<THREE.Texture>>();

/**
 * Loads genuine CC0 equirectangular HDRIs from Poly Haven (saved locally in /public/assets/3d/lighting/)
 * and converts them into PMREM environment maps for physically accurate reflections & IBL.
 */
export function loadHdriEnvironmentMap(
  renderer: THREE.WebGLRenderer,
  mode: ParkTimeOfDay,
): Promise<THREE.Texture> {
  const existing = hdriPromiseCache.get(mode);
  if (existing) return existing;

  const p = new Promise<THREE.Texture>((resolve, reject) => {
    const rgbe = new RGBELoader();
    rgbe.load(
      publicUrl(HDRI_PATHS[mode]),
      (hdrTex) => {
        try {
          hdrTex.mapping = THREE.EquirectangularReflectionMapping;
          const pmrem = new THREE.PMREMGenerator(renderer);
          pmrem.compileEquirectangularShader();
          const envRT = pmrem.fromEquirectangular(hdrTex);
          hdrTex.dispose();
          pmrem.dispose();
          resolve(envRT.texture);
        } catch (err) {
          hdriPromiseCache.delete(mode);
          reject(err);
        }
      },
      undefined,
      (err) => {
        hdriPromiseCache.delete(mode);
        reject(err);
      },
    );
  });

  hdriPromiseCache.set(mode, p);
  return p;
}

const gltfLoader = new GLTFLoader();
const staticModelCache = new Map<string, Promise<THREE.Group>>();
const rawGlbCache = new Map<string, Promise<THREE.Group>>();

function loadGltfRaw(path: string): Promise<THREE.Group> {
  const existing = rawGlbCache.get(path);
  if (existing) return existing;
  const p = new Promise<THREE.Group>((resolve, reject) => {
    gltfLoader.load(
      publicUrl(path),
      (gltf) => resolve(gltf.scene),
      undefined,
      (err) => {
        rawGlbCache.delete(path);
        reject(err);
      },
    );
  });
  rawGlbCache.set(path, p);
  return p;
}

function loadStaticGltfNormalized(
  path: string,
  targetSize: number,
  axis: 'height' | 'length' = 'height',
): Promise<THREE.Group> {
  const key = `${path}:${axis}:${targetSize.toFixed(2)}`;
  const cached = staticModelCache.get(key);
  if (cached) return cached;

  const p = new Promise<THREE.Group>((resolve, reject) => {
    gltfLoader.load(
      publicUrl(path),
      (gltf) => {
        const root = gltf.scene;
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const refDim = axis === 'length' ? Math.max(size.x, size.z) : size.y;
        const scale = targetSize / Math.max(0.05, refDim);

        root.scale.setScalar(scale);
        root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

        const wrapper = new THREE.Group();
        wrapper.add(root);
        wrapper.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        resolve(wrapper);
      },
      undefined,
      (err) => {
        staticModelCache.delete(key);
        reject(err);
      },
    );
  });

  staticModelCache.set(key, p);
  return p;
}

/**
 * Rotates a bone around a world-space axis (relative to the character root's orientation)
 * starting from its captured rest quaternion, so bone animation works reliably regardless
 * of Z-up / Y-up / 180°-flipped Mixamo or ReadyPlayerMe bind orientations.
 */
interface CapturedBone {
  bone: THREE.Bone;
  restLocalQ: THREE.Quaternion;
  parentRestWorldQInv: THREE.Quaternion;
}

// GLTFLoader removes ':' from node names, so Mixamo bones arrive as 'mixamorigLeftArm'.
function captureBone(root: THREE.Object3D, candidateNames: string[]): CapturedBone | null {
  let found: THREE.Bone | null = null;
  root.traverse((obj) => {
    if (found) return;
    if ((obj as THREE.Bone).isBone && candidateNames.includes(obj.name)) {
      found = obj as THREE.Bone;
    }
  });
  if (!found) return null;
  const bone = found as THREE.Bone;
  const parentWorldQ = new THREE.Quaternion();
  if (bone.parent) {
    bone.parent.getWorldQuaternion(parentWorldQ);
  }
  return {
    bone,
    restLocalQ: bone.quaternion.clone(),
    parentRestWorldQInv: parentWorldQ.invert(),
  };
}

const _tmpAxisQ = new THREE.Quaternion();
const _tmpParentWorldQ = new THREE.Quaternion();
const _tmpParentWorldQInv = new THREE.Quaternion();
const _tmpWorldDeltaQ = new THREE.Quaternion();
const _tmpWorldAxis = new THREE.Vector3();
const _axisX = new THREE.Vector3(1, 0, 0);
const _axisY = new THREE.Vector3(0, 1, 0);
const _axisZ = new THREE.Vector3(0, 0, 1);

function applyWorldAxisDelta(
  cap: CapturedBone | null,
  rootWorldQ: THREE.Quaternion,
  axis: THREE.Vector3,
  angle: number,
  resetFirst = true,
) {
  if (!cap) return;
  if (resetFirst) {
    cap.bone.quaternion.copy(cap.restLocalQ);
  }
  if (!cap.bone.parent) return;
  _tmpWorldAxis.copy(axis).applyQuaternion(rootWorldQ).normalize();
  _tmpAxisQ.setFromAxisAngle(_tmpWorldAxis, angle);
  cap.bone.parent.getWorldQuaternion(_tmpParentWorldQ);
  _tmpParentWorldQInv.copy(_tmpParentWorldQ).invert();
  const currentWorldQ = new THREE.Quaternion();
  cap.bone.getWorldQuaternion(currentWorldQ);
  _tmpWorldDeltaQ.copy(_tmpAxisQ).multiply(currentWorldQ);
  cap.bone.quaternion.copy(_tmpParentWorldQInv.multiply(_tmpWorldDeltaQ));
}

interface RiggedHumanActor {
  root: THREE.Group;
  mode: 'walk' | 'idle' | 'converse';
  x: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  phase: number;
  minZ: number;
  maxZ: number;
  bones: {
    spine: CapturedBone | null;
    neck: CapturedBone | null;
    head: CapturedBone | null;
    leftArm: CapturedBone | null;
    rightArm: CapturedBone | null;
    leftForeArm: CapturedBone | null;
    rightForeArm: CapturedBone | null;
    leftUpLeg: CapturedBone | null;
    rightUpLeg: CapturedBone | null;
    leftLeg: CapturedBone | null;
    rightLeg: CapturedBone | null;
  };
  armSignL: number;
  armSignR: number;
  legSign: number;
  baseY: number;
}

function buildRiggedHumanActor(
  template: THREE.Group,
  opts: {
    kind: 'female_michelle' | 'male_rpm';
    scale: number;
    x: number;
    y: number;
    z: number;
    yaw: number;
    mode: 'walk' | 'idle' | 'converse';
    dir: 1 | -1;
    speed: number;
    phase: number;
    minZ: number;
    maxZ: number;
    garmentTint?: number;
  },
): RiggedHumanActor {
  const wrapper = new THREE.Group();
  const clone = cloneSkinned(template);
  // Strict hard scale derived from verified raw mesh heights (NEVER Box3 on SkinnedMesh!)
  // Michelle.glb raw vertex height = 1.665m (Character root has scale 0.01 baked in)
  // readyplayer.me.glb raw vertex height = 1.873m (Armature scale 1.0)
  clone.scale.setScalar(opts.scale);
  wrapper.add(clone);
  wrapper.position.set(opts.x, opts.y, opts.z);
  wrapper.rotation.y = opts.yaw;
  wrapper.updateMatrixWorld(true);

  clone.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false; // prevent SkinnedMesh frustum culling pop-out
      if (opts.garmentTint !== undefined && mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const clonedMats = mats.map((m) => {
          const std = m.clone() as THREE.MeshStandardMaterial;
          const mName = (std.name || '').toLowerCase();
          // Only tint clothing/outfit materials subtly so skin/eyes/teeth/hair remain 100% natural!
          if (
            opts.kind === 'male_rpm' &&
            (mName.includes('outfit_top') || mName.includes('outfit_bottom'))
          ) {
            std.color.multiply(new THREE.Color(opts.garmentTint));
          } else if (opts.kind === 'female_michelle') {
            // Subtle warm-luxury wardrobe variation while preserving embedded PBR texture map
            std.color.lerp(new THREE.Color(opts.garmentTint), 0.16);
          }
          std.needsUpdate = true;
          return std;
        });
        mesh.material = Array.isArray(mesh.material) ? clonedMats : clonedMats[0];
      }
    }
  });

  const actor: RiggedHumanActor = {
    root: wrapper,
    mode: opts.mode,
    x: opts.x,
    z: opts.z,
    dir: opts.dir,
    speed: opts.speed,
    phase: opts.phase,
    minZ: opts.minZ,
    maxZ: opts.maxZ,
    bones: {
      spine: captureBone(clone, ['mixamorigSpine1', 'mixamorigSpine', 'Spine1', 'Spine']),
      neck: captureBone(clone, ['mixamorigNeck', 'Neck']),
      head: captureBone(clone, ['mixamorigHead', 'Head']),
      leftArm: captureBone(clone, ['mixamorigLeftArm', 'LeftArm']),
      rightArm: captureBone(clone, ['mixamorigRightArm', 'RightArm']),
      leftForeArm: captureBone(clone, ['mixamorigLeftForeArm', 'LeftForeArm']),
      rightForeArm: captureBone(clone, ['mixamorigRightForeArm', 'RightForeArm']),
      leftUpLeg: captureBone(clone, ['mixamorigLeftUpLeg', 'LeftUpLeg']),
      rightUpLeg: captureBone(clone, ['mixamorigRightUpLeg', 'RightUpLeg']),
      leftLeg: captureBone(clone, ['mixamorigLeftLeg', 'LeftLeg']),
      rightLeg: captureBone(clone, ['mixamorigRightLeg', 'RightLeg']),
    },
    // In +Z-facing Y-up character space: Left arm extends toward +X; rotating around +Z by -angle lowers +X toward -Y!
    armSignL: -1.0,
    armSignR: 1.0,
    // Rotating UpLeg around +X by -angle swings leg forward toward +Z!
    legSign: -1.0,
    baseY: opts.y,
  };

  // Immediately pose out of T-pose on frame 0
  poseRiggedHuman(actor, 0);
  return actor;
}

const _rootWQ = new THREE.Quaternion();

function poseRiggedHuman(actor: RiggedHumanActor, elapsed: number) {
  actor.root.updateMatrixWorld(false);
  actor.root.getWorldQuaternion(_rootWQ);

  const b = actor.bones;
  // Reset all bones to rest quaternion first
  Object.values(b).forEach((cap) => {
    if (cap) cap.bone.quaternion.copy(cap.restLocalQ);
  });

  if (actor.mode === 'walk') {
    const s = Math.sin(actor.phase);
    const sOpp = -s;
    // Lower arms cleanly out of T-pose into natural walking posture
    applyWorldAxisDelta(b.leftArm, _rootWQ, _axisZ, actor.armSignL * 1.24, false);
    applyWorldAxisDelta(b.rightArm, _rootWQ, _axisZ, actor.armSignR * 1.24, false);
    // Natural forward/back arm swing
    applyWorldAxisDelta(b.leftArm, _rootWQ, _axisX, sOpp * 0.28, false);
    applyWorldAxisDelta(b.rightArm, _rootWQ, _axisX, s * 0.28, false);
    // Relaxed elbow bend
    applyWorldAxisDelta(b.leftForeArm, _rootWQ, _axisX, -0.32 + Math.max(0, sOpp) * -0.14, false);
    applyWorldAxisDelta(b.rightForeArm, _rootWQ, _axisX, -0.32 + Math.max(0, s) * -0.14, false);
    // Leg stride + knee bend on backswing
    applyWorldAxisDelta(b.leftUpLeg, _rootWQ, _axisX, actor.legSign * s * 0.42, false);
    applyWorldAxisDelta(b.rightUpLeg, _rootWQ, _axisX, actor.legSign * sOpp * 0.42, false);
    const kneeL = Math.max(0, -s) * 0.56 + 0.06;
    const kneeR = Math.max(0, -sOpp) * 0.56 + 0.06;
    applyWorldAxisDelta(b.leftLeg, _rootWQ, _axisX, kneeL, false);
    applyWorldAxisDelta(b.rightLeg, _rootWQ, _axisX, kneeR, false);
    // Subtle torso twist & vertical bounce
    applyWorldAxisDelta(b.spine, _rootWQ, _axisY, s * 0.06, false);
    actor.root.position.y = actor.baseY + Math.abs(Math.cos(actor.phase)) * 0.025;
  } else if (actor.mode === 'converse') {
    const breath = Math.sin(elapsed * 1.6 + actor.phase);
    const gesture = Math.sin(elapsed * 1.1 + actor.phase * 1.3);
    applyWorldAxisDelta(b.leftArm, _rootWQ, _axisZ, actor.armSignL * 1.26, false);
    applyWorldAxisDelta(b.rightArm, _rootWQ, _axisZ, actor.armSignR * 1.14, false);
    applyWorldAxisDelta(b.rightArm, _rootWQ, _axisX, -0.26 - Math.max(0, gesture) * 0.14, false);
    applyWorldAxisDelta(b.leftForeArm, _rootWQ, _axisX, -0.24, false);
    applyWorldAxisDelta(b.rightForeArm, _rootWQ, _axisX, -0.58 - gesture * 0.16, false);
    applyWorldAxisDelta(b.spine, _rootWQ, _axisX, breath * 0.022, false);
    applyWorldAxisDelta(b.head, _rootWQ, _axisY, Math.sin(elapsed * 0.65 + actor.phase) * 0.16, false);
    applyWorldAxisDelta(b.head, _rootWQ, _axisX, Math.sin(elapsed * 0.9 + actor.phase) * 0.05, false);
  } else {
    // Relaxed poised executive idle stance
    const breath = Math.sin(elapsed * 1.45 + actor.phase);
    applyWorldAxisDelta(b.leftArm, _rootWQ, _axisZ, actor.armSignL * 1.28, false);
    applyWorldAxisDelta(b.rightArm, _rootWQ, _axisZ, actor.armSignR * 1.28, false);
    applyWorldAxisDelta(b.leftForeArm, _rootWQ, _axisX, -0.22, false);
    applyWorldAxisDelta(b.rightForeArm, _rootWQ, _axisX, -0.24, false);
    applyWorldAxisDelta(b.spine, _rootWQ, _axisX, breath * 0.02, false);
    applyWorldAxisDelta(b.head, _rootWQ, _axisY, Math.sin(elapsed * 0.5 + actor.phase) * 0.12, false);
  }
}

export interface AssetLoadReport {
  loaded: string[];
  failed: string[];
  counts: {
    realHumans: number;
    realCars: number;
    realTrees: number;
    realShrubs: number;
    realInteriorItems: number;
  };
}

export interface BoulevardAssetsHandles {
  group: THREE.Group;
  update: (delta: number) => void;
  dispose: () => void;
  getReport: () => AssetLoadReport;
  rotateEditableItem: (id: string, deltaRad: number) => number;
  tintEditableItem: (id: string, hex: string) => void;
}

/**
 * Populates the Demonstration Boulevard (Districts A, B, C, N, O) exclusively with REAL downloaded
 * GLB/glTF 3D assets (zero photo planes, zero mannequin Xbot meshes, zero boxy placeholder cars):
 * - 10 textured rigged 3D humans (6 female Michelle.glb + 4 male readyplayer.me.glb, animated out of T-pose)
 * - 6 detailed CarConcept.glb luxury vehicles (97 meshes, 14 PBR textures, clearcoat paint variants)
 * - 10 real CC0 Poly Haven photogrammetry trees (quiver_tree_01) + shrubs & ferns (shrub_02/03/04, fern_02)
 * - 5 furnished retail interiors using 10 Poly Haven CC0 glTF models (District C editable live!)
 */
export function buildDemonstrationBoulevardAssets(
  onReport?: (report: AssetLoadReport) => void,
): BoulevardAssetsHandles {
  const group = new THREE.Group();
  const riggedActors: RiggedHumanActor[] = [];
  const movingCars: Array<{ obj: THREE.Object3D; x: number; z: number; dir: 1 | -1; speed: number; minZ: number; maxZ: number }> = [];
  const editableItems = new Map<string, THREE.Object3D>();
  const savedDistC = loadStorefrontConfigs()['DIST-C']?.furnitureOverrides || {};
  const report: AssetLoadReport = {
    loaded: [],
    failed: [],
    counts: {
      realHumans: 0,
      realCars: 0,
      realTrees: 0,
      realShrubs: 0,
      realInteriorItems: 0,
    },
  };
  let disposed = false;
  let elapsed = 0;

  const applyTintToObject = (obj: THREE.Object3D, hex: string) => {
    const targetColor = new THREE.Color(hex);
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const cloned = mats.map((m) => {
          const std = m.clone() as THREE.MeshStandardMaterial;
          std.color.copy(targetColor);
          std.needsUpdate = true;
          return std;
        });
        mesh.material = Array.isArray(mesh.material) ? cloned : cloned[0];
      }
    });
  };

  const notify = () => onReport?.({ ...report, loaded: [...report.loaded], failed: [...report.failed], counts: { ...report.counts } });
  const markLoaded = (name: string) => {
    if (!report.loaded.includes(name)) report.loaded.push(name);
    notify();
  };
  const markFailed = (name: string) => {
    if (!report.failed.includes(name)) report.failed.push(name);
    notify();
  };

  const placeStatic = (
    path: string,
    targetSize: number,
    axis: 'height' | 'length',
    placements: Array<{ x: number; y: number; z: number; rotY?: number; scale?: number; editId?: string }>,
    bucket: 'realTrees' | 'realShrubs' | 'realInteriorItems',
    label: string,
  ) => {
    loadStaticGltfNormalized(path, targetSize, axis)
      .then((template) => {
        if (disposed) return;
        for (const pl of placements) {
          const inst = template.clone(true);
          inst.position.set(pl.x, pl.y, pl.z);
          if (pl.rotY !== undefined) inst.rotation.y = pl.rotY;
          if (pl.scale !== undefined) inst.scale.setScalar(pl.scale);
          if (pl.editId) {
            const ov = savedDistC[pl.editId];
            if (ov) {
              inst.rotation.y = ov.rotY;
              if (ov.tint) applyTintToObject(inst, ov.tint);
            }
            editableItems.set(pl.editId, inst);
          }
          group.add(inst);
          report.counts[bucket]++;
        }
        markLoaded(label);
      })
      .catch(() => markFailed(label));
  };

  // Exact ground & pavilion floor heights
  const floorY = 0.56;
  const walkY = 0.04;

  /* =====================================================================
   * 1. FIVE FURNISHED 3D RETAIL INTERIORS (Districts A, B, C, N, O)
   * ===================================================================== */
  placeStatic(
    '/assets/3d/furniture/sofa_02/sofa_02_1k.gltf',
    0.84,
    'height',
    [
      { x: -12.6, y: floorY, z: 61.5, rotY: Math.PI / 2, editId: 'sofa_02' },
      { x: 12.6, y: floorY, z: 93.4, rotY: -Math.PI / 2 },
    ],
    'realInteriorItems',
    'sofa_02_1k.gltf',
  );
  placeStatic(
    '/assets/3d/furniture/modern_arm_chair_01/modern_arm_chair_01_1k.gltf',
    0.82,
    'height',
    [
      { x: -12.4, y: floorY, z: 66.8, rotY: Math.PI * 0.65, editId: 'modern_arm_chair_01' },
      { x: -12.4, y: floorY, z: 77.6, rotY: Math.PI * 0.55 },
      { x: 12.4, y: floorY, z: 77.8, rotY: -Math.PI * 0.55 },
    ],
    'realInteriorItems',
    'modern_arm_chair_01_1k.gltf',
  );
  placeStatic(
    '/assets/3d/furniture/modern_coffee_table_01/modern_coffee_table_01_1k.gltf',
    0.42,
    'height',
    [
      { x: -11.9, y: floorY, z: 61.5, rotY: Math.PI / 2, editId: 'modern_coffee_table_01' },
      { x: -11.95, y: floorY, z: 78.6, rotY: Math.PI / 2 },
      { x: 11.9, y: floorY, z: 93.4, rotY: -Math.PI / 2 },
    ],
    'realInteriorItems',
    'modern_coffee_table_01_1k.gltf',
  );
  placeStatic(
    '/assets/3d/retail/wooden_display_shelves_01/wooden_display_shelves_01_1k.gltf',
    1.65,
    'height',
    [
      { x: -13.15, y: floorY, z: 98.4, rotY: Math.PI / 2 },
      { x: -13.15, y: floorY, z: 66.2, rotY: Math.PI / 2, editId: 'wooden_display_shelves_01' },
      { x: 13.15, y: floorY, z: 82.6, rotY: -Math.PI / 2 },
    ],
    'realInteriorItems',
    'wooden_display_shelves_01_1k.gltf',
  );
  placeStatic(
    '/assets/3d/retail/modern_wooden_cabinet/modern_wooden_cabinet_1k.gltf',
    0.92,
    'height',
    [
      { x: -12.75, y: floorY, z: 93.6, rotY: Math.PI / 2 },
      { x: -12.75, y: floorY, z: 82.4, rotY: Math.PI / 2 },
      { x: 12.75, y: floorY, z: 78.6, rotY: -Math.PI / 2 },
    ],
    'realInteriorItems',
    'modern_wooden_cabinet_1k.gltf',
  );
  placeStatic(
    '/assets/3d/retail/brass_vase_01/brass_vase_01_1k.gltf',
    0.42,
    'height',
    [
      { x: -11.9, y: floorY + 0.42, z: 61.5, rotY: 0 },
      { x: -11.95, y: floorY + 0.42, z: 78.6, rotY: 1.1 },
      { x: 11.9, y: floorY + 0.42, z: 93.4, rotY: 0.5 },
    ],
    'realInteriorItems',
    'brass_vase_01_1k.gltf',
  );
  placeStatic(
    '/assets/3d/retail/marble_bust_01/marble_bust_01_1k.gltf',
    0.56,
    'height',
    [
      { x: -12.75, y: floorY + 0.92, z: 93.6, rotY: Math.PI / 2 },
      { x: -12.75, y: floorY + 0.92, z: 82.4, rotY: Math.PI / 2 },
      { x: 12.75, y: floorY + 0.92, z: 78.6, rotY: -Math.PI / 2 },
    ],
    'realInteriorItems',
    'marble_bust_01_1k.gltf',
  );
  placeStatic(
    '/assets/3d/lighting/modern_ceiling_lamp_01/modern_ceiling_lamp_01_1k.gltf',
    0.42,
    'height',
    [
      { x: -12.2, y: floorY + 1.44, z: 61.5 },
      { x: -12.2, y: floorY + 1.44, z: 96.0 },
      { x: 12.2, y: floorY + 1.44, z: 93.4 },
    ],
    'realInteriorItems',
    'modern_ceiling_lamp_01_1k.gltf',
  );
  placeStatic(
    '/assets/3d/vegetation/potted_plant_04/potted_plant_04_1k.gltf',
    0.72,
    'height',
    [
      { x: -11.95, y: floorY, z: 68.2 },
      { x: -11.95, y: floorY, z: 99.6 },
      { x: -11.95, y: floorY, z: 83.8 },
      { x: 11.95, y: floorY, z: 98.8 },
      { x: 11.95, y: floorY, z: 83.6 },
    ],
    'realShrubs',
    'potted_plant_04_1k.gltf',
  );
  placeStatic(
    '/assets/3d/vegetation/planter_box_01/planter_box_01_1k.gltf',
    0.56,
    'height',
    [
      { x: -9.85, y: walkY, z: 70.6, rotY: Math.PI / 2 },
      { x: -9.85, y: walkY, z: 57.6, rotY: Math.PI / 2 },
      { x: 9.85, y: walkY, z: 70.6, rotY: Math.PI / 2 },
      { x: -9.85, y: walkY, z: 89.2, rotY: Math.PI / 2 },
      { x: 9.85, y: walkY, z: 89.2, rotY: Math.PI / 2 },
    ],
    'realShrubs',
    'planter_box_01_1k.gltf',
  );

  /* =====================================================================
   * 2. REAL CC0 PHOTOGRAMMETRY TREES & SHRUBS (Poly Haven 1K glTF)
   *    10 detailed quiver_tree_01 avenue trees + lush shrubs & ferns
   * ===================================================================== */
  placeStatic(
    '/assets/3d/vegetation/quiver_tree_01/quiver_tree_01_1k.gltf',
    4.6,
    'height',
    [
      { x: -10.05, y: walkY, z: 55.2, rotY: 0.4, scale: 0.96 },
      { x: 10.05, y: walkY, z: 55.2, rotY: 2.1, scale: 1.02 },
      { x: -10.05, y: walkY, z: 60.4, rotY: 1.5, scale: 0.9 },
      { x: 10.05, y: walkY, z: 60.4, rotY: 3.8, scale: 1.08 },
      { x: -10.05, y: walkY, z: 74.2, rotY: 2.7, scale: 1.04 },
      { x: 10.05, y: walkY, z: 74.2, rotY: 0.9, scale: 0.94 },
      { x: -10.05, y: walkY, z: 86.2, rotY: 4.1, scale: 1.0 },
      { x: 10.05, y: walkY, z: 86.2, rotY: 1.9, scale: 0.98 },
      { x: -10.05, y: walkY, z: 98.4, rotY: 0.8, scale: 1.1 },
      { x: 10.05, y: walkY, z: 98.4, rotY: 3.2, scale: 1.05 },
    ],
    'realTrees',
    'quiver_tree_01_1k.gltf',
  );

  placeStatic(
    '/assets/3d/vegetation/shrub_02/shrub_02_1k.gltf',
    0.92,
    'height',
    [
      { x: -9.85, y: walkY + 0.36, z: 70.6, rotY: 0.3 },
      { x: 9.85, y: walkY + 0.36, z: 70.6, rotY: 1.4 },
      { x: -9.85, y: walkY, z: 62.4, rotY: 2.1 },
      { x: 9.85, y: walkY, z: 62.4, rotY: 0.8 },
      { x: -9.85, y: walkY, z: 76.8, rotY: 1.9 },
      { x: 9.85, y: walkY, z: 76.8, rotY: 3.4 },
    ],
    'realShrubs',
    'shrub_02_1k.gltf',
  );

  placeStatic(
    '/assets/3d/vegetation/shrub_03/shrub_03_1k.gltf',
    0.85,
    'height',
    [
      { x: -9.85, y: walkY + 0.36, z: 57.6, rotY: 1.1 },
      { x: -9.85, y: walkY + 0.36, z: 89.2, rotY: 2.6 },
      { x: 9.85, y: walkY + 0.36, z: 89.2, rotY: 0.4 },
      { x: -4.45, y: walkY, z: 52.0, rotY: 1.7 },
      { x: 4.45, y: walkY, z: 52.0, rotY: 3.1 },
    ],
    'realShrubs',
    'shrub_03_1k.gltf',
  );

  placeStatic(
    '/assets/3d/vegetation/shrub_04/shrub_04_1k.gltf',
    0.78,
    'height',
    [
      { x: -7.45, y: walkY, z: 58.2, rotY: 0.6 },
      { x: 7.45, y: walkY, z: 58.2, rotY: 2.4 },
      { x: -7.45, y: walkY, z: 73.2, rotY: 1.8 },
      { x: 7.45, y: walkY, z: 73.2, rotY: 0.2 },
    ],
    'realShrubs',
    'shrub_04_1k.gltf',
  );

  placeStatic(
    '/assets/3d/vegetation/fern_02/fern_02_1k.gltf',
    0.58,
    'height',
    [
      { x: -9.75, y: walkY, z: 65.4, rotY: 0.5 },
      { x: 9.75, y: walkY, z: 65.4, rotY: 2.2 },
      { x: -9.75, y: walkY, z: 81.2, rotY: 1.3 },
      { x: 9.75, y: walkY, z: 81.2, rotY: 3.7 },
    ],
    'realShrubs',
    'fern_02_1k.gltf',
  );

  /* =====================================================================
   * 3. REAL DETAILED 3D VEHICLES (CarConcept.glb — 97 meshes, 14 PBR textures)
   *    Khronos Group glTF-Sample-Assets (CC-BY-4.0, no brand trademarks)
   * ===================================================================== */
  const carSpecs: Array<{
    x: number;
    z: number;
    rotY: number;
    paint1: number;
    paint2: number;
    speed: number;
    dir: 1 | -1;
    minZ: number;
    maxZ: number;
  }> = [
    // 3 hero parked luxury arrivals right beside the VIP Esplanade & District C
    { x: -3.15, z: 70.8, rotY: Math.PI, paint1: 0x0c2454, paint2: 0xd0d7e2, speed: 0, dir: -1, minZ: -86, maxZ: 92 }, // Sovereign Navy & Platinum
    { x: -3.15, z: 62.2, rotY: Math.PI, paint1: 0x0a5e42, paint2: 0x162420, speed: 0, dir: -1, minZ: -86, maxZ: 92 }, // Emerald Racing Green
    { x: 3.15, z: 66.8, rotY: 0, paint1: 0x8e1222, paint2: 0x1c1416, speed: 0, dir: 1, minZ: -86, maxZ: 92 }, // Carmine Crimson
    // 3 additional moving luxury grand tourers cruising the Demonstration Boulevard north lanes
    { x: -3.15, z: 36.0, rotY: Math.PI, paint1: 0xc2a26c, paint2: 0x1d1c19, speed: 7.4, dir: -1, minZ: -84, maxZ: 46 }, // Champagne Bronze
    { x: 3.15, z: 12.0, rotY: 0, paint1: 0xe8edf4, paint2: 0x141d2c, speed: 7.8, dir: 1, minZ: -84, maxZ: 46 }, // Pearl White
    { x: 3.15, z: -28.0, rotY: 0, paint1: 0x262d38, paint2: 0x9aa6b5, speed: 8.2, dir: 1, minZ: -84, maxZ: 46 }, // Torched Graphite
  ];

  loadGltfRaw('/assets/3d/vehicles/CarConcept.glb')
    .then((rawCar) => {
      if (disposed) return;
      rawCar.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(rawCar);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const targetLen = 4.78;
      const scale = targetLen / Math.max(0.5, Math.max(size.x, size.z));

      for (const spec of carSpecs) {
        const carWrap = new THREE.Group();
        const carInst = rawCar.clone(true);
        carInst.scale.setScalar(scale);
        carInst.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

        // Customize clearcoat metallic paint finish per vehicle instance
        carInst.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            if (mesh.material) {
              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              const cloned = mats.map((m) => {
                const nm = (m.name || '').toLowerCase();
                if (nm.includes('paint 1')) {
                  const p = m.clone() as THREE.MeshPhysicalMaterial;
                  p.color.setHex(spec.paint1);
                  p.roughness = 0.16;
                  p.metalness = 0.84;
                  if ('clearcoat' in p) {
                    p.clearcoat = 1.0;
                    p.clearcoatRoughness = 0.05;
                  }
                  p.envMapIntensity = 1.35;
                  return p;
                }
                if (nm.includes('paint 2')) {
                  const p = m.clone() as THREE.MeshPhysicalMaterial;
                  p.color.setHex(spec.paint2);
                  p.roughness = 0.2;
                  p.metalness = 0.8;
                  p.envMapIntensity = 1.25;
                  return p;
                }
                return m;
              });
              mesh.material = Array.isArray(mesh.material) ? cloned : cloned[0];
            }
          }
        });

        carWrap.add(carInst);
        carWrap.position.set(spec.x, walkY, spec.z);
        carWrap.rotation.y = spec.rotY;
        group.add(carWrap);
        report.counts.realCars++;

        if (spec.speed > 0) {
          movingCars.push({
            obj: carWrap,
            x: spec.x,
            z: spec.z,
            dir: spec.dir,
            speed: spec.speed,
            minZ: spec.minZ,
            maxZ: spec.maxZ,
          });
        }
      }
      markLoaded('CarConcept.glb');
    })
    .catch(() => markFailed('CarConcept.glb'));

  /* =====================================================================
   * 4. REAL TEXTURED 3D HUMAN CHARACTERS (NO Xbot mannequins, NO giants!)
   *    6 female executives (Michelle.glb) + 4 male executives/valets (readyplayer.me.glb)
   * ===================================================================== */
  const femalePlacements: Array<{
    x: number;
    z: number;
    yaw: number;
    mode: 'walk' | 'idle' | 'converse';
    dir: 1 | -1;
    speed: number;
    phase: number;
    tint: number;
  }> = [
    // Featured female executives conversing right beside the parked Navy/Emerald/Crimson CarConcept vehicles
    { x: -0.35, z: 67.2, yaw: 0.15, mode: 'converse', dir: -1, speed: 0, phase: 0.0, tint: 0xf4eee2 },
    { x: -0.65, z: 68.35, yaw: Math.PI - 0.15, mode: 'converse', dir: -1, speed: 0, phase: 1.4, tint: 0xc8a472 },
    // Female executive walking toward the camera right along the sunny travertine promenade
    { x: 0.92, z: 73.2, yaw: Math.PI, mode: 'walk', dir: -1, speed: 1.18, phase: 0.2, tint: 0x0f765a },
    // Female executive strolling north toward District C/D
    { x: -1.12, z: 75.8, yaw: 0, mode: 'walk', dir: 1, speed: 1.12, phase: 1.9, tint: 0x7c1f35 },
    // Storefront VIP shoppers outside West District C & East District O
    { x: -8.65, z: 65.8, yaw: Math.PI * 0.3, mode: 'converse', dir: -1, speed: 0, phase: 0.7, tint: 0x1e3a68 },
    { x: 8.65, z: 67.4, yaw: -Math.PI * 0.35, mode: 'walk', dir: -1, speed: 1.14, phase: 2.8, tint: 0xd4b686 },
  ];

  loadGltfRaw('/assets/3d/characters/Michelle.glb')
    .then((rawMichelle) => {
      if (disposed) return;
      for (const pl of femalePlacements) {
        const actor = buildRiggedHumanActor(rawMichelle, {
          kind: 'female_michelle',
          // Michelle.glb raw vertex height = 1.665m (baked 0.01 scale on Character root) -> exact 1.72m!
          scale: 1.03,
          x: pl.x,
          y: walkY,
          z: pl.z,
          yaw: pl.yaw,
          mode: pl.mode,
          dir: pl.dir,
          speed: pl.speed,
          phase: pl.phase,
          minZ: 50,
          maxZ: 88,
          garmentTint: pl.tint,
        });
        riggedActors.push(actor);
        group.add(actor.root);
        report.counts.realHumans++;
      }
      markLoaded('Michelle.glb');
    })
    .catch(() => markFailed('Michelle.glb'));

  const malePlacements: Array<{
    x: number;
    z: number;
    yaw: number;
    mode: 'walk' | 'idle' | 'converse';
    dir: 1 | -1;
    speed: number;
    phase: number;
    tint: number;
  }> = [
    // Valets & executives beside the parked CarConcept fleet
    { x: -1.68, z: 70.6, yaw: -Math.PI * 0.45, mode: 'idle', dir: -1, speed: 0, phase: 0.5, tint: 0x15233d },
    { x: 1.68, z: 66.8, yaw: Math.PI * 0.45, mode: 'idle', dir: 1, speed: 0, phase: 1.8, tint: 0x1f2b42 },
    // Executive strolling south on the West travertine esplanade sidewalk
    { x: -8.35, z: 71.2, yaw: 0, mode: 'walk', dir: 1, speed: 1.24, phase: 0.9, tint: 0x3b4454 },
    // Buyer conversing beside District C / O facade
    { x: 8.55, z: 62.8, yaw: -Math.PI * 0.55, mode: 'converse', dir: -1, speed: 0, phase: 2.3, tint: 0x5c4b37 },
  ];

  loadGltfRaw('/assets/3d/characters/readyplayer.me.glb')
    .then((rawRpm) => {
      if (disposed) return;
      for (const pl of malePlacements) {
        const actor = buildRiggedHumanActor(rawRpm, {
          kind: 'male_rpm',
          // readyplayer.me.glb raw vertex height = 1.873m (scale 1.0) -> exact 1.80m!
          scale: 0.96,
          x: pl.x,
          y: walkY,
          z: pl.z,
          yaw: pl.yaw,
          mode: pl.mode,
          dir: pl.dir,
          speed: pl.speed,
          phase: pl.phase,
          minZ: 50,
          maxZ: 88,
          garmentTint: pl.tint,
        });
        riggedActors.push(actor);
        group.add(actor.root);
        report.counts.realHumans++;
      }
      markLoaded('readyplayer.me.glb');
    })
    .catch(() => markFailed('readyplayer.me.glb'));

  const update = (delta: number) => {
    elapsed += delta;
    for (let i = 0; i < riggedActors.length; i++) {
      const a = riggedActors[i];
      if (a.mode === 'walk') {
        a.z += a.dir * a.speed * delta;
        if (a.z < a.minZ) a.z = a.maxZ;
        if (a.z > a.maxZ) a.z = a.minZ;
        a.phase += a.speed * delta * 3.85;
        a.root.position.z = a.z;
      }
      poseRiggedHuman(a, elapsed);
    }
    for (let i = 0; i < movingCars.length; i++) {
      const c = movingCars[i];
      c.z += c.dir * c.speed * delta;
      if (c.z < c.minZ) c.z = c.maxZ;
      if (c.z > c.maxZ) c.z = c.minZ;
      c.obj.position.z = c.z;
    }
  };

  const dispose = () => {
    disposed = true;
    group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else mesh.material.dispose();
      }
    });
  };

  return {
    group,
    update,
    dispose,
    getReport: () => ({
      ...report,
      loaded: [...report.loaded],
      failed: [...report.failed],
      counts: { ...report.counts },
    }),
    rotateEditableItem: (id: string, deltaRad: number) => {
      const obj = editableItems.get(id);
      if (!obj) return 0;
      obj.rotation.y += deltaRad;
      return obj.rotation.y;
    },
    tintEditableItem: (id: string, hex: string) => {
      const obj = editableItems.get(id);
      if (!obj) return;
      applyTintToObject(obj, hex);
    },
  };
}
