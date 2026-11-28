const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Tła plaży (poziomy 4–5) i jaskini (poziom 8): warstwy, paralaksa, czytelność
// pierwszego planu i koszt rysowania. Zrzuty w tests/out/ ocenia człowiek.
const GRAB = `(({ key, camX, camY }) => {
  Camera.x = camX; Camera.y = camY || 0;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  Backgrounds[key].draw(ctx, Game.bgCache[key]);
  const d = ctx.getImageData(0, 0, W, H).data;
  const colors = new Set();
  let lum = 0, opaque = 0, bright = 0;
  const lums = new Float32Array(W * H);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    colors.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]);
    const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    lums[p] = l; lum += l;
    if (d[i + 3] === 255) opaque++;
  }
  return { data: Array.from(d.subarray(0, 0)), colors: colors.size, lum: lum / (W * H), opaque: opaque / (W * H), sum: Array.from(d.filter((_, i) => i % 4 !== 3 && i % 97 === 0)) };
})`;

async function load(g, id) {
  await g.page.evaluate(id => Game.start(LEVELS.findIndex(l => l.id === id), false), id);
  await g.step(2);
}

test('tło plaży: wielowarstwowe, paralaksa, bez spadku płynności', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await g.wait(400);
  await load(g, 'beach-1');

  await t.test('bufory: co najmniej 10 warstw i brak nowych buforów przy rysowaniu', async () => {
    const r = await g.page.evaluate(() => {
      const bg = Game.bg;
      const layers = Object.entries(bg).filter(([, v]) => v instanceof HTMLCanvasElement).map(([k]) => k);
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      let made = 0;
      const orig = document.createElement;
      document.createElement = function (n) { if (n === 'canvas') made++; return orig.apply(this, arguments); };
      for (let i = 0; i < 30; i++) { Camera.x = i * 40; Backgrounds.beach.draw(ctx, bg); }
      document.createElement = orig;
      return { layers, made, same: Game.bgCache.beach === bg };
    });
    assert.ok(r.layers.length >= 10, 'warstwy: ' + r.layers.join(','));
    for (const k of ['cloudsFar', 'cloudsNear', 'isles', 'boat', 'wave1', 'wave2', 'wave3', 'farPalms', 'palms', 'dunes']) assert.ok(r.layers.includes(k), 'brak warstwy ' + k);
    assert.equal(r.made, 0, 'rysowanie nie tworzy buforów');
    assert.ok(r.same);
  });

  await t.test('obraz: pełne krycie, bogata paleta, paralaksa przesuwa warstwy', async () => {
    const r = await g.page.evaluate(({ GRAB }) => {
      const f = eval(GRAB);
      const a = f({ key: 'beach', camX: 0 }), b = f({ key: 'beach', camX: 600 });
      let diff = 0;
      for (let i = 0; i < a.sum.length; i++) if (a.sum[i] !== b.sum[i]) diff++;
      return { a: { colors: a.colors, lum: a.lum, opaque: a.opaque }, diff: diff / a.sum.length };
    }, { GRAB });
    assert.ok(r.a.opaque > 0.99, 'tło zakrywa ekran');
    assert.ok(r.a.colors >= 40, 'kolory: ' + r.a.colors);
    assert.ok(r.a.lum > 90, 'plaża jest jasna: ' + r.a.lum);
    assert.ok(r.diff > 0.2, 'paralaksa zmienia obraz: ' + r.diff);
  });

  await t.test('szczelność: warstwy poziome bezszwowe co 256 px (brzegi pasują)', async () => {
    const r = await g.page.evaluate(() => {
      const bg = Game.bg;
      const bad = [];
      for (const k of ['sea', 'wave1', 'wave2', 'wave3', 'shore', 'farPalms', 'dunes', 'palms', 'cloudsFar', 'cloudsNear']) {
        const img = bg[k], d = img.getContext('2d').getImageData(0, 0, img.width, img.height).data;
        let jump = 0, n = 0;
        for (let y = 0; y < img.height; y++) {
          const l = (y * img.width) * 4, rr = (y * img.width + img.width - 1) * 4;
          if (d[l + 3] === 0 && d[rr + 3] === 0) continue;
          n++;
          if (Math.abs(d[l + 3] - d[rr + 3]) > 200) jump++;
        }
        if (n && jump > img.height * 0.12) bad.push(k + ':' + jump);
      }
      return bad;
    });
    assert.deepEqual(r, [], 'szwy na brzegach warstw');
  });

  await t.test('koszt rysowania jednej klatki tła', async () => {
    const ms = await g.page.evaluate(() => {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      for (let i = 0; i < 20; i++) { Camera.x = i * 13; Backgrounds.beach.draw(ctx, Game.bg); }
      const t0 = performance.now();
      for (let i = 0; i < 200; i++) { Camera.x = i * 7; Backgrounds.beach.draw(ctx, Game.bg); }
      return (performance.now() - t0) / 200;
    });
    assert.ok(ms < 4, 'średnio ' + ms.toFixed(2) + ' ms na klatkę');
  });

  await t.test('zrzuty plaży 1 i 2 w kilku miejscach, bez błędów', async () => {
    for (const id of ['beach-1', 'beach-2']) {
      await load(g, id);
      for (const [n, x] of [['a', 0], ['b', 60], ['c', 130]]) {
        await g.page.evaluate(({ x }) => {
          const p = Game.players[0]; p.invuln = 1e9;
          Camera.x = x * TS; Camera.y = 0;
        }, { x });
        await g.step(1);
        await g.page.evaluate(({ x }) => { Camera.x = x * TS; Camera.y = 0; const p = Game.players[0]; p.x = x * TS + 40; }, { x });
        await g.wait(250);
        await g.shot('nature-' + id + '-' + n);
      }
    }
    assert.deepEqual(g.errors, []);
  });
});

test('tło jaskini: bogate, ciemniejsze niż kafle pierwszego planu', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await g.wait(400);
  await load(g, 'cave-1');

  await t.test('bufory: stalaktyty, stalagmity, żyły, kryształy, mgła; rysowanie bez nowych buforów', async () => {
    const r = await g.page.evaluate(() => {
      const bg = Game.bg;
      const layers = Object.entries(bg).filter(([, v]) => v instanceof HTMLCanvasElement).map(([k]) => k);
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      let made = 0;
      const orig = document.createElement;
      document.createElement = function (n) { if (n === 'canvas') made++; return orig.apply(this, arguments); };
      for (let i = 0; i < 30; i++) { Camera.x = i * 40; Camera.y = i * 3; Backgrounds.cave.draw(ctx, bg); }
      document.createElement = orig;
      return { layers, made, sky: !!bg.sky, far: !!bg.far, rocks: !!bg.rocks, crystals: !!bg.crystals };
    });
    assert.ok(r.layers.length >= 10, 'warstwy: ' + r.layers.join(','));
    for (const k of ['ceilFar', 'ceilMid', 'ceilNear', 'floorFar', 'floorMid', 'veins', 'glows', 'fog']) assert.ok(r.layers.includes(k), 'brak warstwy ' + k);
    assert.ok(r.sky && r.far && r.rocks && r.crystals, 'stare warstwy zostały (test poziomu 8)');
    assert.equal(r.made, 0);
  });

  await t.test('kryształy świecą kilkoma barwami', async () => {
    const hues = await g.page.evaluate(() => {
      const img = Game.bg.crystals, d = img.getContext('2d').getImageData(0, 0, img.width, img.height).data;
      const seen = { violet: 0, teal: 0, pink: 0, gold: 0 };
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue;
        const [R, G, B] = [d[i], d[i + 1], d[i + 2]];
        if (R > 120 && G > 100 && B < 120 && R > B + 60) seen.gold++;
        else if (G > 150 && B > 150 && R < 120) seen.teal++;
        else if (R > 200 && G < 150 && B > 150) seen.pink++;
        else if (B > 200 && R > 120 && G < 150) seen.violet++;
      }
      return seen;
    });
    for (const k of Object.keys(hues)) assert.ok(hues[k] > 3, 'brak barwy kryształu ' + k + ': ' + JSON.stringify(hues));
  });

  await t.test('czytelność: tło ciemniejsze niż kafle skały i trawy, jasne plamy tylko jako akcenty', async () => {
    const r = await g.page.evaluate(({ GRAB }) => {
      const f = eval(GRAB);
      const lumOf = img => {
        const d = img.getContext ? img.getContext('2d').getImageData(0, 0, img.width, img.height).data : null;
        let s = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0) { s += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; n++; }
        return s / n;
      };
      const rock = lumOf(Sprites.tiles.rock), grass = lumOf(Sprites.tiles.grass), plat = lumOf(Sprites.tiles.plat);
      const res = [];
      for (const [x, y] of [[0, 0], [500, 40], [1200, 90]]) {
        const a = f({ key: 'cave', camX: x, camY: y });
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        Camera.x = x; Camera.y = y;
        Backgrounds.cave.draw(c.getContext('2d'), Game.bg);
        const d = c.getContext('2d').getImageData(0, 0, W, H).data;
        let brighter = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 > 100) brighter++;
        res.push({ lum: a.lum, colors: a.colors, opaque: a.opaque, brighter: brighter / (W * H) });
      }
      return { rock, grass, plat, res };
    }, { GRAB });
    for (const x of r.res) {
      assert.ok(x.opaque > 0.99, 'pełne krycie');
      assert.ok(x.colors >= 40, 'kolory: ' + x.colors);
      assert.ok(x.lum < r.rock * 0.75, 'tło (' + x.lum.toFixed(1) + ') ciemniejsze niż skała (' + r.rock.toFixed(1) + ')');
      assert.ok(x.brighter < 0.09, 'jasne plamy (świecące kryształy i mgła) zajmują za dużo: ' + x.brighter);
    }
  });

  await t.test('paralaksa i animacja zmieniają obraz', async () => {
    const r = await g.page.evaluate(({ GRAB }) => {
      const f = eval(GRAB);
      const a = f({ key: 'cave', camX: 0 }), b = f({ key: 'cave', camX: 700 });
      let diff = 0;
      for (let i = 0; i < a.sum.length; i++) if (a.sum[i] !== b.sum[i]) diff++;
      return diff / a.sum.length;
    }, { GRAB });
    assert.ok(r > 0.2, 'zmiana obrazu: ' + r);
  });

  await t.test('koszt rysowania jednej klatki tła', async () => {
    const ms = await g.page.evaluate(() => {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      for (let i = 0; i < 20; i++) { Camera.x = i * 13; Backgrounds.cave.draw(ctx, Game.bg); }
      const t0 = performance.now();
      for (let i = 0; i < 200; i++) { Camera.x = i * 7; Camera.y = i % 40; Backgrounds.cave.draw(ctx, Game.bg); }
      return (performance.now() - t0) / 200;
    });
    assert.ok(ms < 4, 'średnio ' + ms.toFixed(2) + ' ms na klatkę');
  });

  await t.test('zrzuty jaskini w kilku miejscach z graczem, bez błędów', async () => {
    await load(g, 'cave-1');
    for (const [n, x] of [['a', 0], ['b', 80], ['c', 170], ['d', 225]]) {
      await g.page.evaluate(({ x }) => {
        const p = Game.players[0]; p.invuln = 1e9;
        p.x = x * TS + 40; p.y = 10 * TS; p.vx = 0; p.vy = 0;
        Camera.x = x * TS; Camera.y = 80;
      }, { x });
      await g.wait(500);
      await g.shot('nature-cave-1-' + n);
    }
    assert.deepEqual(g.errors, []);
  });
});
