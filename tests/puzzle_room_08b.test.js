const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Level 8: main-route room "Głaz na płytę" (x 167-183): dig the dirt, the boulder drops onto the plate, the gate opens.
async function start(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'cave-1'), false);
    window.T = {
      p: () => Game.players[0],
      room: () => Game.puz.rooms.find(r => r.id === 'glaz'),
      put(tx, ty) { const p = Game.players[0]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      hold(k) { Engine.virtualPress(({ right: 'KeyD', left: 'KeyA', jump: 'KeyW' })[k] || k); },
      rel(k) { Engine.virtualRelease(({ right: 'KeyD', left: 'KeyA', jump: 'KeyW' })[k] || k); },
      step(n) { Engine.step(n); },
    };
    T.step(5);
  });
  return g;
}

test('Głaz na płytę: dane, checkpoint blisko, brak wrogów w pokoju, kraty i ziemia lite', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const L = Game.level, room = T.room();
    const cps = L.things.filter(x => x.type === 'checkpoint' && Math.round(x.x / TS) < room.x).map(x => Math.round(x.x / TS));
    const enemies = L.things.filter(x => ENEMY_DEFS[x.type] && Math.round(x.x / TS) >= room.x && Math.round(x.x / TS) < room.x + room.w && Math.round(x.y / TS) >= room.y && Math.round(x.y / TS) < room.y + room.h).length;
    return { main: room.main, w: room.w, enemies, near: room.x - Math.max(...cps), solid: [L.solid(173, 22), L.solid(178, 20)], noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, room)) };
  });
  assert.equal(r.main, true);
  assert.ok(r.w <= 24);
  assert.equal(r.enemies, 0);
  assert.ok(r.near <= 12, 'checkpoint za daleko: ' + r.near);
  assert.deepEqual(r.solid, [true, true]);
  assert.equal(r.noDetect, true);
  assert.deepEqual(g.errors, []);
});

test('Głaz na płytę: kopanie pod głazem, płyta otwiera bramę, pokój rozwiązany', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    T.put(168, 21);
    T.hold('KeyD');
    for (let f = 0; f < 900 && !T.room().solved; f++) {
      // dig from the side first; hop forward only once both dirt cells are gone
      const dug = Game.level.get(173, 22) === '.' && Game.level.get(174, 22) === '.';
      if (dug && f % 25 === 0) T.hold('KeyW'); else T.rel('KeyW');
      T.step(1);
    }
    T.rel('KeyW');
    T.rel('KeyD');
    out.solved = T.room().solved;
    out.boulder = Game.puz.crates.filter(c => c.kind === 'boulder').map(c => [c.tx, c.ty]);
    out.x = Math.round(T.p().x / TS);
    return out;
  });
  assert.equal(r.solved, true, JSON.stringify(r));
  assert.deepEqual(g.errors, []);
});

test('Głaz na płytę: nie do ominięcia: skoki ze wszystkich miejsc przed pokojem nie przechodzą bramy (178) przed rozwiązaniem; R wraca do początku', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), room = T.room(), L = Game.level, out = { runs: 0, leaks: [] };
    const starts = [];
    for (let x = 150; x < 178; x++) for (let y = 1; y < L.h - 1; y++) if (L.solid(x, y + 1) && !L.solid(x, y) && !L.solid(x, y - 1)) starts.push([x, y]);
    Game.enemies.length = 0;
    for (const [sx, sy] of starts) for (const dir of ['right', 'left', null]) for (const sp of [false, true]) for (const [J, P] of [[6, 40], [14, 40], [26, 50], [10, 22]]) {
      Puzzle.resetRoom(Game, room, false);
      T.put(sx, sy); p.invuln = 1e9; p.hp = 3;
      if (dir) T.hold(dir);
      if (sp) T.hold('KeyV');
      let bad = false;
      for (let f = 0; f < 140 && !bad; f++) {
        if (f % P === 0) T.hold('jump');
        if (f % P === J) T.rel('jump');
        T.step(1);
        if (!room.solved && p.x + p.w > 178 * TS) bad = true;
      }
      T.rel('right'); T.rel('left'); T.rel('jump'); T.rel('KeyV'); T.step(2);
      out.runs++;
      if (bad) out.leaks.push([sx, sy, dir, sp, J, P]);
    }
    // R: dig the dirt, then reset: dirt and boulder return, nobody is stuck
    Puzzle.resetRoom(Game, room, false);
    T.put(171, 21); T.hold('right'); T.step(40); T.rel('right');
    const dug = L.get(173, 22) === '.';
    T.hold('KeyR'); T.step(60); T.rel('KeyR'); T.step(5);
    out.reset = { dug, dirt: [L.get(173, 22), L.get(174, 22)], boulder: Game.puz.crates.filter(c => c.kind === 'boulder').map(c => [c.tx, c.ty]), dead: !!Game.puz.dead };
    return out;
  });
  assert.ok(r.runs > 400, 'za mało prób: ' + r.runs);
  assert.deepEqual(r.leaks.slice(0, 5), [], 'obejście: ' + r.leaks.length);
  assert.equal(r.reset.dead, false);
  assert.deepEqual(r.reset.boulder, [[174, 21]], JSON.stringify(r.reset));
  assert.deepEqual(g.errors, []);
});
