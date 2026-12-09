const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

test('dźwięk: kontekst audio powstaje i działa już po pierwszym puszczeniu palca na tytule', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  assert.equal(await g.page.evaluate(() => Audio_.state), 'none', 'przed dotknięciem nie ma kontekstu');
  await g.page.evaluate(() => {
    Engine.canvas.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, pointerType: 'touch', isPrimary: true, bubbles: true, clientX: 10, clientY: 10 }));
  });
  await g.page.waitForFunction(() => Audio_.state === 'running');
  assert.deepEqual(g.errors, []);
});

