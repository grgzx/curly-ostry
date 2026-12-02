const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Synthetic finale "Pokój Torcika" (room rect x 12..38, y 4..14; footprint 27 x 11): crate-step block with nut 1 on top,
// crate B -> plate -> gate, lane with nuts 2 and 3 guarded by a cannon, nutgate, goal with gift and cake.
async function room(t, opts = {}) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(({ two }) => {
    LEVELS.push({
      id: 'nut-test', name: 'test', tileset: 'cave', bg: 'cave', w: 40, h: 18, start: { x: 13, y: 12 },
      build(L) {
        L.ground(0, 39, 14);
        L.wall(11, 0, 13); L.wall(39, 0, 13);
        L.wall(19, 11, 13); L.wall(20, 11, 13); L.wall(21, 11, 13);
        L.add('crate', 17, 13);
        L.add('crate', 24, 13);
        L.add('plate', 26, 13, { color: 'a' });
        L.add('gate', 28, 11, { h: 3, color: 'a' });
        L.add('nut', 20, 10);
        L.add('nut', 30, 13);
        L.add('nut', 33, 13);
        L.add('cannon', 35, 13, { dir: -1, period: 120 });
        L.add('nutgate', 36, 10, { h: 4, need: 3 });
        L.add('gift', 37, 12);
        L.add('cake', 38, 12);
        L.add('puzzle', 12, 4, { id: 'torcik', w: 27, h: 11, goal: { x: 37, y: 10, w: 2, h: 4 }, main: false });
      },
    });
    Engine.seed(5);
    Game.start(LEVELS.length - 1, two);
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW', down: 'KeyS' };
    window.T = {
      p: i => Game.players[i || 0],
      nuts: () => Game.puz.nuts.map(n => n.taken),
      gate: () => Game.puz.nutgates[0],
      gateSolid: () => Game.level.solid(36, 10) && Game.level.solid(36, 13),
      room: () => Game.puz.rooms.find(r => r.id === 'torcik'),
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      god() { for (const p of Game.players) p.invuln = 99999; },
      put(i, tx, ty) { const p = Game.players[i]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      cell: () => [Math.floor(T.p().cx / TS), Math.floor((T.p().y + T.p().h - 1) / TS)],
    };
    T.step(5);
  }, { two: !!opts.two });
  return g;
}

test('dane: 3 orzechy w pokoju, brama zamknięta i lita, detektor ślepego zaułka wyłączony', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => ({
    nuts: T.nuts(), gate: T.gateSolid(), need: T.gate().need, h: T.gate().h, inRoom: Game.puz.nuts.every(n => n.room === T.room()) && T.gate().room === T.room(),
    noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, T.room())),
  }));
  assert.deepEqual(r.nuts, [false, false, false]);
  assert.equal(r.gate, true);
  assert.equal(r.need, 3);
  assert.equal(r.h, 4);
  assert.equal(r.inRoom, true);
  assert.equal(r.noDetect, true);
  assert.deepEqual(g.errors, []);
});

test('zbieranie: dotknięcie zabiera orzech, brama otwiera się dopiero po wszystkich i na stałe', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const out = {}; T.god();
    T.put(0, 20, 10); T.step(3);
    out.one = T.nuts(); out.gate1 = T.gateSolid();
    T.put(0, 30, 13); T.step(3);
    out.two = T.nuts(); out.gate2 = T.gateSolid();
    T.put(0, 33, 13); T.step(3);
    out.three = T.nuts(); out.gate3 = T.gateSolid(); out.open = T.gate().open;
    T.put(0, 14, 13); T.step(60);
    out.still = T.gateSolid();
    return out;
  });
  assert.deepEqual(r.one, [true, false, false]);
  assert.equal(r.gate1, true);
  assert.deepEqual(r.two, [true, true, false]);
  assert.equal(r.gate2, true);
  assert.deepEqual(r.three, [true, true, true]);
  assert.equal(r.gate3, false);
  assert.equal(r.open, true);
  assert.equal(r.still, false);
  assert.deepEqual(g.errors, []);
});

test('licznik "orzechy N/3" jest rysowany, gdy gracz jest w pokoju', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const calls = [], orig = window.drawText;
    window.drawText = (ctx, text, ...a) => { calls.push(text); return orig(ctx, text, ...a); };
    const ctx = document.createElement('canvas').getContext('2d');
    T.god(); T.put(0, 14, 13); T.step(2);
    Puzzle.drawHud(Game, ctx); Puzzle.drawHud(ctx, Game);
    T.put(0, 20, 10); T.step(3);
    Puzzle.drawHud(ctx, Game);
    T.put(0, 2, 13); T.step(2);
    const n0 = calls.length; Puzzle.drawHud(ctx, Game);
    window.drawText = orig;
    return { calls, outside: calls.length - n0 };
  });
  assert.ok(r.calls.includes('orzechy 0/3'), JSON.stringify(r.calls));
  assert.ok(r.calls.includes('orzechy 1/3'));
  assert.equal(r.outside, 0, 'poza pokojem bez licznika');
  assert.deepEqual(g.errors, []);
});

test('reset pokoju przywraca orzechy i zamyka bramę (też gdy była otwarta); po zebraniu bramy nie blokuje gracza w przejściu', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const out = {}; T.god();
    T.put(0, 20, 10); T.step(3); T.put(0, 30, 13); T.step(3); T.put(0, 33, 13); T.step(3);
    out.opened = !T.gateSolid();
    T.put(0, 14, 13);
    Puzzle.resetRoom(Game, T.room(), true);
    out.nuts = T.nuts(); out.closed = T.gateSolid(); out.open = T.gate().open;
    T.step(3);
    out.stillClosed = T.gateSolid();
    // standing in the gate cells while resetting: the gate waits for the player to leave
    T.put(0, 20, 10); T.step(3); T.put(0, 30, 13); T.step(3); T.put(0, 33, 13); T.step(3);
    T.put(0, 36, 13);
    Puzzle.resetRoom(Game, T.room(), true);
    out.waitSolid = T.gateSolid();
    T.put(0, 14, 13); T.step(3);
    out.afterLeave = T.gateSolid();
    return out;
  });
  assert.equal(r.opened, true);
  assert.deepEqual(r.nuts, [false, false, false]);
  assert.equal(r.closed, true);
  assert.equal(r.open, false);
  assert.equal(r.stillClosed, true);
  assert.equal(r.waitSolid, false, 'gracz w bramie: brama czeka');
  assert.equal(r.afterLeave, true, 'brama zamyka się po wyjściu gracza');
  assert.deepEqual(g.errors, []);
});

test('rozwiązany pokój: migawka trzyma orzechy i otwartą bramę po restarcie poziomu; nierozwiązany startuje od nowa', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const out = {}; T.god();
    T.put(0, 20, 10); T.step(3); T.put(0, 30, 13); T.step(3);
    Game.start(LEVELS.length - 1, false, Game.puzState);
    out.unsolved = { nuts: T.nuts(), gate: T.gateSolid() };
    T.god();
    T.put(0, 20, 10); T.step(3); T.put(0, 30, 13); T.step(3); T.put(0, 33, 13); T.step(3);
    T.put(0, 37, 13); T.step(5);
    out.solved = T.room().solved; out.snap = Game.puzState.solved.torcik.nuts;
    Game.start(LEVELS.length - 1, false, Game.puzState);
    out.after = { nuts: T.nuts(), gate: T.gateSolid(), open: T.gate().open };
    T.put(0, 14, 13);
    Puzzle.resetRoom(Game, T.room(), true);
    return Object.assign(out, { afterR: { nuts: T.nuts(), gate: T.gateSolid() } });
  });
  assert.deepEqual(r.unsolved.nuts, [false, false, false]);
  assert.equal(r.unsolved.gate, true);
  assert.equal(r.solved, true);
  assert.equal(r.snap, true);
  assert.deepEqual(r.after.nuts, [true, true, true]);
  assert.equal(r.after.gate, false);
  assert.equal(r.after.open, true);
  assert.deepEqual(g.errors, []);
});

test('finał: nie da się wejść na blok bez skrzyni-schodka', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    T.god(); T.put(0, 18, 13);
    T.hold('right');
    for (let f = 0; f < 200; f++) { if (f % 30 === 0) { T.hold('jump'); } if (f % 30 === 12) T.rel('jump'); T.step(1); }
    T.rel('right'); T.rel('jump');
    return { x: T.p().x, y: T.p().y, nuts: T.nuts() };
  });
  assert.ok(r.x < 19 * 16, 'zatrzymany przez blok, x=' + r.x);
  assert.deepEqual(r.nuts, [false, false, false]);
  assert.deepEqual(g.errors, []);
});

test('finał, pełne przejście fizyczne: skrzynia-schodek, orzech 1, skrzynia na płytę, uniki przed kremem, orzechy 2 i 3, brama, nagroda', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    const crates = Game.puz.crates, A = crates[0], B = crates[1], c = Game.puz.cannons[0];
    const until = (fn, max) => { for (let f = 0; f < max && !fn(); f++) T.step(1); return fn(); };
    T.step(3);
    // 1. push crate A to the block (x 17 -> 18)
    T.hold('right'); until(() => A.tx === 18 && A.state === 'rest', 400); T.rel('right'); T.step(5);
    out.a = [A.tx, A.ty];
    // 2. climb: onto the crate, then onto the block, then to nut 1
    T.hold('right');
    const jump = n => { T.hold('jump'); T.step(n); T.rel('jump'); };
    jump(12); until(() => p.onCrate === A, 40); out.onA = p.onCrate === A;
    jump(12); until(() => p.onGround, 60); out.onBlock = [p.x, p.y];
    until(() => T.nuts()[0], 120); out.nut1 = T.nuts()[0];
    // 3. off the block to the right, push crate B onto the plate
    until(() => p.x >= 22 * 16 - 1, 200);
    T.rel('right'); until(() => p.onGround && !p.onCrate, 120); T.step(3);
    out.gate0 = Game.puz.gates[0].closed;
    T.hold('right'); until(() => B.tx === 26 && B.state === 'rest', 400); T.rel('right'); T.step(25);
    out.plate = Game.puz.plates[0].pressed; out.gateOpen = !Game.puz.gates[0].closed;
    // 4. over crate B, then through the lane: jump over every ribbon head that is close
    out.hp0 = p.hp;
    T.hold('right');
    for (let f = 0; f < 1500 && !(T.nuts().every(Boolean)); f++) {
      const rb = c.ribbon; let j = false;
      if (p.onCrate === B || (p.onGround && p.x < 27 * 16 && p.x > 24 * 16)) j = true;
      if (rb && p.onGround && p.x > 26 * 16) { const d = p.cx - rb.head; if (d > -4 && d < 48) j = true; }
      if (p.onGround && p.vx === 0 && p.x > 26 * 16) j = true;
      if (j) T.hold('jump'); else T.rel('jump');
      T.step(1);
    }
    T.rel('jump'); T.rel('right');
    out.nuts = T.nuts(); out.hpLane = p.hp; out.after = [p.x, p.y];
    // 5. onto the cannon (nut gate is open now) and through the gate to the cake
    T.hold('right');
    for (let f = 0; f < 400 && !T.room().solved; f++) { if (p.onGround && p.vx === 0) T.hold('jump'); else T.rel('jump'); T.step(1); }
    T.rel('right'); T.rel('jump');
    out.solved = T.room().solved;
    out.nuts = T.nuts(); out.gateSolid = T.gateSolid(); out.at = T.cell(); out.hp = p.hp;
    return out;
  });
  assert.deepEqual(r.a, [18, 13]);
  assert.equal(r.nut1, true, JSON.stringify(r));
  assert.equal(r.gate0, true);
  assert.equal(r.plate, true);
  assert.equal(r.gateOpen, true);
  assert.deepEqual(r.nuts, [true, true, true], JSON.stringify(r));
  assert.equal(r.gateSolid, false);
  assert.equal(r.solved, true, JSON.stringify(r));
  assert.deepEqual(g.errors, []);
});

test('finał: nagroda w pokoju celu (prezent + tort), pokój rozwiązany po dotknięciu celu za bramą', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const out = {}; T.god();
    T.put(0, 20, 10); T.step(3); T.put(0, 30, 13); T.step(3); T.put(0, 33, 13); T.step(3);
    T.put(0, 36, 13); T.hold('right'); T.step(40); T.rel('right');
    out.solved = T.room().solved; out.gifts = Game.gifts;
    const cake = Game.level.things.find(t => t.type === 'cake'), gift = Game.level.things.find(t => t.type === 'gift');
    out.taken = [!!gift.taken, !!cake.taken];
    out.insideGoal = Game.level.things.filter(t => t.type === 'cake' || t.type === 'gift').every(t => t.x / TS >= 37 && t.x / TS < 39);
    return out;
  });
  assert.equal(r.solved, true);
  assert.deepEqual(r.taken, [true, true]);
  assert.equal(r.insideGoal, true);
  await g.shot('puzzle-torcik-room');
  assert.deepEqual(g.errors, []);
});
