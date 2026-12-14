// Sample diamond inventory for Maison Ondrevie, the invented Fifth Avenue jeweller.
// These stones do not exist: grades, measurements and prices are generated to demonstrate the shopping
// experience. No stone has a laboratory report; a real merchant's listing would show its GIA or IGI report number.
import { rng } from "./nyc-fifth.js";

export const SHAPE_KEYS = ["round", "princess", "cushion", "emerald", "marquise", "oval", "radiant", "pear", "asscher", "heart"];
export const COLOUR_SCALE = ["L", "K", "J", "I", "H", "G", "F", "E", "D"];
export const CLARITY_SCALE = ["I1", "SI2", "SI1", "VS2", "VS1", "VVS2", "VVS1", "FL/IF"];
export const CUT_SCALE = ["Good", "Very Good", "Excellent", "Ideal"];
export const POLISH_SCALE = ["Good", "Very Good", "Excellent"];
export const FANCY_NAMES = { pink: "Fancy pink", blue: "Fancy blue", yellow: "Fancy intense yellow", champagne: "Fancy champagne" };
const LW = { round: [1, 1.01], princess: [1, 1.04], cushion: [1, 1.12], emerald: [1.3, 1.5], marquise: [1.85, 2.1], oval: [1.33, 1.5], radiant: [1.15, 1.35], pear: [1.5, 1.7], asscher: [1, 1.04], heart: [.95, 1.05] };
const SPREAD = { round: 6.45, princess: 5.5, cushion: 5.8, emerald: 5.0, marquise: 4.6, oval: 5.3, radiant: 5.3, pear: 5.0, asscher: 5.4, heart: 6.2 }; // width (mm) of a 1 ct stone

export function priceOfStone(d) {
  const c = d.carat, ci = COLOUR_SCALE.indexOf(d.colour), qi = CLARITY_SCALE.indexOf(d.clarity), cu = CUT_SCALE.indexOf(d.cut === "Not graded" ? "Excellent" : d.cut);
  let p = d.origin === "natural" ? 5400 * c ** 1.95 : 620 * c ** 1.5;
  p *= (.72 + ci * .07) * (.7 + qi * .075) * (.9 + cu * .05) * (d.shape === "round" ? 1.15 : 1);
  if (d.fancy) p *= d.origin === "natural" ? (d.fancy === "pink" || d.fancy === "blue" ? 9 : 2.2) : 1.6;
  return Math.max(150, Math.round(p / 10) * 10);
}

export function inventory(count = 180) {
  const r = rng(4242), pick = a => a[Math.floor(r() * a.length)], out = [];
  for (let i = 0; i < count; i++) {
    const kind = r(), origin = kind < .5 ? "lab" : kind < .86 ? "natural" : "lab";
    const fancy = kind >= .86 ? pick(["pink", "blue", "yellow", "champagne"]) : null;
    const shape = i < 10 ? SHAPE_KEYS[i] : r() < .32 ? "round" : pick(SHAPE_KEYS);
    const carat = Math.round((origin === "natural" ? .3 + r() ** 1.8 * 3.2 : .35 + r() ** 1.5 * 4.6) * 100) / 100;
    const colour = fancy ? null : COLOUR_SCALE[Math.min(8, Math.floor(r() ** .7 * 9))];
    const clarity = CLARITY_SCALE[Math.min(7, Math.floor(r() ** .8 * 8))];
    const cut = shape === "round" ? CUT_SCALE[Math.min(3, Math.floor(r() ** .5 * 4))] : "Not graded";
    const polish = POLISH_SCALE[Math.min(2, Math.floor(r() ** .45 * 3))], symmetry = POLISH_SCALE[Math.min(2, Math.floor(r() ** .5 * 3))];
    const lw = Math.round((LW[shape][0] + r() * (LW[shape][1] - LW[shape][0])) * 100) / 100;
    const width = SPREAD[shape] * Math.cbrt(carat) / Math.sqrt(lw) * Math.sqrt(LW[shape][0] || 1), length = width * lw;
    const depthPct = Math.round((shape === "round" ? 60 + r() * 3 : 62 + r() * 8) * 10) / 10, tablePct = Math.round((shape === "round" ? 54 + r() * 4 : 58 + r() * 9) * 10) / 10;
    const d = {
      sku: `MA-${String(10001 + i)}`, shape, carat, origin, fancy, colour, clarity, cut, polish, symmetry,
      fluorescence: origin === "lab" ? "None" : pick(["None", "None", "Faint", "Medium"]),
      lw, length: +length.toFixed(2), width: +width.toFixed(2), depth: +(width * depthPct / 100).toFixed(2), depthPct, tablePct,
      girdle: pick(["Thin to medium", "Medium", "Medium to slightly thick"]), culet: "None",
      growth: origin === "lab" ? pick(["CVD", "HPHT"]) : null, shipsIn: pick(["In the showroom", "3–5 business days", "7–10 business days"]),
    };
    d.price = priceOfStone(d);
    out.push(d);
  }
  return out;
}
export const SHAPE_NAMES = { round: "Round", princess: "Princess", cushion: "Cushion", emerald: "Emerald", marquise: "Marquise", oval: "Oval", radiant: "Radiant", pear: "Pear", asscher: "Asscher", heart: "Heart" };
export const stoneTitle = d => `${d.carat} ct ${SHAPE_NAMES[d.shape]} ${d.fancy ? FANCY_NAMES[d.fancy].toLowerCase() + " " : ""}${d.origin === "lab" ? "lab-grown" : "natural"} diamond`;
