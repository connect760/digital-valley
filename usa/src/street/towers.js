// Fifth Avenue 2050: two flagship demonstration properties in their real Diamond District positions.
//  • Property A — 580 Fifth Avenue (corner of Fifth Avenue and West 47th Street, north-west corner).
//  • Property B — 50 West 47th Street (south side of West 47th Street, a through-block lot to West 46th Street).
// Each has an "Existing New York" reference massing and a "Digital Valley 2050" design on the same estimated plot.
// All dimensions are ESTIMATES from public references (no architectural drawings were available); the 2050 designs are
// virtual concepts, not physical redevelopment proposals. Names are working identities subject to trademark clearance.
import * as THREE from "../../vendor/three/three.module.min.js";
import { streetZ, GRID, FRONT } from "./nyc-fifth.js";
import { gemGeometry } from "./ring.js";

const S47 = streetZ(47), HALF = GRID.streetWidth / 2;
export const TOWERS = [
  {
    id: "aurum", name: "Vaelorin Tower", tagline: "The global diamond exchange", address: "580 Fifth Avenue, New York, NY", addressAlt: "1–11 West 47th Street",
    reference: "Existing Diamond District office tower on the north-west corner of Fifth Avenue and West 47th Street (built 1920s, setback form).",
    floors: 34, floorsPublished: "33–34 reported in public sources", rsf: "About 400,000 rentable sq ft (as briefed; unverified)", floorHeight: 3.9,
    plot: { x0: -FRONT - 61, x1: -FRONT, z0: S47 - HALF - 30.5, z1: S47 - HALF }, // 100 ft on Fifth × 200 ft on 47th (estimate)
    tiers: [[17, 0], [26, 5], [34, 9]], // [up to floor, inset m] for the reference massing (estimate)
    entrance: { x: -FRONT - 30, z: S47 - HALF, face: "47th", dir: 1 }, fifth: { x: -FRONT, z: S47 - HALF - 15 },
    colour: 0xd9b46a,
  },
  {
    id: "lumora", name: "Thessalune Spire", tagline: "The international gem and jewellery house", address: "50 West 47th Street, New York, NY", addressAlt: "through-block to 55 West 46th Street",
    reference: "Existing 2010s glass office tower in the middle of the West 47th Street Diamond District block.",
    floors: 36, floorsPublished: "32–34 reported in public sources", rsf: "About 488,000 sq ft commercial area reported; per-floor plates estimated", floorHeight: 4.1,
    plot: { x0: -112, x1: -74, z0: S47 + HALF, z1: streetZ(46) - HALF }, // about 125 ft frontage (estimate) × full block depth (200 ft)
    tiers: [[7, 0], [36, 9]],
    entrance: { x: -93, z: S47 + HALF, face: "47th", dir: -1 }, fifth: null,
    colour: 0x7c6cf0,
  },
  {
    id: "spire", name: "The Fifth Spire", tagline: "1,000 offices · learn, meet and trade with the world from New York", address: "350 Fifth Avenue, New York, NY", addressAlt: "Fifth Avenue between West 33rd and West 34th Streets",
    reference: "Existing 1930s setback skyscraper (102 floors) on the west side of Fifth Avenue between 33rd and 34th Streets; shown only as reference massing in the Existing New York view.",
    floors: 102, floorsPublished: "102 floors reported for the existing building", rsf: "1,000 offices of 600 sq ft, 10 double-height showrooms, 16 mega-office suites and a crown of owners' amenities (design figures)", floorHeight: 3.75,
    plot: { x0: -FRONT - 129, x1: -FRONT, z0: streetZ(34) + HALF, z1: streetZ(33) - HALF }, // about 424 ft deep × 200 ft on Fifth Avenue (estimate)
    tiersM: [[25, 0], [80, 6], [320, 18], [381, 24]], // reference massing in metres (estimate)
    entrance: { x: -62, z: streetZ(34) + HALF, face: "34th", dir: -1 }, fifth: { x: -FRONT, z: (streetZ(34) + streetZ(33)) / 2 },
    colour: 0x5fd4ff,
  },
];
export function programmeOf(t) {
  const sum = { offices: 0, officeCount: 0, showrooms: 0, showroomCount: 0, mega: 0, megaCount: 0, sky: 0, gross: 0 };
  for (let f = 1; f <= t.floors; f++) { const d = directory(t)[f - 1], pl = plateOf(t, f); sum.gross += pl.m2 * 10.7639; const { units } = unitsOf(t, f);
    for (const u of units) { const sq = u.sqft || Math.round(u.m2 * 10.7639);
      if (/^Office/.test(u.name || "")) sum.offices += sq, sum.officeCount++;
      else if (d.kind === "showroom" && !/upper/.test(u.name)) sum.showrooms += sq, sum.showroomCount++;
      else if (d.kind === "mega" || d.kind === "mega2") sum.mega += sq, sum.megaCount++;
      else if (f >= 81 && f <= 86) sum.sky += sq; } }
  for (const k in sum) sum[k] = Math.round(sum[k]); return sum;
}
export const OFFICE_SQFT = 600, OFFICE_M2 = OFFICE_SQFT / 10.7639; // 55.74 m²
export const footprintOf = t => ({ w: t.plot.x1 - t.plot.x0, d: t.plot.z1 - t.plot.z0, m2: Math.round((t.plot.x1 - t.plot.x0) * (t.plot.z1 - t.plot.z0)) });
export const sqftOf = m2 => Math.round(m2 * 10.7639);

// ---------- floor directories ----------
const A_PROGRAM = [[1, "Lobby, reception and flagship retail"], [2, "Diamond boutiques · Kestravel Diamond House (demonstration)"], [3, "Diamond boutiques · Orlenne Rare Stones (demonstration)"], [4, "Diamond boutiques"], [5, "Certified diamond showrooms"], [8, "Certified diamond showrooms"], [9, "Loose diamond trading floor"], [12, "Loose diamond trading floor"], [13, "High-value diamond exhibition"], [15, "High-value diamond exhibition"], [16, "Private buying rooms"], [19, "Private buying rooms"], [20, "International diamond exchange"], [24, "International diamond exchange"], [25, "Diamond investment services"], [27, "Diamond investment services"], [28, "Secure vault facilities"], [29, "Secure vault facilities"], [30, "Luxury executive suites"], [33, "Luxury executive suites"], [34, "Industry conference centre and sky terrace"]];
const B_PROGRAM = [[1, "Lobby, spectrum atrium and jewellery exhibition"], [2, "Fine jewellery boutiques · Atelier Sivaraine (demonstration)"], [3, "Fine jewellery boutiques"], [4, "High jewellery · Prismaveld Gemstones (demonstration)"], [5, "High jewellery collections"], [6, "Gold and platinum jewellery"], [8, "Gold and platinum jewellery"], [9, "Coloured gemstone galleries"], [11, "Coloured gemstone galleries"], [12, "Emerald and ruby specialists"], [14, "Emerald and ruby specialists"], [15, "Sapphire collections"], [17, "Sapphire collections"], [18, "Custom jewellery studios"], [21, "Custom jewellery studios"], [22, "Jewellery design houses"], [25, "Jewellery design houses"], [26, "Luxury watch and jewellery galleries"], [28, "Luxury watch and jewellery galleries"], [29, "Private-client experiences"], [31, "Private-client experiences"], [32, "Gemstone trading"], [34, "Gemstone trading"], [35, "Industry exhibitions"], [36, "Sky gallery and rooftop crown"]];
const KIND = s => /lobby|atrium/i.test(s) ? "lobby" : /trading|exchange/i.test(s) ? "trading" : /vault/i.test(s) ? "vault" : /exhibition|gallery and rooftop|sky gallery/i.test(s) ? "exhibition" : /conference/i.test(s) ? "conference" : /executive|investment|private-client|private buying/i.test(s) ? "suites" : /studio|design/i.test(s) ? "studio" : "retail";
// The Fifth Spire: [first floor, use, kind]. Floors 9–48 hold exactly 25 offices of 600 sq ft each = 1,000 offices.
// The Fifth Spire programme: [first floor, use, kind, elevator zone]. Floors 10–49 hold exactly 25 offices of 600 sq ft each = 1,000 offices.
const S_PROGRAM = [[1, "Grand lobby · world clocks, concierge and the owners' arrival lobby", "lobby", "Ground"],
  [2, "Landmark showrooms · 5 double-height flagships (lower level)", "showroom", "Podium"], [3, "Landmark showrooms · upper level of the double-height space", "showroom", "Podium"],
  [4, "Landmark showrooms · 5 double-height flagships (lower level)", "showroom", "Podium"], [5, "Landmark showrooms · upper level of the double-height space", "showroom", "Podium"],
  [6, "Global Business Exchange · networking hall, deal rooms, pitch stage", "exchange", "Podium"], [7, "Fifth Spire Academy · auditorium, classrooms, language lab", "academy", "Podium"],
  [8, "Food hall, wellness and business services", "services", "Podium"],
  [9, "Sky Lobby 1 · express arrival, concierge and espresso bar · transfer to offices", "skylobby", "Sky Lobby 1"],
  [10, "Offices · 25 private offices of 600 sq ft", "office", "Offices low (10–29)"], [30, "Offices · 25 private offices of 600 sq ft", "office", "Offices high (30–49)"],
  [50, "Sky Lobby 2 and sky garden · transfer to mega offices and the crown", "garden", "Sky Lobby 2"],
  [51, "Mega office · full-floor headquarters suite", "mega", "Mega offices (51–64)"], [61, "Mega offices · two half-floor suites", "mega2", "Mega offices (51–64)"],
  [65, "Media suite · broadcast, podcast and VR studios", "media", "Upper (65–80)"], [67, "Innovation labs · prototyping and demo rooms", "labs", "Upper (65–80)"],
  [70, "Meeting centre · bookable boardrooms", "meeting", "Upper (65–80)"], [72, "Business hotel · short stays for visiting founders", "hotel", "Upper (65–80)"],
  [81, "Owners' club · private dining and boardroom salons", "club", "Crown (81–86)"], [84, "Executive event level · salons for hosting clients", "meeting", "Crown (81–86)"],
  [86, "Sky lounge and observation deck · members", "observation", "Crown (81–86)"], [87, "Spire · lantern, lighting and broadcast systems", "spire", "Service"]];
export const SPIRE_BANKS = [["Shuttle A", "Express · Ground → Sky Lobby 1 (9) → Sky Lobby 2 (50)"], ["Local 1", "Sky Lobby 1 → offices 10–29"], ["Local 2", "Sky Lobby 1 → offices 30–49"], ["Local 3", "Sky Lobby 2 → mega offices 51–64 and floors 65–80"], ["Crown", "Sky Lobby 2 → owners' club, salons and sky lounge 81–86"], ["Owners' express", "Private arrival lobby → mega offices and the crown, direct"], ["Podium", "Ground → showrooms and amenities 2–8"]];
export const STORES = { 2: { aurum: "idh", lumora: "hja" }, 3: { aurum: "rdg" }, 4: { lumora: "ggg" } };
export function directory(t) {
  if (t.id === "spire") { const out = []; for (let f = 1; f <= t.floors; f++) { let e = S_PROGRAM[0]; for (const x of S_PROGRAM) if (f >= x[0]) e = x; out.push({ floor: f, use: e[1], kind: e[2], zone: e[3], store: null }); } return out; }
  const prog = t.id === "aurum" ? A_PROGRAM : B_PROGRAM, out = [];
  for (let f = 1; f <= t.floors; f++) { let use = prog[0][1]; for (const [from, u] of prog) if (f >= from) use = u; out.push({ floor: f, use, kind: KIND(use), store: STORES[f]?.[t.id] || null }); }
  return out;
}
// Floor plate for a floor in the 2050 design: the plot, inset for the tower floors (estimate).
export function plateOf(t, f) {
  if (t.id === "spire") { // podium on the whole plot, then the office shaft, then a tapering upper tower and spire (design estimates)
    const p = t.plot, W = p.x1 - p.x0, D = p.z1 - p.z0; let w, d;
    if (f <= 8) w = W - 2, d = D - 2; else if (f <= 49) w = 60, d = 46.2; else if (f <= 86) { const k = (f - 50) / 36; w = 56 - k * 20; d = 44 - k * 14; } else { const k = (f - 87) / 15; w = 20 - k * 10; d = 20 - k * 10; }
    return { w: +w.toFixed(1), d: +d.toFixed(1), m2: Math.round(w * d) };
  }
  const p = t.plot, inset = t.id === "aurum" ? (f <= 6 ? 0 : 2 + (f / t.floors) * 6) : (f <= 7 ? 0 : 7);
  const w = p.x1 - p.x0 - inset * 2, d = p.z1 - p.z0 - inset * 2 - (t.id === "lumora" && f > 7 ? 14 : 0);
  return { w: +w.toFixed(1), d: +d.toFixed(1), m2: Math.round(w * d) };
}
// Commercial units around a central core (estimate): returns rectangles in plate-local metres.
const ROOMS = { exchange: ["Networking hall", "Deal room 1", "Deal room 2", "Investor lounge", "Pitch stage", "Trade desks"], academy: ["Auditorium", "Classroom A", "Classroom B", "Language lab", "Masterclass studio", "Library"],
  food: ["Food hall", "Café", "Juice bar", "Private dining"], wellness: ["Gym", "Spa", "Yoga studio", "Quiet rooms", "Prayer rooms", "Clinic"], services: ["Food hall", "Wellness & gym", "Company set-up desk", "Trade, visa & legal desk", "Banking desk", "Mail & print"], skylobby: ["Concierge", "Espresso bar", "Visitor passes", "Lounge"],
  garden: ["Garden terrace", "Café"], meeting: ["Boardroom A", "Boardroom B", "Meeting room 1", "Meeting room 2", "Meeting room 3", "Meeting room 4"], media: ["Broadcast studio", "Podcast room 1", "Podcast room 2", "VR studio"],
  labs: ["Prototype lab", "Demo room", "Hardware lab", "Data lab"], cowork: ["Hot desks", "Phone booths", "Team tables", "Lounge"], hotel: ["Suite", "Suite", "Suite", "Suite", "Suite", "Suite"], club: ["Owners' dining", "Boardroom salon", "Lounge", "Library"],
  observation: ["Observation deck", "Sky lounge"], spire: ["Technical plant", "Lantern"] };
function spireUnits(t, f) {
  const { w, d } = plateOf(t, f), dir = directory(t)[f - 1], units = [], core = { w: Math.min(20, w * .34), d: Math.min(14, d * .3) };
  if (dir.kind === "lobby") return { units, core };
  const mk = (id, x0, x1, z0, z1, name, status) => { const u = { id, name, x0: +x0.toFixed(2), x1: +x1.toFixed(2), z0: +z0.toFixed(2), z1: +z1.toFixed(2), side: x0 + x1 < 0 ? -1 : 1 }; u.wm = +(x1 - x0).toFixed(2); u.dm = +(z1 - z0).toFixed(2); u.m2 = +(u.wm * u.dm).toFixed(1); u.sqft = Math.round(u.m2 * 10.7639); u.status = status; units.push(u); return u; };
  if (dir.kind === "office") {
    // 60 m × 46.2 m plate: 7 offices on the north and south façades, 3 on each outer east/west wall, 3 facing the core on each side; one bay is the floor lounge.
    const OD = 7, OW = OFFICE_M2 / OD, ring = 2.4, slots = [];
    for (const sz of [-1, 1]) for (let i = 0; i < 7; i++) { const x0 = -w / 2 + .1 + i * (w - .2) / 7; slots.push([x0, x0 + OW, sz < 0 ? -d / 2 + .1 : d / 2 - .1 - OD, sz < 0 ? -d / 2 + .1 + OD : d / 2 - .1]); }
    const zIn0 = -d / 2 + .1 + OD + ring, zIn1 = d / 2 - .1 - OD - ring, seg = (zIn1 - zIn0) / 3;
    for (const sx of [-1, 1]) for (const outer of [true, false]) for (let i = 0; i < 3; i++) {
      const z0 = zIn0 + i * seg + (seg - OW) / 2, x0 = outer ? (sx < 0 ? -w / 2 + .1 : w / 2 - .1 - OD) : (sx < 0 ? -core.w / 2 - ring - OD : core.w / 2 + ring);
      slots.push([x0, x0 + OD, z0, z0 + OW]);
    }
    let n = 0; slots.forEach((s, i) => { if (i === 3) { mk(`FS-${f}-L`, ...s, "Floor lounge and pantry", "Shared amenity"); return; } n++; mk(`FS-${String(f).padStart(2, "0")}${String(n).padStart(2, "0")}`, ...s, `Office ${n}`, "Available · demonstration"); });
    return { units, core };
  }
  const usable = (x0, x1, z0, z1) => { const ox = Math.max(0, Math.min(x1, core.w / 2 + 1.5) - Math.max(x0, -core.w / 2 - 1.5)), oz = Math.max(0, Math.min(z1, core.d / 2 + 1.5) - Math.max(z0, -core.d / 2 - 1.5)); return ((x1 - x0) * (z1 - z0) - ox * oz) * .9; };
  if (dir.kind === "showroom") { // 5 double-height flagships per level: 3 on 34th Street, 2 on the 33rd Street side
    const lvl = f <= 3 ? "A" : "B", upper = f === 3 || f === 5, nd = 20, sd = 18;
    for (let i = 0; i < 3; i++) { const x0 = -w / 2 + .3 + i * (w - .6) / 3, u = mk(`FS-SR-${lvl}${i + 1}`, x0, x0 + (w - .6) / 3 - .4, -d / 2 + .3, -d / 2 + .3 + nd, `Showroom ${lvl}${i + 1}${upper ? " · upper level" : ""}`, "Available flagship · demonstration"); }
    for (let i = 0; i < 2; i++) { const x0 = -w / 2 + .3 + i * (w - .6) / 2, u = mk(`FS-SR-${lvl}${i + 4}`, x0, x0 + (w - .6) / 2 - .4, d / 2 - .3 - sd, d / 2 - .3, `Showroom ${lvl}${i + 4}${upper ? " · upper level" : ""}`, "Available flagship · demonstration"); }
    for (const u of units) { u.m2 = +(u.wm * u.dm * .97).toFixed(1); u.sqft = Math.round(u.m2 * 10.7639); }
    return { units, core };
  }
  if (dir.kind === "mega" || dir.kind === "mega2") { // a full-floor headquarters, or two half-floor suites around the core
    if (dir.kind === "mega") { const u = mk(`FS-${f}-HQ`, -w / 2 + .3, w / 2 - .3, -d / 2 + .3, d / 2 - .3, `Mega office · full floor ${f}`, "Available · demonstration"); u.m2 = +usable(u.x0, u.x1, u.z0, u.z1).toFixed(0); u.sqft = Math.round(u.m2 * 10.7639); u.whole = true; }
    else for (const sx of [-1, 1]) { const u = mk(`FS-${f}-${sx < 0 ? "W" : "E"}`, sx < 0 ? -w / 2 + .3 : .3, sx < 0 ? -.3 : w / 2 - .3, -d / 2 + .3, d / 2 - .3, `Mega office · ${sx < 0 ? "west" : "east"} half of floor ${f}`, "Available · demonstration"); u.m2 = +usable(u.x0, u.x1, u.z0, u.z1).toFixed(0); u.sqft = Math.round(u.m2 * 10.7639); u.whole = true; }
    return { units, core };
  }
  const names = ROOMS[dir.kind] || ["Space"], per = Math.ceil(names.length / 2), len = d - 4.8, uw = (w - core.w) / 2 - 2.4;
  names.forEach((nm, i) => { const side = i < per ? -1 : 1, j = i % per, z0 = -d / 2 + 2.4 + j * len / per + .1, z1 = z0 + len / per - .2; mk(`FS-${String(f).padStart(2, "0")}${String.fromCharCode(65 + i)}`, side < 0 ? -w / 2 + .3 : core.w / 2 + 2.4, side < 0 ? -core.w / 2 - 2.4 : w / 2 - .3, z0, z1, nm, "Building amenity"); });
  return { units, core, uw };
}
export function unitsOf(t, f) {
  if (t.id === "spire") return spireUnits(t, f);
  const { w, d } = plateOf(t, f), dir = directory(t)[f - 1], units = [], core = { w: Math.min(12, w * .32), d: Math.min(14, d * .36) };
  if (dir.kind === "lobby") return { units, core };
  const ring = 2.4, n = dir.kind === "trading" || dir.kind === "conference" || dir.kind === "vault" ? 2 : dir.kind === "suites" ? 6 : 8;
  // units along the two long sides, beyond the corridor ring around the core
  const per = n / 2, len = d - 2 * ring, uw = (w - core.w) / 2 - ring;
  for (const side of [-1, 1]) for (let i = 0; i < per; i++) { const z0 = -d / 2 + ring / 2 + i * len / per + .1, z1 = z0 + len / per - .2; units.push({ id: `${t.id === "aurum" ? "VT" : "TS"}-${String(f).padStart(2, "0")}${String.fromCharCode(65 + units.length)}`, x0: side < 0 ? -w / 2 + .3 : core.w / 2 + ring, x1: side < 0 ? -core.w / 2 - ring : w / 2 - .3, z0, z1, side }); }
  for (const u of units) { u.wm = +(u.x1 - u.x0).toFixed(1); u.dm = +(u.z1 - u.z0).toFixed(1); u.m2 = Math.round(u.wm * u.dm); u.status = dir.store && u === units[0] ? "Demonstration showroom" : "Available for demonstration fit-out"; }
  return { units, core, uw };
}

// ---------- materials ----------
function canvasTex(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function signTex(lines, gold) { return canvasTex(1024, 256, (g, w, h) => { g.fillStyle = "#07080c"; g.fillRect(0, 0, w, h); g.strokeStyle = gold; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = gold; g.textAlign = "center"; g.font = "600 92px Georgia, serif"; g.fillText(lines[0], w / 2, 118); g.font = "500 34px system-ui, sans-serif"; g.fillStyle = "#f4efe4"; g.fillText(lines[1], w / 2, 178); g.font = "500 24px system-ui, sans-serif"; g.fillStyle = "#b9b3a6"; g.fillText(lines[2], w / 2, 222); }); }
function floorBands(rgb) { const t = canvasTex(64, 256, (g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { g.fillStyle = rgb; g.fillRect(0, y + 28, w, 2); g.fillStyle = "rgba(255,230,180,.22)"; g.fillRect(0, y + 4, w, 22); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function marketTex() { const c = document.createElement("canvas"); c.width = 1024; c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; const g = c.getContext("2d"); g.fillStyle = "#05060a"; g.fillRect(0, 0, 1024, 128); g.font = "600 44px system-ui"; g.fillStyle = "#ffd36b"; g.fillText("DIGITAL VALLEY · FIFTH AVENUE 2050 · DIAMONDS · GEMSTONES · FINE JEWELLERY · DEMONSTRATION DISPLAY ·", 10, 80); t.needsUpdate = true; return t; }

// ---------- builders ----------
const box = (w, h, d, m, x, y, z, g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
// A faceted, slowly twisting prism between two plans (chamfered rectangles), as one flat-shaded mesh.
function twistedPrism(w0, d0, w1, d1, h, twist, levels, chamfer = .22) {
  const ringAt = (k) => { const t = k / levels, w = w0 + (w1 - w0) * t, d = d0 + (d1 - d0) * t, a = twist * t, c = Math.min(w, d) * chamfer, pts = [[w / 2 - c, -d / 2], [w / 2, -d / 2 + c], [w / 2, d / 2 - c], [w / 2 - c, d / 2], [-w / 2 + c, d / 2], [-w / 2, d / 2 - c], [-w / 2, -d / 2 + c], [-w / 2 + c, -d / 2]]; return pts.map(([x, z]) => new THREE.Vector3(x * Math.cos(a) - z * Math.sin(a), t * h, x * Math.sin(a) + z * Math.cos(a))); };
  const P = [], U = [], rings = Array.from({ length: levels + 1 }, (_, k) => ringAt(k));
  for (let k = 0; k < levels; k++) for (let i = 0; i < 8; i++) { const a = rings[k][i], b = rings[k][(i + 1) % 8], c = rings[k + 1][(i + 1) % 8], d = rings[k + 1][i]; const v0 = k / levels, v1 = (k + 1) / levels; for (const [p, u, v] of [[a, 0, v0], [b, 1, v0], [c, 1, v1], [a, 0, v0], [c, 1, v1], [d, 0, v1]]) { P.push(p.x, p.y, p.z); U.push(u, v * levels); } }
  const top = rings[levels]; for (let i = 1; i < 7; i++) for (const p of [top[0], top[i], top[i + 1]]) { P.push(p.x, p.y, p.z); U.push(0, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); g.userData.rings = rings; return g;
}

// ---------- The Fifth Spire (350 Fifth Avenue) ----------
function buildSpire(t, existing, future, { facade, roof, platinum }) {
  const p = t.plot, cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2, W = p.x1 - p.x0, D = p.z1 - p.z0, FH = t.floorHeight, e = t.entrance;
  // Existing New York: reference massing of the existing setback tower (estimate)
  let y = 0; for (const [top, ins] of t.tiersM) { const ix = Math.min(ins * 2.2, W / 2 - 8), iz = Math.min(ins, D / 2 - 6); existing.add(facade(p.x0 + ix, p.x1 - ix, y, top, p.z0 + iz, p.z1 - iz, "limestone")); y = top; }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 4, 62, 8), roof); mast.position.set(cx, y + 31, cz); existing.add(mast);
  // Digital Valley 2050
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x4d7f9c, metalness: .85, roughness: .05, envMapIntensity: 1.6, iridescence: .5, iridescenceIOR: 1.35, emissive: 0xffffff, emissiveMap: floorBands("#7fe3ff"), emissiveIntensity: .35 });
  glass.emissiveMap.repeat.set(1, 1 / 8);
  const fin = new THREE.MeshStandardMaterial({ color: 0x0b1620, emissive: 0x5fd4ff, emissiveIntensity: 1.1 }), white = new THREE.MeshPhysicalMaterial({ color: 0xf4f6f8, roughness: .25, metalness: .2, clearcoat: 1 });
  const green = new THREE.MeshStandardMaterial({ color: 0x4f8f3c, roughness: .8, flatShading: true });
  const podiumH = 8 * FH;
  // podium: glass learning and networking floors under a flowing white canopy
  box(W - 1, podiumH, D - 1, new THREE.MeshPhysicalMaterial({ color: 0x24394a, metalness: .5, roughness: .05, emissive: 0xbfeaff, emissiveIntensity: .14, transparent: true, opacity: .85 }), cx, podiumH / 2, cz, future);
  for (let f = 1; f < 8; f++) box(W - .6, .4, D - .6, white, cx, f * FH, cz, future);
  for (let k = 0; k <= 12; k++) box(.6, podiumH, .6, white, p.x0 + .5 + k * (W - 1) / 12, podiumH / 2, p.z0 + .3, future);
  for (let k = 0; k <= 5; k++) box(.6, podiumH, .6, white, p.x1 - .3, podiumH / 2, p.z0 + .5 + k * (D - 1) / 5, future);
  const canopy = new THREE.Mesh(new THREE.TorusGeometry(W * .42, 2.2, 10, 64, Math.PI), white); canopy.scale.set(1, .18, 1); canopy.rotation.x = Math.PI / 2; canopy.position.set(cx, podiumH + 2, cz); future.add(canopy);
  // office shaft (floors 9–48): gently twisting crystalline prism with luminous fins
  const shaftH = 40 * FH, g1 = twistedPrism(60, 46.2, 56, 44, shaftH, Math.PI / 10, 40, .14), s1 = new THREE.Mesh(g1, glass); s1.position.set(cx, podiumH, cz); s1.castShadow = true; future.add(s1);
  const rings1 = g1.userData.rings;
  for (let i = 0; i < 8; i++) { const pts = rings1.filter((_, k) => k % 4 === 0).map(r => r[i].clone().multiplyScalar(1.015).add(new THREE.Vector3(cx, podiumH, cz))); future.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .35, 6), fin)); }
  // sky garden at floor 49: open terrace ring with trees
  const gY = podiumH + shaftH; box(58, 1.2, 46, white, cx, gY + .6, cz, future);
  for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2, tr = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 1), green); tr.position.set(cx + Math.cos(a) * 26, gY + 3, cz + Math.sin(a) * 19); future.add(tr); const tk = new THREE.Mesh(new THREE.CylinderGeometry(.15, .2, 2, 6), roof); tk.position.set(tr.position.x, gY + 1.6, tr.position.z); future.add(tk); }
  const halo1 = new THREE.Mesh(new THREE.TorusGeometry(30, .35, 8, 96), fin); halo1.rotation.x = Math.PI / 2; halo1.scale.set(1, .78, 1); halo1.position.set(cx, gY + .2, cz); future.add(halo1);
  // upper tower (floors 50–86): tapering, twisting further
  const upH = 37 * FH, g2 = twistedPrism(56, 44, 36, 30, upH, Math.PI / 6, 37, .2), s2 = new THREE.Mesh(g2, glass); s2.position.set(cx, gY + FH, cz); s2.rotation.y = Math.PI / 10; future.add(s2);
  const rings2 = g2.userData.rings;
  for (let i = 0; i < 8; i++) { const pts = rings2.filter((_, k) => k % 4 === 0).map(r => r[i].clone().multiplyScalar(1.02).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 10).add(new THREE.Vector3(cx, gY + FH, cz))); future.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .3, 6), fin)); }
  // observation crown at floor 86: glass deck and halo
  const oY = gY + FH + upH; const deck = new THREE.Mesh(new THREE.CylinderGeometry(24, 19, 4, 48), new THREE.MeshPhysicalMaterial({ color: 0xbfeaff, transmission: .6, roughness: 0, metalness: .2, transparent: true, opacity: .55, emissive: 0x5fd4ff, emissiveIntensity: .25 })); deck.position.set(cx, oY + 2, cz); future.add(deck);
  const halo2 = new THREE.Mesh(new THREE.TorusGeometry(25, .6, 8, 96), new THREE.MeshStandardMaterial({ color: 0, emissive: 0x9ff0ff, emissiveIntensity: 2.4 })); halo2.rotation.x = Math.PI / 2; halo2.position.set(cx, oY + 4.5, cz); future.add(halo2);
  // spire (floors 87–102) and needle: faceted crystal lantern with light rings
  const spH = 16 * FH, sp = new THREE.Mesh(new THREE.CylinderGeometry(4, 15, spH, 8, 1), glass); sp.position.set(cx, oY + 4 + spH / 2, cz); future.add(sp);
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(.25, 3.2, 70, 8), platinum); needle.position.set(cx, oY + 4 + spH + 35, cz); future.add(needle);
  for (let k = 0; k < 6; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(12 - k * 1.8, .25, 6, 48), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveIntensity: 1.6 })); r.rotation.x = Math.PI / 2; r.position.set(cx, oY + 10 + k * 9, cz); future.add(r); }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), new THREE.MeshStandardMaterial({ color: 0, emissive: 0x9ff0ff, emissiveIntensity: 3 })); beacon.position.set(cx, oY + 4 + spH + 71, cz); future.add(beacon);
  const nameTex = canvasTex(2048, 256, (g, w, h) => { g.fillStyle = "#03080c"; g.fillRect(0, 0, w, h); g.fillStyle = "#e9fbff"; g.textAlign = "center"; g.font = "700 190px Georgia, serif"; g.fillText("THE FIFTH SPIRE", w / 2, 195); });
  for (const [x, z, ry, len] of [[p.x1 + .6, cz, Math.PI / 2, 22], [cx, p.z0 - .6, Math.PI, 26]]) { const n = new THREE.Mesh(new THREE.PlaneGeometry(len, len / 8), new THREE.MeshStandardMaterial({ map: nameTex, emissive: 0xffffff, emissiveMap: nameTex, emissiveIntensity: 1.1, transparent: true })); n.position.set(x, podiumH + len / 16 + .5, z); n.rotation.y = ry; future.add(n); }
  const can = new THREE.Mesh(new THREE.CylinderGeometry(9, 7, .5, 8), white); can.scale.z = .45; can.position.set(e.x, 5.4, e.z - 2.6); future.add(can);
  for (const sx of [-1, 1]) { const door = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.8), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xcff4ff, emissiveIntensity: .9 })); door.position.set(e.x + sx * 1.3, 1.9, e.z - .7); door.rotation.y = Math.PI; future.add(door); }
  const ticker = new THREE.CanvasTexture((() => { const c = document.createElement("canvas"); c.width = 1024; c.height = 128; const g = c.getContext("2d"); g.fillStyle = "#04080c"; g.fillRect(0, 0, 1024, 128); g.font = "600 44px system-ui"; g.fillStyle = "#9ff0ff"; g.fillText("THE FIFTH SPIRE · NEW YORK · LONDON · DUBAI · SINGAPORE · TOKYO · LEARN · MEET · TRADE ·", 10, 80); return c; })()); ticker.colorSpace = THREE.SRGBColorSpace; ticker.wrapS = THREE.RepeatWrapping;
  // plaza lights on 34th Street and Fifth Avenue
  const pyl = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x9ff0ff, emissiveIntensity: 1.2 });
  for (let x = p.x0 + 5; x < p.x1 - 3; x += 8) { if (Math.abs(x - e.x) < 8) continue; const pl = new THREE.Mesh(new THREE.BoxGeometry(.28, 4.2, .28), pyl); pl.position.set(x, 2.1, e.z - 3.9); future.add(pl); }
  for (let z = p.z0 + 4; z < p.z1 - 3; z += 8) { const pl = new THREE.Mesh(new THREE.BoxGeometry(.28, 4.2, .28), pyl); pl.position.set(p.x1 + 5.4, 2.1, z); future.add(pl); }
  future.traverse(o => { if (o.material && o.material.emissiveIntensity !== undefined && o.material.userData.base === undefined) o.material.userData.base = o.material.emissiveIntensity; });
  return { t, existing, future, ticker, H: oY + 4 + spH + 72, podiumH };
}

export function buildTowers(scene, { facade, roof }) {
  const out = {};
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xd9b46a, metalness: 1, roughness: .22, clearcoat: .6, emissive: 0x4a3510, emissiveIntensity: .2 });
  const platinum = new THREE.MeshPhysicalMaterial({ color: 0xdfe3ea, metalness: 1, roughness: .16, clearcoat: .6 });
  const ticker = marketTex();
  for (const t of TOWERS) {
    const p = t.plot, cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2, W = p.x1 - p.x0, D = p.z1 - p.z0, H = t.floors * t.floorHeight;
    const existing = new THREE.Group(), future = new THREE.Group(); existing.name = t.id + "-existing"; future.name = t.id + "-future";
    if (t.id === "spire") { out.spire = buildSpire(t, existing, future, { facade, roof, platinum }); scene.add(existing, future); continue; }
    // Existing New York: reference massing (estimate)
    let y = 0, inset = 0;
    for (const [upTo, ins] of t.tiers) { const top = upTo * t.floorHeight; inset = ins; existing.add(facade(p.x0 + inset, p.x1 - inset, y, top, p.z0 + inset, p.z1 - inset, t.id === "aurum" ? "prewar" : "glass")); y = top; }
    if (t.id === "aurum") { const crown = new THREE.Mesh(new THREE.ConeGeometry((Math.min(W, D) / 2 - inset) * 1.3, 14, 4), roof); crown.rotation.y = Math.PI / 4; crown.position.set(cx, y + 7, cz); existing.add(crown); }
    // Digital Valley 2050
    const glass = new THREE.MeshPhysicalMaterial({ color: t.id === "aurum" ? 0x8a7650 : 0x7d8cd8, metalness: t.id === "aurum" ? .75 : .55, roughness: .05, transmission: 0, envMapIntensity: 1.8, iridescence: t.id === "lumora" ? 1 : .3, iridescenceIOR: 1.4, emissive: 0xffffff, emissiveMap: floorBands(t.id === "aurum" ? "#d9b46a" : "#9d8cff"), emissiveIntensity: .25 });
    glass.emissiveMap.repeat.set(1, t.id === "aurum" ? 1 / 8 : (t.floors - 7) / 8);
    const podiumH = (t.id === "aurum" ? 6 : 7) * t.floorHeight;
    // podium: transparent retail galleries with warm interiors
    const pod = box(W - .6, podiumH, D - .6, new THREE.MeshPhysicalMaterial({ color: t.id === "aurum" ? 0x3a3428 : 0x2e3348, metalness: .6, roughness: .06, emissive: 0xffd89a, emissiveIntensity: .1, transparent: true, opacity: .82 }), cx, podiumH / 2, cz, future);
    for (let f = 1; f < (podiumH / t.floorHeight); f++) box(W - .4, .35, D - .4, t.id === "aurum" ? gold : platinum, cx, f * t.floorHeight, cz, future);
    for (let k = 0; k <= 8; k++) { box(.5, podiumH, .5, t.id === "aurum" ? gold : platinum, p.x0 + .3 + k * (W - .6) / 8, podiumH / 2, p.z1 - .3, future); }
    // tower
    if (t.id === "aurum") {
      const geo = twistedPrism(W - 4, D - 6, W - 14, D - 20, H - podiumH, Math.PI / 5, t.floors - 6, .24); const tw = new THREE.Mesh(geo, glass); tw.position.set(cx, podiumH, cz); tw.castShadow = true; future.add(tw);
      // platinum and champagne-gold exoskeleton following the twisting corners, crossing as diamonds
      const rings = geo.userData.rings;
      for (let i = 0; i < 8; i++) { const pts = rings.map((r, k) => r[(i + (k % 2 ? 1 : 0)) % 8].clone().add(new THREE.Vector3(cx, podiumH, cz)).multiplyScalar(1)); const curve = new THREE.CatmullRomCurve3(rings.filter((_, k) => k % 3 === 0).map((r, k) => { const a = r[(i + k) % 8], b = r[(i + k + 1) % 8]; return a.clone().lerp(b, .5).multiplyScalar(1.02).add(new THREE.Vector3(cx, podiumH, cz)); })); future.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 80, .45, 6), i % 2 ? gold : platinum)); }
      // crown: a faceted diamond pinnacle
      const top = new THREE.Mesh(gemGeometry("round", (Math.min(W, D) - 18) / 2, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: .6, roughness: .02, emissive: 0xfff1cc, emissiveIntensity: .5, flatShading: true }));
      top.rotation.x = Math.PI; top.position.set(cx, H + 14, cz); future.add(top);
      // monumental suspended diamond in a glass atrium on the corner
      const gem = new THREE.Mesh(gemGeometry("round", 5.2), new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: .85, roughness: .01, emissive: 0xfff4dc, emissiveIntensity: .35, flatShading: true, clearcoat: 1 }));
      gem.position.set(p.x1 - 9, podiumH * .55, p.z1 - 9); gem.rotation.x = Math.PI; gem.name = "spin"; future.add(gem);
      for (const dx of [-1, 1]) { const cable = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, podiumH * .4, 6), platinum); cable.position.set(p.x1 - 9 + dx * 2.5, podiumH * .82, p.z1 - 9); future.add(cable); }
    } else {
      const geo = new THREE.CylinderGeometry(1, 1, 1, 48, 36, true); geo.scale((W - 10) / 2, H - podiumH, (D - 26) / 2); geo.translate(0, (H - podiumH) / 2, 0);
      const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const yy = pos.getY(i) / (H - podiumH), k = 1 - .12 * Math.sin(yy * Math.PI) + .05 * Math.sin(yy * 9 + Math.atan2(pos.getZ(i), pos.getX(i)) * 3); pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); } geo.computeVertexNormals();
      const tw = new THREE.Mesh(geo, glass); tw.position.set(cx, podiumH, cz); future.add(tw);
      // flowing crystalline ribbons in sapphire and violet light
      for (let r = 0; r < 3; r++) { const pts = []; for (let k = 0; k <= 60; k++) { const yy = k / 60, a = r * Math.PI * 2 / 3 + yy * Math.PI * 2.2, rx = (W - 8) / 2 * (1 - .1 * Math.sin(yy * Math.PI)), rz = (D - 24) / 2 * (1 - .1 * Math.sin(yy * Math.PI)); pts.push(new THREE.Vector3(cx + Math.cos(a) * rx, podiumH + yy * (H - podiumH), cz + Math.sin(a) * rz)); }
        const rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, .9, 8), new THREE.MeshPhysicalMaterial({ color: [0x6d7bff, 0xa46cff, 0xd8dcf0][r], metalness: .8, roughness: .2, emissive: [0x2b3cff, 0x7a2bff, 0x9aa4ff][r], emissiveIntensity: .9 })); rib.scale.set(1, 1, 1); future.add(rib); }
      // vertical gemstone exhibition on the West 47th Street facade
      const cols = [0xd81b3c, 0x10a36a, 0x1f4fe0, 0xf2b51c, 0x8e3fe0, 0xffffff];
      cols.forEach((c, k) => { const g = new THREE.Mesh(gemGeometry(["oval", "emerald", "cushion", "pear", "round", "round"][k], 1.3, true), new THREE.MeshPhysicalMaterial({ color: c, metalness: .5, roughness: .02, emissive: c, emissiveIntensity: .5, flatShading: true })); g.rotation.set(Math.PI / 2, 0, 0); g.position.set(cx + 14, 6 + k * 4.2, p.z0 - 1.4); g.name = "spin"; future.add(g); });
      box(5, 28, 2.4, new THREE.MeshPhysicalMaterial({ color: 0xdfe6ff, transparent: true, opacity: .22, roughness: 0, depthWrite: false }), cx + 14, 16, p.z0 - 1.4, future);
      // rooftop crown of light
      const crown = new THREE.Mesh(new THREE.TorusGeometry((W - 12) / 2, .6, 8, 64), new THREE.MeshStandardMaterial({ color: 0, emissive: 0x9d8cff, emissiveIntensity: 2.4 })); crown.rotation.x = Math.PI / 2; crown.scale.z = 1; crown.position.set(cx, H + 1, cz); future.add(crown);
    }
    // illuminated canopy and signage at the entrance
    const e = t.entrance, sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 4), new THREE.MeshStandardMaterial({ map: signTex([t.name.toUpperCase(), t.tagline, t.address], t.id === "aurum" ? "#e3c27a" : "#b9a8ff"), emissive: 0xffffff, emissiveIntensity: .8 }));
    sign.material.emissiveMap = sign.material.map; sign.position.set(e.x, podiumH + 3, e.z + e.dir * .4); sign.rotation.y = e.dir > 0 ? 0 : Math.PI; future.add(sign);
    const can = new THREE.Mesh(new THREE.CylinderGeometry(7, 5, .5, 6, 1), t.id === "aurum" ? gold : platinum); can.scale.z = .45; can.position.set(e.x, 5.2, e.z + e.dir * 2.6); future.add(can);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(4, 32), new THREE.MeshBasicMaterial({ color: t.colour, transparent: true, opacity: .3, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.set(e.x, .05, e.z + e.dir * 2.5); future.add(glow);
    for (const s of [-1, 1]) { const door = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.6), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffe6b8, emissiveIntensity: .9 })); door.position.set(e.x + s * 1.2, 1.8, e.z + e.dir * .7); door.rotation.y = e.dir > 0 ? 0 : Math.PI; future.add(door); }
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, 1.4), new THREE.MeshBasicMaterial({ map: ticker })); strip.position.set(cx, podiumH - 1.2, e.dir > 0 ? p.z1 + .35 : p.z0 - .35); strip.rotation.y = e.dir > 0 ? 0 : Math.PI; future.add(strip);
    if (t.fifth) { const s2 = new THREE.Mesh(new THREE.PlaneGeometry(D - 2, 1.4), new THREE.MeshBasicMaterial({ map: ticker })); s2.position.set(p.x1 + .35, podiumH - 1.2, cz); s2.rotation.y = Math.PI / 2; future.add(s2); }
    // 2050 streetscape on the tower's own pavement: light pylons, illuminated paving and planters (street layout unchanged)
    const pyl = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: t.id === "aurum" ? 0xffd98a : 0xa99bff, emissiveIntensity: 1.2 });
    const pave = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, emissive: t.colour, emissiveIntensity: .35, transparent: true, opacity: .5, depthWrite: false });
    const planterM = new THREE.MeshPhysicalMaterial({ color: t.id === "aurum" ? 0x2a2418 : 0x1c1a2a, metalness: .6, roughness: .3 }), leaf = new THREE.MeshStandardMaterial({ color: 0x3f6b35, roughness: .8, flatShading: true });
    const sz = e.z + e.dir * 2.6;
    for (let x = p.x0 + 4; x < p.x1 - 3; x += 7.5) {
      if (Math.abs(x - e.x) < 7) continue;
      const pl = new THREE.Mesh(new THREE.BoxGeometry(.28, 4.2, .28), pyl); pl.position.set(x, 2.1, e.z + e.dir * 3.9); future.add(pl);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(.6, .5, .6, 16), planterM); pot.position.set(x + 3.7, .4, e.z + e.dir * 3.6); future.add(pot);
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(.55, 1), leaf); bush.position.set(x + 3.7, .95, e.z + e.dir * 3.6); future.add(bush);
    }
    const strip2 = new THREE.Mesh(new THREE.PlaneGeometry(W - 4, 1.2), pave); strip2.rotation.x = -Math.PI / 2; strip2.position.set(cx, .17, sz); future.add(strip2);
    if (t.fifth) for (let z = p.z0 + 4; z < p.z1 - 3; z += 7.5) { const pl = new THREE.Mesh(new THREE.BoxGeometry(.28, 4.2, .28), pyl); pl.position.set(p.x1 + 5.4, 2.1, z); future.add(pl); }
    future.traverse(o => { if (o.material && o.material.emissiveIntensity !== undefined && o.material.userData.base === undefined) o.material.userData.base = o.material.emissiveIntensity; });
    scene.add(existing, future);
    out[t.id] = { t, existing, future, ticker, H, podiumH };
  }
  return {
    groups: out,
    setMode(mode) { for (const g of Object.values(out)) { g.existing.visible = mode !== "future"; g.future.visible = mode !== "existing"; } },
    setNight(k) { for (const g of Object.values(out)) g.future.traverse(o => { const m = o.material; if (m && m.userData.base !== undefined) m.emissiveIntensity = m.userData.base * (1 + k * 2.2); }); },
    update(time) { for (const g of Object.values(out)) { g.future.traverse(o => { if (o.name === "spin") o.rotation.y = time * .35; else if (o.name === "spinSlow") o.rotation.y = -time * .05; }); g.ticker.offset.x = (time * .03) % 1; } },
  };
}
