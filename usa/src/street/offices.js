// Offices in The Fifth Spire: an official address, a direct link, a public office page and meeting bookings.
// On the Digital Valley main site the data is shared through the main page (window.parent.__dvOffices, Digital Valley's
// shared store). Opened on its own, the street keeps the same data in this browser only.
export const DEMO_OFFICE = {
  id: "FS-2007", floor: 20, demo: true, status: "active",
  name: "Lumenvale Advisory", tagline: "Company set-up, market entry and cross-border strategy",
  about: "A demonstration business that shows how an office in The Fifth Spire works: visitors find the office by its address or link, read about the business and book a meeting in a free slot. Lumenvale Advisory is an invented company.",
  hours: { days: [1, 2, 3, 4, 5], from: "09:00", to: "17:00", len: 30 },
  contact: { email: "hello@lumenvale.example", phone: "+1 212 555 0170", web: "" },
  color: "#c9a227",
};
const SITE = /(^|\.)claude(usercontent)?\.(ai|com|site)$/.test(location.hostname) || location.protocol !== "https:" ? "" : location.origin + "/";
export const LINKS = { main: SITE || "https://claude.ai/artifact/SQctnaRdb17JDhhCjHsJ8B", street: SITE ? SITE + "usa/street.html" : "https://claude.ai/artifact/798nxZFqV8wXYjexnj2pX1" };
export const floorOf = id => +String(id).slice(3, 5);
export const officeNo = id => String(id).slice(5);
export const addressOf = o => [`Office ${officeNo(o.id)}, Floor ${o.floor || floorOf(o.id)}`, "The Fifth Spire, 350 Fifth Avenue", "Planet America · Digital Valley"];

// Local store (stand-alone street): same shape as the shared one.
const LK = "dv-offices-v1";
const lget = () => { try { return JSON.parse(localStorage.getItem(LK)) || null; } catch { return null; } };
const lset = v => { try { localStorage.setItem(LK, JSON.stringify(v)); } catch {} };
function local() {
  let s = lget(); if (!s) { s = { offices: { [DEMO_OFFICE.id]: DEMO_OFFICE }, bookings: [], me: "me" }; lset(s); }
  return {
    shared: false,
    me: () => ({ id: "me", isAdmin: true, name: "You" }),
    async list() { return lget().offices; },
    async bookings() { return lget().bookings; },
    async book(id, b) { const s = lget(); const k = "b" + Date.now().toString(36); s.bookings.push({ ...b, k, office: id, by: "me", at: Date.now(), status: "requested" }); lset(s); return k; },
    async saveProfile(id, patch) { const s = lget(); s.offices[id] = { ...(s.offices[id] || { id, floor: floorOf(id), status: "active" }), ...patch }; lset(s); },
    async decide(id, k, status, link) { const s = lget(); const b = s.bookings.find(x => x.k === k); if (b) { b.status = status; if (link) b.link = link; } lset(s); },
    async assign(id, member) { const s = lget(); s.offices[id] = { ...(s.offices[id] || { id, floor: floorOf(id), status: "active", name: "New office" }), member }; lset(s); },
    canManage: o => true,
  };
}
export function officesAPI() {
  try { const p = window.parent !== window && window.parent.__dvOffices; if (p) return p; } catch {}
  return local();
}
// Free meeting slots for the next `days` days (local time), minus booked ones.
export function slotsFor(o, bookings, days = 10) {
  const h = o.hours || DEMO_OFFICE.hours, out = [], taken = new Set(bookings.filter(b => b.office === o.id && b.status !== "declined").map(b => b.slot));
  const [fh, fm] = h.from.split(":").map(Number), [th, tm] = h.to.split(":").map(Number), now = new Date();
  for (let d = 0; d < days + 7 && out.length < days; d++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d); if (!h.days.includes(day.getDay())) continue;
    const list = [];
    for (let t = fh * 60 + fm; t + h.len <= th * 60 + tm; t += h.len) { const s = new Date(day); s.setHours(Math.floor(t / 60), t % 60, 0, 0); if (s <= now) continue; const key = s.toISOString(); list.push({ key, label: s.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), free: !taken.has(key) }); }
    if (list.length) out.push({ day, label: day.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }), slots: list });
  }
  return out;
}
