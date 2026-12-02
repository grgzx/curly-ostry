const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Synthetic key room "Klucze" (keyRoom): rect x 4..29, y 9..13 (footprint 26 x 5), start (8,12) under a 3-wide opening in the ceiling.
// Corridor y 11..13 (ceiling row y 10, ground top y 14). Yellow = 'a', red = 'b'. Locks are 3 tall.
async function room(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    LEVELS.push({
      id: 'key-test', name: 'test', tileset: 'cave', bg: 'cave', w: 40, h: 18, start: { x: 8, y: 12 },
      build(L) {
        L.ground(0, 39, 14);
        L.cliff(3, 30, 10);
        L.wall(3, 11, 13); L.wall(30, 11, 13);
        for (let x = 7; x <= 9; x++) for (let y = 0; y <= 10; y++) L.set(x, y, '.');
        L.add('key', 9, 13, { color: 'a' });
        L.add('key', 15, 13, { color: 'b', after: 'l1' });
        L.add('key', 21, 13, { color: 'a', after: 'l2' });
        L.add('lock', 6, 11, { color: 'a', h: 3, decoy: true });
        L.add('lock', 12, 11, { color: 'a', h: 3, id: 'l1' });
        L.add('lock', 18, 11, { color: 'b', h: 3, id: 'l2', after: 'l1' });
        L.add('lock', 24, 11, { color: 'a', h: 3, id: 'l3', after: 'l2' });
        L.add('puzzle', 4, 9, { id: 'klucze', w: 26, h: 5, goal: { x: 25, y: 11, w: 5, h: 3 }, main: true, keyRoom: true });
      },
    });
    Engine.seed(5);
    Game.start(LEVELS.length - 1, false);
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW' };
    window.T = {
      p: () => Game.players[0],
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      cell: () => { const p = Game.players[0]; return [Math.floor(p.cx / TS), Math.floor((p.y + p.h - 1) / TS)]; },
      room: () => Game.puz.rooms.find(r => r.id === 'klucze'),
      // walk until the cell tx is reached (or stuck against a lock)
      walkTo(tx, max = 300) {
        const p = Game.players[0], d = tx * TS + 3 > p.x ? 'right' : 'left';
        T.hold(d);
        for (let f = 0, x0 = -1; f < max && T.cell()[0] !== tx; f++) { x0 = p.x; T.step(1); if (p.x === x0 && f > 5) break; }
        T.rel(d);
      },
      locks: () => Game.puz.locks.map(l => l.open ? 1 : 0).join(''),
      keys: () => Game.puz.keys.map(k => k.state[0]).join(''),
      solidLocks: () => [6, 12, 18, 24].map(x => Game.level.solid(x, 12) ? 1 : 0).join(''),
    };
    T.step(5);
  });
  return g;
}

test('dane: 3 klucze, 4 kraty (zamknięte i lite), pokój keyRoom bez solvera', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => ({
    keys: Game.puz.keys.length, locks: Game.puz.locks.length, solid: T.solidLocks(), kr: T.room().keyRoom,
    noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, T.room())), dead: !!Game.puz.dead,
  }));
  assert.equal(r.keys, 3); assert.equal(r.locks, 4); assert.equal(r.solid, '1111'); assert.equal(r.kr, true); assert.equal(r.noDetect, true);
  assert.equal(r.dead, false);
  assert.deepEqual(g.errors, []);
});

test('podniesienie klucza: niesiony nad głową, tylko jeden naraz', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    T.walkTo(9); T.step(2);
    out.held = T.p().key && T.p().key.color; out.keys = T.keys();
    // a second key is ignored while one is carried
    T.put(15, 13); T.step(3);
    out.keys2 = T.keys();
    return out;
  });
  assert.equal(r.held, 'a');
  assert.equal(r.keys, 'hff');
  assert.equal(r.keys2, 'hff');
  assert.deepEqual(g.errors, []);
});

test('kłódka otwiera się tylko kluczem tego samego koloru, klucz się zużywa, kratę da się przejść', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    T.walkTo(9); T.walkTo(12); T.step(3);
    out.opened = T.locks(); out.keys = T.keys(); out.held = !!T.p().key; out.solid = T.solidLocks();
    T.walkTo(15); T.step(3);
    out.at = T.cell(); out.red = T.p().key && T.p().key.color;
    T.walkTo(18); T.step(3);
    out.l2 = T.locks();
    T.walkTo(21); T.step(3); out.yellow2 = T.p().key && T.p().key.color;
    T.walkTo(24); T.walkTo(26); T.step(3);
    out.solved = T.room().solved; out.locks = T.locks(); out.keys2 = T.keys();
    return out;
  });
  assert.equal(r.opened, '0100');
  assert.equal(r.keys, 'uff');
  assert.equal(r.held, false);
  assert.equal(r.solid, '1011');
  assert.ok(r.at[0] >= 14);
  assert.equal(r.red, 'b');
  assert.equal(r.l2, '0110');
  assert.equal(r.yellow2, 'a');
  assert.equal(r.solved, true);
  assert.equal(r.locks, '0111');
  assert.equal(r.keys2, 'uuu');
  await g.shot('puzzle-key-room');
  assert.deepEqual(g.errors, []);
});

test('zły kolor nie otwiera: czerwony klucz przy żółtej kłódce nic nie robi', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const P = Game.puz;
    P.keys[1].state = 'held'; P.keys[1].holder = T.p(); T.p().key = P.keys[1];
    T.put(11, 13); T.hold('right'); T.step(40); T.rel('right');
    return { locks: T.locks(), held: !!T.p().key, dead: !!P.dead };
  });
  assert.equal(r.locks, '0000');
  assert.equal(r.held, true);
  assert.deepEqual(g.errors, []);
});

test('ślepy zaułek: pierwszy żółty klucz zużyty na zwodniczą kłódkę uruchamia odliczanie, a potem reset', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    T.walkTo(9); T.walkTo(7); T.step(2);
    out.before = !!Game.puz.dead;
    T.walkTo(5); T.step(5);
    out.decoy = T.locks();
    T.step(5);
    out.dead = !!Game.puz.dead; out.room = Game.puz.dead && Game.puz.dead.room.id;
    for (let f = 0; f < 400 && Game.puz.dead; f++) T.step(1);
    out.after = { dead: !!Game.puz.dead, locks: T.locks(), keys: T.keys(), cell: T.cell(), resets: Game.puzState.resets.klucze };
    return out;
  });
  assert.equal(r.before, false);
  assert.equal(r.decoy, '1000');
  assert.equal(r.dead, true);
  assert.equal(r.room, 'klucze');
  assert.deepEqual(r.after.dead, false);
  assert.equal(r.after.locks, '0000');
  assert.equal(r.after.keys, 'fff');
  assert.equal(r.after.resets, 1);
  assert.deepEqual(g.errors, []);
});

test('abstrakcyjne sprawdzenie: poprawna kolejność nie jest ślepym zaułkiem na żadnym etapie', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const P = Game.puz, rm = T.room(), out = [];
    const K = Puzzle.modules.find(m => m.deadKeys).deadKeys;
    out.push(K(P, rm));
    P.keys[0].state = 'held'; out.push(K(P, rm));
    P.keys[0].state = 'used'; P.locks[1].open = true; out.push(K(P, rm));
    P.keys[1].state = 'held'; out.push(K(P, rm));
    P.keys[1].state = 'used'; P.locks[2].open = true; out.push(K(P, rm));
    // only the first yellow spent on the decoy
    P.keys.forEach(k => { k.state = 'floor'; }); P.locks.forEach(l => { l.open = false; });
    P.keys[0].state = 'used'; P.locks[0].open = true; out.push(K(P, rm));
    // a red key used first on nothing: red cannot open a yellow lock, so spending is impossible; yellow2 spent early on the decoy
    P.keys[0].state = 'floor'; P.locks[0].open = false; out.push(K(P, rm));
    return out;
  });
  assert.deepEqual(r, [false, false, false, false, false, true, false]);
  assert.deepEqual(g.errors, []);
});

test('R: reset zamyka kraty, odnawia klucze i zabiera niesiony klucz', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    T.walkTo(9); T.walkTo(12); T.step(3); T.walkTo(15); T.step(3);
    const out = { before: T.locks() + T.keys(), held: T.p().key && T.p().key.color };
    T.put(13, 13); T.step(2);
    T.hold('KeyR'); T.step(50); T.rel('KeyR'); T.step(5);
    out.after = T.locks() + T.keys(); out.held2 = !!T.p().key; out.solid = T.solidLocks(); out.resets = Game.puzState.resets.klucze;
    out.inLock = Game.level.solid(T.cell()[0], T.cell()[1]);
    return out;
  });
  assert.equal(r.before, '0100uhf');
  assert.equal(r.held, 'b');
  assert.equal(r.after, '0000fff');
  assert.equal(r.held2, false);
  assert.equal(r.solid, '1111');
  assert.equal(r.resets, 1);
  assert.equal(r.inLock, false);
  assert.deepEqual(g.errors, []);
});

test('śmierć gracza z kluczem: klucz wraca na miejsce, pokój od nowa po respawnie', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    T.walkTo(9); T.walkTo(12); T.step(3);
    const out = { before: T.locks() };
    Game.checkpointX = 1 * 16; Game.checkpointY = 14 * 16 - 20;
    T.p().dead = true; Game.respawn(T.p(), false);
    T.step(3);
    out.after = T.locks() + T.keys();
    return out;
  });
  assert.equal(r.before, '0100');
  assert.equal(r.after, '0000fff');
  assert.deepEqual(g.errors, []);
});

test('rozwiązany pokój po retry: kraty pozostają otwarte, klucze nie wracają, R nie działa', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    T.walkTo(9); T.walkTo(12); T.step(3); T.walkTo(15); T.step(2); T.walkTo(18); T.step(2); T.walkTo(21); T.step(2); T.walkTo(24); T.step(2);
    T.walkTo(26); T.step(3);
    out.solved = T.room().solved;
    Game.checkpointX = 3 * 16; Game.checkpointY = 12 * 16;
    Game.retry();
    out.after = { solved: T.room().solved, locks: T.locks(), keys: T.keys(), solid: T.solidLocks(), dead: !!Game.puz.dead };
    T.put(8, 13); T.step(30);
    out.stillSolved = T.room().solved; out.pickedAgain = !!T.p().key;
    T.hold('KeyR'); T.step(60); T.rel('KeyR'); T.step(3);
    out.afterR = T.locks();
    return out;
  });
  assert.equal(r.solved, true);
  assert.equal(r.after.solved, true);
  assert.equal(r.after.locks, '0111');
  assert.equal(r.after.keys, 'uuu');
  assert.equal(r.after.solid, '1000');
  assert.equal(r.after.dead, false);
  assert.equal(r.pickedAgain, false);
  assert.equal(r.afterR, '0111');
  assert.deepEqual(g.errors, []);
});
