// Museum of Human Discovery: page logic. Loads data, decides 3D or 2D, and draws every panel.
import { DEMOS } from "./demos.js";
import { ask, startEngine, engineState, cachedQwen } from "./fellow.js";
import { portrait } from "./portrait.js";

const $ = s => document.querySelector(s), esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const QIDS = { henry: "Q157043", gibbs: "Q153243", michelson: "Q127234", compton: "Q127944", lawrence: "Q169577", bethe: "Q155794", mayer: "Q57100", bardeen: "Q949", wu: "Q450317", feynman: "Q39246" }, ROSTER_NAME = { gibbs: "Josiah Willard Gibbs", lawrence: "Ernest Lawrence" };
const store = (() => { try { return JSON.parse(localStorage.getItem("museum-v1") || "{}"); } catch { return {}; } })();
const save = () => { try { localStorage.setItem("museum-v1", JSON.stringify(store)); } catch {} };
store.visited ??= []; store.schools ??= []; store.demos ??= 0; store.badges ??= []; store.briefs ??= [];

let data, scene = null, catalogue = null, stopDemo = null;
const toast = (m) => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("on"), 3200); };

async function boot() {
  const [museum, wing] = await Promise.all([fetch("/museum/data/museum.json").then(r => r.json()), fetch("/museum/data/wing-physics.json").then(r => r.json())]);
  const counts = await fetch("/museum/data/catalogue.json").then(r => r.json()).then(c => { catalogue = c; return c.byWing; }).catch(() => ({}));
  wing.scientists.forEach(s => { s.qid = QIDS[s.id]; s.rosterName = ROSTER_NAME[s.id] || s.name; });
  data = { museum, scientists: wing.scientists, counts };
  window.__museum = { data, store };
  renderFlat(); badges();
  const want2d = new URLSearchParams(location.search).get("mode") === "2d" || store.mode === "2d";
  const gl = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } })();
  const weak = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  if (!gl || want2d || weak) { set2d(true, !gl ? "This device can't show 3D, so here is the text version." : weak && !want2d ? "This looks like a lighter device, so the text version opened. You can switch to 3D at the top." : ""); }
  else await start3d();
  route(); addEventListener("hashchange", route);
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/museum/sw.js", { scope: "/museum/" }).catch(() => {});
}

async function start3d() {
  const { createScene } = await import("./scene.js");
  scene = createScene($("#stage"), data, { open: openAct, where: showWhere, portrait });
  window.__museum.scene = scene;
  const btn = $("#enter"); btn.disabled = false; btn.textContent = "Enter the museum";
  btn.onclick = () => { $("#gate").classList.add("gone"); document.body.classList.remove("gated"); scene.loadAvatar(store.avatar || "m"); scene.goTo("atrium"); earn("enter"); setTimeout(() => $("#hint").style.opacity = 0, 9000); $("#stage").focus(); };
}
$("#enter2d").onclick = () => set2d(true);
$("#mode2d").onclick = () => set2d(!document.body.classList.contains("is2d"));
async function set2d(on, why) {
  document.body.classList.toggle("is2d", on); $("#flat").hidden = !on; $("#mode2d").setAttribute("aria-pressed", on); $("#mode2d").textContent = on ? "3D" : "2D"; $("#mode2d").setAttribute("aria-label", on ? "Switch to the 3D museum" : "Switch to the 2D text version");
  store.mode = on ? "2d" : "3d"; save(); scene?.pause(on);
  if (on) { earn("enter"); if (why) toast(why); $("#flat").focus?.(); }
  else if (!scene) { try { await start3d(); $("#gate").classList.remove("gone"); } catch { toast("3D couldn't start here."); set2d(true); } }
}

function showWhere(w) {
  $("#where").innerHTML = `<small>${esc(w.sub)}</small>${esc(w.name)}`;
  if (w.id && !store.visited.includes(w.id)) { store.visited.push(w.id); save(); if (store.visited.length >= 3) earn("chambers3"); if (store.visited.length >= 10) earn("chambers10"); }
}

// ---------- routing and panels ----------
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (!h) return;
  const [kind, id, tab] = h.split(/[/:]/);
  if (kind === "s") { scene?.goTo("s:" + id); openChamber(id, tab); }
  else if (kind === "w") { scene?.goTo("w:" + id); if (id !== "physics") openWing(id); }
  else if (["arena", "tomorrow", "charter", "map", "missions"].includes(kind)) { if (scene && (kind === "arena" || kind === "tomorrow")) scene.goTo(kind); openAct({ open: kind }); }
}
function openAct(a) {
  if (a.chamber) return openChamber(a.chamber, a.tab);
  if (a.wing) return openWing(a.wing);
  ({ charter: openCharter, arena: openArena, tomorrow: () => openTomorrow(a), map: openMap, missions: openMissions })[a.open]?.();
}
function panel(title, html, after) {
  stopDemo?.(); stopDemo = null;
  $("#panelTitle").textContent = title; $("#panelBody").innerHTML = html; $("#panel").hidden = false; $("#panelBody").scrollTop = 0; after?.($("#panelBody"));
  $("#panelClose").focus({ preventScroll: true });
}
$("#panelClose").onclick = () => { stopDemo?.(); stopDemo = null; $("#panel").hidden = true; if (location.hash) history.replaceState(null, "", location.pathname + location.search); $("#stage").focus?.({ preventScroll: true }); };
addEventListener("keydown", e => { if (e.key === "Escape" && !$("#panel").hidden) $("#panelClose").click(); });
document.addEventListener("click", e => { const b = e.target.closest("[data-open]"); if (b) { e.preventDefault(); openAct({ open: b.dataset.open }); } const j = e.target.closest("[data-go]"); if (j) { e.preventDefault(); jump(j.dataset.go); } });
function jump(where) {
  const [k, id] = where.split(":");
  if (k === "s") { scene?.goTo("s:" + id); openChamber(id); }
  else if (k === "w") { scene?.goTo("w:" + id); if (id === "physics") { $("#panel").hidden = true; toast("Physics wing: walk along the hall to visit each chamber."); if (!scene) location.hash = "physics-list"; } else openWing(id); }
  else if (k === "p") { scene?.goTo(id); if (id === "arena") openArena(); else if (id === "tomorrow") openTomorrow({}); else $("#panel").hidden = true; }
  if (scene) { $("#gate").classList.add("gone"); document.body.classList.remove("gated"); }
}

const LABEL = { record: ["l-src", "Historical record"], ai: ["l-ai", "AI suggestion"], calc: ["l-calc", "Calculated"], guide: ["l-src", "Guided mode"] };
function openChamber(id, tab = "profile") {
  const p = data.scientists.find(s => s.id === id); if (!p) return;
  const tabs = [["profile", "The scientist"], ["school", "School of Thought"], ["fellow", "AI fellow"], ["demo", "Experiment"], ["library", "Library"]];
  panel(p.name, `<div class="tabs" role="tablist">${tabs.map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join("")}</div><div id="tabBody"></div>`, body => {
    body.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { body.querySelectorAll("[data-tab]").forEach(x => x.setAttribute("aria-selected", x === b)); show(b.dataset.tab); });
    show(tab);
  });
  function show(t) {
    stopDemo?.(); stopDemo = null; const el = $("#tabBody");
    if (t === "profile") {
      el.innerHTML = `<div class="head"><div class="portrait" id="pp"><span class="mono">${esc((w => w[0][0] + (w.length > 1 ? w[w.length - 1][0] : ""))(p.name.split(" ").filter(s => /^[A-Z]/.test(s))))}</span></div><div><p class="life">${esc(p.life)} · ${esc(p.field)}</p><p class="kicker">${esc(p.headline)}</p><p style="font-size:14px;color:var(--ink2)">Born ${esc(p.born)}. Died ${esc(p.died)}. ${esc(p.american)}</p></div></div>
        <p id="pcred" class="credit"></p><p>${esc(p.summary)}</p>
        <h3>Timeline</h3><ul class="tl">${p.timeline.map(([y, s]) => `<li><b>${y}</b>${esc(s)}</li>`).join("")}</ul>
        <h3>Major contributions</h3><ul>${p.contributions.map(s => `<li>${esc(s)}</li>`).join("")}</ul>
        ${p.character ? `<h3>Character and working style</h3><p>${esc(p.character)}</p><p class="credit">Documented in published biographies; see the Library.</p>` : ""}
        ${p.context.length ? `<h3>Historical context</h3>${p.context.map(s => `<p class="note">${esc(s)}</p>`).join("")}` : ""}
        <p class="credit" style="margin-top:16px">Biography reviewed 30 December 2026 against the sources in the Library. <a href="#charter" data-open="charter">Charter of Scientific Heritage</a></p>`;
      portrait(p).then(info => { const box = $("#pp"); if (!info || !box) return; box.innerHTML = `<img src="${esc(info.src)}" alt="Portrait of ${esc(p.name)}" referrerpolicy="no-referrer">`; $("#pcred").innerHTML = `Portrait: ${esc(info.author)} · ${esc(info.licence)} · <a href="${esc(info.page)}" target="_blank" rel="noopener">Wikimedia Commons</a>`; });
    } else if (t === "school") {
      if (!store.schools.includes(p.id)) { store.schools.push(p.id); save(); if (store.schools.length >= 3) earn("school"); }
      el.innerHTML = `<span class="label ${p.school.kind === "historical" ? "l-hist" : "l-theme"}">${p.school.kind === "historical" ? "Historical school of thought" : "Digital Valley research theme inspired by " + esc(p.name)}</span>
        <h3 style="margin-top:6px">${esc(p.school.title)}</h3><p>${esc(p.school.text)}</p><h3>Research principles</h3><ul>${p.school.principles.map(s => `<li>${esc(s)}</li>`).join("")}</ul>
        <div class="btns"><a href="/museum/labs/index.html?school=${encodeURIComponent(p.id)}">Enter the 5,000 sq ft research lab · Preview</a></div><h3>Core discoveries</h3><ul>${p.contributions.map(s => `<li>${esc(s)}</li>`).join("")}</ul>
        <p class="note">${p.school.kind === "historical" ? "This school or approach is documented by historians of science." : "Newly established schools are Digital Valley initiatives inspired by these legacies (Charter, Article 3). The principles here summarise how the scientist worked; they are not quotations."}</p>
        <div class="btns"><button class="go" data-tab-go="fellow">Discuss it with the AI fellow</button><a href="/sciencelab/?experiment=${encodeURIComponent(p.lab)}">Open "${esc(p.lab)}" in Digital Science Lab</a></div>`;
      el.querySelector("[data-tab-go]").onclick = () => document.querySelector('[data-tab="fellow"]').click();
    } else if (t === "demo") {
      const d = DEMOS[p.demo]; el.innerHTML = `<h3 style="margin-top:0">${esc(d.title)}</h3><div id="demo"></div><div class="btns"><a class="go" href="/sciencelab/?experiment=${encodeURIComponent(p.lab)}">Continue in Digital Science Lab: ${esc(p.lab)}</a></div><p class="credit">Numbers are calculated in your browser from the formula shown. The Lab link opens a related educational model.</p>`;
      stopDemo = d.mount($("#demo"), () => { store.demos++; save(); if (store.demos >= 3) earn("demo3"); });
    } else if (t === "library") {
      el.innerHTML = `<ul class="lib">${p.library.map(b => `<li><span class="label l-src">${esc(b.kind)}</span><b>${b.u ? `<a href="${esc(b.u)}" target="_blank" rel="noopener">${esc(b.t)}</a>` : esc(b.t)}</b><span>${esc(b.a)}${b.y ? ", " + esc(b.y) : ""}</span></li>`).join("")}</ul>
        <p class="credit">Primary works are listed by their published citation. Linked references were checked on 30 December 2026.</p>`;
    } else if (t === "fellow") fellowTab(el, p);
  }
}

const chats = {};
function fellowTab(el, p) {
  const h = chats[p.id] ??= [];
  el.innerHTML = `<div class="chat"><p class="note"><b>An educational AI interpretation, not ${esc(p.name)}.</b> It explains concepts, discusses ideas, helps you form a hypothesis and suggests literature and experiments. Answers are labelled: <span class="label l-src">Historical record</span><span class="label l-ai">AI suggestion</span><span class="label l-calc">Calculated</span></p>
    <div class="msgs" id="msgs" role="log" aria-live="polite"></div>
    <div class="starters">${p.fellow.starters.map(s => `<button type="button">${esc(s)}</button>`).join("")}</div>
    <form class="ask" id="askf"><label class="sr" for="askq">Ask the AI fellow</label><textarea id="askq" rows="2" maxlength="600" placeholder="Ask a question, share an idea or type a calculation like 2.426*(1-cos(1.2))"></textarea><button>Ask</button></form>
    <p class="engine" id="eng"></p></div>`;
  const msgs = $("#msgs"), add = (cls, html) => { msgs.insertAdjacentHTML("beforeend", `<div class="msg ${cls}">${html}</div>`); msgs.scrollTop = msgs.scrollHeight; };
  add("them", `${esc(p.fellow.greeting)}<small><span class="label l-src">Guide</span>Written for this exhibit.</small>`);
  for (const m of h) { add("me", esc(m.q)); for (const r of m.r) add("them", `${esc(r.text)}<small><span class="label ${LABEL[r.label][0]}">${LABEL[r.label][1]}</span>${esc(r.note)}</small>`); }
  const eng = $("#eng");
  const engLine = async () => { const s = engineState(); if (s.status === "ready") eng.innerHTML = `AI engine on: ${s.kind === "built-in" ? "your browser's built-in model" : "Qwen2.5 0.5B, running on your device"}. Nothing you type leaves your device.`; else if (s.status === "loading") eng.textContent = "Starting the AI engine…"; else { const have = await cachedQwen(); eng.innerHTML = `Guided mode: answers come from the exhibit's checked record. <button type="button" class="plain" id="engOn">${have ? "Turn on the AI engine (already downloaded)" : "Turn on the AI engine (one free download of about 490 MB, shared by every fellow)"}</button>${s.status === "error" ? " The engine couldn't start on this device, so guided mode stays on." : ""}`; $("#engOn").onclick = () => { eng.textContent = "Starting…"; startEngine((f, msg) => { eng.textContent = msg; }).then(engLine).catch(engLine); }; } };
  engLine();
  const go = async q => { q = q.trim(); if (!q) return; $("#askq").value = ""; add("me", esc(q)); earn("ask"); const wait = document.createElement("div"); wait.className = "msg them"; wait.textContent = "Thinking…"; msgs.append(wait);
    let r; try { r = await ask(p, h.map(m => ({ q: m.q, a: (m.r.find(x => x.label === "ai") || m.r[0]).text })), q); } catch { r = [{ label: "guide", text: "The AI engine stopped. Guided answers still work.", note: "Guided mode." }]; }
    wait.remove(); h.push({ q, r }); for (const x of r) add("them", `${esc(x.text)}<small><span class="label ${LABEL[x.label][0]}">${LABEL[x.label][1]}</span>${esc(x.note)}</small>`); };
  el.querySelectorAll(".starters button").forEach(b => b.onclick = () => go(b.textContent));
  $("#askf").onsubmit = e => { e.preventDefault(); go($("#askq").value); };
  $("#askq").onkeydown = e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); go($("#askq").value); } };
}

function openWing(id) {
  const w = data.museum.wings.find(x => x.id === id); if (!w) return;
  if (w.open) return panel(w.name + " wing", physicsList());
  const n = data.counts[id] || 0;
  panel(w.name + " wing", `<p class="kicker">${esc(w.line)}</p><p>This wing opens in a later phase. ${n} scientists from the roster are being reviewed for it. Each name and exhibit appears here only after its identity, sources, image rights and ethics are checked.</p>`);
}
const physicsList = () => `<div class="grid">${data.scientists.map(s => `<button class="card ${store.visited.includes(s.id) ? "done" : ""}" data-go="s:${s.id}"><b>${esc(s.name)}</b><span>${esc(s.life)} · ${esc(s.field)}</span></button>`).join("")}</div>`;

function openArena() {
  panel("Experiment Arena", `<p>Ten hands-on simulations from the Physics wing. Every result is calculated from the formula shown, separately from any AI.</p><div class="grid">${data.scientists.map(s => `<button class="card" data-demo="${s.id}"><b>${esc(DEMOS[s.demo].title)}</b><span>${esc(s.name)}</span></button>`).join("")}</div><div id="arenaDemo" style="margin-top:16px"></div>`, body => {
    body.querySelectorAll("[data-demo]").forEach(b => b.onclick = () => { const s = data.scientists.find(x => x.id === b.dataset.demo); stopDemo?.(); const box = $("#arenaDemo"); box.innerHTML = `<h3>${esc(DEMOS[s.demo].title)}</h3><div></div><div class="btns"><button data-go="s:${s.id}">Visit ${esc(s.name)}'s chamber</button><a href="/sciencelab/?experiment=${encodeURIComponent(s.lab)}">Open in Digital Science Lab</a></div>`; stopDemo = DEMOS[s.demo].mount(box.children[1], () => { store.demos++; save(); if (store.demos >= 3) earn("demo3"); }); box.scrollIntoView({ behavior: "smooth" }); });
  });
}
function openTomorrow(a = {}) {
  const T = data.museum.tomorrow, sci = id => data.scientists.find(s => s.id === id);
  panel("Hall of Tomorrow", `<p>Questions no one has answered yet. Pick one, ask a fellow for help, or launch your own research question.</p>
    ${T.map((q, k) => `<details ${a.q === k ? "open" : ""}><summary><b>${esc(q.q)}</b></summary><p>${esc(q.why)}</p><div class="btns">${q.fellows.map(f => `<button data-go="s:${f}">Ask the ${esc(sci(f).name)} fellow</button>`).join("")}</div></details>`).join("")}
    <h3 id="launch">Launch your own research</h3>
    <form id="brief" class="chat"><label>Your question<textarea name="q" rows="2" required></textarea></label><label>Why it matters<textarea name="why" rows="2"></textarea></label><label>Your hypothesis<textarea name="h" rows="2"></textarea></label><label>How you would test it<textarea name="test" rows="2"></textarea></label><label>What result would prove you wrong<textarea name="wrong" rows="2"></textarea></label>
      <div class="btns"><button class="go">Save on this device</button><button type="button" id="dl">Download as text</button><a href="/sciencelab/">Take it to Digital Science Lab</a></div></form>
    ${store.briefs.length ? `<h3>Your saved research questions</h3><ul>${store.briefs.map(b => `<li>${esc(b.q)}</li>`).join("")}</ul>` : ""}
    <p class="credit">Saved only in this browser. Nothing is sent anywhere.</p>`, body => {
    if (a.launch) body.querySelector("#launch").scrollIntoView();
    const f = body.querySelector("#brief"), read = () => Object.fromEntries(new FormData(f));
    f.onsubmit = e => { e.preventDefault(); store.briefs.push({ ...read(), at: Date.now() }); save(); earn("tomorrow"); toast("Saved on this device."); openTomorrow({}); };
    body.querySelector("#dl").onclick = () => { const b = read(); if (!b.q) return toast("Write your question first."); earn("tomorrow"); const txt = `Research question\n${b.q}\n\nWhy it matters\n${b.why}\n\nHypothesis\n${b.h}\n\nHow I would test it\n${b.test}\n\nWhat would prove me wrong\n${b.wrong}\n\nStarted in the Hall of Tomorrow, Museum of Human Discovery, Planet America.\n`; const u = URL.createObjectURL(new Blob([txt], { type: "text/plain" })); const l = document.createElement("a"); l.href = u; l.download = "my-research-question.txt"; l.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); };
  });
}
function openCharter() {
  const c = data.museum.charter;
  panel("Charter of Scientific Heritage", `<div class="charter"><p class="eyebrow">${esc(c.sub)}</p>${c.articles.map(([h, t]) => `<h3>${esc(h)}</h3><p>${esc(t)}</p>`).join("")}<h3>Our pledge</h3><p class="pledge">${esc(c.pledge)}</p><p style="text-align:center">${c.sign.map(esc).join("<br>")}</p></div>`);
}
function openMap() {
  const W = data.museum.wings;
  panel("Map", `<p>Jump anywhere. In 3D you can also walk: drag to look, click the floor or use W A S D.</p>
    <svg viewBox="-80 -100 240 190" role="img" aria-label="Plan of the museum" style="width:100%;background:#fffdf8;border:1px solid var(--line);border-radius:14px">
      <circle r="30" fill="#f6efe0" stroke="#c69a45"/><circle r="5" fill="#bfe6ff" opacity=".6"/>
      ${W.map((w, k) => { const i = [3, 4, 5, 7, 8, 9, 10, 11, 1, 2][k], a = i * Math.PI / 6, x = Math.sin(a), z = Math.cos(a); return `<g data-go="w:${w.id}" style="cursor:pointer"><line x1="${x * 30}" y1="${z * 30}" x2="${x * (w.open ? 52 : 44)}" y2="${z * (w.open ? 52 : 44)}" stroke="${w.open ? "#c69a45" : "#d8cbb0"}" stroke-width="5"/><text x="${x * 38}" y="${z * 38 + 3}" font-size="6" text-anchor="middle" fill="#2f271d">${esc(w.name.split(" ")[0])}</text></g>`; }).join("")}
      <rect x="52" y="-12" width="67" height="24" fill="#fbf4e4" stroke="#c69a45" data-go="w:physics" style="cursor:pointer"/><text x="85" y="2" font-size="7" text-anchor="middle">Physics wing</text>
      <circle cx="131" cy="0" r="13" fill="#fbf4e4" stroke="#c69a45" data-go="p:arena" style="cursor:pointer"/><text x="131" y="2" font-size="5.5" text-anchor="middle">Arena</text>
      <line x1="0" y1="-30" x2="0" y2="-54" stroke="#c69a45" stroke-width="5"/><circle cx="0" cy="-68" r="16" fill="#fbf4e4" stroke="#c69a45" data-go="p:tomorrow" style="cursor:pointer"/><text x="0" y="-66" font-size="5.5" text-anchor="middle">Hall of Tomorrow</text>
      <line x1="0" y1="30" x2="0" y2="46" stroke="#c69a45" stroke-width="5"/><text x="0" y="56" font-size="6" text-anchor="middle">Entrance</text><text x="0" y="3" font-size="6" text-anchor="middle">Atrium</text>
    </svg>
    <div class="btns"><button data-go="p:entrance">Entrance</button><button data-go="p:atrium">Discovery Atrium</button><button data-go="p:arena">Experiment Arena</button><button data-go="p:tomorrow">Hall of Tomorrow</button>${scene ? `<button id="aerial">Aerial view</button>` : ""}</div>
    <div class="btns"><a href="/museum/labs/index.html">Explore 100 research lab prototypes →</a></div><h3>Physics wing · 10 reviewed scientists</h3>${physicsList()}
    <h3>The ten wings</h3><div class="grid">${W.map(w => `<button class="card ${w.open ? "" : "off"}" data-go="w:${w.id}"><b>${esc(w.name)}</b><span>${w.open ? "Open" : (data.counts[w.id] || 0) + " on the roster · opening later"}</span></button>`).join("")}</div>`,
    b => { const a = b.querySelector("#aerial"); if (a) a.onclick = () => { scene.aerial(); $("#panel").hidden = true; }; });
}
function badges() { $("#badgeCount").textContent = store.badges.length; }
function earn(id) { if (store.badges.includes(id)) return; const m = data.museum.missions.find(x => x.id === id); if (!m) return; store.badges.push(id); save(); badges(); if (id !== "enter") toast(`Badge earned: ${m.name}`); }
function openMissions() {
  panel("Discovery missions", `<p>Optional quests. Badges are kept only in this browser.</p><div class="grid">${data.museum.missions.map(m => `<div class="card ${store.badges.includes(m.id) ? "done" : "off"}"><b>${store.badges.includes(m.id) ? "★ " : ""}${esc(m.name)}</b><span>${esc(m.text)}</span></div>`).join("")}</div><p class="credit">Chambers visited: ${store.visited.length} of 10 · Demonstrations run: ${store.demos}</p>
  <h3>Your avatar</h3><div class="btns"><button data-av="m" ${store.avatar !== "f" ? 'class="go"' : ""}>Avatar 1</button><button data-av="f" ${store.avatar === "f" ? 'class="go"' : ""}>Avatar 2</button><button id="fp">${store.first ? "Third-person view" : "First-person view"}</button></div>`, b => {
    b.querySelectorAll("[data-av]").forEach(x => x.onclick = () => { store.avatar = x.dataset.av; save(); scene?.loadAvatar(store.avatar); openMissions(); });
    b.querySelector("#fp").onclick = () => { store.first = !store.first; save(); scene?.setFirstPerson(store.first); openMissions(); };
  });
}

// ---------- search ----------
const q = $("#q"), hitsBox = $("#hits");
$("#findbtn").onclick = () => { $("#find").classList.toggle("open"); q.focus(); };
function search(text) {
  const t = text.trim().toLowerCase(); if (!t) { hitsBox.hidden = true; return; }
  const out = [];
  data.scientists.forEach(s => { if ((s.name + " " + s.field + " " + s.keywords.join(" ")).toLowerCase().includes(t)) out.push({ go: "s:" + s.id, b: s.name, s: `${s.life} · ${s.field} · Physics wing chamber` }); });
  data.museum.wings.forEach(w => { if ((w.name + " " + w.line).toLowerCase().includes(t)) out.push({ go: "w:" + w.id, b: w.name + " wing", s: w.open ? "Open" : "Opening later" }); });
  [["p:arena", "Experiment Arena", "experiment arena simulation demo"], ["p:tomorrow", "Hall of Tomorrow", "hall tomorrow question research future"], ["p:atrium", "Discovery Atrium", "atrium earth entrance"]].forEach(([g, b, k]) => { if (k.includes(t) || b.toLowerCase().includes(t)) out.push({ go: g, b, s: "Museum space" }); });
  hitsBox.innerHTML = out.length ? out.slice(0, 40).map((o, k) => `<button type="button" role="option" ${o.go ? `data-go="${o.go}"` : "disabled"} aria-selected="${k === 0}"><b>${esc(o.b)}</b><span>${esc(o.s)}</span></button>`).join("") : `<p style="padding:10px">Nothing found for "${esc(text)}".</p>`;
  hitsBox.hidden = false;
}
q.addEventListener("input", () => search(q.value));
q.addEventListener("focus", () => q.value && search(q.value));
$("#find").onsubmit = e => { e.preventDefault(); hitsBox.querySelector("[data-go]")?.click(); };
hitsBox.addEventListener("click", () => { hitsBox.hidden = true; q.blur(); });
document.addEventListener("pointerdown", e => { if (!e.target.closest(".find")) hitsBox.hidden = true; });

// ---------- 2D / text version ----------
function renderFlat() {
  const m = data.museum;
  $("#flat").innerHTML = `<p class="eyebrow">Planet America · Digital Valley · Beta 1.0</p><h1>Museum of Human Discovery</h1>
    <p class="lede" style="text-align:left;margin:0">A free virtual museum of American science. The Discovery Atrium opens onto ten wings; the Physics wing is the first to open, with ten reviewed scientists.</p>
    <div class="btns"><button data-open="charter">Charter of Scientific Heritage</button><button data-open="missions">Discovery missions</button></div>
    <div class="btns"><a href="/museum/labs/index.html">Explore 100 research lab prototypes →</a></div><h2 id="physics-list">Physics wing · Living Legacy Chambers</h2><div class="sci">${data.scientists.map(s => `<button class="card" data-go="s:${s.id}"><b>${esc(s.name)}</b><span>${esc(s.life)} · ${esc(s.field)}</span><br><span>${esc(s.headline)}</span></button>`).join("")}</div>
    <h2>Experiment Arena</h2><p>Ten hands-on simulations, calculated in your browser.</p><div class="btns"><button class="go" data-go="p:arena">Open the Experiment Arena</button></div>
    <h2>Hall of Tomorrow</h2><p>${m.tomorrow.length} unanswered questions in physics, and a place to start your own research.</p><div class="btns"><button class="go" data-go="p:tomorrow">Open the Hall of Tomorrow</button></div>
    <h2>The ten wings</h2><div class="wingrow">${m.wings.map(w => `<button class="card ${w.open ? "" : "off"}" data-go="w:${w.id}"><b>${esc(w.name)}</b><span>${esc(w.line)} · ${w.open ? "Open" : (data.counts[w.id] || 0) + " on the roster"}</span></button>`).join("")}</div>
    <p class="credit" style="margin-top:30px">Fellows are educational AI interpretations, not the scientists. Recognition does not imply endorsement by any scientist's family, estate or institution. 3D: Three.js (MIT), Microsoft Rocketbox avatars (MIT). Earth outlines: Natural Earth (public domain). On-device AI: Qwen2.5 0.5B (Apache-2.0) with wllama and llama.cpp (MIT) · <a href="/museum/engine/NOTICE.txt">credits</a>.</p>`;
}

boot().catch(e => { console.error(e); set2d(true, "The museum couldn't load its 3D view, so here is the text version."); });
