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

test('service worker pomija cache HTTP przeglądarki przy instalacji i pobieraniu (GitHub Pages trzyma pliki 10 minut)', () => {
  const fs = require('fs'), path = require('path');
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(sw, /cache: 'reload'/, 'instalacja pobiera pliki z sieci');
  assert.match(sw, /fetch\(e\.request, \{ cache: 'no-cache' \}\)/, 'żądania są rewalidowane');
  assert.match(html, /register\('sw\.js', \{ updateViaCache: 'none' \}\)/, 'sw.js i files.js nie z cache HTTP');
});
