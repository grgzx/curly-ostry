const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { checkLevel } = require('./level_kit');

test('poziom 08: struktura, wykonalność i jaskinia', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await g.wait(400);
  const info = await checkLevel(t, g, 'cave-1', { tag: 'l08' });
  assert.equal(info.counts.hedgehog, 13, 'jeże są głównym wrogiem');
  assert.ok(info.counts.hedgehog > info.counts.dachshund, 'jeży jest więcej niż jamników');
  assert.ok(info.counts.hedgehog > info.counts.jrt, 'jeży jest więcej niż Jack Russelli');
  assert.equal(info.counts.vine, 4, 'cztery liany nad komorami');
  assert.equal(info.counts.mplat, 3, 'trzy ruchome platformy');
  assert.equal(info.counts.cake, 1, 'jeden ukryty tort');
  const bg = await g.page.evaluate(() => {
    const b = Game.bg;
    const d = b.sky.getContext('2d').getImageData(0, 0, 384, 216).data;
    const colors = new Set();
    for (let i = 0; i < d.length; i += 160) colors.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]);
    return { parts: [b.sky, b.far, b.rocks, b.crystals].every(Boolean), colors: colors.size };
  });
  assert.ok(bg.parts, 'tło ma cztery warstwy');
  assert.ok(bg.colors > 4, 'niebo jaskini nie jest jednolite');
  assert.deepEqual(g.errors, [], 'brak błędów konsoli');
});
