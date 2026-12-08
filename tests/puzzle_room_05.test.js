const test = require('node:test');
const assert = require('node:assert/strict');
const { start, BYPASS } = require('./puzzle_kit');

// Pokój „Piętrowy mur” (poziom 5, beach-2): x 148..168 pod zamkniętym sufitem, trzy kraty szeregowo (płyty 150/153/156),
// półka 160–163 z niskim sufitem, mur 165–166 (4 kafle), pięć skrzyń. Minimum: 6 ruchów (10 pchnięć).
const go = t => start(t, 'beach-2', 'pietrowy');

test('Piętrowy mur: dane pokoju, obowiązkowy, prezent w goal, minimum co najmniej 5 ruchów solvera (pchnięć), każda skrzynia potrzebna', async t => {
  const g = await go(t);
  const r = await g.page.evaluate(() => {
    const room = T.room(), L = Game.level;
    const crates = room.crates.map(c => [c.tx, c.ty]);
    const moves = path => path.reduce((n, m, i) => n + (i === 0 || path[i - 1].crate !== m.crate || path[i - 1].dir !== m.dir ? 1 : 0), 0);
    const full = T.solve(148, 25);
    const without = crates.map((_, i) => PuzzleSolver.solve(Puzzle.model(Game, room), { crates: crates.filter((_, j) => j !== i), player: { x: 148, y: 25 } }, {}).solvable);
    const none = PuzzleSolver.solve(Puzzle.model(Game, room), { crates: [], player: { x: 148, y: 25 } }, { lenient: true }).solvable;
    const gift = L.things.find(x => x.type === 'gift' && Math.round(x.x / TS) >= room.goal.x && Math.round(x.x / TS) < room.goal.x + room.goal.w);
    const cps = L.things.filter(x => x.type === 'checkpoint').map(c => Math.round(c.x / TS)).sort((a, b) => a - b);
    return {
      main: room.main, w: room.w, crates, solvable: full.solvable, moves: full.path ? moves(full.path) : 0, pushes: full.pushes, without, none,
      plates: room.plates.length, gates: room.gates.length, gift: !!gift, giftSolid: gift && L.solid(Math.round(gift.x / TS), Math.round(gift.y / TS)),
      near: cps.filter(x => x < room.x).pop(), roomX: room.x, nums: L.things.filter(x => x.type === 'checkpoint').map(c => c.n).sort((a, b) => a - b),
      enemies: L.things.filter(x => ENEMY_DEFS[x.type] && Math.round(x.x / TS) >= room.x && Math.round(x.x / TS) < room.x + room.w).length,
      noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, room)),
    };
  });
  assert.equal(r.main, true);
  assert.ok(r.w <= 24);
  assert.deepEqual(r.crates, [[149, 25], [152, 25], [155, 25], [160, 25], [161, 22]]);
  assert.equal(r.solvable, true);
  assert.ok(r.moves >= 5, 'ruchów: ' + r.moves);
  assert.ok(r.pushes >= 8, 'pchnięć: ' + r.pushes);
  assert.deepEqual(r.without, [false, false, false, false, false], 'każda skrzynia jest potrzebna');
  assert.equal(r.none, false);
  assert.equal(r.plates, 3);
  assert.equal(r.gates, 3);
  assert.ok(r.gift && !r.giftSolid);
  assert.ok(r.roomX - r.near <= 12 && r.roomX - r.near >= 0, 'checkpoint: ' + (r.roomX - r.near));
  assert.deepEqual(r.nums, [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(r.enemies, 0);
  assert.equal(r.noDetect, false);
  assert.deepEqual(g.errors, []);
});

test('Piętrowy mur: rozwiązanie w grze: pchnięcia wg solvera, potem skok po stosie na mur i do prezentu', async t => {
  const g = await go(t);
  const r = await g.page.evaluate(() => {
    Game.enemies.length = 0;
    const sol = T.solve(148, 25);
    const out = { path: sol.path.length };
    out.replay = T.replay(sol.path);
    out.cr = T.crates().map(c => [c.tx, c.ty]);
    out.gates = Game.puz.gates.map(q => q.closed);
    out.dead = !!Game.puz.dead;
    // z góry stosu: stań na skrzyni przy murze i skocz w prawo
    const top = T.crates().reduce((a, c) => (c.ty < a.ty ? c : a));
    T.put(top.tx - 1, top.ty - 0); T.p().y = top.y - T.p().h; T.p().x = top.x + 3; T.p().vy = 0; T.step(6);
    T.hold('right');
    for (let f = 0; f < 240 && !T.room().solved; f++) {
      if (f % 40 === 0) T.hold('jump');
      if (f % 40 === 14) T.rel('jump');
      T.step(1);
    }
    T.rel('right'); T.rel('jump');
    out.solved = T.room().solved; out.hp = T.p().hp;
    return out;
  });
  assert.equal(r.replay.failed, null, JSON.stringify(r.replay));
  assert.equal(r.replay.pushed, r.path);
  assert.equal(r.dead, false);
  assert.equal(r.solved, true, JSON.stringify(r));
  await g.shot('puzzle-room-05');
  assert.deepEqual(g.errors, []);
});

test('Piętrowy mur: R przywraca wszystkie skrzynie i kraty, a skrzynia zepchnięta w kąt za murem daje ślepy zaułek', async t => {
  const g = await go(t);
  const r = await g.page.evaluate(() => {
    const cs = T.crates(), out = {};
    cs[0].tx = 151; cs[0].x = 151 * TS; cs[1].tx = 157; cs[1].x = 157 * TS;
    T.put(148, 25); T.hold('KeyR'); T.step(50); T.rel('KeyR'); T.step(5);
    out.after = T.crates().map(c => [c.tx, c.ty]);
    out.resets = Game.puzState.resets.pietrowy;
    T.put(148, 25); T.step(80);
    out.deadStart = !!Game.puz.dead;
    // obie skrzynie z podłogi przed murem (160 i 164) pod murem: stos ma tylko jedną skrzynię na wierzchu, reszta zamknięta za kratą
    cs[0].tx = 150; cs[0].x = 150 * TS; cs[1].tx = 150; cs[1].ty = 24; cs[1].y = 24 * TS; cs[2].tx = 149; cs[2].x = 149 * TS;
    T.put(148, 25); cs.forEach(c => { c.rest = 0; c.state = 'rest'; }); T.step(90);
    out.deadCorner = !!Game.puz.dead;
    return out;
  });
  assert.deepEqual(r.after, [[149, 25], [152, 25], [155, 25], [160, 25], [161, 22]]);
  assert.equal(r.resets, 1);
  assert.equal(r.deadStart, false);
  assert.equal(r.deadCorner, true, 'detektor wykrywa stos w lewym rogu');
  assert.deepEqual(g.errors, []);
});

test('Piętrowy mur: bez skrzyń i płyt nie da się przejść: sufit, kraty i mur zamykają pokój (solver i fizyka)', async t => {
  const g = await go(t);
  const r = await g.page.evaluate(() => {
    const room = T.room(), L = Game.level, out = { roof: true, floor: true, rightWall: true };
    for (let x = 148; x <= 168; x++) { if (!L.solid(x, 19)) out.roof = false; if (!L.solid(x, 26)) out.floor = false; }
    for (let y = 0; y <= 19; y++) if (!L.solid(168, y) && y >= 19) out.rightWall = false;
    const m = Puzzle.model(Game, room);
    const lenient = PuzzleSolver.solve(m, { crates: [], player: { x: 148, y: 25 } }, { lenient: true });
    const reach = PuzzleSolver.reachable(m, { crates: [], player: { x: 148, y: 25 } }, { lenient: true });
    out.lenientNone = lenient.solvable; out.maxX = Math.max(...[...reach].map(k => +k.split(',')[0]));
    // małpa biegnąca i skacząca nie przekracza pierwszej kraty (x 151)
    const run = T.runRight(148, 25, 600);
    out.run = run;
    Game.enemies.length = 0;
    return out;
  });
  assert.equal(r.roof, true);
  assert.equal(r.floor, true);
  assert.equal(r.lenientNone, false);
  assert.ok(r.maxX <= 150, 'osiągalne bez skrzyń do x ' + r.maxX);
  assert.equal(r.run.solved, false);
  assert.ok(r.run.x < 151.2, 'zatrzymana przed kratą a: ' + r.run.x);
  assert.deepEqual(g.errors, []);
});

test('Piętrowy mur: nie da się ominąć: losowe skoki, dash, hak i balon z całego odcinka przed pokojem i z jego wnętrza (obie małpy)', async t => {
  const g = await go(t);
  const r = await g.page.evaluate(BYPASS, [133, 150, 18, 26, 152, 1500, 777]);
  assert.equal(r.bypass, null, JSON.stringify(r.bypass));
  assert.ok(r.trials >= 1500);
  assert.deepEqual(g.errors, []);
});
