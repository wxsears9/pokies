// Offline support. Bump VERSION whenever app files change so installed copies pick up the update.
const VERSION = 'v8';
const SHELL = `pokies-${VERSION}`;
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/app.js', 'js/machine.js', 'js/features.js', 'js/gamble.js', 'js/art.js', 'js/bet.js', 'js/settings.js', 'js/info.js', 'js/sym.js', 'js/store.js', 'js/audio.js', 'js/buy.js', 'js/feature.js',
  'js/engine/engine.js', 'js/engine/machines.js', 'js/engine/tuning.js', 'js/engine/rng.js', 'js/engine/buyprices.js',
  'fonts/fonts.css', 'fonts/lilita-one.woff2', 'fonts/doto-900.woff2', 'fonts/barlow-condensed-600.woff2', 'fonts/barlow-condensed-700.woff2', 'fonts/barlow-condensed-800.woff2',
  'img/showgirl-blonde.webp', 'img/showgirl-brunette.webp',
  // painted symbol tiles (rebuilt by tools/sync-painted.mjs)
  'img/sym/carnival/A.webp', 'img/sym/carnival/BA.webp', 'img/sym/carnival/CA.webp', 'img/sym/carnival/E.webp', 'img/sym/carnival/EL.webp', 'img/sym/carnival/J.webp',
  'img/sym/carnival/K.webp', 'img/sym/carnival/PO.webp', 'img/sym/carnival/Q.webp', 'img/sym/carnival/T.webp', 'img/sym/carnival/TI.webp', 'img/sym/carnival/W.webp',
  'img/sym/cosmic/A.webp', 'img/sym/cosmic/AL.webp', 'img/sym/cosmic/J.webp', 'img/sym/cosmic/K.webp', 'img/sym/cosmic/MO.webp', 'img/sym/cosmic/Q.webp',
  'img/sym/cosmic/RO.webp', 'img/sym/cosmic/S.webp', 'img/sym/cosmic/ST.webp', 'img/sym/cosmic/T.webp', 'img/sym/cosmic/UF.webp', 'img/sym/cosmic/W.webp',
  'img/sym/fruit/BE.webp', 'img/sym/fruit/BR.webp', 'img/sym/fruit/CH.webp', 'img/sym/fruit/GR.webp', 'img/sym/fruit/LE.webp', 'img/sym/fruit/ME.webp',
  'img/sym/fruit/OR.webp', 'img/sym/fruit/S7.webp', 'img/sym/fruit/ST.webp', 'img/sym/koi/A.webp', 'img/sym/koi/CH.webp', 'img/sym/koi/EN.webp',
  'img/sym/koi/FA.webp', 'img/sym/koi/J.webp', 'img/sym/koi/K.webp', 'img/sym/koi/LA.webp', 'img/sym/koi/Q.webp', 'img/sym/koi/S.webp',
  'img/sym/koi/T.webp', 'img/sym/koi/W.webp', 'img/sym/koi/orb-coin.webp', 'img/sym/kraken/A.webp', 'img/sym/kraken/AN.webp', 'img/sym/kraken/CO.webp',
  'img/sym/kraken/G.webp', 'img/sym/kraken/J.webp', 'img/sym/kraken/K.webp', 'img/sym/kraken/Q.webp', 'img/sym/kraken/S.webp', 'img/sym/kraken/SH.webp',
  'img/sym/kraken/SW.webp', 'img/sym/kraken/T.webp', 'img/sym/kraken/W.webp', 'img/sym/kraken/orb-gold.webp', 'img/sym/neon/B1.webp', 'img/sym/neon/B2.webp',
  'img/sym/neon/B3.webp', 'img/sym/neon/B7.webp', 'img/sym/neon/P.webp', 'img/sym/neon/W.webp', 'img/sym/opal/A.webp', 'img/sym/opal/BI.webp',
  'img/sym/opal/CR.webp', 'img/sym/opal/J.webp', 'img/sym/opal/K.webp', 'img/sym/opal/KA.webp', 'img/sym/opal/KO.webp', 'img/sym/opal/Q.webp',
  'img/sym/opal/T.webp', 'img/sym/opal/W.webp', 'img/sym/opal/orb-opal.webp', 'img/sym/panda/A.webp', 'img/sym/panda/BA.webp', 'img/sym/panda/K.webp',
  'img/sym/panda/LO.webp', 'img/sym/panda/PE.webp', 'img/sym/panda/PH.webp', 'img/sym/panda/Q.webp', 'img/sym/panda/S.webp', 'img/sym/panda/T.webp',
  'img/sym/panda/TI.webp', 'img/sym/panda/W.webp', 'img/sym/reef/A.webp', 'img/sym/reef/CB.webp', 'img/sym/reef/FI.webp', 'img/sym/reef/J.webp',
  'img/sym/reef/K.webp', 'img/sym/reef/N.webp', 'img/sym/reef/OC.webp', 'img/sym/reef/PU.webp', 'img/sym/reef/Q.webp', 'img/sym/reef/S.webp',
  'img/sym/reef/SH.webp', 'img/sym/reef/T.webp', 'img/sym/reef/W.webp', 'img/sym/rhino/A.webp', 'img/sym/rhino/GI.webp', 'img/sym/rhino/HI.webp',
  'img/sym/rhino/J.webp', 'img/sym/rhino/K.webp', 'img/sym/rhino/LI.webp', 'img/sym/rhino/Q.webp', 'img/sym/rhino/R.webp', 'img/sym/rhino/S.webp',
  'img/sym/rhino/T.webp', 'img/sym/rhino/W.webp', 'img/sym/rhino/ZE.webp', 'img/sym/ruby/B1.webp', 'img/sym/ruby/B2.webp', 'img/sym/ruby/B3.webp',
  'img/sym/ruby/G7.webp', 'img/sym/ruby/W.webp', 'img/sym/sapphire/B1.webp', 'img/sym/sapphire/B2.webp', 'img/sym/sapphire/B3.webp', 'img/sym/sapphire/CH.webp',
  'img/sym/sapphire/S7.webp', 'img/sym/sapphire/W.webp', 'img/sym/stallion/A.webp', 'img/sym/stallion/BE.webp', 'img/sym/stallion/DE.webp', 'img/sym/stallion/EA.webp',
  'img/sym/stallion/HO.webp', 'img/sym/stallion/J.webp', 'img/sym/stallion/K.webp', 'img/sym/stallion/N.webp', 'img/sym/stallion/Q.webp', 'img/sym/stallion/S.webp',
  'img/sym/stallion/T.webp', 'img/sym/stallion/W.webp', 'img/sym/stallion/WO.webp', 'img/sym/volcano/A.webp', 'img/sym/volcano/FL.webp', 'img/sym/volcano/HI.webp',
  'img/sym/volcano/J.webp', 'img/sym/volcano/K.webp', 'img/sym/volcano/PI.webp', 'img/sym/volcano/Q.webp', 'img/sym/volcano/T.webp', 'img/sym/volcano/TU.webp',
  'img/sym/volcano/W.webp', 'img/sym/volcano/orb-lava.webp',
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
  if (url.pathname.includes('/creations/')) return; // the creations launcher has its own service worker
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
