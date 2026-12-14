// Small UI helpers kept separate so Node tests can check them.
export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
// Two-digit card number: 01 … 09, 10, 11 (v0.1 produced "010" for the tenth card).
export function cardIndex(i) {
  return String(i + 1).padStart(2, "0");
}
export function formatArea(km2) {
  const mi2 = km2 / 2.589988;
  const fmt = n => n >= 10000 ? Math.round(n / 100) * 100 : n >= 1000 ? Math.round(n / 10) * 10 : Math.round(n);
  return `${fmt(km2).toLocaleString("en-US")} km² · ${fmt(mi2).toLocaleString("en-US")} sq mi`;
}
