'use strict';
const CACHE = 'music-linkee-shell-v23';
const VERSION = '23.0';
const ASSETS = ['./index.html', './styles.css', './manifest.webmanifest?v=23.0', './icons/icon-192.png?v=23.0', './icons/icon-512.png?v=23.0', './icons/icon-maskable.png?v=23.0', ...['deck.js','core.js','game.js','cloud-config.js','cloud.js','app.js'].map(f => './' + f + '?v=' + VERSION)];
const absolute = path => new URL(path, self.registration.scope).href;
const shell = absolute('./index.html');
const assets = new Set(ASSETS.map(absolute));
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(ASSETS.map(path => new Request(absolute(path), {cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.startsWith('music-linkee-shell-') && k !== CACHE).map(k => caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request, {cache:'no-cache'}).catch(async () => (await caches.open(CACHE)).match(shell)));
    return;
  }
  if (url.pathname.endsWith('/cloud-config.js')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request, {cache:'no-cache'});
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch (error) {
        const cached = await cache.match(request) || await cache.match(absolute('./cloud-config.js?v=' + VERSION));
        if (cached) return cached;
        throw error;
      }
    })());
    return;
  }
  if (assets.has(url.href)) {
    event.respondWith((async () => (await (await caches.open(CACHE)).match(request)) || fetch(request))());
  }
});
