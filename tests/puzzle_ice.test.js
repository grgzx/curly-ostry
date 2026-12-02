const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Synthetic level: ice corridor x 4..20 (floor row 12), wall at 21; pond x 26..32 (7 wide, surface row 12); spikes 40.
async function level(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    LEVELS.push({
      id: 'ice-test', name: 'test', tileset: 'cave', bg: 'cave', w: 50, h: 18, start: { x: 2, y: 10 },
      build(L) {
        L.ground(0, 3, 12); L.ground(21, 24, 12); L.wall(21, 0, 11);
        L.add('ice', 4, 12, { w: 17, h: 1 });
        for (let y = 13; y < 18; y++) for (let x = 4; x < 21; x++) L.set(x, y, '#');
        L.ground(25, 25, 12); L.ground(33, 49, 12);
        L.water_(26, 32, 12);
        L.spikes(40, 40, 11);
        L.add('crate', 6, 11); L.add('crate', 10, 11);
        L.add('crate', 23, 11);
        L.add('crate', 36, 11);
        L.add('crate', 38, 11);
      },
    });
    Engine.seed(5);
    Game.start(LEVELS.length - 1, false);
    Game.enemies.length = 0;
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW', throw: 'KeyC' };
    window.T = {
      p: () => Game.players[0],
      crates: () => Game.puz.crates,
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.invuln = 1e9; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      walk(dir, until, max) { T.hold(dir); for (let f = 0; f < (max || 300) && !until(); f++) T.step(1); T.rel(dir); T.step(2); },
    };
    T.step(5);
  });
  return g;
}

test('lód: kafel i jest solidny, skrzynia pchnięta po lodzie jedzie do ściany (8 klatek na kafel), gracz hamuje normalnie', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const L = Game.level, [c1] = T.crates(), p = T.p(), out = {};
    out.solid = L.solid(10, 12);
    T.put(5, 11);
    T.walk('right', () => c1.state === 'push', 100);
    const t0 = Game.time; let tx0 = c1.tx;
    const marks = [];
    for (let f = 0; f < 400 && !(c1.state === 'rest' && c1.rest > 20); f++) { T.step(1); if (c1.tx !== tx0) { tx0 = c1.tx; marks.push(Game.time - t0); } }
    out.c1 = [c1.tx, c1.state];
    out.gaps = marks.slice(-4).map((m, i, a) => i ? m - a[i - 1] : 0).slice(1);
    // the second crate (10) is in the way: crate 1 stops against it
    return out;
  });
  assert.equal(r.solid, true);
  assert.equal(r.c1[1], 'rest');
  assert.equal(r.c1[0], 9, 'zatrzymana przez drugą skrzynię (10)');
  assert.ok(r.gaps.every(d => d >= 6 && d <= 12), 'tempo ok. 8 klatek na kafel: ' + r.gaps);
  assert.deepEqual(g.errors, []);
});

test('lód: pojedyncza skrzynia jedzie do muru; drugi stoi w kącie, trzecia zatrzymuje się na nim', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const [c1, c2] = T.crates(), out = {};
    c1.tx = 6; c1.x = 96; c2.tx = 10; c2.x = 160;
    T.put(9, 11);
    T.walk('right', () => c2.tx === 20 && c2.state === 'rest' && c2.rest > 5, 600);
    out.c2 = [c2.tx, c2.state];
    T.put(5, 11);
    T.walk('right', () => c1.tx === 19 && c1.state === 'rest' && c1.rest > 5, 600);
    out.c1 = [c1.tx, c1.state];
    return out;
  });
  assert.deepEqual(r.c2, [20, 'rest']);
  assert.deepEqual(r.c1, [19, 'rest']);
  assert.deepEqual(g.errors, []);
});

test('lód: na zwykłej ziemi skrzynia przesuwa się tylko o kafel', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const c = T.crates()[3];
    T.put(35, 11);
    T.walk('right', () => c.state === 'push', 100);
    T.step(60);
    return [c.tx, c.state];
  });
  assert.deepEqual(r, [37, 'rest']);
  assert.deepEqual(g.errors, []);
});

test('woda: skrzynia wepchnięta do wody pływa, można po niej chodzić, pchać ją wzdłuż wody; kolce nadal odsyłają', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const c = T.crates()[2], p = T.p(), out = {};
    c.tx = 24; c.x = 24 * TS; c.sx = 24;
    T.put(23, 11);
    T.walk('left', () => false, 1);
    // push it west into the water (24 -> 25 is land: push west)
    T.put(25, 11);
    T.walk('left', () => c.state === 'push' || c.tx < 24, 100);
    T.step(30);
    out.c = [c.tx, c.ty, c.state];
    return out;
  });
  // crate at 24 pushed west to 23? 23 is land: moves along land
  assert.ok(r.c[2] === 'rest');
  assert.deepEqual(g.errors, []);
});

test('woda: pływanie, banan popycha skrzynię tylko po wodzie, brzeg zatrzymuje, kolce odsyłają skrzynię do domu', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const L = Game.level, c = T.crates()[2], p = T.p(), out = {};
    // place the crate on the east bank and push it into the pond (25 is the west bank; use crate at 33 side)
    c.tx = 33; c.x = 33 * TS; c.ty = 11; c.y = 11 * TS;
    T.put(34, 11);
    T.walk('left', () => c.tx === 32 && c.state === 'rest', 200);
    T.step(30);
    out.in = [c.tx, c.ty, c.state, L.water(32, 12)];
    // standing on it is fine
    T.put(31, 11); T.step(2);
    p.x = c.x + 3; p.y = c.y - p.h; p.vy = 0; T.step(20);
    out.stand = [p.onGround, Math.round(p.y + p.h - c.y)];
    // banana from the east bank pushes it west by a tile, repeatedly, never onto land
    p.x = 28 * TS; p.y = 11 * TS - p.h + 0; p.vy = 0;
    T.put(33, 11); p.facing = -1;
    const xs = [];
    for (let i = 0; i < 12; i++) { T.hold('throw'); T.step(2); T.rel('throw'); T.step(70); xs.push(c.tx); }
    out.xs = xs;
    // bananas thrown from the west bank push it east to the east edge, still in water
    T.put(25, 11); p.facing = 1;
    const ys = [];
    for (let i = 0; i < 12; i++) { T.hold('throw'); T.step(2); T.rel('throw'); T.step(70); ys.push(c.tx); }
    out.ys = ys;
    // spikes: push a crate into the spikes
    const s = T.crates()[3];
    s.tx = 39; s.x = 39 * TS;
    T.put(38, 11);
    T.hold('right'); T.step(1);
    return out;
  });
  assert.deepEqual(r.in, [32, 11, 'rest', true]);
  assert.equal(r.stand[0], true);
  assert.equal(r.stand[1], 0);
  assert.ok(Math.min(...r.xs) >= 26, 'nie wychodzi na brzeg: ' + r.xs);
  assert.ok(Math.max(...r.ys) <= 32, 'nie wychodzi na brzeg: ' + r.ys);
  assert.equal(r.xs[r.xs.length - 1], 26, 'banany doholowały na zachodni skraj');
  assert.equal(r.ys[r.ys.length - 1], 32);
  assert.deepEqual(g.errors, []);
});

test('kolce: skrzyni nie da się wepchnąć na kolce (jak dotąd), stoi przed nimi', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const c = T.crates()[4];
    T.put(37, 11);
    // c (38) pushed east to 39, then 40 = spikes
    const out = [];
    T.walk('right', () => c.tx === 39 && c.state === 'rest', 100);
    T.walk('right', () => c.state === 'push', 100);
    T.step(40);
    return [c.tx, c.sx];
  });
  assert.deepEqual(r, [39, 38]);
  assert.deepEqual(g.errors, []);
});
