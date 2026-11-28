/* Fox and Owl offline cache. Generated; do not edit by hand. */
const CACHE = 'fox-owl-5c2468445d';
const ASSETS = [
 "./",
 "app.js",
 "content.js",
 "fonts/andika-cyrillic-400-normal.woff2",
 "fonts/andika-cyrillic-700-normal.woff2",
 "fonts/andika-latin-400-normal.woff2",
 "fonts/andika-latin-700-normal.woff2",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon-maskable-512.png",
 "index.html",
 "manifest.webmanifest",
 "pics/1f319.svg",
 "pics/1f333.svg",
 "pics/1f343.svg",
 "pics/1f349.svg",
 "pics/1f34b.svg",
 "pics/1f34e.svg",
 "pics/1f382.svg",
 "pics/1f383.svg",
 "pics/1f402.svg",
 "pics/1f40c.svg",
 "pics/1f415.svg",
 "pics/1f419.svg",
 "pics/1f41c.svg",
 "pics/1f422.svg",
 "pics/1f42d.svg",
 "pics/1f442.svg",
 "pics/1f443.svg",
 "pics/1f469.svg",
 "pics/1f68c.svg",
 "pics/1f697.svg",
 "pics/1f69c.svg",
 "pics/1f944.svg",
 "pics/1f952.svg",
 "pics/1f95b.svg",
 "pics/1f981.svg",
 "pics/1f986.svg",
 "pics/1f988.svg",
 "pics/1f989.svg",
 "pics/1f9b5.svg",
 "pics/1fab0.svg",
 "pics/1facf.svg",
 "pics/1fad2.svg",
 "pics/2600.svg",
 "pics/2601.svg",
 "pics/2693.svg",
 "pics/26f5.svg",
 "pics/26fa.svg",
 "pics/2702.svg",
 "style.css"
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('fox-owl-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
