// Offline support for the creations launcher. Bump VERSION whenever a file here changes.
const VERSION = 'c2';
const SHELL = `creations-${VERSION}`;
const FILES = ['./', 'index.html', 'tasks.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  // offline stock pickers
  'stocks/asx/data.js', 'stocks/asx/extras.js', 'stocks/asx/funds.js', 'stocks/asx/income.js', 'stocks/asx/index.html', 'stocks/asx/news.js', 'stocks/asx/report.js', 'stocks/asx/track.js', 'stocks/fonts/fonts.css', 'stocks/fonts/ibm-plex-mono-400.woff2', 'stocks/fonts/ibm-plex-mono-500.woff2', 'stocks/fonts/ibm-plex-mono-600.woff2', 'stocks/fonts/ibm-plex-sans-400.woff2', 'stocks/fonts/ibm-plex-sans-500.woff2', 'stocks/fonts/ibm-plex-sans-600.woff2', 'stocks/fonts/ibm-plex-serif-500.woff2', 'stocks/fonts/ibm-plex-serif-600.woff2', 'stocks/lib/docx.umd.js', 'stocks/lib/jspdf.plugin.autotable.min.js', 'stocks/lib/jspdf.umd.min.js', 'stocks/sp500/data.js', 'stocks/sp500/extras.js', 'stocks/sp500/funds.js', 'stocks/sp500/hist.js', 'stocks/sp500/income.js', 'stocks/sp500/index.html', 'stocks/sp500/news.js', 'stocks/sp500/report.js', 'stocks/sp500/track.js',
];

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
    const key = e.request.mode === 'navigate' && url.pathname.endsWith('/') ? url.origin + url.pathname + 'index.html' : e.request;
    const hit = await cache.match(key, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(e.request); } catch { return new Response('Offline', { status: 503 }); }
  })());
});
