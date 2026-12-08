const test = require('node:test');
const assert = require('node:assert/strict');
const { start, BYPASS } = require('./puzzle_kit');

// Pokój „Płyta pod schodkiem” (poziom 7, city-1): x 146..166 pod zamkniętym dachem (rząd 20), dwie kraty szeregowo (płyty 148 i 150),
// półka 157–160 z niskim sufitem, mur 162–163 (4 kafle), cztery skrzynie. Minimum solvera: 8 pchnięć.
const go = t => start(t, 'city-1', 'schodek2');

test('Płyta pod schodkiem: dane pokoju, obowiązkowy, prezent w goal, minimum co najmniej 5 ruchów solvera (pchnięć), każda skrzynia potrzebna', async t => {
  const g = await go(t);
  const r = await g.page.evaluate(() => {
    const room = T.room(), L = Game.level;
    const crates = room.crates.map(c => [c.tx, c.ty]);
    const moves = path => path.reduce((n, m, i) => n + (i === 0 || path[i - 1].crate !== m.crate || path[i - 1].dir !== m.dir ? 1 : 0), 0);
    const full = T.solve(146, 26);
    const without = crates.map((_, i) => PuzzleSolver.solve(Puzzle.model(Game, room), { crates: crates.filter((_, j) => j !== i), player: { x: 146, y: 26 } }, {}).solvable);
    const none = PuzzleSolver.solve(Puzzle.model(Game, room), { crates: [], player: { x: 146, y: 26 } }, { lenient: true }).solvable;
    const gift = L.things.find(x => x.type === 'gift' && Math.round(x.x / TS) >= room.goal.x && Math.round(x.x / TS) < room.goal.x + room.goal.w);
    const cps = L.things.filter(x => x.type === 'checkpoint').map(c => Math.round(c.x / TS)).sort((a, b) => a - b);
    return {
      main: room.main, w: room.w, crates, solvable: full.solvable, moves: full.path ? moves(full.path) : 0, pushes: full.pushes, without, none,
      plates: room.plates.length, gates: room.gates.length, gift: !!gift, giftSolid: gift && L.solid(Math.round(gift.x / TS), Math.round(gift.y / TS)),
      near: cps.filter(x => x < room.x).pop(), roomX: room.x, nums: L.things.filter(x => x.type === 'checkpoint').map(c => c.n).sort((a, b) => a - b),
      enemies: L.things.filter(x => ENEMY_DEFS[x.type] && Math.round(x.x / TS) >= room.x && Math.round(x.x / TS) < room.x + room.w && Math.round(x.y / TS) >= room.y).length,
      noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, room)),
    };
  });
  assert.equal(r.main, true);
  assert.ok(r.w <= 24);
  assert.deepEqual(r.crates, [[147, 26], [152, 26], [159, 26], [158, 23]]);
  assert.equal(r.solvable, true);
  assert.ok(r.moves >= 5, 'serii pchnięć: ' + r.moves);
  assert.ok(r.pushes >= 8, 'pchnięć: ' + r.pushes);
  assert.deepEqual(r.without, [false, false, false, false], 'każda skrzynia jest potrzebna');
  assert.equal(r.none, false);
  assert.equal(r.plates, 2);
  assert.equal(r.gates, 2);
  assert.ok(r.gift && !r.giftSolid);
  assert.ok(r.roomX - r.near <= 12 && r.roomX - r.near >= 0, 'checkpoint: ' + (r.roomX - r.near));
  assert.deepEqual(r.nums, [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(r.enemies, 0);
  assert.equal(r.noDetect, false);
  assert.deepEqual(g.errors, []);
});

test('Płyta pod schodkiem: rozwiązanie w grze: pchnięcia wg solvera, potem skok po stosie na mur i do prezentu', async t => {
  const g = await go(t);
  const r = await g.page.evaluate(() => {
    Game.enemies.length = 0;
    const sol = T.solve(146, 26);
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
  await g.shot('puzzle-room-07');
  assert.deepEqual(g.errors, []);
});

test('Płyta pod schodkiem: R przywraca skrzynie, detektor wykrywa skrzynię zamkniętą za kratą', async t => {
  const g = await go(t);
  const r = await g.page.evaluate(() => {
    const cs = T.crates(), out = {};
    cs[0].tx = 149; cs[0].x = 149 * TS; cs[1].tx = 156; cs[1].x = 156 * TS;
    T.put(146, 26); T.hold('KeyR'); T.step(50); T.rel('KeyR'); T.step(5);
    out.after = T.crates().map(c => [c.tx, c.ty]);
    out.resets = Game.puzState.resets.schodek2;
    T.put(146, 26); T.step(80);
    out.deadStart = !!Game.puz.dead;
    // skrzynie 0 i 1 pchnięte w prawo za kratę b, a skrzynia 0 zepchnięta z płyty w lewo: nie ma jak otworzyć kraty a
    cs[0].tx = 153; cs[0].x = 153 * TS; cs[1].tx = 153; cs[1].ty = 25; cs[1].y = 25 * TS;
    T.put(146, 26); cs.forEach(c => { c.rest = 0; c.state = 'rest'; }); T.step(90);
    out.deadCorner = !!Game.puz.dead;
    return out;
  });
  assert.deepEqual(r.after, [[147, 26], [152, 26], [159, 26], [158, 23]]);
  assert.equal(r.resets, 1);
  assert.equal(r.deadStart, false);
  assert.equal(r.deadCorner, true, 'detektor wykrywa ślepy zaułek');
  assert.deepEqual(g.errors, []);
});

test('Płyta pod schodkiem: bez skrzyń nie da się przejść: dach i kraty zamykają pokój (solver i fizyka)', async t => {
  const g = await go(t);
  const r = await g.page.evaluate(() => {
    const room = T.room(), L = Game.level, out = { roof: true, floor: true };
    for (let x = 146; x <= 166; x++) { if (!L.solid(x, 20)) out.roof = false; if (!L.solid(x, 27)) out.floor = false; }
    const m = Puzzle.model(Game, room);
    const reach = PuzzleSolver.reachable(m, { crates: [], player: { x: 146, y: 26 } }, { lenient: true });
    out.lenientNone = PuzzleSolver.solve(m, { crates: [], player: { x: 146, y: 26 } }, { lenient: true }).solvable;
    out.maxX = Math.max(...[...reach].map(k => +k.split(',')[0]));
    Game.enemies.length = 0;
    out.run = T.runRight(146, 26, 600);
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

test('Płyta pod schodkiem: nie da się ominąć: losowe skoki, dash, hak i balon z całego odcinka przed pokojem i z jego wnętrza (obie małpy)', async t => {
  const g = await go(t);
  const r = await g.page.evaluate(BYPASS, [128, 150, 20, 27, 152, 1500, 778]);
  assert.equal(r.bypass, null, JSON.stringify(r.bypass));
  assert.ok(r.trials >= 1500);
  assert.deepEqual(g.errors, []);
});
