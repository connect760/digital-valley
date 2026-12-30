// Installable museum: keeps the museum's own pages, code and data on the device so they open offline.
// The shared AI engine is kept in its own cache by fellow.js; portraits stay online.
const V = "museum-v1", SHELL = ["/museum/", "/museum/museum.css", "/museum/app.js", "/museum/scene.js", "/museum/demos.js", "/museum/fellow.js", "/museum/calc.js", "/museum/portrait.js", "/museum/data/museum.json", "/museum/data/wing-physics.json", "/museum/data/catalogue.json", "/museum/icon.svg", "/lib/theme.css", "/lib/three/three.module.js", "/lib/three/three.core.js", "/lib/frontier-land.json"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("museum-") && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (!/^\/(museum|lib|avatars|fonts|img)\//.test(u.pathname) && u.pathname !== "/museum") return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
