// DaraBaru PWA Service Worker - Automatic Cache Invalidation
// Build ID is dynamically stamped by vite build plugin
const BUILD_ID = '__BUILD_ID__';
const CACHE_NAME = 'darabaru-cache-' + BUILD_ID;

const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/version.json',
  '/manifest.webmanifest',
  '/assets/logo.png',
  '/assets/symbol.png',
  '/assets/icon-192.png',
  '/assets/icon-512.png',
  '/assets/monas-hero.png'
];

// 1. INSTALL: Pre-cache shell assets with fault tolerance, then skip waiting immediately
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const htmlRes = await fetch('/index.html', { cache: 'no-store' });
      if (htmlRes.ok) {
        const html = await htmlRes.text();
        const bundles = [...html.matchAll(/(?:src|href)="(\/assets\/[^" ]+)"/g)].map(m => m[1]);
        const allUrls = [...new Set([...SHELL_ASSETS, ...bundles])];
        await Promise.allSettled(allUrls.map(url => cache.add(url).catch(() => {})));
      }
    } catch (_) {}
    // Force immediate takeover
    await self.skipWaiting();
  })());
});

// 2. ACTIVATE: Purge ALL old caches across all subdomains immediately, then claim clients
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(key => (key.startsWith('darabaru-') || key.startsWith('darabaru-shell-')) && key !== CACHE_NAME)
        .map(key => {
          console.log('[SW] Deleting obsolete cache:', key);
          return caches.delete(key);
        })
    );
    // Take control of all open pages immediately
    await self.clients.claim();
  })());
});

// 3. MESSAGE: Allow client to force skipWaiting
self.addEventListener('message', event => {
  if (event.data && (event.data.type === 'SKIP_WAITING' || event.data === 'skipWaiting')) {
    self.skipWaiting();
  }
});

// 4. FETCH STRATEGY:
// - /version.json and /sw.js: NEVER CACHE (always live network)
// - Navigation requests (HTML pages): Network-first with cache fallback
// - /assets/* (hashed bundles): Cache-first with network fallback
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Real-time update checks: never serve from cache
  if (url.pathname === '/version.json' || url.pathname === '/sw.js') {
    event.respondWith(fetch(request, { cache: 'no-store' }));
    return;
  }

  // HTML page navigation (warga, kader, etc.) -> Network-First (always fresh, offline fallback)
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: 'no-store' });
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put('/index.html', response.clone());
          return response;
        }
      } catch (_) {}
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match('/index.html')) || (await cache.match('/')) || Response.error();
    })());
    return;
  }

  // Hashed static assets -> Cache-First
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const hit = await cache.match(request);
      if (hit) return hit;
      try {
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      } catch {
        return Response.error();
      }
    })());
    return;
  }
});
