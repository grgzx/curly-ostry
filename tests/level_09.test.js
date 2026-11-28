const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { checkLevel } = require('./level_kit');

test('poziom 9: struktura, wykonalność, tło kubistyczne', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await g.wait(400);

  await t.test('struktura i wykonalność', async () => {
    const info = await checkLevel(t, g, 'cave-2', { tag: 'l09', minCheckpoints: 6, minGifts: 6, minHearts: 8 });
    assert.ok(info.w >= 256 && info.h >= 32, 'rozmiar: ' + info.w + '×' + info.h);
    assert.ok(info.counts.frog >= 8, 'żaby: ' + info.counts.frog);
    assert.equal(info.counts.cake, 1, 'jeden ukryty tort');
    assert.ok(info.counts.balloon >= 1, 'balon');
    assert.ok(info.counts.vine >= 2, 'liany');
    assert.ok(info.counts.mplat >= 2, 'ruchome platformy');
  });

  await t.test('układ: kolce, woda i kłody; woda nie jest solidna', async () => {
    const r = await g.page.evaluate(() => {
      const L = Game.level;
      const c = { '^': 0, '~': 0, L: 0 };
      for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const ch = L.get(x, y); if (ch in c) c[ch]++; }
      let waterSolid = false;
      for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (L.water(x, y) && (L.solid(x, y) || L.oneWay(x, y))) waterSolid = true;
      const sx = Math.floor(L.start.x);
      return { c, waterSolid, name: L.name, tileset: L.tileset, bg: L.bg, sx };
    });
    assert.equal(r.name, 'Jaskinia: Niska Woda');
    assert.equal(r.tileset, 'cave');
    assert.equal(r.bg, 'cubist');
    assert.ok(r.c['^'] >= 10, 'kolce: ' + r.c['^']);
    assert.ok(r.c['~'] >= 60, 'woda: ' + r.c['~']);
    assert.ok(r.c.L >= 6, 'kłody: ' + r.c.L);
    assert.ok(!r.waterSolid);
  });

  await t.test('podłoga pod odłamkiem 30–33 ma miejsce na skok (nie tunel o 2 kafle)', async () => {
    const idx = await g.page.evaluate(() => LEVELS.findIndex(l => l.id === 'cave-2'));
    await g.page.evaluate(i => Game.start(i, false), idx);
    const r = await g.page.evaluate(() => {
      const L = Game.level;
      const low = [];
      for (let x = 0; x < L.w; x++) for (let y = 2; y < L.h; y++) {
        if (!(L.solid(x, y) || L.oneWay(x, y)) || L.solid(x, y - 1) || L.oneWay(x, y - 1)) continue;
        let free = 0;
        while (y - 1 - free >= 0 && !L.solid(x, y - 1 - free)) free++;
        if (free >= 1 && free < 3) low.push(x + ',' + y + ':' + free);
      }
      Game.enemies.length = 0;
      const p = Game.players[0];
      p.invuln = 1e9; p.hook = null;
      p.x = 31 * TS + 3; p.y = 27 * TS - 20; p.vx = 0; p.vy = 0;
      Engine.step(3);
      const y0 = p.y, onGround = p.onGround;
      Engine.virtualPress('KeyW');
      let top = p.y;
      for (let i = 0; i < 40; i++) { Engine.step(1); top = Math.min(top, p.y); if (i === 20) Engine.virtualRelease('KeyW'); }
      Engine.virtualRelease('KeyW');
      return { low, onGround, rise: y0 - top, gap: L.get(31, 24) + L.get(31, 25) + L.get(31, 26) };
    });
    assert.deepEqual(r.low, [], 'wolna wysokość nad podłogą poniżej 3 kafli');
    assert.ok(r.onGround, 'gracz stoi w przejściu pod odłamkiem');
    assert.ok(r.rise >= 24, 'skok w przejściu unosi co najmniej 24 px: ' + r.rise);
    assert.equal(r.gap, '...', 'rzędy 24–26 w kolumnie 31 są wolne');
  });

  await t.test('tło: zbudowane, nie jednolite, warstwy się przesuwają', async () => {
    const r = await g.page.evaluate(() => {
      const bg = Game.bg;
      const keys = bg ? Object.keys(bg) : [];
      const grab = camX => {
        Camera.x = camX; Camera.y = 0;
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const ctx = c.getContext('2d');
        Backgrounds.cubist.draw(ctx, bg);
        return ctx.getImageData(0, 0, W, H).data;
      };
      const stats = d => {
        const set = new Set();
        let lum = 0, n = 0, opaque = 0;
        for (let i = 0; i < d.length; i += 4) {
          set.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]);
          lum += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; n++;
          if (d[i + 3] === 255) opaque++;
        }
        return { colors: set.size, lum: lum / n, opaque: opaque / n };
      };
      const a = grab(0), b = grab(300);
      let diff = 0;
      for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1]) diff++;
      // jasność pasów poziomych: góra (niebo) kontra dół (skały i domy)
      const band = (d, y0, y1) => {
        let s = 0, n = 0;
        for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; s += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; n++; }
        return s / n;
      };
      const earthy = (() => {
        let blueish = 0, ochre = 0;
        for (let i = 0; i < a.length; i += 4) {
          if (a[i + 2] > a[i] + 12) blueish++;
          if (a[i] > a[i + 2] + 25 && a[i] > 90) ochre++;
        }
        return { blueish, ochre };
      })();
      return { keys, st: stats(a), diff: diff / (W * H), top: band(a, 0, 40), bottom: band(a, H - 40, H), earthy, layers: Object.values(bg).filter(v => v instanceof HTMLCanvasElement).length };
    });
    assert.ok(r.layers >= 5, 'warstwy tła: ' + r.layers);
    assert.ok(r.st.opaque > 0.99, 'tło zakrywa cały ekran');
    assert.ok(r.st.colors >= 12 && r.st.colors <= 80, 'kolory: ' + r.st.colors);
    assert.ok(r.st.lum > 20 && r.st.lum < 140, 'jasność: ' + r.st.lum);
    assert.ok(r.diff > 0.4, 'paralaksa zmienia obraz: ' + r.diff);
    assert.ok(Math.abs(r.top - r.bottom) > 3, 'góra i dół różnią się jasnością: ' + r.top + ' / ' + r.bottom);
    assert.ok(r.earthy.blueish > 2000, 'błękity: ' + r.earthy.blueish);
    assert.ok(r.earthy.ochre > 2000, 'ochra i brąz: ' + r.earthy.ochre);
  });

  await t.test('rozgrywka: wejście do wody kosztuje życie, brak błędów', async () => {
    const e0 = g.errors.length;
    const idx = await g.page.evaluate(() => LEVELS.findIndex(l => l.id === 'cave-2'));
    await g.page.evaluate(i => Game.start(i, false), idx);
    await g.wait(300);
    const hp0 = await g.page.evaluate(() => Game.players[0].hp);
    await g.page.evaluate(() => {
      const p = Game.players[0];
      p.x = 21 * TS + 2; p.y = 29 * TS; p.vx = 0; p.vy = 0;
    });
    await g.wait(900);
    const hp1 = await g.page.evaluate(() => Game.players[0].hp);
    assert.ok(hp1 < hp0 || (await g.state()).state !== 'play', 'wpadnięcie pod poziom odbiera życie');
    assert.deepEqual(g.errors.slice(e0), []);
  });
});
