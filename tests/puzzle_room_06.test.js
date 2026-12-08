const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { start: kitStart, BYPASS } = require('./puzzle_kit');

// Pokój „Most z bumerangu” (poziom 6, city-2): x 249..272, przepaść 254–259 pod niskim sufitem, most (rząd 15), dźwignia na 260,
// za nią dwie skrzynie, dwie płyty (266, 267), kraty 268 i 270 wokół muru 269 (3 kafle). Minimum solvera: 9 pchnięć.
async function start(t, two) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'city-2'), !!two);
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW', action: 'KeyC' };
    window.T = {
      p: () => Game.players[0],
      room: () => Game.puz.rooms.find(r => r.id === 'most'),
      bridge: () => Game.puz.bridges[0],
      lever: () => Game.puz.levers[0],
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; p.invuln = 0; },
      walk(dir, until, max) { T.hold(dir); for (let f = 0; f < (max || 300) && !until(); f++) T.step(1); T.rel(dir); T.step(2); },
      throwBanana() { T.hold('action'); T.step(1); T.rel('action'); },
      row(y) { return Array.from({ length: 14 }, (_, i) => Game.level.get(252 + i, y)).join(''); },
    };
    T.step(5);
  }, !!two);
  return g;
}

test('Most z bumerangu: dane pokoju, główny, bez wrogów, checkpoint blisko, przepaść 6 kafli', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const room = T.room(), L = Game.level, b = Game.puz.bridges[0], lv = Game.puz.levers[0];
    const cps = L.things.filter(x => x.type === 'checkpoint').map(c => Math.round(c.x / TS)).sort((a, c) => a - c);
    const gap = []; for (let x = 250; x < 266; x++) if (!L.solid(x, 15)) gap.push(x);
    return {
      main: room.main, w: room.w, gap, bridge: [b.tx, b.ty, b.w, b.n], lever: [lv.tx, lv.ty, lv.on],
      near: cps.filter(x => x < room.x).pop(), roomX: room.x,
      enemies: L.things.filter(x => ENEMY_DEFS[x.type] && Math.round(x.x / TS) >= room.x && Math.round(x.x / TS) < room.x + room.w).length,
      nums: L.things.filter(x => x.type === 'checkpoint').map(c => c.n).sort(),
      tiles: [254, 257, 259].map(x => L.get(x, 15)), noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, room)),
      solidLever: L.solid(260, 14),
    };
  });
  assert.equal(r.main, true);
  assert.ok(r.w <= 24);
  assert.deepEqual(r.gap, [254, 255, 256, 257, 258, 259]);
  assert.deepEqual(r.bridge, [254, 15, 6, 0]);
  assert.deepEqual(r.lever, [260, 14, false]);
  assert.ok(r.roomX - r.near <= 12, 'checkpoint blisko: ' + (r.roomX - r.near));
  assert.equal(r.enemies, 0);
  assert.deepEqual(r.nums, [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(r.tiles, ['.', '.', '.'], 'wsunięty most nic nie blokuje');
  assert.equal(r.noDetect, true, 'dopóki most schowany, detektor wyłączony');
  assert.equal(r.solidLever, false);
  assert.deepEqual(g.errors, []);
});

test('Most z bumerangu: bez rzutu nie da się przejść (skok z krawędzi spada), bumerang wysuwa most i wraca', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    // próba skoku z samej krawędzi z rozbiegu
    T.put(250, 14);
    T.hold('right');
    let jumped = false;
    for (let f = 0; f < 200 && !T.room().solved; f++) {
      T.step(1);
      if (!jumped && p.x + p.w >= 254 * TS - 2) { T.hold('jump'); jumped = true; }
      if (p.y > 17 * TS) break;
    }
    T.rel('right'); T.rel('jump');
    out.fell = p.y > 15 * TS && !T.room().solved;
    out.solvedAfterJump = T.room().solved;
    // rzut z krawędzi
    p.hp = 3; p.invuln = 0;
    T.put(253, 14); p.facing = 1;
    T.step(3);
    out.boomBefore = Game.puz.bridges[0].n;
    T.throwBanana();
    let hitF = -1;
    for (let f = 0; f < 60; f++) { T.step(1); if (Game.puz.levers[0].on && hitF < 0) hitF = f; }
    out.hitFrame = hitF;
    out.on = Game.puz.levers[0].on; out.n = Game.puz.bridges[0].n; out.row = T.row(15);
    out.boomLeft = Game.boomerangs.length; out.playerBoom = !!p.boom;
    out.backAll = (T.step(60), Game.boomerangs.length === 0 && !p.boom);
    return out;
  });
  assert.equal(r.fell, true, 'skok nad przepaścią 6 kafli się nie udaje');
  assert.equal(r.solvedAfterJump, false);
  assert.equal(r.boomBefore, 0);
  assert.ok(r.hitFrame >= 0 && r.hitFrame < 40, 'bumerang trafia w dźwignię: ' + r.hitFrame);
  assert.equal(r.on, true);
  assert.equal(r.n, 6, 'most wysunięty');
  assert.match(r.row, /^\.\.GGFFFFFFGGGG$|F{6}/);
  assert.equal(r.backAll, true, 'bumerang wrócił do ręki');
  assert.deepEqual(g.errors, []);
});

test('Most z bumerangu: fizycznie: rzut, most, dwie skrzynie na płyty wg solvera, skok ze skrzyni nad murem, stan zostaje po retry', async t => {
  const g = await kitStart(t, 'city-2', 'most');
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    Game.enemies.length = 0;
    T.put(250, 14);
    T.walk('right', () => p.x + p.w > 253.5 * TS, 200);
    T.throwBanana();
    T.step(60);
    out.n = Game.puz.bridges[0].n;
    T.hold('right');
    for (let f = 0; f < 200 && p.x < 259.5 * TS; f++) T.step(1);
    T.rel('right'); T.step(10);
    out.beforePush = T.crates().map(c => [c.tx, c.ty]);
    const sol = T.solve(260, 14);
    out.path = sol.path.length; out.solvable = sol.solvable;
    out.replay = T.replay(sol.path);
    out.gates = Game.puz.gates.map(q => q.closed);
    const top = T.crates()[1];
    p.x = top.x + 3; p.y = top.y - p.h; p.vx = p.vy = 0; T.step(6);
    T.hold('right');
    for (let f = 0; f < 240 && !T.room().solved; f++) {
      if (f % 40 === 0) T.hold('jump');
      if (f % 40 === 14) T.rel('jump');
      T.step(1);
    }
    T.rel('right'); T.rel('jump');
    out.solved = T.room().solved; out.hp = p.hp;
    out.snap = JSON.stringify(Game.puzState.solved.most.levers);
    T.hold('KeyR'); T.step(50); T.rel('KeyR');
    out.stillOn = Game.puz.levers[0].on && Game.puz.bridges[0].n === 6;
    Game.checkpointX = 250 * TS; Game.checkpointY = 14 * TS;
    Game.retry();
    out.afterRetry = [Game.puz.levers[0].on, Game.puz.bridges[0].n, Game.level.get(256, 15)];
    return out;
  });
  assert.equal(r.n, 6);
  assert.deepEqual(r.beforePush, [[261, 14], [263, 14]]);
  assert.equal(r.solvable, true);
  assert.equal(r.path, 9);
  assert.equal(r.replay.failed, null, JSON.stringify(r.replay));
  assert.equal(r.replay.pushed, 9);
  assert.deepEqual(r.gates, [false, false]);
  assert.equal(r.solved, true, JSON.stringify(r));
  assert.equal(r.hp, 9, 'bez utraty tortu');
  assert.equal(r.snap, '{"dzwignia":true}');
  assert.equal(r.stillOn, true);
  assert.deepEqual(r.afterRetry, [true, 6, 'F']);
  await g.shot('puzzle-room-06');
  assert.deepEqual(g.errors, []);
});

test('Most z bumerangu: model solvera z wysuniętym mostem: strict ≥ 5 ruchów, każda skrzynia potrzebna, bez skrzyń nie ma wyjścia', async t => {
  const g = await kitStart(t, 'city-2', 'most');
  const r = await g.page.evaluate(() => {
    const room = T.room(), L = Game.level;
    Game.puz.levers[0].on = true; Game.puz.bridges[0].n = 6;
    for (let i = 0; i < 6; i++) L.set(254 + i, 15, 'F');
    const crates = room.crates.map(c => [c.tx, c.ty]), m = Puzzle.model(Game, room);
    const moves = path => path.reduce((n, mv, i) => n + (i === 0 || path[i - 1].crate !== mv.crate || path[i - 1].dir !== mv.dir ? 1 : 0), 0);
    const full = PuzzleSolver.solve(m, { crates, player: { x: 253, y: 14 } }, {});
    const without = crates.map((_, i) => PuzzleSolver.solve(m, { crates: crates.filter((_, j) => j !== i), player: { x: 253, y: 14 } }, {}).solvable);
    const none = PuzzleSolver.solve(m, { crates: [], player: { x: 253, y: 14 } }, { lenient: true }).solvable;
    T.put(253, 14); const retracted = Puzzle.deadEnd(Game, room, [T.p()]);
    return { solvable: full.solvable, pushes: full.pushes, moves: moves(full.path), without, none, retracted, noDetect: Puzzle.modules.some(mm => mm.noDetect && mm.noDetect(Game, room)) };
  });
  assert.equal(r.solvable, true);
  assert.ok(r.pushes >= 5 && r.moves >= 5, 'pchnięć ' + r.pushes + ', ruchów ' + r.moves);
  assert.deepEqual(r.without, [false, false]);
  assert.equal(r.none, false);
  assert.equal(r.noDetect, false, 'po wysunięciu mostu detektor działa');
  assert.equal(r.retracted, false);
  assert.deepEqual(g.errors, []);
});

test('Most z bumerangu: wysunięty most, a skrzynie zepchnięte w ślepy zaułek: detektor wykrywa', async t => {
  const g = await kitStart(t, 'city-2', 'most');
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {}, cs = T.crates();
    Game.enemies.length = 0;
    T.put(253, 14); p.facing = 1; T.step(3); T.throwBanana(); T.step(60);
    T.put(260, 14); T.step(10);
    T.step(150);
    out.fresh = !!Game.puz.dead;
    // stos dwóch skrzyń na 265 (górnej nie da się pchnąć, dolna przygnieciona), nic nie otworzy krat
    cs[0].tx = 265; cs[0].x = 265 * TS; cs[0].ty = 14; cs[0].y = 14 * TS;
    cs[1].tx = 265; cs[1].x = 265 * TS; cs[1].ty = 13; cs[1].y = 13 * TS;
    cs.forEach(c => { c.state = 'rest'; c.rest = 99; });
    T.put(260, 14); T.step(120);
    out.stack = !!Game.puz.dead;
    return out;
  });
  assert.equal(r.fresh, false);
  assert.equal(r.stack, true, 'detektor działa po wysunięciu mostu');
  assert.deepEqual(g.errors, []);
});

test('Most z bumerangu: R i śmierć w nierozwiązanym pokoju chowają most, detektor nie daje alarmu', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    T.put(253, 14); p.facing = 1; T.step(3);
    T.throwBanana(); T.step(60);
    out.on = [Game.puz.levers[0].on, Game.puz.bridges[0].n];
    T.put(252, 14);
    T.hold('KeyR'); T.step(50); T.rel('KeyR'); T.step(40);
    out.afterR = [Game.puz.levers[0].on, Game.puz.bridges[0].n, T.row(15), Game.puzState.resets.most];
    // wysuń znów, wyjdź z pokoju, respawn (np. po śmierci partnera) chowa most
    T.put(253, 14); p.facing = 1; T.step(3);
    T.throwBanana(); T.step(60);
    out.on2 = Game.puz.bridges[0].n;
    T.put(240, 14); T.step(2); Puzzle.onRespawn(Game); T.step(20);
    out.afterDeath = [Game.puz.levers[0].on, Game.puz.bridges[0].n, p.x / TS];
    // długi postój w pokoju bez rzutu: żaden alarm
    T.put(252, 14); T.step(400);
    out.dead = !!Game.puz.dead;
    return out;
  });
  assert.deepEqual(r.on, [true, 6]);
  assert.equal(r.afterR[0], false);
  assert.equal(r.afterR[1], 0);
  assert.equal(r.afterR[3], 1);
  assert.equal(r.on2, 6);
  assert.deepEqual(r.afterDeath.slice(0, 2), [false, 0]);
  assert.equal(r.dead, false);
  assert.deepEqual(g.errors, []);
});

test('Most z bumerangu: wysunięcie mostu pod graczem nie wciąga go w kafel, wsunięcie czeka aż zejdzie', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    Game.puz.levers[0].on = false;
    T.put(253, 14); p.facing = 1; T.step(3);
    T.throwBanana(); T.step(60);
    T.put(256, 14); T.step(5);
    out.onBridge = p.onGround && Math.abs(p.y + p.h - 15 * TS) < 1;
    // dźwignia przełączona przy graczu na moście: nie chowa się
    Game.puz.levers[0].cool = 0; Game.puz.levers[0].on = true;
    T.hold('KeyS'); T.step(1); T.rel('KeyS');
    T.step(30);
    out.stillBridge = Game.puz.bridges[0].n;
    out.y = p.y + p.h;
    return out;
  });
  assert.equal(r.onBridge, true);
  assert.equal(r.stillBridge, 6);
  assert.deepEqual(g.errors, []);
});

test('Most z bumerangu: nie da się ominąć: skoki, dash, hak i balon z całego odcinka przed przepaścią bez rzutu (obie małpy)', async t => {
  const g = await kitStart(t, 'city-2', 'most');
  const r = await g.page.evaluate(BYPASS, [232, 253, 8, 22, 260, 1500, 777]);
  assert.equal(r.bypass, null, JSON.stringify(r.bypass));
  assert.ok(r.trials >= 1500);
  assert.deepEqual(g.errors, []);
});
