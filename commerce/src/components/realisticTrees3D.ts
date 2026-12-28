import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/**
 * Realistic avenue trees: ash, oak and aspen grown with EZ-Tree (MIT) and baked into small
 * glTF files (bark and leaf textures, meshopt + WebP). Each species is drawn as one instanced
 * mesh for the branches and one for the leaves, so dozens of full trees cost a few draw calls.
 */

const publicUrl = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

const SPECIES = [
  { file: '/assets/3d/vegetation/trees/ash.glb', height: 9.2 },
  { file: '/assets/3d/vegetation/trees/oak.glb', height: 8.4 },
  { file: '/assets/3d/vegetation/trees/aspen.glb', height: 10.5 },
];

export interface RealisticTreesHandles {
  group: THREE.Group;
  /** Number of trees placed, once loaded; 0 if the files could not load. */
  ready: Promise<number>;
  dispose: () => void;
}

/** coords: [x, y, z, yaw]. The first `avenueCount` are the promenade avenue (always ash, in line). */
export function buildRealisticTrees(
  coords: Array<[number, number, number, number]>,
  avenueCount: number,
  shadows: boolean,
): RealisticTreesHandles {
  const group = new THREE.Group();
  group.name = 'RealisticTrees';
  const owned: Array<{ dispose: () => void }> = [];
  let disposed = false;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  const ready = Promise.all(
    SPECIES.map(
      (sp) =>
        new Promise<THREE.Group | null>((resolve) =>
          loader.load(publicUrl(sp.file), (g) => resolve(g.scene), undefined, () => resolve(null)),
        ),
    ),
  ).then((scenes) => {
    if (disposed || scenes.some((s) => !s)) return 0;
    // Assign each place a species: the avenue stays uniform (ash), gardens mix all three.
    const buckets: number[][] = SPECIES.map(() => []);
    coords.forEach((_, i) => {
      const k = i < avenueCount ? 0 : (i * 7) % SPECIES.length;
      buckets[k].push(i);
    });

    scenes.forEach((scene, k) => {
      const root = scene as THREE.Group;
      root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root);
      const h = box.max.y - box.min.y;
      const unit = SPECIES[k].height / Math.max(h, 0.001);
      const ids = buckets[k];
      if (!ids.length) return;
      root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        // The files are quantised (meshopt), so the node matrix is kept and folded into each
        // instance matrix instead of being baked into the small integer vertex data.
        const geo = mesh.geometry;
        owned.push(geo);
        const local = new THREE.Matrix4().makeTranslation(0, -box.min.y, 0).multiply(mesh.matrixWorld);
        const src = mesh.material as THREE.MeshStandardMaterial;
        const mat = src.clone();
        const leafy = Boolean(mat.alphaMap) || mat.alphaTest > 0 || mat.transparent || /leaf|leaves/i.test(mat.name + mesh.name);
        if (leafy) {
          mat.transparent = false;
          mat.alphaTest = Math.max(mat.alphaTest, 0.5);
          mat.side = THREE.DoubleSide;
          mat.roughness = 0.75;
        } else {
          mat.roughness = 0.95;
        }
        mat.metalness = 0;
        owned.push(mat);
        const inst = new THREE.InstancedMesh(geo, mat, ids.length);
        const m = new THREE.Matrix4();
        const q = new THREE.Quaternion();
        const p = new THREE.Vector3();
        const sc = new THREE.Vector3();
        ids.forEach((ci, j) => {
          const [x, y, z, yaw] = coords[ci];
          const s = unit * (ci < avenueCount ? 1 : 0.85 + ((ci * 13) % 30) / 100);
          p.set(x, y, z);
          q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
          sc.set(s, s, s);
          m.compose(p, q, sc).multiply(local);
          inst.setMatrixAt(j, m);
        });
        inst.instanceMatrix.needsUpdate = true;
        inst.castShadow = shadows;
        inst.receiveShadow = true;
        inst.computeBoundingSphere();
        group.add(inst);
      });
    });
    return coords.length;
  });

  const dispose = () => {
    disposed = true;
    owned.forEach((o) => o.dispose());
  };

  return { group, ready, dispose };
}
