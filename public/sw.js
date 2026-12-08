const CACHE = 'slop-shell-v3';
// The app's shell lives at /home/. "/" is the company homepage and is never cached here.
const SHELL = '/home/';
const PRECACHE = [
  SHELL,
  '/manifest.webmanifest',
  '/appearance.js',
  '/favicon-slop-cobalt.svg',
  '/assets/brand/slop-badge-512.png',
  '/assets/fonts/Outfit-Variable.ttf',
  '/assets/fonts/IBMPlexMono-Regular.woff2',
  '/game-frame/index.html',
  '/game-frame/relay.js',
  '/game-frame/three-r128.min.js',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.allSettled(PRECACHE.map(url => cache.add(url))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  // The homepage's own files are left to the browser, so the page and its scripts never drift apart.
  if (/^\/(?:css|js|vendor|worlds|media|og|icons)\//.test(url.pathname)) return;

  // Navigation requests: network first, fallback cleanly to cached app shell offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(res => {
          if (res.ok && /^\/(?:home|play)\/?$/.test(url.pathname)) {
            const copy = res.clone();
            caches.open(CACHE).then(cache => cache.put(SHELL, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(SHELL)),
    );
    return;
  }

  // Static app bundles, fonts, robot assets, and game-frame runtime: cache-first with background refresh.
  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/game-frame/') ||
    url.pathname.startsWith('/native-character/') ||
    /\.(?:js|css|svg|png|webp|jpg|woff2?|ttf|json|webmanifest)$/i.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(request).then(cached => {
        const net = fetch(request).then(res => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {});
          }
          return res;
        }).catch(() => cached);
        return cached || net;
      }),
    );
  }
});
