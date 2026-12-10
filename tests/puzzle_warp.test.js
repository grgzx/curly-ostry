const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Synthetic room "Portal": room rect x 4..27, y 5..13 (footprint 24 x 9), wall x 16 splits it, warps A (10,13) and B (20,13),
// crate (7,13), plate (21,13), gate (24,10) h 4, goal x 25..27 y 10..13.
async function room(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    LEVELS.push({
      id: 'warp-test', name: 'test', tileset: 'cave', bg: 'cave', w: 40, h: 18, start: { x: 6, y: 12 },
      build(L) {
        L.ground(0, 39, 14);
        L.wall(16, 0, 13);
        L.add('warp', 10, 13, { pair: 'blue' });
        L.add('warp', 20, 13, { pair: 'blue' });
        L.add('crate', 7, 13);
        L.add('plate', 21, 13, { color: 'a' });
        L.add('gate', 24, 10, { h: 4, color: 'a' });
        L.add('puzzle', 4, 5, { id: 'portal', w: 24, h: 12 - 3, goal: { x: 25, y: 10, w: 3, h: 4 }, main: true });
      },
    });
    Engine.seed(5);
    Game.start(LEVELS.length - 1, false);
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW' };
    window.T = {
      p: () => Game.players[0],
      c: () => Game.puz.crates[0],
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      cell: () => { const p = Game.players[0]; return [Math.floor(p.cx / TS), Math.floor((p.y + p.h - 1) / TS)]; },
      room: () => Game.puz.rooms.find(r => r.id === 'portal'),
      // walk until the cell is reached or a warp moved the player
      walkTo(tx, max = 200) {
        const p = Game.players[0], d = tx * TS + 3 > p.x ? 'right' : 'left';
        T.hold(d);
        for (let f = 0, x0 = p.x; f < max && T.cell()[0] !== tx && Math.abs(p.x - x0) < 60; f++) { x0 = p.x; T.step(1); }
        T.rel(d);
      },
    };
    T.step(5);
  });
  return g;
}

test('dane: dwa ciepłe portale w parze, detektor ślepego zaułka włączony, krata zamknięta', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const P = Game.puz;
    return { n: P.warps.length, linked: P.warps[0].partner === P.warps[1] && P.warps[1].partner === P.warps[0], noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, T.room())), gate: Game.level.solid(24, 11), wall: Game.level.solid(16, 13) };
  });
  assert.equal(r.n, 2); assert.equal(r.linked, true); assert.equal(r.noDetect, false); assert.equal(r.gate, true); assert.equal(r.wall, true);
  assert.deepEqual(g.errors, []);
});

test('gracz wchodzący w portal A pojawia się w B (po drugiej stronie muru)', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    T.put(8, 13); T.walkTo(10); T.step(3);
    return { cell: T.cell(), vx: T.p().vx };
  });
  assert.deepEqual(r.cell, [20, 13]);
  assert.deepEqual(g.errors, []);
});

test('cooldown: szybki powrót nie przenosi, po wyjściu i 30 klatkach działa w drugą stronę', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    T.put(9, 13); T.walkTo(10); T.step(2);
    out.arrived = T.cell();
    T.step(2); out.stay = T.cell();
    T.walkTo(21); T.walkTo(20); T.step(3);
    out.quickBack = T.cell(); out.cd = T.p().warpCd;
    T.step(60); out.still = T.cell();
    T.walkTo(21); T.step(40); T.walkTo(20); T.step(3);
    out.back = T.cell();
    return out;
  });
  assert.deepEqual(r.arrived, [20, 13]);
  assert.deepEqual(r.stay, [20, 13]);
  assert.deepEqual(r.quickBack, [20, 13]);
  assert.ok(r.cd > 0, 'cooldown: ' + r.cd);
  assert.deepEqual(r.still, [20, 13]);
  assert.deepEqual(r.back, [10, 13]);
  assert.deepEqual(g.errors, []);
});

test('skrzynia wepchnięta w A pojawia się w B, wjeżdża o kafel dalej na płytę i otwiera kratę; gracz dochodzi do celu', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const c = T.c(), out = {};
    T.put(6, 13); T.hold('right');
    for (let f = 0; f < 300 && !(c.tx === 21 && c.state === 'rest'); f++) T.step(1);
    out.crate = [c.tx, c.ty, c.state]; out.gate = Game.level.solid(24, 11); out.plate = Game.puz.plates[0].pressed;
    T.rel('right'); T.step(10);
    T.put(9, 13); T.walkTo(10); T.step(3);
    out.at = T.cell();
    T.hold('right'); T.hold('jump'); T.step(12); T.rel('jump');
    for (let f = 0; f < 300 && !T.room().solved; f++) T.step(1);
    T.rel('right');
    out.solved = T.room().solved;
    return out;
  });
  assert.deepEqual(r.crate, [21, 13, 'rest']);
  assert.equal(r.plate, true);
  assert.equal(r.gate, false);
  assert.deepEqual(r.at, [20, 13]);
  assert.equal(r.solved, true);
  await g.shot('puzzle-warp-room');
  assert.deepEqual(g.errors, []);
});

test('skrzynia nie wchodzi w portal, gdy partner jest zajęty (push odmówiony)', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const c = T.c();
    Game.puz.crates.push({ kind: 'crate', sx: 20, sy: 13, tx: 20, ty: 13, x: 320, y: 208, w: 16, h: 16, state: 'rest', dir: 0, t: 0, vy: 0, rest: 99, wpTx: 20, wpTy: 13, warpOn: true, touchN: 0, touch: false, lift: 0, room: T.room(), pusher: null });
    c.tx = 9; c.x = 9 * TS; T.put(7, 13);
    T.hold('right'); T.step(120); T.rel('right');
    return { crate: [c.tx, c.ty, c.state], other: [Game.puz.crates[1].tx, Game.puz.crates[1].ty] };
  });
  assert.deepEqual(r.crate, [9, 13, 'rest']);
  assert.deepEqual(r.other, [20, 13]);
  assert.deepEqual(g.errors, []);
});

test('R przywraca skrzynię, kratę i zeruje cooldown portali', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const c = T.c(), out = {};
    T.put(6, 13); T.hold('right');
    for (let f = 0; f < 300 && !(c.tx === 21 && c.state === 'rest'); f++) T.step(1);
    T.rel('right');
    T.put(19, 13); T.step(2);
    T.hold('KeyR'); T.step(50); T.rel('KeyR'); T.step(5);
    out.crate = [c.tx, c.ty, c.state]; out.gate = Game.level.solid(24, 11); out.plate = Game.puz.plates[0].pressed;
    out.resets = Game.puzState.resets.portal; out.cd = T.p().warpCd;
    T.put(9, 13); T.walkTo(10); T.step(3); out.warp = T.cell();
    return out;
  });
  assert.deepEqual(r.crate, [7, 13, 'rest']);
  assert.equal(r.gate, true);
  assert.equal(r.plate, false);
  assert.equal(r.resets, 1);
  assert.deepEqual(r.warp, [20, 13]);
  assert.deepEqual(g.errors, []);
});

test('rozwiązany pokój po retry zachowuje wynik (skrzynia na płycie, krata otwarta); R nie działa', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const c = T.c(), out = {};
    T.put(6, 13); T.hold('right');
    for (let f = 0; f < 300 && !(c.tx === 21 && c.state === 'rest'); f++) T.step(1);
    T.rel('right');
    T.put(24, 13); T.step(5); T.put(25, 13); T.step(5);
    out.solved = T.room().solved;
    Game.checkpointX = 3 * 16; Game.checkpointY = 11 * 16;
    Game.retry();
    const nc = T.c();
    out.after = { crate: [nc.tx, nc.ty], gate: Game.level.solid(24, 11), plate: Game.puz.plates[0].pressed, solved: T.room().solved };
    T.put(10, 13); T.step(2); T.hold('KeyR'); T.step(60); T.rel('KeyR'); T.step(3);
    out.afterR = [nc.tx, nc.ty];
    return out;
  });
  assert.equal(r.solved, true);
  assert.deepEqual(r.after, { crate: [21, 13], gate: false, plate: true, solved: true });
  assert.deepEqual(r.afterR, [21, 13]);
  assert.deepEqual(g.errors, []);
});

test('R/teleport na ślepy zaułek jest bezpieczny: gracz w B po R nie jest uwięziony (może wejść w A i wrócić)', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    T.put(9, 13); T.walkTo(10); T.step(3);
    T.hold('KeyR'); T.step(50); T.rel('KeyR'); T.step(5);
    const out = { cell: T.cell(), dead: !!Game.puz.dead };
    out.sentBack = Game.players[0].x < 9 * 16;
    T.put(9, 13); T.walkTo(10); T.step(40); T.walkTo(21); T.step(40); T.walkTo(20); T.step(3);
    out.back = T.cell();
    return out;
  });
  assert.equal(r.dead, false);
  assert.equal(r.sentBack, true, 'R odsyła gracza do checkpointu przed pokojem');
  assert.deepEqual(r.back, [10, 13]);
  assert.deepEqual(g.errors, []);
});
