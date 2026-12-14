const V = 'kakeibo-v34';
const FILES = ['./', './index.html', './style.css?v=34', './core.js?v=34', './kernel.js?v=34', './seed.js?v=34', './v-home.js?v=34', './v-shop.js?v=34', './v-log.js?v=34', './v-ana.js?v=34', './v-fund.js?v=34', './v-imp.js?v=34', './v-photo.js?v=34', './v-extra.js?v=34', './main.js?v=34', './manifest.webmanifest', './apple-touch-icon.png', './icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request, { cache: 'no-store' }).then((r) => { const cp = r.clone(); caches.open(V).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
