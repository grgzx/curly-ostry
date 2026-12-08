const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { start: kitStart, BYPASS } = require('./puzzle_kit');
const { ANALYZE } = require('./level_kit');

// Poziom 4 (beach-1): pokój „Zrzut na płytę” (x 43..63): półka x 47..50, skrzynia (50,22), płyta (51,25), krata x 58.
async function level(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'beach-1'), false);
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW' };
    window.T = {
      p: () => Game.players[0],
      crate: () => Game.puz.crates[0],
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      room: () => Game.puz.rooms.find(r => r.id === 'zrzut'),
      // chodzi w prawo, skacząc przy przeszkodach, aż do x lub do końca limitu klatek
      walk(toX, frames) {
        const p = T.p();
        T.hold('right');
        for (let f = 0; f < frames && p.x < toX; f++) {
          if (f % 30 === 0) T.hold('jump');
          if (f % 30 === 14) T.rel('jump');
          T.step(1);
        }
        T.rel('right'); T.rel('jump');
      },
    };
    T.step(5);
  });
  return g;
}

test('poziom 4: pokój Zrzut na płytę: dane, brak wrogów, checkpoint 1 blisko wejścia, numeracja bez dziur', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const room = T.room(), L = Game.level;
    const inside = x => x >= room.x * TS && x < (room.x + room.w) * TS;
    const cps = L.things.filter(t => t.type === 'checkpoint').map(t => t.n);
    const cp = L.things.filter(t => t.type === 'checkpoint').map(t => Math.round(t.x / TS)).filter(x => x <= room.x).pop();
    return {
      main: room.main, w: room.w, crates: room.crates.length, plates: room.plates.length, gates: room.gates.length, cps,
      enemies: Game.enemies.filter(e => inside(e.x) || inside(e.x + e.w)).length,
      cpDist: room.x - cp,
      flat: Array.from({ length: room.w }, (_, i) => L.get(room.x + i, 26)).every(c => c === 'G'),
      noHazard: Array.from({ length: room.w * 11 }, (_, i) => L.hazard(room.x + i % room.w, 16 + Math.floor(i / room.w))).every(h => !h),
      shelf: [47, 48, 49, 50].map(x => L.solid(x, 23) && L.solid(x, 25) && !L.solid(x, 22)),
      gateWall: [0, 12, 22].map(y => L.get(58, y)), gateCells: [23, 24, 25].map(y => L.get(58, y)),
      crate: [room.crates[0].sx, room.crates[0].sy],
    };
  });
  assert.equal(r.main, true);
  assert.ok(r.w <= 24 && r.w >= 20);
  assert.deepEqual([r.crates, r.plates, r.gates], [1, 1, 1]);
  assert.deepEqual(r.cps, [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(r.enemies, 0);
  assert.ok(r.cpDist >= 0 && r.cpDist <= 12, 'checkpoint przed pokojem: ' + r.cpDist);
  assert.ok(r.flat, 'płaska ziemia pod pokojem');
  assert.ok(r.noHazard, 'bez kolców i wody w pokoju');
  assert.deepEqual(r.shelf, [true, true, true, true]);
  assert.deepEqual(r.gateWall, ['#', '#', '#']);
  assert.deepEqual(r.gateCells, ['D', 'D', 'D']);
  assert.deepEqual(r.crate, [50, 22]);
  assert.deepEqual(g.errors, []);
});

test('poziom 4: solver strict uznaje stan początkowy za rozwiązywalny (1 ruch)', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const room = T.room(), c = T.crate();
    const res = PuzzleSolver.solve(Puzzle.model(Game, room), { crates: [[c.tx, c.ty]], player: { x: 44, y: 25 } }, {});
    return { solvable: res.solvable, pushes: res.pushes };
  });
  assert.equal(r.solvable, true);
  assert.equal(r.pushes, 1);
});

test('poziom 4: bez skrzyni na płycie krata trzyma, a stanie na płycie nie pozwala przejść', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), L = Game.level;
    T.put(52, 25);
    T.walk(58 * 16, 400);
    const out = { x: p.x, solved: T.room().solved, closed: L.solid(58, 24) };
    // skrzynia zabrana z gry: małpa na płycie otwiera kratę tylko na chwilę
    T.put(51, 25); T.step(3);
    out.openOnPlate = !L.solid(58, 24);
    T.put(52, 25); T.step(3);
    out.closedAfter = L.solid(58, 24);
    return out;
  });
  assert.ok(r.x < 58 * 16 - 8, 'zatrzymany przed kratą: ' + r.x);
  assert.equal(r.solved, false);
  assert.equal(r.closed, true);
  assert.equal(r.closedAfter, true);
});

test('poziom 4: wejście po schodkach na półkę, pchnięcie skrzyni, zrzut na płytę, przejście do celu', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), c = T.crate(), L = Game.level;
    T.put(43, 25);
    const out = { gateStart: L.solid(58, 24) };
    T.hold('right');
    let onShelf = false, f;
    for (f = 0; f < 600; f++) {
      if (p.x < 47 * 16 && f % 20 === 0) T.hold('jump');
      if (f % 20 === 12) T.rel('jump');
      T.step(1);
      if (!onShelf && p.onGround && p.y + p.h <= 23 * 16 + 0.5 && p.x > 47 * 16) onShelf = true;
      if (c.tx === 51 && c.ty === 25 && c.state === 'rest') break;
    }
    T.rel('right'); T.rel('jump');
    out.onShelf = onShelf; out.crate = [c.tx, c.ty, c.state]; out.f = f;
    T.step(8);
    out.open = !L.solid(58, 24) && Game.puz.plates[0].pressed;
    out.dead = !!Game.puz.dead;
    T.walk(62 * 16, 600);
    T.step(5);
    out.solved = T.room().solved; out.px = p.x;
    return out;
  });
  assert.equal(r.gateStart, true);
  assert.ok(r.onShelf, 'małpa weszła na półkę zwykłym skokiem');
  assert.deepEqual(r.crate, [51, 25, 'rest']);
  assert.equal(r.open, true);
  assert.equal(r.dead, false);
  assert.equal(r.solved, true, 'pokój rozwiązany, x=' + r.px);
  await g.shot('puzzle-04-zrzut');
  assert.deepEqual(g.errors, []);
});

test('poziom 4: przeskoczenie skrzyni na prawo nie omija kraty, powrót na półkę jest możliwy, detektor milczy', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), c = T.crate(), L = Game.level;
    T.put(49, 22); c.rest = 0;
    T.hold('right'); T.hold('jump'); T.step(14); T.rel('jump');
    T.step(60); T.rel('right');
    const out = { crate: [c.tx, c.ty], x: p.x / 16, y: p.y / 16 };
    T.walk(58 * 16, 300);
    out.gate = L.solid(58, 24); out.px = p.x; out.solved = T.room().solved;
    // powrót: schodki po prawej i skok na półkę
    T.put(53, 23); T.hold('left');
    for (let f = 0; f < 120; f++) { if (f % 30 === 0) T.hold('jump'); if (f % 30 === 14) T.rel('jump'); T.step(1); }
    T.rel('left'); T.rel('jump');
    out.back = p.y / 16;
    T.step(100);
    out.dead = !!Game.puz.dead;
    return out;
  });
  assert.deepEqual(r.crate, [50, 22]);
  assert.ok(r.x > 51, 'małpa po prawej stronie skrzyni: ' + r.x);
  assert.equal(r.gate, true);
  assert.ok(r.px < 58 * 16 - 8);
  assert.equal(r.solved, false);
  assert.ok(r.back < 23, 'małpa wróciła na półkę: ' + r.back);
  assert.equal(r.dead, false);
  assert.deepEqual(g.errors, []);
});

test('poziom 4: skrzynia na płycie zostaje (zablokowana ścianą półki i schodkiem), a skrzynia zepchnięta w lewo nie istnieje', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const room = T.room(), c = T.crate(), res = [];
    for (const [tx, ty, px, py] of [[51, 25, 44, 25], [51, 25, 49, 22], [49, 22, 47, 22], [48, 22, 47, 22]]) {
      c.tx = tx; c.ty = ty; c.x = tx * 16; c.y = ty * 16; c.rest = 0;
      res.push(PuzzleSolver.solve(Puzzle.model(Game, room), { crates: [[tx, ty]], player: { x: px, y: py } }, { lenient: true }).solvable);
    }
    return res;
  });
  assert.deepEqual(r, [true, true, true, true]);
});

test('poziom 4: trasa poziomu nadal osiągalna, serce za kratą leży na ziemi', async t => {
  const g = await level(t);
  const info = await g.page.evaluate(ANALYZE);
  assert.deepEqual(info.errors, []);
  for (const k of Object.keys(info.reach)) assert.ok(info.reach[k], k + ' osiągalny');
  const r = await g.page.evaluate(() => {
    const h = Game.level.things.find(t => t.type === 'heart' && Math.round(t.x / 16) === 61);
    return { heartInRoom: !!h, ground: !!h && Game.level.solid(61, 26) && !Game.level.solid(61, 25) };
  });
  assert.equal(r.heartInRoom, true);
  assert.equal(r.ground, true);
});

test('poziom 4: nie da się ominąć kraty: skoki, dash, liany i spadanie z każdego miejsca przed pokojem bez skrzyni (obie małpy)', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'beach-1'), true); T.step(5);
    const room = T.room(), L = Game.level, out = { trials: 0, bypass: null, best: 0 };
    Game.puz.crates.length = 0; room.crates.length = 0; Game.enemies.length = 0;
    const K = [{ right: 'KeyD', left: 'KeyA', jump: 'KeyW', special: 'KeyV', down: 'KeyS' }, { right: 'ArrowRight', left: 'ArrowLeft', jump: 'ArrowUp', special: 'Comma', down: 'ArrowDown' }];
    const keys = ['right', 'left', 'jump', 'special', 'down'];
    let seed = 777; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const stands = [];
    for (let x = 36; x <= 57; x++) for (let y = 5; y <= 26; y++) if (!L.solid(x, y) && !L.solid(x, y - 1) && (L.solid(x, y + 1) || L.oneWay(x, y + 1)) && !L.hazard(x, y) && !L.water(x, y)) stands.push([x, y]);
    for (let n = 0; n < 1500 && !out.bypass; n++) {
      const p = Game.players[n % 2], o = Game.players[1 - n % 2];
      const [sx, sy] = stands[Math.floor(rnd() * stands.length)];
      for (const q of Game.players) { q.dead = false; q.hook = null; q.fall = false; q.hp = 99; q.invuln = 1e9; q.dashT = 0; q.canDash = true; }
      p.x = sx * TS + 3; p.y = (sy + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true;
      if (n % 5 >= 3) { p.y -= (1 + Math.floor(rnd() * (n % 10 >= 8 ? 14 : 2))) * TS; p.onGround = false; p.vx = (rnd() - 0.3) * 3; }
      room.solved = false;
      let f = 0, st = {}, left = 0;
      for (; f < 260; f++) {
        if (--left <= 0) {
          left = 1 + Math.floor(rnd() * 25);
          for (const k of keys) st[k] = rnd() < ({ right: 0.7, jump: 0.5, special: 0.35, left: 0.12, down: 0.03 })[k];
        }
        for (const k of keys) { if (st[k]) Engine.virtualPress(K[n % 2][k]); else Engine.virtualRelease(K[n % 2][k]); }
        o.x = 2 * TS; o.y = 2 * TS; o.vx = o.vy = 0; o.hook = null; p.hp = 99; p.invuln = 1e9;
        T.step(1);
        out.best = Math.max(out.best, p.cx);
        if (p.cx > 59 * TS || room.solved) { out.bypass = { n, sx, sy, x: p.x, y: p.y }; break; }
        if (p.fall) break;
      }
      for (const k of Object.values(K[n % 2])) Engine.virtualRelease(k);
      out.trials++;
    }
    return out;
  });
  assert.equal(r.bypass, null, JSON.stringify(r.bypass));
  assert.ok(r.trials >= 1500);
    assert.deepEqual(g.errors, []);
});

test('poziom 4: krata i mur do nieba: losowe skoki, dash, hak i balon z odcinka przed pokojem (obie małpy)', async t => {
  const g = await kitStart(t, 'beach-1', 'zrzut');
  const r = await g.page.evaluate(BYPASS, [30, 57, 14, 26, 59, 1500, 5]);
  assert.equal(r.bypass, null, JSON.stringify(r.bypass));
  assert.ok(r.trials >= 1500);
  assert.deepEqual(g.errors, []);
});
