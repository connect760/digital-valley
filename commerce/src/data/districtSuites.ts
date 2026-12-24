import type { RetailSpaceUnit } from '../types';

export type DistrictSuiteKind = 'Showroom' | 'Office' | 'Lounge';

export interface DistrictSuiteItem {
  id: string;
  officeNumber: string; // e.g., A-101
  districtLetter: string;
  name: string;
  kind: DistrictSuiteKind;
  floorLabel: string;
  wingNote: string;
  sqFt: number;
  ceilingFt: number;
  monthlyAskUsd: number;
  status: 'Available' | 'Hold Placed' | 'Private Viewing';
  sceneId: 'grand' | 'motorcade' | 'salon' | 'lounge' | 'promenade' | 'arrival' | 'waterfalls' | 'aerial';
  conciergeDesk: string;
  description: string;
}

const SUITE_TEMPLATES: {
  suffix: string;
  kind: DistrictSuiteKind;
  namePrefix: string;
  floorLabel: string;
  wingNote: string;
  sqFtFactor: number;
  ceilingFt: number;
  sceneId: DistrictSuiteItem['sceneId'];
  conciergeDesk: string;
  description: string;
  status: DistrictSuiteItem['status'];
}[] = [
  {
    suffix: '101',
    kind: 'Showroom',
    namePrefix: 'Grand Couture Flagship Atrium',
    floorLabel: 'Level 01 · Promenade Frontage',
    wingNote: 'West Waterfront Corner',
    sqFtFactor: 0.24,
    ceilingFt: 32,
    sceneId: 'salon',
    conciergeDesk: 'Atrium Arrival Desk · Brass Valet Gate',
    description:
      'Double-height glass flagship with turquoise reflecting channel, sculpted champagne-brass arches, and private salon mezzanine.',
    status: 'Available',
  },
  {
    suffix: '102',
    kind: 'Showroom',
    namePrefix: 'Haute Horology & Jewelry Salon',
    floorLabel: 'Level 01 · Arrival Esplanade',
    wingNote: 'Direct Motorcade Entry',
    sqFtFactor: 0.14,
    ceilingFt: 24,
    sceneId: 'motorcade',
    conciergeDesk: 'VIP Motorcade Concierge · Bollard Bay 2',
    description:
      'Armored display vitrines overlooking the bespoke valet esplanade, cascading waterfalls, and golden-hour arrival lane.',
    status: 'Private Viewing',
  },
  {
    suffix: '103',
    kind: 'Showroom',
    namePrefix: 'Runway Promenade Boutique',
    floorLabel: 'Level 01 · Park Canal Walk',
    wingNote: 'Glass Footbridge Axis',
    sqFtFactor: 0.12,
    ceilingFt: 22,
    sceneId: 'promenade',
    conciergeDesk: 'Canal Terrace Host Stand',
    description:
      'Sunlit travertine terrace frontage leading straight across glass footbridges toward Aurelia Sanctuary Park.',
    status: 'Available',
  },
  {
    suffix: '201',
    kind: 'Office',
    namePrefix: 'Executive Family Office Mandate Suite',
    floorLabel: 'Level 02 · Sovereign Mezzanine',
    wingNote: 'Private Keycard Lift',
    sqFtFactor: 0.11,
    ceilingFt: 16,
    sceneId: 'lounge',
    conciergeDesk: 'Mezzanine Governance Reception',
    description:
      'Confidential suite engineered for L0–L4 selective disclosure deal rooms, institutional advisory, and human-approved contracts.',
    status: 'Available',
  },
  {
    suffix: '202',
    kind: 'Office',
    namePrefix: 'Global Trade & Virtual Office Desk',
    floorLabel: 'Level 02 · Compliance Gallery',
    wingNote: 'Overlooking Central Spine',
    sqFtFactor: 0.08,
    ceilingFt: 14,
    sceneId: 'grand',
    conciergeDesk: 'Entity & Mail Compliance Desk',
    description:
      'Registered sovereign suite with mail desk, entity dossier verification, and immediate dual-ledger onboarding.',
    status: 'Available',
  },
  {
    suffix: '203',
    kind: 'Office',
    namePrefix: 'Private Banking & Advisory Chambers',
    floorLabel: 'Level 02 · Cascade Overlook',
    wingNote: 'Waterfall Acoustic Glass',
    sqFtFactor: 0.1,
    ceilingFt: 15,
    sceneId: 'waterfalls',
    conciergeDesk: 'East/West Private Banking Desk',
    description:
      'Acoustic triple-glazed chambers suspended beside sky-bridge waterfall curtains with dedicated client arrival lounge.',
    status: 'Hold Placed',
  },
  {
    suffix: '301',
    kind: 'Lounge',
    namePrefix: 'Sky Observation & Collector Lounge',
    floorLabel: 'Level 03 · Horizon Terrace',
    wingNote: 'Panoramic Park Domes View',
    sqFtFactor: 0.13,
    ceilingFt: 20,
    sceneId: 'lounge',
    conciergeDesk: 'Sky Terrace Champagne Host',
    description:
      'Curved panoramic hospitality lounge framing twilight waterfalls, botanical conservatories, and illuminated district towers.',
    status: 'Available',
  },
  {
    suffix: '302',
    kind: 'Lounge',
    namePrefix: 'Private Arrival & Press Salon',
    floorLabel: 'Level 03 · Tower Crown Gallery',
    wingNote: 'Rooftop Helipad / Carpet Pad',
    sqFtFactor: 0.08,
    ceilingFt: 18,
    sceneId: 'aerial',
    conciergeDesk: 'Sky-Bridge Transit Concierge',
    description:
      'Elevated hospitality pavilion accessible directly by Magic Carpet glide or private elevator for press previews and tastings.',
    status: 'Private Viewing',
  },
];

export function buildSuitesForDistrict(
  districtLetter: string,
  unit: RetailSpaceUnit,
): DistrictSuiteItem[] {
  const letter = districtLetter.toUpperCase();
  const baseAnnualRate = unit.askingRatePerSqFtYr || 96;
  const totalUnitSqFt = Math.max(40000, unit.sqFt || 180000);

  return SUITE_TEMPLATES.map((tpl) => {
    const sqFt = Math.max(1800, Math.round((totalUnitSqFt * tpl.sqFtFactor) / 100) * 100);
    const monthlyAskUsd = Math.round((sqFt * baseAnnualRate) / 12);
    return {
      id: `${letter}-${tpl.suffix}`,
      officeNumber: `${letter}-${tpl.suffix}`,
      districtLetter: letter,
      name: tpl.namePrefix,
      kind: tpl.kind,
      floorLabel: tpl.floorLabel,
      wingNote: tpl.wingNote,
      sqFt,
      ceilingFt: tpl.ceilingFt,
      monthlyAskUsd,
      status: tpl.status,
      sceneId: tpl.sceneId,
      conciergeDesk: tpl.conciergeDesk,
      description: tpl.description,
    };
  });
}

export function parseOfficeCodeToDistrict(raw: string): {
  districtLetter: string | null;
  officeNumber: string | null;
} {
  const cleaned = raw.trim().toUpperCase();
  const match = cleaned.match(/^([A-Z])[- ]?(\d{3})$/);
  if (match) {
    return { districtLetter: match[1], officeNumber: `${match[1]}-${match[2]}` };
  }
  if (/^[A-Z]$/.test(cleaned)) {
    return { districtLetter: cleaned, officeNumber: null };
  }
  return { districtLetter: null, officeNumber: null };
}
