const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Level 9 (cave-2): main-route room "magnes" (x 9..32, island floor row 19, iron crate 13, spikes 15..18, plate 20,
// magnet block (21,18), gate 26 rows 16..18, gift 29 in the goal).
async function start(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'cave-2'), false);
    Game.enemies.length = 0;
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW', throw: 'KeyC' };
    window.T = {
      p: () => Game.players[0],
      room: () => Game.puz.rooms.find(r => r.id === 'magnes'),
      c: () => T.room().crates[0],
      m: () => Game.puz.magnet.list[0],
      closed: () => Game.level.solid(26, 17),
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.invuln = 1e9; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      // brute force: every standing cell in [x0, x1] (a row 0..31), 2 directions x 3 jump styles x 2 hold lengths, 100 frames; bypass = solved or past x >= bound
      brute(id, x0, x1, bound, skip) {
        const L = Game.level, room = T.room(id), p = Game.players[0], out = { runs: 0, bypass: [] };
        const stand = (x, y) => (L.solid(x, y + 1) || L.oneWay(x, y + 1)) && !L.solid(x, y) && !L.solid(x, y - 1) && !L.water(x, y);
        for (let x = x0; x <= x1; x++) for (let y = 2; y < L.h - 2; y++) {
          if (!stand(x, y) || (skip && skip(x, y))) continue;
          for (const dir of [-1, 1]) for (const mode of [0, 1, 2]) for (const relDir of [0, 1]) {
            T.put(x, y); T.step(2);
            const dk = dir > 0 ? 'right' : 'left';
            T.hold(dk);
            for (let f = 0; f < 100; f++) {
              if (mode === 2) { if (p.onGround && f % 20 === 0) T.hold('jump'); if (f % 20 === 8) T.rel('jump'); }
              else if (f === 2) T.hold('jump');
              else if (f === (mode ? 22 : 6)) T.rel('jump');
              if (relDir && f === 16) T.rel(dk);
              T.step(1);
              if (Game.state !== 'play') break;
              if (room.solved || p.cx >= bound * TS) { out.bypass.push([x, y, dir, mode, relDir, f]); break; }
            }
            T.rel(dk); T.rel('jump'); T.step(3);
            Game.state = 'play'; p.dead = false; p.hp = Math.max(p.hp, 3);
            Puzzle.resetRoom(Game, room, false); room.solved = false;
            out.runs++;
            if (out.bypass.length) return out;
          }
        }
        return out;
      },
      tap(k, n) { T.hold(k); T.step(n || 2); T.rel(k); },
      until(fn, max) { for (let f = 0; f < (max || 300) && !fn(); f++) T.step(1); },
      banana() { T.put(22, 18); T.p().facing = -1; T.step(3); T.tap('throw', 2); },
    };
    T.step(5);
  });
  return g;
}

test('Magnes: dane pokoju (trasa główna, <= 24 szer., checkpoint blisko, bez wrogów, noDetect, żelazna skrzynia)', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const room = T.room(), L = Game.level;
    const gift = L.things.find(x => x.type === 'gift' && Math.round(x.x / TS) >= room.goal.x && Math.round(x.x / TS) < room.goal.x + room.goal.w);
    const cps = L.things.filter(x => x.type === 'checkpoint').map(c => Math.round(c.x / TS)).sort((a, b) => a - b);
    const inRect = x => Math.round(x.x / TS) >= room.x && Math.round(x.x / TS) < room.x + room.w && Math.round(x.y / TS) >= room.y && Math.round(x.y / TS) < room.y + room.h;
    return {
      main: room.main, w: room.w, crates: room.crates.map(c => [c.tx, c.ty, !!c.iron]), plates: room.plates.length, gates: room.gates.length, gift: !!gift,
      noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, room)), magnetOn: T.m().on, closed: T.closed(),
      nearCp: cps.filter(x => x < room.x).pop(), roomX: room.x, nums: L.things.filter(x => x.type === 'checkpoint').map(c => c.n).sort((a, b) => a - b),
      foreign: L.things.filter(x => (ENEMY_DEFS[x.type] || x.type === 'heart' || x.type === 'spikes') && inRect(x)).length,
      foreignSpikes: (() => { let n = 0; for (let x = room.x; x < room.x + room.w; x++) for (let y = room.y; y < room.y + room.h; y++) if (L.hazard(x, y) && !(x >= 15 && x <= 18 && y === 18)) n++; return n; })(),
    };
  });
  assert.equal(r.main, true);
  assert.ok(r.w <= 24);
  assert.deepEqual(r.crates, [[13, 18, true]]);
  assert.equal(r.plates, 1);
  assert.equal(r.gates, 1);
  assert.ok(r.gift);
  assert.equal(r.noDetect, true);
  assert.equal(r.magnetOn, false);
  assert.equal(r.closed, true);
  assert.ok(r.roomX - r.nearCp <= 12, 'checkpoint: ' + (r.roomX - r.nearCp));
  assert.deepEqual(r.nums, r.nums.map((_, i) => i + 1), 'checkpointy kolejno');
  assert.equal(r.foreign, 0);
  assert.equal(r.foreignSpikes, 0);
  assert.deepEqual(g.errors, []);
});

test('Magnes: fizycznie: ze startu po stopniach na wyspę i po platformach nad murem do kieszeni', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    const row = () => Math.floor((p.y + p.h - 1) / TS);
    // one hop: jump held 20 frames, right released at frame rf; must land on row ty, centre in tiles x0..x1
    const hop = (rf, x0, x1, ty) => {
      T.hold('right'); T.hold('jump');
      for (let f = 0; f < 80; f++) { T.step(1); if (f === rf) T.rel('right'); if (f === 20) T.rel('jump'); }
      T.rel('right'); T.rel('jump'); T.step(5);
      const cx = Math.floor(p.cx / TS);
      (out.log = out.log || []).push([cx, row(), p.onGround]);
      return p.onGround && row() === ty && cx >= x0 && cx <= x1;
    };
    out.route = [];
    // [from cell, release-right frame, landing x range, landing row]
    for (const [fx, fy, rf, x0, x1, ty] of [[2, 26, 14, 4, 5, 24], [5, 24, 14, 6, 7, 22], [7, 22, 14, 7, 9, 20], [9, 18, 14, 11, 13, 16], [13, 16, 14, 15, 16, 14], [16, 14, 14, 18, 20, 12], [20, 12, 2, 21, 21, 12]]) {
      T.put(fx, fy); T.step(3);
      out.route.push(hop(rf, x0, x1, ty));
    }
    T.put(9, 18); T.step(3);
    out.island = row();
    T.put(21, 12); T.step(3);
    // drop into the pocket
    T.hold('right'); T.until(() => p.onGround && p.y + p.h > 17 * TS, 60); T.rel('right'); T.step(10);
    out.pocket = [Math.floor(p.cx / TS), Math.floor((p.y + p.h - 1) / TS)];
    return out;
  });
  assert.deepEqual(r.route, [true, true, true, true, true, true, true], JSON.stringify(r.log));
  assert.equal(r.island, 18);
  assert.equal(r.pocket[1], 18);
  assert.ok(r.pocket[0] >= 22 && r.pocket[0] <= 25, 'kieszeń: ' + r.pocket);
  assert.deepEqual(g.errors, []);
});

test('Magnes: fizycznie: bez banana nie da się przejść; banan ciągnie skrzynię nad kolcami na płytę, krata się otwiera, prezent osiągnięty', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    out.idle = (T.step(60), [T.c().tx, T.m().on, T.closed()]);
    T.banana();
    T.until(() => T.m().on, 20);
    out.on = T.m().on;
    T.until(() => !T.closed(), 400);
    T.step(10);
    out.cell = [T.c().tx, T.c().ty, T.c().state];
    out.gate = !T.closed(); out.hp = p.hp;
    T.hold('right');
    T.until(() => T.room().solved, 200);
    T.rel('right');
    out.solved = T.room().solved;
    return out;
  });
  assert.deepEqual(r.idle, [13, false, true]);
  assert.equal(r.on, true);
  assert.deepEqual(r.cell, [20, 18, 'rest']);
  assert.equal(r.gate, true);
  assert.equal(r.solved, true);
  await g.shot('puzzle-room-09c');
  assert.deepEqual(g.errors, []);
});

test('Magnes: nie do ominięcia: z prawej strony (odłamek 30..33) i z wyspy nie da się wejść do celu przed rozwiązaniem; R wraca do początku', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), room = T.room(), out = {};
    // from the right shard (stand row 22): the island end is 4 rows up
    T.put(32, 22); T.hold('left'); T.hold('jump');
    for (let f = 0; f < 60; f++) { T.step(1); if (f === 20) T.rel('jump'); }
    T.rel('left'); T.rel('jump'); T.step(10);
    out.fromShard = p.y + p.h <= 19 * TS && p.cx > 27 * TS;
    // from the island, left of the wall: the wall (rows 13..17) and the gate (rows 16..18) stop him
    T.put(20, 17); T.hold('right'); T.hold('jump');
    for (let f = 0; f < 60; f++) { T.step(1); if (f === 18) T.rel('jump'); }
    T.rel('right'); T.rel('jump'); T.step(10);
    out.beyond = p.cx > 27 * TS && p.cy < 19 * TS;
    out.solvedEarly = room.solved;
    // R: toggle the magnet, let the crate fly, then reset
    T.m().on = true; T.until(() => !T.closed(), 400);
    T.put(23, 18); T.hold('KeyR'); T.step(50); T.rel('KeyR'); T.step(5);
    out.reset = { c: [T.c().tx, T.c().state], on: T.m().on, gate: T.closed(), resets: Game.puzState.resets.magnes };
    // second toggle with the crate on the plate: crate stays, no lock
    T.m().on = true; T.until(() => !T.closed(), 400); T.step(20);
    T.m().on = false; T.step(30);
    out.stays = [T.c().tx, T.closed()];
    return out;
  });
  assert.equal(r.fromShard, false);
  assert.equal(r.beyond, false);
  assert.equal(r.solvedEarly, false);
  assert.deepEqual(r.reset, { c: [13, 'rest'], on: false, gate: true, resets: 1 });
  assert.deepEqual(r.stays, [20, false]);
  assert.deepEqual(g.errors, []);
});

test('Magnes: nie do ominięcia: brute-force skoków z każdego miejsca przed celem (start, schody, wyspa) nie daje przejścia; mur 26 domknięty od nieba do ziemi', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const L = Game.level, gaps = [];
    for (let y = 0; y <= 27; y++) if (!L.solid(26, y) && y < 16 || (!L.solid(26, y) && y > 18)) gaps.push(y);
    return { gaps, brute: T.brute('magnes', 0, 25, 27) };
  });
  assert.deepEqual(r.gaps, []);
  assert.deepEqual(r.brute.bypass, [], 'prób: ' + r.brute.runs);
  assert.ok(r.brute.runs > 100, 'prób: ' + r.brute.runs);
  assert.deepEqual(g.errors, []);
});
