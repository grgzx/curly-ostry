const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Level 9 (cave-2): main-route room "magnes" (x 9..32, island floor row 19, barrel 10 + plug 13, iron crate 15, spikes 16..19, plate a 20,
// magnet block (21,18), crate 23 + plate b 24, gates 26 and 27 rows 16..18, barrel 28 + plug 30, gift 31 in the goal).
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
      c: () => T.room().crates.find(c => c.iron),
      barrel: tx => T.room().crates.find(c => c.kind === 'barrel' && c.sx === tx),
      plain: () => T.room().crates.find(c => c.kind === 'crate' && !c.iron),
      plugs: tx => T.room().blastCracks.filter(c => c.tx === tx && !c.broken).length,
      cell: () => Math.floor(T.p().cx / TS),
      walk(dir, until, max) { T.hold(dir); for (let f = 0; f < (max || 300) && !until(); f++) T.step(1); T.rel(dir); T.step(2); },
      face(dir) { T.hold(dir); T.step(2); T.rel(dir); T.step(2); },
      // push the barrel to rest at `to` (from the cell `from`), step back to `back`, throw a banana; returns [hp, plugs left at tx]
      blow(b, from, to, back, plugTx) {
        const p = T.p();
        T.put(from, 18);
        T.walk('right', () => b.tx === to && b.state === 'rest', 600);
        T.walk('left', () => T.cell() <= back, 200);
        T.face('right'); p.hp = 3; T.step(1);
        T.tap('throw', 2); T.step(90);
        return [p.hp, T.plugs(plugTx)];
      },
      m: () => Game.puz.magnet.list[0],
      closed: () => Game.level.solid(26, 17),
      closedB: () => Game.level.solid(27, 17),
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

test('Magnes: dane pokoju (trasa główna, <= 24 szer., dwie beczki i dwie zatyczki, dwie bramy, checkpoint blisko, bez wrogów, noDetect)', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const room = T.room(), L = Game.level;
    const gift = L.things.find(x => x.type === 'gift' && Math.round(x.x / TS) >= room.goal.x && Math.round(x.x / TS) < room.goal.x + room.goal.w);
    const cps = L.things.filter(x => x.type === 'checkpoint').map(c => Math.round(c.x / TS)).sort((a, b) => a - b);
    const inRect = x => Math.round(x.x / TS) >= room.x && Math.round(x.x / TS) < room.x + room.w && Math.round(x.y / TS) >= room.y && Math.round(x.y / TS) < room.y + room.h;
    return {
      main: room.main, w: room.w, crates: room.crates.map(c => [c.kind, c.tx, c.ty, !!c.iron]), plates: room.plates.map(p => [p.tx, p.color]), gates: room.gates.map(q => [q.tx, q.color]), gift: !!gift,
      plugs: [...new Set(room.blastCracks.map(c => c.tx))], tough: room.blastCracks.every(c => c.tough),
      noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, room)), magnetOn: T.m().on, closed: T.closed(), closedB: T.closedB(),
      nearCp: cps.filter(x => x < room.x).pop(), roomX: room.x, nums: L.things.filter(x => x.type === 'checkpoint').map(c => c.n).sort((a, b) => a - b),
      foreign: L.things.filter(x => (ENEMY_DEFS[x.type] || x.type === 'heart' || x.type === 'spikes') && inRect(x)).length,
      foreignSpikes: (() => { let n = 0; for (let x = room.x; x < room.x + room.w; x++) for (let y = room.y; y < room.y + room.h; y++) if (L.hazard(x, y) && !(x >= 16 && x <= 19 && y === 18)) n++; return n; })(),
    };
  });
  assert.equal(r.main, true);
  assert.ok(r.w <= 24);
  assert.deepEqual(r.crates.map(c => c.join()).sort(), ['barrel,10,18,false', 'barrel,28,18,false', 'crate,15,18,true', 'crate,23,18,false']);
  assert.deepEqual(r.plates, [[20, 'a'], [24, 'b']]);
  assert.deepEqual(r.gates, [[26, 'a'], [27, 'b']]);
  assert.deepEqual(r.plugs, [13, 30]);
  assert.equal(r.tough, true);
  assert.ok(r.gift);
  assert.equal(r.noDetect, true);
  assert.equal(r.magnetOn, false);
  assert.deepEqual([r.closed, r.closedB], [true, true]);
  assert.ok(r.roomX - r.nearCp <= 12, 'checkpoint: ' + (r.roomX - r.nearCp));
  assert.deepEqual(r.nums, r.nums.map((_, i) => i + 1), 'checkpointy kolejno');
  assert.equal(r.foreign, 0);
  assert.equal(r.foreignSpikes, 0);
  assert.deepEqual(g.errors, []);
});

test('Magnes: fizycznie: ze startu po stopniach na wyspę (stopnie 4..8)', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    const row = () => Math.floor((p.y + p.h - 1) / TS);
    const hop = (rf, x0, x1, ty) => {
      T.hold('right'); T.hold('jump');
      for (let f = 0; f < 80; f++) { T.step(1); if (f === rf) T.rel('right'); if (f === 20) T.rel('jump'); }
      T.rel('right'); T.rel('jump'); T.step(5);
      const cx = Math.floor(p.cx / TS);
      (out.log = out.log || []).push([cx, row(), p.onGround]);
      return p.onGround && row() === ty && cx >= x0 && cx <= x1;
    };
    out.route = [];
    for (const [fx, fy, rf, x0, x1, ty] of [[2, 26, 14, 4, 5, 24], [5, 24, 14, 6, 7, 22], [7, 22, 14, 7, 9, 20]]) {
      T.put(fx, fy); T.step(3);
      out.route.push(hop(rf, x0, x1, ty));
    }
    return out;
  });
  assert.deepEqual(r.route, [true, true, true], JSON.stringify(r.log));
  assert.deepEqual(g.errors, []);
});

test('Magnes: pełne rozwiązanie: beczka 10 i banan, platformy nad murem, banan w magnes, skrzynia na płytę b, beczka 28 i banan, prezent', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), room = T.room(), out = {};
    out.idle = [T.plugs(13), T.plugs(30), T.closed(), T.closedB()];
    // 1) barrel 10 -> 12, back to 9, banana: the plug 13 breaks
    out.b1 = T.blow(T.barrel(10), 9, 12, 9, 13);
    // 2) platforms 15-16 (row 17), 17-18 (row 15), 19-20 (row 13), wall 21; drop into the pocket
    const row = () => Math.floor((p.y + p.h - 1) / TS);
    const hop = rf => {
      T.hold('right'); T.hold('jump');
      for (let f = 0; f < 80; f++) { T.step(1); if (f === rf) T.rel('right'); if (f === 20) T.rel('jump'); }
      T.rel('right'); T.rel('jump'); T.step(5);
    };
    out.legs = [];
    T.put(14, 18); T.step(3); hop(14); out.legs.push([T.cell(), row()]);
    hop(14); out.legs.push([T.cell(), row()]);
    hop(14); out.legs.push([T.cell(), row()]);
    hop(2); out.legs.push([T.cell(), row()]);
    T.hold('right'); T.until(() => p.onGround && row() === 18, 60); T.rel('right'); T.step(10);
    out.pocket = [T.cell(), Math.floor((p.y + p.h - 1) / TS)];
    // 3) banana left at the magnet: the iron crate flies over the spikes onto plate a
    T.put(22, 18); p.facing = -1; T.step(3); T.tap('throw', 2);
    T.until(() => T.m().on, 30);
    T.until(() => !T.closed(), 400); T.step(10);
    out.iron = [T.c().tx, T.c().state]; out.gateA = [T.closed(), T.closedB()];
    // 4) crate 23 onto plate b (24)
    T.put(22, 18);
    T.walk('right', () => T.plain().tx === 24 && T.plain().state === 'rest', 200);
    T.step(10);
    out.gateB = [T.closed(), T.closedB()];
    // 5) through both gates, barrel 28 -> 29, back to 26, banana: the plug 30 breaks
    T.put(25, 18); T.hold('right'); T.step(40); T.rel('right'); T.step(5);
    out.b2 = T.blow(T.barrel(28), 27, 29, 26, 30);
    T.walk('right', () => room.solved, 300);
    out.solved = room.solved;
    return out;
  });
  assert.deepEqual(r.idle, [3, 3, true, true]);
  assert.deepEqual(r.b1, [3, 0], 'beczka 10: bez obrażeń, zatyczka pęka');
  assert.deepEqual(r.legs.map(l => l[1]), [16, 14, 12, 12], JSON.stringify(r.legs));
  assert.equal(r.pocket[1], 18);
  assert.ok(r.pocket[0] >= 22 && r.pocket[0] <= 25, 'kieszeń: ' + r.pocket);
  assert.deepEqual(r.iron, [20, 'rest']);
  assert.deepEqual(r.gateA, [false, true], 'brama a otwarta, b zamknięta');
  assert.deepEqual(r.gateB, [false, false]);
  assert.deepEqual(r.b2, [3, 0], 'beczka 28: bez obrażeń, zatyczka pęka');
  assert.equal(r.solved, true);
  await g.shot('puzzle-room-09c');
  assert.deepEqual(g.errors, []);
});

test('Magnes: bez banana w magnes brama a nie ruszy; zła skrzynia (żelazna) nie otwiera bramy b; R wraca do początku', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const room = T.room(), out = {};
    for (const cr of room.blastCracks) { cr.broken = true; Game.level.set(cr.tx, cr.ty, '.'); }
    out.idle = (T.step(60), [T.c().tx, T.m().on, T.closed(), T.closedB()]);
    // magnet on, crate b pushed onto plate b first: gate b alone does not open the way (gate a stays closed)
    T.put(22, 18);
    T.walk('right', () => T.plain().tx === 24 && T.plain().state === 'rest', 200); T.step(10);
    out.onlyB = [T.closed(), T.closedB()];
    T.m().on = true; T.until(() => !T.closed(), 400);
    T.put(23, 18); T.hold('KeyR'); T.step(50); T.rel('KeyR'); T.step(5);
    out.reset = { c: [T.c().tx, T.c().state], plain: T.plain().tx, on: T.m().on, gates: [T.closed(), T.closedB()], plugs: [T.plugs(13), T.plugs(30)], barrels: room.crates.filter(c => c.kind === 'barrel').map(c => c.tx).sort(), resets: Game.puzState.resets.magnes };
    return out;
  });
  assert.deepEqual(r.idle, [15, false, true, true]);
  assert.deepEqual(r.onlyB, [true, false], 'sama płyta b: brama a wciąż zamknięta');
  assert.deepEqual(r.reset, { c: [15, 'rest'], plain: 23, on: false, gates: [true, true], plugs: [3, 3], barrels: [10, 28], resets: 1 });
  assert.deepEqual(g.errors, []);
});

test('Magnes: nie do ominięcia: brute-force skoków z każdego miejsca (start, schody, wyspa) przed każdą barierą; mur 26-27 domknięty od nieba do ziemi', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const L = Game.level, room = T.room(), gaps = [];
    for (let y = 0; y <= 27; y++) if (!L.solid(26, y) && (y < 16 || y > 18)) gaps.push([26, y]);
    for (let y = 0; y <= 15; y++) if (!L.solid(27, y)) gaps.push([27, y]);
    for (let y = 0; y <= 15; y++) if (!L.solid(13, y) || !L.solid(30, y)) gaps.push(['plug', y]);
    const out = { gaps, first: T.brute('magnes', 9, 12, 13, (x, y) => y > 18) };
    // plug 13 broken: nobody passes the wall 26 (the gates stay closed) or the plug 30 afterwards
    for (const cr of room.blastCracks) if (cr.tx === 13) { cr.broken = true; L.set(cr.tx, cr.ty, '.'); }
    out.second = T.brute('magnes', 0, 25, 27);
    return out;
  });
  assert.deepEqual(r.gaps, []);
  assert.deepEqual(r.first.bypass, [], 'prób: ' + r.first.runs);
  assert.deepEqual(r.second.bypass, [], 'prób: ' + r.second.runs);
  assert.ok(r.first.runs > 20 && r.second.runs > 100, r.first.runs + ' / ' + r.second.runs);
  assert.deepEqual(g.errors, []);
});
