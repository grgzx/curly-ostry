const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Level 9 (cave-2): room "slizg" (x 229..249, barrel + plug 232, ice 233..244, three crates, plates 242..244, gates 245..247)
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

test('Ślizg do płyty: dane pokoju (trasa główna, <= 24 szer., beczka i zatyczka, trzy skrzynie, trzy płyty i bramy, checkpoint blisko, bez wrogów)', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const room = T.room('slizg'), L = Game.level;
    const cps = L.things.filter(x => x.type === 'checkpoint').map(c => Math.round(c.x / TS)).sort((a, b) => a - b);
    return {
      main: room.main, w: room.w, crates: room.crates.map(c => [c.kind, c.tx, c.ty]), plates: room.plates.map(p => [p.tx, p.color]), gates: room.gates.map(q => [q.tx, q.color, q.h]),
      plugs: room.blastCracks.map(c => [c.tx, c.ty, c.tough]),
      ice: L.get(233, 24) + L.get(244, 24) + L.get(239, 24), noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, room)),
      nearCp: cps.filter(x => x < room.x).pop(), roomX: room.x, nums: L.things.filter(x => x.type === 'checkpoint').map(c => c.n).sort((a, b) => a - b),
      enemies: L.things.filter(x => ENEMY_DEFS[x.type] && Math.round(x.x / TS) >= room.x && Math.round(x.x / TS) < room.x + room.w).length,
    };
  });
  assert.equal(r.main, true);
  assert.ok(r.w <= 24);
  assert.deepEqual(r.crates, [['barrel', 229, 23], ['crate', 235, 23], ['crate', 237, 23], ['crate', 240, 23]]);
  assert.deepEqual(r.plates, [[244, 'c'], [243, 'b'], [242, 'a']]);
  assert.deepEqual(r.gates, [[245, 'c', 6], [246, 'b', 6], [247, 'a', 6]]);
  assert.deepEqual(r.plugs, [[232, 22, true], [232, 23, true]]);
  assert.equal(r.ice, 'iii');
  assert.equal(r.noDetect, true);
  assert.ok(r.roomX - r.nearCp <= 12, 'checkpoint: ' + (r.roomX - r.nearCp));
  assert.deepEqual(r.nums, r.nums.map((_, i) => i + 1), 'checkpointy kolejno');
  assert.equal(r.enemies, 0);
  assert.deepEqual(g.errors, []);
});

test('Ślizg do płyty: pełne rozwiązanie: beczka i banan, trzy skrzynie w kolejności 240, 237, 235 na płyty 244, 243, 242, pokój rozwiązany', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const [barrel, c35, c37, c40] = T.crates('slizg'), p = T.p(), room = T.room('slizg'), out = {};
    const closed = () => room.gates.map(q => q.closed);
    out.start = closed();
    // 1) barrel to 231 (against the plug), back to 228, banana
    T.put(228, 23);
    T.walk('right', () => barrel.tx === 231 && barrel.state === 'rest', 400);
    T.walk('left', () => Math.floor(p.cx / TS) <= 228, 100);
    T.hold('right'); T.step(2); T.rel('right'); T.step(2);
    p.hp = 3; T.tap('throw', 2); T.step(90);
    out.plug = room.blastCracks.filter(c => !c.broken).length;
    // 2) over the near crates onto the ice behind them, push 240 right: it slides to 244
    T.put(239, 23);
    T.walk('right', () => c40.tx === 244 && c40.state === 'rest', 400);
    T.step(40);
    out.c40 = [c40.tx, c40.state]; out.g1 = closed().slice(0, 1);
    // 3) push 237: slides to 243
    T.put(236, 23);
    T.walk('right', () => c37.tx === 243 && c37.state === 'rest', 400);
    T.step(40);
    out.c37 = [c37.tx, c37.state]; out.g2 = closed().slice(0, 2);
    // 4) push 235: slides to 242
    T.put(234, 23);
    T.walk('right', () => c35.tx === 242 && c35.state === 'rest', 400);
    T.step(40);
    out.c35 = [c35.tx, c35.state]; out.g3 = closed();
    // 5) over the three crates, through the open gates
    T.hold('right');
    for (let f = 0; f < 500 && !room.solved; f++) { if (p.onGround && f % 10 === 0) T.hold('jump'); if (f % 10 === 5) T.rel('jump'); T.step(1); }
    T.rel('right'); T.rel('jump');
    out.solved = room.solved;
    return out;
  });
  assert.deepEqual(r.start, [true, true, true]);
  assert.equal(r.plug, 0, 'zatyczka pęka od beczki');
  assert.deepEqual(r.c40, [244, 'rest']); assert.deepEqual(r.g1, [false]);
  assert.deepEqual(r.c37, [243, 'rest']); assert.deepEqual(r.g2, [false, false]);
  assert.deepEqual(r.c35, [242, 'rest']); assert.deepEqual(r.g3, [false, false, false]);
  assert.equal(r.solved, true);
  await g.shot('puzzle-room-09');
  assert.deepEqual(g.errors, []);
});

test('Ślizg do płyty: zła kolejność zacina skrzynie, a R wraca do początku (beczka, zatyczka, skrzynie)', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const room = T.room('slizg'), [barrel, c35, c37, c40] = T.crates('slizg');
    // remove the plug (as if blown up), push the middle crate first: it jams against 240
    for (const cr of room.blastCracks) { cr.broken = true; Game.level.set(cr.tx, cr.ty, '.'); }
    T.put(236, 23);
    T.walk('right', () => c37.tx >= 239 && c37.state === 'rest', 300);
    T.step(40);
    const jam = [c37.tx, c40.tx, room.gates.map(q => q.closed)];
    T.put(238, 23); T.hold('KeyR'); T.step(60); T.rel('KeyR'); T.step(5);
    return { jam, reset: T.crates('slizg').map(c => c.tx), plugs: room.blastCracks.filter(c => !c.broken).length, resets: Game.puzState.resets.slizg };
  });
  assert.deepEqual(r.jam, [239, 240, [true, true, true]]);
  assert.deepEqual(r.reset, [229, 235, 237, 240]);
  assert.equal(r.plugs, 2);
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
      main: room.main, w: room.w, crates: room.crates.map(c => [c.kind, c.tx, c.ty]), water, gift: !!gift, plug: room.blastCracks.map(c => [c.tx, c.ty, c.tough]),
      noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, room)),
      nearCp: cps.filter(x => x < room.x).pop(), roomX: room.x,
      enemies: L.things.filter(x => ENEMY_DEFS[x.type] && Math.round(x.x / TS) >= room.x && Math.round(x.x / TS) < room.x + room.w).length,
    };
  });
  assert.equal(r.main, true);
  assert.ok(r.w <= 24);
  assert.equal(r.water, 7);
  assert.deepEqual(r.crates, [['crate', 88, 27], ['crate', 86, 27], ['barrel', 99, 27]]);
  assert.deepEqual(r.plug, [[103, 25, true], [103, 26, true], [103, 27, true]]);
  assert.ok(r.gift);
  assert.equal(r.noDetect, true);
  assert.ok(r.roomX - r.nearCp <= 12, 'checkpoint: ' + (r.roomX - r.nearCp));
  assert.equal(r.enemies, 0);
  assert.deepEqual(g.errors, []);
});

test('Tratwa: fizycznie: bez skrzyń nie da się przejść, dwie skrzynie w wodzie i banany dają przeprawę do prezentu', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const [c1, c2, barrel] = T.crates('tratwa'), p = T.p(), room = T.room('tratwa'), out = {};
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
    out.solvedEarly = room.solved;
    // 6) far bank: barrel 99 -> 102 against the plug, back to 99, banana, through the gap to the gift
    out.px = Math.floor(p.x / TS);
    T.put(98, 27);
    T.walk('right', () => barrel.tx === 102 && barrel.state === 'rest', 300);
    T.walk('left', () => Math.floor(p.cx / TS) <= 99, 100);
    T.hold('right'); T.step(2); T.rel('right'); T.step(2);
    p.hp = 3; T.tap('throw', 2); T.step(90);
    out.hp = p.hp; out.plug = room.blastCracks.filter(c => !c.broken).length;
    T.walk('right', () => room.solved, 300);
    out.solved = room.solved;
    return out;
  });
  assert.equal(r.jumpAlone, false, 'skok bez skrzyń nie przeskakuje 7 kafli');
  assert.deepEqual(r.c1, [90, 27, 'rest'], 'skrzynia pływa w komórce nad wodą');
  assert.deepEqual(r.c1b, [94, 27, 'rest'], 'banany przesunęły skrzynię na 94');
  assert.deepEqual(r.c2, [90, 27]);
  assert.equal(r.solvedEarly, false, 'sama przeprawa nie kończy pokoju');
  assert.ok(r.px >= 97, 'prawy brzeg: ' + r.px);
  assert.equal(r.hp, 3);
  assert.equal(r.plug, 0);
  assert.equal(r.solved, true, 'prezent osiągnięty');
  await g.shot('puzzle-room-09b');
  assert.deepEqual(g.errors, []);
});

test('Ślizg i Tratwa: nie do ominięcia: brute-force skoków z każdego miejsca przed pokojem nie daje przejścia bez rozwiązania', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    // tratwa: all standing cells from the cellar entrance region and the shards above (x 60..104; the far bank itself is the goal, skipped), bound = the exit 105 behind the plug
    out.tratwa = T.brute('tratwa', 60, 104, 105, (x, y) => x >= 97 && y >= 22);
    // slizg: the cells before the chamber and inside it (also with the plug blown up), bound = past the gates (goal x 248)
    out.slizg = T.brute('slizg', 215, 244, 248);
    for (const cr of T.room('slizg').blastCracks) { cr.broken = true; Game.level.set(cr.tx, cr.ty, '.'); }
    out.slizg2 = T.brute('slizg', 230, 244, 248);
    return out;
  });
  assert.deepEqual(r.tratwa.bypass, [], 'tratwa: ' + r.tratwa.runs + ' prób');
  assert.deepEqual(r.slizg.bypass, [], 'slizg: ' + r.slizg.runs + ' prób');
  assert.deepEqual(r.slizg2.bypass, [], 'slizg po wybuchu: ' + r.slizg2.runs + ' prób');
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
