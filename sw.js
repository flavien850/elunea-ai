
'use strict';

const CACHE_NAME = 'elunea-v10-2-shell-3';

const SHELL = [
  './',
  './index.html',
  './elunea-v9.css',
  './elunea-v9.js',
  './manifest.webmanifest',
  './elunea-mark.svg',
  './favicon.ico',
  './favicon-32.png',
  './apple-touch-icon.png',
  './elunea-icon-192.png',
  './elunea-icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys
        .filter(key => key.startsWith('elunea-') && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;

  if (
    request.method !== 'GET' ||
    new URL(request.url).origin !== self.location.origin
  ) return;

  const url = new URL(request.url);

  const isAppShell =
    request.mode === 'navigate' ||
    url.pathname.endsWith('/index.html') ||
    /\.(js|css)$/.test(url.pathname);

  if (isAppShell) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: 'no-store' });

        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }

        return response;
      } catch (error) {
        const cached = await caches.match(request);

        if (cached) return cached;

        if (request.mode === 'navigate') {
          return await caches.match('./index.html') || Response.error();
        }

        return Response.error();
      }
    })());

    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;

    const response = await fetch(request);

    if (response.ok && response.type === 'basic') {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    }

    return response;
  })().catch(async () => {
    if (request.mode === 'navigate') {
      return await caches.match('./index.html') || Response.error();
    }

    return Response.error();
  }));
});
