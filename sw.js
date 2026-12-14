// BludTag offline cache. Uses a new cache name so old NosMonke files are discarded.
const CACHE = 'bludtag-v100';
const FILES = [
  './','index.html','style.css','manifest.webmanifest','icon-192.png','icon-512.png',
  'js/main.js','js/ident.js','js/util.js','js/net.js','js/maps.js','js/game.js',
  'js/gorilla.js','js/locomotion.js','js/audio.js','js/ui.js','js/boards.js',
  'vendor/three.module.min.js','vendor/three-mesh-bvh.module.js','vendor/peerjs.min.js'
];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(FILES.map(async f => {
      try { const r = await fetch(f, { cache: 'reload' }); if (r.ok) await c.put(f, r); } catch (_) {}
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req=e.request, url=new URL(req.url);
  if (url.origin !== location.origin || req.method !== 'GET') return;
  if (url.pathname.includes('/maps/gt-game/') || url.pathname.includes('/maps/gt-real/')) return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok && res.type === 'basic') { const copy=res.clone(); caches.open(CACHE).then(c=>c.put(req,copy)); }
    return res;
  }).catch(async () => (await caches.match(req,{ignoreSearch:true})) || (req.mode==='navigate' ? caches.match('index.html') : Response.error())));
});
