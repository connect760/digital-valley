// The ten physics demonstrations. Every number shown is calculated here, in the page, from the formula named
// beside it; none comes from the AI. Each demo is mount(el, used) and returns a stop() function.
import { fmt } from "./calc.js";

const TAU = Math.PI * 2, GOLD = "#b8862f", INK = "#2f271d", TEAL = "#17635e", ROSE = "#b5523b";
function frame(el, title, intro, formula) {
  el.innerHTML = `<div class="demo"><p>${intro}</p><canvas width="800" height="500" role="img" aria-label="${title}"></canvas><div class="ctl"></div><div class="out"><span class="label l-calc">Calculated</span><span class="res"></span><br><small>${formula}</small></div></div>`;
  const c = el.querySelector("canvas"), g = c.getContext("2d"), ctl = el.querySelector(".ctl"), res = el.querySelector(".res");
  return { c, g, ctl, res, W: 800, H: 500 };
}
function slider(ctl, label, min, max, step, val, unit, on) {
  const id = "s" + Math.random().toString(36).slice(2, 8);
  ctl.insertAdjacentHTML("beforeend", `<label for="${id}">${label}</label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"><output for="${id}"></output>`);
  const i = ctl.querySelector("#" + id), o = i.nextElementSibling;
  const read = () => { o.textContent = (+i.value).toLocaleString("en-US", { maximumFractionDigits: 3 }) + (unit ? " " + unit : ""); return +i.value; };
  i.addEventListener("input", () => { read(); on(); }); read();
  return () => +i.value;
}
function select(ctl, label, opts, on) {
  const id = "p" + Math.random().toString(36).slice(2, 8);
  ctl.insertAdjacentHTML("beforeend", `<label for="${id}">${label}</label><select id="${id}">${opts.map((o, k) => `<option value="${k}">${o[0]}</option>`).join("")}</select><span></span>`);
  const s = ctl.querySelector("#" + id); s.addEventListener("change", on); return () => opts[+s.value];
}
function loop(draw) { let on = true, t0 = performance.now(); const f = t => { if (!on) return; draw((t - t0) / 1000); requestAnimationFrame(f); }; requestAnimationFrame(f); return () => { on = false; }; }
function bg(g, W, H) { g.clearRect(0, 0, W, H); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#fffdf8"); gr.addColorStop(1, "#f4ecda"); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
function text(g, s, x, y, size = 20, color = INK, align = "left") { g.fillStyle = color; g.font = `${size}px Inter, system-ui, sans-serif`; g.textAlign = align; g.fillText(s, x, y); }
const once = (used) => { let done = false; return () => { if (!done) { done = true; used(); } }; };

export const DEMOS = {
  solenoid: { title: "Henry's electromagnet", mount(el, used) {
    const d = frame(el, "A coil of wire carrying a current, with its magnetic field", "Wind more turns or push more current, and the field inside the coil grows. Henry made his magnets strong by winding many turns of insulated wire.", "Field inside a long coil: B = μ₀ N I / L, with μ₀ = 4π × 10⁻⁷ T·m/A.");
    const u = once(used), N = slider(d.ctl, "Turns N", 10, 2000, 10, 400, "", u), I = slider(d.ctl, "Current I", 0.1, 5, 0.1, 1.5, "A", u), L = slider(d.ctl, "Length L", 5, 50, 1, 20, "cm", u);
    return loop(t => { const { g, W, H } = d; bg(g, W, H); const B = 4e-7 * Math.PI * N() * I() / (L() / 100); d.res.textContent = `B = ${fmt(B * 1000, 4)} mT`;
      const len = 120 + L() * 9, x0 = (W - len) / 2, turns = Math.min(60, Math.round(N() / 25) + 4), k = Math.min(1, B * 60);
      for (let j = 0; j < 7; j++) { const y = 250 + (j - 3) * 26; g.strokeStyle = `rgba(23,99,94,${0.15 + 0.6 * k})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 - 70, y); g.bezierCurveTo(x0 - 20, y, x0, y, x0 + len / 2, y); g.bezierCurveTo(x0 + len, y, x0 + len + 20, y, x0 + len + 70, y); g.stroke();
        const ph = (t * (0.5 + 3 * k) + j * 0.3) % 1; g.fillStyle = TEAL; g.beginPath(); g.arc(x0 - 70 + ph * (len + 140), y, 3, 0, TAU); g.fill(); }
      for (let j = 0; j < turns; j++) { const x = x0 + (j + .5) * len / turns; g.strokeStyle = GOLD; g.lineWidth = 4; g.beginPath(); g.ellipse(x, 250, 8, 92, 0, 0, TAU); g.stroke(); }
      text(g, "N", x0 - 100, 258, 28, ROSE); text(g, "S", x0 + len + 84, 258, 28, TEAL); text(g, `${N()} turns · ${I()} A`, W / 2, 470, 20, INK, "center"); });
  } },
  gibbs: { title: "Will it happen on its own?", mount(el, used) {
    const d = frame(el, "Gibbs free energy against temperature", "A change happens on its own when ΔG is below zero. Slide the temperature and watch ice melt or water boil at the point where ΔH = TΔS.", "ΔG = ΔH − TΔS. Ice → water: ΔH = +6.01 kJ/mol, ΔS = +22.0 J/(mol·K). Water → steam: ΔH = +40.7 kJ/mol, ΔS = +109 J/(mol·K).");
    const u = once(used), P = select(d.ctl, "Change", [["Melting ice", 6010, 22.0, 200, 350], ["Boiling water", 40700, 109, 300, 450]], () => { u(); }), T = slider(d.ctl, "Temperature T", 200, 450, 1, 260, "K", u);
    return loop(() => { const { g, W, H } = d; bg(g, W, H); const [, dH, dS, a, b] = P(), t = Math.min(b, Math.max(a, T())), G = (dH - t * dS) / 1000, Tc = dH / dS;
      d.res.textContent = `ΔG = ${fmt(G, 3)} kJ/mol at ${t} K: ${G < 0 ? "it happens on its own" : G > 0 ? "it does not happen on its own" : "balanced"} (crossover ${fmt(Tc, 4)} K).`;
      const X = v => 70 + (v - a) / (b - a) * (W - 120), gmin = (dH - b * dS) / 1000, gmax = (dH - a * dS) / 1000, Y = v => 60 + (gmax - v) / (gmax - gmin) * (H - 140);
      g.strokeStyle = "#d8c8a4"; g.beginPath(); g.moveTo(70, Y(0)); g.lineTo(W - 50, Y(0)); g.stroke(); text(g, "ΔG = 0", W - 54, Y(0) - 8, 15, INK, "right");
      g.strokeStyle = GOLD; g.lineWidth = 4; g.beginPath(); g.moveTo(X(a), Y(gmax)); g.lineTo(X(b), Y(gmin)); g.stroke();
      g.fillStyle = G < 0 ? TEAL : ROSE; g.beginPath(); g.arc(X(t), Y(G), 10, 0, TAU); g.fill();
      text(g, `${a} K`, 70, H - 40, 15); text(g, `${b} K`, W - 50, H - 40, 15, INK, "right"); text(g, G < 0 ? "spontaneous" : "not spontaneous", X(t), Y(G) - 18, 17, G < 0 ? TEAL : ROSE, "center"); });
  } },
  interferometer: { title: "Michelson's interferometer", mount(el, used) {
    const d = frame(el, "Interference rings shifting as a mirror moves", "Move one mirror and the rings stream outward. Each ring that passes means the mirror moved half a wavelength: that is how the interferometer measures tiny distances.", "Fringes passed: N = 2d / λ.");
    const u = once(used), Lm = select(d.ctl, "Light", [["Helium-neon, 632.8 nm", 632.8, "#d9473b"], ["Sodium, 589.0 nm", 589, "#e0a21a"], ["Green laser, 532 nm", 532, "#3a9b45"]], u), D = slider(d.ctl, "Mirror moved d", 0, 5000, 10, 1000, "nm", u);
    return loop(() => { const { g, W, H } = d; bg(g, W, H); const [, lam, col] = Lm(), dd = D(), N = 2 * dd / lam; d.res.textContent = `${fmt(N, 4)} fringes have passed for d = ${dd} nm.`;
      const img = g.createImageData(360, 360), cx = 180; for (let y = 0; y < 360; y++) for (let x = 0; x < 360; x++) { const r = Math.hypot(x - cx, y - cx) / 180; if (r > 1) continue; const th = r * 0.12, I = Math.cos(Math.PI * (2 * (dd + 20000) * Math.cos(th)) / lam) ** 2, p = (y * 360 + x) * 4, c = parseInt(col.slice(1), 16);
        img.data[p] = ((c >> 16) & 255) * I + 250 * (1 - I); img.data[p + 1] = ((c >> 8) & 255) * I + 247 * (1 - I); img.data[p + 2] = (c & 255) * I + 238 * (1 - I); img.data[p + 3] = 255; }
      g.putImageData(img, 40, 70); text(g, "Detector view", 220, 460, 17, INK, "center");
      g.strokeStyle = INK; g.lineWidth = 3; const ox = 470; g.beginPath(); g.moveTo(ox, 250); g.lineTo(ox + 200, 250); g.moveTo(ox + 100, 250); g.lineTo(ox + 100, 90); g.stroke(); g.strokeStyle = GOLD; g.lineWidth = 6;
      g.beginPath(); g.moveTo(ox + 210 + dd / 200, 215); g.lineTo(ox + 210 + dd / 200, 285); g.moveTo(ox + 65, 80); g.lineTo(ox + 135, 80); g.moveTo(ox + 80, 270); g.lineTo(ox + 120, 230); g.stroke();
      text(g, "moving mirror", ox + 200, 310, 14); text(g, "fixed mirror", ox + 100, 64, 14, INK, "center"); text(g, "beam splitter", ox + 100, 300, 14, INK, "center"); });
  } },
  compton: { title: "Compton scattering", mount(el, used) {
    const d = frame(el, "An X-ray photon scattering from an electron", "An X-ray hits an electron and bounces off at angle θ. The wider the angle, the more energy it hands to the electron and the longer its wavelength becomes.", "Δλ = (h / mₑc)(1 − cos θ), with h / mₑc = 2.426 pm. Molybdenum Kα X-rays have λ ≈ 71.1 pm.");
    const u = once(used), Th = slider(d.ctl, "Angle θ", 0, 180, 1, 90, "°", u), L0 = slider(d.ctl, "Incoming λ", 20, 150, 0.1, 71.1, "pm", u);
    return loop(t => { const { g, W, H } = d; bg(g, W, H); const th = Th() * Math.PI / 180, dl = 2.426 * (1 - Math.cos(th)), l1 = L0() + dl; d.res.textContent = `Δλ = ${fmt(dl, 4)} pm, so λ′ = ${fmt(l1, 5)} pm (energy kept: ${fmt(L0() / l1 * 100, 4)}%).`;
      const cx = 400, cy = 250; const wave = (x0, y0, ang, len, lam, ph) => { g.beginPath(); for (let s = 0; s <= len; s += 2) { const a = 14 * Math.sin(TAU * (s / (lam * 0.6)) - ph); g.lineTo(x0 + Math.cos(ang) * s - Math.sin(ang) * a, y0 + Math.sin(ang) * s + Math.cos(ang) * a); } g.stroke(); };
      g.strokeStyle = GOLD; g.lineWidth = 3; wave(40, cy, 0, cx - 60, L0(), t * 6); g.strokeStyle = ROSE; wave(cx + 20 * Math.cos(-th), cy + 20 * Math.sin(-th), -th, 300, l1, t * 6);
      g.fillStyle = TEAL; g.beginPath(); g.arc(cx, cy, 14, 0, TAU); g.fill(); text(g, "electron", cx, cy + 40, 15, TEAL, "center"); text(g, `θ = ${Th()}°`, cx + 60, cy - 10, 18);
      g.strokeStyle = "#d8c8a4"; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(cx, cy); g.lineTo(W - 20, cy); g.stroke(); g.setLineDash([]); });
  } },
  cyclotron: { title: "Lawrence's cyclotron", mount(el, used) {
    const d = frame(el, "A particle spiralling outward between two D-shaped electrodes", "The particle circles in the magnetic field and gets a push each time it crosses the gap, so it spirals outward faster and faster, always in step with the same frequency.", "Cyclotron frequency f = qB / 2πm. Energy at radius R: K = q²B²R² / 2m (ignoring relativity).");
    const u = once(used), P = select(d.ctl, "Particle", [["Proton", 1.602e-19, 1.6726e-27], ["Deuteron", 1.602e-19, 3.3436e-27], ["Alpha particle", 3.204e-19, 6.6447e-27]], u), B = slider(d.ctl, "Magnetic field B", 0.1, 2, 0.05, 1.5, "T", u), R = slider(d.ctl, "Radius R", 0.05, 1.5, 0.01, 0.5, "m", u);
    return loop(t => { const { g, W, H } = d; bg(g, W, H); const [, q, m] = P(), f = q * B() / (TAU * m), K = (q * B() * R()) ** 2 / (2 * m) / 1.602e-13; d.res.textContent = `f = ${fmt(f / 1e6, 4)} MHz; energy at R = ${fmt(K, 4)} MeV.`;
      const cx = 400, cy = 250, rmax = 200; g.fillStyle = "rgba(201,160,80,.18)"; g.strokeStyle = GOLD; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 8, cy, rmax, s < 0 ? Math.PI / 2 : -Math.PI / 2, s < 0 ? 3 * Math.PI / 2 : Math.PI / 2); g.closePath(); g.fill(); g.stroke(); }
      const turns = 7, span = (t * 0.35) % 1; g.strokeStyle = TEAL; g.lineWidth = 2; g.beginPath(); let last; for (let a = 0; a <= span * turns * TAU; a += 0.05) { const r = rmax * Math.sqrt(a / (turns * TAU)); last = [cx + r * Math.cos(a), cy + r * Math.sin(a)]; g.lineTo(...last); } g.stroke();
      if (last) { g.fillStyle = ROSE; g.beginPath(); g.arc(...last, 7, 0, TAU); g.fill(); } text(g, "D", cx - 110, cy + 8, 26, GOLD, "center"); text(g, "D", cx + 110, cy + 8, 26, GOLD, "center"); text(g, "magnetic field into the screen", cx, H - 20, 15, INK, "center"); });
  } },
  sun: { title: "How the Sun shines", mount(el, used) {
    const d = frame(el, "The Sun turning mass into light", "Stars fuse hydrogen into helium. Each helium nucleus weighs about 0.7% less than the four protons that made it, and that missing mass becomes energy.", "Mass turned to energy each second: Δm = L / c², with c = 2.998 × 10⁸ m/s. The Sun's luminosity L is 3.828 × 10²⁶ W.");
    const u = once(used), L = slider(d.ctl, "Star's luminosity", 0.1, 10, 0.1, 1, "× Sun", u);
    return loop(t => { const { g, W, H } = d; bg(g, W, H); const Lw = L() * 3.828e26, dm = Lw / 2.998e8 ** 2, h = dm / 0.007; d.res.textContent = `${fmt(dm / 1000, 4)} tonnes of mass become energy each second; about ${fmt(h / 1000, 4)} tonnes of hydrogen fuse.`;
      const r = 70 + 22 * Math.log2(L() + 1), cx = 280, cy = 250, gr = g.createRadialGradient(cx, cy, 10, cx, cy, r * 1.9); gr.addColorStop(0, "#fff6d2"); gr.addColorStop(.45, "#f6c75c"); gr.addColorStop(1, "rgba(246,199,92,0)"); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r * 1.9, 0, TAU); g.fill();
      for (let k = 0; k < 4; k++) { const a = t * 1.3 + k * TAU / 4; g.fillStyle = ROSE; g.beginPath(); g.arc(cx + Math.cos(a) * r * .45, cy + Math.sin(a) * r * .45, 6, 0, TAU); g.fill(); }
      text(g, "4 protons", 560, 190, 20, ROSE); text(g, "→ 1 helium-4 nucleus", 560, 225, 20); text(g, "+ 2 positrons + 2 neutrinos", 560, 260, 18, TEAL); text(g, "+ energy (0.7% of the mass)", 560, 295, 18, GOLD); });
  } },
  shells: { title: "Magic numbers", mount(el, used) {
    const d = frame(el, "Nuclear shells filling with nucleons", "Add protons or neutrons one by one. With Goeppert Mayer's spin–orbit force, the levels group into shells, and a full shell, at a magic number, makes a nucleus unusually stable.", "Levels in order, with room for 2j + 1 nucleons each; shells close at 2, 8, 20, 28, 50, 82 and 126.");
    const LV = [["1s1/2", 2], ["1p3/2", 4], ["1p1/2", 2], ["1d5/2", 6], ["2s1/2", 2], ["1d3/2", 4], ["1f7/2", 8], ["2p3/2", 4], ["1f5/2", 6], ["2p1/2", 2], ["1g9/2", 10], ["1g7/2", 8], ["2d5/2", 6], ["2d3/2", 4], ["3s1/2", 2], ["1h11/2", 12], ["1h9/2", 10], ["2f7/2", 8], ["2f5/2", 6], ["3p3/2", 4], ["3p1/2", 2], ["1i13/2", 14]];
    const MAGIC = [2, 8, 20, 28, 50, 82, 126], u = once(used), N = slider(d.ctl, "Protons or neutrons", 1, 126, 1, 20, "", u);
    return loop(() => { const { g, W, H } = d; bg(g, W, H); const n = N(); let left = n, sum = 0, y = H - 30;
      d.res.textContent = MAGIC.includes(n) ? `${n} is a magic number: the last shell is exactly full.` : `${n}: next magic number is ${MAGIC.find(m => m > n)}, which needs ${MAGIC.find(m => m > n) - n} more.`;
      LV.forEach(([name, cap], k) => { const fill = Math.max(0, Math.min(cap, left)); left -= fill; sum += cap; y -= 19; g.fillStyle = INK; g.font = "13px Inter, sans-serif"; g.textAlign = "right"; g.fillText(name, 110, y + 5);
        for (let s = 0; s < cap; s++) { g.beginPath(); g.arc(130 + s * 18, y, 6, 0, TAU); g.fillStyle = s < fill ? (k % 2 ? GOLD : TEAL) : "#e9dfc9"; g.fill(); }
        if (MAGIC.includes(sum)) { g.strokeStyle = ROSE; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(120, y - 10); g.lineTo(420, y - 10); g.stroke(); g.setLineDash([]); text(g, "magic " + sum, 430, y - 5, 14, ROSE); } });
      text(g, "Doubly magic examples: helium-4 (2, 2), oxygen-16 (8, 8), calcium-40 (20, 20), lead-208 (82, 126)", W - 20, 30, 14, INK, "right"); });
  } },
  bcs: { title: "Superconductivity", mount(el, used) {
    const d = frame(el, "Resistance of a metal falling to zero below its critical temperature", "Cool a superconductor and at its critical temperature T꜀ its resistance drops to zero, as electrons pair up. BCS theory predicts the size of the energy gap that holds the pairs together.", "BCS at absolute zero: Δ(0) ≈ 1.764 k_B T꜀, with k_B = 8.617 × 10⁻⁵ eV/K. Critical temperatures: aluminium 1.2 K, tin 3.7 K, lead 7.2 K, niobium 9.3 K.");
    const u = once(used), M = select(d.ctl, "Metal", [["Aluminium", 1.2], ["Tin", 3.72], ["Lead", 7.19], ["Niobium", 9.25]], u), T = slider(d.ctl, "Temperature", 0, 15, 0.05, 10, "K", u);
    return loop(() => { const { g, W, H } = d; bg(g, W, H); const [, Tc] = M(), t = T(), gap = 1.764 * 8.617e-5 * Tc * 1000; d.res.textContent = `${t < Tc ? "Superconducting: zero resistance." : "Normal metal: resistance is not zero."} Energy gap Δ(0) ≈ ${fmt(gap, 3)} meV.`;
      const X = v => 80 + v / 15 * (W - 130), R = v => v < Tc ? 0 : 0.3 + 0.02 * v * v / 4, Y = r => H - 70 - r * 220;
      g.strokeStyle = "#d8c8a4"; g.beginPath(); g.moveTo(80, H - 70); g.lineTo(W - 40, H - 70); g.moveTo(80, H - 70); g.lineTo(80, 40); g.stroke(); text(g, "temperature (K)", W - 40, H - 40, 15, INK, "right"); text(g, "resistance", 90, 40, 15);
      g.strokeStyle = GOLD; g.lineWidth = 4; g.beginPath(); for (let v = 0; v <= 15; v += 0.02) g.lineTo(X(v), Y(R(v))); g.stroke(); g.strokeStyle = ROSE; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(X(Tc), 40); g.lineTo(X(Tc), H - 70); g.stroke(); g.setLineDash([]); text(g, "T꜀", X(Tc) + 6, 58, 16, ROSE);
      g.fillStyle = t < Tc ? TEAL : ROSE; g.beginPath(); g.arc(X(t), Y(R(t)), 10, 0, TAU); g.fill(); });
  } },
  parity: { title: "The mirror test", mount(el, used) {
    const d = frame(el, "Electrons emitted from spinning cobalt-60 nuclei, compared with their mirror image", "If nature were mirror-symmetric, electrons would leave aligned nuclei equally up and down. Wu found more going one way. Run the decays and compare the two worlds.", "Illustrative simulation: emission chance ∝ 1 + A cos θ. A = 0 is a mirror-symmetric world; A = −0.4 shows a preference opposite to the spin, as Wu observed (her measured asymmetry depended on the setup).");
    const u = once(used), A = select(d.ctl, "World", [["As observed (A = −0.4, illustrative)", -0.4], ["Mirror-symmetric (A = 0)", 0]], () => { up = dn = 0; u(); });
    let up = 0, dn = 0, parts = [];
    return loop(t => { const { g, W, H } = d; bg(g, W, H); const a = A()[1];
      for (let k = 0; k < 3; k++) { let c; do { c = Math.random() * 2 - 1; } while (Math.random() * (1 + Math.abs(a)) > 1 + a * c); if (c > 0) up++; else dn++; parts.push({ c, s: Math.sqrt(1 - c * c) * (Math.random() < .5 ? -1 : 1), r: 0 }); }
      parts = parts.filter(p => (p.r += 6) < 220); const cx = 400, cy = 250;
      for (const p of parts) { g.fillStyle = p.c > 0 ? TEAL : ROSE; g.beginPath(); g.arc(cx + p.s * p.r, cy - p.c * p.r, 3, 0, TAU); g.fill(); }
      g.fillStyle = GOLD; g.beginPath(); g.arc(cx, cy, 22, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy + 40); g.lineTo(cx, cy - 60); g.lineTo(cx - 8, cy - 48); g.moveTo(cx, cy - 60); g.lineTo(cx + 8, cy - 48); g.stroke(); text(g, "nuclear spin", cx + 14, cy - 50, 14);
      const tot = up + dn || 1; d.res.textContent = `Along the spin: ${fmt(up / tot * 100, 3)}% · against it: ${fmt(dn / tot * 100, 3)}% (${tot.toLocaleString()} simulated decays).`;
      text(g, `${Math.round(up / tot * 100)}% up`, 60, 60, 22, TEAL); text(g, `${Math.round(dn / tot * 100)}% down`, 60, H - 40, 22, ROSE); });
  } },
  paths: { title: "Every path the light could take", mount(el, used) {
    const d = frame(el, "Arrows for many reflection paths adding up", "Light from the source can reflect from any point on the mirror. Give each path an arrow that turns with its length, and add them: the arrows near the middle line up, so that is where the light appears to reflect.", "Each path's arrow turns by 2π L / λ. The light's chance is the square of the total arrow's length. Uncover only an edge strip to see the arrows cancel.");
    const u = once(used), Lam = slider(d.ctl, "Wavelength", 8, 40, 1, 18, "px", u), From = slider(d.ctl, "Mirror uncovered from", 0, 90, 1, 0, "%", u), To = slider(d.ctl, "…to", 10, 100, 1, 100, "%", u);
    return loop(() => { const { g, W, H } = d; bg(g, W, H); const S = [120, 120], D = [680, 120], my = 330, n = 60, lam = Lam(); let sx = 0, sy = 0; const arrows = [];
      for (let k = 0; k < n; k++) { const x = 60 + k * (W - 120) / (n - 1), on = k / (n - 1) * 100 >= From() && k / (n - 1) * 100 <= To(), L = Math.hypot(x - S[0], my - S[1]) + Math.hypot(D[0] - x, my - D[1]), ph = TAU * L / lam;
        if (on) { sx += Math.cos(ph); sy += Math.sin(ph); g.strokeStyle = "rgba(184,134,47,.18)"; g.beginPath(); g.moveTo(...S); g.lineTo(x, my); g.lineTo(...D); g.stroke(); } arrows.push([x, ph, on]); }
      g.fillStyle = "#cfc2a6"; g.fillRect(40, my, W - 80, 8); for (const [x, ph, on] of arrows) { if (!on) continue; g.strokeStyle = TEAL; g.lineWidth = 2; g.beginPath(); g.moveTo(x, my + 30); g.lineTo(x + 10 * Math.cos(ph), my + 30 + 10 * Math.sin(ph)); g.stroke(); }
      g.fillStyle = GOLD; g.beginPath(); g.arc(...S, 10, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(...D, 10, 0, TAU); g.fill(); text(g, "source", S[0], S[1] - 18, 14, INK, "center"); text(g, "detector", D[0], D[1] - 18, 14, INK, "center");
      const ox = 400, oy = 440; let x = ox - sx * 3, y = oy - sy * 3; g.strokeStyle = ROSE; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + sx * 6, y + sy * 6); g.stroke(); text(g, "total arrow", ox + 120, oy + 6, 15, ROSE);
      d.res.textContent = `Total arrow length ${fmt(Math.hypot(sx, sy), 3)} (from ${arrows.filter(a => a[2]).length} paths); relative chance ${fmt(sx * sx + sy * sy, 3)}.`; });
  } },
};
