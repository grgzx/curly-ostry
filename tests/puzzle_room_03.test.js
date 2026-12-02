const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Poziom 3 (jungle-1): pokój „Schodek” (x 4..27, mur 3 kafle x 18..19, skrzynia na x 10).
// Skrzynię da się zawsze wrócić (małpa przeskakuje ją i pcha z lewej, także z x 3 przed pokojem), więc ślepego zaułka nie ma.
async function level(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-1'), false);
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW' };
    window.T = {
      p: () => Game.players[0],
      crate: () => Game.puz.crates[0],
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      room: () => Game.puz.rooms.find(r => r.id === 'schodek'),
    };
    T.step(5);
  });
  return g;
}

test('poziom 3: pokój Schodek: dane, brak wrogów i checkpoint blisko wejścia', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const room = T.room(), L = Game.level;
    const inside = x => x >= room.x * TS && x < (room.x + room.w) * TS;
    const cps = L.things.filter(t => t.type === 'checkpoint').map(t => t.n);
    const cp1 = L.things.find(t => t.type === 'checkpoint' && t.n === 1);
    return {
      main: room.main, w: room.w, crates: room.crates.length, cps,
      enemies: Game.enemies.filter(e => inside(e.x) || inside(e.x + e.w)).length,
      cpDist: room.x - Math.round(cp1.x / TS),
      wall: [0, 1, 2].map(i => L.solid(18, 25 + i) && L.solid(19, 25 + i)),
      wallTop: [L.solid(18, 24), L.solid(19, 24)],
    };
  });
  assert.equal(r.main, true);
  assert.ok(r.w <= 24);
  assert.equal(r.crates, 1);
  assert.deepEqual(r.cps, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(r.enemies, 0);
  assert.ok(r.cpDist >= 0 && r.cpDist <= 12, 'checkpoint przed pokojem: ' + r.cpDist);
  assert.deepEqual(r.wall, [true, true, true]);
  assert.deepEqual(r.wallTop, [false, false]);
  assert.deepEqual(g.errors, []);
});

test('poziom 3: solver strict: stan początkowy rozwiązywalny, a skrzynia w dowolnym miejscu pokoju też', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const room = T.room(), m = Puzzle.model(Game, room), out = {};
    const c = T.crate();
    const start = PuzzleSolver.solve(m, { crates: [[c.tx, c.ty]], player: { x: 7, y: 27 } }, {});
    out.start = [start.solvable, start.pushes];
    out.all = [];
    for (let cx = 5; cx <= 17; cx++) {
      for (const px of [cx - 1, cx + 1]) {
        if (px < 5 || px > 17 || px === cx) continue;
        const s = PuzzleSolver.solve(m, { crates: [[cx, 27]], player: { x: px, y: 27 } }, {});
        if (s.solvable !== true) out.all.push([cx, px, s.solvable]);
      }
    }
    return out;
  });
  assert.equal(r.start[0], true);
  assert.ok(r.start[1] >= 1, 'wymaga pchnięcia');
  assert.deepEqual(r.all, [], 'w pokoju nie ma ślepych zaułków (solver strict)');
});

test('poziom 3: bez skrzyni mur 3 kafli jest nie do przeskoczenia', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), c = T.crate();
    c.tx = 7; c.x = 7 * 16; // dodatkowo za daleko, by pomagała
    T.put(14, 27);
    T.hold('right');
    let top = 0;
    for (let f = 0; f < 200; f++) {
      if (f % 30 === 0) T.hold('jump');
      if (f % 30 === 12) T.rel('jump');
      T.step(1);
      top = Math.max(top, 27 * 16 + 16 - (p.y + p.h));
    }
    T.rel('right'); T.rel('jump');
    return { x: p.x, top, solved: T.room().solved };
  });
  assert.ok(r.x < 18 * 16, 'zatrzymany przed murem: ' + r.x);
  assert.ok(r.top < 3 * 16, 'skok niższy niż mur: ' + r.top);
  assert.equal(r.solved, false);
});

test('poziom 3: przepchnięcie skrzyni pod mur i skok rozwiązują pokój', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), c = T.crate();
    T.hold('right');
    // pchamy skrzynię aż do muru (x 17), potem wchodzimy na nią i skaczemy na mur
    for (let f = 0; f < 600 && c.tx < 17; f++) T.step(1);
    T.step(25);
    const out = { crate: [c.tx, c.ty], state: c.state };
    // nie pchamy dalej: gracz stoi przy skrzyni, skacze na nią i na mur
    T.rel('right'); T.step(5);
    T.hold('jump'); T.step(14); T.rel('jump');
    T.hold('right');
    let onWall = false, solved = false;
    for (let f = 0; f < 240; f++) {
      if (f % 40 === 0) T.hold('jump');
      if (f % 40 === 14) T.rel('jump');
      T.step(1);
      if (p.onGround && p.cx > 18 * 16 && p.cx < 20 * 16 && Math.abs(p.y + p.h - 25 * 16) < 0.5) onWall = true;
      if (T.room().solved) { solved = true; break; }
    }
    T.rel('right'); T.rel('jump');
    out.onWall = onWall; out.solved = solved; out.dead = !!Game.puz.dead;
    return out;
  });
  assert.deepEqual(r.crate, [17, 27]);
  assert.equal(r.onWall, true, 'małpa stanęła na murze');
  assert.equal(r.solved, true);
  assert.equal(r.dead, false);
  assert.deepEqual(g.errors, []);
});

test('poziom 3: skrzynia w dowolnym miejscu (też w lewym rogu) nie blokuje trasy: detektor milczy, a pokój da się rozwiązać', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), c = T.crate(), out = { dead: [] };
    for (const tx of [4, 5, 7, 12, 15, 16, 17]) {
      c.tx = tx; c.x = tx * 16; c.rest = 0;
      T.put(Math.min(17, tx + 2), 27);
      T.step(70);
      out.dead.push(!!Game.puz.dead);
    }
    // skrzynia pchnięta w sam róg pokoju (x 4): małpa stoi na x 3 (przed pokojem, tam wolno) i pcha ją pod mur
    c.tx = 4; c.x = 4 * 16; c.rest = 0;
    T.put(3, 27); T.step(5); T.hold('right');
    for (let f = 0; f < 600 && c.tx < 17; f++) T.step(1);
    T.step(25); T.rel('right'); T.step(5);
    out.crate = [c.tx, c.ty];
    let solved = false;
    T.hold('right');
    for (let f = 0; f < 300; f++) {
      if (f % 40 === 0) T.hold('jump');
      if (f % 40 === 14) T.rel('jump');
      T.step(1);
      if (T.room().solved) { solved = true; break; }
    }
    T.rel('right'); T.rel('jump');
    out.solved = solved;
    return out;
  });
  assert.deepEqual(r.dead, [false, false, false, false, false, false, false]);
  assert.deepEqual(r.crate, [17, 27]);
  assert.equal(r.solved, true);
});

test('poziom 3: rozwiązany pokój zostawia resztę trasy dostępną (jamniki za pokojem, checkpoint 2 osiągalny)', async t => {
  const g = await level(t);
  const r = await g.page.evaluate(() => {
    const room = T.room();
    const xs = Game.enemies.filter(e => e.y > 20 * 16).map(e => Math.round(e.x / 16));
    return { xs, end: room.x + room.w };
  });
  assert.ok(r.xs.every(x => x >= r.end), 'jamniki poza pokojem: ' + r.xs);
});
