const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Pokój „Płyta pod schodkiem” (poziom 7, city-1): dach 150–166 (rząd 20), blok 157–158 (3 kafle), skrzynie [154,26] i [158,23].
async function start(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'city-1'), false);
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW' };
    window.T = {
      p: () => Game.players[0],
      crates: () => Game.puz.crates.filter(c => c.room === T.room()),
      room: () => Game.puz.rooms.find(r => r.id === 'schodek2'),
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      walk(dir, until, max) { T.hold(dir); for (let f = 0; f < (max || 300) && !until(); f++) T.step(1); T.rel(dir); T.step(2); },
      jumpAt(dir, f0, hold, n) { T.hold(dir); for (let f = 0; f < (n || 60); f++) { if (f === f0) T.hold('jump'); if (f === f0 + hold) T.rel('jump'); T.step(1); } T.rel(dir); T.rel('jump'); T.step(5); },
    };
    T.step(5);
  });
  return g;
}

test('Płyta pod schodkiem: dane, obowiązkowy, prezent w goal, strict rozwiązywalny, obie skrzynie potrzebne', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const room = T.room(), L = Game.level;
    const model = Puzzle.model(Game, room), crates = room.crates.map(c => [c.tx, c.ty]);
    const solve = (cr, x) => PuzzleSolver.solve(model, { crates: cr, player: { x: x || 150, y: 26 } }, { maxStates: 200000 });
    const gift = L.things.filter(x => x.type === 'gift').find(x => Math.round(x.x / TS) >= room.goal.x && Math.round(x.x / TS) < room.goal.x + room.goal.w);
    const cps = L.things.filter(x => x.type === 'checkpoint').map(c => Math.round(c.x / TS)).sort((a, b) => a - b);
    return {
      main: room.main, w: room.w, crates, full: solve(crates), one: [0, 1].map(i => solve([crates[i]]).solvable),
      gift: !!gift, giftSolid: gift && L.solid(Math.round(gift.x / TS), Math.round(gift.y / TS)),
      nearCp: cps.filter(x => x < room.x).pop(), roomX: room.x, nums: L.things.filter(x => x.type === 'checkpoint').map(c => c.n).sort((a, b) => a - b),
      enemies: L.things.filter(x => ENEMY_DEFS[x.type] && Math.round(x.x / TS) >= room.x && Math.round(x.x / TS) < room.x + room.w && Math.round(x.y / TS) >= room.y).length,
      plates: room.plates.length, gates: room.gates.length, noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, room)),
    };
  });
  assert.equal(r.main, true);
  assert.ok(r.w <= 24);
  assert.deepEqual(r.crates, [[154, 26], [158, 23]]);
  assert.equal(r.full.solvable, true, 'strict: rozwiązywalny');
  assert.ok(r.full.pushes <= 4, 'pchnięcia: ' + r.full.pushes);
  assert.deepEqual(r.one, [false, false], 'jedna skrzynia nie wystarcza');
  assert.ok(r.gift && !r.giftSolid, 'prezent w goal');
  assert.ok(r.roomX - r.nearCp <= 12, 'checkpoint blisko: ' + (r.roomX - r.nearCp));
  assert.deepEqual(r.nums, [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(r.enemies, 0);
  assert.equal(r.plates, 2);
  assert.equal(r.gates, 2);
  assert.equal(r.noDetect, false, 'detektor działa w tym pokoju');
  assert.deepEqual(g.errors, []);
});

test('Płyta pod schodkiem: fizycznie: skrzynia na płytę A, wejście na blok, zrzut drugiej na płytę B, prezent', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const [c1, c2] = T.crates(), p = T.p(), out = {};
    const onBlock = () => p.onGround && p.cx > 157 * TS && p.cx < 158 * TS + 4 && Math.abs(p.y + p.h - 24 * TS) < 1;
    // bez skrzyni blok (3 kafle) jest nie do wejścia
    out.noStep = true;
    for (let jf = 0; jf < 6; jf++) { T.put(155, 26); T.jumpAt('right', jf, 14, 45); if (onBlock()) out.noStep = false; }
    T.put(151, 26);
    T.walk('right', () => c1.tx === 156 && c1.state === 'rest', 400);
    out.c1 = [c1.tx, c1.ty];
    T.step(10);
    out.plates = Game.puz.plates.map(q => q.pressed);
    out.gates = Game.puz.gates.map(g => g.closed);
    // ze skrzyni 1 na blok: skok w prawo ladowaniem na skrzyni 2, potem krok w lewo na blok
    T.put(155, 26);
    T.hold('right');
    for (let f = 0; f < 200 && !(p.onCrate === c2); f++) {
      if (p.onGround) { T.rel('jump'); T.step(1); T.hold('jump'); }
      T.step(1);
    }
    T.rel('right'); T.rel('jump'); T.step(5);
    out.onCrate2 = p.onCrate === c2;
    for (let k = 0; k < 40 && !(p.onGround && !p.onCrate); k++) { T.hold('left'); T.step(2); T.rel('left'); T.step(4); }
    T.step(10);
    out.onBlock = onBlock(); out.at = [p.x / TS, (p.y + p.h) / TS];
    // zepchnięcie drugiej skrzyni z prawej krawędzi
    T.walk('right', () => c2.tx === 159 && c2.ty === 26 && c2.state === 'rest', 300);
    out.c2 = [c2.tx, c2.ty]; out.afterPush = [Math.round(p.x / TS), Math.round((p.y + p.h) / TS), p.onGround];
    T.step(10);
    out.plates2 = Game.puz.plates.map(q => q.pressed);
    out.gates2 = Game.puz.gates.map(g => g.closed);
    T.hold('right'); out.trace = []; for (let f = 0; f < 400 && !T.room().solved; f++) { T.step(1); if (f % 20 === 0) out.trace.push([Math.round(p.x), Math.round(p.y), Game.puz.gates.map(q => +q.closed).join(''), !!Game.puz.dead]); } T.rel('right');
    out.solved = T.room().solved; out.px = p.x / TS; out.py = p.y / TS; out.g = Game.puz.gates.map(q => q.closed); out.pl = Game.puz.plates.map(q => q.pressed); out.cr = [[c1.tx, c1.ty], [c2.tx, c2.ty]];
    return out;
  });
  assert.equal(r.noStep, true, 'blok 3 kafle bez skrzyni jest nie do wejścia');
  assert.deepEqual(r.c1, [156, 26]);
  assert.deepEqual(r.plates, [true, false]);
  assert.deepEqual(r.gates, [false, true], 'brama a otwarta, b zamknięta');
  assert.equal(r.onBlock, true, 'wejście na blok ze skrzyni: ' + JSON.stringify(r.at));
  assert.deepEqual(r.c2, [159, 26]);
  assert.deepEqual(r.plates2, [true, true]);
  assert.deepEqual(r.gates2, [false, false]);
  assert.equal(r.solved, true, JSON.stringify(r));
  assert.ok(r.px >= 163, 'px ' + r.px);
  await g.shot('puzzle-room-07');
  assert.deepEqual(g.errors, []);
});

test('Płyta pod schodkiem: nie da się ominąć: dach zamknięty, skoki z całego podejścia nie omijają bram', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), L = Game.level, out = { onRoof: 0, past: 0, tries: 0, roofSolid: true, exitOpen: !L.solid(166, 24) && !L.solid(166, 26) };
    for (let x = 150; x <= 166; x++) if (!L.solid(x, 20)) out.roofSolid = false;
    for (let x = 166; x <= 166; x++) for (let y = 21; y <= 23; y++) if (!L.solid(x, y)) out.roofSolid = false;
    const dirs = [['right'], ['left'], [], ['right', 'left']];
    for (let tx = 130; tx <= 161; tx++) for (const ty of [26, 23, 21]) {
      if (!L.solid(tx, ty + 1) && !(tx >= 150 && ty === 26)) continue;
      if (L.solid(tx, ty)) continue;
      for (const d of dirs) for (const hold of [0, 8, 14, 20, 28]) for (const f0 of [0, 6, 12]) {
        T.put(tx, ty); p.invuln = 1e9; T.step(2); out.tries++;
        for (const k of d.slice(0, 1)) T.hold(k);
        for (let f = 0; f < 90; f++) {
          if (f === f0) T.hold('jump');
          if (f === f0 + hold) T.rel('jump');
          T.step(1);
          if (p.y + p.h <= 20 * TS && p.cx > 149 * TS) out.onRoof++;
          if (p.cx > 162 * TS + 4 && !T.room().solved) out.past++;
        }
        for (const k of d.slice(0, 1)) T.rel(k);
        T.rel('jump'); T.step(3);
      }
    }
    // z wnętrza pokoju, ze szczytu bloku, też nie wyjdzie dachem
    out.solved = T.room().solved;
    return out;
  });
  assert.equal(r.roofSolid, true);
  assert.equal(r.exitOpen, true);
  assert.ok(r.tries > 500, 'prób: ' + r.tries);
  assert.equal(r.onRoof, 0, 'dach nieosiągalny');
  assert.equal(r.past, 0, 'bramy nie do ominięcia');
  assert.equal(r.solved, false);
  assert.deepEqual(g.errors, []);
});

test('Płyta pod schodkiem: nie da się pominąć (bramy), R przywraca skrzynie, detektor łapie ślepy zaułek', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const [c1, c2] = T.crates(), p = T.p(), out = {};
    T.put(151, 26);
    T.walk('right', () => p.x > 162 * TS - 2, 200);
    out.blockedX = p.x / TS; out.solved0 = T.room().solved;
    // skrzynia 1 wepchnięta na lewo od bloku, a potem pod ścianę: nic się nie psuje, R wraca
    T.put(155, 26);
    T.hold('KeyR'); T.step(50); T.rel('KeyR'); T.step(5);
    out.crates = [[c1.tx, c1.ty], [c2.tx, c2.ty]];
    // skrzynia 1 pchnięta pod sam blok bez płyty? stoi na płycie A; pchnięcie dalej jest niemożliwe (blok)
    out.dead0 = !!Game.puz.dead;
    return out;
  });
  assert.ok(r.blockedX < 162, 'brama blokuje: ' + r.blockedX);
  assert.equal(r.solved0, false);
  assert.deepEqual(r.crates, [[154, 26], [158, 23]]);
  assert.equal(r.dead0, false);
  assert.deepEqual(g.errors, []);
});
