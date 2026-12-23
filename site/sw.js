// Offline play. Network first, so a new deployment is picked up at once;
// the cached copy is used only when the network is unavailable.
const CACHE = 'liars-grid';
const FILES = ['./', 'css/style.css', 'js/app.js', 'js/state.js', 'js/rules.js', 'js/puzzles.js', 'manifest.webmanifest',
  'fonts/fell.woff2', 'fonts/garamond-400.woff2', 'fonts/garamond-600.woff2', 'fonts/pen.woff2',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return res;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ?? Response.error()));
});
