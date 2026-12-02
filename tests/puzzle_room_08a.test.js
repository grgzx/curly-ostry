const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Level 8: "Zapalnik" (main route, x 135-150, barrel chain) and "Wysadzanie" (main route, x 236-249, barrel at the crack plug).
async function start(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'cave-1'), false);
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW' };
    window.T = {
      p: () => Game.players[0],
      room: id => Game.puz.rooms.find(r => r.id === id),
      barrels: id => T.room(id).crates.filter(c => c.kind === 'barrel'),
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; p.invuln = 0; },
      walk(dir, until, max) { T.hold(dir); for (let f = 0; f < (max || 300) && !until(); f++) T.step(1); T.rel(dir); T.step(2); },
      face(dir) { T.hold(dir); T.step(2); T.rel(dir); T.step(2); },
      throwBanana() { Engine.virtualTap('KeyC'); T.step(1); },
      cell: () => Math.floor(T.p().cx / TS),
    };
    T.step(5);
  });
  return g;
}

test('Pokoje 6 i 7: dane, checkpointy, brak wrogów, noDetect, twarde bloki', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const L = Game.level, out = {};
    out.rooms = ['zapalnik', 'wysadzanie'].map(id => { const r = T.room(id); return { id, main: r.main, w: r.w, solved: r.solved, barrels: r.crates.map(c => [c.tx, c.ty]), cracks: r.blastCracks.length, tough: r.blastCracks.every(c => c.tough) }; });
    out.cps = L.things.filter(x => x.type === 'checkpoint').map(c => c.n);
    out.near = ['zapalnik', 'wysadzanie'].map(id => { const r = T.room(id); return r.x - Math.max(...L.things.filter(x => x.type === 'checkpoint' && Math.round(x.x / TS) < r.x).map(x => Math.round(x.x / TS))); });
    out.enemies = ['zapalnik', 'wysadzanie'].map(id => { const r = T.room(id); return L.things.filter(x => ENEMY_DEFS[x.type] && Math.round(x.x / TS) >= r.x && Math.round(x.x / TS) < r.x + r.w && Math.round(x.y / TS) >= r.y && Math.round(x.y / TS) < r.y + r.h).length; });
    out.noDetect = ['zapalnik', 'wysadzanie'].map(id => Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, T.room(id))));
    out.gift = L.things.some(x => x.type === 'gift' && Math.round(x.x / TS) === 150 && Math.round(x.y / TS) === 12);
    return out;
  });
  assert.deepEqual(r.rooms.map(x => x.main), [true, true]);
  assert.ok(r.rooms.every(x => x.w <= 24 && !x.solved && x.cracks > 0 && x.tough));
  assert.deepEqual(r.rooms[0].barrels, [[138, 12], [141, 12], [144, 12], [146, 12]]);
  assert.deepEqual(r.rooms[1].barrels, [[239, 19]]);
  assert.deepEqual(r.cps, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.ok(r.near.every(d => d <= 12), 'checkpoint blisko: ' + r.near);
  assert.deepEqual(r.enemies, [0, 0]);
  assert.deepEqual(r.noDetect, [true, true]);
  assert.ok(r.gift, 'prezent za murem');
  assert.deepEqual(g.errors, []);
});

test('Wysadzanie: dopchnięcie beczki do muru, cofnięcie o 3 kafle, rzut bananem, przejście i rozwiązanie', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const [b] = T.barrels('wysadzanie'), p = T.p(), out = {};
    T.put(237, 19);
    T.walk('right', () => b.tx === 245 && b.state === 'rest', 600);
    out.barrel = b.tx;
    out.blocked = T.room('wysadzanie').solved;
    T.walk('left', () => T.cell() <= 241, 200);
    T.face('right');
    p.hp = 3; T.step(1);
    const hp0 = p.hp;
    T.throwBanana();
    T.step(100);
    out.hp = [hp0, p.hp];
    out.cracks = T.room('wysadzanie').blastCracks.filter(c => !c.broken).length;
    out.barrels = T.barrels('wysadzanie').length;
    out.dead = !!Game.puz.dead;
    T.walk('right', () => T.room('wysadzanie').solved, 400);
    out.solved = T.room('wysadzanie').solved;
    return out;
  });
  assert.equal(r.barrel, 245);
  assert.equal(r.blocked, false);
  assert.equal(r.cracks, 0, 'mur pęka');
  assert.equal(r.barrels, 0);
  assert.equal(r.hp[1], r.hp[0], 'bezpieczna odległość');
  assert.equal(r.dead, false);
  assert.equal(r.solved, true);
  await g.shot('puzzle-room-08a-wysadzanie');
  assert.deepEqual(g.errors, []);
});

test('Wysadzanie: bez beczki mur stoi (banan go nie ruszy), stanie blisko wybuchu rani, reset przywraca mur', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const [b] = T.barrels('wysadzanie'), p = T.p(), out = {};
    // banana at the wall does nothing
    T.put(243, 19); T.face('right'); T.throwBanana(); T.step(60);
    out.wall = T.room('wysadzanie').blastCracks.filter(c => !c.broken).length;
    // too close: stand next to the barrel parked at the wall
    b.tx = 245; b.x = 245 * TS; b.state = 'rest'; b.rest = 30;
    T.put(243, 19); p.hp = 3; T.face('right'); T.throwBanana(); T.step(30);
    out.hurt = p.hp < 3;
    // the wall is gone and the room is not solved yet: a reset brings back barrel and wall
    Puzzle.resetRoom(Game, T.room('wysadzanie'), false);
    T.step(3);
    out.afterReset = { barrels: T.barrels('wysadzanie').map(c => c.tx), cracks: T.room('wysadzanie').blastCracks.filter(c => !c.broken).length };
    return out;
  });
  assert.equal(r.wall, 6);
  assert.equal(r.hurt, true);
  assert.deepEqual(r.afterReset.barrels, [239]);
  assert.equal(r.afterReset.cracks, 6);
  assert.deepEqual(g.errors, []);
});

test('Wysadzanie: beczka wysadzona za wcześnie (przy 240) nie psuje gry: zaułek wykryty i pokój wraca', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    T.put(236, 19); T.face('right'); T.throwBanana(); T.step(15);
    out.removed = Game.puz.blast.removed.length;
    T.step(30);
    out.dead = !!Game.puz.dead;
    T.step(200);
    out.after = { dead: !!Game.puz.dead, barrels: T.barrels('wysadzanie').length, x: Math.round(p.x / TS) };
    return out;
  });
  assert.equal(r.removed, 1);
  assert.equal(r.dead, true);
  assert.equal(r.after.dead, false);
  assert.equal(r.after.barrels, 1);
  assert.ok(r.after.x < 236, 'przeniesiony do checkpointu');
  assert.deepEqual(g.errors, []);
});

test('Zapalnik: bez dosunięcia wybucha tylko pierwsza; dwa dosunięcia i rzut: łańcuch rozbija mur, prezent', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const [a, b, c, d] = T.barrels('zapalnik'), p = T.p(), out = {};
    // no pushes: only the first barrel goes off
    T.put(135, 12); T.face('right'); T.throwBanana(); T.step(80);
    out.noPush = T.barrels('zapalnik').length;
    Puzzle.resetRoom(Game, T.room('zapalnik'), false);
    T.step(5);
    // push the 2nd barrel 1 tile right (stand at 140)
    T.put(140, 12);
    T.walk('right', () => b.tx === 142 && b.state === 'rest', 300);
    // push the first one 2 tiles right (stand at 137)
    T.put(137, 12);
    T.walk('right', () => a.tx === 140 && a.state === 'rest', 300);
    out.pos = [a, b, c, d].map(q => q.tx);
    T.walk('left', () => T.cell() <= 136, 100);
    T.face('right');
    p.hp = 3; T.step(1);
    T.throwBanana();
    T.step(160);
    out.hp = p.hp;
    out.barrels = T.barrels('zapalnik').length;
    out.cracks = T.room('zapalnik').blastCracks.filter(c => !c.broken).length;
    out.dead = !!Game.puz.dead;
    T.walk('right', () => T.room('zapalnik').solved, 400);
    out.solved = T.room('zapalnik').solved;
    T.walk('right', () => T.cell() >= 153 && p.onGround, 300);
    out.exit = [T.cell(), Math.floor((p.y + p.h - 1) / TS)];
    return out;
  });
  assert.equal(r.noPush, 3, 'sam pierwszy wybuch, odstęp 3 nie podpala');
  assert.deepEqual(r.pos, [140, 142, 144, 146]);
  assert.equal(r.barrels, 0, 'cały łańcuch');
  assert.equal(r.cracks, 0);
  assert.equal(r.hp, 3, 'bezpieczna odległość >= 3');
  assert.equal(r.dead, false);
  assert.equal(r.solved, true);
  assert.ok(r.exit[0] >= 153 && r.exit[1] === 19, 'wyjście za pokojem na podłogę: ' + r.exit);
  await g.shot('puzzle-room-08a-zapalnik');
  assert.deepEqual(g.errors, []);
});

// Brute force: from every standing cell before the barrier, hold right/left/none with periodic jumps (and grapple held):
// until the room is solved nobody gets past the barrier column.
const BREAKOUT = ([id, from, barrier]) => {
  const p = T.p(), room = T.room(id), L = Game.level, out = { runs: 0, leaks: [] };
  const starts = [];
  for (let x = from; x < barrier; x++) for (let y = 1; y < L.h - 1; y++) if (L.solid(x, y + 1) && !L.solid(x, y) && !L.solid(x, y - 1)) starts.push([x, y]);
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
      if (!room.solved && p.x + p.w > barrier * TS) bad = true;
    }
    T.rel('right'); T.rel('left'); T.rel('jump'); T.rel('KeyV'); T.step(2);
    out.runs++;
    if (bad) out.leaks.push([sx, sy, dir, sp, J, P]);
  }
  return out;
};

test('Zapalnik: nie do ominięcia: skoki ze wszystkich miejsc przed pokojem nie przechodzą kraty (148) przed rozwiązaniem', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(BREAKOUT, ['zapalnik', 116, 148]);
  assert.ok(r.runs > 400, 'za mało prób: ' + r.runs);
  assert.deepEqual(r.leaks.slice(0, 5), [], 'obejście: ' + r.leaks.length);
  assert.deepEqual(g.errors, []);
});

test('Wysadzanie: nie do ominięcia: skoki ze wszystkich miejsc przed pokojem nie przechodzą muru (246) przed rozwiązaniem', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(BREAKOUT, ['wysadzanie', 226, 246]);
  assert.ok(r.runs > 400, 'za mało prób: ' + r.runs);
  assert.deepEqual(r.leaks.slice(0, 5), [], 'obejście: ' + r.leaks.length);
  assert.deepEqual(g.errors, []);
});

test('Zapalnik i Wysadzanie: R w pokoju przywraca początek (beczki, mur) i zaułek nie blokuje', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    for (const [id, x, y] of [['zapalnik', 136, 12], ['wysadzanie', 237, 19]]) {
      const [b] = T.barrels(id);
      const tx0 = b.tx;
      T.put(x, y); T.walk('right', () => b.tx > tx0, 300);
      T.hold('KeyR'); T.step(60); T.rel('KeyR'); T.step(5);
      out[id] = { barrels: T.barrels(id).map(c => c.tx).slice(0, 1), tx0, cracks: T.room(id).blastCracks.filter(c => !c.broken).length, total: T.room(id).blastCracks.length, dead: !!Game.puz.dead, hp: T.p().hp, x: Math.round(T.p().x / TS) };
    }
    return out;
  });
  for (const id of ['zapalnik', 'wysadzanie']) {
    assert.equal(r[id].cracks, r[id].total, id + ': mur wraca');
    assert.deepEqual(r[id].barrels, [r[id].tx0], id + ': beczka wraca');
    assert.equal(r[id].dead, false, JSON.stringify(r));
  }
  assert.deepEqual(g.errors, []);
});
