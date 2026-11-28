const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

test('ukryty start: L, numer poziomu i liczba graczy uruchamiają wybrany poziom (także 11)', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => Save.update(s => { s.introSeen = true; }));
  for (const [key, expected] of [['Digit1', 0], ['Digit5', 4], ['Digit0', 9], ['Minus', 10]]) {
    await g.page.evaluate(() => { Game.state = 'title'; });
    await g.tap('KeyL');
    await g.tap(key);
    await g.tap('Digit1');
    const r = await g.page.evaluate(() => ({ state: Game.state, i: Game.levelIndex, two: Game.twoPlayers }));
    assert.equal(r.state, 'play');
    assert.equal(r.i, expected);
    assert.equal(r.two, false);
  }
  assert.equal(await g.page.evaluate(() => LEVELS[Game.levelIndex].id), 'boss');
  await g.page.evaluate(() => { Game.state = 'title'; });
  await g.tap('KeyL'); await g.tap('Minus'); await g.tap('Digit2');
  assert.equal(await g.page.evaluate(() => Game.players.length), 2);
});

test('ukryty start: bez L zwykłe 1 i 2 działają jak dotąd, Esc anuluje', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => Save.update(s => { s.introSeen = true; }));
  await g.page.evaluate(() => { Game.state = 'title'; });
  await g.tap('KeyL'); await g.tap('Escape'); await g.tap('Digit1');
  const r = await g.page.evaluate(() => ({ state: Game.state, i: Game.levelIndex }));
  assert.equal(r.state, 'play');
  assert.equal(r.i, 0);
});
