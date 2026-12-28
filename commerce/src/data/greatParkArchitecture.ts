export type VillageId = 'GP' | 'WQ' | 'AC' | 'EQ' | 'WN';
export type ShopSizeTier = 'Small' | 'Standard' | 'Destination';

export interface MasterplanAreaItem {
  id: string;
  label: string;
  sqFt: number;
  pct: number;
  subAllocationNote: string;
  colorHex: string;
}

export interface EightParkExperience {
  id: string;
  number: string;
  name: string;
  sqFt: number;
  pctOfCore: number;
  geographyFeature: string;
  summary: string;
  highlights: string[];
  accentHex: string;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
}

export interface OriginalGeographyFeature {
  id: string;
  proposedName: string;
  featureType: string;
  elevationOrScale: string;
  ecologicalRole: string;
  visitorExperience: string;
}

export interface NameClearanceEntry {
  proposedName: string;
  identifies: string;
  identicalSimilarCheck: string;
  trademarkSearchStatus: string;
  domainStatus: string;
  approvalStatus: 'Provisional Creative Placeholder' | 'Pending Legal Clearance';
}

export interface SkyAdventureAttraction {
  id: string;
  number: string;
  name: string;
  environmentType:
    | 'Controlled On-Park Zone'
    | 'Approved Off-Site / Aviation Partner Required'
    | 'Digital Valley Virtual Airspace';
  realVsVirtual: 'Physical Controlled Ground' | 'Physical Off-Site Aviation' | 'Virtual Airspace';
  summary: string;
  siteRequirements: string[];
  operatorCredentialsRequired: string[];
  hourlyCapacity: number;
  suggestedTicketUsd: number;
  safetyWeatherRule: string;
}

export interface SkyAdventureOperator {
  id: string;
  companyName: string;
  attractionIds: string[];
  licenseId: string;
  insuranceStatus: 'Verified Coverage ($10M Aviation/Liability)' | 'Verified Coverage ($5M Ground Adventure)' | 'Pending Renewal Review';
  credentialStatus: 'Verified' | 'Audit Scheduled';
  revenueShareModel: string;
  operatingStatus: 'Active Concession' | 'Pre-Flight Airspace Study' | 'Virtual Sim Ready';
}

export interface CommercialVillageSpec {
  id: VillageId;
  name: string;
  prefix: VillageId;
  shopCount: number;
  smallCount: number;
  standardCount: number;
  destinationCount: number;
  totalRentableSqFt: number;
  grossMonthlyAsk: number;
  architecturalStyle: string;
  parkInterface: string;
  leasingWave: 'Wave 1 · Priority Anchor' | 'Wave 2 · Lifestyle & Dining' | 'Wave 3 · Sanctuary & Studio';
  accentHex: string;
}

export interface ParkShopUnit {
  code: string;
  villageId: VillageId;
  villageName: string;
  unitNumber: number;
  tier: ShopSizeTier;
  sqFt: number;
  monthlyRateUsd: number;
  frontageFt: number;
  category: string;
  conceptName: string;
  interiorConcept: string;
  storefrontNote: string;
  adjacentUnits: string;
  accessRoute: string;
  gridX: number;
  gridY: number;
  leasingWave: string;
  defaultStatus: 'Available' | 'Reserved';
}

export interface OccupancyScenarioRow {
  occupancyPct: number;
  label: string;
  occupiedUnits: number;
  leasedSqFt: number;
  grossMonthlyRent: number;
  grossAnnualRent: number;
  vacancyLossAnnual: number;
  operatingAndPromoCostAnnual: number;
  netOperatingIncomeAnnual: number;
}

export const MASTERPLAN_AREA_ALLOCATION: MasterplanAreaItem[] = [
  {
    id: 'core-park',
    label: 'Core Park Ecological & Botanical Reserve',
    sqFt: 2000000,
    pct: 50,
    subAllocationNote:
      '7 primary spatial zones totaling 2,000,000 sq ft + integrated Sanctuary & Wellness cross-park programme (0 additional land)',
    colorHex: '#2E9E6B',
  },
  {
    id: 'promenades-plazas',
    label: 'Surrounding Promenades & Public Plazas',
    sqFt: 600000,
    pct: 15,
    subAllocationNote: 'Digital Commerce Square Plaza, Lumaqua Waterfront Decks & District A–Z transition terraces',
    colorHex: '#00B7B3',
  },
  {
    id: 'entertainment-events',
    label: 'Entertainment, Event Venues & Kestrelith Sky Adventure Reserve',
    sqFt: 600000,
    pct: 15,
    subAllocationNote:
      'Includes 300,000 sq ft conceptual reservation for Kestrelith Grounds Sky Adventure & Aerial Experiences + 300,000 sq ft Amphitheaters & Festival Grounds (pending engineering/safety studies)',
    colorHex: '#D9B471',
  },
  {
    id: 'commercial-envelope',
    label: 'Park-Facing Commercial Building Envelope',
    sqFt: 400000,
    pct: 10,
    subAllocationNote:
      'Houses the 5 Commercial Villages (80,000 sq ft net rentable across 100 shops) plus colonnades, glass atria, cafés & service back-of-house',
    colorHex: '#62C8FF',
  },
  {
    id: 'access-facilities',
    label: 'Visitor Access, Mobility & Guest Facilities',
    sqFt: 400000,
    pct: 10,
    subAllocationNote:
      'Step-free (≤5% slope) arrival pavilions, lift cores, rainwater treatment utilities, medical/safety posts & subterranean service loops',
    colorHex: '#94A3C4',
  },
];

export const EIGHT_PARK_EXPERIENCES: EightParkExperience[] = [
  {
    id: 'grand-botanical',
    number: '01',
    name: 'Grand Botanical Gardens',
    sqFt: 650000,
    pctOfCore: 32.5,
    geographyFeature: 'Sylvarune Forest & Veylora Heights Foothills',
    summary:
      'Multi-biome arboretum encircling the park inside the forested Veylora Heights ridge ring—combining temperate woodlands, specimen groves, and ecological learning trails.',
    highlights: [
      '4,800+ layered specimen canopy trees & native understory habitats',
      'Taxonomy markers connected to Digital Botanical Academy',
      '100% step-free boardwalks weaving along natural slope contours',
    ],
    accentHex: '#2E9E6B',
    cameraPosition: [98, 66, 108],
    cameraTarget: [0, 6, -8],
  },
  {
    id: 'grand-water',
    number: '02',
    name: 'Grand Water Gardens',
    sqFt: 350000,
    pctOfCore: 17.5,
    geographyFeature: 'Auralith Falls & Lumaqua Central River',
    summary:
      'Continuous hydro-landscape led by multi-level Auralith Falls cascading into the Lumaqua river corridor, twin promenade canals, cliffside waterfalls, and mirror pools.',
    highlights: [
      'Multi-tiered signature waterfall, cliffside cascades & reflection basins',
      'Closed-loop wetland bio-filtration & rainwater reuse grid',
      'Water bridges & waterfront observation decks with zero motorized lanes',
    ],
    accentHex: '#00B7B3',
    cameraPosition: [0, 28, 154],
    cameraTarget: [0, 4, 48],
  },
  {
    id: 'floral-kingdom',
    number: '03',
    name: 'Floral Kingdom',
    sqFt: 250000,
    pctOfCore: 12.5,
    geographyFeature: 'Nymbrel Hollow & Chromatic Bloom Terraces',
    summary:
      'Geometric perennial ribbons and mist-cooled hidden flower glades curated for four-season bloom choreography and pollinator biodiversity.',
    highlights: [
      'Raised waist-height sensory planters for inclusive access',
      'Continuous seasonal color rotation without monoculture fragility',
      'Direct interface with Garden Promenade cafés & floral studios',
    ],
    accentHex: '#E07AA8',
    cameraPosition: [-36, 26, 132],
    cameraTarget: [-14, 2, 92],
  },
  {
    id: 'living-conservatories',
    number: '04',
    name: 'Living Planet Conservatories',
    sqFt: 250000,
    pctOfCore: 12.5,
    geographyFeature: 'Northern Lagoon Biosphere Dome Triad',
    summary:
      'Original Champagne Gold & Teal geodesic conservatory domes housing cloud-forest mist cascades, arid botanical vaults, and aerial walkways.',
    highlights: [
      'Central solar-lattice conservatory flanked by two crystal biome domes',
      '5% helical accessible canopy walkways suspended above indoor streams',
      'Live biodiversity telemetry linked to Education OS laboratories',
    ],
    accentHex: '#D9B471',
    cameraPosition: [34, 34, -76],
    cameraTarget: [0, 10, -142],
  },
  {
    id: 'arts-culture',
    number: '05',
    name: 'Arts and Culture Gardens',
    sqFt: 200000,
    pctOfCore: 10.0,
    geographyFeature: 'Meridian Helix Terraces & Stone Amphitheater',
    summary:
      'Travertine meadow galleries presenting original Champagne Gold & Teal kinetic sculptures, outdoor acoustic shells, and rotating global exhibitions.',
    highlights: [
      'Original Meridian Helix sculptures in brushed gold & crystal glass',
      'Sunken acoustic amphitheater for chamber recitals & cultural forums',
      'Directly served by the 20 studios of Arts and Culture Quarter',
    ],
    accentHex: '#F0D6A0',
    cameraPosition: [-46, 22, -32],
    cameraTarget: [-34, 6, -54],
  },
  {
    id: 'entertainment-gardens',
    number: '06',
    name: 'Entertainment Gardens',
    sqFt: 200000,
    pctOfCore: 10.0,
    geographyFeature: 'Lumaqua Festival Lawns & Celestial Stage',
    summary:
      'Civic gathering meadows and twilight performance lawns engineered for international cultural festivals, astronomy nights, and digital light recitals.',
    highlights: [
      'Daytime acoustic music lawns & evening low-glare projection recitals',
      'Linked to the 20 interactive venues of Entertainment Quarter',
      'Separate crowd circulation buffer protecting quiet Sanctuary coves',
    ],
    accentHex: '#62C8FF',
    cameraPosition: [44, 30, 18],
    cameraTarget: [24, 6, -12],
  },
  {
    id: 'sky-adventure',
    number: '07',
    name: 'Sky and Adventure Gardens',
    sqFt: 100000,
    pctOfCore: 5.0,
    geographyFeature: 'Aerivane Trail & Kestrelith Grounds Ridge Interface',
    summary:
      'Elevated tree-canopy bridges (Aerivane Trail) plus the dedicated 300,000 sq ft Kestrelith Grounds conceptual adventure reserve within the Entertainment & Event allocation.',
    highlights: [
      'Three planted arched Sky-Bridges spanning the central water promenade',
      'Dedicated perimeter interface to Kestrelith Grounds adventure zone',
      'Strictly separated from quiet Sanctuary zones & uncrowded sightlines',
    ],
    accentHex: '#5CE0A8',
    cameraPosition: [26, 24, 18],
    cameraTarget: [0, 8, -8],
  },
  {
    id: 'sanctuary-wellness',
    number: '08',
    name: 'Sanctuary and Wellness Gardens',
    sqFt: 0,
    pctOfCore: 0,
    geographyFeature: 'Faunora Reserve & Starlight Lagoon (< 45 dBA Quiet Zone)',
    summary:
      'Zero additional land consumed: an integrated cross-park restorative landscape programme wrapping Faunora Reserve wetlands and contemplative stone coves.',
    highlights: [
      'Zero commercial signage or loudspeakers inside Sanctuary boundaries',
      'Dark-sky full-cutoff bollards preserving celestial reflections',
      'Accessible lakeside wellness decks connected to Wellness Quarter',
    ],
    accentHex: '#7CEBB8',
    cameraPosition: [-42, 24, -106],
    cameraTarget: [0, 4, -148],
  },
];

export const ORIGINAL_PARK_GEOGRAPHY: OriginalGeographyFeature[] = [
  {
    id: 'veylora-heights',
    proposedName: 'Veylora Heights',
    featureType: 'Surrounding Forested Hills & Rocky Ridges',
    elevationOrScale: '+38m to +72m perimeter ridge ring',
    ecologicalRole: 'Natural acoustic & wind-break enclosure framing the valley basin and feeding rainwater catchment swales.',
    visitorExperience: 'Natural observation overlooks along the ridge crest looking down over Lumaqua and Digital Commerce Square.',
  },
  {
    id: 'auralith-falls',
    proposedName: 'Auralith Falls',
    featureType: 'Signature Multi-Level Waterfall & Cliffside Cascades',
    elevationOrScale: '28m three-tier drop + 4 woodland cascades',
    ecologicalRole: 'Gravity-aerated stepped cascade cooling microclimate air and oxygenating downstream aquatic habitats.',
    visitorExperience: 'Viewing terraces at upper mist ledge, mid-cascade bridge, and lower plunge reflection pool.',
  },
  {
    id: 'sylvarune-forest',
    proposedName: 'Sylvarune Forest',
    featureType: 'Dense Multi-Biome Woodland & Hidden Garden Belt',
    elevationOrScale: '4,800+ layered canopy & understory trees',
    ecologicalRole: 'Carbon sink, shade canopy (-3.5°C cooling), and continuous songbird & pollinator migration belt.',
    visitorExperience: 'Shaded nature trails, seasonal foliage transformations, and guided botanical expeditions.',
  },
  {
    id: 'lumaqua',
    proposedName: 'Lumaqua',
    featureType: 'Central River, Streams, Lagoon & Reflection Channels',
    elevationOrScale: '2.4 km continuous river, twin canal & lagoon circuit',
    ecologicalRole: '100% closed-loop bio-filtration hydrology linking Auralith Falls to Starlight Lagoon wetlands.',
    visitorExperience: 'Water bridges, calm waterside boardwalks, and subtle nocturnal bioluminescent teal reflections.',
  },
  {
    id: 'nymbrel-hollow',
    proposedName: 'Nymbrel Hollow',
    featureType: 'Mist-Covered Valley & Secret Botanical Glade',
    elevationOrScale: 'Micro-valley depression with natural mist retention',
    ecologicalRole: 'High-humidity fern, orchid, and moss microhabitat fed by gentle waterfall spray.',
    visitorExperience: 'Quiet sensory garden walk with softly diffused morning mist and floral fragrance alcoves.',
  },
  {
    id: 'aerivane-trail',
    proposedName: 'Aerivane Trail',
    featureType: 'Elevated Forest Walkway & Arched Sky-Bridges',
    elevationOrScale: '+12m canopy boardwalks & 3 promenade arches',
    ecologicalRole: 'Zero-disturbance suspended circulation elevating foot traffic above sensitive root zones.',
    visitorExperience: 'Step-free lift-connected treetop walks framing sunset vistas across the entire valley.',
  },
  {
    id: 'faunora-reserve',
    proposedName: 'Faunora Reserve',
    featureType: 'Contemplative Wildlife & Wetland Habitat Sanctuary',
    elevationOrScale: 'Protected north-shore reed beds & lotus coves',
    ecologicalRole: 'Acoustic quiet threshold (<45 dBA) protecting waterfowl, pollinators, and dark-sky nocturnal fauna.',
    visitorExperience: 'Non-intrusive observation hides, wildlife discovery audio guides, and digital bio-telemetry.',
  },
  {
    id: 'kestrelith-grounds',
    proposedName: 'Kestrelith Grounds',
    featureType: 'Separated Sky Adventure & Aerial Experiences Precinct',
    elevationOrScale: '300,000 sq ft conceptual reserve (within 600k Entertainment envelope)',
    ecologicalRole: 'Engineered buffer separation keeping high-energy adventure operations clear of quiet Sanctuary zones.',
    visitorExperience: 'Controlled ground launch zones, spectator decks, aviation learning centre, and virtual airspace simulators.',
  },
];

export const NAME_CLEARANCE_REGISTER: NameClearanceEntry[] = [
  {
    proposedName: 'Aurelia Sanctuary Park',
    identifies: 'Overall Great Park Landscape Identity',
    identicalSimilarCheck: 'Generic Latin botanical root "Aurelia" used across unrelated hospitality/brand entities; further differentiation review advised.',
    trademarkSearchStatus: 'Preliminary Screen Only — Formal USPTO / WIPO Nice Class 41 & 43 Clearance Required',
    domainStatus: 'Unverified — Registry Availability Check Pending',
    approvalStatus: 'Pending Legal Clearance',
  },
  {
    proposedName: 'Veylora Heights',
    identifies: 'Surrounding Forested Hills & Ridge Ring',
    identicalSimilarCheck: 'Coined compound name; preliminary desk review shows low obvious botanical park overlap.',
    trademarkSearchStatus: 'Not Yet Cleared — Formal USPTO / WIPO Search Required Before Registration',
    domainStatus: 'Unverified — Registry Check Pending',
    approvalStatus: 'Provisional Creative Placeholder',
  },
  {
    proposedName: 'Auralith Falls',
    identifies: 'Signature Multi-Level Waterfall System',
    identicalSimilarCheck: 'Coined portmanteau; distinct from established national/municipal waterfalls in desktop review.',
    trademarkSearchStatus: 'Not Yet Cleared — Formal USPTO / WIPO Search Required',
    domainStatus: 'Unverified — Registry Check Pending',
    approvalStatus: 'Provisional Creative Placeholder',
  },
  {
    proposedName: 'Sylvarune Forest',
    identifies: 'Dense Multi-Biome Woodland Reserve',
    identicalSimilarCheck: 'Coined fantasy-botanical root; check gaming/media trademark classes prior to commercial merchandising.',
    trademarkSearchStatus: 'Not Yet Cleared — Formal USPTO / WIPO Class 9 & 41 Clearance Required',
    domainStatus: 'Unverified — Registry Check Pending',
    approvalStatus: 'Provisional Creative Placeholder',
  },
  {
    proposedName: 'Lumaqua',
    identifies: 'Central River, Water Channels & Lagoon System',
    identicalSimilarCheck: 'Similar phonetic pattern to water-treatment/lighting marks; formal clearance check essential.',
    trademarkSearchStatus: 'Not Yet Cleared — Formal Similarity Search Required',
    domainStatus: 'Unverified — Registry Check Pending',
    approvalStatus: 'Pending Legal Clearance',
  },
  {
    proposedName: 'Nymbrel Hollow',
    identifies: 'Mist-Covered Valley & Hidden Flower Glades',
    identicalSimilarCheck: 'Original coined toponym; no known physical municipal park conflict observed in preliminary screen.',
    trademarkSearchStatus: 'Not Yet Cleared — Formal USPTO / WIPO Search Required',
    domainStatus: 'Unverified — Registry Check Pending',
    approvalStatus: 'Provisional Creative Placeholder',
  },
  {
    proposedName: 'Aerivane Trail',
    identifies: 'Elevated Forest Walkway & Canopy Route',
    identicalSimilarCheck: 'Original coined aviation-botanical name; clear of famous public national trail names.',
    trademarkSearchStatus: 'Not Yet Cleared — Formal USPTO / WIPO Search Required',
    domainStatus: 'Unverified — Registry Check Pending',
    approvalStatus: 'Provisional Creative Placeholder',
  },
  {
    proposedName: 'Faunora Reserve',
    identifies: 'Protected Wildlife & Wetland Sanctuary',
    identicalSimilarCheck: 'Check similarity against Latin fauna conservation nonprofits before formal filing.',
    trademarkSearchStatus: 'Not Yet Cleared — Formal USPTO / WIPO Search Required',
    domainStatus: 'Unverified — Registry Check Pending',
    approvalStatus: 'Provisional Creative Placeholder',
  },
  {
    proposedName: 'Kestrelith Grounds',
    identifies: 'Sky Adventure & Aerial Experiences Precinct',
    identicalSimilarCheck: 'Original coined aviation-landscape toponym; independent of existing adventure park chains.',
    trademarkSearchStatus: 'Not Yet Cleared — Formal USPTO / WIPO Class 41 Clearance Required',
    domainStatus: 'Unverified — Registry Check Pending',
    approvalStatus: 'Provisional Creative Placeholder',
  },
];

export const SKY_ADVENTURE_ATTRACTIONS: SkyAdventureAttraction[] = [
  {
    id: 'sky-zipline',
    number: '01',
    name: 'Sky Zipline',
    environmentType: 'Controlled On-Park Zone',
    realVsVirtual: 'Physical Controlled Ground',
    summary:
      'Dual-line engineered zipline traversing above the outer Kestrelith Grounds ridge corridor with controlled launch tower, magnetic braking landing deck, and separated spectator terrace.',
    siteRequirements: [
      'Dedicated controlled-access launch & landing enclosures (no pedestrian under-crossings in braking zones)',
      'Dedicated emergency vehicle access spur & harness inspection bay',
      'Acoustic buffer >120m from Faunora Sanctuary quiet reserve',
    ],
    operatorCredentialsRequired: [
      'ACCT / ASTM F2959 aerial course engineering certification',
      'Minimum $5M commercial general liability & daily rigging inspection logs',
    ],
    hourlyCapacity: 48,
    suggestedTicketUsd: 49,
    safetyWeatherRule: 'Automatic wind-hold if sustained gusts exceed 25 knots or lightning within 10 miles.',
  },
  {
    id: 'tandem-paragliding',
    number: '02',
    name: 'Tandem Paragliding Experience',
    environmentType: 'Approved Off-Site / Aviation Partner Required',
    realVsVirtual: 'Physical Off-Site Aviation',
    summary:
      'Guided tandem foot-launch or winch-assisted scenic flights conducted strictly via an authorized external aviation partner at an approved mountain/ridge flying site—never launched over crowded park walkways.',
    siteRequirements: [
      'NOT assumed feasible inside crowded park grounds; requires separate CAA/FAA-compliant airspace clearance & authorized ridge launch/landing fields',
      'Pre-surveyed primary landing zone, secondary emergency landing field & wind-sock telemetry stations',
      'Park-side Kestrelith shuttle staging lounge & pre-flight safety briefing room only',
    ],
    operatorCredentialsRequired: [
      'USHPA / FAI certified Tandem Pilot credentials & valid aviation third-party passenger insurance ($10M)',
      'Airspace LOA, site emergency response plan & real-time meteorological go/no-go authority',
    ],
    hourlyCapacity: 12,
    suggestedTicketUsd: 185,
    safetyWeatherRule: 'Strict aviation weather minima (wind direction/speed, rotor turbulence, visibility, ceiling); zero flight over uninvolved crowds.',
  },
  {
    id: 'tethered-balloon',
    number: '03',
    name: 'Tethered Panoramic Balloon',
    environmentType: 'Controlled On-Park Zone',
    realVsVirtual: 'Physical Controlled Ground',
    summary:
      'Steered helium-filled tethered panoramic gondola rising vertically up to 120m within a dedicated circular safety ring inside Kestrelith Grounds for unobstructed valley and Auralith Falls views.',
    siteRequirements: [
      'Clear 90m radius mooring & tether-clearance pad isolated from trees, power lines & pedestrian promenades',
      'Hydraulic triple-redundant winch vault & ground crew perimeter barrier',
      'Spectator viewing plaza & covered pre-boarding safety screening gate',
    ],
    operatorCredentialsRequired: [
      'Certified Commercial Lighter-Than-Air Pilot on duty & FAA/applicable tethered aerostat inspection',
      'Continuous anemometer & wind-shear cutoff telemetry',
    ],
    hourlyCapacity: 60,
    suggestedTicketUsd: 38,
    safetyWeatherRule: 'Operations suspended immediately above 15–18 knot surface winds or any convective storm watch.',
  },
  {
    id: 'rope-course',
    number: '04',
    name: 'Sky Adventure Rope Course',
    environmentType: 'Controlled On-Park Zone',
    realVsVirtual: 'Physical Controlled Ground',
    summary:
      'Multi-tier timber and galvanized cable challenge course weaving through perimeter Sylvarune fringe poles with continuous belay lifelines for youth and adult tiers.',
    siteRequirements: [
      'Fenced perimeter with height/weight harness check kiosk and shaded family spectator pavilion',
      'Continuous smart-belay system preventing accidental unclipping',
      'Emergency lower-off rescue kits & first-aid access path',
    ],
    operatorCredentialsRequired: [
      'PRCA / ACCT certified course monitors & annual structural arborist/steel audit',
      '$5M adventure operator liability policy',
    ],
    hourlyCapacity: 75,
    suggestedTicketUsd: 34,
    safetyWeatherRule: 'Closed during lightning alerts, high winds (>28 knots), or icy platform conditions.',
  },
  {
    id: 'observation-sky-tower',
    number: '05',
    name: 'Observation and Sky Tower',
    environmentType: 'Controlled On-Park Zone',
    realVsVirtual: 'Physical Controlled Ground',
    summary:
      'Sculptural Champagne Gold & Teal diagrid observation spire rising 85m at Kestrelith ridge edge, offering 360° step-free elevator viewing galleries over Veylora Heights and Digital Commerce Square.',
    siteRequirements: [
      'Dual high-speed panoramic glass lifts + compliant fire-rated evacuation stair core',
      'Wind-tuned mass damper & tempered laminated perimeter glazing',
      'Accessible ground-level ticketing atrium & telemetry weather display',
    ],
    operatorCredentialsRequired: [
      'State elevator/amusement structural inspection certificate & crowd-flow marshals',
    ],
    hourlyCapacity: 240,
    suggestedTicketUsd: 24,
    safetyWeatherRule: 'Exterior open-air sky deck closes in high winds/storms while enclosed glass gallery remains operational.',
  },
  {
    id: 'indoor-skydiving',
    number: '06',
    name: 'Indoor Skydiving Wind Tunnel',
    environmentType: 'Controlled On-Park Zone',
    realVsVirtual: 'Physical Controlled Ground',
    summary:
      'Acoustic-insulated vertical recirculating wind tunnel pavilion allowing year-round all-weather bodyflight instruction with glass spectator amphitheater seating.',
    siteRequirements: [
      'Enclosed sound-attenuated flight chamber keeping exterior park noise <55 dBA at boundary',
      'Dedicated power substation & HVAC heat-recovery loop integrated with district grid',
      'Gearing-up lockers, video debriefing lounge & medical triage room',
    ],
    operatorCredentialsRequired: [
      'IBA (International Bodyflight Association) certified flight instructors & annual turbine mechanical sign-off',
    ],
    hourlyCapacity: 32,
    suggestedTicketUsd: 79,
    safetyWeatherRule: 'All-weather indoor facility (operates unaffected by rain or outdoor wind holds).',
  },
  {
    id: 'flight-aviation-centre',
    number: '07',
    name: 'Flight and Aviation Experience Centre',
    environmentType: 'Controlled On-Park Zone',
    realVsVirtual: 'Physical Controlled Ground',
    summary:
      'Interactive STEM & aviation heritage museum featuring aerodynamics labs, meteorology briefing walls, historic wing exhibits, and Digital Aviation Academy classrooms.',
    siteRequirements: [
      'Climate-controlled exhibition hall (18,000 sq ft) with step-free gallery loops & classroom pods',
      'Live park meteorology board displaying real-time wind/weather advisories across Kestrelith Grounds',
    ],
    operatorCredentialsRequired: [
      'Accredited aviation educators & verified safety curriculum reviewers',
    ],
    hourlyCapacity: 180,
    suggestedTicketUsd: 19,
    safetyWeatherRule: 'All-weather indoor educational hub; free STEM youth hours scheduled weekly.',
  },
  {
    id: 'giant-sky-swing',
    number: '08',
    name: 'Giant Sky Swing',
    environmentType: 'Controlled On-Park Zone',
    realVsVirtual: 'Physical Controlled Ground',
    summary:
      'Controlled twin-arc pendulum sky swing cantilevered over the Kestrelith valley drop with automated magnetic winching and enclosed spectator gallery.',
    siteRequirements: [
      'Double-fenced swing envelope preventing any ground intrusion under pendulum arc',
      'Redundant harness restraint interlocks & certified operator control booth',
    ],
    operatorCredentialsRequired: [
      'ASTM F2291 amusement ride engineering inspection & daily NDT pin checks',
    ],
    hourlyCapacity: 36,
    suggestedTicketUsd: 42,
    safetyWeatherRule: 'Suspended immediately during sustained winds >22 knots or electrical storms.',
  },
  {
    id: 'virtual-paragliding-sim',
    number: '09',
    name: 'Virtual Paragliding Simulator',
    environmentType: 'Digital Valley Virtual Airspace',
    realVsVirtual: 'Virtual Airspace',
    summary:
      'Zero-risk suspended VR harness & motion-rig simulator inside Digital Valley Virtual Airspace—allowing visitors to soar over virtual Veylora Heights and Auralith Falls regardless of weather or physical mobility.',
    siteRequirements: [
      'Accessible indoor simulator pods (seated & adaptive transfer options) inside Aviation Centre & browser WebGL mode',
      'Mandatory visual & verbal pre-session notice distinguishing Virtual Airspace from real aviation licensing',
    ],
    operatorCredentialsRequired: [
      'Sanitation, motion-sickness opt-out & VR hardware safety protocol compliance',
    ],
    hourlyCapacity: 90,
    suggestedTicketUsd: 18,
    safetyWeatherRule: '100% weather-independent inside Digital Valley Virtual Airspace; clearly labeled simulated flight.',
  },
  {
    id: 'virtual-aircraft-balloon',
    number: '10',
    name: 'Virtual Aircraft and Balloon Experiences',
    environmentType: 'Digital Valley Virtual Airspace',
    realVsVirtual: 'Virtual Airspace',
    summary:
      'Multiplayer virtual sightseeing flights, electric airship tours, and hot-air balloon expeditions across Planet America & Digital Commerce Square skylines—strictly distinct from real aviation operations.',
    siteRequirements: [
      'Accessible on-site cockpit motion bays plus remote browser access via Great Park Digital OS',
      'No real-world airspace conflict; clear non-regulatory recreational simulator classification',
    ],
    operatorCredentialsRequired: [
      'Digital Valley content moderation & age-appropriate safety settings for youth visitors',
    ],
    hourlyCapacity: 300,
    suggestedTicketUsd: 12,
    safetyWeatherRule: 'Always online in Digital Valley Virtual Airspace; explicitly separated from real-world flight ops.',
  },
];

export const SKY_ADVENTURE_OPERATORS: SkyAdventureOperator[] = [
  {
    id: 'op-skyline-canopy',
    companyName: 'Meridian Ridge Canopy Adventures LLC',
    attractionIds: ['sky-zipline', 'rope-course', 'giant-sky-swing'],
    licenseId: 'KST-CON-001',
    insuranceStatus: 'Verified Coverage ($5M Ground Adventure)',
    credentialStatus: 'Verified',
    revenueShareModel: '18% Gross Concession Fee · Base pad on a monthly rental contract at $0.10 per sq. ft.',
    operatingStatus: 'Active Concession',
  },
  {
    id: 'op-aether-aerostat',
    companyName: 'Aether Aerostat & Horizon Towers Inc.',
    attractionIds: ['tethered-balloon', 'observation-sky-tower'],
    licenseId: 'KST-CON-002',
    insuranceStatus: 'Verified Coverage ($10M Aviation/Liability)',
    credentialStatus: 'Verified',
    revenueShareModel: '20% Gross Ticket Share · Shared Utility Pass-Through',
    operatingStatus: 'Active Concession',
  },
  {
    id: 'op-vortex-flight',
    companyName: 'Vortex Bodyflight & Aviation STEM Co.',
    attractionIds: ['indoor-skydiving', 'flight-aviation-centre'],
    licenseId: 'KST-CON-003',
    insuranceStatus: 'Verified Coverage ($5M Ground Adventure)',
    credentialStatus: 'Verified',
    revenueShareModel: '15% Gross Concession Fee · 12% Free Youth STEM Allocation',
    operatingStatus: 'Active Concession',
  },
  {
    id: 'op-ridge-thermal',
    companyName: 'Crestline Tandem Paragliding Partner (Off-Site)',
    attractionIds: ['tandem-paragliding'],
    licenseId: 'KST-AVP-004',
    insuranceStatus: 'Verified Coverage ($10M Aviation/Liability)',
    credentialStatus: 'Audit Scheduled',
    revenueShareModel: 'Authorized Off-Site Partner Referral (12% Booking Fee)',
    operatingStatus: 'Pre-Flight Airspace Study',
  },
  {
    id: 'op-dv-airspace',
    companyName: 'Digital Valley Virtual Airspace Studio',
    attractionIds: ['virtual-paragliding-sim', 'virtual-aircraft-balloon'],
    licenseId: 'KST-VRT-005',
    insuranceStatus: 'Verified Coverage ($5M Ground Adventure)',
    credentialStatus: 'Verified',
    revenueShareModel: 'Creator OS / Marketplace OS Split (80/20 Digital Pass)',
    operatingStatus: 'Virtual Sim Ready',
  },
];

export const COMMERCIAL_VILLAGES: CommercialVillageSpec[] = [
  {
    id: 'GP',
    name: 'Garden Promenade',
    prefix: 'GP',
    shopCount: 25,
    smallCount: 15,
    standardCount: 7,
    destinationCount: 3,
    totalRentableSqFt: 20500,
    grossMonthlyAsk: 14775,
    architecturalStyle: 'Timber-and-Champagne-Gold colonnaded botanical pavilions along Floral Kingdom terraces',
    parkInterface: 'Direct pedestrian promenade interface overlooking Floral Kingdom & Digital Commerce Square plaza',
    leasingWave: 'Wave 1 · Priority Anchor',
    accentHex: '#2E9E6B',
  },
  {
    id: 'WQ',
    name: 'Waterfront Quarter',
    prefix: 'WQ',
    shopCount: 20,
    smallCount: 11,
    standardCount: 6,
    destinationCount: 3,
    totalRentableSqFt: 17500,
    grossMonthlyAsk: 12480,
    architecturalStyle: 'Cantilevered glass-and-travertine waterside decks facing Lumaqua & Auralith Falls reflection basins',
    parkInterface: 'Step-free waterfront dining & viewing promenades beside cascading weirs',
    leasingWave: 'Wave 1 · Priority Anchor',
    accentHex: '#00B7B3',
  },
  {
    id: 'AC',
    name: 'Arts and Culture Quarter',
    prefix: 'AC',
    shopCount: 20,
    smallCount: 13,
    standardCount: 6,
    destinationCount: 1,
    totalRentableSqFt: 14500,
    grossMonthlyAsk: 10680,
    architecturalStyle: 'Clerestory gallery ateliers & stone sculpture courtyards adjoining the Amphitheater Lawn',
    parkInterface: 'Open courtyard alignment with Arts and Culture Gardens & Meridian Helices',
    leasingWave: 'Wave 2 · Lifestyle & Dining',
    accentHex: '#D9B471',
  },
  {
    id: 'EQ',
    name: 'Entertainment Quarter',
    prefix: 'EQ',
    shopCount: 20,
    smallCount: 11,
    standardCount: 7,
    destinationCount: 2,
    totalRentableSqFt: 16500,
    grossMonthlyAsk: 11880,
    architecturalStyle: 'Acoustic-baffled festival pavilions, Sky Adventure staging hubs & twilight light-wall arcades',
    parkInterface: 'Bridges Entertainment Gardens festival meadow and Kestrelith Grounds shuttle gate',
    leasingWave: 'Wave 2 · Lifestyle & Dining',
    accentHex: '#62C8FF',
  },
  {
    id: 'WN',
    name: 'Wellness Quarter',
    prefix: 'WN',
    shopCount: 15,
    smallCount: 10,
    standardCount: 4,
    destinationCount: 1,
    totalRentableSqFt: 11000,
    grossMonthlyAsk: 8085,
    architecturalStyle: 'Low-profile cedar, limestone & moss-roof sanctuaries tuned to <45 dBA acoustic quietude',
    parkInterface: 'Quiet boardwalk border transitioning gently into Faunora Reserve & Sanctuary coves',
    leasingWave: 'Wave 3 · Sanctuary & Studio',
    accentHex: '#5CE0A8',
  },
];

const TIER_RATES: Record<ShopSizeTier, { sqFt: number; monthlyUsd: number; frontageFt: number }> = {
  // House rate: 0.10 USD per sq. ft. per month on a monthly rental contract.
  Small: { sqFt: 500, monthlyUsd: 50, frontageFt: 20 },
  Standard: { sqFt: 1000, monthlyUsd: 100, frontageFt: 35 },
  Destination: { sqFt: 2000, monthlyUsd: 200, frontageFt: 60 },
};

const VILLAGE_CATALOG_THEMES: Record<
  VillageId,
  Array<{ category: string; concept: string; interior: string; storefront: string }>
> = {
  GP: [
    { category: 'Botanical Apothecary & Tea', concept: 'Veylora Herbal Tea Bar', interior: 'Cedar apothecary shelving, warm pendant lamps, tasting bar', storefront: 'Full-height folding timber & glass garden arcade' },
    { category: 'Seed & Indoor Plant Atelier', concept: 'Sylvarune Terrarium Studio', interior: 'Live moss wall, potting counter, daylight grow skylights', storefront: 'Planter-framed stone threshold opening onto Floral Kingdom' },
    { category: 'Artisan Gelato & Pastry', concept: 'Nymbrel Honey & Gelato', interior: 'Travertine counter, copper pasteurizer view, acoustic ceiling', storefront: 'Shaded pergola window service + 16 terrace seats' },
    { category: 'Botanical Fragrance & Skincare', concept: 'Aura Flora Perfumery', interior: 'Stone distillation bar, warm linen drapery, brass testers', storefront: 'Champagne Gold framed vitrine with living ivy canopy' },
    { category: 'Garden Publishing & Print', concept: 'Field Guide & Map Press', interior: 'Birch reading tables, archival botanical plate wall', storefront: 'Corner dual-frontage bay along Meridian Promenade' },
  ],
  WQ: [
    { category: 'Waterfront Seafood & Bistro', concept: 'Lumaqua Wharf Kitchen', interior: 'Brushed brass galley kitchen, acoustic wood slats, river view', storefront: 'Retractable glass curtain opening to riverside deck' },
    { category: 'Specialty Coffee & Roastery', concept: 'Cascade Roast House', interior: 'Copper espresso bar, warm limestone seating alcove', storefront: 'Dual pass-through terrace overlooking Auralith Basin' },
    { category: 'Eco-Cruiser & Kayak Outfitters', concept: 'Waterside Mobility Lounge', interior: 'Suspended paddle display, locker alcove, digital trail map', storefront: 'Flush boardwalk apron with sheltered canopy awning' },
    { category: 'All-Day Conservatory Dining', concept: 'Solstice Glasshouse Café', interior: 'Curved steel-and-glass interior garden, indoor mist trees', storefront: 'Signature Destination waterfront rotunda deck' },
  ],
  AC: [
    { category: 'Digital & Kinetic Art Gallery', concept: 'Meridian Light Atelier', interior: 'Matte navy projection walls, track-lit plinths, studio bench', storefront: 'Frameless museum-grade glazing facing Sculpture Lawn' },
    { category: 'Handcrafted Ceramic & Wood', concept: 'Travertine Kiln Collective', interior: 'Open potter wheel corner, oak display ledges', storefront: 'Warm limestone portal with outdoor sculpture pedestal' },
    { category: 'Acoustic Luthier & Vinyl Salon', concept: 'Harmonic Resonance Studio', interior: 'Sound-treated listening booths, walnut instrument racks', storefront: 'Recessed arched glass loggia beside Amphitheater' },
    { category: 'Independent Design Bookstore', concept: 'Atlas & Architecture Press', interior: 'Double-height mezzanine shelving, reading amphitheater', storefront: 'Destination corner pavilion facing Cultural Plaza' },
  ],
  EQ: [
    { category: 'Sky Adventure Briefing & Gear', concept: 'Kestrelith Flight Outfitters', interior: 'Interactive trail screens, harness fitting bench, lockable cubbies', storefront: 'Teal & Gold canopy awning near Adventure shuttle gate' },
    { category: 'Virtual Airspace Arcade Pod', concept: 'Planet America Flight Pods', interior: '8 adaptive motion rigs, dark acoustic baffling, spectator screen', storefront: 'Animated low-glare facade with arrival queue rail' },
    { category: 'Family Botanical Escape Studio', concept: 'Mystery of Nymbrel Room', interior: 'Tactile puzzle chambers, modular lighting, accessible doorways', storefront: 'Family courtyard entrance with stroller parking bay' },
    { category: 'Twilight Cinema & Snack Hall', concept: 'Starlight Screening Lounge', interior: 'Terraced acoustic lounge seats, artisanal popcorn counter', storefront: 'Destination twin-frontage plaza marquee pavilion' },
  ],
  WN: [
    { category: 'Sound Bath & Meditation Loft', concept: 'Quietude Acoustic Pavilion', interior: 'Cushioned cork floor, warm indirect cove light, <35 dBA shell', storefront: 'Frosted cedar-and-stone threshold on Sanctuary edge' },
    { category: 'Cold-Pressed Elixir & Matcha', concept: 'Canopy Botanical Juicery', interior: 'Raw travertine bar, living fern trough, silent blenders', storefront: 'Shaded morning sun bench facing Faunora boardwalk' },
    { category: 'Mindful Movement & Yoga Deck', concept: 'Horizon Breath Studio', interior: 'Sprung maple floor, retractable shoji screens toward lagoon', storefront: 'Quiet reflection garden entrance with zero neon lighting' },
  ],
};

function buildVillageTierSequence(spec: CommercialVillageSpec): ShopSizeTier[] {
  const tiers: ShopSizeTier[] = [];
  for (let i = 0; i < spec.destinationCount; i++) tiers.push('Destination');
  for (let i = 0; i < spec.standardCount; i++) tiers.push('Standard');
  for (let i = 0; i < spec.smallCount; i++) tiers.push('Small');
  return tiers;
}

export const PARK_SHOP_UNITS: ParkShopUnit[] = (() => {
  const all: ParkShopUnit[] = [];
  for (const village of COMMERCIAL_VILLAGES) {
    const seq = buildVillageTierSequence(village);
    const themes = VILLAGE_CATALOG_THEMES[village.id];
    const cols = 5;

    seq.forEach((tier, idx) => {
      const unitNumber = idx + 1;
      const code = `${village.prefix}-${String(unitNumber).padStart(3, '0')}`;
      const rate = TIER_RATES[tier];
      const theme = themes[idx % themes.length];
      const prevCode = idx > 0 ? `${village.prefix}-${String(idx).padStart(3, '0')}` : 'Plaza Entry';
      const nextCode =
        idx < seq.length - 1
          ? `${village.prefix}-${String(idx + 2).padStart(3, '0')}`
          : 'Park Trailhead';

      all.push({
        code,
        villageId: village.id,
        villageName: village.name,
        unitNumber,
        tier,
        sqFt: rate.sqFt,
        monthlyRateUsd: rate.monthlyUsd,
        frontageFt: rate.frontageFt,
        category: theme.category,
        conceptName: `${theme.concept} #${unitNumber}`,
        interiorConcept: theme.interior,
        storefrontNote: theme.storefront,
        adjacentUnits: `${prevCode} · ${nextCode}`,
        accessRoute:
          tier === 'Destination'
            ? 'Primary Plaza Corner + Step-Free Rear Service Corridor'
            : 'Covered Colonnade Walkway (≤3% Slope) + Shared Service Bay',
        gridX: idx % cols,
        gridY: Math.floor(idx / cols),
        leasingWave: village.leasingWave,
        defaultStatus: idx < (village.id === 'GP' ? 4 : 2) ? 'Reserved' : 'Available',
      });
    });
  }
  return all;
})();

export const COMMERCIAL_TENANT_PACKAGE = {
  headline: 'Standardized Commercial Tenant Package · Autonomous Merchant Checkout',
  subtitle:
    'Proposed initial commercial licensing rates (not appraised market benchmarks) pairing predictable fixed monthly space access with full merchant payment autonomy.',
  highlights: [
    'Merchants & operators retain 100% control over their own checkout flow and payment processor settlements',
    'Included in base package: 3D Village storefront twin, Marketplace OS listing, Visitor Guide wayfinding pin, and shared green-infrastructure utilities',
    'Optional add-ons: Events OS featured festival slot, Creator OS seasonal pop-up booth, and Analytics OS footfall telemetry upgrade',
    'Strict compliance: zero hidden platform transaction skim on tenant self-hosted checkouts; clear lease terms & transparent cancellation notice',
  ],
};

export const PHASED_LEASING_WAVES = [
  {
    wave: 'Wave 1 · Anchor & Waterfront Hospitality (Months 1–4)',
    villages: 'Garden Promenade (25 units) + Waterfront Quarter (20 units)',
    targetUnits: 45,
    rationale: 'Establishes immediate arrival vitality, F&B hospitality, and waterfront café density beside Digital Commerce Square & Auralith Falls.',
  },
  {
    wave: 'Wave 2 · Arts, Culture & Entertainment (Months 5–8)',
    villages: 'Arts and Culture Quarter (20 units) + Entertainment Quarter (20 units)',
    targetUnits: 40,
    rationale: 'Activates amphitheater shows, aviation STEM retail, and twilight programming aligned with Kestrelith Grounds opening.',
  },
  {
    wave: 'Wave 3 · Sanctuary & Wellness Studio Completion (Months 9–12)',
    villages: 'Wellness Quarter (15 units) + Selective Tier Upgrades',
    targetUnits: 15,
    rationale: 'Curates acoustic-compliant wellness, botanical apothecary, and meditation studios along the completed Faunora Reserve boardwalk.',
  },
];

export const VISITOR_OPERATIONAL_METRICS = {
  totalRentableSqFt: 80000,
  totalUnits: 100,
  grossMonthlyAt100Pct: 8000,
  grossAnnualAt100Pct: 96000,
  plannedPeakDailyParkVisitors: '8,500 – 12,000 concurrent/daily digital & curated hybrid guests (planning estimate)',
  outdoorCafeAndPlazaSeats: '1,450+ shaded promenade & waterfront seats',
  accessibilityStandard: '100% step-free circulation (≤5% primary slopes, tactile edge coping, zero stairs required)',
  serviceSeparationRule: 'All commercial deliveries & facility maintenance routed via subterranean perimeter service loop before 08:30 or out-of-sight corridors.',
};

export function calculateVillageFinancialScenarios(): OccupancyScenarioRow[] {
  const grossAnnual = VISITOR_OPERATIONAL_METRICS.grossAnnualAt100Pct; // 12 months of the monthly figure
  const grossMonthly = VISITOR_OPERATIONAL_METRICS.grossMonthlyAt100Pct; // 80,000 sq. ft. at 0.10 USD per sq. ft. a month
  const scenarios = [
    { pct: 50, label: 'Conservative Ramp (50%)', opCostPct: 0.34 },
    { pct: 70, label: 'Stabilization Case (70%)', opCostPct: 0.30 },
    { pct: 85, label: 'Base Target Case (85%)', opCostPct: 0.28 },
    { pct: 100, label: 'Full Assumed Occupancy (100%)', opCostPct: 0.26 },
  ];

  return scenarios.map((s) => {
    const ratio = s.pct / 100;
    const occupiedUnits = Math.round(VISITOR_OPERATIONAL_METRICS.totalUnits * ratio);
    const leasedSqFt = Math.round(VISITOR_OPERATIONAL_METRICS.totalRentableSqFt * ratio);
    const grossMonthlyRent = Math.round(grossMonthly * ratio);
    const grossAnnualRent = Math.round(grossAnnual * ratio);
    const vacancyLossAnnual = grossAnnual - grossAnnualRent;
    // Operating & seasonal promotional allowance (fixed base $110k + variable % of gross collected)
    const operatingAndPromoCostAnnual = Math.round(110000 + grossAnnualRent * s.opCostPct * 0.45);
    const netOperatingIncomeAnnual = grossAnnualRent - operatingAndPromoCostAnnual;

    return {
      occupancyPct: s.pct,
      label: s.label,
      occupiedUnits,
      leasedSqFt,
      grossMonthlyRent,
      grossAnnualRent,
      vacancyLossAnnual,
      operatingAndPromoCostAnnual,
      netOperatingIncomeAnnual,
    };
  });
}
