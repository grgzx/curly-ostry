const CACHE = 'curly-ostry-v9';
const FILES = [
  './',
  './index.html',
  './js/engine.js',
  './js/save.js',
  './js/sprites.js',
  './js/level.js',
  './js/render.js',
  './js/world.js',
  './js/bg_beach.js',
  './js/bg_starry.js',
  './js/bg_city.js',
  './js/bg_cave.js',
  './js/bg_tower.js',
  './js/audio.js',
  './js/entities.js',
  './js/enemies.js',
  './js/enemies_a.js',
  './js/intro.js',
  './js/slots.js',
  './js/boss.js',
  './js/finale.js',
  './js/levels_a.js',
  './js/levels_b.js',
  './js/levels_boss.js',
  './js/game.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
