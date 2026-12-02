const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Synthetic level with the room "Głaz na płytę" (room rect x 13..29, y 5..16; footprint 17 x 12).
async function room(t, opts = {}) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(({ two }) => {
    LEVELS.push({
      id: 'boulder-test', name: 'test', tileset: 'cave', bg: 'cave', w: 40, h: 18, start: { x: 6, y: 10 },
      build(L) {
        L.ground(0, 14, 12);
        L.ground(15, 19, 13);
        L.ground(20, 20, 15);
        L.ground(21, 30, 12);
        L.wall(24, 0, 8);
        L.wall(30, 0, 11);
        L.add('dirt', 19, 12, { w: 2, h: 1 });
        L.add('boulder', 20, 11);
        L.add('plate', 20, 14, { color: 'a' });
        L.add('gate', 24, 9, { h: 3, color: 'a' });
        L.add('puzzle', 13, 5, { id: 'glaz', w: 17, h: 12, goal: { x: 25, y: 8, w: 5, h: 4 }, main: true });
      },
    });
    Engine.seed(5);
    Game.start(LEVELS.length - 1, two);
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW', down: 'KeyS' };
    window.T = {
      p: i => Game.players[i || 0],
      b: () => Game.puz.crates.find(c => c.kind === 'boulder'),
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(i, tx, ty) { const p = Game.players[i]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      room: () => Game.puz.rooms.find(r => r.id === 'glaz'),
      // walk right from the current spot, digging both dirt cells, stop as soon as they are gone
      digAll() { T.hold('right'); for (let f = 0; f < 400 && T.dirt() !== '..'; f++) T.step(1); T.rel('right'); },
      dirt: () => [Game.level.get(19, 12), Game.level.get(20, 12)].join(''),
    };
    T.step(5);
  }, { two: !!opts.two });
  return g;
}

test('dane: ziemia jest lita, głaz to wpis P.crates (kind boulder), nie da się go pchnąć, detektor wyłączony', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const b = T.b(), L = Game.level;
    return {
      kind: b.kind, cell: [b.tx, b.ty], solidDirt: L.solid(19, 12) && L.solid(20, 12), dirt: T.dirt(),
      push: Puzzle.canPush(Game, b, -1, T.p()), noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, T.room())),
      inRoom: T.room().crates.includes(b), gateClosed: L.solid(24, 10),
    };
  });
  assert.equal(r.kind, 'boulder');
  assert.deepEqual(r.cell, [20, 11]);
  assert.equal(r.solidDirt, true);
  assert.equal(r.dirt, 'dd');
  assert.equal(r.push, false);
  assert.equal(r.noDetect, true);
  assert.equal(r.inRoom, true);
  assert.equal(r.gateClosed, true);
  assert.deepEqual(g.errors, []);
});

test('głaz: nie da się pchnąć, stoi na ziemi, nie zabija i nie rusza się bez kopania', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const b = T.b(), p = T.p();
    T.put(0, 21, 11); T.hold('left'); T.step(80); T.rel('left');
    return { cell: [b.tx, b.ty], state: b.state, px: p.x, dirt: T.dirt() };
  });
  assert.deepEqual(r.cell, [20, 11]);
  assert.equal(r.state, 'rest');
  assert.equal(r.dirt, 'dd');
  assert.ok(r.px >= 21 * 16 - 1, 'gracz zatrzymany przez głaz');
  assert.deepEqual(g.errors, []);
});

test('kopanie z boku: ok. 10 klatek, ziemia znika, okruchy; głaz spada na płytę i krata zostaje otwarta; cel osiągalny', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const b = T.b(), p = T.p(), L = Game.level, out = {};
    T.put(0, 15, 12); T.rel('right'); T.step(3);
    out.gate0 = L.solid(24, 10);
    T.hold('right');
    let f0 = -1, f1 = -1;
    for (let f = 0; f < 200; f++) {
      T.step(1);
      if (f0 < 0 && p.x + p.w >= 19 * 16 - 0.5 && p.onGround) f0 = f;
      if (f1 < 0 && L.get(19, 12) === '.') { f1 = f; break; }
    }
    out.frames = f1 - f0; out.afterFirst = T.dirt(); out.fx = Game.fx.length;
    out.boulderStill = [b.tx, b.ty, b.state];
    // second dirt cell: walk in, dig again
    for (let f = 0; f < 200 && T.dirt() !== '..'; f++) T.step(1);
    out.afterSecond = T.dirt();
    for (let f = 0; f < 120 && !(b.state === 'rest' && b.ty === 14); f++) T.step(1);
    T.rel('right');
    out.boulder = [b.tx, b.ty, b.state]; out.hp = p.hp; out.max = Game.maxHp;
    T.step(10);
    out.plate = Game.puz.plates[0].pressed; out.gateOpen = !L.solid(24, 10);
    out.playerSafe = p.onGround && !p.dead;
    out.gx = p.x; out.gy = p.y;
    return out;
  });
  assert.equal(r.gate0, true);
  assert.ok(r.frames >= 8 && r.frames <= 14, 'czas kopania: ' + r.frames);
  assert.equal(r.afterFirst, '.d');
  assert.ok(r.fx > 0, 'okruchy');
  assert.deepEqual(r.boulderStill, [20, 11, 'rest']);
  assert.equal(r.afterSecond, '..');
  assert.deepEqual(r.boulder, [20, 14, 'rest']);
  assert.equal(r.hp, r.max);
  assert.equal(r.plate, true);
  assert.equal(r.gateOpen, true);
  assert.deepEqual(g.errors, []);
});

test('po zrzucie gracz przechodzi nad szybem, przez otwartą kratę do celu: pokój rozwiązany', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const b = T.b(), p = T.p(), out = {};
    T.put(0, 18, 12); T.digAll();
    for (let f = 0; f < 300 && !(b.state === 'rest' && b.ty === 14); f++) T.step(1);
    T.step(15);
    out.at = [Math.floor(p.cx / TS), Math.floor((p.y + p.h - 1) / TS)];
    T.hold('right'); T.hold('jump'); T.step(12); T.rel('jump');
    for (let f = 0; f < 200 && !T.room().solved; f++) T.step(1);
    T.rel('right');
    out.solved = T.room().solved; out.x = p.x;
    return out;
  });
  assert.equal(r.solved, true, 'pokój rozwiązany, at ' + JSON.stringify(r.at) + ' x=' + r.x);
  await g.shot('puzzle-boulder-room');
  assert.deepEqual(g.errors, []);
});

test('kopanie od góry: stoję na ziemi i trzymam dół ok. 12 klatek, wpadam do dziury', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), L = Game.level, out = {};
    T.put(0, 19, 11); p.y = 12 * 16 - p.h; p.onGround = true; T.step(2);
    out.standing = [Math.floor(p.cx / TS), Math.floor((p.y + p.h) / TS), p.onGround];
    T.hold('down');
    let f1 = -1;
    for (let f = 0; f < 60; f++) { T.step(1); if (f1 < 0 && L.get(19, 12) === '.') { f1 = f; break; } }
    T.rel('down'); T.step(15);
    out.frames = f1; out.dirt = T.dirt(); out.y = p.y + p.h; out.onGround = p.onGround;
    return out;
  });
  assert.deepEqual(r.standing, [19, 12, true]);
  assert.ok(r.frames >= 9 && r.frames <= 16, 'czas: ' + r.frames);
  assert.equal(r.dirt, '.d');
  assert.equal(r.y, 13 * 16, 'gracz spadł do rowu');
  assert.deepEqual(g.errors, []);
});

test('spadający głaz nie zabija: gracz w szybie zostaje wypchnięty nad głaz', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const b = T.b(), p = T.p(), L = Game.level;
    L.set(19, 12, '.');
    T.put(0, 20, 14); T.step(2);
    L.set(20, 12, '.');
    for (let f = 0; f < 120 && !(b.state === 'rest' && b.ty >= 13); f++) T.step(1);
    T.step(5);
    return { b: [b.tx, b.ty, b.state], hp: p.hp, max: Game.maxHp, dead: p.dead, feet: p.y + p.h, top: b.y, overlap: aabb(p, b), inWall: p.bodyInSolid(Game.level) };
  });
  assert.equal(r.dead, false);
  assert.equal(r.hp, r.max);
  assert.equal(r.overlap, false);
  assert.equal(r.inWall, false);
  assert.ok(r.feet <= r.top + 0.5, 'gracz nad głazem: ' + r.feet + ' vs ' + r.top);
  assert.deepEqual(g.errors, []);
});

test('R: reset przywraca ziemię, głaz i kratę, a gracz w odnowionej ziemi trafia na wolne miejsce', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const b = T.b(), p = T.p(), L = Game.level, out = {};
    T.put(0, 18, 12); T.digAll();
    for (let f = 0; f < 300 && !(b.state === 'rest' && b.ty === 14); f++) T.step(1);
    T.step(5);
    out.before = { dirt: T.dirt(), gate: L.solid(24, 10) };
    T.put(0, 19, 12); T.step(2);
    T.hold('KeyR'); T.step(50); T.rel('KeyR'); T.step(5);
    out.after = { dirt: T.dirt(), boulder: [b.tx, b.ty, b.state], gate: L.solid(24, 10), plate: Game.puz.plates[0].pressed };
    const inDirt = L.solid(Math.floor(p.cx / TS), Math.floor((p.y + p.h - 1) / TS)) || L.solid(Math.floor(p.cx / TS), Math.floor(p.y / TS));
    out.inDirt = inDirt; out.pos = [Math.floor(p.cx / TS), Math.floor((p.y + p.h - 1) / TS)];
    out.resets = Game.puzState.resets.glaz;
    return out;
  });
  assert.deepEqual(r.before, { dirt: '..', gate: false });
  assert.equal(r.after.dirt, 'dd');
  assert.deepEqual(r.after.boulder, [20, 11, 'rest']);
  assert.equal(r.after.gate, true);
  assert.equal(r.after.plate, false);
  assert.equal(r.inDirt, false, 'gracz poza ziemią: ' + r.pos);
  assert.equal(r.resets, 1);
  assert.deepEqual(g.errors, []);
});

test('detektor ślepego zaułka nie odpala w pokoju z głazem, nawet gdy głaz leży w szybie bez wyjścia', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const b = T.b();
    Game.level.set(19, 12, '.'); Game.level.set(20, 12, '.');
    T.put(0, 17, 12);
    T.step(120);
    return { dead: !!Game.puz.dead, b: [b.tx, b.ty] };
  });
  assert.equal(r.dead, false);
  assert.deepEqual(g.errors, []);
});

test('rozwiązany pokój: po retry ziemia pozostaje wykopana, głaz leży na płycie, krata otwarta; R nie działa', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const b = T.b(), p = T.p(), out = {};
    T.put(0, 18, 12); T.digAll();
    for (let f = 0; f < 300 && !(b.state === 'rest' && b.ty === 14); f++) T.step(1);
    T.step(15);
    T.hold('right'); T.hold('jump'); T.step(12); T.rel('jump');
    for (let f = 0; f < 200 && !T.room().solved; f++) T.step(1);
    T.rel('right');
    out.solved = T.room().solved;
    Game.checkpointX = 3 * 16; Game.checkpointY = 11 * 16 - 8;
    Game.retry();
    const L = Game.level, nb = T.b();
    out.after = { dirt: T.dirt(), b: [nb.tx, nb.ty, nb.state], plate: Game.puz.plates[0].pressed, gate: L.solid(24, 10), solved: T.room().solved };
    T.put(0, 18, 12); T.hold('KeyR'); T.step(60); T.rel('KeyR'); T.step(3);
    out.afterR = { dirt: T.dirt(), b: [nb.tx, nb.ty] };
    return out;
  });
  assert.equal(r.solved, true);
  assert.deepEqual(r.after, { dirt: '..', b: [20, 14, 'rest'], plate: true, gate: false, solved: true });
  assert.deepEqual(r.afterR, { dirt: '..', b: [20, 14] });
  assert.deepEqual(g.errors, []);
});

test('głaz nie zabija wroga (jamnik pod nim żyje)', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const b = T.b();
    Game.level.set(19, 12, '.'); Game.level.set(20, 12, '.');
    const e = new Enemy('dachshund', 20 * TS, 14 * TS);
    Game.enemies.push(e);
    for (let f = 0; f < 120 && !(b.state === 'rest' && b.ty >= 13); f++) T.step(1);
    return { dead: e.dead, b: [b.tx, b.ty] };
  });
  assert.equal(r.dead, false);
  assert.deepEqual(g.errors, []);
});
