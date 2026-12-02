const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Pokój „Most z bumerangu” (poziom 6, city-2): przepaść 254–259, most (rząd 15), dźwignia na 260.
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
    const room = T.room(), L = Game.level, b = T.bridge(), lv = T.lever();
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
  assert.equal(r.noDetect, true);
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
    out.boomBefore = T.bridge().n;
    T.throwBanana();
    let hitF = -1;
    for (let f = 0; f < 60; f++) { T.step(1); if (T.lever().on && hitF < 0) hitF = f; }
    out.hitFrame = hitF;
    out.on = T.lever().on; out.n = T.bridge().n; out.row = T.row(15);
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

test('Most z bumerangu: fizycznie: rzut, przejście mostem, pokój rozwiązany, stan zostaje po retry', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    T.put(250, 14);
    T.walk('right', () => p.x + p.w > 253.5 * TS, 200);
    T.throwBanana();
    T.step(60);
    out.n = T.bridge().n;
    T.hold('right');
    for (let f = 0; f < 300 && !T.room().solved; f++) T.step(1);
    T.rel('right');
    out.solved = T.room().solved; out.px = p.x / TS; out.hp = p.hp;
    out.snap = JSON.stringify(Game.puzState.solved.most.levers);
    // R i śmierć nie ruszają rozwiązanego pokoju
    T.hold('KeyR'); T.step(50); T.rel('KeyR');
    out.stillOn = T.lever().on && T.bridge().n === 6;
    Game.checkpointX = 250 * TS; Game.checkpointY = 14 * TS;
    Game.retry();
    out.afterRetry = [T.lever().on, T.bridge().n, Game.level.get(256, 15)];
    return out;
  });
  assert.equal(r.n, 6);
  assert.equal(r.solved, true);
  assert.equal(r.hp, 3, 'bez utraty tortu');
  assert.ok(r.px > 261);
  assert.equal(r.snap, '{"dzwignia":true}');
  assert.equal(r.stillOn, true);
  assert.deepEqual(r.afterRetry, [true, 6, 'F']);
  await g.shot('puzzle-room-06');
  assert.deepEqual(g.errors, []);
});

test('Most z bumerangu: R i śmierć w nierozwiązanym pokoju chowają most, detektor nie daje alarmu', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    T.put(253, 14); p.facing = 1; T.step(3);
    T.throwBanana(); T.step(60);
    out.on = [T.lever().on, T.bridge().n];
    T.put(252, 14);
    T.hold('KeyR'); T.step(50); T.rel('KeyR'); T.step(40);
    out.afterR = [T.lever().on, T.bridge().n, T.row(15), Game.puzState.resets.most];
    // wysuń znów, wyjdź z pokoju, respawn (np. po śmierci partnera) chowa most
    T.put(253, 14); p.facing = 1; T.step(3);
    T.throwBanana(); T.step(60);
    out.on2 = T.bridge().n;
    T.put(240, 14); T.step(2); Puzzle.onRespawn(Game); T.step(20);
    out.afterDeath = [T.lever().on, T.bridge().n, p.x / TS];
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
    T.lever().on = false;
    T.put(253, 14); p.facing = 1; T.step(3);
    T.throwBanana(); T.step(60);
    T.put(256, 14); T.step(5);
    out.onBridge = p.onGround && Math.abs(p.y + p.h - 15 * TS) < 1;
    // dźwignia przełączona przy graczu na moście: nie chowa się
    T.lever().cool = 0; T.lever().on = true;
    T.hold('KeyS'); T.step(1); T.rel('KeyS');
    T.step(30);
    out.stillBridge = T.bridge().n;
    out.y = p.y + p.h;
    return out;
  });
  assert.equal(r.onBridge, true);
  assert.equal(r.stillBridge, 6);
  assert.deepEqual(g.errors, []);
});

test('Most z bumerangu: nie da się ominąć: skoki, dash, liany i spadanie z każdego miejsca przed przepaścią bez rzutu (obie małpy)', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'city-2'), true); T.step(5);
    const room = T.room(), L = Game.level, out = { trials: 0, bypass: null, best: 0 };
    Game.enemies.length = 0;
    const K = [{ right: 'KeyD', left: 'KeyA', jump: 'KeyW', special: 'KeyV', down: 'KeyS' }, { right: 'ArrowRight', left: 'ArrowLeft', jump: 'ArrowUp', special: 'Comma', down: 'ArrowDown' }];
    const keys = ['right', 'left', 'jump', 'special', 'down'];
    let seed = 777; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const stands = [];
    for (let x = 232; x <= 253; x++) for (let y = 8; y <= 22; y++) if (!L.solid(x, y) && !L.solid(x, y - 1) && (L.solid(x, y + 1) || L.oneWay(x, y + 1)) && !L.hazard(x, y) && !L.water(x, y)) stands.push([x, y]);
    for (let n = 0; n < 1500 && !out.bypass; n++) {
      const p = Game.players[n % 2], o = Game.players[1 - n % 2];
      const [sx, sy] = stands[Math.floor(rnd() * stands.length)];
      for (const q of Game.players) { q.dead = false; q.hook = null; q.fall = false; q.hp = 99; q.invuln = 1e9; q.dashT = 0; q.canDash = true; }
      p.x = sx * TS + 3; p.y = (sy + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true;
      if (n % 5 >= 3) { p.y -= (1 + Math.floor(rnd() * (n % 10 >= 8 ? 14 : 2))) * TS; p.onGround = false; p.vx = (rnd() - 0.3) * 3; }
      room.solved = false;
      let f = 0, st = {}, left = 0;
      for (; f < 260; f++) {
        if (--left <= 0) {
          left = 1 + Math.floor(rnd() * 25);
          for (const k of keys) st[k] = rnd() < ({ right: 0.7, jump: 0.5, special: 0.35, left: 0.12, down: 0.03 })[k];
        }
        for (const k of keys) { if (st[k]) Engine.virtualPress(K[n % 2][k]); else Engine.virtualRelease(K[n % 2][k]); }
        o.x = 2 * TS; o.y = 2 * TS; o.vx = o.vy = 0; o.hook = null; p.hp = 99; p.invuln = 1e9;
        T.step(1);
        out.best = Math.max(out.best, p.cx);
        if (p.cx > 260 * TS || room.solved) { out.bypass = { n, sx, sy, x: p.x, y: p.y }; break; }
        if (p.fall) break;
      }
      for (const k of Object.values(K[n % 2])) Engine.virtualRelease(k);
      out.trials++;
    }
    return out;
  });
  assert.equal(r.bypass, null, JSON.stringify(r.bypass));
  assert.ok(r.trials >= 1500);
    assert.deepEqual(g.errors, []);
});
