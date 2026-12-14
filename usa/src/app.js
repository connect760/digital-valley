import { states, experiences } from "./data.js";
import { rankExperiences, diversify, suitabilityScore } from "./acvd.js";
import { escapeHtml, cardIndex } from "./ui.js";

const $ = (s) => document.querySelector(s);
const cards = $("#cards"), stateFilter = $("#stateFilter"), categoryFilter = $("#categoryFilter");
const searchInput = $("#searchInput");
const stateCode = new Map(states.map(([name, code]) => [name, code]));
const iconByCategory = {Heritage:"✦",Science:"✧",Architecture:"⌂",Aviation:"✈",Nature:"⌁",Arts:"♫"};
const embed = new URLSearchParams(location.search).get("embed");
let atlas = null; // the 3D atlas, once loaded

states.forEach(([name, code]) => {
  const option = document.createElement("option");
  option.value = name; option.textContent = `${name} (${code})`; stateFilter.append(option);
});

function render() {
  const filtered = rankExperiences(experiences, {
    state: stateFilter.value, category: categoryFilter.value, query: searchInput.value
  });
  const ranked = diversify(filtered, 10);
  $("#resultCount").textContent = `${ranked.length} DISCOVER${ranked.length === 1 ? "Y" : "IES"}`;
  $("#resultsTitle").textContent = stateFilter.value ? `Discover ${stateFilter.value}` : "Stories across America";
  cards.innerHTML = "";
  $("#emptyState").hidden = ranked.length !== 0;
  ranked.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = `story-card accent-${escapeHtml(item.accent)}`;
    card.innerHTML = `
      <div class="card-art"><span class="card-index">${cardIndex(index)}</span><span class="card-symbol" aria-hidden="true">${iconByCategory[item.category] || "✦"}</span><span class="card-art-label">${escapeHtml(item.category.toUpperCase())} / ${escapeHtml(stateCode.get(item.state) || item.state)}</span></div>
      <div class="card-body"><div class="card-meta"><span>${escapeHtml(item.period)}</span><span class="score">ACVD ${Math.round(item.suitability)}</span></div>
      <h4>${escapeHtml(item.title)}</h4><p>${escapeHtml(item.summary)}</p>
      <button class="discover-link" data-id="${escapeHtml(item.id)}">Explore story <span aria-hidden="true">↗</span></button></div>`;
    cards.append(card);
  });
  cards.querySelectorAll("[data-id]").forEach(btn => btn.addEventListener("click", () => openStory(btn.dataset.id)));
}

export function openStory(id) {
  const item = experiences.find(x => x.id === id);
  if (!item) return;
  const suitability = suitabilityScore(item); // null when a publication gate is not cleared
  $("#dialogContent").innerHTML = `
    <div class="dialog-kicker">${escapeHtml(item.category)} / ${escapeHtml(item.state)} / ${escapeHtml(item.period)}</div>
    <h2>${escapeHtml(item.title)}</h2><p>${escapeHtml(item.summary)}</p>
    <div class="dialog-facts"><div><small>PLACE</small><b>${escapeHtml(item.place)}</b></div><div><small>ACAI-X SUITABILITY</small><b>${suitability === null ? "Not eligible for publication" : `${Math.round(suitability)} / 100`}</b></div></div>
    <h3>Evidence trail</h3><ul>${item.sourceNames.map(s => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
    <div class="dialog-actions">${atlas || !embed ? `<button class="text-btn" id="showOnGlobe">Show on the 3D atlas <span aria-hidden="true">◎</span></button>` : ""}</div>
    <p class="demo-warning">Prototype record. Source references are indicative only and have not yet been linked to claim-level citations or independently audited by GIP.</p>`;
  const show = $("#showOnGlobe");
  if (show) show.addEventListener("click", () => { $("#storyDialog").close(); goToAtlas(); loadAtlas().then(a => a && a.focusStory(item.id)); });
  $("#storyDialog").showModal();
}

function goToAtlas() { if (!embed) $("#atlas").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }

// The 3D atlas loads only when it is about to be seen (or straight away in embedded mode), keeping first load light.
let atlasPromise = null;
function loadAtlas() {
  if (!atlasPromise) atlasPromise = import("./atlas.js").then(m => m.mountAtlas({
    root: $("#atlasRoot"), experiences: rankExperiences(experiences),
    onSelectState: name => { if (stateFilter.value !== name) { stateFilter.value = name && stateCode.has(name) ? name : ""; render(); } },
    onOpenStory: openStory,
    onShowStories: name => { stateFilter.value = stateCode.has(name) ? name : ""; render(); $("#explore").scrollIntoView({ behavior: "smooth" }); }
  })).then(a => (atlas = a)).catch(err => { console.error(err); $("#atlasRoot").classList.add("atlas-failed"); return null; });
  return atlasPromise;
}
if (embed) loadAtlas();
else if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); loadAtlas(); } }, { rootMargin: "400px" });
  io.observe($("#atlas"));
} else loadAtlas();

stateFilter.addEventListener("change", () => { render(); if (atlas) atlas.flyToState(stateFilter.value || null); });
categoryFilter.addEventListener("change", render);
searchInput.addEventListener("input", render);
$("#resetBtn").addEventListener("click", () => { stateFilter.value = ""; categoryFilter.value = ""; searchInput.value = ""; render(); if (atlas) atlas.flyToState(null); });
$("#closeDialog").addEventListener("click", () => $("#storyDialog").close());
$("#aboutBtn").addEventListener("click", () => $("#aboutDialog").showModal());
$("#closeAbout").addEventListener("click", () => $("#aboutDialog").close());
["storyDialog","aboutDialog"].forEach(id => $(`#${id}`).addEventListener("click", e => { if (e.target === e.currentTarget) e.currentTarget.close(); }));
render();
