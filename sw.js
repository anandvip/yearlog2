// YearLog 2 service worker (local draft)
// Network-first for everything, so edits show up on the next reload during testing.
// The cache is only used as an offline fallback. The app's files are cached on install,
// so it opens offline even after a single visit.
const CACHE = 'yearlog2-offline-v3';
const APP_FILES = ['./', './index.html', './manifest.json', './ylg-192.png', './ylg-wordmark.png', './ylg.png', './favicon.ico'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(APP_FILES.map((file) => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith('yearlog2-') && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => {
        if (cached) return cached;
        if (req.mode === 'navigate') return caches.match('./index.html').then((c) => c || caches.match('./'));
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      }))
  );
});
