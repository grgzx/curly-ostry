const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Level 10 (tower-1): main rooms "portal" (x 4..27, y 107..115, wall x16, warps 10/20, crate 7, plate 21, gate 24)
// and the corridor "dzialo" (x 46..63, y 75..79, cannon 63, crate 49, gift 61); the way up (stairs from row 72) starts
// at the tunnel (rows 69..71) that is reached only by the shaft x61..62 above the goal.
async function start(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'tower-1'), false);
    Game.enemies.length = 0;
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW' };
    window.T = {
      p: () => Game.players[0],
      room: id => Game.puz.rooms.find(r => r.id === id),
      crate: id => Game.puz.crates.find(c => c.room === T.room(id)),
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.invuln = 1e9; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      cell: () => { const p = Game.players[0]; return [Math.floor(p.cx / TS), Math.floor((p.y + p.h - 1) / TS)]; },
      walkTo(tx, max = 200) {
        const p = Game.players[0], d = tx * TS + 3 > p.x ? 'right' : 'left';
        T.hold(d);
        for (let f = 0; f < max && T.cell()[0] !== tx && !(f && p.warpCd > 0); f++) T.step(1);
        T.rel(d);
      },
    };
    T.step(5);
  });
  return g;
}

test('dane: oba pokoje istnieją i są obowiązkowe, mur x16 sięga półki 98', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const L = Game.level, wall = [];
    for (let y = 99; y <= 115; y++) wall.push(L.solid(16, y));
    return { portal: !!T.room('portal'), main: T.room('portal').main, dzialo: !!T.room('dzialo'), dmain: T.room('dzialo').main, wall: wall.every(Boolean), cannon: Game.puz.cannons.filter(c => c.room === T.room('dzialo')).length, warps: Game.puz.warps.length,
      enemiesIn: Game.level.things.filter(e => /dachshund|jrt|frog|hedgehog|parrot|heart/.test(e.type)).filter(e => (e.x / TS >= 4 && e.x / TS < 28 && e.y / TS >= 107 && e.y / TS <= 115) || (e.x / TS >= 46 && e.x / TS < 64 && e.y / TS >= 75 && e.y / TS <= 79)).length };
  });
  assert.deepEqual(r, { portal: true, main: true, dzialo: true, dmain: true, wall: true, cannon: 1, warps: 2, enemiesIn: 0 });
  assert.deepEqual(g.errors, []);
});

test('portal: bez rozwiązania nie da się obejść muru (skok z podłogi i z półki)', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    T.put(14, 115); T.hold('right'); T.hold('jump'); T.step(60); T.rel('jump'); T.step(60); T.rel('right');
    return { cell: T.cell(), solved: T.room('portal').solved };
  });
  assert.ok(r.cell[0] <= 15, JSON.stringify(r));
  assert.equal(r.solved, false);
  assert.deepEqual(g.errors, []);
});

test('portal: pchnięcie skrzyni w portal, krata otwarta, gracz przechodzi portalem i opuszcza pokój', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const out = {}, c = T.crate('portal');
    T.hold('right');
    for (let f = 0; f < 300 && !(c.tx === 21 && c.state === 'rest'); f++) T.step(1);
    T.rel('right'); T.step(10);
    out.crate = [c.tx, c.ty]; out.gate = Game.level.solid(24, 113);
    T.put(9, 115); T.walkTo(10); T.step(3); out.at = T.cell();
    T.hold('right'); T.hold('jump'); T.step(12); T.rel('jump');
    for (let f = 0; f < 300 && !T.room('portal').solved; f++) T.step(1);
    T.step(60); T.rel('right');
    out.solved = T.room('portal').solved; out.x = T.cell()[0];
    return out;
  });
  assert.deepEqual(r.crate, [21, 115]);
  assert.equal(r.gate, false);
  assert.deepEqual(r.at, [20, 115]);
  assert.equal(r.solved, true);
  assert.ok(r.x >= 26, 'x ' + r.x);
  assert.deepEqual(g.errors, []);
});

test('dzialo: wejście z półki 80, skrzynia jako tarcza, cel i prezent', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const out = {}, c = T.crate('dzialo');
    T.put(43, 79); T.hold('right'); T.hold('jump'); T.step(15); T.rel('jump');
    for (let f = 0; f < 200 && T.cell()[0] < 48; f++) T.step(1);
    out.entered = T.cell();
    T.rel('right'); T.step(5);
    const hp = T.p().hp;
    T.hold('right');
    for (let f = 0; f < 800 && !T.room('dzialo').solved; f++) T.step(1);
    T.rel('right');
    out.solved = T.room('dzialo').solved; out.crate = [c.tx, c.ty]; out.hurt = T.p().hp < hp;
    return out;
  });
  assert.ok(r.entered[0] >= 47, JSON.stringify(r));
  assert.equal(r.solved, true, JSON.stringify(r));
  assert.equal(r.hurt, false);
  assert.deepEqual(g.errors, []);
});

test('portal: nie do ominięcia: skok z każdego miejsca przed murem i z mostka nad portalem nie dochodzi za kratę (portal wolno, krata zamyka)', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), room = T.room('portal'), bad = [];
    let tried = 0;
    const spots = [];
    for (let x = 2; x <= 15; x++) spots.push([x, 115]);
    for (let x = 11; x <= 15; x++) spots.push([x, 97]);
    for (const [fx, fy] of spots) for (const dir of ['left', 'right', null]) for (const hold of [6, 12, 20, 30]) for (const pre of [0, 8]) {
      T.put(fx, fy); T.step(2); tried++;
      if (dir) T.hold(dir);
      T.hold('jump');
      for (let f = 0; f < 120; f++) {
        T.step(1);
        if (f === hold) T.rel('jump');
        if (f === hold + pre + 20 && dir) { T.rel(dir); T.hold(dir === 'left' ? 'right' : 'left'); }
        if (p.cx >= 24 * TS + 8 && !room.solved) { bad.push([fx, fy, dir, hold, pre]); break; }
      }
      T.rel('jump'); T.rel('left'); T.rel('right');
      if (room.solved) bad.push(['solved', fx, fy]);
    }
    return { tried, bad: bad.slice(0, 5) };
  });
  assert.ok(r.tried > 400);
  assert.deepEqual(r.bad, []);
  assert.deepEqual(g.errors, []);
});

test('dzialo: nie do ominięcia: droga w górę zaczyna się dopiero nad celem; skoki z półki 80, schodów i korytarza nie dają wyjścia', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), room = T.room('dzialo'), L = Game.level, bad = [];
    let tried = 0;
    // anything standing on row <= 73 (the shaft) or the tunnel / upper stairs before the room is solved is a bypass
    const spots = [];
    for (let x = 23; x <= 45; x++) spots.push([x, 79]);
    for (let x = 46; x <= 60; x++) spots.push([x, 79]);
    for (const [x, y] of [[20, 81], [21, 81], [22, 81], [17, 83], [18, 83]]) spots.push([x, y]);
    for (const [fx, fy] of spots) for (const dir of ['left', 'right', null]) for (const hold of [8, 14, 20, 30]) for (const pre of [0, 10]) {
      T.put(fx, fy); T.step(2); tried++;
      if (dir) T.hold(dir);
      T.hold('jump');
      for (let f = 0; f < 100; f++) {
        T.step(1);
        if (f === hold) T.rel('jump');
        if (f === hold + pre + 15 && dir) { T.rel(dir); T.hold(dir === 'left' ? 'right' : 'left'); }
        if (room.solved) break;
        if (p.y + p.h <= 73 * TS + 1 && p.onGround && p.cx > 36 * TS) { bad.push([fx, fy, dir, hold, pre]); break; }
      }
      T.rel('jump'); T.rel('left'); T.rel('right');
      if (room.solved) { room.solved = false; Game.puzState.solved.dzialo = undefined; }
    }
    // geometry: the tunnel mouth and the stairs are above reach from the shelf (row 79 -> row 72 platform is 7 rows up)
    const geo = { shaftOpen: L.solid(61, 73) || L.solid(61, 74), plat72: L.oneWay(42, 72), tunnel: !L.solid(50, 70) && L.solid(50, 72), ceil: L.solid(50, 74) };
    return { tried, bad: bad.slice(0, 5), geo };
  });
  assert.ok(r.tried > 600);
  assert.deepEqual(r.bad, []);
  assert.deepEqual(r.geo, { shaftOpen: false, plat72: true, tunnel: true, ceil: true });
  assert.deepEqual(g.errors, []);
});

test('dzialo: po rozwiązaniu: szyb nad celem i tunel prowadzą na schody wyżej', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    T.put(61, 79); T.step(3);
    out.solved = T.room('dzialo').solved;
    for (const [x, y] of [[61, 77], [61, 75], [61, 73], [60, 71]]) { T.put(x, y); T.step(1); }
    T.put(61, 71); T.hold('left');
    for (let f = 0; f < 400 && p.cx > 44 * TS; f++) T.step(1);
    T.rel('left'); T.step(20);
    out.cell = [Math.floor(p.cx / TS), Math.floor((p.y + p.h - 1) / TS)];
    return out;
  });
  assert.equal(r.solved, true);
  assert.ok(r.cell[0] <= 45 && r.cell[1] <= 72, JSON.stringify(r));
  assert.deepEqual(g.errors, []);
});

test('Działo z kremem: korytarz pod areną nie budzi Cukiernika ani nie przeskakuje kamery', async t => {
  const g = await launch();
  t.after(() => g.close());
  const r = await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'tower-1'), false);
    const p = Game.players[0]; p.invuln = 1e9;
    p.x = 52 * TS; p.y = 79 * TS - p.h; p.vx = p.vy = 0;
    Engine.step(60);
    const below = { mode: Game.miniboss.mode, camY: Camera.y, py: p.y };
    p.x = 50 * TS; p.y = 7 * TS - p.h; p.vx = p.vy = 0; p.onGround = true;
    Engine.virtualPress('KeyD'); Engine.step(40); Engine.virtualRelease('KeyD');
    return { below, onArena: Game.miniboss.mode };
  });
  assert.equal(r.below.mode, 'sleep');
  assert.ok(Math.abs(r.below.camY - (r.below.py - 216 * 0.6)) < 40, 'kamera przy małpie: ' + r.below.camY);
  assert.notEqual(r.onArena, 'sleep', 'na arenie boss nadal się budzi');
  assert.deepEqual(g.errors, []);
});

test('Teleporty: skrzynia przepchnięta pod kratę to ślepy zaułek, po 3 s pokój wraca do początku', async t => {
  const g = await launch();
  t.after(() => g.close());
  const r = await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'tower-1'), false);
    const room = Game.puz.rooms.find(r => r.id === 'portal'), c = room.crates[0], p = Game.players[0];
    const noDetect = Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, room));
    c.tx = 23; c.ty = 115; c.x = 23 * TS; c.y = 115 * TS; c.state = 'rest'; c.rest = 99;
    p.invuln = 1e9; p.x = 12 * TS; p.y = 116 * TS - p.h; p.vx = p.vy = 0; p.onGround = true;
    Engine.step(30);
    const flagged = !!Game.puz.dead;
    Engine.step(200);
    return { noDetect, flagged, crate: [c.tx, c.ty], resets: Game.puzState.resets.portal || 0, solved: room.solved };
  });
  assert.equal(r.noDetect, false);
  assert.equal(r.flagged, true);
  assert.deepEqual(r.crate, [7, 115]);
  assert.equal(r.solved, false);
  assert.deepEqual(g.errors, []);
});
