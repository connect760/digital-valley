// The Fifth Spire · space reservations and applications.
// Applicants reserve a specific office (or ask for any available one), a mega-office suite or a showroom; building management
// reviews each application in the dashboard and updates its status. In this demonstration everything is stored in the browser
// (localStorage). Nobody is notified by email until a real mail or CRM service is connected, and nothing is charged.
import { TOWERS, directory, unitsOf } from "./towers.js";

const KEY = "dv-fs-applications";
export const STATUSES = ["Submitted", "Under review", "Viewing booked", "Approved · offer sent", "Declined", "Withdrawn"];
export const ACTIVE = s => !["Declined", "Withdrawn"].includes(s);
export const SPACE_TYPES = { office: "Private office · 600 sq ft · $60 a month", mega: "Mega office · full or half floor", showroom: "Landmark showroom · double height", viewing: "Viewing request" };
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
const save = a => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch {} };
export const spire = () => TOWERS.find(t => t.id === "spire");

// Every leasable space in the building, by type.
let cache = null;
export function spaces() {
  if (cache) return cache;
  const t = spire(), out = [];
  for (let f = 1; f <= t.floors; f++) {
    const d = directory(t)[f - 1];
    for (const u of unitsOf(t, f).units) {
      const type = /^Office/.test(u.name || "") ? "office" : (d.kind === "mega" || d.kind === "mega2") ? "mega" : d.kind === "showroom" && !/upper/.test(u.name) ? "showroom" : null;
      if (type) out.push({ id: u.id, floor: f, type, name: u.name, sqft: u.sqft, zone: d.zone });
    }
  }
  return (cache = out);
}
export const applications = () => load();
export function reservedBy() { const m = {}; for (const a of load()) if (ACTIVE(a.status) && a.unit) m[a.unit] = a; return m; }
export function available(type) { const r = reservedBy(); return spaces().filter(s => s.type === type && !r[s.id]); }
export function statusOf(unitId) { const a = reservedBy()[unitId]; return a ? `Reserved · application ${a.id} (${a.status.toLowerCase()})` : null; }

export function submit(form) {
  const all = load(), r = reservedBy();
  let unit = form.unit && form.unit !== "any" ? form.unit : null;
  if (unit && r[unit]) return { error: `${unit} has just been reserved by another application. Please choose another space.` };
  if (!unit && form.type !== "viewing") unit = available(form.type || "office")[0]?.id || null; // "any available": the first free space of that type
  const app = { ...form, unit, id: "FSA-" + (1000 + all.length + 1) + "-" + Date.now().toString(36).slice(-3).toUpperCase(), at: new Date().toISOString(), status: "Submitted", history: [{ at: new Date().toISOString(), status: "Submitted", by: "Applicant" }], demo: true };
  all.push(app); save(all); return { app };
}
export function setStatus(id, status, note = "", by = "Management") {
  const all = load(), a = all.find(x => x.id === id); if (!a) return null;
  a.status = status; a.history = [...(a.history || []), { at: new Date().toISOString(), status, note, by }]; if (note) a.reply = note; save(all); return a;
}
export function withdraw(id) { return setStatus(id, "Withdrawn", "Withdrawn by the applicant", "Applicant"); }
export const mine = email => load().filter(a => email && a.email?.toLowerCase() === email.toLowerCase());
export function reset() { save([]); }
