// Offline support. Bump VERSION whenever app files change so installed copies pick up the update.
const VERSION = 'v5';
const SHELL = `pokies-${VERSION}`;
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/app.js', 'js/machine.js', 'js/features.js', 'js/gamble.js', 'js/art.js', 'js/bet.js', 'js/settings.js', 'js/info.js', 'js/sym.js', 'js/store.js', 'js/audio.js',
  'js/engine/engine.js', 'js/engine/machines.js', 'js/engine/tuning.js', 'js/engine/rng.js',
  'fonts/fonts.css', 'fonts/lilita-one.woff2', 'fonts/doto-900.woff2', 'fonts/barlow-condensed-600.woff2', 'fonts/barlow-condensed-700.woff2', 'fonts/barlow-condensed-800.woff2',
  'img/showgirl-blonde.webp', 'img/showgirl-brunette.webp',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
];

// Each version saves its own complete copy. The ?v= query stops GitHub Pages' cache handing back files from the
// previous deploy, so old and new files never get mixed.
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
    for (const k of await caches.keys()) if (k.startsWith('pokies-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith((async () => (await (await caches.open(SHELL)).match('index.html')) || fetch(e.request))());
    return;
  }
  e.respondWith((async () => {
    const cache = await caches.open(SHELL);
    const hit = await cache.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const r = await fetch(e.request);
      if (r.ok) cache.put(e.request, r.clone());
      return r;
    } catch { return new Response('Offline', { status: 503 }); }
  })());
});
