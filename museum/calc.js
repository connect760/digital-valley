// A small, safe calculator. It never uses eval. Results it gives are labelled "Calculated" in the museum,
// so visitors can tell them apart from AI suggestions.
const FN = { sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, ln: Math.log, log: Math.log10, exp: Math.exp, abs: Math.abs };
const CONST = { pi: Math.PI, e: Math.E };

export function calculate(text) {
  const src = String(text).replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/\s+/g, "").toLowerCase();
  if (!src || src.length > 120 || !/[0-9]/.test(src) || !/^[0-9a-z.+\-*/^()e,]+$/.test(src) || !/[+\-*/^(]/.test(src.replace(/^-/, ""))) return null;
  let i = 0;
  const peek = () => src[i], eat = c => (src[i] === c ? (i++, true) : false);
  function num() {
    const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(src.slice(i));
    if (!m) return null; i += m[0].length; return parseFloat(m[0]);
  }
  function atom() {
    if (eat("(")) { const v = add(); if (!eat(")")) throw Error("bracket"); return v; }
    if (eat("-")) return -atom();
    if (eat("+")) return atom();
    const w = /^[a-z]+/.exec(src.slice(i));
    if (w && !/^e\d/.test(src.slice(i))) {
      const name = w[0]; i += name.length;
      if (name in CONST) return CONST[name];
      if (name in FN) { if (!eat("(")) throw Error("call"); const v = add(); if (!eat(")")) throw Error("bracket"); return FN[name](v); }
      throw Error("name");
    }
    const n = num(); if (n === null) throw Error("number"); return n;
  }
  function pow() { const b = atom(); return eat("^") ? Math.pow(b, pow()) : b; }
  function mul() { let v = pow(); for (;;) { if (eat("*")) v *= pow(); else if (eat("/")) v /= pow(); else return v; } }
  function add() { let v = mul(); for (;;) { if (eat("+")) v += mul(); else if (eat("-")) v -= mul(); else return v; } }
  try { const v = add(); if (i !== src.length || !Number.isFinite(v)) return null; return v; } catch { return null; }
}

export function fmt(v, digits = 4) {
  if (!Number.isFinite(v)) return "—";
  const a = Math.abs(v);
  if (a !== 0 && (a < 1e-3 || a >= 1e6)) return v.toExponential(digits - 1).replace("e", " × 10^").replace("^+", "^");
  return Number(v.toPrecision(digits)).toLocaleString("en-US", { maximumFractionDigits: 6 });
}
