// App opent als echte app (ook bij slecht bereik in de gym). Altijd eerst netwerk, cache als terugval.
const C = 'upgym-prod-202612050137';
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(['app.html', 'assets/data.js', 'img/logo.webp', 'fonts/barlow-condensed-latin-800-normal.woff2', 'fonts/barlow-latin-400-normal.woff2']))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x))))));
self.addEventListener('fetch', (e) => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(C).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request))); });
