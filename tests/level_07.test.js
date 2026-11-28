const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { checkLevel } = require('./level_kit');

test('poziom 7: struktura, wykonalność, bezpieczne postoje i neonowe tło', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await g.wait(400);
  const info = await checkLevel(t, g, 'city-2', { tag: 'l07' });
  t.diagnostic(JSON.stringify({ w: info.w, h: info.h, counts: info.counts, nodes: info.nodeCount }));
  assert.equal(info.counts.cake, 1);
  assert.equal(info.counts.jrt, 12);
  assert.equal(info.counts.parrot, 10);
  assert.equal(info.counts.hedgehog, 4);

  await t.test('checkpointy na gruncie, odstępy i oba kierunki wind', async () => {
    const data = await g.page.evaluate(() => {
      const L = Game.level;
      const cps = L.things.filter(o => o.type === 'checkpoint');
      const problems = [];
      for (let i = 0; i < cps.length; i++) {
        const cp = cps[i], x = cp.x / TS, y = cp.y / TS;
        if (cp.n !== i + 1 || (i && (x - cps[i - 1].x / TS < 35 || x - cps[i - 1].x / TS > 45))) problems.push('kolejność lub odstęp ' + cp.n);
        if (!L.solid(x, y + 1) || L.hazard(x, y) || L.water(x, y)) problems.push('podłoże ' + cp.n);
        if (L.things.some(o => ENEMY_DEFS[o.type] && Math.abs(o.x - cp.x) < 5 * TS && Math.abs(o.y - cp.y) < 6 * TS)) problems.push('wróg przy postoju ' + cp.n);
      }
      const candle = L.things.find(o => o.type === 'candle');
      return { problems, axes: [...new Set(L.things.filter(o => o.type === 'mplat').map(o => o.axis))].sort(), finish: candle.x / TS, w: L.w, heightRange: Math.max(...cps.map(o => o.y / TS)) - Math.min(...cps.map(o => o.y / TS)) };
    });
    assert.deepEqual(data.problems, []);
    assert.deepEqual(data.axes, ['x', 'y']);
    assert.ok(data.finish > data.w - 8);
    assert.ok(data.heightRange >= 12, 'różne piętra trasy');
  });

  await t.test('przejścia między piętrami: prawdziwe kolizje i skoki bez dasha, balona oraz kabli', async () => {
    const result = await g.page.evaluate(() => {
      const L = Game.level;
      // Próby lokalne od wskazanych miejsc wybicia, bez symetrii krawędzi grafu.
      const route = [
        [23, 26], [27, 24], [31, 24], [44, 24], [48, 26], [55, 28], [61, 29],
        [81, 29], [85, 27], [89, 25], [93, 23], [97, 21], [101, 19], [105, 17],
        [122, 17], [126, 19], [132, 21], [138, 23], [140, 23], [143, 23], [145, 23], [149, 23], [162, 23],
        [166, 21], [170, 19], [174, 17], [178, 15], [200, 15], [204, 17], [210, 19],
        [216, 21], [218, 21], [221, 21], [239, 21], [243, 19], [247, 17], [251, 15], [268, 15],
      ];
      const failed = [];
      for (let i = 1; i < route.length; i++) {
        const [ax, ay] = route[i - 1], [bx, by] = route[i];
        // Długie dachy zawierają walki i widoczne kolce, nie są jednym skokiem.
        if (bx - ax > 8) continue;
        let hit = false;
        for (let start = -12; start <= 12 && !hit; start += 2) {
          const body = { x: ax * TS + start, y: ay * TS - 20, w: 10, h: 20, vx: RUN, vy: JUMP_V, onGround: false };
          for (let frame = 0; frame < 100; frame++) {
            body.vy = Math.min(MAXFALL, body.vy + GRAV);
            body.vx = body.x < bx * TS ? RUN : 0;
            moveBody(body, L);
            if (body.onGround && Math.abs(body.x - bx * TS) < TS && Math.abs(body.y + 20 - by * TS) < 1) { hit = true; break; }
            if (body.y > L.h * TS) break;
          }
        }
        if (!hit) failed.push({ from: [ax, ay], to: [bx, by] });
      }
      for (const [ax, ay, bx] of [[16, 26, 19], [71, 29, 74], [112, 17, 115], [186, 15, 189], [230, 21, 233]]) {
        const body = { x: ax * TS, y: ay * TS - 20, w: 10, h: 20, vx: RUN, vy: JUMP_V, onGround: false };
        let safe = true, landed = false;
        for (let frame = 0; frame < 70; frame++) {
          body.vy = Math.min(MAXFALL, body.vy + GRAV);
          moveBody(body, L);
          const foot = Math.floor((body.y + body.h - 1) / TS);
          if (L.hazard(Math.floor(body.x / TS), foot) || L.hazard(Math.floor((body.x + body.w - 1) / TS), foot)) safe = false;
          if (body.onGround) { landed = body.x + body.w >= bx * TS; break; }
        }
        if (!safe || !landed) failed.push({ kolce: [ax, ay, bx] });
      }
      return failed;
    });
    assert.deepEqual(result, [], 'skoki między dachami i piętrami');
  });

  await t.test('tło: trzy warstwy paralaksy, paleta, odbicia i animacja bez zegara testu', async () => {
    const data = await g.page.evaluate(() => {
      const bg = Backgrounds.city.build();
      const canvas = mkCanvas(W, H), ctx = canvas.getContext('2d');
      const oldNow = Date.now, oldX = Camera.x;
      const frame = (time, camera) => {
        Date.now = () => time; Camera.x = camera;
        Backgrounds.city.draw(ctx, bg);
        return new Uint8Array(ctx.getImageData(0, 0, W, H).data);
      };
      try {
        const a = frame(12000, 0), b = frame(12300, 0), c = frame(12000, 160), repeat = frame(12000, 0);
        const colors = new Set();
        let animated = 0, parallax = 0, unstable = 0, reflections = 0;
        const palette = { pink: 0, cyan: 0, yellow: 0 };
        for (let i = 0; i < a.length; i += 4) {
          const key = [a[i], a[i + 1], a[i + 2]].join(',');
          colors.add(key);
          if (key === '244,92,186') palette.pink++;
          if (key === '87,223,236') palette.cyan++;
          if (key === '247,214,107') palette.yellow++;
          if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) animated++;
          if (a[i] !== c[i] || a[i + 1] !== c[i + 1] || a[i + 2] !== c[i + 2]) parallax++;
          if (a[i] !== repeat[i] || a[i + 1] !== repeat[i + 1] || a[i + 2] !== repeat[i + 2]) unstable++;
          if (i / 4 / W >= 202 && (key === '73,48,79' || key === '37,68,81' || key === '244,92,186' || key === '87,223,236' || key === '247,214,107')) reflections++;
        }
        const layers = bg.layers.map(layer => {
          const pixels = layer.image.getContext('2d').getImageData(0, 0, 384, H).data;
          let sum = 0, filled = 0;
          for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3]) { filled++; sum += pixels[i] + pixels[i + 1] + pixels[i + 2]; }
          return { filled, brightness: Math.round(sum / filled), par: layer.par };
        });
        return { colors: colors.size, palette, animated, parallax, unstable, reflections, layers };
      } finally { Date.now = oldNow; Camera.x = oldX; }
    });
    assert.equal(data.layers.length, 3);
    assert.equal(new Set(data.layers.map(l => l.par)).size, 3);
    assert.ok(data.layers.every(l => l.filled > 1000));
    assert.ok(new Set(data.layers.map(l => l.brightness)).size > 1);
    assert.ok(data.colors > 15);
    assert.ok(Object.values(data.palette).every(n => n > 30));
    assert.ok(data.reflections > 30);
    assert.ok(data.animated > 100);
    assert.ok(data.parallax > 1000);
    assert.equal(data.unstable, 0);
    t.diagnostic(JSON.stringify(data));
  });
  assert.deepEqual(g.errors, []);
});
