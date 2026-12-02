const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Synthetic level: pokój „most” (x 4..30), przepaść 12..17, most w rzędzie 12, dźwignia na 18.
async function room(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    LEVELS.push({
      id: 'lever-test', name: 'test', tileset: 'city', bg: 'city', w: 50, h: 16, start: { x: 6, y: 11 },
      build(L) {
        L.ground(0, 11, 12);
        L.ground(18, 49, 12);
        L.water_(12, 17, 14);
        L.add('puzzle', 4, 8, { id: 'most', w: 27, h: 5, goal: { x: 24, y: 8, w: 5, h: 4 }, main: true });
        L.add('bridge', 12, 12, { w: 6, id: 'b1' });
        L.add('lever', 18, 11, { id: 'l1', target: 'b1' });
      },
    });
    Engine.seed(5);
    Game.start(LEVELS.length - 1, false);
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW', action: 'KeyC', down: 'KeyS' };
    window.T = {
      p: () => Game.players[0],
      lever: () => Game.puz.levers[0],
      bridge: () => Game.puz.bridges[0],
      room: () => Game.puz.rooms[0],
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; p.invuln = 0; },
      throwBanana() { T.hold('action'); T.step(1); T.rel('action'); },
      row: () => Array.from({ length: 8 }, (_, i) => Game.level.get(11 + i, 12)).join(''),
    };
    T.step(5);
  });
  return g;
}

test('dźwignia: bumerang trafia, zawraca, most wysuwa się kafel po kaflu', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const out = { init: [T.lever().on, T.bridge().n, T.row()] };
    T.put(11, 11); T.p().facing = 1; T.step(3);
    T.throwBanana();
    const seen = [];
    for (let f = 0; f < 80; f++) { T.step(1); if (!seen.includes(T.bridge().n)) seen.push(T.bridge().n); }
    out.seen = seen; out.on = T.lever().on; out.row = T.row(); out.booms = Game.boomerangs.length;
    return out;
  });
  assert.deepEqual(r.init.slice(0, 2), [false, 0]);
  assert.match(r.init[2], /^G\.{6}G/);
  assert.equal(r.on, true);
  assert.deepEqual(r.seen, [0, 1, 2, 3, 4, 5, 6]);
  assert.match(r.row, /^GFFFFFFG/);
  assert.equal(r.booms, 0, 'bumerang wrócił');
  assert.deepEqual(g.errors, []);
});

test('dźwignia: bumerang spoza zasięgu nie dolatuje', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    T.put(9, 11); T.p().facing = 1; T.step(3);
    T.throwBanana(); T.step(60);
    return { far: T.lever().on };
  });
  assert.equal(r.far, false, 'za daleko (zasięg 5,6 kafla): bumerang nie dolatuje');
  assert.deepEqual(g.errors, []);
});

test('dźwignia: gracz przełącza ją klawiszem w dół; wsunięcie mostu czeka aż zejdzie', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    T.lever().on = true; T.step(60);
    out.ext = T.bridge().n;
    T.put(14, 11); T.step(3);
    out.onBridge = p.onGround && Math.abs(p.y + p.h - 12 * TS) < 1;
    T.put(18, 11); T.step(3);
    T.hold('down'); T.step(1); T.rel('down'); T.step(2);
    out.off = T.lever().on;
    T.lever().on = true; T.lever().cool = 0; T.step(60);
    out.again = T.bridge().n;
    T.put(14, 11); T.step(3);
    T.lever().on = false; T.lever().cool = 0;
    T.step(60);
    out.standing = [T.bridge().n, p.onGround, Math.round(p.y + p.h)];
    T.put(8, 11); T.step(40);
    out.retracted = T.bridge().n;
    return out;
  });
  assert.equal(r.ext, 6);
  assert.equal(r.onBridge, true);
  assert.equal(r.off, false, 'w dół przy dźwigni przełącza');
  assert.equal(r.again, 6);
  assert.deepEqual(r.standing.slice(0, 2), [6, true], 'most nie znika pod graczem');
  assert.equal(r.retracted, 0);
  assert.deepEqual(g.errors, []);
});

test('dźwignia: reset (R), respawn i teleport wsuwają most w nierozwiązanym pokoju; rozwiązany zostaje', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    const extend = () => { T.put(11, 11); p.facing = 1; T.step(3); T.throwBanana(); T.step(70); };
    extend(); out.a = [T.lever().on, T.bridge().n];
    T.put(10, 11);
    T.hold('KeyR'); T.step(50); T.rel('KeyR'); T.step(40);
    out.afterR = [T.lever().on, T.bridge().n, Game.level.get(14, 12)];
    extend();
    Game.checkpointX = null;
    Puzzle.teleportAll(Game, T.room()); T.step(40);
    out.afterTele = [T.lever().on, T.bridge().n];
    extend();
    T.put(2, 11); Puzzle.onRespawn(Game); T.step(40);
    out.afterRespawn = [T.lever().on, T.bridge().n];
    // rozwiązanie pokoju utrwala stan
    extend();
    T.put(14, 11); p.x = 14 * TS; T.step(2);
    p.x = 25 * TS; p.y = 9 * TS; p.vy = 0; T.step(3);
    out.solved = T.room().solved;
    out.snap = Game.puzState.solved.most.levers;
    T.put(10, 11);
    T.hold('KeyR'); T.step(50); T.rel('KeyR'); T.step(10);
    out.keep = [T.lever().on, T.bridge().n];
    Game.checkpointX = 6 * TS; Game.checkpointY = 11 * TS;
    Game.retry();
    out.retry = [T.lever().on, T.bridge().n, Game.level.get(14, 12)];
    return out;
  });
  assert.deepEqual(r.a, [true, 6]);
  assert.deepEqual(r.afterR, [false, 0, '.']);
  assert.deepEqual(r.afterTele, [false, 0]);
  assert.deepEqual(r.afterRespawn, [false, 0]);
  assert.equal(r.solved, true);
  assert.deepEqual(r.snap, { l1: true });
  assert.deepEqual(r.keep, [true, 6]);
  assert.deepEqual(r.retry, [true, 6, 'F']);
  assert.deepEqual(g.errors, []);
});
