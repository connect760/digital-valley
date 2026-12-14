// Fifth Avenue shop catalogue for the MVP.
// Every merchant here is an invented placeholder business (not a real brand) so the street can be explored
// before real merchants claim their stores. Prices are placeholders; availability is never shown as verified
// and there is no checkout until a merchant connects its own checkout link in the merchant dashboard.

export const CATEGORIES = {
  fashion: "Fashion and clothing",
  accessories: "Luxury accessories",
  jewellery: "Jewellery and watches",
  beauty: "Cosmetics and beauty",
  tech: "Electronics",
  shoes: "Shoes",
  department: "Department store",
  lifestyle: "Luxury lifestyle",
};
export const CAT_SHORT = { fashion: "Fashion", accessories: "Accessories", jewellery: "Jewellery & watches", beauty: "Beauty", tech: "Electronics", shoes: "Shoes", department: "Department store", lifestyle: "Lifestyle" };

const P = (name, price, desc, colour) => ({ name, price, desc, colour });
const ITEMS = {
  fashion: [P("Double-breasted wool coat", 1450, "Camel wool and cashmere, hand-finished lapels, horn buttons.", "#c9a77c"), P("Silk evening dress", 2200, "Bias-cut silk satin with a cowl neckline.", "#7a1f2b"), P("Tailored navy suit", 1890, "Super 130s wool, half-canvas construction.", "#1f2a44"), P("Cashmere roll-neck", 640, "Two-ply Mongolian cashmere.", "#e8e2d6"), P("Pleated midi skirt", 520, "Fluid crepe with knife pleats.", "#3f5e4a"), P("Linen summer shirt", 290, "Garment-washed Irish linen.", "#f2efe8")],
  accessories: [P("Structured leather tote", 1980, "Calfskin with a suede lining and brass feet.", "#5a3b2a"), P("Quilted shoulder bag", 2450, "Lambskin with a chain strap.", "#121417"), P("Silk scarf, 90 cm", 395, "Hand-rolled edges, printed twill.", "#d9a640"), P("Leather card holder", 240, "Six slots, saddle-stitched.", "#7a1420"), P("Aviator sunglasses", 480, "Titanium frame, polarised lenses.", "#c8ccd2"), P("Weekend duffle", 2600, "Grained leather, detachable strap.", "#3b2f2a")],
  jewellery: [P("Diamond pendant necklace", 6800, "0.75 ct round brilliant in 18k white gold.", "#e5e7ea"), P("Gold link bracelet", 3900, "18k yellow gold, polished links.", "#d4af37"), P("Sapphire drop earrings", 5200, "Ceylon sapphires with pavé diamonds.", "#3f7fc4"), P("Automatic dress watch", 9400, "38 mm steel case, sapphire crystal, 70-hour reserve.", "#c8ccd2"), P("Pearl strand", 2800, "Akoya pearls, 7–7.5 mm.", "#f4f1ea"), P("Signet ring", 1650, "Solid 18k gold, engravable.", "#d4af37")],
  beauty: [P("Eau de parfum, 100 ml", 245, "Neroli, iris and white musk.", "#f4c9b5"), P("Renewal night cream", 180, "Peptides and squalane.", "#e8e2d6"), P("Satin lipstick", 48, "Long-wear, twelve shades.", "#b3243a"), P("Vitamin C serum", 120, "15% ascorbic acid, airless pump.", "#f0b400"), P("Silk-touch foundation", 72, "Buildable, 30 shades.", "#d8b49a"), P("Candle and diffuser set", 150, "Fig leaf and cedar.", "#b59ad9")],
  tech: [P("Ultrabook 14-inch", 1899, "OLED display, 32 GB memory, 1 TB storage.", "#15171a"), P("Noise-cancelling headphones", 449, "40-hour battery, spatial audio.", "#e8e8e6"), P("Smartphone Pro", 1199, "6.3-inch display, triple camera.", "#2b3c55"), P("Smartwatch", 399, "ECG, GPS, seven-day battery.", "#121417"), P("Wireless speaker", 349, "360° sound, room calibration.", "#6b6f75"), P("Tablet 11-inch", 899, "120 Hz display, pencil support.", "#c8ccd2")],
  shoes: [P("Leather Oxford", 690, "Goodyear-welted calf, leather sole.", "#3b2416"), P("Suede loafer", 560, "Unlined suede, rubber pebble sole.", "#8a6a4a"), P("Stiletto pump, 100 mm", 780, "Patent leather, pointed toe.", "#121417"), P("White leather sneaker", 420, "Margom sole, Italian calf.", "#f4f4f2"), P("Chelsea boot", 750, "Elastic gusset, crepe sole.", "#2a1d17"), P("Ballet flat", 495, "Lambskin, bow detail.", "#d9a7a0")],
  department: [P("Cashmere throw", 890, "Woven in Scotland, fringed edges.", "#c9b79c"), P("Crystal tumbler set", 340, "Four hand-cut tumblers.", "#dfefff"), P("Men's leather belt", 260, "Reversible, palladium buckle.", "#2a1d17"), P("Women's trench coat", 1650, "Cotton gabardine, storm flap.", "#c9a77c"), P("Fragrance discovery set", 95, "Eight 2 ml vials.", "#f4c9b5"), P("Kids' wool coat", 320, "Double-faced wool.", "#7a1f2b")],
  lifestyle: [P("Porcelain vase", 780, "Hand-thrown, celadon glaze.", "#a9c4b5"), P("Leather-bound journal", 140, "Refillable, A5.", "#7a1420"), P("Marble chess set", 1200, "Carrara and Nero Marquina.", "#e8e6e0"), P("Silver candle holders", 560, "Sterling silver, pair.", "#e5e7ea"), P("Travel trunk", 4800, "Canvas and leather, brass hardware.", "#5a3b2a"), P("Fountain pen", 690, "18k gold nib, resin body.", "#121417")],
};

// Placeholder merchants. Names are invented; any resemblance to a real business is unintended.
export const MERCHANTS = [
  { id: "maison-aurelle", name: "Maison Ondrevie", cat: "jewellery", bg: "#111418", fg: "#e9d8a6", tagline: "Diamonds and fine jewellery" },
  { id: "northline", name: "Varnholt Atelier", cat: "fashion", bg: "#f4f1ea", fg: "#1b1b1b", tagline: "Tailoring and ready-to-wear" },
  { id: "orbis", name: "Quellix Devices", cat: "tech", bg: "#0b2545", fg: "#ffffff", tagline: "Computers, phones and sound" },
  { id: "lumen-lark", name: "Brisolde & Fenn", cat: "beauty", bg: "#f7e6e0", fg: "#6b2f3a", tagline: "Skincare and fragrance" },
  { id: "halden-vale", name: "Thornquill & Ashe", cat: "accessories", bg: "#0f3d2e", fg: "#e9d8a6", tagline: "Leather goods" },
  { id: "ostara", name: "Zevrina Studio", cat: "fashion", bg: "#7a1420", fg: "#f7efe3", tagline: "Eveningwear" },
  { id: "kenward", name: "Dallowmere & Sons", cat: "shoes", bg: "#22313f", fg: "#f2efe8", tagline: "Shoemakers" },
  { id: "celeste", name: "Horlavine Fine Watches", cat: "jewellery", bg: "#f2efe8", fg: "#22313f", tagline: "Watches and clocks" },
  { id: "harrowgate", name: "Corvallen", cat: "department", bg: "#1c1c1f", fg: "#d9b46a", tagline: "Department store" },
  { id: "verbena", name: "Elvarine", cat: "beauty", bg: "#e8efe6", fg: "#2f4f3f", tagline: "Botanical beauty" },
  { id: "brightway", name: "Sonoveld Audio", cat: "tech", bg: "#2b2b2b", fg: "#ffd36b", tagline: "Hi-fi and headphones" },
  { id: "isola", name: "Casavrell Home", cat: "lifestyle", bg: "#efe9df", fg: "#3b2f2a", tagline: "Objects for the home" },
  { id: "rivoli", name: "Pellanova Calzature", cat: "shoes", bg: "#5a3b2a", fg: "#f4efe4", tagline: "Italian shoes" },
  { id: "atlas-thread", name: "Marrowind & Thread", cat: "fashion", bg: "#22313f", fg: "#f2efe8", tagline: "Menswear" },
  { id: "saffron", name: "Zinnaveth", cat: "accessories", bg: "#fff7ea", fg: "#a3521d", tagline: "Bags and scarves" },
  { id: "meridian", name: "Quenwick & Co.", cat: "lifestyle", bg: "#0f2340", fg: "#e9d8a6", tagline: "Writing, travel and games" },
  { id: "pixelwood", name: "Glimmerkell", cat: "tech", bg: "#1c1c1f", fg: "#7fd1ff", tagline: "Smart home" },
];

export function productsFor(m) {
  if (m.products && m.products.length) return m.products;
  return ITEMS[m.cat].map((p, i) => ({ id: `${m.id}-${i + 1}`, ...p, merchant: m.name, merchantId: m.id, cat: m.cat, availability: null, checkoutUrl: null, sample: true }));
}

// Merchant changes made in the dashboard (kept in this browser until a backend is connected).
const KEY = "dv-5a-merchant-claims";
export function loadClaims() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
export function saveClaims(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} }

// Simple, transparent shopping guide: matches what the visitor types against the catalogue.
// It is a search assistant over the merchant and product data, not a paid AI service.
const SYN = { watch: "jewellery", watches: "jewellery", jewelry: "jewellery", jewellery: "jewellery", ring: "jewellery", necklace: "jewellery", shoe: "shoes", shoes: "shoes", boots: "shoes", sneaker: "shoes", sneakers: "shoes", cosmetic: "beauty", cosmetics: "beauty", makeup: "beauty", perfume: "beauty", fragrance: "beauty", skincare: "beauty", fashion: "fashion", clothes: "fashion", clothing: "fashion", boutique: "fashion", dress: "fashion", suit: "fashion", bag: "accessories", bags: "accessories", handbag: "accessories", accessories: "accessories", scarf: "accessories", phone: "tech", laptop: "tech", headphones: "tech", electronics: "tech", tech: "tech", department: "department", home: "lifestyle", gift: "lifestyle", lifestyle: "lifestyle", pen: "lifestyle" };
export function guide(query, shops, here) {
  const q = query.toLowerCase().trim(); if (!q) return { text: "Ask me for a kind of shop or product, for example “luxury watches”, “shoe stores” or “nearest cosmetics”.", shops: [], products: [] };
  const words = q.split(/[^a-z0-9&]+/).filter(Boolean);
  const cats = [...new Set(words.map(w => SYN[w]).filter(Boolean))];
  const nearest = /near|closest|nearby/.test(q);
  const compare = /compare|cheaper|cheapest|price/.test(q);
  let sh = shops.filter(s => cats.includes(s.merchant.cat) || words.some(w => w.length > 2 && s.merchant.name.toLowerCase().includes(w)));
  const products = shops.flatMap(s => productsFor(s.merchant).map(p => ({ ...p, shop: s }))).filter(p => (cats.length ? cats.includes(p.cat) : true) && words.some(w => w.length > 2 && (p.name.toLowerCase().includes(w) || p.desc.toLowerCase().includes(w) || SYN[w] === p.cat)));
  if (nearest || sh.length > 1) sh.sort((a, b) => Math.abs(a.unit.zc - here.z) - Math.abs(b.unit.zc - here.z));
  if (compare) products.sort((a, b) => a.price - b.price);
  let text;
  if (!sh.length && !products.length) text = "I couldn't find that on Fifth Avenue yet. Try a category: fashion, accessories, jewellery and watches, beauty, electronics, shoes, department store or lifestyle.";
  else if (compare && products.length) text = `Here are ${Math.min(6, products.length)} matching products, cheapest first. Prices are placeholders until merchants publish their own.`;
  else if (nearest && sh.length) text = `The nearest is ${sh[0].merchant.name}, about ${Math.round(Math.abs(sh[0].unit.zc - here.z))} m ${sh[0].unit.zc < here.z ? "north" : "south"} on the ${sh[0].unit.side === "E" ? "east" : "west"} side. I can walk you there.`;
  else text = `I found ${sh.length} shop${sh.length === 1 ? "" : "s"}${products.length ? ` and ${products.length} product${products.length === 1 ? "" : "s"}` : ""}. Tap one to go there.`;
  return { text, shops: sh.slice(0, 6), products: products.slice(0, 6) };
}

export const money = v => `$${Number(v).toLocaleString("en-US")}`;

// A small product picture drawn on a canvas (no photos are used for placeholder products).
export function productImage(p, size = 320) {
  const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d"), s = size;
  const bg = g.createLinearGradient(0, 0, 0, s); bg.addColorStop(0, "#f7f6f2"); bg.addColorStop(1, "#e7e4dc"); g.fillStyle = bg; g.fillRect(0, 0, s, s);
  g.fillStyle = "rgba(0,0,0,.08)"; g.beginPath(); g.ellipse(s / 2, s * .84, s * .3, s * .05, 0, 0, Math.PI * 2); g.fill();
  const col = p.colour || "#888", dark = "rgba(0,0,0,.22)", L = (x, y) => [x * s, y * s];
  g.fillStyle = col; g.strokeStyle = dark; g.lineWidth = s * .01;
  const path = pts => { g.beginPath(); g.moveTo(...L(...pts[0])); for (const q of pts.slice(1)) g.lineTo(...L(...q)); g.closePath(); g.fill(); g.stroke(); };
  switch (p.cat) {
    case "fashion": case "department": path([[.38, .18], [.62, .18], [.72, .3], [.68, .82], [.32, .82], [.28, .3]]); g.fillStyle = dark; g.fillRect(...L(.49, .2), s * .02, s * .6); break;
    case "accessories": path([[.28, .4], [.72, .4], [.76, .8], [.24, .8]]); g.beginPath(); g.arc(...L(.5, .4), s * .14, Math.PI, 0); g.lineWidth = s * .025; g.stroke(); break;
    case "jewellery": g.beginPath(); g.arc(...L(.5, .45), s * .2, 0, Math.PI * 2); g.lineWidth = s * .03; g.strokeStyle = col; g.stroke(); g.fillStyle = "#cfe6ff"; g.beginPath(); g.moveTo(...L(.5, .6)); g.lineTo(...L(.56, .68)); g.lineTo(...L(.5, .76)); g.lineTo(...L(.44, .68)); g.closePath(); g.fill(); break;
    case "beauty": path([[.4, .35], [.6, .35], [.62, .82], [.38, .82]]); g.fillStyle = "#d4af37"; g.fillRect(...L(.45, .24), s * .1, s * .11); break;
    case "tech": g.fillStyle = "#15171a"; g.fillRect(...L(.24, .28), s * .52, s * .36); g.fillStyle = col === "#15171a" ? "#3b82f6" : col; g.fillRect(...L(.27, .31), s * .46, s * .3); g.fillStyle = "#9aa"; g.fillRect(...L(.18, .64), s * .64, s * .04); break;
    case "shoes": path([[.2, .7], [.2, .55], [.42, .5], [.62, .6], [.82, .64], [.84, .74], [.2, .76]]); break;
    default: g.beginPath(); g.ellipse(...L(.5, .58), s * .16, s * .24, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillRect(...L(.45, .26), s * .1, s * .1);
  }
  return c.toDataURL("image/png");
}
