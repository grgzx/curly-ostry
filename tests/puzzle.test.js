const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Poziom syntetyczny: pokój „schodek” (x 4..25, mur wysokości window.WALL) i pokój „zrzut na płytę” (x 28..50).
async function room(t, opts = {}) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(({ wall, two, spikes }) => {
    window.WALL = wall;
    LEVELS.push({
      id: 'puzzle-test', name: 'test', tileset: 'city', bg: 'city', w: 60, h: 16, start: { x: 7, y: 10 },
      build(L) {
        L.ground(0, 59, 12);
        for (let y = 12 - window.WALL; y <= 11; y++) { L.set(14, y, '#'); L.set(15, y, '#'); }
        L.add('puzzle', 4, 2, { id: 'schodek', w: 22, h: 10, goal: { x: 20, y: 8, w: 5, h: 4 }, main: true });
        L.add('crate', 8, 11);
        // zrzut na płytę
        L.plat(30, 8, 4, '#');
        L.add('crate', 31, 7);
        L.add('plate', 34, 11, { color: 'a' });
        L.add('gate', 40, 9, { h: 3, color: 'a' });
        L.add('puzzle', 28, 2, { id: 'zrzut', w: 22, h: 10, goal: { x: 42, y: 8, w: 5, h: 4 } });
        if (spikes) L.spikes(34, 34, 11);
      },
    });
    Engine.seed(5);
    Game.start(LEVELS.length - 1, two);
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW' };
    window.T = {
      p: i => Game.players[i || 0],
      crates: () => Game.puz.crates,
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(i, tx, ty) { const p = Game.players[i]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      room: id => Game.puz.rooms.find(r => r.id === id),
    };
    T.step(5);
  }, { wall: opts.wall || 3, two: !!opts.two, spikes: !!opts.spikes });
  return g;
}

test('skrzynia: pchnięcie o kafel trwa ok. 20 klatek i kończy się na siatce', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    T.put(0, 7, 11); T.hold('right');
    const c = T.crates()[0];
    let first = -1, last = -1, n = 0;
    for (let f = 0; f < 120; f++) {
      T.step(1);
      if (c.state === 'push') { if (first < 0) first = f; last = f; n++; }
      if (c.state === 'rest' && first >= 0) break;
    }
    T.rel('right');
    return { first, n, tx: c.tx, x: c.x, state: c.state, px: T.p().x };
  });
  assert.ok(r.first >= 4 && r.first <= 12, 'start po ok. 6 klatkach zderzenia: ' + r.first);
  assert.equal(r.n, 20);
  assert.equal(r.tx, 9);
  assert.equal(r.x, 9 * 16);
  assert.ok(r.px + 10 <= 9 * 16 + 0.01, 'gracz nie wchodzi w skrzynię');
  assert.deepEqual(g.errors, []);
});

test('skrzynia: brak pchania, gdy za nią jest ściana albo druga skrzynia, i nie da się jej ciągnąć', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const c = T.crates()[0];
    c.tx = 13; c.x = 13 * 16;
    T.put(0, 12, 11); T.hold('right'); T.step(40); T.rel('right');
    const wall = { tx: c.tx, state: c.state };
    // ciągnięcie: gracz po prawej puszcza skrzynię, idąc w prawo
    c.tx = 9; c.x = 9 * 16;
    T.put(0, 10, 11); T.step(2); T.hold('right'); T.step(30); T.rel('right');
    return { wall, pulled: c.tx };
  });
  assert.equal(r.wall.tx, 13);
  assert.equal(r.wall.state, 'rest');
  assert.equal(r.pulled, 9);
  assert.deepEqual(g.errors, []);
});

test('skrzynia: wchodzimy na nią z rozbiegu, skaczemy z niej na mur i dochodzimy do celu (pokój rozwiązany)', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const c = T.crates()[0], p = T.p();
    c.tx = 13; c.x = 13 * 16;
    T.put(0, 9, 11);
    T.hold('right');
    let onTop = false;
    let jf = -1;
    for (let f = 0; f < 80; f++) {
      if (jf < 0 && p.x + p.w > c.x - 24) { jf = f; T.hold('jump'); }
      if (jf >= 0 && f === jf + 12) T.rel('jump');
      T.step(1);
      if (p.onGround && Math.abs(p.y + p.h - c.y) < 0.5 && p.x + p.w > c.x) { onTop = true; break; }
    }
    const out = { onTop, x: p.x };
    T.rel('right'); T.step(10);
    out.stillOn = p.onGround && Math.abs(p.y + p.h - c.y) < 0.5;
    T.hold('right'); T.hold('jump'); T.step(1);
    out.vy = p.vy;
    let top = false;
    for (let f = 0; f < 80; f++) { T.step(1); if (f === 20) T.rel('jump'); if (p.onGround && Math.abs(p.y + p.h - 9 * 16) < 0.5) { top = true; break; } }
    out.top = top;
    T.step(120); T.rel('right');
    out.solved = T.room('schodek').solved;
    return out;
  });
  assert.ok(r.onTop, 'wejście na skrzynię (bez przyklejania się)');
  assert.ok(r.stillOn);
  assert.ok(r.vy < -3, 'skok ze skrzyni: ' + r.vy);
  assert.ok(r.top, 'wylądowanie na murze');
  assert.ok(r.solved, 'pokój rozwiązany po wejściu w goal');
  await g.shot('puzzle-room');
  assert.deepEqual(g.errors, []);
});

test('płyta i krata: skrzynia zrzucona z półki otwiera kratę, zepchnięta z płyty ją zamyka', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const c = T.crates()[1], L = Game.level;
    const out = { closed0: L.solid(40, 10), gate0: L.get(40, 9) };
    T.put(0, 30, 7); T.hold('right');
    // gracz pcha skrzynię z 31 do 32, 33, 34: po przekroczeniu krawędzi spada
    for (let f = 0; f < 200 && !(c.tx === 34 && c.ty === 11 && c.state === 'rest'); f++) T.step(1);
    T.rel('right');
    out.crate = [c.tx, c.ty];
    T.step(5);
    out.plate = Game.puz.plates[0].pressed;
    out.open = !L.solid(40, 10) && L.get(40, 9) === '.';
    // zepchnięcie z płyty: skrzynia na ziemi, gracz po lewej pcha w prawo
    T.put(0, 33, 11); T.hold('right');
    for (let f = 0; f < 80 && c.tx < 35; f++) T.step(1);
    T.rel('right'); T.put(0, 20, 11); T.step(30);
    out.after = [c.tx, c.ty, Game.puz.plates[0].pressed, L.solid(40, 10)];
    return out;
  });
  assert.equal(r.closed0, true);
  assert.equal(r.gate0, 'D');
  assert.deepEqual(r.crate, [34, 11]);
  assert.equal(r.plate, true);
  assert.equal(r.open, true);
  assert.deepEqual(r.after, [35, 11, false, true]);
  assert.deepEqual(g.errors, []);
});

test('krata nie zamyka się, gdy ktoś stoi w jej komórce; płyta reaguje też na małpę', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const L = Game.level;
    T.put(0, 34, 11); T.step(3);
    const open = !L.solid(40, 10);
    T.put(1 - 1, 40, 11);
    const p = T.p();
    p.x = 40 * 16 + 3; p.y = 12 * 16 - p.h;
    T.step(1);
    const inGate = L.solid(40, 10);
    return { open, inGate };
  });
  assert.equal(r.open, true, 'małpa na płycie otwiera kratę');
  assert.equal(r.inGate, false, 'krata stoi otwarta, dopóki ktoś w niej stoi');
  assert.deepEqual(g.errors, []);
});

test('skrzynia wpadnięta w kolce wraca na miejsce startowe z dymem', async t => {
  const g = await room(t, { spikes: true });
  const r = await g.page.evaluate(() => {
    const c = T.crates()[1];
    T.put(0, 30, 7); T.hold('right');
    let smoke = 0, left = false;
    for (let f = 0; f < 200; f++) { T.step(1); smoke = Math.max(smoke, Game.puz.smokes.length); if (c.tx === 34) left = true; if (left && c.tx === 31 && smoke) break; }
    T.rel('right');
    return { c: [c.tx, c.ty], smoke, spawn: [c.sx, c.sy], left };
  });
  assert.ok(r.left, 'skrzynia spadła z półki');
  assert.deepEqual(r.spawn, [31, 7]);
  assert.deepEqual(r.c, [31, 7]);
  assert.ok(r.smoke > 0);
  assert.deepEqual(g.errors, []);
});

test('R: przytrzymanie ok. 40 klatek resetuje pokój, puszczenie anuluje', async t => {
  const g = await room(t);
  const r = await g.page.evaluate(() => {
    const c = T.crates()[0];
    c.tx = 11; c.x = 11 * 16;
    T.put(0, 7, 11);
    T.hold('KeyR'); T.step(30); T.rel('KeyR'); T.step(2);
    const cancelled = c.tx;
    T.hold('KeyR'); T.step(20);
    const mid = Game.puz.holdT;
    T.step(25); T.rel('KeyR');
    return { cancelled, mid, after: [c.tx, c.ty], resets: Game.puzState.resets.schodek };
  });
  assert.equal(r.cancelled, 11);
  assert.ok(r.mid >= 18 && r.mid <= 22);
  assert.deepEqual(r.after, [8, 11]);
  assert.equal(r.resets, 1);
  assert.deepEqual(g.errors, []);
});

test('ślepy zaułek: skrzynia w kącie → po ok. 15 + 180 klatkach gracz na checkpoincie, pokój od nowa, hp bez zmian', async t => {
  const g = await room(t, { wall: 4 });
  const r = await g.page.evaluate(() => {
    const c = T.crates()[0], p = T.p();
    Game.checkpointX = 3 * 16; Game.checkpointY = 11 * 16 - 8;
    // skrzynia zepchnięta w lewy róg pokoju (x 4), gracz przy niej po prawej
    c.tx = 4; c.x = 4 * 16;
    T.put(0, 6, 11); c.rest = 0; T.step(10);
    const out = { early: !!Game.puz.dead };
    let started = -1;
    for (let f = 0; f < 120 && started < 0; f++) { T.step(1); if (Game.puz.dead) started = f; }
    out.started = started;
    T.step(100);
    out.mid = Game.puz.dead && Game.puz.dead.t;
    T.step(85);
    out.after = { dead: !!Game.puz.dead, x: p.x, y: p.y, crate: [c.tx, c.ty], hp: p.hp, max: Game.maxHp, resets: Game.puzState.resets.schodek };
    return out;
  });
  assert.equal(r.early, false, 'nie odpala w ciągu klatki ruchu');
  assert.ok(r.started >= 0, 'wykryto ślepy zaułek');
  assert.ok(r.mid > 90 && r.mid < 120, 'licznik odlicza: ' + r.mid);
  assert.equal(r.after.dead, false);
  assert.equal(r.after.x, 3 * 16);
  assert.deepEqual(r.after.crate, [8, 11]);
  assert.equal(r.after.hp, r.after.max);
  assert.equal(r.after.resets, 1);
  assert.deepEqual(g.errors, []);
});

test('ślepy zaułek: baner na ekranie; stan rozwiązywalny nie odpala; pauza zatrzymuje licznik', async t => {
  const g = await room(t, { wall: 4 });
  const ok = await g.page.evaluate(() => {
    T.put(0, 6, 11); T.step(60);
    return !Game.puz.dead;
  });
  assert.equal(ok, true, 'skrzynia na starcie: da się rozwiązać');
  const r = await g.page.evaluate(() => {
    const c = T.crates()[0];
    c.tx = 4; c.x = 4 * 16; T.put(0, 6, 11); T.step(40);
    const t0 = Game.puz.dead.t;
    Game.paused = true; T.step(60);
    const t1 = Game.puz.dead.t;
    Game.paused = false;
    return { t0, t1 };
  });
  assert.equal(r.t1, r.t0, 'pauza zatrzymuje odliczanie');
  await g.shot('puzzle-deadend');
  assert.deepEqual(g.errors, []);
});

test('ślepy zaułek: wyjście z pokoju i rozwiązanie anulują odliczanie', async t => {
  const g = await room(t, { wall: 4 });
  const r = await g.page.evaluate(() => {
    const c = T.crates()[0];
    c.tx = 4; c.x = 4 * 16; T.put(0, 6, 11); T.step(40);
    const had = !!Game.puz.dead;
    T.put(0, 27, 11); T.step(2);
    return { had, after: !!Game.puz.dead, solved: T.room('schodek').solved };
  });
  assert.equal(r.had, true);
  assert.equal(r.after, false);
  assert.equal(r.solved, false);
  assert.deepEqual(g.errors, []);
});

test('rozwiązany pokój zostaje rozwiązany po respawnie i retry, R i detektor nie działają', async t => {
  const g = await room(t, { wall: 4 });
  const r = await g.page.evaluate(() => {
    const c = T.crates()[0];
    c.tx = 4; c.x = 4 * 16;
    T.put(0, 21, 11); T.step(3);
    const solved = T.room('schodek').solved;
    T.put(0, 6, 11); T.hold('KeyR'); T.step(60); T.rel('KeyR'); T.step(40);
    const out = { solved, crate: [c.tx, c.ty], dead: !!Game.puz.dead };
    Game.checkpointX = 3 * 16; Game.checkpointY = 100;
    Game.retry();
    out.after = Game.puz.rooms.find(x => x.id === 'schodek').solved;
    out.crate2 = [Game.puz.crates[0].tx, Game.puz.crates[0].ty];
    out.other = Game.puz.rooms.find(x => x.id === 'zrzut').solved;
    return out;
  });
  assert.equal(r.solved, true);
  assert.deepEqual(r.crate, [4, 11]);
  assert.equal(r.dead, false);
  assert.equal(r.after, true);
  assert.deepEqual(r.crate2, [4, 11]);
  assert.equal(r.other, false);
  assert.deepEqual(g.errors, []);
});

test('2P: ślepy zaułek przenosi obu graczy do checkpointu', async t => {
  const g = await room(t, { wall: 4, two: true });
  const r = await g.page.evaluate(() => {
    const c = T.crates()[0];
    Game.checkpointX = 3 * 16; Game.checkpointY = 11 * 16 - 8;
    c.tx = 4; c.x = 4 * 16;
    T.put(0, 6, 11); T.put(1, 7, 11);
    T.step(15 + 5 + 185);
    const [a, b] = Game.players;
    return { a: a.x, b: b.x, crate: [c.tx, c.ty], dead: !!Game.puz.dead };
  });
  assert.equal(r.dead, false);
  assert.ok(r.a >= 3 * 16 - 1 && r.a <= 3 * 16 + 20, 'P1: ' + r.a);
  assert.ok(r.b >= 3 * 16 - 1 && r.b <= 3 * 16 + 30, 'P2: ' + r.b);
  assert.deepEqual(r.crate, [8, 11]);
  assert.deepEqual(g.errors, []);
});
