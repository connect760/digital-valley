// Imports the Planet America research roster (tab-separated export of the .xlsx) into museum/data/catalogue.json.
// Usage: node museum/tools/import-roster.mjs <roster.txt> [<full-roster-out.json>]
// The public catalogue.json holds only reviewed entries plus a count of candidates per wing. Candidate names
// stay off the site and out of this public repository until each is reviewed; give a second path outside the
// repository to save the full list for reviewers.
// Every entry starts as a candidate. An entry becomes "reviewed" only when its exhibit file lists it
// (see museum/REVIEW.md for the checks: identity, death and citizenship sources, image rights, ethics).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), data = join(here, "..", "data");
const src = process.argv[2];
if (!src) { console.error("Give the roster file path."); process.exit(1); }
const lines = readFileSync(src, "utf8").split(/\r?\n/);
const head = lines.findIndex(l => l.startsWith("No.\t"));
if (head < 0) throw Error("Header row not found");
const cols = lines[head].split("\t");
const want = ["No.", "Name", "Category", "Death_year", "Roster_Tier", "Citizenship", "Record_URL", "Death_Place", "Death_Country", "University_Recorded", "Recognition", "Death_Source_URL", "Appointment_Evidence", "Review_Status", "Publication_Status"];
for (const w of want) if (!cols.includes(w)) throw Error("Missing column " + w);
const at = n => cols.indexOf(n);

// Ten wings. The first matching rule wins, so the more specific fields come first.
const WINGS = [
  ["computing", /comput|software|informat|artificial intel|cryptograph|programm/i],
  ["economics", /econom|social|psycholog|sociolog|anthropolog|linguist|political|statistic(ian)?s? of society|demograph/i],
  ["medicine", /medic|physician|surgeon|patholog|pharmac|immunolog|neurolog|psychiatr|epidemiolog|physiolog|cardiolog|oncolog|nutrition|public health|dentist|virolog/i],
  ["space", /astronom|astrophys|cosmolog|planetary|space|rocket|aeronaut/i],
  ["earth", /geolog|geophys|seismolog|oceanograph|meteorolog|climat|atmospher|hydrolog|geochem|mineral|glaciolog|soil|environment|ecolog|petrolog|volcan/i],
  ["chemistry", /chemi|biochem/i],
  ["biology", /biolog|botan|zoolog|genetic|microbio|entomolog|ornitholog|naturalist|mycolog|paleontolog|marine|neuroscien|physiology|biophys/i],
  ["physics", /physic|optic|nuclear|thermodynam|quantum|acoustic|crystallograph/i],
  ["mathematics", /mathemat|statistic|logician|probabil/i],
  ["engineering", /engineer|invent|metallurg|material/i],
];
const slug = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const exhibits = JSON.parse(readFileSync(join(data, "wing-physics.json"), "utf8")).scientists;
const reviewedByName = new Map(exhibits.map(s => [s.rosterName || s.name, s.id]));
const alias = { "Ernest Lawrence": "lawrence", "Josiah Willard Gibbs": "gibbs", "Hans Bethe": "bethe", "John Bardeen": "bardeen" };

const seen = new Map(), out = [], problems = [];
for (const line of lines.slice(head + 1)) {
  const r = line.split("\t");
  if (r.length !== cols.length) { if (line.trim()) problems.push("Skipped a line that isn't a full row: " + line.slice(0, 60)); continue; }
  const name = r[at("Name")].trim(), cat = r[at("Category")].trim(), year = Number(r[at("Death_year")]);
  const record = r[at("Record_URL")].trim(), qid = (record.match(/wikidata\.org\/wiki\/(Q\d+)/) || [])[1] || null;
  const nobel = /nobelprize\.org/.test(record) ? record : null;
  let id = slug(name); if (seen.has(id)) { problems.push(`Two rows share the name ${name} (rows ${seen.get(id)} and ${r[0]}); kept both with different ids.`); id += "-" + r[0]; }
  seen.set(id, r[0]);
  const issues = [];
  if (!Number.isInteger(year) || year < 1600 || year > 2026) issues.push("death year missing or out of range");
  if (!record) issues.push("no record link");
  if (!r[at("Death_Source_URL")]) issues.push("no death source");
  if (!/United States|US/.test(r[at("Citizenship")])) issues.push("US citizenship not recorded");
  if (/field to review/i.test(cat)) issues.push("field still to be confirmed");
  const exhibit = reviewedByName.get(name) || alias[name] || null;
  const wing = exhibit ? "physics" : /field to review/i.test(cat) ? null : (WINGS.find(([, re]) => re.test(cat.replace(/Nobel — Physiology or Medicine/, "medicine"))) || [/physical sciences/i.test(cat) ? "physics" : null])[0];
  out.push({
    no: Number(r[0]), id: exhibit || id, name, field: cat.replace(/^Nobel — /, "Nobel Prize, "), died: year || null, wing,
    tier: r[at("Roster_Tier")].replace(/\s*\(\d+\)$/, ""), qid, nobel,
    deathPlace: r[at("Death_Place")] || null, university: r[at("University_Recorded")] || null, recognition: r[at("Recognition")] || null,
    status: exhibit ? "reviewed" : "candidate",
    pending: exhibit ? [] : ["individual source, ethics and image-rights review", ...issues],
  });
}
const byWing = {}; for (const e of out) byWing[e.wing || "unplaced"] = (byWing[e.wing || "unplaced"] || 0) + 1;
const head0 = { imported: new Date().toISOString().slice(0, 10), source: "Planet America final research roster (sheet Final 1000)", rows: out.length, reviewed: out.filter(e => e.status === "reviewed").length, byWing };
writeFileSync(join(data, "catalogue.json"), JSON.stringify({
  ...head0, note: "Public list: only reviewed exhibits. Candidates under review are kept outside the repository and shown here only as counts per wing.",
  candidates: head0.rows - head0.reviewed, entries: out.filter(e => e.status === "reviewed"),
}));
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify({ ...head0, problems, entries: out }));
console.log(out.length, "entries;", out.filter(e => e.status === "reviewed").length, "reviewed;", byWing, problems.length, "problems");
for (const p of problems) console.log(" -", p);
