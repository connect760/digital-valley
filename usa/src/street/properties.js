// Rent set by Digital Valley management: $60 a month for 600 sq ft.
export const RATE = { perSqFtMonth: 60 / 600 };
// Commercial property listings for the Fifth Avenue demonstration.
// The three listings below are DEMONSTRATION PROPERTIES: invented owners, agency, buildings and figures used to
// show how Digital Valley presents a vacant retail unit. They are not real Fifth Avenue listings, and nothing here
// says a real property is available. Dimensions come from the 3D model of the unit; money figures are illustrative.

export const DEMO_NOTE = "Demonstration property: invented for this demo, not a real Fifth Avenue listing.";

export const DEMO_PROPERTIES = [
  {
    id: "DV-5A-101", place: { block: 52, side: "E" },
    building: "The Wrenfeld Building (fictional)", unitNo: "Ground-floor Unit 1",
    owner: "Wrenfeld Holdings (demonstration landlord)", agency: "Digital Valley Demo Leasing",
    contact: { name: "Demo leasing desk", email: "leasing@example.com", phone: "+1 212 555 0101" },
    ceilingM: 5.2, condition: "Shell and core: concrete floor, services capped, ready for tenant fit-out",
    rent: { illustrative: true, perSqFtYear: RATE.perSqFtMonth * 12 }, serviceCharge: { illustrative: true, perSqFtYear: 0 },
    lease: "Illustrative: 10 years with a 5-year break; terms by negotiation",
    status: "Demonstration", verified: { dimensions: "From the 3D model (estimated)", rent: "Illustrative", availability: "Not a real listing" },
    highlights: ["Corner-adjacent frontage on the east side", "Double-height ground floor", "Rear service access from E. 53rd St (illustrative)"],
  },
  {
    id: "DV-5A-102", place: { block: 55, side: "W" },
    building: "Brackenmoor House (fictional)", unitNo: "Ground and lower level",
    owner: "Brackenmoor Estates (demonstration landlord)", agency: "Digital Valley Demo Leasing",
    contact: { name: "Demo leasing desk", email: "leasing@example.com", phone: "+1 212 555 0102" },
    ceilingM: 4.6, condition: "Former retail unit, stripped out; existing shopfront glazing",
    rent: { illustrative: true, perSqFtYear: RATE.perSqFtMonth * 12 }, serviceCharge: { illustrative: true, perSqFtYear: 0 },
    lease: "Illustrative: 10–15 years; terms by negotiation",
    status: "Demonstration", verified: { dimensions: "From the 3D model (estimated)", rent: "Illustrative", availability: "Not a real listing" },
    highlights: ["West-side frontage facing the morning sun", "Lower level for stock or a second sales floor", "Suited to fashion, beauty or a café (illustrative)"],
  },
  {
    id: "DV-5A-103", place: { block: 57, side: "E" },
    building: "The Sallowbrook (fictional)", unitNo: "Unit A",
    owner: "Sallowbrook Partners (demonstration landlord)", agency: "Digital Valley Demo Leasing",
    contact: { name: "Demo leasing desk", email: "leasing@example.com", phone: "+1 212 555 0103" },
    ceilingM: 5.6, condition: "Shell and core with new façade; tenant to install shopfront signage",
    rent: { illustrative: true, perSqFtYear: RATE.perSqFtMonth * 12 }, serviceCharge: { illustrative: true, perSqFtYear: 0 },
    lease: "Illustrative: 10 years; terms by negotiation",
    status: "Demonstration", verified: { dimensions: "From the 3D model (estimated)", rent: "Illustrative", availability: "Not a real listing" },
    highlights: ["Near the 57th Street intersection", "Tall ceilings for a flagship look", "Suited to jewellery, watches or electronics (illustrative)"],
  },
];

// Business concepts for "Future business preview" (Mode B). Each is a visual concept, not a completed fit-out.
export const TEMPLATES = {
  fashion: "Luxury fashion boutique", jewellery: "Jewellery store", beauty: "Cosmetics boutique", tech: "Electronics showroom",
  shoes: "Shoe boutique", furniture: "Furniture showroom", restaurant: "Restaurant", cafe: "Café", lifestyle: "Luxury lifestyle store",
};

// Browser-only stores for the demo (no backend is connected yet).
const get = (k, d) => { try { const v = localStorage.getItem("dv-cre-" + k); return v ? JSON.parse(v) : d; } catch { return d; } };
const set = (k, v) => { try { localStorage.setItem("dv-cre-" + k, JSON.stringify(v)); } catch {} };
export const db = {
  enquiries: () => get("enquiries", []), addEnquiry: e => set("enquiries", [...get("enquiries", []), { ...e, at: new Date().toISOString(), id: "ENQ-" + Date.now().toString(36).toUpperCase() }]),
  viewings: () => get("viewings", []), addViewing: e => set("viewings", [...get("viewings", []), { ...e, at: new Date().toISOString(), id: "VIEW-" + Date.now().toString(36).toUpperCase() }]),
  concepts: () => get("concepts", {}), saveConcept: (pid, c) => set("concepts", { ...get("concepts", {}), [pid]: c }),
  edits: () => get("property-edits", {}), saveEdit: (pid, e) => set("property-edits", { ...get("property-edits", {}), [pid]: e }),
  stats: () => get("stats", {}), track: (pid, what) => { const s = get("stats", {}); s[pid] = s[pid] || {}; s[pid][what] = (s[pid][what] || 0) + 1; set("stats", s); },
  custom: () => get("custom-properties", []), saveCustom: list => set("custom-properties", list),
  setStatus: (kind, id, status) => set(kind, get(kind, []).map(e => e.id === id ? { ...e, status } : e)),
  profile: () => get("profile", {}), saveProfile: p => set("profile", p),
  reset: () => ["enquiries", "viewings", "concepts", "property-edits", "stats", "custom-properties", "profile"].forEach(k => { try { localStorage.removeItem("dv-cre-" + k); } catch {} }),
};

export const sqft = m2 => Math.round(m2 * 10.7639);
// rate text, e.g. "$0.10 / sq ft / month"
export const rateText = perSqFtYear => "$" + (perSqFtYear / 12).toFixed(2) + " / sq ft / month";
export const RATE_NOTE = "Set by Digital Valley management: $60 a month for 600 sq ft ($0.10 per sq ft per month), the same for every space. Service charge included.";
export const usd = v => "$" + Math.round(v).toLocaleString("en-US");
// Illustrative annual and monthly rent from an illustrative $/sq ft/year figure.
export function rentFigures(p) {
  const a = sqft(p.areaM2) * p.rent.perSqFtYear;
  return { perSqFtYear: p.rent.perSqFtYear, annual: a, monthly: a / 12, service: sqft(p.areaM2) * p.serviceCharge.perSqFtYear };
}

// Property intelligence and tenant matching over the listings above (rule-based; uses only these records).
const FIT = { jewellery: ["jewellery", "jewelry", "watch", "watches"], beauty: ["cosmetic", "cosmetics", "beauty", "skincare", "perfume"], tech: ["electronics", "tech", "phone", "computer"], shoes: ["shoe", "shoes"], furniture: ["furniture", "home", "interiors"], restaurant: ["restaurant", "dining"], cafe: ["cafe", "café", "coffee", "bakery"], lifestyle: ["lifestyle", "gift", "gifts"], fashion: ["fashion", "boutique", "clothing", "clothes"] };
const NEEDS = { restaurant: { minArea: 180, ceiling: 4.5 }, cafe: { minArea: 90 }, furniture: { minArea: 220 }, jewellery: { minArea: 60 }, fashion: { minArea: 120 }, beauty: { minArea: 70 }, tech: { minArea: 120 }, shoes: { minArea: 70 }, lifestyle: { minArea: 80 } };
export function businessFrom(text) { const t = text.toLowerCase(); for (const [k, ws] of Object.entries(FIT)) if (ws.some(w => t.includes(w))) return k; return null; }

export function propertyAgent(q, props) {
  const t = q.toLowerCase(), out = { text: "", props: [] };
  const num = (re) => { const m = t.match(re); return m ? Number(m[1].replace(/,/g, "")) : null; };
  const biz = businessFrom(t);
  const budgetMonth = num(/\$?\s?([\d,]{2,})\s*(?:usd)?\s*(?:a|per)\s*month/), areaWant = num(/([\d,]{2,})\s*(?:m2|m²|sq ?m)/), sqftWant = num(/([\d,]{3,})\s*sq ?ft/);
  if (/compare/.test(t)) {
    out.props = props.slice(0, 3);
    out.text = "Side by side: " + props.map(p => `${p.id}: ${p.frontageM} m frontage, ${p.areaM2} m², ceiling ${p.ceilingM} m, illustrative ${usd(rentFigures(p).monthly)} a month`).join("; ") + ". All three are demonstration listings.";
    return out;
  }
  if (/largest|widest|biggest/.test(t) && /frontage/.test(t)) { const p = [...props].sort((a, b) => b.frontageM - a.frontageM)[0]; out.props = [p]; out.text = `${p.id} has the widest frontage at ${p.frontageM} m.`; return out; }
  if (/largest|biggest/.test(t)) { const p = [...props].sort((a, b) => b.areaM2 - a.areaM2)[0]; out.props = [p]; out.text = `${p.id} is the largest at ${p.areaM2} m² (${sqft(p.areaM2).toLocaleString("en-US")} sq ft).`; return out; }
  if (/rent|price|cost|rate|how much|usd|\$|per month|a month/.test(t) && !biz) { out.props = props; out.text = RATE_NOTE + " A private office in The Fifth Spire (600 sq ft) is $60 a month. Street units: " + props.map(p => `${p.id} (${sqft(p.areaM2).toLocaleString("en-US")} sq ft) ${usd(rentFigures(p).monthly)} a month`).join("; ") + "."; return out; }
  if (/viewing|tour|visit|contact|agent/.test(t)) { out.props = props; out.text = "Open any listing and use “Request a viewing” or “Contact the leasing agent”. Requests are saved for the demo leasing desk; no message is sent yet."; return out; }
  if (/available|listing|properties|units/.test(t) && !biz) { out.props = props; out.text = `There are ${props.length} demonstration properties on this street. None is a real listing.`; return out; }
  // tenant matching
  const scored = props.map(p => {
    const why = [], against = []; let score = 0; const need = NEEDS[biz] || {};
    if (need.minArea) { if (p.areaM2 >= need.minArea) { score += 2; why.push(`${p.areaM2} m² is enough for a typical ${biz === "cafe" ? "café" : biz} format (${need.minArea} m² or more)`); } else against.push(`${p.areaM2} m² is small for a ${biz} (${need.minArea} m² or more is typical)`); }
    if (need.ceiling) { if (p.ceilingM >= need.ceiling) { score++; why.push(`ceiling of ${p.ceilingM} m leaves room for kitchen extraction`); } else against.push(`ceiling of ${p.ceilingM} m is low for extraction ducts`); }
    const want = areaWant || (sqftWant ? sqftWant / 10.7639 : null); if (want) { const d = Math.abs(p.areaM2 - want) / want; if (d < .25) { score += 2; why.push(`close to your ${Math.round(want)} m²`); } else against.push(`${p.areaM2} m² vs your ${Math.round(want)} m²`); }
    if (budgetMonth) { const m = rentFigures(p).monthly; if (m <= budgetMonth) { score += 2; why.push(`illustrative rent ${usd(m)}/month is within ${usd(budgetMonth)}`); } else against.push(`illustrative rent ${usd(m)}/month is above ${usd(budgetMonth)}`); }
    if (p.frontageM >= 12) { score += .5; why.push(`${p.frontageM} m of frontage for window display`); }
    return { p, score, why, against };
  }).sort((a, b) => b.score - a.score);
  if (!biz && !budgetMonth && !areaWant && !sqftWant) { out.text = "Tell me the business and, if you like, a size or budget, for example “luxury cosmetics boutique, about 120 m², $1,000 a month”. I can also compare units, find the widest frontage or explain rents."; return out; }
  out.props = scored.map(s => s.p); out.matches = scored;
  out.text = `For ${biz ? "a " + (biz === "cafe" ? "café" : biz) + " business" : "your brief"}, my ranking: ` + scored.map((s, i) => `${i + 1}. ${s.p.id}${s.why.length ? " — " + s.why.join("; ") : ""}${s.against.length ? " (but " + s.against.join("; ") + ")" : ""}`).join(" ") + ". Based only on the demonstration data; I make no claims about footfall or sales.";
  return out;
}
