/*
 * Keeps the app files so Chillar opens without internet. It never sees the jar:
 * that lives in localStorage. Raise VERSION when you add or remove a file here.
 */
const CACHE = 'chillar-v5';
const FILES = ['./', './index.html', './manifest.json', './css/styles.css', './js/app.js', './js/jar.js',
  './js/logic.js', './js/words.js', './js/sound.js', './js/fx.js', './js/fun.js', './js/looks.js', './365-days-saving-challenge/', './salary-mein-kitna-bachaye/', './js/chart.js', './icons/icon.svg', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((names) => Promise.all(names.filter((n) => n.startsWith('chillar-') && n !== CACHE).map((n) => caches.delete(n))))
  .then(() => self.clients.claim())));

/* Network first, so everyone gets fixes at once; the saved copy only when offline. */
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const r = await fetch(e.request);
      if (r.ok) cache.put(e.request, r.clone());
      return r;
    } catch {
      return (await cache.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await cache.match('./index.html')) || Response.error();
    }
  })());
});
