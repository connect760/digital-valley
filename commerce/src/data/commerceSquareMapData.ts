import type { RetailSpaceUnit } from '../types';

export interface ConcourseTransectMarker {
  westLabel: string;
  eastLabel: string;
  z: number;
  isMajor?: boolean;
}

export interface CameraPreset {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  position: [number, number, number];
  target: [number, number, number];
  flyoverMode?: boolean;
}

export interface OfficialDistrictSpec {
  letter: string;
  side: 'West' | 'East';
  officialName: string;
  shortTheme: string;
  brandTarget: number;
}

export const OFFICIAL_DISTRICT_DIRECTORY: Record<string, OfficialDistrictSpec> = {
  // Western Wing (13 Districts: A–M, total = 622 target spaces)
  A: { letter: 'A', side: 'West', officialName: 'Global Luxury Fashion & Couture District', shortTheme: 'Luxury Fashion & Couture', brandTarget: 88 },
  B: { letter: 'B', side: 'West', officialName: 'International Jewellery, Diamonds & Watches District', shortTheme: 'Jewellery & Watches', brandTarget: 70 },
  C: { letter: 'C', side: 'West', officialName: 'Global Sports & Fitness District', shortTheme: 'Sports & Fitness', brandTarget: 55 },
  D: { letter: 'D', side: 'West', officialName: 'Beauty, Cosmetics & Skincare District', shortTheme: 'Beauty & Skincare', brandTarget: 55 },
  E: { letter: 'E', side: 'West', officialName: 'Technology & Electronics District', shortTheme: 'Technology & Electronics', brandTarget: 55 },
  F: { letter: 'F', side: 'West', officialName: 'Automotive & Mobility District', shortTheme: 'Automotive & Mobility', brandTarget: 33 },
  G: { letter: 'G', side: 'West', officialName: 'Home, Furniture & Interior Design District', shortTheme: 'Home & Interior Design', brandTarget: 45 },
  H: { letter: 'H', side: 'West', officialName: 'International Restaurants & Fine Dining District', shortTheme: 'Restaurants & Fine Dining', brandTarget: 65 },
  I: { letter: 'I', side: 'West', officialName: 'Cafés, Chocolate & Confectionery District', shortTheme: 'Cafés & Confectionery', brandTarget: 33 },
  J: { letter: 'J', side: 'West', officialName: 'Travel, Airlines & Hospitality District', shortTheme: 'Travel & Hospitality', brandTarget: 22 },
  K: { letter: 'K', side: 'West', officialName: 'Entertainment, Gaming & Media District', shortTheme: 'Entertainment & Media', brandTarget: 40 },
  L: { letter: 'L', side: 'West', officialName: 'Art, Culture & Collectibles District', shortTheme: 'Art & Collectibles', brandTarget: 33 },
  M: { letter: 'M', side: 'West', officialName: 'Kids, Toys & Family District', shortTheme: 'Kids, Toys & Family', brandTarget: 28 },

  // Eastern Wing (13 Districts: N–Z, total = 378 target spaces)
  N: { letter: 'N', side: 'East', officialName: 'Health, Wellness & Personal Care District', shortTheme: 'Health & Wellness', brandTarget: 40 },
  O: { letter: 'O', side: 'East', officialName: 'Outdoor, Adventure & Camping District', shortTheme: 'Outdoor & Adventure', brandTarget: 28 },
  P: { letter: 'P', side: 'East', officialName: 'Global Footwear & Sneakers District', shortTheme: 'Footwear & Sneakers', brandTarget: 45 },
  Q: { letter: 'Q', side: 'East', officialName: 'Handbags, Luggage & Accessories District', shortTheme: 'Handbags & Luggage', brandTarget: 40 },
  R: { letter: 'R', side: 'East', officialName: 'Eyewear & Optical District', shortTheme: 'Eyewear & Optical', brandTarget: 22 },
  S: { letter: 'S', side: 'East', officialName: 'Department Stores & Luxury Retail District', shortTheme: 'Department & Luxury', brandTarget: 17 },
  T: { letter: 'T', side: 'East', officialName: "Men's Fashion & Grooming District", shortTheme: "Men's Fashion & Grooming", brandTarget: 35 },
  U: { letter: 'U', side: 'East', officialName: "Women's Fashion & Lifestyle District", shortTheme: "Women's Fashion & Lifestyle", brandTarget: 40 },
  V: { letter: 'V', side: 'East', officialName: 'Streetwear & Denim District', shortTheme: 'Streetwear & Denim', brandTarget: 33 },
  W: { letter: 'W', side: 'East', officialName: 'Sustainable & Ethical Brands District', shortTheme: 'Sustainable & Ethical', brandTarget: 22 },
  X: { letter: 'X', side: 'East', officialName: 'Pets & Animal Lifestyle District', shortTheme: 'Pets & Animal Lifestyle', brandTarget: 11 },
  Y: { letter: 'Y', side: 'East', officialName: 'Education, Books & Stationery District', shortTheme: 'Education & Books', brandTarget: 22 },
  Z: { letter: 'Z', side: 'East', officialName: 'Global Lifestyle & Specialty Retail District', shortTheme: 'Lifestyle & Specialty', brandTarget: 23 },
};

export interface DistrictLotSlot {
  letter: string;
  unitCode: string;
  side: 'West' | 'East';
  rowIndex: number; // 0 (South, Meridian Gate) -> 12 (North, Starlight Biosphere)
  x: number;
  z: number;
  width: number;
  depth: number;
  sectorSpan: string;
  officialDistrictName: string;
  shortTheme: string;
  brandTarget: number;
}

export interface IconicTower {
  id: string;
  towerCode: string; // T-L01..T-L35 (West) | T-R01..T-R35 (East)
  side: 'West' | 'East';
  indexOnSide: number; // 1..35 south to north
  tierRow: 'inner' | 'outer';
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  floors: number;
  style: 'Helios Stepped Spire' | 'Diagrid Crystal Prism';
  observationDeck: boolean;
  linkedDistrictCode: string;
  avgRetailAllocationSqFt: number;
  primaryFocus: string;
}

export interface GateLandmark {
  id: string;
  code: string;
  name: string;
  location: string;
  position: [number, number, number];
  summary: string;
  highlights: string[];
}

/**
 * 14 East–West Commerce Transects & Sky-Bridges bounding the 13 district rows along the
 * Sovereign Commerce Promenade of Digital Commerce Square (Planet America).
 * South gateway Digital Commerce Square at Z = +104; North apex Sanctuary at Z = -104.
 */
export const COMMERCE_TRANSECTS: ConcourseTransectMarker[] = [
  { westLabel: 'Digital Commerce Square (W)', eastLabel: 'Digital Commerce Square (E)', z: 104, isMajor: true },
  { westLabel: 'West Transect 01', eastLabel: 'East Transect 01', z: 88 },
  { westLabel: 'West Transect 02', eastLabel: 'East Transect 02', z: 72 },
  { westLabel: 'West Transect 03', eastLabel: 'East Transect 03', z: 56 },
  { westLabel: 'Exchange Sky-Bridge (W)', eastLabel: 'Exchange Sky-Bridge (E)', z: 40, isMajor: true },
  { westLabel: 'West Transect 05', eastLabel: 'East Transect 05', z: 24 },
  { westLabel: 'West Transect 06', eastLabel: 'East Transect 06', z: 8 },
  { westLabel: 'Sovereign Core Bridge (W)', eastLabel: 'Sovereign Core Bridge (E)', z: -8, isMajor: true },
  { westLabel: 'West Transect 08', eastLabel: 'East Transect 08', z: -24 },
  { westLabel: 'West Transect 09', eastLabel: 'East Transect 09', z: -40 },
  { westLabel: 'Couture Promenade (W)', eastLabel: 'Couture Promenade (E)', z: -56, isMajor: true },
  { westLabel: 'West Transect 11', eastLabel: 'East Transect 11', z: -72 },
  { westLabel: 'Horizon Terrace (W)', eastLabel: 'Horizon Terrace (E)', z: -88, isMajor: true },
  { westLabel: 'North Lagoon Terrace (W)', eastLabel: 'North Lagoon Terrace (E)', z: -104, isMajor: true },
];

const WEST_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'] as const;
const EAST_LETTERS = ['N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'] as const;

const ROW_SECTOR_SPANS = [
  'Sector 01 · Main Entrance',
  'Sector 02 · Horology Row',
  'Sector 03 · Athletic Plaza',
  'Sector 04 · Innovation Bay',
  'Sector 05 · Exchange Hall',
  'Sector 06 · Mobility Wing',
  'Sector 07 · Sovereign Core',
  'Sector 08 · Culinary Quay',
  'Sector 09 · Wealth Promenade',
  'Sector 10 · Hospitality Pier',
  'Sector 11 · Exhibition Atrium',
  'Sector 12 · Cultural Gallery',
  'Sector 13 · Biosphere Gate',
];

export const DISTRICT_LOT_SLOTS: Record<string, DistrictLotSlot> = (() => {
  const slots: Record<string, DistrictLotSlot> = {};
  for (let row = 0; row < 13; row += 1) {
    const zCenter = 96 - row * 16; // +96 (South Gate) north to -96 (North Sanctuary)
    const wLetter = WEST_LETTERS[row];
    const eLetter = EAST_LETTERS[row];
    const wSpec = OFFICIAL_DISTRICT_DIRECTORY[wLetter];
    const eSpec = OFFICIAL_DISTRICT_DIRECTORY[eLetter];

    slots[`DIST-${wLetter}`] = {
      letter: wLetter,
      unitCode: `DIST-${wLetter}`,
      side: 'West',
      rowIndex: row,
      x: -24,
      z: zCenter,
      width: 27,
      depth: 12.6,
      sectorSpan: ROW_SECTOR_SPANS[row],
      officialDistrictName: wSpec.officialName,
      shortTheme: wSpec.shortTheme,
      brandTarget: wSpec.brandTarget,
    };

    slots[`DIST-${eLetter}`] = {
      letter: eLetter,
      unitCode: `DIST-${eLetter}`,
      side: 'East',
      rowIndex: row,
      x: 24,
      z: zCenter,
      width: 27,
      depth: 12.6,
      sectorSpan: ROW_SECTOR_SPANS[row],
      officialDistrictName: eSpec.officialName,
      shortTheme: eSpec.shortTheme,
      brandTarget: eSpec.brandTarget,
    };
  }
  return slots;
})();

const TOWER_FOCUSES = [
  'Private Wealth & Investment Banking',
  'Global Currency & Exchange House',
  'International Flagship & Exhibition',
  'High-Jewelry & Horology Salon',
  'Institutional Family Office & Sky Deck',
];

/**
 * Exactly 70 Symmetrical Futuristic Architectural Towers flanking the 26 Commercial Districts:
 * - West Wing: 35 towers labelled T-L01 through T-L35 (South Gate -> North Sanctuary)
 * - East Wing: 35 towers labelled T-R01 through T-R35 (South Gate -> North Sanctuary)
 *
 * Economic dimension note: Average tower inventory (~142,857 sq. ft. × 70 towers ≈ 10,000,000 sq. ft.)
 * expresses the 70-tower vertical commercial allocation lens and is NOT added on top of the 26-district sum.
 */
export const ICONIC_TOWERS: IconicTower[] = (() => {
  const towers: IconicTower[] = [];
  const totalSlots = 35;

  for (let i = 0; i < totalSlots; i += 1) {
    const idx = i + 1;
    const padNum = String(idx).padStart(2, '0');
    const t = i / (totalSlots - 1); // 0 (South) -> 1 (North)
    const z = Number((98 - t * 196).toFixed(2));
    const isOuter = i % 2 === 1;
    const xDist = isOuter ? 65 : 51;

    // Original sweeping aerodynamic skyline profile peaking over Sovereign Central Concourse & North Crown
    const centralLift = Math.exp(-Math.pow((t - 0.52) / 0.32, 2)) * 26;
    const crownLift = Math.exp(-Math.pow((t - 0.86) / 0.14, 2)) * 18;
    const rhythm = (i % 3 === 0 ? 7 : i % 3 === 1 ? 3 : 0) + (isOuter ? 6 : 0);
    const height = Number((30 + centralLift + crownLift + rhythm).toFixed(1));
    const floors = Math.round(height * 1.45);
    const style: IconicTower['style'] = i % 2 === 0 ? 'Helios Stepped Spire' : 'Diagrid Crystal Prism';
    const observationDeck = idx % 5 === 0 || height >= 56;

    const districtRow = Math.min(12, Math.floor((i / totalSlots) * 13));
    const wDistrict = `DIST-${WEST_LETTERS[districtRow]}`;
    const eDistrict = `DIST-${EAST_LETTERS[districtRow]}`;
    const focus = TOWER_FOCUSES[i % TOWER_FOCUSES.length];
    const avgRetailSqFt = i < 5 ? 142858 : 142857; // 5*142858 + 30*142857 = 5,000,000 per wing

    towers.push({
      id: `tower-west-${padNum}`,
      towerCode: `T-L${padNum}`,
      side: 'West',
      indexOnSide: idx,
      tierRow: isOuter ? 'outer' : 'inner',
      x: -xDist,
      z,
      width: isOuter ? 8.8 : 7.6,
      depth: isOuter ? 8.8 : 7.6,
      height,
      floors,
      style,
      observationDeck,
      linkedDistrictCode: wDistrict,
      avgRetailAllocationSqFt: avgRetailSqFt,
      primaryFocus: focus,
    });

    towers.push({
      id: `tower-east-${padNum}`,
      towerCode: `T-R${padNum}`,
      side: 'East',
      indexOnSide: idx,
      tierRow: isOuter ? 'outer' : 'inner',
      x: xDist,
      z,
      width: isOuter ? 8.8 : 7.6,
      depth: isOuter ? 8.8 : 7.6,
      height,
      floors,
      style,
      observationDeck,
      linkedDistrictCode: eDistrict,
      avgRetailAllocationSqFt: avgRetailSqFt,
      primaryFocus: focus,
    });
  }

  return towers;
})();

export const GATE_LANDMARKS: GateLandmark[] = [
  {
    id: 'gate-meridian-solar',
    code: 'DIGITAL COMMERCE SQUARE',
    name: 'Digital Commerce Square',
    location: 'Southern Concourse Gateway · Promenade Threshold',
    position: [0, 4, 122],
    summary:
      'Monumental parabolic brushed-gold entrance arch displaying the Digital Commerce Square park crest, framing the Sovereign Commerce Promenade, twin sapphire water channels, and twin orbital reflection fountains entering Districts A & N.',
    highlights: [
      'Digital Commerce Square Entrance Crest & Unobstructed Promenade',
      'Twin Orbital Illuminated Water Fountains',
      'Direct Threshold to Districts A (West) & N (East)',
    ],
  },
  {
    id: 'gate-starlight-biosphere',
    code: 'STARLIGHT BIOSPHERE',
    name: 'Starlight Geodesic Biosphere & Lagoon Sanctuary',
    location: 'Northern Apex Sanctuary · Horizon Terminus',
    position: [0, 2, -124],
    summary:
      'Iconic illuminated geodesic crystal conservatory overlooking a tranquil starlight lagoon and biophilic terraces at the northern crown of Digital Commerce Square behind Districts M and Z.',
    highlights: [
      'True North Geodesic Biosphere Conservatory',
      'Flagship Hospitality, Dining & Tourism Sanctuary',
      'Panoramic Horizon Vista across All 26 Districts',
    ],
  },
];

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'vip-street-level',
    label: 'VIP Esplanade (Street-Level 3D Inspection)',
    shortLabel: 'VIP Street 3D',
    description:
      'Close-up street-level orbit view right beside the articulated 3D handshaking executives, white-gloved valets, clearcoat luxury motorcade, canal footbridge, and recessed District C glass storefront.',
    position: [3.2, 2.55, 74.6],
    target: [-1.4, 1.32, 67.4],
  },
  {
    id: 'corridor-perspective',
    label: 'Hero Twilight Aerial (Gate → Skyline)',
    shortLabel: 'Hero 3D',
    description:
      'Signature sweeping twilight view through Digital Commerce Square Gate across twin cyan waterways, 26 curved Districts (A–Z), parametric sky-bridges, 70 sculpted skyscrapers, and the surrounding 2M sq. ft. Great Park.',
    position: [0, 56, 174],
    target: [0, 12, -18],
  },
  {
    id: 'great-park-ring',
    label: '2M Sq. Ft. Great Park & Conservatory Ring',
    shortLabel: 'Great Park 2M sf',
    description:
      'Wide panoramic overview revealing the continuous 2,000,000 sq. ft. Great Park emerald gardens, 5 Park Villages, sky observation balloons, twin canals, and Living Planet Conservatories surrounding the entire district.',
    position: [-142, 86, 138],
    target: [0, 8, -16],
  },
  {
    id: 'top-down-plan',
    label: 'Top-Down Orthographic Plan (A–Z)',
    shortLabel: 'Top Plan',
    description:
      'Overhead architectural masterplan showing exact symmetry across all 26 Districts (A–M West, N–Z East), 70 Flanking Towers, and the surrounding 2M sq. ft. Great Park perimeter.',
    position: [0, 275, 8],
    target: [0, 0, -4],
  },
  {
    id: 'meridian-solar-gate',
    label: 'Digital Commerce Square Gate (Arrival)',
    shortLabel: 'Park Gate',
    description: 'Low-angle arrival view framing the brushed-gold Digital Commerce Square entrance arch, twin luminous fountains, and Districts A & N.',
    position: [0, 20, 166],
    target: [0, 10, 62],
  },
  {
    id: 'starlight-biosphere-apex',
    label: 'Water Rotunda & Living Planet Conservatories',
    shortLabel: 'Conservatories',
    description: 'Northern water rotunda spire fountain, geodesic botanical conservatory domes, Starlight Lagoon, and sky-adventure balloons.',
    position: [-52, 42, -32],
    target: [0, 8, -118],
  },
  {
    id: 'promenade-cruise',
    label: 'Promenade Cruise (South → North)',
    shortLabel: 'Cruise Mode',
    description:
      'Elevated lifestyle glide above the Sovereign Commerce Promenade beneath crystalline lattice sky-bridges and cascading curved districts (WASD/Arrows supported).',
    position: [0, 13, 142],
    target: [0, 8, -50],
    flyoverMode: true,
  },
];

export interface MappedDistrictLot3D {
  unit: RetailSpaceUnit;
  slot: DistrictLotSlot;
  x: number;
  z: number;
  width: number;
  depth: number;
  subLabel?: string;
}

function resolveDistrictSlot(unit: RetailSpaceUnit): DistrictLotSlot | null {
  const cleanCode = unit.unitCode.replace(/-[ABLR]\d*$/i, '').toUpperCase();
  if (DISTRICT_LOT_SLOTS[cleanCode]) return DISTRICT_LOT_SLOTS[cleanCode];
  if (unit.districtLetter) {
    const key = `DIST-${unit.districtLetter.toUpperCase()}`;
    if (DISTRICT_LOT_SLOTS[key]) return DISTRICT_LOT_SLOTS[key];
  }
  return null;
}

/**
 * Projects all Planet America RetailSpaceUnit lots onto the 26 Digital Commerce Square Districts (A–Z).
 * If a District lot is subdivided into Suite A and Suite B, both sit side-by-side inside that District boundary.
 */
export function mapRetailSpacesTo3D(spaces: RetailSpaceUnit[]): MappedDistrictLot3D[] {
  const slotGroups = new Map<string, RetailSpaceUnit[]>();
  const unmapped: RetailSpaceUnit[] = [];

  for (const unit of spaces) {
    const slot = resolveDistrictSlot(unit);
    if (slot) {
      const list = slotGroups.get(slot.unitCode) || [];
      list.push(unit);
      slotGroups.set(slot.unitCode, list);
    } else {
      unmapped.push(unit);
    }
  }

  const mapped: MappedDistrictLot3D[] = [];

  for (const [, groupUnits] of slotGroups.entries()) {
    const count = groupUnits.length;
    groupUnits.forEach((unit, idx) => {
      const slot = resolveDistrictSlot(unit)!;
      const subWidth = count > 1 ? (slot.width - (count - 1) * 1.1) / count : slot.width;
      const xStart = slot.x - slot.width / 2 + subWidth / 2;
      const xPos = count > 1 ? xStart + idx * (subWidth + 1.1) : slot.x;

      mapped.push({
        unit,
        slot,
        x: xPos,
        z: slot.z,
        width: Number(subWidth.toFixed(2)),
        depth: slot.depth,
        subLabel: count > 1 ? `Lot ${slot.letter}-${idx + 1}` : undefined,
      });
    });
  }

  unmapped.forEach((unit, idx) => {
    const spec = OFFICIAL_DISTRICT_DIRECTORY[unit.districtLetter?.toUpperCase() || ''];
    const fallbackSlot: DistrictLotSlot = {
      letter: unit.districtLetter || String(idx + 1),
      unitCode: unit.unitCode,
      side: idx % 2 === 0 ? 'West' : 'East',
      rowIndex: 13 + Math.floor(idx / 2),
      x: idx % 2 === 0 ? -24 : 24,
      z: -120 - Math.floor(idx / 2) * 16,
      width: 27,
      depth: 12.6,
      sectorSpan: unit.blockCorridor,
      officialDistrictName: spec?.officialName || unit.title,
      shortTheme: spec?.shortTheme || unit.retailCategory,
      brandTarget: unit.brandTarget ?? spec?.brandTarget ?? 20,
    };
    mapped.push({
      unit,
      slot: fallbackSlot,
      x: fallbackSlot.x,
      z: fallbackSlot.z,
      width: fallbackSlot.width,
      depth: fallbackSlot.depth,
    });
  });

  return mapped;
}
