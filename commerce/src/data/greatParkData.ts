import type { ParkTimeOfDay } from '../types';

export interface ParkExperienceZone {
  id: string;
  number: string;
  name: string;
  subtitle: string;
  footprintPct: string;
  linkedDistricts: string;
  summary: string;
  signatureFeatures: string[];
  virtualInnovation: string;
  accessibilityNote: string;
  imageUrl: string;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  accentHex: string;
}

export interface ParkInspirationBenchmark {
  archetype: string;
  strengthsStudied: string;
  originalTranslation: string;
}

export interface ParkTimeExperience {
  id: ParkTimeOfDay;
  label: string;
  windowLabel: string;
  skyHex: string;
  headline: string;
  narrative: string;
  imageUrl: string;
  highlights: string[];
}

export interface SustainabilityTarget {
  pillar: string;
  target: string;
  mechanism: string;
  verificationMethod: string;
}

export interface QualityRubricCriterion {
  dimension: string;
  targetStandard: string;
  achievementStrategy: string;
}

export interface ParkRoadmapPhase {
  phase: string;
  horizon: string;
  title: string;
  deliverables: string[];
}

export const GREAT_PARK_IDENTITY = {
  parkName: 'Aurelia Sanctuary Park',
  subtitle: 'The Great Park of Digital Commerce Square',
  ecosystem: 'Digital Valley',
  world: 'Planet America',
  owner: 'Global Institute of People LLC, USA',
  corridorAreaShare: '62% Ecological & Open Landscape vs. 38% Built Pavilion Footprint',
  canopyTarget: '4,800+ Procedural & Interactive Specimen Canopy Trees',
  waterCircuitLength: '2.4 km Continuous Cascading Water Gardens & Lagoon Circuit',
};

export const GLOBAL_INSPIRATION_BENCHMARKS: ParkInspirationBenchmark[] = [
  {
    archetype: 'Bioclimatic Glass Conservatory Parks',
    strengthsStudied:
      'Climate-zoned interior biomes, elevated canopy walkways, passive rainwater capture, and theatrical nocturnal dome illumination.',
    originalTranslation:
      'Original Trio of Hexagonal Geodesic Conservatories (Champagne Gold & Teal Lattice) crowning the North Lagoon with interactive climate telemetry.',
  },
  {
    archetype: 'Historic Urban Botanical Arboreta',
    strengthsStudied:
      'Axial civic sightlines, taxonomic plant collections, shaded tree-lined promenades, and inclusive year-round educational signage.',
    originalTranslation:
      'The Botanical World surrounding all 26 Districts and 70 Towers in a multi-biome outer emerald ring with zero borrowed street geometry.',
  },
  {
    archetype: 'Highland Water Gardens & Reflection Basins',
    strengthsStudied:
      'Stepped acoustic waterfalls that mask urban noise, shallow mirror pools reflecting sky light, and waterfront pedestrian decks.',
    originalTranslation:
      'Twin cascading sapphire-teal channels along Sovereign Commerce Promenade with undulating weirs linking Digital Commerce Square to Starlight Lagoon.',
  },
  {
    archetype: 'Elevated Linear Sky-Parks & Viaduct Gardens',
    strengthsStudied:
      'Grade-separated pedestrian circulation hovering above street corridors, drought-tolerant perennial drifts, and framing vistas.',
    originalTranslation:
      'Three arched Sky-Bridge Gardens spanning across the central canals at +12m elevation plus planted terrace decks integrated atop all 26 Districts.',
  },
  {
    archetype: 'Contemporary Outdoor Sculpture Reserves',
    strengthsStudied:
      'Generous meadow spacing around monumental works, natural amphitheater seating, and curated light-responsive materials.',
    originalTranslation:
      'Original brushed Champagne Gold and Teal Crystal Meridian Helices set within travertine amphitheaters along the West & East cultural wings.',
  },
  {
    archetype: 'Contemplative Water-and-Stone Sanctuaries',
    strengthsStudied:
      'Quiet acoustic zoning, misted lotus coves, sheltered wooden pavilions, and dark-sky compliant low-glare pathways.',
    originalTranslation:
      'The Sanctuary at the northern horizon lagoon—protected from commercial signage, offering calm acoustic retreats and celestial reflections.',
  },
];

export const SEVEN_PARK_EXPERIENCES: ParkExperienceZone[] = [
  {
    id: 'botanical-world',
    number: '01',
    name: 'The Botanical World',
    subtitle: 'Multi-Biome Living Arboretum & Canopy Ring',
    footprintPct: '24% of Park Reserve',
    linkedDistricts: 'Outer Emerald Ring · Flanking A–Z & 70 Towers',
    summary:
      'A continuous ecological arboretum encircling Digital Commerce Square, transitioning from Temperate Broadleaf Groves in the south through Mediterranean Cypress Terraces to Boreal Pines framing the northern lagoon.',
    signatureFeatures: [
      'Six distinct ecoregion bands cradling all 26 commercial districts',
      'Accessibility-first 1:20 sloped boardwalks weaving beneath native canopy',
      'Embedded botanical taxonomy markers with tactile & audio field guides',
    ],
    virtualInnovation:
      'Dynamic seasonal phenology transforms spring cherry blossoms, summer emerald shade, autumn amber maples, and winter frosted evergreens across the entire 3D world.',
    accessibilityNote: 'Step-free crushed travertine & boardwalk loops with rest alcoves every 60m.',
    imageUrl: '/src/assets/images/great_park_aerial_day_1797321421465.webp',
    cameraPosition: [98, 66, 108],
    cameraTarget: [0, 6, -8],
    accentHex: '#2E9E6B',
  },
  {
    id: 'grand-water-gardens',
    number: '02',
    name: 'The Grand Water Gardens',
    subtitle: 'Cascading Weirs, Twin Canals & Meridian Reflection Basins',
    footprintPct: '18% of Park Reserve',
    linkedDistricts: 'Central Promenade Spine · Districts A–M ↔ N–Z',
    summary:
      'The hydrological spine of Digital Commerce Square: twin orbital fountains at the Digital Commerce Square entrance feeding parallel teal-sapphire canals, curved stepped waterfalls, and calm pedestrian reflection edges.',
    signatureFeatures: [
      'Twin Orbital Reflection Fountains at the southern Digital Commerce Square entrance',
      'Curved travertine cascading weirs oxygenating the central water ribbon',
      '100% closed-loop bio-filtration wetland polishing chambers',
    ],
    virtualInnovation:
      'Interactive acoustic hydro-ribbons respond subtly to pedestrian flow and shift from crisp sunlit turquoise by day to amber mirror sheen at sunset and bioluminescent teal at night.',
    accessibilityNote: 'Flush waterside promenades with tactile edge coping and shaded pergola seating.',
    imageUrl: '/src/assets/images/great_park_sunset_promenade_1797321424919.webp',
    cameraPosition: [0, 28, 154],
    cameraTarget: [0, 4, 48],
    accentHex: '#00B7B3',
  },
  {
    id: 'floral-kingdom',
    number: '03',
    name: 'The Floral Kingdom',
    subtitle: 'Chromatic Pollinator Parterres & Bloom Terraces',
    footprintPct: '12% of Park Reserve',
    linkedDistricts: 'Meridian Forecourt (A/N) & District Courtyards D–I / Q–V',
    summary:
      'Geometric stepped floral ribbons arranged along the southern forecourt and district entry courts, engineered for continuous four-season color without monoculture fragility.',
    signatureFeatures: [
      'Terraced perennial ribbons in Champagne Gold, Magenta-Rose, and Lavender',
      'Pollinator corridor linking south gardens to the northern lagoon wetlands',
      'Fragrance & sensory alcoves adjacent to hospitality and café districts (H–I)',
    ],
    virtualInnovation:
      'International Floral Exhibition festivals rotate seasonal heritage blooms curated by global horticultural partners in dedicated District showcase beds.',
    accessibilityNote: 'Raised waist-height planter edges enabling seated tactile & scent exploration.',
    imageUrl: '/src/assets/images/great_park_aerial_day_1797321421465.webp',
    cameraPosition: [-36, 26, 132],
    cameraTarget: [-14, 2, 92],
    accentHex: '#E07AA8',
  },
  {
    id: 'living-planet-conservatories',
    number: '04',
    name: 'The Living Planet Conservatories',
    subtitle: 'Geodesic Crystal Domes & Suspended Canopy Walkways',
    footprintPct: '14% of Park Reserve',
    linkedDistricts: 'Northern Apex Sanctuary · Beyond Districts M & Z',
    summary:
      'A signature triad of original faceted geodesic crystal domes overlooking Starlight Lagoon—housing Cloud-Forest Mist Cascades, Arid Botanical Vaults, and Alpine Flora Laboratories.',
    signatureFeatures: [
      'Central Champagne Gold Lattice Dome flanked by two Teal Crystal Biomes',
      'Curved teak-and-glass aerial canopy walkways suspended above indoor waterfalls',
      'Interactive Global Biodiversity & Climate Education Discovery Center',
    ],
    virtualInnovation:
      'Visitors virtually enter cross-continental microclimates with real-time digital ecological telemetry, species conservation portals, and guided audio expeditions.',
    accessibilityNote: 'Gentle 5% gradient helical ramps reach every aerial canopy deck without stairs.',
    imageUrl: '/src/assets/images/great_park_conservatory_floral_1797321425141.webp',
    cameraPosition: [34, 34, -76],
    cameraTarget: [0, 10, -142],
    accentHex: '#D9B471',
  },
  {
    id: 'sculpture-art-gardens',
    number: '05',
    name: 'The Sculpture & Art Gardens',
    subtitle: 'Kinetic Meridian Helices & Amphitheater Terraces',
    footprintPct: '10% of Park Reserve',
    linkedDistricts: 'Cultural & Luxury Courts · Districts K–L & U–W',
    summary:
      'Museum-grade outdoor travertine and emerald-lawn terraces exhibiting original large-scale kinetic sculptures in brushed Champagne Gold and translucent Teal Crystal overlooking the canals.',
    signatureFeatures: [
      'Original Twin Meridian Helix kinetic sculptures rotating gently on stone plinths',
      'Sunken curved travertine amphitheaters for acoustic chamber recitals & talks',
      'Commissioned international digital-and-stone artist rotation program',
    ],
    virtualInnovation:
      'Subtle harmonic light-and-chime installations synchronize sculpture motion with twilight transitions while preserving daytime sculptural clarity.',
    accessibilityNote: 'Audio-described art plaques and step-free amphitheater companion bays.',
    imageUrl: '/src/assets/images/great_park_sculpture_sky_garden_1797321427155.webp',
    cameraPosition: [-46, 22, -32],
    cameraTarget: [-34, 6, -54],
    accentHex: '#F0D6A0',
  },
  {
    id: 'sky-gardens',
    number: '06',
    name: 'The Sky Gardens',
    subtitle: 'Arched Botanical Sky-Bridges & District Roof Groves',
    footprintPct: '10% of Park Reserve',
    linkedDistricts: 'Elevated Links across Exchange, Core & Couture Bridges (A–Z)',
    summary:
      'Elevated botanical bridges arching seamlessly across the Grand Water Gardens, tying the 26 terraced District rooftop decks into an uninterrupted multi-level green skyway.',
    signatureFeatures: [
      'Three arched planted Sky-Bridges spanning West & East Districts (Z = +40, -8, -56)',
      'Hanging flowering vines and shaded pergola canopies above the water channels',
      'Panoramic sunset balconies bridging Districts A–M and N–Z above promenade traffic',
    ],
    virtualInnovation:
      'Sky-level micro-gardens adjust shade louvers and misting cool zones dynamically, creating elevated quiet lookouts over the 70 towers.',
    accessibilityNote: 'Integrated glass lifts inside every district podium link promenade directly to Sky Gardens.',
    imageUrl: '/src/assets/images/great_park_sunset_promenade_1797321424919.webp',
    cameraPosition: [26, 24, 18],
    cameraTarget: [0, 8, -8],
    accentHex: '#5CE0A8',
  },
  {
    id: 'the-sanctuary',
    number: '07',
    name: 'The Sanctuary',
    subtitle: 'Acoustic Quiet Reserve, Starlight Lagoon & Meditation Cove',
    footprintPct: '12% of Park Reserve',
    linkedDistricts: 'Northern Horizon Lagoon Reserve · Quiet Perimeter',
    summary:
      'A restorative commercial-free natural reserve wrapped around Starlight Lagoon. Designed for silence, reflection, dark-sky stargazing, and native shoreline ecology.',
    signatureFeatures: [
      'No commercial signage, retail kiosks, or motorized vehicles inside Sanctuary bounds',
      'Misty lotus coves, weeping willow shores, and stone Reflection Pavilion',
      'Low-glare warm path bollards preserving night sky visibility',
    ],
    virtualInnovation:
      'Celestial water-mirror light sculptures emerge softly over Starlight Lagoon after dusk without disturbing dark-sky calm.',
    accessibilityNote: 'Quiet sensory zoning with cushioned stone seating and gentle shoreline boardwalks.',
    imageUrl: '/src/assets/images/great_park_night_sanctuary_1797321434574.webp',
    cameraPosition: [-42, 24, -106],
    cameraTarget: [0, 4, -148],
    accentHex: '#62C8FF',
  },
];

export const PARK_TIME_EXPERIENCES: ParkTimeExperience[] = [
  {
    id: 'day',
    label: 'Daytime',
    windowLabel: '07:00 – 16:30 · Crisp Botanical Daylight',
    skyHex: '#DCEEFF',
    headline: 'Bright Morning Light, Clear Biosphere Lattices & Living Taxonomy',
    narrative:
      'Crisp morning sunlight illuminates the emerald arboretum canopy, clear turquoise water channels, multi-season Floral Kingdom parterres, and sunlit Sculpture Terraces—ideal for botanical discovery, outdoor learning, and open-air strolling.',
    imageUrl: '/src/assets/images/great_park_aerial_day_1797321421465.webp',
    highlights: [
      'High-clarity sunlight reveals botanical diversity & geodesic crystal interiors',
      'Pedestrian amphitheaters host cultural talks & conservatory expeditions',
      'Shaded canopy alleys keep promenade circulation comfortable all afternoon',
    ],
  },
  {
    id: 'sunset',
    label: 'Sunset',
    windowLabel: '16:30 – 19:30 · Golden Hour & Sky-Bridge Glow',
    skyHex: '#F39C5E',
    headline: 'Warm Amber Reflections across Grand Water Gardens & Sky-Bridges',
    narrative:
      'Low golden rays glance across stepped cascading water weirs and Champagne Gold facade louvers while arched Sky-Bridges frame panoramic vistas down Sovereign Commerce Promenade.',
    imageUrl: '/src/assets/images/great_park_sunset_promenade_1797321424919.webp',
    highlights: [
      'Mirror reflection pools double the warm sunset sky along the central spine',
      'Sky-Bridge promenades become prime golden-hour gathering balconies',
      'Gradual architectural uplighting warms travertine decks without glare',
    ],
  },
  {
    id: 'night',
    label: 'Nighttime',
    windowLabel: '19:30 – 05:00 · Midnight Navy Nocturne & Starlight Sanctuary',
    skyHex: '#060F22',
    headline: 'Bioluminescent Teal Waters, Glowing Domes & Celestial Reflections',
    narrative:
      'Under a dark-sky compliant Midnight Navy vault, The Living Planet Conservatories glow softly in Champagne Gold and Teal while celestial water sculptures shimmer gently across The Sanctuary lagoon.',
    imageUrl: '/src/assets/images/great_park_night_sanctuary_1797321434574.webp',
    highlights: [
      'Shielded low-path lighting preserves Milky Way visibility over The Sanctuary',
      'Geodesic Conservatory domes act as warm crystalline beacons on the horizon',
      'Water channels glow in calm #00B7B3 teal guiding serene evening walks',
    ],
  },
];

export const SUSTAINABILITY_STRATEGY: SustainabilityTarget[] = [
  {
    pillar: 'Net-Positive Water Stewardship',
    target: '100% Closed-Loop Greywater & Rainwater Reuse across Canals & Fountains',
    mechanism:
      'Subsurface wetland bio-swales along The Sanctuary lagoon naturally filter runoff from all 26 District roofs before recirculating through The Grand Water Gardens.',
    verificationMethod: 'Continuous flow-meter & dissolved-oxygen ecological telemetry inside water zones.',
  },
  {
    pillar: 'Multi-Biome Biodiversity',
    target: '350+ Native & Climate-Resilient Botanical Species · Zero Turf Monoculture',
    mechanism:
      'Layered canopy trees, understory shrubs, and perennial pollinator strips in The Floral Kingdom sustain native birds and beneficial insects.',
    verificationMethod: 'Annual digital & botanical inventory audits across all 7 Experience Zones.',
  },
  {
    pillar: 'Urban Microclimate Cooling',
    target: '−3.5°C Surface & Promenade Shade Cooling vs. Unplanted Stone Plazas',
    mechanism:
      '62% continuous permeable ground & canopy cover combined with evaporative misting at Grand Water Garden weirs and arched Sky-Bridges.',
    verificationMethod: 'Thermal gradient modeling across Daytime, Sunset, and Peak Summer scenarios.',
  },
  {
    pillar: 'Dark-Sky & Acoustic Integrity',
    target: '≤ 15% Upward Light Spill & < 45 dBA Quiet Threshold inside The Sanctuary',
    mechanism:
      'Full cut-off warm-spectrum path bollards, stepped acoustic waterfall white-noise masking, and strict no-signage buffers around the North Lagoon.',
    verificationMethod: 'Photometric luminaire audits and acoustic zoning compliance reviews.',
  },
];

export const DISTRICT_INTEGRATION_MODEL = [
  {
    corridorSegment: 'South Threshold (Districts A–C & N–P)',
    parkInterface: 'Digital Commerce Square Entrance, Twin Orbital Fountains & Floral Kingdom Forecourt',
    circulationRule:
      'Visitors arrive first into open gardens and cascading water basins before stepping onto shaded District galleries—ensuring nature sets the arrival tone.',
  },
  {
    corridorSegment: 'Central Spine (Districts D–I & Q–V)',
    parkInterface: 'Grand Water Gardens Canals, Exchange & Core Sky-Bridges',
    circulationRule:
      'Retail storefronts face wide waterfront travertine boardwalks separated by floral borders and canal weirs; zero vehicle lanes pierce the pedestrian park zone.',
  },
  {
    corridorSegment: 'Cultural & Rooftop Crown (Districts J–M & W–Z)',
    parkInterface: 'Sculpture & Art Gardens, Sky Garden Roof Decks & Living Planet Conservatories',
    circulationRule:
      'Glass lifts carry visitors effortlessly from gallery lobbies onto terraced rooftop groves, then north across wooded trails into The Sanctuary lagoon.',
  },
];

export const QUALITY_RUBRIC_MATRIX: QualityRubricCriterion[] = [
  {
    dimension: 'Beauty & Landscape Composition',
    targetStandard: 'Cohesive South–North axial spine balanced by organic lakeside & canopy geometry',
    achievementStrategy:
      'Pair formal Digital Commerce Square arrival symmetry with meandering Sanctuary lagoon coves and varied canopy silhouettes.',
  },
  {
    dimension: 'Originality & Identity',
    targetStandard: '100% original Aurelia Sanctuary Park identity with zero borrowed landmarks',
    achievementStrategy:
      'Original Champagne Gold Digital Commerce Square Arch, Hexagonal Geodesic Conservatory Trio, and Meridian Helix kinetic sculptures.',
  },
  {
    dimension: 'Biodiversity & Ecology',
    targetStandard: 'Multi-biome plantings (temperate, floral meadow, cloud forest, wetland margin)',
    achievementStrategy:
      'Connect south Floral Kingdom pollinator corridors with northern Sanctuary reed beds and Conservatory living collections.',
  },
  {
    dimension: 'Sustainability',
    targetStandard: '100% closed-loop canal hydrology & dark-sky compliant night lighting',
    achievementStrategy:
      'District roof rainwater feeds cascading water gardens while shielded warm bollards protect celestial lagoon views.',
  },
  {
    dimension: 'Accessibility & Inclusivity',
    targetStandard: '100% step-free routes (≤ 5% grade) across ground promenades, Sky-Bridges & domes',
    achievementStrategy:
      'Integrated podium elevators, helical conservatory ramps, raised tactile planter beds, and audio-guided exhibits.',
  },
  {
    dimension: 'Educational & Cultural Value',
    targetStandard: 'Live botanical taxonomy, climate biome labs & rotating outdoor sculpture seasons',
    achievementStrategy:
      'Living Planet Conservatories + Sculpture & Art Gardens anchor public lectures, botanical learning, and seasonal shows.',
  },
  {
    dimension: 'Visitor Experience & Circulation',
    targetStandard: 'Clear separation between vibrant civic promenades and quiet restorative Sanctuary',
    achievementStrategy:
      'Three distinct Daytime, Sunset, and Nighttime rhythms ensure calm acoustic zoning alongside bustling waterfront life.',
  },
  {
    dimension: 'Architectural Distinction',
    targetStandard: 'Unified Midnight Navy (#0B1B3A), Champagne Gold (#D9B471) & Teal (#00B7B3) language',
    achievementStrategy:
      'Every bridge, conservatory lattice, luminaire, and pavilion terrace shares calibrated proportions and material contrast.',
  },
];

export const PARK_LONG_TERM_ROADMAP: ParkRoadmapPhase[] = [
  {
    phase: 'Phase I · Ecological Spine & Hydrology',
    horizon: 'Months 1–6',
    title: 'Grand Water Gardens, Entrance Plaza & Southern Floral Parterres',
    deliverables: [
      'Excavate twin sapphire canals, cascading weirs, and orbital reflection basins',
      'Establish Digital Commerce Square arrival plaza and District A–F / N–S waterfront decks',
      'Plant 1,800 foundational canopy specimens along the Outer Emerald Ring',
    ],
  },
  {
    phase: 'Phase II · Elevated Skyways & Art Courts',
    horizon: 'Months 7–12',
    title: 'Sky Gardens, Arched Bridges & Sculpture Amphitheaters',
    deliverables: [
      'Construct 3 arched botanical Sky-Bridges linking West (A–M) and East (N–Z) wings',
      'Integrate rooftop Sky Gardens across all 26 District pavilions',
      'Unveil Sculpture & Art Gardens with inaugural Champagne Gold Meridian Helices',
    ],
  },
  {
    phase: 'Phase III · Northern Biosphere & Sanctuary',
    horizon: 'Months 13–18',
    title: 'Living Planet Conservatories & Starlight Lagoon Reserve',
    deliverables: [
      'Erect the Geodesic Conservatory Trio with suspended aerial canopy sky-walks',
      'Restore Sanctuary wetland coves, Reflection Pavilion, and dark-sky bollard grid',
      'Open interactive biodiversity telemetry & virtual botanical field guides',
    ],
  },
  {
    phase: 'Phase IV · Living Seasons & Global Exhibitions',
    horizon: 'Ongoing Evolution',
    title: 'Four-Season Phenology, International Floral Festivals & Independent Audits',
    deliverables: [
      'Launch seasonal virtual transformations & international horticultural showcases',
      'Publish verified independent ecological, accessibility, and visitor benchmarks',
      'Commission rotating global kinetic and botanical art installations annually',
    ],
  },
];
