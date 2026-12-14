// ACAI-X geography helpers. Pure functions with no browser or Three.js dependency, so Node tests can run them.
// Coordinates are [longitude, latitude] in degrees (GeoJSON order).

export const DEG = Math.PI / 180;
export const EARTH_RADIUS_KM = 6371.0088;

// Postal codes for the 50 states, the District of Columbia and the five inhabited territories in the Census data.
export const STATE_CODES = Object.freeze({
  "Alabama":"AL","Alaska":"AK","Arizona":"AZ","Arkansas":"AR","California":"CA","Colorado":"CO","Connecticut":"CT","Delaware":"DE",
  "District of Columbia":"DC","Florida":"FL","Georgia":"GA","Hawaii":"HI","Idaho":"ID","Illinois":"IL","Indiana":"IN","Iowa":"IA",
  "Kansas":"KS","Kentucky":"KY","Louisiana":"LA","Maine":"ME","Maryland":"MD","Massachusetts":"MA","Michigan":"MI","Minnesota":"MN",
  "Mississippi":"MS","Missouri":"MO","Montana":"MT","Nebraska":"NE","Nevada":"NV","New Hampshire":"NH","New Jersey":"NJ","New Mexico":"NM",
  "New York":"NY","North Carolina":"NC","North Dakota":"ND","Ohio":"OH","Oklahoma":"OK","Oregon":"OR","Pennsylvania":"PA","Rhode Island":"RI",
  "South Carolina":"SC","South Dakota":"SD","Tennessee":"TN","Texas":"TX","Utah":"UT","Vermont":"VT","Virginia":"VA","Washington":"WA",
  "West Virginia":"WV","Wisconsin":"WI","Wyoming":"WY",
  "Puerto Rico":"PR","Guam":"GU","United States Virgin Islands":"VI","American Samoa":"AS","Commonwealth of the Northern Mariana Islands":"MP"
});
export const TERRITORIES = Object.freeze(["Puerto Rico","Guam","United States Virgin Islands","American Samoa","Commonwealth of the Northern Mariana Islands"]);

// Census Bureau regions (Northeast, Midwest, South, West). Territories are outside the four regions.
export const REGIONS = Object.freeze({
  Northeast:["Connecticut","Maine","Massachusetts","New Hampshire","Rhode Island","Vermont","New Jersey","New York","Pennsylvania"],
  Midwest:["Illinois","Indiana","Michigan","Ohio","Wisconsin","Iowa","Kansas","Minnesota","Missouri","Nebraska","North Dakota","South Dakota"],
  South:["Delaware","District of Columbia","Florida","Georgia","Maryland","North Carolina","South Carolina","Virginia","West Virginia","Alabama","Kentucky","Mississippi","Tennessee","Arkansas","Louisiana","Oklahoma","Texas"],
  West:["Arizona","Colorado","Idaho","Montana","Nevada","New Mexico","Utah","Wyoming","Alaska","California","Hawaii","Oregon","Washington"]
});
export function regionOf(name) {
  for (const [region, list] of Object.entries(REGIONS)) if (list.includes(name)) return region;
  return TERRITORIES.includes(name) ? "U.S. territory" : null;
}
export function kindOf(name) {
  if (name === "District of Columbia") return "Federal district";
  if (TERRITORIES.includes(name)) return "Territory";
  return STATE_CODES[name] ? "State" : null;
}

// Longitude/latitude to a point on a sphere. Y is up (north pole), longitude 0 faces +Z, east is +X.
export function lonLatToVec3(lon, lat, r = 1) {
  const phi = lat * DEG, lambda = lon * DEG;
  return [r * Math.cos(phi) * Math.sin(lambda), r * Math.sin(phi), r * Math.cos(phi) * Math.cos(lambda)];
}
export function vec3ToLonLat(x, y, z) {
  const r = Math.hypot(x, y, z);
  if (!r) throw new RangeError("Zero-length vector has no longitude or latitude");
  return [Math.atan2(x, z) / DEG, Math.asin(Math.max(-1, Math.min(1, y / r))) / DEG];
}

// Even-odd ray casting on one ring. Planar in lon/lat, which is accurate for state-sized polygons away from the poles.
export function pointInRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const polygonsOf = geometry => geometry.type === "Polygon" ? [geometry.coordinates] : geometry.type === "MultiPolygon" ? geometry.coordinates : [];
export function pointInGeometry(lon, lat, geometry) {
  return polygonsOf(geometry).some(([outer, ...holes]) => pointInRing(lon, lat, outer) && !holes.some(h => pointInRing(lon, lat, h)));
}

export function bboxOf(geometry) {
  let minLon = Infinity, minLat = Infinity, maxLon = -Infinity, maxLat = -Infinity;
  for (const poly of polygonsOf(geometry)) for (const [lon, lat] of poly[0]) {
    if (lon < minLon) minLon = lon; if (lon > maxLon) maxLon = lon;
    if (lat < minLat) minLat = lat; if (lat > maxLat) maxLat = lat;
  }
  return [minLon, minLat, maxLon, maxLat];
}

// Spherical area of a ring in km² (spherical excess on a sphere of mean Earth radius). Rings must not cross the antimeridian.
export function ringAreaKm2(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [l1, p1] = ring[i], [l2, p2] = ring[i + 1];
    sum += (l2 - l1) * DEG * (2 + Math.sin(p1 * DEG) + Math.sin(p2 * DEG));
  }
  return Math.abs(sum * EARTH_RADIUS_KM * EARTH_RADIUS_KM / 2);
}
export function areaKm2(geometry) {
  return polygonsOf(geometry).reduce((total, [outer, ...holes]) => total + ringAreaKm2(outer) - holes.reduce((h, r) => h + ringAreaKm2(r), 0), 0);
}

// Label point: area-weighted centroid of the largest polygon's outer ring (planar), so Alaska, Hawaii and Michigan get a point on their main landmass.
export function labelPoint(geometry) {
  let best = null, bestArea = -1;
  for (const [outer] of polygonsOf(geometry)) { const a = ringAreaKm2(outer); if (a > bestArea) { bestArea = a; best = outer; } }
  if (!best) return null;
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = best.length - 1; i < best.length; j = i++) {
    const [x0, y0] = best[j], [x1, y1] = best[i], f = x0 * y1 - x1 * y0;
    a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
  }
  if (Math.abs(a) < 1e-12) return best[0];
  return [cx / (3 * a), cy / (3 * a)];
}

// Which state, district or territory contains a point. Uses the bounding box first, then the exact test.
export function stateAt(features, lon, lat) {
  for (const f of features) {
    const b = f.bbox || (f.bbox = bboxOf(f.geometry));
    if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) continue;
    if (pointInGeometry(lon, lat, f.geometry)) return f;
  }
  return null;
}

// Great-circle distance in km.
export function distanceKm([lon1, lat1], [lon2, lat2]) {
  const dLat = (lat2 - lat1) * DEG, dLon = (lon2 - lon1) * DEG;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * DEG) * Math.cos(lat2 * DEG) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Camera distance (in globe radii from the centre) that frames a bounding box.
export function framingDistance(bbox, fovDeg = 40) {
  const spanDeg = Math.max(bbox[2] - bbox[0], (bbox[3] - bbox[1]) * 1.6, 1.5);
  const chord = Math.min(2, 2 * Math.sin(Math.min(spanDeg, 170) * DEG / 2));
  return Math.min(4.2, Math.max(1.07, 1 + chord / (2 * Math.tan(fovDeg * DEG / 2)) * 2.1));
}

// Bounding box of the largest polygon only. Used for camera framing, so states whose outlying islands
// cross the antimeridian (Alaska's Aleutians) still frame their main landmass.
export function mainBBox(geometry) {
  let best = null, bestArea = -1;
  for (const poly of polygonsOf(geometry)) { const a = ringAreaKm2(poly[0]); if (a > bestArea) { bestArea = a; best = poly; } }
  return best ? bboxOf({ type: "Polygon", coordinates: best }) : null;
}

// The box to frame when flying to a feature: the whole feature, unless it crosses the antimeridian.
export function framingBBox(geometry) {
  const b = bboxOf(geometry);
  return b[2] - b[0] > 180 ? mainBBox(geometry) : b;
}
