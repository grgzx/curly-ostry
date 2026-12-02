const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { JUNGLE_HASHES } = require('./theme_kit');

// Skróty kadrów dżungli (patrz theme_kit.js), zdjęte w chrome-headless-shell; inna przeglądarka może dać inny antyaliasing.
const JUNGLE_REF = {
  'jungle-1:vine': '606fcf05', 'jungle-1:mplat': '4e2750d2', 'jungle-1:log': 'df2b1a20', 'jungle-1:fall': 'db3fd851',
  'jungle-2:vine': 'b4f6f5eb', 'jungle-2:mplat': 'f3719c1e', 'jungle-2:log': 'e6b12cda', 'jungle-2:fall': 'd7d3a608',
  sheet: 'd522c42c',
};

const SETS = { jungle: 'jungle-1', beach: 'beach-1', city: 'city-2', cave: 'cave-1', tower: 'tower-1' };
const SHOTS = ['beach-1', 'city-1', 'city-2', 'cave-1', 'tower-1', 'jungle-1'];

// Ile pikseli ma jaskrawą zieleń dżungli (zielony wyraźnie nad czerwonym i niebieskim).
const GREEN = `(canvas) => {
  const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  let n = 0, opaque = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 255) continue;
    opaque++;
    if (d[i + 1] > d[i] + 40 && d[i + 1] > d[i + 2] + 40) n++;
  }
  return { green: n, opaque };
}`;

test('motywy trasy: liany, kłody, platformy i kafle per świat', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await g.wait(400);

  await t.test('każdy tileset ma komplet motywów, a wszystkie nazwy istnieją', async () => {
    const r = await g.page.evaluate(() => Object.entries(TILESETS).map(([k, ts]) => ({
      k,
      missing: ['vine', 'log', 'plat', 'mplat', 'fall'].filter(n => !(ts.theme && Themes[n][ts.theme[n]])),
    })));
    for (const x of r) assert.deepEqual(x.missing, [], x.k);
  });

  for (const [ts, id] of Object.entries(SETS)) {
    await t.test('rysowanie bez błędów i bez dżunglowej zieleni: ' + ts, async () => {
      const e0 = g.errors.length;
      const r = await g.page.evaluate(({ id, GREEN }) => {
        const count = eval(GREEN);
        Game.start(LEVELS.findIndex(l => l.id === id), false);
        const fresh = () => { const c = document.createElement('canvas'); c.width = 160; c.height = 80; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 160, 80); return [c, x]; };
        const out = {};
        Camera.x = 0; Camera.y = 0;
        let c, x;
        out.plat = count((() => { const [c2, x2] = fresh(); x2.drawImage(Sprites.tiles.plat, 0, 0); return c2; })());
        out.grass = count((() => { const [c2, x2] = fresh(); x2.drawImage(Sprites.tiles.grass, 0, 0); return c2; })());
        [c, x] = fresh();
        drawLogTile(x, 10, 10, true, false); drawLogTile(x, 26, 10, false, false); drawLogTile(x, 42, 10, false, true);
        out.log = count(c);
        [c, x] = fresh();
        drawVine(x, { x: 60, y: 6, len: 60 }, [], 200);
        out.vine = count(c);
        [c, x] = fresh();
        new MovingPlatform({ x: 20, y: 30, w: 4, range: 2 }).draw(x);
        out.mplat = count(c);
        [c, x] = fresh();
        for (let f = 0; f < 4; f++) drawWaterfallTile(x, f * 16, 20, f);
        out.fall = count(c);
        out.gondola = (() => { const [c2, x2] = fresh(); new MovingPlatform({ x: 20, y: 40, w: 4, range: 2, skin: 'gondola' }).draw(x2); return count(c2); })();
        return out;
      }, { id, GREEN });
      assert.deepEqual(g.errors.slice(e0), []);
      for (const k of ['plat', 'grass', 'log', 'vine', 'mplat', 'gondola']) assert.ok(r[k].opaque > 0, k + ' coś rysuje');
      if (ts === 'jungle') {
        assert.ok(r.plat.green > 20 && r.log.green > 0 && r.vine.green > 20 && r.mplat.green > 0, 'dżungla zostaje zielona');
        return;
      }
      for (const k of ['plat', 'grass', 'log', 'vine', 'mplat', 'gondola']) assert.equal(r[k].green, 0, k + ' bez zieleni dżungli: ' + JSON.stringify(r[k]));
      if (ts !== 'beach') assert.equal(r.fall.green, 0, 'wodospad');
    });
  }

  await t.test('kafle trasy w tilesecie są inne niż w dżungli', async () => {
    const r = await g.page.evaluate(() => {
      const url = (name, k) => buildTiles(name)[k].toDataURL();
      return Object.keys(TILESETS).filter(n => n !== 'jungle').map(n => url(n, 'plat') !== url('jungle', 'plat'));
    });
    assert.deepEqual(r, [true, true, true, true]);
  });

  await t.test('gondola: skin w L.add jest obsłużony i nie zmienia hitboxu', async () => {
    const r = await g.page.evaluate(() => {
      Game.start(LEVELS.findIndex(l => l.id === 'city-2'), false);
      const withSkin = Game.level.things.filter(x => x.type === 'mplat' && x.skin === 'gondola').length;
      const a = new MovingPlatform({ x: 0, y: 0, w: 3, range: 2 });
      const b = new MovingPlatform({ x: 0, y: 0, w: 3, range: 2, skin: 'gondola' });
      return { withSkin, same: a.w === b.w && a.h === b.h };
    });
    assert.ok(r.withSkin >= 1, 'poziom 7 używa gondoli');
    assert.ok(r.same);
  });

  await t.test('poziomy 1-2 (dżungla) rysują się tak samo jak przed motywami', async () => {
    const e0 = g.errors.length;
    const hashes = await g.page.evaluate(JUNGLE_HASHES);
    assert.deepEqual(hashes, JUNGLE_REF);
    assert.deepEqual(g.errors.slice(e0), []);
  });

  for (const id of SHOTS) {
    await t.test('zrzuty: ' + id, async () => {
      const e0 = g.errors.length;
      const spots = await g.page.evaluate((id) => {
        Game.start(LEVELS.findIndex(l => l.id === id), false);
        const L = Game.level, res = {};
        const vine = L.things.find(t => t.type === 'vine');
        const mp = L.things.find(t => t.type === 'mplat');
        if (vine) res.vine = { x: vine.x, y: vine.y + 40 };
        if (mp) res.mplat = { x: mp.x, y: mp.y - 20 };
        for (let y = 0; y < L.h && !res.log; y++) for (let x = 0; x < L.w; x++) if (L.get(x, y) === 'L') { res.log = { x: x * TS, y: y * TS - 20 }; break; }
        for (let y = 0; y < L.h && !res.plat; y++) for (let x = 0; x < L.w; x++) if (L.get(x, y) === '=') { res.plat = { x: x * TS, y: y * TS - 20 }; break; }
        return res;
      }, id);
      assert.ok(Object.keys(spots).length >= 2, id + ': są elementy trasy do pokazania');
      for (const [kind, p] of Object.entries(spots)) {
        await g.page.evaluate(({ id, p }) => {
          Game.start(LEVELS.findIndex(l => l.id === id), false);
          const pl = Game.players[0];
          pl.invuln = 1e9; pl.x = p.x; pl.y = p.y; pl.vx = 0; pl.vy = 0;
          Camera.x = Math.max(0, Math.min(Game.level.w * TS - W, p.x - W / 2));
          Camera.y = Math.max(0, Math.min(Game.level.h * TS - H, p.y - H * 0.6));
        }, { id, p });
        await g.wait(150);
        await g.shot('theme-' + id + '-' + kind);
      }
      assert.deepEqual(g.errors.slice(e0), [], 'brak błędów konsoli');
    });
  }
});
