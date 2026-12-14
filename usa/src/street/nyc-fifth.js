import { MERCHANTS } from "./catalog.js";
import { DEMO_PROPERTIES } from "./properties.js";
// Fifth Avenue, Manhattan, E/W 49th St to Central Park South (59th St).
// A model built from the real Manhattan street grid (Commissioners' Plan dimensions) and the approximate
// position, footprint and height of well-known buildings. Not survey data: ordinary buildings are generic
// stand-ins, and every shop unit is a Digital Valley virtual unit, not real New York property.
//
// Frame: metres. x = across the avenue (west < 0 < east), y = up, z = along it (north = negative z).
// 49th Street centreline is z = 0; each block (street to street) is 80.5 m (264 ft).

export const GRID = {
  avenueWidth: 30.5,      // 100 ft building line to building line
  roadway: 16.76,         // 55 ft roadbed, the Midtown reference section (Fifth Avenue runs one way, southbound)
  sidewalk: 6.86,         // about 22.5 ft each side (16.76 + 2 × 6.86 = 30.48 m = 100 ft)
  streetWidth: 18.3,      // 60 ft cross streets
  blockPitch: 80.5,       // 264 ft, 20 blocks to the mile
  firstStreet: 49,
  lastStreet: 59,
};
export const FRONT = GRID.avenueWidth / 2;            // building line, x = ±15.25
export const KERB = GRID.roadway / 2;                 // x = ±8.38
export const streetZ = n => -(n - GRID.firstStreet) * GRID.blockPitch;
// A block's frontage between street n and n+1 (north of n).
export const blockSpan = n => ({ z0: streetZ(n) - GRID.streetWidth / 2, z1: streetZ(n + 1) + GRID.streetWidth / 2 });

// Avenue offsets east (+) / west (-) of Fifth, for the skyline (metres, approximate).
const AV = { madison: 128, park: 252, lex: 378, sixth: -282, seventh: -560, broadway57: -650 };

// Seeded random so the street is the same for every visitor.
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909), (s ^= s >>> 16) >>> 0) / 4294967296); }

// Landmarks on the avenue. side: 'E' | 'W'. block: the street number at its south edge.
// from/to: fraction of the block frontage (0 = south end, 1 = north end). depth in metres back from the building line.
// tiers: [height, inset] from the ground up (each tier is inset from the one below). style: facade material.
export const LANDMARKS = [
  { id: "aurum-plot", side: "W", block: 47, from: 0, to: 0.49, tower: "aurum", label: "580 Fifth Avenue" },
  { id: "saks", side: "E", block: 49, from: 0, to: 1, depth: 60, tiers: [[50, 0]], style: "limestone", shops: 0, name: null },
  { id: "rock-s", side: "W", block: 49, from: 0, to: 0.38, depth: 60, tiers: [[27, 0]], style: "limestone", shops: 2, label: "La Maison Française · Rockefeller Center" },
  { id: "rock-n", side: "W", block: 49, from: 0.62, to: 1, depth: 60, tiers: [[27, 0]], style: "limestone", shops: 2, label: "British Empire Building · Rockefeller Center" },
  { id: "channel", side: "W", block: 49, from: 0.38, to: 0.62, garden: true, label: "Rockefeller Center · Channel Gardens" },
  { id: "intl", side: "W", block: 50, from: 0, to: 1, depth: 40, tiers: [[27, 0]], style: "limestone", shops: 4, label: "International Building · Rockefeller Center" },
  { id: "cathedral", side: "E", block: 50, from: 0.07, to: 0.93, cathedral: true, label: "St. Patrick's Cathedral" },
  { id: "olympic", side: "E", block: 51, from: 0, to: 0.6, depth: 40, tiers: [[189, 0]], style: "darkglass", shops: 3, label: "Olympic Tower" },
  { id: "666", side: "W", block: 52, from: 0, to: 1, depth: 55, tiers: [[148, 0]], style: "metal", shops: 5, label: "666 Fifth Avenue" },
  { id: "stthomas", side: "W", block: 53, from: 0.55, to: 1, church: true, label: "St. Thomas Church" },
  { id: "univclub", side: "W", block: 54, from: 0.45, to: 1, depth: 45, tiers: [[40, 0]], style: "granite", shops: 0, label: "University Club" },
  { id: "peninsula", side: "W", block: 55, from: 0.6, to: 1, depth: 30, tiers: [[75, 0]], style: "prewar", shops: 0, label: "The Peninsula New York" },
  { id: "sawtooth", side: "E", block: 56, from: 0, to: 0.62, depth: 40, tiers: [[60, 0], [140, 4], [202, 9]], style: "darkglass", shops: 0, label: "Trump Tower" },
  { id: "corner57", side: "E", block: 56, from: 0.62, to: 1, depth: 40, tiers: [[38, 0]], style: "limestone", shops: 0 },
  { id: "crown", side: "W", block: 56, from: 0.55, to: 1, depth: 35, tiers: [[95, 0], [125, 5]], style: "prewar", crown: "gold", shops: 2, label: "The Crown Building" },
  { id: "squibb", side: "E", block: 57, from: 0, to: 1, depth: 50, tiers: [[60, 0], [130, 6]], style: "brick", shops: 5, label: "745 Fifth Avenue" },
  { id: "dept", side: "W", block: 57, from: 0, to: 1, depth: 55, tiers: [[45, 0]], style: "limestone", roof: "copper", shops: 0 },
  { id: "tower59", side: "E", block: 58, from: 0, to: 1, setback: 48, depth: 60, tiers: [[215, 0]], style: "marble", shops: 0, label: "General Motors Building" },
  { id: "cube", side: "E", block: 58, from: 0.25, to: 0.75, cube: true, label: "Glass cube pavilion" },
  { id: "plaza", side: "W", block: 58, from: 0, to: 1, plaza: true, label: "Grand Army Plaza" },
];

// Skyline: towers beyond the avenue frontage that give Midtown its real silhouette (approximate).
export const SKYLINE = [
  { id: "30rock", x: -190, z: -40, w: 52, d: 30, h: 259, style: "limestone", label: "30 Rockefeller Plaza", tiers: [[160, 0], [220, 6], [259, 12]] },
  { id: "intl-tower", x: -70, z: -120, w: 30, d: 30, h: 156, style: "limestone" },
  // 350 Fifth Avenue is now The Fifth Spire (see towers.js); its existing building appears only as reference massing.
  { id: "chrysler", x: AV.lex - 20, z: streetZ(42) - 30, w: 45, d: 45, h: 282, style: "brick", label: "Chrysler Building", tiers: [[80, 0], [240, 8], [282, 14]], spire: 37, crown: "steel" },
  { id: "vanderbilt", x: AV.madison + 70, z: streetZ(42) - 35, w: 60, d: 60, h: 427, style: "glass", tiers: [[200, 0], [330, 8], [427, 16]] },
  { id: "432park", x: AV.park + 30, z: streetZ(57) - 35, w: 28, d: 28, h: 426, style: "grid" },
  { id: "steinway", x: AV.sixth - 100, z: streetZ(57) - 25, w: 18, d: 40, h: 435, style: "terracotta", tiers: [[60, 0], [435, 0]] },
  { id: "one57", x: AV.sixth - 190, z: streetZ(57) - 30, w: 40, d: 30, h: 306, style: "glass", tint: 0x5a7fa8 },
  { id: "cpt", x: AV.broadway57, z: streetZ(57) - 30, w: 45, d: 45, h: 472, style: "glass" },
  { id: "220cps", x: AV.broadway57 + 40, z: streetZ(59) - 5, w: 30, d: 40, h: 290, style: "limestone" },
  { id: "park-row-1", x: AV.madison + 10, z: streetZ(52), w: 40, d: 40, h: 190, style: "glass" },
  { id: "park-row-2", x: AV.park, z: streetZ(51), w: 50, d: 50, h: 215, style: "darkglass" },
  { id: "park-row-3", x: AV.park, z: streetZ(54), w: 50, d: 40, h: 180, style: "glass" },
  { id: "sixth-1", x: AV.sixth + 20, z: streetZ(50) - 40, w: 60, d: 60, h: 190, style: "limestone" },
  { id: "sixth-2", x: AV.sixth + 20, z: streetZ(53) - 40, w: 60, d: 60, h: 210, style: "darkglass" },
  { id: "sixth-3", x: AV.sixth + 20, z: streetZ(48) - 40, w: 60, d: 60, h: 200, style: "glass" },
  { id: "lex-1", x: AV.lex, z: streetZ(53), w: 45, d: 45, h: 280, style: "metal" },
];

export const STYLE_NAMES = ["limestone", "prewar", "brick", "glass", "darkglass", "metal", "granite", "marble"];

// Generic frontage between landmarks: seeded widths and heights, the mix of a Midtown avenue.
export function frontage() {
  const r = rng(5491);
  const out = [];
  for (let n = GRID.firstStreet - 2; n < GRID.lastStreet + 3; n++) {
    for (const side of ["E", "W"]) {
      const { z0, z1 } = blockSpan(n);
      const len = z0 - z1; // z0 > z1
      const used = LANDMARKS.filter(l => l.side === side && l.block === n).map(l => [l.from, l.to]).sort((a, b) => a[0] - b[0]);
      if (n >= GRID.lastStreet && side === "W") continue; // Central Park
      const gaps = []; let at = 0;
      for (const [a, b] of used) { if (a > at + 0.02) gaps.push([at, a]); at = Math.max(at, b); }
      if (at < 0.98) gaps.push([at, 1]);
      for (const [a, b] of gaps) {
        let f = a;
        while (f < b - 0.01) {
          let w = (12 + r() * 16) / len;
          if (b - (f + w) < 10 / len) w = b - f;
          const h = (n >= 45 && n <= 48 && side === "W") ? 24 + r() * 40 : n < 47 || n > 59 ? 30 + r() * 120 : 28 + Math.pow(r(), 1.6) * 150; // kept low beside the 2050 towers
          const style = ["limestone", "prewar", "brick", "glass", "darkglass", "metal", "limestone", "prewar"][Math.floor(r() * 8)];
          const tiers = h > 90 && r() < 0.6 ? [[h * 0.45, 0], [h, 3 + r() * 4]] : [[h, 0]];
          out.push({ id: `g-${n}-${side}-${out.length}`, side, block: n, from: f, to: Math.min(b, f + w), depth: 25 + r() * 25, tiers, style, shops: Math.max(1, Math.round((w * len) / 11)) });
          f += w;
        }
      }
    }
  }
  return out;
}

// Footprint of an avenue building in world coordinates.
export function footprint(b) {
  const { z0, z1 } = blockSpan(b.block);
  const len = z0 - z1;
  const zs = z0 - b.from * len, zn = z0 - b.to * len;
  const sx = b.side === "E" ? 1 : -1;
  const inner = FRONT + (b.setback || 0);
  return { x0: Math.min(sx * inner, sx * (inner + (b.depth || 40))), x1: Math.max(sx * inner, sx * (inner + (b.depth || 40))), z0: zn, z1: zs, face: sx * inner, sx };
}

const SIDE = { E: "east side", W: "west side" };
const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");

// Virtual shop units on the ground floor of every avenue building with shops.
// Status and rent are SAMPLE values until GIP leasing connects real listings.
export function shopUnits(buildings) {
  const r = rng(77);
  const units = [];
  for (const b of buildings) {
    if (!b.shops || b.block < GRID.firstStreet || b.block >= GRID.lastStreet) continue;
    const fp = footprint(b);
    const len = fp.z1 - fp.z0;
    const n = b.shops, w = len / n;
    for (let i = 0; i < n; i++) {
      const zs = fp.z1 - i * w, zn = zs - w;
      const frontageM = Math.round(w * 10) / 10;
      const depthM = Math.round(12 + r() * 14);
      const floors = r() < 0.35 ? 2 : 1;
      const area = Math.round(frontageM * depthM * floors);
      const num = units.filter(u => u.block === b.block && u.side === b.side).length + 1;
      units.push({
        id: `5A-${b.side}${b.block}-${String(num).padStart(2, "0")}`,
        side: b.side, block: b.block, building: b.id,
        x: fp.face, sx: fp.sx, z0: zn, z1: zs, zc: (zs + zn) / 2, width: w,
        where: `Fifth Avenue, ${SIDE[b.side]}, between ${b.side}. ${ord(b.block)} and ${ord(b.block + 1)} St`,
        frontageM, depthM, floors, areaM2: area, areaSqFt: Math.round(area * 10.7639),
      });
    }
  }
  return units;
}

export function buildStreet() {
  const buildings = [...LANDMARKS.filter(l => l.tiers), ...frontage()];
  const units = shopUnits(buildings);
  // Three demonstration property listings on chosen frontages (the widest unit on that block and side).
  for (const d of DEMO_PROPERTIES) {
    const u = units.filter(x => x.block === d.place.block && x.side === d.place.side).sort((a, b) => b.width - a.width)[0];
    if (!u) continue;
    u.kind = "property"; u.property = { ...d, demo: true, unitRef: u.id, frontageM: u.frontageM, depthM: u.depthM, floors: u.floors, areaM2: u.areaM2, address: u.where };
  }
  // Fictional merchants in some of the other shopfronts; the rest are plain storefronts with no claims attached.
  let k = 0;
  units.filter(u => !u.kind).forEach((u, i) => { if (i % 3 === 1 && k < MERCHANTS.length) { u.kind = "shop"; u.merchant = MERCHANTS[k++]; } else u.kind = "storefront"; });
  return { buildings, landmarks: LANDMARKS.filter(l => !l.tiers), skyline: SKYLINE, units };
}

export const formatDVC = v => `${v.toLocaleString("en-US")} DVC`;
