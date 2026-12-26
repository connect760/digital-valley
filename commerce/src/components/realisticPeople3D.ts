import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

/**
 * Realistic shoppers and professionals for the Square.
 *
 * Models and motion: Microsoft Rocketbox avatar library (MIT licence), converted to glTF and
 * compressed (meshopt geometry, WebP textures). Every person is a scanned-quality character with
 * motion-captured walking and standing animation, not a procedural pose.
 */

const publicUrl = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

export type PersonId =
  | 'business_female_01'
  | 'business_female_02'
  | 'business_male_02'
  | 'business_male_05'
  | 'emirati_female_abaya'
  | 'emirati_male_kandura'
  | 'female_adult_06'
  | 'female_adult_07'
  | 'male_adult_08'
  | 'male_adult_12';

const FEMALE: ReadonlySet<PersonId> = new Set<PersonId>([
  'business_female_01',
  'business_female_02',
  'emirati_female_abaya',
  'female_adult_06',
  'female_adult_07',
]);

export const PEOPLE_CAST: readonly PersonId[] = [
  'business_female_01',
  'business_male_02',
  'emirati_female_abaya',
  'business_male_05',
  'female_adult_07',
  'emirati_male_kandura',
  'business_female_02',
  'male_adult_08',
  'female_adult_06',
  'male_adult_12',
];

export interface PersonPlacement {
  person: PersonId;
  x: number;
  z: number;
  /** Facing, radians. For walkers this is derived from dir. */
  yaw?: number;
  mode: 'walk' | 'idle';
  dir?: 1 | -1;
  minZ?: number;
  maxZ?: number;
  /** 0..1, offsets the animation so neighbours do not move in step. */
  phase?: number;
  /** Slight pace variation, 0.9..1.1. */
  pace?: number;
}

export interface RealisticPeopleHandles {
  group: THREE.Group;
  update: (delta: number) => void;
  dispose: () => void;
  ready: Promise<number>;
}

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const gltfCache = new Map<string, Promise<GLTF>>();

function loadGltf(path: string): Promise<GLTF> {
  const hit = gltfCache.get(path);
  if (hit) return hit;
  const p = new Promise<GLTF>((resolve, reject) => {
    loader.load(publicUrl(path), resolve, undefined, (err) => {
      gltfCache.delete(path);
      reject(err);
    });
  });
  gltfCache.set(path, p);
  return p;
}

interface InPlaceClip {
  clip: THREE.AnimationClip;
  /** Metres per second the original capture travelled forward. */
  speed: number;
}

/**
 * The walk captures move the hips forward (root motion). Keep the natural sway and bounce but
 * remove the forward travel, so the character can follow a path at the capture's own speed.
 */
function toInPlace(src: THREE.AnimationClip): InPlaceClip {
  const clip = src.clone();
  let travelled = 0;
  for (const track of clip.tracks) {
    if (!/^Bip01\.position$/.test(track.name)) continue;
    const v = track.values;
    const n = v.length / 3;
    if (n < 2) continue;
    const x0 = v[0];
    const z0 = v[2];
    travelled = Math.hypot(v[(n - 1) * 3] - x0, v[(n - 1) * 3 + 2] - z0);
    for (let i = 0; i < n; i++) {
      v[i * 3] = x0;
      v[i * 3 + 2] = z0;
    }
  }
  return { clip, speed: clip.duration > 0 ? travelled / clip.duration : 0 };
}

interface Actor {
  wrap: THREE.Group;
  mixer: THREE.AnimationMixer;
  mode: 'walk' | 'idle';
  x: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  minZ: number;
  maxZ: number;
}

export function buildRealisticPeople(
  placements: PersonPlacement[],
  groundY: number,
): RealisticPeopleHandles {
  const group = new THREE.Group();
  group.name = 'RealisticPeople';
  const actors: Actor[] = [];
  const ownedMaterials = new Set<THREE.Material>();
  let disposed = false;

  const animPaths = {
    m_walk: '/assets/3d/people/m_walk.glb',
    f_walk: '/assets/3d/people/f_walk.glb',
    m_idle: '/assets/3d/people/m_idle.glb',
    f_idle: '/assets/3d/people/f_idle.glb',
  } as const;

  const needed = Array.from(new Set(placements.map((p) => p.person)));

  const ready = Promise.all([
    Promise.all(
      (Object.keys(animPaths) as Array<keyof typeof animPaths>).map((k) =>
        loadGltf(animPaths[k]).then((g) => [k, g.animations[0]] as const),
      ),
    ),
    // Load each person independently, so one missing file never empties the Square.
    Promise.all(
      needed.map((id) =>
        loadGltf(`/assets/3d/people/${id}.glb`)
          .then((g) => [id, g] as const)
          .catch(() => [id, null] as const),
      ),
    ),
  ]).then(([anims, people]) => {
    if (disposed) return 0;
    const clips = new Map<string, InPlaceClip>();
    for (const [k, clip] of anims) {
      if (clip) clips.set(k, k.endsWith('walk') ? toInPlace(clip) : { clip, speed: 0 });
    }
    const templates = new Map<PersonId, GLTF>();
    for (const [id, g] of people) if (g) templates.set(id, g);

    placements.forEach((pl, i) => {
      const tpl = templates.get(pl.person);
      if (!tpl) return;
      const female = FEMALE.has(pl.person);
      const anim = clips.get(`${female ? 'f' : 'm'}_${pl.mode}`);
      if (!anim) return;

      const body = cloneSkinned(tpl.scene) as THREE.Object3D;
      body.traverse((o) => {
        const mesh = o as THREE.SkinnedMesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        // Skinned bounds follow the bind pose; avoid people vanishing at the edge of the view.
        mesh.frustumCulled = false;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          const std = m as THREE.MeshStandardMaterial;
          if (std.isMeshStandardMaterial) {
            std.envMapIntensity = 0.9;
            ownedMaterials.add(std);
          }
        }
      });

      const wrap = new THREE.Group();
      wrap.add(body);
      const dir: 1 | -1 = pl.dir ?? 1;
      wrap.position.set(pl.x, groundY, pl.z);
      wrap.rotation.y = pl.mode === 'walk' ? (dir === 1 ? 0 : Math.PI) : (pl.yaw ?? 0);
      group.add(wrap);

      const mixer = new THREE.AnimationMixer(body);
      const action = mixer.clipAction(anim.clip);
      const pace = pl.pace ?? 1;
      action.timeScale = pace;
      action.play();
      action.time = (pl.phase ?? (i * 0.37) % 1) * anim.clip.duration;

      actors.push({
        wrap,
        mixer,
        mode: pl.mode,
        x: pl.x,
        z: pl.z,
        dir,
        speed: anim.speed * pace,
        minZ: pl.minZ ?? -84,
        maxZ: pl.maxZ ?? 88,
      });
    });
    return actors.length;
  });

  const update = (delta: number) => {
    const dt = Math.min(delta, 0.1);
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      a.mixer.update(dt);
      if (a.mode === 'walk') {
        a.z += a.dir * a.speed * dt;
        if (a.z < a.minZ) a.z = a.maxZ;
        else if (a.z > a.maxZ) a.z = a.minZ;
        a.wrap.position.z = a.z;
      }
    }
  };

  const dispose = () => {
    disposed = true;
    for (const a of actors) a.mixer.stopAllAction();
    ownedMaterials.forEach((m) => m.dispose());
  };

  return { group, update, dispose, ready };
}

export interface VisitorAvatarHandles {
  object: THREE.Group;
  /** Resolves true once the realistic avatar is in place. */
  ready: Promise<boolean>;
  /** speed in metres per second along the visitor's heading. */
  update: (delta: number, speed: number) => void;
  dispose: () => void;
}

/**
 * The visitor's own figure in Walk mode: a realistic person whose motion-captured walk speeds up
 * and slows down with the visitor, blending to a natural stance when they stop.
 */
export function buildVisitorAvatar(person: PersonId = 'business_male_02'): VisitorAvatarHandles {
  const object = new THREE.Group();
  object.name = 'VisitorAvatar';
  let mixer: THREE.AnimationMixer | null = null;
  let walk: THREE.AnimationAction | null = null;
  let idle: THREE.AnimationAction | null = null;
  let walkSpeed = 1;
  let walkWeight = 0;
  let disposed = false;
  const female = FEMALE.has(person);

  const ready = Promise.all([
    loadGltf(`/assets/3d/people/${person}.glb`),
    loadGltf(`/assets/3d/people/${female ? 'f' : 'm'}_walk.glb`),
    loadGltf(`/assets/3d/people/${female ? 'f' : 'm'}_idle.glb`),
  ])
    .then(([tpl, w, i]) => {
      if (disposed) return false;
      const body = cloneSkinned(tpl.scene) as THREE.Object3D;
      body.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
      });
      object.add(body);
      mixer = new THREE.AnimationMixer(body);
      const inPlace = toInPlace(w.animations[0]);
      walkSpeed = inPlace.speed || 1;
      walk = mixer.clipAction(inPlace.clip);
      idle = mixer.clipAction(i.animations[0]);
      walk.play();
      idle.play();
      walk.setEffectiveWeight(0);
      idle.setEffectiveWeight(1);
      return true;
    })
    .catch(() => false);

  const update = (delta: number, speed: number) => {
    if (!mixer || !walk || !idle) return;
    const dt = Math.min(delta, 0.1);
    const s = Math.abs(speed);
    const target = s > 0.15 ? 1 : 0;
    walkWeight = THREE.MathUtils.damp(walkWeight, target, 6, dt);
    walk.setEffectiveWeight(walkWeight);
    idle.setEffectiveWeight(1 - walkWeight);
    // Match the stride to the actual pace, within natural limits (no moonwalking at running speed).
    walk.timeScale = THREE.MathUtils.clamp(s / walkSpeed, 0.6, 1.9);
    mixer.update(dt);
  };

  const dispose = () => {
    disposed = true;
    mixer?.stopAllAction();
  };

  return { object, ready, update, dispose };
}
