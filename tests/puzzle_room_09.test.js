const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Level 9 (cave-2): room "slizg" (x 229..247, ice 231..244, plate 243, gate 245, crates 233 and 236)
// and the main-route room "tratwa" (x 84..104, water 90..96, crates 88 and 86, gift 100).
async function start(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'cave-2'), false);
    Game.enemies.length = 0;
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW', throw: 'KeyC' };
    window.T = {
      p: () => Game.players[0],
      room: id => Game.puz.rooms.find(r => r.id === id),
      crates: id => Game.puz.crates.filter(c => c.room === T.room(id)),
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.invuln = 1e9; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      walk(dir, until, max) { T.hold(dir); for (let f = 0; f < (max || 300) && !until(); f++) T.step(1); T.rel(dir); T.step(2); },
      // brute force: every standing cell in [x0, x1] (a row 0..31), 2 directions x 3 jump styles x 2 hold lengths, 100 frames; bypass = solved or past x >= bound
      brute(id, x0, x1, bound, skip) {
        const L = Game.level, room = T.room(id), p = Game.players[0], out = { runs: 0, bypass: [] };
        const stand = (x, y) => (L.solid(x, y + 1) || L.oneWay(x, y + 1)) && !L.solid(x, y) && !L.solid(x, y - 1) && !L.water(x, y);
        for (let x = x0; x <= x1; x++) for (let y = 2; y < L.h - 2; y++) {
          if (!stand(x, y) || (skip && skip(x, y))) continue;
          for (const dir of [-1, 1]) for (const mode of [0, 1, 2]) for (const relDir of [0, 1]) {
            T.put(x, y); T.step(2);
            const dk = dir > 0 ? 'right' : 'left';
            T.hold(dk);
            for (let f = 0; f < 100; f++) {
              if (mode === 2) { if (p.onGround && f % 20 === 0) T.hold('jump'); if (f % 20 === 8) T.rel('jump'); }
              else if (f === 2) T.hold('jump');
              else if (f === (mode ? 22 : 6)) T.rel('jump');
              if (relDir && f === 16) T.rel(dk);
              T.step(1);
              if (Game.state !== 'play') break;
              if (room.solved || p.cx >= bound * TS) { out.bypass.push([x, y, dir, mode, relDir, f]); break; }
            }
            T.rel(dk); T.rel('jump'); T.step(3);
            Game.state = 'play'; p.dead = false; p.hp = Math.max(p.hp, 3);
            Puzzle.resetRoom(Game, room, false); room.solved = false;
            out.runs++;
            if (out.bypass.length) return out;
          }
        }
        return out;
      },
      tap(k, n) { T.hold(k); T.step(n || 2); T.rel(k); },
    };
    T.step(5);
  });
  return g;
}

test('Ślizg do płyty: dane pokoju (trasa główna, <= 24 szer., checkpoint blisko, bez wrogów, noDetect)', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const room = T.room('slizg'), L = Game.level;
    const cps = L.things.filter(x => x.type === 'checkpoint').map(c => Math.round(c.x / TS)).sort((a, b) => a - b);
    return {
      main: room.main, w: room.w, crates: room.crates.map(c => [c.tx, c.ty]), plates: room.plates.length, gates: room.gates.length,
      ice: L.get(231, 24) + L.get(244, 24), noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, room)),
      nearCp: cps.filter(x => x < room.x).pop(), roomX: room.x, nums: L.things.filter(x => x.type === 'checkpoint').map(c => c.n).sort((a, b) => a - b),
      enemies: L.things.filter(x => ENEMY_DEFS[x.type] && Math.round(x.x / TS) >= room.x && Math.round(x.x / TS) < room.x + room.w).length,
    };
  });
  assert.equal(r.main, true);
  assert.ok(r.w <= 24);
  assert.deepEqual(r.crates, [[233, 23], [236, 23]]);
  assert.equal(r.ice, 'ii');
  assert.equal(r.noDetect, true);
  assert.ok(r.roomX - r.nearCp <= 12, 'checkpoint: ' + (r.roomX - r.nearCp));
  assert.deepEqual(r.nums, r.nums.map((_, i) => i + 1), 'checkpointy kolejno');
  assert.equal(r.enemies, 0);
  assert.deepEqual(g.errors, []);
});

test('Ślizg do płyty: fizycznie: dalsza skrzynia do bramy, bliższa na płytę, brama otwarta, pokój rozwiązany', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const [near, far] = T.crates('slizg'), p = T.p(), room = T.room('slizg'), out = {};
    T.put(232, 23);
    // sama bliższa skrzynia: jedzie do bramy i płyta zostaje wolna
    out.gateClosedAtStart = Game.puz.gates[0].closed;
    // skok przez bliższą skrzynię
    T.hold('right'); T.hold('jump');
    for (let f = 0; f < 80 && !(p.x > 236 * TS - 4 || p.x > 235 * TS); f++) { T.step(1); if (f === 14) T.rel('jump'); }
    T.rel('right'); T.rel('jump'); T.step(10);
    out.afterJump = [Math.floor(p.x / TS), p.onGround];
    // pchnij dalszą skrzynię
    T.walk('right', () => far.tx > 236 && far.state === 'rest' && far.tx === 244, 400);
    T.step(30);
    out.far = [far.tx, far.state];
    out.solvedEarly = room.solved;
    // wróć na lewo (skok przez bliższą) i pchnij bliższą
    T.hold('left'); T.hold('jump');
    for (let f = 0; f < 80 && p.x > 232 * TS - 8; f++) { T.step(1); if (f === 14) T.rel('jump'); }
    T.rel('left'); T.rel('jump'); T.step(15);
    out.back = Math.floor(p.x / TS);
    T.put(232, 23); T.step(3);
    T.walk('right', () => near.tx >= 243 && near.state === 'rest', 400);
    T.step(30);
    out.near = [near.tx, near.state];
    out.gateOpen = !Game.puz.gates[0].closed;
    // over the two crates (1 tile each), through the open gate
    T.hold('right');
    for (let f = 0; f < 300 && !room.solved; f++) { if (p.onGround && f % 10 === 0) T.hold('jump'); if (f % 10 === 5) T.rel('jump'); T.step(1); }
    T.rel('right'); T.rel('jump');
    out.solved = room.solved;
    return out;
  });
  assert.equal(r.gateClosedAtStart, true);
  assert.deepEqual(r.far, [244, 'rest'], 'dalsza skrzynia ślizga się do bramy');
  assert.equal(r.solvedEarly, false);
  assert.deepEqual(r.near, [243, 'rest'], 'bliższa zatrzymuje się na płycie');
  assert.equal(r.gateOpen, true);
  assert.equal(r.solved, true);
  await g.shot('puzzle-room-09');
  assert.deepEqual(g.errors, []);
});

test('Ślizg do płyty: jedna skrzynia nie wystarcza (ślizgnie się za płytę), R wraca do początku', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const [near, far] = T.crates('slizg'), room = T.room('slizg');
    // pchnięcie dalszej: do bramy; potem bliższej: na płytę (dwie skrzynie). Samo bliższe pchnięcie ląduje przy bramie.
    far.tx = 244; far.x = 244 * TS; far.ty = 23; far.y = 23 * TS;
    far.tx = far.sx; far.x = far.sx * TS;
    T.put(232, 23);
    T.walk('right', () => near.tx >= 234 && near.state === 'rest', 100);
    T.step(120);
    const one = [near.tx, Game.puz.gates[0].closed];
    T.put(232, 23); T.hold('KeyR'); T.step(50); T.rel('KeyR'); T.step(5);
    return { one, reset: [near.tx, far.tx], resets: Game.puzState.resets.slizg };
  });
  assert.equal(r.one[1], true, 'brama zamknięta, gdy skrzynia jest za płytą albo przed nią');
  assert.deepEqual(r.reset, [233, 236]);
  assert.equal(r.resets, 1);
  assert.deepEqual(g.errors, []);
});

test('Tratwa: dane pokoju (trasa główna, 7 kafli wody, prezent w goal, checkpoint blisko, bez wrogów)', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const room = T.room('tratwa'), L = Game.level;
    const gift = L.things.find(x => x.type === 'gift' && Math.round(x.x / TS) >= room.goal.x && Math.round(x.x / TS) < room.goal.x + room.goal.w);
    const cps = L.things.filter(x => x.type === 'checkpoint').map(c => Math.round(c.x / TS)).sort((a, b) => a - b);
    let water = 0;
    for (let x = room.x; x < room.x + room.w; x++) if (L.water(x, 28)) water++;
    return {
      main: room.main, w: room.w, crates: room.crates.map(c => [c.tx, c.ty]), water, gift: !!gift,
      noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, room)),
      nearCp: cps.filter(x => x < room.x).pop(), roomX: room.x,
      enemies: L.things.filter(x => ENEMY_DEFS[x.type] && Math.round(x.x / TS) >= room.x && Math.round(x.x / TS) < room.x + room.w).length,
    };
  });
  assert.equal(r.main, true);
  assert.ok(r.w <= 24);
  assert.equal(r.water, 7);
  assert.ok(r.gift);
  assert.equal(r.noDetect, true);
  assert.ok(r.roomX - r.nearCp <= 12, 'checkpoint: ' + (r.roomX - r.nearCp));
  assert.equal(r.enemies, 0);
  assert.deepEqual(g.errors, []);
});

test('Tratwa: fizycznie: bez skrzyń nie da się przejść, dwie skrzynie w wodzie i banany dają przeprawę do prezentu', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const [c1, c2] = T.crates('tratwa'), p = T.p(), room = T.room('tratwa'), out = {};
    // 1. sam skok z brzegu nie wystarcza
    T.put(89, 27); T.hold('right'); T.hold('jump');
    for (let f = 0; f < 70; f++) { T.step(1); if (f === 20) T.rel('jump'); }
    T.rel('right'); T.rel('jump'); T.step(5);
    out.jumpAlone = p.x > 97 * TS;
    // 2. pierwsza skrzynia do wody (88 -> 90), pływa
    T.put(87, 27); p.invuln = 1e9;
    T.walk('right', () => c1.tx === 90 && c1.state === 'rest', 300);
    T.step(20);
    out.c1 = [c1.tx, c1.ty, c1.state];
    // 3. banany: skrzynia płynie w prawo
    for (let i = 0; i < 6 && c1.tx < 94; i++) { T.tap('throw', 2); T.step(60); }
    out.c1b = [c1.tx, c1.ty, c1.state];
    // 4. druga skrzynia
    T.put(85, 27);
    T.walk('right', () => c2.tx === 90 && c2.state === 'rest', 300);
    T.step(20);
    out.c2 = [c2.tx, c2.ty];
    // 5. przejście: z brzegu na c2, na c1, na prawy brzeg
    T.put(89, 27);
    T.hold('right');
    for (let f = 0; f < 400 && !room.solved; f++) {
      const onC = p.onCrate;
      if (p.onGround && f % 12 === 0) T.hold('jump');
      if (f % 12 === 6) T.rel('jump');
      T.step(1);
    }
    T.rel('right'); T.rel('jump');
    out.solved = room.solved;
    out.px = Math.floor(p.x / TS);
    return out;
  });
  assert.equal(r.jumpAlone, false, 'skok bez skrzyń nie przeskakuje 7 kafli');
  assert.deepEqual(r.c1, [90, 27, 'rest'], 'skrzynia pływa w komórce nad wodą');
  assert.deepEqual(r.c1b, [94, 27, 'rest'], 'banany przesunęły skrzynię na 94');
  assert.deepEqual(r.c2, [90, 27]);
  assert.equal(r.solved, true, 'prezent osiągnięty: ' + r.px);
  await g.shot('puzzle-room-09b');
  assert.deepEqual(g.errors, []);
});

test('Ślizg i Tratwa: nie do ominięcia: brute-force skoków z każdego miejsca przed pokojem nie daje przejścia bez rozwiązania', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    // tratwa: all standing cells from the cellar entrance region and the shards above (x 60..104; the far bank itself is the goal, skipped), bound = mplat 106
    out.tratwa = T.brute('tratwa', 60, 104, 106, (x, y) => x >= 97 && y >= 22);
    // slizg: the cells before the chamber and inside it, bound = past the gate (goal x 246..247)
    out.slizg = T.brute('slizg', 215, 244, 246);
    return out;
  });
  assert.deepEqual(r.tratwa.bypass, [], 'tratwa: ' + r.tratwa.runs + ' prób');
  assert.deepEqual(r.slizg.bypass, [], 'slizg: ' + r.slizg.runs + ' prób');
  assert.ok(r.tratwa.runs > 100 && r.slizg.runs > 50, r.tratwa.runs + ' / ' + r.slizg.runs);
  assert.deepEqual(g.errors, []);
});

test('Tratwa: główna trasa prowadzi przez pokój: mur 105 sięga nieba, wyjście tylko z prawego brzegu', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const L = Game.level, room = T.room('tratwa');
    const closed = []; for (let y = 0; y <= 24; y++) if (!L.solid(105, y)) closed.push(y);
    const open = []; for (let y = 25; y <= 27; y++) if (!L.solid(105, y)) open.push(y);
    return { main: room.main, closed, open, ceiling: [90, 97, 104].map(x => L.solid(x, 21)) };
  });
  assert.equal(r.main, true);
  assert.deepEqual(r.closed, []);
  assert.deepEqual(r.open, [25, 26, 27]);
  assert.deepEqual(r.ceiling, [true, true, true]);
  assert.deepEqual(g.errors, []);
});
