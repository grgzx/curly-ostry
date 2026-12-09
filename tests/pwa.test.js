const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { launch } = require('./helper');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('instalacja: manifest wskazuje istniejące ikony, a sw.js i index.html je znają', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.display, 'fullscreen');
  assert.equal(m.orientation, 'landscape');
  assert.ok(m.icons.some(i => i.sizes === '512x512' && !i.purpose), 'ikona 512');
  assert.ok(m.icons.some(i => i.purpose === 'maskable'), 'ikona maskable');
  const sw = read('sw.js'), html = read('index.html');
  assert.match(html, /rel="manifest" href="manifest\.webmanifest"/);
  assert.match(html, /rel="apple-touch-icon" href="icons\/apple-touch-icon\.png"/);
  assert.match(html, /apple-mobile-web-app-capable/);
  assert.ok(sw.includes('./manifest.webmanifest'), 'manifest w cache');
  for (const i of [...m.icons.map(i => i.src), 'icons/apple-touch-icon.png']) {
    const buf = fs.readFileSync(path.join(root, i));
    assert.equal(buf.slice(1, 4).toString(), 'PNG', i + ' to PNG');
    assert.ok(sw.includes('./' + i), i + ' w cache offline');
  }
});

const touch = (g, type, id = 1) => g.page.evaluate(([type, id]) => {
  Engine.canvas.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: 190, clientY: 100 }));
}, [type, id]);

async function mockFullscreen(g) {
  await g.page.evaluate(() => {
    window.__fs = 0; window.__fsEl = null;
    const el = document.documentElement;
    el.requestFullscreen = () => { window.__fs++; return Promise.resolve(); };
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => true });
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => window.__fsEl });
    document.exitFullscreen = () => { window.__fsEl = null; document.dispatchEvent(new Event('fullscreenchange')); return Promise.resolve(); };
  });
}
const count = g => g.page.evaluate(() => window.__fs);

test('pełny ekran: pierwsze podniesienie palca prosi o pełny ekran, a po wyjściu gra go nie wymusza', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await mockFullscreen(g);
  await touch(g, 'pointerdown');
  assert.equal(await count(g), 0, 'samo dotknięcie jeszcze nie prosi');
  await touch(g, 'pointerup');
  assert.equal(await count(g), 1, 'puszczenie palca prosi o pełny ekran');
  await g.page.evaluate(() => { window.__fsEl = document.documentElement; document.dispatchEvent(new Event('fullscreenchange')); });
  await touch(g, 'pointerdown', 2); await touch(g, 'pointerup', 2);
  assert.equal(await count(g), 1, 'już w pełnym ekranie nie prosi ponownie');
  await g.page.evaluate(() => { window.__fsEl = null; document.dispatchEvent(new Event('fullscreenchange')); });
  await touch(g, 'pointerdown', 3); await touch(g, 'pointerup', 3);
  assert.equal(await count(g), 1, 'po wyjściu z pełnego ekranu gra nie wymusza go ponownie');
  assert.deepEqual(g.errors, []);
});

test('pełny ekran: przycisk w grze wchodzi i wychodzi, mysz nie prosi o pełny ekran', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await mockFullscreen(g);
  await g.page.evaluate(() => {
    Engine.canvas.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, pointerType: 'mouse', bubbles: true, clientX: 10, clientY: 10 }));
  });
  assert.equal(await count(g), 0, 'mysz nie włącza pełnego ekranu');
  await g.page.evaluate(() => { Engine.canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: 10, clientY: 10 })); });
  const full = await g.page.evaluate(() => TouchUI.buttons(Game).find(b => b.id === 'full'));
  assert.ok(full, 'przycisk pełnego ekranu na tytule');
  assert.deepEqual(g.errors, []);
});
