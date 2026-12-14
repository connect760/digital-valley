// Diamond Atelier data: ten SAMPLE products for Maison Ondrevie (an invented jeweller), the event log,
// sample analytics, journey insights and the concierge service adapter.
// Nothing here is real stock: no product has a laboratory report, prices are placeholders, and every record
// carries sample: true so the interface labels it.

// Each demonstration store is a separate invented business with its own products, enquiries and analytics
// (stored under its own key prefix, so one merchant never sees another's data).
export const STORES = {
  "maison-aurelle": { id: "maison-aurelle", name: "Maison Ondrevie", short: "Ondrevie", prefix: "MA", address: "Fifth Avenue, west side, between W. 49th and 50th St (virtual storefront)", bg: "#0e0f13", fg: "#e3c27a", price: 1, phone: "+1 212 555 0149" },
  idh: { id: "idh", name: "Kestravel Diamond House", short: "Kestravel", prefix: "KDH", address: "Vaelorin Tower, floor 2 · 580 Fifth Avenue (virtual showroom)", bg: "#0b0d12", fg: "#e3c27a", price: 1.08, phone: "+1 212 555 0172" },
  rdg: { id: "rdg", name: "Orlenne Rare Stones", short: "Orlenne", prefix: "ORS", address: "Vaelorin Tower, floor 3 · 580 Fifth Avenue (virtual showroom)", bg: "#f4f1ea", fg: "#1b1b1b", price: 1.35, phone: "+1 212 555 0173", natural: true },
  hja: { id: "hja", name: "Atelier Sivaraine", short: "Sivaraine", prefix: "SIV", address: "Thessalune Spire, floor 2 · 50 West 47th Street (virtual showroom)", bg: "#2a1838", fg: "#f1e6ff", price: 1.18, phone: "+1 212 555 0174" },
  ggg: { id: "ggg", name: "Prismaveld Gemstones", short: "Prismaveld", prefix: "PVG", address: "Thessalune Spire, floor 4 · 50 West 47th Street (virtual showroom)", bg: "#0f2f3a", fg: "#bff0ff", price: .95, phone: "+1 212 555 0175", fancy: true },
};
const STORE_ID = (() => { try { const q = new URLSearchParams(globalThis.location?.search || "").get("store"); return STORES[q] ? q : "maison-aurelle"; } catch { return "maison-aurelle"; } })();
const SD = STORES[STORE_ID];
export const MERCHANT = { id: SD.id, name: SD.name, legal: `${SD.name} (sample merchant, invented for the demonstration)`, address: SD.address, phone: SD.phone, email: "concierge@example.com", bg: SD.bg, fg: SD.fg, isDefault: STORE_ID === "maison-aurelle" };

export const SAMPLE_TERMS = {
  warranty: "Sample terms: lifetime manufacturing warranty on settings; stones covered against loss of setting for 2 years.",
  returns: "Sample terms: 30-day returns on unworn, unengraved pieces with original documents.",
  delivery: "Sample terms: insured delivery in 3–10 business days, signature required; collection from the Fifth Avenue showroom.",
  payment: "In live mode the merchant takes payment through its own checkout (for example Stripe or its existing provider). Digital Valley never sees card details. Demo mode collects no payment information.",
};

const P = (id, name, type, o, extra) => ({ id, name, type, merchant: MERCHANT.name, sample: true, certification: { lab: null, number: null, note: "No laboratory report: this is a sample product." }, availability: "Sample product, not in stock", model: `procedural:${type}`, images: [], ...o, ...extra });
const BASE = [
  P("MA-ER-001", "Ondrevie Solitaire", "ring", { shape: "round", carat: 1.5, origin: "lab", colour: "E", clarity: "VS1", cut: "Ideal", metal: "pt", setting: "four", band: "plain", halo: false, price: 4980 }, { collection: "engagement" }),
  P("MA-ER-002", "Solenna Oval Halo", "ring", { shape: "oval", carat: 2, origin: "lab", colour: "F", clarity: "VS2", cut: "Excellent", metal: "18y", setting: "four", band: "pave", halo: true, price: 7450 }, { collection: "engagement" }),
  P("MA-ER-003", "Halveth Emerald", "ring", { shape: "emerald", carat: 1.2, origin: "natural", colour: "G", clarity: "VVS2", cut: "Excellent", metal: "pt", setting: "six", band: "plain", halo: false, price: 11900 }, { collection: "engagement" }),
  P("MA-ER-004", "Rosavel Cushion Pavé", "ring", { shape: "cushion", carat: 1, origin: "natural", colour: "F", clarity: "VS1", cut: "Excellent", metal: "18r", setting: "four", band: "pave", halo: false, price: 8650 }, { collection: "engagement" }),
  P("MA-ER-005", "Morrowen Pear", "ring", { shape: "pear", carat: 1.8, origin: "lab", colour: "E", clarity: "VS1", cut: "Excellent", metal: "14w", setting: "six", band: "plain", halo: false, price: 4320 }, { collection: "engagement" }),
  P("MA-ER-006", "Quintelle Princess Knife-Edge", "ring", { shape: "princess", carat: .9, origin: "natural", colour: "G", clarity: "SI1", cut: "Very Good", metal: "18w", setting: "four", band: "knife", halo: false, price: 5480 }, { collection: "engagement" }),
  P("MA-NK-007", "Solitaire Pendant", "pendant", { shape: "round", carat: 1, origin: "lab", colour: "F", clarity: "VS2", cut: "Ideal", metal: "14y", setting: "four", halo: false, price: 1890 }, { collection: "necklaces" }),
  P("MA-NK-008", "Pear Halo Pendant", "pendant", { shape: "pear", carat: 1.5, origin: "lab", colour: "E", clarity: "VS1", cut: "Excellent", metal: "18w", setting: "four", halo: true, price: 3640 }, { collection: "necklaces" }),
  P("MA-EA-009", "Classic Studs", "earrings", { shape: "round", carat: .75, origin: "lab", colour: "F", clarity: "VS1", cut: "Ideal", metal: "pt", setting: "four", halo: false, price: 2480, pair: true }, { collection: "earrings" }),
  P("MA-NK-010", "Canary Radiant Bezel Pendant", "pendant", { shape: "radiant", carat: 2, origin: "natural", fancy: "yellow", colour: null, clarity: "VS2", cut: "Excellent", metal: "18y", setting: "bezel", halo: false, price: 15800 }, { collection: "necklaces" }),
];
const W = (id, name, o) => P(id, name, "watch", { shape: "round", origin: "natural", colour: "F", clarity: "VS", cut: "Excellent", setting: "bezel", halo: false, movement: "Automatic (sample specification)", water: "50 m", strap: "bracelet", ...o }, { collection: "watches" });
BASE.push(
  W("MA-WA-011", "Ondrevie Automatic 40", { metal: "st", caseMm: 40, carat: 0, dial: "#0f1a2e", dialHi: "#34507a", dialName: "Sunray midnight blue", water: "100 m", price: 3950 }),
  W("MA-WA-012", "Diamond Bezel Automatic 36", { metal: "18w", caseMm: 36, carat: 1.1, dial: "#e9e6df", dialHi: "#ffffff", dialName: "Silver opaline", price: 18900 }),
  W("MA-WA-013", "Pavé Rose Lady 32", { metal: "18r", caseMm: 32, carat: 1.6, pave: true, dial: "#3b2a2a", dialHi: "#7a5a55", dialName: "Chocolate with diamond markers", strap: "leather", leather: 0x4a2a1f, water: "30 m", price: 24600 }),
);
// The catalogue of any demonstration store: the same sample designs, renamed and re-priced for that business.
export function catalogFor(id = "maison-aurelle") {
  const S = STORES[id] || STORES["maison-aurelle"]; if (S.id === "maison-aurelle") return BASE.map(p => ({ ...p, brand: "ONDREVIE" }));
  return BASE.map((b, i) => { const p = { ...b }; p.id = p.id.replace(/^MA-/, S.prefix + "-"); p.name = p.name.replace("Ondrevie", S.short).replace("Ondrevie Automatic", S.short + " Automatic"); p.merchant = S.name; p.brand = S.short.toUpperCase(); p.price = Math.round(p.price * S.price / 10) * 10;
    if (S.natural && p.origin === "lab") p.origin = "natural", p.price = Math.round(p.price * 1.6 / 10) * 10;
    if (S.fancy && p.type !== "ring" && p.type !== "watch" && !p.fancy) p.fancy = ["pink", "blue", "champagne"][i % 3], p.colour = null;
    return p; });
}
export const PRODUCTS = catalogFor(STORE_ID);
export const COLLECTIONS = { watches: "Watches", engagement: "Engagement rings", natural: "Natural diamonds", lab: "Laboratory-grown diamonds", necklaces: "Necklaces", earrings: "Earrings" };
export const ZONES = [
  ["welcome", "A", "Entrance and welcome"], ["engagement", "B", "Engagement rings"], ["natural", "C", "Natural diamonds"], ["lab", "D", "Laboratory-grown diamonds"],
  ["necklaces", "E", "Necklaces and earrings"], ["studio", "F", "Custom jewellery studio"], ["light", "G", "Diamond light laboratory"], ["lounge", "H", "Private consultation lounge"], ["checkout", "I", "Checkout and merchant services"],
];

// ---------- local storage ----------
const keyOf = id => "dv-atelier-" + (id === "maison-aurelle" ? "" : id + "-");
// Each store keeps its own data under its own prefix, so one merchant never sees another's enquiries or analytics.
export function storeFor(id = "maison-aurelle") {
  const K = keyOf(id), cat = catalogFor(id);
  const get = (k, d) => { try { const v = localStorage.getItem(K + k); return v ? JSON.parse(v) : d; } catch { return d; } };
  const set = (k, v) => { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch {} };
  return {
  get, set,
  products() { const edits = get("product-edits", {}), added = get("products-added", []); return [...cat.map(p => ({ ...p, ...(edits[p.id] || {}) })), ...added]; },
  saveEdit(id, e) { const all = get("product-edits", {}); all[id] = { ...(all[id] || {}), ...e }; set("product-edits", all); },
  addProduct(p) { set("products-added", [...get("products-added", []), p]); },
  wishlist: () => get("wishlist", []), toggleWish(id) { const w = new Set(get("wishlist", [])); w.has(id) ? w.delete(id) : w.add(id); set("wishlist", [...w]); return w.has(id); },
  recent: () => get("recent", []), viewed(id) { set("recent", [id, ...get("recent", []).filter(x => x !== id)].slice(0, 12)); },
  comparisons: () => get("comparisons", []), saveComparison(ids) { set("comparisons", [{ ids, at: new Date().toISOString() }, ...get("comparisons", [])].slice(0, 10)); },
  consultations: () => get("consultations", []), addConsultation(c) { set("consultations", [...get("consultations", []), { ...c, id: "CON-" + Date.now().toString(36).toUpperCase(), at: new Date().toISOString(), status: "Requested" }]); },
  enquiries: () => get("enquiries", []), addEnquiry(e) { set("enquiries", [...get("enquiries", []), { ...e, id: "Q-" + Date.now().toString(36).toUpperCase(), at: new Date().toISOString() }]); },
  cart: () => get("cart", []), setCart: c => set("cart", c),
  orders: () => get("demo-orders", []), addOrder(o) { set("demo-orders", [...get("demo-orders", []), o]); },
  prefs: () => get("prefs", {}), setPrefs: p => set("prefs", { ...get("prefs", {}), ...p }),
  orderRequests: () => get("order-requests", []), addOrderRequest(o) { const r = { ...o, id: "OR-" + Date.now().toString(36).toUpperCase(), at: new Date().toISOString(), status: "Requested", demo: true }; set("order-requests", [...get("order-requests", []), r]); return r; },
  track(type, data = {}) { const log = get("events", []); log.push({ type, at: Date.now(), session: session(), ...data }); if (log.length > 4000) log.splice(0, log.length - 4000); set("events", log); },
  events: () => get("events", []),
  };
}
export const store = storeFor(STORE_ID);
const get = store.get, set = store.set;
// ---------- event tracking ----------
export const EVENTS = ["store_visit", "zone_visit", "product_view", "interaction_3d", "zoom", "rotate", "comparison", "certificate_view", "wishlist_add", "concierge_message", "enquiry", "consultation_request", "checkout_start", "demo_purchase"];
export function track(type, data = {}) {
  const log = get("events", []); log.push({ type, at: Date.now(), session: session(), ...data }); if (log.length > 4000) log.splice(0, log.length - 4000); set("events", log);
}
export function session() { let s = sessionStorage.getItem("dv-atelier-session"); if (!s) { s = "S" + Date.now().toString(36); try { sessionStorage.setItem("dv-atelier-session", s); } catch {} } return s; }
export const events = () => get("events", []);

// Sample analytics for the dashboard when the merchant chooses to view demonstration data (clearly labelled).
export function sampleEvents() {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, out = [], now = Date.now();
  for (let v = 0; v < 260; v++) {
    const sid = "DEMO" + v, t0 = now - r() * 14 * 864e5, push = (type, extra = {}) => out.push({ type, at: t0 + out.length * 1000, session: sid, ...extra });
    push("store_visit"); const n = 1 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) { const p = PRODUCTS[Math.floor(r() ** 1.3 * PRODUCTS.length)].id; push("product_view", { product: p }); if (r() < .75) push("rotate", { product: p }); if (r() < .5) push("zoom", { product: p }); if (r() < .3) push("certificate_view", { product: p }); }
    if (r() < .28) push("comparison", { kinds: r() < .55 ? "natural-vs-lab" : "same" });
    if (r() < .22) push("wishlist_add"); if (r() < .3) push("concierge_message");
    if (r() < .09) push("enquiry"); if (r() < .07) push("consultation_request"); if (r() < .06) { push("checkout_start"); if (r() < .4) push("demo_purchase"); }
  }
  return out;
}

export function analytics(log) {
  const sessions = new Set(log.map(e => e.session)), count = t => log.filter(e => e.type === t).length;
  const sessWith = t => new Set(log.filter(e => e.type === t).map(e => e.session)).size;
  const metrics = [
    ["Store visits", sessWith("store_visit") || sessions.size], ["Product views", count("product_view")], ["3D interactions", count("rotate") + count("zoom") + count("interaction_3d")],
    ["Comparisons", count("comparison")], ["Wishlist additions", count("wishlist_add")], ["Concierge conversations", sessWith("concierge_message")],
    ["Qualified enquiries", count("enquiry")], ["Consultation bookings", count("consultation_request")], ["Checkout initiations", count("checkout_start")], ["Completed purchases (demo)", count("demo_purchase")],
  ];
  const byProduct = {}; for (const e of log) if (e.product) { const b = (byProduct[e.product] ||= { views: 0, rotate: 0, zoom: 0, cert: 0 }); if (e.type === "product_view") b.views++; if (e.type === "rotate") b.rotate++; if (e.type === "zoom") b.zoom++; if (e.type === "certificate_view") b.cert++; }
  // journey insights: where sessions stop
  const insights = [], S = [...sessions];
  const has = (sid, t) => log.some(e => e.session === sid && e.type === t);
  const inspectNoConsult = S.filter(s => has(s, "zoom") && !has(s, "consultation_request") && !has(s, "enquiry")).length;
  if (inspectNoConsult) insights.push(`${inspectNoConsult} visit${inspectNoConsult > 1 ? "s" : ""} inspected a diamond closely (zoom) but did not request a consultation or send an enquiry. Consider offering the consultation from the close-up view.`);
  const cmpLeave = S.filter(s => log.some(e => e.session === s && e.type === "comparison" && e.kinds === "natural-vs-lab") && !has(s, "enquiry") && !has(s, "consultation_request") && !has(s, "checkout_start")).length;
  if (cmpLeave) insights.push(`${cmpLeave} visit${cmpLeave > 1 ? "s" : ""} compared natural and laboratory-grown diamonds and then left. A short, objective explainer beside the comparison may help.`);
  const certNoCheckout = S.filter(s => has(s, "certificate_view") && !has(s, "checkout_start")).length;
  if (certNoCheckout) insights.push(`${certNoCheckout} visit${certNoCheckout > 1 ? "s" : ""} viewed certification information but did not start checkout. Real laboratory reports for each stone would build more confidence than sample reports.`);
  const top = Object.entries(byProduct).sort((a, b) => b[1].views - a[1].views)[0];
  if (top) { const p = PRODUCTS.find(x => x.id === top[0]); const enq = log.filter(e => e.type === "enquiry" && e.product === top[0]).length; insights.push(`${p ? p.name : top[0]} is the most viewed piece (${top[1].views} views, ${top[1].rotate} rotations) with ${enq} enquir${enq === 1 ? "y" : "ies"}.`); }
  const funnel = [["Visited", sessions.size], ["Viewed a product", sessWith("product_view")], ["Inspected in 3D", new Set(log.filter(e => ["rotate", "zoom", "interaction_3d"].includes(e.type)).map(e => e.session)).size], ["Enquired or booked", new Set(log.filter(e => ["enquiry", "consultation_request"].includes(e.type)).map(e => e.session)).size], ["Started checkout", sessWith("checkout_start")]];
  return { metrics, byProduct, insights, funnel };
}

// ---------- concierge service adapter ----------
// The interface every provider implements: respond({ message, memory, inventory }) -> { text, products?, memory }.
// DemoConcierge runs in the browser with no paid service. ServerConcierge posts to your own backend endpoint
// (which holds any API key server-side) and falls back to the demo when unavailable.
export class DemoConcierge {
  respond({ message, memory = {}, inventory }) {
    const t = message.toLowerCase(), m = { ...memory }, say = [];
    const num = t.match(/\$?\s?(\d[\d,]{2,})\s*(k\b)?/); if (num && /budget|under|below|up to|max|spend|\$/.test(t)) m.budget = Number(num[1].replace(/,/g, "")) * (num[2] ? 1000 : 1);
    if (/engag|propos/.test(t)) m.occasion = "engagement"; else if (/anniversar/.test(t)) m.occasion = "anniversary"; else if (/gift|present|birthday/.test(t)) m.occasion = "gift";
    if (/lab|laboratory|grown/.test(t) && !/natural/.test(t)) m.origin = "lab"; else if (/natural|mined/.test(t) && !/lab/.test(t)) m.origin = "natural";
    for (const s of ["round", "oval", "pear", "emerald", "cushion", "princess", "radiant"]) if (t.includes(s)) m.shape = s;
    if (/platinum/.test(t)) m.metal = "pt"; else if (/rose/.test(t)) m.metal = "r"; else if (/yellow gold|yellow/.test(t)) m.metal = "y"; else if (/white gold/.test(t)) m.metal = "w";
    if (/watch|timepiece/.test(t)) m.type = "watch"; else if (/necklace|pendant/.test(t)) m.type = "pendant"; else if (/earring|stud/.test(t)) m.type = "earrings"; else if (/ring/.test(t)) m.type = "ring";
    if (/classic|simple|timeless/.test(t)) m.style = "classic"; else if (/sparkl|halo|glam/.test(t)) m.style = "sparkle"; else if (/vintage|unique/.test(t)) m.style = "distinctive";
    // explanations
    if (/4c|four c|what (is|are) (cut|colou?r|clarity|carat)|explain/.test(t)) say.push("The 4Cs: carat is weight (1 ct = 0.2 g), not size alone; cut is how well the stone is proportioned and finished, which drives brilliance; colour runs from D (colourless) down the alphabet; clarity grades inclusions from FL/IF down to I. For most people, cut matters most to how a diamond looks.");
    if (/certif|report|gia|igi|grading/.test(t)) say.push("A grading report from an independent laboratory (such as GIA or IGI) documents a stone's grades and measurements. The pieces in this demonstration are samples and have no reports; a real merchant would show each report number so you can check it with the laboratory.");
    if (/differen|vs|versus|compare/.test(t) && /lab|natural/.test(t)) say.push("Laboratory-grown and natural diamonds are the same material, with the same hardness and optical properties. Natural stones formed in the earth over geological time; laboratory-grown stones are made by CVD or HPHT in weeks. Laboratory-grown stones usually cost far less for the same grades; natural stones are rarer. Neither is 'better': it depends on what matters to you.");
    if (/consult|appointment|speak|human|person|call/.test(t)) { say.push("I can arrange a private consultation with a jeweller in the lounge or by video. Use “Book a consultation” and choose a time; this is a sample shop, so the request is saved for the merchant's dashboard and nobody is contacted."); m.offeredConsult = true; }
    // recommendations
    let pool = inventory.filter(p => (!m.type || p.type === m.type) && (!m.origin || p.origin === m.origin) && (!m.shape || p.shape === m.shape) && (!m.metal || p.metal.includes(m.metal)) && (!m.budget || p.price <= m.budget));
    if (m.style === "sparkle") pool.sort((a, b) => (b.halo ? 1 : 0) + (b.band === "pave" ? 1 : 0) - (a.halo ? 1 : 0) - (a.band === "pave" ? 1 : 0));
    const askNext = m.type === "watch" ? (!m.budget ? "Is there a budget you'd like me to stay within for the watch?" : null) : !m.occasion ? "What are you shopping for: an engagement ring, an anniversary piece or a gift?" : !m.origin ? "Do you have a preference between natural and laboratory-grown diamonds? I can explain the difference." : !m.budget ? "Is there a budget you'd like me to stay within? You don't have to say." : !m.shape && m.type !== "earrings" ? "Any diamond shape you love: round, oval, pear, emerald, cushion or princess?" : null;
    const wantsRecs = !say.length || /show|recommend|suggest|find|looking|want|need|ring|necklace|pendant|earring|budget|under/.test(t);
    let products = [];
    if (wantsRecs && (m.occasion || m.type || m.origin || m.budget || m.shape)) {
      products = pool.slice(0, 3);
      if (products.length) say.push(`From the sample collection, these fit what you've told me${m.budget ? ` and stay within $${m.budget.toLocaleString("en-US")}` : ""}. Prices shown are placeholders from a sample shop.`);
      else say.push(`Nothing in the sample collection matches all of that${m.budget ? ` within $${m.budget.toLocaleString("en-US")}` : ""}. I won't stretch your budget: we could look at a smaller carat, laboratory-grown, or another shape.`);
    }
    if (!say.length) say.push("Welcome to Maison Ondrevie. I'm the Diamond Concierge. I'm here to help, not to hurry you.");
    if (askNext && products.length < 3) say.push(askNext);
    else if (products.length && !m.offeredConsult) say.push("Would you like to compare these side by side, or book a private consultation?");
    return { text: say.join(" "), products, memory: m };
  }
}
export class ServerConcierge {
  constructor(endpoint, fallback = new DemoConcierge()) { this.endpoint = endpoint; this.fallback = fallback; }
  async respond(req) {
    try { const r = await fetch(this.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: req.message, memory: req.memory, inventory: req.inventory.map(p => ({ id: p.id, name: p.name, type: p.type, price: p.price, shape: p.shape, carat: p.carat, origin: p.origin, metal: p.metal, sample: p.sample })) }) }); if (!r.ok) throw 0; const j = await r.json(); return { ...j, products: (j.productIds || []).map(id => req.inventory.find(p => p.id === id)).filter(Boolean) }; }
    catch { return this.fallback.respond(req); }
  }
}
