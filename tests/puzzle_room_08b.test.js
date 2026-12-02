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
      hold(k) { Engine.virtualPress(k); },
      rel(k) { Engine.virtualRelease(k); },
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
