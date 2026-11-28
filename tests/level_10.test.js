const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { checkLevel } = require('./level_kit');

test('poziom 10 (wieża): struktura, wykonalność, tło', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await g.wait(400);
  const info = await checkLevel(t, g, 'tower-1', { tag: 'l10', minW: 40, minH: 96, minNodes: 80, minCheckpoints: 6 });

  await t.test('wymiary i typy obiektów', async () => {
    // komnata mini bossa na szczycie poszerzyła poziom — trakt wieży jest węższy niż całość
    assert.ok(info.h >= info.w * 1.5, 'poziom jest wysoki i wąski');
    const kinds = await g.page.evaluate(() => {
      const c = {};
      for (const t of Game.level.things) c[t.type] = (c[t.type] || 0) + 1;
      return c;
    });
    for (const k of ['dachshund', 'jrt', 'frog', 'hedgehog', 'parrot']) assert.ok(kinds[k] >= 2, 'wróg ' + k);
    assert.ok(kinds.mplat >= 3, 'ruchome platformy');
    assert.equal(kinds.cake, 1, 'jeden ukryty tort');
    const axes = await g.page.evaluate(() => Game.level.things.filter(t => t.type === 'mplat').every(t => t.axis === 'y'));
    assert.ok(axes, 'windy jeżdżą w pionie');
  });

  await t.test('checkpointy rosną w górę i są co ok. 18-22 kafli', async () => {
    const ys = await g.page.evaluate(() => Game.level.things.filter(t => t.type === 'checkpoint').sort((a, b) => a.n - b.n).map(t => Math.round(t.y / TS)));
    // ostatni checkpoint stoi na tym samym piętrze co szósty — tuż przed areną mini bossa
    for (let i = 1; i < ys.length - 1; i++) {
      const d = ys[i - 1] - ys[i];
      assert.ok(d >= 16 && d <= 24, 'odstęp checkpointów ' + i + ': ' + d);
    }
    assert.ok(ys[0] < 116 - 10, 'pierwszy checkpoint wyżej niż start');
    assert.equal(ys[ys.length - 1], ys[ys.length - 2], 'checkpoint przed areną na piętrze szóstego');
  });

  await t.test('świeczka na szczycie', async () => {
    const c = await g.page.evaluate(() => Game.level.things.find(t => t.type === 'candle').y / TS);
    assert.ok(c <= 12, 'świeczka wysoko: ' + c);
  });

  await t.test('tło wieży zbudowane, nie jest jednolite i zależy od Camera.y', async () => {
    const r = await g.page.evaluate(() => {
      const bg = Game.bg;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d');
      const sample = () => {
        const d = ctx.getImageData(0, 0, W, H).data;
        const set = new Set();
        for (let i = 0; i < d.length; i += 4 * 7) set.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]);
        let sum = 0;
        for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
        return { colors: set.size, sum };
      };
      Camera.x = 0; Camera.y = 0; Backgrounds.tower.draw(ctx, bg);
      const a = sample();
      Camera.y = 1200; Backgrounds.tower.draw(ctx, bg);
      const b = sample();
      return { built: !!bg, keyOk: Game.bgKey === 'tower', a, b };
    });
    assert.ok(r.built && r.keyOk, 'tło zbudowane');
    assert.ok(r.a.colors >= 8 && r.b.colors >= 8, 'tło ma wiele kolorów: ' + r.a.colors + '/' + r.b.colors);
    assert.notEqual(r.a.sum, r.b.sum, 'paralaksa pionowa zmienia obraz');
  });

  await t.test('upadek z góry kończy się na półce, nie poza poziomem', async () => {
    const r = await g.page.evaluate(() => {
      const L = Game.level;
      const bad = [];
      for (let x = 2; x < L.w - 2; x++) {
        let y = 1;
        for (; y < L.h; y++) if (L.solid(x, y) || L.oneWay(x, y)) break;
        if (y >= L.h) bad.push(x);
      }
      return bad;
    });
    assert.deepEqual(r, [], 'każda kolumna ma coś pod spodem');
  });
});
