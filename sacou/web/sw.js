// Cache offline do app (cache-first para arquivos do app; o baralho é versionado pelo nome do cache).
const CACHE = 'sacou-v3';
const ASSETS = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/store.js', 'js/srs.js', 'js/fx.js', 'data/deck.json',
  'fonts/jakarta.woff2', 'fonts/jakarta-ext.woff2', 'fonts/fraunces.woff2', 'fonts/fraunces-italic.woff2', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  })));
});
