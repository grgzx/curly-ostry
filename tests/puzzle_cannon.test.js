const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Synthetic level: corridor "Działo z kremem" (room rect x 13..30, y 4..14, footprint 18 x 11).
// Cannon at (30,13) shoots left along row 13; crate (16,13) is the shield; goal x 28..29, y 10..13.
async function room(t, opts = {}) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(({ two, noCrate }) => {
    LEVELS.push({
      id: 'cannon-test', name: 'test', tileset: 'cave', bg: 'cave', w: 40, h: 18, start: { x: 6, y: 10 },
      build(L) {
        L.ground(0, 39, 14);
        L.wall(31, 0, 13);
        if (!noCrate) L.add('crate', 16, 13);
        L.add('cannon', 30, 13, { dir: -1, period: 120 });
        L.add('puzzle', 13, 4, { id: 'dzialo', w: 18, h: 11, goal: { x: 28, y: 10, w: 2, h: 4 }, main: true });
      },
    });
    Engine.seed(5);
    Game.start(LEVELS.length - 1, two);
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW', down: 'KeyS' };
    window.T = {
      p: i => Game.players[i || 0],
      c: () => Game.puz.cannons[0],
      crate: () => Game.puz.crates[0],
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(i, tx, ty) { const p = Game.players[i]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      room: () => Game.puz.rooms.find(r => r.id === 'dzialo'),
      // frames until the next ribbon appears (and its first frame)
      untilShot(max) { for (let f = 0; f < max; f++) { T.step(1); if (T.c().ribbon) return f + 1; } return -1; },
    };
    T.step(5);
  }, { two: !!opts.two, noCrate: !!opts.noCrate });
  return g;
}

test('dane: działo to lity kafel, pokój z działem ma wyłączony detektor, kafel obok jest wolny', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => ({
    solid: Game.level.solid(30, 13), n: Game.puz.cannons.length, dir: T.c().dir, period: T.c().period,
    room: T.c().room === T.room(), noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, T.room())),
  }));
  assert.equal(r.solid, true);
  assert.equal(r.n, 1);
  assert.equal(r.dir, -1);
  assert.equal(r.period, 120);
  assert.equal(r.room, true);
  assert.equal(r.noDetect, true);
  assert.deepEqual(g.errors, []);
});

test('rytm: strzał co ok. 2 s (120 klatek), lufa błyska 20 klatek przed strzałem, tylko gdy gracz jest blisko', async t => {
  const g = await room(t, { noCrate: true });
  const r = await g.page.evaluate(() => {
    const out = {};
    T.put(0, 1, 13);
    T.step(200); out.far = !!T.c().ribbon;
    T.put(0, 15, 13);
    const shots = [];
    for (let f = 0; f < 420; f++) { const had = T.c().ribbon; T.step(1); if (T.c().ribbon && T.c().ribbon !== had) shots.push(f); }
    out.shots = shots;
    return out;
  });
  assert.equal(r.far, false, 'poza zasięgiem nie strzela');
  assert.ok(r.shots.length >= 3, JSON.stringify(r.shots));
  for (let i = 1; i < r.shots.length; i++) assert.equal(r.shots[i] - r.shots[i - 1], 120);
  assert.deepEqual(g.errors, []);
});

test('lufa błyska (charge > 0) w ostatnich 20 klatkach przed strzałem', async t => {
  const g = await room(t, { noCrate: true });
  const r = await g.page.evaluate(() => {
    T.put(0, 15, 13);
    const c = T.c(), seen = [];
    let flash = 0, before = 0;
    c.clock = 1; c.ribbon = null;
    for (let f = 0; f < 140 && !c.ribbon; f++) {
      T.step(1);
      const left = (c.clock + c.phase) % c.period;
      if (c.period - left <= CANNON.FLASH && c.clock > 0 && !c.ribbon) flash++;
      else if (!c.ribbon) before++;
      seen.push(left);
    }
    return { flash, before };
  });
  assert.ok(r.flash >= 19 && r.flash <= 21, 'błysk ' + r.flash);
  assert.ok(r.before > 90);
  assert.deepEqual(g.errors, []);
});

test('wstęga leci wzdłuż rzędu, trafia gracza (p.hurt) i zabiera kawałek tortu', async t => {
  const g = await room(t, { noCrate: true });
  const r = await g.page.evaluate(() => {
    const p = T.p(), c = T.c(), out = {};
    T.put(0, 20, 13); out.hp0 = p.hp;
    T.untilShot(300);
    out.head0 = c.ribbon.head;
    T.step(10);
    out.head1 = c.ribbon.head;
    for (let f = 0; f < 60 && p.hp === out.hp0; f++) T.step(1);
    out.hp = p.hp; out.invuln = p.invuln > 0; out.vx = p.vx;
    return out;
  });
  assert.equal(r.head0, 30 * 16);
  assert.ok(r.head1 < r.head0 - 20, 'wstęga leci w lewo');
  assert.equal(r.hp, r.hp0 - 1);
  assert.equal(r.invuln, true);
  assert.deepEqual(g.errors, []);
});

test('wstęga stopuje na ścianie: lecąc w prawo kończy na ścianie i znika; wysoko w rzędzie nic nie boli', async t => {
  const g = await room(t, { noCrate: true });
  const r = await g.page.evaluate(() => {
    const p = T.p(), c = T.c(), out = {};
    T.put(0, 14, 13);
    // wall in the lane at x 22
    Game.level.set(22, 13, '#'); Game.level.set(22, 12, '#');
    T.untilShot(300);
    for (let f = 0; f < 60 && !c.ribbon.stopped; f++) T.step(1);
    out.stopHead = c.ribbon.head; out.stopped = c.ribbon.stopped;
    T.step(60);
    out.gone = c.ribbon === null; out.hp = p.hp; out.max = Game.maxHp;
    return out;
  });
  assert.equal(r.stopped, true);
  assert.equal(r.stopHead, 23 * 16, 'głowa przy ścianie');
  assert.equal(r.gone, true);
  assert.equal(r.hp, r.max);
  assert.deepEqual(g.errors, []);
});

test('skrzynia zatrzymuje wstęgę i chroni gracza za nią', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), c = T.c(), cr = T.crate(), out = {};
    cr.tx = cr.x / TS | 0; cr.tx = 22; cr.x = 22 * TS; cr.sx = 22;
    T.put(0, 20, 13);
    T.untilShot(300);
    for (let f = 0; f < 60 && !c.ribbon.stopped; f++) T.step(1);
    out.stopHead = c.ribbon.head; out.hp = p.hp; out.max = Game.maxHp;
    T.step(200);
    out.hpLater = p.hp;
    return out;
  });
  assert.equal(r.stopHead, 23 * 16, 'głowa przy prawej ścianie skrzyni');
  assert.equal(r.hp, r.max);
  assert.equal(r.hpLater, r.max, 'gracz za skrzynią nie jest trafiany');
  assert.deepEqual(g.errors, []);
});

test('przejście: pchanie skrzyni przed sobą pod ostrzałem; pokój rozwiązany bez obrażeń; po rozwiązaniu działo milknie', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), c = T.c(), cr = T.crate(), out = {};
    T.put(0, 14, 13); T.step(3);
    T.hold('right');
    for (let f = 0; f < 1500 && !T.room().solved; f++) T.step(1);
    T.rel('right');
    out.solved = T.room().solved; out.crate = [cr.tx, cr.ty]; out.hp = p.hp; out.max = Game.maxHp; out.x = p.x;
    out.hit = Game.fx.length;
    T.step(400);
    out.silent = c.ribbon === null;
    return out;
  });
  assert.equal(r.solved, true, JSON.stringify(r));
  assert.ok(r.crate[0] >= 27 && r.crate[1] === 13, 'skrzynia ' + r.crate);
  assert.equal(r.hp, r.max, 'bez obrażeń');
  await g.shot('puzzle-cannon-room');
  assert.equal(r.silent, true);
  assert.deepEqual(g.errors, []);
});

test('reset (R): skrzynia wraca, rytm działa dalej bez zerowania zegara', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const c = T.c(), cr = T.crate(), out = {};
    T.put(0, 14, 13); T.step(3);
    T.hold('right'); T.step(120); T.rel('right');
    out.moved = cr.tx;
    const clock = c.clock;
    Puzzle.resetRoom(Game, T.room(), true);
    out.back = [cr.tx, cr.ty]; out.ribbon = c.ribbon; out.clockKept = c.clock === clock;
    return out;
  });
  assert.ok(r.moved > 16);
  assert.deepEqual(r.back, [16, 13]);
  assert.equal(r.ribbon, null);
  assert.equal(r.clockKept, true);
  assert.deepEqual(g.errors, []);
});

test('dwóch graczy: trafiony zostaje tylko ten w linii wstrzału', async t => {
  const g = await room(t, { two: true, noCrate: true });
  const r = await g.page.evaluate(() => {
    const c = T.c();
    T.put(0, 20, 13); T.put(1, 18, 13);
    Game.players[1].y -= 80; Game.players[1].onGround = false;
    T.untilShot(300); T.step(40);
    return { hp0: T.p(0).hp, hp1: T.p(1).hp, max: Game.maxHp };
  });
  assert.equal(r.hp0, r.max - 1);
  assert.ok(r.hp1 >= r.max - 1);
  assert.deepEqual(g.errors, []);
});
