const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Level 8: main-route room "Głaz na płytę" (x 165-188): barrel+plug, dig+boulder+plate a, crate+plate b, crate+plate c; five moves, three gates.
async function start(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'cave-1'), false);
    window.T = {
      p: () => Game.players[0],
      room: () => Game.puz.rooms.find(r => r.id === 'glaz'),
      cell: () => Math.floor(Game.players[0].cx / TS),
      face(dir) { T.hold(dir); T.step(2); T.rel(dir); T.step(2); },
      walk(dir, until, max) { T.hold(dir); for (let f = 0; f < (max || 300) && !until(); f++) T.step(1); T.rel(dir); T.step(2); },
      put(tx, ty) { const p = Game.players[0]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      hold(k) { Engine.virtualPress(({ right: 'KeyD', left: 'KeyA', jump: 'KeyW' })[k] || k); },
      rel(k) { Engine.virtualRelease(({ right: 'KeyD', left: 'KeyA', jump: 'KeyW' })[k] || k); },
      step(n) { Engine.step(n); },
    };
    Game.enemies.length = 0;
    T.step(5);
  });
  return g;
}

test('Głaz na płytę: dane, checkpoint blisko, brak wrogów w pokoju, bramy i ziemia lite', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const L = Game.level, room = T.room();
    const cps = L.things.filter(x => x.type === 'checkpoint' && Math.round(x.x / TS) < room.x).map(x => Math.round(x.x / TS));
    const enemies = L.things.filter(x => ENEMY_DEFS[x.type] && Math.round(x.x / TS) >= room.x && Math.round(x.x / TS) < room.x + room.w && Math.round(x.y / TS) >= room.y && Math.round(x.y / TS) < room.y + room.h).length;
    return { main: room.main, w: room.w, enemies, near: room.x - Math.max(...cps), solid: [L.solid(174, 22), L.solid(178, 20), L.solid(183, 20), L.solid(187, 20), L.solid(169, 21)], barrels: room.crates.filter(c => c.kind === 'barrel').length, crates: room.crates.filter(c => c.kind === 'crate').length, gates: room.gates.length, plates: room.plates.length, noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, room)) };
  });
  assert.equal(r.main, true);
  assert.ok(r.w <= 24);
  assert.equal(r.enemies, 0);
  assert.ok(r.near <= 12, 'checkpoint za daleko: ' + r.near);
  assert.deepEqual(r.solid, [true, true, true, true, true]);
  assert.deepEqual([r.barrels, r.crates, r.gates, r.plates], [1, 2, 3, 3]);
  assert.equal(r.noDetect, true);
  assert.deepEqual(g.errors, []);
});

test('Głaz na płytę: pełne rozwiązanie (beczka+banan, kopanie, dwie skrzynie na płyty), pokój rozwiązany', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const out = {}, p = T.p(), room = T.room();
    const barrel = room.crates.find(c => c.kind === 'barrel');
    // 1) barrel against the plug 169, step back 3 tiles, banana
    T.put(164, 21);
    T.walk('right', () => barrel.tx === 168 && barrel.state === 'rest', 600);
    T.walk('left', () => T.cell() <= 165, 100);
    T.face('right'); p.hp = 3; T.step(1);
    T.hold('KeyC'); T.step(1); T.rel('KeyC'); Engine.virtualTap('KeyC'); T.step(90);
    out.plug = room.blastCracks.filter(c => !c.broken).length;
    out.hp = p.hp;
    // 2) dig from the side: 174 then 175, the boulder lands on plate a
    T.put(170, 21);
    T.hold('KeyD');
    for (let f = 0; f < 900 && !(Game.level.get(174, 22) === '.' && Game.level.get(175, 22) === '.'); f++) T.step(1);
    T.step(120);
    T.rel('KeyD');
    out.boulder = Game.puz.crates.filter(c => c.kind === 'boulder').map(c => [c.tx, c.ty]);
    out.gateA = room.gates.find(q => q.tx === 178).closed;
    // through the shaft, over the boulder, to gate a
    T.hold('KeyD');
    for (let f = 0; f < 400 && T.cell() < 181; f++) { if (f % 25 === 0) T.hold('KeyW'); if (f % 25 === 12) T.rel('KeyW'); T.step(1); }
    T.rel('KeyW'); T.rel('KeyD');
    out.afterA = T.cell();
    // 3) crate 180 -> plate b (182), gate b (183) opens; 4) crate 184 -> plate c (185), gate c (186) opens
    const cr = room.crates.filter(c => c.kind === 'crate');
    T.put(178, 21);
    T.walk('right', () => cr[0].tx === 181 && cr[0].state === 'rest', 300);
    out.gateB = room.gates.find(q => q.tx === 183).closed;
    const hop = until => { T.hold('KeyD'); for (let f = 0; f < 400 && !until(); f++) { if (f % 25 === 0) T.hold('KeyW'); if (f % 25 === 12) T.rel('KeyW'); T.step(1); } T.rel('KeyW'); T.rel('KeyD'); T.step(2); };
    hop(() => T.cell() >= 183 && Game.players[0].onGround);
    out.cellB = T.cell();
    T.walk('right', () => cr[1].tx === 185 && cr[1].state === 'rest', 300);
    out.gateC = room.gates.find(q => q.tx === 187).closed;
    hop(() => room.solved);
    out.solved = room.solved;
    return out;
  });
  assert.equal(r.plug, 0, 'zatyczka pęka');
  assert.equal(r.hp, 3);
  assert.deepEqual(r.boulder, [[175, 24]]);
  assert.equal(r.gateA, false, 'brama a otwarta przez głaz');
  assert.ok(r.afterA >= 179, JSON.stringify(r));
  assert.equal(r.gateB, false, JSON.stringify(r));
  assert.equal(r.gateC, false, JSON.stringify(r));
  assert.equal(r.solved, true, JSON.stringify(r));
  assert.deepEqual(g.errors, []);
});

// Brute force: from every standing cell before each barrier, with the earlier barriers opened, nobody gets past it before the room is solved.
const BREAKOUT = ([from, barrier, open]) => {
  const p = T.p(), room = T.room(), L = Game.level, out = { runs: 0, leaks: [] };
  const starts = [];
  for (let x = from; x < barrier; x++) for (let y = 1; y < L.h - 1; y++) if (L.solid(x, y + 1) && !L.solid(x, y) && !L.solid(x, y - 1)) starts.push([x, y]);
  for (const [sx, sy] of starts) for (const dir of ['right', 'left', null]) for (const sp of [false, true]) for (const [J, P] of [[6, 40], [14, 40], [26, 50], [10, 22]]) {
    Puzzle.resetRoom(Game, room, false);
    for (const cr of room.blastCracks) if (open.includes(cr.tx)) { cr.broken = true; L.set(cr.tx, cr.ty, '.'); }
    for (const gt of room.gates) if (open.includes(gt.tx)) { L.set(gt.tx, gt.ty, '.'); for (let i = 0; i < gt.h; i++) L.set(gt.tx, gt.ty + i, '.'); }
    T.put(sx, sy); p.invuln = 1e9; p.hp = 3;
    if (dir) T.hold(dir);
    if (sp) T.hold('KeyV');
    let bad = false;
    for (let f = 0; f < 140 && !bad; f++) {
      if (f % P === 0) T.hold('jump');
      if (f % P === J) T.rel('jump');
      T.step(1);
      if (!room.solved && p.x + p.w > barrier * TS) bad = true;
    }
    T.rel('right'); T.rel('left'); T.rel('jump'); T.rel('KeyV'); T.step(2);
    out.runs++;
    if (bad) out.leaks.push([sx, sy, dir, sp, J, P]);
  }
  return out;
};

for (const [from, barrier, open] of [[146, 169, []], [170, 178, [169]], [179, 183, [169, 178]], [184, 187, [169, 178, 183]]]) {
  test('Głaz na płytę: nie do ominięcia: skoki nie przechodzą bariery ' + barrier + ' przed rozwiązaniem', async t => {
    const g = await start(t);
    const r = await g.page.evaluate(BREAKOUT, [from, barrier, open]);
    assert.ok(r.runs > 30, 'za mało prób: ' + r.runs);
    assert.deepEqual(r.leaks.slice(0, 5), [], 'obejście: ' + r.leaks.length);
    assert.deepEqual(g.errors, []);
  });
}

test('Głaz na płytę: R przywraca ziemię, głaz, beczkę i skrzynie; zaułek nie blokuje', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const room = T.room(), L = Game.level, out = {};
    T.put(171, 21); T.hold('right'); T.step(60); T.rel('right');
    out.dug = L.get(174, 22) === '.';
    T.hold('KeyR'); T.step(60); T.rel('KeyR'); T.step(5);
    out.dirt = [L.get(174, 22), L.get(175, 22)];
    out.boulder = Game.puz.crates.filter(c => c.kind === 'boulder').map(c => [c.tx, c.ty]);
    out.crates = room.crates.filter(c => c.kind === 'crate').map(c => c.tx);
    out.dead = !!Game.puz.dead;
    return out;
  });
  assert.equal(r.dug, true);
  assert.deepEqual(r.dirt, ['d', 'd']);
  assert.deepEqual(r.boulder, [[175, 21]]);
  assert.deepEqual(r.crates, [179, 184]);
  assert.equal(r.dead, false);
  assert.deepEqual(g.errors, []);
});
