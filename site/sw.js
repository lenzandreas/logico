// Offline play. Network first, so a new deployment is picked up at once; the
// cached copy is used only without a network.
const CACHE = 'hang-by-a-thread';
const FILES = ['./', 'css/style.css', 'manifest.webmanifest', 'js/app.js', 'js/art.js', 'js/dom.js', 'js/laid.js', 'js/levels.js', 'js/play.js', 'js/rope.js', 'js/themes.js',
  'fonts/young-serif.woff2', 'fonts/figtree-400.woff2', 'fonts/figtree-600.woff2', 'icons/icon.svg', 'icons/plaster.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return res;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ?? Response.error()));
});
