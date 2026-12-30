// Hors connexion : avec réseau, on charge toujours la dernière version (et on la garde) ;
// sans réseau, on sert la copie gardée sur le téléphone.
const CACHE = 'prepa-builder';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', 'kit.js', 'montre.js', 'images.js', 'manifest.json', 'icon-180.png', 'icon-192.png', 'fonts/space-grotesk-latin.woff2', 'legal.css', 'mentions-legales.html', 'confidentialite.html'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || !/^https?:/.test(r.url)) return;
  if (new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then((res) => {
    if (res.ok && !/[?&](code|error)=/.test(r.url)) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(r, copy)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || (r.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
