/* DV 3D quality standards: the measurable bar set by the approved Fifth Avenue pieces. Every planet district
   built with this kit should meet these before review. Values are targets and limits, not measurements. */
export const STANDARDS = {
  scale: { unit: 'metre', eyeHeight: 1.7, storeyHeight: [3.6, 4], sidewalk: 7, carriageway: 17 },
  texels: { facadeMetresPerTile: 4, interiorMetresPerTile: 2, maxTextureSize: 1024 },
  lighting: { presets: ['sunrise', 'morning', 'noon', 'golden', 'sunset', 'night'], probes: 'HDR RGBM, 192 px (96 on low)', jewelleryLight: 'neutral white, 5500–6500 K' },
  materials: { presets: 14, workflow: 'metal/roughness PBR', glass: 'Fresnel, no depth write', gems: 'refraction + dispersion on high' },
  camera: { walkSpeed: 14, closeUpNearClip: 'dist × 0.06', closeUpDof: 'focus on piece, range dist × 0.5', angles: ['front', 'top', 'detail', 'side'] },
  performance: { targetFps: { desktop: 60, phone: 30 }, adaptiveSteps: ['ambient occlusion', 'lamp lights', 'shadow cascades', 'bloom', 'resolution', 'shadows', 'pedestrians'] },
  vqx: { formula: 'Q = 100 × G^0.16 × M^0.18 × L^0.20 × T^0.12 × A^0.08 × C^0.10 × P^0.06 × R^0.10', reviewViews: ['street', 'inside', 'product'] },
  rules: ['No real brands; demo brands carry "(demo brand)"', 'Demo data is labelled DEMO', 'No platform currency', 'Purchases are requests approved by the member; no payment collected', 'Free assets and tiers only'],
};
