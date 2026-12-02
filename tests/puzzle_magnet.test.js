const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Synthetic room "Magnes" (room rect x 3..27, y 5..16; footprint 25 x 12).
// Closed chamber on the left (wall x=15 rows 8..13 with the magnet at the bottom): iron crate at (7,13),
// spikes 9..12 in row 13, plate (14,13). Player side on the right: gate x=20 rows 11..13, goal x 21..25.
async function room(t, opts = {}) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(({ lever, two }) => {
    LEVELS.push({
      id: 'magnet-test', name: 'test', tileset: 'cave', bg: 'cave', w: 40, h: 18, start: { x: 17, y: 13 },
      build(L) {
        L.ground(0, 39, 14);
        L.wall(15, 8, 12);
        L.wall(20, 0, 10);
        L.spikes(9, 12, 13);
        L.add('magnet', 15, 13, { dir: 'left', range: 8, on: false, lever: lever ? 'm1' : undefined });
        if (lever) L.add('lever', 17, 13, { id: 'm1', target: 'none' });
        L.add('crate', 7, 13, { iron: true });
        L.add('plate', 14, 13, { color: 'a' });
        L.add('gate', 20, 11, { h: 3, color: 'a' });
        L.add('puzzle', 3, 5, { id: 'magnes', w: 25, h: 12, goal: { x: 21, y: 11, w: 5, h: 3 }, main: true });
      },
    });
    Engine.seed(5);
    Game.start(LEVELS.length - 1, two);
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW', action: 'KeyC', down: 'KeyS' };
    window.T = {
      p: () => Game.players[0],
      c: () => Game.puz.crates[0],
      m: () => Game.puz.magnet.list[0],
      room: () => Game.puz.rooms[0],
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; p.invuln = 0; },
      banana() { T.put(17, 13); T.p().facing = -1; T.step(3); T.hold('action'); T.step(1); T.rel('action'); },
      until(fn, max) { for (let f = 0; f < (max || 300) && !fn(); f++) T.step(1); },
      gateClosed: () => Game.level.solid(20, 12),
    };
    T.step(5);
  }, { lever: !!opts.lever, two: !!opts.two });
  return g;
}

test('dane: żelazna skrzynia to wpis P.crates z iron, magnes jest litym blokiem, wyłączony, detektor wyłączony', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const c = T.c(), m = T.m();
    return {
      iron: c.iron, kind: c.kind, cell: [c.tx, c.ty], inRoom: T.room().crates.includes(c),
      on: m.on, dir: m.dir, range: m.range, solid: Game.level.solid(15, 13), room: m.room === T.room(),
      noDetect: Puzzle.modules.some(x => x.noDetect && x.noDetect(Game, T.room())), gate: T.gateClosed(),
    };
  });
  assert.equal(r.iron, true);
  assert.equal(r.kind, 'crate');
  assert.deepEqual(r.cell, [7, 13]);
  assert.equal(r.inRoom, true);
  assert.equal(r.on, false);
  assert.equal(r.dir, 'left');
  assert.equal(r.range, 8);
  assert.equal(r.solid, true);
  assert.equal(r.room, true);
  assert.equal(r.noDetect, true);
  assert.equal(r.gate, true);
  assert.deepEqual(g.errors, []);
});

test('wyłączony magnes nie rusza skrzyni; banan włącza, zawraca, drugi wyłącza', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    T.step(60); out.idle = [T.c().tx, T.m().on];
    T.banana();
    let back = false;
    for (let f = 0; f < 6; f++) { T.step(1); if (Game.boomerangs.some(b => b.back)) back = true; }
    out.on = T.m().on; out.back = back;
    T.until(() => Game.boomerangs.length === 0, 120);
    T.until(() => T.c().tx > 9, 20);
    T.m().cool = 0;
    T.until(() => T.c().state === 'rest' && T.c().tx >= 14, 400);
    T.banana(); T.step(10);
    out.again = T.m().on;
    return out;
  });
  assert.deepEqual(r.idle, [7, false]);
  assert.equal(r.on, true);
  assert.equal(r.back, true, 'bumerang zawrócił');
  assert.equal(r.again, false);
  assert.deepEqual(g.errors, []);
});

test('pociąganie: kafel co ok. 10 klatek, nad kolcami nie wraca do domu, kończy na płycie, krata otwarta', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const c = T.c(), out = { tx: [], home: 0 };
    T.m().on = true;
    let prev = c.tx, f0 = -1, last = -1;
    for (let f = 0; f < 300; f++) {
      T.step(1);
      if (c.tx !== prev) { if (f0 < 0) f0 = f; out.tx.push(f - last); last = f; prev = c.tx; }
      if (c.tx === c.sx && f > 5) out.home++;
      if (T.gateClosed() === false) break;
    }
    T.step(20);
    out.cell = [c.tx, c.ty, c.state]; out.plate = Game.puz.plates[0].pressed; out.gate = T.gateClosed(); out.pos = [c.x, c.y];
    return out;
  });
  assert.deepEqual(r.cell, [14, 13, 'rest']);
  assert.deepEqual(r.pos, [14 * 16, 13 * 16]);
  assert.equal(r.home, 0);
  assert.equal(r.plate, true);
  assert.equal(r.gate, false);
  assert.equal(r.tx.length, 7);
  assert.ok(r.tx.slice(1).every(d => d >= 9 && d <= 11), 'tempo: ' + r.tx);
  assert.deepEqual(g.errors, []);
});

test('pełny przebieg: banan, skrzynia przelatuje nad kolcami, krata się otwiera, gracz dochodzi do celu', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    T.banana();
    T.until(() => !T.gateClosed(), 400);
    out.open = !T.gateClosed(); out.hp = p.hp;
    T.put(18, 13); T.hold('right');
    T.until(() => T.room().solved, 200);
    T.rel('right');
    out.solved = T.room().solved; out.cell = [T.c().tx, T.c().ty];
    return out;
  });
  assert.equal(r.open, true);
  assert.equal(r.solved, true);
  assert.deepEqual(r.cell, [14, 13]);
  await g.shot('puzzle-magnet-room');
  assert.deepEqual(g.errors, []);
});

test('blokady: inna skrzynia zatrzymuje pociąganie; zasięg 8 kafli', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const c = T.c(), out = {};
    // other crate in front (spikes removed so nothing is sent home): iron crate stops next to it
    for (let x = 9; x <= 12; x++) Game.level.set(x, 13, '.');
    Game.puz.crates.push({ kind: 'crate', sx: 11, sy: 13, tx: 11, ty: 13, x: 176, y: 208, w: 16, h: 16, state: 'rest', dir: 0, t: 0, vy: 0, rest: 0, touchN: 0, touch: false, lift: 0, room: T.room(), pusher: null });
    T.room().crates.push(Game.puz.crates[1]);
    T.m().on = true;
    T.step(120);
    out.stopped = [c.tx, c.state];
    // range: crate at 6 is 9 tiles away, stays
    Game.puz.crates.pop(); T.room().crates.pop();
    c.tx = c.sx = 6; c.x = 96; c.state = 'rest';
    T.step(60);
    out.far = c.tx;
    return out;
  });
  assert.deepEqual(r.stopped, [10, 'rest']);
  assert.equal(r.far, 6, 'poza zasięgiem');
  assert.deepEqual(g.errors, []);
});

test('wyłączenie w trakcie: skrzynia kończy kafel, a jeśli stoi na kolcach, wraca do domu', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const c = T.c(), out = {};
    T.m().on = true;
    T.until(() => c.tx === 10, 200);
    T.m().on = false;
    T.until(() => c.state === 'rest', 40);
    out.stop = [c.tx, c.state];
    T.step(5);
    out.after = [c.tx, c.state];
    return out;
  });
  assert.deepEqual(r.stop, [10, 'rest']);
  assert.deepEqual(r.after, [7, 'rest'], 'skrzynia na kolcach wraca do domu');
  assert.deepEqual(g.errors, []);
});

test('R przywraca skrzynię, magnes i kratę; po rozwiązaniu retry zachowuje wynik', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    T.m().on = true;
    T.until(() => !T.gateClosed(), 400);
    T.put(18, 13);
    T.hold('KeyR'); T.step(50); T.rel('KeyR'); T.step(5);
    out.reset = { c: [T.c().tx, T.c().state], on: T.m().on, gate: T.gateClosed(), plate: Game.puz.plates[0].pressed, resets: Game.puzState.resets.magnes };
    T.m().on = true;
    T.until(() => !T.gateClosed(), 400);
    T.put(18, 13); T.hold('right'); T.until(() => T.room().solved, 200); T.rel('right');
    out.solved = T.room().solved;
    Game.checkpointX = 18 * 16; Game.checkpointY = 13 * 16 - 8;
    Game.retry();
    const c = T.c();
    out.after = { c: [c.tx, c.ty, c.state], on: T.m().on, gate: T.gateClosed(), solved: T.room().solved };
    T.put(18, 13); T.hold('KeyR'); T.step(60); T.rel('KeyR'); T.step(3);
    out.afterR = [T.c().tx, T.c().ty];
    return out;
  });
  assert.deepEqual(r.reset, { c: [7, 'rest'], on: false, gate: true, plate: false, resets: 1 });
  assert.equal(r.solved, true);
  assert.deepEqual(r.after, { c: [14, 13, 'rest'], on: true, gate: false, solved: true });
  assert.deepEqual(r.afterR, [14, 13]);
  assert.deepEqual(g.errors, []);
});

test('gracz stojący na pociąganej skrzyni jedzie razem z nią', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const c = T.c(), p = T.p(), out = {};
    T.put(7, 12); T.step(3);
    out.onCrate = p.onCrate === c;
    T.m().on = true;
    T.until(() => c.x >= 10 * 16, 100);
    out.ride = [Math.floor(p.cx / TS), p.y + p.h === c.y, p.dead];
    T.until(() => c.tx >= 14, 200);
    T.step(5);
    out.end = [c.tx, p.onCrate === c, p.y + p.h === c.y];
    return out;
  });
  assert.equal(r.onCrate, true);
  assert.deepEqual(r.ride, [10, true, false]);
  assert.deepEqual(r.end, [14, true, true]);
  assert.deepEqual(g.errors, []);
});

test('dźwignia: magnes z opts.lever idzie za dźwignią', async t => {
  const g = await room(t, { lever: true });
  const r = await g.page.evaluate(() => {
    const out = {};
    T.step(5); out.off = T.m().on;
    Game.puz.levers[0].on = true;
    T.step(5); out.on = T.m().on;
    T.until(() => T.c().tx >= 14 && T.c().state === 'rest', 400);
    out.cell = T.c().tx;
    return out;
  });
  assert.equal(r.off, false);
  assert.equal(r.on, true);
  assert.equal(r.cell, 14);
  assert.deepEqual(g.errors, []);
});
