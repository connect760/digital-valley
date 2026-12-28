import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  ArrowRight,
  Bike,
  Building2,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Footprints,
  Landmark,
  Layers,
  MapPin,
  Moon,
  Network,
  Pause,
  Play,
  Search,
  Sparkles,
  Store,
  Sun,
  Sunrise,
  Trees,
  Gem,
  SlidersHorizontal,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  COMMERCE_TRANSECTS,
  GATE_LANDMARKS,
  ICONIC_TOWERS,
  mapRetailSpacesTo3D,
  type CameraPreset,
} from '../data/commerceSquareMapData';
import { SEVEN_PARK_EXPERIENCES } from '../data/greatParkData';
import type {
  AutonomousLeadInvite,
  DashboardView,
  ParkTimeOfDay,
  RetailClientSio,
  RetailSpaceUnit,
  RetailZone,
  SioBusinessSession,
  TransitMode,
} from '../types';
import { formatCurrency, formatSqFt, getMonthlyRent } from '../utils/format';
import {
  applyParkTimeOfDayAtmosphere,
  buildCommerceSquareScene,
  disposeSceneResources,
  type SceneLayerGroups,
  type SelectableMapItem,
  type TimeOfDayLightingRig,
} from './commerceSquare3dSceneBuilder';
import { MasterplanSchematic, NonAdditiveTooltip } from './ArchitecturalVisuals';
import { DcsEmblem } from './DcsEmblem';
import { PhotorealisticCinemaTour } from './PhotorealisticCinemaTour';
import { buildSkyMatchedEnvironmentMap } from './pbrTextureGenerator';
import { SpaceStatusLabel } from './StatusLabel';
import {
  animateHumanBikePose,
  animateHumanIdle,
  animateHumanWalk,
} from './humanCharacters3D';
import {
  buildDemonstrationBoulevardAssets,
  loadHdriEnvironmentMap,
  type BoulevardAssetsHandles,
} from './externalAssetsLoader';
import { loadStorefrontConfigs, saveStorefrontConfig } from '../data/assetCatalog';
import {
  buildPromenadeLife,
  buildTransitRigs,
  type PromenadeLifeHandles,
  type TransitRigHandles,
} from './transitModels3D';
import { buildVisitorAvatar } from './realisticPeople3D';
import { buildRealisticTrees } from './realisticTrees3D';
import { BOUTIQUES, GALLERY_ENTRANCE_VIEW, GALLERY_ORIGIN, buildLuxuryGallery, type BoutiqueId } from './luxuryGallery3D';

interface CommerceSquare3DViewProps {
  spaces: RetailSpaceUnit[];
  sios: RetailClientSio[];
  sessions: SioBusinessSession[];
  leads: AutonomousLeadInvite[];
  initialTransitMode?: TransitMode;
  onTransitModeChange?: (mode: TransitMode) => void;
  onEnterDistrict?: (letter: string) => void;
  onNavigate: (view: DashboardView) => void;
  onInspectZone: (zone: RetailZone) => void;
  onSelectSio: (sioId: string) => void;
}

const _tempForward = new THREE.Vector3();
const _tempRight = new THREE.Vector3();
const _tempMove = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookPos = new THREE.Vector3();
const _tempPodLookAt = new THREE.Vector3();

function detectSoftwareWebGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function getTransectLabelFromZ(z: number): string {
  let closest = COMMERCE_TRANSECTS[0];
  let bestDist = Infinity;
  for (const tr of COMMERCE_TRANSECTS) {
    const d = Math.abs(tr.z - z);
    if (d < bestDist) {
      bestDist = d;
      closest = tr;
    }
  }
  return `${closest.westLabel} · ${closest.eastLabel}`;
}

export function CommerceSquare3DView({
  spaces,
  sios,
  sessions,
  leads,
  initialTransitMode = 'orbit',
  onTransitModeChange,
  onEnterDistrict,
  onNavigate,
  onInspectZone,
  onSelectSio,
}: CommerceSquare3DViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rigRef = useRef<TimeOfDayLightingRig | null>(null);
  const sceneGroupsRef = useRef<SceneLayerGroups | null>(null);
  const envTexRef = useRef<THREE.Texture | null>(null);
  const transitRigRef = useRef<TransitRigHandles | null>(null);
  const promenadeLifeRef = useRef<PromenadeLifeHandles | null>(null);
  const boulevardAssetsRef = useRef<BoulevardAssetsHandles | null>(null);
  const bloomPassRef = useRef<UnrealBloomPass | null>(null);
  const envIsCachedHdriRef = useRef<boolean>(false);
  const transitModeRef = useRef<TransitMode>(initialTransitMode);
  const autoCruiseRef = useRef<boolean>(true);
  const riderStateRef = useRef({
    x: 0,
    y: 0,
    z: 86,
    heading: 0, // 0 faces -Z toward Aurelia Sanctuary Park
    speed: 0,
    cruiseT: 0.08,
    bank: 0,
    wheelAngle: 0,
    stridePhase: 0,
    carpetAlt: 18,
  });
  const flyTargetRef = useRef<{
    pos: [number, number, number];
    target: [number, number, number];
    active: boolean;
    /** Move there at once (used to step between the Square and the Grand Gallery). */
    jump?: boolean;
  }>({
    pos: CAMERA_PRESETS[0].position,
    target: CAMERA_PRESETS[0].target,
    active: false,
  });

  const [viewEngine, setViewEngine] = useState<'cinema' | 'spatial3d'>('spatial3d');
  const [transitMode, setTransitMode] = useState<TransitMode>(initialTransitMode);
  const [autoCruise, setAutoCruise] = useState<boolean>(true);
  const [rideTelemetry, setRideTelemetry] = useState<{ speedKmh: number; altitudeM: number }>({
    speedKmh: 0,
    altitudeM: 0,
  });
  const [activePresetId, setActivePresetId] = useState<string>('vip-street-level');
  const [timeOfDay, setTimeOfDay] = useState<ParkTimeOfDay>('day');
  const [sideFilter, setSideFilter] = useState<'all' | 'west' | 'east'>('all');
  const [qualityProfile, setQualityProfile] = useState<'high' | 'medium' | 'low'>('high');
  const [insideShowroom, setInsideShowroom] = useState<boolean>(false);
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string>('sofa_02');
  const [studioSaveNote, setStudioSaveNote] = useState<string | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  // Visitors see the 3D world first; the detailed panels open only when asked for.
  const [panelsOpen, setPanelsOpen] = useState<boolean>(false);
  const [inGallery, setInGallery] = useState<boolean>(false);
  const inGalleryRef = useRef<boolean>(false);
  const [activeBoutique, setActiveBoutique] = useState<BoutiqueId | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const stageRef = useRef<HTMLElement | null>(null);
  const [show2DPlanRef, setShow2DPlanRef] = useState<boolean>(false);
  const [layers, setLayers] = useState({
    districts: true,
    towers: true,
    park: true,
    // Floating labels and network arcs stay off for visitors; they can be turned on in Options.
    transectLabels: false,
    sioLinks: false,
  });
  const [webglError, setWebglError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<SelectableMapItem | null>(() => {
    const mapped = mapRetailSpacesTo3D(spaces);
    const firstLot = mapped.find((d) => d.unit.unitCode === 'DIST-S') || mapped[0];
    if (!firstLot) return null;
    return {
      kind: 'district',
      data: firstLot,
      assignedSio: sios.find((s) => s.retailUnitCode === firstLot.unit.unitCode),
    };
  });
  const [focusTransect, setFocusTransect] = useState('Sovereign Core Bridge');
  const [directoryTab, setDirectoryTab] = useState<'all' | 'districts' | 'towers' | 'gates'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const mappedLots = useMemo(() => mapRetailSpacesTo3D(spaces), [spaces]);
  const totalSqFt = useMemo(() => spaces.reduce((sum, u) => sum + u.sqFt, 0), [spaces]);
  const westSqFt = useMemo(
    () => spaces.filter((u) => u.corridorSide === 'West').reduce((s, u) => s + u.sqFt, 0),
    [spaces],
  );
  const eastSqFt = useMemo(
    () => spaces.filter((u) => u.corridorSide === 'East').reduce((s, u) => s + u.sqFt, 0),
    [spaces],
  );
  const avgDistrictSqFt = useMemo(
    () => Math.round(totalSqFt / Math.max(1, spaces.length)),
    [totalSqFt, spaces.length],
  );
  const avgTowerSqFt = useMemo(
    () => Math.round(totalSqFt / ICONIC_TOWERS.length),
    [totalSqFt],
  );

  const flyToCoordinates = (
    pos: [number, number, number],
    target: [number, number, number],
    presetId?: string,
  ) => {
    setViewEngine('spatial3d');
    if (transitModeRef.current !== 'orbit') {
      setTransitMode('orbit');
      transitModeRef.current = 'orbit';
      onTransitModeChange?.('orbit');
    }
    flyTargetRef.current = { pos, target, active: true };
    if (presetId) setActivePresetId(presetId);
  };

  const enterGallery = () => {
    inGalleryRef.current = true;
    setInGallery(true);
    setActiveBoutique(null);
    setInsideShowroom(false);
    flyToCoordinates(GALLERY_ENTRANCE_VIEW.camera, GALLERY_ENTRANCE_VIEW.target);
    flyTargetRef.current.jump = true;
  };

  const goToBoutique = (id: BoutiqueId) => {
    const b = BOUTIQUES.find((x) => x.id === id);
    if (!b) return;
    if (!inGalleryRef.current) {
      enterGallery();
    }
    setActiveBoutique(id);
    flyToCoordinates(b.camera, b.target);
  };

  const leaveGallery = () => {
    inGalleryRef.current = false;
    setInGallery(false);
    setActiveBoutique(null);
    flyToCoordinates(CAMERA_PRESETS[0].position, CAMERA_PRESETS[0].target, CAMERA_PRESETS[0].id);
    flyTargetRef.current.jump = true;
  };

  const handleSelectTransitMode = (mode: TransitMode) => {
    if (mode !== 'orbit' && inGalleryRef.current) {
      inGalleryRef.current = false;
      setInGallery(false);
      setActiveBoutique(null);
    }
    setTransitMode(mode);
    transitModeRef.current = mode;
    onTransitModeChange?.(mode);
    if (mode !== 'orbit') {
      flyTargetRef.current.active = false;
      setAutoCruise(true);
      autoCruiseRef.current = true;
      const rs = riderStateRef.current;
      rs.bank = 0;
      if (mode === 'carpet') {
        rs.carpetAlt = Math.max(14, Math.min(44, rs.carpetAlt || 18));
        rs.y = rs.carpetAlt;
      } else {
        rs.y = 0;
      }
    } else {
      flyTargetRef.current = {
        pos: CAMERA_PRESETS[0].position,
        target: CAMERA_PRESETS[0].target,
        active: true,
      };
    }
  };

  const handleResetRide = () => {
    const rs = riderStateRef.current;
    rs.x = 0;
    rs.z = 86;
    rs.heading = 0;
    rs.cruiseT = 0.04;
    rs.bank = 0;
    rs.carpetAlt = 18;
    rs.y = transitModeRef.current === 'carpet' ? 18 : 0;
    setAutoCruise(true);
    autoCruiseRef.current = true;
  };

  const handleSelectPreset = (preset: CameraPreset) => {
    setInsideShowroom(false);
    flyToCoordinates(preset.position, preset.target, preset.id);
  };

  const handleToggleShowroom = () => {
    if (!insideShowroom) {
      setInsideShowroom(true);
      flyToCoordinates([-10.2, 2.05, 64.2], [-12.75, 1.15, 63.4], 'vip-street-level');
    } else {
      setInsideShowroom(false);
      flyToCoordinates(CAMERA_PRESETS[0].position, CAMERA_PRESETS[0].target, CAMERA_PRESETS[0].id);
    }
  };

  const persistFurnitureOverride = (id: string, patch: { rotY?: number; tint?: string }) => {
    const all = loadStorefrontConfigs();
    const existing = all['DIST-C'] || {
      unitCode: 'DIST-C',
      archStyle: 'Travertine Colonnade' as const,
      accentColor: '#D9B471',
      headline: 'DIST-C Flagship Atelier',
      externalUrl: '',
      enabledAssets: ['sofa_02', 'modern_arm_chair_01', 'modern_coffee_table_01', 'wooden_display_shelves_01'],
      updatedAt: new Date().toISOString(),
    };
    const prevOv = existing.furnitureOverrides?.[id] || { rotY: Math.PI / 2 };
    existing.furnitureOverrides = {
      ...(existing.furnitureOverrides || {}),
      [id]: {
        rotY: patch.rotY ?? prevOv.rotY,
        tint: patch.tint ?? prevOv.tint,
      },
    };
    existing.updatedAt = new Date().toISOString();
    saveStorefrontConfig(existing);
    setStudioSaveNote('Saved to DIST-C');
    window.setTimeout(() => setStudioSaveNote(null), 1800);
  };

  const handleRotateFurniture = (deltaRad: number) => {
    const nextRot = boulevardAssetsRef.current?.rotateEditableItem(selectedFurnitureId, deltaRad);
    if (nextRot !== undefined) persistFurnitureOverride(selectedFurnitureId, { rotY: nextRot });
  };

  const handleTintFurniture = (hex: string) => {
    boulevardAssetsRef.current?.tintEditableItem(selectedFurnitureId, hex);
    persistFurnitureOverride(selectedFurnitureId, { tint: hex });
  };

  // Dynamic High / Medium / Low Quality Profile switching
  useEffect(() => {
    const r = rendererRef.current;
    if (!r) return;
    const isSw = detectSoftwareWebGl();
    if (qualityProfile === 'high') {
      r.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio, 2));
      r.shadowMap.enabled = !isSw;
      if (bloomPassRef.current) bloomPassRef.current.enabled = true;
    } else if (qualityProfile === 'medium') {
      r.setPixelRatio(1);
      r.shadowMap.enabled = !isSw;
      if (bloomPassRef.current) bloomPassRef.current.enabled = false;
    } else {
      r.setPixelRatio(0.75);
      r.shadowMap.enabled = false;
      if (bloomPassRef.current) bloomPassRef.current.enabled = false;
    }
  }, [qualityProfile]);

  useEffect(() => {
    setTransitMode(initialTransitMode);
    transitModeRef.current = initialTransitMode;
    if (initialTransitMode !== 'orbit') {
      setAutoCruise(true);
      autoCruiseRef.current = true;
    }
  }, [initialTransitMode]);

  useEffect(() => {
    autoCruiseRef.current = autoCruise;
  }, [autoCruise]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    } else if (el.requestFullscreen) {
      void el.requestFullscreen().catch(() => setIsFullscreen((v) => !v));
    } else {
      // Phones without the Fullscreen API (iPhone Safari): fill the window instead.
      setIsFullscreen((v) => !v);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'h' || e.key === 'H') {
        setPanelsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Sync visibility layers without resetting WebGL
  useEffect(() => {
    const groups = sceneGroupsRef.current;
    if (!groups) return;
    groups.districtsGroup.visible = layers.districts;
    groups.westDistrictsGroup.visible = layers.districts && (sideFilter === 'all' || sideFilter === 'west');
    groups.eastDistrictsGroup.visible = layers.districts && (sideFilter === 'all' || sideFilter === 'east');
    groups.towersGroup.visible = layers.towers;
    groups.westTowersGroup.visible = layers.towers && (sideFilter === 'all' || sideFilter === 'west');
    groups.eastTowersGroup.visible = layers.towers && (sideFilter === 'all' || sideFilter === 'east');
    groups.parkGroup.visible = layers.park;
    groups.transectLabelsGroup.visible = layers.transectLabels;
    groups.sioArcsGroup.visible = layers.sioLinks;
  }, [layers, sideFilter]);

  // Sync Daytime / Sunset / Nighttime lighting dynamically
  useEffect(() => {
    if (!sceneRef.current || !rigRef.current || !sceneGroupsRef.current) return;
    applyParkTimeOfDayAtmosphere({
      mode: timeOfDay,
      scene: sceneRef.current,
      rig: rigRef.current,
      groups: sceneGroupsRef.current,
      renderer: rendererRef.current ?? undefined,
    });
    if (bloomPassRef.current) {
      bloomPassRef.current.strength = timeOfDay === 'day' ? 0.03 : timeOfDay === 'sunset' ? 0.1 : 0.16;
      bloomPassRef.current.threshold = timeOfDay === 'day' ? 1.28 : 1.02;
    }
    if (rendererRef.current) {
      const r = rendererRef.current;
      const sc = sceneRef.current;
      const nextEnv = buildSkyMatchedEnvironmentMap(r, timeOfDay);
      if (envTexRef.current && !envIsCachedHdriRef.current) envTexRef.current.dispose();
      envTexRef.current = nextEnv;
      envIsCachedHdriRef.current = false;
      sc.environment = nextEnv;

      // Progressively upgrade scene.environment to the genuine CC0 Poly Haven HDRI
      let cancelled = false;
      loadHdriEnvironmentMap(r, timeOfDay)
        .then((hdrEnv) => {
          if (cancelled || sceneRef.current !== sc) return;
          if (envTexRef.current && !envIsCachedHdriRef.current) envTexRef.current.dispose();
          envTexRef.current = hdrEnv;
          envIsCachedHdriRef.current = true;
          sc.environment = hdrEnv;
        })
        .catch(() => {
          // Retain procedural sky-matched PMREM env map
        });
      transitRigRef.current?.setTimeOfDay(timeOfDay);
      promenadeLifeRef.current?.setTimeOfDay(timeOfDay);
      return () => {
        cancelled = true;
      };
    }
    transitRigRef.current?.setTimeOfDay(timeOfDay);
    promenadeLifeRef.current?.setTimeOfDay(timeOfDay);
  }, [timeOfDay]);

  useEffect(() => {
    if (viewEngine !== 'spatial3d') return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('Interactive 3D WebGL context unavailable in this browser environment.');
      return;
    }

    setWebglError(null);
    rendererRef.current = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.78;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const width = container.clientWidth || 1000;
    const height = container.clientHeight || 640;
    renderer.setSize(width, height, false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x88b4dc);
    scene.fog = new THREE.FogExp2(0xa5c3de, 0.00068);
    sceneRef.current = scene;

    const envTex = buildSkyMatchedEnvironmentMap(renderer, timeOfDay);
    envTexRef.current = envTex;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.25, 1150);
    camera.position.set(...CAMERA_PRESETS[0].position);
    camera.layers.enable(0);
    camera.layers.enable(1);

    const hemiLight = new THREE.HemisphereLight(0xd4e8ff, 0x1f3628, 0.36);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff0d4, 2.25);
    keyLight.position.set(110, 175, 118);
    keyLight.castShadow = !isSoftwareGl;
    const shadowSize = isSoftwareGl ? 1024 : 4096;
    keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    keyLight.shadow.radius = 2.6;
    keyLight.shadow.camera.left = -145;
    keyLight.shadow.camera.right = 145;
    keyLight.shadow.camera.top = 165;
    keyLight.shadow.camera.bottom = -165;
    keyLight.shadow.camera.near = 20;
    keyLight.shadow.camera.far = 420;
    keyLight.shadow.bias = -0.00035;
    keyLight.shadow.normalBias = 0.025;
    keyLight.target.position.set(0, 0, -6);
    scene.add(keyLight);
    scene.add(keyLight.target);

    const rimLight = new THREE.DirectionalLight(0x6bbbe8, 0.32);
    rimLight.position.set(-90, 90, -140);
    scene.add(rimLight);

    const rig: TimeOfDayLightingRig = { hemiLight, keyLight, rimLight };
    rigRef.current = rig;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2 - 0.025;
    controls.minDistance = 2.6;
    controls.maxDistance = 360;
    controls.screenSpacePanning = false;
    controls.update();

    const builtGroups = buildCommerceSquareScene({
      scene,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
      isSoftwareGl,
      spaces,
      sios,
      sessions,
      leads,
    });
    sceneGroupsRef.current = builtGroups;

    // Realistic avenue and garden trees replace the simple stand-ins once they have loaded.
    // Phones and slower computers get the promenade avenue only.
    const compactTrees = window.innerWidth < 768 || (navigator.hardwareConcurrency || 8) <= 4;
    const featureTrees = builtGroups.featureTrees;
    const treeCoords = compactTrees ? featureTrees.coords.slice(0, featureTrees.avenueCount) : featureTrees.coords;
    const realisticTrees = buildRealisticTrees(treeCoords, featureTrees.avenueCount, !isSoftwareGl);
    builtGroups.parkGroup.add(realisticTrees.group);
    realisticTrees.ready.then((n) => {
      if (n > 0) featureTrees.hideSimpleTrees(treeCoords.length);
    });

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const transitRig = buildTransitRigs(maxAniso, timeOfDay);
    // Realistic visitor figure for Walk mode; the simple figure stays until it has loaded.
    const visitorAvatar = buildVisitorAvatar('business_male_02');
    visitorAvatar.object.rotation.y = Math.PI; // faces the direction of travel, like the rig it replaces
    transitRig.walker.add(visitorAvatar.object);
    let visitorAvatarReady = false;
    // The Grand Gallery of sample showrooms, built once and shown only when the visitor is there.
    const compactGallery = window.innerWidth < 768 || (navigator.hardwareConcurrency || 8) <= 4;
    const gallery = buildLuxuryGallery({ compact: compactGallery, isSoftwareGl });
    gallery.group.visible = false;
    scene.add(gallery.group);
    let galleryCameraMode = false;
    visitorAvatar.ready.then((ok) => {
      if (ok) {
        visitorAvatarReady = true;
        transitRig.walkerRig.root.visible = false;
      }
    });
    scene.add(transitRig.root);
    transitRigRef.current = transitRig;

    const promenadeLife = buildPromenadeLife(maxAniso, timeOfDay);
    scene.add(promenadeLife.group);
    promenadeLifeRef.current = promenadeLife;

    const boulevardAssets = buildDemonstrationBoulevardAssets((report) => {
      if (report.failed.length > 0) {
        console.warn('[DCS 3D Assets] Failed imports:', report.failed);
      } else {
        console.info('[DCS 3D Assets] Loaded:', report.loaded.length, 'files', report.counts);
      }
    });
    scene.add(boulevardAssets.group);
    boulevardAssetsRef.current = boulevardAssets;

    // Upgrade initial environment map to genuine downloaded CC0 Poly Haven HDRI
    loadHdriEnvironmentMap(renderer, timeOfDay)
      .then((hdrEnv) => {
        if (sceneRef.current !== scene) return;
        if (envTexRef.current && !envIsCachedHdriRef.current) envTexRef.current.dispose();
        envTexRef.current = hdrEnv;
        envIsCachedHdriRef.current = true;
        scene.environment = hdrEnv;
      })
      .catch(() => {
        // Fallback procedural PMREM stays active
      });

    // Smooth closed scenic tour loop running down the Promenade, around Aurelia Park, and flanking wings
    const cruiseLoop = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 0, 92),
        new THREE.Vector3(0, 0, 12),
        new THREE.Vector3(0, 0, -68),
        new THREE.Vector3(-22, 0, -108),
        new THREE.Vector3(0, 0, -124),
        new THREE.Vector3(24, 0, -106),
        new THREE.Vector3(18, 0, -32),
        new THREE.Vector3(18, 0, 56),
      ],
      true,
    );

    applyParkTimeOfDayAtmosphere({
      mode: timeOfDay,
      scene,
      rig,
      groups: builtGroups,
      renderer,
    });

    builtGroups.districtsGroup.visible = layers.districts;
    builtGroups.westDistrictsGroup.visible = layers.districts && (sideFilter === 'all' || sideFilter === 'west');
    builtGroups.eastDistrictsGroup.visible = layers.districts && (sideFilter === 'all' || sideFilter === 'east');
    builtGroups.towersGroup.visible = layers.towers;
    builtGroups.westTowersGroup.visible = layers.towers && (sideFilter === 'all' || sideFilter === 'west');
    builtGroups.eastTowersGroup.visible = layers.towers && (sideFilter === 'all' || sideFilter === 'east');
    builtGroups.parkGroup.visible = layers.park;
    builtGroups.transectLabelsGroup.visible = layers.transectLabels;
    builtGroups.sioArcsGroup.visible = layers.sioLinks;

    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        timeOfDay === 'day' ? 0.03 : timeOfDay === 'sunset' ? 0.1 : 0.16,
        0.22,
        timeOfDay === 'day' ? 1.28 : 1.02,
      );
      bloomPassRef.current = bloomPass;
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL context paused; click Reset Demo or reload to restore 3D view.');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const onControlsStart = () => {
      flyTargetRef.current.active = false;
    };
    controls.addEventListener('start', onControlsStart);

    const pressedKeys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE'].includes(
          e.code,
        )
      ) {
        pressedKeys.add(e.code);
        flyTargetRef.current.active = false;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const mouse = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverTime = 0;

    const updateMouseCoords = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 60) return;
      lastHoverTime = now;
      updateMouseCoords(e.clientX, e.clientY);
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(builtGroups.clickables, true);
      const visibleHit = hits.find((h) => {
        let cur: THREE.Object3D | null = h.object;
        while (cur) {
          if (!cur.visible) return false;
          cur = cur.parent;
        }
        return true;
      });
      renderer.domElement.style.cursor = visibleHit ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;
      updateMouseCoords(e.clientX, e.clientY);
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(builtGroups.clickables, true);
      const hit = hits.find((h) => {
        let cur: THREE.Object3D | null = h.object;
        while (cur) {
          if (!cur.visible) return false;
          cur = cur.parent;
        }
        return Boolean(h.object.userData.selectableItem);
      });
      if (hit?.object.userData.selectableItem) {
        setSelectedItem(hit.object.userData.selectableItem as SelectableMapItem);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(320, entry.contentRect.width);
      const h = Math.max(320, entry.contentRect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (composer) {
        composer.setSize(w, h);
      }
      if (bloomPass) {
        bloomPass.resolution.set(w, h);
      }
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let transectTimer = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.elapsedTime;

      const mode = transitModeRef.current;
      const activeRig = transitRigRef.current;
      if (activeRig) {
        activeRig.walker.visible = mode === 'walk';
        activeRig.carpet.visible = mode === 'carpet';
        activeRig.ebike.visible = mode === 'ebike';
      }

      // Grand Gallery: step there at once, keep the camera close, and only draw what is near.
      if (flyTargetRef.current.jump) {
        flyTargetRef.current.jump = false;
        camera.position.set(...flyTargetRef.current.pos);
        controls.target.set(...flyTargetRef.current.target);
      }
      const wantGallery = inGalleryRef.current;
      if (wantGallery !== galleryCameraMode) {
        galleryCameraMode = wantGallery;
        gallery.group.visible = wantGallery;
        camera.far = wantGallery ? 90 : 1150;
        camera.near = wantGallery ? 0.05 : 0.25;
        camera.updateProjectionMatrix();
        controls.minDistance = wantGallery ? 0.35 : 2.6;
        controls.maxDistance = wantGallery ? 16 : 360;
      }
      if (wantGallery) gallery.update(delta, elapsed);

      if (mode === 'orbit') {
        if (flyTargetRef.current.active) {
          _targetCamPos.set(...flyTargetRef.current.pos);
          _targetLookPos.set(...flyTargetRef.current.target);
          const lambda = 4.6;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, lambda, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, lambda, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, lambda, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLookPos.x, lambda, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLookPos.y, lambda, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLookPos.z, lambda, delta);

          if (
            camera.position.distanceTo(_targetCamPos) < 0.5 &&
            controls.target.distanceTo(_targetLookPos) < 0.5
          ) {
            flyTargetRef.current.active = false;
          }
        }

        if (pressedKeys.size > 0) {
          camera.getWorldDirection(_tempForward);
          _tempForward.y = 0;
          if (_tempForward.lengthSq() > 0.0001) _tempForward.normalize();
          _tempRight.crossVectors(_tempForward, camera.up).normalize();
          _tempMove.set(0, 0, 0);

          const speed = 52 * delta;
          if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) _tempMove.addScaledVector(_tempForward, speed);
          if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) _tempMove.addScaledVector(_tempForward, -speed);
          if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) _tempMove.addScaledVector(_tempRight, speed);
          if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) _tempMove.addScaledVector(_tempRight, -speed);
          if (pressedKeys.has('KeyE')) _tempMove.y += speed * 0.65;
          if (pressedKeys.has('KeyQ')) _tempMove.y -= speed * 0.65;

          camera.position.add(_tempMove);
          controls.target.add(_tempMove);
          camera.position.y = Math.max(1.3, Math.min(280, camera.position.y));
        }
      } else {
        // Active Walk / Magic Carpet / E-Bike Mode
        const rs = riderStateRef.current;
        const maxSpeed = mode === 'walk' ? 11 : mode === 'ebike' ? 24 : 28;
        const manualSteer =
          pressedKeys.has('KeyW') ||
          pressedKeys.has('KeyS') ||
          pressedKeys.has('KeyA') ||
          pressedKeys.has('KeyD') ||
          pressedKeys.has('ArrowUp') ||
          pressedKeys.has('ArrowDown') ||
          pressedKeys.has('ArrowLeft') ||
          pressedKeys.has('ArrowRight');

        if (manualSteer && autoCruiseRef.current) {
          autoCruiseRef.current = false;
          setAutoCruise(false);
        }

        let targetBank = 0;
        if (autoCruiseRef.current) {
          const loopSpeed = mode === 'walk' ? 0.022 : mode === 'ebike' ? 0.048 : 0.058;
          rs.cruiseT = (rs.cruiseT + loopSpeed * delta) % 1;
          const pt = cruiseLoop.getPointAt(rs.cruiseT);
          const ahead = cruiseLoop.getPointAt((rs.cruiseT + 0.018) % 1);
          const prevHeading = rs.heading;
          rs.x = THREE.MathUtils.damp(rs.x, pt.x, 4.5, delta);
          rs.z = THREE.MathUtils.damp(rs.z, pt.z, 4.5, delta);
          const desiredHeading = Math.atan2(-(ahead.x - pt.x), -(ahead.z - pt.z));
          const diff = Math.atan2(Math.sin(desiredHeading - prevHeading), Math.cos(desiredHeading - prevHeading));
          rs.heading += diff * Math.min(1, delta * 4.5);
          targetBank = THREE.MathUtils.clamp(-diff * 1.8, -0.28, 0.28);
          rs.speed = maxSpeed;
        } else {
          const turnRate = mode === 'walk' ? 2.1 : 1.7;
          if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) {
            rs.heading += turnRate * delta;
            targetBank = 0.22;
          }
          if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) {
            rs.heading -= turnRate * delta;
            targetBank = -0.22;
          }
          let throttle = 0;
          if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) throttle = 1;
          else if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) throttle = -0.55;

          const desiredSpeed = throttle * maxSpeed;
          rs.speed = THREE.MathUtils.damp(rs.speed, desiredSpeed, 4.5, delta);
          const nextX = THREE.MathUtils.clamp(rs.x - Math.sin(rs.heading) * rs.speed * delta, -128, 128);
          const nextZ = THREE.MathUtils.clamp(rs.z - Math.cos(rs.heading) * rs.speed * delta, -155, 138);

          // Ground-level collision detection for Walk / E-Bike (canals & District facades)
          if (mode !== 'carpet') {
            const bridgeCenters = [96, 68, 32, 0, -32, -56, -88];
            const onBridge = bridgeCenters.some((bz) => Math.abs(nextZ - bz) < 3.4);
            const inCanalX = Math.abs(nextX) > 4.65 && Math.abs(nextX) < 7.45;
            const inDistrictZ = nextZ > -92 && nextZ < 104;
            const hitsFacade = inDistrictZ && Math.abs(nextX) > 10.25 && Math.abs(nextX) < 16.5;

            if (!hitsFacade && !(inDistrictZ && inCanalX && !onBridge)) {
              rs.x = nextX;
              rs.z = nextZ;
            } else {
              rs.speed = 0;
            }
          } else {
            rs.x = nextX;
            rs.z = nextZ;
          }
        }

        if (mode === 'carpet') {
          if (pressedKeys.has('KeyE')) rs.carpetAlt = Math.min(54, rs.carpetAlt + 18 * delta);
          if (pressedKeys.has('KeyQ')) rs.carpetAlt = Math.max(8, rs.carpetAlt - 18 * delta);
          const hover = Math.sin(elapsed * 2.2) * 0.45;
          rs.y = THREE.MathUtils.damp(rs.y, rs.carpetAlt + hover, 5, delta);
        } else {
          rs.y = THREE.MathUtils.damp(rs.y, 0, 8, delta);
        }

        rs.bank = THREE.MathUtils.damp(rs.bank, targetBank, 5.5, delta);

        // Animate composite 3D rig
        if (activeRig) {
          activeRig.root.position.set(rs.x, rs.y, rs.z);
          activeRig.root.rotation.set(0, rs.heading, 0);

          if (mode === 'walk') {
            rs.stridePhase += Math.abs(rs.speed) * delta * 2.1;
            if (visitorAvatarReady) {
              visitorAvatar.update(delta, rs.speed);
            } else if (Math.abs(rs.speed) > 0.2) {
              animateHumanWalk(activeRig.walkerRig, rs.stridePhase, 1.0);
            } else {
              animateHumanIdle(activeRig.walkerRig, elapsed, 0);
            }
          } else if (mode === 'ebike') {
            rs.wheelAngle -= rs.speed * delta * 1.85;
            activeRig.ebikeFrontWheel.rotation.z = rs.wheelAngle;
            activeRig.ebikeRearWheel.rotation.z = rs.wheelAngle;
            activeRig.ebike.rotation.z = rs.bank * 0.85;
            animateHumanBikePose(activeRig.ebikeRiderRig, -rs.wheelAngle * 0.65);
          } else if (mode === 'carpet') {
            activeRig.carpet.rotation.z = rs.bank;
            activeRig.carpet.rotation.x = Math.sin(elapsed * 1.7) * 0.04;
            animateHumanIdle(activeRig.carpetRiderRig, elapsed, 0.5);
            activeRig.carpetTassels.forEach((t, idx) => {
              t.rotation.x = Math.PI + Math.min(0.45, Math.abs(rs.speed) * 0.015) + Math.sin(elapsed * 4.5 + idx) * 0.1;
            });
            const pulse = 0.94 + Math.sin(elapsed * 3.2) * 0.09;
            activeRig.carpetAura.scale.set(pulse, pulse, 1);
          }
        }

        // Smooth third-person chase camera behind rider
        const chaseDist = mode === 'walk' ? 4.8 : mode === 'ebike' ? 6.8 : 9.6;
        const chaseHeight = mode === 'walk' ? 2.4 : mode === 'ebike' ? 3.2 : 4.4;
        const lookAhead = mode === 'walk' ? 10 : 16;
        const strideBob = mode === 'walk' && Math.abs(rs.speed) > 0.2 ? Math.sin(rs.stridePhase * 2) * 0.04 : 0;

        _targetCamPos.set(
          rs.x + Math.sin(rs.heading) * chaseDist,
          rs.y + chaseHeight + strideBob,
          rs.z + Math.cos(rs.heading) * chaseDist,
        );
        _targetLookPos.set(
          rs.x - Math.sin(rs.heading) * lookAhead,
          rs.y + (mode === 'carpet' ? 0.6 : 1.45),
          rs.z - Math.cos(rs.heading) * lookAhead,
        );

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 6.2, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 6.2, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 6.2, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLookPos.x, 7.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLookPos.y, 7.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLookPos.z, 7.5, delta);
      }

      if (promenadeLifeRef.current) {
        promenadeLifeRef.current.update(elapsed, delta, camera);
      }

      if (boulevardAssetsRef.current) {
        boulevardAssetsRef.current.update(delta);
      }

      // Smoothly scroll water normal map for live canal & lagoon surface ripples
      builtGroups.waterNormalTex.offset.set(
        Math.sin(elapsed * 0.28) * 0.025,
        -elapsed * 0.042,
      );

      if (builtGroups.parkGroup.visible) {
        builtGroups.animatedFountains.forEach((ring, idx) => {
          const pulse = 1 + 0.55 * ((elapsed * 0.8 + idx * 0.5) % 1);
          ring.scale.set(pulse, pulse, 1);
        });
        builtGroups.animatedSculptures.forEach((sc, idx) => {
          sc.rotation.y = elapsed * (0.28 + idx * 0.04);
        });
        builtGroups.animatedBalloons.forEach((b) => {
          b.group.position.y = b.baseY + Math.sin(elapsed * 0.7 + b.phase) * 1.45;
          b.group.rotation.y = elapsed * 0.14 + b.phase;
        });
        for (const pod of builtGroups.animatedHoverPods) {
          const t = (elapsed * pod.speed + pod.offset) % 1;
          pod.curve.getPointAt(t, pod.mesh.position);
          const nextT = (t + 0.012) % 1;
          pod.curve.getPointAt(nextT, _tempPodLookAt);
          pod.mesh.lookAt(_tempPodLookAt);
        }
      }

      if (builtGroups.sioArcsGroup.visible) {
        for (const item of builtGroups.animatedArcOrbs) {
          const t = (elapsed * item.speed + item.offset) % 1;
          item.curve.getPoint(t, item.mesh.position);
        }
      }

      controls.update();
      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      transectTimer += delta;
      if (transectTimer > 0.3) {
        transectTimer = 0;
        const label = getTransectLabelFromZ(controls.target.z);
        setFocusTransect((prev) => (prev === label ? prev : label));
        if (transitModeRef.current !== 'orbit') {
          const rs = riderStateRef.current;
          const speedKmh = Math.round(Math.abs(rs.speed) * (transitModeRef.current === 'walk' ? 0.55 : transitModeRef.current === 'ebike' ? 1.35 : 2.1));
          const altitudeM = Math.round(Math.max(0, rs.y));
          setRideTelemetry((prev) =>
            prev.speedKmh === speedKmh && prev.altitudeM === altitudeM
              ? prev
              : { speedKmh, altitudeM },
          );
        }
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      visitorAvatar.dispose();
      realisticTrees.dispose();
      gallery.dispose();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      if (composer) {
        composer.dispose();
      }
      if (transitRigRef.current) {
        scene.remove(transitRigRef.current.root);
        transitRigRef.current.dispose();
        transitRigRef.current = null;
      }
      if (promenadeLifeRef.current) {
        scene.remove(promenadeLifeRef.current.group);
        promenadeLifeRef.current.dispose();
        promenadeLifeRef.current = null;
      }
      if (boulevardAssetsRef.current) {
        scene.remove(boulevardAssetsRef.current.group);
        boulevardAssetsRef.current.dispose();
        boulevardAssetsRef.current = null;
      }
      disposeSceneResources(scene, builtGroups.texturesToDispose);
      if (envTexRef.current && !envIsCachedHdriRef.current) {
        envTexRef.current.dispose();
      }
      envTexRef.current = null;
      envIsCachedHdriRef.current = false;
      renderer.dispose();
      sceneGroupsRef.current = null;
      sceneRef.current = null;
      rigRef.current = null;
      rendererRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewEngine, spaces, sios, sessions, leads]);

  // Unified Searchable Directory (26 Districts, 70 Towers, Gates & Biosphere)
  const directoryItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list: SelectableMapItem[] = [];

    if (directoryTab === 'all' || directoryTab === 'districts') {
      for (const lot of mappedLots) {
        const assignedSio = sios.find((s) => s.retailUnitCode === lot.unit.unitCode);
        if (
          !q ||
          lot.unit.unitCode.toLowerCase().includes(q) ||
          lot.slot.letter.toLowerCase() === q ||
          lot.unit.title.toLowerCase().includes(q) ||
          lot.unit.retailCategory.toLowerCase().includes(q)
        ) {
          list.push({ kind: 'district', data: lot, assignedSio });
        }
      }
    }

    if (directoryTab === 'all' || directoryTab === 'towers') {
      for (const tower of ICONIC_TOWERS) {
        if (
          !q ||
          tower.towerCode.toLowerCase().includes(q) ||
          tower.style.toLowerCase().includes(q) ||
          tower.primaryFocus.toLowerCase().includes(q) ||
          tower.linkedDistrictCode.toLowerCase().includes(q)
        ) {
          list.push({ kind: 'tower', data: tower });
        }
      }
    }

    if (directoryTab === 'all' || directoryTab === 'gates') {
      for (const gate of GATE_LANDMARKS) {
        if (
          !q ||
          gate.code.toLowerCase().includes(q) ||
          gate.name.toLowerCase().includes(q) ||
          gate.location.toLowerCase().includes(q)
        ) {
          list.push({ kind: 'gate', data: gate });
        }
      }
    }

    return list;
  }, [directoryTab, mappedLots, searchQuery, sios]);

  return (
    <div className="space-y-6">
      {/* Interactive Photorealistic Cinema Tour (Default) or 3D Spatial Massing Map */}
      <section
        ref={stageRef}
        className={
          isFullscreen
            ? 'fixed inset-0 z-[60] h-[100dvh] w-screen overflow-hidden bg-[#0d0b08]'
            : 'relative h-[min(680px,78svh)] min-h-[420px] w-full overflow-hidden rounded-2xl border border-[#DDCDAA] bg-[#FCFAF4]'
        }
      >
        {viewEngine === 'cinema' ? (
          <PhotorealisticCinemaTour
            transitMode={transitMode}
            timeOfDay={timeOfDay}
            onTransitModeChange={(m) => {
              setTransitMode(m);
              transitModeRef.current = m;
              onTransitModeChange?.(m);
            }}
            onTimeOfDayChange={setTimeOfDay}
            onEnterDistrict={onEnterDistrict}
            onSwitchTo3DMap={() => setViewEngine('spatial3d')}
          />
        ) : (
        <>
        <div
          ref={mountRef}
          className="h-full w-full"
          aria-label="Interactive 3D Digital Commerce Square and Aurelia Sanctuary Park"
        />

        {webglError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#FCFAF4] p-6 text-center">
            <Compass className="h-8 w-8 text-[#765211]" />
            <h2 className="mt-3 text-lg font-bold text-[#765211]">
              3D Spatial Renderer Unavailable
            </h2>
            <p className="mt-1 max-w-md text-xs text-[#5C4D3A]">{webglError}</p>
          </div>
        )}

        {panelsOpen && (
          <>
        {/* Top-Left Brand & Masterplan Badge (solid midnight navy, zero) */}
        <div className="pointer-events-auto absolute left-3 top-3 z-20 max-w-[calc(100%-1.5rem)] sm:max-w-md rounded-xl border border-[#C19644]/40 bg-[#FAF5EA]/95 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <DcsEmblem className="h-7 w-7 shrink-0" />
              <div>
                <div className="text-[11px] font-bold tracking-[0.08em] text-[#352B20]">
                  DIGITAL COMMERCE SQUARE
                </div>
                <div className="font-mono text-[10px] tracking-[0.12em] text-[#17635E]">
                  AURELIA SANCTUARY PARK · PLANET AMERICA
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleShowroom}
                className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                  insideShowroom
                    ? 'border-[#C19644] bg-[#D9B471] text-[#352B20]'
                    : 'border-[#A17127]/55 bg-[#FAF5EA] text-[#17635E] hover:bg-[#F1D18A] hover:text-[#352B20]'
                }`}
              >
                {insideShowroom ? 'Exit Salon' : 'Enter Salon'}
              </button>
              <button
                type="button"
                onClick={() => setViewEngine('cinema')}
                className="inline-flex items-center gap-1 rounded border border-[#C19644]/45 bg-[#FCFAF4] px-2 py-0.5 font-mono text-[10px] text-[#765211] hover:bg-[#D9B471] hover:text-[#352B20]"
              >
                <Sparkles className="h-2.5 w-2.5" />
                <span>Concept Stills</span>
              </button>
              <button
                type="button"
                onClick={() => setShow2DPlanRef((v) => !v)}
                className="rounded border border-[#C19644]/45 bg-[#FCFAF4] px-2 py-0.5 font-mono text-[10px] text-[#765211] hover:bg-[#D9B471] hover:text-[#352B20]"
              >
                {show2DPlanRef ? 'Hide Ref' : 'Masterplan'}
              </button>
              <button
                type="button"
                onClick={() => setPanelsOpen(false)}
                aria-label="Close panel"
                title="Close panel (H)"
                className="ml-0.5 rounded-full p-1 text-[#5C4D3A] hover:bg-[#F1D18A] hover:text-[#352B20]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#352B20]">
            <span className="font-mono text-[#765211]">{focusTransect}</span>
            <span className="text-[#7A6A54]">·</span>
            <span className="font-mono tabular-nums text-[#5C4D3A]">
              26 Districts · 70 Towers · 8 Park Experiences
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-1">
            {(
              [
                { id: 'orbit', label: 'Orbit', icon: Compass },
                { id: 'walk', label: 'Walk', icon: Footprints },
                { id: 'carpet', label: 'Magic Carpet', icon: Sparkles },
                { id: 'ebike', label: 'E-Bike', icon: Bike },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = transitMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectTransitMode(m.id)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? m.id === 'carpet'
                        ? 'bg-[#F1D18A] text-[#352B20]'
                        : 'bg-[#D9B471] text-[#352B20]'
                      : 'text-[#5C4D3A] hover:text-[#352B20]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-1.5 text-[10.5px] text-[#5C4D3A]">
            {transitMode === 'orbit' && 'Drag orbit · Scroll zoom · WASD move · Pick a ride above to visit inside'}
            {transitMode === 'walk' && 'Walking Mode · Auto-cruise ON or steer with WASD / Arrow keys'}
            {transitMode === 'carpet' && 'Magic Carpet · Q/E to adjust altitude · WASD / Arrows to fly freely'}
            {transitMode === 'ebike' && 'E-Bike Cruiser · Smooth promenade ride · WASD / Arrows to steer'}
          </div>
        </div>
          </>
        )}
        {/* Compact visitor bar: keeps the 3D view clear. The full panel opens on request. */}
        {!panelsOpen && !inGallery && (
        <div className="pointer-events-auto absolute left-3 top-3 z-20 flex max-w-[calc(100%-1.5rem)] items-center gap-1 overflow-x-auto rounded-full border border-white/25 bg-[#14110c]/55 p-1 text-white shadow-lg backdrop-blur-md">
          <span className="hidden pl-1.5 pr-1 sm:inline-flex"><DcsEmblem className="h-5 w-5" /></span>
          {(
            [
              { id: 'walk', label: 'Walk', icon: Footprints },
              { id: 'carpet', label: 'Carpet', icon: Sparkles },
              { id: 'ebike', label: 'E-Bike', icon: Bike },
              { id: 'orbit', label: 'Orbit', icon: Compass },
            ] as const
          ).map((m) => {
            const Icon = m.icon;
            const active = transitMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSelectTransitMode(m.id)}
                aria-pressed={active}
                title={m.label}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                  active ? 'bg-[#E3C27F] text-[#241c10]' : 'text-white/85 hover:bg-white/15'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{m.label}</span>
              </button>
            );
          })}
          <span className="mx-0.5 h-5 w-px shrink-0 bg-white/25" />
          <button
            type="button"
            onClick={enterGallery}
            title="Showrooms: watches, jewellery, perfume and cars"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#F3DDA8] hover:bg-white/20"
          >
            <Gem className="h-3.5 w-3.5" />
            <span>Showrooms</span>
          </button>
          <button
            type="button"
            onClick={() => setPanelsOpen(true)}
            title="More options (H)"
            className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-white/85 hover:bg-white/15"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Options</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit full screen' : 'Full screen'}
            aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
            className="inline-flex shrink-0 items-center rounded-full px-2 py-1.5 text-white/85 hover:bg-white/15"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
        )}

        {/* Grand Gallery bar: move between the sample showrooms, reserve one, or go back outside. */}
        {inGallery && (
          <>
            <div className="pointer-events-auto absolute left-3 top-3 z-20 flex max-w-[calc(100%-1.5rem)] items-center gap-1 overflow-x-auto rounded-full border border-white/25 bg-[#14110c]/60 p-1 text-white shadow-lg backdrop-blur-md">
              <button
                type="button"
                onClick={leaveGallery}
                title="Back to the Square"
                className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-white/85 hover:bg-white/15"
              >
                <Landmark className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Square</span>
              </button>
              <span className="mx-0.5 h-5 w-px shrink-0 bg-white/25" />
              {BOUTIQUES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => goToBoutique(b.id)}
                  aria-pressed={activeBoutique === b.id}
                  className={`shrink-0 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    activeBoutique === b.id ? 'bg-[#E3C27F] text-[#241c10]' : 'text-white/85 hover:bg-white/15'
                  }`}
                >
                  {b.label}
                </button>
              ))}
              <button
                type="button"
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Exit full screen' : 'Full screen'}
                aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
                className="inline-flex shrink-0 items-center rounded-full px-2 py-1.5 text-white/85 hover:bg-white/15"
              >
                {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>
            </div>
            <div className="pointer-events-auto absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-end justify-between gap-2 sm:right-auto">
              <div className="rounded-2xl border border-white/20 bg-[#14110c]/60 px-4 py-2.5 text-white shadow-lg backdrop-blur-md">
                <div className="font-serif text-[15px] tracking-[0.18em] text-[#F3DDA8]">
                  {activeBoutique ? BOUTIQUES.find((b) => b.id === activeBoutique)?.brand : 'THE GRAND GALLERY'}
                </div>
                <div className="mt-0.5 text-[11px] text-white/75">
                  {activeBoutique
                    ? `${BOUTIQUES.find((b) => b.id === activeBoutique)?.craft} · sample showroom, invented brand`
                    : 'Watches, jewellery, perfume and cars · sample showrooms, invented brands'}
                </div>
                <div className="mt-0.5 text-[10.5px] text-white/55">Drag to look around · pinch or scroll to come closer</div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('offer')}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#F1D18A] to-[#C9A465] px-4 py-2.5 text-[12px] font-bold tracking-wide text-[#241c10] shadow-lg hover:brightness-105"
              >
                Reserve a showroom
              </button>
            </div>
          </>
        )}

        {/* Live Transit HUD Badge when Visiting Inside (Walk / Magic Carpet / E-Bike) */}
        {transitMode !== 'orbit' && (
          <div className="pointer-events-auto absolute bottom-3 right-3 z-20 flex items-center gap-1.5 rounded-full lg:bottom-auto lg:top-3 border border-white/25 bg-[#14110c]/55 p-1 text-white shadow-lg backdrop-blur-md">
            <div className="hidden px-2 text-right lg:block">
              <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/70">
                {transitMode === 'walk' ? 'Walking Pace' : transitMode === 'carpet' ? 'Carpet Altitude' : 'E-Bike Speed'}
              </div>
              <div className="font-mono text-xs font-semibold tabular-nums whitespace-nowrap text-white">
                {transitMode === 'carpet'
                  ? `${rideTelemetry.speedKmh} km/h · ${rideTelemetry.altitudeM} m`
                  : `${rideTelemetry.speedKmh} km/h`}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAutoCruise((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-white/90 hover:bg-white/15"
              title={autoCruise ? 'Pause guided tour' : 'Resume guided tour'}
            >
              {autoCruise ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{autoCruise ? 'Cruising' : 'Manual'}</span>
            </button>
            <button
              type="button"
              onClick={handleResetRide}
              className="rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-white/80 hover:bg-white/15"
            >
              Reset
            </button>
          </div>
        )}

        {/* In-Scene Showroom Furniture Customizer (visible when inside District C Salon) */}
        {insideShowroom && (
          <div className="pointer-events-auto absolute right-4 top-4 z-10 w-64 rounded-xl border border-[#C19644]/50 bg-[#FAF5EA]/95 p-3 shadow-2xl space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#765211]">
                District C · Studio
              </span>
              {studioSaveNote && (
                <span className="font-mono text-[9.5px] text-[#17635E]">{studioSaveNote}</span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1">
              {[
                { id: 'sofa_02', label: 'Lounge Sofa' },
                { id: 'modern_arm_chair_01', label: 'Arm Chair' },
                { id: 'modern_coffee_table_01', label: 'Coffee Table' },
                { id: 'wooden_display_shelves_01', label: 'Display Shelf' },
              ].map((it) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => setSelectedFurnitureId(it.id)}
                  className={`rounded px-2 py-1 text-[10.5px] font-medium ${
                    selectedFurnitureId === it.id
                      ? 'bg-[#D9B471] text-[#352B20]'
                      : 'border border-[#DDCDAA] bg-[#FCFAF4] text-[#5C4D3A] hover:text-[#352B20]'
                  }`}
                >
                  {it.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleRotateFurniture(-Math.PI / 4)}
                className="flex-1 rounded border border-[#DDCDAA] bg-[#FCFAF4] py-1 text-[10.5px] text-[#765211] hover:border-[#C19644]"
              >
                Rotate -45°
              </button>
              <button
                type="button"
                onClick={() => handleRotateFurniture(Math.PI / 4)}
                className="flex-1 rounded border border-[#DDCDAA] bg-[#FCFAF4] py-1 text-[10.5px] text-[#765211] hover:border-[#C19644]"
              >
                Rotate +45°
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              {['#D9B471', '#0F6B53', '#10409C', '#6B1D2B', '#E8E0D2', '#3A3F4A'].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => handleTintFurniture(hex)}
                  aria-label={`Apply color ${hex}`}
                  style={{ backgroundColor: hex }}
                  className="h-5 w-5 rounded-full border border-[#DDCDAA] hover:scale-110 transition-transform"
                />
              ))}
            </div>
          </div>
        )}

        {/* Masterplan Visual Reference Card (Top-Right) */}
        {show2DPlanRef && (
          <div className="absolute right-4 top-4 z-10 w-80 overflow-hidden rounded-xl border border-[#C19644]/45 bg-[#FAF5EA]/95 p-2.5 shadow-2xl">
            <div className="mb-2 flex items-center justify-between text-[11px]">
              <span className="font-mono uppercase tracking-[0.08em] text-[#765211]">
                The Global Commerce District
              </span>
              <button
                type="button"
                onClick={() => setShow2DPlanRef(false)}
                className="text-[#5C4D3A] hover:text-[#352B20]"
              >
                Close
              </button>
            </div>
            <div className="overflow-hidden rounded-lg border border-[#DDCDAA]">
              <MasterplanSchematic compact />
            </div>
            <div className="mt-2 flex items-center justify-between font-mono text-[10px] tabular-nums text-[#5C4D3A]">
              <span>10M sf Commercial · 4M sf Park</span>
              <span>1,000 Brands · 100 Shops</span>
            </div>
          </div>
        )}

        {/* Collapsible Bottom-Center Control Dock (only with the options panel open) */}
        {panelsOpen && (
        <div
          className={`absolute bottom-4 left-1/2 z-10 -translate-x-1/2 w-[min(980px,calc(100%-2rem))] transition-transform duration-200 ${
            dockCollapsed ? 'translate-y-[calc(100%-2.25rem)]' : 'translate-y-0'
          }`}
        >
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setDockCollapsed((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-[#DDCDAA] bg-[#FAF5EA]/95 px-3.5 py-1 text-[11px] font-medium text-[#5C4D3A] hover:text-[#765211]"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5 text-[#765211]" />
                  <span>Show Controls (H)</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5 text-[#765211]" />
                  <span>Hide Controls (H)</span>
                </>
              )}
            </button>
          </div>

          <div className="rounded-xl border border-[#C19644]/35 bg-[#FAF5EA]/95 p-3 shadow-2xl space-y-2.5">
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
              {/* Camera Presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                {CAMERA_PRESETS.map((preset) => {
                  const active = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                        active
                          ? 'bg-[#D9B471] text-[#352B20]'
                          : 'border border-[#DDCDAA] bg-[#FCFAF4] text-[#5C4D3A] hover:border-[#C19644]/50 hover:text-[#352B20]'
                      }`}
                    >
                      <span>{preset.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              {/* Daytime / Sunset / Nighttime Atmosphere Switcher */}
              <div className="flex items-center gap-1 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-0.5 shrink-0 self-start lg:self-auto">
                {(
                  [
                    { id: 'day', label: 'Daytime', icon: Sun },
                    { id: 'sunset', label: 'Sunset', icon: Sunrise },
                    { id: 'night', label: 'Night', icon: Moon },
                  ] as const
                ).map((mode) => {
                  const Icon = mode.icon;
                  const isActive = timeOfDay === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setTimeOfDay(mode.id)}
                      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        isActive
                          ? 'bg-[#F1D18A] text-[#352B20]'
                          : 'text-[#5C4D3A] hover:text-[#352B20]'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span>{mode.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DDCDAA] pt-2.5 text-[11px]">
              {/* Layer Toggles */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C4D3A]">
                  <Layers className="h-3 w-3" />
                  Layers:
                </span>
                {(
                  [
                    { key: 'districts', label: '26 Districts', swatch: '#D9B471' },
                    { key: 'towers', label: '70 Towers', swatch: '#62C8FF' },
                    { key: 'park', label: '2M sf Great Park', swatch: '#00B7B3' },
                    { key: 'transectLabels', label: 'Transects', swatch: '#CDE0F5' },
                    { key: 'sioLinks', label: 'SIO Arcs', swatch: '#F0D6A0' },
                  ] as const
                ).map((layer) => {
                  const enabled = layers[layer.key];
                  return (
                    <button
                      key={layer.key}
                      type="button"
                      onClick={() =>
                        setLayers((prev) => ({ ...prev, [layer.key]: !prev[layer.key] }))
                      }
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-1 transition-colors ${
                        enabled
                          ? 'border-[#DDCDAA] bg-[#F3E9D3] text-[#352B20]'
                          : 'border-[#DDCDAA] bg-[#FCFAF4] text-[#5C4D3A]'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-xs"
                        style={{ backgroundColor: enabled ? layer.swatch : '#27467C' }}
                      />
                      <span>{layer.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* West / East Wing Filter */}
              <div className="flex items-center gap-1 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-0.5 shrink-0">
                {(
                  [
                    { id: 'all', label: 'All (A–Z)' },
                    { id: 'west', label: 'West (A–M)' },
                    { id: 'east', label: 'East (N–Z)' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSideFilter(s.id)}
                    className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                      sideFilter === s.id
                        ? 'bg-[#D9B471] text-[#352B20]'
                        : 'text-[#5C4D3A] hover:text-[#352B20]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              {/* Quality Profile (High / Medium / Low) */}
              <div className="flex items-center gap-1 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-0.5 shrink-0">
                {(['high', 'medium', 'low'] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQualityProfile(q)}
                    className={`whitespace-nowrap rounded-md px-2 py-1 text-[10px] font-mono uppercase transition-colors ${
                      qualityProfile === q
                        ? 'bg-[#F1D18A] text-[#352B20] font-semibold'
                        : 'text-[#5C4D3A] hover:text-[#352B20]'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        )}
        </>
        )}
      </section>

      {/* Quick-Fly Bar for Aurelia Sanctuary Park Experiences */}
      <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-4">
        <div className="flex flex-col justify-between gap-2 border-b border-[#DDCDAA] pb-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Trees className="h-4 w-4 text-[#17635E]" />
            <span className="text-xs font-bold text-[#352B20]">
              Fly Directly to Aurelia Sanctuary Park Experiences
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('great-park')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17635E] hover:text-[#17635E]"
          >
            <span>Open Architectural Masterplan &amp; 100 Park Shops</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {SEVEN_PARK_EXPERIENCES.map((exp) => (
            <button
              key={exp.id}
              type="button"
              onClick={() => flyToCoordinates(exp.cameraPosition, exp.cameraTarget)}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-1.5 text-xs text-[#352B20] transition-colors hover:border-[#A17127] hover:text-[#17635E]"
            >
              <span className="font-mono text-[10px] text-[#765211]">{exp.number}</span>
              <span>{exp.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Benefits at a glance for visitors and realtors */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#17635E]">Free to visit</div>
          <div className="mt-1.5 text-base font-semibold text-[#352B20]">Walk, fly or ride</div>
          <p className="mt-1 text-xs text-[#5C4D3A]">Explore the Square on foot, on the magic carpet or by e-bike, with no sign-in.</p>
        </div>
        <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#765211]">Showrooms</div>
          <div className="mt-1.5 text-base font-semibold text-[#352B20]">Watches · Jewellery · Perfume · Cars</div>
          <p className="mt-1 text-xs text-[#5C4D3A]">Open the Grand Gallery from the bar above the 3D view.</p>
        </div>
        <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#765211]">Monthly rent</div>
          <div className="mt-1.5 text-base font-semibold text-[#352B20]">$0.10 per sq. ft.</div>
          <p className="mt-1 text-xs text-[#5C4D3A]">A 600 sq. ft. office is $60 a month; a 1,000 sq. ft. showroom is $100.</p>
        </div>
        <div className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#17635E]">Contract</div>
          <div className="mt-1.5 text-base font-semibold text-[#352B20]">Monthly rental contract</div>
          <p className="mt-1 text-xs text-[#5C4D3A]">Pick a space below or tap Reserve a Space to send a request.</p>
        </div>
      </section>

      {/* Inspector (Left) + Unified Searchable Directory (Right) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-7">
          {selectedItem?.kind === 'district' && (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DDCDAA] pb-4">
                <div>
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[#765211]">
                    <span>
                      District {selectedItem.data.slot.letter} · {selectedItem.data.slot.side} Wing
                    </span>
                    <span className="text-[#7A6A54]">·</span>
                    <span>{selectedItem.data.unit.retailCategory}</span>
                  </div>
                  <h2 className="mt-1 text-xl font-bold text-[#352B20]">
                    {selectedItem.data.unit.unitCode} — {selectedItem.data.unit.title}
                  </h2>
                </div>
                <SpaceStatusLabel status={selectedItem.data.unit.status} />
              </div>

              <div className="mt-4 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                    <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">Target Area</div>
                    <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#352B20]">
                      {formatSqFt(selectedItem.data.unit.sqFt)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                    <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">Monthly Ask</div>
                    <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#765211]">
                      {formatCurrency(
                        getMonthlyRent(selectedItem.data.unit.sqFt),
                      )}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                    <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">Brand Target</div>
                    <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#17635E]">
                      {selectedItem.data.unit.brandTarget ?? selectedItem.data.slot.brandTarget} positions
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                    <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">Member Host</div>
                    <div className="mt-1 font-medium text-[#352B20]">
                      {selectedItem.data.unit.memberHost}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C4D3A]">
                  <MapPin className="h-3.5 w-3.5 text-[#765211]" />
                  <span>
                    {selectedItem.data.unit.blockCorridor} · {selectedItem.data.unit.zone} ·{' '}
                    {selectedItem.data.unit.floorLabel}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[#5C4D3A]">
                  {selectedItem.data.unit.sioMandateNote}
                </p>

                {selectedItem.assignedSio ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#A17127]/40 bg-[#FAF5EA] px-3.5 py-2.5">
                    <div>
                      <div className="font-mono text-[10px] uppercase text-[#17635E]">
                        Assigned Institutional / Luxury SIO
                      </div>
                      <div className="mt-0.5 text-xs font-medium text-[#352B20]">
                        {selectedItem.assignedSio.companyName} ·{' '}
                        <span className="font-mono text-[#17635E]">
                          {selectedItem.assignedSio.sioCode}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSio(selectedItem.assignedSio!.id);
                        onNavigate('sio-network');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#F1D18A] px-3 py-1.5 text-xs font-semibold text-[#352B20] hover:bg-[#F1D18A]"
                    >
                      <Network className="h-3.5 w-3.5" />
                      <span>Open SIO</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3.5 py-2.5">
                    <div className="flex items-center gap-2 text-xs text-[#5C4D3A]">
                      <Sparkles className="h-3.5 w-3.5 text-[#765211]" />
                      <span>SIO onboarding ready upon luxury, banking, or exchange house lease close.</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('sio-network')}
                      className="font-mono text-[11px] font-medium text-[#765211] hover:underline"
                    >
                      SIO Directory →
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  {onEnterDistrict && (
                    <button
                      type="button"
                      onClick={() => onEnterDistrict(selectedItem.data.slot.letter)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#F1D18A] px-3.5 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#F1D18A]"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Step Inside District {selectedItem.data.slot.letter}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const d = selectedItem.data;
                      flyToCoordinates([d.x + (d.x >= 0 ? 22 : -22), 34, d.z + 28], [d.x, 3, d.z]);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs font-medium text-[#765211] hover:border-[#C19644]/60"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    <span>Fly to District {selectedItem.data.slot.letter}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectZone(selectedItem.data.unit.zone)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs font-medium text-[#352B20] hover:border-[#C19644]/50"
                  >
                    <span>Subdivide / Manage Lot</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('marketplace')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#D9B471] px-3 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#F0D6A0]"
                  >
                    <Store className="h-3.5 w-3.5" />
                    <span>Luxury &amp; Banking Market</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}

          {selectedItem?.kind === 'tower' && (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DDCDAA] pb-4">
                <div>
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[#17635E]">
                    <Building2 className="h-3.5 w-3.5" />
                    <span>
                      Tower {selectedItem.data.towerCode} · {selectedItem.data.side} Flank (#{selectedItem.data.indexOnSide}/35)
                    </span>
                  </div>
                  <h2 className="mt-1 text-xl font-bold text-[#352B20]">
                    {selectedItem.data.towerCode} — {selectedItem.data.style}
                  </h2>
                </div>
                <span className="rounded border border-[#A17127]/40 bg-[#FCFAF4] px-2.5 py-1 font-mono text-[11px] text-[#17635E]">
                  {selectedItem.data.floors} Stories
                </span>
              </div>

              <div className="mt-4 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                    <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">Tower Retail Lens</div>
                    <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#765211]">
                      {formatSqFt(selectedItem.data.avgRetailAllocationSqFt)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                    <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">Primary Tenant Use</div>
                    <div className="mt-1 font-medium text-[#352B20]">
                      {selectedItem.data.primaryFocus}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                    <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">Adjacent District</div>
                    <div className="mt-1 font-mono text-sm font-semibold text-[#17635E]">
                      {selectedItem.data.linkedDistrictCode}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] p-3">
                    <div className="font-mono text-[10px] uppercase text-[#5C4D3A]">Sky Deck</div>
                    <div className="mt-1 font-medium text-[#352B20]">
                      {selectedItem.data.observationDeck ? 'Observation Halo' : 'Executive Suites'}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs leading-relaxed text-[#5C4D3A]">
                    Part of the 70 futuristic architectural towers (35 West <span className="font-mono text-[#352B20]">T-L01–T-L35</span> &amp; 35 East <span className="font-mono text-[#352B20]">T-R01–T-R35</span>) framing Digital Commerce Square and Aurelia Sanctuary Park. Tower allocation (~142,857 sq. ft. avg) expresses the vertical lens of the 10,000,000 sq. ft. district inventory and is never double-counted.
                  </p>
                  <NonAdditiveTooltip label="Single 10M sf baseline" />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const t = selectedItem.data;
                      flyToCoordinates([t.x + (t.x >= 0 ? 34 : -34), 48, t.z + 36], [t.x, t.height * 0.45, t.z]);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-3 py-2 text-xs font-medium text-[#765211] hover:border-[#C19644]/60"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    <span>Fly to {selectedItem.data.towerCode}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const linked = mappedLots.find(
                        (d) => d.unit.unitCode === selectedItem.data.linkedDistrictCode,
                      );
                      if (linked) {
                        setSelectedItem({
                          kind: 'district',
                          data: linked,
                          assignedSio: sios.find((s) => s.retailUnitCode === linked.unit.unitCode),
                        });
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#D9B471] px-3 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#F0D6A0]"
                  >
                    <span>Inspect {selectedItem.data.linkedDistrictCode}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}

          {selectedItem?.kind === 'gate' && (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DDCDAA] pb-4">
                <div>
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[#17635E]">
                    <Landmark className="h-3.5 w-3.5" />
                    <span>{selectedItem.data.code}</span>
                  </div>
                  <h2 className="mt-1 text-xl font-bold text-[#352B20]">
                    {selectedItem.data.name}
                  </h2>
                </div>
              </div>

              <div className="mt-4 space-y-4 text-xs">
                <div className="flex items-center gap-2 text-[#5C4D3A]">
                  <MapPin className="h-3.5 w-3.5 text-[#765211]" />
                  <span>{selectedItem.data.location}</span>
                </div>
                <p className="leading-relaxed text-[#5C4D3A]">{selectedItem.data.summary}</p>
                <div className="flex flex-wrap gap-2">
                  {selectedItem.data.highlights.map((h) => (
                    <span
                      key={h}
                      className="rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] px-2.5 py-1 text-[11px] text-[#352B20]"
                    >
                      {h}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const [gx, , gz] = selectedItem.data.position;
                    flyToCoordinates([0, 32, gz + (gz > 0 ? 48 : 54)], [gx, 4, gz]);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#D9B471] px-3 py-2 text-xs font-semibold text-[#352B20] hover:bg-[#F0D6A0]"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  <span>Focus {selectedItem.data.code}</span>
                </button>
              </div>
            </>
          )}

          <div className="mt-5 border-t border-[#DDCDAA] pt-4">
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#765211]">
              Digital Valley Spatial &amp; Area Verification
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5C4D3A]">
              Original Planet America destination owned by Global Institute of People LLC, USA: <span className="font-mono text-[#352B20]">10,000,000 sq. ft.</span> Commercial District portfolio (26 Districts A–Z + 70 flanking Towers as a vertical lens) integrated cleanly with the <span className="font-mono text-[#17635E]">4,000,000 sq. ft.</span> Aurelia Sanctuary Park planning envelope (2M Core Park · 5 Villages · 100 Shops totaling 80,000 sq. ft.).
            </p>
          </div>
        </section>

        {/* Unified Searchable Directory */}
        <section className="flex flex-col rounded-xl border border-[#DDCDAA] bg-[#FAF5EA] p-5 xl:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#765211]">
                Spatial Navigator (26 Districts · 70 Towers)
              </div>
              <h2 className="mt-0.5 text-lg font-bold text-[#352B20]">
                Inspect Districts, Towers &amp; Gates
              </h2>
            </div>
            <span className="rounded border border-[#DDCDAA] bg-[#FCFAF4] px-2 py-1 font-mono text-[10px] tabular-nums text-[#5C4D3A]">
              {directoryItems.length} items
            </span>
          </div>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C4D3A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search District A–Z, Tower T-L01..T-R35, Banking, FX..."
              className="w-full rounded-lg border border-[#DDCDAA] bg-[#FCFAF4] py-2 pl-9 pr-3 text-xs text-[#352B20] placeholder:text-[#5C4D3A] focus:border-[#C19644] focus:outline-none"
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-1">
            {(
              [
                { id: 'all', label: 'All (98)' },
                { id: 'districts', label: '26 Districts' },
                { id: 'towers', label: '70 Towers' },
                { id: 'gates', label: 'Main Gate & Biosphere' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDirectoryTab(tab.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  directoryTab === tab.id
                    ? 'bg-[#D9B471] text-[#352B20]'
                    : 'border border-[#DDCDAA] bg-[#FCFAF4] text-[#5C4D3A] hover:text-[#352B20]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="mt-3 max-h-[380px] space-y-2 overflow-y-auto pr-1">
            {directoryItems.map((item) => {
              if (item.kind === 'district') {
                const lot = item.data;
                const isSelected =
                  selectedItem?.kind === 'district' && selectedItem.data.unit.id === lot.unit.id;
                return (
                  <button
                    key={lot.unit.id}
                    type="button"
                    onClick={() => {
                      setSelectedItem(item);
                      flyToCoordinates(
                        [lot.x + (lot.x >= 0 ? 22 : -22), 34, lot.z + 28],
                        [lot.x, 3, lot.z],
                      );
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg border p-2.5 text-left transition-colors ${
                      isSelected
                        ? 'border-[#C19644]/70 bg-[#F3E9D3]'
                        : 'border-[#DDCDAA] bg-[#FCFAF4] hover:border-[#DDCDAA]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#C19644]/45 bg-[#FAF5EA] font-mono text-xs font-bold text-[#765211]">
                        {lot.slot.letter}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-[#352B20]">
                          {lot.unit.title}
                        </div>
                        <div className="mt-0.5 truncate font-mono text-[10px] text-[#5C4D3A]">
                          {lot.unit.blockCorridor} · {formatSqFt(lot.unit.sqFt)} · {lot.unit.brandTarget ?? lot.slot.brandTarget} brands
                        </div>
                      </div>
                    </div>
                    <SpaceStatusLabel status={lot.unit.status} />
                  </button>
                );
              }

              if (item.kind === 'tower') {
                const t = item.data;
                const isSelected = selectedItem?.kind === 'tower' && selectedItem.data.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedItem(item);
                      flyToCoordinates(
                        [t.x + (t.x >= 0 ? 34 : -34), 48, t.z + 36],
                        [t.x, t.height * 0.45, t.z],
                      );
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg border p-2.5 text-left transition-colors ${
                      isSelected
                        ? 'border-[#A17127]/70 bg-[#FAF5EA]'
                        : 'border-[#DDCDAA] bg-[#FCFAF4] hover:border-[#DDCDAA]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-7 min-w-[46px] shrink-0 items-center justify-center rounded border border-[#A17127]/45 bg-[#FAF5EA] px-1 font-mono text-[10px] font-bold text-[#17635E]">
                        {t.towerCode}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-[#352B20]">
                          {t.style} · {t.primaryFocus}
                        </div>
                        <div className="mt-0.5 truncate font-mono text-[10px] text-[#5C4D3A]">
                          {t.side} Wing · {t.floors}F · Linked {t.linkedDistrictCode}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-[#17635E]">Tower</span>
                  </button>
                );
              }

              const g = item.data;
              const isSelected = selectedItem?.kind === 'gate' && selectedItem.data.id === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setSelectedItem(item);
                    const [gx, , gz] = g.position;
                    flyToCoordinates([0, 32, gz + (gz > 0 ? 48 : 54)], [gx, 4, gz]);
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg border p-2.5 text-left transition-colors ${
                    isSelected
                      ? 'border-[#A17127]/70 bg-[#FAF5EA]'
                      : 'border-[#DDCDAA] bg-[#FCFAF4] hover:border-[#DDCDAA]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#A17127]/45 bg-[#FAF5EA] text-[#17635E]">
                      <Landmark className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-[#352B20]">{g.name}</div>
                      <div className="mt-0.5 truncate font-mono text-[10px] text-[#5C4D3A]">
                        {g.location}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-[#17635E]">Park Gate</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
