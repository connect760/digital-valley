export interface AssetManifestEntry {
  id: string;
  name: string;
  category: 'furniture' | 'retail' | 'lighting' | 'vegetation' | 'characters' | 'vehicles' | 'architecture';
  source: string;
  sourceUrl: string;
  license: string;
  format: 'gltf' | 'glb' | 'hdr';
  path: string;
  sizeBytes: number;
  dimensions: string;
  intendedApplication: string;
  importStatus: 'downloaded' | 'catalogued_unused' | 'procedural';
}

export interface AssetEcosystemStatus {
  id: string;
  name: string;
  url: string;
  status: 'connected' | 'requires_oauth' | 'catalog_only';
  detail: string;
}

export const ASSET_ECOSYSTEM_STATUS: AssetEcosystemStatus[] = [
  {
    id: 'polyhaven',
    name: 'Poly Haven Public API',
    url: 'https://api.polyhaven.com/',
    status: 'connected',
    detail: '15 CC0 1K glTF models (furniture, retail, quiver_tree_01, shrubs, ferns) & 3 CC0 HDRIs saved locally.',
  },
  {
    id: 'khronos_threejs',
    name: 'Khronos glTF-Sample-Assets & Three.js',
    url: 'https://github.com/KhronosGroup/glTF-Sample-Assets',
    status: 'connected',
    detail: 'CarConcept.glb (CC-BY-4.0, 97 meshes, 14 PBR textures) + textured Michelle.glb & readyplayer.me.glb.',
  },
  {
    id: '3dvalley_mcp',
    name: '3D Valley Remote MCP Server',
    url: 'https://3dvalley.com/mcp',
    status: 'requires_oauth',
    detail: 'Handshake HTTP 200 (37 tools discovered). search_assets returns HTTP 401 Unauthorized (OAuth 2.0 required).',
  },
];

export const ACQUIRED_3D_ASSETS: AssetManifestEntry[] = [
  {
    id: 'car_concept',
    name: 'Concept Luxury Grand Tourer',
    category: 'vehicles',
    source: 'Khronos glTF-Sample-Assets (Unity Fan)',
    sourceUrl: 'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept',
    license: 'CC-BY-4.0',
    format: 'glb',
    path: '/assets/3d/vehicles/CarConcept.glb',
    sizeBytes: 11778688,
    dimensions: '4.78m × 2.15m × 1.32m (97 meshes)',
    intendedApplication: 'VIP arrival court & moving boulevard fleet (6 instances)',
    importStatus: 'downloaded',
  },
  {
    id: 'michelle',
    name: 'Textured Female Executive (Michelle.glb)',
    category: 'characters',
    source: 'Three.js Official / Mixamo',
    sourceUrl: 'https://github.com/mrdoob/three.js/blob/dev/examples/models/gltf/Michelle.glb',
    license: 'MIT / Mixamo Sample',
    format: 'glb',
    path: '/assets/3d/characters/Michelle.glb',
    sizeBytes: 3276888,
    dimensions: '1.72m rigged skeletal woman (4 PBR textures)',
    intendedApplication: '6 animated women executives (walk/converse, non-dancing)',
    importStatus: 'downloaded',
  },
  {
    id: 'readyplayer_me',
    name: 'Textured Male Executive / Valet (readyplayer.me.glb)',
    category: 'characters',
    source: 'Three.js Official Examples',
    sourceUrl: 'https://github.com/mrdoob/three.js/blob/dev/examples/models/gltf/readyplayer.me.glb',
    license: 'MIT (Three.js repo)',
    format: 'glb',
    path: '/assets/3d/characters/readyplayer.me.glb',
    sizeBytes: 1838884,
    dimensions: '1.80m rigged humanoid (19 embedded PBR textures)',
    intendedApplication: '4 animated male executives & valets (walk/idle/converse)',
    importStatus: 'downloaded',
  },
  {
    id: 'xbot',
    name: 'Xbot.glb (Untextured Mannequin — Disabled)',
    category: 'characters',
    source: 'Three.js Official / Mixamo',
    sourceUrl: 'https://github.com/mrdoob/three.js/blob/dev/examples/models/gltf/Xbot.glb',
    license: 'MIT / Mixamo Sample',
    format: 'glb',
    path: '/assets/3d/characters/Xbot.glb',
    sizeBytes: 2930032,
    dimensions: 'Untextured robot rig',
    intendedApplication: 'Excluded from scene (caused giant mannequin defect)',
    importStatus: 'catalogued_unused',
  },
  {
    id: 'kira',
    name: 'kira.glb (Partial Upper-Body IK Rig)',
    category: 'characters',
    source: 'Three.js Official Examples',
    sourceUrl: 'https://github.com/mrdoob/three.js/blob/dev/examples/models/gltf/kira.glb',
    license: 'MIT (Three.js repo)',
    format: 'glb',
    path: '/assets/3d/characters/kira.glb',
    sizeBytes: 983004,
    dimensions: '23 upper-body joints (Draco)',
    intendedApplication: 'Catalogued only (missing leg rig for walking)',
    importStatus: 'catalogued_unused',
  },
  {
    id: 'quiver_tree_01',
    name: 'Quiver Tree 01 (Photogrammetry)',
    category: 'vegetation',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/quiver_tree_01',
    license: 'CC0 1.0',
    format: 'gltf',
    path: '/assets/3d/vegetation/quiver_tree_01/quiver_tree_01_1k.gltf',
    sizeBytes: 8881000,
    dimensions: '4.6m scaled avenue tree',
    intendedApplication: '10 Boulevard V1 avenue trees flanking Districts A–O',
    importStatus: 'downloaded',
  },
  {
    id: 'shrub_02',
    name: 'Architectural Shrub 02',
    category: 'vegetation',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/shrub_02',
    license: 'CC0 1.0',
    format: 'gltf',
    path: '/assets/3d/vegetation/shrub_02/shrub_02_1k.gltf',
    sizeBytes: 1971000,
    dimensions: '0.92m alpha-cutout foliage',
    intendedApplication: 'Planter box & storefront edge greenery',
    importStatus: 'downloaded',
  },
  {
    id: 'shrub_03',
    name: 'Architectural Shrub 03',
    category: 'vegetation',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/shrub_03',
    license: 'CC0 1.0',
    format: 'gltf',
    path: '/assets/3d/vegetation/shrub_03/shrub_03_1k.gltf',
    sizeBytes: 1625000,
    dimensions: '0.85m alpha-cutout foliage',
    intendedApplication: 'Promenade border & canal terrace planting',
    importStatus: 'downloaded',
  },
  {
    id: 'shrub_04',
    name: 'Architectural Shrub 04',
    category: 'vegetation',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/shrub_04',
    license: 'CC0 1.0',
    format: 'gltf',
    path: '/assets/3d/vegetation/shrub_04/shrub_04_1k.gltf',
    sizeBytes: 1908000,
    dimensions: '0.78m alpha-cutout foliage',
    intendedApplication: 'Canal bank landscaping',
    importStatus: 'downloaded',
  },
  {
    id: 'fern_02',
    name: 'Botanical Fern 02',
    category: 'vegetation',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/fern_02',
    license: 'CC0 1.0',
    format: 'gltf',
    path: '/assets/3d/vegetation/fern_02/fern_02_1k.gltf',
    sizeBytes: 1143000,
    dimensions: '0.58m frond cluster',
    intendedApplication: 'Entrance threshold accents',
    importStatus: 'downloaded',
  },
  {
    id: 'sofa_02',
    name: 'Luxury Lounge Sofa',
    category: 'furniture',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/sofa_02',
    license: 'CC0 1.0',
    format: 'gltf',
    path: '/assets/3d/furniture/sofa_02/sofa_02_1k.gltf',
    sizeBytes: 427171,
    dimensions: '2.1m × 0.9m × 0.85m',
    intendedApplication: 'District C & N VIP salon seating (customizable)',
    importStatus: 'downloaded',
  },
  {
    id: 'modern_arm_chair_01',
    name: 'Modern Arm Chair 01',
    category: 'furniture',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/modern_arm_chair_01',
    license: 'CC0 1.0',
    format: 'gltf',
    path: '/assets/3d/furniture/modern_arm_chair_01/modern_arm_chair_01_1k.gltf',
    sizeBytes: 2698032,
    dimensions: '0.8m × 0.8m × 0.82m',
    intendedApplication: 'Executive boutique seating (customizable)',
    importStatus: 'downloaded',
  },
  {
    id: 'modern_coffee_table_01',
    name: 'Modern Coffee Table 01',
    category: 'furniture',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/modern_coffee_table_01',
    license: 'CC0 1.0',
    format: 'gltf',
    path: '/assets/3d/furniture/modern_coffee_table_01/modern_coffee_table_01_1k.gltf',
    sizeBytes: 1331297,
    dimensions: '1.2m × 0.65m × 0.42m',
    intendedApplication: 'Retail salon center table (customizable)',
    importStatus: 'downloaded',
  },
  {
    id: 'wooden_display_shelves_01',
    name: 'Wooden Display Shelves 01',
    category: 'retail',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/wooden_display_shelves_01',
    license: 'CC0 1.0',
    format: 'gltf',
    path: '/assets/3d/retail/wooden_display_shelves_01/wooden_display_shelves_01_1k.gltf',
    sizeBytes: 471129,
    dimensions: '1.1m × 0.42m × 1.85m',
    intendedApplication: 'Modular retail shelving (customizable)',
    importStatus: 'downloaded',
  },
  {
    id: 'modern_wooden_cabinet',
    name: 'Modern Wooden Cabinet',
    category: 'retail',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/modern_wooden_cabinet',
    license: 'CC0 1.0',
    format: 'gltf',
    path: '/assets/3d/retail/modern_wooden_cabinet/modern_wooden_cabinet_1k.gltf',
    sizeBytes: 2855522,
    dimensions: '1.55m × 0.48m × 0.92m',
    intendedApplication: 'Checkout & display console counter',
    importStatus: 'downloaded',
  },
  {
    id: 'brass_vase_01',
    name: 'Brass Sculptural Vase',
    category: 'retail',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/brass_vase_01',
    license: 'CC0 1.0',
    format: 'gltf',
    path: '/assets/3d/retail/brass_vase_01/brass_vase_01_1k.gltf',
    sizeBytes: 842226,
    dimensions: '0.28m × 0.28m × 0.48m',
    intendedApplication: 'Luxury display accent',
    importStatus: 'downloaded',
  },
  {
    id: 'marble_bust_01',
    name: 'Marble Gallery Bust',
    category: 'retail',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/marble_bust_01',
    license: 'CC0 1.0',
    format: 'gltf',
    path: '/assets/3d/retail/marble_bust_01/marble_bust_01_1k.gltf',
    sizeBytes: 898283,
    dimensions: '0.36m × 0.32m × 0.56m',
    intendedApplication: 'Flagship atrium pedestal sculpture',
    importStatus: 'downloaded',
  },
  {
    id: 'modern_ceiling_lamp_01',
    name: 'Modern Ceiling Pendant Lamp',
    category: 'lighting',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/modern_ceiling_lamp_01',
    license: 'CC0 1.0',
    format: 'gltf',
    path: '/assets/3d/lighting/modern_ceiling_lamp_01/modern_ceiling_lamp_01_1k.gltf',
    sizeBytes: 436065,
    dimensions: '0.45m × 0.45m × 0.65m',
    intendedApplication: 'Boutique overhead pendant lighting',
    importStatus: 'downloaded',
  },
  {
    id: 'potted_plant_04',
    name: 'Potted Architectural Plant',
    category: 'vegetation',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/potted_plant_04',
    license: 'CC0 1.0',
    format: 'gltf',
    path: '/assets/3d/vegetation/potted_plant_04/potted_plant_04_1k.gltf',
    sizeBytes: 2122625,
    dimensions: '0.42m × 0.42m × 0.68m',
    intendedApplication: 'Interior & doorway greenery',
    importStatus: 'downloaded',
  },
  {
    id: 'planter_box_01',
    name: 'Exterior Planter Box',
    category: 'vegetation',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/planter_box_01',
    license: 'CC0 1.0',
    format: 'gltf',
    path: '/assets/3d/vegetation/planter_box_01/planter_box_01_1k.gltf',
    sizeBytes: 2339417,
    dimensions: '1.2m × 0.52m × 0.55m',
    intendedApplication: 'Promenade storefront street furniture',
    importStatus: 'downloaded',
  },
  {
    id: 'kloofendal_48d_partly_cloudy_puresky',
    name: 'Daytime Sky HDRI',
    category: 'lighting',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky',
    license: 'CC0 1.0',
    format: 'hdr',
    path: '/assets/3d/lighting/kloofendal_48d_partly_cloudy_puresky.hdr',
    sizeBytes: 1435119,
    dimensions: '1024×512 HDR',
    intendedApplication: 'Daytime PMREM reflections & IBL',
    importStatus: 'downloaded',
  },
  {
    id: 'venice_sunset',
    name: 'Golden Hour Sunset HDRI',
    category: 'lighting',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/venice_sunset',
    license: 'CC0 1.0',
    format: 'hdr',
    path: '/assets/3d/lighting/venice_sunset.hdr',
    sizeBytes: 1440400,
    dimensions: '1024×512 HDR',
    intendedApplication: 'Sunset PMREM reflections & IBL',
    importStatus: 'downloaded',
  },
  {
    id: 'kloppenheim_06_puresky',
    name: 'Twilight Sky HDRI',
    category: 'lighting',
    source: 'Poly Haven',
    sourceUrl: 'https://polyhaven.com/a/kloppenheim_06_puresky',
    license: 'CC0 1.0',
    format: 'hdr',
    path: '/assets/3d/lighting/kloppenheim_06_puresky.hdr',
    sizeBytes: 1173154,
    dimensions: '1024×512 HDR',
    intendedApplication: 'Twilight PMREM reflections & IBL',
    importStatus: 'downloaded',
  },
];

export interface FurnitureOverride {
  rotY: number;
  tint?: string;
}

export interface StorefrontConfig {
  unitCode: string;
  archStyle: 'Travertine Colonnade' | 'Bronze Pavilion' | 'Glass Gallery';
  accentColor: string;
  headline: string;
  externalUrl: string;
  enabledAssets: string[];
  furnitureOverrides?: Record<string, FurnitureOverride>;
  updatedAt: string;
}

const STORAGE_KEY = 'dcs_bricks_studio_configs_v1';

export function loadStorefrontConfigs(): Record<string, StorefrontConfig> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveStorefrontConfig(cfg: StorefrontConfig) {
  const all = loadStorefrontConfigs();
  all[cfg.unitCode] = cfg;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore storage quota errors
  }
}
