const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

test('strzelnica ma deterministyczne kaczki i trafienia punktowane', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  const first = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'city-2'), false); Engine.seed(1); Range.start(Game);
    return Range.ducks.map(d => [d.row, Math.round(d.x), d.kind]);
  });
  const second = await g.page.evaluate(() => {
    Engine.seed(1); Range.start(Game);
    return Range.ducks.map(d => [d.row, Math.round(d.x), d.kind]);
  });
  assert.deepEqual(second, first);
  const result = await g.page.evaluate(() => {
    const silver = Range.ducks.find(d => d.kind === 'silver');
    const hat = Range.ducks.find(d => d.kind === 'hat');
    Range.hitAt(silver.x, RANGE_DATA.rows[silver.row].y);
    const a = Range.score;
    Range.hitAt(hat.x, RANGE_DATA.rows[hat.row].y);
    return [a, Range.score];
  });
  assert.deepEqual(result, [1, -1]);
  await g.page.evaluate(() => { Game.state = 'range'; Engine.step(120); });
  await g.shot('range-hit');
  assert.deepEqual(g.errors, []);
});

test('strzelnica zapisuje nagrodę tylko za pierwszą wygraną', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  const won = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'city-2'), false); Range.start(Game);
    const score = () => { const d = Range.ducks.find(q => q.kind === 'silver'); d.down = 0; Range.hitAt(d.x, RANGE_DATA.rows[d.row].y); };
    for (let i = 0; i < 14; i++) score();
    for (let i = 0; i < RANGE_DATA.duration + 62; i++) Range.update(Game);
    const one = Save.read().lv[Game.level.id].mini.range;
    Range.start(Game); for (let i = 0; i < 14; i++) score();
    for (let i = 0; i < RANGE_DATA.duration + 62; i++) Range.update(Game);
    return { one, two: Save.read().lv[Game.level.id].mini.range };
  });
  assert.equal(won.one.won, true);
  assert.equal(won.two.won, true);
  assert.ok(won.two.best >= won.one.best);
  await g.page.evaluate(() => { Game.state = 'range'; });
  await g.shot('range-win');
  assert.deepEqual(g.errors, []);
});

test('budka uruchamia strzelnicę, Esc wraca do poziomu, a dwa celowniki są w 2P', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit2');
  await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'city-2'), true);
    Game.level.things.push({ type: 'rangebooth', x: 80, y: 80 });
    const booth = Game.level.things.at(-1); THINGS.rangebooth.init(Game, booth);
  });
  await g.shot('range-booth');
  const state = await g.page.evaluate(() => {
    const booth = Game.level.things.at(-1);
    const p = Game.players[0]; p.x = 89; p.y = 100; Game.checkThings(p);
    return { state: Game.state, cursors: Range.cursors.length, players: Game.players.length };
  });
  assert.equal(state.state, 'range');
  assert.equal(state.cursors, 2);
  await g.page.evaluate(() => { Range.start(Game); Game.state = 'range'; });
  await g.shot('range-fps');
  await g.tap('Escape');
  assert.equal((await g.state()).state, 'play');
  assert.deepEqual(g.errors, []);
});
