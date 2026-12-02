const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Pokój „Piętrowy mur” (poziom 5): półka 153–158 z sufitem, mur 160–161 (4 kafle), skrzynie startowe [155,25] i [156,22].
async function start(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'beach-2'), false);
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW' };
    window.T = {
      p: () => Game.players[0],
      crates: () => Game.puz.crates.filter(c => c.room === T.room()),
      room: () => Game.puz.rooms.find(r => r.id === 'pietrowy'),
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      // idź w prawo, aż warunek się spełni
      walk(dir, until, max) { T.hold(dir); for (let f = 0; f < (max || 300) && !until(); f++) T.step(1); T.rel(dir); T.step(2); },
      jumpAt(dir, f0, hold) { T.hold(dir); for (let f = 0; f < 70; f++) { if (f === f0) T.hold('jump'); if (f === f0 + hold) T.rel('jump'); T.step(1); } T.rel(dir); T.rel('jump'); T.step(5); },
    };
    T.step(5);
  });
  return g;
}

test('Piętrowy mur: dane pokoju, obowiązkowy, gift w goal, strict: obie skrzynie potrzebne', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const room = T.room(), L = Game.level;
    const model = Puzzle.model(Game, room), crates = room.crates.map(c => [c.tx, c.ty]);
    const solve = cr => PuzzleSolver.solve(model, { crates: cr, player: { x: 152, y: 25 } }, { maxStates: 200000 });
    const gift = L.things.filter(x => x.type === 'gift').find(x => Math.round(x.x / TS) >= room.goal.x && Math.round(x.x / TS) < room.goal.x + room.goal.w);
    const cps = L.things.filter(x => x.type === 'checkpoint').map(c => Math.round(c.x / TS)).sort((a, b) => a - b);
    return {
      main: room.main, w: room.w, crates, full: solve(crates), one: [0, 1].map(i => solve([crates[i]]).solvable),
      gift: !!gift, giftSolid: gift && L.solid(Math.round(gift.x / TS), Math.round(gift.y / TS)),
      nearCp: cps.filter(x => x < room.x).pop(), roomX: room.x, nums: L.things.filter(x => x.type === 'checkpoint').map(c => c.n).sort(),
      enemies: L.things.filter(x => ENEMY_DEFS[x.type] && Math.round(x.x / TS) >= room.x && Math.round(x.x / TS) < room.x + room.w).length,
    };
  });
  assert.equal(r.main, true);
  assert.ok(r.w <= 24);
  assert.deepEqual(r.crates, [[155, 25], [156, 22]]);
  assert.equal(r.full.solvable, true, 'strict: rozwiązywalny');
  assert.ok(r.full.pushes > 0);
  assert.deepEqual(r.one, [false, false], 'jedna skrzynia nie wystarcza');
  assert.ok(r.gift && !r.giftSolid, 'prezent w goal');
  assert.ok(r.roomX - r.nearCp <= 12, 'checkpoint blisko: ' + (r.roomX - r.nearCp));
  assert.deepEqual(r.nums, ['1', '2', '3', '4', '5', '6', '7'].map(Number).sort());
  assert.equal(r.enemies, 0);
  assert.deepEqual(g.errors, []);
});

test('Piętrowy mur: fizycznie: pchnięcie, zrzut z półki, stos, skok na mur, prezent, pokój rozwiązany', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const [c1, c2] = T.crates(), p = T.p(), out = {};
    Game.enemies.forEach(e => { e.dead = true; }); // żaby z okolicy dochodzą do pokoju (nie ma już mostu), a ten test sprawdza tylko fizykę skrzyń
    // 1. skrzynia z ziemi pod mur (kol. 159)
    T.put(153, 25);
    T.walk('right', () => c1.tx === 159 && c1.state === 'rest', 400);
    out.c1 = [c1.tx, c1.ty];
    // 2. na półkę i zepchnięcie drugiej skrzyni z krawędzi
    T.put(155, 22);
    T.walk('right', () => c2.tx === 159 && c2.ty === 24 && c2.state === 'rest', 400);
    out.c2 = [c2.tx, c2.ty];
    T.step(20);
    // 3. z półki samej nie da się na mur (sufit), ze stosu tak
    T.put(158, 22);
    let best = 99;
    for (let jf = 0; jf < 6; jf++) { T.put(158, 22); T.jumpAt('right', jf, 14); best = Math.min(best, p.y + p.h); if (p.x > 160 * TS) break; }
    out.shelfOnly = p.x + p.w > 160 * TS && p.y + p.h <= 22 * TS + 1;
    out.shelfSolved = T.room().solved;
    // zejście z półki na stos i skok na mur
    T.put(158, 22); T.hold('right');
    for (let f = 0; f < 60; f++) { T.step(1); if (p.onGround && Math.abs(p.y + p.h - c2.y) < 1 && p.x + p.w > c2.x) { out.onStack = true; break; } }
    T.rel('right'); T.step(8);
    if (out.onStack) {
      T.hold('right'); T.hold('jump'); T.step(1);
      for (let f = 0; f < 60; f++) { T.step(1); if (f === 18) T.rel('jump'); if (p.onGround && p.x > 160 * TS && Math.abs(p.y + p.h - 22 * TS) < 1) { out.onWall = true; break; } }
      for (let f = 0; f < 120 && !T.room().solved; f++) T.step(1);
      T.rel('right'); T.rel('jump');
    }
    out.solved = T.room().solved;
    return out;
  });
  assert.deepEqual(r.c1, [159, 25]);
  assert.deepEqual(r.c2, [159, 24]);
  assert.equal(r.shelfOnly, false, 'sama półka nie wystarcza na mur');
  assert.equal(r.shelfSolved, false);
  assert.equal(r.onStack, true, 'wejście na stos');
  assert.equal(r.onWall, true, 'skok ze stosu na mur');
  assert.equal(r.solved, true, 'pokój rozwiązany');
  await g.shot('puzzle-room-05');
  assert.deepEqual(g.errors, []);
});

test('Piętrowy mur: krzywe ustawienie skrzyń nie psuje stanu pokoju, R przywraca początek', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const [c1, c2] = T.crates();
    c1.tx = 151; c1.x = 151 * TS; c2.tx = 152; c2.x = 152 * TS; c2.ty = 25; c2.y = 25 * TS;
    T.put(154, 25); T.hold('KeyR'); T.step(50); T.rel('KeyR'); T.step(5);
    return { crates: [[c1.tx, c1.ty], [c2.tx, c2.ty]], solved: T.room().solved, resets: Game.puzState.resets.pietrowy };
  });
  assert.deepEqual(r.crates, [[155, 25], [156, 22]]);
  assert.equal(r.solved, false);
  assert.equal(r.resets, 1);
  assert.deepEqual(g.errors, []);
});

test('Piętrowy mur: detektor jest łagodny (lenient dopuszcza skok o kafel wyżej), więc krzywe skrzynie nie dają fałszywego alarmu', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const [c1, c2] = T.crates();
    c1.tx = 152; c1.x = 152 * TS; c2.tx = 158; c2.x = 158 * TS; c2.ty = 25; c2.y = 25 * TS;
    T.put(155, 25); c1.rest = c2.rest = 0; T.step(60);
    const room = T.room(), model = Puzzle.model(Game, room);
    const st = { crates: [[152, 25], [158, 25]], player: { x: 155, y: 25 } };
    return {
      dead: !!Game.puz.dead,
      lenient: PuzzleSolver.solve(model, st, { lenient: true }).solvable,
      strict: PuzzleSolver.solve(model, st, {}).solvable,
    };
  });
  assert.equal(r.dead, false);
  assert.equal(r.lenient, true);
  assert.equal(r.strict, false, 'strict widzi tu ślepy zaułek, więc zostaje R');
  assert.deepEqual(g.errors, []);
});

test('Piętrowy mur: nie do ominięcia: skoki ze wszystkich miejsc przed murem (i z półki) nie dają wejścia do celu ani za pokój przed rozwiązaniem', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), room = T.room(), L = Game.level, out = { tried: 0, escapes: [], solid: [] };
    const cs = T.crates().map(c => [c, c.tx, c.ty]);
    const reset = () => { for (const [c, tx, ty] of cs) { c.tx = tx; c.ty = ty; c.x = tx * TS; c.y = ty * TS; c.state = 'rest'; c.vy = 0; c.dir = 0; c.rest = 0; } room.solved = false; };
    // jedyne przejście: nie ma nic nad pokojem ani za jego prawą ścianą
    for (let x = 151; x <= 167; x++) for (let y = 0; y <= 19; y++) if (L.solid(x, y)) out.solid.push([x, y]);
    const starts = [];
    for (let x = 134; x <= 142; x++) starts.push([x, 20]);
    for (let x = 147; x <= 159; x++) starts.push([x, 25]);
    starts.push([151, 24]);
    for (let x = 153; x <= 158; x++) starts.push([x, 22]);
    for (const [sx, sy] of starts) {
      for (const dir of ['right', null]) for (const hold of [4, 10, 20]) for (const rf of [14, 30, 70]) {
        reset(); T.put(sx, sy); T.step(2);
        if (dir) T.hold(dir);
        T.hold('jump');
        let bad = false;
        for (let f = 0; f < 90; f++) {
          if (f === hold) T.rel('jump');
          if (f === rf && dir) T.rel(dir);
          if (f === 40 && dir) T.hold(dir);
          T.step(1);
          if (room.solved || p.x + p.w > 162 * TS) { bad = true; break; }
        }
        T.rel('jump'); if (dir) T.rel(dir); T.step(3);
        out.tried++;
        if (bad) { out.escapes.push([sx, sy, dir, hold, rf]); if (out.escapes.length > 3) return out; }
      }
    }
    return out;
  });
  assert.ok(r.tried > 500);
  assert.deepEqual(r.solid, [], 'nic nad pokojem (bez mostu)');
  assert.deepEqual(r.escapes, [], 'żadnego obejścia');
  assert.deepEqual(g.errors, []);
});
