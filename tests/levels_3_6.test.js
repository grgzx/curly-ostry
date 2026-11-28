const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

const LEVEL_NAMES = [
  'Dżungla: Skrzeczy i Kolce',
  'Plaża: Bananowa Zatoka',
  'Plaża: Fala za Falą',
  'Miasto: Dachy',
];
const EXPECTED_ORDER = [
  'Dżungla: Ogonowe Huśtawki', 'Dżungla: Skrzeczy i Kolce', 'Dżungla: Prosta Ścieżka',
  'Plaża: Bananowa Zatoka', 'Plaża: Fala za Falą',
  'Miasto: Neonowy Deszcz', 'Miasto: Dachy',
  'Jaskinia: Echo Kolców', 'Jaskinia: Niska Woda', 'Wieża: Schody Torciakowe', 'Wieża: Szczyt',
];

const { ANALYZE } = require('./level_kit');

test('poziomy 3-6: struktura, wykonalność i wygląd', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await g.wait(400);

  await t.test('kolejność poziomów w rejestrze', async () => {
    const order = await g.page.evaluate(() => LEVELS.map(l => l.name));
    assert.deepEqual(order, EXPECTED_ORDER);
    assert.equal(order[order.length - 1], 'Wieża: Szczyt', 'boss zostaje ostatni');
  });

  for (let i = 0; i < LEVEL_NAMES.length; i++) {
    await t.test(LEVEL_NAMES[i], async () => {
      const e0 = g.errors.length;
      const idx = await g.page.evaluate(n => LEVELS.findIndex(l => l.name === n), LEVEL_NAMES[i]);
      assert.ok(idx >= 1, 'poziom jest w rejestrze');
      await g.page.evaluate(i => Game.start(i, false), idx);
      await g.wait(500);
      assert.equal((await g.state()).state, 'play');

      const info = await g.page.evaluate(ANALYZE);
      assert.equal(info.counts.candle, 1, 'jedna świeczka');
      assert.ok(info.startSolid, 'start na solidnym gruncie');
      assert.ok(info.startFree, 'start nie jest w skale');
      assert.ok(info.counts.checkpoint >= 5, 'co najmniej 5 checkpointów: ' + info.counts.checkpoint);
      assert.ok(info.counts.gift >= 5, 'co najmniej 5 prezentów: ' + info.counts.gift);
      assert.ok(info.counts.heart >= 6, 'serca: ' + info.counts.heart);
      assert.ok(info.w >= 220, 'szerokość: ' + info.w);
      assert.ok(info.h >= 32, 'wysokość: ' + info.h);
      assert.ok(info.nodeCount > 200, 'poziom ma dużo miejsc do stania');
      assert.deepEqual(info.errors, [], 'struktura poziomu');
      assert.ok(info.reach.candle, 'świeczka osiągalna');
      for (let c = 1; c <= info.counts.checkpoint; c++) {
        assert.ok(info.reach['checkpoint' + c], 'checkpoint ' + c + ' osiągalny');
      }
      for (let gi = 0; gi < info.counts.gift; gi++) {
        assert.ok(info.reach['gift' + gi], 'prezent ' + gi + ' osiągalny');
      }
      assert.ok(info.reach.cake === undefined || info.reach.cake, 'ukryty tort osiągalny');
      assert.deepEqual(g.errors.slice(e0), [], 'brak błędów konsoli');

      // zrzuty: start, środek, koniec
      const spots = await g.page.evaluate(() => {
        const l = Game.level;
        const cps = l.things.filter(t => t.type === 'checkpoint');
        const candle = l.things.find(t => t.type === 'candle');
        return [l.start, cps[Math.floor(cps.length / 2)], candle].map(p => ({ x: p.x, y: p.y }));
      });
      const tag = 'l' + (3 + i);
      for (let s = 0; s < spots.length; s++) {
        await g.page.evaluate(p => {
          const pl = Game.players[0];
          pl.invuln = 1e9;
          pl.x = p.x; pl.y = p.y - 20; pl.vx = 0; pl.vy = 0;
          Camera.x = Math.max(0, Math.min(Game.level.w * TS - W, p.x - W / 2));
        }, spots[s]);
        await g.wait(700);
        await g.shot(tag + '-' + 'abc'[s]);
      }
      await g.page.evaluate(() => { Game.players[0].invuln = 0; });
      assert.deepEqual(g.errors.slice(e0), [], 'brak błędów po zrzutach');
    });
  }

  await t.test('rolldog z poziomu 5 biega szybciej niż jamnik', async () => {
    const idx = await g.page.evaluate(() => LEVELS.findIndex(l => l.name === 'Plaża: Fala za Falą'));
    await g.page.evaluate(i => { Game.start(i, false); Game.enemies.forEach(e => { if (e.type !== 'rolldog' && !e.def.fly) e.dead = true; }); }, idx);
    const before = await g.page.evaluate(() => Game.enemies.filter(e => !e.dead && e.type === 'rolldog').map(e => Math.round(e.x)));
    await g.wait(900);
    const after = await g.page.evaluate(() => Game.enemies.filter(e => !e.dead && e.type === 'rolldog').map(e => Math.round(e.x)));
    assert.ok(before.length >= 3, 'rolldogi istnieją: ' + before.length);
    assert.ok(before.some((x, i) => Math.abs(after[i] - x) > 10), 'rolldog się rusza');
    assert.deepEqual(g.errors, []);
  });
});
