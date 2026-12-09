const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

test('service worker rejestruje się i cache zawiera grę', async (t) => {
  const g = await launch({ serviceWorkers: 'allow' });
  t.after(() => g.close());
  await g.page.waitForFunction(() => navigator.serviceWorker.ready.then(() => true));
  const cacheName = /const CACHE = '([^']+)'/.exec(require('fs').readFileSync(require('path').join(__dirname, '..', 'sw.js'), 'utf8'))[1];
  const cached = await g.page.evaluate(async (n) => (await (await caches.open(n)).keys()).map(r => new URL(r.url).pathname), cacheName);
  const gameFiles = await g.page.evaluate(() => GAME_FILES.map(f => '/' + f));
  for (const f of ['/index.html', '/js/files.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png', ...gameFiles]) assert.ok(cached.includes(f), 'w cache brakuje ' + f);
});
