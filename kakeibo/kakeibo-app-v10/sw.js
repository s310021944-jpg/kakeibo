const V = 'kakeibo-v10';
const FILES = ['./', './index.html', './style.css?v=10', './core.js?v=10', './kernel.js?v=10', './seed.js?v=10', './v-home.js?v=10', './v-shop.js?v=10', './v-log.js?v=10', './v-ana.js?v=10', './v-fund.js?v=10', './v-imp.js?v=10', './main.js?v=10', './manifest.webmanifest', './apple-touch-icon.png', './icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request, { cache: 'no-store' }).then((r) => { const cp = r.clone(); caches.open(V).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
