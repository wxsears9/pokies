// Offline support for the creations launcher. Bump VERSION whenever a file here changes.
const VERSION = 'c1';
const SHELL = `creations-${VERSION}`;
const FILES = ['./', 'index.html', 'tasks.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    await Promise.all(FILES.map(async (f) => {
      const r = await fetch(new Request(`${f}?v=${VERSION}`, { cache: 'reload' }));
      if (!r.ok) throw new Error(`Couldn't save ${f}`);
      await cache.put(new URL(f, self.registration.scope).href, r);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('creations-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(SHELL);
    const key = e.request.mode === 'navigate' && url.pathname.endsWith('/') ? new URL('index.html', self.registration.scope).href : e.request;
    const hit = await cache.match(key, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(e.request); } catch { return new Response('Offline', { status: 503 }); }
  })());
});
