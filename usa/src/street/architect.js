// Store design assistant: turns a tenant's description into a proposed layout for the selected property.
// Rule-based and local (no paid AI service): it reads the business type, style, materials and features it
// recognises, keeps the property's measured shell unchanged, and explains every choice it made.
// A model provider can later replace parse() behind the same interface.
import { TEMPLATES } from "./properties.js";
import { businessFrom } from "./properties.js";

const NAMES = {
  italian: ["Casa Moda", "Atelier Fiore", "Via Serena"], french: ["Maison Lumière", "Atelier Rive", "Belle Allure"], japanese: ["Kumo Studio", "Hanami", "Shiro"],
  default: { fashion: ["Northbound Atelier", "Linea", "Avenue Row"], jewellery: ["Vaelorin & Stone", "Brilliance House", "The Gilded Hour"], beauty: ["Glow Society", "Petal & Pearl", "Lumen Skin"], tech: ["Nexa", "Circuit Hall", "Lumio"], shoes: ["Stride & Co.", "Heel & Last", "Cobble"], furniture: ["Hearth & Form", "Atelier Maison", "Grainline"], restaurant: ["The Fifth Table", "Avenue Kitchen", "Olivo"], cafe: ["Corner Crema", "Morning Fifth", "Bean & Bloom"], lifestyle: ["Objects of Fifth", "Curio", "Hale & Home"] },
};
const PALETTES = { luxurious: { bg: "#111418", fg: "#e9d8a6" }, minimalist: { bg: "#f4f1ea", fg: "#1b1b1b" }, default: { bg: "#0f2340", fg: "#ffffff" }, green: { bg: "#0f3d2e", fg: "#e9d8a6" }, red: { bg: "#7a1420", fg: "#f7efe3" }, pink: { bg: "#f7e6e0", fg: "#6b2f3a" }, black: { bg: "#111111", fg: "#ffffff" }, white: { bg: "#ffffff", fg: "#111111" }, blue: { bg: "#0b2545", fg: "#ffffff" } };

export function parse(text, prev = {}) {
  const t = text.toLowerCase(), notes = [];
  const o = { ...prev };
  const biz = businessFrom(t) || (/accessor|bag|handbag/.test(t) ? "jewellery" : null);
  if (biz) { o.template = biz; notes.push(`Layout: ${TEMPLATES[biz]}.`); }
  if (!o.template) { o.template = "fashion"; notes.push("Layout: luxury fashion boutique (no business type recognised, so I started there)."); }
  if (/luxur|premium|high[- ]end|elegant|opulent|more luxurious/.test(t)) { o.style = "luxurious"; o.lighting = "premium"; notes.push("Style: luxurious, with warm panelling, gold trims and premium pendant lighting."); }
  if (/minimal|clean|simple|scandi/.test(t)) { o.style = "minimalist"; notes.push("Style: minimalist, white surfaces and a lighter ceiling."); }
  if (/marble/.test(t)) { o.floor = "marble"; notes.push("Floor: polished marble."); }
  else if (/wood|oak|timber|parquet/.test(t)) { o.floor = "oak"; notes.push("Floor: oak planks."); }
  else if (/terrazzo/.test(t)) { o.floor = "terrazzo"; notes.push("Floor: terrazzo."); }
  else if (/concrete|industrial/.test(t)) { o.floor = "polished"; notes.push("Floor: polished concrete."); }
  else if (!o.floor) o.floor = o.style === "luxurious" ? "marble" : o.template === "restaurant" || o.template === "furniture" || o.template === "cafe" ? "oak" : "polished";
  if (/premium lighting|better lighting|brighter|chandelier|pendant/.test(t)) { o.lighting = "premium"; notes.push("Lighting: premium pendants over the sales floor."); }
  if (/fitting room|changing room/.test(t)) { o.fittingRooms = true; notes.push("Added two fitting rooms at the back."); }
  const cnt = t.match(/(\d|two|three|four)\s+(?:jewell?ery\s+)?(?:display\s+)?counters?/); const words = { two: 2, three: 3, four: 4 };
  if (/jewell?ery (display )?counters?/.test(t) || cnt) { o.counters = cnt ? (words[cnt[1]] || +cnt[1]) : 3; notes.push(`Display counters: ${o.counters}.`); }
  for (const c of ["green", "red", "pink", "black", "white", "blue"]) if (new RegExp(`\\b${c}\\b`).test(t)) { Object.assign(o, PALETTES[c]); notes.push(`Storefront and brand wall: ${c}.`); break; }
  if (!o.bg) Object.assign(o, PALETTES[o.style] || PALETTES.default);
  const named = text.match(/(?:called|named)\s+["“]?([A-Za-z0-9&' .-]{2,24})["”]?/);
  if (named) { o.name = named[1].trim(); notes.push(`Name on the brand wall: ${o.name}.`); }
  else if (!o.name || biz) { const nat = ["italian", "french", "japanese"].find(n => t.includes(n)); const list = nat ? NAMES[nat] : NAMES.default[o.template] || NAMES.default.fashion; o.name = list[Math.abs([...t].reduce((a, c) => a + c.charCodeAt(0), 0)) % list.length]; notes.push(`Proposed identity: “${o.name}” (a suggestion; change it any time).`); }
  if (/storefront|shopfront|façade|facade/.test(t)) notes.push("Storefront: the brand colours are applied to the sign and wall; the façade structure is unchanged.");
  return { opts: { mode: "concept", ...o }, notes };
}

export function explain(unit, opts) {
  return `Kept the measured shell: ${unit.frontageM} m frontage, ${unit.depthM} m depth, ${unit.property?.ceilingM || 5.2} m ceiling${unit.floors === 2 ? ", with the lower level" : ""}. Everything inside is a visual concept, not a completed fit-out, and any change to structure would need architectural verification.`;
}
