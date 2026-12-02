const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Podpowiedź o klawiszu R: po długim pobycie przy nierozwiązanym pokoju (HINT_AFTER klatek), znika po HINT_SHOW.
async function start(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-1'), false);
    const p = Game.players[0];
    p.invuln = 1e9; p.x = 6 * TS; p.y = 27 * TS - p.h; p.vx = p.vy = 0;
    Engine.step(3);
  });
  return g;
}

test('podpowiedź R: nie ma jej od razu, pojawia się po długim pobycie przy pokoju i znika', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    Engine.step(600); out.early = Game.puz.hint || 0;
    Engine.step(PUZ.HINT_AFTER - 600 + 5); out.shown = Game.puz.hint || 0;
    return out;
  });
  await g.shot('puzzle-hint');
  r.gone = await g.page.evaluate(() => { Engine.step(PUZ.HINT_SHOW + 5); return Game.puz.hint || 0; });
  assert.equal(r.early, 0);
  assert.ok(r.shown > 0, 'podpowiedź po długim pobycie');
  assert.equal(r.gone, 0);
  assert.deepEqual(g.errors, []);
});

test('podpowiedź R: nie pokazuje się, gdy gracz jest daleko, ani po użyciu R', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = Game.players[0], out = {};
    p.x = 60 * TS; Engine.step(PUZ.HINT_AFTER + 50); out.far = Game.puz.hint || 0;
    p.x = 6 * TS; p.y = 27 * TS - p.h; Engine.step(2);
    Game.puzState.resets.schodek = 1;
    Engine.step(PUZ.HINT_AFTER + 50); out.afterReset = Game.puz.hint || 0;
    return out;
  });
  assert.equal(r.far, 0);
  assert.equal(r.afterReset, 0);
});

test('przycisk R na dotyku jest tylko w nierozwiązanym pokoju', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const has = () => TouchUI.buttons(Game).some(b => b.id === 'reset' && b.code === 'KeyR');
    const p = Game.players[0], out = { inRoom: has() };
    p.x = 60 * TS; Engine.step(2); out.away = has();
    return out;
  });
  assert.equal(r.inRoom, true);
  assert.equal(r.away, false);
  assert.deepEqual(g.errors, []);
});
