const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

async function gameOverAt(g, hard) {
  return g.page.evaluate(hard => {
    Save.reset();
    if (hard) Save.update(s => { s.hard = true; });
    Audio_.play = () => {};
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), false);
    const cp = Game.level.things.find(x => x.type === 'checkpoint');
    Game.checkpointX = cp.x; Game.checkpointY = cp.y;
    Game.players[0].hp = 1;
    Game.gifts = 2;
    Game.retry();
    const s = Game.level.start;
    const p = Game.players[0];
    return { hard: Game.hard, cp: Game.checkpointX, atStart: Math.abs(p.x - s.x * TS) < 2, atCp: Math.abs(p.x - cp.x) < 2, gifts: Game.gifts, respawns: Game.respawns };
  }, hard);
}

test('tryb normalny: po game over gracz wraca na checkpoint', async t => {
  const g = await launch();
  t.after(() => g.close());
  const r = await gameOverAt(g, false);
  assert.equal(r.hard, false);
  assert.equal(r.atCp, true);
  assert.equal(r.respawns, 1);
});

test('tryb trudny: po game over poziom zaczyna się od początku, bez checkpointu', async t => {
  const g = await launch();
  t.after(() => g.close());
  const r = await gameOverAt(g, true);
  assert.equal(r.hard, true);
  assert.equal(r.cp, null);
  assert.equal(r.atStart, true);
  assert.equal(r.gifts, 0);
  assert.equal(r.respawns, 0);
  assert.deepEqual(g.errors, []);
});

test('klawisz H na tytule przełącza tryb, zapis go pamięta, reset zapisu go zostawia', async t => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => { Save.reset(); });
  const read = () => g.page.evaluate(() => !!Save.read().hard);
  assert.equal(await read(), false);
  await g.tap('KeyH'); assert.equal(await read(), true);
  await g.tap('KeyH'); assert.equal(await read(), false);
  await g.tap('KeyH');
  await g.page.evaluate(() => Game.resetProgress());
  assert.equal(await read(), true);
  await g.page.evaluate(() => Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), false));
  assert.equal(await g.page.evaluate(() => Game.hard), true);
  assert.deepEqual(g.errors, []);
});

test('game over w trybie trudnym podpowiada start od początku', async t => {
  const g = await launch();
  t.after(() => g.close());
  const r = await g.page.evaluate(() => {
    Save.reset(); Save.update(s => { s.hard = true; });
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), false);
    Game.state = 'gameover'; Game.overT = 0;
    const texts = [];
    const ctx = document.createElement('canvas').getContext('2d');
    const orig = window.drawText;
    window.drawText = (c, text, ...a) => { texts.push(text); };
    try { Game.drawGameOver(ctx); } finally { window.drawText = orig; }
    return texts;
  });
  assert.ok(r.some(x => /Tryb trudny/.test(x)), r.join(' | '));
});
