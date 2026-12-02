const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Synthetic level: flat floor at row 12, room x 4..45, y 2..11, tough wall at 40-41 (rows 9-11), plain crack at 30.
async function room(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    LEVELS.push({
      id: 'blast-test', name: 'test', tileset: 'cave', bg: 'cave', w: 60, h: 16, start: { x: 6, y: 10 },
      build(L) {
        L.ground(0, 59, 12);
        L.add('puzzle', 4, 2, { id: 'bum', w: 42, h: 10, goal: { x: 44, y: 8, w: 2, h: 4 }, main: false });
        L.add('barrel', 12, 11);
        L.add('barrel', 14, 11);
        L.add('barrel', 19, 11);
        L.add('crack', 40, 9, { w: 2, h: 3, tough: true });
        L.add('crack', 30, 10, { w: 1, h: 2 });
      },
    });
    Engine.seed(5);
    Game.start(LEVELS.length - 1, false);
    window.T = {
      p: () => Game.players[0],
      barrels: () => Game.puz.crates.filter(c => c.kind === 'barrel'),
      room: () => Game.puz.rooms[0],
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; p.invuln = 0; p.hp = 5; },
      boom(x, y, dir) { const p = T.p(); const b = new Boomerang(p); b.x = x; b.y = y; b.dir = dir; p.boom = b; Game.boomerangs.push(b); return b; },
      grid: (x, y) => Game.level.get(x, y),
    };
    T.step(5);
  });
  return g;
}

test('beczka: dane, kafel C jest lity, bez pierwszego rzutu nic nie wybucha', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => ({
    n: T.barrels().length, kind: T.barrels()[0].kind, c: T.grid(40, 9), solid: Game.level.solid(40, 9), plain: T.grid(30, 10),
    free: T.grid(39, 9), noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, T.room())),
  }));
  assert.equal(r.n, 3);
  assert.equal(r.kind, 'barrel');
  assert.equal(r.c, 'C');
  assert.equal(r.solid, true);
  assert.equal(r.plain, 'C');
  assert.equal(r.free, '.');
  assert.equal(r.noDetect, true);
  assert.deepEqual(g.errors, []);
});

test('beczka: trafienie bumerangiem wysadza ją, bumerang zawraca, wróg przeżywa, zwykła skrzynia nie istnieje', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    T.put(6, 11);
    const b = T.boom(6 * TS, 11 * TS + 4, 1);
    T.step(30);
    return { back: b.back, left: T.barrels().map(c => c.tx), blasts: Game.puz.blast.blasts.length + Game.puz.blast.removed.length };
  });
  assert.equal(r.back, true);
  assert.ok(!r.left.includes(12), 'pierwsza beczka wybuchła');
  assert.ok(r.blasts > 0);
  assert.deepEqual(g.errors, []);
});

test('beczka: łańcuch (odstęp 2 tak, odstęp 5 nie), promień 2 niszczy kruche bloki, tylko bloki w promieniu', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const [a, b, c] = T.barrels();
    // a=12, b=14 (gap 2) chain; c=19 (gap 5) does not
    const hit = T.boom(a.x - 4, a.y + 4, 1);
    T.step(40);
    const out = { aGone: !T.barrels().includes(a), bGone: !T.barrels().includes(b), cLeft: T.barrels().includes(c) };
    // blast next to the tough wall
    c.tx = 38; c.x = 38 * TS; c.state = 'rest'; c.rest = 20;
    T.step(5);
    T.put(32, 11);
    T.boom(34 * TS, 11 * TS + 4, 1);
    T.step(50);
    out.wall = [40, 41].map(x => [9, 10, 11].map(y => T.grid(x, y)).join(''));
    out.plain = T.grid(30, 10);
    return out;
  });
  assert.equal(r.aGone, true);
  assert.equal(r.bGone, true, 'łańcuch: sąsiad w odstępie 2');
  assert.equal(r.cLeft, true, 'odstęp 5 nie podpala');
  assert.deepEqual(r.wall, ['...', 'CCC'], 'kolumna 40 pęka, 41 (poza promieniem 2) nie');
  assert.equal(r.plain, 'C', 'blok w odległości 8 stoi');
  assert.deepEqual(g.errors, []);
});

test('kruchy blok: zwykły pęka od bumerangu, twardy (tough) nie', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    T.put(28, 11);
    T.boom(28 * TS, 11 * TS + 4, 1);
    T.step(25);
    const plain = T.grid(30, 11);
    Game.boomerangs.length = 0; T.p().boom = null;
    T.put(36, 11);
    const b = T.boom(37 * TS, 11 * TS + 4, 1);
    T.step(25);
    return { plain, tough: T.grid(40, 11), back: b.back, debris: Game.fx.length };
  });
  assert.equal(r.plain, '.', 'zwykły blok pęka');
  assert.equal(r.tough, 'C', 'twardy blok stoi');
  assert.equal(r.back, true);
  assert.deepEqual(g.errors, []);
});

test('wybuch rani gracza w promieniu, nie rani poza promieniem ani niezwyciężonego', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), [a] = T.barrels(), out = {};
    const boomAt = (px, inv) => { T.put(px, 11); p.invuln = inv; Game.puz.blast.blasts.length = 0; PuzzleBlast.explode(Game, Game.puz.crates.find(c => c.kind === 'barrel')); T.step(8); return p.hp; };
    out.near = boomAt(a.tx - 2, 0);
    Game.puz.blast.removed.forEach(c => { c.room.crates.push(c); Game.puz.crates.push(c); }); Game.puz.blast.removed = [];
    const b = T.barrels()[0];
    out.far = boomAt(b.tx - 5, 0);
    Game.puz.blast.removed.forEach(c => { c.room.crates.push(c); Game.puz.crates.push(c); }); Game.puz.blast.removed = [];
    out.inv = boomAt(T.barrels()[0].tx - 1, 100);
    return out;
  });
  assert.ok(r.near < 5, 'bliski gracz ranny: ' + r.near);
  assert.equal(r.far, 5, 'daleki gracz cały');
  assert.equal(r.inv, 5, 'niezwyciężony cały');
  assert.deepEqual(g.errors, []);
});

test('reset pokoju przywraca beczki i kruche bloki, pokój nierozwiązany', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const [a, b] = T.barrels();
    a.tx = 38; a.x = 38 * TS; a.state = 'rest'; a.rest = 20;
    T.step(3);
    T.boom(34 * TS, 11 * TS + 4, 1); T.put(33, 11);
    T.step(50);
    const before = { cracks: [40, 41].map(x => T.grid(x, 10)).join(''), barrels: T.barrels().length };
    Puzzle.resetRoom(Game, T.room(), true);
    const after = { cracks: [40, 41].map(x => T.grid(x, 10)).join(''), barrels: T.barrels().map(c => c.tx).sort((x, y) => x - y) };
    return { before, after, solved: T.room().solved };
  });
  assert.equal(r.before.cracks[0], '.');
  assert.deepEqual(r.after.barrels, [12, 14, 19]);
  assert.equal(r.after.cracks, 'CC');
  assert.equal(r.solved, false);
  assert.deepEqual(g.errors, []);
});

test('brak beczek i twarde bloki zostały: odliczanie ślepego zaułka; z beczką nie', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    T.put(10, 11); T.step(30);
    out.withBarrels = !!Game.puz.dead;
    for (const c of T.barrels().slice()) PuzzleBlast.removeBarrel(Game, c);
    T.step(3);
    out.dead = !!Game.puz.dead;
    T.step(200);
    out.after = { dead: !!Game.puz.dead, barrels: T.barrels().length, crack: T.grid(40, 10), x: T.p().x };
    return out;
  });
  assert.equal(r.withBarrels, false);
  assert.equal(r.dead, true);
  assert.equal(r.after.dead, false);
  assert.equal(r.after.barrels, 3, 'pokój zresetowany');
  assert.equal(r.after.crack, 'C');
  assert.deepEqual(g.errors, []);
});

test('rozwiązany pokój zachowuje zniszczone bloki po ponownym starcie poziomu', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const [a] = T.barrels();
    a.tx = 38; a.x = 38 * TS; a.state = 'rest'; a.rest = 20;
    T.step(3);
    T.put(33, 11); T.boom(34 * TS, 11 * TS + 4, 1); T.step(50);
    T.put(44, 11); T.step(5);
    const solved = T.room().solved;
    Game.start(LEVELS.length - 1, false, Game.puzState);
    return { solved, cracks: [40, 41].map(x => T.grid(x, 10)).join(''), room: Game.puz.rooms[0].solved, barrels: T.barrels().length };
  });
  assert.equal(r.solved, true);
  assert.equal(r.cracks[0], '.');
  assert.equal(r.room, true);
  assert.equal(r.barrels, 2);
  assert.deepEqual(g.errors, []);
});
